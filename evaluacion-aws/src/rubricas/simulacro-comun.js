// La elección de recursos que comparten las rúbricas de los dos simulacros del
// examen final (simulacro-final-1 y simulacro-final-2): el contexto, los
// detectores y los predicados. Las dos rúbricas eligen «el recurso del alumno»
// con estas mismas funciones; solo cambia cómo lo cuentan.
//
// Reglas de este archivo (SIMULADOR.md §6.7):
//   - Ningún texto para el alumno: solo datos, predicados y elecciones. Toda
//     retro se escribe en la rúbrica de cada simulacro, que es donde
//     `npm run verificar` busca recetas (recetasEnFuente).
//   - Tolerante: ninguna función truena con una cuenta sin las colecciones de
//     las extensiones (sin `elb`, `autoscaling`, `rds`, `cloudwatch`, `sns`,
//     `costos`) ni con las colecciones básicas vacías.
//   - No muta la cuenta: no llama a las búsquedas del modelo que inicializan su
//     colección (plantillaLanzamientoDe, grupoDestinoDe) cuando esa colección
//     falta; así también sirve para los `hecho` del diagrama.
//   - Solo servidor: public/ no lo importa. No es una rúbrica (no exporta
//     `revisar`) y no se registra en RUBRICAS.

import { plantillaLanzamientoDe, politicaIam, subredDe, versionDePlantilla } from '../../public/consola/modelo.js';
import { normal } from './comun.js';

/* ============================================================ básicos */

/** Los estados de una base de RDS que ya atiende (o que sigue atendiendo mientras cambia). */
export const ACTIVAS_RDS = ['available', 'backing-up', 'modifying'];

/** ¿La regla deja entrar ese puerto? «All traffic» (protocolo -1) cubre todo. */
export const cubre = (r, puerto) => r.protocolo === '-1' || (r.protocolo === 'tcp' && r.desde <= puerto && puerto <= r.hasta);

/** ¿El origen de una regla es un bloque CIDR (y no otro grupo de seguridad, sg-…)? */
export const esCidr = (origen) => !String(origen).startsWith('sg-');

export const grupoPorId = (estado, id) => (estado.gruposSeguridad ?? []).find((g) => g.id === id) ?? null;

/** Las zonas (sin repetir) de una lista de subredes. */
export const zonasDe = (estado, subredIds) => [...new Set((subredIds ?? []).map((id) => subred(estado, id)?.az).filter(Boolean))];

/** Las VPC del alumno: todas menos la que trae toda cuenta. */
export const propias = (estado) => (estado.vpcs ?? []).filter((v) => !v.porDefecto);
export const esPropia = (estado, vpcId) => Boolean(vpcId) && propias(estado).some((v) => v.id === vpcId);

// subredDe e instanciaDe del modelo, sin tronar si falta la colección.
const subred = (estado, id) => (estado.subredes ? subredDe(estado, id) : null);
const instancia = (estado, id) => (estado.instancias ?? []).find((i) => i.id === id) ?? null;
const tiempo = (x) => {
  const t = typeof x === 'number' ? x : Date.parse(x ?? '');
  return Number.isFinite(t) ? t : 0;
};
const sinRepetir = (xs) => [...new Set(xs)];

/* ================================================= grupos de seguridad */

/** Reglas de entrada de una lista de grupos que cubren un puerto: [{ g, r }]. */
export function reglasPuerto(estado, grupoIds, puerto) {
  return (grupoIds ?? []).flatMap((id) => {
    const g = grupoPorId(estado, id);
    return g ? (g.entrada ?? []).filter((r) => cubre(r, puerto)).map((r) => ({ g, r })) : [];
  });
}

/**
 * Las mismas, sin las que un grupo se apunta a sí mismo (la «All traffic» del
 * default): esa regla solo deja entrar a recursos que ya tienen ese grupo. El
 * formulario de RDS vuelve a poner el default cada vez que se cambia la VPC, y
 * practica-1 ya aceptaba la base con [default, grupo de la base].
 */
export const reglasPuertoAjenas = (estado, grupoIds, puerto) => reglasPuerto(estado, grupoIds, puerto).filter(({ g, r }) => r.origen !== g.id);

/* ================================================== Auto Scaling y ALB */

const gruposAsg = (estado) => estado.autoscaling?.grupos ?? [];
const balanceadores = (estado) => estado.elb?.balanceadores ?? [];
const gruposDestino = (estado) => estado.elb?.gruposDestino ?? [];
const tgsDeAlb = (alb) =>
  sinRepetir((alb?.oyentes ?? []).flatMap((o) => [o.accion?.tipo === 'forward' ? o.accion.tgArn : null, ...(o.reglas ?? []).map((r) => r.tgArn)]).filter(Boolean));

/** Las instancias running que el grupo tiene InService. */
export function servidoresDe(estado, g) {
  if (!g) return [];
  return (g.instancias ?? [])
    .filter((m) => m.ciclo === 'InService')
    .map((m) => instancia(estado, m.id))
    .filter((i) => i && i.estado === 'running');
}

/** La VPC de un grupo (la de su primera subred) o null. */
export const vpcDeAsg = (estado, g) => (g ? subred(estado, g.subredes?.[0])?.vpcId ?? null : null);

/**
 * El grupo de Auto Scaling «del alumno»: activo; el que tiene más servidores
 * InService; luego el que tiene grupo de destino; luego el que vive en una VPC
 * propia. null si no hay ninguno activo.
 */
export function elegirAsg(estado) {
  const peso = (g) => [servidoresDe(estado, g).length, (g.gruposDestino ?? []).length ? 1 : 0, esPropia(estado, vpcDeAsg(estado, g)) ? 1 : 0];
  const conPeso = gruposAsg(estado)
    .filter((g) => g.estado === 'activo')
    .map((g, i) => ({ g, i, p: peso(g) }));
  conPeso.sort((a, b) => b.p[0] - a.p[0] || b.p[1] - a.p[1] || b.p[2] - a.p[2] || a.i - b.i);
  return conPeso[0]?.g ?? null;
}

/**
 * El balanceador «del alumno»: el application cuyo oyente manda a un grupo de
 * destino del grupo de Auto Scaling (internet-facing primero); si no, el
 * internet-facing de la VPC del grupo; si no, el application más reciente.
 * Devuelve { alb, tg }: tg es el grupo de destino que comparten, o el primero
 * del oyente del balanceador, o el primero del grupo de Auto Scaling (null si
 * no hay o si ya no existe).
 */
export function elegirAlb(estado, asg) {
  const albs = balanceadores(estado).filter((b) => b.tipo === 'application');
  const delAsg = asg?.gruposDestino ?? [];
  const conAsg = albs.filter((b) => tgsDeAlb(b).some((arn) => delAsg.includes(arn)));
  const vpcAsg = vpcDeAsg(estado, asg);
  const reciente = albs
    .map((b, i) => ({ b, i }))
    .sort((a, b) => tiempo(b.b.creado) - tiempo(a.b.creado) || b.i - a.i)[0]?.b;
  const alb =
    conAsg.find((b) => b.esquema === 'internet-facing') ??
    conAsg[0] ??
    (vpcAsg ? albs.find((b) => b.vpcId === vpcAsg && b.esquema === 'internet-facing') : null) ??
    reciente ??
    null;
  const tgsAlb = tgsDeAlb(alb);
  const tgArn = tgsAlb.find((arn) => delAsg.includes(arn)) ?? tgsAlb[0] ?? delAsg[0] ?? null;
  const tg = tgArn ? gruposDestino(estado).find((t) => t.arn === tgArn) ?? null : null;
  return { alb, tg };
}

/* ========================================================= plantillas */

/**
 * La versión de plantilla que el grupo usa de verdad ($Default, $Latest o un
 * número): { plantilla, version } o null. Da null si no hay grupo o si su
 * plantilla (o esa versión) ya no existe.
 */
export function versionUsada(estado, asg) {
  if (!asg || !estado.autoscaling?.plantillas) return null;
  const plantilla = plantillaLanzamientoDe(estado, asg.plantilla?.id);
  const version = versionDePlantilla(plantilla, asg.plantilla?.version);
  return plantilla && version ? { plantilla, version } : null;
}

/** La última versión de cada plantilla (para revisar la plantilla aunque todavía no haya grupo): [{ plantilla, version }]. */
export function ultimasVersiones(estado) {
  return (estado.autoscaling?.plantillas ?? []).flatMap((plantilla) => {
    const version = (plantilla.versiones ?? []).find((v) => v.numero === plantilla.ultimaVersion);
    return version ? [{ plantilla, version }] : [];
  });
}

/**
 * Los grupos de seguridad (ids, sin repetir y que existen) que usan o usarán
 * los servidores, en este orden:
 *   1) los de las instancias InService del grupo (`servidores`);
 *   2) los de la versión usada por el grupo (versionUsada);
 *   3) sin grupo, o sin versión usada, los de `mejor` ({ plantilla, version }:
 *      la misma versión que la rúbrica califica como plantilla);
 *   4) respaldo(estado).
 * El primero que no sale vacío gana. Así, con plantilla y todavía sin grupo,
 * ya se revisa el grupo de seguridad que trae la plantilla.
 */
export function gruposWeb(estado, asg, servidores, { mejor = null, respaldo = () => [] } = {}) {
  const existentes = (ids) => sinRepetir((ids ?? []).filter((id) => grupoPorId(estado, id)));
  const deServidores = existentes((servidores ?? []).flatMap((i) => i.gruposSeguridad ?? []));
  if (deServidores.length) return deServidores;
  const usada = versionUsada(estado, asg);
  const deUsada = existentes(usada?.version?.datos?.gruposSeguridad);
  if (deUsada.length) return deUsada;
  if (!asg || !usada) {
    const deMejor = existentes(mejor?.version?.datos?.gruposSeguridad);
    if (deMejor.length) return deMejor;
  }
  return existentes(respaldo(estado));
}

/* ================================================================ IAM */

const rolDe = (estado, nombre) => (estado.iam?.roles ?? []).find((r) => normal(r.nombre) === normal(nombre)) ?? null;
// Tienen servicio '*' y acceso de lectura, pero solo ven metadatos o configuración: no leen objetos.
const NO_LEEN_OBJETOS = ['ViewOnlyAccess', 'SecurityAudit'];
const MINIMO_S3 = ['AmazonS3ReadOnlyAccess', 'AmazonSSMManagedInstanceCore'];

/**
 * ¿El rol confía en EC2 y alguna de sus políticas deja leer S3 (servicio 's3'
 * o '*')? El exceso de permisos lo cobra solo el punto de mínimo privilegio.
 */
export function rolLeeS3(estado, nombreRol) {
  const rol = nombreRol ? rolDe(estado, nombreRol) : null;
  return Boolean(
    rol?.servicio === 'ec2.amazonaws.com' && (rol.politicas ?? []).some((p) => !NO_LEEN_OBJETOS.includes(p) && ['s3', '*'].includes(politicaIam(p)?.servicio))
  );
}

/** ¿El rol confía en EC2 y sus políticas son solo AmazonS3ReadOnlyAccess (más AmazonSSMManagedInstanceCore, opcional)? */
export function rolMinimoS3(estado, nombreRol) {
  const rol = nombreRol ? rolDe(estado, nombreRol) : null;
  const politicas = rol?.politicas ?? [];
  return Boolean(rol?.servicio === 'ec2.amazonaws.com' && politicas.includes('AmazonS3ReadOnlyAccess') && politicas.every((p) => MINIMO_S3.includes(p)));
}

/* ================================================================ RDS */

/** Las bases candidatas: instancias de RDS que no son réplica ni miembro de un clúster, y que no se están borrando. */
export const basesCandidatas = (estado) => (estado.rds?.instancias ?? []).filter((b) => b.rol !== 'replica' && !b.clusterId && !['deleting', 'deleted'].includes(b.estado));

/** Las subredes (ids) del DB subnet group de una base; sin grupo, las suyas. */
export function subredesDeBase(estado, b) {
  if (!b) return [];
  const nombre = String(b.grupoSubredes ?? '').toLowerCase();
  const grupo = b.grupoSubredes ? (estado.rds?.gruposSubredes ?? []).find((g) => g.nombre === nombre) : null;
  return grupo?.subredes ?? [b.subredId, b.subredSecundaria].filter(Boolean);
}

/* ================================================ vigilancia y costos */

/** Las alarmas del alumno (no las que crea Auto Scaling ni las TargetTracking-…). */
export const alarmasPropias = (estado) => (estado.cloudwatch?.alarmas ?? []).filter((a) => !a.creadaPor && !String(a.nombre).startsWith('TargetTracking-'));

/** ¿El tema con ese ARN existe y tiene una suscripción de correo confirmada (si se da `correo`, a ese correo)? */
export function temaConCorreo(estado, arn, correo = null) {
  const t = (estado.sns?.temas ?? []).find((x) => x.arn === arn);
  return Boolean(
    t && (t.suscripciones ?? []).some((s) => String(s.protocolo).startsWith('email') && s.estado === 'Confirmed' && (!correo || normal(s.endpoint) === normal(correo)))
  );
}

/**
 * ¿Esta alerta del presupuesto `b` es sobre lo gastado de verdad (ACTUAL) al
 * `porcentaje` % (o su equivalente en dólares)? El «?? 'PERCENTAGE'» solo
 * tolera cuentas guardadas con un modelo viejo: hoy normalizarAlertas
 * (modelo/costos.js) siempre pone tipoUmbral.
 */
export function alertaReal(b, a, porcentaje) {
  return (
    a.disparador === 'ACTUAL' &&
    (((a.tipoUmbral ?? 'PERCENTAGE') === 'PERCENTAGE' && a.umbral === porcentaje) ||
      (a.tipoUmbral === 'ABSOLUTE_VALUE' && Math.abs(a.umbral - (b.monto * porcentaje) / 100) < 0.01))
  );
}

/**
 * ¿El grupo creció por su política? Una actividad de lanzar con «triggered
 * policy», o un ExecutePolicy en la bitácora que subió el deseado por encima
 * del mínimo (practica-1 y lab-s6).
 */
export function crecioPorPolitica(estado, asg) {
  if (!asg) return false;
  const act = (asg.actividad ?? []).some((a) => a.tipo === 'lanzar' && /triggered policy/.test(a.causa ?? ''));
  const bit = (estado.bitacora ?? []).some(
    (b) => b.accion === 'ExecutePolicy' && String(b.detalle).startsWith(`${asg.nombre}:`) && Number(/deseado (\d+)/.exec(b.detalle)?.[1]) > asg.min
  );
  return act || bit;
}
