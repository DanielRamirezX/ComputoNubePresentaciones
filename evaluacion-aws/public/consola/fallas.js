// ---------------------------------------------------------------------------
// ¿DÓNDE SE CORTA? Las fallas de configuración de una cuenta simulada
//
// Recorre los caminos que de verdad usa el tráfico (internet → balanceador →
// servidores, el health check, los lanzamientos de Auto Scaling, la página de
// una instancia suelta) con las mismas funciones de red.js que deciden si algo
// carga, y cuando uno se corta dice EN QUÉ RECURSO y POR QUÉ:
//
//   buscarFallas(estado) → [{ id, tipo, titulo, detalle, donde, recursos, afectados }]
//   causaDestinos(estado, tgArn) → la falla que deja sin destinos sanos a ese grupo, o null
//
//   recursos:  lo que hay que corregir (sg-…, acl-…, lt-…, el ARN del grupo de
//              destino…). Las reglas de un grupo de seguridad van también como
//              «sg-…:entrada» o «sg-…:salida»: así el diagrama enciende la
//              flecha del sentido que falla y no las demás.
//   afectados: lo que sufre la falla (el balanceador, el grupo de destino, las
//              instancias, el grupo de Auto Scaling).
//   detalle:   diagnóstico en español, sin recetas («→», «clic», «pestaña»…):
//              lo puede leer el alumno en un simulacro.
//   donde:     en qué parte de la consola se ve (no se manda en un simulacro).
//
// Sirve al asistente de IA (para que señale la pieza exacta y no invente
// causas), a la revisión del alumno y al diagrama de arquitectura. Es una
// foto de la configuración: no depende del reloj, así que encuentra la falla
// aunque los servidores todavía estén en Pending.
//
// PURO: no cambia el estado, no lanza (cada revisión va en su try) y tolera
// cuentas viejas sin las colecciones de las extensiones.
// ---------------------------------------------------------------------------

import { naclDeSubred, tablaDeSubred } from './modelo.js';
import { analizarUserData, caminoBalanceadorInstancia, codigoAceptado, gruposPermiten, naclPermite, probarPagina, respuestaInstancia, rutaHacia } from './red.js';
import { nombreRecurso } from './describir.js';

const MAX_FALLAS = 6;
const lista = (x) => (Array.isArray(x) ? x : []);
const vive = (i) => i && !['terminated', 'shutting-down'].includes(i.estado);
const IP_CASA = '187.190.20.30';

/** Los nombres de varios recursos: «tienda-alb-sg (sg-013…), otro (sg-…)». */
const nombres = (estado, ids) => lista(ids).map((id) => nombreRecurso(estado, id)).join(', ');
const conSentido = (ids, sentido) => [...ids, ...ids.map((id) => `${id}:${sentido}`)];

function asgDe(estado, inst) {
  return inst?.autoscaling ? lista(estado.autoscaling?.grupos).find((g) => g.nombre === inst.autoscaling) ?? null : null;
}

/** Lo que pasa por culpa de un health check que falla, según quién lo usa. */
function consecuencia(estado, tg, asg) {
  if (asg && asg.tipoSalud === 'ELB' && lista(asg.gruposDestino).includes(tg.arn)) {
    const n = lista(asg.actividad).filter((a) => /ELB system health check failure/.test(a.causa ?? '')).length;
    const mas = lista(asg.actividad).length >= 60 ? 'al menos ' : '';
    return ` Por eso el balanceador marca a los servidores como unhealthy y el grupo de Auto Scaling ${asg.nombre} los termina y lanza otros, una y otra vez${n ? ` (van ${mas}${n})` : ''}: el problema no está en los servidores nuevos, sino en este camino.`;
  }
  return ` Por eso el balanceador marca a los servidores como unhealthy y no les manda clientes.`;
}

/* ====================================================== balanceador → destinos */

function destinosDeBalanceadores(estado, agregar) {
  const grupos = lista(estado.elb?.gruposDestino);
  for (const lb of lista(estado.elb?.balanceadores)) {
    if (lb.tipo !== 'application') continue;
    const arns = new Set(lista(lb.oyentes).flatMap((o) => [o.accion?.tipo === 'forward' ? o.accion.tgArn : null, ...lista(o.reglas).map((r) => r.tgArn)]).filter(Boolean));
    for (const arn of arns) {
      const tg = grupos.find((t) => t.arn === arn);
      if (!tg || tg.tipoDestino !== 'instance') continue;
      const ch = tg.chequeo ?? {};
      for (const d of lista(tg.destinos)) {
        const inst = lista(estado.instancias).find((i) => i.id === d.id);
        if (!vive(inst)) continue;
        const puerto = ch.puerto === 'traffic-port' || ch.puerto == null ? d.puerto ?? tg.puerto : Number(ch.puerto);
        const asg = asgDe(estado, inst);
        const afectados = [lb.arn, tg.arn, inst.id, ...(asg ? [asg.arn ?? asg.nombre] : [])];
        const despues = consecuencia(estado, tg, asg);
        const camino = caminoBalanceadorInstancia(estado, lb, inst, puerto);
        if (!camino.ok) {
          agregar(fallaCamino(estado, camino, { lb, tg, inst, puerto, afectados, despues }));
          continue;
        }
        const r = respuestaInstancia(inst, { puerto, ruta: ch.ruta ?? '/' });
        if (!r.escucha) {
          agregar(fallaServidor(estado, inst, asg, puerto, r, { afectados, despues }));
          continue;
        }
        if (ch.protocolo === 'HTTPS') {
          agregar({
            tipo: 'chequeo',
            titulo: 'El health check habla otro protocolo',
            detalle: `El health check del grupo de destino ${tg.nombre} usa HTTPS, pero ${r.servidor} solo contesta HTTP en el puerto ${puerto}.${despues}`,
            donde: `EC2 → Target Groups → ${tg.nombre} → Health checks`,
            recursos: [tg.arn],
            afectados
          });
          continue;
        }
        if (ch.protocolo !== 'TCP' && !codigoAceptado(ch.codigos, r.codigoHttp)) {
          agregar({
            tipo: 'chequeo',
            titulo: 'El health check pide algo que el servidor no contesta bien',
            detalle: `El health check del grupo de destino ${tg.nombre} pide ${ch.ruta ?? '/'} y el servidor contesta ${r.codigoHttp}; el grupo solo cuenta como sano un ${ch.codigos ?? '200'}.${despues}`,
            donde: `EC2 → Target Groups → ${tg.nombre} → Health checks`,
            recursos: [tg.arn],
            afectados
          });
        }
      }
    }
  }
}

function fallaCamino(estado, camino, { lb, tg, inst, puerto, afectados, despues }) {
  const c = camino.causa ?? { tipo: 'camino', recursos: [] };
  if (c.tipo === 'sg-salida') {
    const grupos = c.recursos.map((id) => lista(estado.gruposSeguridad).find((g) => g.id === id)).filter(Boolean);
    const vacios = grupos.length && grupos.every((g) => !lista(g.salida).length);
    return {
      tipo: 'sg-salida',
      titulo: 'El balanceador no puede hablarle a sus servidores',
      detalle: `${
        vacios
          ? `El grupo de seguridad del balanceador ${lb.nombre}, ${nombres(estado, c.recursos)}, no tiene ninguna regla de salida`
          : `Las reglas de salida del grupo de seguridad del balanceador ${lb.nombre}, ${nombres(estado, c.recursos)}, no dejan pasar el puerto ${puerto} hacia los servidores (ni a su IP ni a su grupo)`
      }: el balanceador no puede mandarles nada, así que su health check del puerto ${puerto} se vence (Target.Timeout). Las reglas de entrada de los servidores no ayudan si el balanceador no puede sacar el tráfico.${despues}`,
      donde: `EC2 → Security Groups → ${grupos[0]?.nombre ?? c.recursos[0]} → Outbound rules`,
      recursos: conSentido(c.recursos, 'salida'),
      afectados
    };
  }
  if (c.tipo === 'sg-entrada') {
    const grupos = c.recursos.map((id) => lista(estado.gruposSeguridad).find((g) => g.id === id)).filter(Boolean);
    return {
      tipo: 'sg-entrada',
      titulo: 'Los servidores no dejan entrar al balanceador',
      detalle: `Ningún grupo de seguridad de los servidores (${nombres(estado, c.recursos) || 'ninguno'}) deja entrar el puerto ${puerto} desde el grupo del balanceador (${nombres(estado, lb.gruposSeguridad) || 'el balanceador no tiene grupo'}): el health check se vence (Target.Timeout).${despues}`,
      donde: `EC2 → Security Groups → ${grupos[0]?.nombre ?? c.recursos[0] ?? '(grupo de los servidores)'} → Inbound rules`,
      recursos: conSentido(c.recursos, 'entrada'),
      afectados
    };
  }
  if (c.tipo === 'nacl') {
    return {
      tipo: 'nacl',
      titulo: 'Una NACL corta el camino a los servidores',
      detalle: `${camino.detalle} Las NACL no recuerdan las conexiones: deben dejar pasar la ida y también la respuesta por los puertos efímeros (1024-65535).${despues}`,
      donde: `VPC → Network ACLs → ${c.recursos[0] ?? ''} → Inbound rules / Outbound rules`,
      recursos: c.recursos,
      afectados
    };
  }
  return {
    tipo: c.tipo,
    titulo: 'El balanceador no llega a un servidor',
    detalle: `${camino.detalle}${despues}`,
    donde: `EC2 → Target Groups → ${tg.nombre} → Targets`,
    recursos: c.recursos.length ? c.recursos : [inst.id],
    afectados
  };
}

function fallaServidor(estado, inst, asg, puerto, r, { afectados, despues }) {
  const ud = analizarUserData(inst);
  const plantillaId = asg?.plantilla?.id ?? null;
  const quien = plantillaId ? `los servidores que lanza la plantilla ${nombreRecurso(estado, plantillaId)}` : `la instancia ${nombreRecurso(estado, inst.id)}`;
  const porQue = ud.problemas.length
    ? ud.problemas.join(' ')
    : ud.corriendo.length
      ? r.detalle ?? `su servidor web no escucha el puerto ${puerto}.`
      : ud.corrio
        ? 'su User data no instala ni arranca un servidor web.'
        : 'no tienen un User data que instale un servidor web.';
  return {
    tipo: 'servidor',
    titulo: 'No hay servidor web escuchando',
    detalle: `En ${quien} no queda ningún servidor web escuchando el puerto ${puerto}: ${porQue}${despues}`,
    donde: plantillaId ? `EC2 → Launch Templates → ${nombreRecurso(estado, plantillaId)} → la versión que usa el grupo (User data)` : `EC2 → Instances → ${inst.id} → Actions → Monitor and troubleshoot → Get system log`,
    recursos: plantillaId ? [plantillaId] : [inst.id],
    afectados
  };
}

/* ========================================================= internet → balanceador */

function entradaDeBalanceadores(estado, agregar) {
  const ip = estado.cuenta?.ipCasa ?? IP_CASA;
  for (const lb of lista(estado.elb?.balanceadores)) {
    if (lb.tipo !== 'application' || lb.esquema !== 'internet-facing' || lb.estado !== 'active' || !lista(lb.oyentes).length) continue;
    const igw = lista(estado.igws).find((g) => g.vpcId === lb.vpcId);
    const publicas = igw ? lista(lb.subredes).filter((s) => rutaHacia(tablaDeSubred(estado, s), ip)?.objetivo === igw.id) : [];
    if (!publicas.length) {
      agregar({
        tipo: 'alb-sin-internet',
        titulo: 'Internet no llega al balanceador',
        detalle: igw
          ? `Ninguna subred del balanceador ${lb.nombre} tiene ruta 0.0.0.0/0 hacia el Internet Gateway ${igw.id}: aunque sea internet-facing, vive en subredes privadas y nadie de afuera lo alcanza.`
          : `La VPC del balanceador ${lb.nombre} no tiene un Internet Gateway conectado: nadie de internet lo alcanza.`,
        donde: igw ? `VPC → Route tables (las de las subredes del balanceador)` : 'VPC → Internet gateways',
        recursos: [lb.arn, ...lista(lb.subredes), ...(igw ? [igw.id] : [])],
        afectados: [lb.arn]
      });
      continue;
    }
    for (const o of lista(lb.oyentes)) {
      const nacl = naclDeSubred(estado, publicas[0]);
      if (!naclPermite(nacl, 'entrada', 'tcp', o.puerto, ip).permite || !naclPermite(nacl, 'salida', 'tcp', 50000, ip).permite) {
        agregar({
          tipo: 'nacl',
          titulo: 'Una NACL no deja llegar a los clientes',
          detalle: `La NACL ${nacl?.id} de la subred del balanceador ${lb.nombre} no deja entrar el puerto ${o.puerto} desde internet o no deja salir la respuesta (puertos 1024-65535): la página se queda cargando hasta dar ERR_CONNECTION_TIMED_OUT.`,
          donde: `VPC → Network ACLs → ${nacl?.id ?? ''}`,
          recursos: nacl ? [nacl.id] : [],
          afectados: [lb.arn]
        });
        continue;
      }
      if (!gruposPermiten(estado, lb.gruposSeguridad ?? [], 'tcp', o.puerto, ip).permite) {
        const sgs = lista(lb.gruposSeguridad);
        agregar({
          tipo: 'alb-sg-entrada',
          titulo: 'El balanceador no deja entrar a los clientes',
          detalle: `Ningún grupo de seguridad del balanceador ${lb.nombre} (${nombres(estado, sgs) || 'no tiene'}) deja entrar el puerto ${o.puerto} desde internet (0.0.0.0/0): la página se queda cargando hasta dar ERR_CONNECTION_TIMED_OUT.`,
          donde: `EC2 → Security Groups → ${nombreRecurso(estado, sgs[0]) || '(grupo del balanceador)'} → Inbound rules`,
          recursos: sgs.length ? conSentido(sgs, 'entrada') : [lb.arn],
          afectados: [lb.arn]
        });
      }
    }
  }
}

/* ============================================================== Auto Scaling */

function gruposAutoScaling(estado, agregar) {
  for (const g of lista(estado.autoscaling?.grupos)) {
    if (g.estado && g.estado !== 'activo') continue;
    const ultimo = lista(g.actividad).find((a) => a.tipo === 'lanzar' || a.tipo === 'lanzar-error');
    if (ultimo?.tipo === 'lanzar-error') {
      agregar({
        tipo: 'asg-lanzamiento',
        titulo: 'El grupo de Auto Scaling no puede lanzar servidores',
        detalle: `El último intento del grupo ${g.nombre} de lanzar un servidor falló: «${String(ultimo.descripcion ?? '').replace(/^Launching a new EC2 instance\. Status Reason: /, '')}». Mientras eso siga así, el grupo no llega a su capacidad deseada.`,
        donde: `EC2 → Auto Scaling Groups → ${g.nombre} → Activity`,
        recursos: [g.arn ?? g.nombre, ...(g.plantilla?.id ? [g.plantilla.id] : [])],
        afectados: [g.arn ?? g.nombre]
      });
    }
    // Sin balanceador que lo revise: el User data con errores también se señala.
    const miembro = lista(g.instancias).map((m) => lista(estado.instancias).find((i) => i.id === m.id)).find(vive);
    const ud = miembro ? analizarUserData(miembro) : null;
    if (ud?.problemas.length && g.plantilla?.id) {
      agregar({
        tipo: 'servidor',
        titulo: 'El User data de la plantilla falla',
        detalle: `Los servidores que lanza la plantilla ${nombreRecurso(estado, g.plantilla.id)} arrancan con un User data que falla: ${ud.problemas.join(' ')}`,
        donde: `EC2 → Launch Templates → ${nombreRecurso(estado, g.plantilla.id)} → la versión que usa el grupo (User data)`,
        recursos: [g.plantilla.id],
        afectados: [g.arn ?? g.nombre]
      });
    }
  }
}

/* ========================================================= instancias sueltas */

const IDS = /\b(?:sg|acl|rtb|igw|subnet|vpc|nat|i)-[0-9a-f]{6,}\b/g;

function instanciasSueltas(estado, agregar) {
  const registradas = new Set(lista(estado.elb?.gruposDestino).flatMap((t) => lista(t.destinos).map((d) => d.id)));
  for (const inst of lista(estado.instancias)) {
    if (inst.estado !== 'running' || inst.autoscaling) continue;
    const ud = analizarUserData(inst);
    if (ud.problemas.length) {
      agregar({
        tipo: 'userdata',
        titulo: 'El User data de la instancia falla',
        detalle: `La instancia ${nombreRecurso(estado, inst.id)} arrancó con un User data que falla: ${ud.problemas.join(' ')} El User data solo corre en el primer arranque: corregirlo después no cambia una instancia que ya arrancó.`,
        donde: `EC2 → Instances → ${inst.id} → Actions → Monitor and troubleshoot → Get system log`,
        recursos: [inst.id],
        afectados: [inst.id]
      });
      continue;
    }
    // Una página que se abre directo por su IP pública (no detrás de un balanceador).
    if (!inst.ipPublica || registradas.has(inst.id) || !ud.corriendo.length) continue;
    const r = probarPagina(estado, `http://${inst.ipPublica}`);
    if (r.resultado === 'ok') continue;
    const fallo = lista(r.diagnostico).find((p) => !p.ok);
    if (!fallo) continue;
    const ids = [...new Set(String(fallo.detalle).match(IDS) ?? [])];
    const sgEntrada = /grupo de seguridad/i.test(fallo.paso);
    agregar({
      tipo: 'web-instancia',
      titulo: 'La página de la instancia no abre desde internet',
      detalle: `Al abrir http://${inst.ipPublica} (${nombreRecurso(estado, inst.id)}) el camino se corta en «${fallo.paso}»: ${fallo.detalle}`,
      donde: sgEntrada ? `EC2 → Security Groups → (el grupo de ${inst.id}) → Inbound rules` : /NACL/.test(fallo.paso) ? 'VPC → Network ACLs' : /Internet Gateway|ruta/i.test(fallo.paso) ? 'VPC → Route tables' : `EC2 → Instances → ${inst.id}`,
      recursos: sgEntrada ? conSentido(lista(inst.gruposSeguridad), 'entrada') : ids.length ? ids : [inst.id],
      afectados: [inst.id]
    });
  }
}

/* ==================================================================== juntar */

/** Las fallas de configuración que hoy cortan algún camino de la cuenta (las más importantes primero). */
export function buscarFallas(estado) {
  if (!estado || typeof estado !== 'object') return [];
  const porClave = new Map();
  const agregar = (f) => {
    const clave = `${f.tipo}|${[...f.recursos].sort().join(',')}`;
    const ya = porClave.get(clave);
    if (ya) ya.afectados = [...new Set([...ya.afectados, ...f.afectados])];
    else porClave.set(clave, { id: clave, ...f, recursos: [...new Set(f.recursos)], afectados: [...new Set(f.afectados)] });
  };
  for (const revisar of [destinosDeBalanceadores, entradaDeBalanceadores, gruposAutoScaling, instanciasSueltas]) {
    try {
      revisar(estado, agregar);
    } catch (e) {
      // Una revisión que truena no tumba a las demás (ni al asistente).
      if (typeof console !== 'undefined') console.error('[fallas]', revisar.name, e?.message ?? e);
    }
  }
  return [...porClave.values()].slice(0, MAX_FALLAS);
}

const DEL_CAMINO = new Set(['sg-salida', 'sg-entrada', 'nacl', 'servidor', 'chequeo', 'otra-vpc', 'camino']);

/** La falla que deja sin destinos sanos al grupo de destino `tgArn` (para la retro de las rúbricas), o null. */
export function causaDestinos(estado, tgArn) {
  if (!tgArn) return null;
  return buscarFallas(estado).find((f) => DEL_CAMINO.has(f.tipo) && f.afectados.includes(tgArn)) ?? null;
}
