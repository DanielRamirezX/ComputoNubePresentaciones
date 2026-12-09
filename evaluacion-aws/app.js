import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

import { buscarFallas } from './public/consola/fallas.js';
import { LABS } from './public/labs/index.js';
import { almacen, llave as llaveAlumno } from './src/almacen.js';
import { MAX_CARACTERES, MAX_PREGUNTAS, hayLlave, responder } from './src/asistente.js';
import { calificarCuenta, conComo, conRepaso, datosDe, hayRubrica } from './src/calificar.js';
import { repasosDe } from './src/repaso.js';
import { reporteHtml } from './src/reporte.js';
import { diagramaReporte, tieneDiagrama } from './src/reporte-diagrama.js';
import { EVALUACIONES, RETROS, TIPOS, combinada, evaluacionDe, sinGuia, tieneParte, tipoDe } from './src/evaluaciones.js';
import { pct, resumen, resumirPractica, resumirSimulacros, resumirTeoria } from './src/estadisticas.js';
import { crearFirmador } from './src/firma.js';
import { datosDeOtros, indiceDeDatos, resumenSalidas } from './src/integridad.js';
import { crearEnrutador, enviarDescarga, enviarJson, fallo, leerJson, servirArchivos } from './src/servidor.js';
import { TEORIA } from './src/teoria/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const PUERTO = Number(process.env.PORT || 3000);
const MATERIA = process.env.MATERIA || 'Cómputo en la Nube';
// La misma variable que usan el examen diagnóstico y la Ruta AWS: una sola clave para todo.
const CLAVE = process.env.CLAVE_DOCENTE || 'cambiame';
const CLAVE_POR_DEFECTO = !process.env.CLAVE_DOCENTE;
const ZONA_HORARIA = process.env.ZONA_HORARIA || 'America/Mexico_City';

// Un alumno cuenta como "activo" si su navegador dio señales hace poco (el
// latido de la página es cada 10 s).
const VENTANA_ACTIVO_MS = 2 * 60 * 1000;

// La cuenta de la consola simulada viaja completa en cada copia. 512 KB es
// mucho más de lo que ocupa un laboratorio de una hora; el tope evita que
// alguien mande megas a propósito.
const LIMITE_CUENTA = 512 * 1024;
const LIMITE_CUERPO_CUENTA = LIMITE_CUENTA + 16 * 1024;
const LIMITE_RESTAURAR = 256 * 1024;
// Las salidas de la pestaña que viajan en una entrega (y en su comprobante).
const MAX_SALIDAS_ENTREGA = 100;
// Los minutos que el docente puede agregar al reloj en vivo.
const MAX_MINUTOS_EXTRA = 120;

const textoOpcion = (o) => (typeof o === 'string' ? o : String(o?.texto ?? ''));
const retroOpcion = (o) => (typeof o === 'string' ? '' : String(o?.retro ?? ''));
const calificacion10 = (porcentaje) => Math.round(porcentaje) / 10;
const minutosDesde = (iso, ahora) => (iso ? Math.max(0, Math.floor((ahora - new Date(iso)) / 60000)) : null);

// El folio es el principio del id de la entrega: corto para dictarlo, único
// para buscarlo en el panel.
const folioDe = (id) => {
  const hex = id.replace(/-/g, '').slice(0, 8).toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4)}`;
};

/**
 * Construye el manejador del módulo sin ponerlo a escuchar.
 *
 * Así sirve de dos maneras sin duplicar código:
 *   - solo:     `node server.js`
 *   - montado:  la plataforma hace `app.use('/m/evaluacion', crearApp())`
 *
 * Por eso todo lo del navegador (public/) usa rutas relativas.
 */
export function crearApp() {
  const app = crearEnrutador();
  const estaticos = servirArchivos(path.join(__dirname, 'public'), {
    '/': '/index.html',
    '/docente': '/docente.html'
  });
  const firmador = crearFirmador(CLAVE);

  // Última señal de cada navegador. Vive en memoria: se vacía al reiniciar y ya.
  const vistos = new Map();

  const limpio = (v, max = 80) => String(v ?? '').trim().slice(0, max);
  const renglon = (v, max) => limpio(v, max).replace(/\s+/g, ' ');
  const grupoDe = (v) => renglon(v, 30).toUpperCase() || 'SIN GRUPO';
  const idValido = (v) => typeof v === 'string' && /^[a-f0-9]{16,40}$/.test(v);

  /** El alumno que manda el navegador, validado y dado de alta si hace falta. */
  function alumnoDe(cuerpo) {
    const a = cuerpo?.alumno ?? {};
    if (!idValido(a.id)) throw fallo(400, 'Tu registro está incompleto. Recarga la página.');
    const nombre = renglon(a.nombre, 80);
    if (nombre.length < 3) throw fallo(400, 'Escribe tu nombre completo');
    vistos.set(a.id, Date.now());
    return almacen.registrar({ id: a.id, nombre, matricula: renglon(a.matricula, 30), grupo: grupoDe(a.grupo) });
  }

  function evaluacionPedida(valor) {
    const ev = evaluacionDe(valor);
    if (!ev) throw fallo(400, 'Esa evaluación no existe');
    return ev;
  }

  function exigirParte(ev, parte) {
    if (!tieneParte(ev, parte)) {
      throw fallo(404, parte === 'teoria' ? `${ev.titulo} no tiene parte teórica` : `${ev.titulo} no tiene parte práctica`);
    }
  }

  const bancoDe = (ev) => (ev.teoria ? TEORIA.get(ev.teoria) ?? null : null);
  const disponible = (ev, parte) => (parte === 'teoria' ? Boolean(bancoDe(ev)) : hayRubrica(ev.lab));
  // Los minutos que verá el alumno: los del banco y los del laboratorio; si
  // todavía no existen, el tope de su tipo (SIMULADOR.md §6).
  const minutosTeoria = (ev) => (ev.teoria ? Number(bancoDe(ev)?.MINUTOS) || TIPOS[tipoDe(ev)].minutosTeoria || 45 : null);
  const minutosPractica = (ev) => (ev.lab ? Number(LABS.get(ev.lab)?.minutos) || TIPOS[tipoDe(ev)].minutos : null);

  /** La cuenta de la consola que manda el navegador: un objeto y no más grande de la cuenta. */
  function cuentaDe(cuerpo) {
    const cuenta = cuerpo?.estado;
    if (!cuenta || typeof cuenta !== 'object' || Array.isArray(cuenta)) {
      throw fallo(400, 'No llegó el estado de tu cuenta. Recarga la página: tu avance sigue guardado en este equipo.');
    }
    if (JSON.stringify(cuenta).length > LIMITE_CUENTA) throw fallo(413, 'Tu cuenta pesa demasiado para guardarse');
    return cuenta;
  }
  const revDe = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);

  /** Califica la cuenta; si la rúbrica truena con un estado raro, es un 400 y no un 500. */
  function calificar(ev, cuenta, identidad) {
    try {
      return calificarCuenta(ev.lab, cuenta, identidad);
    } catch (e) {
      console.error(`No pude calificar el laboratorio ${ev.lab}:`, e);
      throw fallo(400, 'No pude revisar tu cuenta. Avísale a tu docente: tu avance sigue guardado en este equipo.');
    }
  }

  // ------------------------------------------- avisos de posible copia

  // Los datos del laboratorio de todos los alumnos, para buscarlos en cada
  // cuenta (src/integridad.js). Se rehace cada 15 s: así entra quien llega tarde.
  let indice = { hora: 0, mapa: new Map() };
  function indiceAlumnos() {
    if (Date.now() - indice.hora > 15000) indice = { hora: Date.now(), mapa: indiceDeDatos(almacen.alumnos(null), llaveAlumno) };
    return indice.mapa;
  }

  // Revisar una cuenta entera cuesta y el panel pide la tabla cada 5 s: lo
  // revisado se guarda y se rehace si la cuenta cambió y ya pasaron 30 s (o
  // si el docente abre el detalle del alumno, que pide `forzar`).
  const revisadas = new Map();

  /**
   * Los datos de otros alumnos que aparecen en la cuenta de `a` en esa
   * evaluación: la entregada o, si no ha entregado, su última copia. Si la
   * entrega se repuso desde el comprobante (sin la cuenta), lo que se halló
   * al entregar.
   */
  function datosDeOtrosDe(ev, a, { forzar = false } = {}) {
    if (!tieneParte(ev, 'practica')) return [];
    const entrega = almacen.entregaDe(a, ev.id, 'practica');
    if (entrega && !entrega.estado) return Array.isArray(entrega.datosDeOtros) ? entrega.datosDeOtros : [];
    const copia = entrega ? null : almacen.copiaDe(a, ev.id);
    const cuenta = entrega?.estado ?? copia?.estado;
    if (!cuenta) return [];
    const clave = entrega ? `e:${entrega.id}` : `c:${copia.hora}`;
    const k = `${ev.id}:${a.id}`;
    const previa = revisadas.get(k);
    const mapa = indiceAlumnos();
    if (!forzar && previa && ((previa.clave === clave && previa.hora >= indice.hora) || Date.now() - previa.hora < 30000)) return previa.valor;
    const identidad = entrega?.identidad ?? copia?.identidad ?? almacen.inicio(a, ev.id, 'practica')?.identidad;
    let valor = [];
    try {
      valor = datosDeOtros(cuenta, mapa, { llave: llaveAlumno(a), identidades: [identidad, { nombre: a.nombre, matricula: a.matricula }].filter(Boolean) });
    } catch (e) {
      console.error('No pude buscar datos de otros alumnos en una cuenta:', e.message);
    }
    revisadas.set(k, { clave, hora: Date.now(), valor });
    return valor;
  }

  /** Las salidas de la pestaña: las del servidor o, si se borró el disco, las que trae la entrega. */
  const salidasDe = (a, ev, parte, entrega) => {
    const vivas = almacen.salidasDe(a, ev.id, parte);
    return vivas.length ? vivas : Array.isArray(entrega?.salidas) ? entrega.salidas : [];
  };

  // ------------------------------------------------------------ la teórica

  /** Casos y preguntas sin `correcta` ni `retro`: se arma aquí, campo por campo. */
  function teoriaPublica(banco) {
    const caso = banco.CASO;
    return {
      minutos: Number(banco.MINUTOS) || 45,
      temas: banco.TEMAS ?? [],
      presentacion: typeof caso === 'string' ? caso : String(caso?.historia ?? caso?.html ?? ''),
      casos: (banco.CASOS ?? []).map((c) => ({ id: c.id, empresa: c.empresa ?? '', titulo: c.titulo ?? '', historia: c.historia ?? '' })),
      preguntas: banco.PREGUNTAS.map((p) => ({
        id: p.id,
        caso: p.caso,
        tema: p.tema,
        sesion: p.sesion,
        texto: p.texto,
        opciones: p.opciones.map(textoOpcion)
      }))
    };
  }

  function respuestasValidas(datos, { PREGUNTAS }) {
    const limpias = {};
    for (const p of PREGUNTAS) {
      const i = datos?.[p.id];
      if (Number.isInteger(i) && i >= 0 && i < p.opciones.length) limpias[p.id] = i;
    }
    return limpias;
  }

  function calificarTeoria(banco, respuestas) {
    if (typeof banco.calificar === 'function') {
      const { aciertos, total } = banco.calificar(respuestas);
      if (Number.isFinite(aciertos) && Number.isFinite(total)) return { aciertos, total };
    }
    return { aciertos: banco.PREGUNTAS.filter((p) => respuestas[p.id] === p.correcta).length, total: banco.PREGUNTAS.length };
  }

  /**
   * Lo que ve el alumno de su teórica. Se calcula cada vez que lo pide (no se
   * congela al entregar): si el docente cambia a retroalimentación completa,
   * el alumno que regresa ya la ve.
   */
  function resultadoTeoria(ev, e, retro) {
    const porcentaje = pct(e.aciertos, e.total);
    const base = {
      parte: 'teoria',
      evaluacion: ev.id,
      folio: e.folio,
      inicio: e.inicio,
      fin: e.fin,
      nombre: e.nombre,
      matricula: e.matricula,
      grupo: e.grupo,
      aciertos: e.aciertos,
      total: e.total,
      porcentaje,
      calificacion: calificacion10(porcentaje),
      retro
    };
    const banco = bancoDe(ev);
    if (!banco) return base;

    const acerto = (p) => e.respuestas?.[p.id] === p.correcta;
    const conteo = (filtro) => {
      const del = banco.PREGUNTAS.filter(filtro);
      return { aciertos: del.filter(acerto).length, total: del.length };
    };
    base.porTema = (banco.TEMAS ?? []).map((tema) => ({ tema, ...conteo((p) => p.tema === tema) })).filter((t) => t.total);
    base.porCaso = (banco.CASOS ?? []).map((c) => ({ id: c.id, titulo: c.titulo, empresa: c.empresa, ...conteo((p) => p.caso === c.id) }));

    if (retro === 'completa') {
      base.detalle = banco.PREGUNTAS.map((p) => {
        const i = e.respuestas?.[p.id];
        const elegida = Number.isInteger(i) && p.opciones[i] ? { indice: i, texto: textoOpcion(p.opciones[i]), retro: retroOpcion(p.opciones[i]) } : null;
        return {
          id: p.id,
          caso: p.caso,
          tema: p.tema,
          texto: p.texto,
          acerto: acerto(p),
          repaso: repasosDe(p.repaso),
          elegida,
          correcta: { indice: p.correcta, texto: textoOpcion(p.opciones[p.correcta]), retro: retroOpcion(p.opciones[p.correcta]) }
        };
      });
    }
    return base;
  }

  // ------------------------------------------------------------ la práctica

  /**
   * En un simulacro del examen final y en el examen final mismo (los tipos
   * «sin guía», `sinGuia` de src/evaluaciones.js; SIMULADOR.md §6.7), a medio ensayo los
   * puntos no llevan `repaso`: sus enlaces llevan a los pasos de los
   * laboratorios de la Ruta, que son justo la guía paso a paso que el
   * simulacro quita. Se ven al entregar (o al terminar un intento), con COMO.
   */
  const sinRepaso = (tareas) =>
    (tareas ?? []).map((t) => (Array.isArray(t?.checks) ? { ...t, checks: t.checks.map(({ repaso: _repaso, ...c }) => c) } : t));
  const aMedioSimulacro = (ev, r) => (sinGuia(ev) ? { ...r, tareas: sinRepaso(r.tareas) } : r);
  // Dónde se corta el tráfico (public/consola/fallas.js), para que «Revisar mi
  // avance» y el diagrama lo señalen. En un simulacro va sin `donde` (en qué
  // parte de la consola se ve): ahí la retro es diagnóstico, sin receta.
  const fallasParaAlumno = (ev, cuenta) =>
    buscarFallas(cuenta).map(({ id, tipo, titulo, detalle, donde, recursos }) => (sinGuia(ev) ? { id, tipo, titulo, detalle, recursos } : { id, tipo, titulo, detalle, donde, recursos }));

  /**
   * Lo que ve el alumno de su práctica. Con la retro completa, cada punto dice
   * dónde repasarlo y, si la rúbrica exporta COMO (los simulacros del examen
   * final), los NO cumplidos dicen además cómo se resolvía. `como: false`
   * (a medio intento) lo quita: esa receta solo se ve al entregar o terminar;
   * en un simulacro también quita el repaso (ver `sinRepaso`).
   */
  function resultadoPractica(ev, e, retro, { como = true } = {}) {
    const porcentaje = pct(e.obtenidos, e.total);
    const completas = () => {
      if (!como && sinGuia(ev)) return sinRepaso(e.tareas);
      const conRepasos = conRepaso(ev.lab, { tareas: e.tareas ?? [] });
      return (como ? conComo(ev.lab, conRepasos) : conRepasos).tareas;
    };
    return {
      parte: 'practica',
      evaluacion: ev.id,
      folio: e.folio,
      inicio: e.inicio,
      fin: e.fin,
      nombre: e.nombre,
      matricula: e.matricula,
      grupo: e.grupo,
      obtenidos: e.obtenidos,
      total: e.total,
      porcentaje,
      calificacion: calificacion10(porcentaje),
      retro,
      tareas: (retro === 'completa' ? completas() : e.tareas ?? []).map((t) =>
        retro === 'completa' ? t : { id: t.id, titulo: t.titulo, puntos: t.puntos, obtenidos: t.obtenidos, ...(t.bono ? { bono: true } : {}) }
      )
    };
  }

  const resultadoDe = (ev, parte, e, retro) => (parte === 'teoria' ? resultadoTeoria(ev, e, retro) : resultadoPractica(ev, e, retro));

  /** Lo esencial de la entrega, firmado. La cuenta completa no viaja (ver src/firma.js). */
  function comprobanteDe(ev, parte, entrega) {
    const { estado: _cuenta, llave: _llave, ...esencial } = entrega;
    return firmador.firmar({ tipo: parte, evaluacion: ev.id, generacion: almacen.generacion, entrega: esencial });
  }

  /** Respuesta de "ya entregaste": resultado según la retroalimentación de hoy + comprobante fresco. */
  const respuestaEntregada = (ev, parte, entrega) => ({
    estado: 'entregada',
    resultado: resultadoDe(ev, parte, entrega, almacen.config(ev.id).retro),
    comprobante: comprobanteDe(ev, parte, entrega)
  });

  // El asistente solo funciona si el docente lo dejó prendido y el servidor
  // tiene la llave de la API (ANTHROPIC_API_KEY).
  const asistenteActivo = (ev, cfg) => Boolean(tieneParte(ev, 'practica') && cfg.asistente && hayLlave());
  const preguntasDe = (mensajes) => mensajes.filter((m) => m.rol === 'alumno').length;
  /** Cuántas preguntas al asistente tiene cada alumno en esta evaluación. */
  const maxPreguntas = (ev) => ev.preguntasAsistente ?? MAX_PREGUNTAS;
  /** La conversación del alumno con el asistente, tal como la necesita su laboratorio. */
  function asistenteDe(ev, alumno, cfg) {
    const mensajes = almacen.conversacionDe(alumno, ev.id);
    return { activo: asistenteActivo(ev, cfg), mensajes, restantes: Math.max(0, maxPreguntas(ev) - preguntasDe(mensajes)), max: maxPreguntas(ev) };
  }

  const porcentajeEntrega = (parte, e) => (parte === 'teoria' ? pct(e.aciertos, e.total) : pct(e.obtenidos, e.total));

  // Cuántas tareas lleva cada quien según su última copia. Calificar en cada
  // refresco del panel (cada 5 s) sería desperdicio: se recuerda por copia.
  const avances = new Map();
  function avanceDe(ev, copia) {
    if (!copia || !hayRubrica(ev.lab)) return null;
    const k = `${ev.id}:${copia.alumnoId}`;
    const previo = avances.get(k);
    if (previo?.hora === copia.hora) return previo.avance;
    let avance;
    try {
      const { resultado } = calificarCuenta(ev.lab, copia.estado, copia.identidad);
      avance = {
        obtenidos: resultado.obtenidos,
        total: resultado.total,
        // Las tareas bono (opcionales) no cuentan en «X de Y tareas».
        tareasLogradas: resultado.tareas.filter((t) => !t.bono && t.puntos > 0 && t.obtenidos >= t.puntos).length,
        tareasTotal: resultado.tareas.filter((t) => !t.bono).length
      };
    } catch {
      avance = { error: true };
    }
    avances.set(k, { hora: copia.hora, avance });
    return avance;
  }

  // En los laboratorios de sesión y las prácticas, el alumno ve en sus
  // tarjetas «vas en X de Y tareas» (y la Ruta también, por api/estado). Solo
  // si el docente deja «Revisar mi avance»: en un examen eso no se adelanta.
  // Los simulacros del examen final también (SIMULADOR.md §6.7).
  const conAvance = (ev) => ['laboratorio', 'practica', 'simulacro'].includes(tipoDe(ev));

  /** Cómo ve el alumno cada evaluación en su inicio. */
  function estadoPublico(ev, alumno) {
    const cfg = almacen.config(ev.id);
    const porcentajes = {};
    const parte = (p) => {
      if (!tieneParte(ev, p)) return null;
      const entrega = alumno && almacen.entregaDe(alumno, ev.id, p);
      const inicio = alumno && almacen.inicio(alumno, ev.id, p);
      if (entrega) porcentajes[p] = porcentajeEntrega(p, entrega);
      let avance = null;
      if (p === 'practica' && inicio && !entrega && cfg.autorrevision && conAvance(ev)) {
        const a = avanceDe(ev, almacen.copiaDe(alumno, ev.id));
        if (a && !a.error) avance = a;
      }
      return {
        estado: !disponible(ev, p) ? 'preparacion' : cfg[p].abierta ? 'abierta' : 'cerrada',
        empezada: Boolean(inicio),
        inicio: inicio?.hora ?? null,
        ...(p === 'practica' && conAvance(ev) ? { avance } : {}),
        entrega: entrega
          ? {
              id: entrega.id,
              folio: entrega.folio,
              fin: entrega.fin,
              ...(p === 'teoria' ? { aciertos: entrega.aciertos, total: entrega.total } : { obtenidos: entrega.obtenidos, total: entrega.total }),
              porcentaje: porcentajes[p],
              calificacion: calificacion10(porcentajes[p])
            }
          : null
      };
    };
    const partes = { teoria: parte('teoria'), practica: parte('practica') };
    const banco = bancoDe(ev);
    return {
      id: ev.id,
      tipo: tipoDe(ev),
      sesion: ev.sesion ?? null,
      titulo: ev.titulo,
      fecha: ev.fecha,
      fechaTexto: ev.fechaTexto,
      resumen: ev.resumen,
      lab: ev.lab,
      pesos: ev.pesos,
      retro: cfg.retro,
      autorrevision: cfg.autorrevision,
      asistente: asistenteActivo(ev, cfg),
      reintentos: Boolean(ev.reintentos),
      // Para las instrucciones: cuántos casos, preguntas y minutos (sin contenido).
      minutos: { teoria: minutosTeoria(ev), practica: minutosPractica(ev) },
      // Los que el docente agregó en vivo: el reloj del alumno los suma (llegan con el latido).
      minutosExtra: cfg.minutosExtra,
      teorica: banco ? { casos: banco.CASOS?.length ?? 0, preguntas: banco.PREGUNTAS?.length ?? 0 } : null,
      partes,
      combinada: combinada(ev, porcentajes)
    };
  }

  const marca = () => ({ generacion: almacen.generacion, ahora: new Date().toISOString() });

  // ---------------------------------------------------------------- alumno

  app.get('/api/estado', (req, res, { query }) => {
    // Solo cuenta la señal de quien ya se registró: nadie llena la memoria con ids inventados.
    const alumno = idValido(query.a) ? almacen.alumno(query.a) : null;
    if (alumno) vistos.set(alumno.id, Date.now());
    enviarJson(res, 200, {
      ...marca(),
      materia: MATERIA,
      registrado: Boolean(alumno),
      evaluaciones: EVALUACIONES.map((ev) => estadoPublico(ev, alumno))
    });
  });

  // Los resultados ya entregados de una evaluación, sin arrancar nada.
  app.get('/api/resultado', (req, res, { query }) => {
    const ev = evaluacionPedida(query.evaluacion);
    const alumno = idValido(query.a) ? almacen.alumno(query.a) : null;
    const cfg = almacen.config(ev.id);
    const datos = { ...marca(), evaluacion: estadoPublico(ev, alumno) };
    for (const parte of ['teoria', 'practica']) {
      const e = alumno && tieneParte(ev, parte) && almacen.entregaDe(alumno, ev.id, parte);
      datos[parte] = e ? { resultado: resultadoDe(ev, parte, e, cfg.retro), comprobante: comprobanteDe(ev, parte, e) } : null;
    }
    enviarJson(res, 200, datos);
  });

  app.post('/api/teoria', async (req, res) => {
    const cuerpo = await leerJson(req);
    const ev = evaluacionPedida(cuerpo.evaluacion);
    exigirParte(ev, 'teoria');
    const alumno = alumnoDe(cuerpo);

    const entrega = almacen.entregaDe(alumno, ev.id, 'teoria');
    if (entrega) return enviarJson(res, 200, { ...marca(), ...respuestaEntregada(ev, 'teoria', entrega) });
    const banco = bancoDe(ev);
    if (!banco) return enviarJson(res, 200, { ...marca(), estado: 'preparacion' });
    const cfg = almacen.config(ev.id);
    if (!cfg.teoria.abierta) return enviarJson(res, 200, { ...marca(), estado: 'cerrada' });

    const inicio = almacen.iniciar(alumno, ev.id, 'teoria');
    enviarJson(res, 200, { ...marca(), estado: 'abierta', inicio: inicio.hora, minutosExtra: cfg.minutosExtra, ...teoriaPublica(banco) });
  });

  app.post('/api/teoria/entregar', async (req, res) => {
    const cuerpo = await leerJson(req);
    const ev = evaluacionPedida(cuerpo.evaluacion);
    exigirParte(ev, 'teoria');
    const alumno = alumnoDe(cuerpo);

    const previa = almacen.entregaDe(alumno, ev.id, 'teoria');
    if (previa) {
      return enviarJson(res, 409, { ...marca(), error: 'Ya habías entregado esta parte', ...respuestaEntregada(ev, 'teoria', previa) });
    }
    const banco = bancoDe(ev);
    if (!banco || !almacen.config(ev.id).teoria.abierta) {
      return enviarJson(res, 423, { error: 'La parte teórica ya está cerrada. Avísale a tu docente: tus respuestas siguen guardadas en este equipo' });
    }

    const respuestas = respuestasValidas(cuerpo.respuestas, banco);
    const { aciertos, total } = calificarTeoria(banco, respuestas);
    const id = randomUUID();
    const entrega = {
      id,
      evaluacion: ev.id,
      parte: 'teoria',
      alumnoId: alumno.id,
      nombre: alumno.nombre,
      matricula: alumno.matricula,
      grupo: alumno.grupo,
      inicio: almacen.inicio(alumno, ev.id, 'teoria')?.hora ?? null,
      fin: new Date().toISOString(),
      respuestas,
      aciertos,
      total,
      folio: folioDe(id)
    };
    // Las salidas de la pestaña viajan en la entrega (y en su comprobante), como la conversación.
    const salidas = almacen.salidasDe(alumno, ev.id, 'teoria');
    if (salidas.length) entrega.salidas = salidas.slice(-MAX_SALIDAS_ENTREGA);
    almacen.guardarEntrega(ev.id, 'teoria', entrega);
    enviarJson(res, 201, { ...marca(), ...respuestaEntregada(ev, 'teoria', entrega) });
  });

  app.post('/api/practica', async (req, res) => {
    const cuerpo = await leerJson(req);
    const ev = evaluacionPedida(cuerpo.evaluacion);
    exigirParte(ev, 'practica');
    const alumno = alumnoDe(cuerpo);

    const entrega = almacen.entregaDe(alumno, ev.id, 'practica');
    if (entrega) return enviarJson(res, 200, { ...marca(), ...respuestaEntregada(ev, 'practica', entrega) });
    if (!hayRubrica(ev.lab)) return enviarJson(res, 200, { ...marca(), estado: 'preparacion' });
    const cfg = almacen.config(ev.id);
    if (!cfg.practica.abierta) return enviarJson(res, 200, { ...marca(), estado: 'cerrada' });

    const inicio = almacen.iniciar(alumno, ev.id, 'practica');
    const copia = almacen.copiaDe(alumno, ev.id);
    enviarJson(res, 200, {
      ...marca(),
      estado: 'abierta',
      lab: ev.lab,
      inicio: inicio.hora,
      // Con este nombre y matrícula se calculan sus datos del laboratorio.
      identidad: inicio.identidad,
      autorrevision: cfg.autorrevision,
      asistente: asistenteDe(ev, alumno, cfg),
      retro: cfg.retro,
      minutosExtra: cfg.minutosExtra,
      copia: copia ? { estado: copia.estado, rev: copia.rev, hora: copia.hora } : null
    });
  });

  // La copia del avance: el docente la ve en vivo y, si el alumno cambia de
  // equipo, la recupera. Se acepta aunque la práctica ya esté cerrada, para que
  // no se pierda lo que hizo; lo que no se acepta es cambiar una entrega.
  app.post('/api/practica/guardar', async (req, res) => {
    const cuerpo = await leerJson(req, LIMITE_CUERPO_CUENTA);
    const ev = evaluacionPedida(cuerpo.evaluacion);
    exigirParte(ev, 'practica');
    const alumno = alumnoDe(cuerpo);
    if (almacen.entregaDe(alumno, ev.id, 'practica')) return enviarJson(res, 200, { ...marca(), guardado: false, estado: 'entregada' });

    const cuenta = cuentaDe(cuerpo);
    // Si el servidor perdió el disco a media práctica, la hora de inicio vuelve a empezar aquí.
    const inicio = almacen.inicio(alumno, ev.id, 'practica') ?? almacen.iniciar(alumno, ev.id, 'practica');
    const copia = almacen.guardarCopia(alumno, ev.id, { estado: cuenta, rev: revDe(cuerpo.rev), identidad: inicio.identidad });
    const cfg = almacen.config(ev.id);
    enviarJson(res, 200, {
      ...marca(),
      guardado: true,
      hora: copia.hora,
      abierta: cfg.practica.abierta,
      autorrevision: cfg.autorrevision,
      asistente: asistenteActivo(ev, cfg),
      minutosExtra: cfg.minutosExtra
    });
  });

  // La rúbrica a medio camino. No guarda ninguna entrega: es para que el
  // alumno vea qué le falta, si el docente lo permite.
  app.post('/api/practica/revisar', async (req, res) => {
    const cuerpo = await leerJson(req, LIMITE_CUERPO_CUENTA);
    const ev = evaluacionPedida(cuerpo.evaluacion);
    exigirParte(ev, 'practica');
    const alumno = alumnoDe(cuerpo);
    if (!almacen.config(ev.id).autorrevision) {
      return enviarJson(res, 403, { error: 'En esta evaluación tu docente no activó «Revisar mi avance»' });
    }
    const entrega = almacen.entregaDe(alumno, ev.id, 'practica');
    if (entrega) return enviarJson(res, 409, { ...marca(), error: 'Ya entregaste este laboratorio', ...respuestaEntregada(ev, 'practica', entrega) });
    if (!hayRubrica(ev.lab)) return enviarJson(res, 423, { error: 'Este laboratorio todavía está en preparación' });

    const cuenta = cuentaDe(cuerpo);
    const inicio = almacen.inicio(alumno, ev.id, 'practica') ?? almacen.iniciar(alumno, ev.id, 'practica');
    almacen.guardarCopia(alumno, ev.id, { estado: cuenta, rev: revDe(cuerpo.rev), identidad: inicio.identidad });
    const { cuenta: avanzada, resultado } = calificar(ev, cuenta, inicio.identidad);
    enviarJson(res, 200, { ...marca(), revision: { ...aMedioSimulacro(ev, resultado), porcentaje: pct(resultado.obtenidos, resultado.total), fallas: fallasParaAlumno(ev, avanzada) } });
  });

  // El asistente de IA (src/asistente.js). Como «Revisar mi avance», guarda la
  // copia y califica la cuenta, pero el resultado no se le muestra al alumno:
  // es el diagnóstico privado con el que el asistente lo orienta. Cada alumno
  // tiene maxPreguntas(ev) por laboratorio y una pregunta a la vez.
  const pensando = new Set();
  app.post('/api/practica/asistente', async (req, res) => {
    const cuerpo = await leerJson(req, LIMITE_CUERPO_CUENTA);
    const ev = evaluacionPedida(cuerpo.evaluacion);
    exigirParte(ev, 'practica');
    const alumno = alumnoDe(cuerpo);
    const cfg = almacen.config(ev.id);
    if (!cfg.asistente) return enviarJson(res, 403, { error: 'En esta evaluación tu docente no activó el asistente' });
    if (!hayLlave()) return enviarJson(res, 503, { error: 'El asistente no está configurado en el servidor. Avísale a tu docente.' });
    const entrega = almacen.entregaDe(alumno, ev.id, 'practica');
    if (entrega) return enviarJson(res, 409, { ...marca(), error: 'Ya entregaste este laboratorio', ...respuestaEntregada(ev, 'practica', entrega) });
    const lab = LABS.get(ev.lab);
    if (!lab || !hayRubrica(ev.lab) || !cfg.practica.abierta) return enviarJson(res, 423, { error: 'La parte práctica está cerrada' });

    // Sin caracteres de control; los saltos de línea sí se quedan.
    const pregunta = String(cuerpo.pregunta ?? '')
      .replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ')
      .trim()
      .slice(0, MAX_CARACTERES);
    if (pregunta.length < 3) return enviarJson(res, 400, { error: 'Escribe tu pregunta' });
    const historial = almacen.conversacionDe(alumno, ev.id);
    if (preguntasDe(historial) >= maxPreguntas(ev)) {
      return enviarJson(res, 429, { error: `Ya usaste tus ${maxPreguntas(ev)} preguntas al asistente en este laboratorio`, asistente: asistenteDe(ev, alumno, cfg) });
    }
    const quien = llaveAlumno(alumno);
    if (pensando.has(quien)) return enviarJson(res, 429, { error: 'Espera la respuesta a tu pregunta anterior' });

    const cuenta = cuentaDe(cuerpo);
    const inicio = almacen.inicio(alumno, ev.id, 'practica') ?? almacen.iniciar(alumno, ev.id, 'practica');
    almacen.guardarCopia(alumno, ev.id, { estado: cuenta, rev: revDe(cuerpo.rev), identidad: inicio.identidad });
    const { cuenta: avanzada, datos, resultado } = calificar(ev, cuenta, inicio.identidad);

    pensando.add(quien);
    let respuesta;
    try {
      respuesta = await responder({ tipo: tipoDe(ev), lab, datos, resultado, bitacora: avanzada.bitacora, historial, pregunta, fallas: buscarFallas(avanzada) });
    } finally {
      pensando.delete(quien);
    }
    const hora = new Date().toISOString();
    // Una pregunta que el modelo declinó no gasta del límite ni se guarda.
    const mensajes = respuesta.rechazo
      ? [...historial, { rol: 'alumno', texto: pregunta, hora }, { rol: 'asistente', texto: respuesta.texto, hora, rechazo: true }]
      : almacen.agregarAConversacion(alumno, ev.id, [
          { rol: 'alumno', texto: pregunta, hora },
          { rol: 'asistente', texto: respuesta.texto, hora: new Date().toISOString() }
        ]);
    const restantes = Math.max(0, maxPreguntas(ev) - preguntasDe(almacen.conversacionDe(alumno, ev.id)));
    enviarJson(res, 200, { ...marca(), respuesta: respuesta.texto, asistente: { activo: true, mensajes, restantes, max: maxPreguntas(ev) } });
  });

  app.post('/api/practica/entregar', async (req, res) => {
    const cuerpo = await leerJson(req, LIMITE_CUERPO_CUENTA);
    const ev = evaluacionPedida(cuerpo.evaluacion);
    exigirParte(ev, 'practica');
    const alumno = alumnoDe(cuerpo);

    const previa = almacen.entregaDe(alumno, ev.id, 'practica');
    if (previa) {
      return enviarJson(res, 409, { ...marca(), error: 'Ya habías entregado este laboratorio', ...respuestaEntregada(ev, 'practica', previa) });
    }
    if (!hayRubrica(ev.lab) || !almacen.config(ev.id).practica.abierta) {
      return enviarJson(res, 423, { error: 'La parte práctica ya está cerrada. Avísale a tu docente: tu cuenta sigue guardada en este equipo' });
    }

    const cuenta = cuentaDe(cuerpo);
    const inicio = almacen.inicio(alumno, ev.id, 'practica');
    const identidad = inicio?.identidad ?? { nombre: alumno.nombre, matricula: alumno.matricula };
    const { cuenta: final, resultado } = calificar(ev, cuenta, identidad);
    const id = randomUUID();
    const entrega = {
      id,
      evaluacion: ev.id,
      parte: 'practica',
      alumnoId: alumno.id,
      nombre: alumno.nombre,
      matricula: alumno.matricula,
      grupo: alumno.grupo,
      identidad,
      inicio: inicio?.hora ?? null,
      fin: new Date().toISOString(),
      obtenidos: resultado.obtenidos,
      total: resultado.total,
      tareas: resultado.tareas,
      estado: final,
      folio: folioDe(id)
    };
    // La conversación con el asistente viaja en la entrega (y en su comprobante):
    // así el docente la sigue viendo aunque Render borre el disco.
    const conversacion = almacen.conversacionDe(alumno, ev.id);
    if (conversacion.length) entrega.asistente = conversacion;
    // También las salidas de la pestaña y los datos de otros alumnos que
    // aparecen en su cuenta (resumidos: el comprobante debe seguir ligero).
    const salidas = almacen.salidasDe(alumno, ev.id, 'practica');
    if (salidas.length) entrega.salidas = salidas.slice(-MAX_SALIDAS_ENTREGA);
    almacen.guardarEntrega(ev.id, 'practica', entrega);
    const otros = datosDeOtrosDe(ev, alumno, { forzar: true });
    if (otros.length) {
      entrega.datosDeOtros = otros.map((x) => ({ ...x, lugares: x.lugares.slice(0, 2) }));
      almacen.guardarEntrega(ev.id, 'practica', entrega);
    }
    enviarJson(res, 201, { ...marca(), ...respuestaEntregada(ev, 'practica', entrega) });
  });

  // Las salidas de la pestaña (8 de diciembre de 2026): el navegador avisa
  // cuando el alumno deja la pestaña o la ventana de su teórica o de su
  // laboratorio, y cuando vuelve. La hora es la del servidor. Es un indicio
  // para el docente, no una sanción: el alumno lo sabe desde las instrucciones.
  app.post('/api/salida', async (req, res) => {
    const cuerpo = await leerJson(req);
    const ev = evaluacionPedida(cuerpo.evaluacion);
    const parte = cuerpo.parte === 'teoria' ? 'teoria' : 'practica';
    exigirParte(ev, parte);
    const alumno = alumnoDe(cuerpo);
    if (cuerpo.evento !== 'salio' && cuerpo.evento !== 'volvio') throw fallo(400, 'El evento es «salio» o «volvio»');
    // Solo cuenta mientras la parte está en marcha: antes de empezar o ya entregada, no.
    if (!almacen.inicio(alumno, ev.id, parte) || almacen.entregaDe(alumno, ev.id, parte)) return enviarJson(res, 200, { anotada: false });
    const anotada = almacen.anotarSalida(alumno, ev.id, parte, cuerpo.evento, cuerpo.tipo === 'ventana' ? 'ventana' : 'pestana');
    enviarJson(res, 200, { anotada });
  });

  // ------------------------------------------------ intentos de práctica

  // En los simulacros, quien ya entregó una parte puede repetirla para
  // practicar. Al docente solo le importa la primera entrega: los intentos se
  // califican igual (con la retroalimentación que él eligió) y no se guardan.
  // Se pueden repetir aunque la parte ya esté cerrada: así estudian en casa.
  function intentoDe(cuerpo, parte) {
    const ev = evaluacionPedida(cuerpo.evaluacion);
    exigirParte(ev, parte);
    const alumno = alumnoDe(cuerpo);
    if (!ev.reintentos) throw fallo(403, `${ev.titulo} no se puede repetir`);
    const entrega = almacen.entregaDe(alumno, ev.id, parte);
    if (!entrega) throw fallo(409, 'Primero entrega esta parte: tu primera entrega es la que cuenta');
    if (!disponible(ev, parte)) throw fallo(423, 'Esta parte todavía está en preparación');
    return { ev, alumno, entrega, cfg: almacen.config(ev.id) };
  }

  /** Lo que lleva cualquier resultado de un intento: el alumno de la entrega y la hora. */
  const baseIntento = (entrega) => ({ nombre: entrega.nombre, matricula: entrega.matricula, grupo: entrega.grupo, fin: new Date().toISOString() });

  app.post('/api/teoria/intento', async (req, res) => {
    const { ev } = intentoDe(await leerJson(req), 'teoria');
    enviarJson(res, 200, { ...marca(), ...teoriaPublica(bancoDe(ev)) });
  });

  app.post('/api/teoria/intento/calificar', async (req, res) => {
    const cuerpo = await leerJson(req);
    const { ev, entrega, cfg } = intentoDe(cuerpo, 'teoria');
    const banco = bancoDe(ev);
    const respuestas = respuestasValidas(cuerpo.respuestas, banco);
    const intento = { ...baseIntento(entrega), respuestas, ...calificarTeoria(banco, respuestas) };
    enviarJson(res, 200, { ...marca(), resultado: { ...resultadoTeoria(ev, intento, cfg.retro), intento: true } });
  });

  // Los datos del laboratorio salen de la identidad de la primera entrega:
  // la misma VPC, el mismo sufijo, la misma IP de casa.
  const identidadDe = (entrega) => entrega.identidad ?? { nombre: entrega.nombre, matricula: entrega.matricula };

  app.post('/api/practica/intento', async (req, res) => {
    const { ev, entrega, cfg } = intentoDe(await leerJson(req), 'practica');
    enviarJson(res, 200, { ...marca(), lab: ev.lab, identidad: identidadDe(entrega), autorrevision: cfg.autorrevision, retro: cfg.retro });
  });

  // Sirve para «Revisar mi avance» y para terminar el intento: no guarda nada.
  // Cómo se resolvía cada punto (COMO, en los simulacros del examen final)
  // solo viaja al terminar: el navegador lo pide con `terminar: true`.
  app.post('/api/practica/intento/calificar', async (req, res) => {
    const cuerpo = await leerJson(req, LIMITE_CUERPO_CUENTA);
    const { ev, entrega, cfg } = intentoDe(cuerpo, 'practica');
    const { cuenta: avanzada, resultado } = calificar(ev, cuentaDe(cuerpo), identidadDe(entrega));
    const intento = { ...baseIntento(entrega), obtenidos: resultado.obtenidos, total: resultado.total, tareas: resultado.tareas };
    const como = cuerpo.terminar === true;
    // Con la retro completa, el diagrama también señala dónde se corta el tráfico.
    const fallas = cfg.retro === 'completa' ? { fallas: fallasParaAlumno(ev, avanzada) } : {};
    enviarJson(res, 200, { ...marca(), resultado: { ...resultadoPractica(ev, intento, cfg.retro, { como }), intento: true, ...fallas } });
  });

  // El navegador regresa los comprobantes de entregas que el servidor ya no
  // tiene (Render borró el disco). Ver el comentario largo de src/firma.js.
  app.post('/api/restaurar', async (req, res) => {
    const cuerpo = await leerJson(req, LIMITE_RESTAURAR);
    alumnoDe(cuerpo);
    const lista = Array.isArray(cuerpo.comprobantes) ? cuerpo.comprobantes.slice(0, 12) : [];

    const resultados = lista.map((comprobante) => {
      const datos = firmador.abrir(comprobante);
      const ev = datos && evaluacionDe(datos.evaluacion);
      const parte = datos?.tipo;
      const e = datos?.entrega;
      if (!ev || !tieneParte(ev, parte) || !e?.id || !idValido(e.alumnoId)) return { estado: 'invalido' };
      const cual = { evaluacion: ev.id, parte, id: e.id };

      const duenio =
        almacen.alumno(e.alumnoId) ??
        almacen.registrar({ id: e.alumnoId, nombre: renglon(e.nombre, 80), matricula: renglon(e.matricula, 30), grupo: grupoDe(e.grupo) });
      const actual = almacen.entregaDe(duenio, ev.id, parte);
      if (actual) return { ...cual, estado: actual.id === e.id ? 'ya-estaba' : 'otra' };
      // Misma generación = este servidor nunca perdió el disco: el docente la borró a propósito.
      if (datos.generacion === almacen.generacion) return { ...cual, estado: 'borrada' };

      almacen.guardarEntrega(ev.id, parte, { ...e, restaurada: new Date().toISOString() });
      return { ...cual, estado: 'restaurada' };
    });
    enviarJson(res, 200, { ...marca(), resultados });
  });

  // --------------------------------------------------------------- docente

  const esDocente = (req, query) => limpio(req.headers['x-clave-docente'] || query.clave, 200) === CLAVE;
  const soloDocente = (manejador) => (req, res, contexto) =>
    esDocente(req, contexto.query) ? manejador(req, res, contexto) : enviarJson(res, 401, { error: 'Clave incorrecta' });
  const grupoPedido = (query) => renglon(query.grupo, 30).toUpperCase() || null;

  /** La configuración de una evaluación tal como la ve el panel. */
  const configPanel = (ev) => ({
    id: ev.id,
    tipo: tipoDe(ev),
    sesion: ev.sesion ?? null,
    titulo: ev.titulo,
    fecha: ev.fecha,
    fechaTexto: ev.fechaTexto,
    lab: ev.lab,
    teoria: ev.teoria,
    pesos: ev.pesos,
    partes: ['teoria', 'practica'].filter((p) => tieneParte(ev, p)),
    disponible: { teoria: tieneParte(ev, 'teoria') && disponible(ev, 'teoria'), practica: disponible(ev, 'practica') },
    minutosTeoria: Number(bancoDe(ev)?.MINUTOS) || null,
    minutosPractica: minutosPractica(ev),
    reintentos: Boolean(ev.reintentos),
    preguntas: bancoDe(ev)?.PREGUNTAS?.length ?? null,
    // Sin ANTHROPIC_API_KEY en el servidor, el asistente no funciona aunque esté prendido.
    asistenteListo: hayLlave(),
    maxPreguntasAsistente: maxPreguntas(ev),
    ...almacen.config(ev.id)
  });

  /** La conversación con el asistente: la del servidor o, si se borró el disco, la que trae la entrega. */
  const conversacionPanel = (a, ev, entrega) => {
    const viva = almacen.conversacionDe(a, ev.id);
    return viva.length ? viva : Array.isArray(entrega?.asistente) ? entrega.asistente : [];
  };

  /** Una fila de la tabla del panel: cómo va el alumno en cada parte. */
  function filaAlumno(ev, a, ahora) {
    const copia = tieneParte(ev, 'practica') ? almacen.copiaDe(a, ev.id) : null;
    // Si entró desde varios equipos, cuenta la señal más reciente de cualquiera.
    const senal = Math.max(0, ...a.ids.map((id) => vistos.get(id) ?? 0), copia ? new Date(copia.hora).getTime() : 0) || null;
    const porcentajes = {};

    const parte = (p) => {
      if (!tieneParte(ev, p)) return null;
      const e = almacen.entregaDe(a, ev.id, p);
      const inicio = almacen.inicio(a, ev.id, p);
      if (e) {
        porcentajes[p] = porcentajeEntrega(p, e);
        return {
          estado: 'entregada',
          alumnoId: e.alumnoId,
          folio: e.folio,
          inicio: e.inicio,
          fin: e.fin,
          minutos: e.inicio ? Math.max(1, Math.round((new Date(e.fin) - new Date(e.inicio)) / 60000)) : null,
          porcentaje: porcentajes[p],
          restaurada: Boolean(e.restaurada),
          ...(p === 'teoria'
            ? { aciertos: e.aciertos, total: e.total }
            : {
                obtenidos: e.obtenidos,
                total: e.total,
                tareasLogradas: (e.tareas ?? []).filter((t) => !t.bono && t.puntos > 0 && t.obtenidos >= t.puntos).length,
                tareasTotal: (e.tareas ?? []).filter((t) => !t.bono).length
              })
        };
      }
      if (!inicio) return { estado: 'sin-empezar' };
      return {
        estado: 'en-curso',
        inicio: inicio.hora,
        minutos: minutosDesde(inicio.hora, ahora),
        ...(p === 'practica' ? { guardado: copia?.hora ?? null, ...avanceDe(ev, copia) } : {})
      };
    };

    const teoria = parte('teoria');
    const practica = parte('practica');
    for (const [p, fila] of [['teoria', teoria], ['practica', practica]]) {
      if (fila && fila.estado !== 'sin-empezar') fila.salidas = resumenSalidas(salidasDe(a, ev, p, almacen.entregaDe(a, ev.id, p)));
    }
    if (practica && practica.estado !== 'sin-empezar') {
      practica.preguntas = preguntasDe(conversacionPanel(a, ev, almacen.entregaDe(a, ev.id, 'practica')));
      // En la tabla basta saber de quién son los datos; el detalle trae dónde aparecen.
      practica.avisoCopia = datosDeOtrosDe(ev, a).map((x) => ({ nombre: x.nombre, grupo: x.grupo, que: x.que }));
    }
    return {
      id: a.id,
      ids: a.ids,
      nombre: a.nombre,
      matricula: a.matricula,
      grupo: a.grupo,
      visto: senal && new Date(senal).toISOString(),
      activo: senal !== null && ahora - senal < VENTANA_ACTIVO_MS,
      teoria,
      practica,
      combinada: combinada(ev, porcentajes)
    };
  }

  app.post('/api/docente/entrar', async (req, res) => {
    const { clave } = await leerJson(req);
    if (limpio(clave, 200) !== CLAVE) return enviarJson(res, 401, { error: 'Clave incorrecta' });
    enviarJson(res, 200, {
      ok: true,
      materia: MATERIA,
      claveInsegura: CLAVE_POR_DEFECTO,
      motor: almacen.motor,
      evaluaciones: EVALUACIONES.map(configPanel)
    });
  });

  app.get(
    '/api/docente/resumen',
    soloDocente((req, res, { query }) => {
      const ev = evaluacionPedida(query.evaluacion);
      const grupo = grupoPedido(query);
      const ahora = Date.now();
      const alumnos = almacen.alumnos(grupo).map((a) => filaAlumno(ev, a, ahora));

      const conteo = (p) =>
        tieneParte(ev, p)
          ? {
              empezaron: alumnos.filter((a) => a[p].estado !== 'sin-empezar').length,
              enCurso: alumnos.filter((a) => a[p].estado === 'en-curso').length,
              entregaron: alumnos.filter((a) => a[p].estado === 'entregada').length
            }
          : null;

      const banco = bancoDe(ev);
      const entregasTeoria = tieneParte(ev, 'teoria') ? almacen.entregas(grupo, ev.id, 'teoria') : [];
      const combinadas = alumnos.map((a) => a.combinada).filter((c) => c !== null);

      enviarJson(res, 200, {
        materia: MATERIA,
        evaluacion: configPanel(ev),
        grupos: almacen.grupos(),
        alumnos,
        conteos: { registrados: alumnos.length, activos: alumnos.filter((a) => a.activo).length, teoria: conteo('teoria'), practica: conteo('practica') },
        estadisticas: {
          teoria: banco ? resumirTeoria(entregasTeoria, banco) : null,
          practica: tieneParte(ev, 'practica') ? resumirPractica(almacen.entregas(grupo, ev.id, 'practica')) : null,
          combinada: resumen(combinadas)
        },
        generado: new Date(ahora).toISOString()
      });
    })
  );

  // El resumen del simulador: cómo va el grupo en cada laboratorio de sesión,
  // práctica y el final, sin calificar a nadie (solo cuenta inicios y
  // entregas). El panel lo pide cuando el docente elige «Resumen del simulador».
  app.get(
    '/api/docente/simulador',
    soloDocente((req, res, { query }) => {
      const grupo = grupoPedido(query);
      const alumnos = almacen.alumnos(grupo);
      const ahora = Date.now();
      const evaluaciones = EVALUACIONES.filter((ev) => tipoDe(ev) !== 'evaluacion').map((ev) => {
        const parte = (p) => {
          if (!tieneParte(ev, p)) return null;
          let enCurso = 0;
          let entregaron = 0;
          for (const a of alumnos) {
            if (almacen.entregaDe(a, ev.id, p)) entregaron++;
            else if (almacen.inicio(a, ev.id, p)) enCurso++;
          }
          const entregas = almacen.entregas(grupo, ev.id, p);
          const porcentajes = entregas.map((e) => porcentajeEntrega(p, e));
          return {
            empezaron: enCurso + entregaron,
            enCurso,
            entregaron,
            promedio: porcentajes.length ? Math.round((porcentajes.reduce((x, y) => x + y, 0) / porcentajes.length) * 10) / 10 : null
          };
        };
        // Conectados ahora con el laboratorio abierto: su copia llegó hace poco.
        const activos = tieneParte(ev, 'practica')
          ? alumnos.filter((a) => {
              const c = almacen.copiaDe(a, ev.id);
              return c && !almacen.entregaDe(a, ev.id, 'practica') && ahora - new Date(c.hora).getTime() < VENTANA_ACTIVO_MS;
            }).length
          : 0;
        return { ...configPanel(ev), activos, conteos: { teoria: parte('teoria'), practica: parte('practica') } };
      });
      enviarJson(res, 200, { materia: MATERIA, grupos: almacen.grupos(), registrados: alumnos.length, evaluaciones, generado: new Date(ahora).toISOString() });
    })
  );

  // ------------------------------------- el comparativo de los simulacros

  // Los dos simulacros del examen final, lado a lado, para promediarlos
  // (SIMULADOR.md §6.7). Solo cuenta la primera entrega de cada uno. Hay un
  // comparativo por tipo: el de los prácticos ('simulacro', con su parte
  // práctica) y el de los teóricos ('teorico', con su parte teórica; §6.8).
  const PARTE_COMPARATIVO = { simulacro: 'practica', teorico: 'teoria' };
  const tipoComparativo = (query) => (Object.hasOwn(PARTE_COMPARATIVO, query.tipo ?? '') ? query.tipo : 'simulacro');

  /** Lo que tardó una entrega, en minutos enteros (al menos 1), como lo muestra el panel. */
  const minutosEntrega = (e) => {
    const ms = new Date(e?.fin) - new Date(e?.inicio);
    return e?.inicio && Number.isFinite(ms) ? Math.max(1, Math.round(ms / 60000)) : null;
  };

  /** La tabla del comparativo: las evaluaciones, cada alumno con sus entregas y el resumen. */
  function comparativoSimulacros(grupo, tipo = 'simulacro') {
    const parte = PARTE_COMPARATIVO[tipo];
    const SIMULACROS = EVALUACIONES.filter((ev) => tipoDe(ev) === tipo && tieneParte(ev, parte));
    const evaluaciones = SIMULACROS.map((ev) => ({
      id: ev.id,
      titulo: ev.titulo,
      minutos: parte === 'teoria' ? minutosTeoria(ev) : minutosPractica(ev),
      abierta: almacen.config(ev.id)[parte].abierta,
      disponible: disponible(ev, parte)
    }));
    const alumnos = almacen
      .alumnos(grupo)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es') || a.grupo.localeCompare(b.grupo))
      .map((a) => {
        const entregas = {};
        for (const ev of SIMULACROS) {
          const e = almacen.entregaDe(a, ev.id, parte);
          const tareas = (Array.isArray(e?.tareas) ? e.tareas : []).filter((t) => !t.bono);
          entregas[ev.id] = !e
            ? null
            : parte === 'teoria'
              ? // En la teórica, `obtenidos` y `total` son aciertos y preguntas.
                { porcentaje: pct(e.aciertos, e.total), obtenidos: e.aciertos, total: e.total, minutos: minutosEntrega(e), fin: e.fin ?? null }
              : {
                  porcentaje: pct(e.obtenidos, e.total),
                  obtenidos: e.obtenidos,
                  total: e.total,
                  minutos: minutosEntrega(e),
                  fin: e.fin ?? null,
                  tareasCompletas: tareas.filter((t) => t.puntos > 0 && t.obtenidos >= t.puntos).length,
                  tareasTotal: tareas.length
                };
        }
        const porcentajes = SIMULACROS.map((ev) => entregas[ev.id]?.porcentaje);
        const completo = porcentajes.length > 0 && porcentajes.every((p) => typeof p === 'number');
        return {
          id: a.id,
          nombre: a.nombre,
          matricula: a.matricula,
          grupo: a.grupo,
          entregas,
          promedio: completo ? Math.round((porcentajes.reduce((x, y) => x + y, 0) / porcentajes.length) * 10) / 10 : null
        };
      });
    return { tipo, parte, evaluaciones, alumnos, resumen: resumirSimulacros(evaluaciones, alumnos) };
  }

  app.get(
    '/api/docente/simulacros',
    soloDocente((req, res, { query }) => {
      enviarJson(res, 200, { generado: new Date().toISOString(), ...comparativoSimulacros(grupoPedido(query), tipoComparativo(query)) });
    })
  );

  app.get(
    '/api/docente/simulacros.csv',
    soloDocente((req, res, { query }) => {
      const grupo = grupoPedido(query);
      const tipo = tipoComparativo(query);
      const { evaluaciones, alumnos } = comparativoSimulacros(grupo, tipo);
      const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const encabezado = ['nombre', 'matricula', 'grupo', ...evaluaciones.flatMap((ev) => [`${ev.id}_porcentaje`, `${ev.id}_minutos`]), 'promedio'];
      const filas = alumnos.map((a) => [
        a.nombre,
        a.matricula,
        a.grupo,
        ...evaluaciones.flatMap((ev) => [a.entregas[ev.id]?.porcentaje ?? '', a.entregas[ev.id]?.minutos ?? '']),
        a.promedio ?? ''
      ]);
      const csv = [encabezado, ...filas].map((fila) => fila.map(celda).join(',')).join('\n');
      const nombre = `simulacros-${tipo === 'teorico' ? 'teoricos' : 'final'}-${(grupo || 'todos').replace(/[^\w-]+/g, '-').toLowerCase()}.csv`;
      // El BOM hace que Excel abra los acentos bien.
      enviarDescarga(res, nombre, 'text/csv; charset=utf-8', String.fromCharCode(0xfeff) + csv);
    })
  );

  // Abrir o cerrar cada parte, y cambiar retroalimentación y autorrevisión.
  app.put(
    '/api/docente/evaluacion',
    soloDocente(async (req, res) => {
      const cuerpo = await leerJson(req);
      const ev = evaluacionPedida(cuerpo.evaluacion);
      configurarEvaluacion(ev, cuerpo);
      enviarJson(res, 200, { evaluacion: configPanel(ev) });
    })
  );

  /**
   * Lo que cambia el docente en una evaluación, validado. Lo usan el panel
   * (PUT /api/docente/evaluacion) y el tablero de la plataforma: las mismas
   * reglas para los dos.
   */
  function configurarEvaluacion(ev, cuerpo) {
    const cambios = {};
    for (const parte of ['teoria', 'practica']) {
      if (cuerpo[parte] === undefined) continue;
      if (typeof cuerpo[parte] !== 'boolean') throw fallo(400, `«${parte}» debe ser true o false`);
      exigirParte(ev, parte);
      cambios[parte] = cuerpo[parte];
    }
    if (cuerpo.retro !== undefined) {
      if (!RETROS.includes(cuerpo.retro)) throw fallo(400, 'La retroalimentación es «completa» o «calificacion»');
      cambios.retro = cuerpo.retro;
    }
    if (cuerpo.autorrevision !== undefined) {
      if (typeof cuerpo.autorrevision !== 'boolean') throw fallo(400, '«autorrevision» debe ser true o false');
      cambios.autorrevision = cuerpo.autorrevision;
    }
    if (cuerpo.asistente !== undefined) {
      if (typeof cuerpo.asistente !== 'boolean') throw fallo(400, '«asistente» debe ser true o false');
      exigirParte(ev, 'practica');
      cambios.asistente = cuerpo.asistente;
    }
    if (cuerpo.minutosExtra !== undefined) {
      // El tablero de la plataforma lo manda como texto (sale de una lista).
      const n = typeof cuerpo.minutosExtra === 'string' && /^\d+$/.test(cuerpo.minutosExtra) ? Number(cuerpo.minutosExtra) : cuerpo.minutosExtra;
      if (!Number.isInteger(n) || n < 0 || n > MAX_MINUTOS_EXTRA) throw fallo(400, `Los minutos extra van de 0 a ${MAX_MINUTOS_EXTRA}`);
      cambios.minutosExtra = n;
    }
    return almacen.configurar(ev.id, cambios);
  }

  // Todo lo de un alumno: respuestas con su retro, la rúbrica completa, su
  // cuenta para verla en la consola en solo lectura y la bitácora.
  app.get(
    '/api/docente/detalle',
    soloDocente((req, res, { query }) => {
      const ev = evaluacionPedida(query.evaluacion);
      const a = idValido(query.alumno) ? almacen.alumnoFundido(query.alumno) : null;
      if (!a) return enviarJson(res, 404, { error: 'No encontré a ese alumno' });
      const ahora = Date.now();
      const fila = filaAlumno(ev, a, ahora);

      let teoria = null;
      if (tieneParte(ev, 'teoria')) {
        const e = almacen.entregaDe(a, ev.id, 'teoria');
        teoria = { ...fila.teoria, resultado: e ? resultadoTeoria(ev, e, 'completa') : null, salidasLista: salidasDe(a, ev, 'teoria', e) };
      }

      let practica = null;
      if (tieneParte(ev, 'practica')) {
        const e = almacen.entregaDe(a, ev.id, 'practica');
        const copia = almacen.copiaDe(a, ev.id);
        const inicio = almacen.inicio(a, ev.id, 'practica');
        const identidad = e?.identidad ?? copia?.identidad ?? inicio?.identidad ?? { nombre: a.nombre, matricula: a.matricula };
        const cuenta = e?.estado ?? copia?.estado ?? null;
        let enCurso = null;
        if (!e && copia && hayRubrica(ev.lab)) {
          try {
            enCurso = calificarCuenta(ev.lab, copia.estado, identidad).resultado;
          } catch {
            enCurso = null;
          }
        }
        let datos = null;
        try {
          datos = datosDe(identidad);
        } catch {
          datos = null;
        }
        practica = {
          ...fila.practica,
          resultado: e ? resultadoPractica(ev, e, 'completa') : null,
          enCurso,
          identidad,
          datos,
          cuenta,
          // De dónde salió la cuenta que se muestra: la entregada o la última copia.
          fuente: e?.estado ? 'entrega' : copia ? 'copia' : null,
          guardado: copia?.hora ?? null,
          bitacora: Array.isArray(cuenta?.bitacora) ? cuenta.bitacora : [],
          asistente: conversacionPanel(a, ev, e),
          salidasLista: salidasDe(a, ev, 'practica', e),
          datosDeOtros: datosDeOtrosDe(ev, a, { forzar: true })
        };
      }

      enviarJson(res, 200, { evaluacion: configPanel(ev), alumno: fila, teoria, practica, generado: new Date(ahora).toISOString() });
    })
  );

  app.delete(
    '/api/docente/entregas/:alumnoId',
    soloDocente((req, res, { params, query }) => {
      const ev = evaluacionPedida(query.evaluacion);
      const parte = query.parte;
      if (parte !== 'teoria' && parte !== 'practica') throw fallo(400, 'Indica la parte: teoria o practica');
      exigirParte(ev, parte);
      if (!almacen.borrarEntrega(params.alumnoId, ev.id, parte)) return enviarJson(res, 404, { error: 'Ese alumno no tenía entrega en esa parte' });
      enviarJson(res, 200, { borrada: true });
    })
  );

  app.get(
    '/api/docente/datos.csv',
    soloDocente((req, res, { query }) => {
      const ev = evaluacionPedida(query.evaluacion);
      const grupo = grupoPedido(query);
      const fecha = (iso) => (iso ? new Date(iso).toLocaleString('es-MX', { timeZone: ZONA_HORARIA }) : '');
      const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const conTeoria = tieneParte(ev, 'teoria');

      // Las columnas de tareas salen de las entregas (todas usan la misma rúbrica).
      const tareas = new Map();
      for (const e of almacen.entregas(grupo, ev.id, 'practica')) {
        for (const t of e.tareas ?? []) if (!tareas.has(t.id)) tareas.set(t.id, t);
      }

      const encabezado = [
        'nombre',
        'matricula',
        'grupo',
        'evaluacion',
        ...(conTeoria ? ['teoria_aciertos', 'teoria_total', 'teoria_porcentaje', 'teoria_folio', 'teoria_inicio', 'teoria_entregada'] : []),
        ...[...tareas.values()].map((t) => (t.bono ? `practica_${t.id} (bono opcional, hasta +${t.puntos})` : `practica_${t.id} (de ${t.puntos})`)),
        'practica_puntos',
        'practica_total',
        'practica_folio',
        'practica_inicio',
        'practica_entregada',
        'preguntas_al_asistente',
        'salidas_de_la_pestana',
        'minutos_fuera',
        'datos_de_otro_alumno',
        'combinada_porcentaje',
        'calificacion'
      ];

      const filas = almacen
        .alumnos(grupo)
        .sort((a, b) => a.grupo.localeCompare(b.grupo) || a.nombre.localeCompare(b.nombre, 'es'))
        .map((a) => {
          const t = conTeoria ? almacen.entregaDe(a, ev.id, 'teoria') : null;
          const p = almacen.entregaDe(a, ev.id, 'practica');
          const porcentajes = {};
          if (t) porcentajes.teoria = pct(t.aciertos, t.total);
          if (p) porcentajes.practica = pct(p.obtenidos, p.total);
          const comb = combinada(ev, porcentajes);
          const puntosTarea = new Map((p?.tareas ?? []).map((x) => [x.id, x.obtenidos]));
          // Las salidas de las dos partes juntas; los datos de otros, con su nombre y grupo.
          const salidas = ['teoria', 'practica']
            .filter((x) => tieneParte(ev, x) && almacen.inicio(a, ev.id, x))
            .map((x) => resumenSalidas(salidasDe(a, ev, x, x === 'teoria' ? t : p)));
          const otros = almacen.inicio(a, ev.id, 'practica') || p ? datosDeOtrosDe(ev, a) : [];
          return [
            a.nombre,
            a.matricula,
            a.grupo,
            ev.titulo,
            ...(conTeoria ? [t?.aciertos ?? '', t?.total ?? '', porcentajes.teoria ?? '', t?.folio ?? '', fecha(t?.inicio), fecha(t?.fin)] : []),
            ...[...tareas.keys()].map((id) => (p ? puntosTarea.get(id) ?? 0 : '')),
            p?.obtenidos ?? '',
            p?.total ?? '',
            p?.folio ?? '',
            fecha(p?.inicio),
            fecha(p?.fin),
            preguntasDe(conversacionPanel(a, ev, p)) || '',
            salidas.length ? salidas.reduce((s, x) => s + x.veces, 0) : '',
            salidas.length ? Math.round(salidas.reduce((s, x) => s + x.ms, 0) / 6000) / 10 : '',
            otros.map((x) => `${x.nombre} (${x.grupo}): ${x.que} ${x.valor}`).join('; '),
            comb ?? '',
            comb === null ? '' : calificacion10(comb)
          ];
        });

      const csv = [encabezado, ...filas].map((fila) => fila.map(celda).join(',')).join('\n');
      const nombre = `evaluacion-${ev.id}-${(grupo || 'todos').replace(/[^\w-]+/g, '-').toLowerCase()}.csv`;
      // El BOM hace que Excel abra los acentos bien.
      enviarDescarga(res, nombre, 'text/csv; charset=utf-8', String.fromCharCode(0xfeff) + csv);
    })
  );

  /**
   * El diagrama de arquitectura de un alumno para el reporte (8 de diciembre de
   * 2026): el de la cuenta que entregó, con las marcas de su rúbrica. Si no
   * entregó pero el servidor tiene una copia de su avance, el de esa copia, con
   * la rúbrica pasada sobre ella como referencia (lo mismo que ve el docente en
   * la pestaña «Arquitectura»). Null si el laboratorio no tiene diagrama.
   */
  function diagramaDelReporte(ev, a, entrega, resultado) {
    if (!tieneDiagrama(ev.lab)) return null;
    const deLaLista = { nombre: a.nombre, matricula: a.matricula };
    try {
      if (entrega) {
        return diagramaReporte({ lab: ev.lab, datos: datosDe(entrega.identidad ?? deLaLista), cuenta: entrega.estado, tareas: resultado?.tareas ?? null, fuente: 'entrega' });
      }
      const copia = almacen.copiaDe(a, ev.id);
      if (!copia?.estado) return null;
      const identidad = copia.identidad ?? almacen.inicio(a, ev.id, 'practica')?.identidad ?? deLaLista;
      let tareas = null;
      if (hayRubrica(ev.lab)) {
        try {
          tareas = calificarCuenta(ev.lab, copia.estado, identidad).resultado.tareas;
        } catch {
          tareas = null;
        }
      }
      return diagramaReporte({ lab: ev.lab, datos: datosDe(identidad), cuenta: copia.estado, tareas, fuente: 'copia', guardado: copia.hora });
    } catch {
      return null;
    }
  }

  // El reporte de evidencia (src/reporte.js): un HTML para imprimir o guardar
  // en PDF con todo lo que revisó la rúbrica de cada alumno. Del grupo, o de
  // un solo alumno con ?alumno=.
  app.get(
    '/api/docente/reporte',
    soloDocente((req, res, { query }) => {
      const ev = evaluacionPedida(query.evaluacion);
      const grupo = grupoPedido(query);
      let lista;
      if (query.alumno) {
        const a = idValido(query.alumno) ? almacen.alumnoFundido(query.alumno) : null;
        if (!a) return enviarJson(res, 404, { error: 'No encontré a ese alumno' });
        lista = [a];
      } else {
        lista = almacen.alumnos(grupo).sort((a, b) => a.grupo.localeCompare(b.grupo) || a.nombre.localeCompare(b.nombre, 'es'));
      }
      const ahora = Date.now();
      const alumnos = lista.map((a) => {
        const fila = filaAlumno(ev, a, ahora);
        const t = tieneParte(ev, 'teoria') ? almacen.entregaDe(a, ev.id, 'teoria') : null;
        const p = tieneParte(ev, 'practica') ? almacen.entregaDe(a, ev.id, 'practica') : null;
        let datos = null;
        try {
          datos = p ? datosDe(p.identidad ?? { nombre: a.nombre, matricula: a.matricula }) : null;
        } catch {
          datos = null;
        }
        const resultado = p ? resultadoPractica(ev, p, 'completa') : null;
        // La bitácora de la consola: la de la cuenta entregada o, si no entregó, la de su última copia.
        const cuenta = p?.estado ?? (fila.practica ? almacen.copiaDe(a, ev.id)?.estado : null);
        return {
          ...fila,
          teoria: fila.teoria && { ...fila.teoria, resultado: t ? resultadoTeoria(ev, t, 'completa') : null, salidasLista: salidasDe(a, ev, 'teoria', t) },
          practica: fila.practica && {
            ...fila.practica,
            resultado,
            datos,
            conversacion: p ? conversacionPanel(a, ev, p) : [],
            diagrama: diagramaDelReporte(ev, a, p, resultado),
            salidasLista: salidasDe(a, ev, 'practica', p),
            datosDeOtros: datosDeOtrosDe(ev, a, { forzar: true }),
            bitacora: Array.isArray(cuenta?.bitacora) ? cuenta.bitacora : [],
            bitacoraDe: p?.estado ? 'entrega' : cuenta ? 'copia' : null
          }
        };
      });
      const html = reporteHtml({
        materia: MATERIA,
        ev,
        alumnos,
        grupo: alumnos.length === 1 && query.alumno ? alumnos[0].grupo : grupo,
        generado: new Date(ahora).toISOString(),
        zona: ZONA_HORARIA,
        maxPreguntas: almacen.config(ev.id).asistente ? maxPreguntas(ev) : 0
      });
      const nombre = `reporte-${ev.id}-${(query.alumno ? alumnos[0].matricula || alumnos[0].nombre : grupo || 'todos').replace(/[^\w-]+/g, '-').toLowerCase()}.html`;
      // En línea, no como descarga: el docente lo ve y lo imprime en la misma pestaña.
      res.writeHead(200, {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Length': Buffer.byteLength(html),
        'Content-Disposition': `inline; filename="${nombre}"`,
        'Cache-Control': 'no-store'
      });
      res.end(html);
    })
  );

  // ------------------------------------------------ tablero de la plataforma

  // El tablero docente de la plataforma (/docente) junta en una página lo que
  // más se mueve en clase de todos los módulos. Aquí le damos lo nuestro con
  // su formato común: indicadores ya escritos como texto y, por evaluación,
  // interruptores y selecciones. Los ids de control son «<evaluación>:<campo>»
  // y el cambio pasa por configurarEvaluacion, igual que desde el panel.
  const OPCIONES_RETRO = [
    { valor: 'completa', etiqueta: 'Completa' },
    { valor: 'calificacion', etiqueta: 'Solo calificación' }
  ];
  const MINUTOS_EXTRA_TABLERO = [0, 5, 10, 15, 20, 30, 45, 60];
  const cifra = (n) => n.toLocaleString('es-MX');

  /** Los controles de una evaluación, en el orden en que los ve el docente. */
  function controlesDe(ev) {
    const cfg = almacen.config(ev.id);
    const soloLab = tipoDe(ev) !== 'evaluacion' && !tieneParte(ev, 'teoria');
    const controles = [];
    // Una parte en preparación no se ofrece: nadie la abre por accidente.
    if (tieneParte(ev, 'teoria') && disponible(ev, 'teoria')) {
      controles.push({ id: `${ev.id}:teoria`, tipo: 'interruptor', etiqueta: 'Parte teórica abierta', valor: cfg.teoria.abierta });
    }
    if (tieneParte(ev, 'practica') && disponible(ev, 'practica')) {
      controles.push({
        id: `${ev.id}:practica`,
        tipo: 'interruptor',
        etiqueta: soloLab ? 'Laboratorio abierto' : 'Parte práctica abierta',
        valor: cfg.practica.abierta
      });
    }
    if (tieneParte(ev, 'practica')) {
      controles.push(
        {
          id: `${ev.id}:asistente`,
          tipo: 'interruptor',
          // Sin ANTHROPIC_API_KEY, prenderlo no hace nada: que se note.
          etiqueta: hayLlave() ? 'Asistente de IA' : 'Asistente de IA (falta la llave en el servidor)',
          valor: cfg.asistente
        },
        { id: `${ev.id}:autorrevision`, tipo: 'interruptor', etiqueta: 'Revisar mi avance', valor: cfg.autorrevision }
      );
    }
    controles.push({ id: `${ev.id}:retro`, tipo: 'seleccion', etiqueta: 'Retroalimentación', valor: cfg.retro, opciones: OPCIONES_RETRO });
    // Tiempo extra para todos: el reloj de cada alumno lo suma en vivo.
    const extras = [...new Set([...MINUTOS_EXTRA_TABLERO, cfg.minutosExtra])].sort((x, y) => x - y);
    controles.push({
      id: `${ev.id}:minutosExtra`,
      tipo: 'seleccion',
      etiqueta: 'Minutos extra en el reloj',
      valor: String(cfg.minutosExtra),
      opciones: extras.map((n) => ({ valor: String(n), etiqueta: n ? `+${n} min` : 'Sin extra' }))
    });
    return controles;
  }

  /** Todo el tablero: barato de calcular, el tablero lo pide seguido. */
  function tablero() {
    const ahora = Date.now();
    const alumnos = almacen.alumnos(null);
    const activo = (a) => a.ids.some((id) => ahora - (vistos.get(id) ?? 0) < VENTANA_ACTIVO_MS);
    let abiertas = 0;

    const grupos = EVALUACIONES.map((ev) => {
      const cfg = almacen.config(ev.id);
      const partes = ['teoria', 'practica'].filter((p) => tieneParte(ev, p));
      if (partes.some((p) => cfg[p].abierta && disponible(ev, p))) abiertas++;
      const nombre = { teoria: 'teórica', practica: 'práctica' };
      const indicadores = partes.map((p) => ({
        etiqueta: partes.length > 1 ? `Entregas ${nombre[p]}` : 'Entregas',
        valor: cifra(almacen.entregas(null, ev.id, p).length)
      }));
      if (tieneParte(ev, 'practica')) {
        // Con el laboratorio abierto y sin entregar: su copia llegó hace poco.
        const trabajando = alumnos.filter((a) => {
          const c = almacen.copiaDe(a, ev.id);
          return c && ahora - new Date(c.hora).getTime() < VENTANA_ACTIVO_MS && !almacen.entregaDe(a, ev.id, 'practica');
        }).length;
        indicadores.push({ etiqueta: 'Trabajando ahora', valor: cifra(trabajando) });
      }
      const preparacion = partes.some((p) => !disponible(ev, p));
      return {
        titulo: ev.titulo,
        detalle: `${ev.fechaTexto}${preparacion ? ' · en preparación' : ''}`,
        indicadores,
        enlace: `docente.html#${ev.id}`,
        controles: controlesDe(ev)
      };
    });

    return {
      modulo: 'evaluacion',
      titulo: 'Evaluación AWS',
      panel: 'docente.html',
      indicadores: [
        { etiqueta: 'Alumnos con perfil', valor: cifra(alumnos.length) },
        { etiqueta: 'Activos ahora', valor: cifra(alumnos.filter(activo).length) },
        { etiqueta: 'Evaluaciones abiertas', valor: cifra(abiertas) }
      ],
      grupos
    };
  }

  app.get(
    '/api/docente/tablero',
    soloDocente((req, res) => enviarJson(res, 200, tablero()))
  );

  app.put(
    '/api/docente/tablero',
    soloDocente(async (req, res) => {
      const cuerpo = await leerJson(req);
      const id = typeof cuerpo?.control === 'string' ? cuerpo.control : '';
      const ev = evaluacionDe(id.slice(0, id.lastIndexOf(':')));
      const control = ev && controlesDe(ev).find((c) => c.id === id);
      if (!control) return enviarJson(res, 400, { error: 'Ese control no existe' });
      const valor = cuerpo.valor;
      if (control.tipo === 'interruptor' && typeof valor !== 'boolean') {
        return enviarJson(res, 400, { error: `«${control.etiqueta}» solo acepta true o false` });
      }
      if (control.tipo === 'seleccion' && !control.opciones.some((o) => o.valor === valor)) {
        return enviarJson(res, 400, { error: `Esa opción no existe en «${control.etiqueta}»` });
      }
      configurarEvaluacion(ev, { [id.slice(id.lastIndexOf(':') + 1)]: valor });
      enviarJson(res, 200, tablero());
    })
  );

  app.get('/salud', (req, res) => enviarJson(res, 200, { ok: true, motor: almacen.motor }));

  // ----------------------------------------------------------- el manejador

  return async function manejar(req, res, next) {
    try {
      if (await app.atender(req, res)) return;
      if (await estaticos(req, res)) return;
      if (req.url.startsWith('/api/')) return enviarJson(res, 404, { error: 'No existe esa ruta' });
      // Montado, lo que no es nuestro lo decide la plataforma; suelto, es un 404.
      if (next) return next();
      enviarJson(res, 404, { error: 'No encontrado' });
    } catch (e) {
      if (!e.estado) console.error(e);
      if (res.headersSent) return res.end();
      enviarJson(res, e.estado || 500, { error: e.estado ? e.message : 'Algo falló en el servidor' });
    }
  };
}

export const configuracion = { MATERIA, CLAVE_POR_DEFECTO, PUERTO };
