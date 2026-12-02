// Simulacro teórico 2 del examen final (SIMULADOR.md §6.8): 8 casos de negocio
// con 5 preguntas cada uno, 40 preguntas en 50 minutos, al estilo del examen AWS
// Certified Cloud Practitioner (CLF-C02). Es el ensayo FÁCIL (el alumno no lo
// sabe): cada pregunta va a un solo concepto central de la Ruta, con una palabra
// clave reconocible en el caso («sin servidores», «quién hizo qué», «precio
// mensual fijo», «se reescribirá desde cero»…), y los distractores son de otra
// categoría o claramente no cumplen el requisito.
//
// Los temas son los cuatro dominios del CLF-C02, con el reparto de final.js:
// Conceptos 9, Seguridad 12, Tecnología 13 y Facturación 6. Por sesión: S1 3 ·
// S2 6 · S3 2 · S4 3 · S5 3 · S6 3 · S7 7 · S8 2 · S9 1 · S10 4 · S11 1 ·
// S12 1 · S13 4. Ninguna respuesta correcta coincide con una del simulacro
// teórico 1 (el docente promedia los dos). La clave está balanceada (10 por letra, sin rachas de tres) y
// la correcta casi nunca es la opción más larga.
//
// Las preguntas son nuevas: no copian las de final.js, los simulacros de
// octubre ni los bancos de la Ruta. Algunos conceptos se repiten (son los que
// más pregunta el CLF-C02), con otro escenario y otra redacción. La respuesta
// correcta y la retroalimentación viven solo en el servidor.
//
// `repaso` apunta a la lámina de la Ruta donde se explica el tema (catálogo en
// src/repaso.js). Corre `node src/teoria/verificar-teoria.js` y
// `npm run verificar` si cambias algo.

import { bancoPublico, calificarBanco } from './comun.js';

export const TEMAS = ['Conceptos de la nube', 'Seguridad y cumplimiento', 'Tecnología y servicios', 'Facturación, precios y soporte'];

export const MINUTOS = 50;

// Las reglas que revisa verificar-teoria.js (8 × 5 en 50 minutos, como el final).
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
  <p><strong>Simulacro de la parte teórica del examen final.</strong> Es un ensayo con casos nuevos: igual que en el examen <strong>AWS Certified Cloud Practitioner (CLF-C02)</strong>, cada pregunta describe una situación y te pide la mejor opción. Son <strong>8 casos con 5 preguntas cada uno: 40 preguntas en 50 minutos</strong>, de los cuatro dominios del examen y con todo lo que vimos en la Ruta.</p>
  <ul>
    <li><strong>Lee la historia completa</strong> antes de contestar: los datos que deciden la respuesta (qué tan seguido se consulta algo, cuánto tiempo estará encendido un servidor, quién debe entrar) están ahí.</li>
    <li>Busca la <strong>palabra clave</strong>: “sin servidores”, “quién hizo qué”, “precio fijo al mes”, “nadie lo usa”, “se puede esperar un día”…</li>
    <li>Primero <strong>descarta</strong> las opciones que no tienen nada que ver; entre las que quedan, elige la que cumple todo lo que pide el caso.</li>
    <li>Tienes unos <strong>75 segundos por pregunta</strong>: si una se te atora, marca tu mejor opción y sigue. Una pregunta sin contestar cuenta como error.</li>
  </ul>`;

export const CASOS = [
  {
    id: 'c1',
    empresa: 'Tortillerías La Milpa Dorada',
    titulo: 'Las tortillas también van a la nube',
    historia: `
      <p><strong>Tortillerías La Milpa Dorada</strong> tiene 18 sucursales en Toluca y Metepec. Su sistema de ventas vive en una computadora vieja de la matriz, y el dueño, don Ramiro, ya no quiere <strong>gastar 90,000 pesos de golpe</strong> en un servidor nuevo: prefiere pagar cada mes según lo que use.</p>
      <p>Va a rentar en AWS un servidor EC2 con Windows que estará encendido <strong>las 24 horas durante los próximos 3 años</strong>, sin cambiar de tipo. Cada sucursal debe llegar a él por un <strong>túnel cifrado que use el internet que ya tiene</strong>, sin esperar a que le instalen una línea nueva.</p>
      <p>Don Ramiro abrió la cuenta de AWS con su correo y <strong>entra con ese usuario todos los días</strong>, sin segundo factor. Su sobrino cree que AWS le instalará las actualizaciones a Windows.</p>`
  },
  {
    id: 'c2',
    empresa: 'Gimnasios Pulso',
    titulo: 'Enero, el mes de los propósitos',
    historia: `
      <p><strong>Gimnasios Pulso</strong> tiene 22 sucursales en Monterrey y su área metropolitana. Sus socios apartan lugar en las clases de spinning y box desde una app que hoy corre en <strong>un solo servidor EC2</strong>. Cada enero, con los propósitos de año nuevo, las reservas se multiplican por 5 y el servidor se satura; en febrero vuelve la calma.</p>
      <p>Quieren que los servidores <strong>aumenten y disminuyan solos</strong> según la carga, con algo que <strong>reparta a los socios</strong> entre ellos, y que la app siga funcionando aunque <strong>falle un centro de datos</strong> completo.</p>
      <p>Sus 40 empleados de oficina tienen <strong>un usuario distinto en cada una de las 3 cuentas</strong> de AWS y ya no recuerdan tantas contraseñas. Y el lunes alguien <strong>eliminó la alarma</strong> que avisaba cuando la app se saturaba: nadie admite haberlo hecho.</p>`
  },
  {
    id: 'c3',
    empresa: 'Editorial Colibrí',
    titulo: 'Libros de texto para todo el país',
    historia: `
      <p><strong>Editorial Colibrí</strong> hace libros de texto de primaria y secundaria en la Ciudad de México. Ya imprime en papel reciclado y ahora quiere que su tecnología también <strong>contamine menos</strong>: usar menos recursos para el mismo trabajo.</p>
      <p>Ya mudó su sitio a AWS, pero los maestros de Chiapas y de Baja California se quejan de que los PDF <strong>bajan muy lento</strong>. Los borradores de los libros nuevos están en un bucket de S3 y <strong>no deben quedar públicos por error</strong>.</p>
      <p>También guarda los manuscritos escaneados de sus autores: por contrato se conservan <strong>15 años</strong>, casi nunca se consultan y, si alguien pide uno, <strong>puede esperar al día siguiente</strong>. Y una mañana los PDF dejaron de bajar: el equipo <strong>no supo si la falla era suya o de AWS</strong>.</p>`
  },
  {
    id: 'c4',
    empresa: 'Hotel Bahía Turquesa',
    titulo: 'Reservas frente al mar',
    historia: `
      <p><strong>Hotel Bahía Turquesa</strong> es un hotel boutique de 30 habitaciones en Huatulco, Oaxaca. Casi todas sus reservas llegan por su sitio web, que ya corre en AWS y cobra con tarjeta. El banco que procesa los pagos le pide el <strong>reporte PCI DSS</strong> de su proveedor de nube.</p>
      <p>En el formulario de reservas, unos robots escriben <strong>código SQL</strong> en el campo del nombre para robar datos. Los huéspedes dejan cientos de <strong>reseñas</strong> y la gerente quiere saber cuáles son positivas y cuáles negativas sin leerlas una por una.</p>
      <p>Quieren un <strong>sistema de gestión hotelera hecho por otra empresa</strong>, listo para correr en AWS y <strong>cobrado en su misma factura</strong> de AWS. Y quieren que el sitio <strong>se recupere solo de las fallas</strong>.</p>`
  },
  {
    id: 'c5',
    empresa: 'Ferretería El Tornillo Feliz',
    titulo: 'El Hot Sale de las herramientas',
    historia: `
      <p><strong>Ferretería El Tornillo Feliz</strong> vende herramientas y material eléctrico en Aguascalientes y en su tienda en línea. Su base de datos <strong>MySQL</strong> vive en un servidor que su único técnico <strong>parcha y respalda a mano</strong>, cuando se acuerda.</p>
      <p>En el <strong>Hot Sale</strong>, miles de clientes <strong>consultan el catálogo</strong> y la base se pone lenta, aunque las compras son pocas. Para aguantar, este año tendrán <strong>4 servidores web iguales</strong> trabajando juntos en lugar de uno.</p>
      <p>El dueño quiere saber si el software de sus servidores tiene <strong>vulnerabilidades conocidas</strong>. Y la contadora quiere separar en la factura <strong>cuánto gasta la tienda en línea y cuánto el sistema de bodega</strong>, que comparten la misma cuenta de AWS.</p>`
  },
  {
    id: 'c6',
    empresa: 'Lingua Viva',
    titulo: 'Idiomas sin salón',
    historia: `
      <p><strong>Lingua Viva</strong> es una escuela de idiomas en línea de Puebla con 6,000 alumnos y 30 maestros. Su plataforma es un programa viejo y enorme que, por decisión de la dirección, se va a <strong>reescribir desde cero</strong> como funciones sin servidores.</p>
      <p>Cada vez que un alumno <strong>sube un audio</strong> de tarea a S3, debe correr un código que lo procese, sin servidores que administrar. También quieren un <strong>chatbot de texto y voz</strong> para que los alumnos practiquen conversación a cualquier hora.</p>
      <p>Con 50,000 audios de alumnos, sus científicos de datos quieren <strong>entrenar su propio modelo</strong> que califique la pronunciación. Los maestros entrarán a AWS solo para <strong>subir y ver las grabaciones</strong> de sus clases: nada más.</p>`
  },
  {
    id: 'c7',
    empresa: 'Veterinaria Huellitas del Norte',
    titulo: 'Expedientes de cuatro patas',
    historia: `
      <p><strong>Veterinaria Huellitas del Norte</strong> tiene 6 clínicas en Saltillo y Ramos Arizpe. Va a mudarse a AWS y, al hacer el inventario, encontró un <strong>sistema de citas por fax</strong>: la última cita se agendó en 2022 y ya nadie lo usa.</p>
      <p>Las radiografías de las mascotas irán a S3 <strong>cifradas con llaves</strong> que la veterinaria controle. En sus buckets pudieron quedar archivos con <strong>teléfonos y direcciones de los dueños</strong>, y quieren encontrarlos sin revisar uno por uno.</p>
      <p>La directora busca una <strong>guía de AWS para toda la organización</strong>: cómo capacitar a la gente, controlar riesgos y presupuesto, y operar lo que se mude. Ya en la nube, quiere que un servicio le avise solo si dejó un <strong>puerto abierto a todo internet</strong> o un <strong>servidor encendido sin usarse</strong>.</p>`
  },
  {
    id: 'c8',
    empresa: 'Miel Flor de Tajonal',
    titulo: 'Miel maya para Europa',
    historia: `
      <p><strong>Miel Flor de Tajonal</strong> es una cooperativa de 300 apicultores mayas de Yucatán que exporta miel orgánica a Alemania y Francia. Quiere una <strong>página web sencilla</strong>, con un <strong>precio mensual fijo</strong>, sin aprender a armar redes ni balanceadores.</p>
      <p>Cada apicultor registra sus colmenas desde el celular: el sistema guarda y busca cada lectura por el <strong>número de colmena</strong>, en milisegundos y <strong>sin servidores</strong> que administrar. Sus compradores exigen que los datos de trazabilidad <strong>se queden en la Unión Europea</strong>.</p>
      <p>El año pasado alguien <strong>borró por error</strong> las fotos del certificado orgánico. Y el tesorero teme que cada foto que los apicultores <strong>suben</strong> desde sus comunidades le cueste dinero.</p>`
  }
];

export const PREGUNTAS = [
  /* ------------------------------------- c1 · Tortillerías La Milpa Dorada */
  {
    id: 'c1p1',
    caso: 'c1',
    tema: 'Conceptos de la nube',
    sesion: 7,
    concepto: 'Gasto por adelantado contra gasto variable',
    repaso: 's7-precios/1',
    texto: 'En vez de gastar 90,000 pesos de golpe en un servidor, La Milpa Dorada pagará cada mes según lo que use en AWS. ¿Qué ventaja de la nube aprovecha?',
    opciones: [
      {
        texto: 'Alta disponibilidad: sigue funcionando aunque falle una zona',
        retro: 'La alta disponibilidad se logra repartiendo servidores en varias zonas. El caso habla de cómo se paga, no de qué pasa si algo falla.'
      },
      {
        texto: 'Cambiar un gasto por adelantado por un gasto variable',
        retro: '¡Correcto! En AWS no compras el servidor: pagas cada mes por lo que usas, como la luz. Ese gasto sube o baja con el uso, en lugar de un pago grande por adelantado.'
      },
      {
        texto: 'Seguridad física: AWS cuida el edificio',
        retro: 'Es cierto que AWS cuida sus centros de datos, pero el caso no habla de seguridad: habla de dejar de pagar 90,000 pesos de golpe.'
      },
      {
        texto: 'Baja latencia: el servidor queda cerca de las sucursales',
        retro: 'La cercanía a los usuarios se elige con la región o con CloudFront. Don Ramiro está pensando en cómo pagar, no en qué tan rápido responde.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c1p2',
    caso: 'c1',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'MFA y no usar el usuario raíz a diario',
    repaso: 's2-identidades/2',
    texto: 'Don Ramiro entra todos los días con el usuario raíz de la cuenta, sin segundo factor. ¿Qué le recomiendan?',
    opciones: [
      {
        texto: 'Crearle llaves de acceso al raíz para entrar más rápido',
        retro: 'Al usuario raíz no se le crean llaves de acceso: si alguien las roba, se queda con toda la cuenta.'
      },
      {
        texto: 'Compartir la contraseña del raíz con los encargados de sucursal',
        retro: 'Compartir el raíz es lo más peligroso que se puede hacer: puede todo y nadie sabría quién hizo qué.'
      },
      {
        texto: 'Nada: el raíz ya tiene todos los permisos, así que es el más práctico',
        retro: 'Justo por tener todos los permisos es peligroso usarlo a diario. Si le roban la contraseña, se pierde todo.'
      },
      {
        texto: 'Activar MFA en el raíz y usar diario un usuario administrador',
        retro: '¡Exacto! El raíz es como la escritura de la casa: se activa MFA, se guarda bajo llave y para el trabajo diario se crea un usuario administrador.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c1p3',
    caso: 'c1',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'Responsabilidad compartida en EC2: el sistema operativo',
    repaso: ['s2-responsabilidad/1', 's1-repaso/1'],
    texto: 'El sobrino de don Ramiro cree que, por estar en AWS, ya no tienen que instalar las actualizaciones de Windows del servidor EC2. ¿Quién debe instalarlas?',
    opciones: [
      {
        texto: 'La Milpa Dorada: en EC2, el sistema operativo es del cliente',
        retro: '¡Correcto! EC2 es infraestructura como servicio: AWS cuida el edificio, el hardware y la red, y el cliente parcha el sistema operativo y lo que instala encima.'
      },
      {
        texto: 'AWS: parcha todo lo que corre dentro de sus centros de datos, incluido Windows',
        retro: 'AWS parcha su infraestructura, pero no entra a tu instancia. En EC2, el Windows es responsabilidad de La Milpa Dorada.'
      },
      {
        texto: 'Nadie: un servidor en la nube no necesita parches',
        retro: 'Un servidor en la nube tiene el mismo Windows que uno en la matriz, con las mismas fallas por corregir. Alguien tiene que parcharlo: el cliente.'
      },
      {
        texto: 'El proveedor de internet de cada sucursal',
        retro: 'El proveedor de internet solo lleva la conexión; no tiene acceso al servidor de AWS ni a su sistema operativo.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c1p4',
    caso: 'c1',
    tema: 'Tecnología y servicios',
    sesion: 3,
    concepto: 'AWS Site-to-Site VPN',
    repaso: 's3-conectar/1',
    texto: 'Las 18 sucursales quieren llegar al servidor por un túnel cifrado sobre el internet que ya tienen, sin esperar una línea nueva. ¿Qué arman?',
    opciones: [
      {
        texto: 'AWS Direct Connect, una línea privada dedicada',
        retro: 'Direct Connect es justo la línea nueva que no quieren esperar: una conexión física que no pasa por internet y tarda semanas en instalarse.'
      },
      {
        texto: 'Amazon CloudFront',
        retro: 'CloudFront copia contenido en ubicaciones de borde para que cargue rápido; no conecta la red de una sucursal con la VPC.'
      },
      {
        texto: 'AWS Site-to-Site VPN',
        retro: '¡Correcto! La Site-to-Site VPN arma un túnel cifrado entre la red de cada sucursal y la VPC usando su internet de siempre, en minutos y por poco dinero.'
      },
      {
        texto: 'Un VPC Peering entre la VPC y cada sucursal',
        retro: 'VPC Peering conecta dos VPC entre sí. Una sucursal no es una VPC: es una red de oficina.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c1p5',
    caso: 'c1',
    tema: 'Facturación, precios y soporte',
    sesion: 1,
    concepto: 'Savings Plans o instancias reservadas para uso constante',
    repaso: ['s1-precios/1', 's7-precios/2'],
    texto: 'Don Ramiro está dispuesto a firmar un compromiso largo si a cambio le cobran menos por el servidor de ventas, que nunca se apaga. ¿Qué le conviene?',
    opciones: [
      {
        texto: 'Un Savings Plan o una instancia reservada a 3 años',
        retro: '¡Exacto! Si el servidor corre siempre durante años, comprometerse por 3 años da hasta 72 % de descuento, sin riesgo de que AWS lo apague.'
      },
      {
        texto: 'Instancias Spot',
        retro: 'Spot no pide compromiso y es muy barata, pero AWS puede recuperar la máquina con 2 minutos de aviso. Un sistema de ventas que nunca se apaga no aguanta eso.'
      },
      {
        texto: 'On-Demand, que cobra por segundo y no pide ningún compromiso',
        retro: 'On-Demand es para usos cortos o impredecibles. Para 3 años seguidos es la opción más cara: no tiene descuento.'
      },
      {
        texto: 'Un Dedicated Host, un servidor físico solo para la tortillería',
        retro: 'Un Dedicated Host es para licencias ligadas al hardware o reglas que piden un servidor exclusivo. El caso no pide eso y cuesta más.'
      }
    ],
    correcta: 0
  },

  /* ------------------------------------------------- c2 · Gimnasios Pulso */
  {
    id: 'c2p1',
    caso: 'c2',
    tema: 'Tecnología y servicios',
    sesion: 6,
    concepto: 'Amazon EC2 Auto Scaling',
    repaso: 's6-elasticidad/2',
    texto: '¿Qué agrega servidores EC2 cuando sube la carga de enero y los quita cuando baja, sin que nadie lo haga a mano?',
    opciones: [
      {
        texto: 'Elastic Load Balancing',
        retro: 'El balanceador reparte a los socios entre los servidores que ya existen, pero no crea ni elimina servidores.'
      },
      {
        texto: 'Un tipo de instancia más grande',
        retro: 'Cambiar a una instancia más grande es escalar vertical: es una sola máquina, hay que detenerla y no se encoge sola en febrero.'
      },
      {
        texto: 'Amazon EC2 Auto Scaling',
        retro: '¡Correcto! Un grupo de Auto Scaling agrega instancias cuando sube la carga y las quita cuando baja, entre el mínimo y el máximo que tú pongas.'
      },
      {
        texto: 'AWS CloudTrail',
        retro: 'CloudTrail registra quién hizo qué en la cuenta. No enciende ni apaga servidores.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c2p2',
    caso: 'c2',
    tema: 'Tecnología y servicios',
    sesion: 6,
    concepto: 'Elastic Load Balancing',
    repaso: 's6-balanceadores/1',
    texto: 'Con varios servidores encendidos, ¿qué recibe a los socios en una sola dirección y los reparte entre los servidores sanos?',
    opciones: [
      {
        texto: 'Una NAT Gateway',
        retro: 'La NAT Gateway deja que servidores privados salgan a internet. No recibe a los socios ni reparte el tráfico.'
      },
      {
        texto: 'Un Application Load Balancer',
        retro: '¡Exacto! El Application Load Balancer (parte de Elastic Load Balancing) recibe a todos en una sola dirección y los reparte entre los servidores sanos, en varias zonas.'
      },
      {
        texto: 'Un grupo de seguridad con el puerto 443 abierto',
        retro: 'El grupo de seguridad es el firewall de cada servidor: decide qué tráfico entra, pero no lo reparte.'
      },
      {
        texto: 'Una tabla de rutas de la VPC',
        retro: 'La tabla de rutas dice hacia dónde sale el tráfico de una subred. No reparte a los usuarios entre servidores.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c2p3',
    caso: 'c2',
    tema: 'Conceptos de la nube',
    sesion: 1,
    concepto: 'Alta disponibilidad con varias zonas',
    repaso: 's1-global/1',
    texto: 'Si se va la luz en el centro de datos donde vive la app, los socios no deben notarlo. ¿Cómo reparten los servidores?',
    opciones: [
      {
        texto: 'Todos en la misma zona, para que se comuniquen más rápido',
        retro: 'Si todos están en la misma zona, un apagón en esa zona los tumba a todos juntos.'
      },
      {
        texto: 'En una ubicación de borde de Monterrey',
        retro: 'Las ubicaciones de borde guardan copias de contenido y responden DNS; ahí no se corren los servidores de la app.'
      },
      {
        texto: 'En un solo servidor más grande, con más memoria',
        retro: 'Un servidor más grande sigue siendo uno solo: si falla su centro de datos, la app se cae.'
      },
      {
        texto: 'En dos o más zonas de disponibilidad de la región',
        retro: '¡Correcto! Cada zona tiene su propia energía y red. Si una falla, los servidores de las otras siguen atendiendo: eso es alta disponibilidad.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c2p4',
    caso: 'c2',
    tema: 'Seguridad y cumplimiento',
    sesion: 10,
    concepto: 'AWS IAM Identity Center',
    repaso: ['s10-examen/3', 's2-identidades/1'],
    texto: 'Cada empleado de oficina tiene un usuario distinto en cada una de las 3 cuentas y ya no recuerda sus contraseñas. ¿Qué servicio les da un solo inicio de sesión para todas?',
    opciones: [
      {
        texto: 'AWS IAM Identity Center',
        retro: '¡Exacto! IAM Identity Center da un solo inicio de sesión para que los empleados lleguen a varias cuentas de AWS.'
      },
      {
        texto: 'Amazon Cognito',
        retro: 'Cognito es para los usuarios de tus apps, como los socios que apartan clases. Para los empleados que entran a las cuentas de AWS se usa Identity Center.'
      },
      {
        texto: 'Un usuario raíz que compartan los 40',
        retro: 'El raíz nunca se comparte ni se usa a diario: puede todo y nadie sabría quién hizo qué.'
      },
      {
        texto: 'AWS Artifact',
        retro: 'Artifact entrega los reportes de cumplimiento de AWS. No da acceso a nadie.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c2p5',
    caso: 'c2',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'AWS CloudTrail: quién hizo qué',
    repaso: ['s2-servicios/2', 's6-monitorear/1'],
    texto: 'La alarma que avisaba cuando la app se saturaba desapareció y nadie admite haberla borrado. ¿Qué servicio muestra qué usuario la eliminó y cuándo?',
    opciones: [
      {
        texto: 'Amazon CloudWatch',
        retro: 'La alarma vivía en CloudWatch, pero CloudWatch mide y avisa; no guarda quién borró cada cosa. Quién hizo qué lo registra otro servicio.'
      },
      {
        texto: 'AWS CloudTrail',
        retro: '¡Correcto! CloudTrail registra cada llamada a la API: qué usuario eliminó la alarma, a qué hora y desde qué IP.'
      },
      {
        texto: 'Amazon Inspector',
        retro: 'Inspector busca vulnerabilidades en el software de tus servidores. No guarda quién hizo cada acción.'
      },
      {
        texto: 'AWS Trusted Advisor',
        retro: 'Trusted Advisor recomienda cómo ahorrar y qué dejaste inseguro, pero no dice quién borró la alarma.'
      }
    ],
    correcta: 1
  },

  /* ----------------------------------------------- c3 · Editorial Colibrí */
  {
    id: 'c3p1',
    caso: 'c3',
    tema: 'Tecnología y servicios',
    sesion: 3,
    concepto: 'Amazon CloudFront',
    repaso: 's3-borde/2',
    texto: 'Los maestros que viven lejos de la capital descargan los PDF muy lento. ¿Qué servicio guarda copias de los libros cerca de ellos?',
    opciones: [
      {
        texto: 'Amazon Route 53',
        retro: 'Route 53 traduce el nombre del sitio a una dirección IP; no guarda copias de los PDF.'
      },
      {
        texto: 'Una réplica de lectura de RDS',
        retro: 'Las réplicas de lectura reparten consultas de una base de datos. Los PDF son archivos, no consultas a una base.'
      },
      {
        texto: 'AWS Direct Connect',
        retro: 'Direct Connect es una línea privada entre un centro de datos y AWS. Los maestros descargan desde su casa o su escuela, por internet.'
      },
      {
        texto: 'Amazon CloudFront',
        retro: '¡Correcto! CloudFront es una red de entrega de contenido: guarda copias de los PDF en ubicaciones de borde cerca de los maestros, y bajan más rápido.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c3p2',
    caso: 'c3',
    tema: 'Conceptos de la nube',
    sesion: 7,
    concepto: 'Pilar de sostenibilidad',
    repaso: 's7-buenas-practicas/1',
    texto: 'La editorial ya imprime en papel reciclado y ahora quiere que su tecnología también contamine menos, usando menos recursos para el mismo trabajo. ¿Qué pilar de Well-Architected sigue?',
    opciones: [
      {
        texto: 'Seguridad',
        retro: 'El pilar de seguridad protege datos y accesos. El caso habla del impacto ambiental.'
      },
      {
        texto: 'Eficiencia del rendimiento',
        retro: 'Eficiencia del rendimiento busca el recurso adecuado para que el sistema responda bien. Contaminar menos es la meta de otro pilar.'
      },
      {
        texto: 'Sostenibilidad',
        retro: '¡Exacto! El pilar de sostenibilidad busca reducir el impacto ambiental: usar menos recursos para el mismo trabajo, como apagar lo que no se usa.'
      },
      {
        texto: 'Excelencia operativa',
        retro: 'Excelencia operativa trata de operar y mejorar bien: automatizar y aprender de las fallas. No se enfoca en el medio ambiente.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c3p3',
    caso: 'c3',
    tema: 'Tecnología y servicios',
    sesion: 4,
    concepto: 'S3 Glacier Deep Archive',
    repaso: 's4-s3/2',
    texto: 'Para los manuscritos escaneados, ¿qué clase de S3 cuesta menos, sabiendo que casi nunca se abren y que esperar un día por uno no es problema?',
    opciones: [
      {
        texto: 'S3 Standard',
        retro: 'Standard es para archivos que se usan seguido. Para algo que casi nunca se abre es de las clases más caras.'
      },
      {
        texto: 'S3 Intelligent-Tiering',
        retro: 'Intelligent-Tiering conviene cuando no sabes qué tan seguido se usarán los datos. Aquí sí se sabe: casi nunca.'
      },
      {
        texto: 'S3 Glacier Deep Archive',
        retro: '¡Correcto! Deep Archive es la clase más barata, para datos que se guardan años y casi nunca se leen. Tarda hasta 12 horas en devolverlos, y la editorial puede esperar un día.'
      },
      {
        texto: 'S3 Standard-IA (acceso poco frecuente)',
        retro: 'Standard-IA es para datos que se leen más o menos una vez al mes y deben salir al instante. Para guardar 15 años sin prisa hay una clase mucho más barata.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c3p4',
    caso: 'c3',
    tema: 'Facturación, precios y soporte',
    sesion: 7,
    concepto: 'AWS Health Dashboard',
    repaso: ['s7-soporte/2', 's12-examen/3'],
    texto: 'La mañana en que los PDF dejaron de bajar, el equipo no sabía si el problema era suyo o de AWS. ¿Dónde ve si AWS tiene una falla que toque sus propios recursos?',
    opciones: [
      {
        texto: 'AWS Health Dashboard',
        retro: '¡Exacto! El Health Dashboard dice si una falla o un mantenimiento de AWS afecta tus recursos. Trusted Advisor mira tu cuenta; Health mira a AWS.'
      },
      {
        texto: 'AWS Trusted Advisor',
        retro: 'Trusted Advisor revisa tu cuenta y recomienda cómo ahorrar o qué dejaste inseguro. No avisa de fallas de AWS.'
      },
      {
        texto: 'AWS Cost Explorer',
        retro: 'Cost Explorer muestra en qué se fue el dinero. No dice si AWS tiene una falla.'
      },
      {
        texto: 'El historial de AWS CloudTrail',
        retro: 'CloudTrail registra quién hizo qué en tu cuenta. Una falla de AWS no aparece ahí como una acción de alguien.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c3p5',
    caso: 'c3',
    tema: 'Seguridad y cumplimiento',
    sesion: 4,
    concepto: 'S3 Block Public Access',
    repaso: 's4-seguridad/1',
    texto: 'Un editor podría cambiar un permiso sin querer y dejar los borradores a la vista de todo internet. ¿Qué configuración del bucket lo impide?',
    opciones: [
      {
        texto: 'El versionado de objetos',
        retro: 'El versionado recupera archivos borrados o sobrescritos, pero no impide que queden públicos.'
      },
      {
        texto: 'Block Public Access',
        retro: '¡Correcto! Block Public Access impide que el bucket o sus objetos se vuelvan públicos por error, aunque alguien cambie un permiso. Viene encendido por omisión.'
      },
      {
        texto: 'Una regla de ciclo de vida a Glacier',
        retro: 'El ciclo de vida mueve o borra archivos según su edad para ahorrar. No controla quién puede verlos.'
      },
      {
        texto: 'Una alarma de CloudWatch sobre la CPU',
        retro: 'Una alarma de CPU vigila el rendimiento de un servidor. Un bucket no tiene CPU y la alarma no bloquea accesos.'
      }
    ],
    correcta: 1
  },

  /* -------------------------------------------- c4 · Hotel Bahía Turquesa */
  {
    id: 'c4p1',
    caso: 'c4',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'AWS Artifact',
    repaso: ['s2-responsabilidad/2', 's10-examen/3'],
    texto: 'El banco no acepta la palabra del hotel: quiere el documento oficial de la auditoría PCI DSS de AWS. ¿Dónde lo consigue el hotel, sin costo?',
    opciones: [
      {
        texto: 'Amazon Inspector',
        retro: 'Inspector revisa vulnerabilidades en tus servidores. No entrega reportes de auditoría de AWS.'
      },
      {
        texto: 'AWS Trusted Advisor',
        retro: 'Trusted Advisor revisa tu cuenta y da recomendaciones; no tiene los reportes de cumplimiento de AWS.'
      },
      {
        texto: 'AWS CloudTrail',
        retro: 'CloudTrail registra quién hizo qué en tu cuenta. El banco pide un reporte de auditoría de AWS, no un historial de acciones.'
      },
      {
        texto: 'AWS Artifact',
        retro: '¡Correcto! En AWS Artifact se descargan gratis los reportes de cumplimiento de AWS, como PCI DSS, ISO 27001 o SOC 2.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c4p2',
    caso: 'c4',
    tema: 'Seguridad y cumplimiento',
    sesion: 10,
    concepto: 'AWS WAF',
    repaso: ['s10-examen/1', 's2-servicios/3'],
    texto: 'Unos robots escriben código SQL en el campo del nombre del formulario de reservas. ¿Qué servicio revisa cada petición web y las bloquea?',
    opciones: [
      {
        texto: 'AWS Shield Standard',
        retro: 'Shield protege contra ataques DDoS, que saturan con tráfico. La inyección SQL viene escondida dentro de las peticiones web.'
      },
      {
        texto: 'AWS WAF',
        retro: '¡Exacto! WAF es el firewall de aplicaciones web: revisa cada petición y bloquea ataques como la inyección SQL o el XSS.'
      },
      {
        texto: 'Un grupo de seguridad que cierre el puerto 443',
        retro: 'Cerrar el 443 dejaría fuera a todos los huéspedes. El grupo de seguridad no lee lo que trae cada petición.'
      },
      {
        texto: 'Amazon GuardDuty',
        retro: 'GuardDuty detecta actividad sospechosa en tu cuenta, pero no revisa ni bloquea las peticiones del formulario.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c4p3',
    caso: 'c4',
    tema: 'Tecnología y servicios',
    sesion: 13,
    concepto: 'Amazon Comprehend',
    repaso: ['s13-examen/5', 's8-extras/1'],
    texto: '¿Qué servicio lee las reseñas de los huéspedes y dice si cada una es positiva o negativa?',
    opciones: [
      {
        texto: 'Amazon Comprehend',
        retro: '¡Correcto! Comprehend “entiende” un texto: dice si es positivo o negativo y de qué trata, sin que entrenes un modelo.'
      },
      {
        texto: 'Amazon Polly',
        retro: 'Polly “habla”: convierte texto en voz. No dice si una reseña es buena o mala.'
      },
      {
        texto: 'Amazon Rekognition',
        retro: 'Rekognition “ve”: reconoce caras y objetos en fotos y video. Las reseñas son texto.'
      },
      {
        texto: 'Amazon Translate',
        retro: 'Translate traduce un texto a otro idioma, pero no dice si la opinión es positiva o negativa.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c4p4',
    caso: 'c4',
    tema: 'Facturación, precios y soporte',
    sesion: 7,
    concepto: 'AWS Marketplace',
    repaso: ['s7-soporte/2', 's12-examen/2'],
    texto: 'El hotel quiere un sistema de gestión hotelera hecho por otra empresa, listo para correr en AWS y cobrado en su misma factura de AWS. ¿Dónde lo busca?',
    opciones: [
      {
        texto: 'AWS Artifact',
        retro: 'Artifact entrega los reportes de cumplimiento de AWS. No vende software.'
      },
      {
        texto: 'AWS Pricing Calculator',
        retro: 'La calculadora estima costos de servicios de AWS. No vende programas de otras empresas.'
      },
      {
        texto: 'AWS Marketplace',
        retro: '¡Correcto! Marketplace es una tienda de software de otras empresas, listo para correr en AWS y cobrado en tu misma factura.'
      },
      {
        texto: 'AWS Health Dashboard',
        retro: 'Health Dashboard avisa de fallas de AWS que afectan tus recursos. No es una tienda.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c4p5',
    caso: 'c4',
    tema: 'Conceptos de la nube',
    sesion: 7,
    concepto: 'Pilar de fiabilidad',
    repaso: 's7-buenas-practicas/1',
    texto: 'Al revisar su sitio con el Well-Architected Framework, lo que más le preocupa al hotel es que, si algo falla en plena temporada, el sitio vuelva a funcionar sin que nadie haga nada. ¿En qué pilar se enfoca?',
    opciones: [
      {
        texto: 'Optimización de costos',
        retro: 'Optimización de costos busca pagar solo lo que sirve: apagar lo ocioso y elegir bien cómo pagar.'
      },
      {
        texto: 'Sostenibilidad',
        retro: 'Sostenibilidad busca reducir el impacto ambiental usando menos recursos.'
      },
      {
        texto: 'Eficiencia del rendimiento',
        retro: 'Eficiencia del rendimiento trata de usar el recurso adecuado, como el tipo de instancia justo. Recuperarse de fallas es de otro pilar.'
      },
      {
        texto: 'Fiabilidad',
        retro: '¡Correcto! El pilar de fiabilidad pregunta si el sistema se recupera solo de las fallas: varias zonas, Auto Scaling y respaldos.'
      }
    ],
    correcta: 3
  },

  /* ------------------------------------ c5 · Ferretería El Tornillo Feliz */
  {
    id: 'c5p1',
    caso: 'c5',
    tema: 'Tecnología y servicios',
    sesion: 5,
    concepto: 'Amazon RDS: base relacional administrada',
    repaso: 's5-relacionales/2',
    texto: 'El técnico ya no quiere parchar ni respaldar a mano la base MySQL. ¿Adónde la llevan?',
    opciones: [
      {
        texto: 'A Amazon RDS for MySQL',
        retro: '¡Correcto! RDS es una base relacional administrada: AWS parcha el motor y el sistema operativo, y saca los respaldos automáticos. La ferretería sigue usando MySQL.'
      },
      {
        texto: 'A Amazon DynamoDB',
        retro: 'DynamoDB es administrada, pero es NoSQL de llave y valor: habría que rediseñar la base y la tienda. El caso solo pide dejar de parchar y respaldar su MySQL.'
      },
      {
        texto: 'A una instancia EC2 más grande',
        retro: 'En EC2 el técnico seguiría parchando y respaldando todo él solo: más grande no quiere decir administrada.'
      },
      {
        texto: 'A un bucket de S3 Glacier',
        retro: 'Glacier es para archivar archivos que casi nunca se leen. Una base que la tienda consulta todo el día no puede vivir ahí.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c5p2',
    caso: 'c5',
    tema: 'Tecnología y servicios',
    sesion: 5,
    concepto: 'Réplicas de lectura de RDS',
    repaso: 's5-disponibilidad/1',
    texto: 'En el Hot Sale casi todas las visitas solo miran precios del catálogo y la base no se da abasto. ¿Qué agregan en RDS para que otras copias atiendan esas consultas?',
    opciones: [
      {
        texto: 'Multi-AZ con una copia en espera',
        retro: 'Multi-AZ es para disponibilidad: la copia en espera toma el lugar de la principal si falla, pero no atiende consultas.'
      },
      {
        texto: 'Un snapshot manual',
        retro: 'Un snapshot es una foto de la base para respaldo. No atiende ninguna consulta.'
      },
      {
        texto: 'Réplicas de lectura',
        retro: '¡Exacto! Las réplicas de lectura atienden consultas de solo lectura, como ver el catálogo, y le quitan trabajo a la base principal.'
      },
      {
        texto: 'Respaldos automáticos de 35 días',
        retro: 'Los respaldos automáticos sirven para regresar la base a un momento anterior, no para repartir consultas.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c5p3',
    caso: 'c5',
    tema: 'Conceptos de la nube',
    sesion: 6,
    concepto: 'Escalar horizontalmente',
    repaso: 's6-elasticidad/1',
    texto: 'En vez de cambiar su servidor por uno más potente, la ferretería tendrá 4 servidores iguales trabajando juntos. ¿Qué está haciendo?',
    opciones: [
      {
        texto: 'Escalar verticalmente',
        retro: 'Escalar vertical es justo lo que no hacen: cambiar a una máquina más grande. Tiene un límite y hay que detenerla.'
      },
      {
        texto: 'Migrar con rehost',
        retro: 'Rehost es una estrategia para mudar una aplicación tal cual a la nube. Aquí no se habla de mudanza, sino de cómo crecer.'
      },
      {
        texto: 'Usar una Capacity Reservation',
        retro: 'Una Capacity Reservation aparta capacidad en una zona; no describe tener más servidores iguales trabajando juntos.'
      },
      {
        texto: 'Escalar horizontalmente',
        retro: '¡Correcto! Escalar horizontal es abrir más cajas: más servidores iguales trabajando juntos. Casi no tiene límite y no hay que apagar nada.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c5p4',
    caso: 'c5',
    tema: 'Seguridad y cumplimiento',
    sesion: 10,
    concepto: 'Amazon Inspector',
    repaso: ['s10-examen/2', 's2-servicios/2'],
    texto: 'Antes del Hot Sale, el dueño quiere saber si el software de alguno de sus servidores EC2 tiene vulnerabilidades conocidas que urge parchar. ¿Qué servicio lo revisa?',
    opciones: [
      {
        texto: 'Amazon Macie',
        retro: 'Macie busca datos personales en los buckets de S3; no revisa el software de los servidores.'
      },
      {
        texto: 'Amazon Inspector',
        retro: '¡Correcto! Inspector inspecciona instancias EC2, imágenes de contenedor y funciones Lambda en busca de vulnerabilidades conocidas, y las ordena por gravedad.'
      },
      {
        texto: 'AWS Artifact',
        retro: 'Artifact entrega los reportes de cumplimiento de AWS. No revisa tus servidores.'
      },
      {
        texto: 'Amazon GuardDuty',
        retro: 'GuardDuty detecta amenazas, como accesos desde IP sospechosas. Revisar si el software tiene fallas conocidas le toca a otro servicio.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c5p5',
    caso: 'c5',
    tema: 'Facturación, precios y soporte',
    sesion: 12,
    concepto: 'Etiquetas de asignación de costos',
    repaso: ['s7-herramientas/1', 's12-repaso/1'],
    texto: 'La contadora quiere que el reporte de gastos diga cuánto va de la tienda en línea y cuánto de la bodega, aunque los dos sistemas viven en la misma cuenta. ¿Qué le ponen a cada recurso?',
    opciones: [
      {
        texto: 'Su propio grupo de seguridad',
        retro: 'Un grupo de seguridad decide qué tráfico entra a un servidor. No dice a qué sistema pertenece cada peso de la factura.'
      },
      {
        texto: 'Una etiqueta de asignación de costos',
        retro: '¡Exacto! Se pone una etiqueta como Sistema=tienda o Sistema=bodega a cada recurso, se activa en Billing y Cost Explorer reparte el gasto por ella.'
      },
      {
        texto: 'Una alarma de CloudWatch con su nombre',
        retro: 'Una alarma avisa cuando una métrica pasa de un límite. No separa el gasto de cada sistema en la factura.'
      },
      {
        texto: 'Un rol de IAM distinto para cada sistema',
        retro: 'Un rol da permisos a quien se lo pone. No reparte la factura entre la tienda y la bodega.'
      }
    ],
    correcta: 1
  },

  /* ------------------------------------------------------ c6 · Lingua Viva */
  {
    id: 'c6p1',
    caso: 'c6',
    tema: 'Tecnología y servicios',
    sesion: 8,
    concepto: 'Amazon Lex',
    repaso: ['s8-extras/1', 's13-examen/5'],
    texto: '¿Qué servicio sirve para construir el chatbot de texto y voz con el que los alumnos practican conversación?',
    opciones: [
      {
        texto: 'Amazon Lex',
        retro: '¡Correcto! Lex “conversa”: sirve para construir chatbots de voz o de texto.'
      },
      {
        texto: 'Amazon Polly',
        retro: 'Polly solo “habla”: convierte texto en voz. No entiende lo que el alumno le dice ni le contesta.'
      },
      {
        texto: 'Amazon Textract',
        retro: 'Textract “lee papeles”: saca texto y tablas de documentos escaneados.'
      },
      {
        texto: 'Amazon Rekognition',
        retro: 'Rekognition “ve”: reconoce caras y objetos en fotos y video. No conversa.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c6p2',
    caso: 'c6',
    tema: 'Tecnología y servicios',
    sesion: 13,
    concepto: 'Amazon SageMaker AI',
    repaso: 's13-examen/6',
    texto: 'Los científicos de datos quieren construir y entrenar su propio modelo con los 50,000 audios. ¿Qué servicio está hecho para eso?',
    opciones: [
      {
        texto: 'Amazon Transcribe',
        retro: 'Transcribe pasa voz a texto con un modelo que ya viene entrenado. No sirve para entrenar un modelo propio.'
      },
      {
        texto: 'Amazon Q, el asistente de IA generativa',
        retro: 'Amazon Q es un asistente ya hecho para responder y ayudar a programar. No entrena el modelo de la escuela.'
      },
      {
        texto: 'Amazon Comprehend',
        retro: 'Comprehend analiza textos con modelos ya entrenados. Aquí se trata de audios y de un modelo propio.'
      },
      {
        texto: 'Amazon SageMaker AI',
        retro: '¡Exacto! SageMaker AI sirve para construir, entrenar y desplegar tus propios modelos de aprendizaje automático.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c6p3',
    caso: 'c6',
    tema: 'Tecnología y servicios',
    sesion: 11,
    concepto: 'AWS Lambda',
    repaso: ['s6-serverless/1', 's11-caso/3'],
    texto: 'Los audios de tarea deben procesarse en cuanto el alumno los sube, y la escuela no quiere servidores encendidos esperando a que lleguen. ¿Qué servicio corre ese código?',
    opciones: [
      {
        texto: 'Una instancia EC2 encendida todo el día',
        retro: 'Una instancia EC2 es un servidor que hay que administrar y se paga aunque no lleguen audios.'
      },
      {
        texto: 'Amazon EBS',
        retro: 'EBS es el disco de una instancia EC2. Guarda datos, pero no corre código.'
      },
      {
        texto: 'AWS Lambda',
        retro: '¡Correcto! Lambda corre tu función cuando llega un evento, como un audio nuevo en S3, sin servidores que administrar, y cobra por ejecución y por el tiempo que corre.'
      },
      {
        texto: 'Amazon Lightsail',
        retro: 'Lightsail da servidores sencillos con precio mensual fijo: sigue siendo un servidor encendido que se paga todo el mes.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c6p4',
    caso: 'c6',
    tema: 'Conceptos de la nube',
    sesion: 13,
    concepto: 'Las 7R de migración: refactor',
    repaso: ['s13-examen/1', 's8-extras/3'],
    texto: 'La plataforma vieja se va a reescribir desde cero como funciones sin servidores. ¿Qué estrategia de migración es?',
    opciones: [
      {
        texto: 'Refactor (rediseñar)',
        retro: '¡Correcto! Refactor es reescribir la aplicación para aprovechar la nube, por ejemplo sin servidores. Es la que más tarda, pero la que más cambia.'
      },
      {
        texto: 'Rehost (lift and shift)',
        retro: 'Rehost es mover la aplicación tal como está. Aquí la van a reescribir desde cero.'
      },
      {
        texto: 'Retain (retener)',
        retro: 'Retain es dejar la aplicación donde está, por ahora. Lingua Viva sí la va a cambiar.'
      },
      {
        texto: 'Relocate (reubicar)',
        retro: 'Relocate es mover un entorno completo de VMware a AWS sin cambiarlo. Aquí se reescribe todo.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c6p5',
    caso: 'c6',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'Principio de mínimo privilegio',
    repaso: ['s2-identidades/3', 's2-identidades/1'],
    texto: 'Los maestros solo deben poder subir y ver las grabaciones de sus clases, nada más. ¿Qué principio de seguridad siguen al darles sus permisos?',
    opciones: [
      {
        texto: 'Darles AdministratorAccess para que no batallen',
        retro: 'AdministratorAccess deja hacer todo en la cuenta: lo contrario de lo que pide el caso.'
      },
      {
        texto: 'Mínimo privilegio',
        retro: '¡Exacto! Mínimo privilegio es dar a cada quien los permisos justos para su trabajo, ni uno más: subir y ver grabaciones.'
      },
      {
        texto: 'Que todos entren con el usuario raíz',
        retro: 'El raíz puede todo y no debe usarse a diario, mucho menos entre 30 personas.'
      },
      {
        texto: 'Responsabilidad compartida: AWS decide sus permisos',
        retro: 'Quién tiene acceso y con qué permisos siempre le toca al cliente, no a AWS.'
      }
    ],
    correcta: 1
  },

  /* ---------------------------------- c7 · Veterinaria Huellitas del Norte */
  {
    id: 'c7p1',
    caso: 'c7',
    tema: 'Conceptos de la nube',
    sesion: 8,
    concepto: 'Las 7R de migración: retire',
    repaso: ['s8-extras/3', 's13-examen/1'],
    texto: 'En lugar de mudar el sistema de citas por fax, el equipo decide apagarlo para siempre. ¿Cómo se llama esa estrategia de migración?',
    opciones: [
      {
        texto: 'Rehost: moverlo tal cual a EC2',
        retro: 'Rehost es mudarlo tal cual a la nube. El equipo decidió no mudarlo: lo apaga.'
      },
      {
        texto: 'Repurchase: cambiarlo por un SaaS',
        retro: 'Repurchase es cambiar tu sistema por otro producto. Aquí no lo cambian por nada: lo apagan.'
      },
      {
        texto: 'Retire: apagarlo',
        retro: '¡Correcto! Retire es dar de baja lo que ya no sirve. Si nadie lo usa desde 2022, se apaga y no se muda.'
      },
      {
        texto: 'Retain: dejarlo donde está por ahora',
        retro: 'Retain es dejarlo donde está, todavía encendido, para decidir después. El equipo ya decidió apagarlo.'
      }
    ],
    correcta: 2
  },
  {
    id: 'c7p2',
    caso: 'c7',
    tema: 'Seguridad y cumplimiento',
    sesion: 2,
    concepto: 'AWS KMS: llaves de cifrado',
    repaso: 's2-servicios/1',
    texto: '¿Qué servicio crea y guarda las llaves con que se cifrarán las radiografías, bajo el control de la veterinaria?',
    opciones: [
      {
        texto: 'AWS Secrets Manager',
        retro: 'Secrets Manager guarda contraseñas y llaves de API para que no vivan en el código. Las llaves de cifrado las crea otro servicio.'
      },
      {
        texto: 'AWS Certificate Manager',
        retro: 'Certificate Manager da certificados SSL/TLS para HTTPS, es decir, para cifrar en tránsito. No guarda las llaves que cifran las radiografías en S3.'
      },
      {
        texto: 'AWS CloudTrail',
        retro: 'CloudTrail registra cada vez que se usa una llave, pero no crea ni guarda llaves.'
      },
      {
        texto: 'AWS KMS',
        retro: '¡Exacto! KMS crea y guarda las llaves de cifrado. Con una llave propia (SSE-KMS), la veterinaria decide quién puede usarla.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c7p3',
    caso: 'c7',
    tema: 'Seguridad y cumplimiento',
    sesion: 10,
    concepto: 'Amazon Macie',
    repaso: ['s10-examen/2', 's2-servicios/2'],
    texto: '¿Qué servicio busca en los buckets de S3 archivos con datos personales, como los teléfonos y direcciones de los dueños?',
    opciones: [
      {
        texto: 'Amazon Macie',
        retro: '¡Correcto! Macie encuentra datos sensibles (nombres, direcciones, teléfonos, tarjetas) en los buckets de S3, sin revisar archivo por archivo.'
      },
      {
        texto: 'Amazon Inspector',
        retro: 'Inspector busca vulnerabilidades en el software de servidores, contenedores y funciones. No lee lo que hay dentro de los archivos de S3.'
      },
      {
        texto: 'AWS Config',
        retro: 'Config dice cómo están configurados tus recursos y si cumplen tus reglas. No busca datos personales dentro de los archivos.'
      },
      {
        texto: 'Amazon Detective',
        retro: 'Detective ayuda a investigar un incidente que ya pasó. No revisa el contenido de los buckets.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c7p4',
    caso: 'c7',
    tema: 'Conceptos de la nube',
    sesion: 13,
    concepto: 'AWS CAF: adoptar la nube en toda la organización',
    repaso: ['s13-examen/2', 's7-buenas-practicas/2'],
    texto: 'La directora quiere una guía de AWS para adoptar la nube en toda la organización: personas, gobierno, plataforma, seguridad y operaciones. ¿Cuál es?',
    opciones: [
      {
        texto: 'AWS Well-Architected Framework',
        retro: 'Well-Architected revisa una carga de trabajo, como un sistema en particular. La guía para toda la organización es otra.'
      },
      {
        texto: 'AWS Cloud Adoption Framework (CAF)',
        retro: '¡Correcto! El CAF guía a toda la organización para adoptar la nube, en seis perspectivas: Business, People y Governance (negocio); Platform, Security y Operations (técnicas).'
      },
      {
        texto: 'El acuerdo de nivel de servicio (SLA) de cada servicio',
        retro: 'Un SLA dice qué disponibilidad promete AWS para un servicio. No es una guía para capacitar a la gente ni para organizar la mudanza.'
      },
      {
        texto: 'AWS Artifact',
        retro: 'Artifact entrega reportes de cumplimiento y acuerdos de AWS. No es una guía para adoptar la nube.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c7p5',
    caso: 'c7',
    tema: 'Facturación, precios y soporte',
    sesion: 7,
    concepto: 'AWS Trusted Advisor',
    repaso: 's7-soporte/2',
    texto: 'Ya en AWS, ¿qué servicio revisa la cuenta de la veterinaria y le avisa si dejó un puerto abierto a todo internet o un servidor encendido sin usarse?',
    opciones: [
      {
        texto: 'AWS Health Dashboard',
        retro: 'Health Dashboard dice si una falla de AWS afecta tus recursos. Mira a AWS, no tu cuenta.'
      },
      {
        texto: 'AWS Pricing Calculator',
        retro: 'La calculadora estima costos antes de crear algo; no revisa lo que ya tienes ni ve puertos abiertos.'
      },
      {
        texto: 'AWS Trusted Advisor',
        retro: '¡Exacto! Trusted Advisor revisa tu cuenta y recomienda en costos (como un servidor casi sin uso), rendimiento, seguridad (como un puerto abierto a todo internet), tolerancia a fallas y límites de servicio.'
      },
      {
        texto: 'AWS Marketplace',
        retro: 'Marketplace es una tienda de software de otras empresas. No revisa tu cuenta.'
      }
    ],
    correcta: 2
  },

  /* --------------------------------------------- c8 · Miel Flor de Tajonal */
  {
    id: 'c8p1',
    caso: 'c8',
    tema: 'Tecnología y servicios',
    sesion: 9,
    concepto: 'Amazon Lightsail',
    repaso: 's9-examen/2',
    texto: 'El tesorero solo aprueba la página si sabe exactamente cuánto pagará cada mes y nadie tiene que aprender a armar redes. ¿Qué servicio de AWS les conviene?',
    opciones: [
      {
        texto: 'Amazon EC2 con Auto Scaling',
        retro: 'Con EC2 y Auto Scaling hay que armar la red y el escalado, y el costo cambia con el uso. La cooperativa pidió algo sencillo y de precio fijo.'
      },
      {
        texto: 'AWS CloudFormation',
        retro: 'CloudFormation crea recursos desde una plantilla; no es un servicio de páginas con precio fijo.'
      },
      {
        texto: 'AWS Elastic Beanstalk',
        retro: 'Beanstalk monta servidores, balanceador y escalado a partir de tu código, y pagas lo que crea: no tiene precio fijo al mes.'
      },
      {
        texto: 'Amazon Lightsail',
        retro: '¡Correcto! Lightsail da un servidor o sitio sencillo con un precio mensual fijo que incluye disco y transferencia de datos, sin aprender VPC.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c8p2',
    caso: 'c8',
    tema: 'Tecnología y servicios',
    sesion: 5,
    concepto: 'Amazon DynamoDB',
    repaso: 's5-nosql/1',
    texto: 'Cada lectura se guarda y se busca por el número de colmena, en milisegundos y sin servidores que administrar. ¿Qué base de datos usan?',
    opciones: [
      {
        texto: 'Amazon Redshift',
        retro: 'Redshift es un almacén de datos para analizar años de información, no para guardar y buscar cada lectura en milisegundos.'
      },
      {
        texto: 'MySQL instalado en una instancia EC2',
        retro: 'MySQL en EC2 obliga a administrar el servidor, y el caso pide no administrar ninguno.'
      },
      {
        texto: 'Amazon Neptune',
        retro: 'Neptune es una base de grafos, para relaciones como redes sociales. Aquí todo se busca por una llave.'
      },
      {
        texto: 'Amazon DynamoDB',
        retro: '¡Exacto! DynamoDB es NoSQL de llave y valor, sin servidores, y responde en milisegundos. El número de colmena es la llave.'
      }
    ],
    correcta: 3
  },
  {
    id: 'c8p3',
    caso: 'c8',
    tema: 'Conceptos de la nube',
    sesion: 1,
    concepto: 'Elegir la región por cumplimiento',
    repaso: 's1-global/2',
    texto: 'Los compradores exigen que los datos de trazabilidad se queden en la Unión Europea. ¿Dónde los guarda la cooperativa?',
    opciones: [
      {
        texto: 'En la región de México, que está más cerca de los apicultores',
        retro: 'La cercanía importa, pero una exigencia legal o de contrato manda sobre todo lo demás.'
      },
      {
        texto: 'En una región de AWS dentro de la Unión Europea',
        retro: '¡Correcto! El cumplimiento es el primer factor para elegir región: si los datos deben quedarse en la Unión Europea, se guardan en una región de ahí.'
      },
      {
        texto: 'En una ubicación de borde de CloudFront en Europa',
        retro: 'Las ubicaciones de borde guardan copias temporales de contenido. Los datos viven en una región.'
      },
      {
        texto: 'En la región más barata, sin importar el país',
        retro: 'El precio cuenta, pero nunca por encima de una exigencia de cumplimiento.'
      }
    ],
    correcta: 1
  },
  {
    id: 'c8p4',
    caso: 'c8',
    tema: 'Seguridad y cumplimiento',
    sesion: 4,
    concepto: 'Versionado de S3',
    repaso: 's4-seguridad/1',
    texto: 'Para que no se repita lo de las fotos del certificado orgánico, quieren poder traer de vuelta cualquier archivo que alguien borre. ¿Qué activan en el bucket?',
    opciones: [
      {
        texto: 'El versionado',
        retro: '¡Correcto! Con el versionado, S3 guarda cada versión de un objeto: si alguien lo borra o lo sobrescribe, se recupera.'
      },
      {
        texto: 'Block Public Access',
        retro: 'Block Public Access evita que el bucket quede público, pero no recupera un archivo borrado.'
      },
      {
        texto: 'Una regla de ciclo de vida',
        retro: 'El ciclo de vida mueve o borra archivos según su edad: no recupera lo que alguien borró.'
      },
      {
        texto: 'La clase S3 One Zone-IA',
        retro: 'One Zone-IA es una clase más barata en una sola zona. No guarda versiones anteriores de los archivos.'
      }
    ],
    correcta: 0
  },
  {
    id: 'c8p5',
    caso: 'c8',
    tema: 'Facturación, precios y soporte',
    sesion: 7,
    concepto: 'Transferencia de datos: entrar a AWS no se cobra',
    repaso: 's7-precios/1',
    texto: 'El tesorero teme que cada foto que los apicultores suben a AWS le cueste. ¿Qué le contestan?',
    opciones: [
      {
        texto: 'Cada foto que suben se cobra por megabyte, como los datos del celular',
        retro: 'Los datos que entran a AWS no se cobran. Lo que se cobra es guardarlos y los que salen a internet.'
      },
      {
        texto: 'Todo es gratis: subir, guardar y descargar las fotos',
        retro: 'Subir no se cobra, pero guardar las fotos se paga por gigabyte al mes, y descargarlas a internet también cuesta.'
      },
      {
        texto: 'Los datos que entran no se cobran; guardarlos y sacarlos, sí',
        retro: '¡Exacto! En AWS los datos que entran no se cobran. Sí se cobra el almacenamiento por gigabyte al mes y los datos que salen a internet. (Dato extra: S3 también cobra unos centavos por cada mil peticiones.)'
      },
      {
        texto: 'Se cobra una cuota fija por cada apicultor que sube fotos',
        retro: 'AWS no cobra por persona: cobra por lo que se usa (cómputo, almacenamiento y datos que salen).'
      }
    ],
    correcta: 2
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
