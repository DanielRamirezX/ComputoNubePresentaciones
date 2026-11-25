// Lo que el panel necesita para el cierre de la clase: cómo le fue al grupo,
// qué preguntas se fallaron más (y con qué opción se confundieron) y qué
// puntos del laboratorio casi nadie cumplió. Mismo umbral y mismos rangos que
// la Ruta AWS: debajo de 60 % se pinta en rojo.

import { datosAlumno } from '../public/labs/comun.js';

export const APROBATORIO = 60;

const RANGOS = [
  { etiqueta: '0 a 39', min: 0, max: 39.999 },
  { etiqueta: '40 a 59', min: 40, max: 59.999 },
  { etiqueta: '60 a 69', min: 60, max: 69.999 },
  { etiqueta: '70 a 84', min: 70, max: 84.999 },
  { etiqueta: '85 a 100', min: 85, max: 100 }
];

export const pct = (parte, total) => (total === 0 ? 0 : Math.round((parte / total) * 1000) / 10);

export function mediana(valores) {
  if (valores.length === 0) return 0;
  const v = [...valores].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
}

/** Promedio, mediana, extremos y reparto de una lista de porcentajes. */
export function resumen(porcentajes) {
  const n = porcentajes.length;
  const redondo = (x) => Math.round(x * 10) / 10;
  return {
    entregadas: n,
    promedio: n ? redondo(porcentajes.reduce((a, b) => a + b, 0) / n) : 0,
    mediana: redondo(mediana(porcentajes)),
    minimo: n ? Math.min(...porcentajes) : 0,
    maximo: n ? Math.max(...porcentajes) : 0,
    aprobados: porcentajes.filter((c) => c >= APROBATORIO).length,
    aprobatorio: APROBATORIO,
    distribucion: RANGOS.map((r) => ({ etiqueta: r.etiqueta, alumnos: porcentajes.filter((c) => c >= r.min && c <= r.max).length }))
  };
}

const textoOpcion = (o) => (typeof o === 'string' ? o : o?.texto ?? '');

/**
 * La parte teórica: por pregunta, cuántos eligieron cada opción. El distractor
 * más elegido dice qué confusión repasar.
 */
export function resumirTeoria(entregas, banco) {
  const { PREGUNTAS, TEMAS = [], CASOS = [] } = banco;
  const n = entregas.length;

  const preguntas = PREGUNTAS.map((p) => {
    const elegidas = p.opciones.map(() => 0);
    let sinContestar = 0;
    for (const e of entregas) {
      const i = e.respuestas?.[p.id];
      if (Number.isInteger(i) && i >= 0 && i < p.opciones.length) elegidas[i] += 1;
      else sinContestar += 1;
    }
    const masVeces = Math.max(0, ...elegidas);
    const indice = masVeces ? elegidas.indexOf(masVeces) : null;
    return {
      id: p.id,
      caso: p.caso,
      tema: p.tema,
      texto: p.texto,
      opciones: p.opciones.map(textoOpcion),
      correcta: p.correcta,
      retroCorrecta: p.opciones[p.correcta]?.retro ?? '',
      elegidas,
      sinContestar,
      porcentaje: pct(elegidas[p.correcta] ?? 0, n),
      masElegida: indice === null ? null : { indice, veces: masVeces, esCorrecta: indice === p.correcta }
    };
  });

  const agrupar = (clave, valores) =>
    valores.map((v) => {
      const del = preguntas.filter((p) => p[clave] === (v.id ?? v));
      const aciertos = del.reduce((s, p) => s + (p.elegidas[p.correcta] ?? 0), 0);
      return { ...(typeof v === 'string' ? { tema: v } : { id: v.id, titulo: v.titulo, empresa: v.empresa }), preguntas: del.length, porcentaje: pct(aciertos, del.length * n) };
    });

  return {
    ...resumen(entregas.map((e) => pct(e.aciertos, e.total))),
    porTema: agrupar('tema', TEMAS).sort((a, b) => a.porcentaje - b.porcentaje),
    porCaso: agrupar('caso', CASOS),
    preguntas: preguntas.sort((a, b) => a.porcentaje - b.porcentaje)
  };
}

const escaparRegex = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * El texto de un punto de la rúbrica sin lo que es de un solo alumno: su
 * sufijo, su IP, su número de cuenta y su red (10.N.x.x) se cambian por un
 * rótulo común. Sin esto, el panel mostraría los nombres del primer alumno
 * que entregó («plantilla-web-a01799321») como si fueran el criterio de todos.
 */
export function textoComun(texto, entrega) {
  let t = String(texto ?? '');
  const d = datosAlumno(entrega?.identidad ?? { nombre: entrega?.nombre ?? '', matricula: entrega?.matricula ?? '' });
  const cambiar = (valor, rotulo, bordes = false) => {
    if (!valor) return;
    const v = escaparRegex(String(valor));
    t = t.replace(new RegExp(bordes ? `(?<![a-z0-9])${v}(?![a-z0-9])` : v, 'gi'), rotulo);
  };
  cambiar(d.cuentaId, '‹tu cuenta›');
  cambiar(d.ipCasa, '‹tu IP›');
  cambiar(`10.${d.octeto}.`, '10.‹N›.');
  cambiar(d.sufijo, '‹tu sufijo›', true);
  return t;
}

/**
 * Un solo texto para todo el grupo a partir del de cada alumno (ya sin sus
 * datos propios). Si aún difieren en palabras sueltas (los días de respaldo o
 * el monto que le tocó a cada quien), esas palabras quedan como «‹varía›»; si
 * difieren en la forma, gana el más repetido.
 */
export function textoDelGrupo(textos) {
  const distintos = [...new Set(textos)];
  if (distintos.length <= 1) return distintos[0] ?? '';
  const partidos = distintos.map((t) => t.split(' '));
  if (partidos.every((p) => p.length === partidos[0].length)) {
    return partidos[0].map((palabra, i) => (partidos.every((p) => p[i] === palabra) ? palabra : '‹varía›')).join(' ');
  }
  const veces = new Map();
  for (const t of textos) veces.set(t, (veces.get(t) ?? 0) + 1);
  return [...veces.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * El comparativo de los simulacros del examen final (SIMULADOR.md §6.7), para
 * promediarlos. `evaluaciones` son [{ id, minutos }] en orden; `alumnos`,
 * [{ entregas: { [evId]: null | { porcentaje, minutos } }, promedio }] (el
 * promedio es null si le falta alguno). Devuelve, por simulacro, cuántos
 * entregaron, promedio, mediana, aprobados, la mediana de minutos y cuántos
 * terminaron en tiempo; y entre quienes entregaron todos: cuántos son, su
 * promedio combinado y la diferencia entre el último simulacro y el primero.
 */
export function resumirSimulacros(evaluaciones, alumnos) {
  const redondo = (x) => Math.round(x * 10) / 10;
  const promedioDe = (v) => (v.length ? redondo(v.reduce((a, b) => a + b, 0) / v.length) : null);
  const porEvaluacion = {};
  for (const ev of evaluaciones) {
    const entregas = alumnos.map((a) => a.entregas?.[ev.id]).filter(Boolean);
    const { entregadas, promedio, mediana: med, aprobados } = resumen(entregas.map((e) => e.porcentaje));
    const minutos = entregas.map((e) => e.minutos).filter((m) => typeof m === 'number' && Number.isFinite(m));
    porEvaluacion[ev.id] = {
      entregadas,
      promedio,
      mediana: med,
      aprobados,
      minutosMediana: minutos.length ? redondo(mediana(minutos)) : null,
      enTiempo: Number(ev.minutos) > 0 ? minutos.filter((m) => m <= ev.minutos).length : 0
    };
  }
  const conTodos = alumnos.filter((a) => typeof a.promedio === 'number');
  const primero = evaluaciones[0];
  const ultimo = evaluaciones.at(-1);
  const delSimulacro = (ev) => promedioDe(conTodos.map((a) => a.entregas[ev.id].porcentaje));
  return {
    porEvaluacion,
    conTodos: conTodos.length,
    promedioCombinado: promedioDe(conTodos.map((a) => a.promedio)),
    diferencia: conTodos.length && evaluaciones.length > 1 ? redondo(delSimulacro(ultimo) - delSimulacro(primero)) : null
  };
}

/**
 * La parte práctica: promedio por tarea y, por cada punto de la rúbrica, qué
 * porcentaje del grupo lo cumplió (de lo menos cumplido a lo más).
 */
export function resumirPractica(entregas) {
  const tareas = new Map();
  const checks = new Map();
  for (const e of entregas) {
    for (const t of e.tareas ?? []) {
      const tarea = tareas.get(t.id) ?? { id: t.id, titulo: t.titulo, puntos: t.puntos, ...(t.bono ? { bono: true } : {}), suma: 0, completas: 0, n: 0 };
      tarea.suma += t.obtenidos;
      tarea.n += 1;
      if (t.obtenidos >= t.puntos) tarea.completas += 1;
      tareas.set(t.id, tarea);
      for (const c of t.checks ?? []) {
        const k = `${t.id}/${c.id}`;
        const check = checks.get(k) ?? { tarea: t.id, tareaTitulo: t.titulo, ...(t.bono ? { bono: true } : {}), id: c.id, textos: [], puntos: c.puntos, cumplidos: 0, n: 0 };
        check.textos.push(textoComun(c.texto, e));
        check.n += 1;
        if (c.ok) check.cumplidos += 1;
        checks.set(k, check);
      }
    }
  }
  return {
    ...resumen(entregas.map((e) => pct(e.obtenidos, e.total))),
    tareas: [...tareas.values()].map(({ suma, n, ...t }) => ({
      ...t,
      promedio: n ? Math.round((suma / n) * 10) / 10 : 0,
      porcentaje: pct(suma, t.puntos * n)
    })),
    checks: [...checks.values()]
      .map(({ textos, ...c }) => ({ ...c, texto: textoDelGrupo(textos), porcentaje: pct(c.cumplidos, c.n) }))
      .sort((a, b) => a.porcentaje - b.porcentaje)
  };
}
