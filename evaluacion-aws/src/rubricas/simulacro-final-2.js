// Rúbrica del simulacro final 2 · «Marea Alta recibe los pedidos de Cuaresma»
// (ensayo del examen final, fácil).
//
// Revisa la cuenta como la dejó el alumno, por RESULTADOS: ¿el grupo de los
// servidores solo deja entrar el 80 desde el balanceador y no abre el 22?,
// ¿hay una plantilla con Amazon Linux 2023, el rol y el script, y un grupo de
// Auto Scaling en las dos zonas de marea-vpc, conectado a pedidos-tg, con las
// revisiones de salud del balanceador y la página por el balanceador?, ¿la
// base MySQL es Multi-AZ, privada, cifrada y con su retención?, ¿el bucket de
// facturas está bloqueado y versionado?, ¿la alarma de CPU del grupo avisa al
// tema y el presupuesto tiene su alerta real? Y el bono: target tracking,
// máximo de 4 a 10 y la hora pico.
//
// Es un simulacro (SIMULADOR.md §6.7): el `texto` y la `retro` de cada punto
// son DIAGNÓSTICO (qué se ve en la cuenta y por qué no cumple), nunca receta.
// Cómo se resolvía cada punto va en COMO, que el alumno solo ve al entregar.
// Como el enunciado de este simulacro sí nombra las opciones (Multi-AZ, ELB
// health checks, Actual…), el texto y las retros también pueden nombrarlas.
//
// Elige «el recurso del alumno» con los mismos detectores que el simulacro 1
// (simulacro-comun.js). El respaldo por nombre (marea-web-sg, pedidos-alb)
// solo se usa con recursos que YA existen en la cuenta inicial, nunca con un
// nombre sugerido. Solo servidor.

import {
  ami,
  avanzar,
  cambiarRolInstancia,
  conexionBase,
  crearAlarma,
  crearBalanceador,
  crearBaseRds,
  crearBucket,
  crearGrupoAutoScaling,
  crearGrupoDestino,
  crearGrupoSeguridad,
  crearPlantillaLanzamiento,
  crearPresupuesto,
  crearRol,
  crearVersionPlantilla,
  editarReglasSg,
  gruposDeOyente,
  reloj,
  simularCargaAsg,
  subredDe,
  textoPuertos,
  tipoDeRegla
} from '../../public/consola/modelo.js';
import { analizarUserData, esSubredPublica, probarPagina } from '../../public/consola/red.js';
import { causaDestinos } from '../../public/consola/fallas.js';
import { LAB, datosLab } from '../../public/labs/simulacro-final-2.js';
import { armar, check, cidrPrivado, contiene, elegirBucket, elegirVpc, lista, mejorPor, normal, preparar } from './comun.js';
import {
  ACTIVAS_RDS,
  alarmasPropias,
  alertaReal,
  basesCandidatas,
  crecioPorPolitica,
  elegirAlb,
  elegirAsg,
  esCidr,
  esPropia,
  grupoPorId,
  gruposWeb,
  reglasPuerto,
  reglasPuertoAjenas,
  rolMinimoS3,
  servidoresDe,
  subredesDeBase,
  temaConCorreo,
  ultimasVersiones,
  versionUsada,
  zonasDe
} from './simulacro-comun.js';

/**
 * Dónde repasar cada punto en la Ruta AWS (src/repaso.js). En un simulacro
 * solo llega al alumno al entregar o al terminar un intento.
 */
export const REPASO = {
  puertas: ['s2-lab-seguridad/13', 's2-servicios/3'],
  'puertas/web-solo-alb': ['s2-lab-seguridad/14', 's6-balanceadores/1', 's9-caso/2'],
  'puertas/sin-ssh': ['s2-lab-seguridad/14', 's2-identidades/3'],
  servidores: ['s6-balanceadores/1', 's6-elasticidad/2', 's13-caso/2'],
  'servidores/plantilla': ['s6-lab-escalar/3', 's6-lab-escalar/5'],
  'servidores/rol': ['s2-identidades/1', 's13-caso/2'],
  'servidores/asg': ['s6-elasticidad/2', 's6-lab-escalar/7'],
  'servidores/conectado': ['s6-balanceadores/1', 's6-elasticidad/2'],
  'servidores/chequeo-elb': ['s6-lab-escalar/8', 's6-lab-escalar/12'],
  'servidores/sanos': ['s6-balanceadores/1', 's6-lab-escalar/8'],
  'servidores/pagina': ['s6-lab-escalar/11'],
  inventario: ['s5-relacionales/2', 's5-disponibilidad/1'],
  'inventario/multiaz': ['s5-disponibilidad/1', 's9-caso/2'],
  'inventario/privada': ['s3-vpc/3', 's9-caso/2'],
  'inventario/puerta': ['s2-lab-seguridad/14', 's5-relacionales/2', 's9-caso/2'],
  'inventario/cifrada': ['s2-servicios/1', 's2-responsabilidad/1'],
  'inventario/retencion': ['s5-disponibilidad/1'],
  facturas: ['s4-seguridad/1', 's4-s3/1'],
  'facturas/existe': ['s4-s3/1', 's4-lab-almacenamiento/3'],
  'facturas/bloqueo': ['s4-seguridad/1', 's4-lab-almacenamiento/4'],
  'facturas/versionado': ['s4-seguridad/1', 's4-lab-almacenamiento/5'],
  vigilancia: ['s6-monitorear/1', 's7-herramientas/1'],
  'vigilancia/alarma': ['s6-monitorear/1', 's6-lab-escalar/14'],
  'vigilancia/aviso': ['s6-serverless/2', 's6-monitorear/1'],
  'vigilancia/monto': ['s7-herramientas/1', 's7-lab-costos/8'],
  'vigilancia/alerta': ['s7-herramientas/1', 's7-lab-costos/8'],
  escala: ['s6-elasticidad/2', 's6-lab-escalar/9'],
  'escala/crecio': ['s6-lab-escalar/13', 's6-elasticidad/1']
};

/**
 * Cómo se resolvía cada punto, con la ruta de la consola simulada. Solo llega
 * al alumno al entregar (o al terminar un intento), en los puntos que no
 * cumplió; nunca a «Revisar mi avance» ni al asistente. Una entrada por
 * renglón, entre comillas dobles, y la llave de cierre al principio de su
 * renglón (así la reconoce recetasEnFuente de verificar-labs.js).
 */
export const COMO = {
  'puertas/web-solo-alb': "EC2 → Security Groups → marea-web-sg → Edit inbound rules: en la regla HTTP cambia Source a Custom → marea-alb-sg (el sg-…) → Save rules.",
  'puertas/sin-ssh': "En la misma pantalla (Edit inbound rules de marea-web-sg) → Delete en la regla SSH (22) → Save rules. Si hiciera falta entrar a un servidor, Session Manager (Systems Manager) no necesita el 22.",
  'servidores/plantilla': "EC2 → Launch Templates → Create launch template: Amazon Linux 2023, t3.micro, Key pair y Subnet: Don't include, Security groups: marea-web-sg, Advanced details → IAM instance profile: marea-ec2-rol y User data: el script tal cual.",
  'servidores/rol': "En la plantilla: Advanced details → IAM instance profile → marea-ec2-rol, antes de crear el grupo. Si ya existía: Actions → Modify template (Create new version) con marea-ec2-rol, Set default version y termina los servidores viejos uno por uno (EC2 → Instances → Instance state → Terminate (delete) instance): el grupo los reemplaza con la versión nueva.",
  'servidores/asg': "EC2 → Auto Scaling Groups → Create Auto Scaling group: la plantilla, VPC marea-vpc, una subred de cada zona, Attach to an existing load balancer → pedidos-tg, Turn on Elastic Load Balancing health checks, Desired 2, Min 2, Max 4.",
  'servidores/conectado': "En el asistente del grupo: Attach to an existing load balancer → Choose from your load balancer target groups → pedidos-tg. Si el grupo ya existe: Integrations → Load balancing → Edit.",
  'servidores/chequeo-elb': "Auto Scaling Groups → el grupo → Details → Health checks → Edit → Turn on Elastic Load Balancing health checks.",
  'servidores/sanos': "EC2 → Target groups → pedidos-tg → Targets: espera a que pasen de initial a healthy (unos 10 segundos). Si el grupo los saca y lanza otros una y otra vez (Auto Scaling Groups → tu grupo → Activity: «ELB system health check failure») o salen unhealthy con Target.Timeout, el balanceador no llega al 80: la plantilla debe traer marea-web-sg y en marea-web-sg el 80 debe venir de marea-alb-sg. Y el grupo debe estar conectado a pedidos-tg, no a un balanceador nuevo.",
  'servidores/pagina': "La página sale cuando pedidos-tg tiene servidores healthy con el script de la tarea: EC2 → Load Balancers → pedidos-alb → DNS name → Open in browser. Si sale 503, todavía no hay servidores healthy (mira el punto «sanos»). Si sale otra página, la plantilla trae otro script: Actions → Modify template (Create new version) con el script tal cual, Set default version y termina los servidores viejos para que el grupo lance nuevos.",
  'inventario/existe': "Aurora and RDS → Databases → Create database → Standard create → MySQL → Templates: Dev/Test (Free tier no deja Multi-AZ).",
  'inventario/multiaz': "Availability and durability → Multi-AZ DB instance deployment (2 instances). Si la base ya existe: Modify → Multi-AZ DB instance → Apply immediately.",
  'inventario/privada': "Connectivity → VPC marea-vpc → DB subnet group: marea-db-subnets → Public access: No. «Create new DB Subnet Group» usa todas las subredes, también las públicas.",
  'inventario/puerta': "Connectivity → Existing VPC security groups: marea-db-sg (puedes quitar default; no uses «Create new», que agrega una regla con tu IP). Si los servidores usan otro grupo, en marea-db-sg el origen del 3306 debe ser ese grupo.",
  'inventario/cifrada': "Additional configuration → Encryption: Enable encryption (viene marcado). Una base sin cifrar no se cifra después: se toma un snapshot, se copia cifrado y se restaura.",
  'inventario/retencion': "Additional configuration → Backup retention period: los días de tu tarea. Si la base ya existe: Modify → Apply immediately.",
  'facturas/existe': "S3 → Create bucket → Bucket name: marea-facturas- y tu sufijo, exacto. El nombre de un bucket no se cambia: se crea otro.",
  'facturas/bloqueo': "Al crear el bucket deja marcado Block all public access (viene así). Si ya existe: Permissions → Block public access (bucket settings) → Edit → Block all public access → Save changes → escribe confirm.",
  'facturas/versionado': "Al crear: Bucket Versioning → Enable. Si ya existe: Properties → Bucket Versioning → Edit → Enable.",
  'vigilancia/alarma': "CloudWatch → Alarms → Create alarm → Select metric → EC2 → By Auto Scaling Group → tu grupo · CPUUtilization → Statistic: Average → Conditions: Greater > el umbral de tu tarea. Si ya existe: Alarms → tu alarma → Edit.",
  'vigilancia/aviso': "CloudWatch → Alarms → Create alarm → … → Configure actions → Notification → In alarm → Select an existing SNS topic → alertas-marea. Si la alarma ya existe: Alarms → tu alarma → Edit → Configure actions; si sus acciones están desactivadas: Actions → Enable actions.",
  'vigilancia/monto': "Billing and Cost Management → Budgets → Create budget → Customize (advanced) → Cost budget → Period: Monthly → el monto de tu tarea.",
  'vigilancia/alerta': "Configure alerts → Add an alert threshold: el porcentaje de tu tarea, % of budgeted amount, Trigger: Actual, Email recipients: tesoreria@mareaalta.mx. Si el presupuesto ya existe: Budgets → tu presupuesto → Edit → Configure alerts.",
  'escala/politica': "Auto Scaling Groups → pedidos-asg → Automatic scaling → Create dynamic scaling policy → Target tracking scaling → Average CPU utilization → Target value: el de tu tarea.",
  'escala/maximo': "Auto Scaling Groups → pedidos-asg → Capacity overview → Edit → Max desired capacity entre 4 y 10 → Update. O bien, al crear el grupo: Configure group size and scaling → Max desired capacity.",
  'escala/crecio': "Auto Scaling Groups → pedidos-asg → Simular hora pico (propio del simulador) y espera 1 o 2 minutos; en Activity aparece «Launching a new EC2 instance … triggered policy …»."
};

/* ============================================================ ayudas */

// Frases neutras: el recurso de arriba todavía no existe (spec-comun §3.1.4).
const SIN_GRUPO = 'Todavía no hay un grupo de Auto Scaling activo: este punto se revisa en él.';
const sinServidores = (asg) => `Tu grupo «${asg.nombre}» todavía no tiene servidores en servicio: este punto se revisa en ellos.`;
const SIN_PLANTILLA = 'Todavía no hay una launch template: este punto se revisa en ella.';
const PLANTILLA_BORRADA = (asg) => `La plantilla de «${asg.nombre}» ya no existe: el grupo no puede lanzar servidores.`;
const SIN_BASE = 'Todavía no hay una base MySQL: este punto se revisa en ella.';
const SIN_BUCKET = 'Todavía no hay un bucket para las facturas: este punto se revisa en él.';
const SIN_ALARMA = 'Todavía no hay una alarma de CloudWatch: este punto se revisa en ella.';
const SIN_PRESUPUESTO = 'Todavía no hay un presupuesto: este punto se revisa en él.';
const SIN_PUERTAS_WEB = 'Todavía no se sabe qué grupo de seguridad usarán tus servidores (ni tus servidores ni tu plantilla traen uno, y ya no está marea-web-sg): este punto se revisa en ese grupo.';

const fmtGrupo = (g) => `«${g.nombre}» (${g.id})`;
const nombresDe = (estado, ids) => lista(ids.map((id) => grupoPorId(estado, id)).filter(Boolean).map(fmtGrupo));
const fmtSub = (estado, id) => {
  const s = subredDe(estado, id);
  return s ? `${s.nombre ? `«${s.nombre}» ` : ''}${s.id} (${s.az})` : id;
};
const describirReglas = (xs) => xs.map(({ g, r }) => `${tipoDeRegla(r)} ${textoPuertos(r)} desde ${r.origen} (${g.nombre})`).join('; ');
const sinRepetir = (xs) => [...new Set(xs)];
const y = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs[0] ?? '');
const gruposDestino = (estado) => estado.elb?.gruposDestino ?? [];
const plantillaPorId = (estado, id) => (estado.autoscaling?.plantillas ?? []).find((p) => p.id === id) ?? null;
const rolPorNombre = (estado, nombre) => (estado.iam?.roles ?? []).find((r) => normal(r.nombre) === normal(nombre)) ?? null;
/** El nombre de una VPC para la retro: la que trae toda cuenta se dice así. */
const fmtVpcId = (estado, id) => {
  const v = (estado.vpcs ?? []).find((z) => z.id === id);
  if (!v) return id ?? 'otra VPC';
  return v.porDefecto ? `la VPC que trae toda cuenta (${v.cidr})` : `${v.nombre ? `«${v.nombre}» ` : ''}${v.id} (${v.cidr})`;
};

// Las casillas del bloqueo de acceso público, con su nombre en la consola (copia local de comun.js).
const BLOQUEOS = [
  ['aclsNuevas', 'new access control lists (ACLs)'],
  ['aclsCualquiera', 'any access control lists (ACLs)'],
  ['politicasNuevas', 'new public bucket or access point policies'],
  ['politicasCualquiera', 'any public bucket or access point policies']
];

// Los valores internos del presupuesto, como los dice la consola o el enunciado.
const TIPO_PRESUPUESTO = { USAGE: 'Usage budget', SAVINGS_PLANS_COVERAGE: 'Savings Plans coverage', SAVINGS_PLANS_UTILIZATION: 'Savings Plans utilization', RI_UTILIZATION: 'Reservation utilization', RI_COVERAGE: 'Reservation coverage' };
const PERIODO = { MONTHLY: 'mensual', QUARTERLY: 'trimestral', ANNUALLY: 'anual', DAILY: 'diario' };
const DISPARO = { ACTUAL: 'Actual', FORECASTED: 'Forecasted' };

/* ====================================================== el contexto */

/**
 * Los dos puntos de la plantilla que se califican solo con ella (sin el grupo):
 * así se elige la mejor versión cuando todavía no hay grupo o su plantilla ya no existe.
 */
function evaluarPlantilla(estado, x, pv) {
  const d = pv.version.datos ?? {};
  const u = analizarUserData({ ami: d.ami, userData: d.userData ?? '' });
  const okPlantilla = d.ami === 'al2023' && ['t2.micro', 't3.micro'].includes(d.tipo) && contiene(d.userData ?? '', x.textoPagina) && u.corrio && !u.problemas.length;
  const okRol = Boolean(d.perfilIam && rolMinimoS3(estado, d.perfilIam));
  return [check('plantilla', '', 4, okPlantilla, ''), check('rol', '', 4, okRol, '')];
}

function contexto(estado, x) {
  const vpcMarea = elegirVpc(estado, x.vpcCidr); // la del técnico (ya existe)
  const asg = elegirAsg(estado);
  const servidores = servidoresDe(estado, asg);
  const elegido = elegirAlb(estado, asg);
  const reparteA = (b) => (b ? (b.oyentes ?? []).flatMap(gruposDeOyente) : []);
  // El balanceador que dejó el técnico (ya existe y los textos lo nombran): un balanceador
  // nuevo («Attach to a new load balancer») no lo reemplaza. Si ya no está, el que elige elegirAlb.
  const albTecnico = vpcMarea ? (estado.elb?.balanceadores ?? []).find((b) => b.nombre === x.alb && b.vpcId === vpcMarea.id) ?? null : null;
  const alb = albTecnico ?? elegido.alb;
  const tgsAlb = reparteA(alb);
  const tgArn = tgsAlb.find((arn) => (asg?.gruposDestino ?? []).includes(arn)) ?? tgsAlb[0] ?? null;
  const tg = tgArn ? gruposDestino(estado).find((t) => t.arn === tgArn) ?? null : null;
  const usada = versionUsada(estado, asg);
  // La plantilla que se revisa: la que usa el grupo o, sin grupo (o con su plantilla borrada), la mejor de las últimas versiones.
  const vRev = usada ?? mejorPor(ultimasVersiones(estado), (pv) => evaluarPlantilla(estado, x, pv))?.candidata ?? null;
  const sgWebTecnico = vpcMarea ? (estado.gruposSeguridad ?? []).find((g) => g.nombre === x.sgWeb && g.vpcId === vpcMarea.id) : null;
  const web = gruposWeb(estado, asg, servidores, { mejor: vRev, respaldo: () => (sgWebTecnico ? [sgWebTecnico.id] : []) });
  // Los grupos del balanceador; si ya no hay balanceador, el grupo que dejó el técnico para él.
  const sgAlbTecnico = vpcMarea ? (estado.gruposSeguridad ?? []).filter((g) => g.nombre === x.sgAlb && g.vpcId === vpcMarea.id).map((g) => g.id) : [];
  const sgsAlb = alb ? alb.gruposSeguridad ?? [] : sgAlbTecnico;
  const ctx = { vpcMarea, asg, servidores, alb, tg, usada, vRev, web, sgsAlb };
  ctx.base = mejorPor(basesCandidatas(estado), (b) => checksDeBase(estado, x, ctx, b))?.candidata ?? null;
  return ctx;
}

/* ============================================================ puertas */

function checksPuertas(estado, x, ctx) {
  const tWeb = `A los servidores solo les llega HTTP (80) desde ${x.sgAlb}`;
  const tSsh = 'Ninguna regla deja entrar SSH (22) desde internet';
  const { web, sgsAlb } = ctx;
  if (!web.length) return [check('web-solo-alb', tWeb, 6, false, SIN_PUERTAS_WEB), check('sin-ssh', tSsh, 5, false, SIN_PUERTAS_WEB)];
  const nombres = nombresDe(estado, web);

  // El 80: ninguna regla desde una IP y alguna desde el grupo del balanceador.
  const r80 = reglasPuerto(estado, web, 80);
  const conCidr = r80.filter(({ r }) => esCidr(r.origen));
  const desdeAlb = r80.filter(({ r }) => sgsAlb.includes(r.origen));
  const okWeb = sgsAlb.length > 0 && !conCidr.length && desdeAlb.length > 0;
  let rWeb;
  if (okWeb) {
    rWeb = `${nombres} solo deja entrar el 80 desde ${nombresDe(estado, sinRepetir(desdeAlb.map(({ r }) => r.origen)))}: el único camino a un servidor pasa por el balanceador, su revisión de salud y su reparto.`;
  } else if (conCidr.length) {
    const origenes = sinRepetir(conCidr.map(({ r }) => r.origen));
    rWeb = origenes.some((o) => !cidrPrivado(o))
      ? `${nombres} todavía deja entrar HTTP desde ${lista(origenes)}. Cualquiera que conozca la IP de un servidor se salta al balanceador, y con él la revisión de salud y el reparto de carga.`
      : `${nombres} deja entrar HTTP desde ${lista(origenes)}: cualquier recurso de ese bloque de la red le llega directo a un servidor, sin pasar por el balanceador.`;
  } else if (!sgsAlb.length) {
    rWeb = `En tu cuenta ya no están ${x.alb} ni ${x.sgAlb}: no hay un balanceador del que puedan venir las visitas.`;
  } else {
    rWeb = `Ninguna regla de ${nombres} deja entrar el 80 desde ${nombresDe(estado, sgsAlb)}: el balanceador no llega a los servidores y los ve enfermos.`;
  }

  // El 22: falla solo un bloque de internet más grande que una IP.
  // Sin la regla de un grupo hacia sí mismo (la «All traffic» del default): solo deja entrar a quien ya tiene ese grupo.
  const r22 = reglasPuertoAjenas(estado, web, 22);
  const cidrs22 = r22.filter(({ r }) => esCidr(r.origen));
  const abiertas = cidrs22.filter(({ r }) => !cidrPrivado(r.origen) && !String(r.origen).endsWith('/32'));
  const okSsh = !abiertas.length;
  let rSsh;
  if (!okSsh) {
    const mundo = abiertas.some(({ r }) => ['0.0.0.0/0', '::/0'].includes(r.origen));
    rSsh = `${describirReglas(abiertas)}: ${mundo ? 'cualquier computadora del mundo' : 'todo un bloque de direcciones de internet'} puede intentar entrar por SSH a los servidores.`;
  } else if (cidrs22.some(({ r }) => !cidrPrivado(r.origen))) {
    rSsh = `Solo dejas el 22 a una IP (${lista(sinRepetir(cidrs22.filter(({ r }) => !cidrPrivado(r.origen)).map(({ r }) => r.origen)))}): no está abierto a todo internet. Lo más seguro es no abrirlo.`;
  } else if (r22.length) {
    const origen = (o) => (esCidr(o) ? o : grupoPorId(estado, o) ? fmtGrupo(grupoPorId(estado, o)) : o);
    rSsh = `El 22 solo se abre a ${lista(sinRepetir(r22.map(({ r }) => origen(r.origen))))}, que no es internet.`;
  } else {
    rSsh = `Ninguna regla de ${nombres} deja intentar el 22 desde internet: una puerta menos que atacar.`;
  }
  return [check('web-solo-alb', tWeb, 6, okWeb, rWeb), check('sin-ssh', tSsh, 5, okSsh, rSsh)];
}

/* ========================================================= servidores */

function checksServidores(estado, x, ctx) {
  const tPlantilla = 'La launch template usa Amazon Linux 2023, un tipo micro y el script de la tarea';
  const tRol = `Todos los servidores, hoy y mañana, usan ${x.rol} (o un rol que solo lee S3)`;
  const tAsg = `Un grupo de Auto Scaling con la plantilla, en las dos zonas de ${x.vpcNombre}, con mínimo y deseado de 2`;
  const tConectado = `El grupo está conectado al grupo de destino ${x.tg}`;
  const tElb = 'El grupo usa las revisiones de salud del balanceador (ELB health checks)';
  const tSanos = `Al menos 2 servidores healthy en ${x.tg}, en 2 zonas`;
  const tPagina = `El DNS de ${x.alb} abre la página y dice «${x.textoPagina}»`;
  const { asg, servidores, alb, tg, vRev } = ctx;
  const sinPlantilla = asg ? PLANTILLA_BORRADA(asg) : SIN_PLANTILLA;

  // La plantilla (aunque el grupo falle).
  let okPlantilla = false;
  let rPlantilla = sinPlantilla;
  if (vRev) {
    const { plantilla: p, version: v } = vRev;
    const d = v.datos ?? {};
    const u = analizarUserData({ ami: d.ami, userData: d.userData ?? '' });
    const quien = `La versión ${v.numero} de «${p.nombre}»`;
    if (d.ami !== 'al2023') rPlantilla = `${quien} usa ${ami(d.ami)?.nombre ?? d.ami}; la cooperativa pidió Amazon Linux 2023.`;
    else if (!['t2.micro', 't3.micro'].includes(d.tipo)) rPlantilla = `${quien} usa ${d.tipo}; se pidió un tipo micro (t2.micro o t3.micro).`;
    else if (!String(d.userData ?? '').trim()) rPlantilla = `${quien} no trae script en User data: los servidores arrancarían sin la página de pedidos.`;
    else if (!contiene(d.userData, x.textoPagina)) rPlantilla = `El script de ${quien.charAt(0).toLowerCase()}${quien.slice(1)} no dice «${x.textoPagina}»: los servidores mostrarían otra página.`;
    else if (!u.corrio || u.problemas.length) rPlantilla = `El script de la versión ${v.numero} de «${p.nombre}» no corre bien al arrancar: ${u.problemas[0] ?? 'cloud-init no lo ejecuta.'}`;
    else {
      okPlantilla = true;
      rPlantilla = `${quien} usa Amazon Linux 2023, ${d.tipo} y el script de los pedidos: todos los servidores salen iguales.`;
    }
  }

  // El rol: en la plantilla y en todos los servidores en servicio.
  let okRol = false;
  let rRol = sinPlantilla;
  if (vRev) {
    const { plantilla: p, version: v } = vRev;
    const perfil = v.datos?.perfilIam ?? null;
    const sinRol = servidores.filter((i) => !(i.rolIam && rolMinimoS3(estado, i.rolIam)));
    const rol = perfil ? rolPorNombre(estado, perfil) : null;
    if (!perfil) {
      rRol = `${servidores.some((i) => i.rolIam) ? 'Tus servidores de hoy ya tienen rol, pero l' : 'L'}a versión ${v.numero} de «${p.nombre}» no trae ningún rol de IAM: los servidores que lance no podrán leer la lista de precios sin llaves.`;
    } else if (!rol) {
      rRol = `La plantilla trae «${perfil}», que ya no existe en IAM: los servidores que lance no tendrán permiso.`;
    } else if (rol.servicio !== 'ec2.amazonaws.com') {
      rRol = `La plantilla trae «${perfil}», que confía en ${rol.servicio}, no en EC2: un servidor no lo puede usar.`;
    } else if (!rolMinimoS3(estado, perfil)) {
      const pols = rol.politicas ?? [];
      rRol = pols.includes('AmazonS3ReadOnlyAccess')
        ? `La plantilla trae «${perfil}», que tiene ${lista(pols)}: más permisos de los que necesita un servidor que solo lee.`
        : pols.length
          ? `La plantilla trae «${perfil}», que tiene ${lista(pols)}: no es solo lectura de S3.`
          : `La plantilla trae «${perfil}», que no tiene ninguna política: con eso los servidores no leen la lista de precios.`;
    } else if (sinRol.length) {
      const ninguno = sinRol.every((i) => !i.rolIam);
      rRol = `${sinRol.length} de ${servidores.length} servidores en servicio no traen ${ninguno ? 'el rol' : 'un rol que solo lea S3'} (${lista(sinRol.map((i) => i.id))})${ninguno ? ': se lanzaron con una versión anterior de la plantilla' : ''}.`;
    } else {
      okRol = true;
      rRol = `La plantilla trae «${perfil}» y ${servidores.length ? `tus ${servidores.length} servidores lo usan` : 'cada servidor que lance el grupo lo traerá'}: leen la lista de precios sin llaves guardadas.`;
    }
  }

  if (!asg) {
    return [
      check('plantilla', tPlantilla, 4, okPlantilla, rPlantilla),
      check('rol', tRol, 4, okRol, rRol),
      check('asg', tAsg, 6, false, SIN_GRUPO),
      check('conectado', tConectado, 4, false, SIN_GRUPO),
      check('chequeo-elb', tElb, 3, false, SIN_GRUPO),
      check('sanos', tSanos, 5, false, SIN_GRUPO),
      check('pagina', tPagina, 5, false, retroPagina(estado, x, alb).r)
    ];
  }

  // El grupo: plantilla, marea-vpc, dos zonas y capacidad.
  const p = plantillaPorId(estado, asg.plantilla?.id);
  const zonas = zonasDe(estado, asg.subredes);
  const vpcsAsg = sinRepetir((asg.subredes ?? []).map((id) => subredDe(estado, id)?.vpcId).filter(Boolean));
  let okAsg = false;
  let rAsg;
  if (!p) rAsg = PLANTILLA_BORRADA(asg);
  else if (!ctx.vpcMarea) rAsg = `Ya no está ${x.vpcNombre} (${x.vpcCidr}) en tu cuenta: los servidores de la cooperativa vivían ahí.`;
  else if (vpcsAsg.some((id) => id !== ctx.vpcMarea.id)) rAsg = `«${asg.nombre}» lanza sus servidores en ${fmtVpcId(estado, vpcsAsg.find((id) => id !== ctx.vpcMarea.id))}, no en ${x.vpcNombre}: el balanceador de la cooperativa no los alcanza.`;
  else if (zonas.length < 2) rAsg = `«${asg.nombre}» solo tiene subredes en ${y(zonas) || 'ninguna zona'}: si esa zona se cae, la página de pedidos se cae con ella.`;
  else if (!(asg.min >= 2 && asg.deseado >= 2)) rAsg = `«${asg.nombre}» tiene mínimo ${asg.min} y deseado ${asg.deseado}: con menos de 2, si uno falla no queda nadie atendiendo mientras llega el reemplazo.`;
  else {
    okAsg = true;
    rAsg = `«${asg.nombre}» usa «${p.nombre}» en ${y(zonas)} de ${x.vpcNombre}, con mínimo ${asg.min}: si un servidor o una zona falla, lanza otro solo.`;
  }

  // Conectado al grupo de destino al que reparte el balanceador.
  const destinos = asg.gruposDestino ?? [];
  const nombresTg = destinos.map((arn) => gruposDestino(estado).find((t) => t.arn === arn)?.nombre ?? arn).map((n) => `«${n}»`);
  const okConectado = Boolean(tg && destinos.includes(tg.arn));
  let rConectado;
  if (okConectado) rConectado = `«${asg.nombre}» registra solo a sus servidores en «${tg.nombre}»: el balanceador los conoce sin que nadie los dé de alta a mano.`;
  else if (!destinos.length) rConectado = `«${asg.nombre}» no está conectado a ningún grupo de destino: ${alb ? alb.nombre : x.alb} no conoce a sus servidores.`;
  else if (!tg) rConectado = `«${asg.nombre}» está conectado a ${lista(nombresTg)}, pero ningún balanceador reparte a ese grupo de destino.`;
  else rConectado = `«${asg.nombre}» está conectado a ${lista(nombresTg)}, y ${alb.nombre} reparte a «${tg.nombre}».`;

  // Las revisiones de salud del balanceador.
  const okElb = asg.tipoSalud === 'ELB' && destinos.length > 0;
  let rElb;
  if (okElb) rElb = `«${asg.nombre}» usa ELB health checks: si Apache se cae con la máquina prendida, el balanceador la marca unhealthy y el grupo la reemplaza.`;
  else if (asg.tipoSalud === 'ELB') rElb = `«${asg.nombre}» tiene ELB health checks, pero sin grupo de destino no hay balanceador que revise.`;
  else rElb = `«${asg.nombre}» solo usa EC2 health checks: revisa que la máquina esté encendida, no que la página conteste.`;

  // Sanos detrás del balanceador.
  let okSanos = false;
  let rSanos;
  if (!destinos.length) rSanos = `«${asg.nombre}» no está conectado a ningún grupo de destino: el balanceador no tiene a quién revisar.`;
  else if (!tg) rSanos = `Ningún balanceador reparte a un grupo de destino de «${asg.nombre}».`;
  else if (!destinos.includes(tg.arn)) rSanos = `${alb.nombre} reparte a «${tg.nombre}», y los servidores de «${asg.nombre}» no están registrados ahí.`;
  else {
    const ids = new Set((asg.instancias ?? []).map((m) => m.id));
    const propios = (tg.destinos ?? []).filter((d) => ids.has(d.id));
    const sanos = propios.filter((d) => d.salud === 'healthy');
    const zonasSanas = sinRepetir(sanos.map((d) => (estado.instancias ?? []).find((i) => i.id === d.id)?.az).filter(Boolean));
    if (sanos.length >= 2 && zonasSanas.length >= 2) {
      okSanos = true;
      rSanos = `${sanos.length} servidores healthy en «${tg.nombre}», en ${y(zonasSanas)}: ${alb ? alb.nombre : x.alb} ya reparte los pedidos.`;
    } else if (!propios.length) rSanos = sinServidores(asg);
    else {
      const azDe = (id) => (estado.instancias ?? []).find((i) => i.id === id)?.az;
      const estados = propios.map((d) => `${d.id} (${azDe(d.id) ?? 'sin zona'}): ${d.salud}${d.motivo?.codigo ? ` (${d.motivo.codigo})` : ''}`).join(', ');
      const codigos = propios.map((d) => d.motivo?.codigo);
      // Con ELB health checks, el grupo saca a los enfermos y lanza otros: lo que se ve entonces es «initial» una y otra vez.
      const sacados = (asg.actividad ?? []).filter((a) => a.tipo === 'terminar' && /ELB system health check failure/.test(a.causa ?? '')).length;
      // Si el simulador encontró dónde se corta el camino, eso es lo que se dice (consola/fallas.js).
      const falla = causaDestinos(estado, tg.arn);
      const consejo = falla
        ? ` ${falla.detalle}`
        : codigos.includes('Target.Timeout')
        ? ' El balanceador pregunta por el puerto 80 y nadie le contesta a tiempo: el grupo de seguridad que usan tus servidores no deja pasar al balanceador.'
        : codigos.includes('Target.FailedHealthChecks') || codigos.includes('Target.ResponseCodeMismatch')
          ? ' Los servidores contestan, pero no con la página: el script quizá no es el de la tarea (solo corre en el primer arranque).'
          : sacados
            ? ` «${asg.nombre}» ya sacó ${sacados} servidores porque el balanceador los vio unhealthy, y los que lanzó en su lugar todavía están en revisión. Si siguen saliendo y entrando, algo entre el balanceador y los servidores (el puerto 80 o la página) no responde como debe.`
            : propios.some((d) => d.salud === 'initial')
              ? ' Los que dicen initial todavía están pasando sus primeras revisiones (unos 10 segundos).'
              : '';
      rSanos = `En «${tg.nombre}» tus servidores están así: ${estados}. Se necesitan al menos 2 healthy en 2 zonas.${consejo}`;
    }
  }

  const pagina = retroPagina(estado, x, alb);
  return [
    check('plantilla', tPlantilla, 4, okPlantilla, rPlantilla),
    check('rol', tRol, 4, okRol, rRol),
    check('asg', tAsg, 6, okAsg, rAsg),
    check('conectado', tConectado, 4, okConectado, rConectado),
    check('chequeo-elb', tElb, 3, okElb, rElb),
    check('sanos', tSanos, 5, okSanos, rSanos),
    check('pagina', tPagina, 5, pagina.ok, pagina.r)
  ];
}

/** La página por el balanceador, desde la casa del alumno. Solo se usan los datos de probarPagina, nunca su diagnóstico. */
function retroPagina(estado, x, alb) {
  if (!alb) return { ok: false, r: `Ya no hay un balanceador de aplicaciones en tu cuenta: este punto se revisa en él.` };
  const r = probarPagina(estado, `http://${alb.dns}`, { turno: 0 });
  const dir = `http://${alb.dns}`;
  if (r.resultado === 'ok' && r.codigoHttp === 200) {
    return contiene(r.html, x.textoPagina)
      ? { ok: true, r: `Al abrir ${dir} sale la página con «${x.textoPagina}»: los restaurantes ya pueden apartar la pesca del día.` }
      : { ok: false, r: `La página de ${dir} abre, pero no dice «${x.textoPagina}»: los servidores muestran otro contenido.` };
  }
  if (r.codigoHttp === 503) return { ok: false, r: `Al abrir ${dir} sale 503: ${alb.nombre} no tiene servidores sanos a quién mandar la visita.` };
  if (r.codigoHttp === 502 || r.codigoHttp === 504) return { ok: false, r: `Al abrir ${dir} sale ${r.codigoHttp}: el balanceador no logra respuesta de los servidores.` };
  if (r.codigoHttp) return { ok: false, r: `Al abrir ${dir} sale ${r.codigoHttp} en lugar de la página de pedidos.` };
  return { ok: false, r: `Al abrir ${dir} no hay respuesta (${r.resultado ?? 'sin respuesta'}): la entrada de los pedidos no recibe visitas de afuera.` };
}

/* ========================================================= inventario */

/** Los 6 puntos de una base (también para elegir la que más cumple). */
function checksDeBase(estado, x, ctx, b) {
  const tExiste = 'Una base Amazon RDS for MySQL lista para usarse';
  const tMultiaz = 'Despliegue Multi-AZ DB instance: una copia en espera en otra zona';
  const tPrivada = 'Sin acceso público y solo en las subredes privadas';
  const tPuerta = 'Solo los servidores llegan al 3306 de la base, por su grupo de seguridad';
  const tCifrada = 'La base está cifrada';
  const tRetencion = `Respaldos automáticos de ${x.retencion} días o más`;

  // Existe y atiende.
  const okExiste = b.motor === 'mysql' && ACTIVAS_RDS.includes(b.estado);
  let rExiste;
  if (okExiste) rExiste = `«${b.id}» es MySQL ${b.version} en Amazon RDS: AWS se encarga de los parches y de los respaldos.`;
  else if (b.motor !== 'mysql') rExiste = `«${b.id}» usa ${b.motor}; el inventario se pidió en MySQL.`;
  else if (['creating', 'starting', 'rebooting', 'configuring-enhanced-monitoring'].includes(b.estado)) rExiste = `«${b.id}» todavía está en ${b.estado}; tarda unos 30 segundos.`;
  else rExiste = `«${b.id}» está en ${b.estado}: así no atiende al inventario.`;

  // Multi-AZ.
  const okMulti = Boolean(b.multiAz && b.zonaSecundaria);
  const replica = (estado.rds?.instancias ?? []).find((r) => r.rol === 'replica' && r.fuente === b.id);
  let rMulti;
  if (okMulti) rMulti = `«${b.id}» es Multi-AZ DB instance: la copia en espera vive en ${b.zonaSecundaria}. Si cae ${b.zona}, AWS cambia sola a la copia.`;
  else if (b.pendientes?.multiAz === true) rMulti = `El cambio a Multi-AZ de «${b.id}» quedó programado para la próxima ventana de mantenimiento: hoy la base sigue en una sola zona.`;
  else if (b.estado === 'modifying' && b.cambiosEnCurso?.multiAz) rMulti = `«${b.id}» se está modificando: el cambio a Multi-AZ tarda unos 10 segundos.`;
  else if (replica) rMulti = `«${b.id}» es Single-AZ: vive solo en ${b.zona}. Tu réplica de lectura «${replica.id}» está en ${replica.zona}, pero una réplica de lectura no es Multi-AZ: no toma el lugar de la principal sola.`;
  else rMulti = `«${b.id}» es Single-AZ: vive solo en ${b.zona}, sin copia en espera.`;

  // Privada: sin acceso público, en una VPC propia y en subredes sin camino a internet en 2 zonas.
  const subs = subredesDeBase(estado, b);
  const pub = subs.filter((id) => esSubredPublica(estado, id));
  const zonasBase = zonasDe(estado, subs);
  const okPrivada = b.publica === false && esPropia(estado, b.vpcId) && subs.length > 0 && !pub.length && zonasBase.length >= 2;
  let rPrivada;
  const conPublicas = pub.length ? `El DB subnet group de «${b.id}» (${b.grupoSubredes}) incluye ${lista(pub.map((id) => fmtSub(estado, id)))}, que son públicas.` : '';
  if (okPrivada) rPrivada = `«${b.id}» no tiene acceso público y vive en ${b.grupoSubredes}, solo con subredes privadas.`;
  else if (b.publica) rPrivada = `«${b.id}» tiene Public access: Yes: desde internet se puede intentar entrar.${conPublicas ? ` ${conPublicas}` : ''}`;
  else if (!esPropia(estado, b.vpcId)) rPrivada = `«${b.id}» vive en ${fmtVpcId(estado, b.vpcId)}, no en ${x.vpcNombre}: ahí todas las subredes son públicas.`;
  else if (pub.length) rPrivada = conPublicas;
  else rPrivada = `El DB subnet group de «${b.id}» (${b.grupoSubredes}) solo tiene subredes en ${y(zonasBase) || 'ninguna zona'}: la copia en espera no tendría otra zona.`;

  // La puerta: el 3306 solo desde el grupo de los servidores.
  const gruposDb = b.gruposSeguridad ?? [];
  const grupos = gruposDb.map((id) => grupoPorId(estado, id)).filter(Boolean);
  const propiosDb = grupos.filter((g) => !g.porDefecto);
  const conDefault = grupos.some((g) => g.porDefecto);
  const vpcBase = ctx.vpcMarea && b.vpcId === ctx.vpcMarea.id ? x.vpcNombre : 'su VPC';
  const nombresDb = lista((propiosDb.length ? propiosDb : grupos).map(fmtGrupo));
  const { web, servidores } = ctx;
  const nombresWeb = nombresDe(estado, web);
  const r3306 = reglasPuertoAjenas(estado, gruposDb, 3306);
  const conCidr = r3306.filter(({ r }) => esCidr(r.origen));
  const otros = r3306.filter(({ r }) => !esCidr(r.origen) && !web.includes(r.origen));
  const activa = ACTIVAS_RDS.includes(b.estado);
  const noLlegan = activa ? servidores.filter((i) => !conexionBase(estado, i.id, b.id).ok) : [];
  const okPuerta = web.length > 0 && r3306.length > 0 && !conCidr.length && !otros.length && !noLlegan.length;
  let rPuerta;
  if (okPuerta) {
    rPuerta = `${nombresDb} solo deja entrar el 3306 desde ${nombresWeb}${servidores.length && activa ? ` y tus ${servidores.length} servidores llegan a la base` : ''}.`;
    if (conDefault) rPuerta += ` También tiene el grupo default de ${vpcBase}, que solo deja entrar a recursos con ese mismo grupo; no estorba, pero lo más limpio es quitarlo.`;
  } else if (!web.length) rPuerta = SIN_PUERTAS_WEB;
  else if (grupos.length && !propiosDb.length) rPuerta = `La base solo usa el grupo default de ${vpcBase}: deja entrar a cualquier recurso con ese mismo grupo, no a tus servidores.`;
  else if (!r3306.length) rPuerta = `${nombresDb} no deja entrar a nadie por el 3306: tus servidores no le pueden hablar a la base.`;
  else if (conCidr.length) {
    const cidrs = sinRepetir(conCidr.map(({ r }) => r.origen));
    const esCasa = cidrs.includes(`${x.ipCasa}/32`);
    rPuerta = `${nombresDb} deja entrar el 3306 desde ${lista(cidrs)}${esCasa ? ', la IP de tu casa' : ''}, no desde el grupo de los servidores.`;
  } else if (otros.length) rPuerta = `La base solo deja entrar a ${nombresDe(estado, sinRepetir(otros.map(({ r }) => r.origen)))}, y tus servidores usan ${nombresWeb}.`;
  else rPuerta = `${noLlegan.length} de ${servidores.length} servidores no llegan al 3306 de «${b.id}» (por ejemplo ${noLlegan[0].id}).`;

  // Cifrada y con su retención.
  const okCifrada = b.cifrada === true;
  const rCifrada = okCifrada
    ? `«${b.id}» cifra sus datos y sus respaldos con KMS: un respaldo copiado fuera de la cuenta no se puede leer.`
    : `«${b.id}» guarda los datos sin cifrar: el inventario y los precios quedan legibles en cualquier copia.`;
  const okRetencion = Number(b.retencion) >= x.retencion;
  const rRetencion = okRetencion
    ? `«${b.id}» guarda respaldos automáticos de ${b.retencion} días: se puede regresar a cualquier momento de ese periodo.`
    : Number(b.retencion) > 0
      ? `«${b.id}» guarda respaldos automáticos de ${b.retencion} días; se pidieron ${x.retencion}.`
      : `«${b.id}» no guarda respaldos automáticos (0 días); se pidieron ${x.retencion}.`;

  return [
    check('existe', tExiste, 4, okExiste, rExiste),
    check('multiaz', tMultiaz, 5, okMulti, rMulti),
    check('privada', tPrivada, 5, okPrivada, rPrivada),
    check('puerta', tPuerta, 3, okPuerta, rPuerta),
    check('cifrada', tCifrada, 2, okCifrada, rCifrada),
    check('retencion', tRetencion, 3, okRetencion, rRetencion)
  ];
}

function checksInventario(estado, x, ctx) {
  if (ctx.base) return checksDeBase(estado, x, ctx, ctx.base);
  const otras = (estado.rds?.instancias ?? []).filter((b) => !['deleting', 'deleted'].includes(b.estado));
  const r = otras.length ? `Solo hay réplicas de lectura o miembros de un clúster (${lista(otras.map((b) => `«${b.id}»`))}): este punto se revisa en una base principal MySQL.` : SIN_BASE;
  return [
    check('existe', 'Una base Amazon RDS for MySQL lista para usarse', 4, false, r),
    check('multiaz', 'Despliegue Multi-AZ DB instance: una copia en espera en otra zona', 5, false, r),
    check('privada', 'Sin acceso público y solo en las subredes privadas', 5, false, r),
    check('puerta', 'Solo los servidores llegan al 3306 de la base, por su grupo de seguridad', 3, false, r),
    check('cifrada', 'La base está cifrada', 2, false, r),
    check('retencion', `Respaldos automáticos de ${x.retencion} días o más`, 3, false, r)
  ];
}

/* =========================================================== facturas */

function checksFacturas(estado, x) {
  const tExiste = `Un bucket llamado exactamente ${x.bucket}`;
  const tBloqueo = 'Todo el acceso público bloqueado (Block all public access)';
  const tVersionado = 'El versionado está activado';
  const eleccion = elegirBucket(estado, x.bucket, 'marea-fact');
  const b = eleccion.bucket;

  let rExiste;
  if (eleccion.exacto) rExiste = `Tu bucket se llama ${x.bucket}: los nombres de bucket son únicos en el mundo, por eso lleva tu sufijo.`;
  else if (b) rExiste = `Tu bucket se llama «${b.nombre}» y se pidió «${x.bucket}». El nombre de un bucket no se cambia; el bloqueo y el versionado se revisaron en «${b.nombre}».`;
  else {
    const nombres = (estado.buckets ?? []).map((z) => z.nombre);
    rExiste = nombres.length ? `Tus buckets: ${lista(nombres)}; ninguno se llama ${x.bucket}.` : SIN_BUCKET;
  }
  if (!b) {
    return [check('existe', tExiste, 3, false, rExiste), check('bloqueo', tBloqueo, 3, false, SIN_BUCKET), check('versionado', tVersionado, 3, false, SIN_BUCKET)];
  }

  const apagadas = BLOQUEOS.filter(([k]) => !b.bloqueoPublico?.[k]).map(([, n]) => n);
  const rBloqueo = apagadas.length
    ? `${b.nombre} tiene apagado el bloqueo público para: ${apagadas.join('; ')}. Con eso, un descuido con una política o un permiso puede dejar los CFDI a la vista de todo internet.`
    : `Las cuatro casillas del bloqueo público de ${b.nombre} están encendidas: aunque alguien se equivoque con una política, los CFDI no quedan a la vista.`;
  const okVersionado = b.versionado === 'Enabled';
  const rVersionado = okVersionado
    ? `${b.nombre} guarda versiones: si alguien borra o reemplaza una factura, la anterior sigue ahí.`
    : b.versionado === 'Suspended'
      ? `El versionado de ${b.nombre} está suspendido: las facturas nuevas ya no guardan versiones.`
      : `${b.nombre} no guarda versiones: una factura sobrescrita o borrada se pierde.`;
  return [check('existe', tExiste, 3, eleccion.exacto, rExiste), check('bloqueo', tBloqueo, 3, !apagadas.length, rBloqueo), check('versionado', tVersionado, 3, okVersionado, rVersionado)];
}

/* ========================================================= vigilancia */

function checksVigilancia(estado, x) {
  const tAlarma = `Una alarma de la CPU promedio del grupo de Auto Scaling, mayor a ${x.umbral} %`;
  const tAviso = `La alarma avisa al tema ${x.tema} cuando se activa`;
  const tMonto = `Un presupuesto de costo mensual de ${x.monto} USD`;
  const tAlerta = `Una alerta por correo cuando el gasto real (Actual) llegue al ${x.porcentaje} %`;
  const asgNombres = (estado.autoscaling?.grupos ?? []).filter((g) => g.estado === 'activo').map((g) => g.nombre);
  const temas = estado.sns?.temas ?? [];

  // La alarma (la del alumno que más cumple) y su aviso.
  const evaluarAlarma = (a) => {
    const ns = a.metrica?.namespace;
    const dim = a.metrica?.dimensiones ?? {};
    const llaves = Object.keys(dim);
    const okAlarma =
      ns === 'AWS/EC2' &&
      a.metrica?.nombre === 'CPUUtilization' &&
      llaves.length === 1 &&
      asgNombres.includes(dim.AutoScalingGroupName) &&
      a.estadistica === 'Average' &&
      ['GreaterThanThreshold', 'GreaterThanOrEqualToThreshold'].includes(a.comparacion) &&
      Number(a.umbral) === x.umbral;
    let rAlarma;
    if (okAlarma) rAlarma = `«${a.nombre}» vigila la CPU promedio de «${dim.AutoScalingGroupName}» (CPUUtilization por grupo): sirve aunque el grupo cambie de servidores.`;
    else if (ns !== 'AWS/EC2' || a.metrica?.nombre !== 'CPUUtilization') rAlarma = `«${a.nombre}» vigila ${ns} ${a.metrica?.nombre}, no la CPUUtilization de los servidores.`;
    else if (dim.InstanceId) rAlarma = `«${a.nombre}» vigila la CPUUtilization de un solo servidor (${dim.InstanceId}); se pidió la del grupo de Auto Scaling. Cuando el grupo lo reemplace, la alarma se queda mirando una máquina que ya no existe.`;
    else if (llaves.length !== 1 || !dim.AutoScalingGroupName) rAlarma = `«${a.nombre}» no vigila la CPU de un grupo de Auto Scaling (vigila ${lista(llaves.map((k) => `${k}=${dim[k]}`), 'todas las instancias juntas')}).`;
    else if (!asgNombres.includes(dim.AutoScalingGroupName)) rAlarma = asgNombres.length ? `«${a.nombre}» vigila «${dim.AutoScalingGroupName}», que no es ninguno de tus grupos activos (${lista(asgNombres.map((n) => `«${n}»`))}).` : `«${a.nombre}» vigila «${dim.AutoScalingGroupName}», y en tu cuenta no hay ningún grupo de Auto Scaling activo con ese nombre.`;
    else if (a.estadistica !== 'Average') rAlarma = `«${a.nombre}» usa ${a.estadistica}; se pidió la CPU promedio (Average).`;
    else if (!['GreaterThanThreshold', 'GreaterThanOrEqualToThreshold'].includes(a.comparacion)) rAlarma = `«${a.nombre}» usa la comparación ${a.comparacion}: no se activa cuando la CPU pasa de ${x.umbral} %.`;
    else rAlarma = `«${a.nombre}» se activa con ${a.umbral} %; se pidió al pasar de ${x.umbral} %.`;

    const arnsSns = (a.acciones?.ALARM ?? []).filter((arn) => String(arn).startsWith('arn:aws:sns:'));
    const bueno = arnsSns.find((arn) => temaConCorreo(estado, arn, x.correoSistemas));
    const okAviso = a.accionesActivas !== false && Boolean(bueno);
    const nombreTema = (arn) => temas.find((t) => t.arn === arn)?.nombre ?? arn;
    let rAviso;
    if (okAviso) rAviso = `Cuando «${a.nombre}» se active, publica en «${nombreTema(bueno)}» y sistemas recibe el correo. CloudWatch vigila; SNS avisa.`;
    else if (a.accionesActivas === false) rAviso = `Las acciones de «${a.nombre}» están desactivadas: aunque se active, no avisa a nadie.`;
    else if (!arnsSns.length) rAviso = `«${a.nombre}» no avisa a nadie cuando se activa: se pondría roja y sistemas no se enteraría.`;
    else rAviso = `«${a.nombre}» avisa a ${lista(arnsSns.map((arn) => `«${nombreTema(arn)}»`))}, que no tiene ${x.correoSistemas} confirmado: el aviso no le llega a sistemas.`;
    return [check('alarma', tAlarma, 8, okAlarma, rAlarma), check('aviso', tAviso, 5, okAviso, rAviso)];
  };
  const alarmas = alarmasPropias(estado);
  let checksAlarma;
  if (alarmas.length) checksAlarma = mejorPor(alarmas, evaluarAlarma).checks;
  else {
    const r = (estado.cloudwatch?.alarmas ?? []).length ? 'Las únicas alarmas son las que crea Auto Scaling para su política: no avisan a nadie.' : SIN_ALARMA;
    checksAlarma = [check('alarma', tAlarma, 8, false, r), check('aviso', tAviso, 5, false, r)];
  }

  // El presupuesto (el que más cumple) y su alerta.
  const evaluarPresupuesto = (b) => {
    const okMonto = b.tipo === 'COST' && b.periodo === 'MONTHLY' && Number(b.monto) === x.monto;
    let rMonto;
    if (okMonto) rMonto = `«${b.nombre}» compara el costo de cada mes contra ${x.monto} USD. Un presupuesto no detiene nada: avisa para que alguien decida a tiempo.`;
    else if (b.tipo !== 'COST') rMonto = `«${b.nombre}» es un ${TIPO_PRESUPUESTO[b.tipo] ?? b.tipo}, no de costo; la cooperativa habla de dinero (Cost budget).`;
    else if (b.periodo !== 'MONTHLY') rMonto = `«${b.nombre}» es ${PERIODO[b.periodo] ?? b.periodo}; la cooperativa autorizó un monto por mes.`;
    else rMonto = `«${b.nombre}» tiene ${b.monto} USD; la cooperativa autorizó ${x.monto} USD al mes.`;

    const alertas = b.alertas ?? [];
    const reales = alertas.filter((a) => alertaReal(b, a, x.porcentaje));
    const buena = reales.find((a) => (a.correos ?? []).length || a.temaSns);
    let rAlerta;
    if (buena) {
      const quien = (buena.correos ?? []).length ? `llega el correo a ${lista(buena.correos)}` : 'llega el aviso a su tema de SNS';
      rAlerta = `Cuando el gasto real llegue al ${x.porcentaje} % (${((Number(b.monto) * x.porcentaje) / 100).toFixed(2)} USD), ${quien}.`;
    } else if (!alertas.length) rAlerta = `«${b.nombre}» no tiene alertas: nadie se enteraría.`;
    else if (reales.length) rAlerta = `La alerta Actual al ${x.porcentaje} % de «${b.nombre}» no le manda el correo a nadie.`;
    else if (alertas.every((a) => a.disparador === 'FORECASTED')) rAlerta = 'Tus alertas son Forecasted: avisan si el pronóstico va a pasar el umbral, no cuando el gasto real llega.';
    else rAlerta = `Las alertas de «${b.nombre}» son: ${alertas.map((a) => `${DISPARO[a.disparador] ?? a.disparador} ${a.umbral}${(a.tipoUmbral ?? 'PERCENTAGE') === 'PERCENTAGE' ? ' %' : ' USD'}`).join(', ')}. Se pidió una Actual al ${x.porcentaje} %.`;
    return [check('monto', tMonto, 6, okMonto, rMonto), check('alerta', tAlerta, 8, Boolean(buena), rAlerta)];
  };
  const presupuestos = estado.costos?.presupuestos ?? [];
  const checksPresupuesto = presupuestos.length
    ? mejorPor(presupuestos, evaluarPresupuesto).checks
    : [check('monto', tMonto, 6, false, SIN_PRESUPUESTO), check('alerta', tAlerta, 8, false, SIN_PRESUPUESTO)];

  return [...checksAlarma, ...checksPresupuesto];
}

/* =============================================================== bono */

function checksEscala(estado, x, ctx) {
  const tPolitica = `Una política de target tracking que mantiene la CPU promedio cerca del ${x.objetivoCpu} %`;
  const tMaximo = 'Capacidad máxima de 4 a 10 servidores';
  const tCrecio = 'En la hora pico el grupo lanzó servidores de más por su cuenta';
  const { asg } = ctx;
  if (!asg) {
    const r = `${SIN_GRUPO} Es el bono opcional: no hacerlo no te quita puntos.`;
    return [check('politica', tPolitica, 4, false, r), check('maximo', tMaximo, 2, false, r), check('crecio', tCrecio, 2, false, r)];
  }
  const politicas = asg.politicas ?? [];
  const tt = politicas.filter((p) => p.tipo === 'TargetTrackingScaling');
  const activas = tt.filter((p) => p.habilitada !== false);
  const buena = activas.find((p) => p.metrica === 'ASGAverageCPUUtilization' && Math.abs(Number(p.objetivo) - x.objetivoCpu) <= 5);
  let rPolitica;
  if (buena) rPolitica = `«${asg.nombre}» tiene una política de target tracking de CPU promedio al ${buena.objetivo} %: crece cuando sube la carga y se encoge cuando baja.`;
  else if (!politicas.length) rPolitica = `«${asg.nombre}» no tiene ninguna política que lo haga crecer o encoger: con ${asg.deseado} ${asg.deseado === 1 ? 'servidor fijo' : 'servidores fijos'}, en Semana Santa se satura y el resto del año le sobra capacidad.`;
  else if (!tt.length) rPolitica = `Las políticas de «${asg.nombre}» son de tipo ${lista(sinRepetir(politicas.map((p) => p.tipo)))}; se pidió target tracking.`;
  else if (!activas.length) rPolitica = `La política de target tracking de «${asg.nombre}» está deshabilitada.`;
  else {
    const cpu = activas.find((p) => p.metrica === 'ASGAverageCPUUtilization');
    rPolitica = cpu
      ? `La política mantiene la CPU cerca del ${cpu.objetivo} %; se pidió cerca del ${x.objetivoCpu} %.`
      : `La política de «${asg.nombre}» sigue ${activas[0].metrica}; se pidió la CPU promedio.`;
  }

  const okMaximo = asg.max >= 4 && asg.max <= 10;
  const rMaximo = okMaximo
    ? `«${asg.nombre}» puede llegar a ${asg.max} servidores: espacio para Semana Santa sin un gasto sin tope.`
    : `«${asg.nombre}» tiene máximo ${asg.max}${asg.max < 4 ? ': casi no tiene a dónde crecer' : ': un error de carga podría lanzar demasiados servidores'}.`;

  const okCrecio = crecioPorPolitica(estado, asg);
  let rCrecio;
  if (okCrecio) rCrecio = `«${asg.nombre}» lanzó servidores de más porque su política lo pidió durante la hora pico: eso es elasticidad. Cuando baje la carga, los quitará solo.`;
  else if (asg.horaPico && reloj.ahora() < asg.horaPico.hasta) rCrecio = 'La hora pico está corriendo: el grupo necesita unos 30 segundos arriba de la meta antes de crecer.';
  else if (!activas.length) rCrecio = `Sin una política que lo haga crecer, «${asg.nombre}» no lanza servidores de más aunque suba la carga.`;
  else if (asg.max <= asg.min) rCrecio = `«${asg.nombre}» tiene máximo ${asg.max} y mínimo ${asg.min}: no tiene a dónde crecer.`;
  else rCrecio = `Todavía no se ve que «${asg.nombre}» haya crecido por su política.`;
  return [check('politica', tPolitica, 4, Boolean(buena), rPolitica), check('maximo', tMaximo, 2, okMaximo, rMaximo), check('crecio', tCrecio, 2, okCrecio, rCrecio)];
}

/* ============================================================== revisar */

export function revisar(estadoOriginal, datos) {
  const estado = preparar(estadoOriginal);
  const x = datosLab(datos);
  const ctx = contexto(estado, x);
  return armar(LAB.tareas(datos), {
    puertas: checksPuertas(estado, x, ctx),
    servidores: checksServidores(estado, x, ctx),
    inventario: checksInventario(estado, x, ctx),
    facturas: checksFacturas(estado, x),
    vigilancia: checksVigilancia(estado, x),
    escala: checksEscala(estado, x, ctx)
  });
}

/* ============================================================= solución */

/**
 * La cuenta resuelta, hecha solo con acciones del modelo (como en la consola).
 * El reloj del modelo avanza de 2 en 2 segundos mientras «el alumno» espera
 * (así el grupo, los health checks, la base y la hora pico ven pasar sus
 * periodos) y al final vuelve a ser el de verdad.
 *
 * `o` (opcional) arma los caminos alternos y los errores de los escenarios
 * (src/rubricas/escenarios/simulacro-final-2.js); sin `o`, la solución completa
 * con el bono:
 *   sinBono            sin política ni hora pico, y máximo 2 (los 3 puntos del bono fallan)
 *   saludEc2           el grupo con EC2 health checks
 *   sinDestinos        el grupo sin grupo de destino
 *   nuevoLb            el grupo con «Attach to a new load balancer» (balanceador y grupo de destino pedidos-asg-1, grupo default)
 *   asgPrivadas        el grupo en las dos subredes privadas
 *   unaZona            el grupo en una sola subred (mínimo 2)
 *   versionLatest      una versión 2 de la plantilla y el grupo en $Latest
 *   sgPlantillaDefault la plantilla con el grupo default de marea-vpc
 *   sgWebNuevo         un grupo nuevo para los servidores (80 desde el balanceador) y marea-web-sg sin tocar;
 *                      en marea-db-sg el 3306 pasa a venir del grupo nuevo, salvo con dbSgSinCambiar
 *   userDataOtro       el script de otro alumno
 *   sinRolEnPlantilla  la plantilla sin rol; al final, el rol puesto a mano en cada servidor
 *   rolFull            la plantilla con un rol nuevo que tiene AmazonS3FullAccess; rolVacio: un rol nuevo sin políticas
 *   singleAz           la base Single-AZ
 *   basePublica        la base con Public access: Yes
 *   baseSgNuevo        la base con «Create new» en el grupo de seguridad (3306 desde la IP de casa)
 *   baseSinGrupoSubredes la base con «Create new DB Subnet Group» (todas las subredes)
 *   sgDefaultEnBase    la base con [default, marea-db-sg]; soloDefaultEnBase: solo con default
 *   retencion          los días de respaldo
 *   bucketMalEscrito   el bucket como marea-factura-<sufijo>; sinVersionado; cifradoBucket ('SSE-KMS')
 *   comparacion        la comparación de la alarma
 *   alertaAbsoluta     la alerta en USD (ABSOLUTE_VALUE) y a otro correo; alertaPronostico: FORECASTED
 *   umbralAlerta       otro porcentaje para la alerta Actual
 *   monto              otro monto del presupuesto; periodo: otro periodo ('ANNUALLY'…)
 */
export function solucion(datos, o = {}) {
  const x = datosLab(datos);
  const e = LAB.estadoInicial(datos);
  const original = reloj.ahora;
  let t = original();
  reloj.ahora = () => t;
  const esperar = (ms) => {
    const fin = t + ms;
    while (t < fin) {
      t = Math.min(fin, t + 2000);
      avanzar(e, t);
    }
  };
  const tcp = (puerto, origen) => ({ protocolo: 'tcp', desde: puerto, hasta: puerto, origen });
  try {
    const vpc = e.vpcs.find((v) => !v.porDefecto && v.cidr === x.vpcCidr);
    const sub = (cidr) => e.subredes.find((s) => s.vpcId === vpc.id && s.cidr === cidr).id;
    const publicas = x.publicas.map(sub);
    const privadas = x.privadas.map(sub);
    const sg = (nombre) => e.gruposSeguridad.find((g) => g.nombre === nombre && g.vpcId === vpc.id);
    const sgAlb = sg(x.sgAlb);
    const sgWeb = sg(x.sgWeb);
    const sgDb = sg(x.sgDb);
    const sgDefault = e.gruposSeguridad.find((g) => g.vpcId === vpc.id && g.porDefecto);
    const tg = e.elb.gruposDestino.find((g) => g.nombre === x.tg);

    // puertas: el 80 solo desde el balanceador y sin SSH (o un grupo nuevo para los servidores)
    let sgServidores = sgWeb;
    if (o.sgWebNuevo) {
      sgServidores = crearGrupoSeguridad(e, { nombre: 'pedidos-web-sg', descripcion: 'Servidores de pedidos: HTTP solo desde el balanceador', vpcId: vpc.id, entrada: [tcp(80, sgAlb.id)] });
      if (!o.dbSgSinCambiar) editarReglasSg(e, sgDb.id, 'entrada', [tcp(3306, sgServidores.id)]);
    } else {
      editarReglasSg(e, sgWeb.id, 'entrada', [tcp(80, sgAlb.id)]);
    }

    // servidores: plantilla con el rol y el grupo conectado a pedidos-tg
    let rol = x.rol;
    if (o.rolFull) rol = crearRol(e, { nombre: 'marea-ec2-completo', servicio: 'ec2.amazonaws.com', politicas: ['AmazonS3FullAccess'] }).nombre;
    if (o.rolVacio) rol = crearRol(e, { nombre: 'marea-ec2-vacio', servicio: 'ec2.amazonaws.com', politicas: [] }).nombre;
    const datosPlantilla = {
      ami: 'al2023',
      tipo: 't3.micro',
      gruposSeguridad: [o.sgPlantillaDefault ? sgDefault.id : sgServidores.id],
      userData: o.userDataOtro ? x.userData.replace(x.textoPagina, 'muelle zz0000') : x.userData,
      perfilIam: o.sinRolEnPlantilla ? null : rol
    };
    const plantilla = crearPlantillaLanzamiento(e, { nombre: x.plantilla, descripcion: 'Servidor de pedidos', datos: datosPlantilla });
    if (o.versionLatest) crearVersionPlantilla(e, plantilla.id, { descripcion: 'Servidor de pedidos (v2)', datos: datosPlantilla });
    // «Attach to a new load balancer» del asistente: grupo de destino y balanceador nuevos, con el grupo default de la VPC.
    let destino = tg;
    if (o.nuevoLb) {
      destino = crearGrupoDestino(e, { nombre: `${x.asg}-1`, tipoDestino: 'instance', protocolo: 'HTTP', puerto: 80, vpcId: vpc.id });
      crearBalanceador(e, { nombre: `${x.asg}-1`, tipo: 'application', esquema: 'internet-facing', vpcId: vpc.id, subredes: publicas, gruposSeguridad: [sgDefault.id], oyentes: [{ protocolo: 'HTTP', puerto: 80, tgArn: destino.arn }] });
    }
    crearGrupoAutoScaling(e, {
      nombre: x.asg,
      plantillaId: plantilla.id,
      version: o.versionLatest ? '$Latest' : '$Default',
      subredes: o.unaZona ? [publicas[0]] : o.asgPrivadas ? privadas : publicas,
      gruposDestino: o.sinDestinos ? [] : [destino.arn],
      tipoSalud: o.saludEc2 ? 'EC2' : 'ELB',
      gracia: 300,
      min: 2,
      deseado: 2,
      max: o.sinBono ? 2 : 4,
      politica: o.sinBono ? null : { nombre: 'cpu-objetivo', metrica: 'ASGAverageCPUUtilization', objetivo: x.objetivoCpu }
    });

    // inventario: MySQL Multi-AZ privada sobre lo que dejó el técnico
    const gruposBase = o.baseSgNuevo ? [] : o.soloDefaultEnBase ? [sgDefault.id] : o.sgDefaultEnBase ? [sgDefault.id, sgDb.id] : [sgDb.id];
    crearBaseRds(e, {
      metodo: 'standard',
      motor: 'mysql',
      plantilla: 'devtest',
      despliegue: o.singleAz ? 'single' : 'multiaz',
      id: x.db,
      usuario: 'admin',
      contrasena: 'MareaAlta2026',
      clase: 'db.t3.micro',
      almacenamiento: { tipo: 'gp3', gib: 20, autoescalado: true, maximo: 100 },
      vpcId: vpc.id,
      grupoSubredes: o.baseSinGrupoSubredes ? null : x.grupoDb,
      publica: Boolean(o.basePublica),
      gruposSeguridad: gruposBase,
      ...(o.baseSgNuevo ? { nuevoGrupo: 'inventario-marea-sg' } : {}),
      cifrada: true,
      retencion: o.retencion ?? x.retencion
    });

    // facturas: bloqueo (por omisión) y versionado
    crearBucket(e, { nombre: o.bucketMalEscrito ? x.bucket.replace('marea-facturas-', 'marea-factura-') : x.bucket, versionado: !o.sinVersionado, ...(o.cifradoBucket ? { cifrado: o.cifradoBucket } : {}) });

    // vigilancia: la alarma de CPU del grupo al tema y el presupuesto con su alerta real
    const tema = e.sns.temas.find((tt) => tt.nombre === x.tema);
    crearAlarma(e, {
      nombre: 'pedidos-cpu-alta',
      metrica: { namespace: 'AWS/EC2', nombre: 'CPUUtilization', dimensiones: { AutoScalingGroupName: x.asg } },
      estadistica: 'Average',
      periodo: 60,
      comparacion: o.comparacion ?? 'GreaterThanThreshold',
      umbral: x.umbral,
      evaluaciones: 1,
      acciones: { ALARM: [tema.arn] }
    });
    const monto = o.monto ?? x.monto;
    const alerta = o.alertaAbsoluta
      ? { umbral: (monto * x.porcentaje) / 100, tipoUmbral: 'ABSOLUTE_VALUE', disparador: 'ACTUAL', correos: ['contabilidad@mareaalta.mx'] }
      : { umbral: o.umbralAlerta ?? x.porcentaje, tipoUmbral: 'PERCENTAGE', disparador: o.alertaPronostico ? 'FORECASTED' : 'ACTUAL', correos: [x.correoTesoreria] };
    crearPresupuesto(e, { nombre: x.presupuesto, tipo: 'COST', periodo: o.periodo ?? 'MONTHLY', monto, alertas: [alerta] });

    // Que todo arranque: los servidores healthy y la base available.
    esperar(2 * 60_000);
    if (!o.sinBono) {
      // bono: la hora pico (crece por su política)
      simularCargaAsg(e, x.asg, { cpu: 90, minutos: 12 });
      esperar(3 * 60_000);
    }
    // El rol puesto a mano en los servidores ya lanzados (después de la última espera: spec-comun §8).
    if (o.sinRolEnPlantilla) {
      const g = e.autoscaling.grupos.find((z) => z.nombre === x.asg);
      for (const m of g.instancias.filter((z) => z.ciclo === 'InService')) cambiarRolInstancia(e, m.id, x.rol);
    }
    return e;
  } finally {
    reloj.ahora = original;
  }
}
