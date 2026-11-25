// Rúbrica del simulacro final 1 · ensayo del examen final, algo difícil.
// «Agroservicios El Surco atiende la temporada de siembra».
//
// Revisa la cuenta por RESULTADOS: la red propia con públicas y privadas en
// dos zonas; las puertas encadenadas (internet → balanceador → servidores →
// base, sin SSH desde internet); el rol de solo lectura de S3 en los
// servidores de hoy y de mañana; el portal con ALB, plantilla, Auto Scaling
// con las revisiones de salud del balanceador y la página; la base MySQL
// Multi-AZ, privada, cifrada y con retención; el bucket heredado protegido y
// con su ciclo de vida a la clase más barata que cumple; la alarma de CPU del
// grupo que avisa a TI y el presupuesto con alerta sobre lo real. El bono: que
// el grupo crezca solo con la CPU y que se vea crecer en la hora pico.
//
// Es un SIMULACRO (SIMULADOR.md §6.7): el `texto` dice la necesidad y la
// `retro` es DIAGNÓSTICO (qué se ve en la cuenta y por qué todavía no
// cumple), nunca la ruta ni la opción que el enunciado no nombra. Cómo se
// resolvía cada punto va en COMO, que el alumno solo ve al entregar. Las
// retros de acierto sí nombran la opción: el alumno ya la decidió.
//
// Elige «el recurso del alumno» por lo que hace, no por cómo se llama, con los
// detectores compartidos de simulacro-comun.js. Solo el bloque de la VPC (y el
// bucket heredado, que ya existe) se piden exactos. Solo servidor.

import {
  avanzar,
  cambiarRolInstancia,
  claseS3,
  conexionBase,
  crearAlarma,
  crearBalanceador,
  crearBaseRds,
  crearGrupoAutoScaling,
  crearGrupoDestino,
  crearGrupoSeguridad,
  crearGrupoSubredesRds,
  crearPlantillaLanzamiento,
  crearPresupuesto,
  crearReglaCiclo,
  crearReplicaRds,
  crearRol,
  crearVpcCompleta,
  editarBloqueoPublico,
  editarGruposBalanceador,
  gruposDeOyente,
  politicaIam,
  reloj,
  simularCargaAsg,
  subredDe,
  textoPuertos,
  tipoDeRegla
} from '../../public/consola/modelo.js';
import { analizarUserData, esSubredPublica, gruposPermitenDesde, probarPagina } from '../../public/consola/red.js';
import { LAB, datosLab } from '../../public/labs/simulacro-final-1.js';
import { armar, check, cidrPrivado, contiene, elegirBucket, elegirVpc, fmtVpc, lista, mejorPor, normal, preparar, reglasTodoElBucket } from './comun.js';
import {
  ACTIVAS_RDS,
  alarmasPropias,
  alertaReal,
  basesCandidatas,
  crecioPorPolitica,
  cubre,
  elegirAlb,
  elegirAsg,
  esCidr,
  esPropia,
  grupoPorId,
  gruposWeb,
  propias,
  reglasPuerto,
  reglasPuertoAjenas,
  rolLeeS3,
  rolMinimoS3,
  servidoresDe,
  subredesDeBase,
  temaConCorreo,
  ultimasVersiones,
  versionUsada,
  vpcDeAsg,
  zonasDe
} from './simulacro-comun.js';

/**
 * Dónde repasar cada punto en la Ruta AWS (ver src/repaso.js). La clave
 * 'tarea/check' gana sobre la de la tarea. Solo llega al alumno al entregar.
 */
export const REPASO = {
  red: ['s3-vpc/1', 's3-vpc/3'],
  'red/vpc': ['s3-vpc/2', 's3-lab-vpc/7'],
  'red/publicas': ['s3-vpc/3', 's3-lab-vpc/5'],
  'red/privadas': ['s3-vpc/3', 's3-lab-vpc/9', 's9-caso/2'],

  puertas: ['s2-lab-seguridad/13', 's2-servicios/3'],
  'puertas/alb-abierto': ['s2-lab-seguridad/14', 's2-servicios/3'],
  'puertas/web-solo-alb': ['s2-lab-seguridad/14', 's6-balanceadores/1', 's9-caso/2'],
  'puertas/db-solo-web': ['s2-lab-seguridad/14', 's5-relacionales/2', 's9-caso/2'],
  'puertas/sin-ssh': ['s2-lab-seguridad/14', 's2-identidades/3'],

  acceso: ['s2-identidades/1', 's2-politicas/1'],
  'acceso/minimo': ['s2-politicas/1', 's2-identidades/1'],
  'acceso/servidores': ['s2-identidades/1', 's13-caso/2'],
  'acceso/futuros': ['s6-elasticidad/2', 's13-caso/2'],

  portal: ['s6-balanceadores/1', 's6-elasticidad/2', 's9-caso/2'],
  'portal/alb': ['s6-balanceadores/1', 's3-vpc/3'],
  'portal/plantilla': ['s6-lab-escalar/3', 's6-lab-escalar/5'],
  'portal/asg': ['s6-elasticidad/2', 's6-lab-escalar/7'],
  'portal/salud': ['s6-lab-escalar/8', 's6-lab-escalar/12'],
  'portal/sanos': ['s6-balanceadores/1', 's6-lab-escalar/8'],
  'portal/pagina': ['s6-lab-escalar/11'],
  'portal/en-su-red': ['s3-vpc/1', 's3-lab-vpc/4'],

  pedidos: ['s5-relacionales/2', 's5-disponibilidad/1'],
  'pedidos/existe': ['s5-relacionales/2', 's5-disponibilidad/1'],
  'pedidos/dos-zonas': ['s5-disponibilidad/1', 's9-caso/2'],
  'pedidos/privada': ['s3-vpc/3', 's9-caso/2'],
  'pedidos/cifrada': ['s2-servicios/1', 's2-responsabilidad/1'],
  'pedidos/retencion': ['s5-disponibilidad/1'],

  certificados: ['s4-seguridad/1', 's4-s3/2', 's4-s3/3'],
  'certificados/bloqueo': ['s4-seguridad/1', 's4-lab-almacenamiento/4'],
  'certificados/archivo': ['s4-s3/3', 's4-lab-almacenamiento/8'],
  'certificados/clase': ['s4-s3/2'],
  'certificados/sin-borrar': ['s4-s3/3'],

  vigilancia: ['s6-monitorear/1', 's7-herramientas/1'],
  'vigilancia/alarma': ['s6-monitorear/1', 's6-lab-escalar/14'],
  'vigilancia/aviso': ['s6-serverless/2', 's6-monitorear/1'],
  'vigilancia/monto': ['s7-herramientas/1', 's7-lab-costos/8'],
  'vigilancia/alerta': ['s7-herramientas/1', 's7-lab-costos/8'],

  escala: ['s6-elasticidad/2', 's6-lab-escalar/9'],
  'escala/politica': ['s6-elasticidad/2', 's6-lab-escalar/9'],
  'escala/maximo': ['s6-elasticidad/2'],
  'escala/crecio': ['s6-lab-escalar/13', 's6-elasticidad/1']
};

/**
 * Cómo se resolvía cada punto (SIMULADOR.md §6.7): ruta de la consola y
 * valores. El alumno solo lo ve al entregar (o al terminar un intento), en los
 * puntos que no cumplió; nunca viaja al asistente. Texto plano, una entrada
 * por renglón, entre comillas dobles; la llave de cierre va al principio de su
 * renglón (así la reconoce recetasEnFuente).
 */
export const COMO = {
  'red/vpc': "VPC → Your VPCs → Create VPC → VPC and more: IPv4 CIDR block con el bloque de tu tarea (10.X.0.0/16), Number of Availability Zones: 2, Number of public subnets: 2, Number of private subnets: 2, NAT gateways: None.",
  'red/publicas': "Con «VPC and more» ya quedan. A mano: VPC → Internet gateways → Create internet gateway → Actions → Attach to VPC; Route tables → la tabla de las públicas → Edit routes: 0.0.0.0/0 → igw-…; Subnet associations → Edit subnet associations con las dos públicas.",
  'red/privadas': "Con «VPC and more»: Number of private subnets: 2 (cada una con su tabla de rutas sin 0.0.0.0/0). La empresa no necesita NAT gateway: cuesta por hora y nadie en las privadas tiene que salir a internet.",
  'puertas/alb-abierto': "EC2 → Security Groups → Create security group en tu VPC (surco-alb-sg): Inbound rules → HTTP (80), Source Anywhere-IPv4 (0.0.0.0/0). Ponlo en el balanceador (Load Balancers → tu balanceador → Security → Edit) y quita el default.",
  'puertas/web-solo-alb': "EC2 → Security Groups → surco-web-sg (el de los servidores) → Edit inbound rules: HTTP (80), Source Custom = el grupo del balanceador (escribe sg- y elige surco-alb-sg). Borra cualquier regla del 80 con una IP o 0.0.0.0/0.",
  'puertas/db-solo-web': "Security Groups → surco-db-sg (en tu VPC) → Inbound: Type MYSQL/Aurora (3306), Source = surco-web-sg (el sg-…). En la base: Modify → Connectivity → Security group: surco-db-sg (puedes quitar default) → Apply immediately. No uses «Create new» en el formulario de RDS: agrega una regla con tu IP.",
  'puertas/sin-ssh': "EC2 → Security Groups → surco-web-sg (el de los servidores) → Edit inbound rules → quita la regla SSH (22) → Save rules. Si hiciera falta entrar, Session Manager (Systems Manager) no necesita el 22.",
  'acceso/minimo': "IAM → Roles → Create role → Trusted entity type: AWS service → Use case: EC2 → Permissions policies: AmazonS3ReadOnlyAccess → Role name surco-ec2-rol → Create role. AmazonS3FullAccess deja borrar; ReadOnlyAccess y ViewOnlyAccess ven toda la cuenta.",
  'acceso/servidores': "Si los servidores ya existían: EC2 → Instances → (cada servidor) → Actions → Security → Modify IAM role → surco-ec2-rol. Lo correcto a largo plazo es la plantilla (punto «futuros»).",
  'acceso/futuros': "Lo más corto: crear el rol ANTES que la plantilla y elegirlo en Launch Templates → Create launch template → Advanced details → IAM instance profile. Si la plantilla ya existe: Actions → Modify template (Create new version) → IAM instance profile → surco-ec2-rol; Set default version (o el grupo en $Latest) y termina los servidores viejos uno por uno (EC2 → Instances → Instance state → Terminate (delete) instance): el grupo lanza otros con la versión nueva.",
  'portal/alb': "EC2 → Load Balancers → Create load balancer → Application Load Balancer: Internet-facing, tu VPC, las 2 zonas con sus subredes públicas, surco-alb-sg (quita default), Listener HTTP:80 → Forward to surco-tg (Target Groups → Create target group: Instances, HTTP 80, tu VPC, health check «/»).",
  'portal/plantilla': "EC2 → Launch Templates → Create launch template: Amazon Linux 2023, t3.micro, Key pair y Subnet: Don't include in launch template, Security groups: surco-web-sg, Advanced details → IAM instance profile: surco-ec2-rol y User data: el script tal cual.",
  'portal/asg': "EC2 → Auto Scaling Groups → Create Auto Scaling group: surco-plantilla, tu VPC y dos subredes de zonas distintas, Attach to an existing load balancer → surco-tg, Turn on Elastic Load Balancing health checks, Desired 2, Min 2, Max 4.",
  'portal/salud': "Auto Scaling Groups → surco-asg → Details → Health checks → Edit → Turn on Elastic Load Balancing health checks. Requiere que el grupo esté conectado al target group (Integrations → Load balancing → Edit).",
  'portal/sanos': "Si salen unhealthy con Target.Timeout: el 80 de surco-web-sg debe venir de surco-alb-sg (puertas). Con FailedHealthChecks: revisa el user data de la plantilla y reemplaza los servidores. Target Groups → surco-tg → Targets muestra el motivo. Si el balanceador quedó con el grupo default (pasa con «Attach to a new load balancer»), cámbialo en Load Balancers → surco-alb → Security → Edit por surco-alb-sg.",
  'portal/pagina': "EC2 → Load Balancers → surco-alb → DNS name → Open in browser (o cópialo en el navegador simulado). Si no abre: revisa los puntos del balanceador, de las puertas y de los servidores sanos.",
  'portal/en-su-red': "El target group, el balanceador, el grupo de Auto Scaling y los grupos de seguridad se crean eligiendo tu VPC (10.X.0.0/16) en cada formulario: todos traen la VPC por omisión preseleccionada. Un grupo de seguridad o un target group no cambian de VPC: se recrean.",
  'pedidos/existe': "Aurora and RDS → Databases → Create database → Standard create → MySQL → Templates: Dev/Test o Production (Free tier no permite lo que sigue) → DB instance identifier pedidos-surco.",
  'pedidos/dos-zonas': "En Create database → Availability and durability: Multi-AZ DB instance deployment (2 instances). Si la base ya existe: Modify → Multi-AZ DB instance → Continue → Apply immediately (si la creaste con la plantilla Free tier no se puede: se crea otra base con Dev/Test o Production). Una réplica de lectura no cuenta: no cambia sola.",
  'pedidos/privada': "Primero Aurora and RDS → Subnet groups → Create DB subnet group: tu VPC y SOLO las 2 subredes privadas (2 zonas). En Create database → Connectivity: ese DB subnet group, Public access: No. «Create new DB Subnet Group» usa TODAS las subredes, públicas incluidas. El grupo de subredes de una base no se cambia: se recrea.",
  'pedidos/cifrada': "Additional configuration → Encryption: Enable encryption (viene marcado). Una base sin cifrar no se cifra después: se toma un snapshot, se copia cifrado y se restaura.",
  'pedidos/retencion': "Additional configuration → Backup → Backup retention period: los días de tu tarea (o más, hasta 35). Si la base ya existe: Modify → Backup retention period → Continue → Apply immediately. Un snapshot manual no sirve: regresa solo al momento en que se tomó.",
  'certificados/bloqueo': "S3 → el bucket → Permissions → Block public access (bucket settings) → Edit → marca Block all public access → Save changes → escribe confirm.",
  'certificados/archivo': "S3 → el bucket → Management → Create lifecycle rule → Apply to all objects in the bucket (marca la casilla de reconocimiento) → Transition current versions of objects between storage classes → Glacier Deep Archive, los días de tu tarea. Sin Expire.",
  'certificados/clase': "En la regla: Glacier Deep Archive (recuperación estándar en hasta 12 horas, la más barata). Glacier Flexible Retrieval cumple el tiempo, pero cuesta más guardar; Glacier Instant Retrieval es para leer al instante.",
  'certificados/sin-borrar': "En la regla de ciclo de vida deja sin marcar Expire current versions of objects (o pon 1825 días o más).",
  'vigilancia/alarma': "CloudWatch → Alarms → Create alarm → Select metric → EC2 → By Auto Scaling Group → surco-asg · CPUUtilization → Statistic Average → Conditions: Greater > el umbral de tu tarea. Una alarma de una sola instancia (Per-Instance Metrics) se queda ciega cuando el grupo reemplaza el servidor.",
  'vigilancia/aviso': "En la alarma → Configure actions → Notification → In alarm → Select an existing SNS topic → alertas-surco.",
  'vigilancia/monto': "Billing and Cost Management → Budgets → Create budget → Customize (advanced) → Cost budget → Period Monthly, Recurring, Fixed → el monto de tu tarea.",
  'vigilancia/alerta': "En el presupuesto → Configure alerts → Add an alert threshold: el porcentaje de tu tarea, % of budgeted amount, Trigger: Actual, Email recipients: administracion@elsurco.mx. Forecasted avisa del pronóstico, no de lo gastado.",
  'escala/politica': "Auto Scaling Groups → surco-asg → Automatic scaling → Create dynamic scaling policy → Target tracking scaling → Average CPU utilization → Target value: el de tu tarea.",
  'escala/maximo': "Auto Scaling Groups → surco-asg → Capacity overview → Edit → Max desired capacity entre 4 y 10 → Update. Este punto cuenta junto con la política de escalado: sin ella el grupo nunca pasa del deseado.",
  'escala/crecio': "Auto Scaling Groups → surco-asg → Simular hora pico (propio del simulador) y espera 1 o 2 minutos; en Activity aparece «Launching a new EC2 instance … triggered policy …»."
};

/* ============================================================ frases neutras */

// Una sola frase cuando falta el recurso de arriba (spec-comun §3.1.4).
const SIN_RED = 'Todavía no hay una VPC propia (distinta de la que trae toda cuenta): este punto se revisa en ella.';
const SIN_GRUPO = 'Todavía no hay un grupo de Auto Scaling activo: este punto se revisa en él.';
const sinServidores = (asg) => `Tu grupo «${asg.nombre}» todavía no tiene servidores en servicio: este punto se revisa en ellos.`;
const SIN_BALANCEADOR = 'Todavía no hay un balanceador de aplicaciones: este punto se revisa en él.';
const SIN_BASE = 'Todavía no hay una base MySQL: este punto se revisa en ella.';
const SIN_PLANTILLA = 'Todavía no hay una launch template: este punto se revisa en ella.';
const SIN_PUERTAS_WEB = 'Todavía no se sabe qué grupo de seguridad usarán tus servidores (no hay servidores ni una plantilla que traiga uno): este punto se revisa en ese grupo.';
const sinRegla = (b) => `Todavía no hay una regla de ciclo de vida en ${b.nombre}: este punto se revisa en ella.`;
const SIN_ALARMA = 'Todavía no hay una alarma de CloudWatch tuya: este punto se revisa en ella.';
const SIN_PRESUPUESTO = 'Todavía no hay un presupuesto: este punto se revisa en él.';
const SIN_ROL = 'Todavía no hay un rol de IAM que confíe en EC2: este punto se revisa en él.';
const plantillaBorrada = (asg) => `La plantilla de «${asg.nombre}» ya no existe: el grupo no puede lanzar servidores.`;

/* ============================================================ ayudas */

const fmtGrupo = (g) => `«${g.nombre}» (${g.id})`;
const nombresGrupos = (estado, ids) => lista((ids ?? []).map((id) => grupoPorId(estado, id)).filter(Boolean).map(fmtGrupo));
const fmtOrigen = (estado, origen) => (esCidr(origen) ? origen : grupoPorId(estado, origen) ? fmtGrupo(grupoPorId(estado, origen)) : origen);
const fmtSub = (estado, id) => {
  const s = estado.subredes ? subredDe(estado, id) : null;
  return s ? `${s.nombre ? `«${s.nombre}» ` : ''}${s.id} (${s.az})` : id;
};
const y = (xs) => (xs.length > 1 ? `${xs.slice(0, -1).join(', ')} y ${xs.at(-1)}` : xs.join(''));
const sinRepetir = (xs) => [...new Set(xs)];
/** Las reglas de los alumnos, tal como están: «HTTP 80 desde 0.0.0.0/0 (surco-web-sg)». */
const describirReglas = (xs) => xs.map(({ g, r }) => `${tipoDeRegla(r)} ${textoPuertos(r)} desde ${r.origen} (${g.nombre})`).join('; ');
/** Las reglas de ciclo de vida del bucket, sin flechas: «n» (Enabled, todo el bucket: el día 90 pasa a …). */
function describirReglasCiclo(b) {
  if (!b?.ciclo?.length) return 'no tiene reglas de ciclo de vida';
  return `tiene estas reglas: ${b.ciclo
    .map((r) => {
      const acciones = [
        ...(r.transiciones ?? []).map((t) => `el día ${t.dias} pasa a ${claseS3(t.clase)?.nombre ?? t.clase}`),
        r.expiracionDias ? `expira el día ${r.expiracionDias}` : ''
      ].filter(Boolean);
      return `«${r.nombre}» (${r.estado}, ${r.prefijo ? `solo el prefijo ${r.prefijo}` : 'todo el bucket'}: ${acciones.join(', ') || 'sin acciones para la versión actual'})`;
    })
    .join('; ')}`;
}

/** Los grupos de seguridad de VPC propias que no son el default. */
function gruposPropios(estado) {
  const ids = new Set(propias(estado).map((v) => v.id));
  return (estado.gruposSeguridad ?? []).filter((g) => ids.has(g.vpcId) && !g.porDefecto);
}

/** Sin balanceador: los grupos propios que abren el 80 a 0.0.0.0/0 (por comportamiento, no por nombre). */
const candidatosAlb = (estado, excluir = []) =>
  gruposPropios(estado)
    .filter((g) => !excluir.includes(g.id) && (g.entrada ?? []).some((r) => cubre(r, 80) && r.origen === '0.0.0.0/0'))
    .map((g) => g.id);

/** Sin servidores ni plantilla con grupo: los grupos propios que dejan entrar el 80 desde un candidato a balanceador. */
function respaldoWeb(estado) {
  const albs = candidatosAlb(estado, []);
  return gruposPropios(estado)
    .filter((g) => (g.entrada ?? []).some((r) => cubre(r, 80) && String(r.origen).startsWith('sg-') && r.origen !== g.id && albs.includes(r.origen)))
    .map((g) => g.id);
}

/** Los criterios de la plantilla (portal/plantilla) y, quinto, si trae un rol que lee S3. */
function evaluarPlantilla(estado, x, pv) {
  const d = pv.version?.datos ?? {};
  const u = analizarUserData({ ami: d.ami, userData: d.userData });
  return [
    { ok: d.ami === 'al2023', puntos: 1 },
    { ok: ['t2.micro', 't3.micro'].includes(d.tipo), puntos: 1 },
    { ok: contiene(d.userData ?? '', x.textoPagina), puntos: 1 },
    { ok: u.corrio && !u.problemas.length, puntos: 1 },
    { ok: Boolean(d.perfilIam) && rolLeeS3(estado, d.perfilIam), puntos: 1 }
  ];
}

/* ============================================================ el contexto */

/**
 * Una sola elección, tolerante y por comportamiento: la red que se revisa, el
 * grupo de Auto Scaling, sus servidores, el balanceador, la versión de la
 * plantilla, los grupos de seguridad de los servidores, del balanceador y de
 * la base, y la base.
 */
function contexto(estado, x) {
  const exacta = elegirVpc(estado, x.vpcCidr);
  const asg = elegirAsg(estado);
  const servidores = servidoresDe(estado, asg);
  const { alb, tg } = elegirAlb(estado, asg);
  const vpcAsgId = vpcDeAsg(estado, asg);
  const peso = (v) =>
    (estado.subredes ?? []).filter((s) => s.vpcId === v.id).length +
    ((estado.igws ?? []).some((g) => g.vpcId === v.id) ? 3 : 0) +
    (estado.instancias ?? []).filter((i) => i.vpcId === v.id && i.estado !== 'terminated').length * 2;
  const masArmada = [...propias(estado)].sort((a, b) => peso(b) - peso(a))[0] ?? null;
  const deAsg = vpcAsgId && esPropia(estado, vpcAsgId) ? estado.vpcs.find((v) => v.id === vpcAsgId) : null;
  const vpcRed = exacta ?? deAsg ?? masArmada;
  const usada = versionUsada(estado, asg);
  // La versión que se revisa: la usada; si no hay (sin grupo, o su plantilla ya no existe), la mejor de las últimas.
  const vRev = usada ?? mejorPor(ultimasVersiones(estado), (pv) => evaluarPlantilla(estado, x, pv))?.candidata ?? null;
  const web = gruposWeb(estado, asg, servidores, { mejor: vRev, respaldo: respaldoWeb });
  const sgsAlb = alb ? alb.gruposSeguridad ?? [] : candidatosAlb(estado, web);
  const base = mejorPor(basesCandidatas(estado), (b) => checksDeBase(estado, x, b))?.candidata ?? null;
  // Los grupos de la base: los suyos; sin base, los propios que abren el puerto de MySQL y no son de los servidores ni del balanceador.
  const gruposDb = base
    ? base.gruposSeguridad ?? []
    : gruposPropios(estado)
        .filter((g) => !web.includes(g.id) && !sgsAlb.includes(g.id) && reglasPuertoAjenas(estado, [g.id], 3306).length)
        .map((g) => g.id);
  return { exacta: Boolean(exacta), vpcRed, asg, servidores, alb, tg, usada, vRev, web, sgsAlb, base, gruposDb };
}

/* ================================================================ red */

function checksRed(estado, x, ctx) {
  const tVpc = `Una red propia con el bloque ${x.vpcCidr}`;
  const tPub = 'Dos subredes de la empresa, en dos zonas, a las que se llega desde internet';
  const tPriv = 'Dos subredes en dos zonas a las que internet no llega';
  const v = ctx.vpcRed;
  if (!v) {
    const def = (estado.vpcs ?? []).find((z) => z.porDefecto);
    const rVpc = `En tu cuenta solo está la VPC que trae toda cuenta (${def?.cidr ?? '172.31.0.0/16'}). La empresa necesita una red propia con ${x.vpcCidr}.`;
    return [check('vpc', tVpc, 3, false, rVpc), check('publicas', tPub, 3, false, SIN_RED), check('privadas', tPriv, 2, false, SIN_RED)];
  }

  const rVpc = ctx.exacta
    ? `Tu VPC ${v.nombre ? `«${v.nombre}» ` : ''}${v.id} usa ${x.vpcCidr}: una red solo de la empresa, separada de la que trae toda cuenta y de cualquier experimento.`
    : `Tus VPC propias usan ${lista(propias(estado).map((z) => z.cidr))}; la empresa reservó ${x.vpcCidr} para que no choque con la red de las sucursales. Las subredes y lo demás se revisaron en ${v.cidr}.`;

  const subs = (estado.subredes ?? []).filter((s) => s.vpcId === v.id);
  const pubs = subs.filter((s) => esSubredPublica(estado, s.id));
  const privs = subs.filter((s) => !esSubredPublica(estado, s.id));
  const zonasPub = sinRepetir(pubs.map((s) => s.az));
  const zonasPriv = sinRepetir(privs.map((s) => s.az));
  const igw = (estado.igws ?? []).some((g) => g.vpcId === v.id);

  let rPub;
  const okPub = zonasPub.length >= 2;
  if (okPub) rPub = `Tienes subredes públicas en ${y(zonasPub)}: su tabla de rutas manda 0.0.0.0/0 a un gateway de internet. Ahí vive la entrada del portal, la única cara pública.`;
  else if (!subs.length) rPub = `Tu VPC ${v.id} todavía no tiene subredes.`;
  else if (pubs.length) rPub = `Solo hay subredes públicas en ${y(zonasPub)}. Si esa zona falla, el portal se queda sin entrada.`;
  else rPub = `Ninguna subred de ${v.id} tiene camino a internet: su tabla de rutas no manda 0.0.0.0/0 a ningún gateway de internet${igw ? '' : ', y la VPC no tiene uno conectado'}. Un balanceador ahí no recibiría a ningún agricultor.`;

  let rPriv;
  const okPriv = zonasPriv.length >= 2;
  if (okPriv) rPriv = `${lista(privs.map((s) => fmtSub(estado, s.id)))} no tienen ruta a ningún gateway de internet: nadie de afuera les llega. Ahí vive la base.`;
  else if (!subs.length) rPriv = `Tu VPC ${v.id} todavía no tiene subredes.`;
  else if (!privs.length) rPriv = `Todas las subredes de ${v.id} mandan 0.0.0.0/0 a un gateway de internet: no hay dónde poner la base sin que internet tenga camino hacia ella.`;
  else rPriv = `Solo ${lista(privs.map((s) => fmtSub(estado, s.id)))} ${privs.length === 1 ? 'es privada' : 'son privadas'}, en una sola zona. La base necesita subredes privadas en dos zonas para tener a dónde moverse si una falla.`;

  return [check('vpc', tVpc, 3, ctx.exacta, rVpc), check('publicas', tPub, 3, okPub, rPub), check('privadas', tPriv, 2, okPriv, rPriv)];
}

/* ============================================================ puertas */

function checksPuertas(estado, x, ctx) {
  const tAlb = 'La entrada del portal recibe HTTP (80) desde cualquier lugar';
  const tWeb = 'A los servidores solo les llega HTTP (80) que pasó por la entrada del portal, nunca desde una IP';
  const tDb = 'A la base solo le hablan los servidores del portal, nunca una IP ni una red';
  const tSsh = 'Nadie de internet puede intentar SSH (22) a los servidores';
  const { alb, web, sgsAlb, gruposDb } = ctx;
  const nombresAlb = nombresGrupos(estado, sgsAlb);
  const nombresWeb = nombresGrupos(estado, web);
  const sinWeb = ctx.asg ? sinServidores(ctx.asg) : SIN_PUERTAS_WEB;

  // La entrada del portal.
  let okAlb = false;
  let rAlb;
  if (!sgsAlb.length) rAlb = SIN_BALANCEADOR;
  else {
    okAlb = ['8.8.8.8', '201.141.33.10', x.ipCasa].every((ip) => gruposPermitenDesde(estado, sgsAlb, 'tcp', 80, { ip }).permite);
    const soloDefault = sgsAlb.every((id) => grupoPorId(estado, id)?.porDefecto);
    const origenes = sinRepetir(reglasPuerto(estado, sgsAlb, 80).map(({ r }) => fmtOrigen(estado, r.origen)));
    const quien = alb ? `Los grupos de «${alb.nombre}» (${nombresAlb})` : `Los grupos ${nombresAlb}`;
    if (okAlb) rAlb = `${nombresAlb} deja entrar el 80 desde cualquier IP: los agricultores entran desde su casa, la sucursal o el celular, sin dirección fija.`;
    else if (alb && soloDefault) rAlb = `Tu balanceador «${alb.nombre}» solo tiene el grupo default de la VPC, que deja entrar únicamente a recursos con ese mismo grupo: ningún agricultor le llega.`;
    else if (!origenes.length) rAlb = `${quien} no dejan entrar a nadie por el 80: ningún agricultor llega a la entrada del portal.`;
    else rAlb = `${quien} dejan entrar el 80 solo desde ${lista(origenes)}: los agricultores que entran desde el celular no llegarían.`;
  }

  // Los servidores, solo desde la entrada del portal.
  let okWeb = false;
  let rWeb;
  if (!web.length) rWeb = sinWeb;
  else {
    const r80 = reglasPuerto(estado, web, 80);
    const conCidr = r80.filter(({ r }) => esCidr(r.origen));
    const desdeAlb = r80.filter(({ r }) => sgsAlb.includes(r.origen));
    if (conCidr.length) {
      const hayPublico = conCidr.some(({ r }) => !cidrPrivado(r.origen));
      rWeb = `${nombresWeb} deja entrar el 80 desde ${lista(sinRepetir(conCidr.map(({ r }) => r.origen)))}: cualquiera ${hayPublico ? 'que conozca la IP de un servidor' : 'de esa red'} le llega directo, sin pasar por el balanceador.`;
    } else if (!sgsAlb.length || !desdeAlb.length) {
      // Qué hay de cada lado (valores de la cuenta): así se ve si el que no cuadra es el grupo de los servidores o el del balanceador.
      const origenesSg = sinRepetir(r80.filter(({ r }) => !esCidr(r.origen)).map(({ r }) => fmtOrigen(estado, r.origen)));
      rWeb = alb
        ? origenesSg.length
          ? `${nombresWeb} deja entrar el 80 solo desde ${lista(origenesSg)}, y el balanceador «${alb.nombre}» usa ${nombresAlb || 'ningún grupo'}: no alcanza el 80 de los servidores, los ve enfermos y no les manda a nadie.`
          : `Con las reglas de ${nombresWeb}, el balanceador «${alb.nombre}» no alcanza el 80 de los servidores: los ve enfermos y no les manda a nadie.`
        : `Con las reglas de ${nombresWeb}, ningún balanceador alcanzaría el 80 de los servidores.`;
    } else {
      okWeb = true;
      rWeb = `${nombresWeb} solo deja entrar el 80 desde el grupo del balanceador: grupos de seguridad encadenados. Aunque alguien conozca la IP de un servidor, no entra sin pasar por la entrada del portal.`;
    }
  }

  // La base, solo desde los servidores.
  let okDb = false;
  let rDb;
  const base = ctx.base;
  const r3306 = reglasPuertoAjenas(estado, gruposDb, 3306);
  const propiosDb = gruposDb.filter((id) => !grupoPorId(estado, id)?.porDefecto);
  const nombresDb = nombresGrupos(estado, propiosDb.length ? propiosDb : gruposDb);
  if (!gruposDb.length) rDb = SIN_BASE;
  else if (!web.length) rDb = SIN_PUERTAS_WEB;
  else if (base && gruposDb.every((id) => grupoPorId(estado, id)?.porDefecto)) {
    const webTieneDefault = web.some((id) => gruposDb.includes(id));
    rDb = `La base solo usa el grupo default de la VPC: deja entrar a cualquier recurso que tenga ese mismo grupo${webTieneDefault ? '' : ', y tus servidores no lo tienen'}.`;
  } else if (!r3306.length) rDb = `${nombresDb} no deja entrar a nadie por el puerto de MySQL: los servidores del portal no le pueden hablar a la base.`;
  else {
    const conCidr = r3306.filter(({ r }) => esCidr(r.origen));
    const otros = r3306.filter(({ r }) => !esCidr(r.origen) && !web.includes(r.origen));
    const activa = base && ACTIVAS_RDS.includes(base.estado) && ctx.servidores.length;
    const noLlegan = activa ? ctx.servidores.filter((i) => !conexionBase(estado, i.id, base.id).ok) : [];
    if (conCidr.length) {
      const esCasa = conCidr.some(({ r }) => r.origen === `${x.ipCasa}/32`);
      const esVpc = conCidr.every(({ r }) => cidrPrivado(r.origen));
      rDb = `${describirReglas(conCidr)}${esCasa ? ' (es la IP de tu casa)' : ''}: ${esVpc ? 'cualquier máquina de la red llega a la base, no solo los servidores del portal' : 'una dirección de afuera toca la puerta de la base'}.`;
    } else if (otros.length) {
      rDb = `${nombresDb} deja entrar a la base desde ${lista(sinRepetir(otros.map(({ r }) => fmtOrigen(estado, r.origen))))}; tus servidores usan ${nombresWeb}, así que no le pueden hablar.`;
    } else if (noLlegan.length) {
      rDb = `${noLlegan.length} de ${ctx.servidores.length} servidores no llegan al puerto de MySQL de «${base.id}» (por ejemplo ${noLlegan[0].id}): las reglas de la base no los dejan pasar.`;
    } else {
      okDb = true;
      const conDefault = base && gruposDb.some((id) => grupoPorId(estado, id)?.porDefecto);
      rDb =
        `${nombresDb} solo deja entrar el 3306 (MySQL) desde ${nombresWeb}, el grupo de los servidores${activa ? `, y tus ${ctx.servidores.length} servidores llegan a la base` : ''}. Si mañana el grupo lanza otro servidor, también llega, sin tocar la regla.` +
        (conDefault ? ' Tu base también tiene el grupo default, que solo deja entrar a recursos con ese mismo grupo; no estorba, pero lo más limpio es quitarlo.' : '');
    }
  }

  // SSH: falla solo un bloque público más grande que una IP (la misma regla que el final).
  let okSsh = false;
  let rSsh;
  if (!web.length) rSsh = sinWeb;
  else {
    const r22 = reglasPuerto(estado, web, 22);
    const cidrs = r22.filter(({ r }) => esCidr(r.origen));
    const abiertas = cidrs.filter(({ r }) => !cidrPrivado(r.origen) && !String(r.origen).endsWith('/32'));
    const unaIp = cidrs.filter(({ r }) => !cidrPrivado(r.origen));
    if (abiertas.length) {
      const mundo = abiertas.some(({ r }) => ['0.0.0.0/0', '::/0'].includes(r.origen));
      rSsh = `${describirReglas(abiertas)}: ${mundo ? 'cualquier computadora del mundo' : 'todo un bloque de direcciones de internet'} puede intentar entrar por SSH a los servidores.`;
    } else {
      okSsh = true;
      if (unaIp.length) rSsh = `Solo dejas el 22 a una IP (${lista(sinRepetir(unaIp.map(({ r }) => r.origen)))}): no está abierto a todo internet. Lo más seguro es no abrirlo.`;
      else if (r22.length) rSsh = `El 22 solo se abre a ${lista(sinRepetir(r22.map(({ r }) => fmtOrigen(estado, r.origen))))}, que no es internet.`;
      else rSsh = 'Ninguna regla deja intentar el 22 desde internet: una puerta menos que atacar. Para administrar servidores sin SSH, AWS tiene Session Manager.';
    }
  }

  return [check('alb-abierto', tAlb, 3, okAlb, rAlb), check('web-solo-alb', tWeb, 5, okWeb, rWeb), check('db-solo-web', tDb, 4, okDb, rDb), check('sin-ssh', tSsh, 2, okSsh, rSsh)];
}

/* ============================================================= acceso */

function checksAcceso(estado, x, ctx) {
  const tMin = 'Un rol para los servidores que solo puede leer archivos de S3';
  const tServ = 'Los servidores que el grupo tiene hoy usan un rol que lee S3';
  const tFut = 'Los servidores que se lancen mañana también traen ese rol';
  const { asg, servidores, usada } = ctx;
  const roles = estado.iam?.roles ?? [];
  const rolDe = (nombre) => roles.find((r) => normal(r.nombre) === normal(nombre)) ?? null;
  const deEc2 = roles.filter((r) => r.servicio === 'ec2.amazonaws.com');
  // El rol que se revisa: el de los servidores, el de la plantilla o el mejor de los roles de EC2.
  const candidatos = [
    ...servidores.map((i) => i.rolIam).filter(Boolean),
    ctx.vRev?.version?.datos?.perfilIam,
    mejorPor(deEc2, (r) => [{ ok: rolMinimoS3(estado, r.nombre), puntos: 2 }, { ok: rolLeeS3(estado, r.nombre), puntos: 1 }])?.candidata?.nombre
  ];
  const rol = candidatos.map((n) => (n ? rolDe(n) : null)).find(Boolean) ?? null;

  // Mínimo privilegio.
  let okMin = false;
  let rMin;
  if (!rol) {
    rMin = roles.length
      ? `Tus roles (${lista(roles.map((r) => r.nombre))}) confían en ${lista(sinRepetir(roles.map((r) => r.servicio)))}, no en EC2: un servidor no los puede usar.`
      : SIN_ROL;
  } else if (rol.servicio !== 'ec2.amazonaws.com') rMin = `«${rol.nombre}» confía en ${rol.servicio}, no en EC2: un servidor no lo puede usar.`;
  else if (rolMinimoS3(estado, rol.nombre)) {
    okMin = true;
    rMin = `«${rol.nombre}» confía en EC2 y solo tiene ${lista(rol.politicas)}: los servidores leen los certificados, pero no pueden borrarlos ni tocar nada más. Mínimo privilegio, sin llaves guardadas.`;
  } else {
    const deMas = (rol.politicas ?? []).filter((p) => !['AmazonS3ReadOnlyAccess', 'AmazonSSMManagedInstanceCore'].includes(p));
    // Primero si lee S3 (si no, sobra permiso Y falta el que importa); luego qué tanto sobra: escribir, ver toda la cuenta o ver otros servicios.
    const escribe = deMas.some((p) => politicaIam(p)?.acceso !== 'lectura');
    const todaLaCuenta = deMas.some((p) => politicaIam(p)?.servicio === '*');
    if (!rolLeeS3(estado, rol.nombre)) {
      const ademas = deMas.length ? `, y en cambio ${escribe ? 'ven y cambian' : 'ven'} otros servicios de la cuenta` : '';
      rMin = `«${rol.nombre}» tiene ${lista(rol.politicas ?? [], 'ninguna política')}: con eso los servidores no pueden leer los certificados${ademas}.`;
    } else if (deMas.includes('AmazonS3FullAccess')) rMin = `«${rol.nombre}» tiene ${lista(rol.politicas)}. Con eso un servidor también puede borrar o cambiar los certificados.`;
    else if (escribe) rMin = `«${rol.nombre}» tiene ${lista(rol.politicas)}. Con eso un servidor puede ver y cambiar mucho más que el bucket de certificados.`;
    else if (todaLaCuenta) rMin = `«${rol.nombre}» tiene ${lista(rol.politicas)}. Con eso un servidor puede ver la configuración de toda la cuenta, no solo los certificados.`;
    else rMin = `«${rol.nombre}» tiene ${lista(rol.politicas)}. Con eso un servidor también puede ver otros servicios de la cuenta, no solo los certificados.`;
  }

  // Los servidores de hoy: los que están en servicio o, si el grupo los está
  // reemplazando (por ejemplo, porque el balanceador no les llega), los que
  // está lanzando. Así un error de las puertas no cuesta también este punto.
  let okServ = false;
  let rServ;
  const lanzando = asg
    ? (asg.instancias ?? [])
        .filter((m) => m.ciclo !== 'Terminating')
        .map((m) => (estado.instancias ?? []).find((i) => i.id === m.id))
        .filter((i) => i && ['pending', 'running'].includes(i.estado))
    : [];
  const hoy = servidores.length ? servidores : lanzando;
  const cuales = servidores.length ? 'servidores en servicio' : 'servidores que el grupo está lanzando';
  if (!asg) rServ = SIN_GRUPO;
  else if (!hoy.length) rServ = sinServidores(asg);
  else {
    const n = hoy.length;
    const sinRol = hoy.filter((i) => !i.rolIam);
    const malos = hoy.filter((i) => i.rolIam && !rolLeeS3(estado, i.rolIam));
    if (sinRol.length) rServ = `${sinRol.length} de ${n} ${cuales} no traen ningún rol (${lista(sinRol.map((i) => i.id))}): no pueden leer los certificados sin una llave guardada.`;
    else if (malos.length) rServ = `${malos.length} de ${n} ${cuales} traen «${malos[0].rolIam}», que no deja leer S3.`;
    else {
      okServ = true;
      rServ = `Tus ${n} ${cuales} usan «${sinRepetir(hoy.map((i) => i.rolIam)).join('», «')}»: leen los certificados sin llaves en el código.`;
    }
  }

  // Los servidores de mañana: la versión de la plantilla que el grupo usa.
  let okFut = false;
  let rFut;
  if (!asg) rFut = SIN_GRUPO;
  else if (!usada) rFut = plantillaBorrada(asg);
  else {
    const { plantilla: p, version: v } = usada;
    const perfil = v.datos?.perfilIam;
    if (perfil && rolLeeS3(estado, perfil)) {
      okFut = true;
      rFut = `La versión ${v.numero} de «${p.nombre}», con la que tu grupo lanza servidores, trae «${perfil}»: cualquier servidor nuevo (por una falla o por crecer) arranca con el permiso.`;
    } else if (perfil) rFut = `La versión ${v.numero} de «${p.nombre}» trae «${perfil}», que no deja leer S3.`;
    else {
      rFut = `${servidores.some((i) => i.rolIam) ? 'Tus servidores de hoy ya tienen rol, pero l' : 'L'}a versión ${v.numero} de «${p.nombre}», que es con la que tu grupo «${asg.nombre}» lanza servidores, no trae ningún rol: el próximo servidor arrancará sin permiso para leer los certificados.`;
    }
  }

  return [check('minimo', tMin, 3, okMin, rMin), check('servidores', tServ, 2, okServ, rServ), check('futuros', tFut, 2, okFut, rFut)];
}

/* ============================================================= portal */

function checksPortal(estado, x, ctx) {
  const tAlb = 'Un Application Load Balancer expuesto a internet, activo, en dos zonas, que reparte HTTP (80)';
  const tPlant = 'La launch template usa Amazon Linux 2023, un tipo micro y el script de la tarea';
  const tAsg = 'Un grupo de Auto Scaling con la plantilla, en dos zonas, que nunca baja de 2 servidores';
  const tSalud = 'Si la página de un servidor deja de contestar, el grupo lo reemplaza aunque la máquina siga encendida';
  const tSanos = 'Al menos 2 servidores sanos detrás del balanceador, en 2 zonas';
  const tPag = `La dirección del balanceador abre la página y dice «${x.textoPagina}»`;
  const tRed = 'El balanceador y los servidores viven en la red propia de la empresa';
  const { asg, alb, vRev } = ctx;
  const plantillas = estado.autoscaling?.plantillas ?? [];
  const destinos = estado.elb?.gruposDestino ?? [];

  // El balanceador.
  let okAlb = false;
  let rAlb;
  if (!alb) rAlb = SIN_BALANCEADOR;
  else {
    const zonas = zonasDe(estado, alb.subredes);
    const priv = (alb.subredes ?? []).filter((id) => !esSubredPublica(estado, id));
    const oyente = (alb.oyentes ?? []).some((o) => o.protocolo === 'HTTP' && o.puerto === 80 && gruposDeOyente(o).length);
    if (alb.esquema !== 'internet-facing') rAlb = `«${alb.nombre}» es internal: su dirección solo se alcanza desde dentro de la VPC y ningún agricultor llegaría. Ese esquema no cambia después de crearlo.`;
    else if (priv.length) rAlb = `«${alb.nombre}» está en ${lista(priv.map((id) => fmtSub(estado, id)))}, subredes sin camino a internet: nadie de afuera le llega.`;
    else if (zonas.length < 2) rAlb = `«${alb.nombre}» solo está en ${y(zonas)}: si esa zona falla, el portal se queda sin entrada.`;
    else if (!oyente) rAlb = `«${alb.nombre}» no tiene un oyente HTTP:80 que reparta a los servidores (tiene: ${lista((alb.oyentes ?? []).map((o) => `${o.protocolo}:${o.puerto}`))}).`;
    else if (alb.estado !== 'active') rAlb = `«${alb.nombre}» todavía está en ${alb.estado}; tarda unos 20 segundos en quedar activo.`;
    else {
      okAlb = true;
      rAlb = `«${alb.nombre}» es internet-facing y vive en ${y(zonas)}: una sola dirección para los clientes que reparte a los servidores sanos. Si una zona falla, sigue atendiendo desde la otra.`;
    }
  }

  // La plantilla (la que usa el grupo o, sin ella, la mejor de las últimas).
  let okPlant = false;
  let rPlant;
  if (!vRev) rPlant = asg ? plantillaBorrada(asg) : SIN_PLANTILLA;
  else {
    const { plantilla: p, version: v } = vRev;
    const d = v.datos ?? {};
    const u = analizarUserData({ ami: d.ami, userData: d.userData });
    if (d.ami !== 'al2023') rPlant = `La versión ${v.numero} de «${p.nombre}» usa ${d.ami}; la empresa pidió Amazon Linux 2023.`;
    else if (!['t2.micro', 't3.micro'].includes(d.tipo)) rPlant = `La versión ${v.numero} de «${p.nombre}» usa ${d.tipo}; se pidió un tipo micro (t2 o t3).`;
    else if (!contiene(d.userData ?? '', x.textoPagina)) rPlant = `El script de la versión ${v.numero} de «${p.nombre}» no dice «${x.textoPagina}»: los servidores mostrarían otra página.`;
    else if (!u.corrio || u.problemas.length) rPlant = `El script de la versión ${v.numero} de «${p.nombre}» no corre al arrancar: ${u.problemas[0] ?? 'no trae un script que se pueda ejecutar.'}`;
    else {
      okPlant = true;
      rPlant = `La versión ${v.numero} de «${p.nombre}» usa Amazon Linux 2023, ${d.tipo} y el script que instala Apache con «${x.textoPagina}»: todos los servidores salen iguales.`;
    }
  }

  // El grupo de Auto Scaling.
  let okAsg = false;
  let rAsg;
  if (!asg) rAsg = SIN_GRUPO;
  else {
    const p = plantillas.find((q) => q.id === asg.plantilla?.id) ?? null;
    const zonas = zonasDe(estado, asg.subredes);
    if (!p) rAsg = plantillaBorrada(asg);
    else if (zonas.length < 2) rAsg = `«${asg.nombre}» solo tiene subredes en ${y(zonas)}: si esa zona se cae, el portal se cae con ella.`;
    else if (asg.min < 2 || asg.deseado < 2) rAsg = `«${asg.nombre}» tiene mínimo ${asg.min} y deseado ${asg.deseado}: con menos de 2, si uno falla no queda nadie atendiendo mientras llega el reemplazo.`;
    else {
      okAsg = true;
      rAsg = `«${asg.nombre}» usa «${p.nombre}» y reparte sus servidores en ${y(zonas)}, con mínimo ${asg.min}: si un servidor o una zona falla, lanza otro solo.`;
    }
  }

  // Se entera por el balanceador.
  let okSalud = false;
  let rSalud;
  if (!asg) rSalud = SIN_GRUPO;
  else if (asg.tipoSalud === 'ELB' && (asg.gruposDestino ?? []).length) {
    okSalud = true;
    rSalud = `«${asg.nombre}» usa las revisiones de salud del balanceador (ELB health checks): si Apache se cae con la máquina prendida, el balanceador la marca enferma y el grupo la reemplaza.`;
  } else if (asg.tipoSalud === 'ELB') rSalud = `«${asg.nombre}» quiere enterarse por el balanceador, pero no está conectado a ninguno: nadie le avisa cuando una página deja de contestar.`;
  else rSalud = `«${asg.nombre}» solo se fija en que la máquina esté encendida. Si Apache se cae con la máquina prendida, el grupo no se entera y no lo reemplaza: te quedas con un servidor menos.`;

  // Sanos detrás del balanceador.
  let okSanos = false;
  let rSanos;
  if (!asg) rSanos = SIN_GRUPO;
  else if (!(asg.gruposDestino ?? []).length) rSanos = `«${asg.nombre}» no está conectado al balanceador: el balanceador no conoce a sus servidores y no les manda a nadie.`;
  else {
    const delAsg = destinos.filter((t) => asg.gruposDestino.includes(t.arn));
    const tg = ctx.tg && asg.gruposDestino.includes(ctx.tg.arn) ? ctx.tg : delAsg[0] ?? null;
    const reparte = (t) => (alb?.oyentes ?? []).some((o) => gruposDeOyente(o).includes(t.arn));
    if (!tg) rSanos = `«${asg.nombre}» está conectado a un reparto que ya no existe: el balanceador no conoce a sus servidores.`;
    else if (alb && !reparte(tg)) rSanos = `El balanceador «${alb.nombre}» no reparte hacia los servidores de «${asg.nombre}».`;
    else {
      const ids = new Set((asg.instancias ?? []).map((m) => m.id));
      const suyos = (tg.destinos ?? []).filter((d) => ids.has(d.id));
      const sanos = suyos.filter((d) => d.salud === 'healthy');
      const zonaDe = (id) => (estado.instancias ?? []).find((i) => i.id === id)?.az;
      const zonas = sinRepetir(sanos.map((d) => zonaDe(d.id)).filter(Boolean));
      if (sanos.length >= 2 && zonas.length >= 2) {
        okSanos = true;
        rSanos = `${sanos.length} servidores healthy en «${tg.nombre}», en ${y(zonas)}: el balanceador solo manda clientes a los sanos.`;
      } else if (!suyos.length) rSanos = sinServidores(asg);
      else {
        const estados = suyos.map((d) => `${d.id}: ${d.salud}${d.motivo?.codigo ? ` (${d.motivo.codigo})` : ''}`).join(', ');
        const codigos = suyos.map((d) => d.motivo?.codigo);
        const consejo = codigos.includes('Target.Timeout')
          ? ' El balanceador pregunta por el puerto 80 y nadie le contesta a tiempo: algo entre el balanceador y los servidores no lo deja pasar.'
          : codigos.includes('Target.FailedHealthChecks') || codigos.includes('Target.ResponseCodeMismatch')
            ? ' Los servidores contestan, pero no con la página: el script quizá no es el de la tarea (solo corre en el primer arranque).'
            : suyos.some((d) => d.salud === 'draining')
              ? ' Hay servidores saliendo (draining): el grupo está reemplazando a los que el balanceador marcó enfermos. Si se repite cada vez que revisas, el balanceador no logra hablar con ellos.'
              : suyos.some((d) => d.salud === 'initial')
              ? ' Los que dicen initial todavía están pasando sus primeras revisiones (unos 10 segundos).'
              : '';
        rSanos = `Detrás del balanceador tus servidores están así: ${estados}. Se necesitan al menos 2 sanos (healthy) en 2 zonas.${consejo}`;
      }
    }
  }

  // La página por el balanceador (solo los datos de probarPagina; su diagnóstico no se pega).
  let okPag = false;
  let rPag;
  if (!alb) rPag = SIN_BALANCEADOR;
  else if (alb.estado !== 'active') rPag = `«${alb.nombre}» todavía está en ${alb.estado}: su dirección aún no contesta.`;
  else {
    const r = probarPagina(estado, `http://${alb.dns}`, { turno: 0 });
    if (r.resultado === 'ok' && r.codigoHttp === 200 && contiene(r.html, x.textoPagina)) {
      okPag = true;
      rPag = `Al abrir http://${alb.dns} sale la página con «${x.textoPagina}»: el portal ya atiende por el balanceador.`;
    } else if (r.resultado === 'ok' && r.codigoHttp === 200) rPag = `La página abre, pero no dice «${x.textoPagina}»: los servidores muestran otro contenido.`;
    else if (r.resultado === 'ok') {
      const c = r.codigoHttp;
      rPag = `Al abrir http://${alb.dns} sale ${c ? `HTTP ${c}` : 'una respuesta vacía'}${c === 503 ? ': el balanceador no tiene servidores sanos a quién mandar la visita' : c === 502 || c === 504 ? ': el balanceador no logra respuesta de los servidores' : ''}.`;
    } else {
      const porQue = { timeout: 'nadie contestó a tiempo', dns: 'esa dirección no existe', rechazada: 'la conexión fue rechazada' }[r.resultado] ?? r.resultado;
      rPag = `Al abrir http://${alb.dns} no hay respuesta (${porQue}): la entrada del portal no recibe visitas de afuera.`;
    }
  }

  // Todo en la red de la empresa (no exige el bloque exacto: eso ya lo cobra red/vpc).
  let okRed = false;
  let rRed;
  if (!alb) rRed = SIN_BALANCEADOR;
  else if (!asg) rRed = SIN_GRUPO;
  else {
    const vpcAsg = vpcDeAsg(estado, asg);
    const def = (estado.vpcs ?? []).find((v) => v.porDefecto);
    const enDefault = [!esPropia(estado, alb.vpcId) ? 'tu balanceador' : null, !esPropia(estado, vpcAsg) ? 'tu grupo de servidores' : null].filter(Boolean);
    const quien = y(enDefault);
    if (enDefault.length) rRed = `${quien[0].toUpperCase()}${quien.slice(1)} ${enDefault.length > 1 ? 'viven' : 'vive'} en ${def?.cidr ?? '172.31.0.0/16'}, la VPC que trae toda cuenta. El portal debía vivir en la red de la empresa.`;
    else if ((asg.subredes ?? []).some((id) => subredDe(estado, id)?.vpcId !== alb.vpcId)) rRed = `El balanceador vive en ${alb.vpcId} y los servidores en ${vpcAsg}: un balanceador solo reparte a servidores de su propia VPC.`;
    else {
      okRed = true;
      rRed = `«${alb.nombre}» y «${asg.nombre}» viven en ${fmtVpc(estado.vpcs.find((v) => v.id === alb.vpcId))}, la red de la empresa.`;
    }
  }

  return [
    check('alb', tAlb, 5, okAlb, rAlb),
    check('plantilla', tPlant, 3, okPlant, rPlant),
    check('asg', tAsg, 5, okAsg, rAsg),
    check('salud', tSalud, 3, okSalud, rSalud),
    check('sanos', tSanos, 5, okSanos, rSanos),
    check('pagina', tPag, 4, okPag, rPag),
    check('en-su-red', tRed, 3, okRed, rRed)
  ];
}

/* ============================================================ pedidos */

const T_PEDIDOS = (x) => ({
  existe: 'Una base MySQL administrada por AWS, lista para usarse',
  zonas: 'Si cae la zona de la base, otra zona sigue atendiendo sola en uno o dos minutos',
  privada: 'Internet no alcanza la base: sin dirección pública y solo en subredes privadas',
  cifrada: 'Los datos de la base se guardan cifrados',
  retencion: `La base se puede regresar a cualquier momento de los últimos ${x.retencion} días`
});

/** Los cinco puntos de la base sobre una base candidata (también sirve para elegir la que más cumple). */
function checksDeBase(estado, x, b) {
  const t = T_PEDIDOS(x);

  let rExiste;
  const okExiste = b.motor === 'mysql' && ACTIVAS_RDS.includes(b.estado);
  if (okExiste) rExiste = `«${b.id}» es MySQL ${b.version} en Amazon RDS: AWS se encarga de los parches y de los respaldos.`;
  else if (b.motor !== 'mysql') rExiste = `«${b.id}» usa ${b.motor}; la aplicación de pedidos habla MySQL y no se va a reescribir.`;
  else if (b.estado === 'creating') rExiste = `«${b.id}» todavía está en ${b.estado}; tarda unos 30 segundos.`;
  else rExiste = `«${b.id}» está en ${b.estado}: así todavía no atiende pedidos.`;

  let rZonas;
  const okZonas = Boolean(b.multiAz && b.zonaSecundaria);
  const replica = (estado.rds?.instancias ?? []).find((r) => r.rol === 'replica' && r.fuente === b.id);
  if (okZonas) rZonas = `«${b.id}» es Multi-AZ DB instance: tiene una copia en espera en ${b.zonaSecundaria}. Si cae ${b.zona}, AWS cambia sola a la copia en uno o dos minutos, con la misma dirección.`;
  else if (b.pendientes?.multiAz === true) rZonas = `El cambio de «${b.id}» quedó programado para la próxima ventana de mantenimiento: hoy la base sigue en una sola zona.`;
  else if (b.estado === 'modifying' && b.cambiosEnCurso?.multiAz) rZonas = `«${b.id}» se está modificando: espera unos 10 segundos.`;
  else if (replica) rZonas = `«${b.id}» vive solo en ${b.zona}. Tienes una réplica de lectura en ${replica.zona}: sirve para repartir consultas, pero si cae la principal alguien tiene que promoverla a mano y el portal cambiaría de dirección.`;
  else rZonas = `«${b.id}» vive solo en ${b.zona}. Si esa zona se cae, la base se apaga hasta que alguien la restaure, y la empresa pidió que siga atendiendo sola en uno o dos minutos.`;

  const subs = subredesDeBase(estado, b);
  const pub = subs.filter((id) => esSubredPublica(estado, id));
  const zonasBase = zonasDe(estado, subs);
  const propia = esPropia(estado, b.vpcId);
  const okPriv = b.publica === false && propia && subs.length > 0 && !pub.length && zonasBase.length >= 2;
  let rPriv;
  if (okPriv) rPriv = `«${b.id}» no tiene dirección pública y su grupo de subredes solo tiene ${lista(subs.map((id) => fmtSub(estado, id)))}, sin camino a internet.`;
  else {
    const partes = [];
    if (b.publica) partes.push(`«${b.id}» tiene dirección pública: desde internet se puede intentar entrar.`);
    if (!propia) {
      const def = (estado.vpcs ?? []).find((v) => v.id === b.vpcId);
      partes.push(`«${b.id}» vive en ${def?.cidr ?? b.vpcId}, la VPC que trae toda cuenta, donde todas las subredes son públicas.`);
    } else if (pub.length) {
      partes.push(`El grupo de subredes de «${b.id}» (${b.grupoSubredes}) incluye ${lista(pub.map((id) => fmtSub(estado, id)))}, que mandan 0.0.0.0/0 a un gateway de internet: la base podría quedar a un paso de internet.`);
    } else if (zonasBase.length < 2) partes.push(`El grupo de subredes de «${b.id}» solo cubre ${y(zonasBase) || 'ninguna zona'}.`);
    rPriv = partes.join(' ');
  }

  const okCif = b.cifrada === true;
  const rCif = okCif
    ? `«${b.id}» cifra sus datos y sus respaldos con KMS: un respaldo copiado fuera de la cuenta no se puede leer.`
    : `«${b.id}» guarda los datos sin cifrar: el nombre, RFC y teléfono de los agricultores quedan legibles en cualquier copia.`;

  const okRet = Number(b.retencion) >= x.retencion;
  let rRet;
  if (okRet) rRet = `«${b.id}» guarda respaldos automáticos de ${b.retencion} días: se puede regresar a cualquier segundo de ese periodo.`;
  else if (!b.retencion) {
    const s = (estado.rds?.snapshots ?? []).find((z) => z.tipo === 'manual' && z.instanciaId === b.id);
    rRet = s
      ? `«${b.id}» no guarda respaldos automáticos. Tu snapshot «${s.id}» regresa la base al momento en que lo tomaste, no a cualquier momento de los últimos ${x.retencion} días.`
      : `«${b.id}» no guarda respaldos automáticos: si alguien borra pedidos, no hay a qué momento regresar.`;
  } else rRet = `«${b.id}» guarda respaldos automáticos de ${b.retencion} días; la empresa pidió poder regresar a cualquier momento de los últimos ${x.retencion}.`;

  return [
    check('existe', t.existe, 3, okExiste, rExiste),
    check('dos-zonas', t.zonas, 5, okZonas, rZonas),
    check('privada', t.privada, 4, okPriv, rPriv),
    check('cifrada', t.cifrada, 2, okCif, rCif),
    check('retencion', t.retencion, 4, okRet, rRet)
  ];
}

function checksPedidos(estado, x, ctx) {
  if (ctx.base) return checksDeBase(estado, x, ctx.base);
  const t = T_PEDIDOS(x);
  const otras = (estado.rds?.instancias ?? []).filter((b) => !['deleting', 'deleted'].includes(b.estado));
  const r = otras.length
    ? `Solo hay ${lista(otras.map((b) => `«${b.id}» (${b.rol === 'replica' ? 'réplica de lectura' : 'miembro de un clúster'})`))}; se revisa una base principal MySQL.`
    : SIN_BASE;
  return [
    check('existe', t.existe, 3, false, r),
    check('dos-zonas', t.zonas, 5, false, r),
    check('privada', t.privada, 4, false, r),
    check('cifrada', t.cifrada, 2, false, r),
    check('retencion', t.retencion, 4, false, r)
  ];
}

/* ======================================================= certificados */

const ARCHIVO = ['GLACIER_IR', 'GLACIER', 'DEEP_ARCHIVE'];
const POCO_FRECUENTE = ['STANDARD_IA', 'ONEZONE_IA', 'INTELLIGENT_TIERING'];

function checksCertificados(estado, x) {
  const tBloq = 'Nadie de internet puede leer el bucket, aunque alguien agregue después una política o un permiso público';
  const tArch = `A los ${x.diasArchivo} días todos los certificados pasan solos a una clase de archivo`;
  const tClase = 'Esa clase es la más barata que devuelve un archivo en hasta 12 horas';
  const tBorr = 'Ninguna regla borra los certificados antes de 5 años';
  const { bucket: b } = elegirBucket(estado, x.bucket, 'surco-certificados');
  if (!b) {
    const r = `El bucket ${x.bucket} ya no está: con él se fueron los certificados que había.`;
    return [check('bloqueo', tBloq, 4, false, r), check('archivo', tArch, 2, false, r), check('clase', tClase, 2, false, r), check('sin-borrar', tBorr, 2, false, r)];
  }

  // El bloqueo de acceso público (las cuatro protecciones).
  const bp = b.bloqueoPublico ?? {};
  const apagadas = ['aclsNuevas', 'aclsCualquiera', 'politicasNuevas', 'politicasCualquiera'].filter((k) => bp[k] !== true);
  const okBloq = !apagadas.length;
  let rBloq;
  if (okBloq) rBloq = `Las cuatro protecciones contra acceso público de ${b.nombre} están encendidas: aunque alguien agregue una política o un permiso público, S3 no deja abrir los certificados.`;
  else {
    const faltan = [
      apagadas.some((k) => k.startsWith('acls')) ? 'los permisos ACL' : null,
      apagadas.some((k) => k.startsWith('politicas')) ? 'las políticas del bucket' : null
    ].filter(Boolean);
    const n = apagadas.length;
    rBloq = `${b.nombre} tiene apagadas ${n} de 4 protecciones contra acceso público${n < 4 ? ` (las que faltan cubren ${y(faltan)})` : ''}: bastaría una política o un permiso público para que cualquiera lea los certificados.`;
  }

  // El ciclo de vida.
  const ciclo = b.ciclo ?? [];
  const reglasTodo = reglasTodoElBucket(b);
  const transicionesTodo = reglasTodo.flatMap((r) => (r.transiciones ?? []).map((t) => ({ r, t })));
  const aArchivo = transicionesTodo.filter(({ t }) => ARCHIVO.includes(t.clase));

  const okArch = aArchivo.some(({ t }) => t.dias === x.diasArchivo);
  let rArch;
  if (okArch) {
    const { r, t } = aArchivo.find(({ t: z }) => z.dias === x.diasArchivo);
    rArch = `Tu regla «${r.nombre}» manda todo el bucket a ${claseS3(t.clase)?.nombre ?? t.clase} el día ${t.dias}: lo que casi no se consulta deja de pagar como si se leyera diario.`;
  } else if (!ciclo.length) rArch = sinRegla(b);
  else if (aArchivo.length) rArch = `Tu regla manda los certificados a archivo el día ${aArchivo[0].t.dias}; la empresa dijo que casi nadie los consulta después de ${x.diasArchivo}.`;
  else {
    const frecuente = transicionesTodo.find(({ t }) => POCO_FRECUENTE.includes(t.clase));
    const conPrefijo = ciclo.find((r) => r.estado === 'Enabled' && r.prefijo);
    const apagada = ciclo.find((r) => r.estado !== 'Enabled');
    if (frecuente) rArch = `Tu regla «${frecuente.r.nombre}» los manda a ${claseS3(frecuente.t.clase)?.nombre ?? frecuente.t.clase}: sigue pagando por un acceso inmediato que la empresa no necesita.`;
    else if (conPrefijo) rArch = `Tu regla «${conPrefijo.nombre}» solo aplica al prefijo ${conPrefijo.prefijo}: los demás certificados se quedan en la clase de siempre.`;
    else if (apagada) rArch = `Tu regla «${apagada.nombre}» está deshabilitada.`;
    else rArch = `${b.nombre} ${describirReglasCiclo(b)}.`;
  }

  // La clase que se revisa es la del día de la tarea (si hay una transición ese día): Glacier ese día y Deep Archive meses después no cumple.
  const enDia = aArchivo.filter(({ t }) => t.dias === x.diasArchivo);
  const deep = (enDia.length ? enDia : aArchivo).find(({ t }) => t.clase === 'DEEP_ARCHIVE');
  const okClase = Boolean(deep);
  let rClase;
  if (okClase) rClase = 'Glacier Deep Archive es la clase más barata de S3 y devuelve un objeto en hasta 12 horas: justo lo que SENASICA puede esperar.';
  else if (!aArchivo.length) rClase = 'Todavía no hay una regla que mande los certificados a archivo: este punto se revisa en ella.';
  else {
    const { r, t } = enDia[0] ?? aArchivo[0];
    rClase = `Tu regla «${r.nombre}» manda los certificados a una clase que los devuelve ${t.clase === 'GLACIER_IR' ? 'al instante' : 'en minutos u horas'}. La empresa puede esperar hasta 12 horas, y hay una clase más barata que también cumple eso.`;
  }

  const activas = ciclo.filter((r) => r.estado === 'Enabled');
  const conTransicion = activas.some((r) => (r.transiciones ?? []).length);
  const borra = activas.find((r) => r.expiracionDias !== null && r.expiracionDias !== undefined && r.expiracionDias < 1825);
  const okBorr = conTransicion && !borra;
  let rBorr;
  if (okBorr) {
    const conExp = activas.find((r) => r.expiracionDias);
    rBorr = `Ninguna regla borra los certificados antes de 5 años${conExp ? ` (la expiración es el día ${conExp.expiracionDias})` : ''}.`;
  } else if (borra) rBorr = `La regla «${borra.nombre}» borra ${borra.prefijo ? `lo que está en ${borra.prefijo}` : 'los certificados'} el día ${borra.expiracionDias}: la empresa pidió guardarlos al menos 5 años.`;
  else rBorr = sinRegla(b);

  return [check('bloqueo', tBloq, 4, okBloq, rBloq), check('archivo', tArch, 2, okArch, rArch), check('clase', tClase, 2, okClase, rClase), check('sin-borrar', tBorr, 2, okBorr, rBorr)];
}

/* ========================================================== vigilancia */

function checksVigilancia(estado, x) {
  const tAlarma = `Una alarma del procesador de todos los servidores en conjunto, arriba de ${x.umbral} %`;
  const tAviso = `Cuando la alarma suena, TI recibe el correo por ${x.tema}`;
  const tMonto = `Un presupuesto de costo mensual de ${x.monto} USD`;
  const tAlerta = `Avisa a ${x.correoAdmin} cuando lo gastado de verdad llega al ${x.porcentaje} %`;
  const asgNombres = (estado.autoscaling?.grupos ?? []).filter((g) => g.estado === 'activo').map((g) => g.nombre);
  const temas = estado.sns?.temas ?? [];

  // La alarma y su aviso.
  const alarmas = alarmasPropias(estado);
  let checksAlarma;
  if (!alarmas.length) {
    const soloTt = (estado.cloudwatch?.alarmas ?? []).length > 0;
    const r = soloTt ? 'Las únicas alarmas son las que crea Auto Scaling para su política: no avisan a nadie.' : SIN_ALARMA;
    checksAlarma = [check('alarma', tAlarma, 5, false, r), check('aviso', tAviso, 3, false, r)];
  } else {
    const evaluar = (a) => {
      const ns = a.metrica?.namespace;
      const met = a.metrica?.nombre;
      const dim = a.metrica?.dimensiones ?? {};
      const llaves = Object.keys(dim);
      const okAlarma =
        ns === 'AWS/EC2' &&
        met === 'CPUUtilization' &&
        llaves.length === 1 &&
        asgNombres.includes(dim.AutoScalingGroupName) &&
        a.estadistica === 'Average' &&
        ['GreaterThanThreshold', 'GreaterThanOrEqualToThreshold'].includes(a.comparacion) &&
        a.umbral === x.umbral;
      let rAlarma;
      if (okAlarma) rAlarma = `«${a.nombre}» vigila el procesador promedio de todos los servidores de «${dim.AutoScalingGroupName}» (AutoScalingGroupName): sirve aunque el grupo cambie de servidores. Se activa arriba de ${x.umbral} %.`;
      else if (ns !== 'AWS/EC2' || met !== 'CPUUtilization') rAlarma = `«${a.nombre}» vigila ${ns} ${met}, no el procesador de los servidores.`;
      else if (dim.InstanceId) rAlarma = `«${a.nombre}» vigila un solo servidor (${dim.InstanceId}). Cuando el grupo lo reemplace, la alarma se queda mirando una máquina que ya no existe y los servidores nuevos no tienen quién los vigile.`;
      else if (!asgNombres.length) rAlarma = SIN_GRUPO;
      else if (!llaves.length) rAlarma = `«${a.nombre}» vigila el procesador de todas las instancias de la cuenta juntas, no el de los servidores del portal.`;
      else if (llaves.length === 1 && dim.AutoScalingGroupName !== undefined && !asgNombres.includes(dim.AutoScalingGroupName)) rAlarma = `«${a.nombre}» vigila el grupo «${dim.AutoScalingGroupName}», que no es un grupo de servidores activo de tu cuenta.`;
      else if (!(llaves.length === 1 && asgNombres.includes(dim.AutoScalingGroupName))) rAlarma = `«${a.nombre}» no vigila a los servidores del portal en conjunto (vigila ${lista(llaves.map((k) => `${k} = ${dim[k]}`))}).`;
      else if (a.estadistica !== 'Average') rAlarma = `«${a.nombre}» usa ${a.estadistica}; la empresa habla del promedio de los servidores.`;
      else if (!['GreaterThanThreshold', 'GreaterThanOrEqualToThreshold'].includes(a.comparacion)) rAlarma = `«${a.nombre}» se activa cuando el procesador baja del umbral; la empresa quiere enterarse cuando pase de ${x.umbral} %.`;
      else rAlarma = `«${a.nombre}» se activa con ${a.umbral} %; TI pidió enterarse al pasar del ${x.umbral} %.`;

      const accion = a.acciones?.ALARM ?? [];
      const okAviso = a.accionesActivas !== false && accion.some((arn) => temaConCorreo(estado, arn, x.correoTi));
      let rAviso;
      const temaDe = (arn) => temas.find((t) => t.arn === arn);
      if (okAviso) rAviso = `Cuando «${a.nombre}» se active, publica en «${temaDe(accion.find((arn) => temaConCorreo(estado, arn, x.correoTi)))?.nombre}» y TI recibe el correo. CloudWatch vigila; SNS avisa.`;
      else if (a.accionesActivas === false) rAviso = `Las acciones de «${a.nombre}» están desactivadas: aunque se active, no avisa a nadie.`;
      else if (!accion.some((arn) => String(arn).startsWith('arn:aws:sns:'))) rAviso = `«${a.nombre}» no avisa a nadie cuando se activa: se pondría roja y TI no se enteraría.`;
      else {
        const arn = accion.find((z) => String(z).startsWith('arn:aws:sns:'));
        rAviso = `«${a.nombre}» avisa a «${temaDe(arn)?.nombre ?? arn}», que no tiene ${x.correoTi} confirmado: el aviso no le llega a TI.`;
      }
      return [check('alarma', tAlarma, 5, okAlarma, rAlarma), check('aviso', tAviso, 3, okAviso, rAviso)];
    };
    checksAlarma = mejorPor(alarmas, evaluar).checks;
  }

  // El presupuesto y su alerta.
  const presupuestos = estado.costos?.presupuestos ?? [];
  let checksPres;
  if (!presupuestos.length) checksPres = [check('monto', tMonto, 3, false, SIN_PRESUPUESTO), check('alerta', tAlerta, 4, false, SIN_PRESUPUESTO)];
  else {
    const evaluar = (b) => {
      const okMonto = b.tipo === 'COST' && b.periodo === 'MONTHLY' && b.monto === x.monto;
      let rMonto;
      if (okMonto) rMonto = `«${b.nombre}» compara el costo de cada mes contra ${x.monto} USD. Un presupuesto no detiene nada: avisa para que alguien decida a tiempo.`;
      else if (b.tipo !== 'COST') rMonto = `«${b.nombre}» es de tipo ${b.tipo}; la gerencia habla de dinero.`;
      else if (b.periodo !== 'MONTHLY') rMonto = `«${b.nombre}» es ${b.periodo}; la gerencia autorizó un monto por mes.`;
      else rMonto = `«${b.nombre}» tiene ${b.monto} USD; la gerencia autorizó ${x.monto} USD al mes.`;

      const alertas = b.alertas ?? [];
      const alCorreo = (a) => (a.correos ?? []).some((c) => normal(c) === normal(x.correoAdmin));
      const buenas = alertas.filter((a) => alertaReal(b, a, x.porcentaje));
      const okAlerta = buenas.some(alCorreo);
      let rAlerta;
      const desc = (a) => `${a.disparador === 'ACTUAL' ? 'lo gastado' : 'el pronóstico'} al ${a.umbral}${(a.tipoUmbral ?? 'PERCENTAGE') === 'PERCENTAGE' ? ' %' : ' USD'}`;
      if (okAlerta) rAlerta = `Cuando el gasto real llegue al ${x.porcentaje} % (${((b.monto * x.porcentaje) / 100).toFixed(2)} USD), administración recibe el correo: todavía hay margen para reaccionar.`;
      else if (!alertas.length) rAlerta = `«${b.nombre}» no tiene alertas: nadie se enteraría.`;
      else if (alertas.every((a) => a.disparador !== 'ACTUAL')) rAlerta = `Las alertas de «${b.nombre}» avisan si el pronóstico va a pasar el umbral, no cuando el gasto ya llegó.`;
      else if (buenas.length) rAlerta = `La alerta avisa a ${lista(sinRepetir(buenas.flatMap((a) => a.correos ?? [])), 'nadie')}; la gerencia pidió avisar a ${x.correoAdmin}.`;
      else rAlerta = `Tus alertas son: ${lista(alertas.map(desc))}. La gerencia pidió el aviso al ${x.porcentaje} % de lo gastado.`;
      return [check('monto', tMonto, 3, okMonto, rMonto), check('alerta', tAlerta, 4, okAlerta, rAlerta)];
    };
    checksPres = mejorPor(presupuestos, evaluar).checks;
  }

  return [...checksAlarma, ...checksPres];
}

/* =============================================================== bono */

function checksEscala(estado, x, ctx) {
  const tPol = `El grupo crece y se encoge solo para mantener el procesador cerca del ${x.objetivoCpu} %`;
  const tMax = `El grupo puede crecer hasta un máximo de ${x.maximoMin} a ${x.maximoMax} servidores`;
  const tCrecio = 'En la hora pico el grupo lanzó servidores de más por su cuenta';
  const { asg } = ctx;
  if (!asg) {
    const r = `${SIN_GRUPO} Es el bono opcional: no hacerlo no te quita puntos.`;
    return [check('politica', tPol, 4, false, r), check('maximo', tMax, 2, false, r), check('crecio', tCrecio, 2, false, r)];
  }
  const politicas = asg.politicas ?? [];
  const tt = politicas.filter((p) => p.tipo === 'TargetTrackingScaling' && p.habilitada !== false);
  const deCpu = tt.filter((p) => p.metrica === 'ASGAverageCPUUtilization');
  const buena = deCpu.find((p) => Math.abs(p.objetivo - x.objetivoCpu) <= 5);
  let rPol;
  if (buena) rPol = `«${asg.nombre}» tiene una política de target tracking de CPU promedio al ${buena.objetivo} %: crece cuando sube la carga y se encoge cuando baja.`;
  else if (deCpu.length) rPol = `La política mantiene el procesador cerca del ${deCpu[0].objetivo} %; se pidió cerca del ${x.objetivoCpu} %.`;
  else if (tt.length) rPol = `La política de «${asg.nombre}» sigue ${tt[0].metrica}; la empresa habla del procesador.`;
  else if (politicas.length) rPol = `Las políticas de «${asg.nombre}» (${lista(politicas.map((p) => `${p.nombre}: ${p.tipo}${p.habilitada === false ? ', deshabilitada' : ''}`))}) no persiguen solas una meta de procesador.`;
  else rPol = `«${asg.nombre}» no tiene ninguna regla que lo haga crecer o encoger: con 2 servidores fijos, en la siembra se satura y el resto del año sobra uno.`;

  // El máximo solo cuenta si hay una regla que haga crecer al grupo: sin ella nunca pasa del deseado, y
  // cualquier grupo hecho para lo requerido (máximo 4, como en la práctica) se llevaría el punto gratis.
  const crece = politicas.some((p) => p.habilitada !== false);
  const enRango = asg.max >= x.maximoMin && asg.max <= x.maximoMax;
  const okMax = crece && enRango;
  let rMax;
  if (okMax) rMax = `«${asg.nombre}» puede llegar a ${asg.max} servidores: espacio para la siembra sin un gasto sin tope.`;
  else if (!crece) rMax = `«${asg.nombre}» tiene máximo ${asg.max}, pero sin una regla que lo haga crecer solo nunca pasa del deseado: este punto se revisa junto con ella. Es el bono opcional: no hacerlo no te quita puntos.`;
  else rMax = `«${asg.nombre}» tiene máximo ${asg.max}${asg.max < x.maximoMin ? ': casi no tiene a dónde crecer' : ': en un error de carga podría lanzar demasiados servidores'}.`;

  const okCrecio = crecioPorPolitica(estado, asg);
  let rCrecio;
  if (okCrecio) rCrecio = `«${asg.nombre}» lanzó servidores de más porque su política lo pidió durante la hora pico: eso es elasticidad. Cuando baje la carga, los quitará solo.`;
  else if (asg.horaPico && reloj.ahora() < asg.horaPico.hasta) rCrecio = 'La hora pico está corriendo: el grupo necesita unos 30 segundos arriba de la meta antes de crecer.';
  else if (!politicas.length) rCrecio = `Sin una regla que lo haga crecer, «${asg.nombre}» no lanza servidores de más aunque suba la carga.`;
  else if (asg.max <= asg.min) rCrecio = `«${asg.nombre}» tiene máximo ${asg.max} y mínimo ${asg.min}: no tiene a dónde crecer.`;
  else rCrecio = `Todavía no se ve que «${asg.nombre}» haya crecido por su política.`;

  return [check('politica', tPol, 4, Boolean(buena), rPol), check('maximo', tMax, 2, okMax, rMax), check('crecio', tCrecio, 2, okCrecio, rCrecio)];
}

/* ============================================================== revisar */

export function revisar(estadoOriginal, datos) {
  const estado = preparar(estadoOriginal);
  const x = datosLab(datos);
  const ctx = contexto(estado, x);
  return armar(LAB.tareas(datos), {
    red: checksRed(estado, x, ctx),
    puertas: checksPuertas(estado, x, ctx),
    acceso: checksAcceso(estado, x, ctx),
    portal: checksPortal(estado, x, ctx),
    pedidos: checksPedidos(estado, x, ctx),
    certificados: checksCertificados(estado, x),
    vigilancia: checksVigilancia(estado, x),
    escala: checksEscala(estado, x, ctx)
  });
}

/* ============================================================= solución */

const tcp = (puerto, origen) => ({ protocolo: 'tcp', desde: puerto, hasta: puerto, origen });

/** Una subred por zona, en el orden en que llegan. */
function unaPorZona(e, ids) {
  const porZona = new Map();
  for (const id of ids) {
    const s = e.subredes.find((z) => z.id === id);
    if (s && !porZona.has(s.az)) porZona.set(s.az, s.id);
  }
  return [...porZona.values()];
}

/**
 * La cuenta resuelta, hecha solo con acciones del modelo (como en la consola).
 * El reloj del modelo avanza de 2 en 2 segundos mientras «el alumno» espera
 * (el bono usa simularCargaAsg, que lee reloj.ahora) y al final vuelve a ser
 * el de verdad.
 *
 * `o` (opcional; verificar-labs llama solucion(datos) y obtiene todo, con el
 * bono) arma las variantes de los escenarios: sinBono, saludEc2, basePublica,
 * clase, vpcPorOmision, sinRolEnPlantilla, sgDefaultEnBase, soloDefaultEnBase,
 * asgPrivadas, albNuevoDesdeAsg (con sgAlbCorregido, true por omisión) y,
 * además de las de la especificación, cidr (otro bloque para la VPC),
 * otroSufijo (el script de otro alumno), retencion (otros días de respaldo) y
 * replica (la base Single-AZ con una réplica de lectura en la otra zona).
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
  try {
    // red: «VPC and more», 2 zonas, 2 públicas y 2 privadas, sin NAT (o todo en la VPC por omisión)
    let vpcId;
    let publicas;
    let privadas;
    if (o.vpcPorOmision) {
      vpcId = e.vpcs.find((v) => v.porDefecto).id;
      publicas = unaPorZona(e, e.subredes.filter((s) => s.vpcId === vpcId).map((s) => s.id)).slice(0, 2);
      privadas = publicas;
    } else {
      const red = crearVpcCompleta(e, { prefijo: x.prefijo, cidr: o.cidr ?? x.vpcCidr, zonas: 2, publicas: 2, privadas: 2, nat: 'none' });
      vpcId = red.vpc.id;
      publicas = red.publicas.map((s) => s.id);
      privadas = red.privadas.map((s) => s.id);
    }
    const sgDefecto = e.gruposSeguridad.find((g) => g.vpcId === vpcId && g.porDefecto).id;

    // puertas: internet → balanceador → servidores → base
    const sgAlb = crearGrupoSeguridad(e, { nombre: x.sgAlb, descripcion: 'Agricultores por HTTP', vpcId, entrada: [tcp(80, '0.0.0.0/0')] });
    const sgWeb = crearGrupoSeguridad(e, { nombre: x.sgWeb, descripcion: 'Solo el balanceador', vpcId, entrada: [tcp(80, sgAlb.id)] });
    const sgDb = crearGrupoSeguridad(e, { nombre: x.sgDb, descripcion: 'MySQL solo desde los servidores', vpcId, entrada: [tcp(3306, sgWeb.id)] });

    // acceso: el rol ANTES que la plantilla
    crearRol(e, { nombre: x.rol, servicio: 'ec2.amazonaws.com', politicas: [x.politica] });

    // portal: plantilla, grupo de destino, balanceador y grupo de Auto Scaling
    const userData = o.otroSufijo ? x.userData.replace(x.textoPagina, 'parcela zz99') : x.userData;
    const plantilla = crearPlantillaLanzamiento(e, {
      nombre: x.plantilla,
      descripcion: 'Servidor del portal de apartados',
      datos: { ami: 'al2023', tipo: 't3.micro', gruposSeguridad: [sgWeb.id], userData, ...(o.sinRolEnPlantilla ? {} : { perfilIam: x.rol }) }
    });
    const subredesAsg = o.asgPrivadas ? privadas : publicas;
    let tg;
    if (o.albNuevoDesdeAsg) {
      // Como «Attach to a new load balancer»: target group por omisión, el balanceador en las subredes del grupo y con el default.
      tg = crearGrupoDestino(e, { nombre: x.tg, tipoDestino: 'instance', protocolo: 'HTTP', puerto: 80, vpcId });
      const alb = crearBalanceador(e, {
        nombre: x.alb,
        tipo: 'application',
        esquema: 'internet-facing',
        vpcId,
        subredes: unaPorZona(e, subredesAsg),
        gruposSeguridad: [sgDefecto],
        oyentes: [{ protocolo: 'HTTP', puerto: 80, tgArn: tg.arn }]
      });
      if (o.sgAlbCorregido !== false) editarGruposBalanceador(e, alb.arn, [sgAlb.id]);
    } else {
      tg = crearGrupoDestino(e, { nombre: x.tg, tipoDestino: 'instance', protocolo: 'HTTP', puerto: 80, vpcId, chequeo: { ruta: '/' } });
      crearBalanceador(e, {
        nombre: x.alb,
        tipo: 'application',
        esquema: 'internet-facing',
        vpcId,
        subredes: publicas,
        gruposSeguridad: [sgAlb.id],
        oyentes: [{ protocolo: 'HTTP', puerto: 80, tgArn: tg.arn }]
      });
    }
    crearGrupoAutoScaling(e, {
      nombre: x.asg,
      plantillaId: plantilla.id,
      version: '$Default',
      subredes: subredesAsg,
      gruposDestino: [tg.arn],
      tipoSalud: o.saludEc2 ? 'EC2' : 'ELB',
      gracia: 300,
      min: 2,
      deseado: 2,
      // Máximo 4 también sin el bono (como en la spec y en la práctica): escala/maximo solo cuenta con una política.
      max: 4,
      ...(o.sinBono ? {} : { politica: { nombre: 'cpu-objetivo', metrica: 'ASGAverageCPUUtilization', objetivo: x.objetivoCpu } })
    });

    // pedidos: subnet group de privadas y MySQL Multi-AZ privada, cifrada, con retención
    if (!o.vpcPorOmision) crearGrupoSubredesRds(e, { nombre: x.grupoDb, descripcion: 'Subredes privadas de El Surco', vpcId, subredes: privadas });
    const gruposBase = o.soloDefaultEnBase ? [sgDefecto] : o.sgDefaultEnBase ? [sgDefecto, sgDb.id] : [sgDb.id];
    crearBaseRds(e, {
      metodo: 'standard',
      motor: 'mysql',
      plantilla: 'devtest',
      despliegue: o.replica ? 'single' : 'multiaz',
      id: x.db,
      usuario: 'admin',
      contrasena: 'SurcoSiembra2026',
      clase: 'db.t3.micro',
      almacenamiento: { tipo: 'gp3', gib: 20, autoescalado: true, maximo: 100 },
      vpcId,
      grupoSubredes: o.vpcPorOmision ? null : x.grupoDb,
      publica: Boolean(o.basePublica),
      gruposSeguridad: gruposBase,
      cifrada: true,
      retencion: o.retencion ?? x.retencion
    });

    // certificados: el bloqueo y el ciclo de vida a la clase más barata, sin expiración
    editarBloqueoPublico(e, x.bucket, { aclsNuevas: true, aclsCualquiera: true, politicasNuevas: true, politicasCualquiera: true });
    crearReglaCiclo(e, x.bucket, { nombre: 'certificados-a-archivo', prefijo: null, transiciones: [{ dias: x.diasArchivo, clase: o.clase ?? 'DEEP_ARCHIVE' }] });

    // vigilancia: la alarma de CPU del grupo al tema de TI y el presupuesto con alerta sobre lo real
    const tema = e.sns.temas.find((z) => z.nombre === x.tema);
    crearAlarma(e, {
      nombre: 'portal-cpu-alta',
      metrica: { namespace: 'AWS/EC2', nombre: 'CPUUtilization', dimensiones: { AutoScalingGroupName: x.asg } },
      estadistica: 'Average',
      periodo: 60,
      comparacion: 'GreaterThanThreshold',
      umbral: x.umbral,
      evaluaciones: 1,
      acciones: { ALARM: [tema.arn] }
    });
    crearPresupuesto(e, {
      nombre: x.presupuesto,
      tipo: 'COST',
      periodo: 'MONTHLY',
      monto: x.monto,
      alertas: [{ umbral: x.porcentaje, tipoUmbral: 'PERCENTAGE', disparador: 'ACTUAL', correos: [x.correoAdmin] }]
    });

    // Que todo arranque: balanceador activo, servidores healthy, base available.
    esperar(2 * 60_000);
    if (o.replica) {
      const base = e.rds.instancias.find((b) => b.id === x.db);
      const otra = zonasDe(e, privadas).find((z) => z !== base.zona);
      crearReplicaRds(e, x.db, { id: `${x.db}-lectura`, zona: otra });
      esperar(40_000);
    }
    // bono: la hora pico (el grupo crece por su política)
    if (!o.sinBono) {
      simularCargaAsg(e, x.asg, { cpu: 90, minutos: 12 });
      esperar(3 * 60_000);
    }
    // El rol puesto a mano en cada servidor, después de la última espera (spec-comun §8).
    if (o.sinRolEnPlantilla) {
      const asg = e.autoscaling.grupos.find((g) => g.nombre === x.asg);
      for (const m of asg.instancias.filter((z) => z.ciclo === 'InService')) cambiarRolInstancia(e, m.id, x.rol);
    }
    return e;
  } finally {
    reloj.ahora = original;
  }
}
