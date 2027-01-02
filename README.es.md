# WhatsApp en n8n por la Cloud API oficial: workflows listos

Workflows listos de n8n que reciben mensajes de WhatsApp y los responden por la Cloud API
de WhatsApp de Meta, a través de [ZapClaw][home]: con el **nodo de ZapClaw**, verificado
por n8n, con un **asistente de IA** que se calla cuando tu equipo responde desde el
celular, o con los nodos **Webhook** y **HTTP Request** del propio n8n. El número sigue
funcionando en la app de WhatsApp Business de tu celular, gracias a la Coexistencia de
WhatsApp, y no tienes que crear una app propia en Meta.

**[Empieza gratis][register]** · [Guía de n8n][guide] · [Nodo de ZapClaw][repo-node] (en inglés) · [Referencia del webhook][docs-webhook] (en inglés) · [Precios][pricing] · [English](README.md) · [Português](README.pt-BR.md)

## Los workflows

| Workflow | Qué hace | Qué necesita |
|---|---|---|
| [`answer-with-zapclaw-node.json`](workflows/answer-with-zapclaw-node.json) | Responde a cada texto recibido, con tres nodos. Empieza por aquí y pon tu lógica en el medio. Los eventos que su disparador ignora, como los estados de entrega, no generan ejecuciones en n8n. | El nodo de ZapClaw |
| [`ai-assistant-with-team-handover.json`](workflows/ai-assistant-with-team-handover.json) | Responde a los clientes a partir de un texto sobre tu negocio y se hace a un lado cuando hace falta una persona. [Más abajo](#el-asistente-de-ia-que-se-hace-a-un-lado). | El nodo de ZapClaw y un modelo de chat (Claude, en el archivo) |
| [`answer-whatsapp-messages.json`](workflows/answer-whatsapp-messages.json) | Lo mismo que el primero, con un Webhook y un HTTP Request; cada evento que envía ZapClaw es una ejecución. El mismo JSON del workflow de la [guía de n8n][guide]. | Nada que instalar. No verifica la firma: para probar |

Las formas de importarlos y las notas sobre cada archivo están en
[`workflows/README.md`](workflows/README.md) (en inglés).

Los tres se importaron y se ejecutaron en un n8n 3.7.9 self-hosted el 2 de enero de 2027,
los dos primeros con la versión 1.0.3 del nodo. En esas ejecuciones, la API de ZapClaw y
el modelo de chat eran simulaciones locales. El asistente de IA necesita n8n 2.37.0 o
posterior.

## Cómo funciona

```
WhatsApp del cliente → Cloud API de Meta → ZapClaw → tu workflow de n8n
tu workflow de n8n → API de envío de ZapClaw → Cloud API de Meta → WhatsApp del cliente
```

1. Un cliente le escribe a tu número. Meta entrega el mensaje a ZapClaw, y ZapClaw lo envía
   a tu workflow como un evento `message.received`, firmado con `X-ZapClaw-Signature`.
2. El workflow se queda con los mensajes que le interesan y decide la respuesta.
3. Llama a la API de envío de ZapClaw con tu clave de API, y la respuesta sale del mismo
   número.

## Por qué la API oficial

- **Ninguna librería no oficial detrás de tu workflow.** Las integraciones que imitan
  WhatsApp Web van en contra de los términos de WhatsApp y ponen el número en riesgo.
  ZapClaw usa la Cloud API de Meta, y las políticas de Meta se te aplican como a cualquier
  empresa que usa esa API.
- **La app sigue en el celular.** Con la Coexistencia, tu equipo sigue respondiendo en la
  app de WhatsApp Business mientras n8n trabaja con el mismo número.
- **Un nodo, o HTTP simple.** El nodo de ZapClaw verifica la firma de cada evento y te
  muestra la lista de tus números. Por HTTP, migrar un workflow desde otra API de WhatsApp
  es cambiar la URL, la clave y algunos nombres de campo.

## Configúralo con el nodo de ZapClaw

Para conectar un número, necesitas tener la app de WhatsApp Business en ese número y
algunas cosas más: [la lista completa][req].

n8n necesita una dirección `https://` pública: ZapClaw solo entrega en ese tipo de
dirección y rechaza `localhost` y las redes privadas. n8n Cloud ya te da una. En un n8n
self-hosted tienes que ponerla tú, por ejemplo con tu propio dominio detrás de un proxy
inverso.

1. **Conecta tu número.** [Regístrate en ZapClaw][register] y conecta el número con el
   Embedded Signup de Meta. La prueba gratis cubre 2,000 mensajes, enviados y recibidos,
   una sola vez, sin tarjeta y sin plazo.
2. **Crea una clave de API.** En ZapClaw, abre **Claves de API**, crea una clave y cópiala
   en ese momento: no se vuelve a mostrar.
3. **Instala el nodo.** En n8n, abre el panel de nodos, busca **ZapClaw**, selecciónalo en
   los resultados y haz clic en **Install node** ([los pasos de n8n][n8n-verified], en
   inglés). Es un nodo de la comunidad verificado por n8n, así que funciona en n8n Cloud y en
   un n8n self-hosted. Solo el dueño y los administradores de la instancia pueden instalarlo.
4. **Importa el workflow.** Abre esta dirección en el navegador, selecciona todo el texto y
   cópialo:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-with-zapclaw-node.json
   ```

   Luego abre un workflow vacío en n8n, haz clic en el canvas y pega con Ctrl+V (Cmd+V en
   una Mac). Si n8n pregunta si esto viene de una herramienta de IA, elige **Skip**. El
   archivo descargado también sirve: en el menú del workflow (los tres puntos en el
   encabezado del canvas), elige **Import JSON**. En las versiones de n8n anteriores a la
   3.0, ese menú tiene una opción para importar desde un archivo y otra para importar
   directamente desde la dirección.
5. **Dale a ZapClaw la dirección del workflow.** Abre **WhatsApp message received** y
   copia la **Production URL**. En ZapClaw, abre **Webhook**, haz clic en **Conectar mi
   sistema**, pega la URL y guarda. Ahí aparece tu clave de firma.

   Si la cuenta ya envía a Chatwoot o a un sistema tuyo, ese botón no aparece: en la
   pestaña **Tu sistema**, pega la URL en **Dirección (URL)** y guarda. Una dirección que ya
   estuviera ahí deja de recibir. La clave de firma queda entonces en **Seguridad e
   identificadores**, y el botón de prueba del paso 7 es **Enviar prueba**.
6. **Agrega las credenciales.** La clave de firma va en **WhatsApp message received** y la
   clave de API, en **Reply through ZapClaw**. n8n no publica el workflow sin ellas.
7. **Publica el workflow** con el botón **Publish** (las versiones anteriores de n8n lo
   llaman **Activate**) y haz clic en **Enviar evento de prueba** en ZapClaw. La pestaña
   **Executions** de n8n muestra una ejecución que se detiene en el Filter: el evento de
   prueba no es un mensaje, así que no se envía nada.
8. **Pruébalo.** Desde un celular cuyo número no esté conectado a ZapClaw, envía un mensaje
   de WhatsApp a tu número. El workflow responde con el mismo texto.

Después, reemplaza el **Text** de **Reply through ZapClaw** con tu propia lógica: un nodo
AI Agent, una consulta a tu CRM o una respuesta fija. El nodo también envía multimedia y
plantillas, y su disparador se activa además con estados de entrega y eventos de la
cuenta: [su README][repo-node] (en inglés) tiene todos los campos.

## El asistente de IA que se hace a un lado

[![El workflow en el canvas de n8n, desde el evento de WhatsApp hasta la respuesta o el paso a una persona](images/ai-assistant-with-team-handover.png)](images/ai-assistant-with-team-handover.png)

Para un negocio que conversa con sus clientes en la app de WhatsApp Business y quiere ayuda
con las preguntas más comunes. La IA responde a partir de un texto que escribes sobre el
negocio, y tu equipo ve todas las respuestas en la app.

| Qué pasa en la conversación | Qué hace el workflow |
|---|---|
| El cliente pregunta algo que tu texto responde | Responde, en el idioma del cliente |
| Tu texto no tiene la respuesta, o el cliente pide una persona, se queja o quiere un reembolso, un descuento, un cambio o una cancelación | Avisa que una persona va a responder y se calla en esa conversación |
| El cliente envía una foto, un audio, un archivo, una ubicación o un pedido | Lo mismo |
| El modelo falla o no devuelve nada | Lo mismo |
| Tu equipo responde desde el celular o desde WhatsApp Web | Se calla en esa conversación. Una respuesta que la IA todavía estaba escribiendo no se envía |
| El cliente envía una reacción, un sticker o toca un botón | Nada |

El silencio dura 12 horas y vuelve a empezar con cada respuesta de tu equipo. La cantidad
de horas está en `pause_hours`, en **Your settings**.

Tu n8n necesita una dirección `https://` pública, como se explica arriba. Sigue los mismos
pasos, con este archivo en el paso 4:

```
https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/ai-assistant-with-team-handover.json
```

Qué cambia:

- **Paso 5.** La dirección está en **WhatsApp events**. En ZapClaw, antes de guardar, haz
  clic en la fila que empieza con **Eventos** y marca también **Mensajes enviados desde la
  app WhatsApp Business**: así el workflow sabe que tu equipo respondió. Si el webhook ya
  existía, está en **Eventos avanzados**, como **Enviados desde el celular**.
- **Paso 6.** La clave de firma va en **WhatsApp events**, la clave de API, en **Say that
  a person will reply** y en **Send the answer**, y tu clave de Anthropic, en **Claude**.
  En lugar de Claude sirve cualquier otro modelo de chat de n8n.
- **Antes del paso 7.** Reemplaza el texto de ejemplo en **Your settings** y pon ahí en
  `timezone` la zona horaria de tu negocio, un nombre como `America/Mexico_City`: la IA
  toma de ahí el día y la hora actuales, y un valor vacío o no válido usa la zona horaria
  del propio n8n. Si quieres otras palabras, cambia también el aviso que recibe el
  cliente.
- **Pasos 7 y 8.** La ejecución del evento de prueba termina en **Customer or team?**,
  porque este workflow no tiene Filter, y la respuesta a tu mensaje sale de tu texto sobre
  el negocio.
- **En la app.** Desactiva los mensajes de bienvenida y de ausencia de WhatsApp Business:
  el workflow puede tomar uno de ellos por una respuesta de tu equipo.

Ten en cuenta:

- Es para tus clientes, con respuestas solo sobre tu negocio. No es un asistente de uso
  general.
- ZapClaw envía los eventos de todos los números de la cuenta a la misma dirección, así
  que la IA responde en todos. Para limitarla a un solo número, pon un Filter después de
  **Read the event** en el que `{{ $json.our_number }}` sea igual a ese número escrito
  como lo envía ZapClaw, con los espacios, por ejemplo `+1 555 555-0100`. Copia el valor
  de la salida de **Read the event** en una ejecución.
- Algunas respuestas no la callan: las que se envían desde WhatsApp para Windows, que Meta
  no notifica, y las que se envían desde el panel de ZapClaw o desde un Chatwoot conectado
  a ZapClaw. Estas últimas llegan como otro evento (`message.sent`), que este workflow no
  lee. Si tu equipo responde desde Chatwoot, la IA sigue respondiendo al mismo tiempo que
  tu equipo.
- No lee lo que tu equipo y el cliente dijeron durante el silencio. Después de un silencio
  de una hora o más (12 por defecto), vuelve a responder solo con tu texto sobre el
  negocio, sin saber nada de la conversación anterior.
- Mientras una conversación sigue activa, la IA recuerda los últimos intercambios que tuvo
  en ella. Se guardan en la memoria de n8n, que olvida una conversación una hora después
  del último mensaje que la IA leyó en ella y lo olvida todo al reiniciarse. El modo de
  cola (queue mode) necesita otro nodo de memoria, como Postgres Chat Memory o Redis Chat
  Memory.
- Cuando el modelo falla, el cliente recibe igual el aviso de que una persona va a
  responder. Antes de la primera prueba, comprueba que tu cuenta en el proveedor tiene
  crédito. Cuando el proveedor solo está inestable, primero n8n lo intenta de nuevo varias
  veces, así que el aviso puede tardar cerca de un minuto y medio en salir. Si la falla no
  se resuelve sola, consulta [Problemas frecuentes](#problemas-frecuentes).
- Un mensaje que llega a n8n más de 15 minutos después de que el cliente lo envió queda sin
  respuesta: horas después, la respuesta puede estar equivocada. Ocurre cuando tu n8n estuvo
  caído o cuando ZapClaw retuvo los mensajes porque la prueba o el crédito se había
  terminado. El límite está en `answer_within_minutes`, en **Your settings**.
- No hay un límite de respuestas por conversación. Si del otro lado también hay un sistema
  automático, u otro número tuyo conectado a ZapClaw, los dos se siguen respondiendo.
- Cada mensaje recibido y cada respuesta de tu equipo desde el celular es una ejecución en
  n8n.
- Dos mensajes seguidos reciben dos respuestas. Si uno de ellos pasa a una persona mientras la IA todavía escribe la respuesta del otro, solo se envía el aviso.
- El texto de cada mensaje que la IA responde se envía al proveedor del modelo, con tu
  propia cuenta en ese proveedor.

## Sin nodo de la comunidad

**Este workflow no verifica quién llama.** Su dirección termina igual en todo n8n
(`/webhook/zapclaw-whatsapp`), así que quien encuentre tu n8n puede enviarle un mensaje
inventado, y la respuesta sale desde tu número, con tu clave de API y a cuenta de tu plan,
a un teléfono que esa persona elija y que te haya escrito en las últimas 24 horas. Úsalo
para probar. Con clientes reales, usa el primer workflow, cuyo disparador rechaza las
solicitudes que ZapClaw no firmó. Si te quedas con este, cambia el **Path** del nodo
**ZapClaw webhook** por un valor largo y aleatorio, publica el workflow (guardar el Path
no basta: la dirección anterior sigue respondiendo hasta que publiques de nuevo) y agrega
la verificación descrita en [Verifica la firma](#verifica-la-firma).

El tercer workflow no tiene nada que instalar. Aquí tu n8n también necesita una dirección
`https://` pública. Conecta tu número y crea una clave de API, como en los pasos 1 y 2 de
arriba, y después:

1. **Importa el workflow**, de la misma manera, desde:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-whatsapp-messages.json
   ```

2. **Agrega tu clave.** Abre **Reply through ZapClaw** y asígnale la credencial Header Auth
   que se describe [más abajo](#la-credencial-header-auth).
3. **Publica el workflow** con el botón **Publish**. Abre **ZapClaw webhook** y copia su
   **Production URL**, que termina en `/webhook/zapclaw-whatsapp` (o en el Path que
   elegiste).
4. **Dale a ZapClaw la dirección del workflow.** En ZapClaw, abre **Webhook**, haz clic en
   **Conectar mi sistema**, pega la URL, guarda y haz clic en **Enviar evento de prueba** (si
   ya hay un sistema tuyo ahí, hazlo como en el paso 5 de arriba). La ejecución se detiene en
   el Filter, como debe ser.

En n8n Cloud, cada evento que ZapClaw envía a este workflow es una ejecución, incluidos
los estados de entrega. Para dejar de recibir los estados, abre **Webhook** en ZapClaw,
luego **Eventos avanzados**, y desmarca **Estado de entrega** (al configurar el primer
webhook, haz clic en la fila que empieza con **Eventos** y desmarca **Actualizaciones de
estado**).

### ZapClaw webhook (Webhook)

- Recibe `POST` en la ruta `zapclaw-whatsapp`, así que la URL de producción es
  `https://<tu n8n>/webhook/zapclaw-whatsapp`.
- Responde en cuanto llega la solicitud, así que ZapClaw registra la entrega antes de que
  corra el resto del workflow. ZapClaw espera un `2xx` hasta 10 segundos y hace hasta 3
  intentos en total (de inmediato, luego 30 y 120 segundos después de una falla). Deja
  **Respond** como está. Si lo cambias para que espere al último nodo, n8n responde con
  error a cada evento que se detiene en **Incoming text only** (estados de entrega, fotos
  y notas de voz, el evento de prueba del panel, que entonces aparece como fallido).
  ZapClaw reintenta cada entrega que falla, y varias fallas seguidas pausan tu dirección.
- Lleva un `webhookId` fijo, así que la ruta es la misma sin importar cómo importes el
  archivo. Si otro workflow de tu n8n ya escucha en `zapclaw-whatsapp`, cambia la ruta en
  uno de los dos.

### Incoming text only (Filter)

Dos condiciones, las dos obligatorias:

- `{{ $json.body.event }}` igual a `message.received`
- `{{ $json.body.data.type }}` igual a `text`

Todo lo demás se detiene aquí: el `webhook.test` del panel, los estados de entrega
(`message.status`), los mensajes que tu equipo envía desde la app (`message.echo`, cuando
te suscribes a ese evento), los eventos de la cuenta y los mensajes multimedia. La
respuesta que envía el workflow nunca vuelve como `message.received`, así que no puede
responderse a sí mismo en un bucle. Dos números tuyos conectados a ZapClaw sí pueden entrar
en un bucle: uno le responde al otro.

### Reply through ZapClaw (HTTP Request)

`POST https://api.zapclaw.app/api/v1/send/text`, con **Authentication** en
**Generic Credential Type** y **Generic Auth Type** en **Header Auth**. El cuerpo JSON
tiene tres campos:

| Campo | Expresión | Qué es |
|---|---|---|
| `from` | `{{ $json.body.account.display_phone_number \|\| $json.body.account.phone_number_id }}` | Tu número que recibió el mensaje. La API acepta el número visible tal como llega, con su formato, o el Phone Number ID. |
| `to` | `{{ $json.body.data.from \|\| $json.body.data.user_id }}` | El cliente: el teléfono, o el BSUID de un contacto que solo muestra su nombre de usuario. |
| `text` | `{{ $json.body.data.text.body }}` | Lo que se envía. El ejemplo devuelve lo que recibió. |

Reemplaza `text` con tu propia lógica: un nodo AI Agent, una consulta a tu CRM o una
respuesta fija. Cuando el mensaje se envía, la API responde `201`.

### La credencial Header Auth

1. En **Reply through ZapClaw**, abre el campo de credencial bajo **Header Auth** y crea
   una credencial nueva.
2. **Name**: `X-API-Key`
3. **Value**: tu clave de API de ZapClaw, que empieza con `zc_live_`.
4. Guárdala con un nombre que reconozcas, como `ZapClaw API key`, y revisa que el nodo la
   use.

El archivo del workflow no trae ninguna credencial, así que tu clave nunca viaja con el
JSON. Mantenlo así cuando compartas un workflow: una exportación de n8n incluye los nombres
y los ID de las credenciales que usa ([n8n][n8n-export], en inglés).

## Qué llega a n8n

ZapClaw envía un JSON por evento. El nodo Webhook entrega la solicitud como `headers`,
`params`, `query` y `body`, así que todos los campos quedan dentro de `body`. El disparador
de ZapClaw pone los mismos campos en la raíz del ítem: quita `body.` de las rutas de abajo.
El JSON de un texto recibido se ve así:

```json
{
  "event": "message.received",
  "sequence": 1042,
  "timestamp": "2026-10-15T14:00:00.000Z",
  "data": {
    "from": "15555550123",
    "user_id": "US.1A2B3C4D5E6F7G8H9I0J",
    "contact_name": "Ana López",
    "contact_username": null,
    "message_id": "wamid.HBgL...",
    "type": "text",
    "timestamp": "1792072800",
    "text": { "body": "Hola" }
  },
  "account": {
    "phone_number_id": "100000000000001",
    "display_name": "Mi Negocio",
    "display_phone_number": "+1 555 555-0100"
  }
}
```

| Ruta en n8n | Qué contiene |
|---|---|
| `body.event` | El evento: `message.received`, `message.status`, `message.echo`, `account.<field>` o `webhook.test`. |
| `body.data.type` | El tipo de mensaje: `text`, `image`, `audio`, `video`, `document`, `sticker` y otros. |
| `body.data.text.body` | El texto, presente solo cuando `type` es `text`. |
| `body.data.from` | El teléfono del cliente, en dígitos E.164. Puede llegar `null` la primera vez que te escribe un contacto que usa nombre de usuario en WhatsApp. |
| `body.data.user_id` | El BSUID del cliente (Business-Scoped User ID), con el formato `CC.alfanumérico`. Siempre presente y estable para tu negocio: guárdalo como la clave del contacto. |
| `body.account.display_phone_number` | Tu número que recibió el mensaje. |
| `body.account.phone_number_id` | El ID de Meta para ese número. Con varios números conectados, úsalo para distinguirlos. |

También son útiles: `body.data.contact_name` (el nombre del perfil, que puede llegar
`null`), `body.data.message_id` y, en los mensajes multimedia, una `media_url` que descargas
con tu clave de API. Usa el ID junto con el tipo para descartar una entrega repetida: Meta
puede enviar un mensaje que no pudo leer como `unsupported` y, segundos después, el mismo ID
con el contenido. Un reenvío que inicias desde el panel trae el encabezado
`X-ZapClaw-Redelivery`. Todos los eventos y campos: [referencia del webhook][docs-webhook]
(en inglés).

### Verifica la firma

Cada solicitud trae `X-ZapClaw-Signature: sha256=<hex>`, un HMAC-SHA256 del cuerpo sin
procesar de la solicitud, calculado con la clave de firma de tu webhook (en ZapClaw,
**Webhook**). El disparador de ZapClaw la verifica y rechaza una firma incorrecta con
`401`. El workflow con el nodo Webhook no la verifica. Para agregar la verificación con
nodos del propio n8n: en **ZapClaw webhook**, agrega la opción **Raw Body**; después de
ese nodo, pon un nodo **Crypto** con **Action** `Hmac`, **Binary File** activado, **Binary
Property Name** `data`, **Type** `SHA256`, **Property Name** `computed_hmac` y
**Encoding** `HEX`, con una credencial Crypto cuyo **Hmac Secret** sea tu clave de firma;
por último, en el Filter, agrega la condición de que
`{{ 'sha256=' + $json.computed_hmac }}` sea igual a
`{{ $json.headers['x-zapclaw-signature'] ?? '' }}`. Así, una solicitud que ZapClaw no haya
firmado se detiene en el Filter. En tu propio código, el HMAC necesita el cuerpo sin
procesar y una comparación en tiempo constante. Ejemplos de código:
[verificación de la firma][docs-signature] (en inglés).

## Fuera de la ventana de 24 horas: plantillas

Cada vez que un cliente te escribe, Meta abre una ventana de atención de 24 horas, y
mientras está abierta puedes enviar texto libre ([Meta][meta-window], en inglés). Estos
workflows responden en segundos, así que siempre están dentro de la ventana. Para escribir
primero, o más de 24 horas después del último mensaje del cliente, Meta solo acepta una
plantilla aprobada. La API acepta (`201`) el texto libre o la multimedia enviados fuera de
la ventana, y el rechazo llega después, en un evento `message.status` con `data.status`
igual a `failed` y `data.error_code` igual a `WINDOW_CLOSED` (el código de Meta, `131047`,
viene en `data.errors[0].code`). A veces el propio envío responde `422` con
`code: WINDOW_CLOSED`. Con el nodo de ZapClaw, usa **Send Template**. Por HTTP, llama a
`POST /api/v1/send/template`:

```json
{
  "from": "15555550100",
  "to": "15555550123",
  "templateName": "order_update",
  "language": "es",
  "components": [
    { "type": "body", "parameters": [ { "type": "text", "text": "#4821" } ] }
  ]
}
```

En n8n, eso es un segundo nodo HTTP Request con la misma credencial Header Auth, la URL
`https://api.zapclaw.app/api/v1/send/template` y **Specify Body** en **Using JSON**.
Envía siempre `language` con el código de idioma de tu plantilla: sin él, la API usa
`pt_BR`. Creas las plantillas en ZapClaw, en **Plantillas**, y Meta las aprueba.
[Referencia de plantillas][docs-template] (en inglés).

## Make y Zapier

El patrón funciona en cualquier herramienta con un disparador de webhook y un paso HTTP:
ZapClaw envía a la URL de la herramienta, un filtro deja pasar `event` igual a
`message.received` y `data.type` igual a `text`, y un paso HTTP llama a la API de envío
con el encabezado `X-API-Key`. Ninguna de las dos envuelve el payload en `body`, así que
mapea `data.text.body`, `data.from` (o `data.user_id`) y `account.display_phone_number`
directo desde el disparador. Cuando el disparador espere una muestra, envía un mensaje de
WhatsApp real a tu número: el evento de prueba del panel no trae los campos de un mensaje,
así que no sirve como muestra.

**Make** ([Custom webhook][make-webhooks], [HTTP][make-http], [API key][make-apikey],
[filtros][make-filter], en inglés):

1. **Webhooks > Custom webhook**: haz clic en **Add**, ponle un nombre y pega su URL en la
   página **Webhook** de ZapClaw.
2. **HTTP > Make a request**: URL `https://api.zapclaw.app/api/v1/send/text`, método
   `POST`, **Authentication type** `API key` con un keychain cuyo **API key placement** es
   el encabezado y cuyo **API key parameter name** es `X-API-Key`, **Body content type**
   `application/json` y los campos `from`, `to` y `text`. Si el keychain muestra
   **Restrict requests to service URLs**, déjalo activado y pon `https://api.zapclaw.app`
   en **Allowed service origins**.
3. En la conexión entre los dos módulos, configura el filtro sobre `event` y `data.type`.

**Zapier** ([Catch Hook][zapier-catch], [acciones de webhook][zapier-send],
[Filter][zapier-filter], en inglés):

1. Disparador **Webhooks by Zapier**, evento **Catch Hook**. Pega su URL en ZapClaw y
   prueba el disparador cuando llegue tu mensaje de muestra.
2. Un paso **Filter** sobre `event` y el tipo de mensaje.
3. Acción **Webhooks by Zapier**, evento **POST**: la URL de envío, **Payload Type**
   `json`, los campos de **Data** `from`, `to` y `text`, y el encabezado `X-API-Key` con tu
   clave.

Según las páginas de ayuda de Zapier, Webhooks by Zapier y Filter solo están en sus planes
de pago. Para verificar la firma ahí, el disparador **Catch Raw Hook** conserva el cuerpo
sin procesar y los encabezados. Una clave escrita en un paso de webhook queda guardada en
texto plano en el Zap, y quien puede abrir el Zap puede leerla. Zapier ahora pide no poner
claves en esos pasos y enviar la solicitud con **API by Zapier** (en beta, planes de
pago), donde la clave queda en una conexión del tipo **Static Headers (API key)**. Su
acción **API Request** recibe el cuerpo como un JSON que escribes tú, y Zapier pide
asegurarte de que siga siendo válido cuando le insertas el texto de un cliente. Los
detalles de Make y Zapier se revisaron en su documentación el 1 de enero de 2027.

## Problemas frecuentes

- **ZapClaw muestra un 404 de n8n.** El workflow no está publicado, o la URL en ZapClaw es
  la **Test URL**, que n8n solo escucha mientras el editor espera un evento de prueba.
  Publica el workflow y usa la **Production URL**.
- **ZapClaw muestra un 401 de n8n.** El disparador de ZapClaw rechazó la firma: la clave de
  su credencial no es la que ZapClaw muestra ahora, en **Webhook**, **Seguridad e
  identificadores**. Cópiala de nuevo.
- **La Production URL empieza con `http://localhost`.** Un n8n self-hosted la arma con su
  propia dirección, a menos que `N8N_WEBHOOK_URL` (`WEBHOOK_URL` antes de n8n 2.35.0)
  tenga tu dirección HTTPS pública ([n8n][n8n-webhook-url], en inglés).
- **La respuesta falla con 401.** La clave de API es incorrecta, está incompleta o fue
  revocada. En la credencial Header Auth, el **Name** también tiene que ser exactamente
  `X-API-Key`.
- **La respuesta se acepta con `201`, pero no llega.** Meta aceptó el envío y lo rechazó
  después. El motivo llega en un evento `message.status` con `data.status` igual a
  `failed`: lee `data.error_code` y `data.error_action`. `WINDOW_CLOSED` quiere decir que
  la ventana de 24 horas se cerró: envía una plantilla. Cuando faltan esos dos campos,
  `data.errors` trae el código de la propia Meta. Para recibir el evento con el disparador
  de ZapClaw, agrega **Message Status** en **Events**.
- **La respuesta falla con `422` y `code: WINDOW_CLOSED`.** Es el caso menos común, en el
  que el propio envío avisa al instante que la ventana está cerrada. Envía una plantilla.
- **La respuesta falla con 402.** Lee el `code` de la respuesta. `message_quota_exceeded`:
  se agotaron los 2,000 mensajes de la prueba gratis. Hasta que te suscribas, el envío se
  pausa y los mensajes nuevos esperan en una cola en lugar de llegar a tu webhook, así que
  también dejan de llegar a n8n. `credit_balance_depleted`: en un plan de pago se
  superaron los mensajes incluidos y el saldo prepago está agotado. Hasta que agregues
  crédito en el panel o empiece el siguiente ciclo, el envío se pausa y los mensajes
  nuevos esperan en la cola de la misma forma. [Planes][pricing].
- **La IA no responde.** La conversación está en pausa: para terminar la pausa, borra la fila
  de la conversación en la tabla `whatsapp_ai_pauses` (en tu proyecto de n8n, en **Data
  tables**). O el reloj del servidor de tu n8n está adelantado más de 15 minutos, y todos los
  mensajes parecen antiguos.
- **La IA sigue respondiendo después de que tu equipo respondió.** El evento **Mensajes
  enviados desde la app WhatsApp Business** está desactivado en ZapClaw, o la respuesta
  salió de WhatsApp para Windows, que Meta no notifica, o se envió desde el panel de
  ZapClaw o desde Chatwoot, y este workflow no lee esos envíos.
- **Todos los clientes reciben el aviso de que una persona va a responder.** El modelo
  está fallando: clave incorrecta, cuenta sin crédito en el proveedor o modelo retirado.
  La ejecución termina en error: ábrela y mira en el nodo **Claude** el mensaje del
  proveedor. Para probar de nuevo en la misma conversación, termina su pausa como se explica
  arriba. El aviso no se envía dos veces a la misma conversación en menos de 10 minutos.
- **Un mensaje ejecuta el workflow dos veces.** n8n tardó más de 10 segundos en
  responder, o no respondió `2xx`, y ZapClaw lo intentó de nuevo. El disparador de ZapClaw
  siempre responde de inmediato. Deja que el nodo Webhook haga lo mismo, o descarta las
  repeticiones por ID y tipo.

## Ejecuta la prueba

```sh
node --test
```

Node.js 22 o más reciente, sin dependencias. La prueba lee los tres workflows y revisa sus
nodos, conexiones, direcciones del webhook, condiciones y campos, las reglas que reconocen
una conversación y un mensaje repetido, y que ningún archivo traiga una credencial.

## Para ir más allá

- [WhatsApp en n8n][guide]: la guía, con los requisitos y los planes.
- [n8n-nodes-zapclaw][repo-node] (en inglés): todas las operaciones, credenciales y errores
  del nodo.
- [La API oficial de WhatsApp con ZapClaw][official], y las referencias de la
  [API de envío][docs-api] y del [webhook][docs-webhook] (en inglés).
- Otras herramientas: [Make][make-guide], [Typebot][typebot-guide], [Dify][dify-guide] y
  [Flowise][flowise-guide].
- Si vienes de otra API de WhatsApp: [Evolution API][migrate-evolution],
  [Z-API][migrate-zapi], [WAHA][migrate-waha] y [no oficial vs oficial][unofficial].
  Comparaciones: [ZapClaw vs Evolution API][vs-evolution], [ZapClaw vs Z-API][vs-zapi].
- Más de ZapClaw en GitHub: [whatsapp-api-examples][repo-examples],
  [migrate-to-whatsapp-official-api][repo-migrate], [chatwoot-zapclaw][repo-chatwoot].
- [Acerca de ZapClaw][about].

## Seguridad

Los issues de este repositorio son públicos. Nunca pegues en ellos una clave de API, una
clave de firma de webhook ni el teléfono de un cliente. Si una clave se filtró, revócala en
ZapClaw en **Claves de API** y crea otra. Para reportar una vulnerabilidad, escribe a
[contato@zapclaw.app](mailto:contato@zapclaw.app) con lo que encontraste y cómo
reproducirlo.

## Licencia

MIT. Consulta [LICENSE](LICENSE).

Este repositorio lo mantiene ZapClaw y no está afiliado a n8n, Make, Zapier ni Meta, ni
cuenta con su respaldo. WhatsApp es una marca registrada de Meta Platforms, Inc.

[home]: https://zapclaw.app/es/?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[register]: https://app.zapclaw.app/register?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[guide]: https://zapclaw.app/es/n8n-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[official]: https://zapclaw.app/es/whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[pricing]: https://zapclaw.app/es/pricing.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[req]: https://zapclaw.app/es/coexistence-requirements.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[docs-api]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#api
[docs-webhook]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#webhook
[docs-signature]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#webhook-signature
[docs-template]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#send-template
[make-guide]: https://zapclaw.app/es/make-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[typebot-guide]: https://zapclaw.app/es/typebot-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[dify-guide]: https://zapclaw.app/es/dify-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[flowise-guide]: https://zapclaw.app/es/flowise-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-evolution]: https://zapclaw.app/es/migrate-evolution-api-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-zapi]: https://zapclaw.app/es/migrate-z-api-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-waha]: https://zapclaw.app/es/migrate-waha-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[unofficial]: https://zapclaw.app/es/unofficial-vs-official-whatsapp-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[vs-evolution]: https://zapclaw.app/es/zapclaw-vs-evolution-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[vs-zapi]: https://zapclaw.app/es/zapclaw-vs-z-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[about]: https://zapclaw.app/es/about.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[repo-node]: https://github.com/zapclaw/n8n-nodes-zapclaw
[repo-examples]: https://github.com/zapclaw/whatsapp-api-examples/blob/main/README.es.md
[repo-migrate]: https://github.com/zapclaw/migrate-to-whatsapp-official-api/blob/main/README.es.md
[repo-chatwoot]: https://github.com/zapclaw/chatwoot-zapclaw
[meta-window]: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages
[n8n-verified]: https://docs.n8n.io/integrations/community-nodes/installation-and-management/install-verified-community-nodes
[n8n-export]: https://docs.n8n.io/workflows/export-import/
[n8n-webhook-url]: https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/
[make-webhooks]: https://apps.make.com/gateway
[make-http]: https://apps.make.com/http
[make-apikey]: https://apps.make.com/api-key-authentication-type
[make-filter]: https://help.make.com/filtering
[zapier-catch]: https://help.zapier.com/hc/en-us/articles/8496288690317-Trigger-Zaps-from-webhooks
[zapier-send]: https://help.zapier.com/hc/en-us/articles/8496326446989-Send-webhooks-in-Zaps
[zapier-filter]: https://help.zapier.com/hc/en-us/articles/8496276332557-Add-conditions-to-Zap-workflows-with-filters
