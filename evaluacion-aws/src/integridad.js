// Avisos de posible copia (8 de diciembre de 2026).
//
// Cada alumno tiene datos propios para el laboratorio (public/labs/comun.js):
// un sufijo que sale de su matrícula, la IP «de su casa» y un número de
// cuenta. Si en la cuenta de un alumno aparece el sufijo, la matrícula, la IP
// o el número de cuenta de OTRO alumno, lo más probable es que copió de su
// pantalla o de su archivo. No es una prueba: es un aviso para que el docente
// revise las dos cuentas (en el panel, «Ver» → «Avisos»).
//
// Aquí también se resumen las salidas de la pestaña que anota el almacén
// (src/almacen.js, anotarSalida).

import { datosDe } from './calificar.js';

const normal = (t) =>
  String(t ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
const soloLetrasYDigitos = (t) => normal(t).replace(/[^a-z0-9]/g, '');

// Un dato corto se repite por casualidad (un puerto, un monto, un año): solo
// cuentan los de 6 caracteres o más y, si son puros dígitos, los de 7 o más.
const sirve = (t) => t.length >= 6 && (!/^\d+$/.test(t) || t.length >= 7);
const IP = /\b\d{1,3}(?:\.\d{1,3}){3}\b/g;
const MAX_LUGARES = 4;
const MAX_AVISOS = 12;

/** Los datos que delatan la cuenta de un alumno: { dato: qué es }. */
function datosQueDelatan(identidad) {
  const d = datosDe(identidad);
  const datos = new Map();
  if (sirve(d.sufijo)) datos.set(d.sufijo, 'el sufijo');
  const matricula = soloLetrasYDigitos(identidad?.matricula);
  if (matricula !== d.sufijo && sirve(matricula)) datos.set(matricula, 'la matrícula');
  datos.set(`ip:${d.ipCasa}`, 'la IP de casa');
  datos.set(d.cuentaId, 'el número de cuenta');
  return datos;
}

/**
 * El índice para buscar rápido: dato → [{ llave, nombre, matricula, grupo, que }].
 * `alumnos` son los del almacén (con nombre y matrícula); `llaveDe` dice quién
 * es quién aunque haya entrado desde dos equipos.
 */
export function indiceDeDatos(alumnos, llaveDe) {
  const indice = new Map();
  for (const a of alumnos) {
    let datos;
    try {
      datos = datosQueDelatan(a);
    } catch {
      continue;
    }
    const quien = { llave: llaveDe(a), nombre: a.nombre, matricula: a.matricula ?? '', grupo: a.grupo ?? '' };
    for (const [dato, que] of datos) {
      const lista = indice.get(dato) ?? [];
      if (!lista.some((x) => x.llave === quien.llave)) lista.push({ ...quien, que });
      indice.set(dato, lista);
    }
  }
  return indice;
}

/** Un pedazo legible del texto donde apareció el dato. */
function recorte(texto, valor) {
  if (texto.length <= 110) return texto;
  const i = Math.max(0, texto.toLowerCase().indexOf(valor) - 40);
  return `${i > 0 ? '…' : ''}${texto.slice(i, i + 110)}${i + 110 < texto.length ? '…' : ''}`;
}

/**
 * Dónde aparecen en `cuenta` los datos de otros alumnos.
 * `propio`: { llave, identidades: [{ nombre, matricula }] } del dueño de la
 * cuenta (sus propios datos nunca cuentan, entre con la identidad que entre).
 * Devuelve [{ nombre, matricula, grupo, que, valor, veces, lugares: [{ ruta, texto }] }],
 * lo más repetido primero.
 */
export function datosDeOtros(cuenta, indice, propio) {
  if (!cuenta || typeof cuenta !== 'object' || !indice?.size) return [];
  const mios = new Set();
  for (const identidad of propio.identidades ?? []) {
    try {
      for (const dato of datosQueDelatan(identidad).keys()) mios.add(dato);
    } catch {
      /* una identidad rara no tumba la revisión */
    }
  }
  const halladas = new Map();
  const revisar = (valor, ruta) => {
    const texto = String(valor);
    const datos = normal(texto).split(/[^a-z0-9]+/).filter(sirve);
    for (const ip of texto.match(IP) ?? []) datos.push(`ip:${ip}`);
    for (const dato of datos) {
      if (mios.has(dato)) continue;
      for (const otro of indice.get(dato) ?? []) {
        if (otro.llave === propio.llave) continue;
        const k = `${otro.llave}|${dato}`;
        let h = halladas.get(k);
        if (!h) {
          h = { nombre: otro.nombre, matricula: otro.matricula, grupo: otro.grupo, que: otro.que, valor: dato.replace(/^ip:/, ''), veces: 0, lugares: [] };
          halladas.set(k, h);
        }
        h.veces++;
        if (h.lugares.length < MAX_LUGARES) h.lugares.push({ ruta, texto: recorte(texto, h.valor) });
      }
    }
  };
  const recorrer = (v, ruta, nivel) => {
    if (nivel > 40) return;
    if (typeof v === 'string' || typeof v === 'number') return revisar(v, ruta || '(cuenta)');
    if (Array.isArray(v)) return v.forEach((x, i) => recorrer(x, `${ruta}[${i}]`, nivel + 1));
    if (!v || typeof v !== 'object') return;
    for (const [k, x] of Object.entries(v)) {
      const aqui = ruta ? `${ruta}.${k}` : k;
      revisar(k, `${aqui} (nombre del campo)`);
      recorrer(x, aqui, nivel + 1);
    }
  };
  recorrer(cuenta, '', 0);
  return [...halladas.values()].sort((a, b) => b.veces - a.veces).slice(0, MAX_AVISOS);
}

/** Cuántas veces salió de la pestaña y cuánto tiempo estuvo fuera (sin contar una salida que sigue abierta). */
export function resumenSalidas(lista) {
  const salidas = Array.isArray(lista) ? lista : [];
  const ms = salidas.reduce((s, x) => s + (x?.volvio && Number.isFinite(x.ms) ? x.ms : 0), 0);
  return {
    veces: salidas.length,
    ms,
    minutos: Math.round(ms / 6000) / 10,
    mayorMs: salidas.reduce((m, x) => Math.max(m, Number.isFinite(x?.ms) ? x.ms : 0), 0),
    abierta: salidas.some((x) => x && !x.volvio)
  };
}
