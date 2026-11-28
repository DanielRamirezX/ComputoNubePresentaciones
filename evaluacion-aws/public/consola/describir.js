// ---------------------------------------------------------------------------
// LO QUE EL ALUMNO CONFIGURÓ, EN PALABRAS
//
// Dado el id de un recurso de la cuenta simulada (vpc-…, subnet-…, sg-…, i-…,
// lt-…, el ARN de un balanceador o de un grupo de destino, el nombre o ARN de
// un grupo de Auto Scaling, el id de una base de RDS, el nombre de un bucket,
// el ARN de un tema de SNS o el nombre de una alarma), devuelve cómo está
// configurado:
//
//   describirRecurso(estado, id) → { tipo, nombre, id, lineas: [[dato, valor]] } | null
//   resumenRecurso(estado, id)   → un texto corto (≈ 19 caracteres) para el diagrama
//   nombreRecurso(estado, id)    → «tienda-alb-sg (sg-013…)»
//
// Lo usan el diagrama de arquitectura (modal del alumno y panel del docente) y
// consola/fallas.js. PURO: lee el estado, nunca lo cambia, y tolera cuentas
// viejas (sin las colecciones de las extensiones).
// ---------------------------------------------------------------------------

import { naclDeSubred, tablaDeSubred } from './modelo.js';
import { esSubredPublica } from './red.js';

const lista = (x) => (Array.isArray(x) ? x : []);
const PROTOCOLO = { '-1': 'Todo el tráfico', tcp: 'TCP', udp: 'UDP', icmp: 'ICMP' };
const PUERTOS_CONOCIDOS = { 22: 'SSH', 80: 'HTTP', 443: 'HTTPS', 3306: 'MySQL', 5432: 'PostgreSQL', 6379: 'Redis', 2049: 'NFS' };

/** «sg-0abc… (nombre)» de un grupo de seguridad. */
function nombreGrupo(estado, id) {
  const g = lista(estado.gruposSeguridad).find((x) => x.id === id);
  return g ? `${g.nombre} (${g.id})` : id;
}

/** Los puertos de una regla, en palabras: «HTTP 80», «TCP 1024-65535», «Todo el tráfico». */
function puertosDe(r) {
  if (r.protocolo === '-1') return PROTOCOLO['-1'];
  const nombre = PROTOCOLO[r.protocolo] ?? r.protocolo;
  if (r.desde == null) return `${nombre} (todos)`;
  if (r.desde === r.hasta) return `${PUERTOS_CONOCIDOS[r.desde] ? `${PUERTOS_CONOCIDOS[r.desde]} ` : `${nombre} `}${r.desde}`;
  return `${nombre} ${r.desde}-${r.hasta}`;
}

const otroLado = (estado, origen) => (String(origen ?? '').startsWith('sg-') ? `el grupo ${nombreGrupo(estado, origen)}` : origen);

/** Las reglas de un grupo de seguridad, una por renglón. */
function reglasSg(estado, reglas, sentido) {
  const rs = lista(reglas);
  if (!rs.length) return sentido === 'entrada' ? 'ninguna (no entra nada)' : 'ninguna (no sale nada)';
  return rs.map((r) => `${puertosDe(r)} ${sentido === 'entrada' ? 'desde' : 'hacia'} ${otroLado(estado, r.origen)}`).join(' · ');
}

/** Las reglas de una NACL en orden de número (más la «*» implícita). */
function reglasNacl(reglas) {
  const rs = [...lista(reglas)].sort((a, b) => a.numero - b.numero);
  return [...rs.map((r) => `${r.numero}: ${puertosDe(r)} ${r.cidr} ${r.accion === 'allow' ? 'ALLOW' : 'DENY'}`), '*: todo DENY'].join(' · ');
}

const primerasLineas = (texto, n = 3) => {
  const ls = String(texto ?? '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (!ls.length) return '(vacío)';
  return ls.slice(0, n).join(' ⏎ ') + (ls.length > n ? ` ⏎ … (${ls.length} renglones)` : '');
};

/* ======================================================== buscar el recurso */

const grupoAsg = (estado, id) => lista(estado.autoscaling?.grupos).find((g) => g.arn === id || g.nombre === id);
const balanceador = (estado, id) => lista(estado.elb?.balanceadores).find((b) => b.arn === id || b.nombre === id);
const grupoDestino = (estado, id) => lista(estado.elb?.gruposDestino).find((t) => t.arn === id || t.nombre === id);
const baseRds = (estado, id) => lista(estado.rds?.instancias).find((b) => b.id === id || b.arn === id);
const bucket = (estado, id) => lista(estado.buckets).find((b) => b.nombre === id || `arn:aws:s3:::${b.nombre}` === id);
const tema = (estado, id) => lista(estado.sns?.temas).find((t) => t.arn === id || t.nombre === id);
const alarma = (estado, id) => lista(estado.cloudwatch?.alarmas).find((a) => a.arn === id || a.nombre === id);
const plantilla = (estado, id) => lista(estado.autoscaling?.plantillas).find((p) => p.id === id || p.nombre === id);

/** La versión de una plantilla que se usa: '$Default', '$Latest' o un número. */
function versionDe(p, version = '$Default') {
  const n = version === '$Latest' ? p.ultimaVersion : version === '$Default' || version == null ? p.versionDefault : Number(version);
  return lista(p.versiones).find((v) => v.numero === n) ?? null;
}

/** El nombre de un recurso para un texto: «tienda-alb-sg (sg-013…)», «tienda-alb»… */
export function nombreRecurso(estado, id) {
  const d = describirRecurso(estado, id);
  if (!d) return String(id ?? '');
  return d.nombre && d.nombre !== d.id && !String(d.id).startsWith('arn:') ? `${d.nombre} (${d.id})` : d.nombre || d.id;
}

/**
 * Cómo está configurado un recurso. Devuelve null si el id no se reconoce o el
 * recurso ya no existe.
 */
export function describirRecurso(estado, id) {
  if (!estado || id == null) return null;
  // «sg-…:salida» (el sentido que usa el diagrama) describe al grupo completo.
  const s = String(id).replace(/:(entrada|salida)$/, '');
  try {
    return describir(estado, s);
  } catch {
    return null;
  }
}

function describir(estado, s) {
  if (s.startsWith('vpc-')) {
    const v = lista(estado.vpcs).find((x) => x.id === s);
    if (!v) return null;
    const igw = lista(estado.igws).find((g) => g.vpcId === v.id);
    const subs = lista(estado.subredes).filter((x) => x.vpcId === v.id);
    return {
      tipo: 'VPC',
      nombre: v.nombre || v.id,
      id: v.id,
      lineas: [
        ['Rango (CIDR)', v.cidr],
        ['Internet Gateway', igw ? igw.id : 'ninguno conectado'],
        ['Subredes', subs.length ? subs.map((x) => `${x.nombre || x.id} ${x.cidr} ${x.az} (${esSubredPublica(estado, x.id) ? 'pública' : 'privada'})`).join(' · ') : 'ninguna']
      ]
    };
  }
  if (s.startsWith('subnet-')) {
    const x = lista(estado.subredes).find((y) => y.id === s);
    if (!x) return null;
    const tabla = tablaDeSubred(estado, x.id);
    const nacl = naclDeSubred(estado, x.id);
    return {
      tipo: 'Subred',
      nombre: x.nombre || x.id,
      id: x.id,
      lineas: [
        ['Rango (CIDR)', x.cidr],
        ['Zona', x.az],
        ['Tipo', esSubredPublica(estado, x.id) ? 'pública (0.0.0.0/0 → Internet Gateway)' : 'privada (sin ruta al Internet Gateway)'],
        ['Tabla de rutas', tabla ? `${tabla.id}: ${lista(tabla.rutas).map((r) => `${r.destino} → ${r.objetivo}`).join(' · ')}` : 'ninguna'],
        ['IP pública automática', x.ipPublicaAuto ? 'sí' : 'no'],
        ['NACL', nacl ? nacl.id : '–']
      ]
    };
  }
  if (s.startsWith('igw-')) {
    const g = lista(estado.igws).find((y) => y.id === s);
    if (!g) return null;
    return { tipo: 'Internet Gateway', nombre: g.nombre || g.id, id: g.id, lineas: [['Conectado a', g.vpcId ?? 'ninguna VPC (detached)']] };
  }
  if (s.startsWith('nat-')) {
    const g = lista(estado.nats).find((y) => y.id === s);
    if (!g) return null;
    return { tipo: 'NAT Gateway', nombre: g.nombre || g.id, id: g.id, lineas: [['Estado', g.estado], ['Subred', g.subredId], ['VPC', g.vpcId]] };
  }
  if (s.startsWith('sg-')) {
    const g = lista(estado.gruposSeguridad).find((y) => y.id === s);
    if (!g) return null;
    return {
      tipo: 'Grupo de seguridad',
      nombre: g.nombre,
      id: g.id,
      lineas: [
        ['VPC', g.vpcId],
        ['Reglas de entrada', reglasSg(estado, g.entrada, 'entrada')],
        ['Reglas de salida', reglasSg(estado, g.salida, 'salida')]
      ]
    };
  }
  if (s.startsWith('acl-')) {
    const n = lista(estado.nacls).find((y) => y.id === s);
    if (!n) return null;
    return { tipo: 'Network ACL', nombre: n.nombre || n.id, id: n.id, lineas: [['Subredes', lista(n.subredes).join(', ') || 'ninguna'], ['Entrada', reglasNacl(n.entrada)], ['Salida', reglasNacl(n.salida)]] };
  }
  if (s.startsWith('i-')) {
    const i = lista(estado.instancias).find((y) => y.id === s);
    if (!i) return null;
    return {
      tipo: 'Instancia EC2',
      nombre: i.nombre || i.id,
      id: i.id,
      lineas: [
        ['Estado', i.estado],
        ['Tipo', i.tipo],
        ['Subred', `${i.subredId} (${i.az})`],
        ['IP privada · pública', `${i.ipPrivada} · ${i.ipPublica ?? 'sin IP pública'}`],
        ['Grupos de seguridad', lista(i.gruposSeguridad).map((g) => nombreGrupo(estado, g)).join(', ') || 'ninguno'],
        ...(i.autoscaling ? [['Grupo de Auto Scaling', i.autoscaling]] : []),
        ['User data', primerasLineas(i.userDataArranque ?? i.userData)]
      ]
    };
  }
  if (s.startsWith('lt-')) {
    const p = plantilla(estado, s);
    if (!p) return null;
    const v = versionDe(p);
    const d = v?.datos ?? {};
    return {
      tipo: 'Plantilla de lanzamiento',
      nombre: p.nombre,
      id: p.id,
      lineas: [
        ['Versiones', `Default ${p.versionDefault} · Latest ${p.ultimaVersion}`],
        ['AMI · tipo', `${d.ami ?? '–'} · ${d.tipo ?? '–'}`],
        ['Grupos de seguridad', lista(d.gruposSeguridad).map((g) => nombreGrupo(estado, g)).join(', ') || 'ninguno (usa el default de la VPC)'],
        ['Subred', d.subredId ?? 'no incluida (la elige el grupo)'],
        ['User data (Default)', primerasLineas(d.userData)]
      ]
    };
  }
  if (s.startsWith('arn:aws:elasticloadbalancing:') && s.includes(':targetgroup/')) return describirTg(estado, grupoDestino(estado, s));
  if (s.startsWith('arn:aws:elasticloadbalancing:')) return describirLb(estado, balanceador(estado, s));
  if (s.startsWith('arn:aws:autoscaling:')) return describirAsg(estado, grupoAsg(estado, s));
  if (s.startsWith('arn:aws:sns:')) return describirTema(tema(estado, s));
  if (s.startsWith('arn:aws:rds:')) return describirRds(estado, baseRds(estado, s));
  if (s.startsWith('arn:aws:cloudwatch:')) return describirAlarma(alarma(estado, s));
  if (s.startsWith('arn:aws:s3:::')) return describirBucket(bucket(estado, s));
  // Sin prefijo: un nombre. Se busca en las colecciones que se nombran.
  return (
    describirAsg(estado, grupoAsg(estado, s)) ??
    describirRds(estado, baseRds(estado, s)) ??
    describirBucket(bucket(estado, s)) ??
    describirAlarma(alarma(estado, s)) ??
    describirLb(estado, balanceador(estado, s)) ??
    describirTg(estado, grupoDestino(estado, s))
  );
}

function describirLb(estado, b) {
  if (!b) return null;
  return {
    tipo: b.tipo === 'application' ? 'Application Load Balancer' : `Balanceador (${b.tipo})`,
    nombre: b.nombre,
    id: b.arn,
    lineas: [
      ['Estado · esquema', `${b.estado} · ${b.esquema}`],
      ['Subredes', lista(b.subredes).map((id) => {
        const x = lista(estado.subredes).find((y) => y.id === id);
        return x ? `${x.nombre || x.id} (${x.az}, ${esSubredPublica(estado, x.id) ? 'pública' : 'privada'})` : id;
      }).join(' · ') || 'ninguna'],
      ['Grupos de seguridad', lista(b.gruposSeguridad).map((g) => nombreGrupo(estado, g)).join(', ') || 'ninguno'],
      ['Listeners', lista(b.oyentes).map((o) => `${o.protocolo}:${o.puerto} → ${o.accion?.tipo === 'forward' ? grupoDestino(estado, o.accion.tgArn)?.nombre ?? o.accion.tgArn : o.accion?.tipo ?? '–'}`).join(' · ') || 'ninguno'],
      ['DNS', b.dns]
    ]
  };
}

function describirTg(estado, t) {
  if (!t) return null;
  const ch = t.chequeo ?? {};
  const destinos = lista(t.destinos);
  return {
    tipo: 'Grupo de destino',
    nombre: t.nombre,
    id: t.arn,
    lineas: [
      ['Protocolo · puerto', `${t.protocolo}:${t.puerto} (${t.tipoDestino})`],
      ['Health check', `${ch.protocolo ?? 'HTTP'} ${ch.ruta ?? '/'} en ${ch.puerto === 'traffic-port' ? 'el puerto del tráfico' : `el ${ch.puerto}`} · éxito: ${ch.codigos ?? '200'}`],
      ['Destinos', destinos.length ? destinos.map((d) => `${d.id} ${d.salud}${d.motivo ? ` (${d.motivo.codigo})` : ''}`).join(' · ') : 'ninguno registrado']
    ]
  };
}

function describirAsg(estado, g) {
  if (!g) return null;
  const p = plantilla(estado, g.plantilla?.id);
  const enServicio = lista(g.instancias).filter((m) => m.ciclo === 'InService').length;
  const reemplazos = lista(g.actividad).filter((a) => /health check failure/.test(a.causa ?? '')).length;
  const zonas = [...new Set(lista(g.subredes).map((id) => lista(estado.subredes).find((x) => x.id === id)?.az).filter(Boolean))];
  return {
    tipo: 'Grupo de Auto Scaling',
    nombre: g.nombre,
    id: g.arn ?? g.nombre,
    lineas: [
      ['Capacidad', `mínimo ${g.min} · deseada ${g.deseado} · máximo ${g.max}`],
      ['Zonas', zonas.join(', ') || '–'],
      ['Plantilla', p ? `${p.nombre} (versión ${String(g.plantilla.version ?? '$Default').replace('$', '')})` : g.plantilla?.id ?? '–'],
      ['Revisiones de salud', `${g.tipoSalud}${g.tipoSalud === 'ELB' ? ` · gracia ${g.gracia} s` : ''}`],
      ['Grupos de destino', lista(g.gruposDestino).map((arn) => grupoDestino(estado, arn)?.nombre ?? arn).join(', ') || 'ninguno'],
      // La actividad guarda las 60 más recientes: si está llena, fueron más.
      ['Servidores', `${enServicio} en servicio de ${lista(g.instancias).length}${reemplazos ? ` · ${lista(g.actividad).length >= 60 ? 'al menos ' : ''}${reemplazos} reemplazados por salud` : ''}`],
      ['Políticas', lista(g.politicas).map((x) => `${x.nombre} (${x.tipo}${x.objetivo != null ? ` ${x.objetivo}` : ''})`).join(' · ') || 'ninguna']
    ]
  };
}

function describirRds(estado, b) {
  if (!b) return null;
  return {
    tipo: 'Base de RDS',
    nombre: b.id,
    id: b.id,
    lineas: [
      ['Motor · estado', `${b.motor} · ${b.estado}`],
      ['Multi-AZ', b.multiAz ? `sí (${b.zona} + ${b.zonaSecundaria ?? 'otra zona'})` : `no (${b.zona ?? '–'})`],
      ['Acceso público', b.publica ? 'sí' : 'no'],
      ['DB subnet group', b.grupoSubredes ?? '–'],
      ['Grupos de seguridad', lista(b.gruposSeguridad).map((g) => nombreGrupo(estado, g)).join(', ') || 'ninguno'],
      ['Cifrada · respaldos', `${b.cifrada ? 'cifrada' : 'sin cifrar'} · ${b.retencion ?? 0} días`]
    ]
  };
}

function describirBucket(b) {
  if (!b) return null;
  const bp = b.bloqueoPublico ?? {};
  const todo = bp.aclsNuevas && bp.aclsCualquiera && bp.politicasNuevas && bp.politicasCualquiera;
  return {
    tipo: 'Bucket de S3',
    nombre: b.nombre,
    id: b.nombre,
    lineas: [
      ['Acceso público', todo ? 'todo bloqueado' : 'no todo bloqueado'],
      ['Versionado', b.versionado ?? 'Disabled'],
      ['Objetos', String(lista(b.objetos).length)]
    ]
  };
}

function describirTema(t) {
  if (!t) return null;
  return {
    tipo: 'Tema de SNS',
    nombre: t.nombre,
    id: t.arn,
    lineas: [['Suscripciones', lista(t.suscripciones).map((x) => `${x.protocolo} ${x.endpoint} (${x.estado})`).join(' · ') || 'ninguna']]
  };
}

function describirAlarma(a) {
  if (!a) return null;
  const signo = { GreaterThanThreshold: '>', GreaterThanOrEqualToThreshold: '≥', LessThanThreshold: '<', LessThanOrEqualToThreshold: '≤' }[a.comparacion] ?? a.comparacion;
  const dims = Object.entries(a.metrica?.dimensiones ?? {}).map(([k, v]) => `${k}=${v}`).join(', ');
  return {
    tipo: 'Alarma de CloudWatch',
    nombre: a.nombre,
    id: a.arn ?? a.nombre,
    lineas: [
      ['Métrica', `${a.metrica?.namespace ?? ''} ${a.metrica?.nombre ?? ''}${dims ? ` (${dims})` : ''}`],
      ['Condición', `${a.estadistica} ${signo} ${a.umbral}`],
      ['Estado', a.estado],
      ['Acciones en alarma', lista(a.acciones?.ALARM).join(', ') || 'ninguna']
    ]
  };
}

/** Un texto corto (≈ 19 caracteres) de cómo está un recurso, para el diagrama. */
export function resumenRecurso(estado, id) {
  const d = describirRecurso(estado, id);
  if (!d) return null;
  const valor = (dato) => d.lineas.find(([k]) => k === dato)?.[1] ?? '';
  switch (d.tipo) {
    case 'VPC':
      return valor('Rango (CIDR)');
    case 'Subred':
      return `${valor('Rango (CIDR)')}`;
    case 'Grupo de seguridad': {
      const g = lista(estado.gruposSeguridad).find((x) => x.id === d.id);
      return `entra ${lista(g?.entrada).length} · sale ${lista(g?.salida).length}`;
    }
    case 'Instancia EC2':
      return valor('Estado');
    case 'Plantilla de lanzamiento':
      return `v${valor('Versiones').match(/Default (\d+)/)?.[1] ?? '?'} · ${valor('AMI · tipo').split(' · ')[1] ?? ''}`;
    case 'Grupo de destino': {
      const t = grupoDestino(estado, d.id);
      const ds = lista(t?.destinos);
      return `${ds.filter((x) => x.salud === 'healthy').length} de ${ds.length} sanos`;
    }
    case 'Grupo de Auto Scaling': {
      const g = grupoAsg(estado, d.id);
      return `${lista(g?.instancias).filter((m) => m.ciclo === 'InService').length} en servicio · ${g?.min}/${g?.max}`;
    }
    case 'Base de RDS': {
      const b = baseRds(estado, d.id);
      return `${b?.estado}${b?.multiAz ? ' · Multi-AZ' : ''}`;
    }
    case 'Bucket de S3':
      return `versionado ${valor('Versionado') === 'Enabled' ? 'sí' : 'no'}`;
    case 'Tema de SNS': {
      const t = tema(estado, d.id);
      return `${lista(t?.suscripciones).filter((x) => x.estado === 'Confirmed').length} confirmada(s)`;
    }
    case 'Alarma de CloudWatch':
      return valor('Estado');
    case 'Internet Gateway':
      return valor('Conectado a') === 'ninguna VPC (detached)' ? 'desconectado' : 'conectado';
    default:
      if (d.tipo.includes('Balanceador') || d.tipo === 'Application Load Balancer') {
        const b = balanceador(estado, d.id);
        return `${b?.estado ?? ''} · ${lista(b?.subredes).length} subredes`;
      }
      return d.nombre;
  }
}
