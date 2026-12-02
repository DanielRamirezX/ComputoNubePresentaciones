// Simulacro teórico 1 del examen final (SIMULADOR.md §6.8): 8 casos de negocio
// con 5 preguntas cada uno, 40 preguntas en 50 minutos, al estilo del examen AWS
// Certified Cloud Practitioner (CLF-C02). Es un ensayo de la parte teórica del
// examen final: el alumno lo hace cuando quiera, antes o después del simulacro
// práctico. Cubre todo el temario de la Ruta AWS (sesiones 1 a 13).
//
// Reparto por dominio, cercano a los pesos del CLF-C02: Conceptos 9, Seguridad
// 11, Tecnología 14 y Facturación 6. Por sesión: S1 3 · S2 4 · S3 3 · S4 3 ·
// S5 3 · S6 4 · S7 7 · S8 1 · S9 1 · S10 4 · S11 1 · S12 2 · S13 4. La clave
// está balanceada (10 por letra, sin rachas de tres) y la correcta casi nunca es
// la opción más larga.
//
// Dificultad: algo difícil. Las preguntas piden cruzar dos datos de la historia
// y los distractores son «vecinos» (Savings Plans contra reservadas, Multi-AZ
// contra réplica, GuardDuty contra Detective, KMS contra CloudHSM, Business
// Support+ contra Enterprise…). Los escenarios son nuevos: no copian los de
// final.js, los simulacros de octubre ni los bancos de la Ruta, aunque varios
// conceptos se repitan porque son los que más pregunta el CLF-C02.
//
// `repaso` apunta a la lámina de la Ruta donde se explica el tema (catálogo en
// src/repaso.js). AWS RAM (c7p4) se cuenta en Seguridad y cumplimiento, como
// parte del gobierno de varias cuentas (lección s12-examen).
// La respuesta correcta y la retroalimentación viven solo en el servidor.
// Corre `node src/teoria/verificar-teoria.js` y `npm run verificar` si cambias algo.

import { bancoPublico, calificarBanco } from './comun.js';

export const TEMAS = ['Conceptos de la nube', 'Seguridad y cumplimiento', 'Tecnología y servicios', 'Facturación, precios y soporte'];

export const MINUTOS = 50;

// Las reglas que revisa verificar-teoria.js (las mismas de la teórica del final).
export const REGLAS = {
  casos: 8,
  preguntasPorCaso: 5,
  minutos: MINUTOS,
  temas: TEMAS,
  porTema: {
    'Conceptos de la nube': [9, 10],
    'Seguridad y cumplimiento': [11, 12],
    'Tecnología y servicios': [13, 14],
    'Facturación, precios y soporte': [5, 6]
  },
  sesiones: [0, 13]
};

// Lo que se muestra antes de empezar.
export const CASO = `
  <p>Este es un <strong>simulacro de la parte teórica del examen final</strong>. Igual que en el examen <strong>AWS Certified Cloud Practitioner (CLF-C02)</strong>, cada pregunta describe una situación y te pide la mejor opción. Son <strong>8 casos con 5 preguntas cada uno: 40 preguntas en 50 minutos</strong>, con todo lo que vimos en la Ruta y de los cuatro dominios del examen.</p>
  <ul>
    <li><strong>Lee la historia completa</strong> antes de contestar: casi siempre la respuesta sale de juntar dos datos (qué piden y qué no quieren hacer, cuánto dura, quién lo usa).</li>
    <li>Ojo con las opciones <strong>vecinas</strong>: dos servicios que se parecen, pero solo uno cumple todo lo que pide el caso.</li>
    <li>Si dos opciones funcionan, quédate con la que <strong>cumple todo con menos costo y menos trabajo</strong>.</li>
    <li>Tienes unos <strong>75 segundos por pregunta</strong>: si una se te atora, marca tu mejor opción y sigue. Una pregunta sin contestar cuenta como error.</li>
  </ul>`;

export const CASOS = [
  {
    id: 'c1',
    empresa: 'Autobuses Estrella del Bajío',
    titulo: 'Boletos, GPS y Semana Santa',
    historia: `
      <p><strong>Autobuses Estrella del Bajío</strong> tiene 600 autobuses que salen de Celaya. Antes compraba servidores para aguantar el puente de Semana Santa, y el resto del año sobraban. Ya vende boletos en AWS con un grupo de Auto Scaling, pero las compras suben cada tarde y cada viernes, la hora del pico se mueve con la temporada y, cuando arrancan las instancias nuevas, la página ya se trabó.</p>
      <p>Cada autobús manda su posición por <strong>GPS</strong> con un protocolo propio sobre TCP, que no es web, a una <strong>IP fija</strong> grabada en el aparato. A esos servidores les llega tráfico que nadie reconoce.</p>
      <p>Los servidores de boletos correrán <strong>24/7 los próximos 3 años</strong>, aunque el año que entra parte del sistema pasará a <strong>Fargate y Lambda</strong>.</p>`
  },
  {
    id: 'c2',
    empresa: 'Laboratorio Clínico Vértice',
    titulo: 'Resultados sin esperas',
    historia: `
      <p><strong>Laboratorio Clínico Vértice</strong> tiene 18 sucursales en Mérida y publica sus resultados en un portal. Su contrato con hospitales públicos exige que los datos de los pacientes <strong>no salgan de México</strong>, aunque en otras regiones algunos servicios cuestan menos.</p>
      <p>La base es <strong>Amazon RDS for PostgreSQL</strong>. Cada mañana cientos de médicos consultan resultados y la captura de los químicos se vuelve lenta; ya agrandaron una vez la instancia y el problema volvió.</p>
      <p>Los PDF de resultados se abren mucho el primer mes. Después de un año casi nadie los pide (unas cuantas veces por trimestre), pero cuando un médico pide uno debe abrirse <strong>al instante</strong>; se conservan 5 años.</p>
      <p>El director cree que, como AWS tiene la certificación <strong>ISO 27001</strong>, su portal ya cumple con todo.</p>`
  },
  {
    id: 'c3',
    empresa: 'Muebles Roble Norte',
    titulo: 'La fábrica que se muda por partes',
    historia: `
      <p><strong>Muebles Roble Norte</strong> fabrica comedores y roperos en Chihuahua y los vende en su tienda en línea. Quiere vaciar el centro de datos de la planta en dos años, sistema por sistema.</p>
      <p>La oficina tiene <strong>30 máquinas virtuales en VMware</strong>: su equipo quiere seguir administrándolas con las mismas herramientas de VMware, sin convertirlas en instancias EC2. La tienda usa <strong>MySQL</strong> y pasará a <strong>Aurora MySQL</strong> sin dejar de vender más de unos minutos. El sistema que controla las <strong>máquinas de corte</strong> depende de una tarjeta conectada por cable a ellas: por ahora no se puede mover.</p>
      <p>La directora de finanzas quiere controlar el presupuesto y los riesgos de la mudanza y darle seguimiento al avance. Antes de crear nada, el director quiere saber cuánto costaría la tienda al mes en AWS.</p>`
  },
  {
    id: 'c4',
    empresa: 'Radio Marimba Digital',
    titulo: 'La radio que se escucha en dos países',
    historia: `
      <p><strong>Radio Marimba Digital</strong> transmite desde Tuxtla Gutiérrez por internet y publica sus programas como podcasts en un bucket de S3 de la región de México. Muchos de sus oyentes son <strong>paisanos en Estados Unidos</strong>, que se quejan de que los episodios tardan en empezar.</p>
      <p>Guarda <strong>8 años de episodios</strong>: casi nadie escucha los viejos, pero a veces uno se vuelve viral cuando un invitado se hace famoso, y nadie sabe cuál será; deben sonar al instante. También quiere que cada nota escrita de su sitio tenga su versión en audio.</p>
      <p>En el mes del Festival de la Marimba la factura se disparó, aunque subieron los mismos programas de siempre. Y una de sus instancias empezó a comunicarse con <strong>dominios ligados a ataques</strong>.</p>`
  },
  {
    id: 'c5',
    empresa: 'Ahorro Alcancía',
    titulo: 'Una alcancía con reguladores',
    historia: `
      <p><strong>Ahorro Alcancía</strong> es una app de ahorro de Guadalajara con 300,000 clientes y solo <strong>6 desarrolladores</strong>. La Comisión Nacional Bancaria y de Valores (CNBV) la supervisa.</p>
      <p>Su base <strong>PostgreSQL</strong>, en una sola instancia de RDS, se pone lenta cada quincena. Sus servidores de la API viven en <strong>subredes privadas sin salida a internet</strong> y también usan DynamoDB.</p>
      <p>La CNBV exige que Alcancía decida quién puede usar la llave que cifra los datos y que cada uso quede registrado, pero el equipo <strong>no quiere operar hardware de cifrado</strong>. La app necesita además algunos valores de configuración que no son secretos.</p>
      <p>Si la app se cae, quieren que AWS responda en <strong>menos de una hora</strong>, a cualquier hora, con un presupuesto corto.</p>`
  },
  {
    id: 'c6',
    empresa: 'Constructora Tezontle',
    titulo: 'Obras, cascos y renders',
    historia: `
      <p><strong>Constructora Tezontle</strong> levanta edificios y naves industriales desde Pachuca. Para vender cada proyecto arma <strong>recorridos virtuales en 3D</strong> que se renderizan con tarjetas gráficas.</p>
      <p>Un viernes, un render mal configurado dejó <strong>20 instancias encendidas</strong> todo el fin de semana y nadie se enteró hasta el cierre de mes. Su gasto cambia mucho de un mes a otro según las obras, así que un límite fijo no les sirve. Después del susto quieren trabajar con más orden.</p>
      <p>Las cámaras de cada obra toman fotos cada hora, y la constructora quiere saber si los trabajadores traen <strong>casco</strong>. Además, el respaldo nocturno corre en un servidor EC2 con <strong>llaves de acceso del usuario raíz</strong> que el dueño creó hace años.</p>`
  },
  {
    id: 'c7',
    empresa: 'Colegio Montes Azules',
    titulo: 'Un colegio entre lluvias e inscripciones',
    historia: `
      <p><strong>Colegio Montes Azules</strong> tiene primaria, secundaria y preparatoria en Villahermosa, cada una con su propia cuenta de AWS dentro de la misma organización. Sus <strong>40 maestros</strong> ya usan su cuenta institucional de Microsoft (Entra ID) para todo, y algunos deben entrar a las tres cuentas.</p>
      <p>Sistemas armó la red (VPC y subredes) en una cuenta central y quiere que las tres escuelas lancen sus servidores en esas <strong>mismas subredes</strong>. Para inscripciones pasó de 2 a 6 servidores a mano y los dejó encendidos todo el año, «por si acaso».</p>
      <p>Cuando Protección Civil suspende clases por <strong>inundaciones</strong>, el aviso debe llegar al momento por SMS, por correo y a la app del colegio. La dirección quiere que una consultora de Tabasco, validada por AWS, rediseñe la plataforma.</p>`
  },
  {
    id: 'c8',
    empresa: 'Cervecería Cerro Prieto',
    titulo: 'Cerveza artesanal en línea',
    historia: `
      <p><strong>Cervecería Cerro Prieto</strong> hace cerveza artesanal en Tecate y la vende en su tienda en línea, servida con CloudFront. Por sus permisos solo puede <strong>vender en México</strong>, pero llegan pedidos de otros países, y en cada edición limitada unos bots, desde pocas IP, mandan miles de peticiones por minuto.</p>
      <p>Cada noche corre un programa que cruza ventas e inventario: ya está en una <strong>imagen de contenedor</strong>, tarda unos 40 minutos y hoy vive en un servidor que nadie quiere administrar. Quieren que cada cerveza tenga una nota de cata escrita con IA generativa.</p>
      <p>Antes de diciembre revisarán su tienda contra las buenas prácticas de AWS. Y un socio asegura que, como sus recetas están en S3, con <strong>once nueves</strong>, «la tienda nunca se va a caer».</p>`
  }
];

export const PREGUNTAS = [
  /* ---------------------------------------------- c1 · Autobuses Estrella del Bajío */
  {
    id: 'c1p1',
    caso: 'c1',
    tema: 'Tecnología y servicios',
    sesion: 6,
    concepto: 'Escalado predictivo de Auto Scaling',
    repaso: 's6-elasticidad/2',
    texto: 'Las compras suben todas las tardes y todos los viernes, pero el pico no llega siempre a la misma hora. ¿Qué política de Auto Scaling deja listas las instancias antes del pico, sin que nadie escriba horarios a mano?',
    opciones: [
      {
        texto: 'Seguimiento de objetivo (target tracking)',
        retro: 'Funciona como un termostato: agrega instancias cuando la CPU ya subió. Como tardan en arrancar, llegan tarde, que es justo lo que les pasa hoy.'
      },
      {
        texto: 'Escalado predictivo (predictive)',
        retro: '¡Correcto! El escalado predictivo aprende del tráfico de los días y semanas anteriores y prepara instancias antes del pico que se repite, aunque su hora se mueva un poco. Nadie tiene que escribir ni corregir horarios.'
      },
      {
        texto: 'Escalado programado (scheduled)',
        retro: 'El programado sirve para picos de hora conocida. Aquí la hora del pico cambia con la temporada, así que alguien tendría que estar corrigiendo los horarios a mano.'
      },
      {
        texto: 'Escalado por pasos (step)',
        retro: 'También reacciona después de que la CPU subió: las instancias nuevas seguirían llegando cuando la página ya se trabó.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c1p2',
    caso: 'c1',
    tema: 'Tecnología y servicios',
    sesion: 6,
    concepto: 'Network Load Balancer para TCP con IP fija',
    repaso: 's6-balanceadores/1',
    texto: 'Los aparatos GPS hablan TCP con un protocolo que no es HTTP y solo conocen una IP fija. ¿Qué pone Estrella del Bajío delante de sus servidores para repartir ese tráfico entre dos zonas?',
    opciones: [
      {
        texto: 'Un Application Load Balancer (ALB)',
        retro: 'El ALB trabaja con HTTP y HTTPS (capa 7) y decide por la ruta o el dominio. Un protocolo propio que no es web no le sirve.'
      },
      {
        texto: 'Una distribución de Amazon CloudFront',
        retro: 'CloudFront guarda copias de contenido web cerca de los usuarios. Las posiciones del GPS no se cachean: cada una debe llegar a un servidor.'
      },
      {
        texto: 'Un Gateway Load Balancer',
        retro: 'El GWLB sirve para pasar el tráfico por firewalls o aparatos de inspección de otras marcas, no para repartir a los servidores de la aplicación.'
      },
      {
        texto: 'Un Network Load Balancer (NLB)',
        retro: '¡Exacto! El NLB trabaja con TCP y UDP (capa 4), aguanta millones de conexiones con muy poca latencia y da una IP fija por zona. Reparte entre servidores sanos de varias zonas. TCP o UDP con IP fija → NLB.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c1p3',
    caso: 'c1',
    tema: 'Facturación, precios y soporte',
    sesion: 1,
    concepto: 'Compute Savings Plans: también cubren Fargate y Lambda',
    repaso: ['s1-precios/1', 's7-precios/2'],
    texto: 'Los servidores de boletos correrán 24/7 los próximos 3 años, pero el año que entra parte del sistema se pasará a Fargate y Lambda. ¿Qué forma de pago da un buen descuento sin desperdiciarlo con ese cambio?',
    opciones: [
      {
        texto: 'Compute Savings Plans a 3 años',
        retro: '¡Correcto! Te comprometes a gastar cierto monto por hora y el descuento (hasta 72 %) se aplica a EC2 de cualquier tipo y región, y también a Fargate y Lambda. Cuando parte del sistema cambie de servicio, el descuento lo sigue.'
      },
      {
        texto: 'Instancias reservadas a 3 años del tipo que usan hoy',
        retro: 'Una reserva amarra un tipo de instancia EC2. Cuando parte del sistema pase a Fargate y Lambda, esa reserva quedaría sin usar y no se aplica a esos servicios.'
      },
      {
        texto: 'Instancias Spot para todos los servidores de boletos',
        retro: 'Spot es muy barato, pero AWS puede recuperar la instancia con dos minutos de aviso. Una venta de boletos 24/7 no puede interrumpirse.'
      },
      {
        texto: 'On-Demand, sin compromiso',
        retro: 'On-Demand no exige compromiso, pero es la tarifa completa. Pagar tres años sin descuento por algo que saben que correrá 24/7 sale caro.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c1p4',
    caso: 'c1',
    tema: 'Conceptos de la nube',
    sesion: 9,
    concepto: 'Principio de diseño: dejar de adivinar la capacidad',
    repaso: 's9-examen/1',
    texto: 'Antes compraban servidores para el puente de Semana Santa y el resto del año sobraban; ahora la capacidad sigue a la demanda real. ¿Qué principio general de diseño de Well-Architected aplicaron?',
    opciones: [
      {
        texto: 'Probar a escala de producción',
        retro: 'Ese principio es crear por unas horas una copia del tamaño real para medirla antes del pico. No describe dejar de comprar para el peor día.'
      },
      {
        texto: 'Mejorar con simulacros (game days)',
        retro: 'Los game days son ensayos planeados de fallas para practicar la respuesta. Aquí el cambio es cuánta capacidad tienen y cuándo.'
      },
      {
        texto: 'Dejar de adivinar la capacidad',
        retro: '¡Correcto! En lugar de comprar para el peor día del año (y desperdiciar el resto), en la nube escalas según la demanda real. En inglés: “stop guessing your capacity needs”.'
      },
      {
        texto: 'Arquitecturas que evolucionan',
        retro: 'Habla de dejar que la arquitectura cambie con el tiempo, conforme cambian las necesidades. El caso habla de cuánta capacidad tener en cada momento.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c1p5',
    caso: 'c1',
    tema: 'Seguridad y cumplimiento',
    sesion: 3,
    concepto: 'VPC Flow Logs: quién manda tráfico a la red',
    repaso: 's3-vpc/1',
    texto: 'A los servidores que reciben el GPS les llega tráfico que nadie reconoce. Quieren un registro de qué direcciones IP les mandan tráfico y a qué puertos. ¿Qué activan?',
    opciones: [
      {
        texto: 'AWS CloudTrail en todas las regiones',
        retro: 'CloudTrail registra las llamadas a la API (quién creó, cambió o borró un recurso). No anota el tráfico de red que llega a una instancia.'
      },
      {
        texto: 'VPC Flow Logs en la VPC de los servidores',
        retro: '¡Exacto! Los Flow Logs registran el tráfico IP que entra y sale de las interfaces de red de la VPC: qué dirección habló con cuál y por qué puerto. Sirven para auditar y para averiguar qué está llegando.'
      },
      {
        texto: 'Las métricas de red de CloudWatch de cada instancia',
        retro: 'Las métricas dicen cuántos bytes entran y salen, pero no de qué direcciones IP vienen.'
      },
      {
        texto: 'AWS Config con una regla para los grupos de seguridad',
        retro: 'Config guarda cómo están configurados los recursos y si cumplen tus reglas; no registra el tráfico que pasa por la red.'
      }
    ],
    correcta: 1
  },

  /* ---------------------------------------------- c2 · Laboratorio Clínico Vértice */
  {
    id: 'c2p1',
    caso: 'c2',
    tema: 'Conceptos de la nube',
    sesion: 1,
    concepto: 'Elegir región: el cumplimiento manda',
    repaso: 's1-global/2',
    texto: '¿En qué región de AWS debe montar Vértice su portal y su base de datos?',
    opciones: [
      {
        texto: 'México (Central), mx-central-1: el contrato manda sobre el precio',
        retro: '¡Correcto! De los cuatro factores (cumplimiento, cercanía, servicios y precio), el cumplimiento manda. Si un contrato o una ley pide que los datos no salgan del país, la región se elige en ese país: aquí, mx-central-1, en Querétaro.'
      },
      {
        texto: 'N. Virginia (us-east-1), porque ahí los servicios cuestan menos y llegan primero',
        retro: 'El precio y los servicios disponibles sí cuentan, pero el contrato prohíbe sacar los datos de México. El cumplimiento va antes que todo lo demás.'
      },
      {
        texto: 'Ohio y Oregón a la vez, para que el portal sobreviva si se cae una región completa',
        retro: 'Las dos regiones están en Estados Unidos: los datos saldrían de México y romperían el contrato.'
      },
      {
        texto: 'La región con más zonas de disponibilidad',
        retro: 'Las zonas importan para la disponibilidad, pero si la región está fuera de México rompen el contrato. Además, mx-central-1 tiene tres zonas.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c2p2',
    caso: 'c2',
    tema: 'Tecnología y servicios',
    sesion: 5,
    concepto: 'Réplicas de lectura para repartir consultas',
    repaso: 's5-disponibilidad/1',
    texto: 'Cada mañana las consultas de los médicos vuelven lenta la captura de los químicos, y agrandar la instancia ya no alcanzó. ¿Qué agregan a la base?',
    opciones: [
      {
        texto: 'Multi-AZ, para que la copia en espera atienda a los médicos',
        retro: 'En Multi-AZ (la forma clásica) la copia en espera no atiende consultas: solo toma el lugar de la principal si esta falla. Da disponibilidad, no reparte lecturas.'
      },
      {
        texto: 'Amazon DynamoDB Accelerator (DAX) delante de la base',
        retro: 'DAX es una caché hecha solo para DynamoDB. Su base es PostgreSQL en RDS.'
      },
      {
        texto: 'Réplicas de lectura para las consultas de los médicos',
        retro: '¡Correcto! Las réplicas de lectura atienden las consultas de solo lectura y le quitan ese peso a la base principal, que queda libre para la captura (las escrituras). Muchas lecturas que frenan la base → réplicas de lectura.'
      },
      {
        texto: 'Respaldos automáticos con 35 días de retención',
        retro: 'Los respaldos sirven para regresar la base a un momento del pasado; no reparten el trabajo de todos los días.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c2p3',
    caso: 'c2',
    tema: 'Tecnología y servicios',
    sesion: 4,
    concepto: 'S3 Glacier Instant Retrieval',
    repaso: ['s4-s3/2', 's4-s3/3'],
    texto: 'Una regla de ciclo de vida moverá los PDF que cumplen un año. ¿A qué clase de S3 los manda para pagar lo menos posible sin hacer esperar al médico?',
    opciones: [
      {
        texto: 'S3 Glacier Flexible Retrieval',
        retro: 'Es más barata para guardar, pero devolver un archivo tarda de minutos a horas. El médico lo necesita al instante.'
      },
      {
        texto: 'S3 Glacier Deep Archive',
        retro: 'Es la más barata, pero tarda hasta 12 horas en devolver un archivo. No sirve si el médico lo espera en consulta.'
      },
      {
        texto: 'S3 Standard, la misma de siempre',
        retro: 'Funciona, pero pagarían durante años la clase más cara por archivos que casi nadie abre.'
      },
      {
        texto: 'S3 Glacier Instant Retrieval',
        retro: '¡Exacto! Es para archivo que se lee pocas veces (más o menos una vez por trimestre) y que, cuando se pide, debe llegar en milisegundos. Guardar cuesta mucho menos que en Standard; leer cuesta más, pero son pocas lecturas.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c2p4',
    caso: 'c2',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'Las certificaciones de AWS no certifican tu aplicación',
    repaso: ['s2-responsabilidad/2', 's10-caso/3'],
    texto: 'El director cree que, como AWS tiene la certificación ISO 27001, su portal ya cumple con todo. ¿Qué le responden?',
    opciones: [
      {
        texto: 'Que sí: la certificación de AWS cubre todo lo que corre en su cuenta',
        retro: 'La certificación de AWS cubre lo que le toca a AWS (sus centros de datos, su hardware, su red). Lo que el laboratorio configura en su cuenta no queda certificado por eso.'
      },
      {
        texto: 'Que no: cubre la parte de AWS; accesos, cifrado y configuración son suyos',
        retro: '¡Correcto! Es la responsabilidad compartida: AWS cuida la seguridad DE la nube y la certifica; el laboratorio cuida la seguridad EN la nube (quién entra, si cifra, cómo configura el portal). Que AWS cumpla una norma no hace que tu aplicación cumpla sola.'
      },
      {
        texto: 'Que sí, en cuanto descarguen el reporte de ISO 27001 desde AWS Artifact',
        retro: 'Artifact entrega los reportes de las auditorías que le hicieron a AWS. Descargarlos no revisa ni certifica la cuenta del laboratorio.'
      },
      {
        texto: 'Que solo cumplirá si contrata Enterprise Support, porque ese plan incluye auditorías',
        retro: 'Ningún plan de soporte certifica tu aplicación. El soporte da ayuda técnica; el cumplimiento de tu parte lo logras configurando bien tu cuenta.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c2p5',
    caso: 'c2',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'La denegación explícita siempre gana',
    repaso: 's2-politicas/2',
    texto: 'La química Ana está en el grupo Administradores, con AdministratorAccess. Sistemas le agregó a su usuario una política que niega s3:DeleteObject en el bucket de resultados. Si Ana intenta borrar un PDF de ese bucket, ¿qué pasa?',
    opciones: [
      {
        texto: 'Lo borra: AdministratorAccess permite todas las acciones',
        retro: 'AdministratorAccess es un permiso explícito, pero un “Deny” explícito le gana a cualquier “Allow”, venga de donde venga.'
      },
      {
        texto: 'Lo borra, porque los permisos del grupo pesan más que los de su usuario',
        retro: 'No hay políticas que pesen más por estar en un grupo o en un usuario: AWS junta todas las que aplican y, si alguna niega la acción, se niega.'
      },
      {
        texto: 'Lo borra solo si inició sesión con MFA',
        retro: 'La política de Ana no menciona MFA: niega el borrado sin condiciones. Con o sin MFA, no puede borrar.'
      },
      {
        texto: 'No lo borra: la denegación explícita gana a cualquier permiso',
        retro: '¡Exacto! AWS revisa todas las políticas: una denegación explícita siempre gana, luego cuenta un permiso explícito y, si nadie dijo nada, se niega. Por eso el “Deny” protege los resultados aunque Ana sea administradora.'
      }
    ],
    correcta: 3
  },

  /* ---------------------------------------------- c3 · Muebles Roble Norte */
  {
    id: 'c3p1',
    caso: 'c3',
    tema: 'Conceptos de la nube',
    sesion: 13,
    concepto: 'Las 7R de migración: relocate',
    repaso: ['s13-examen/1', 's8-extras/3'],
    texto: '¿Qué estrategia de migración siguen con las 30 máquinas virtuales de VMware?',
    opciones: [
      {
        texto: 'Rehost: convertir cada máquina en una instancia EC2 tal cual',
        retro: 'Rehost lleva cada servidor tal cual a EC2 (por ejemplo, con Application Migration Service). Aquí piden justo lo contrario: no convertirlas en instancias y seguir con sus herramientas de VMware.'
      },
      {
        texto: 'Replatform: pasar sus bases a servicios administrados',
        retro: 'Replatform mueve una aplicación con pequeños ajustes para usar algo administrado, como RDS. El caso no habla de cambiar nada dentro de las máquinas.'
      },
      {
        texto: 'Relocate: llevar la plataforma VMware completa a AWS',
        retro: '¡Correcto! Relocate mueve un entorno completo de VMware a su versión en AWS sin tocar sus máquinas virtuales: el equipo sigue usando las mismas herramientas. Palabra clave: “VMware” y “sin cambiar las VM”.'
      },
      {
        texto: 'Refactor: reescribirlas en la nube',
        retro: 'Refactor reescribe la aplicación para aprovechar la nube. Tarda mucho y no es lo que pide el equipo.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c3p2',
    caso: 'c3',
    tema: 'Tecnología y servicios',
    sesion: 5,
    concepto: 'AWS DMS sin conversión de esquema (mismo motor)',
    repaso: ['s5-otras/2', 's13-examen/2'],
    texto: 'La tienda pasará de MySQL a Aurora MySQL y no puede dejar de vender más de unos minutos. ¿Necesitan la conversión de esquemas (AWS SCT)?',
    opciones: [
      {
        texto: 'No: es el mismo motor, así que basta AWS DMS para copiar sin detener la tienda',
        retro: '¡Correcto! Aurora MySQL es compatible con MySQL: el esquema y el código no cambian. DMS copia los datos y los cambios que siguen llegando mientras la tienda vende, y el corte final dura minutos. SCT solo hace falta cuando cambias de motor (por ejemplo, de Oracle a PostgreSQL).'
      },
      {
        texto: 'Sí: toda migración hacia Aurora necesita convertir el esquema y el código de la base',
        retro: 'La conversión de esquema se necesita cuando cambia el motor. De MySQL a Aurora MySQL el motor es compatible y la migración es directa.'
      },
      {
        texto: 'Sí, porque AWS DMS solo copia archivos y SCT es el que copia los datos',
        retro: 'Es al revés: DMS es el que copia los datos (y los cambios que siguen llegando); SCT traduce el esquema y el código cuando cambias de motor.'
      },
      {
        texto: 'No, pero deben detener la tienda un fin de semana y restaurar un respaldo en Aurora',
        retro: 'Con DMS no hace falta detenerla: copia mientras la base original sigue funcionando. Un fin de semana sin ventas rompe la condición de “unos minutos”.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c3p3',
    caso: 'c3',
    tema: 'Conceptos de la nube',
    sesion: 7,
    concepto: 'Perspectiva de Gobernanza del CAF',
    repaso: ['s7-buenas-practicas/2', 's13-examen/2'],
    texto: 'La directora de finanzas quiere controlar el presupuesto y los riesgos de la mudanza y darle seguimiento a su avance. ¿Qué perspectiva del AWS Cloud Adoption Framework (CAF) atiende eso?',
    opciones: [
      {
        texto: 'Negocio',
        retro: 'Negocio cuida que la nube sirva a la estrategia de la empresa (por qué migrar). Controlar costos, riesgos y el avance del programa es de otra perspectiva de negocio.'
      },
      {
        texto: 'Gobernanza',
        retro: '¡Correcto! Gobernanza (Governance) se ocupa de los costos, los riesgos y el seguimiento del programa de adopción. Es una de las tres perspectivas de negocio, junto con Negocio y Personas.'
      },
      {
        texto: 'Operaciones',
        retro: 'Operaciones es técnica: que los servicios ya migrados funcionen bien día con día. No controla el presupuesto de la mudanza.'
      },
      {
        texto: 'Plataforma',
        retro: 'Plataforma es técnica: cómo se construye la arquitectura y la infraestructura en la nube.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c3p4',
    caso: 'c3',
    tema: 'Facturación, precios y soporte',
    sesion: 7,
    concepto: 'AWS Pricing Calculator: estimar antes de crear',
    repaso: 's7-herramientas/1',
    texto: 'Antes de crear cualquier recurso, el director quiere saber cuánto costaría al mes la tienda en AWS para compararla con renovar sus servidores. ¿Qué herramienta usa?',
    opciones: [
      {
        texto: 'AWS Cost Explorer, con su pronóstico del mes',
        retro: 'Cost Explorer grafica lo que ya gastaste y pronostica a partir de eso. Si todavía no crean nada, no hay gasto del cual partir.'
      },
      {
        texto: 'AWS Budgets, con una alerta por gasto pronosticado',
        retro: 'Budgets avisa cuando el gasto real o el pronosticado pasa de un límite. No estima cuánto costaría una arquitectura que aún no existe.'
      },
      {
        texto: 'El Cost and Usage Report de la cuenta',
        retro: 'Es el detalle más fino de lo que ya usaste, renglón por renglón. Sin recursos creados, estaría vacío.'
      },
      {
        texto: 'AWS Pricing Calculator',
        retro: '¡Exacto! La calculadora de precios estima el costo mensual de una arquitectura antes de crearla: eliges servidores, base y almacenamiento y te da el total. Estimar antes → Pricing Calculator.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c3p5',
    caso: 'c3',
    tema: 'Conceptos de la nube',
    sesion: 13,
    concepto: 'Las 7R de migración: retain',
    repaso: 's13-examen/1',
    texto: 'El sistema de las máquinas de corte depende de una tarjeta conectada por cable y por ahora no se puede mover. ¿Qué estrategia de las 7R le toca?',
    opciones: [
      {
        texto: 'Retire: apagarlo porque ya nadie lo usa',
        retro: 'Retire es dar de baja lo que ya no sirve. Este sistema sigue controlando la producción todos los días.'
      },
      {
        texto: 'Rehost: moverlo tal cual a EC2',
        retro: 'Rehost lo llevaría a EC2, pero el caso dice que no se puede mover: depende de una tarjeta conectada a las máquinas.'
      },
      {
        texto: 'Retain: dejarlo donde está por ahora',
        retro: '¡Correcto! Retain (retener) es dejar una aplicación donde está mientras no se pueda o no convenga moverla, y revisarla más adelante. Palabra clave: “todavía no se puede mover”.'
      },
      {
        texto: 'Repurchase: cambiarlo por un producto SaaS',
        retro: 'Repurchase es cambiar tu sistema por otro producto, casi siempre SaaS. Nadie habla de cambiarlo, sino de que todavía no se puede mover.'
      }
    ],
    correcta: 2
  },

  /* ---------------------------------------------- c4 · Radio Marimba Digital */
  {
    id: 'c4p1',
    caso: 'c4',
    tema: 'Seguridad y cumplimiento',
    sesion: 10,
    concepto: 'Amazon GuardDuty detecta; Detective investiga',
    repaso: ['s10-examen/2', 's2-servicios/2'],
    texto: 'Una de las instancias que procesa el audio empezó a comunicarse con dominios ligados a ataques. ¿Qué servicio detecta por su cuenta ese tipo de actividad y les avisa?',
    opciones: [
      {
        texto: 'Amazon GuardDuty',
        retro: '¡Correcto! GuardDuty analiza solo, sin instalar nada, los registros de CloudTrail, el tráfico de la VPC y las consultas DNS, y avisa de actividad sospechosa: comunicación con dominios maliciosos, minería de criptomonedas, llaves usadas desde lugares raros.'
      },
      {
        texto: 'Amazon Detective',
        retro: 'Detective ayuda a investigar un hallazgo que ya se detectó (qué usuarios, IP y recursos se relacionan y en qué orden). El que vigila y avisa es otro: GuardDuty detecta, Detective investiga.'
      },
      {
        texto: 'Amazon Inspector',
        retro: 'Inspector busca vulnerabilidades conocidas en el software de tus instancias, contenedores y funciones Lambda; no vigila con quién se comunica una instancia.'
      },
      {
        texto: 'Amazon Macie',
        retro: 'Macie busca datos personales o sensibles dentro de los buckets de S3; no vigila el comportamiento de las instancias.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c4p2',
    caso: 'c4',
    tema: 'Tecnología y servicios',
    sesion: 4,
    concepto: 'S3 Intelligent-Tiering para un uso que no se puede predecir',
    repaso: 's4-s3/2',
    texto: 'Para los 8 años de episodios, ¿qué clase de S3 les cobra menos, considerando que nadie sabe cuál se volverá viral?',
    opciones: [
      {
        texto: 'S3 Standard-IA para todos los episodios viejos',
        retro: 'Es barata para guardar, pero cobra cada lectura: cuando un episodio viejo se vuelve viral, miles de reproducciones pagan ese cobro. Conviene cuando sabes que algo se lee poco.'
      },
      {
        texto: 'S3 Glacier Flexible Retrieval',
        retro: 'Devolver un archivo tarda de minutos a horas. Los episodios deben sonar al instante.'
      },
      {
        texto: 'S3 One Zone-IA, que es más barata',
        retro: 'Guarda en una sola zona (si esa zona se pierde, se pierden los episodios, que no se pueden volver a generar) y también cobra cada lectura.'
      },
      {
        texto: 'S3 Intelligent-Tiering para todos',
        retro: '¡Correcto! Intelligent-Tiering mueve sola cada objeto entre niveles según su uso real: los episodios olvidados bajan a un nivel más barato y, si uno se vuelve viral, regresa al nivel frecuente, sin cobro por recuperarlo. “No se sabe con qué frecuencia” → Intelligent-Tiering.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c4p3',
    caso: 'c4',
    tema: 'Facturación, precios y soporte',
    sesion: 7,
    concepto: 'Se cobran los datos que salen a internet',
    repaso: 's7-precios/1',
    texto: 'En el mes del festival la factura se disparó, aunque subieron a S3 los mismos programas que cualquier otro mes. ¿Qué explica el aumento?',
    opciones: [
      {
        texto: 'Los datos que subieron a S3, que AWS cobra por cada gigabyte de entrada',
        retro: 'Los datos que entran a AWS no se cobran. Además, subieron lo mismo que cualquier otro mes.'
      },
      {
        texto: 'Los datos que salieron de AWS hacia los oyentes por internet',
        retro: '¡Correcto! AWS cobra lo que sale hacia internet. Con el festival hubo muchos más oyentes descargando y escuchando, así que salieron muchos más datos, aunque lo que entró fue lo mismo.'
      },
      {
        texto: 'Una tarifa fija que AWS cobra por cada oyente conectado',
        retro: 'AWS no cobra por persona conectada: cobra por lo que usas (cómputo, almacenamiento y datos que salen).'
      },
      {
        texto: 'El cobro mensual de IAM por cada usuario que creó la radio',
        retro: 'IAM es gratis. Los usuarios de la cuenta no cambian la factura.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c4p4',
    caso: 'c4',
    tema: 'Tecnología y servicios',
    sesion: 3,
    concepto: 'CloudFront contra Global Accelerator',
    repaso: 's3-borde/2',
    texto: 'Los paisanos esperan mucho a que empiecen los episodios, que son los mismos MP3 para todos y viven en un bucket de la región de México. ¿Qué lo resuelve mejor?',
    opciones: [
      {
        texto: 'AWS Global Accelerator con sus dos IP fijas',
        retro: 'Global Accelerator lleva el tráfico por la red de AWS hasta tu aplicación, pero no guarda copias cerca de los oyentes; está pensado para aplicaciones TCP o UDP que necesitan IP fijas. Archivos iguales para todos se sirven mejor desde el borde.'
      },
      {
        texto: 'Una política de enrutamiento por latencia en Route 53',
        retro: 'El enrutamiento por latencia manda a cada usuario a la región que le responde más rápido, pero solo hay una copia de los episodios, en México.'
      },
      {
        texto: 'Amazon CloudFront delante del bucket',
        retro: '¡Exacto! CloudFront es una red de entrega de contenido: guarda copias de los MP3 en ubicaciones de borde cerca de los oyentes, así que en Estados Unidos empiezan a sonar mucho más rápido.'
      },
      {
        texto: 'AWS Direct Connect',
        retro: 'Direct Connect es una línea privada entre las oficinas de la radio y AWS. Los oyentes en Estados Unidos no llegan por ahí.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c4p5',
    caso: 'c4',
    tema: 'Tecnología y servicios',
    sesion: 8,
    concepto: 'Amazon Polly: texto a voz',
    repaso: ['s8-extras/1', 's13-examen/5'],
    texto: 'Cada nota escrita del sitio debe tener un botón «Escúchala» con una voz natural, generada sola a partir del texto. ¿Qué servicio la produce?',
    opciones: [
      {
        texto: 'Amazon Polly',
        retro: '¡Correcto! Polly convierte texto en voz natural, en muchos idiomas y acentos. Texto → voz: Polly (el perico que habla).'
      },
      {
        texto: 'Amazon Transcribe',
        retro: 'Transcribe hace lo contrario: convierte la voz de un audio en texto.'
      },
      {
        texto: 'Amazon Lex',
        retro: 'Lex sirve para construir chatbots de voz o de texto que conversan; no lee en voz alta las notas del sitio.'
      },
      {
        texto: 'Amazon Comprehend',
        retro: 'Comprehend analiza textos (sentimiento, temas, frases clave); no produce audio.'
      }
    ],
    correcta: 0
  },

  /* ---------------------------------------------- c5 · Ahorro Alcancía */
  {
    id: 'c5p1',
    caso: 'c5',
    tema: 'Tecnología y servicios',
    sesion: 5,
    concepto: 'Amazon Aurora compatible con PostgreSQL',
    repaso: 's5-relacionales/3',
    texto: 'La base PostgreSQL se pone lenta cada quincena. Quieren más rendimiento y copias en varias zonas sin tocar el código de la app. ¿Qué eligen?',
    opciones: [
      {
        texto: 'Amazon DynamoDB en modo bajo demanda',
        retro: 'DynamoDB es NoSQL de llave-valor: habría que reescribir la app, que habla SQL de PostgreSQL.'
      },
      {
        texto: 'PostgreSQL instalado en una instancia EC2 más grande',
        retro: 'Más grande ayuda un rato, pero sigue en una sola zona y ahora ellos tendrían que parchar y respaldar todo. Con 6 desarrolladores, es más trabajo, no menos.'
      },
      {
        texto: 'Amazon Redshift, para las consultas de la quincena',
        retro: 'Redshift es un almacén de datos para análisis sobre millones de filas, no la base que atiende la app de ahorro.'
      },
      {
        texto: 'Amazon Aurora compatible con PostgreSQL',
        retro: '¡Exacto! Aurora es la base relacional de AWS compatible con PostgreSQL (la app no cambia), más rápida que PostgreSQL normal y con seis copias en tres zonas. “Compatible con PostgreSQL, más rendimiento y alta disponibilidad” → Aurora.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c5p2',
    caso: 'c5',
    tema: 'Facturación, precios y soporte',
    sesion: 7,
    concepto: 'Business Support+: el plan más barato con respuesta rápida',
    repaso: 's7-soporte/1',
    texto: 'Si la app se cae en producción un domingo, quieren que un ingeniero de AWS responda en menos de una hora. No necesitan una persona de AWS asignada y el presupuesto es corto. ¿Qué plan de soporte contratan?',
    opciones: [
      {
        texto: 'Basic Support',
        retro: 'Basic es gratis, pero solo da atención de facturación y cuotas: no deja abrir casos técnicos ni tiene tiempos de respuesta.'
      },
      {
        texto: 'Business Support+',
        retro: '¡Correcto! Business Support+ da expertos 24/7 con respuesta en menos de 30 minutos si tu sistema cae, desde 29 USD al mes. Es el más barato que cumple la hora que piden.'
      },
      {
        texto: 'Enterprise Support',
        retro: 'Cumple (menos de 15 minutos) e incluye un Technical Account Manager, pero cuesta desde 5,000 USD al mes, y ellos no necesitan a esa persona asignada.'
      },
      {
        texto: 'Unified Operations',
        retro: 'Es el plan más alto (gerentes de incidentes en 5 minutos), desde 50,000 USD al mes. Mucho más de lo que necesitan.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c5p3',
    caso: 'c5',
    tema: 'Seguridad y cumplimiento',
    sesion: 10,
    concepto: 'Llave de KMS administrada por el cliente contra CloudHSM',
    repaso: ['s10-examen/1', 's2-servicios/1'],
    texto: 'La CNBV pide que Alcancía decida quién puede usar la llave que cifra los datos y que cada uso quede registrado. El equipo no quiere operar hardware de cifrado. ¿Qué usan?',
    opciones: [
      {
        texto: 'AWS CloudHSM, con módulos dedicados solo para ellos',
        retro: 'Cumpliría el control, pero CloudHSM son módulos de hardware dedicados que el cliente mismo administra: justo lo que el equipo no quiere. Es para cuando la regla pide un HSM de un solo inquilino.'
      },
      {
        texto: 'La llave administrada por AWS que trae cada servicio',
        retro: 'Esas llaves las crea y las controla AWS: Alcancía no puede decidir quién las usa. La CNBV pide que esa decisión sea suya.'
      },
      {
        texto: 'Una llave de AWS KMS administrada por el cliente',
        retro: '¡Correcto! Con una llave de KMS administrada por el cliente (customer managed), AWS opera el hardware, pero Alcancía decide en la política de la llave quién puede usarla, y cada uso queda en CloudTrail. Además, puede rotarla sola.'
      },
      {
        texto: 'AWS Secrets Manager con rotación automática',
        retro: 'Secrets Manager guarda y rota contraseñas y llaves de API (y las cifra con KMS), pero no es el servicio de llaves de cifrado de los datos.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c5p4',
    caso: 'c5',
    tema: 'Seguridad y cumplimiento',
    sesion: 3,
    concepto: 'Gateway VPC endpoint para DynamoDB',
    repaso: 's3-conectar/2',
    texto: 'Los servidores de la API, en subredes privadas sin salida a internet, deben leer y escribir en DynamoDB sin que ese tráfico pase por internet. ¿Qué agregan?',
    opciones: [
      {
        texto: 'Un gateway VPC endpoint para DynamoDB',
        retro: '¡Exacto! Un VPC endpoint es una entrada privada a un servicio de AWS. El de tipo gateway (para S3 y DynamoDB) es una ruta más en la tabla de rutas, sin costo, y el tráfico nunca sale de la red de AWS.'
      },
      {
        texto: 'Un NAT gateway en una subred pública',
        retro: 'El NAT les daría salida, pero a internet: justo el camino que la CNBV no quiere.'
      },
      {
        texto: 'Un Internet Gateway y una IP pública para cada servidor',
        retro: 'Volvería públicos a los servidores de la API y el tráfico iría por internet: lo contrario de lo que piden.'
      },
      {
        texto: 'Una conexión de AWS Direct Connect',
        retro: 'Direct Connect une un centro de datos propio con AWS. Los servidores ya están en AWS; lo que falta es un camino privado de la subred a DynamoDB.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c5p5',
    caso: 'c5',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'Parameter Store para configuración sin rotación',
    repaso: 's2-servicios/1',
    texto: 'La app necesita leer valores que no son secretos y no cambian solos, como la URL del proveedor de pagos y el porcentaje de comisión. ¿Dónde los guardan fuera del código, de la forma más sencilla?',
    opciones: [
      {
        texto: 'AWS Secrets Manager, con rotación cada 30 días',
        retro: 'Secrets Manager es para secretos que conviene rotar, como contraseñas de bases. Estos valores no son secretos ni se rotan: sería pagar por algo que no usan.'
      },
      {
        texto: 'AWS Config, que guarda la configuración',
        retro: 'El nombre engaña: Config registra cómo están configurados tus recursos de AWS y si cumplen tus reglas. No guarda valores para que tu app los lea.'
      },
      {
        texto: 'Parameter Store de AWS Systems Manager',
        retro: '¡Correcto! Parameter Store guarda configuración y secretos sencillos, sin rotación, y la app los lee cuando arranca. “Configuración” sin rotación → Parameter Store; “rotación automática de credenciales” → Secrets Manager.'
      },
      {
        texto: 'AWS KMS, como una llave más',
        retro: 'KMS crea y guarda llaves de cifrado; no guarda valores de configuración como una URL o un porcentaje.'
      }
    ],
    correcta: 2
  },

  /* ---------------------------------------------- c6 · Constructora Tezontle */
  {
    id: 'c6p1',
    caso: 'c6',
    tema: 'Tecnología y servicios',
    sesion: 1,
    concepto: 'Familia de instancias de cómputo acelerado (GPU)',
    repaso: 's1-ec2/2',
    texto: '¿Qué familia de instancias EC2 conviene para renderizar los recorridos virtuales en 3D?',
    opciones: [
      {
        texto: 'Optimizadas para cómputo (c)',
        retro: 'Las c tienen mucho procesador (CPU), pero no tarjetas gráficas. El render de la constructora usa GPU.'
      },
      {
        texto: 'Cómputo acelerado (p, g)',
        retro: '¡Correcto! Las de cómputo acelerado traen GPU (tarjetas gráficas): son para gráficos, renders e inteligencia artificial.'
      },
      {
        texto: 'Optimizadas para memoria (r)',
        retro: 'Tienen mucha RAM, para bases de datos en memoria. El render necesita tarjetas gráficas, no tanta memoria.'
      },
      {
        texto: 'Propósito general (t)',
        retro: 'Las de propósito general equilibran CPU y memoria (páginas web, pruebas). No traen las tarjetas gráficas que pide el render.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c6p2',
    caso: 'c6',
    tema: 'Facturación, precios y soporte',
    sesion: 7,
    concepto: 'AWS Cost Anomaly Detection',
    repaso: 's7-herramientas/1',
    texto: 'Como su gasto cambia mucho según las obras, un límite fijo no les sirve. ¿Qué les habría avisado a tiempo del fin de semana con 20 instancias encendidas?',
    opciones: [
      {
        texto: 'Un presupuesto de AWS Budgets por un monto fijo al mes',
        retro: 'Budgets compara contra un límite que tú pones. Con un gasto que sube y baja, un monto fijo avisa de más en los meses de mucha obra o demasiado tarde en los tranquilos.'
      },
      {
        texto: 'Revisar AWS Cost Explorer al cierre de cada mes',
        retro: 'Cost Explorer muestra lo que ya gastaste; revisarlo al cierre es enterarse tarde, igual que esta vez.'
      },
      {
        texto: 'Una estimación nueva en AWS Pricing Calculator',
        retro: 'La calculadora estima antes de crear recursos; no vigila lo que ya está encendido.'
      },
      {
        texto: 'AWS Cost Anomaly Detection',
        retro: '¡Exacto! Cost Anomaly Detection aprende, con aprendizaje automático, cuál es el gasto normal de la cuenta y avisa cuando algo se sale de lo esperado, sin que tengas que fijar un límite.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c6p3',
    caso: 'c6',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'Sin llaves de acceso en el usuario raíz: un rol para el servidor',
    repaso: ['s2-identidades/2', 's2-identidades/3'],
    texto: 'El respaldo nocturno corre en un servidor EC2 con llaves de acceso del usuario raíz. ¿Qué es lo correcto?',
    opciones: [
      {
        texto: 'Borrar esas llaves y darle al servidor un rol de IAM solo con lo necesario',
        retro: '¡Correcto! El usuario raíz no debe tener llaves de acceso. A un servidor EC2 se le asigna un rol: credenciales temporales que se renuevan solas, con el mínimo privilegio que el respaldo necesita.'
      },
      {
        texto: 'Activar MFA en el usuario raíz y dejar las llaves como están',
        retro: 'MFA protege la entrada a la consola, pero las llaves de acceso siguen funcionando sin pedirlo, y con todo el poder del raíz.'
      },
      {
        texto: 'Guardar las llaves del raíz en Secrets Manager y rotarlas cada mes',
        retro: 'Siguen siendo llaves del usuario raíz, que puede hacer todo. El problema no es dónde se guardan, sino que existan.'
      },
      {
        texto: 'Crear un segundo usuario raíz solo para el respaldo, con su propia contraseña',
        retro: 'Cada cuenta tiene un solo usuario raíz: el correo con que se abrió. No se pueden crear más.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c6p4',
    caso: 'c6',
    tema: 'Tecnología y servicios',
    sesion: 13,
    concepto: 'Amazon Rekognition: analizar imágenes',
    repaso: 's13-examen/5',
    texto: 'Quieren revisar las fotos de las cámaras de obra para saber si cada trabajador trae casco, sin entrenar un modelo propio. ¿Qué servicio usan?',
    opciones: [
      {
        texto: 'Amazon SageMaker AI',
        retro: 'SageMaker AI sirve para construir y entrenar tus propios modelos. Detectar personas y cascos en fotos ya lo hace un servicio listo para usar.'
      },
      {
        texto: 'Amazon Textract',
        retro: 'Textract saca texto, tablas y campos de documentos escaneados; no reconoce cascos en una foto.'
      },
      {
        texto: 'Amazon Rekognition',
        retro: '¡Correcto! Rekognition analiza imágenes y video ya entrenado: reconoce personas, objetos y equipo de protección como cascos. El servicio que “ve”.'
      },
      {
        texto: 'Amazon Comprehend',
        retro: 'Comprehend entiende textos (sentimiento, temas); no analiza fotos.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c6p5',
    caso: 'c6',
    tema: 'Conceptos de la nube',
    sesion: 7,
    concepto: 'Pilar de excelencia operativa',
    repaso: 's7-buenas-practicas/1',
    texto: 'Después del susto deciden escribir procedimientos para cada tarea, hacer cambios pequeños y fáciles de revertir, y revisar qué aprendieron del incidente. ¿Qué pilar de Well-Architected refuerzan?',
    opciones: [
      {
        texto: 'Optimización de costos',
        retro: 'El incidente costó dinero, pero lo que deciden es cómo operar: procedimientos, cambios pequeños y aprender de las fallas. Ese es otro pilar.'
      },
      {
        texto: 'Excelencia operativa',
        retro: '¡Correcto! Excelencia operativa es operar y mejorar bien los sistemas: automatizar, hacer cambios pequeños y reversibles, y aprender de cada falla.'
      },
      {
        texto: 'Fiabilidad',
        retro: 'Fiabilidad es que el sistema se recupere solo de las fallas (varias zonas, Auto Scaling, respaldos). Aquí hablan de la forma de trabajar del equipo.'
      },
      {
        texto: 'Eficiencia del rendimiento',
        retro: 'Eficiencia del rendimiento es usar el recurso adecuado para que el sistema responda bien; no trata de procedimientos ni de aprender de los incidentes.'
      }
    ],
    correcta: 1
  },

  /* ---------------------------------------------- c7 · Colegio Montes Azules */
  {
    id: 'c7p1',
    caso: 'c7',
    tema: 'Seguridad y cumplimiento',
    sesion: 10,
    concepto: 'IAM Identity Center con el directorio que ya existe',
    repaso: ['s10-examen/3', 's2-identidades/1'],
    texto: 'Los maestros deben entrar a las cuentas de AWS con su cuenta institucional de Microsoft, iniciando sesión una sola vez. ¿Qué usa el colegio?',
    opciones: [
      {
        texto: 'Un usuario de IAM para cada maestro en cada cuenta',
        retro: 'Serían hasta 120 usuarios con contraseñas nuevas, y ninguno usaría la cuenta de Microsoft que ya tienen.'
      },
      {
        texto: 'Amazon Cognito, con inicio de sesión de Microsoft',
        retro: 'Cognito es para los usuarios de tus aplicaciones (alumnos o padres en la app del colegio), no para que el personal entre a las cuentas de AWS.'
      },
      {
        texto: 'El usuario raíz, compartido',
        retro: 'El raíz no se comparte ni se usa para el trabajo diario: puede todo y nadie sabría quién hizo qué.'
      },
      {
        texto: 'AWS IAM Identity Center conectado a Entra ID',
        retro: '¡Correcto! Identity Center da un solo inicio de sesión para entrar a varias cuentas de AWS y puede usar el directorio que ya tienes, como Microsoft Entra ID. Tu gente → Identity Center; los clientes de tu app → Cognito.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c7p2',
    caso: 'c7',
    tema: 'Conceptos de la nube',
    sesion: 6,
    concepto: 'Elasticidad: crecer y encogerse solo',
    repaso: 's6-elasticidad/1',
    texto: 'Para inscripciones, sistemas pasó de 2 a 6 servidores a mano y los dejó encendidos todo el año. ¿Qué le falta a la plataforma para ser elástica?',
    opciones: [
      {
        texto: 'Que crezca y se encoja sola con la demanda',
        retro: '¡Correcto! Ya puede crecer (es escalable), pero la elasticidad es crecer y encogerse automáticamente según la demanda, pagando solo lo que se usa. En AWS se logra con Auto Scaling.'
      },
      {
        texto: 'Cambiar los 6 servidores por uno mucho más grande',
        retro: 'Eso es escalar vertical: tiene un límite, hay que detener la máquina y seguiría encendida todo el año.'
      },
      {
        texto: 'Repartir los 6 servidores en dos zonas de disponibilidad',
        retro: 'Eso da alta disponibilidad (seguir funcionando si falla una zona), pero los 6 seguirían encendidos todo el año.'
      },
      {
        texto: 'Instancias reservadas para los 6',
        retro: 'Bajaría el precio de cada hora, pero los 6 seguirían encendidos aunque no haya inscripciones. Eso no es elasticidad.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c7p3',
    caso: 'c7',
    tema: 'Tecnología y servicios',
    sesion: 6,
    concepto: 'Amazon SNS: un aviso a muchos a la vez',
    repaso: ['s6-serverless/2', 's11-caso/3'],
    texto: 'Cuando Protección Civil suspende clases, el mismo aviso debe llegar al momento por SMS, por correo y a la app del colegio. ¿Qué servicio lo reparte?',
    opciones: [
      {
        texto: 'Una cola de SQS',
        retro: 'En una cola, cada mensaje lo saca un solo consumidor cuando puede. Sirve para que nada se pierda, no para avisar a muchos a la vez.'
      },
      {
        texto: 'Amazon SES, el servicio de correos masivos',
        retro: 'SES manda correos, pero el aviso también debe llegar por SMS y a la app.'
      },
      {
        texto: 'Un tema de Amazon SNS',
        retro: '¡Exacto! Publicas el aviso una vez y el tema lo empuja al instante a todos sus suscriptores: SMS, correo, colas o funciones Lambda (la app). Avisar a muchos a la vez → SNS.'
      },
      {
        texto: 'Una regla programada de Amazon EventBridge',
        retro: 'Una regla programada corre a cierta hora. Las suspensiones no tienen horario: llegan cuando Protección Civil las decide.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c7p4',
    caso: 'c7',
    tema: 'Seguridad y cumplimiento',
    sesion: 12,
    concepto: 'AWS RAM: compartir subredes entre cuentas',
    repaso: ['s12-examen/1', 's8-extras/6'],
    texto: 'Sistemas quiere que las cuentas de primaria, secundaria y prepa lancen servidores en las mismas subredes de la cuenta central, sin crear una VPC en cada cuenta. ¿Qué usa?',
    opciones: [
      {
        texto: 'VPC Peering entre la cuenta central y cada escuela',
        retro: 'El peering conecta dos VPC. Cada escuela seguiría necesitando su propia VPC, justo lo que no quieren.'
      },
      {
        texto: 'AWS Resource Access Manager (RAM)',
        retro: '¡Correcto! RAM comparte recursos con otras cuentas de tu organización, como subredes o un Transit Gateway, sin duplicarlos. Cada escuela lanza sus servidores en las subredes de la cuenta central.'
      },
      {
        texto: 'AWS Transit Gateway',
        retro: 'Transit Gateway une muchas VPC en un punto central, pero cada cuenta seguiría teniendo su propia VPC.'
      },
      {
        texto: 'AWS Service Catalog con una plantilla de red',
        retro: 'Service Catalog dejaría que cada escuela lance una red aprobada, pero sería una red nueva en cada cuenta, no las mismas subredes.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c7p5',
    caso: 'c7',
    tema: 'Facturación, precios y soporte',
    sesion: 12,
    concepto: 'AWS Partner Network: consultoras socias',
    repaso: ['s12-examen/3', 's8-extras/5'],
    texto: 'La dirección quiere que una consultora de Tabasco, validada por AWS, rediseñe la plataforma del colegio. ¿Dónde la encuentra?',
    opciones: [
      {
        texto: 'En la AWS Partner Network (APN)',
        retro: '¡Correcto! La AWS Partner Network reúne empresas consultoras y de software validadas por AWS que ayudan a migrar o construir. Empresas de fuera → APN.'
      },
      {
        texto: 'En AWS Professional Services',
        retro: 'Professional Services es el equipo de expertos de la propia AWS. El colegio busca una empresa de Tabasco, no gente de AWS.'
      },
      {
        texto: 'En AWS re:Post',
        retro: 're:Post es la comunidad gratuita de preguntas y respuestas; ahí no se contrata a una consultora.'
      },
      {
        texto: 'Con el Technical Account Manager de Enterprise Support',
        retro: 'El TAM es una persona de AWS que guía a clientes de Enterprise Support; no es una consultora que rediseña tu plataforma.'
      }
    ],
    correcta: 0
  },

  /* ---------------------------------------------- c8 · Cervecería Cerro Prieto */
  {
    id: 'c8p1',
    caso: 'c8',
    tema: 'Seguridad y cumplimiento',
    sesion: 10,
    concepto: 'AWS WAF: reglas por país y por frecuencia',
    repaso: 's10-examen/1',
    texto: 'La tienda debe rechazar las peticiones de otros países y frenar a los bots que mandan miles de peticiones por minuto desde pocas IP. ¿Qué servicio resuelve las dos cosas?',
    opciones: [
      {
        texto: 'AWS Shield Advanced',
        retro: 'Shield Advanced protege contra ataques DDoS que saturan con tráfico masivo, con un equipo de respuesta. Filtrar por país o limitar las peticiones de cada IP se hace con reglas de otro servicio.'
      },
      {
        texto: 'Una Network ACL con las IP de cada país',
        retro: 'Serían miles de rangos que cambian, en una lista con número limitado de reglas, y una NACL no cuenta cuántas peticiones hace cada IP.'
      },
      {
        texto: 'AWS WAF',
        retro: '¡Correcto! WAF revisa cada petición web delante de CloudFront: con una regla por país rechaza a los de fuera y con una regla de frecuencia (rate-based) frena a las IP que mandan demasiadas peticiones.'
      },
      {
        texto: 'Amazon GuardDuty',
        retro: 'GuardDuty detecta actividad sospechosa y avisa, pero no bloquea peticiones web.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c8p2',
    caso: 'c8',
    tema: 'Tecnología y servicios',
    sesion: 11,
    concepto: 'Contenedores sin servidores con AWS Fargate',
    repaso: ['s11-examen/3', 's6-serverless/1'],
    texto: 'El programa nocturno ya está en una imagen de contenedor y tarda unos 40 minutos. Quieren dejar de administrar el servidor donde corre. ¿Dónde lo ponen?',
    opciones: [
      {
        texto: 'En una función de AWS Lambda',
        retro: 'Lambda no administra servidores, pero cada ejecución dura como máximo 15 minutos: el programa de 40 minutos no cabe.'
      },
      {
        texto: 'En instancias Spot, que son más baratas',
        retro: 'Spot cambia cómo pagas, no quién administra: seguirían siendo servidores que ellos parchan y cuidan.'
      },
      {
        texto: 'En Amazon EKS con nodos EC2 que ellos parchan',
        retro: 'EKS orquesta contenedores con Kubernetes, pero con nodos EC2 propios seguirían administrando servidores.'
      },
      {
        texto: 'En Amazon ECS con AWS Fargate',
        retro: '¡Exacto! Fargate corre contenedores de ECS o EKS sin servidores que administrar: dices cuánta CPU y memoria y AWS pone la máquina, el tiempo que haga falta. Contenedor largo sin servidores → Fargate.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c8p3',
    caso: 'c8',
    tema: 'Tecnología y servicios',
    sesion: 13,
    concepto: 'Amazon Bedrock: IA generativa dentro de tu app',
    repaso: 's13-examen/6',
    texto: 'Quieren que su tienda en línea muestre una nota de cata escrita con IA generativa para cada cerveza, usando modelos ya entrenados, sin entrenar uno propio. ¿Qué servicio llama su aplicación?',
    opciones: [
      {
        texto: 'Amazon SageMaker AI',
        retro: 'SageMaker AI es para construir y entrenar tus propios modelos. Ellos quieren usar modelos que ya existen.'
      },
      {
        texto: 'Amazon Bedrock',
        retro: '¡Correcto! Bedrock da acceso por una sola API a modelos fundacionales de Amazon y de otras empresas para generar textos o imágenes dentro de tu aplicación, sin administrar servidores.'
      },
      {
        texto: 'Amazon Q',
        retro: 'Amazon Q es un asistente de IA generativa ya hecho para el trabajo (responder con datos de la empresa, ayudar a programar). Para generar textos dentro de tu propia app se usa otro servicio.'
      },
      {
        texto: 'Amazon Comprehend',
        retro: 'Comprehend analiza textos que ya existen (sentimiento, temas); no redacta textos nuevos.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c8p4',
    caso: 'c8',
    tema: 'Conceptos de la nube',
    sesion: 7,
    concepto: 'AWS Well-Architected Tool',
    repaso: 's7-buenas-practicas/1',
    texto: 'Antes de diciembre quieren revisar la arquitectura de su tienda contra las buenas prácticas de AWS, contestando preguntas pilar por pilar. ¿Qué usan?',
    opciones: [
      {
        texto: 'AWS Well-Architected Tool',
        retro: '¡Correcto! La Well-Architected Tool te hace preguntas sobre una carga de trabajo, pilar por pilar, y te dice dónde flaquea frente a las buenas prácticas de AWS.'
      },
      {
        texto: 'AWS Trusted Advisor y sus chequeos',
        retro: 'Trusted Advisor revisa la cuenta solo y recomienda en costos, seguridad, rendimiento, tolerancia a fallas y límites, pero no te hace preguntas sobre la arquitectura de tu tienda.'
      },
      {
        texto: 'AWS Config',
        retro: 'Config registra la configuración de los recursos y revisa reglas que tú escribes; no evalúa la arquitectura contra los seis pilares.'
      },
      {
        texto: 'El AWS Health Dashboard de la cuenta',
        retro: 'El Health Dashboard dice si un problema de AWS afecta tus recursos; no revisa tu arquitectura.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c8p5',
    caso: 'c8',
    tema: 'Conceptos de la nube',
    sesion: 4,
    concepto: 'Durabilidad no es disponibilidad',
    repaso: 's4-s3/1',
    texto: 'Un socio dice que, como S3 tiene once nueves de durabilidad, «la tienda nunca se va a caer». ¿Qué significan en realidad esos once nueves?',
    opciones: [
      {
        texto: 'Que el bucket responderá el 100 % del tiempo, sin pausas',
        retro: 'Eso sería disponibilidad, y no es del 100 %: S3 Standard ofrece 99.99 %. La durabilidad habla de otra cosa.'
      },
      {
        texto: 'Que nadie sin permiso podrá leer las recetas',
        retro: 'Eso depende de la seguridad del bucket (permisos, Block Public Access, cifrado), no de su durabilidad.'
      },
      {
        texto: 'Que la tienda en CloudFront tampoco se puede caer',
        retro: 'La durabilidad de S3 habla de los archivos guardados en S3; no dice nada de que la tienda siga respondiendo.'
      },
      {
        texto: 'Que es casi imposible que se pierda un archivo',
        retro: '¡Correcto! Durabilidad (99.999999999 %) es no perder los datos: S3 guarda copias en varias zonas. Disponibilidad es poder leerlos en este momento, y es otra cifra. Que no se pierdan las recetas no significa que la tienda nunca se caiga.'
      }
    ],
    correcta: 3
  }
];

/** Lo que sí puede ver el alumno: casos y preguntas sin la correcta ni la retroalimentación. */
export function publica() {
  return bancoPublico(CASO, CASOS, PREGUNTAS);
}

/** Califica `{ c1p1: 2, c1p2: 0, … }`. Lo que no sea un índice válido cuenta como error. */
export function calificar(respuestas) {
  return calificarBanco(PREGUNTAS, respuestas);
}
