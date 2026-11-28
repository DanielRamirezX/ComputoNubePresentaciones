// Simulacro final 1 · ensayo del examen final, algo difícil (60 minutos).
// «Agroservicios El Surco atiende la temporada de siembra».
//
// Una distribuidora de semilla de Ciudad Obregón lleva su portal de apartados a
// AWS. La cuenta está casi vacía: un bucket heredado con el bloqueo público
// apagado y el tema de SNS de TI. El alumno arma la red, las puertas, el rol,
// el portal con alta disponibilidad, la base Multi-AZ privada, protege y
// archiva los certificados, y pone la alarma y el presupuesto. Sin pistas: las
// tareas piden resultados y no nombran la opción que resuelve cada decisión.
// El bono: que el grupo crezca solo con la CPU y demostrarlo con «Simular hora
// pico».
//
// Ver el diseño (spec-simulacro-final-1.md) y SIMULADOR.md §6.7. Lo único que
// se califica exacto: el bloque de la VPC y el bucket heredado (ya existe).
//
// Datos distintos por alumno: la red sale de su octeto; el bucket y la página
// llevan su sufijo; la retención, los días de archivo, el umbral de la alarma,
// el monto, el porcentaje y la meta de CPU del bono cambian con su octeto.

import { anotar, avanzar, confirmarSuscripcion, crearBucket, crearSuscripcion, crearTema, cuentaNueva, reloj, subirObjetos } from '../consola/modelo.js';
import { esSubredPublica } from '../consola/red.js';
import { bloque, c, vinetas } from './util.js';

/** El script que instala la página de apartados: cada servidor dice en qué zona vive. */
const scriptSurco = (sufijo) =>
  [
    '#!/bin/bash',
    'dnf install -y httpd',
    `echo "<h1>Agroservicios El Surco</h1><p>Aparta tu semilla - parcela ${sufijo}</p><p>Te atiende el servidor de la zona $(ec2-metadata -z | cut -d ' ' -f 2)</p>" > /var/www/html/index.html`,
    'systemctl enable --now httpd'
  ].join('\n');

export function datosLab(d) {
  const v = d.octeto % 4;
  const w = Math.floor(d.octeto / 4) % 4;
  return {
    sufijo: d.sufijo,
    ipCasa: d.ipCasa,
    // La red (el bloque se califica exacto; el nombre no)
    vpcCidr: d.vpcCidr,
    prefijo: 'surco',
    vpcNombre: 'surco-vpc',
    // Las puertas (nombres sugeridos)
    sgAlb: 'surco-alb-sg',
    sgWeb: 'surco-web-sg',
    sgDb: 'surco-db-sg',
    // El acceso de los servidores
    rol: 'surco-ec2-rol',
    politica: 'AmazonS3ReadOnlyAccess',
    // El portal (nombres sugeridos)
    plantilla: 'surco-plantilla',
    tg: 'surco-tg',
    alb: 'surco-alb',
    asg: 'surco-asg',
    textoPagina: `parcela ${d.sufijo}`,
    userData: scriptSurco(d.sufijo),
    // La base (nombres sugeridos; la retención se califica: nunca 7, la de omisión)
    db: 'pedidos-surco',
    grupoDb: 'surco-db-subnets',
    retencion: [10, 14, 21, 28][v],
    // Los certificados (el bucket ya existe: exacto por construcción)
    bucket: `surco-certificados-${d.sufijo}`,
    diasArchivo: [60, 90, 120, 180][w],
    // La vigilancia
    tema: 'alertas-surco',
    correoTi: 'ti@elsurco.mx',
    umbral: [70, 75, 80, 85][(v + w) % 4],
    presupuesto: 'surco-mensual',
    monto: [200, 250, 300, 350][w],
    porcentaje: [75, 80, 85, 90][v],
    correoAdmin: 'administracion@elsurco.mx',
    // El bono (siempre por debajo del umbral de la alarma: 50/60 contra 70 o más)
    objetivoCpu: [50, 60][d.octeto % 2],
    maximoMin: 4,
    maximoMax: 10
  };
}

export const LAB = {
  id: 'simulacro-final-1',
  titulo: 'Agroservicios El Surco atiende la temporada de siembra',
  minutos: 60,
  pistas: false,
  datosVisibles: ['vpcCidr', 'sufijo', 'cuentaId'],
  historia: `
    <p><strong>Agroservicios El Surco</strong> es una distribuidora de semilla certificada, fertilizante y agroquímicos de <strong>Ciudad Obregón, Sonora</strong>, con seis sucursales en los valles del Yaqui y del Mayo. Unos dos mil agricultores y ejidos apartan en su portal la semilla de trigo y el fertilizante del ciclo otoño-invierno. Hoy el portal vive en <strong>una sola computadora</strong> en la bodega de Obregón, con la base de pedidos en el mismo disco: cada noviembre, en las dos semanas de siembra, se satura y se cae, y el año pasado un apagón de madrugada borró los apartados de un día completo.</p>
    <p>La gerencia decidió llevar el portal a <strong>AWS</strong> y te lo encargó. La cuenta está <strong>casi vacía</strong>. Solo hay dos cosas de antes: el bucket <code>surco-certificados-…</code>, donde el proveedor anterior subió las fichas técnicas y los certificados fitosanitarios de cada lote y al que le cambió algo «para mandar ligas por WhatsApp» (revísalo y <strong>corrígelo sin borrarlo</strong>: ahí están los certificados), y el tema de SNS <code>alertas-surco</code>, con el correo de TI ya confirmado. Lo demás lo armas tú.</p>
    <p>Es un <strong>simulacro del examen final</strong>: 60 minutos y <strong>sin pistas</strong>. Cada tarea dice lo que <strong>necesita la empresa</strong>, no los pasos ni el nombre de la opción: tú decides qué configuración lo cumple. Puedes usar «Revisar mi avance» (te dice qué ve en tu cuenta y por qué todavía no cumple, no cómo se hace), el diagrama «Arquitectura» y el asistente, que te orienta sin darte la respuesta. Cómo se resolvía cada punto lo ves al entregar.</p>
    <p>Para planear tu hora: la VPC que trae toda cuenta (172.31.0.0/16) <strong>no</strong> es la de la empresa, y varios formularios la traen elegida de entrada; fíjate en qué VPC queda cada cosa. Las puertas y el portal necesitan la red; la base necesita la red y las puertas; la alarma necesita el grupo de servidores; el bucket, el rol y el presupuesto no dependen de nada. Si llevas más de 5 minutos atorado en una tarea, pasa a otra y regresa. Algunas cosas tardan (la base unos 30 segundos; el balanceador y los servidores, unos 20): mientras esperas, avanza con otra tarea.</p>
    <p>Todo va en <strong>N. Virginia (us-east-1)</strong>. Los nombres que se sugieren no se califican; solo deben ser exactos el bloque de tu VPC y el bucket que ya existe. Las siete tareas requeridas suman 100 puntos; la octava es un <strong>bono opcional</strong> que compensa errores, pero tu calificación nunca pasa de 100.</p>`,

  estadoInicial(datos) {
    const x = datosLab(datos);
    const e = cuentaNueva(datos); // solo la VPC por omisión

    // El bucket del proveedor anterior: versionado sí (no se califica), bloqueo público apagado.
    crearBucket(e, {
      nombre: x.bucket,
      versionado: true,
      bloqueoPublico: { aclsNuevas: false, aclsCualquiera: false, politicasNuevas: false, politicasCualquiera: false }
    });
    subirObjetos(e, x.bucket, [
      { llave: 'certificados/2025/lote-trigo-cirno-0412.pdf', tamano: 1_840_000, tipo: 'application/pdf' },
      { llave: 'certificados/2025/lote-trigo-borlaug-0977.pdf', tamano: 1_620_000, tipo: 'application/pdf' },
      { llave: 'certificados/2026/lote-garbanzo-blanco-0133.pdf', tamano: 1_710_000, tipo: 'application/pdf' },
      { llave: 'fichas/urea-46.pdf', tamano: 420_000, tipo: 'application/pdf' },
      { llave: 'fichas/fosfato-monoamonico.pdf', tamano: 395_000, tipo: 'application/pdf' }
    ]);

    // El tema de avisos que TI ya usaba con la computadora vieja, con su correo confirmado.
    const tema = crearTema(e, { nombre: x.tema, nombreMostrar: 'TI El Surco' });
    const sub = crearSuscripcion(e, { temaArn: tema.arn, protocolo: 'email', endpoint: x.correoTi });
    confirmarSuscripcion(e, sub.arn);

    avanzar(e, reloj.ahora() + 60_000);
    e.bitacora = [];
    anotar(e, 'Laboratorio', 'Inicio', `La cuenta empieza con el bucket ${x.bucket} (bloqueo público apagado) y el tema ${x.tema} con ${x.correoTi} confirmado.`);
    return e;
  },

  tareas(datos) {
    const x = datosLab(datos);
    return [
      {
        id: 'red',
        titulo: 'Una red propia, en dos zonas',
        puntos: 8,
        html: `
          <p>La empresa no quiere nada en la VPC que trae toda cuenta. Necesita su propia red:</p>
          ${vinetas([
            `Una VPC con el bloque ${c(x.vpcCidr)} (nombre sugerido: ${c(x.vpcNombre)}).`,
            'En cada una de dos zonas de disponibilidad, una subred <strong>pública</strong>: a ella se puede llegar desde internet, y ahí vivirá la entrada del portal.',
            'En esas mismas dos zonas, una subred <strong>privada</strong>: internet no le llega de ninguna forma. Ahí vivirá la base de pedidos. La empresa no necesita que estas subredes salgan a internet.'
          ])}`
      },
      {
        id: 'puertas',
        titulo: 'Cada quien entra solo por su puerta',
        puntos: 14,
        html: `
          <p>Las puertas de la red (grupos de seguridad). Nombres sugeridos: ${c(x.sgAlb)}, ${c(x.sgWeb)} y ${c(x.sgDb)}.</p>
          ${vinetas([
            'Los agricultores entran desde su casa, la sucursal o el celular: la entrada del portal recibe <strong>HTTP (80) desde cualquier lugar</strong>.',
            'Los servidores solo atienden lo que <strong>ya pasó por la entrada del portal</strong>: aunque alguien conozca la dirección de un servidor, no puede entrar.',
            'La base de pedidos es <strong>MySQL</strong>: solo los servidores del portal le pueden hablar, nunca una dirección IP ni una red completa.',
            'Nadie de internet puede siquiera intentar entrar por SSH (22) a los servidores.'
          ])}`
      },
      {
        id: 'acceso',
        titulo: 'Los servidores leen los certificados sin llaves',
        puntos: 7,
        html: `
          <p>El portal le enseña a cada agricultor la ficha técnica y el certificado de su semilla, que están en ${c(x.bucket)}. Nadie debe guardar llaves de acceso en el código ni en los servidores.</p>
          ${vinetas([
            `Un <strong>rol de IAM</strong> para los servidores (nombre sugerido: ${c(x.rol)}) que solo les permita <strong>leer archivos de S3</strong>: no pueden borrarlos ni cambiarlos, y no pueden ver ni tocar ningún otro servicio de la cuenta.`,
            'Tienen ese permiso <strong>todos</strong> los servidores del portal: los de hoy y también los que se lancen mañana para reemplazar a uno caído o para crecer; el permiso debe venir en <strong>lo que usa el grupo para lanzar servidores</strong>.'
          ])}`
      },
      {
        id: 'portal',
        titulo: 'El portal no se cae en la siembra',
        puntos: 28,
        html: `
          <p>En noviembre se juntan miles de agricultores en las mismas dos semanas. El portal debe seguir en línea aunque falle un servidor o una zona completa, sin que nadie lo atienda de madrugada. Todo el portal vive en la red de la empresa (${c(x.vpcCidr)}).</p>
          ${vinetas([
            'Un <strong>Application Load Balancer</strong> recibe a los clientes desde internet, en las dos zonas, y reparte las visitas entre los servidores sanos.',
            `Los servidores salen de una <strong>launch template</strong> (Amazon Linux 2023, ${c('t3.micro')} o ${c('t2.micro')}) con este script en <em>User data</em>, tal cual:`
          ])}
          ${bloque(x.userData)}
          ${vinetas([
            'Un <strong>grupo de Auto Scaling</strong> mantiene <strong>siempre al menos 2</strong> servidores, uno en cada zona.',
            'Si la página de un servidor deja de contestar, <strong>aunque la máquina siga encendida</strong>, el grupo <strong>se entera por el balanceador</strong> y lo reemplaza solo.'
          ])}
          <p>Al final, la dirección (DNS) del balanceador abre la página y dice «${x.textoPagina}». Nombres sugeridos: ${c(x.plantilla)}, ${c(x.tg)}, ${c(x.alb)} y ${c(x.asg)}.</p>`
      },
      {
        id: 'pedidos',
        titulo: 'Los pedidos, en una base que no se pierde',
        puntos: 18,
        html: `
          <p>Los apartados vivían en un MySQL instalado en la misma computadora, sin copia. La aplicación no se va a reescribir y la gerencia quiere que AWS se encargue de los parches y los respaldos.</p>
          ${vinetas([
            `Una base <strong>MySQL en Amazon RDS</strong> (identificador sugerido: ${c(x.db)}).`,
            'Si se cae la zona donde vive, la base <strong>sigue atendiendo sola en la otra zona en uno o dos minutos</strong>, sin que nadie restaure nada ni cambie la dirección que usa el portal.',
            'Internet no la alcanza de ninguna forma: vive <strong>solo en las subredes privadas</strong> de la empresa y no tiene dirección pública.',
            'Cada apartado trae nombre, RFC y teléfono del agricultor: los datos de la base se guardan <strong>cifrados</strong>.',
            `Si alguien borra pedidos por error, la empresa puede regresar la base a <strong>cualquier momento de los últimos ${x.retencion} días</strong>.`
          ])}`
      },
      {
        id: 'certificados',
        titulo: 'Los certificados, a salvo y baratos',
        puntos: 10,
        html: `
          <p>Los certificados de cada lote ya están en ${c(x.bucket)}, que ya guarda versiones. El proveedor anterior le cambió algo «para mandar ligas».</p>
          ${vinetas([
            'Ya no se comparten ligas públicas: nadie de internet puede leer ningún certificado, <strong>aunque alguien agregue después una política o un permiso público por descuido</strong>.',
            `Después de <strong>${x.diasArchivo} días</strong> casi nadie consulta un certificado; cuando SENASICA pide uno, la empresa puede <strong>esperar hasta 12 horas</strong>. Que desde ese día todos pasen solos a la clase de almacenamiento <strong>más barata que cumpla eso</strong>.`,
            '<strong>Ninguna</strong> regla los borra: se guardan al menos 5 años.'
          ])}`
      },
      {
        id: 'vigilancia',
        titulo: 'TI y la administración se enteran a tiempo',
        puntos: 15,
        html: `
          <p>TI ya tiene el tema de SNS ${c(x.tema)}, con su correo ${c(x.correoTi)} confirmado.</p>
          ${vinetas([
            `Una <strong>alarma de CloudWatch</strong>: cuando los servidores del portal, <strong>en conjunto</strong>, pasen del <strong>${x.umbral} %</strong> de procesador en promedio, TI recibe un correo por ese tema. Debe seguir sirviendo aunque el grupo reemplace a los servidores de hoy.`,
            `La gerencia autorizó <strong>${x.monto} USD al mes</strong> para la nube: un <strong>presupuesto</strong> (nombre sugerido: ${c(x.presupuesto)}) que le mande un correo a ${c(x.correoAdmin)} cuando lo <strong>gastado de verdad</strong> llegue al <strong>${x.porcentaje} %</strong>.`
          ])}`
      },
      {
        id: 'escala',
        titulo: 'Que crezca solo con la siembra',
        puntos: 8,
        bono: true,
        html: `
          <p><strong>Opcional.</strong> Si te sobra tiempo: suma hasta <strong>8 puntos extra</strong>, que compensan errores de las otras tareas, pero tu calificación nunca pasa de 100.</p>
          ${vinetas([
            `El grupo de servidores crece y se encoge solo para mantener el procesador promedio cerca del <strong>${x.objetivoCpu} %</strong>.`,
            `Tiene espacio para crecer: un máximo de <strong>${x.maximoMin} a ${x.maximoMax}</strong> servidores.`,
            'Demuéstralo: usa «Simular hora pico» en tu grupo y espera a que lance servidores de más por su cuenta.'
          ])}`
      }
    ];
  },

  // El diagrama del modal «Arquitectura» (SIMULADOR.md §6.6). Es un ensayo del
  // examen: solo dibuja lo que las tareas ya dicen, con sus palabras. No revela
  // la copia en espera de la base, ni el grupo de destino ni la clase de
  // archivo (por eso «Reparto» y «Archivo barato» son piezas genéricas), ni el
  // puerto de MySQL, ni la métrica de la alarma, ni las revisiones de salud, ni
  // en qué subredes van los servidores. Los detectores son presencia pura («ya
  // hay algo así en tu cuenta»), tolerantes y sin mutar; la calificación vive
  // solo en el servidor. La red (VPC, subredes, gateway) se busca en VPC
  // propias; el balanceador, el reparto, el grupo, los servidores, la base y
  // las puertas, en cualquier VPC, porque sus checks también los aceptan en la
  // de omisión: si quedaron ahí, salen «Le falta algo» por portal/en-su-red o
  // pedidos/privada, nunca «falta» (spec-comun §6.3: nunca más estricto que
  // los checks). Excepción: el bucket heredado se enciende cuando queda
  // corregido (misma condición que certificados/bloqueo).
  arquitectura(datos) {
    const x = datosLab(datos);

    const propias = (e) => new Set((e.vpcs ?? []).filter((v) => !v.porDefecto).map((v) => v.id));
    const subredes = (e) => {
      const ids = propias(e);
      return (e.subredes ?? []).filter((s) => ids.has(s.vpcId));
    };
    const publicas = (e) => subredes(e).filter((s) => esSubredPublica(e, s.id));
    const privadas = (e) => subredes(e).filter((s) => !esSubredPublica(e, s.id));
    const zonas = (lista) => new Set(lista.map((s) => s.az)).size;
    const cubre = (r, puerto) => r.protocolo === '-1' || (r.protocolo === 'tcp' && r.desde <= puerto && puerto <= r.hasta);
    /** ¿Algún grupo de seguridad (de cualquier VPC) abre ese puerto desde ese origen? */
    const abre = (e, puerto, origen) =>
      (e.gruposSeguridad ?? []).some((g) => (g.entrada ?? []).some((r) => cubre(r, puerto) && origen(String(r.origen ?? ''), g)));
    // Desde OTRO grupo: el «default» de toda VPC se deja entrar a sí mismo.
    const deOtroGrupo = (o, g) => o.startsWith('sg-') && o !== g.id;
    const albs = (e) => (e.elb?.balanceadores ?? []).filter((b) => b.tipo === 'application');
    const asgs = (e) => (e.autoscaling?.grupos ?? []).filter((g) => g.estado === 'activo');
    const enServicio = (e) => asgs(e).flatMap((g) => (g.instancias ?? []).filter((m) => m.ciclo === 'InService'));
    const bases = (e) =>
      (e.rds?.instancias ?? []).filter((b) => b.motor === 'mysql' && b.rol !== 'replica' && !b.clusterId && !['deleting', 'deleted'].includes(b.estado));
    const alarmas = (e) => (e.cloudwatch?.alarmas ?? []).filter((a) => !a.creadaPor && !String(a.nombre).startsWith('TargetTracking-'));
    const bucket = (e) => (e.buckets ?? []).find((b) => b.nombre === x.bucket) ?? null;
    const protegido = (b) => Boolean(b?.bloqueoPublico && ['aclsNuevas', 'aclsCualquiera', 'politicasNuevas', 'politicasCualquiera'].every((k) => b.bloqueoPublico[k] === true));

    // `recursos(e)`: qué ids de la cuenta representa cada pieza (para mostrar lo
    // configurado y resaltar dónde se corta el tráfico; ver public/arquitectura.js).
    // Solo señala lo que ya existe; lo que describir.js no conoce (el ciclo de
    // vida, IAM, los costos) se queda sin `recursos`. Se buscan donde los busca
    // su `hecho` (la red en VPC propias; lo demás, en cualquier VPC).
    // La zona A es la primera (en orden alfabético) en la que hay algo; la B, la segunda.
    const enZona = (lista, k) => {
      const azs = [...new Set(lista.map((s) => s.az))].sort();
      return lista.filter((s) => s.az === azs[k]).map((s) => s.id);
    };
    const sgsAlb = (e) => albs(e).flatMap((b) => b.gruposSeguridad ?? []);
    const miembros = (e) => asgs(e).flatMap((g) => (g.instancias ?? []).map((m) => (e.instancias ?? []).find((i) => i.id === m.id)).filter((i) => i && i.estado !== 'terminated'));
    const plantillasUsadas = (e) => {
      const ids = new Set(asgs(e).map((g) => g.plantilla?.id));
      const todas = e.autoscaling?.plantillas ?? [];
      const usadas = todas.filter((p) => ids.has(p.id));
      return usadas.length ? usadas : todas;
    };
    const sgsWeb = (e) => [
      ...new Set([
        ...miembros(e).flatMap((i) => i.gruposSeguridad ?? []),
        ...plantillasUsadas(e).flatMap((p) => p.versiones?.find((v) => v.numero === p.versionDefault)?.datos?.gruposSeguridad ?? [])
      ])
    ];
    const sgsBase = (e) => bases(e).flatMap((b) => b.gruposSeguridad ?? []);
    const sentido = (ids, s) => ids.map((id) => `${id}:${s}`);
    const servidoresEnZona = (e, k) => {
      const lista = miembros(e);
      const azs = [...new Set(lista.map((i) => i.az))].sort();
      return lista.filter((i) => i.az === azs[k]).map((i) => i.id);
    };

    return {
      titulo: 'Agroservicios El Surco en AWS',
      objetivo: 'El portal de apartados sigue en línea aunque falle un servidor o una zona; los pedidos y los certificados quedan protegidos, y TI y la administración se enteran a tiempo.',
      columnas: 9,
      filas: 9.6,
      piezas: [
        // La región, la red de la empresa, las dos zonas y sus cuatro subredes.
        { id: 'region', tipo: 'nube', etiqueta: 'Región N. Virginia', detalle: 'us-east-1', col: 0.1, fila: 1, ancho: 8.8, alto: 6.9 },
        { id: 'vpc', tipo: 'vpc', etiqueta: 'Red de la empresa', detalle: x.vpcCidr, en: 'region', col: 0.25, fila: 1.4, ancho: 6.7, alto: 6.35,
          tarea: 'red', checks: ['vpc'], hecho: (e) => (e.vpcs ?? []).some((v) => !v.porDefecto && v.cidr === x.vpcCidr),
          recursos: (e) => (e.vpcs ?? []).filter((v) => !v.porDefecto && v.cidr === x.vpcCidr).map((v) => v.id) },
        { id: 'zona-a', tipo: 'az', etiqueta: 'Zona A', detalle: 'p. ej. us-east-1a', en: 'vpc', col: 0.4, fila: 2.5, ancho: 3.15, alto: 5.1 },
        { id: 'zona-b', tipo: 'az', etiqueta: 'Zona B', detalle: 'p. ej. us-east-1b', en: 'vpc', col: 3.65, fila: 2.5, ancho: 3.15, alto: 5.1 },
        // «A» se cumple con una subred de ese tipo; «B», con subredes en dos zonas distintas.
        { id: 'publica-a', tipo: 'subred-publica', etiqueta: 'Subred pública', en: 'zona-a', col: 0.55, fila: 2.9, ancho: 2.85, alto: 2.9,
          tarea: 'red', checks: ['publicas'], hecho: (e) => publicas(e).length >= 1, recursos: (e) => enZona(publicas(e), 0) },
        { id: 'publica-b', tipo: 'subred-publica', etiqueta: 'Subred pública', en: 'zona-b', col: 3.8, fila: 2.9, ancho: 2.85, alto: 2.9,
          tarea: 'red', checks: ['publicas'], hecho: (e) => zonas(publicas(e)) >= 2, recursos: (e) => enZona(publicas(e), 1) },
        { id: 'privada-a', tipo: 'subred-privada', etiqueta: 'Subred privada', en: 'zona-a', col: 0.55, fila: 5.95, ancho: 2.85, alto: 1.5,
          tarea: 'red', checks: ['privadas'], hecho: (e) => privadas(e).length >= 1, recursos: (e) => enZona(privadas(e), 0) },
        { id: 'privada-b', tipo: 'subred-privada', etiqueta: 'Subred privada', en: 'zona-b', col: 3.8, fila: 5.95, ancho: 2.85, alto: 1.5,
          tarea: 'red', checks: ['privadas'], hecho: (e) => zonas(privadas(e)) >= 2, recursos: (e) => enZona(privadas(e), 1) },
        // El grupo de Auto Scaling cruza las dos zonas (sin decir en qué subredes van los servidores).
        { id: 'asg', tipo: 'grupo', etiqueta: 'Grupo de Auto Scaling', detalle: `${x.asg} · 2 o más`, en: 'vpc', col: 1.2, fila: 4.35, ancho: 4.75, alto: 1.35,
          tarea: 'portal', checks: ['asg', 'salud', 'en-su-red'], hecho: (e) => asgs(e).length > 0, recursos: (e) => asgs(e).map((g) => g.arn ?? g.nombre) },
        // Lo que vive en la cuenta, no en una región.
        { id: 'global', tipo: 'grupo', etiqueta: 'Toda la cuenta (global)', col: 0.1, fila: 8.05, ancho: 8.8, alto: 1.45 },

        // Fuera de AWS.
        { id: 'agricultores', tipo: 'usuarios', etiqueta: 'Agricultores', detalle: 'casa o celular', col: 3.1, fila: 0 },
        { id: 'hora-pico', tipo: 'usuarios', etiqueta: 'Siembra', detalle: 'hora pico', col: 1.5, fila: 0,
          tarea: 'escala', bono: true, checks: ['politica', 'maximo', 'crecio'],
          hecho: (e) => asgs(e).some((g) => (g.politicas ?? []).some((p) => p.tipo === 'TargetTrackingScaling')) },
        { id: 'correo-ti', tipo: 'correo', etiqueta: 'Correo de TI', detalle: x.correoTi, col: 7.6, fila: 0 },

        // La entrada del portal.
        { id: 'igw', tipo: 'igw', etiqueta: 'Internet Gateway', en: 'vpc', col: 3.1, fila: 1.5,
          tarea: 'red', checks: ['publicas'], hecho: (e) => { const ids = propias(e); return (e.igws ?? []).some((g) => ids.has(g.vpcId)); },
          recursos: (e) => { const ids = propias(e); return (e.igws ?? []).filter((g) => ids.has(g.vpcId)).map((g) => g.id); } },
        { id: 'alb', tipo: 'alb', etiqueta: 'Balanceador', detalle: x.alb, en: 'vpc', col: 3.1, fila: 3.25,
          tarea: 'portal', checks: ['alb', 'pagina', 'en-su-red'], hecho: (e) => albs(e).length > 0, recursos: (e) => albs(e).flatMap((b) => [b.arn, ...(b.gruposSeguridad ?? [])]) },
        { id: 'reparto', tipo: 'generico', etiqueta: 'Reparto', detalle: 'a los sanos', en: 'vpc', col: 4.725, fila: 3.25,
          tarea: 'portal', checks: ['sanos', 'en-su-red'], hecho: (e) => (e.elb?.gruposDestino ?? []).length > 0, recursos: (e) => (e.elb?.gruposDestino ?? []).map((t) => t.arn) },

        // Los servidores del grupo.
        { id: 'web-a', tipo: 'ec2', etiqueta: 'Servidor', detalle: 'zona A', en: 'asg', col: 1.475, fila: 4.7,
          tarea: 'portal', checks: ['sanos', 'en-su-red'], hecho: (e) => enServicio(e).length >= 1, recursos: (e) => servidoresEnZona(e, 0) },
        { id: 'plantilla', tipo: 'plantilla', etiqueta: 'Plantilla', detalle: x.plantilla, en: 'asg', col: 3.1, fila: 4.7,
          tarea: 'portal', checks: ['plantilla'], hecho: (e) => (e.autoscaling?.plantillas ?? []).length > 0, recursos: (e) => plantillasUsadas(e).map((p) => p.id) },
        { id: 'web-b', tipo: 'ec2', etiqueta: 'Servidor', detalle: 'zona B', en: 'asg', col: 4.725, fila: 4.7,
          tarea: 'portal', checks: ['sanos', 'en-su-red'], hecho: (e) => zonas(enServicio(e)) >= 2, recursos: (e) => servidoresEnZona(e, 1) },

        // La base de pedidos: un solo nodo (no se dibuja cómo sobrevive a una zona caída).
        { id: 'base', tipo: 'rds', etiqueta: 'Base de pedidos', detalle: 'MySQL', en: 'privada-a', col: 1.475, fila: 6.35,
          tarea: 'pedidos', checks: ['existe', 'dos-zonas', 'privada', 'cifrada', 'retencion'], hecho: (e) => bases(e).length > 0, recursos: (e) => bases(e).map((b) => b.id) },

        // Los servicios de la región, fuera de la VPC.
        { id: 'tema', tipo: 'sns', etiqueta: 'Tema de avisos', detalle: x.tema, en: 'region', col: 7.6, fila: 1.5, recursos: (e) => (e.sns?.temas ?? []).map((t) => t.arn) },
        { id: 'alarma', tipo: 'cloudwatch', etiqueta: 'Alarma', detalle: 'CPU en conjunto', en: 'region', col: 7.6, fila: 3,
          tarea: 'vigilancia', checks: ['alarma'], hecho: (e) => alarmas(e).length > 0, recursos: (e) => alarmas(e).map((a) => a.arn ?? a.nombre) },
        // El bucket heredado se señala solo cuando ya quedó corregido (igual que su `hecho`):
        // antes, su ficha diría qué le cambió el proveedor, y encontrarlo es parte del examen.
        { id: 'certificados', tipo: 's3', etiqueta: 'Certificados', detalle: x.bucket, en: 'region', col: 7.6, fila: 5.4,
          tarea: 'certificados', checks: ['bloqueo'], hecho: (e) => protegido(bucket(e)), recursos: (e) => (protegido(bucket(e)) ? [x.bucket] : []) },
        { id: 'archivo', tipo: 'generico', etiqueta: 'Archivo barato', detalle: `a los ${x.diasArchivo} días`, en: 'region', col: 7.6, fila: 6.85,
          tarea: 'certificados', checks: ['archivo', 'clase', 'sin-borrar'], hecho: (e) => (bucket(e)?.ciclo ?? []).some((r) => r.estado === 'Enabled') },

        // Lo global: el permiso de los servidores y el presupuesto.
        { id: 'rol', tipo: 'iam-rol', etiqueta: 'Permiso de lectura', detalle: x.rol, en: 'global', col: 3.1, fila: 8.4,
          tarea: 'acceso', checks: ['minimo'], hecho: (e) => (e.iam?.roles ?? []).some((r) => r.servicio === 'ec2.amazonaws.com') },
        { id: 'presupuesto', tipo: 'presupuesto', etiqueta: 'Presupuesto', detalle: `${x.monto} USD · al ${x.porcentaje} %`, en: 'global', col: 7.6, fila: 8.4,
          tarea: 'vigilancia', checks: ['monto', 'alerta'], hecho: (e) => (e.costos?.presupuestos ?? []).length > 0 }
      ],
      flechas: [
        // El camino de un agricultor. Las puertas (grupos de seguridad) son las flechas con texto.
        { de: 'agricultores', a: 'igw', texto: 'HTTP 80',
          tarea: 'puertas', checks: ['alb-abierto'], hecho: (e) => abre(e, 80, (o) => o === '0.0.0.0/0'), recursos: (e) => sentido(sgsAlb(e), 'entrada') },
        { de: 'igw', a: 'alb' },
        { de: 'alb', a: 'reparto', texto: 'reparte' },
        { de: 'reparto', a: 'asg', texto: 'solo del balanceador',
          tarea: 'puertas', checks: ['web-solo-alb', 'sin-ssh'], hecho: (e) => abre(e, 80, deOtroGrupo),
          // El camino balanceador → servidores: la salida del grupo del ALB y la entrada del de los servidores.
          recursos: (e) => [...sentido(sgsAlb(e), 'salida'), ...sentido(sgsWeb(e), 'entrada')] },
        { de: 'web-a', a: 'base', texto: 'solo servidores',
          tarea: 'puertas', checks: ['db-solo-web'], hecho: (e) => abre(e, 3306, deOtroGrupo), recursos: (e) => [...sentido(sgsWeb(e), 'salida'), ...sentido(sgsBase(e), 'entrada')] },
        // Apoyo (punteadas): el permiso, la vigilancia, el aviso y el archivo.
        { de: 'rol', a: 'asg', tipo: 'apoyo', texto: 'hoy y mañana',
          tarea: 'acceso', checks: ['servidores', 'futuros'],
          hecho: (e) => {
            const ids = new Set(asgs(e).flatMap((g) => (g.instancias ?? []).filter((m) => m.ciclo !== 'Terminating').map((m) => m.id)));
            return (e.instancias ?? []).some((i) => ids.has(i.id) && ['pending', 'running'].includes(i.estado) && i.rolIam);
          } },
        { de: 'asg', a: 'alarma', tipo: 'apoyo', codo: 'hv', texto: 'CPU' },
        { de: 'alarma', a: 'tema', tipo: 'apoyo', texto: 'avisa',
          tarea: 'vigilancia', checks: ['aviso'], hecho: (e) => alarmas(e).some((a) => (a.acciones?.ALARM ?? []).some((arn) => String(arn).startsWith('arn:aws:sns:'))),
          recursos: (e) => alarmas(e).map((a) => a.arn ?? a.nombre) },
        { de: 'tema', a: 'correo-ti', tipo: 'apoyo', texto: 'correo' },
        { de: 'certificados', a: 'archivo', tipo: 'apoyo', texto: `a los ${x.diasArchivo} días` }
      ]
    };
  }
};
