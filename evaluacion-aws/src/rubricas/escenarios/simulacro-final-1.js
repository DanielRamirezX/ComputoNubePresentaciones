// Escenarios de prueba del simulacro final 1 (alternativas válidas y errores
// comunes). Los corre `npm run verificar` (src/rubricas/verificar-labs.js)
// para los 5 alumnos de ejemplo. Solo este archivo es del simulacro 1: nadie
// más tiene que tocar verificar-labs.js para agregar o cambiar un caso.
//
// Son los «Casos de prueba» de spec-simulacro-final-1.md §10: los caminos
// válidos deben dar 100 y cada error típico pierde exactamente los puntos que
// dice. Los errores parten de la solución sin bono (lo requerido completo vale
// 100), salvo E25, que trae el bono para ver que compensa. Además, unas
// cuentas «a medias» que recorren las ramas de diagnóstico de la retro.
//
// LA FORMA (la misma de ESCENARIOS en verificar-labs.js, con cuatro campos más)
//
//   export function construir(d, o = {}) { … return estado; }   // OPCIONAL (aquí no se usa)
//   export const CASOS = [caso, …];                             // obligatorio
//
// Sin `construir`, cada caso parte de `solucion(d, o)` de la rúbrica (con las
// banderas sinBono, saludEc2, basePublica, clase, vpcPorOmision,
// sinRolEnPlantilla, sgDefaultEnBase, soloDefaultEnBase, asgPrivadas,
// albNuevoDesdeAsg, sgAlbCorregido, cidr, otroSufijo, retencion, replica), o de
// `LAB.estadoInicial(d)` si el caso dice `desde: 'inicial'`.
//
// Cada caso:
//   nombre     texto, obligatorio. Empieza con «ERROR» si es un error común.
//   desde      'solucion' (por omisión) o 'inicial'.
//   o          las banderas que recibe `solucion(d, o)`.
//   cambiar    (e, d, o) => { … }: cambia la cuenta ya construida con funciones
//              del modelo. Lo que toca servidores ya lanzados va como bandera
//              de `solucion` (spec-comun §8).
//   obtenidos  la calificación EXACTA que debe dar.
//   minimo / maximo, fallan / pasan, exacto (fallan es la lista COMPLETA; sin
//   el bono, sus checks también fallan y van en la lista), retro.
//
// Además, por ser simulacro, ningún `texto` ni `retro` de ningún check de esas
// cuentas puede traer «→», «clic», «pestaña», «botón» o «menú» (la regla de
// recetas, `recetaEn`). Este archivo NO debe importar verificar-labs.js (lo
// carga con await y se quedaría esperando a sí mismo).

import {
  adjuntarPoliticasRol,
  cambiarAccionesAlarmas,
  confirmarSuscripcion,
  crearBalanceador,
  crearPoliticaEscalado,
  crearPresupuesto,
  crearSuscripcion,
  crearTema,
  crearVersionPlantilla,
  crearVpcCompleta,
  editarAlarma,
  editarBloqueoPublico,
  editarGrupoAutoScaling,
  editarPresupuesto,
  editarReglaCiclo,
  editarReglasSg,
  eliminarPresupuesto,
  quitarPoliticaRol
} from '../../../public/consola/modelo.js';
import { esSubredPublica } from '../../../public/consola/red.js';
import { datosLab } from '../../../public/labs/simulacro-final-1.js';

/* ============================================================ ayudas */

const BONO = ['escala/politica', 'escala/maximo', 'escala/crecio'];
const TODOS = [
  'red/vpc', 'red/publicas', 'red/privadas',
  'puertas/alb-abierto', 'puertas/web-solo-alb', 'puertas/db-solo-web', 'puertas/sin-ssh',
  'acceso/minimo', 'acceso/servidores', 'acceso/futuros',
  'portal/alb', 'portal/plantilla', 'portal/asg', 'portal/salud', 'portal/sanos', 'portal/pagina', 'portal/en-su-red',
  'pedidos/existe', 'pedidos/dos-zonas', 'pedidos/privada', 'pedidos/cifrada', 'pedidos/retencion',
  'certificados/bloqueo', 'certificados/archivo', 'certificados/clase', 'certificados/sin-borrar',
  'vigilancia/alarma', 'vigilancia/aviso', 'vigilancia/monto', 'vigilancia/alerta',
  ...BONO
];
const SIN_BONO = { sinBono: true };
const REGLA = 'certificados-a-archivo';
const ALARMA = 'portal-cpu-alta';

const tcp = (puerto, origen) => ({ protocolo: 'tcp', desde: puerto, hasta: puerto, origen });
const sg = (e, nombre) => e.gruposSeguridad.find((g) => g.nombre === nombre);
const vpcDe = (e, d) => e.vpcs.find((v) => !v.porDefecto && v.cidr === d.vpcCidr);
const asgDe = (e, d) => e.autoscaling.grupos.find((g) => g.nombre === datosLab(d).asg);
const plantillaDe = (e, d) => e.autoscaling.plantillas.find((p) => p.nombre === datosLab(d).plantilla);

/** Cambia la regla de ciclo de vida de la solución (lo que no se diga se queda igual). */
function regla(e, d, cambios) {
  const x = datosLab(d);
  const r = e.buckets.find((b) => b.nombre === x.bucket).ciclo.find((z) => z.nombre === REGLA);
  editarReglaCiclo(e, x.bucket, REGLA, { nombre: REGLA, prefijo: r.prefijo, transiciones: r.transiciones, expiracionDias: r.expiracionDias, ...cambios });
}

/** Cambia la alarma de la solución (Edit pide todo otra vez: lo que no se diga se queda igual). */
function alarma(e, cambios) {
  const a = e.cloudwatch.alarmas.find((z) => z.nombre === ALARMA);
  editarAlarma(e, ALARMA, {
    metrica: { namespace: a.metrica.namespace, nombre: a.metrica.nombre, dimensiones: a.metrica.dimensiones },
    estadistica: a.estadistica,
    periodo: a.periodo,
    comparacion: a.comparacion,
    umbral: a.umbral,
    evaluaciones: a.evaluaciones,
    puntos: a.puntos,
    acciones: a.acciones,
    ...cambios
  });
}

/** Cambia las alertas del presupuesto de la solución. */
const alertas = (e, d, lista) => editarPresupuesto(e, datosLab(d).presupuesto, { alertas: lista });

/** Reemplaza las reglas de entrada de un grupo de seguridad de la solución. */
const entrada = (e, nombre, reglas) => editarReglasSg(e, sg(e, nombre).id, 'entrada', reglas);

/** La política del bono (target tracking de CPU a la meta de la tarea), sin la hora pico. */
const politicaCpu = (e, d) =>
  crearPoliticaEscalado(e, datosLab(d).asg, { nombre: 'cpu-objetivo', tipo: 'TargetTrackingScaling', metrica: 'ASGAverageCPUUtilization', objetivo: datosLab(d).objetivoCpu });

/** Cambia las políticas del rol de la solución por estas. */
function politicasRol(e, d, politicas) {
  const x = datosLab(d);
  quitarPoliticaRol(e, x.rol, x.politica);
  adjuntarPoliticasRol(e, x.rol, politicas);
}

/** El 22 de los servidores abierto a algo, además del 80 desde el balanceador. */
const sshDesde = (e, d, origen) => {
  const x = datosLab(d);
  entrada(e, x.sgWeb, [tcp(80, sg(e, x.sgAlb).id), tcp(22, typeof origen === 'function' ? origen(e, x) : origen)]);
};

/* ============================================================ casos */

export const CASOS = [
  /* ---------------------------------------------- caminos válidos: 100 */
  {
    nombre: 'el grupo de Auto Scaling en las subredes privadas (1)',
    o: { ...SIN_BONO, asgPrivadas: true },
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'el rol puesto a mano en cada servidor y una versión 2 de la plantilla con el rol, el grupo en $Latest (2)',
    o: { ...SIN_BONO, sinRolEnPlantilla: true },
    cambiar: (e, d) => {
      const p = plantillaDe(e, d);
      const v1 = p.versiones.find((v) => v.numero === 1);
      crearVersionPlantilla(e, p.id, { descripcion: 'Con el rol', datos: { ...v1.datos, perfilIam: datosLab(d).rol } });
      editarGrupoAutoScaling(e, datosLab(d).asg, { version: '$Latest' });
    },
    obtenidos: 100,
    fallan: BONO,
    exacto: true,
    retro: { 'acceso/futuros': 'La versión 2' }
  },
  {
    nombre: 'el rol puesto a mano y una versión 2 predeterminada con el rol, el grupo en $Default (2)',
    o: { ...SIN_BONO, sinRolEnPlantilla: true },
    cambiar: (e, d) => {
      const p = plantillaDe(e, d);
      const v1 = p.versiones.find((v) => v.numero === 1);
      crearVersionPlantilla(e, p.id, { descripcion: 'Con el rol', datos: { ...v1.datos, perfilIam: datosLab(d).rol }, predeterminada: true });
    },
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'el 22 de los servidores solo desde el bloque de la VPC (3)',
    o: SIN_BONO,
    cambiar: (e, d) => sshDesde(e, d, d.vpcCidr),
    obtenidos: 100,
    fallan: BONO,
    exacto: true,
    retro: { 'puertas/sin-ssh': 'que no es internet' }
  },
  {
    nombre: 'el 22 de los servidores solo desde el grupo del balanceador (3)',
    o: SIN_BONO,
    cambiar: (e, d) => sshDesde(e, d, (z, x) => sg(z, x.sgAlb).id),
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'el 22 de los servidores solo desde la IP de casa, /32 (4)',
    o: SIN_BONO,
    cambiar: (e, d) => sshDesde(e, d, `${d.ipCasa}/32`),
    obtenidos: 100,
    fallan: BONO,
    exacto: true,
    retro: { 'puertas/sin-ssh': 'Solo dejas el 22 a una IP' }
  },
  {
    nombre: 'el ciclo de vida con Standard-IA a 30 días y la clase de archivo el día de la tarea (5)',
    o: SIN_BONO,
    cambiar: (e, d) => regla(e, d, { transiciones: [{ dias: 30, clase: 'STANDARD_IA' }, { dias: datosLab(d).diasArchivo, clase: 'DEEP_ARCHIVE' }] }),
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'el ciclo de vida con expiración a los 1825 días (6)',
    o: SIN_BONO,
    cambiar: (e, d) => regla(e, d, { expiracionDias: 1825 }),
    obtenidos: 100,
    fallan: BONO,
    exacto: true,
    retro: { 'certificados/sin-borrar': 'el día 1825' }
  },
  {
    nombre: 'la alerta del presupuesto en dólares (ABSOLUTE_VALUE) equivalente al porcentaje (7)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      alertas(e, d, [{ umbral: (x.monto * x.porcentaje) / 100, tipoUmbral: 'ABSOLUTE_VALUE', disparador: 'ACTUAL', correos: [x.correoAdmin] }]);
    },
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    // Solo cambia algo para los alumnos con porcentaje 85 (la plantilla «mensual» trae 85 % Actual); a los demás no se les toca.
    nombre: 'con porcentaje 85: el presupuesto hecho con la plantilla mensual (8)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      if (x.porcentaje !== 85) return;
      eliminarPresupuesto(e, x.presupuesto);
      crearPresupuesto(e, { nombre: x.presupuesto, plantilla: 'mensual', monto: x.monto, correos: [x.correoAdmin] });
    },
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'la alarma con «mayor o igual» (GreaterThanOrEqualToThreshold) (9)',
    o: SIN_BONO,
    cambiar: (e) => alarma(e, { comparacion: 'GreaterThanOrEqualToThreshold' }),
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'el rol con AmazonS3ReadOnlyAccess y AmazonSSMManagedInstanceCore (10)',
    o: SIN_BONO,
    cambiar: (e, d) => adjuntarPoliticasRol(e, datosLab(d).rol, ['AmazonSSMManagedInstanceCore']),
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'la base con retención de 35 días (11)',
    o: { ...SIN_BONO, retencion: 35 },
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'un segundo balanceador, internal y sin oyentes, más nuevo que el del portal (12)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      const vpc = vpcDe(e, d);
      const privadas = e.subredes.filter((s) => s.vpcId === vpc.id && !esSubredPublica(e, s.id)).map((s) => s.id);
      crearBalanceador(e, { nombre: 'surco-interno', tipo: 'application', esquema: 'internal', vpcId: vpc.id, subredes: privadas, gruposSeguridad: [sg(e, x.sgDb).id], oyentes: [] });
    },
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'la alarma avisa a un tema nuevo con el correo de TI confirmado (13)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      const tema = crearTema(e, { nombre: 'avisos-portal', nombreMostrar: 'Portal El Surco' });
      const sub = crearSuscripcion(e, { temaArn: tema.arn, protocolo: 'email', endpoint: x.correoTi });
      confirmarSuscripcion(e, sub.arn);
      alarma(e, { acciones: { ALARM: [tema.arn] } });
    },
    obtenidos: 100,
    fallan: BONO,
    exacto: true,
    retro: { 'vigilancia/aviso': 'avisos-portal' }
  },
  {
    nombre: 'el grupo de la base con «All traffic» desde el grupo de los servidores (14)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      entrada(e, x.sgDb, [{ protocolo: '-1', desde: null, hasta: null, origen: sg(e, x.sgWeb).id }]);
    },
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    nombre: 'la base con [default, surco-db-sg], como la deja el formulario de RDS (15)',
    o: { ...SIN_BONO, sgDefaultEnBase: true },
    obtenidos: 100,
    fallan: BONO,
    exacto: true,
    retro: { 'puertas/db-solo-web': 'también tiene el grupo default' }
  },
  {
    nombre: 'balanceador y target group creados con «Attach to a new load balancer», con su grupo de seguridad corregido (16)',
    o: { ...SIN_BONO, albNuevoDesdeAsg: true },
    obtenidos: 100,
    fallan: BONO,
    exacto: true
  },
  {
    // El grupo queda con máximo 4 (como en la práctica): sin política, el máximo no suma por sí solo.
    nombre: 'sin hacer el bono: lo requerido completo da 100 (17)',
    o: SIN_BONO,
    obtenidos: 100,
    fallan: BONO,
    exacto: true,
    retro: { 'escala/maximo': 'se revisa junto con ella' }
  },
  {
    nombre: 'la solución completa, con el bono: todo bien',
    obtenidos: 100,
    fallan: [],
    exacto: true,
    retro: { 'escala/crecio': 'lanzó servidores de más' }
  },

  /* ------------------------------------- errores típicos (sin el bono) */
  {
    nombre: 'ERROR la VPC con otro bloque, todo lo demás en ella (E1)',
    o: { ...SIN_BONO, cidr: '172.20.0.0/16' },
    obtenidos: 97,
    fallan: ['red/vpc', ...BONO],
    exacto: true,
    retro: { 'red/vpc': '172.20.0.0/16' }
  },
  {
    nombre: 'ERROR todo en la VPC por omisión, la base con el grupo de subredes automático (E2)',
    o: { ...SIN_BONO, vpcPorOmision: true },
    obtenidos: 85,
    fallan: ['red/vpc', 'red/publicas', 'red/privadas', 'portal/en-su-red', 'pedidos/privada', ...BONO],
    exacto: true,
    retro: { 'portal/en-su-red': 'Tu balanceador y tu grupo de servidores viven en', 'pedidos/privada': 'la VPC que trae toda cuenta' }
  },
  {
    nombre: 'ERROR el 80 de los servidores desde 0.0.0.0/0 y no desde el balanceador (E3)',
    o: SIN_BONO,
    cambiar: (e, d) => entrada(e, datosLab(d).sgWeb, [tcp(80, '0.0.0.0/0')]),
    obtenidos: 95,
    fallan: ['puertas/web-solo-alb', ...BONO],
    exacto: true,
    retro: { 'puertas/web-solo-alb': 'que conozca la IP de un servidor' }
  },
  {
    nombre: 'ERROR el grupo de la base con la regla de «Create new» de RDS, el puerto desde la IP de casa (E4)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      entrada(e, x.sgDb, [tcp(3306, sg(e, x.sgWeb).id), tcp(3306, `${d.ipCasa}/32`)]);
    },
    obtenidos: 96,
    fallan: ['puertas/db-solo-web', ...BONO],
    exacto: true,
    retro: { 'puertas/db-solo-web': 'es la IP de tu casa' }
  },
  {
    nombre: 'ERROR la base solo con el grupo default de la VPC (E5)',
    o: { ...SIN_BONO, soloDefaultEnBase: true },
    obtenidos: 96,
    fallan: ['puertas/db-solo-web', ...BONO],
    exacto: true,
    retro: { 'puertas/db-solo-web': 'solo usa el grupo default' }
  },
  {
    nombre: 'ERROR el rol solo puesto a mano en los servidores, la plantilla sin rol (E6)',
    o: { ...SIN_BONO, sinRolEnPlantilla: true },
    obtenidos: 98,
    fallan: ['acceso/futuros', ...BONO],
    exacto: true,
    retro: { 'acceso/futuros': 'Tus servidores de hoy ya tienen rol' }
  },
  {
    nombre: 'ERROR el rol con AmazonS3FullAccess (E7)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      quitarPoliticaRol(e, x.rol, x.politica);
      adjuntarPoliticasRol(e, x.rol, ['AmazonS3FullAccess']);
    },
    obtenidos: 97,
    fallan: ['acceso/minimo', ...BONO],
    exacto: true,
    retro: { 'acceso/minimo': 'borrar o cambiar' }
  },
  {
    nombre: 'ERROR el grupo solo con las revisiones de EC2 (E8)',
    o: { ...SIN_BONO, saludEc2: true },
    obtenidos: 97,
    fallan: ['portal/salud', ...BONO],
    exacto: true,
    retro: { 'portal/salud': 'solo se fija en que la máquina esté encendida' }
  },
  {
    nombre: 'ERROR la base Single-AZ con una réplica de lectura en la otra zona (E9)',
    o: { ...SIN_BONO, replica: true },
    obtenidos: 95,
    fallan: ['pedidos/dos-zonas', ...BONO],
    exacto: true,
    retro: { 'pedidos/dos-zonas': 'réplica de lectura' }
  },
  {
    nombre: 'ERROR la base con dirección pública, en el grupo de las privadas (E10)',
    o: { ...SIN_BONO, basePublica: true },
    obtenidos: 96,
    fallan: ['pedidos/privada', ...BONO],
    exacto: true,
    retro: { 'pedidos/privada': 'tiene dirección pública' }
  },
  {
    nombre: 'ERROR el ciclo de vida a Glacier Flexible Retrieval el día de la tarea (E11)',
    o: { ...SIN_BONO, clase: 'GLACIER' },
    obtenidos: 98,
    fallan: ['certificados/clase', ...BONO],
    exacto: true,
    retro: { 'certificados/clase': 'en minutos u horas' }
  },
  {
    nombre: 'ERROR el ciclo de vida a la clase correcta, pero otro día (E12)',
    o: SIN_BONO,
    cambiar: (e, d) => regla(e, d, { transiciones: [{ dias: datosLab(d).diasArchivo + 30, clase: 'DEEP_ARCHIVE' }] }),
    obtenidos: 98,
    fallan: ['certificados/archivo', ...BONO],
    exacto: true
  },
  {
    nombre: 'ERROR el ciclo de vida borra los certificados a los 365 días (E13)',
    o: SIN_BONO,
    cambiar: (e, d) => regla(e, d, { expiracionDias: 365 }),
    obtenidos: 98,
    fallan: ['certificados/sin-borrar', ...BONO],
    exacto: true,
    retro: { 'certificados/sin-borrar': 'el día 365' }
  },
  {
    nombre: 'ERROR solo 2 de las 4 protecciones del bloqueo público (E14)',
    o: SIN_BONO,
    cambiar: (e, d) => editarBloqueoPublico(e, datosLab(d).bucket, { aclsNuevas: false, aclsCualquiera: false, politicasNuevas: true, politicasCualquiera: true }),
    obtenidos: 96,
    fallan: ['certificados/bloqueo', ...BONO],
    exacto: true,
    retro: { 'certificados/bloqueo': '(las que faltan cubren los permisos ACL)' }
  },
  {
    nombre: 'ERROR la alarma vigila un solo servidor (InstanceId), con la misma acción (E15)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const id = asgDe(e, d).instancias.find((m) => m.ciclo === 'InService').id;
      alarma(e, { metrica: { namespace: 'AWS/EC2', nombre: 'CPUUtilization', dimensiones: { InstanceId: id } } });
    },
    obtenidos: 95,
    fallan: ['vigilancia/alarma', ...BONO],
    exacto: true,
    retro: { 'vigilancia/alarma': 'vigila un solo servidor' }
  },
  {
    nombre: 'ERROR la alerta del presupuesto solo sobre el pronóstico (E16)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      alertas(e, d, [{ umbral: x.porcentaje, tipoUmbral: 'PERCENTAGE', disparador: 'FORECASTED', correos: [x.correoAdmin] }]);
    },
    obtenidos: 96,
    fallan: ['vigilancia/alerta', ...BONO],
    exacto: true,
    retro: { 'vigilancia/alerta': 'el pronóstico' }
  },
  {
    nombre: 'ERROR la alerta del presupuesto a otro correo (E17)',
    o: SIN_BONO,
    cambiar: (e, d) => alertas(e, d, [{ umbral: datosLab(d).porcentaje, tipoUmbral: 'PERCENTAGE', disparador: 'ACTUAL', correos: ['contador@elsurco.mx'] }]),
    obtenidos: 96,
    fallan: ['vigilancia/alerta', ...BONO],
    exacto: true,
    retro: { 'vigilancia/alerta': 'contador@elsurco.mx' }
  },
  {
    nombre: 'ERROR el grupo con mínimo 1 y deseado 2 (E18)',
    o: SIN_BONO,
    cambiar: (e, d) => editarGrupoAutoScaling(e, datosLab(d).asg, { min: 1 }),
    obtenidos: 95,
    fallan: ['portal/asg', ...BONO],
    exacto: true,
    retro: { 'portal/asg': 'mínimo 1' }
  },
  {
    nombre: 'ERROR el user data de otro alumno (otro sufijo) (E19)',
    o: { ...SIN_BONO, otroSufijo: true },
    obtenidos: 93,
    fallan: ['portal/plantilla', 'portal/pagina', ...BONO],
    exacto: true,
    retro: { 'portal/pagina': 'La página abre, pero no dice' }
  },
  {
    nombre: 'ERROR la base con la retención de omisión, 7 días (E20)',
    o: { ...SIN_BONO, retencion: 7 },
    obtenidos: 96,
    fallan: ['pedidos/retencion', ...BONO],
    exacto: true,
    retro: { 'pedidos/retencion': 'de 7 días' }
  },
  {
    nombre: 'ERROR «Attach to a new load balancer» con el grupo en las subredes privadas (E21)',
    o: { ...SIN_BONO, albNuevoDesdeAsg: true, asgPrivadas: true },
    obtenidos: 91,
    fallan: ['portal/alb', 'portal/pagina', ...BONO],
    exacto: true,
    retro: { 'portal/alb': 'subredes sin camino a internet' }
  },
  {
    nombre: 'ERROR «Attach to a new load balancer» sin cambiar el grupo default del balanceador (E22)',
    o: { ...SIN_BONO, albNuevoDesdeAsg: true, sgAlbCorregido: false },
    obtenidos: 83,
    fallan: ['puertas/alb-abierto', 'puertas/web-solo-alb', 'portal/sanos', 'portal/pagina', ...BONO],
    exacto: true,
    // La retro de los servidores dice qué hay de cada lado: su grupo está bien, el del balanceador no.
    retro: {
      'puertas/alb-abierto': 'solo tiene el grupo default',
      'puertas/web-solo-alb': 'y el balanceador',
      'portal/sanos': 'Hay servidores saliendo (draining)',
      'portal/pagina': 'nadie contestó a tiempo'
    }
  },
  {
    nombre: 'ERROR la cuenta inicial (E23)',
    desde: 'inicial',
    obtenidos: 0,
    fallan: TODOS,
    exacto: true
  },
  {
    nombre: 'ERROR la cuenta inicial con solo «VPC and more» con el bloque (E24)',
    desde: 'inicial',
    cambiar: (e, d) => crearVpcCompleta(e, { prefijo: 'surco', cidr: d.vpcCidr, zonas: 2, publicas: 2, privadas: 2, nat: 'none' }),
    obtenidos: 8,
    fallan: TODOS.filter((k) => !k.startsWith('red/')),
    exacto: true
  },
  {
    nombre: 'ERROR la solución con el bono y el 80 de los servidores abierto: el bono compensa (E25)',
    cambiar: (e, d) => entrada(e, datosLab(d).sgWeb, [tcp(80, '0.0.0.0/0')]),
    obtenidos: 100,
    fallan: ['puertas/web-solo-alb'],
    exacto: true
  },

  /* -------------------------- cuentas a medias: ramas de la retro de diagnóstico */
  {
    nombre: 'ERROR la alarma con las acciones desactivadas',
    o: SIN_BONO,
    cambiar: (e) => cambiarAccionesAlarmas(e, [ALARMA], false),
    obtenidos: 97,
    fallan: ['vigilancia/aviso', ...BONO],
    exacto: true,
    retro: { 'vigilancia/aviso': 'están desactivadas' }
  },
  {
    nombre: 'ERROR la regla de ciclo de vida solo para un prefijo',
    o: SIN_BONO,
    cambiar: (e, d) => regla(e, d, { prefijo: 'certificados/' }),
    obtenidos: 96,
    fallan: ['certificados/archivo', 'certificados/clase', ...BONO],
    exacto: true,
    retro: { 'certificados/archivo': 'solo aplica al prefijo' }
  },
  {
    nombre: 'ERROR la alarma con otro umbral y la estadística máxima',
    o: SIN_BONO,
    cambiar: (e) => alarma(e, { estadistica: 'Maximum', umbral: 95 }),
    obtenidos: 95,
    fallan: ['vigilancia/alarma', ...BONO],
    exacto: true,
    retro: { 'vigilancia/alarma': 'usa Maximum' }
  },
  {
    nombre: 'ERROR el SSH de los servidores abierto al mundo',
    o: SIN_BONO,
    cambiar: (e, d) => sshDesde(e, d, '0.0.0.0/0'),
    obtenidos: 98,
    fallan: ['puertas/sin-ssh', ...BONO],
    exacto: true,
    retro: { 'puertas/sin-ssh': 'cualquier computadora del mundo' }
  },
  {
    nombre: 'ERROR el grupo de la base deja entrar desde el grupo del balanceador',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      entrada(e, x.sgDb, [tcp(3306, sg(e, x.sgAlb).id)]);
    },
    obtenidos: 96,
    fallan: ['puertas/db-solo-web', ...BONO],
    exacto: true,
    retro: { 'puertas/db-solo-web': 'así que no le pueden hablar' }
  },
  {
    nombre: 'ERROR el presupuesto con otro monto',
    o: SIN_BONO,
    cambiar: (e, d) => editarPresupuesto(e, datosLab(d).presupuesto, { monto: 1000 }),
    obtenidos: 97,
    fallan: ['vigilancia/monto', ...BONO],
    exacto: true
  },
  {
    nombre: 'sin el bono, con el máximo en 2 (o en 20): la retro del bono dice lo que se ve',
    o: SIN_BONO,
    cambiar: (e, d) => editarGrupoAutoScaling(e, datosLab(d).asg, { max: d.octeto % 2 ? 20 : 2 }),
    obtenidos: 100,
    fallan: BONO,
    exacto: true,
    retro: { 'escala/crecio': 'Sin una regla', 'escala/maximo': 'se revisa junto con ella' }
  },

  /* ------------------------------- correcciones de la revisión (que no regresen) */
  {
    // El máximo cuenta junto con la política: 93 por el script + 4 de política + 2 de máximo (sin la hora pico).
    nombre: 'ERROR el user data de otro alumno, con la política del bono y máximo 4, sin la hora pico',
    o: { ...SIN_BONO, otroSufijo: true },
    cambiar: (e, d) => politicaCpu(e, d),
    obtenidos: 99,
    fallan: ['portal/plantilla', 'portal/pagina', 'escala/crecio'],
    exacto: true,
    retro: { 'escala/maximo': 'puede llegar a 4 servidores' }
  },
  {
    nombre: 'ERROR el user data de otro alumno, con la política del bono y máximo 2',
    o: { ...SIN_BONO, otroSufijo: true },
    cambiar: (e, d) => {
      editarGrupoAutoScaling(e, datosLab(d).asg, { max: 2 });
      politicaCpu(e, d);
    },
    obtenidos: 97,
    fallan: ['portal/plantilla', 'portal/pagina', 'escala/maximo', 'escala/crecio'],
    exacto: true,
    retro: { 'escala/maximo': 'casi no tiene a dónde crecer' }
  },
  {
    nombre: 'ERROR el ciclo de vida a Glacier Instant Retrieval el día de la tarea y a Deep Archive 90 días después',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const n = datosLab(d).diasArchivo;
      regla(e, d, { transiciones: [{ dias: n, clase: 'GLACIER_IR' }, { dias: n + 90, clase: 'DEEP_ARCHIVE' }] });
    },
    obtenidos: 98,
    fallan: ['certificados/clase', ...BONO],
    exacto: true,
    retro: { 'certificados/clase': 'al instante' }
  },
  {
    nombre: 'ERROR el ciclo de vida a Glacier Flexible Retrieval el día de la tarea y a Deep Archive 90 días después',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const n = datosLab(d).diasArchivo;
      regla(e, d, { transiciones: [{ dias: n, clase: 'GLACIER' }, { dias: n + 90, clase: 'DEEP_ARCHIVE' }] });
    },
    obtenidos: 98,
    fallan: ['certificados/clase', ...BONO],
    exacto: true,
    retro: { 'certificados/clase': 'en minutos u horas' }
  },
  {
    nombre: 'ERROR el rol solo con AmazonEC2ReadOnlyAccess: no lee S3',
    o: SIN_BONO,
    cambiar: (e, d) => politicasRol(e, d, ['AmazonEC2ReadOnlyAccess']),
    obtenidos: 93,
    fallan: ['acceso/minimo', 'acceso/servidores', 'acceso/futuros', ...BONO],
    exacto: true,
    retro: { 'acceso/minimo': 'no pueden leer los certificados, y en cambio ven otros servicios', 'acceso/servidores': 'que no deja leer S3' }
  },
  {
    nombre: 'ERROR el rol con ReadOnlyAccess: lee S3, pero ve toda la cuenta',
    o: SIN_BONO,
    cambiar: (e, d) => politicasRol(e, d, ['ReadOnlyAccess']),
    obtenidos: 97,
    fallan: ['acceso/minimo', ...BONO],
    exacto: true,
    retro: { 'acceso/minimo': 'puede ver la configuración de toda la cuenta' }
  },
  {
    nombre: 'ERROR el rol con AmazonS3ReadOnlyAccess y AmazonEC2FullAccess',
    o: SIN_BONO,
    cambiar: (e, d) => adjuntarPoliticasRol(e, datosLab(d).rol, ['AmazonEC2FullAccess']),
    obtenidos: 97,
    fallan: ['acceso/minimo', ...BONO],
    exacto: true,
    retro: { 'acceso/minimo': 'puede ver y cambiar mucho más' }
  }
];
