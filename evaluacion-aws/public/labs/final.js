// Examen final · parte práctica (60 minutos) · «Envíos Huasteca rastrea sus
// paquetes en diciembre».
//
// Rearmado el 7 de diciembre de 2026 a pedido del docente: «el examen final
// similar al simulador 2». Usa el MISMO PLANO que el simulacro final 2 (Marea
// Alta), con otro caso y otros datos: una paquetería de Tampico termina la
// mudanza a AWS que dejó a medias su proveedor. La red, el balanceador con su
// grupo de destino, los grupos de seguridad, el rol, la launch template, el DB
// subnet group y el tema ya existen. El alumno corrige el grupo de los
// servidores, los lanza con un grupo de Auto Scaling (con la plantilla que ya
// está), crea la base Multi-AZ privada de las guías, el bucket de las fotos de
// entrega, la alarma y el presupuesto. Sin pistas; cada tarea nombra el
// servicio y la opción, no los pasos. Mismas piezas, mismos puntos y el mismo
// número de formularios que el simulacro 2 (unos 6, que al ritmo real del
// grupo caben en la hora). Ver SIMULADOR.md §6.7, «El examen final».
//
// El caso anterior (cuenta vacía, 8 tareas con NAT, DynamoDB con PITR, Glacier
// Instant Retrieval, etiquetas de costos…) quedó en el historial de git: pedía
// cerca del doble de trabajo que el simulacro difícil y piezas que nunca se
// practicaron en el simulador.
//
// Datos distintos por alumno: la red sale de su octeto, el bucket lleva su
// sufijo y el umbral, el monto, el porcentaje y el objetivo del bono cambian
// con su octeto (otra combinación que en los dos simulacros).

import {
  anotar,
  avanzar,
  confirmarSuscripcion,
  crearBalanceador,
  crearGrupoDestino,
  crearGrupoSeguridad,
  crearGrupoSubredesRds,
  crearPlantillaLanzamiento,
  crearRol,
  crearSuscripcion,
  crearTema,
  crearVpcCompleta,
  cuentaNueva,
  reloj
} from '../consola/modelo.js';
import { c, vinetas } from './util.js';

/** El script de la página de rastreo: cada servidor dice en qué zona vive. */
const scriptRastreo = (sufijo) =>
  [
    '#!/bin/bash',
    'dnf install -y httpd',
    `echo "<h1>Envios Huasteca</h1><p>Rastrea tu guia - centro ${sufijo}</p><p>Te atiende el servidor de la zona $(ec2-metadata -z | cut -d ' ' -f 2)</p>" > /var/www/html/index.html`,
    'systemctl enable --now httpd'
  ].join('\n');

export function datosLab(d) {
  const red = `10.${d.octeto}`;
  const v = d.octeto % 4;
  const w = Math.floor(d.octeto / 4) % 4;
  return {
    sufijo: d.sufijo,
    ipCasa: d.ipCasa,
    // Lo que dejó el proveedor (nombres exactos: ya existen)
    vpcCidr: d.vpcCidr,
    prefijo: 'huasteca',
    vpcNombre: 'huasteca-vpc',
    publicas: [`${red}.0.0/24`, `${red}.1.0/24`],
    privadas: [`${red}.10.0/24`, `${red}.11.0/24`],
    zonas: ['us-east-1a', 'us-east-1b'],
    grupoDb: 'huasteca-db-subnets',
    sgAlb: 'rastreo-alb-sg',
    sgWeb: 'rastreo-web-sg',
    sgDb: 'rastreo-db-sg',
    tg: 'rastreo-tg',
    alb: 'rastreo-alb',
    rol: 'rastreo-ec2-rol',
    politica: 'AmazonS3ReadOnlyAccess',
    tema: 'alertas-rastreo',
    correoTi: 'ti@envioshuasteca.mx',
    // La plantilla de los servidores, lista y sin usar (con su script)
    plantilla: 'rastreo-plantilla',
    textoPagina: `centro ${d.sufijo}`,
    userData: scriptRastreo(d.sufijo),
    // Lo que arma el alumno (nombres sugeridos: no se califican)
    asg: 'rastreo-asg',
    db: 'guias-huasteca',
    presupuesto: 'rastreo-mensual',
    // Las fotos de entrega (el único nombre que escribe el alumno y se califica)
    bucket: `huasteca-evidencias-${d.sufijo}`,
    // La vigilancia
    umbral: [65, 70, 75, 80][w],
    monto: [120, 180, 240, 300][v],
    porcentaje: [75, 80, 85, 90][(v + w + 1) % 4],
    correoContabilidad: 'contabilidad@envioshuasteca.mx', // sugerido: la alerta acepta cualquier correo
    // El bono
    objetivoCpu: [50, 60][d.octeto % 2]
  };
}

export const LAB = {
  id: 'final',
  titulo: 'Envíos Huasteca rastrea sus paquetes en diciembre',
  minutos: 60,
  pistas: false,
  // La VPC ya existe (como en el simulacro final 2).
  datosVisibles: ['vpcCidr', 'sufijo', 'cuentaId'],
  etiquetasDatos: { vpcCidr: ['Rango de huasteca-vpc', 'Ya existe: no crees otra.'] },
  historia: `
    <p><strong>Envíos Huasteca</strong> es una paquetería de <strong>Tampico, Tamaulipas</strong>, con 40 sucursales en Tamaulipas, San Luis Potosí y Veracruz. Sus clientes rastrean sus guías en una página que vive en <strong>una sola computadora</strong> de la oficina central: cada <strong>diciembre</strong>, con los envíos de fin de año, las visitas se multiplican por cinco y la página se cae. Las guías están en una hoja de cálculo que ya se dañó dos veces, y las fotos de entrega (con la firma de quien recibe) se quedaron una vez en una carpeta pública.</p>
    <p>El proveedor que empezó la mudanza a <strong>AWS</strong> dejó el proyecto a medias. Dejó la red <code>huasteca-vpc</code> (dos subredes públicas y dos privadas en <code>us-east-1a</code> y <code>us-east-1b</code>); el balanceador <code>rastreo-alb</code> con su grupo de destino <code>rastreo-tg</code>, todavía sin servidores; los grupos de seguridad <code>rastreo-alb-sg</code>, <code>rastreo-web-sg</code> y <code>rastreo-db-sg</code>; el rol <code>rastreo-ec2-rol</code>; la launch template <code>rastreo-plantilla</code>, lista para lanzar los servidores de la página; el DB subnet group <code>huasteca-db-subnets</code>, y el tema de SNS <code>alertas-rastreo</code> con el correo de TI confirmado. Te toca <strong>terminar</strong> la mudanza: usa lo que dejó (no hace falta otra red) y corrige lo que haga falta, sin borrarlo.</p>
    <p>Es el <strong>examen final</strong>: 60 minutos, <strong>sin pistas</strong> y <strong>una sola entrega</strong>. Cada tarea dice qué servicio y qué opción usar; los pasos los decides tú, como en el segundo simulacro. El diagrama «Arquitectura» te muestra lo que vas a completar. Si tu docente los dejó disponibles, «Revisar mi avance» te dice qué ve en tu cuenta y por qué todavía no cumple (no cómo se hace) y el asistente te orienta sin darte la respuesta.</p>
    <p>Para planear tu hora: varios formularios traen elegida de entrada la VPC que trae toda cuenta (172.31.0.0/16), y todo lo de la paquetería va en <code>huasteca-vpc</code>. La alarma necesita el grupo de servidores; las puertas, la base, las fotos y el presupuesto no dependen de nada. Si llevas más de 5 minutos atorado en una tarea, pasa a otra y regresa. La base tarda unos 30 segundos y los servidores unos 20: mientras esperas, avanza con otra tarea.</p>
    <p>Todo va en <strong>N. Virginia (us-east-1)</strong>. Los nombres que se sugieren no se califican; solo debe ser exacto el bucket de las fotos, que lleva tu sufijo. Las cinco tareas requeridas suman 100 puntos; la sexta es un <strong>bono opcional</strong> que compensa errores, pero tu calificación nunca pasa de 100. Entrega aunque te falte algo: cada punto cuenta por separado.</p>`,

  estadoInicial(datos) {
    const x = datosLab(datos);
    const e = cuentaNueva(datos);
    const tcp = (puerto, origen) => ({ protocolo: 'tcp', desde: puerto, hasta: puerto, origen });

    // La red que dejó el proveedor: 2 públicas y 2 privadas en 2 zonas, IGW, sin NAT.
    const { vpc, publicas, privadas } = crearVpcCompleta(e, {
      prefijo: x.prefijo,
      cidr: x.vpcCidr,
      zonas: 2,
      publicas: 2,
      privadas: 2,
      nat: 'none',
      bloquesPublicos: x.publicas,
      bloquesPrivados: x.privadas
    });
    crearGrupoSubredesRds(e, { nombre: x.grupoDb, descripcion: 'Subredes privadas de la paqueteria para bases de datos', vpcId: vpc.id, subredes: privadas.map((s) => s.id) });

    // Las puertas: la del balanceador (bien), la de los servidores (abierta de más) y la de la base (bien).
    // Las descripciones van sin acentos: AWS solo acepta ASCII ahí.
    const sgAlb = crearGrupoSeguridad(e, { nombre: x.sgAlb, descripcion: 'Balanceador de rastreo: HTTP desde internet', vpcId: vpc.id, entrada: [tcp(80, '0.0.0.0/0')] });
    const sgWeb = crearGrupoSeguridad(e, { nombre: x.sgWeb, descripcion: 'Servidores de rastreo (instalacion del proveedor)', vpcId: vpc.id, entrada: [tcp(80, '0.0.0.0/0'), tcp(22, '0.0.0.0/0')] });
    crearGrupoSeguridad(e, { nombre: x.sgDb, descripcion: 'MySQL solo desde los servidores de rastreo', vpcId: vpc.id, entrada: [tcp(3306, sgWeb.id)] });

    // El balanceador y su grupo de destino, todavía sin servidores.
    const tg = crearGrupoDestino(e, { nombre: x.tg, tipoDestino: 'instance', protocolo: 'HTTP', puerto: 80, vpcId: vpc.id, chequeo: { ruta: '/' } });
    crearBalanceador(e, {
      nombre: x.alb,
      tipo: 'application',
      esquema: 'internet-facing',
      vpcId: vpc.id,
      subredes: publicas.map((s) => s.id),
      gruposSeguridad: [sgAlb.id],
      oyentes: [{ protocolo: 'HTTP', puerto: 80, tgArn: tg.arn }]
    });

    // El rol de los servidores (lee la tabla de tarifas en S3).
    crearRol(e, { nombre: x.rol, servicio: 'ec2.amazonaws.com', descripcion: 'Servidores de rastreo', politicas: [x.politica] });

    // La plantilla de los servidores, lista y todavía sin usar: Amazon Linux 2023,
    // t3.micro, rastreo-web-sg, el rol y el script de la página de este alumno.
    const plantilla = crearPlantillaLanzamiento(e, {
      nombre: x.plantilla,
      descripcion: 'Servidor de rastreo',
      datos: { ami: 'al2023', tipo: 't3.micro', gruposSeguridad: [sgWeb.id], userData: x.userData, perfilIam: x.rol }
    });
    plantilla.creadoPor = `arn:aws:iam::${e.cuenta.id}:user/proveedor-huasteca`; // la hizo el proveedor, no el alumno

    // El tema de avisos con el correo de TI confirmado.
    const tema = crearTema(e, { nombre: x.tema, nombreMostrar: 'TI Envios Huasteca' });
    const sub = crearSuscripcion(e, { temaArn: tema.arn, protocolo: 'email', endpoint: x.correoTi });
    confirmarSuscripcion(e, sub.arn);

    avanzar(e, reloj.ahora() + 60_000); // el balanceador queda active
    e.bitacora = [];
    anotar(e, 'Laboratorio', 'Inicio', `La cuenta empieza con ${x.vpcNombre}, ${x.grupoDb}, ${x.sgAlb}, ${x.sgWeb}, ${x.sgDb}, ${x.alb} con ${x.tg}, el rol ${x.rol}, la plantilla ${x.plantilla} y el tema ${x.tema}.`);
    return e;
  },

  tareas(datos) {
    const x = datosLab(datos);
    return [
      {
        id: 'puertas',
        titulo: 'Cerrar lo que el proveedor dejó abierto',
        puntos: 12,
        html: `
          <p>Los servidores de rastreo usarán el grupo de seguridad ${c(x.sgWeb)}. El proveedor lo dejó abierto «mientras terminaba la instalación».</p>
          ${vinetas([
            `A los servidores solo les llega <strong>HTTP (80) desde el grupo del balanceador</strong>, ${c(x.sgAlb)}; nunca directo desde una IP de internet.`,
            '<strong>Ninguna</strong> regla deja entrar <strong>SSH (22)</strong> desde internet.'
          ])}`
      },
      {
        id: 'servidores',
        titulo: 'El rastreo no se cae en diciembre',
        puntos: 28,
        html: `
          <p>El balanceador ${c(x.alb)} y su grupo de destino ${c(x.tg)} ya existen, pero todavía no tienen servidores detrás. También está lista la launch template ${c(x.plantilla)}: ya trae Amazon Linux 2023, ${c('t3.micro')}, el grupo de seguridad ${c(x.sgWeb)}, el rol ${c(x.rol)} (con él los servidores leen de S3 la tabla de tarifas sin llaves) y el script de la página de rastreo. Úsala como está.</p>
          ${vinetas([
            `Un <strong>grupo de Auto Scaling</strong> con la plantilla ${c(x.plantilla)}, en las <strong>dos zonas</strong> de ${c(x.vpcNombre)} (una subred por zona) y conectado al grupo de destino ${c(x.tg)}.`,
            'Que el grupo use las <strong>revisiones de salud del balanceador</strong> (<em>ELB health checks</em>): así, un servidor cuya página no contesta se reemplaza solo.',
            '<strong>Mínimo 2 y deseado 2</strong> servidores.'
          ])}
          <p>Al final, la dirección (DNS) de ${c(x.alb)} abre la página y dice «${x.textoPagina}». Nombre sugerido para el grupo: ${c(x.asg)}.</p>`
      },
      {
        id: 'guias',
        titulo: 'Las guías, en una base administrada',
        puntos: 22,
        html: `
          <p>Ya existen el DB subnet group ${c(x.grupoDb)} (las dos subredes privadas) y el grupo de seguridad ${c(x.sgDb)}, que solo deja entrar MySQL desde ${c(x.sgWeb)}.</p>
          ${vinetas([
            `Una base <strong>Amazon RDS for MySQL</strong> para las guías (identificador sugerido: ${c(x.db)}) en ${c(x.vpcNombre)}, con el DB subnet group ${c(x.grupoDb)} y el grupo de seguridad ${c(x.sgDb)}.`,
            '<strong>Sin acceso público</strong> (<em>Public access: No</em>).',
            'Despliegue <strong><em>Multi-AZ DB instance</em></strong>: una copia en espera en otra zona, por si una falla.',
            'Con los datos <strong>cifrados</strong> (<em>Encryption</em>).'
          ])}`
      },
      {
        id: 'evidencias',
        titulo: 'Las fotos de entrega, a salvo',
        puntos: 11,
        html: vinetas([
          `Un bucket de S3 llamado exactamente ${c(x.bucket)}, para las fotos de entrega con la firma de quien recibe.`,
          '<strong>Todo</strong> el acceso público bloqueado (<em>Block all public access</em>).',
          '<strong>Versionado</strong> activado: si alguien borra o reemplaza una foto por error, se recupera.'
        ])
      },
      {
        id: 'vigilancia',
        titulo: 'TI y contabilidad se enteran',
        puntos: 27,
        html: `
          <p>Ya existe el tema de SNS ${c(x.tema)}, con el correo de TI confirmado.</p>
          ${vinetas([
            `Una <strong>alarma de CloudWatch</strong> sobre la <strong>CPU promedio del grupo de Auto Scaling</strong> (<em>CPUUtilization</em> del grupo, no la de un solo servidor) que se active cuando pase de <strong>${x.umbral} %</strong> y avise al tema ${c(x.tema)}.`,
            `Un <strong>presupuesto</strong> de costo <strong>mensual</strong> de <strong>${x.monto} USD</strong> (nombre sugerido: ${c(x.presupuesto)}) que le mande un correo a contabilidad (sugerido: ${c(x.correoContabilidad)}) cuando el gasto <strong>real</strong> (<em>Actual</em>) llegue al <strong>${x.porcentaje} %</strong>.`
          ])}`
      },
      {
        id: 'escala',
        titulo: 'Que crezca solo en diciembre',
        puntos: 8,
        bono: true,
        html: `
          <p><strong>Opcional.</strong> Si te sobra tiempo: suma hasta <strong>8 puntos extra</strong>, que compensan errores de las otras tareas, pero tu calificación nunca pasa de 100.</p>
          ${vinetas([
            `Una política de <em>target tracking</em> en el grupo que mantenga la <strong>CPU promedio</strong> cerca del <strong>${x.objetivoCpu} %</strong>.`,
            'Capacidad máxima de <strong>4 a 10</strong> servidores.',
            'Demuéstralo: usa «Simular hora pico» en tu grupo y espera a que lance servidores de más por su cuenta.'
          ])}`
      }
    ];
  },

  // El diagrama del modal «Arquitectura» (SIMULADOR.md §6.6). Composición del
  // simulacro final 2: a la izquierda lo global (el rol y el presupuesto); en la
  // región, las fotos de entrega a la izquierda de la VPC y la vigilancia a la derecha;
  // en medio, la VPC que dejó el proveedor con el camino de una consulta de arriba
  // abajo (internet → balanceador → servidores → base Multi-AZ).
  // Lo que ya existe en la cuenta inicial (la red, el balanceador, el grupo de
  // destino, el rol, la plantilla, el tema) es contexto: sin tarea ni `hecho`. El grupo
  // heredado roto (rastreo-web-sg) se marca cuando ya quedó corregido, con la
  // misma condición que su punto de la rúbrica, nunca por existir.
  arquitectura(datos) {
    const x = datosLab(datos);

    // Lo que se reconoce en la cuenta (puro, tolerante a una cuenta sin las colecciones nuevas).
    const vpcs = (e) => new Set((e.vpcs ?? []).filter((v) => !v.porDefecto && v.cidr === x.vpcCidr).map((v) => v.id));
    const subredes = (e) => {
      const ids = vpcs(e);
      return new Set((e.subredes ?? []).filter((s) => ids.has(s.vpcId)).map((s) => s.id));
    };
    const cubre = (r, puerto) => r.protocolo === '-1' || (r.protocolo === 'tcp' && r.desde <= puerto && puerto <= r.hasta);
    const grupo = (e, id) => (e.gruposSeguridad ?? []).find((g) => g.id === id) ?? null;
    const asgs = (e) => {
      const ids = subredes(e);
      return (e.autoscaling?.grupos ?? []).filter((g) => g.estado === 'activo' && (g.subredes ?? []).some((id) => ids.has(id)));
    };
    /** Los servidores en servicio (running) de los grupos de Auto Scaling de huasteca-vpc. */
    const enServicio = (e) => {
      const ids = new Set(asgs(e).flatMap((g) => (g.instancias ?? []).filter((m) => m.ciclo === 'InService').map((m) => m.id)));
      return (e.instancias ?? []).filter((i) => ids.has(i.id) && i.estado === 'running');
    };
    const plantillas = (e) => e.autoscaling?.plantillas ?? [];
    const version = (p, v) => {
      if (!p) return null;
      const n = v === '$Latest' ? p.ultimaVersion : v === '$Default' || v === undefined || v === null ? p.versionDefault : Number(v);
      return (p.versiones ?? []).find((y) => y.numero === n) ?? null;
    };
    const ultimas = (e) => plantillas(e).map((p) => version(p, '$Latest')).filter(Boolean);
    /**
     * Los conjuntos de grupos de seguridad que pueden ser «los de los servidores», en el
     * orden de la rúbrica: los de los servidores en servicio de cada grupo; los de la versión que usa
     * un grupo; sin eso, los de cualquier última versión de una plantilla (basta una);
     * al final, rastreo-web-sg.
     */
    const candidatosWeb = (e) => {
      const existen = (ids) => [...new Set(ids ?? [])].filter((id) => grupo(e, id));
      // Un conjunto por grupo de Auto Scaling (luego basta uno): un grupo de prueba abierto no apaga la flecha.
      const deServidores = asgs(e)
        .map((g) => {
          const ids = new Set((g.instancias ?? []).filter((m) => m.ciclo === 'InService').map((m) => m.id));
          return existen((e.instancias ?? []).filter((i) => ids.has(i.id) && i.estado === 'running').flatMap((i) => i.gruposSeguridad ?? []));
        })
        .filter((xs) => xs.length);
      if (deServidores.length) return deServidores;
      const deUsadas = (e.autoscaling?.grupos ?? [])
        .filter((g) => g.estado === 'activo')
        .map((g) => existen(version(plantillas(e).find((p) => p.id === g.plantilla?.id), g.plantilla?.version)?.datos?.gruposSeguridad))
        .filter((xs) => xs.length);
      if (deUsadas.length) return deUsadas;
      const deUltimas = ultimas(e).map((v) => existen(v.datos?.gruposSeguridad)).filter((xs) => xs.length);
      if (deUltimas.length) return deUltimas;
      const heredado = (e.gruposSeguridad ?? []).filter((g) => g.nombre === x.sgWeb && vpcs(e).has(g.vpcId)).map((g) => g.id);
      return heredado.length ? [heredado] : [];
    };
    // Los grupos de los balanceadores de huasteca-vpc; si ya no hay ninguno, el que dejó el proveedor para él (como la rúbrica).
    const sgsAlb = (e) => {
      const ids = vpcs(e);
      const albs = (e.elb?.balanceadores ?? []).filter((b) => b.tipo === 'application' && ids.has(b.vpcId));
      if (albs.length) return albs.flatMap((b) => b.gruposSeguridad ?? []);
      return (e.gruposSeguridad ?? []).filter((g) => g.nombre === x.sgAlb && ids.has(g.vpcId)).map((g) => g.id);
    };
    /** La condición de «web-solo-alb»: ninguna regla del 80 desde una IP y alguna desde el grupo de un balanceador (otro grupo). */
    const soloDelAlb = (e) => {
      const albs = sgsAlb(e);
      return candidatosWeb(e).some((ids) => {
        const r80 = ids.flatMap((id) => (grupo(e, id)?.entrada ?? []).filter((r) => cubre(r, 80)).map((r) => ({ id, r })));
        return !r80.some(({ r }) => !String(r.origen).startsWith('sg-')) && r80.some(({ id, r }) => r.origen !== id && albs.includes(r.origen));
      });
    };
    const bases = (e) => (e.rds?.instancias ?? []).filter((b) => b.motor === 'mysql' && b.rol !== 'replica' && !b.clusterId && !['deleting', 'deleted'].includes(b.estado));
    const alarmas = (e) => (e.cloudwatch?.alarmas ?? []).filter((a) => !a.creadaPor && !String(a.nombre).startsWith('TargetTracking-'));

    // `recursos(e)`: qué ids de la cuenta representa cada pieza (para mostrar lo
    // configurado y resaltar dónde se corta el tráfico; ver public/arquitectura.js).
    // Lo que dejó el proveedor también: ya está en la cuenta y la tarea lo nombra.
    // Lo que describir.js no conoce (IAM, los costos) se queda sin `recursos`.
    /** Las subredes del proveedor, por su bloque (la A en us-east-1a, la B en us-east-1b). */
    const subredDe = (e, cidr) => {
      const ids = vpcs(e);
      return (e.subredes ?? []).filter((s) => ids.has(s.vpcId) && s.cidr === cidr).map((s) => s.id);
    };
    const balanceadores = (e) => {
      const ids = vpcs(e);
      return (e.elb?.balanceadores ?? []).filter((b) => b.tipo === 'application' && ids.has(b.vpcId));
    };
    const miembros = (e) => asgs(e).flatMap((g) => (g.instancias ?? []).map((m) => (e.instancias ?? []).find((i) => i.id === m.id)).filter((i) => i && i.estado !== 'terminated'));
    // La zona A es la primera (en orden alfabético) en la que hay servidores; la B, la segunda.
    const servidoresEnZona = (e, k) => {
      const lista = miembros(e);
      const azs = [...new Set(lista.map((i) => i.az))].sort();
      return lista.filter((i) => i.az === azs[k]).map((i) => i.id);
    };
    const plantillasUsadas = (e) => {
      const ids = new Set(asgs(e).map((g) => g.plantilla?.id));
      const usadas = plantillas(e).filter((p) => ids.has(p.id));
      return usadas.length ? usadas : plantillas(e);
    };
    // Los grupos que la rúbrica toma por «los de los servidores» (o rastreo-web-sg mientras no hay servidores).
    const sgsWeb = (e) => [...new Set(candidatosWeb(e).flat())];
    const sgsBase = (e) => bases(e).flatMap((b) => b.gruposSeguridad ?? []);
    const sentido = (ids, s) => ids.map((id) => `${id}:${s}`);

    return {
      titulo: 'Envíos Huasteca en AWS',
      objetivo:
        'El rastreo de guías sigue en línea aunque falle un servidor o una zona; las guías y las fotos de entrega quedan protegidas, y TI y contabilidad se enteran a tiempo.',
      columnas: 10.5,
      filas: 8.5,
      piezas: [
        // Lo global (no vive en ninguna región): el rol (ya existe) y el presupuesto.
        { id: 'global', tipo: 'grupo', etiqueta: 'Global', col: 0.1, fila: 1, ancho: 1.2, alto: 7.4 },
        { id: 'rol', tipo: 'iam-rol', etiqueta: 'Rol de los servidores', detalle: x.rol, en: 'global', col: 0.2, fila: 1.5 },
        { id: 'presupuesto', tipo: 'presupuesto', etiqueta: 'Presupuesto', detalle: `${x.monto} USD · al ${x.porcentaje} %`, en: 'global', col: 0.2, fila: 6.85,
          tarea: 'vigilancia', checks: ['monto', 'alerta'], hecho: (e) => (e.costos?.presupuestos ?? []).length > 0 },

        // La región y la red que dejó el proveedor (ya existe: contexto).
        { id: 'region', tipo: 'nube', etiqueta: 'Región N. Virginia', detalle: 'us-east-1', col: 1.4, fila: 1, ancho: 9, alto: 7.4 },
        { id: 'vpc', tipo: 'vpc', etiqueta: x.vpcNombre, detalle: x.vpcCidr, en: 'region', col: 2.75, fila: 1.4, ancho: 6.4, alto: 6.85, recursos: (e) => [...vpcs(e)] },
        { id: 'zona-a', tipo: 'az', etiqueta: 'Zona A', detalle: 'us-east-1a', en: 'vpc', col: 2.9, fila: 2.5, ancho: 3, alto: 5.62 },
        { id: 'zona-b', tipo: 'az', etiqueta: 'Zona B', detalle: 'us-east-1b', en: 'vpc', col: 6, fila: 2.5, ancho: 3, alto: 5.62 },
        { id: 'publica-a', tipo: 'subred-publica', etiqueta: 'Subred pública', en: 'zona-a', col: 3.05, fila: 2.9, ancho: 2.7, alto: 1.45, recursos: (e) => subredDe(e, x.publicas[0]) },
        { id: 'publica-b', tipo: 'subred-publica', etiqueta: 'Subred pública', en: 'zona-b', col: 6.15, fila: 2.9, ancho: 2.7, alto: 1.45, recursos: (e) => subredDe(e, x.publicas[1]) },
        { id: 'privada-a', tipo: 'subred-privada', etiqueta: 'Subred privada', en: 'zona-a', col: 3.05, fila: 4.7, ancho: 2.7, alto: 3.3, recursos: (e) => subredDe(e, x.privadas[0]) },
        { id: 'privada-b', tipo: 'subred-privada', etiqueta: 'Subred privada', en: 'zona-b', col: 6.15, fila: 4.7, ancho: 2.7, alto: 3.3, recursos: (e) => subredDe(e, x.privadas[1]) },
        { id: 'igw', tipo: 'igw', etiqueta: 'Internet Gateway', en: 'vpc', col: 5.45, fila: 1.5,
          recursos: (e) => { const ids = vpcs(e); return (e.igws ?? []).filter((g) => ids.has(g.vpcId)).map((g) => g.id); } },

        // El balanceador y su grupo de destino ya existen; el grupo de Auto Scaling cruza las dos zonas.
        { id: 'alb', tipo: 'alb', etiqueta: 'Balanceador', detalle: x.alb, en: 'vpc', col: 5.45, fila: 3.25, recursos: (e) => balanceadores(e).flatMap((b) => [b.arn, ...(b.gruposSeguridad ?? [])]) },
        { id: 'tg', tipo: 'grupo-destino', etiqueta: 'Grupo de destino', detalle: x.tg, en: 'publica-b', col: 7.3, fila: 3.25,
          recursos: (e) => { const ids = vpcs(e); return (e.elb?.gruposDestino ?? []).filter((t) => ids.has(t.vpcId)).map((t) => t.arn); } },
        { id: 'asg', tipo: 'grupo', etiqueta: 'Grupo de Auto Scaling', detalle: `${x.asg} · 2 o más`, en: 'vpc', col: 3.45, fila: 5.05, ancho: 5, alto: 1.4,
          tarea: 'servidores', checks: ['asg', 'conectado', 'chequeo-elb'], hecho: (e) => asgs(e).length > 0, recursos: (e) => asgs(e).map((g) => g.arn ?? g.nombre) },
        { id: 'web-a', tipo: 'ec2', etiqueta: 'Servidor', detalle: 'zona A', en: 'asg', col: 3.6, fila: 5.4,
          tarea: 'servidores', checks: ['sanos'], hecho: (e) => enServicio(e).length >= 1, recursos: (e) => servidoresEnZona(e, 0) },
        // La plantilla ya existe (contexto): el grupo de Auto Scaling la usa.
        { id: 'plantilla', tipo: 'plantilla', etiqueta: 'Plantilla', detalle: x.plantilla, en: 'asg', col: 5.45, fila: 5.4, recursos: (e) => plantillasUsadas(e).map((p) => p.id) },
        { id: 'web-b', tipo: 'ec2', etiqueta: 'Servidor', detalle: 'zona B', en: 'asg', col: 7.3, fila: 5.4,
          tarea: 'servidores', checks: ['sanos', 'pagina'], hecho: (e) => new Set(enServicio(e).map((i) => i.az)).size >= 2, recursos: (e) => servidoresEnZona(e, 1) },

        // Las guías: la base principal y su copia en espera en la otra zona.
        { id: 'base', tipo: 'rds', etiqueta: 'Base de las guías', detalle: x.db, en: 'privada-a', col: 3.6, fila: 6.85,
          tarea: 'guias', checks: ['existe', 'privada', 'puerta', 'cifrada'], hecho: (e) => bases(e).length > 0, recursos: (e) => bases(e).map((b) => b.id) },
        { id: 'espera', tipo: 'rds-espera', etiqueta: 'Copia en espera', detalle: 'Multi-AZ', en: 'privada-b', col: 7.3, fila: 6.85,
          tarea: 'guias', checks: ['multiaz'], hecho: (e) => bases(e).some((b) => b.multiAz), recursos: (e) => bases(e).filter((b) => b.multiAz).map((b) => b.id) },

        // En la región, fuera de la VPC: las fotos de entrega.
        { id: 'evidencias', tipo: 's3', etiqueta: 'Fotos de entrega', detalle: x.bucket, en: 'region', col: 1.6, fila: 1.5,
          tarea: 'evidencias', checks: ['existe', 'bloqueo', 'versionado'], hecho: (e) => (e.buckets ?? []).some((b) => b.nombre === x.bucket),
          recursos: (e) => (e.buckets ?? []).filter((b) => b.nombre === x.bucket).map((b) => b.nombre) },

        // En la región, a la derecha: la vigilancia. El tema ya existe.
        { id: 'tema', tipo: 'sns', etiqueta: 'Tema de avisos', detalle: x.tema, en: 'region', col: 9.3, fila: 3.25, recursos: (e) => (e.sns?.temas ?? []).map((t) => t.arn) },
        { id: 'alarma', tipo: 'cloudwatch', etiqueta: 'Alarma de CPU', detalle: `más de ${x.umbral} %`, en: 'region', col: 9.3, fila: 5.4,
          tarea: 'vigilancia', checks: ['alarma'], hecho: (e) => alarmas(e).length > 0, recursos: (e) => alarmas(e).map((a) => a.arn ?? a.nombre) },

        // Fuera de AWS.
        { id: 'hora-pico', tipo: 'usuarios', etiqueta: 'Diciembre', detalle: 'hora pico', col: 4, fila: 0,
          tarea: 'escala', bono: true, checks: ['politica', 'maximo', 'crecio'],
          hecho: (e) => (e.autoscaling?.grupos ?? []).some((g) => g.estado === 'activo' && (g.politicas ?? []).some((p) => p.tipo === 'TargetTrackingScaling')) },
        { id: 'clientes', tipo: 'usuarios', etiqueta: 'Clientes', detalle: 'en internet', col: 5.45, fila: 0 },
        { id: 'correo', tipo: 'correo', etiqueta: 'Correo de TI', detalle: x.correoTi, col: 9.3, fila: 0 }
      ],
      flechas: [
        // El camino de una consulta de rastreo. La puerta que hay que corregir es la flecha con puerto.
        { de: 'clientes', a: 'igw', texto: 'HTTP 80', recursos: (e) => sentido(sgsAlb(e), 'entrada') },
        { de: 'igw', a: 'alb' },
        { de: 'alb', a: 'tg', texto: 'reparte' },
        { de: 'tg', a: 'asg', texto: '80 solo del ALB', tarea: 'puertas', checks: ['web-solo-alb', 'sin-ssh'], hecho: soloDelAlb,
          // El camino balanceador → servidores: la salida del grupo del ALB y la entrada del de los servidores.
          recursos: (e) => [...sentido(sgsAlb(e), 'salida'), ...sentido(sgsWeb(e), 'entrada')] },
        { de: 'web-a', a: 'base', texto: 'MySQL solo web', recursos: (e) => [...sentido(sgsWeb(e), 'salida'), ...sentido(sgsBase(e), 'entrada')] },
        // Apoyo (punteadas): la copia, el permiso, la vigilancia y los avisos.
        { de: 'base', a: 'espera', tipo: 'apoyo', texto: 'copia' },
        { de: 'rol', a: 'asg', tipo: 'apoyo', codo: 'vh', texto: 'lo usan todos' },
        { de: 'asg', a: 'alarma', tipo: 'apoyo', texto: 'CPU' },
        { de: 'alarma', a: 'tema', tipo: 'apoyo', texto: 'avisa',
          tarea: 'vigilancia', checks: ['aviso'],
          hecho: (e) => alarmas(e).some((a) => (a.acciones?.ALARM ?? []).some((arn) => String(arn).startsWith('arn:aws:sns:'))),
          recursos: (e) => alarmas(e).map((a) => a.arn ?? a.nombre) },
        { de: 'tema', a: 'correo', tipo: 'apoyo', texto: 'correo' }
      ]
    };
  }
};
