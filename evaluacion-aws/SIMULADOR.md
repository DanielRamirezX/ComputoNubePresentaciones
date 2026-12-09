# Simulador AWS · diseño y contratos (noviembre de 2026)

Este documento es el contrato entre las piezas del simulador. Se escribió para
construirlo con varios agentes en paralelo. Complementa a `DISENO.md` (las
evaluaciones de octubre) y a `public/consola/NUCLEO.md` (cómo se escribe una
pantalla de la consola). **Léelos antes que este.**

## 0. Qué pidió el docente (2 de noviembre de 2026)

1. **Un simulador de AWS muy robusto, en un apartado independiente** de la
   plataforma, donde los alumnos practiquen libremente. El mismo simulador
   servirá para el **examen final** (parte teórica tipo CLF-C02 y parte práctica).
2. El simulador se comporta **como AWS real**: no repite las negaciones del
   sandbox de DataCamp. Allá RDS, el Internet Gateway, las alarmas, subir objetos
   a S3, IAM y los balanceadores salen negados; aquí sí se pueden crear.
3. En las sesiones que vienen (**5, 6 y 7** de la Ruta AWS; la siguiente clase es
   la 6) el alumno **elige** dónde hace el laboratorio: en DataCamp, con la guía
   actual y sus capturas, o en el simulador. La versión de simulador tiene sus
   propias tareas y **se califica sola**. El panel del docente muestra quién la
   eligió, en qué va y su calificación.
4. **Sesión 8**: simulacro CLF-C02 de 65 preguntas en 90 minutos, con repaso de
   errores por dominio y por sesión.
5. **Sesiones 9 a 13** (después del 10 de noviembre): cinco **prácticas
   completas** con casos reales simulados. Cada una integra el temario del examen
   montando infraestructura en el simulador.
6. **Auditar las guías y los exámenes** de las sesiones 1 a 7 para que el alumno
   llegue listo al final.

Público: universitarios en México que empiezan. Todo el texto para el alumno va
en español claro, estilo «for dummies», tuteando. La interfaz de la consola va
en inglés, igual que AWS en 2026. Las ayudas «Info» y los avisos propios del
simulador van en español.

## 1. Reglas para todos los agentes

- **Cero dependencias de npm** en `evaluacion-aws/`, `curso-aws-practitioner/` y
  `plataforma/`: Render solo instala dos carpetas.
- **Solo tocas tus archivos** (tabla de la sección 9). Si necesitas un cambio en
  un archivo ajeno (`ui.js`, `consola.js`, `modelo.js`, `app.js`…), **no lo
  hagas**: descríbelo en tu respuesta final, bajo «Cambios que pido en archivos
  ajenos», con el texto exacto, y el coordinador los aplica.
- Varios archivos usan CRLF (`modelo.js`, `ui.js`…). La herramienta Edit los
  respeta; si los editas con un script, conserva el fin de línea.
- Las pantallas siguen `public/consola/NUCLEO.md` sin excepción: `cx.hacer`,
  `ui.tabla`, `cx.vivo`, `ErrorAws` con el mensaje en inglés de AWS, confirmaciones
  con palabra… La referencia de un servicio grande es `servicios/ec2-instancias.js`.
- Los estilos van en **tu** `public/consola/servicios/css/<tuyo>.css`, ya
  importado desde `consola.css`. Todo bajo `.cx`, con clases `cx-…`. Los
  breakpoints son `@container cx`, no `@media`. Primero usa las clases que ya existen.
- El estado debe ser **JSON puro** y caber en 512 KB aun después de una hora de
  uso. Recorta toda lista que crezca sola: actividad, logs, mensajes, historial
  y datos de métricas. No guardes series de métricas: **calcúlalas**.
- Sin `eval`, sin `new Function` y sin `innerHTML` con datos del alumno.
- **Prueba lo que haces**, en dos niveles:
  1. **Modelo:** escribe `evaluacion-aws/src/pruebas/<tuyo>.js` (formato en
     `src/pruebas/LEEME.md`). `npm run verificar` lo corre. Prueba las acciones,
     los errores de AWS, `avanzar` con el reloj fijo y que una cuenta vieja (sin
     tu colección) no truena.
  2. **Pantallas:** hay un banco de pruebas con Edge sin ventana en
     `<scratchpad>/prueba/`. El servidor ya corre en
     `http://localhost:4791/__prueba.html?ruta=<ruta>`. Úsalo con
     `import { abrir } from '<scratchpad>/prueba/consola.mjs'` y lee el
     comentario de ese archivo.
     - En la página, `window.m` es `modelo.js` y `window.montar(estado, {ruta})`
       vuelve a montar la consola. `window.estado` es el estado vivo y
       `window.erroresPagina` lista los errores.
     - Para correr Edge, la herramienta Bash necesita
       `dangerouslyDisableSandbox: true`.
     - Hay como máximo 3 Edge a la vez y el candado espera solo. **Cierra
       siempre** con `await cerrar()` dentro de un `finally`.
     - Guarda tus capturas en `<scratchpad>/prueba/capturas/<tuyo>/` y míralas
       con Read: así compruebas que se ven como en AWS.
- Los textos de AWS (botones, columnas, errores) van como en la consola real de
  2026. En `<scratchpad>/mapa/labs-5-6-7.md` hay un inventario de pantallas,
  botones y campos por servicio: úsalo.

`<scratchpad>` = `C:/Users/danie/AppData/Local/Temp/claude/C--Users-danie-Repositories-Computo-en-la-nube/a60f99c6-a795-4922-bb56-507816007ba0/scratchpad`.

Hay reportes técnicos del código actual en `<scratchpad>/mapa/`:

| Reporte | Qué cubre |
|---|---|
| `consola-nucleo.md` | modelo, red, consola y EC2 |
| `evaluacion-servidor.md` | servidor, alumno y panel |
| `ruta-motor.md` | motor de la Ruta |
| `labs-5-6-7.md` | laboratorios y pantallas necesarias |
| `sesion8-y-examen.md` | sesión 8, huecos del CLF-C02 y examen final |

## 2. El modelo: extensiones

Lo que ya existía (EC2, VPC, S3, IAM) sigue en `public/consola/modelo.js`. Cada
servicio nuevo vive en **su archivo** `public/consola/modelo/<archivo>.js`, que
ya existe como marcador. Ese archivo se registra solo en `modelo/registro.js`:

```js
import { registrarExtension, llamar } from './registro.js';
import { anotar, buscar, errorAws, iso, nombreLimpio, nuevoId, reloj, lanzarInstancias /* … */ } from '../modelo.js';

export function crearGrupoAutoScaling(estado, p) { iniciar(estado); /* … */ }

function iniciar(estado) { estado.autoscaling ??= { plantillas: [], grupos: [] }; }

registrarExtension({
  id: 'autoscaling',
  orden: 20,
  iniciar,
  avanzar(estado, ahora) { /* … */ return cambio; },
  dependenciasVpc(estado, vpcId) { /* lanza errorAws('DependencyViolation', …) */ },
  dependenciasSubred(estado, subredId) {},
  dependenciasGrupo(estado, sgId) {},
  funciones: { ejecutarPolitica, grupoAutoScalingDe }    // lo que ofreces a otras extensiones
});
```

Lo que debes cumplir:

- **Ciclo de módulos.** `modelo.js` importa tu archivo y tú importas
  `modelo.js`. Por eso **nunca uses nada importado de `modelo.js` en el nivel
  superior** del archivo, solo dentro de funciones: ni constantes calculadas ni
  llamadas al cargar.
- **Llamadas entre extensiones.** Se hacen **solo** con `llamar('nombre', …)`
  (sección 4). No importes otra extensión. Si la otra todavía no existe,
  `llamar` devuelve `undefined` y tu código debe tolerarlo.
- `modelo.js` ya llama a `iniciar` en `cuentaNueva` y al principio de cada
  `avanzar`. Aun así, **cada acción tuya llama `iniciar(estado)` primero**: una
  cuenta guardada en octubre no trae tu colección.
- `modelo.js` reexporta todo lo tuyo (`export * from './modelo/<tuyo>.js'`).
  Las rúbricas y las pantallas importan de `modelo.js` o de tu archivo, como
  prefieran. **Los nombres exportados no pueden repetirse** entre extensiones:
  usa nombres del dominio (`crearAlarma`, `crearTablaDynamo`, `crearBaseRds`…).
- `modelo.js` exporta para ti estas ayudas internas: `errorAws(codigo, mensaje)`
  (crea un `ErrorAws`), `iso(ms?)`, `nombreLimpio(v, max)`,
  `buscar(lista, id, tipo, codigo)`, `ipPublicaNueva`, `ipPrivadaNueva`,
  `aleatorio`, `hexAzar(n)`, además de `nuevoId`, `anotar`, `reloj`, `ZONAS`,
  `REGION`, `TIPOS_INSTANCIA`, `lanzarInstancias`, `terminarInstancia` y todo
  lo que ya exportaba.
- Anota en la bitácora con el nombre del servicio como lo escribe CloudTrail
  (`'AutoScaling'`, `'ELB'`, `'CloudWatch'`, `'SNS'`, `'SQS'`, `'Lambda'`, `'RDS'`,
  `'DynamoDB'`, `'Budgets'`…) y el nombre de la API (`'CreateAutoScalingGroup'`).
- `orden` de `avanzar`:

  | orden | extensiones |
  |---|---|
  | 10 | elb |
  | 20 | autoscaling |
  | 30 | cloudwatch |
  | 40 | mensajeria |
  | 45 | lambda |
  | 50 | rds |
  | 55 | dynamodb |
  | 60 | borde |
  | 65 | secretos |
  | 66 | efs |
  | 80 | costos |
  | 90 | gobierno |

### 2.1 Las colecciones (nombres fijos: otros las leen)

Cada extensión documenta la forma interna en el comentario de cabecera de su
archivo. Los nombres de primer nivel son estos:

| Archivo | Colecciones en el estado |
|---|---|
| `elb.js` | `estado.elb = { balanceadores: [], gruposDestino: [] }` |
| `autoscaling.js` | `estado.autoscaling = { plantillas: [], grupos: [] }` |
| `cloudwatch.js` | `estado.cloudwatch = { alarmas: [], tableros: [], gruposLogs: [], carga: {} }` |
| `mensajeria.js` | `estado.sns = { temas: [], buzon: [] }` y `estado.sqs = { colas: [] }` |
| `lambda.js` | `estado.lambda = { funciones: [] }` y `estado.eventbridge = { reglas: [] }` |
| `rds.js` | `estado.rds = { instancias: [], snapshots: [], gruposSubredes: [] }` y `estado.elasticache = { caches: [] }` |
| `dynamodb.js` | `estado.dynamodb = { tablas: [] }` |
| `costos.js` | `estado.costos = { estimaciones: [], presupuestos: [], etiquetasActivas: [], planSoporte: 'basic', advisor: {…}, historico: [] }` |
| `gobierno.js` | `estado.organizations = null \| {…}` y `estado.wellarchitected = { cargas: [] }` |
| `borde.js` | `estado.cloudfront = { distribuciones: [] }` y `estado.route53 = { zonas: [], chequeos: [] }` |
| `secretos.js` | `estado.secretos = { secretos: [] }` y `estado.kms = { llaves: [] }` |
| `efs.js` | `estado.efs = { sistemas: [] }` |

Los ARN usan `estado.cuenta.id` y `us-east-1`, con el formato real de cada
servicio.

## 3. El tiempo del simulador (comprimido)

Una clase dura 2 horas y un laboratorio, 50 minutos. Por eso el tiempo de
CloudWatch, Auto Scaling y facturación va **acelerado**. Valores fijos que todos
respetan; cada uno se declara en `DURACION` dentro de tu archivo y se exporta
con un nombre propio para no chocar:

| Qué | Tiempo real en el simulador |
|---|---|
| Un periodo de una métrica de CloudWatch (1 o 5 min en AWS) | **10 s** |
| Una alarma: N puntos fuera del umbral | N × 10 s |
| Health check de un grupo de destino (intervalo) | 5 s; healthy/unhealthy tras los umbrales (2 por omisión) |
| Gracia del health check de Auto Scaling (300 s en AWS) | 15 s |
| Cooldown o warmup de una política de escalado | 20 s |
| Balanceador `provisioning` → `active` | 20 s |
| RDS `creating` → `backing-up` → `available` | 25 s + 5 s; réplica 25 s; snapshot manual 10 s; modificar 10 s |
| ElastiCache `creating` → `available` | 20 s |
| DynamoDB `CREATING` → `ACTIVE` | 3 s |
| CloudFront `Deploying` → `Enabled` | 30 s |
| EFS `creating` → `available` | 5 s |

La **CPU sintética** de cada instancia `running` es una base estable de 3 a
15 %, que sale de su id, más la carga simulada que esté vigente (sección 4,
`simularCarga`). Las métricas se **calculan** en el momento, no se guardan.

**Facturación:** por cada recurso, el costo en dólares es `precio por hora ×
horas`. Las horas de uso se cuentan como **1 hora simulada = 1 minuto real**,
más un histórico sintético de meses anteriores por cuenta. Así un laboratorio
de 50 minutos genera un gasto visible, pero chico.

## 4. Funciones entre extensiones (`llamar`)

Firmas fijas. Quien la **ofrece** la registra en `funciones`. Quien la **usa**
llama `llamar('nombre', …)` y tolera `undefined`.

| Función | La ofrece | Para qué |
|---|---|---|
| `registrarDestinos(estado, tgArn, instanciaIds)` | elb | Auto Scaling registra sus instancias en los grupos de destino |
| `quitarDestinos(estado, tgArn, instanciaIds)` | elb | Auto Scaling, al terminar una instancia (pasa a `draining` y luego sale) |
| `saludDestino(estado, tgArn, instanciaId)` | elb | → `'initial' \| 'healthy' \| 'unhealthy' \| 'unused' \| 'draining' \| null`; el ASG con chequeo ELB reemplaza las `unhealthy` |
| `grupoDestinoDe(estado, arnONombre)` | elb | → el grupo de destino o `null` |
| `balanceadorPorDns(estado, dns)` | elb | → el balanceador o `null` (lo usa `red.js` para «¿abre la página?») |
| `ejecutarPolitica(estado, politicaArn, { alarma })` | autoscaling | una alarma en ALARM dispara una política simple o de pasos |
| `ajusteSeguimiento(estado, asgNombre)` | autoscaling | lo llama cloudwatch al evaluar las alarmas `TargetTracking-…`; o bien el propio autoscaling hace la cuenta en su `avanzar` |
| `grupoAutoScalingDe(estado, nombre)` | autoscaling | → el grupo o `null` |
| `crearAlarmaInterna(estado, alarma)` | cloudwatch | Auto Scaling crea las alarmas `TargetTracking-<asg>-AlarmHigh-<uuid>` / `AlarmLow` (`creadaPor: 'autoscaling'`) |
| `eliminarAlarmasInternas(estado, nombres)` | cloudwatch | al borrar la política o el grupo |
| `valorMetrica(estado, { namespace, metrica, dimensiones, estadistica }, ahora)` | cloudwatch | → número o `null`. La usan Auto Scaling, los tableros y Billing |
| `simularCarga(estado, { asg?, instanciaId?, cpu, minutos })` | cloudwatch | «Simular hora pico»: vale como «minutos» del simulador, es decir, `minutos × 10 s` reales |
| `escribirLog(estado, grupo, flujo, mensaje)` | cloudwatch | Lambda escribe `/aws/lambda/<fn>`; crea el grupo si no existe |
| `publicarEnTema(estado, temaArn, { asunto, mensaje, origen })` | mensajeria | las alarmas avisan por SNS; reparte a email (al `buzon`), SQS y Lambda |
| `enviarACola(estado, colaArnOUrl, cuerpo, { origen })` | mensajeria | SNS → SQS, EventBridge → SQS |
| `invocarLambda(estado, arnONombre, evento, { origen })` | lambda | SNS, SQS, EventBridge o alarma → Lambda |
| `costoMensual(estado, { servicio? })` | costos | lo usan Budgets y la portada de Billing |

Las acciones de una alarma son ARN, y `cloudwatch.js` los despacha así:

- `arn:aws:sns:…` → `publicarEnTema`.
- `arn:aws:autoscaling:…:scalingPolicy:…` → `ejecutarPolitica`.
- `arn:aws:automate:us-east-1:ec2:stop|terminate|reboot|recover` → las funciones
  de `modelo.js` (`detenerInstancia`, `terminarInstancia`, `reiniciarInstancia`).
- `arn:aws:lambda:…` → `invocarLambda`.

### 4.1 Red: el tráfico por el balanceador

`public/consola/red.js` es del agente de ELB. `probarPagina(estado, direccion)`
debe aceptar también el DNS de un ALB, con el formato
`<nombre>-<n>.us-east-1.elb.amazonaws.com`. El flujo es este:

1. Resolver el balanceador.
2. Comprobar que esté `active`, que sea `internet-facing` y que su grupo de
   seguridad deje entrar el 80 desde la IP de la casa del alumno.
3. Comprobar que el listener haga forward al grupo de destino.
4. Elegir un destino `healthy` por turnos.
5. Evaluar la instancia **con origen en el grupo de seguridad del ALB**.
   `gruposPermiten` necesita una variante que acepte el `sg-…` de origen.
6. Responder con la página de la instancia.

Ya sin balanceador, `sustituir()` debe entender `$(ec2-metadata -i)` →
`instance-id: i-…` y `$(ec2-metadata -z)` → `placement: us-east-1a`. Lo usa el
script de la sesión 6.

## 5. Los servicios: qué tiene cada uno

El detalle de pantallas, botones y campos está en
`<scratchpad>/mapa/labs-5-6-7.md` (secciones 1.4, 1.5, 2.4 y 3.4). Lo mínimo que
debe funcionar está abajo. Todo lo que la consola real tiene y aquí no va
`desactivado` o con `ui.noDisponible`.

### 5.1 EC2 → Launch Templates y Auto Scaling Groups

Archivos: `servicios/ec2-escalar.js` y `modelo/autoscaling.js`. Reúsa el
asistente de *Launch instance*: parametrízalo en `ec2-instancias.js` con un modo
plantilla, sin duplicarlo.

- **Plantillas:** con versiones, *Auto Scaling guidance*, «Don't include in
  launch template» para el par de llaves y la subred, user data, y Actions →
  Modify (nueva versión) / Delete / Launch instance from template.
- **Grupos de Auto Scaling:**
  - Asistente de 7 pasos: sin balanceador, conectado a un grupo de destino
    existente, o con un **balanceador nuevo** creado en línea mediante
    `llamar`, con chequeos EC2 o ELB, gracia, deseado/mín/máx, target tracking
    (CPU, red, peticiones por destino) y etiquetas.
  - Detalle con las pestañas Details (Edit de capacidad, *Group size*),
    Activity (con las causas en el texto de AWS), Automatic scaling (dinámicas
    target tracking, step y simple; scheduled actions), Instance management y
    Monitoring.
  - **Autocuración:** una instancia `terminated`, `stopped` o (con chequeo ELB)
    `unhealthy` se reemplaza.
  - **Escalado** por alarmas de target tracking.
  - Borrado en dos fases: `Deleting` con deseado 0 y luego desaparece.
  - Botón propio del simulador en el detalle: **«Simular hora pico»**
    (`simularCarga`). Sin él no se puede ver escalar en clase.
- Contadores del tablero de EC2: Auto Scaling Groups, Load balancers e
  *Instance alarms*.

### 5.2 EC2 → Load Balancers y Target Groups

Archivos: `servicios/ec2-balanceo.js`, `modelo/elb.js` y `red.js`.

- **ALB funcional:**
  - Mínimo 2 subredes en 2 zonas: «At least two subnets in two different
    Availability Zones must be specified».
  - Grupo de seguridad, listener HTTP:80 → forward, reglas por ruta
    (*path pattern*) opcionales y DNS copiable.
  - Botón propio del simulador: «Open in browser», con `cx.navegador`.
- **NLB y GWLB:** se pueden crear o mostrar, sin tráfico.
- **Grupos de destino:** tipo instance, health checks, Register targets y salud
  calculada con `red.js`.

### 5.3 CloudWatch y CloudTrail

Archivos: `servicios/cloudwatch.js`, `servicios/cloudtrail.js` y
`modelo/cloudwatch.js`.

- **All metrics:** espacios de nombres AWS/EC2 (por instancia y *By Auto Scaling
  Group*), AWS/ApplicationELB, AWS/AutoScaling, AWS/SQS, AWS/Lambda, AWS/RDS,
  AWS/DynamoDB y AWS/Billing (EstimatedCharges), con gráfica SVG.
- **Create alarm:** asistente de 4 pasos con notificación SNS (tema existente o
  nuevo con su email), acción de Auto Scaling, acción de EC2 y «Proceed without
  actions».
- **Lista y detalle de alarmas:** In alarm / OK / Insufficient data, historial y
  las alarmas de target tracking.
- **Dashboards:** automáticos y propios.
- **Log groups:** retención y eventos.
- **CloudTrail:** Event history sacado de `estado.bitacora`, con filtros (Event
  name, User name, Event source) y el detalle del evento en JSON.

### 5.4 SNS, SQS, Lambda y EventBridge

Archivos: `servicios/sns.js`, `servicios/sqs.js`, `servicios/lambda.js`,
`servicios/eventbridge.js`, `modelo/mensajeria.js` y `modelo/lambda.js`.

- **SNS:**
  - Temas Standard y FIFO, suscripciones (Email, SQS, Lambda…), Publish message
    y Delete con «delete me».
  - Email queda en `Pending confirmation` hasta que el alumno confirma.
  - **Buzón simulado:** un botón propio del simulador, «Bandeja de correo
    (simulada)», muestra los correos de AWS Notifications con su enlace
    «Confirm subscription» y los avisos de alarmas y presupuestos.
- **SQS:** Standard y FIFO (`.fifo`), configuración, Send and receive messages
  (Poll, visibilidad, borrar), Subscribe to Amazon SNS topic, Purge y Delete.
- **Lambda:**
  - Create function (Author from scratch, runtimes Node.js 22.x y Python 3.13)
    con el rol básico (`AWSLambdaBasicExecutionRole`).
  - Editor de código y Deploy, Test con eventos guardados, triggers (SNS, SQS,
    EventBridge, S3) y Configuration (timeout de 900 s como máximo, memoria).
  - **Nunca se ejecuta el código del alumno.** La respuesta de Test se
    **interpreta** con un subconjunto seguro: si el código hace
    `return { statusCode, body }` con literales, o `return event`, se devuelve
    eso; si no, `null`. Las líneas `console.log('…')` con literales salen en el
    log. Siempre aparecen START, END y REPORT.
- **EventBridge:** Rules → Create rule de tipo Schedule (`rate(5 minutes)` o
  cron) o Event pattern, con destino Lambda, SQS o SNS. Una regla `rate(N
  minutes)` dispara cada `N × 10 s`. Basta Rules; Event buses va como
  `noDisponible`.

### 5.5 RDS y ElastiCache

Archivos: `servicios/rds.js`, `servicios/elasticache.js` y `modelo/rds.js`.

- **Create database:**
  - Standard o Easy create, con los motores MySQL, PostgreSQL, MariaDB, Aurora
    MySQL y Aurora PostgreSQL. Oracle, SQL Server y Db2 se ven, pero
    desactivados.
  - Plantillas Production / Dev/Test / Free tier y despliegue Single-AZ,
    Multi-AZ DB instance o Multi-AZ DB cluster.
  - Clase, almacenamiento, conectividad (VPC, *DB subnet group*, Public access
    y grupo de seguridad), respaldo de 0 a 35 días, cifrado y *Deletion
    protection*.
  - **No se guardan contraseñas:** solo `contrasenaDefinida: true`.
- **Acciones:** Modify (*Apply immediately*), Create read replica, Take snapshot,
  Restore to point in time (crea otra instancia), Reboot (*with failover*: la
  zona principal y la standby se intercambian), Stop temporarily y Delete
  (snapshot final, «delete me», protección).
- **Más pantallas:** Subnet groups, Snapshots y Automated backups.
- **Errores reales:** `DBSubnetGroupDoesNotCoverEnoughAZs`, réplica sin
  respaldos (`InvalidDBInstanceState`) y borrar una base protegida.
- **ElastiCache:** caché *serverless* Valkey, Redis OSS o Memcached, y *Design
  your own cache*. Basta con el recurso y sus estados.
- **«¿Se conecta?»:** una función pura `conexionBase(estado, instanciaId,
  baseId)` dice si una instancia EC2 llega a la base por VPC y grupos de
  seguridad (puerto 3306 o 5432). La usan las rúbricas.

### 5.6 DynamoDB

Archivos: `servicios/dynamodb.js` y `modelo/dynamodb.js`.

- **Create table:** partición y ordenamiento, Default o Customize, on-demand o
  provisioned (con autoescalado), clase de tabla, cifrado y protección.
- **Explore items:** Scan o Query, con condiciones sobre la sort key y filtros.
  Muestra el banner «Items returned · Items scanned · Efficiency · RCUs
  consumed».
- **Ítems:** Create item, en vista Form y JSON, con todos los tipos. PutItem
  sobrescribe un ítem con la misma llave.
- **Más:** Edit y Delete items, índices globales (GSI) con Query sobre el
  índice, Backups con PITR y respaldo bajo demanda, Global tables (réplica en
  otra región, que se ve pero no se usa) y Delete table con «confirm».

### 5.7 Costos, Trusted Advisor y Support

Archivos: `servicios/billing.js`, `servicios/trustedadvisor.js`,
`servicios/support.js` y `modelo/costos.js`.

- **Billing and Cost Management:**
  - Home con Cost summary, Bills, Cost Explorer (agrupar por servicio o tag, y
    pronóstico) y Free Tier.
  - **Budgets** con plantillas o personalizados y alertas reales o
    pronosticadas. Las alertas que se disparan mandan un correo al buzón SNS
    simulado mediante `llamar('publicarEnTema'…)`, o escriben directo en
    `estado.sns.buzon`.
  - **Cost allocation tags** (Activate), Cost Anomaly Detection (puede ser
    simple) y Savings Plans y Reservations en vista de solo lectura, con
    recomendaciones.
- **Pricing Calculator** dentro de Billing: EC2 con sus formas de pago, más S3,
  RDS y DynamoDB básicos. My Estimate con grupos y Export.
- **Trusted Advisor:**
  - Chequeos calculados del estado: EBS y RDS Public Snapshots, S3 Bucket
    Permissions, MFA on Root Account, Security Groups con puertos sin
    restricción, IAM Use, Unassociated Elastic IP Addresses, Low Utilization
    EC2, Amazon RDS Multi-AZ y límites de servicio.
  - Refresh all checks.
  - Con el plan Basic, los chequeos de un plan mayor salen bloqueados.
- **Support:** Support Center, Manage Support Plan (Basic, Business Support+,
  Enterprise y Unified Operations, con precios y tiempos de respuesta) y
  Create case con las categorías.

### 5.8 Organizations y Well-Architected

Archivos: `servicios/organizations.js`, `servicios/wellarchitected.js` y
`modelo/gobierno.js`.

- **Organizations:**
  - Create an organization, unidades organizativas y cuentas (Create/Invite y
    Move).
  - SCP: Enable, Create policy con editor JSON validado, Attach/Detach y
    `FullAWSAccess`.
  - Facturación consolidada visible.
  - Una función pura `accionPermitidaPorScp(estado, cuentaId, accion)` →
    `{ permitida, politica }` para explicar el «explicit deny».
- **Well-Architected Tool:**
  - Define workload y *lens* AWS Well-Architected Framework.
  - Banco reducido de 2 o 3 preguntas reales por pilar, de los seis pilares.
  - Riesgos alto y medio, milestones y Improvement plan.

### 5.9 CloudFront y Route 53

Archivos: `servicios/cloudfront.js`, `servicios/route53.js` y `modelo/borde.js`.

- **CloudFront:**
  - Create distribution con *origin* S3 (bucket con sitio web, o con OAC) o con
    un ALB, *default root object*, caché, WAF (solo la elección) y *price
    class*.
  - Pasa de `Deploying` a `Enabled` y tiene dominio `d1234abcd.cloudfront.net`.
  - Invalidations.
  - `probarPagina` sobre ese dominio lo pide al origen: coordínalo con `red.js`
    mediante `llamar('distribucionPorDominio', …)`, que ofreces tú.
- **Route 53:**
  - Hosted zones públicas y privadas y registros A, AAAA, CNAME, MX y TXT, y
    **Alias** a ALB, CloudFront o un bucket S3.
  - Políticas de enrutamiento: simple, weighted, latency y failover con health
    check.
  - Health checks.
  - El registro de dominios se ve, pero desactivado.

### 5.10 Secrets Manager, KMS y EFS

Archivos: `servicios/secretsmanager.js`, `servicios/kms.js`,
`servicios/efs.js`, `modelo/secretos.js` y `modelo/efs.js`.

- **Secrets Manager:**
  - Store a new secret: *Credentials for Amazon RDS database*, *Other type of
    secret* con pares llave/valor, llave KMS y rotación (cada N días, con
    Lambda).
  - Retrieve secret value **sí funciona aquí**, aunque en DataCamp no.
  - Delete con ventana de 7 a 30 días.
- **KMS:**
  - Customer managed keys, simétrica o asimétrica, con alias, administradores y
    usuarios (de IAM) y rotación anual.
  - Las AWS managed keys (`aws/s3`, `aws/rds`, `aws/ebs`…) se ven en solo
    lectura.
  - Schedule key deletion de 7 a 30 días.
- **EFS:**
  - Create file system (Regional o One Zone, clases de almacenamiento y ciclo
    de vida, *mount targets* por zona con grupo de seguridad).
  - «Attach» muestra el comando `mount`.
  - Una función pura `montajeEfs(estado, instanciaId, efsId)` dice si la
    instancia llega por NFS 2049.

## 6. Laboratorios, prácticas y examen final (`evaluacion-aws`)

Todos usan el contrato 3 de `DISENO.md`: `public/labs/<id>.js` para la parte
pública y `src/rubricas/<id>.js` para la rúbrica. Cada uno se registra en
`EVALUACIONES` (`src/evaluaciones.js`) con un campo nuevo, **`tipo`**:

| tipo | ids | Abierto por omisión | Minutos | Tareas | Entrega y reintentos |
|---|---|---|---|---|---|
| `evaluacion` | `simulacro-1`, `simulacro-2`, `bimestral` (los de octubre, sin cambios) | como hoy | ≤ 60 | 4 a 6 | como hoy |
| `laboratorio` | `lab-s5`, `lab-s6`, `lab-s7` | **sí**, solo práctica | ≤ 55 | 4 a 7 (+ bono) | se entrega como evidencia; después, «Intentar de nuevo» |
| `practica` | `practica-1` … `practica-5` | no: el docente la abre en clase | ≤ 100 | 5 a 9 (+ bono) | una entrega y luego reintentos; pistas generales; asistente opcional (10 preguntas) |
| `simulacro` | `simulacro-final-1` (algo difícil), `simulacro-final-2` (fácil) | **sí** desde el 4 de diciembre de 2026 (el docente lo puede cerrar en el panel) | ≤ 60, solo práctica | 4 a 8 (+ bono) | cuenta la primera entrega y luego reintentos; **sin pistas**, diagrama obligatorio, «Revisar mi avance» con retro de diagnóstico, `COMO` solo al entregar, asistente en modo guía (10 preguntas); ver §6.7 |
| `teorico` | `simulacro-teorico-1` (algo difícil), `simulacro-teorico-2` (fácil) | **sí** desde el 4 de diciembre de 2026 (el docente lo puede cerrar en el panel) | 50, solo teórica (8 casos × 5 preguntas) | — | cuenta la primera entrega y luego reintentos; van aparte de los prácticos (§6.8) |
| `final` | `final` | no: el docente lo abre el día del examen | práctica ≤ 60 (la teórica se aplica en Blackboard, fuera de la plataforma) | 5 a 8 (+ bono) | una entrega, sin reintentos; desde el 7 de diciembre de 2026 va en las condiciones del simulacro 2: **sin pistas**, diagrama obligatorio, «Revisar mi avance» con retro de diagnóstico y asistente en modo guía (5 preguntas); al entregar, solo la calificación; ver §6.9 |

### 6.1 El apartado «Simulador AWS» (ruta `#/simulador` de evaluacion-aws)

Es una página propia con cinco bloques:

1. **Consola libre**:
   - Una cuenta nueva (`cuentaNueva(datosAlumno(perfil))`), sin tareas ni
     calificación, guardada en `localStorage` (`evaluacion-aws:libre-<perfil>`).
   - Botones «Reiniciar mi cuenta» y «Descargar / Cargar mi cuenta (JSON)».
   - Una tarjeta de «Ideas para practicar» con retos cortos sin calificar, en
     español.
2. **Simulacros del examen final**: `simulacro-final-1` y `-2`, siempre
   visibles, con candado mientras están cerrados (§6.7).
3. **Laboratorios de sesión**: tarjetas de `lab-s5`, `lab-s6` y `lab-s7`, con su
   estado (sin empezar, en curso con X de Y tareas, entregado con su
   calificación).
4. **Prácticas integradoras**: `practica-1` … `practica-5`, con «Tu docente la
   abre en clase» si está cerrada.
5. **Examen final**: aparece solo cuando el docente lo abre.

En la plataforma, el módulo `evaluacion` muestra una tarjeta **«Simulador AWS»**
(`ruta: '#/simulador'`) en una sección propia, «Simulador AWS». Para eso
`plataforma` debe aceptar `seccion` por acceso. Las tarjetas de los simulacros
de octubre (`simulacro-1`, `simulacro-2`) siguen en «Evaluación»; las de los
simulacros del examen final van en «Simulador AWS» (§6.7).

### 6.2 La elección en la Ruta (`curso-aws-practitioner`)

Una actividad `laboratorio` puede traer:

```js
simulador: { lab: 'lab-s6', minutos: 50, nota: 'Aquí sí puedes crear el balanceador y la alarma.' }
```

- En el paso 1 aparece «¿Dónde harás este laboratorio?» con dos botones:
  **DataCamp** y **Simulador**.
- Si elige el simulador:
  - Se ve un resumen de las tareas del lab y un botón «Abrir el simulador» que
    lleva a `../evaluacion/#/lab-s6`. Esa liga solo existe dentro de la
    plataforma; suelto se oculta.
  - El contador del sandbox no corre y no se piden las capturas de DataCamp.
  - Un botón «Ya lo terminé en el simulador» completa la actividad.
- Si es posible, la Ruta muestra el avance real leyendo
  `../evaluacion/api/estado?a=<id>`. El perfil es el mismo id: evaluacion-aws ya
  reutiliza `aws-practitioner:perfil`.
- La elección (`lugares`) viaja con `api/progreso`. El panel de la Ruta muestra
  «DataCamp X · Simulador Y · sin elegir Z» por laboratorio.

Las sesiones 9 a 13 usan una actividad nueva, **`tipo: 'simulador'`**:

```js
{ id: 's9-practica', tipo: 'simulador', titulo, xp, minutos, lab: 'practica-1',
  objetivo, caso: '<p>…</p>', tareas: ['…'], necesitas: ['…'] }
```

- Pinta el caso, la arquitectura y la lista de tareas.
- Tiene el botón «Abrir la práctica en el simulador» y el avance real.
- Tiene el botón «Ya terminé» para completar la actividad.
- `src/verificar.js` debe validarla.

### 6.3 El examen de práctica de la Ruta (sesiones 8 a 13)

Los bancos de `src/practicaN.js` admiten estas exportaciones opcionales:

- `export const MINUTOS = 90`: reloj que avisa a los 10 min y a los 0 min, sin
  cortar. Sustituye el texto fijo «en unos 20 minutos».
- `export const ESCALA = { maximo: 1000, aprueba: 700 }`: puntaje escalado
  estimado, con la leyenda de que AWS no publica la conversión exacta. En el
  panel y en el PDF el umbral de aprobación pasa a 70 %.
- `export const OBJETIVO = { 'Conceptos de la nube': 16, … }`: conteo por tema
  que `verificar` comprueba.
- **Campo `sesion`** en cada pregunta, de 1 a 13 (0 = fuera de la Ruta): da el
  reporte «Por sesión de la Ruta» en el resultado, en el PDF y en el panel.
- **Respuesta múltiple**, como en el CLF-C02:

  ```js
  { id: 'p40', tema, sesion, concepto, texto: '¿… ? (Elige DOS.)', opciones: [5 textos], correcta: [1, 3], elige: 2, explicacion }
  ```

  - Se califica todo o nada.
  - Las letras de las preguntas de una sola respuesta siguen balanceadas; las
    de respuesta múltiple se revisan aparte (5 opciones distintas,
    `correcta.length === elige`).
  - En el navegador, el alumno marca hasta `elige` opciones y el botón
    Siguiente se habilita solo con esa cantidad.
- `verificar` revisa además que **ningún `texto` de pregunta se repita** entre
  bancos (normalizado).

### 6.4 Los casos de las prácticas integradoras (sesiones 9 a 13)

Cada práctica es una sesión de 2 horas de la Ruta:

| Tramo | Contenido |
|---|---|
| 15 min | Lección del caso y su arquitectura |
| 85 a 90 min | Práctica en el simulador |
| 15 min | Examen de 20 preguntas estilo CLF-C02 con los temas del caso y temas del examen que la Ruta no vio |

Más su laboratorio en evaluacion-aws (`practica-N`), con rúbrica de 5 a 9
tareas. Los datos cambian por alumno.

| Sesión | Lab | Caso | Se monta en el simulador | Temas del CLF-C02 que agrega la lección |
|---|---|---|---|---|
| 9 | `practica-1` | **La tienda de artesanías de Oaxaca vende en línea**: web de dos capas, alta disponibilidad | VPC propia con subredes públicas y privadas en 2 zonas, IGW, ALB + Auto Scaling (plantilla con user data), RDS MySQL Multi-AZ en privadas, grupos de seguridad encadenados (alb → web → db), bucket S3 para fotos con bloqueo público, alarma de CPU con SNS | Well-Architected aplicado, Elastic Beanstalk y Lightsail (PaaS), CloudFormation (IaC), Amplify, App Runner |
| 10 | `practica-2` | **La clínica guarda expedientes**: seguridad y cumplimiento | IAM (grupos con mínimo privilegio, MFA, un rol para EC2), KMS (llave propia con rotación), S3 con SSE-KMS, versionado, bloqueo público y ciclo de vida a Glacier (retención), Secrets Manager con las credenciales de RDS, RDS cifrado y privado, CloudTrail para auditar quién hizo qué, EBS cifrado | Artifact, Macie, GuardDuty, Inspector, Shield, WAF, Config, Security Hub, Detective, CloudHSM, Network Firewall, Cognito, IAM Identity Center |
| 11 | `practica-3` | **El festival vende boletos en hora pico**: sin servidores y desacoplado | sitio estático en S3 servido con CloudFront y un registro Alias en Route 53, DynamoDB para boletos (llave compuesta y GSI), cola SQS de pedidos, Lambda que procesa (trigger SQS), SNS que avisa (email + SQS), EventBridge programado, alarma de la cola | API Gateway, Step Functions, Kinesis, Athena, Glue, QuickSight, EMR, OpenSearch, ECS, EKS, Fargate, ElastiCache/DAX |
| 12 | `practica-4` | **La cadena de cafeterías ordena cuentas y factura**: gobierno y costos | Organizations (OU Producción/Pruebas, SCP que niega regiones o servicios), Budgets con alertas, etiquetas de asignación de costos activadas, Cost Explorer por etiqueta, Pricing Calculator (On-Demand contra Savings Plans), atender Trusted Advisor (EIP suelta, snapshot público, MFA de la raíz, SSH abierto), right-sizing (cambiar el tipo), elegir plan de soporte, revisión Well-Architected | Control Tower, Billing Conductor, Compute Optimizer, License Manager, Service Catalog, Marketplace, re:Post, IQ, Partner Network, Professional Services, TAM, Health Dashboard, Personal Health |
| 13 | `practica-5` | **La universidad migra a la nube** (ensayo del final, 60 min y sin pistas paso a paso) | integra todo: red, cómputo escalable, base administrada, EFS compartido, S3 con ciclo de vida, monitoreo y alertas, respaldo (snapshots), presupuesto y la IAM mínima | migración (las 7R, CAF, DMS y SCT, Application Migration Service, Migration Hub, familia Snow, DataSync, Storage Gateway, Transfer Family), híbrido y borde (Direct Connect, VPN, Outposts, Local Zones, Wavelength), IA/ML (SageMaker, Rekognition, Comprehend, Polly, Lex, Transcribe, Translate, Textract, Kendra, Bedrock, Amazon Q) |

El **examen final** tiene dos partes, pero en la plataforma solo vive una
(desde el 1 de diciembre de 2026):

- **Teórica:** la aplica el docente por su cuenta, fuera de la plataforma (como
  la del bimestral). La evaluación `final` ya no tiene parte teórica
  (`teoria: null`); el banco `src/teoria/final.js` (8 casos × 5 preguntas, 50
  minutos) se conserva en el repositorio y se sigue verificando, pero ninguna
  evaluación lo usa y el servidor no lo sirve. Para ensayarla están los
  simulacros teóricos (§6.8). Ese banco es el que el docente carga en
  Blackboard: un generador local lo exporta a QTI 2.1 (§6.9).
- **Práctica:** un caso de 60 minutos armado sobre el plano del simulacro
  final 2 (`final`, «Examen final · parte práctica»; §6.9).

### 6.5 El avance en un archivo (10 de noviembre de 2026)

El docente pidió que quien no termine en clase no empiece de cero. En los tipos
`laboratorio` y `practica` (no en `final` ni `evaluacion`) el alumno baja su
avance y lo vuelve a cargar, en el mismo equipo o en otro:

```js
{ formato: 'simulador-aws-avance', version: 1, evaluacion: 'practica-1', titulo,
  guardado: '<ISO>', alumno, matricula, rev, estado /* la cuenta de la consola */ }
```

- Todo ocurre en `public/app.js` («el avance, en un archivo»). El servidor no
  cambia: la cuenta cargada le llega por `api/practica/guardar` como una copia
  más, con un `rev` mayor.
- Al cargar se exige `evaluacion === ev.id` y `estado.cuenta.id ===
  datosAlumno(identidad).cuentaId`: el avance de otro laboratorio o de otra
  persona se rechaza (sus tareas piden otros nombres y rangos).
- Un avance cargado antes de empezar se deja en `localStorage` con
  `cargado: true`; esa marca le gana a la copia del servidor al arrancar.
- Retomar días después no cambia la calificación: las soluciones de los ocho
  laboratorios dan 100 con el reloj adelantado 2, 7 y 21 días.

### 6.6 El diagrama de arquitectura (17 de noviembre de 2026)

El docente pidió que, desde la sesión 9, el alumno pueda abrir **un modal con la
arquitectura que va a montar** y que ahí se vaya marcando lo que ya lleva y lo
que le falta. Vale para `practica-1` … `practica-5` y para `final`. Un
laboratorio sin `arquitectura` no muestra el botón (los de octubre y `lab-s5` a
`lab-s7` quedan igual).

**Piezas del código**

| Archivo | Qué es | Dueño |
|---|---|---|
| `public/arquitectura.js` | El núcleo, **puro** (sin `window` ni `document`: Node lo importa): catálogo de tipos, `validarArquitectura`, `estadosDe`, `resumenDe`, `svgArquitectura` | núcleo |
| `src/arquitectura-vista.js` | Vista previa por consola: escribe un HTML con el diagrama de un laboratorio (cuenta inicial o resuelta) para revisarlo con una captura | núcleo |
| `src/rubricas/verificar-labs.js` | Revisa cada diagrama (abajo, «Verificación») | núcleo |
| `public/arquitectura-modal.js` | El modal (`<dialog>`): cabecera con el objetivo y el avance, el diagrama, la leyenda, el detalle de la pieza elegida y la lista en texto | modal |
| `public/app.js`, `public/estilos.css`, `public/index.html` | El botón «Arquitectura» de la barra del laboratorio y su integración | modal |
| `public/labs/<id>.js` | `LAB.arquitectura(datos)`: el diagrama de cada laboratorio | contenido |

**El contrato: `LAB.arquitectura(datos)`**

Función pura que devuelve el diagrama con los datos del alumno. Va en el objeto
`LAB`, junto a `tareas(datos)`:

```js
arquitectura(datos) {
  const x = datosLab(datos);
  return {
    titulo: 'La tienda Barro y Telar en AWS',
    objetivo: 'Una tienda de dos capas que no se cae: …',   // texto plano, 1 o 2 oraciones
    columnas: 10, filas: 7,                                   // tamaño de la cuadrícula, en celdas
    piezas: [
      // Contenedores (tienen ancho y alto): se dibujan detrás, del más grande al más chico.
      { id: 'vpc', tipo: 'vpc', etiqueta: x.vpcNombre, detalle: x.vpcCidr, col: 0.4, fila: 1.2, ancho: 7.2, alto: 5.6,
        tarea: 'red', checks: ['igw'], hecho: (e) => e.vpcs.some((v) => v.cidr === x.vpcCidr) },
      { id: 'pub-a', tipo: 'subred-publica', etiqueta: 'Subred pública', en: 'az-a', col: 0.8, fila: 2, ancho: 3.2, alto: 2.2,
        tarea: 'red', checks: ['publicas'], hecho: (e) => … },
      // Nodos (sin ancho ni alto): un ícono con su etiqueta, centrado en su celda.
      { id: 'alb', tipo: 'alb', etiqueta: 'Balanceador', detalle: x.alb, en: 'vpc', col: 3.5, fila: 2,
        tarea: 'balanceador', checks: ['alb', 'listener'], hecho: (e) => (e.elb?.balanceadores ?? []).some(…) },
      { id: 'clientes', tipo: 'usuarios', etiqueta: 'Clientes', col: 3.5, fila: 0 }   // decorativa: sin `hecho`
    ],
    flechas: [
      { de: 'clientes', a: 'alb', texto: 'HTTP 80' },                       // tipo 'flujo' (continua)
      { de: 'alarma', a: 'tema', tipo: 'apoyo', texto: 'avisa',             // 'apoyo' (punteada)
        tarea: 'alarma', checks: ['accion'], hecho: (e) => … }              // una conexión también puede ser «algo por hacer»
    ]
  };
}
```

- **Coordenadas en celdas**, desde 0 y con decimales. Un **nodo** en
  `(col, fila)` queda centrado en esa celda (ocupa 1 × 1). Un **contenedor**
  cubre el rectángulo `(col, fila, ancho, alto)`. Deja libre ~0.35 de fila
  arriba de cada contenedor (ahí va su etiqueta) y mete cada contenedor hijo al
  menos 0.12 celdas dentro de su padre. `en` dice quién es el padre y
  `validarArquitectura` comprueba que quepa. Nada se encima: dos nodos nunca a
  menos de una celda de distancia en la misma fila.
- **`tipo` de contenedor:** `nube` (la región), `vpc`, `az`, `subred-publica`,
  `subred-privada`, `grupo` (cualquier agrupación punteada: el grupo de Auto
  Scaling, una organización, una OU, una cuenta, una capa).
- **`tipo` de nodo** (cada uno tiene su ícono y el color de su categoría):
  - fuera de AWS: `usuarios`, `internet`, `correo`, `oficina`, `persona`;
  - redes: `igw`, `nat`, `alb`, `grupo-destino` (target group), `rutas`, `sg`, `eip`, `cloudfront`, `route53`;
  - cómputo: `ec2`, `plantilla`, `asg`, `lambda`;
  - almacenamiento: `s3`, `ebs`, `snapshot`, `efs`, `glacier`;
  - bases: `rds`, `rds-espera`, `dynamodb`, `elasticache`;
  - integración: `sns`, `sqs`, `eventbridge`;
  - gestión: `cloudwatch`, `cloudtrail`, `organizations`, `ou`, `cuenta`, `scp`,
    `trusted-advisor`, `well-architected`, `soporte`;
  - seguridad: `iam-usuario`, `iam-grupo`, `iam-rol`, `politica`, `mfa`, `kms`, `secreto`;
  - costos: `presupuesto`, `etiqueta`, `calculadora`, `cost-explorer`;
  - `generico`.
  Un tipo que no existe es un error de validación. Sin logotipos de AWS: glifos
  propios, como `CATEGORIAS` en `consola/ui.js`.
- **`etiqueta`** es corta (qué es, en español: «Balanceador», «Base principal»)
  y **`detalle`** es el nombre o el dato exacto (`tienda-alb`, `10.37.0.0/16`).
  El motor parte la etiqueta en dos renglones como máximo y recorta el detalle.
- **`tarea`** es el id de la tarea del laboratorio a la que pertenece la pieza.
  Toda pieza con `hecho` lleva `tarea`. **Cada tarea requerida debe tener al
  menos una pieza o flecha**; las de una tarea bono llevan `bono: true`.
- **`hecho(estado)`** dice si eso **ya se ve en la cuenta** del alumno: que el
  recurso existe y se reconoce (o, en una tarea de «arreglar», que ya quedó
  arreglado). Reglas:
  - Pura, barata y tolerante: no muta, no lanza (`e.elb?.balanceadores ?? []`),
    y funciona con una cuenta guardada en octubre (sin las colecciones nuevas).
    Corre cada vez que la cuenta cambia: nada de `probarPagina` ni de recorrer
    la red.
  - Reconoce el recurso **por lo que es, no por cómo se llama**, igual que la
    rúbrica: los nombres son sugerencias (salvo los que la tarea exige exactos).
  - Con la cuenta inicial **todas** dan `false`; con la solución de la rúbrica,
    **todas** dan `true`.
  - Es presencia, no calificación: no copies la rúbrica. En `final` el
    diagrama **no revela nada que las tareas no digan ya**.
- **`checks`** (opcional) son los ids de los puntos de la rúbrica de esa tarea
  que revisan esta pieza. Sin `checks`, cuentan todos los de la tarea.

**Los estados** (`estadosDe(arq, cuenta, revision)` → `{ [id]: estado }`; una
flecha sin `id` usa `` `${de}>${a}` ``; una pieza decorativa da `null`):

| | Sin revisión (`revision` nulo) | Con la revisión de la rúbrica |
|---|---|---|
| `hecho` es falso | `falta` | `falta` (o `listo` si la tarea completa ya está bien) |
| `hecho` es cierto | `creado` («Hecho, sin revisar») | `listo` si sus `checks` están bien; si no, `pendiente` («Le falta algo») |

`revision` es lo que responde `api/practica/revisar` (`{ tareas: [{ id, puntos,
obtenidos, checks: [{ id, ok, texto, retro }] }] }`). Solo existe si el docente
tiene prendido «Revisar mi avance»: el modal la pide al abrirse cuando la
cuenta cambió desde la última, y nunca pinta una revisión vieja. Con la
autorrevisión apagada (el docente la puede apagar en el **examen final**, que
desde el 7 de diciembre de 2026 arranca con ella prendida) el diagrama solo
distingue `falta` de `creado` y lo dice: «creado» no significa «correcto». Una flecha sin `hecho` se enciende
cuando sus dos extremos ya no están en `falta`. El estado nunca se comunica solo
con color: cada uno lleva su marca (✓, !, •, contorno punteado).

`resumenDe(arq, estados)` → `{ total, hechas, listas }` cuenta las piezas y
flechas con `hecho` que no son bono. `svgArquitectura(arq, estados, opciones)` →
el SVG como texto, **autosuficiente** (sus estilos van dentro: así sale igual
en el modal y en la vista previa). Cada pieza y cada flecha con estado va en un
`<g data-pieza="id" data-estado="…" tabindex="0" role="button" aria-label="…">`
para que el modal la escuche; `opciones.elegida` resalta una.

**Verificación** (`npm run verificar`, en `verificar-labs.js`, con los 5
alumnos de ejemplo). Por cada laboratorio con `arquitectura`:

- `validarArquitectura` no reporta nada (ids únicos, tipos que existen, todo
  dentro de la cuadrícula y de su padre, nodos sin encimarse, flechas entre ids
  que existen, toda pieza con `hecho` tiene `tarea`);
- cada `tarea` existe en `LAB.tareas(datos)`, cada tarea requerida tiene al
  menos una pieza y cada id de `checks` existe en la rúbrica de esa tarea;
- con la cuenta inicial ninguna pieza está hecha, y con la rúbrica de la cuenta
  inicial ninguna queda en `listo`;
- con la solución todas están hechas y, con su revisión, todas en `listo`
  (las de bono, si la solución hace el bono);
- `hecho` no muta la cuenta y no lanza con una cuenta sin las colecciones de
  las extensiones;
- con **solo la red creada** («VPC and more» con el rango del alumno) no se
  enciende nada que no sea red. El grupo de seguridad `default` de toda VPC
  nueva se deja entrar a sí mismo: un detector de «solo desde otro grupo» debe
  exigir que el origen sea **otro** grupo (`o !== g.id`).

**Vista previa:** `node src/arquitectura-vista.js <lab> [--estado inicial|solucion]
[--revision] [--demo] [--elegida <id>] [--alumno 0..4] [--salida archivo.html]`
(o `npm run diagrama -- <lab> …`). `--demo` reparte los cuatro estados entre las
piezas para juzgar el diseño. Sin `--salida`, el HTML va a la carpeta temporal del
sistema (nunca al repositorio). El HTML se captura con Edge sin ventana y la
captura se mira con Read: un diagrama no se da por bueno sin verlo.

```sh
node src/arquitectura-vista.js practica-1 --estado solucion --revision --salida "<tmp>/p1.html"
"C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" --headless=new --disable-gpu \
  --hide-scrollbars --user-data-dir="<tmp>/edge-p1" --window-size=1400,1160 \
  --screenshot="<tmp>/p1.png" "file:///<tmp>/p1.html"
```

Con Bash hace falta `dangerouslyDisableSandbox: true`. Edge **regresa antes de
escribir el PNG**: espera a que exista (`while [ ! -s p1.png ]; do sleep 1; done`)
y usa un `--user-data-dir` distinto por captura (con el mismo, la segunda sale
vacía). Captura también a 760 px de ancho (`--window-size=760,1000`).

**Precisiones del núcleo** (lo que de verdad hace `public/arquitectura.js`):

- **Celda: 120 × 104 px** (`CELDA`). `columnas` y `filas` pueden llevar
  decimales (`filas: 8`, `8.15`…). La cuadrícula de `practica-1` es 9 × 8.
- **Un nodo** dibuja, desde arriba de su celda: 8 px de aire, el cuadro de color
  de 40 px, la etiqueta (12 px, negritas, hasta **2 renglones de unos 15
  caracteres**, partida por palabras) y el detalle (10.5 px monoespaciada, **unos
  19 caracteres**; lo que sobra se corta con «…» y completo va en `<title>` y en
  la lista del modal). Una etiqueta que no cabe en dos renglones es un error de
  validación; un detalle largo, no.
- **Un contenedor** pone etiqueta y detalle en un renglón arriba a la izquierda
  (la marca de estado va antes). Si la etiqueta no cabe en su ancho, es error.
- **Texto de una flecha:** unos 20 caracteres como máximo (130 px).
- **Orden del dibujo:** contenedores con relleno del más grande al más chico;
  luego los `grupo` (sin relleno, así su borde punteado puede cruzar zonas y
  subredes); luego las flechas; al final los nodos. Un texto que cruza el borde
  de un contenedor lleva una placa blanca detrás (así un nodo puede ir sobre la
  línea entre dos zonas, como el balanceador).
- **Flechas rectas:** entre nodos van del centro de un ícono al otro (salen por
  el borde del ícono o, hacia abajo, por debajo del detalle). Hacia un
  contenedor van **perpendiculares a su borde** si el otro extremo lo mira de
  frente (está dentro de su rango horizontal o vertical); si no, al centro.
  **En escuadra:** `codo: 'hv'` sale horizontal y entra vertical (la esquina es
  `(x del destino, y del origen)`); `'vh'`, al revés. En un contenedor, el codo
  usa su centro.
- **La validación también revisa la composición** (y `npm run verificar` falla):
  un contenedor hijo va a 0.12 de los lados y de abajo de su padre y a **0.3
  arriba** (se recomienda 0.35); la celda de un nodo cabe en su padre; los
  contenedores hermanos no se enciman (salvo los `grupo`); ningún nodo tapa la
  etiqueta de un contenedor; ninguna flecha pasa por encima de un nodo ni
  atraviesa la etiqueta de un contenedor; el texto de una flecha no queda sobre
  un nodo, una etiqueta u otro texto; una flecha mide al menos 30 px (16 su
  último tramo). Una pieza de una tarea bono lleva `bono: true` y al revés.
- **El SVG** trae `width="100%"` y `min-width` = 80 % de su ancho (en
  `practica-1`, 864 px): más angosto, el texto ya no se lee. El modal lo pone en
  una caja con `overflow-x: auto`. Lleva un fondo blanco propio. Cada pieza y
  flecha con estado es un `<g data-pieza data-estado tabindex="0" role="button"
  aria-label>` con su `<title>`; la elegida lleva la clase `arq-elegida` y
  `aria-pressed="true"`. Un `grupo` se elige por su borde o su etiqueta, y una
  flecha por una franja invisible de 12 px.
- **Exporta también** `ESTADOS` (`{ falta: { nombre: 'Falta', ayuda }, creado:
  { nombre: 'Hecho, sin revisar' }, pendiente: { nombre: 'Le falta algo' },
  listo: { nombre: 'Listo' } }`), `marcaSvg(estado, tamaño)` (la marca suelta,
  para la leyenda), `piezasDe(arq)` (la lista plana para la lista en texto, en
  el orden en que se declaró: `{ id, clase: 'pieza'|'flecha', tipo, etiqueta,
  detalle, tarea, checks, bono }`; en una flecha, `etiqueta` es «A → B» y
  `detalle` su texto), `CATEGORIAS`, `CELDA` y `anchoTexto`.
- `estadosDe` acepta la revisión como `{ tareas }` o como `{ resultado: { tareas } }`.
- `practica-1` es el ejemplo: los tres grupos de seguridad son las flechas con
  puerto («HTTP 80», «80 solo del ALB», «3306 solo web»), el bono es el nodo
  «Hora pico» y las zonas dicen «Zona A / Zona B» (los detectores cuentan zonas
  distintas, no nombres de zona).

### 6.6.1 Dónde se corta el tráfico y lo configurado (27 de noviembre de 2026)

Un alumno de la Práctica 1 dejó el grupo de seguridad del balanceador **sin
reglas de salida**: los servidores nacían, el health check se vencía y Auto
Scaling los reemplazaba sin fin. La retro lo mandaba a revisar el grupo web y
el User data, y el asistente (que no sabía la causa) lo llevó a la política de
escalado, al User data y a la IP pública. El docente pidió que el asistente
diga **dónde** está el problema y que el diagrama muestre lo configurado y
resalte la falla.

| Archivo | Qué hace |
|---|---|
| `public/consola/fallas.js` | `buscarFallas(estado)` recorre los caminos reales del tráfico con red.js (internet → ALB, ALB → destinos y su health check, lanzamientos de Auto Scaling, User data, la página de una instancia suelta) y devuelve `[{ id, tipo, titulo, detalle, donde, recursos, afectados }]`. `causaDestinos(estado, tgArn)` da la que deja sin sanos a un grupo de destino. No depende del reloj: encuentra la falla aunque los servidores estén en Pending. |
| `public/consola/describir.js` | `describirRecurso(estado, id)` → `{ tipo, nombre, id, lineas }` (VPC, subred, IGW, NAT, grupo de seguridad, NACL, instancia, plantilla, ALB, grupo de destino, Auto Scaling, RDS, bucket, tema de SNS, alarma); `resumenRecurso` (≈ 19 caracteres, para el diagrama). |
| `public/arquitectura-info.js` | El HTML compartido por el modal y el panel: el aviso de fallas, las fallas de una pieza y «Lo que configuraste». |

- `caminoBalanceadorInstancia` (red.js) ahora devuelve también `causa: { tipo,
  recursos }` (`sg-salida`, `nacl`, `sg-entrada`, `otra-vpc`).
- **`recursos(cuenta)`** en una pieza o flecha de `LAB.arquitectura` (opcional,
  pura y tolerante como `hecho`) da los ids de AWS que representa. Una flecha
  de reglas de grupos de seguridad da el sentido: `sg-…:salida` del grupo de
  donde sale y `sg-…:entrada` del que recibe (en practica-1, `tg>asg` da la
  salida del grupo del ALB y la entrada del web). Una pieza toca una falla si
  comparte un id con sus `recursos` (`fallasPorPieza`). Solo conviene dar ids
  que `describirRecurso` conoce.
- `svgArquitectura(…, { fallas, detalles })`: las piezas con falla van con
  marco o línea roja punteada y una X (`marcaFallaSvg` para la leyenda);
  `detalles` cambia el detalle de cada nodo por lo que tiene la cuenta.
- **Modal del alumno:** la revisión (`api/practica/revisar`, y el intento con
  retro completa) trae `fallas`; arriba sale «Aquí se corta el tráfico» con la
  primera oración y un botón que elige la pieza; la ficha de la pieza da el
  detalle completo, dónde se ve en la consola y «Lo que configuraste». El botón
  «Ver lo que configuraste» cambia los detalles del diagrama. En un simulacro
  y en el examen final (los tipos «sin guía», `sinGuia(ev)`) las fallas llegan
  sin `donde`; si el docente apaga la autorrevisión no hay revisión y por lo
  tanto no hay fallas.
- **Reporte de evidencia** (8 de diciembre de 2026, pedido para el examen
  final): `api/docente/reporte` agrega a cada alumno una hoja con su diagrama
  (`src/reporte-diagrama.js`: `diagramaReporte` lo arma en el servidor con el
  mismo `svgArquitectura` y `seccionDiagrama` lo escribe). Es la cuenta de su
  entrega con las marcas de su rúbrica, los detalles de lo que configuró y las
  fallas en rojo; el texto de las fallas va con sus tareas (`fallasDiagrama`).
  Quien no entregó pero tiene copia sale con el diagrama de esa copia y la
  rúbrica pasada sobre ella, dicho como referencia y no como calificación. Al
  imprimir, la hoja va horizontal (`@page apaisada`) y el dibujo se limita a
  147 mm de alto para que quepa con su leyenda y su lista en una sola hoja;
  `src/verificar.js` lo prueba con una copia y con una entrega.
- **Minutos extra y avisos de posible copia** (8 de diciembre de 2026, para el
  examen final): `almacen.config` trae `minutosExtra` (0 a 120, en
  `configurarEvaluacion`, también desde el tablero como texto); llega al
  alumno en `api/practica`, `api/teoria`, `api/practica/guardar` y
  `api/estado`, y `reloj(…, extra)` lo suma cada segundo. Las salidas de la
  pestaña: `vigilarSalidas` (public/app.js, solo en los tipos `evaluacion`,
  `simulacro`, `teorico` y `final`, nunca en un intento) manda `salio` /
  `volvio` a `api/salida` con sendBeacon; el servidor pone la hora, descarta
  las de menos de 2 s y las escribe como mucho cada 3 s (`guardarPronto`). El
  selector de archivos (`eligiendoArchivo`) y el foco dentro del iframe del
  navegador simulado no cuentan. `src/integridad.js` busca en cada cuenta el
  sufijo, la matrícula, la IP de casa y el número de cuenta de los demás
  alumnos (por palabra completa: datos de 6 caracteres o más y, si son puros
  dígitos, de 7 o más); el panel lo recalcula como mucho cada 30 s por alumno.
  Las salidas y lo hallado viajan en la entrega y su comprobante. El reporte
  lleva ambos y la bitácora. `src/verificar.js` exige que ninguna solución de
  laboratorio dispare un aviso falso y prueba el recorrido en el servidor.
- **Panel docente:** pestaña «Arquitectura» en el detalle del alumno: las
  fallas, el diagrama con las marcas de la rúbrica y lo configurado, y la ficha
  de cada pieza. Abre con la primera falla elegida.
- **Asistente** (`src/asistente.js`): el diagnóstico privado trae
  `<fallas_detectadas>`. Fuera de los tipos «sin guía» le pide ser explícito:
  el recurso por su nombre, qué tiene mal y dónde se ve; en el simulacro y en
  el examen final, ubicar la pieza sin decir qué cambiar ni dónde. Además no inventa causas que el diagnóstico no respalda y sabe que
  aquí el User data instala aunque la instancia no tenga IP pública ni NAT.
- **Retro:** practica-1, lab-s6 y simulacro-final-2 usan `causaDestinos` cuando
  los destinos no quedan sanos.
- **Verificación:** `src/pruebas/fallas.js` reproduce el caso real; el
  verificador exige que la solución de cada laboratorio no tenga fallas (un
  falso positivo le diría al alumno que algo está mal) y que `recursos` no mute
  ni lance y dé algo en cada pieza hecha de la solución.

### 6.7 Los simulacros del examen final (24 de noviembre de 2026)

**Lo que pidió el docente:** trabajar dos simulacros del examen final, el 1
algo difícil pero alcanzable en una hora y el 2 fácil e igualmente alcanzable
en una hora, para promediarlos y armar un examen final justo para todos. En los
dos se quita «¿Dónde se hace?» de las actividades; el asistente de IA se queda,
pero como guía, sin dar la respuesta ni decir específicamente cómo completar la
actividad; el botón «Arquitectura» y «Revisar mi avance» se conservan. El
objetivo es aplicar los conocimientos completos creando la infraestructura,
sin la guía paso a paso de las prácticas.

**El tipo `simulacro`** (`src/evaluaciones.js`, base `SIMULACRO`):

| id | lab | caso | dificultad |
|---|---|---|---|
| `simulacro-final-1` | `simulacro-final-1` | **Agroservicios El Surco atiende la temporada de siembra** (Ciudad Obregón). Cuenta casi vacía: un bucket heredado con el bloqueo público apagado y el tema de SNS de TI. 7 tareas (red 8, puertas 14, acceso 7, portal 28, pedidos 18, certificados 10, vigilancia 15) y un bono de 8 | algo difícil, 60 min: las tareas dicen la necesidad del negocio y nueve decisiones se deducen |
| `simulacro-final-2` | `simulacro-final-2` | **Marea Alta recibe los pedidos de Cuaresma** (Ensenada). Cuenta a medio terminar: red, balanceador con su grupo de destino, tres grupos de seguridad (uno abierto de más), rol, launch template, DB subnet group y tema de SNS. 5 tareas (puertas 12, servidores 28, inventario 22, facturas 11, vigilancia 27) y un bono de 8. Ajustado el 1 de diciembre con el ritmo real del grupo (abajo) | fácil, 60 min: cada tarea nombra el servicio y la opción, nunca la ruta |

Los dos comparten el mismo plano que el examen final (puertas encadenadas,
cómputo que no se cae con balanceador y Auto Scaling, base MySQL Multi-AZ
privada, un bucket protegido, alarma de CPU del grupo con aviso y presupuesto)
y reconocen los recursos con los mismos detectores
(`src/rubricas/simulacro-comun.js`, que no tiene ningún texto para el alumno).
La dificultad solo cambia por cuánto viene hecho, cuántas piezas hay y cuánto
se deduce: por eso el promedio de los dos sirve de referencia para el final.
Cada simulacro trae sus escenarios de prueba en
`src/rubricas/escenarios/<id>.js` (caminos válidos que dan 100 y errores
típicos que pierden los puntos exactos); `npm run verificar` los corre.

**Tiempos estimados** (un modelo de operaciones por pantalla, ±20 %; no son
datos de alumnos). En el 1, un alumno preparado termina lo requerido en 39 a 45
minutos y uno promedio completa cerca de dos tercios en la hora. En el 2, el
preparado termina en 23 a 26 minutos y el promedio termina todo en 53 a 56. El
dato real sale del comparativo del panel (`minutosMediana` y `enTiempo`). **El
modelo se quedó corto:** el grupo real va a poco más de la mitad de ese ritmo
(ver lo que sigue).

**Lo que se midió en el simulacro 1 (1 de diciembre de 2026) y el ajuste del
simulacro 2.** El simulacro 1 se aplicó en clase y se revisó en vivo desde el
panel (el detalle de cada alumno trae su bitácora con la hora de cada acción).
Corte a los 60 a 83 minutos de cada quien:

- De 13 registrados, 10 lo abrieron y 8 trabajaron en la consola (2 lo
  abrieron y no hicieron ninguna acción). Entregaron 2: 49 % en 62 minutos y
  43 % en 59. Los otros 6 seguían trabajando, pasados de la hora, con 8 a 67
  puntos. **Promedio de los 8 que trabajaron: 40 de 100** (32 si se cuentan
  los 2 que no hicieron nada). Nadie terminó en la hora.
- **A dónde se fue el tiempo** (mediana, de la acción anterior a esta): la red
  a mano, unos 20 minutos (solo 2 usaron «VPC and more»); los tres grupos de
  seguridad, 5, y la mitad no logró el 80 solo desde el grupo del balanceador;
  el rol, 5; la launch template, 7; el grupo de destino con el balanceador, 5
  a 9; el grupo de Auto Scaling, 5 más lo que tarda en quedar sano.
- **Hasta dónde llegaron:** todos trabajaron en el orden del enunciado. Solo 3
  llegaron a la base y al bucket, 1 intentó la alarma (sin lograrla) y nadie
  hizo el presupuesto. La launch template es lo que mejor sale (los 2 que
  entregaron la tienen bien).
- **El ritmo real:** unos 7.5 minutos por formulario (de 5.6 a 9, según el
  alumno), con todo y leer, esperar y corregir. Es cerca de 1.8 veces el
  «promedio» del modelo.

Con ese ritmo, el simulacro 2 como estaba (corregir un grupo de seguridad,
plantilla, grupo de Auto Scaling, base, bucket, alarma y presupuesto: unos 7
formularios) le llevaba unos 52 minutos al alumno de en medio y más de 60 a la
mitad más lenta. **El ajuste**, para que el promedio lo termine en la hora:

- **La launch template `pedidos-plantilla` ya viene en la cuenta** (Amazon
  Linux 2023, t3.micro, `marea-web-sg`, el rol y el script de cada alumno). La
  tarea «servidores» es crear el grupo de Auto Scaling con ella. Ya no hay
  puntos de plantilla ni de rol: si el alumno usa otra plantilla, lo que
  cuenta es que la página salga por el balanceador. Se quitó esta pieza, y no
  otra, porque es la que el grupo ya demostró en el simulacro 1; así el tiempo
  alcanza para lo que nadie ha alcanzado a hacer (base, alarma y presupuesto),
  que es el dato que falta para armar el final.
- **La base ya no pide días de respaldo** (una opción escondida en «Additional
  configuration»). Sigue pidiendo Multi-AZ, privada, su grupo de seguridad y
  cifrado.
- Puntos: puertas 12 (7 + 5), servidores 28 (7, 5, 4, 6, 6), inventario 22
  (5, 6, 5, 4, 2), facturas 11 (4, 3, 4), vigilancia 27 (sin cambio).

Quedan unos 6 formularios: unos 44 minutos para el alumno de en medio y unos
53 para el más lento de los que trabajan. Si el simulacro 2 todavía sale
pesado, las dos palancas que siguen son pasar el presupuesto al bono (unos 7
minutos menos) y quitar de la cuenta inicial la VPC que trae toda cuenta, que
es la que varios formularios eligen de entrada.

**Para el final, con este dato:** en 60 minutos el grupo completa unos 8
formularios chicos o 6 grandes. Un final justo trae la red hecha y pide 6 o 7
piezas, no las 16 del simulacro 1.

**Para rearmar el examen final con el promedio de los dos** (lo que dejó el
diseño el 24 de noviembre. «El final actual» de esta lista es la primera
versión de «Envíos Huasteca», la de la cuenta vacía y 8 tareas; el 7 de
diciembre de 2026 se rearmó siguiendo estas notas, ver §6.9):

- Con el mismo modelo, el final actual pide unos 34 minutos de operaciones a un
  alumno preparado (el simulacro 1 pide unos 30 y el 2 unos 16) y un alumno
  promedio necesitaría cerca de 118 minutos: es más pesado que el simulacro
  difícil. El punto medio de los dos simulacros son unos 22 a 23 minutos de
  operaciones.
- El final actual pide cosas que nunca se practicaron en el simulador: crear
  un NAT gateway, PITR y protección contra borrado en DynamoDB, Glacier Instant
  Retrieval, la alarma de servidores enfermos (UnHealthyHostCount), el
  escalado por peticiones y las etiquetas en tres servicios. Conviene quitarlas
  o cambiarlas por lo practicado.
- Un final a media dificultad: el mismo plano de los simulacros, la red ya
  hecha, la cadena de cómputo completa, una pieza por dominio, más o menos la
  mitad de las decisiones deducidas y la mitad nombradas, el rol pedido antes
  del cómputo y un solo recurso heredado mal configurado.
- El final tiene «Revisar mi avance» apagado; sin esa ayuda cada error cuesta
  más tiempo. Si se queda apagado, hay que quitarle un par de minutos de
  trabajo para que el promedio de los simulacros siga prediciéndolo.

- `TIPOS.simulacro = { nombre: 'Simulacro del examen final', plural:
  'Simulacros del examen final', minutos: 60, tareas: [4, 8] }`.
- Arranque: `teoria: null`, `pesos: { practica: 100 }`, `retro: 'completa'`,
  `autorrevision: true`, `reintentos: true` (cuenta la primera entrega; después
  se repite para practicar), `abierta: { practica: true }` (abierto de
  arranque desde el 4 de diciembre de 2026, a pedido del docente; antes
  arrancaba cerrado y un reinicio de Render lo cerraba), `asistente: true`, `preguntasAsistente: 10`, `fecha: null`,
  `fechaTexto: 'Antes del examen final'`.
- Sus laboratorios son `public/labs/simulacro-final-N.js` y
  `src/rubricas/simulacro-final-N.js`.
- **Sin pistas:** `LAB.pistas = false` y ninguna tarea trae `pista`.
- **Diagrama obligatorio:** `LAB.arquitectura` (§6.6). El botón «Arquitectura»
  queda igual.
- **«vas en X de Y tareas»** en las tarjetas, sí (como en las prácticas, si
  «Revisar mi avance» está prendido). **Avance en un archivo**, no: es un
  ensayo cronometrado, como el final.
- **Dónde aparecen:** el grupo «Simulacros del examen final» sale primero en el
  inicio del alumno y en `#/simulador`, siempre visible (con candado si está
  cerrado); en el panel, primero en el selector. En la plataforma, dos
  tarjetas en la sección «Simulador AWS», justo después de «Simulador AWS».

**Sin guía paso a paso, también en la retro: `COMO`.** Como «Revisar mi avance»
sigue prendido, el `texto` y la `retro` de cada punto de la rúbrica son
**diagnóstico** (qué se ve en la cuenta y por qué no cumple), sin receta de
clics. La receta va aparte: cada rúbrica de simulacro exporta

```js
export const COMO = { 'tarea/check': 'Texto plano: cómo se resolvía, con la ruta de la consola (VPC → Create VPC…).' };
```

(mismas claves que `REPASO`). `src/rubricas/index.js` la expone como `como`.

| Dónde | ¿Lleva `como`? |
|---|---|
| Resultado de una **entrega** con retro `'completa'` (`resultadoPractica` en `app.js`: la respuesta de `api/practica/entregar`, `api/resultado`, «ya entregaste», el detalle y el reporte del docente) | sí, solo en los checks **no** cumplidos (`conComo` de `src/calificar.js`) |
| `api/practica/intento/calificar` con `terminar: true` (al terminar un intento) | sí, igual |
| `api/practica/intento/calificar` sin `terminar: true` (revisión a medio intento) | no |
| `api/practica/revisar`, el diagnóstico privado del asistente, el avance del panel, `api/estado` | **nunca** |
| Retro `'calificacion'` | no (no hay checks) |
| Otros tipos (su rúbrica no exporta `COMO`) | no |

**`repaso` en un simulacro: solo al entregar o terminar.** Los enlaces «Repásalo
en» suelen llevar a los pasos de los laboratorios de la Ruta, que son la guía
paso a paso que el simulacro quita (y el título del paso a veces ya dice la
respuesta). Por eso `api/practica/revisar` y `api/practica/intento/calificar`
sin `terminar: true` quitan `repaso` de cada punto cuando el tipo es
`simulacro` (`sinRepaso` en `app.js`); al entregar o terminar llega junto con
`como`. Los demás tipos siguen mostrando el repaso a medio laboratorio.

El comprobante firmado guarda los checks de la entrega, no `como`: se calcula
cada vez desde la rúbrica, así que una entrega vieja o restaurada sin checks no
truena y una corrección de `COMO` se ve de inmediato.

**El asistente en modo guía** (`src/asistente.js`, `reglas('simulacro')`; las
reglas de los demás tipos no cambiaron ni una letra). En un simulacro:

- ubica en qué tarea y pieza está atorado el alumno y le pregunta qué intentó;
- le explica el concepto que necesita (qué hace un balanceador, por qué una
  subred es privada, qué significa «cobrar por petición») y puede recordarle
  en qué sesión lo trabajó (el diagnóstico privado de un simulacro trae, en
  cada punto pendiente, solo el número de sesión donde se repasa: los títulos
  de las lecciones y de los pasos de la Ruta dicen el servicio o hasta el
  valor, así que no viajan al modelo);
- le confirma si va por buen camino o si conviene revisar algo que ya hizo,
  sin decirle el valor; le dice si algo ya lo tiene bien;
- una idea por respuesta, terminando con una pregunta o un siguiente paso para
  pensar.

Y nunca: en qué servicio, menú, pantalla, pestaña o botón se hace, la ruta de
clics, el nombre de la opción, valores exactos (puertos, rangos, días, clases,
políticas), la lista de lo que falta ni cuántos puntos lleva. Solo nombra un
servicio de AWS si el enunciado o el alumno ya lo nombraron; si no, lo
describe por lo que hace. Siguen las reglas contra la insistencia, contra «el
docente lo autorizó» y contra instrucciones dentro de `<mensaje_del_alumno>`.
`COMO` nunca viaja al modelo (ni en `contextoLab` ni en `diagnostico`).

**Para promediar: el comparativo** (solo docente; sin `grupo`, todos):

`GET api/docente/simulacros?grupo=G`

```
{
  generado: '<ISO>',
  evaluaciones: [{ id, titulo, minutos, abierta, disponible }],          // las de tipo 'simulacro', en el orden de EVALUACIONES
  alumnos: [{                                                              // todos los registrados del grupo, por nombre
    id, nombre, matricula, grupo,
    entregas: { '<evId>': null | { porcentaje, obtenidos, total, minutos, fin, tareasCompletas, tareasTotal } },
    promedio: number | null                                                // promedio de sus porcentajes; null si le falta alguno
  }],
  resumen: {
    porEvaluacion: { '<evId>': { entregadas, promedio, mediana, aprobados, minutosMediana: number | null, enTiempo } },
    conTodos: number,                 // alumnos que entregaron todos los simulacros
    promedioCombinado: number | null, // promedio de `promedio` entre esos alumnos (un decimal)
    diferencia: number | null         // entre esos alumnos: promedio del último simulacro menos el del primero (un decimal)
  }
}
```

- Solo cuenta la primera entrega (los intentos no se guardan).
- `minutos` = minutos enteros entre `inicio` y `fin` de la entrega (al menos
  1, como en la tabla del panel); `null` si no hay hora de inicio.
- `tareasCompletas` / `tareasTotal` no cuentan el bono.
- Sin entregas, `promedio`, `mediana` y `aprobados` valen 0 (como `resumen()`
  de `src/estadisticas.js`) y `minutosMediana` es `null`.
- `enTiempo`: entregas con `minutos` ≤ los minutos del laboratorio.
- El cálculo del resumen es `resumirSimulacros` de `src/estadisticas.js`.

`GET api/docente/simulacros.csv?grupo=G` → `simulacros-final-<grupo>.csv` (con
BOM, para Excel): una fila por alumno con `nombre`, `matricula`, `grupo`, por
simulacro `<id>_porcentaje` y `<id>_minutos`, y `promedio`.

**Verificación** (`npm run verificar`, `revisarSimulacro` en
`src/rubricas/verificar-labs.js`). Por cada laboratorio registrado de un
simulacro (un marcador no llega ahí), falla si:

- `LAB.pistas` no es `false` o alguna tarea trae `pista`;
- no tiene `LAB.arquitectura`;
- algún check de la rúbrica (bono incluido) no tiene entrada en `COMO`, o
  `COMO` trae una clave que no es un check;
- el `texto` o la `retro` de algún check, con la cuenta inicial o con la
  solución y para los alumnos de ejemplo, trae una receta: «→» o las palabras
  «clic», «pestaña», «botón» o «menú» (sin distinguir mayúsculas ni acentos).
  En `COMO` sí pueden ir;
- el enunciado de alguna tarea (`titulo` y `html`) o la `historia` del
  laboratorio trae una receta: la tarea pide el resultado, no los pasos (una
  acción propia del simulador, como «Simular hora pico», se nombra sin «botón»
  ni «pestaña»);
- el código de la rúbrica (`src/rubricas/<id>.js`) trae una receta fuera de
  `COMO` y de los comentarios (`recetasEnFuente`). Así se atrapan las retros
  que solo salen con la cuenta a medias (algo creado pero mal configurado), que
  la revisión con la cuenta inicial y la solución no ve. `COMO` se reconoce
  escrito como `export const COMO = { … };`, con la llave de cierre al
  principio del renglón. Una retro armada en otro archivo (un ayudante
  compartido) no se revisa así: en un simulacro, escríbela en la rúbrica.

Antes, un autoexamen (`probarReglasSimulacro`) pasa un laboratorio y una
rúbrica falsos que rompen cada regla y exige que se reporten todas, y uno bien
hecho que no debe dar nada. `src/verificar.js` revisa además que un simulacro
sea solo práctica y prueba `api/docente/simulacros` y su CSV en la prueba de
humo del servidor.

### 6.8 Los simulacros teóricos del examen final (1 de diciembre de 2026)

**Lo que pidió el docente:** trabajar también los simulacros teóricos, pero
como **módulos aparte** de los prácticos: cada alumno decide si empieza por el
práctico o por el teórico. El examen final teórico se aplica aparte y **no va
en la plataforma**.

**El tipo `teorico`** (`src/evaluaciones.js`, base `TEORICO`):

| id | banco | dificultad |
|---|---|---|
| `simulacro-teorico-1` | `src/teoria/simulacro-teorico-1.js` | algo difícil: casos que piden combinar datos y distractores cercanos |
| `simulacro-teorico-2` | `src/teoria/simulacro-teorico-2.js` | fácil: una pregunta, un concepto, con su palabra clave en el caso |

- `TIPOS.teorico = { nombre: 'Simulacro teórico del examen final', plural:
  'Simulacros teóricos del examen final', minutosTeoria: 50 }`.
- Arranque: `lab: null`, `pesos: { teoria: 100 }`, `retro: 'completa'`,
  `reintentos: true` (cuenta la primera entrega; después se repite para
  practicar), `abierta: { teoria: true }` (abierto de arranque desde el 4 de
  diciembre de 2026, a pedido del docente), `fecha:
  null`, `fechaTexto: 'Antes del examen final'`. No tienen laboratorio, así que
  no llevan asistente, diagrama ni «Revisar mi avance».
- **Formato:** el que tendría la teórica del final: 8 casos de negocio con 5
  preguntas cada uno, 40 preguntas en 50 minutos, los cuatro dominios del
  CLF-C02 con su reparto (`REGLAS.porTema`) y todo el temario de las 13
  sesiones. Cada pregunta dice en qué lámina de la Ruta se repasa.
- **No repiten el banco del final:** `verificar-teoria.js` falla si un texto de
  pregunta o el nombre de una empresa aparece en dos bancos, y el banco `final`
  sigue registrado en `TEORIA` justo para eso.
- **Aparte de los prácticos:** son evaluaciones propias, con su tarjeta en la
  plataforma (junto a la de su simulacro práctico) y su grupo «Simulacros
  teóricos del examen final» en el inicio del alumno, después del de los
  prácticos. No hay calificación combinada con el práctico. «Volver» regresa a
  «Mis evaluaciones» (no son del simulador).
- **Para promediar:** el comparativo del panel tiene una versión por tipo.
  `GET api/docente/simulacros?tipo=teorico&grupo=G` (y `simulacros.csv` con el
  mismo `tipo`) responde con la misma forma que el de los prácticos, más `tipo`
  y `parte: 'teoria'`; en cada entrega, `obtenidos` y `total` son aciertos y
  preguntas, y no hay `tareasCompletas`. Sin `tipo` (o con `tipo=simulacro`)
  responde el de los prácticos, como antes. Al elegir un simulacro teórico, el
  panel muestra «Los dos simulacros teóricos, lado a lado».

**Verificación:** `verificar-teoria.js` exige a los bancos de tipo `teorico` lo
mismo que al del final (deben exportar `REGLAS` con 8 casos × 5 preguntas y 50
minutos); `src/verificar.js` falla si un `teorico` trae laboratorio o le falta
banco, o si `final` vuelve a traer `teoria`, y prueba el comparativo teórico en
la prueba de humo.

### 6.9 El examen final, rearmado sobre el simulacro 2 (7 de diciembre de 2026)

**Lo que pidió el docente:** «a partir del simulador 2 del examen final,
genérame ahora sí el examen final similar al simulador 2», y un banco de
preguntas para el final teórico en la plantilla QTI de Blackboard, en `.zip`.

**La parte práctica (`final`).** El caso sigue siendo **Envíos Huasteca
rastrea sus paquetes en diciembre**, pero ya no es la cuenta vacía de 8 tareas
(§6.7 explica por qué pesaba el doble que el simulacro difícil): ahora es el
mismo plano del simulacro final 2, con otra empresa, otros nombres y otros
valores por alumno.

- **Cuenta inicial:** un proveedor dejó la mudanza a medias. Ya existen
  `huasteca-vpc` (2 subredes públicas y 2 privadas), el balanceador
  `rastreo-alb` con su grupo de destino `rastreo-tg`, los grupos de seguridad
  `rastreo-alb-sg`, `rastreo-web-sg` (con el 80 y el 22 abiertos a
  `0.0.0.0/0`) y `rastreo-db-sg`, el rol `rastreo-ec2-rol`, la plantilla
  `rastreo-plantilla`, el grupo de subredes `huasteca-db-subnets` y el tema de
  SNS `alertas-rastreo` con el correo de TI confirmado.
- **Tareas y puntos** (los del simulacro 2): `puertas` 12 (cerrar lo que el
  proveedor dejó abierto), `servidores` 28 (Auto Scaling en dos zonas detrás
  del balanceador), `guias` 22 (RDS MySQL Multi-AZ, privada y cifrada),
  `evidencias` 11 (bucket privado y con versiones), `vigilancia` 27 (alarma de
  CPU al tema de SNS y presupuesto mensual con alerta) y el bono `escala` 8
  (escalado por CPU). Unos 6 formularios, lo que el grupo sí termina en 60
  minutos (§6.7, «El dato real»).
- **Valores por alumno** (`datosLab`): umbral de la alarma (65 a 80), monto y
  porcentaje del presupuesto, objetivo de CPU del bono, texto de la página y
  sufijo del bucket. Dos alumnos vecinos no comparten respuestas.
- **Condiciones: las del simulacro 2.** `TIPOS_SIN_GUIA = ['simulacro',
  'final']` y `sinGuia(ev)` en `src/evaluaciones.js` deciden todo lo que antes
  preguntaba `tipoDe(ev) === 'simulacro'`: sin pistas, diagrama obligatorio,
  «Revisar mi avance» devuelve diagnóstico sin receta ni `repaso`, las fallas
  llegan sin `donde`, `COMO` solo se ve al entregar con retro completa y el
  asistente trabaja en modo guía (`GUIA.final` en `src/asistente.js`).
  `verificar-labs.js` le aplica `revisarSimulacro` y carga sus 33 escenarios
  (`src/rubricas/escenarios/final.js`).
- **Arranque** (`EVALUACIONES` → `final`): cerrado, `reintentos: false`,
  `retro: 'calificacion'`, `autorrevision: true`, `asistente: true`,
  `preguntasAsistente: 5` (como en el bimestral). El docente puede apagar la
  autorrevisión o el asistente en el panel y pasa la retro a «completa» cuando
  todos entregaron.
- **Ojo con Render:** cada despliegue reinicia el servicio y deja el final
  cerrado y con los valores de arranque. El docente lo abre desde el panel el
  día del examen; lo que cambie ahí no sobrevive a otro despliegue.

**La parte teórica (Blackboard).** `blackboard/generar-qti-final.py` lee
`src/teoria/final.js` con node y arma
`blackboard/Banco_Examen_Final_Teorico_Computo_en_la_Nube_QTI.zip` (QTI 2.1,
40 preguntas de opción múltiple) y `blackboard/clave-banco-teorico-final.md`.

**La carpeta `blackboard/` es local.** El docente decidió (8 de diciembre de
2026) no subirla: el repositorio es público y trae los bancos con su clave
(también el de octubre, de las sesiones 1 a 4). El `.gitignore` de la raíz la
excluye; vive solo en el equipo del docente, generador incluido, así que se
respalda aparte. No se agrega al repositorio sin que él lo pida.

- La estructura calca las plantillas del docente (`imsmanifest.xml`,
  `qti21/question_bank00001.xml` y un `qti21/assessmentItemNNNNN.xml` por
  pregunta, `title="Pregunta N"`, `shuffle="false"`, retro «Correcto. …» /
  «Incorrecto. …»).
- En la plataforma las preguntas van agrupadas por caso; en Blackboard cada
  una viaja sola, así que lleva como primer párrafo el contexto de su caso
  (`CONTEXTO` en el generador; `EXTRA` agrega lo que una pregunta suelta
  necesita).
- La clave va balanceada (10 por letra) y las opciones no se barajan en el
  archivo; el orden aleatorio se activa en el examen de Blackboard.
- En Blackboard: *Bancos de preguntas → Importar paquete QTI 2.1*; después el
  examen toma las preguntas del banco y ahí se fijan los puntos de cada una.
- Si cambia `src/teoria/final.js`, se vuelve a correr
  `python -I blackboard/generar-qti-final.py`.

## 7. Verificación

- `evaluacion-aws`: `npm run verificar` corre las pruebas del modelo, las rúbricas
  (la solución da 100 y la cuenta inicial da poco), las teóricas y el catálogo
  de repaso.
- `curso-aws-practitioner`: `npm run verificar` revisa las sesiones, los bancos,
  los tiempos y las capturas.
- Alumnos simulados: agentes que hacen cada laboratorio **desde la pantalla**
  con Edge sin ventana y reportan lo que confunde o truena.

## 8. Fechas

| Sesión | Fecha |
|---|---|
| Sesión 6 | próxima clase (la más urgente) |
| Sesión 7 | siguiente clase |
| Sesión 8 | martes 10 de noviembre |
| Prácticas 1 a 5 | del 13 al 27 de noviembre |
| Examen final | al cierre, por definir |

Ninguna fecha va fija en el código: el docente abre y cierra cada parte desde su
panel.

## 9. Quién es dueño de qué

| Agente | Archivos |
|---|---|
| escalar | `modelo/autoscaling.js`, `servicios/ec2-escalar.js`, `servicios/ec2-instancias.js` (solo para reusar el asistente), `servicios/ec2.js` (contadores del tablero), `servicios/css/escalar.css`, `src/pruebas/autoscaling.js` |
| balanceo | `modelo/elb.js`, `servicios/ec2-balanceo.js`, `red.js`, `navegador.js` (si hace falta), `servicios/css/balanceo.css`, `src/pruebas/elb.js` |
| cloudwatch | `modelo/cloudwatch.js`, `servicios/cloudwatch.js`, `servicios/cloudtrail.js`, `servicios/css/cloudwatch.css`, `src/pruebas/cloudwatch.js` |
| mensajeria | `modelo/mensajeria.js`, `modelo/lambda.js`, `servicios/sns.js`, `servicios/sqs.js`, `servicios/lambda.js`, `servicios/eventbridge.js`, `servicios/css/mensajeria.css`, `src/pruebas/mensajeria.js` |
| rds | `modelo/rds.js`, `servicios/rds.js`, `servicios/elasticache.js`, `servicios/css/rds.css`, `src/pruebas/rds.js` |
| dynamodb | `modelo/dynamodb.js`, `servicios/dynamodb.js`, `servicios/css/dynamodb.css`, `src/pruebas/dynamodb.js` |
| costos | `modelo/costos.js`, `servicios/billing.js`, `servicios/trustedadvisor.js`, `servicios/support.js`, `servicios/css/costos.css`, `src/pruebas/costos.js` |
| gobierno | `modelo/gobierno.js`, `servicios/organizations.js`, `servicios/wellarchitected.js`, `servicios/css/gobierno.css`, `src/pruebas/gobierno.js` |
| borde | `modelo/borde.js`, `servicios/cloudfront.js`, `servicios/route53.js`, `servicios/css/borde.css`, `src/pruebas/borde.js` |
| secretos | `modelo/secretos.js`, `modelo/efs.js`, `servicios/secretsmanager.js`, `servicios/kms.js`, `servicios/efs.js`, `servicios/css/secretos.css`, `src/pruebas/secretos.js` |
| motor-evaluacion | `evaluacion-aws/public/app.js`, `public/estilos.css`, `public/index.html`, `public/docente.*`, `app.js`, `src/evaluaciones.js`, `src/almacen.js`, `src/repaso.js`, `src/verificar.js`, `src/rubricas/verificar-labs.js`, `src/teoria/verificar-teoria.js`, `src/asistente.js`, `src/reporte.js`, `plataforma/**`, `README.md` |
| motor-ruta | `curso-aws-practitioner/public/app.js`, `public/estilos.css`, `public/index.html`, `public/docente.*`, `public/contenido.js`, `app.js`, `src/*.js` salvo los bancos `practicaN.js`, `README.md` |
| contenido-s8 | `curso-aws-practitioner/public/sesion8.js`, `src/practica8.js` |
| auditor-sN | `curso-aws-practitioner/public/sesionN.js`, `src/practicaN.js` (o `practica.js` para la 1) |
