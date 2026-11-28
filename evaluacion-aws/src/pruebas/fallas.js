// Pruebas de «¿dónde se corta?» (public/consola/fallas.js), de lo configurado
// (public/consola/describir.js), del diagrama con fallas y del diagnóstico del
// asistente. Parten del caso real del 2026-11-27 (Práctica 1): el grupo de
// seguridad del balanceador sin reglas de salida. Los servidores nacían, el
// health check se vencía y Auto Scaling los reemplazaba sin fin; la retro y el
// asistente lo mandaban a revisar el grupo web, el User data y la IP pública.

import { estadosDe, fallasPorPieza, svgArquitectura } from '../../public/arquitectura.js';
import { detallesDe } from '../../public/arquitectura-info.js';
import { describirRecurso } from '../../public/consola/describir.js';
import { buscarFallas, causaDestinos } from '../../public/consola/fallas.js';
import { avanzar, editarReglasSg, reloj } from '../../public/consola/modelo.js';
import { datosAlumno } from '../../public/labs/comun.js';
import { LAB, datosLab } from '../../public/labs/practica-1.js';
import { diagnosticoPrivado, reglas } from '../asistente.js';
import * as rubrica from '../rubricas/practica-1.js';

export const titulo = '¿Dónde se corta? (fallas, lo configurado y el asistente)';

const TODO = [{ protocolo: '-1', desde: null, hasta: null, origen: '0.0.0.0/0' }];

export async function probar() {
  const fallas = [];
  const espera = (ok, msg) => ok || fallas.push(msg);
  const reloj0 = reloj.ahora;
  try {
    const d = datosAlumno({ nombre: 'Juan Prueba Fallas', matricula: '335000001' });
    const x = datosLab(d);
    const e = rubrica.solucion(d);
    // La solución deja el reloj del modelo unos minutos adelante: se sigue desde ahí.
    let t = Date.now() + 10 * 60_000;
    reloj.ahora = () => t;
    const pasa = (ms) => {
      const fin = t + ms;
      while (t < fin) avanzar(e, (t = Math.min(fin, t + 2000)));
    };

    espera(buscarFallas(e).length === 0, 'la solución ya trae fallas');
    const sgAlb = e.gruposSeguridad.find((g) => g.nombre === x.sgAlb);
    const sgWeb = e.gruposSeguridad.find((g) => g.nombre === x.sgWeb);
    const tg = e.elb.gruposDestino[0];

    // ---- El caso real: el grupo del balanceador sin reglas de salida.
    editarReglasSg(e, sgAlb.id, 'salida', []);
    pasa(3 * 60_000);
    const fs = buscarFallas(e);
    const f = fs[0];
    espera(fs.length === 1 && f?.tipo === 'sg-salida', `sin salida en el ALB se esperaba una falla sg-salida, salió: ${fs.map((y) => y.tipo).join(', ') || 'ninguna'}`);
    espera(f?.recursos.includes(sgAlb.id) && f?.recursos.includes(`${sgAlb.id}:salida`), 'la falla no señala el grupo del balanceador y su salida');
    espera(f && f.detalle.includes(x.sgAlb) && /ninguna regla de salida/.test(f.detalle), 'el detalle no nombra el grupo ni dice que no tiene reglas de salida');
    espera(f && /Outbound rules/.test(f.donde), 'el «donde» no lleva a Outbound rules');
    espera(f && !/[→]|\bclic|pestaña|botón|menú/i.test(f.detalle), 'el detalle trae una receta (no podría verse en un simulacro)');
    espera(causaDestinos(e, tg.arn)?.id === f?.id, 'causaDestinos no da la falla del grupo de destino');

    // La retro de la rúbrica ya dice la causa, no «revisa el grupo web y el User data».
    const r = rubrica.revisar(JSON.parse(JSON.stringify(e)), d);
    const checks = r.tareas.flatMap((tt) => tt.checks);
    // (La de «instancias» depende del momento: un reemplazo en su gracia cuenta como en servicio.)
    const pagina = checks.find((c) => c.id === 'pagina');
    espera(pagina && !pagina.ok && pagina.retro.includes(x.sgAlb) && /regla de salida/.test(pagina.retro), `la retro de «pagina» no dice la causa: ${pagina?.retro}`);

    // Lo configurado.
    const ficha = describirRecurso(e, `${sgAlb.id}:salida`);
    espera(ficha?.lineas.some(([k, v]) => k === 'Reglas de salida' && /ninguna/.test(v)), 'la ficha del grupo no dice que no tiene reglas de salida');

    // El diagrama: el balanceador y la flecha balanceador → servidores en rojo; la entrada de internet, no.
    const arq = LAB.arquitectura(d);
    const porPieza = fallasPorPieza(arq, e, fs);
    espera(porPieza.alb && porPieza['tg>asg'], `el diagrama no resalta el balanceador y su flecha a los servidores: ${Object.keys(porPieza).join(', ')}`);
    espera(!porPieza['clientes>igw'], 'el diagrama resalta la entrada desde internet, que está bien');
    const svg = svgArquitectura(arq, estadosDe(arq, e), { fallas: porPieza, detalles: detallesDe(arq, e) });
    espera((svg.match(/data-falla="1"/g) ?? []).length >= 2 && /aquí se corta el tráfico/.test(svg), 'el SVG no marca las piezas con la falla');
    espera(/0 de \d+ sanos/.test(svg), 'con lo configurado, el grupo de destino no dice que no tiene destinos sanos');

    // El asistente recibe la falla, con la parte de la consola fuera de un simulacro y sin ella en un simulacro.
    const diag = diagnosticoPrivado({ resultado: r, bitacora: [], tipo: 'practica', fallas: fs });
    espera(/<fallas_detectadas>/.test(diag) && diag.includes(x.sgAlb) && /Outbound rules/.test(diag), 'el diagnóstico del asistente no trae la falla con dónde se ve');
    espera(!/Outbound rules/.test(diagnosticoPrivado({ resultado: r, bitacora: [], tipo: 'simulacro', fallas: fs })), 'en un simulacro el diagnóstico dice en qué parte de la consola está');
    espera(/Sé explícito sobre DÓNDE/.test(reglas('practica')) && /IP pública ni NAT/.test(reglas('practica')), 'las reglas del asistente no le piden ser explícito ni le advierten de la IP pública');
    espera(/ubícalo sin rodeos/.test(reglas('simulacro')) && !/Outbound rules/.test(reglas('simulacro')), 'las reglas del guía del simulacro no ubican la pieza (o dan la consola)');

    // ---- Arreglado: sin fallas y los servidores se quedan.
    editarReglasSg(e, sgAlb.id, 'salida', TODO);
    pasa(2 * 60_000);
    espera(buscarFallas(e).length === 0, 'con la salida restaurada siguen saliendo fallas');

    // ---- Otra: los servidores no dejan entrar al balanceador.
    editarReglasSg(e, sgWeb.id, 'entrada', []);
    const fs2 = buscarFallas(e);
    espera(fs2.some((y) => y.tipo === 'sg-entrada' && y.recursos.includes(`${sgWeb.id}:entrada`)), 'sin la entrada del grupo web no se detecta sg-entrada');
    const pp2 = fallasPorPieza(arq, e, fs2);
    espera(pp2['tg>asg'] && !pp2.alb, 'sin la entrada del grupo web se debía resaltar la flecha a los servidores y no el balanceador');

    // ---- Cuentas viejas o vacías no truenan.
    espera(Array.isArray(buscarFallas({ version: 1 })) && buscarFallas(null).length === 0, 'buscarFallas truena con una cuenta vieja');
    espera(describirRecurso({}, 'sg-123') === null && describirRecurso(null, 'x') === null, 'describirRecurso truena con una cuenta vieja');
  } catch (x) {
    fallas.push(`tronó: ${x.stack ?? x}`);
  } finally {
    reloj.ahora = reloj0;
  }
  return fallas;
}
