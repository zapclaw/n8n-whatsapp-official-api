# WhatsApp en n8n por la Cloud API oficial: un workflow listo

Un workflow listo de n8n que recibe mensajes de WhatsApp en un nodo **Webhook** y responde
con un **HTTP Request**, por la Cloud API de WhatsApp de Meta, a través de [ZapClaw][home].
El número sigue funcionando en la app de WhatsApp Business de tu celular, gracias a la
Coexistencia de WhatsApp. No hay nodo de la comunidad que instalar ni app propia en Meta
que crear.

**[Empieza gratis][register]** · [Guía de n8n][guide] · [Referencia del webhook][docs-webhook] (en inglés) · [Precios][pricing] · [English](README.md) · [Português](README.pt-BR.md)

## Qué hay en este repositorio

| Ruta | Qué es |
|---|---|
| [`workflows/answer-whatsapp-messages.json`](workflows/answer-whatsapp-messages.json) | El workflow, con tres nodos, listo para importar. El mismo JSON del flujo de la [guía de n8n][guide]. |
| [`workflows/README.md`](workflows/README.md) | Las formas de importarlo y notas sobre el archivo (en inglés). |
| [`test/workflow.test.mjs`](test/workflow.test.mjs) | Revisa los nodos, sus conexiones y el endpoint, con `node --test`. |

Una revisión anterior de este workflow, igual a esta salvo por la alternativa
`phone_number_id` del campo `from`, se importó y se ejecutó en n8n 2.43.6, self-hosted, el
15 de octubre de 2026, con la llamada de envío apuntada a una simulación local de la API de
ZapClaw.

## Cómo funciona

```
WhatsApp del cliente → Cloud API de Meta → ZapClaw → nodo Webhook de n8n
nodo HTTP Request de n8n → API de envío de ZapClaw → Cloud API de Meta → WhatsApp del cliente
```

1. Un cliente le escribe a tu número. Meta entrega el mensaje a ZapClaw, y ZapClaw lo envía
   a la URL del Webhook de n8n como un evento `message.received`, firmado con
   `X-ZapClaw-Signature`.
2. El nodo Filter deja pasar los mensajes de texto recibidos y descarta todo lo demás.
3. El nodo HTTP Request llama a `POST https://api.zapclaw.app/api/v1/send/text` con tu
   clave de API en el encabezado `X-API-Key`, y la respuesta sale del mismo número.

## Por qué la API oficial

- **Ninguna librería no oficial detrás de tu workflow.** Las integraciones que imitan
  WhatsApp Web van en contra de los términos de WhatsApp y ponen el número en riesgo.
  ZapClaw usa la Cloud API de Meta, y las políticas de Meta se aplican como a cualquier
  empresa que la usa.
- **La app sigue en el celular.** Con la Coexistencia, tu equipo sigue respondiendo en la
  app de WhatsApp Business mientras n8n trabaja con el mismo número.
- **HTTP simple en los dos lados.** Un nodo Webhook para recibir y un nodo HTTP Request
  para enviar. Migrar un flujo desde otra API de WhatsApp es cambiar la URL, la clave y
  algunos nombres de campo.

## Configúralo

Para conectar un número, necesitas la app de WhatsApp Business en él y algunas cosas más:
[la lista completa][req].

1. **Conecta tu número.** [Regístrate en ZapClaw][register] y conecta el número con el
   Embedded Signup de Meta. La prueba gratis cubre 2,000 mensajes, enviados y recibidos,
   una sola vez, sin tarjeta y sin plazo.
2. **Crea una clave de API.** En ZapClaw, abre **Claves de API**, crea una clave y cópiala
   en ese momento: no se vuelve a mostrar.
3. **Importa el workflow.** En n8n, abre el menú del workflow (los tres puntos en el
   encabezado del canvas), elige **Import from URL** y pega:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-whatsapp-messages.json
   ```

   **Import from File** con el archivo descargado también funciona, igual que pegar el
   JSON en un canvas vacío con Ctrl+V (Cmd+V en una Mac).
4. **Agrega tu clave.** Abre **Reply through ZapClaw** y asígnale la credencial Header
   Auth que se describe [más abajo](#la-credencial-header-auth).
5. **Publica el workflow** (las versiones anteriores de n8n lo llaman **Activate**). Abre
   **ZapClaw webhook** y copia su **Production URL**, que termina en
   `/webhook/zapclaw-whatsapp`.
6. **Apunta ZapClaw hacia ella.** En ZapClaw, abre **Webhook**, pega la URL, guarda y haz
   clic en **Enviar evento de prueba**. La pestaña **Executions** de n8n muestra una
   ejecución que se detiene en el Filter: el evento de prueba no es un mensaje, así que no
   se envía nada.
7. **Pruébalo.** Desde otro celular, envía un mensaje de WhatsApp a tu número. El workflow
   responde con el mismo texto.

ZapClaw solo entrega en una dirección `https://` pública y rechaza `localhost` y las redes
privadas. n8n Cloud ya te da una. Un n8n self-hosted necesita una delante, como tu propio
dominio detrás de un proxy inverso.

## Los nodos

### ZapClaw webhook (Webhook)

- Recibe `POST` en la ruta `zapclaw-whatsapp`, así que la URL de producción es
  `https://<tu n8n>/webhook/zapclaw-whatsapp`.
- Responde en cuanto llega la solicitud, así que ZapClaw registra la entrega antes de que
  corra el resto del workflow. ZapClaw espera hasta 10 segundos por un `2xx` y hace hasta
  3 intentos en total (de inmediato, luego 30 y 120 segundos después de una falla). Si
  cambias **Respond** para que espere al último nodo, mantén el workflow por debajo de 10
  segundos, o un reintento lo ejecuta otra vez.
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
responderse a sí mismo en un bucle.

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
respuesta fija. Un mensaje enviado responde `201`.

## La credencial Header Auth

1. En **Reply through ZapClaw**, abre el campo de credencial bajo **Header Auth** y crea
   una credencial nueva.
2. **Name**: `X-API-Key`
3. **Value**: tu clave de API de ZapClaw, que empieza con `zc_live_`.
4. Guárdala con un nombre que reconozcas, como `ZapClaw API key`, y revisa que el nodo la
   use.

El archivo del workflow no trae ninguna credencial, así que tu clave nunca viaja con el
JSON. Mantenlo así cuando compartas un workflow: una exportación de n8n incluye los nombres
y los ID de las credenciales que usa ([n8n][n8n-export], en inglés).

## Qué llega al nodo Webhook

n8n entrega la solicitud como `headers`, `params`, `query` y `body`, así que todos los
campos del evento de ZapClaw quedan dentro de `body`. El `body` de un texto recibido se ve
así:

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
`null`), `body.data.message_id` (para descartar una entrega repetida; un reenvío que
inicias desde el panel trae el encabezado `X-ZapClaw-Redelivery`) y, en los mensajes
multimedia, una `media_url` que descargas con tu clave de API. Todos los eventos y campos:
[referencia del webhook][docs-webhook] (en inglés).

### Verifica la firma

Cada solicitud trae `X-ZapClaw-Signature: sha256=<hex>`, un HMAC-SHA256 del cuerpo sin
procesar de la solicitud, calculado con la clave de firma de tu webhook (en ZapClaw,
**Webhook**). El workflow de ejemplo no la verifica. Antes de actuar sobre mensajes en
producción, verifícala: el HMAC necesita el cuerpo sin procesar (la opción **Raw Body**
del nodo Webhook) y una comparación en tiempo constante. Ejemplos de código:
[verificación de la firma][docs-signature] (en inglés).

## Fuera de la ventana de 24 horas: plantillas

Cada vez que un cliente te escribe, Meta abre una ventana de atención de 24 horas, y
mientras está abierta puedes enviar texto libre ([Meta][meta-window], en inglés). Este
workflow responde en segundos, así que siempre está dentro de la ventana. Para escribir
primero, o más de 24 horas después del último mensaje del cliente, Meta solo acepta una
plantilla aprobada. Llama a `POST /api/v1/send/template` en su lugar; el texto libre fuera
de la ventana responde `422` con `meta_code: 131047`.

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
WhatsApp real a tu número: el evento de prueba del panel no tiene campos de mensaje de los
que aprender.

**Make** ([Custom webhook][make-webhooks], [HTTP][make-http], [API key][make-apikey],
[filtros][make-filter], en inglés):

1. **Webhooks > Custom webhook**: haz clic en **Add**, ponle un nombre y pega su URL en la
   página **Webhook** de ZapClaw.
2. **HTTP > Make a request**: URL `https://api.zapclaw.app/api/v1/send/text`, método
   `POST`, **Authentication type** `API key` con un keychain cuyo **API key placement** es
   el encabezado y cuyo **API key parameter name** es `X-API-Key`, **Body content type**
   `application/json` y los campos `from`, `to` y `text`.
3. En la conexión entre los dos módulos, configura el filtro sobre `event` y `data.type`.

**Zapier** ([Catch Hook][zapier-catch], [acciones de webhook][zapier-send],
[Filter][zapier-filter], en inglés):

1. Disparador **Webhooks by Zapier**, evento **Catch Hook**. Pega su URL en ZapClaw y
   prueba el disparador cuando llegue tu mensaje de muestra.
2. Un paso **Filter** sobre `event` y el tipo de mensaje.
3. Acción **Webhooks by Zapier**, evento **POST**: la URL de envío, **Payload Type**
   `json`, los campos de **Data** `from`, `to` y `text`, y el encabezado `X-API-Key` con tu
   clave.

Las páginas de ayuda de Zapier incluyen Webhooks by Zapier y Filter solo en sus planes de
pago. Para verificar la firma ahí, el disparador **Catch Raw Hook** conserva el cuerpo sin
procesar y los encabezados. Los detalles de Make y Zapier se revisaron en su documentación
el 15 de octubre de 2026.

## Problemas frecuentes

- **ZapClaw muestra un 404 de n8n.** El workflow no está publicado, o la URL en ZapClaw es
  la **Test URL**, que n8n solo escucha mientras el editor espera un evento de prueba.
  Publica el workflow y usa la **Production URL**.
- **La Production URL empieza con `http://localhost`.** Un n8n self-hosted la arma con su
  propia dirección, a menos que `N8N_WEBHOOK_URL` (`WEBHOOK_URL` antes de n8n 2.35.0)
  tenga tu dirección HTTPS pública ([n8n][n8n-webhook-url], en inglés).
- **La respuesta falla con 401.** El **Name** de la credencial tiene que ser exactamente
  `X-API-Key` y el **Value**, la clave completa.
- **La respuesta falla con 422 y `meta_code: 131047`.** La ventana de 24 horas se cerró:
  envía una plantilla.
- **La respuesta falla con 402.** Lee el `code` de la respuesta.
  `message_quota_exceeded`: se agotaron los 2,000 mensajes de la prueba gratis. Hasta que
  te suscribas, el envío se pausa y los mensajes nuevos esperan en una fila en lugar de
  llegar a tu webhook, así que también dejan de llegar a n8n.
  `credit_balance_depleted`: un plan de pago superó los mensajes incluidos con el saldo
  prepago agotado. Hasta que agregues crédito en el panel o empiece el siguiente ciclo, el
  envío se pausa y los mensajes nuevos esperan en la fila de la misma forma.
  [Planes][pricing].
- **Un mensaje ejecuta el workflow dos veces.** n8n tardó más de 10 segundos en
  responder, o no respondió `2xx`, y ZapClaw lo intentó de nuevo. Deja que el nodo Webhook
  responda de inmediato, o descarta las repeticiones por `body.data.message_id`.

## Ejecuta la prueba

```sh
node --test
```

Node.js 22 o más reciente, sin dependencias. Lee el workflow y revisa los tres nodos, sus
tipos y conexiones, la ruta del webhook, las condiciones del filtro, el endpoint de envío
y que el archivo no traiga ninguna credencial.

## Para ir más allá

- [WhatsApp en n8n][guide]: la guía de donde sale este workflow, con los requisitos y los
  planes.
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
[contato@zapclaw.app](mailto:contato@zapclaw.app) con un asunto que empiece con
`SECURITY:`.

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
[repo-examples]: https://github.com/zapclaw/whatsapp-api-examples
[repo-migrate]: https://github.com/zapclaw/migrate-to-whatsapp-official-api
[repo-chatwoot]: https://github.com/zapclaw/chatwoot-zapclaw
[meta-window]: https://developers.facebook.com/docs/whatsapp/cloud-api/guides/send-messages
[n8n-export]: https://docs.n8n.io/workflows/export-import/
[n8n-webhook-url]: https://docs.n8n.io/hosting/configuration/configuration-examples/webhook-url/
[make-webhooks]: https://apps.make.com/gateway
[make-http]: https://apps.make.com/http
[make-apikey]: https://apps.make.com/api-key-authentication-type
[make-filter]: https://help.make.com/filtering
[zapier-catch]: https://help.zapier.com/hc/en-us/articles/8496288690317-Trigger-Zaps-from-webhooks
[zapier-send]: https://help.zapier.com/hc/en-us/articles/8496326446989-Send-webhooks-in-Zaps
[zapier-filter]: https://help.zapier.com/hc/en-us/articles/8496276332557-Add-conditions-to-Zap-workflows-with-filters
