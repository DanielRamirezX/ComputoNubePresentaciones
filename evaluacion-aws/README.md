# Evaluación AWS · simulacros, simulador y examen final

Módulo de la plataforma (secciones **Simulador AWS** y **Evaluación**, montado
en `/m/evaluacion/`) con las evaluaciones de la Ruta AWS y el simulador donde
los alumnos practican. Las evaluaciones de octubre cubren las sesiones 1 a 4:
fundamentos y EC2, identidad y seguridad, redes y almacenamiento.

| Evaluación | Fecha | Parte teórica | Parte práctica |
|---|---|---|---|
| Simulacro 1 | martes 20 de octubre de 2026 | 5 casos de negocio, 25 preguntas, 45 min | «La cafetería El Grano de Oro»: construir desde cero |
| Simulacro 2 | viernes 23 de octubre de 2026 | 5 casos **distintos**, 25 preguntas, 45 min; más sencilla que la del simulacro 1 | «Veterinaria Patitas»: diagnosticar y reparar, con pistas generales (sin la ruta de clics) |
| Examen bimestral | martes 27 de octubre de 2026 | — (la aplica el docente) | «Ferretería Don Beto»: red, servidor, disco, S3 e IAM (sin NACL), con pistas generales; la subred privada es bono opcional (máx. 100) |

- Cada laboratorio está pensado para durar **máximo 60 minutos**.
- **Toda pregunta y todo punto de la rúbrica tienen retroalimentación**, tanto
  si se acierta como si se falla.
- En el simulacro, la calificación combinada pesa 60 % la teórica y 40 % la práctica.
- Los laboratorios se hacen en una **consola de AWS simulada**: modo oscuro,
  con EC2, VPC, S3 e IAM. Funciona sin cuenta de AWS y sin internet.
  - Los mensajes de error son los de AWS, en inglés.
  - La prueba «¿abre la página?» sigue el camino real del paquete: DNS, IP
    pública, Internet Gateway, ruta, NACL, security group y el servidor que
    instaló el user data.
- Cada alumno recibe datos propios a partir de su matrícula: su red
  `10.X.0.0/16`, el sufijo de su bucket y «la IP de su casa». Copiar la
  configuración del vecino no sirve.

## El simulador AWS (noviembre de 2026)

En la plataforma, la tarjeta **Simulador AWS** abre `#/simulador`, una página
con cuatro bloques (el diseño completo está en `SIMULADOR.md`):

1. **Consola libre.** Una cuenta nueva de la consola simulada, sin tareas ni
   calificación, para practicar lo que quieran. Vive solo en el navegador del
   alumno (`localStorage`, clave `evaluacion-aws:libre-<perfil>`): el servidor
   no la recibe y el panel no la ve. Trae «Reiniciar mi cuenta» y «Descargar /
   Cargar mi cuenta» (un JSON) para seguir en otro equipo, y un panel de
   **Ideas para practicar**: 21 retos cortos por servicio (EC2, VPC, S3, IAM,
   RDS, DynamoDB, Auto Scaling, CloudWatch, SQS, Lambda, Billing…), con los
   datos del alumno y una palomita cuando parece que ya lo hizo. Funciona aunque
   el servidor no conteste.
2. **Laboratorios de sesión** (`lab-s5`, `lab-s6`, `lab-s7`): la versión de
   simulador del laboratorio de cada sesión. El alumno elige si lo hace en
   DataCamp o aquí; aquí se califica solo.
3. **Prácticas integradoras** (`practica-1` … `practica-5`, sesiones 9 a 13).
4. **Examen final** (`final`): solo aparece cuando lo abres.

Antes de todo eso, el primer grupo es el de los **simulacros del examen
final** (`simulacro-final-1`, algo difícil, y `simulacro-final-2`, fácil; ver
abajo). Siempre se ve, con candado mientras está cerrado.

Cada entrada de `src/evaluaciones.js` tiene un **`tipo`** que decide cómo se
comporta:

| tipo | ids | Arranca abierto | Minutos (máx.) | Tareas | Entrega |
|---|---|---|---|---|---|
| `evaluacion` | `simulacro-1`, `simulacro-2`, `bimestral` | como en octubre | 60 | 4 a 6 | como en octubre |
| `laboratorio` | `lab-s5`, `lab-s6`, `lab-s7` | **sí** (solo práctica) | 55 | 4 a 7 + bono | queda como evidencia; después, «Intentar de nuevo» |
| `practica` | `practica-1` … `practica-5` | no: la abres en clase | 100 | 5 a 9 + bono | una entrega y luego intentos; asistente opcional (10 preguntas) |
| `simulacro` | `simulacro-final-1`, `simulacro-final-2` | **sí** (lo puedes cerrar en el panel) | 60 (solo práctica) | 4 a 8 + bono | cuenta la primera entrega y luego intentos; sin pistas, con diagrama, «Revisar mi avance» y el asistente como guía (10 preguntas) |
| `teorico` | `simulacro-teorico-1`, `simulacro-teorico-2` | **sí** (lo puedes cerrar en el panel) | 50 (solo teórica, 8 casos × 5) | — | cuenta la primera entrega y luego intentos; van aparte de los simulacros prácticos (el alumno decide por cuál empieza) |
| `final` | `final` | no: lo abres el día del examen | práctica 60 (la teórica la aplicas en Blackboard, fuera de la plataforma) | 5 a 8 + bono | una sola, sin intentos; como el simulacro 2: sin pistas, con diagrama, «Revisar mi avance» y el asistente como guía (5 preguntas); al entregar, solo la calificación (cámbiala a completa cuando todos terminen) |

Mientras un laboratorio, una práctica o el banco del final no existan, su
tarjeta dice **«En preparación»**: nadie lo puede abrir por accidente y nada
truena. En las tarjetas de los laboratorios de sesión y las prácticas, el
alumno ve «vas en X de Y tareas» (solo si «Revisar mi avance» está prendido);
la Ruta lo lee de `api/estado` (`partes.practica.avance`).

**Si no terminan en clase, se llevan su avance.** En los laboratorios de sesión
y las prácticas (no en el final ni en las evaluaciones de octubre), el alumno
tiene **«Descargar mi avance»**: baja un archivo `avance-<id>-<fecha>-<hora>.json`
con su cuenta de la consola. La siguiente vez pulsa **«Cargar mi avance»** (en
la pantalla de «antes de empezar», o «Cargar un avance» al pie del panel de
instrucciones) y sigue donde se quedó, aunque sea en otro equipo o Render haya
borrado el disco. El botón de descarga está al pie del panel, en el aviso rojo
que sale cuando cierras el laboratorio y en la página del laboratorio (también
cerrado, mientras el avance siga en ese equipo). Todo ocurre en el navegador
(`public/app.js`, «el avance, en un archivo»): el servidor solo recibe la cuenta
cargada como una copia más. El archivo solo sirve para **ese** laboratorio y
para **ese** alumno: el número de cuenta sale de su matrícula, igual que los
datos de sus tareas, así que el avance de un compañero se rechaza. Pídeles que
se lo manden por correo o lo suban a su nube: la carpeta de Descargas de un
equipo del salón no es de fiar.

**El diagrama de la arquitectura.** En las prácticas integradoras y el final, la
barra del laboratorio trae el botón **«Arquitectura»** (con un contador, p. ej.
`7/23`): abre un modal con el diagrama de lo que el alumno debe montar, marcado
pieza por pieza con *Falta* / *Hecho, sin revisar* y, si «Revisar mi avance»
está prendido, *Le falta algo* (con los puntos de la rúbrica que fallan) o
*Listo*. Con la autorrevisión apagada (la puedes apagar en el final) solo marca
lo que ya existe en la cuenta y lo dice. Cada diagrama es `LAB.arquitectura(datos)` en
`public/labs/<id>.js`; el núcleo que lo valida y lo dibuja es
`public/arquitectura.js` y el modal, `public/arquitectura-modal.js`. Un
laboratorio sin diagrama no muestra el botón. El contrato completo está en
`SIMULADOR.md` §6.6; para ver un diagrama sin abrir la app:
`npm run diagrama -- practica-1 --estado solucion --revision`.

**Los simulacros del examen final (24 de noviembre de 2026).** Dos ensayos de
60 minutos para promediarlos y armar un final justo: uno algo difícil y otro
fácil. El alumno monta la infraestructura completa de un caso **sin la guía
paso a paso**: sus tareas no traen «¿Dónde se hace?» y la retro de «Revisar mi
avance» solo dice qué se ve en su cuenta y por qué no cumple, sin la ruta de
clics. **Cómo se resolvía** cada punto (el `COMO` de su rúbrica) lo ve solo
después de entregar, y solo en lo que no cumplió. Se conservan el botón
«Arquitectura» y «Revisar mi avance». El **asistente** es un guía: le explica
qué pide la tarea y qué concepto la resuelve, y le dice si va por buen camino,
pero no le dice en qué pantalla ni con qué valores se hace. No hay «Descargar
mi avance» (es un ensayo cronometrado). En el panel, el **comparativo de los
simulacros** pone los dos lado a lado por alumno (porcentaje, minutos y
promedio de los dos) con su CSV (`api/docente/simulacros` y
`api/docente/simulacros.csv`). Los casos: el 1, «Agroservicios El Surco atiende
la temporada de siembra» (cuenta casi vacía, siete tareas que dicen la
necesidad y dejan deducir la opción); el 2, «Marea Alta recibe los pedidos de
Cuaresma» (cuenta a medio terminar, cinco tareas que nombran el servicio y la
opción). El 1 de diciembre, con lo que se midió en el simulacro 1 (nadie lo
terminó en la hora: promedio de 40 de 100), el 2 se aligeró: la launch
template ya viene hecha y la base ya no pide días de respaldo. Detalle en
`SIMULADOR.md` §6.7.

**Los simulacros teóricos del examen final (1 de diciembre de 2026).** Dos
ensayos de la parte teórica, cada uno con 8 casos de negocio y 40 preguntas de
opción múltiple en 50 minutos (el 1 algo difícil, el 2 fácil). Son
evaluaciones **aparte** de los simulacros prácticos, con su propia tarjeta: el
alumno decide si empieza por el práctico o por el teórico, y no hay
calificación combinada. Al elegir uno en el panel sale su propio comparativo,
«Los dos simulacros teóricos, lado a lado». **La teórica del examen final no
está en la plataforma:** la aplicas por tu cuenta, y la evaluación `final`
quedó solo con su parte práctica. Detalle en `SIMULADOR.md` §6.8.

**El examen final (rearmado el 7 de diciembre de 2026).** La parte práctica
(`final`) es «Envíos Huasteca rastrea sus paquetes en diciembre», armada sobre
el plano del **simulacro final 2**: un proveedor dejó la mudanza a medias (red,
balanceador, grupos de seguridad, rol, plantilla y tema de SNS ya existen) y
el alumno la termina en 60 minutos con cinco tareas y un bono: cerrar las
puertas que quedaron abiertas (12), los servidores con Auto Scaling (28), la
base de las guías (22), el bucket de evidencias (11), la alarma y el
presupuesto (27) y, de bono, el escalado por CPU (8). Va en las mismas
condiciones del simulacro 2 (sin pistas, con diagrama, «Revisar mi avance» que
diagnostica sin dar la receta y el asistente como guía, con 5 preguntas), pero
con **una sola entrega** y solo la calificación al entregar. Arranca cerrado:
lo abres en el panel el día del examen, y ahí mismo puedes apagar «Revisar mi
avance» o el asistente. Cada despliegue en Render lo vuelve a cerrar.

**La teórica del final va en Blackboard.** El banco listo para importar
(`Banco_Examen_Final_Teorico_Computo_en_la_Nube_QTI.zip`: QTI 2.1, 40
preguntas de opción múltiple al estilo CLF-C02, cada una con el contexto de su
caso y su retroalimentación), su clave y el generador
(`generar-qti-final.py`) viven en `blackboard/`, una carpeta **local**: no se
sube al repositorio (`.gitignore` la deja fuera) y solo está en el equipo del
docente. Detalle en `SIMULADOR.md` §6.9.

En el panel, el selector agrupa por tipo y trae **«Resumen del simulador»**:
todos los laboratorios, prácticas y el final en una tabla (abierto o cerrado,
cuántos trabajan ahora, empezaron · en curso · entregaron y el promedio). «Ver»
abre ese laboratorio con la tabla en vivo de siempre.

## Cómo se usa en clase

1. Abre el **panel docente**: `…/m/evaluacion/docente`. También hay un botón en
   el panel de la Ruta AWS. La clave es la misma `CLAVE_DOCENTE` de los otros paneles.
   Desde el **tablero docente** de la plataforma (`/docente`) se abren y cierran
   las partes sin entrar aquí: usa `GET/PUT /api/docente/tablero` (controles
   `<evaluación>:teoria|practica|asistente|autorrevision|retro`), y
   `docente.html#<evaluación>` abre el panel en esa evaluación.
2. Elige la evaluación y activa los interruptores **Parte teórica** y **Parte
   práctica**. Mientras estén cerrados, los alumnos ven la tarjeta con candado.
3. Opciones de cada evaluación:
   - **Retroalimentación al entregar:** completa, que muestra qué hicieron
     bien y qué no con su explicación, o solo la calificación. Por omisión es
     completa en las tres evaluaciones.
   - **«Revisar mi avance»:** deja que el alumno califique su laboratorio a
     medio camino. Viene activado en las tres evaluaciones.
   - **Asistente de IA:** un compañero con experiencia al que el alumno le
     pregunta cuando se atora. Ve cómo va su cuenta y lo orienta (dónde buscar,
     qué concepto le falta), pero no le da la respuesta. Hasta 15 preguntas por
     alumno (5 en el bimestral, con `preguntasAsistente` en
     `src/evaluaciones.js`). Viene prendido en el Simulacro 2 y en el
     bimestral. En el
     panel, «Ver» → «Asistente» muestra la conversación completa, y el CSV
     trae cuántas preguntas hizo cada quien.
4. Los alumnos entran desde la tarjeta de la sección Evaluación de la
   plataforma (los simulacros) o desde **Simulador AWS** (laboratorios de
   sesión, prácticas y el final).
5. En el panel ves en vivo:
   - quién empezó y quién entregó;
   - cuántas tareas lleva cada alumno;
   - su consola en modo de solo lectura, con su bitácora;
   - **avisos de posible copia** junto a su nombre (desde el 8 de diciembre
     de 2026): en rojo, si en su cuenta aparecen el sufijo, la matrícula, la IP
     de casa o el número de cuenta de **otro alumno**; en gris o naranja,
     cuántas veces salió de la pestaña y cuánto tiempo estuvo fuera (en
     exámenes y simulacros, salidas de 2 segundos o más, con la hora del
     servidor; el alumno lo sabe desde las instrucciones). «Ver» → «Avisos»
     dice dónde apareció cada dato y cuándo salió. Son indicios para revisar,
     no pruebas (`src/integridad.js`).

   Puedes borrar una entrega para que el alumno repita.

   **Minutos extra:** en el control de la evaluación, «+5», «+10», «−5» y
   «Quitar» suman o restan minutos al reloj de **todos** los alumnos en vivo,
   también de quien ya va a la mitad: les llegan en unos segundos con un aviso
   y el reloj muestra «+N min». El tablero de la plataforma tiene la misma
   lista. Como todo lo del panel, un reinicio de Render lo regresa a cero.

   En los **simulacros**, quien ya entregó una parte puede **repetirla para
   practicar** («Intentar de nuevo»), las veces que quiera y aunque la parte
   ya esté cerrada. Solo cuenta la primera entrega: los intentos se califican
   con la misma retroalimentación, pero no se guardan ni aparecen en el panel
   ni en el CSV. El bimestral no se puede repetir.
6. **Al terminar cada clase, descarga el CSV.** Render borra el disco cada vez
   que reinicia el servidor. Cada alumno guarda en su navegador un comprobante
   firmado de su entrega, y la vuelve a subir sola si el servidor la perdió.
   Aun así, el CSV es tu respaldo. Descarga también el **reporte de evidencia**
   (o, desde «Ver», el de un solo alumno): un HTML para imprimir o guardar en
   PDF con cada punto que revisó la rúbrica, cumplido o no, con su
   explicación, y la conversación con el asistente (`src/reporte.js`). En los
   laboratorios con diagrama (prácticas, simulacros del final y examen final)
   cada alumno lleva además **su diagrama de arquitectura** en una hoja
   horizontal: la cuenta que entregó, con la marca de la rúbrica en cada pieza
   (Listo, Le falta algo, Falta), lo que configuró y, en rojo, dónde se corta
   el tráfico. Quien no entregó sale con el diagrama de su última copia
   guardada, como referencia (`src/reporte-diagrama.js`). Cada alumno lleva
   también sus **avisos de integridad** (salidas de la pestaña y datos de otro
   alumno en su cuenta) y la **bitácora completa** de su consola, y el resumen
   del principio tiene una columna «Avisos».

> En Render hay que definir `CLAVE_DOCENTE`. Con la clave por defecto
> (`cambiame`), cualquiera podría entrar al panel y falsificar comprobantes.
>
> Para el asistente, define también `ANTHROPIC_API_KEY` (una llave de
> console.anthropic.com con saldo). Sin ella el asistente no aparece aunque
> esté prendido, y el panel lo avisa. Cada pregunta cuesta alrededor de
> 0.015 USD.

## Correr y verificar

```bash
npm start            # suelto, en http://localhost:3000
npm run verificar    # bancos, rúbricas y laboratorios
```

El módulo no tiene dependencias de npm, así que Render lo monta sin instalar
nada. Los datos se guardan en `data/` o en `DATA_DIR`.

`npm run verificar` comprueba que:
- los bancos de los simulacros tienen 5 casos y 25 preguntas; un banco con
  `export const REGLAS` usa las suyas (los de los simulacros teóricos del final
  deben declararlas: 8 casos × 5 preguntas, 50 minutos);
- la clave está balanceada y no se filtra;
- cada opción tiene su retro;
- en cada laboratorio, la solución da 100 y la cuenta inicial da casi 0, con
  los minutos y el número de tareas que pide su tipo;
- en los simulacros del examen final: sin pistas, con diagrama, `COMO` con una
  entrada por cada punto de la rúbrica y ninguna retro con receta («→»,
  «clic», «pestaña», «botón», «menú»);
- la rúbrica califica bien unos 30 escenarios de errores típicos para cinco alumnos distintos;
- el catálogo de repaso (`src/repaso.js`) sale solo de la Ruta
  (`curso-aws-practitioner/public/contenido.js`) y las láminas que usan las
  referencias de octubre siguen ahí;
- las pruebas del modelo de la consola (`src/pruebas/`);
- una prueba de humo del servidor: todas las rutas del alumno y del panel en
  todas las evaluaciones, también las que siguen en preparación (avisos, no fallas).

## Estructura

```
src/
  servidor.js, almacen.js, firma.js   API, almacén JSON y comprobantes firmados (HMAC)
  evaluaciones.js                     las evaluaciones, su tipo y su configuración por omisión
  repaso.js                           dónde repasar cada punto (derivado de la Ruta AWS)
  calificar.js, estadisticas.js       rúbrica + avance del reloj; resúmenes del panel
  teoria/                             bancos teóricos (casos, preguntas, retro por opción)
  rubricas/                           una rúbrica por laboratorio (solo vive en el servidor)
public/
  index.html, app.js, estilos.css     lado del alumno
  docente.html, docente.js            panel docente
  labs/                               definición pública de cada laboratorio (sin rúbrica)
  consola/                            la consola simulada
    modelo.js                         estado de la cuenta y acciones (puro: lo usa el servidor)
    red.js                            ¿abre la página? y el System log (puro)
    consola.js, ui.js, consola.css    marco y componentes (ver NUCLEO.md)
    modelo/                           un archivo por servicio nuevo (RDS, ELB, CloudWatch…)
    servicios/                        las pantallas de cada servicio
```

- `DISENO.md` tiene los contratos entre las piezas: estado, consola,
  laboratorios, bancos y API. `SIMULADOR.md`, los del simulador de noviembre.
- `public/consola/NUCLEO.md` explica cómo agregar un servicio a la consola.
