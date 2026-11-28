// Lo que el diagrama de arquitectura cuenta además de las marcas (2026-11-27):
// dónde se corta el tráfico y qué configuró el alumno en cada pieza. Lo usan
// el modal del alumno (arquitectura-modal.js) y la pestaña «Arquitectura» del
// panel del docente (docente.js), para que los dos lo digan igual.
//
//   detallesDe(arq, cuenta)              → { id: texto corto } para svgArquitectura(…, { detalles })
//   htmlFallas(fallas, porPieza, op)     → el aviso «Aquí se corta el tráfico» con un botón por falla
//                                          (op.elegibles: Set de las piezas que se pueden elegir)
//   htmlFallasDePieza(fallas, ids, op)   → las fallas de la pieza elegida
//   htmlConfiguracion(cuenta, recursos)  → «Lo que configuraste»: la ficha de cada recurso
//
// Todo el texto va escapado: trae nombres que escribió el alumno.

import { recursosDe } from './arquitectura.js';
import { describirRecurso, resumenRecurso } from './consola/describir.js';

const ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ESCAPES[c]);
const sinSentido = (id) => String(id).replace(/:(entrada|salida)$/, '');

/** El detalle de cada pieza con lo que de verdad tiene la cuenta (solo de las que ya representan algo). */
export function detallesDe(arq, cuenta) {
  const salida = {};
  for (const [id, recursos] of Object.entries(recursosDe(arq, cuenta))) {
    const r = recursos.map(sinSentido).map((x) => resumenRecurso(cuenta, x)).find(Boolean);
    if (r) salida[id] = r;
  }
  return salida;
}

/**
 * La primera pieza del diagrama que toca cada falla: { idFalla: idPieza }.
 * Con `elegibles` (las que se pueden tocar: las que tienen `hecho`), solo esas:
 * una pieza decorativa en rojo no se puede elegir y el botón no haría nada.
 */
function piezaDeCadaFalla(porPieza, elegibles = null) {
  const salida = {};
  for (const [pieza, fallas] of Object.entries(porPieza ?? {})) {
    if (elegibles && !elegibles.has(pieza)) continue;
    for (const f of fallas) salida[f] ??= pieza;
  }
  return salida;
}

/** La primera oración de un texto (para el aviso breve del modal). */
function primeraOracion(texto) {
  const t = String(texto ?? '');
  const i = t.search(/\.\s+[A-ZÁÉÍÓÚÑ¿]/);
  return i > 30 ? t.slice(0, i + 1) : t;
}

/**
 * El aviso de arriba del diagrama. op.conDonde: mostrar en qué parte de la
 * consola se ve (no en un simulacro: ahí la falla ni siquiera lo trae).
 * op.breve: solo la primera oración de cada falla (el resto va en la ficha de
 * la pieza), para que el aviso no le quite el alto al diagrama.
 */
export function htmlFallas(fallas, porPieza, { conDonde = true, breve = false, elegibles = null } = {}) {
  const lista = (Array.isArray(fallas) ? fallas : []).map((f) => (breve ? { ...f, detalle: primeraOracion(f.detalle), donde: null } : f));
  if (!lista.length) return '';
  const pieza = piezaDeCadaFalla(porPieza, elegibles);
  return `<div class="arq-fallas" role="alert">
    <p class="arq-fallas__titulo"><svg class="icono" aria-hidden="true"><use href="#i-alerta"></use></svg><strong>${lista.length === 1 ? 'Aquí se corta el tráfico' : `Hay ${lista.length} lugares donde se corta el tráfico`}</strong></p>
    <ol class="arq-fallas__lista">${lista
      .map(
        (f) => `<li>
          <strong>${esc(f.titulo)}.</strong> ${esc(f.detalle)}
          ${conDonde && f.donde ? `<span class="arq-fallas__donde">Dónde se ve: <code>${esc(f.donde)}</code></span>` : ''}
          ${pieza[f.id] ? `<button type="button" class="boton boton--chico" data-ver-falla="${esc(pieza[f.id])}">${breve ? 'Ver el detalle y dónde está' : 'Ver en el diagrama'}</button>` : ''}
        </li>`
      )
      .join('')}</ol>
  </div>`;
}

/** Las fallas que tocan a la pieza elegida (ids de falla), para su ficha. */
export function htmlFallasDePieza(fallas, ids, { conDonde = true } = {}) {
  const suyas = (Array.isArray(fallas) ? fallas : []).filter((f) => (ids ?? []).includes(f.id));
  if (!suyas.length) return '';
  return `<div class="arq-falla-pieza">
    <p><strong>Aquí se corta el tráfico</strong></p>
    ${suyas.map((f) => `<p><strong>${esc(f.titulo)}.</strong> ${esc(f.detalle)}${conDonde && f.donde ? `<span class="arq-fallas__donde">Dónde se ve: <code>${esc(f.donde)}</code></span>` : ''}</p>`).join('')}
  </div>`;
}

/** «Lo que configuraste»: la ficha de cada recurso que representa la pieza. */
export function htmlConfiguracion(cuenta, recursos, { titulo = 'Lo que configuraste' } = {}) {
  const ids = [...new Set((recursos ?? []).map(sinSentido))];
  const fichas = ids.map((id) => describirRecurso(cuenta, id)).filter(Boolean);
  if (!fichas.length) return '';
  return `<section class="arq-config" aria-label="${esc(titulo)}">
    <h4>${esc(titulo)}</h4>
    ${fichas
      .map(
        (d) => `<div class="arq-config__ficha">
          <p class="arq-config__nombre"><span>${esc(d.tipo)}</span> <strong>${esc(d.nombre)}</strong>${d.nombre !== d.id && !String(d.id).startsWith('arn:') ? ` <code>${esc(d.id)}</code>` : ''}</p>
          <dl>${d.lineas.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
        </div>`
      )
      .join('')}
  </section>`;
}
