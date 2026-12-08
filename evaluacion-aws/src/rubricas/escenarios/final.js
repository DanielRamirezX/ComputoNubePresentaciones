// Escenarios de prueba del examen final · «Envíos Huasteca rastrea sus
// paquetes en diciembre» (caminos válidos alternos y errores típicos; los
// mismos del simulacro final 2, con los nombres de este caso). Los
// corre `npm run verificar` (src/rubricas/verificar-labs.js) para los 5
// alumnos de ejemplo. Solo este archivo es del examen final: nadie más tiene
// que tocar verificar-labs.js para agregar o cambiar un caso.
//
// LA FORMA (la misma de ESCENARIOS en verificar-labs.js, con cuatro campos más)
//
//   export function construir(d, o = {}) { … return estado; }   // OPCIONAL
//   export const CASOS = [caso, …];                             // obligatorio
//
// `d` son los datos del alumno (datosAlumno de public/labs/comun.js: nombre,
// matrícula, sufijo, vpcCidr…; `datosLab(d)` del laboratorio da los del caso).
// Sin `construir` (como aquí), cada caso parte de `solucion(d, o)` de la
// rúbrica (sus banderas están documentadas arriba de `solucion` en
// src/rubricas/final.js), o de `LAB.estadoInicial(d)` si el caso
// dice `desde: 'inicial'`.
//
// Cada caso:
//   nombre     texto, obligatorio. Empieza con «ERROR» si es un error común.
//   desde      'solucion' (por omisión) o 'inicial'.
//   o          las banderas que recibe `solucion(d, o)`.
//   cambiar    (e, d, o) => { … }: cambia la cuenta ya construida con funciones
//              del modelo (editarReglasSg, editarAlarma…). Muta `e`. Lo que
//              toca servidores ya lanzados va después del último esperar()
//              (spec-comun §8): mejor como bandera de `solucion` que aquí.
//   obtenidos  la calificación EXACTA que debe dar.
//   minimo     que dé al menos esto.            maximo  que dé como mucho esto.
//   fallan     ['tarea/check', …]: deben fallar.  pasan  ['tarea/check', …]: deben salir bien.
//   exacto     true: `fallan` es la lista COMPLETA (falla otro check = problema).
//              Ojo: sin el bono, sus checks también fallan y van en la lista.
//   retro      { 'tarea/check': 'texto' }: la retro de ese check menciona el texto.
//
// Además, como en los simulacros, ningún `texto` ni `retro` de ningún check de esas
// cuentas puede traer «→», «clic», «pestaña», «botón» o «menú» (la regla de
// recetas, `recetaEn`): así se revisan las retros de las cuentas a medias.
// Este archivo NO debe importar verificar-labs.js (lo carga con await y se
// quedaría esperando a sí mismo).
//
// Los errores parten de la solución SIN el bono (`sinBono`: sin política, sin
// hora pico y con máximo 2): con el bono, sus 8 puntos compensarían el error y
// todo daría 100.

import { crearGrupoAutoScaling, editarAlarma, editarReglasSg } from '../../../public/consola/modelo.js';
import { datosLab } from '../../../public/labs/final.js';

const BONO = ['escala/politica', 'escala/maximo', 'escala/crecio'];
const TODOS = [
  'puertas/web-solo-alb',
  'puertas/sin-ssh',
  'servidores/asg',
  'servidores/conectado',
  'servidores/chequeo-elb',
  'servidores/sanos',
  'servidores/pagina',
  'guias/existe',
  'guias/multiaz',
  'guias/privada',
  'guias/puerta',
  'guias/cifrada',
  'evidencias/existe',
  'evidencias/bloqueo',
  'evidencias/versionado',
  'vigilancia/alarma',
  'vigilancia/aviso',
  'vigilancia/monto',
  'vigilancia/alerta',
  ...BONO
];
const SIN_BONO = { sinBono: true };
const tcp = (puerto, origen) => ({ protocolo: 'tcp', desde: puerto, hasta: puerto, origen });

/** Un grupo de seguridad de huasteca-vpc por nombre. */
const sgDe = (e, d, nombre) => {
  const x = datosLab(d);
  const vpc = e.vpcs.find((v) => !v.porDefecto && v.cidr === x.vpcCidr);
  return e.gruposSeguridad.find((g) => g.nombre === nombre && g.vpcId === vpc.id);
};
/** Los servidores en servicio del grupo de la solución. */
const enServicio = (e, d) => {
  const g = e.autoscaling.grupos.find((z) => z.nombre === datosLab(d).asg);
  return g.instancias.filter((m) => m.ciclo === 'InService').map((m) => m.id);
};

export const CASOS = [
  /* ===================================== caminos válidos (deben dar 100) */
  { nombre: 'el grupo de Auto Scaling en las dos subredes privadas de huasteca-vpc (1)', o: { asgPrivadas: true }, obtenidos: 100, fallan: [], exacto: true },
  {
    nombre: 'un grupo nuevo para los servidores (80 desde rastreo-alb-sg) y el 3306 de rastreo-db-sg desde él; rastreo-web-sg sin usar (2)',
    o: { sgWebNuevo: true },
    obtenidos: 100,
    fallan: [],
    exacto: true,
    retro: { 'puertas/web-solo-alb': 'rastreo-nuevo-sg', 'guias/puerta': 'rastreo-nuevo-sg' }
  },
  { nombre: 'la alerta del presupuesto en USD (ABSOLUTE_VALUE) y a otro correo (4)', o: { alertaAbsoluta: true }, obtenidos: 100, fallan: [], exacto: true, retro: { 'vigilancia/alerta': 'direccion@envioshuasteca.mx' } },
  { nombre: 'la alarma con GreaterThanOrEqualToThreshold (5)', o: { comparacion: 'GreaterThanOrEqualToThreshold' }, obtenidos: 100, fallan: [], exacto: true },
  { nombre: 'el bucket además con SSE-KMS (7)', o: { cifradoBucket: 'SSE-KMS' }, obtenidos: 100, fallan: [], exacto: true },
  { nombre: 'una versión 2 de rastreo-plantilla, igual a la 1, y el grupo en $Latest (8)', o: { versionLatest: true }, obtenidos: 100, fallan: [], exacto: true, retro: { 'servidores/asg': 'usa «rastreo-plantilla»' } },
  {
    nombre: 'rastreo-web-sg con el 22 solo desde la IP de casa (/32) y sin 0.0.0.0/0 (9)',
    cambiar: (e, d) => {
      const x = datosLab(d);
      editarReglasSg(e, sgDe(e, d, x.sgWeb).id, 'entrada', [tcp(80, sgDe(e, d, x.sgAlb).id), tcp(22, `${x.ipCasa}/32`)]);
    },
    obtenidos: 100,
    fallan: [],
    exacto: true,
    retro: { 'puertas/sin-ssh': 'Solo dejas el 22 a una IP' }
  },
  {
    nombre: 'la base con [default, rastreo-db-sg], como la deja el formulario de RDS (10)',
    o: { sgDefaultEnBase: true },
    obtenidos: 100,
    fallan: [],
    exacto: true,
    retro: { 'guias/puerta': 'grupo default de huasteca-vpc' }
  },
  { nombre: 'sin el bono, lo requerido da 100 (11)', o: SIN_BONO, obtenidos: 100, fallan: BONO, exacto: true },

  /* ================================= errores típicos (desde la solución sin bono) */
  {
    nombre: 'ERROR rastreo-web-sg conserva el 80 desde 0.0.0.0/0 además del de rastreo-alb-sg (E1)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const sg = sgDe(e, d, datosLab(d).sgWeb);
      editarReglasSg(e, sg.id, 'entrada', [...sg.entrada, tcp(80, '0.0.0.0/0')]);
    },
    obtenidos: 93,
    fallan: ['puertas/web-solo-alb', ...BONO],
    exacto: true,
    retro: { 'puertas/web-solo-alb': '0.0.0.0/0' }
  },
  {
    nombre: 'ERROR rastreo-web-sg conserva el 22 desde 0.0.0.0/0 (E2)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const sg = sgDe(e, d, datosLab(d).sgWeb);
      editarReglasSg(e, sg.id, 'entrada', [...sg.entrada, tcp(22, '0.0.0.0/0')]);
    },
    obtenidos: 95,
    fallan: ['puertas/sin-ssh', ...BONO],
    exacto: true,
    retro: { 'puertas/sin-ssh': 'cualquier computadora del mundo' }
  },
  { nombre: 'ERROR el grupo con EC2 health checks (E4)', o: { ...SIN_BONO, saludEc2: true }, obtenidos: 96, fallan: ['servidores/chequeo-elb', ...BONO], exacto: true, retro: { 'servidores/chequeo-elb': 'EC2 health checks' } },
  {
    nombre: 'ERROR el grupo no está conectado a rastreo-tg (E5)',
    o: { ...SIN_BONO, sinDestinos: true },
    obtenidos: 79,
    fallan: ['servidores/conectado', 'servidores/chequeo-elb', 'servidores/sanos', 'servidores/pagina', ...BONO],
    exacto: true,
    retro: { 'servidores/conectado': 'no está conectado a ningún grupo de destino', 'servidores/pagina': '503' }
  },
  {
    nombre: 'ERROR el grupo en una sola zona (E6)',
    o: { ...SIN_BONO, unaZona: true },
    obtenidos: 87,
    fallan: ['servidores/asg', 'servidores/sanos', ...BONO],
    exacto: true,
    // La retro de sanos dice en qué zona está cada servidor (revisión de claridad).
    retro: { 'servidores/asg': 'solo tiene subredes en us-east-1a', 'servidores/sanos': '(us-east-1a): healthy' }
  },
  {
    nombre: 'ERROR una plantilla propia con el grupo default en lugar de rastreo-web-sg (E7)',
    o: { ...SIN_BONO, sgPlantillaDefault: true },
    obtenidos: 77,
    fallan: ['puertas/web-solo-alb', 'servidores/sanos', 'servidores/pagina', 'guias/puerta', ...BONO],
    exacto: true,
    // La «All traffic» del default hacia sí mismo no cuenta como el 22 abierto a «un sg-…».
    retro: { 'servidores/sanos': 'unhealthy', 'guias/puerta': 'tus servidores usan', 'puertas/sin-ssh': 'deja intentar el 22 desde internet' }
  },
  {
    // Se revisan rastreo-alb y rastreo-tg (los que nombran los textos), no el balanceador nuevo del grupo.
    nombre: 'ERROR el grupo con «Attach to a new load balancer»: balanceador y grupo de destino nuevos (E23)',
    o: { ...SIN_BONO, nuevoLb: true },
    obtenidos: 83,
    pasan: ['puertas/web-solo-alb', 'servidores/chequeo-elb'],
    fallan: ['servidores/conectado', 'servidores/sanos', 'servidores/pagina', ...BONO],
    exacto: true,
    retro: { 'servidores/conectado': '«rastreo-asg-1», y rastreo-alb reparte a «rastreo-tg»', 'servidores/sanos': 'no están registrados ahí', 'servidores/pagina': '503' }
  },
  { nombre: 'ERROR la base Single-AZ (E8)', o: { ...SIN_BONO, singleAz: true }, obtenidos: 94, fallan: ['guias/multiaz', ...BONO], exacto: true, retro: { 'guias/multiaz': 'Single-AZ' } },
  {
    nombre: 'ERROR la base con «Create new» en el grupo de seguridad: 3306 desde la IP de casa (E9)',
    o: { ...SIN_BONO, baseSgNuevo: true },
    obtenidos: 96,
    fallan: ['guias/puerta', ...BONO],
    exacto: true,
    retro: { 'guias/puerta': 'la IP de tu casa' }
  },
  {
    nombre: 'ERROR la base con «Create new DB Subnet Group»: todas las subredes (E10)',
    o: { ...SIN_BONO, baseSinGrupoSubredes: true },
    obtenidos: 95,
    fallan: ['guias/privada', ...BONO],
    exacto: true,
    retro: { 'guias/privada': 'que son públicas' }
  },
  { nombre: 'ERROR la base con Public access: Yes (E11)', o: { ...SIN_BONO, basePublica: true }, obtenidos: 95, fallan: ['guias/privada', ...BONO], exacto: true, retro: { 'guias/privada': 'Public access: Yes' } },
  {
    nombre: 'ERROR el bucket se llama huasteca-evidencia-<sufijo> (E12)',
    o: { ...SIN_BONO, bucketMalEscrito: true },
    obtenidos: 96,
    fallan: ['evidencias/existe', ...BONO],
    exacto: true,
    retro: { 'evidencias/existe': 'se revisaron en' }
  },
  { nombre: 'ERROR el bucket sin versionado (E13)', o: { ...SIN_BONO, sinVersionado: true }, obtenidos: 96, fallan: ['evidencias/versionado', ...BONO], exacto: true, retro: { 'evidencias/versionado': 'no guarda versiones' } },
  {
    nombre: 'ERROR la alarma vigila un solo servidor (InstanceId) (E14)',
    o: SIN_BONO,
    cambiar: (e, d) => {
      const x = datosLab(d);
      const a = e.cloudwatch.alarmas.find((z) => z.nombre === 'rastreo-cpu-alta');
      editarAlarma(e, a.nombre, {
        metrica: { namespace: 'AWS/EC2', nombre: 'CPUUtilization', dimensiones: { InstanceId: enServicio(e, d)[0] } },
        estadistica: 'Average',
        periodo: 60,
        comparacion: 'GreaterThanThreshold',
        umbral: x.umbral,
        evaluaciones: 1,
        acciones: a.acciones
      });
    },
    obtenidos: 92,
    fallan: ['vigilancia/alarma', ...BONO],
    exacto: true,
    retro: { 'vigilancia/alarma': 'un solo servidor' }
  },
  { nombre: 'ERROR la alerta del presupuesto solo Forecasted (E15)', o: { ...SIN_BONO, alertaPronostico: true }, obtenidos: 92, fallan: ['vigilancia/alerta', ...BONO], exacto: true, retro: { 'vigilancia/alerta': 'Forecasted' } },
  { nombre: 'ERROR el presupuesto con otro monto (E16)', o: { ...SIN_BONO, monto: 999 }, obtenidos: 94, fallan: ['vigilancia/monto', ...BONO], exacto: true, retro: { 'vigilancia/monto': '999 USD' } },
  {
    nombre: 'ERROR una plantilla propia con el script de otro alumno (E17)',
    o: { ...SIN_BONO, userDataOtro: true },
    obtenidos: 94,
    fallan: ['servidores/pagina', ...BONO],
    exacto: true,
    retro: { 'servidores/pagina': 'no dice' }
  },
  { nombre: 'ERROR el presupuesto anual (E25)', o: { ...SIN_BONO, periodo: 'ANNUALLY' }, obtenidos: 94, fallan: ['vigilancia/monto', ...BONO], exacto: true, retro: { 'vigilancia/monto': 'es anual' } },
  { nombre: 'ERROR la alerta Actual a otro porcentaje (E26)', o: { ...SIN_BONO, umbralAlerta: 50 }, obtenidos: 92, fallan: ['vigilancia/alerta', ...BONO], exacto: true, retro: { 'vigilancia/alerta': 'son: Actual 50 %' } },
  { nombre: 'ERROR la cuenta inicial (E19)', desde: 'inicial', obtenidos: 0, fallan: TODOS, exacto: true },
  {
    nombre: 'ERROR la cuenta inicial con solo rastreo-web-sg corregido (E20)',
    desde: 'inicial',
    cambiar: (e, d) => {
      const x = datosLab(d);
      editarReglasSg(e, sgDe(e, d, x.sgWeb).id, 'entrada', [tcp(80, sgDe(e, d, x.sgAlb).id)]);
    },
    obtenidos: 12,
    fallan: TODOS.filter((k) => !k.startsWith('puertas/')),
    exacto: true
  },
  {
    nombre: 'ERROR un grupo nuevo para los servidores, pero rastreo-db-sg sigue con el 3306 desde rastreo-web-sg (E21)',
    o: { ...SIN_BONO, sgWebNuevo: true, dbSgSinCambiar: true },
    obtenidos: 96,
    fallan: ['guias/puerta', ...BONO],
    exacto: true,
    retro: { 'guias/puerta': 'y tus servidores usan' }
  },
  {
    nombre: 'ERROR la base solo con el grupo default de huasteca-vpc (E22)',
    o: { ...SIN_BONO, soloDefaultEnBase: true },
    obtenidos: 96,
    fallan: ['guias/puerta', ...BONO],
    exacto: true,
    retro: { 'guias/puerta': 'solo usa el grupo default' }
  },

  /* ============================== cuentas a medias (la retro sigue siendo diagnóstico) */
  {
    nombre: 'A MEDIAS el grupo recién creado en una sola zona, sin grupo de destino ni la puerta corregida',
    desde: 'inicial',
    cambiar: (e, d) => {
      const x = datosLab(d);
      const vpc = e.vpcs.find((v) => !v.porDefecto && v.cidr === x.vpcCidr);
      const publica = e.subredes.find((z) => z.vpcId === vpc.id && z.cidr === x.publicas[0]);
      const plantilla = e.autoscaling.plantillas.find((z) => z.nombre === x.plantilla);
      crearGrupoAutoScaling(e, { nombre: x.asg, plantillaId: plantilla.id, version: '$Default', subredes: [publica.id], gruposDestino: [], tipoSalud: 'EC2', gracia: 300, min: 2, deseado: 2, max: 2, politica: null });
    },
    obtenidos: 0,
    fallan: TODOS,
    exacto: true,
    retro: { 'puertas/web-solo-alb': 'rastreo-web-sg', 'servidores/asg': 'solo tiene subredes en us-east-1a', 'servidores/conectado': 'no está conectado a ningún grupo de destino' }
  }
];
