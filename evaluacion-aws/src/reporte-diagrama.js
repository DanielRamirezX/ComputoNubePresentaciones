// El diagrama de arquitectura de un alumno dentro del reporte de evidencia
// (8 de diciembre de 2026: el docente lo pidió para el examen final).
//
// Es el mismo dibujo de la pestaña «Arquitectura» del panel (SIMULADOR.md
// §6.6), pero como una hoja más del reporte: la cuenta que el alumno entregó,
// con la marca de la rúbrica en cada pieza (Listo / Le falta algo / Falta), lo
// que de verdad configuró en cada una y, en rojo, dónde se corta el tráfico.
//
//   tieneDiagrama(lab)                               → ¿ese laboratorio trae diagrama?
//   diagramaReporte({ lab, datos, cuenta, tareas })  → los datos del diagrama, o null
//   seccionDiagrama(diagrama, { alumno, fecha })     → la hoja del dibujo, para reporte.js
//   fallasDiagrama(diagrama)                         → «Dónde se corta el tráfico», en texto
//
// Nada de aquí toca el navegador: public/arquitectura.js dibuja el SVG como
// texto, igual en Node que en la página.

import { ESTADOS, estadosDe, fallasPorPieza, marcaFallaSvg, marcaSvg, piezasDe, resumenDe, svgArquitectura } from '../public/arquitectura.js';
import { detallesDe } from '../public/arquitectura-info.js';
import { buscarFallas } from '../public/consola/fallas.js';
import { LABS } from '../public/labs/index.js';

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

/** ¿El laboratorio tiene diagrama de arquitectura? */
export const tieneDiagrama = (lab) => typeof LABS.get(lab)?.arquitectura === 'function';

/**
 * Lo que el reporte necesita del diagrama de un alumno, o null si el
 * laboratorio no tiene diagrama, no hay cuenta o algo truena (el reporte nunca
 * se cae por un diagrama).
 *
 * `cuenta` es la cuenta de la consola (la entregada o la última copia) y
 * `tareas`, las de la rúbrica sobre esa cuenta ([{ id, checks: [{ id, ok }] }]);
 * sin `tareas`, las piezas que existen salen como «Hecho, sin revisar».
 * `extra` viaja tal cual (fuente: 'entrega' | 'copia', guardado: hora de la copia).
 */
export function diagramaReporte({ lab, datos, cuenta, tareas = null, ...extra }) {
  if (!tieneDiagrama(lab) || !cuenta || typeof cuenta !== 'object') return null;
  try {
    const arq = LABS.get(lab).arquitectura(datos ?? {});
    const estados = estadosDe(arq, cuenta, Array.isArray(tareas) ? { tareas } : null);
    const fallas = buscarFallas(cuenta);
    const porPieza = fallasPorPieza(arq, cuenta, fallas);
    return {
      ...extra,
      titulo: String(arq.titulo ?? ''),
      revisado: Array.isArray(tareas),
      resumen: resumenDe(arq, estados),
      piezas: piezasDe(arq).map((p) => ({ etiqueta: p.etiqueta, bono: p.bono, estado: estados[p.id] ?? 'falta', falla: Object.hasOwn(porPieza, p.id) })),
      fallas: fallas.map((f) => ({ titulo: String(f.titulo ?? ''), detalle: String(f.detalle ?? ''), donde: f.donde ? String(f.donde) : '' })),
      // escalaMinima 0: en la hoja impresa el dibujo se encoge al ancho del papel, sin desplazarse de lado.
      svg: svgArquitectura(arq, estados, { fallas: porPieza, detalles: detallesDe(arq, cuenta), escalaMinima: 0 })
    };
  } catch (e) {
    console.error('[reporte] no pude armar el diagrama de', lab, e?.message ?? e);
    return null;
  }
}

// En qué orden se cuentan los estados: primero lo que quedó bien.
const ORDEN = ['listo', 'pendiente', 'creado', 'falta'];

/** «3 de 10 piezas listas · 2 con algo por corregir · 5 sin hacer». */
export function resumenDiagrama(d) {
  const propias = d.piezas.filter((p) => !p.bono);
  const cuantas = (estado) => propias.filter((p) => p.estado === estado).length;
  return [
    `${cuantas('listo')} de ${propias.length} piezas listas`,
    cuantas('pendiente') ? `${cuantas('pendiente')} con algo por corregir` : '',
    cuantas('creado') ? `${cuantas('creado')} hechas, sin revisar` : '',
    cuantas('falta') ? `${cuantas('falta')} sin hacer` : ''
  ]
    .filter(Boolean)
    .join(' · ');
}

/**
 * «Dónde se corta el tráfico», en texto: va con las tareas del alumno (hojas
 * verticales), para que la hoja del dibujo quede solo con el dibujo.
 */
export function fallasDiagrama(d) {
  if (!d?.fallas?.length) return '';
  return `<div class="diagrama__fallas"><strong>${d.fallas.length === 1 ? 'Dónde se corta el tráfico' : `Los ${d.fallas.length} lugares donde se corta el tráfico`}</strong> <span class="sutil">(el simulador recorrió el camino en su cuenta; en su diagrama va marcado con ✘)</span>
    <ol>${d.fallas.map((f) => `<li><strong>${esc(f.titulo)}.</strong> ${esc(f.detalle)}${f.donde ? ` <span class="sutil">Se ve en: ${esc(f.donde)}</span>` : ''}</li>`).join('')}</ol></div>`;
}

/**
 * La hoja del diagrama de un alumno. Va después de su sección y, al imprimir,
 * en una hoja horizontal propia (el dibujo es ancho): por eso repite quién es
 * y lleva poco texto (lo que no quepa se va a otra hoja). `fecha` es el
 * formateador de horas del reporte.
 */
export function seccionDiagrama(d, { alumno, fecha }) {
  if (!d?.svg) return '';
  const usados = ORDEN.filter((e) => d.piezas.some((p) => p.estado === e));
  const leyenda = [
    ...usados.map((e) => `<span>${marcaSvg(e, 14)} ${esc(ESTADOS[e].nombre)}</span>`),
    d.fallas.length ? `<span>${marcaFallaSvg(14)} Aquí se corta el tráfico (se explica con sus tareas)</span>` : ''
  ].join('');
  const origen =
    d.fuente === 'copia'
      ? `<strong>No entregó.</strong> Es su última copia guardada${d.guardado ? ` (${esc(fecha(d.guardado))})` : ''}: ${
          d.revisado ? 'las marcas salen de pasar la rúbrica sobre esa copia y sirven de referencia, no son una calificación.' : 'solo se marca lo que ya existía en su cuenta, sin revisar.'
        }`
      : 'La cuenta tal como la entregó, con la marca de la rúbrica en cada pieza y lo que configuró en cada una.';
  const grupos = usados
    .map((e) => {
      const suyas = d.piezas.filter((p) => p.estado === e);
      return `<li>${marcaSvg(e, 13)} <strong>${esc(ESTADOS[e].nombre)} (${suyas.length}):</strong> ${suyas
        .map((p) => `${esc(p.etiqueta)}${p.bono ? ' <i>(bono)</i>' : ''}${p.falla ? ' <b class="diagrama__x">✘ se corta aquí</b>' : ''}`)
        .join(' · ')}</li>`;
    })
    .join('');
  return `<section class="diagrama">
    <h3>Diagrama de arquitectura · ${esc(alumno.nombre)} <span class="diagrama__quien">· matrícula <span class="mono">${esc(alumno.matricula || '—')}</span> · grupo ${esc(alumno.grupo)}</span></h3>
    <p class="sutil">${esc(d.titulo)}. ${origen}</p>
    <p class="diagrama__leyenda"><strong>${esc(resumenDiagrama(d))}</strong>${leyenda}</p>
    <div class="diagrama__lienzo">${d.svg}</div>
    <ul class="diagrama__estados">${grupos}</ul>
  </section>`;
}
