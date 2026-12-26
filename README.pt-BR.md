# WhatsApp no n8n pela API Cloud oficial: um workflow pronto

Um workflow pronto do n8n que recebe mensagens do WhatsApp num nó **Webhook** e responde
com um **HTTP Request**, pela API Cloud do WhatsApp da Meta, através do [ZapClaw][home]. O
número continua funcionando no app WhatsApp Business do celular, pela Coexistência do
WhatsApp. Não tem nó da comunidade para instalar nem app próprio na Meta para criar.

**[Comece grátis][register]** · [Guia do n8n][guide] · [Referência do webhook][docs-webhook] (em inglês) · [Preços][pricing] · [English](README.md) · [Español](README.es.md)

## O que tem neste repositório

| Caminho | O que é |
|---|---|
| [`workflows/answer-whatsapp-messages.json`](workflows/answer-whatsapp-messages.json) | O workflow, com três nós, pronto para importar. O mesmo JSON do fluxo do [guia do n8n][guide]. |
| [`workflows/README.md`](workflows/README.md) | As formas de importar e notas sobre o arquivo (em inglês). |
| [`test/workflow.test.mjs`](test/workflow.test.mjs) | Confere os nós, as conexões e o endpoint, com `node --test`. |

Uma revisão anterior deste workflow, igual a esta a não ser pela alternativa
`phone_number_id` no campo `from`, foi importada e executada no n8n 2.43.6, self-hosted, em
15/10/2026, com a chamada de envio apontada para uma simulação local da API do ZapClaw.

## Como funciona

```
WhatsApp do cliente → API Cloud da Meta → ZapClaw → nó Webhook do n8n
nó HTTP Request do n8n → API de envio do ZapClaw → API Cloud da Meta → WhatsApp do cliente
```

1. Um cliente escreve para o seu número. A Meta entrega a mensagem ao ZapClaw, e o ZapClaw
   envia para a URL do Webhook do n8n como um evento `message.received`, assinado com
   `X-ZapClaw-Signature`.
2. O nó Filter deixa passar as mensagens de texto recebidas e descarta todo o resto.
3. O nó HTTP Request chama `POST https://api.zapclaw.app/api/v1/send/text` com a sua chave
   de API no cabeçalho `X-API-Key`, e a resposta sai do mesmo número.

## Por que a API oficial

- **Nenhuma biblioteca não oficial por trás do workflow.** Integrações que imitam o
  WhatsApp Web contrariam os termos do WhatsApp e põem o número em risco. O ZapClaw usa a
  API Cloud da Meta, e as políticas da Meta valem como para qualquer empresa nela.
- **O app continua no celular.** Pela Coexistência, a sua equipe continua respondendo no
  app WhatsApp Business enquanto o n8n trabalha no mesmo número.
- **HTTP simples dos dois lados.** Um nó Webhook para receber e um nó HTTP Request para
  enviar. Migrar um fluxo de outra API de WhatsApp é trocar a URL, a chave e alguns nomes
  de campo.

## Configure

Para conectar um número, ele precisa do app WhatsApp Business e de mais algumas coisas:
[a lista completa][req].

1. **Conecte o seu número.** [Crie a sua conta no ZapClaw][register] e conecte o número
   pelo Embedded Signup da Meta. O teste grátis cobre 2.000 mensagens, enviadas e
   recebidas, uma única vez, sem cartão e sem prazo.
2. **Crie uma chave de API.** No ZapClaw, abra **Chaves de API**, crie uma chave e copie
   na hora: ela não aparece de novo.
3. **Importe o workflow.** No n8n, abra o menu do workflow (os três pontos no cabeçalho do
   canvas), escolha **Import from URL** e cole:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-whatsapp-messages.json
   ```

   **Import from File** com o arquivo baixado também funciona, e colar o JSON num canvas
   vazio com Ctrl+V (Cmd+V no Mac) também.
4. **Adicione a sua chave.** Abra **Reply through ZapClaw** e ligue a credencial Header Auth
   descrita [mais abaixo](#a-credencial-header-auth).
5. **Publique o workflow** (versões mais antigas do n8n chamam de **Activate**). Abra
   **ZapClaw webhook** e copie a **Production URL**, que termina em
   `/webhook/zapclaw-whatsapp`.
6. **Aponte o ZapClaw para ela.** No ZapClaw, abra **Webhook**, cole a URL, salve e clique
   em **Enviar evento de teste**. A aba **Executions** do n8n mostra uma execução que para
   no Filter: o evento de teste não é uma mensagem, então nada é enviado.
7. **Teste.** De outro celular, mande uma mensagem de WhatsApp para o seu número. O
   workflow responde com o mesmo texto.

O ZapClaw só entrega em endereço `https://` público e recusa `localhost` e redes privadas.
O n8n Cloud já dá um. Um n8n self-hosted precisa de um na frente dele, como o seu próprio
domínio atrás de um proxy reverso.

## Os nós

### ZapClaw webhook (Webhook)

- Recebe `POST` no caminho `zapclaw-whatsapp`, então a URL de produção é
  `https://<seu n8n>/webhook/zapclaw-whatsapp`.
- Responde assim que a requisição chega, então o ZapClaw registra a entrega antes do resto
  do workflow rodar. O ZapClaw espera até 10 segundos por um `2xx` e faz até 3 tentativas
  no total (na hora, depois 30 e 120 segundos após uma falha). Se você mudar **Respond**
  para esperar o último nó, mantenha o workflow abaixo de 10 segundos, ou uma nova
  tentativa roda tudo de novo.
- Tem um `webhookId` fixo, então o caminho é o mesmo qualquer que seja a forma de importar.
  Se outro workflow do seu n8n já usa `zapclaw-whatsapp`, troque o caminho num deles.

### Incoming text only (Filter)

Duas condições, as duas obrigatórias:

- `{{ $json.body.event }}` igual a `message.received`
- `{{ $json.body.data.type }}` igual a `text`

Todo o resto para aqui: o `webhook.test` do painel, os status de entrega
(`message.status`), as mensagens que a sua equipe manda pelo app (`message.echo`, quando
você assina esse evento), os eventos da conta e as mensagens de mídia. A resposta que o
workflow envia nunca volta como `message.received`, então ele não responde a si mesmo em
loop.

### Reply through ZapClaw (HTTP Request)

`POST https://api.zapclaw.app/api/v1/send/text`, com **Authentication** em
**Generic Credential Type** e **Generic Auth Type** em **Header Auth**. O corpo JSON tem
três campos:

| Campo | Expressão | O que é |
|---|---|---|
| `from` | `{{ $json.body.account.display_phone_number \|\| $json.body.account.phone_number_id }}` | O seu número que recebeu a mensagem. A API aceita o número de exibição como ele vem, com a formatação, ou o Phone Number ID. |
| `to` | `{{ $json.body.data.from \|\| $json.body.data.user_id }}` | O cliente: o telefone, ou o BSUID de um contato que só mostra o nome de usuário. |
| `text` | `{{ $json.body.data.text.body }}` | O que enviar. O exemplo devolve o que recebeu. |

Troque o `text` pela sua lógica: um nó AI Agent, uma consulta ao seu CRM ou uma resposta
fixa. Uma mensagem enviada responde `201`.

## A credencial Header Auth

1. Em **Reply through ZapClaw**, abra o campo de credencial em **Header Auth** e crie uma
   credencial nova.
2. **Name**: `X-API-Key`
3. **Value**: a sua chave de API do ZapClaw, que começa com `zc_live_`.
4. Salve com um nome que você reconheça, como `ZapClaw API key`, e confira se o nó usa
   essa credencial.

O arquivo do workflow não traz credencial nenhuma, então a sua chave nunca viaja junto com
o JSON. Mantenha assim quando compartilhar um workflow: um export do n8n leva os nomes e os
IDs das credenciais que ele usa ([n8n][n8n-export]).

## O que chega no nó Webhook

O n8n entrega a requisição como `headers`, `params`, `query` e `body`, então todos os
campos do evento do ZapClaw ficam em `body`. O `body` de um texto recebido é assim:

```json
{
  "event": "message.received",
  "sequence": 1042,
  "timestamp": "2026-10-15T14:00:00.000Z",
  "data": {
    "from": "5511988887777",
    "user_id": "BR.1A2B3C4D5E6F7G8H9I0J",
    "contact_name": "Maria Silva",
    "contact_username": null,
    "message_id": "wamid.HBgL...",
    "type": "text",
    "timestamp": "1792072800",
    "text": { "body": "Olá" }
  },
  "account": {
    "phone_number_id": "100000000000001",
    "display_name": "Minha Empresa",
    "display_phone_number": "+55 11 99999-0000"
  }
}
```

| Caminho no n8n | O que tem |
|---|---|
| `body.event` | O evento: `message.received`, `message.status`, `message.echo`, `account.<field>` ou `webhook.test`. |
| `body.data.type` | O tipo da mensagem: `text`, `image`, `audio`, `video`, `document`, `sticker` e outros. |
| `body.data.text.body` | O texto, presente só quando `type` é `text`. |
| `body.data.from` | O telefone do cliente, em dígitos E.164. Pode vir `null` na primeira vez que um contato que usa nome de usuário no WhatsApp escreve para você. |
| `body.data.user_id` | O BSUID do cliente (Business-Scoped User ID), no formato `CC.alfanumérico`. Sempre presente e estável para a sua empresa: guarde como a chave do contato. |
| `body.account.display_phone_number` | O seu número que recebeu a mensagem. |
| `body.account.phone_number_id` | O ID da Meta para esse número. Com vários números conectados, use para separar um do outro. |

Também úteis: `body.data.contact_name` (o nome do perfil, que pode vir `null`),
`body.data.message_id` (para descartar uma entrega repetida; um reenvio que você dispara
pelo painel traz o cabeçalho `X-ZapClaw-Redelivery`) e, nas mensagens de mídia, uma
`media_url` que você baixa com a sua chave de API. Todos os eventos e campos:
[referência do webhook][docs-webhook] (em inglês).

### Confira a assinatura

Toda requisição traz `X-ZapClaw-Signature: sha256=<hex>`, um HMAC-SHA256 do corpo bruto da
requisição, feito com a chave de assinatura do seu webhook (no ZapClaw, **Webhook**). O
workflow de exemplo não confere. Antes de agir sobre mensagens em produção, confira: o HMAC
precisa do corpo bruto (a opção **Raw Body** do nó Webhook) e de uma comparação em tempo
constante. Exemplos de código: [verificação da assinatura][docs-signature] (em inglês).

## Fora da janela de 24 horas: templates

Cada vez que um cliente escreve para você, a Meta abre uma janela de atendimento de 24
horas, e enquanto ela está aberta você pode mandar texto livre ([Meta][meta-window], em
inglês). Este workflow responde em segundos, então está sempre dentro da janela. Para
escrever primeiro, ou mais de 24 horas depois da última mensagem do cliente, a Meta só
aceita um template aprovado. Chame `POST /api/v1/send/template` no lugar; texto livre fora
da janela responde `422` com `meta_code: 131047`.

```json
{
  "from": "5511999990000",
  "to": "5511988887777",
  "templateName": "order_update",
  "language": "pt_BR",
  "components": [
    { "type": "body", "parameters": [ { "type": "text", "text": "#4821" } ] }
  ]
}
```

No n8n, isso é um segundo nó HTTP Request com a mesma credencial Header Auth, a URL
`https://api.zapclaw.app/api/v1/send/template` e **Specify Body** em **Using JSON**. Mande
sempre `language` com o código de idioma do seu template: sem ele a API usa `pt_BR`. Você
cria os templates no ZapClaw, em **Templates**, e a Meta aprova.
[Referência dos templates][docs-template] (em inglês).

## Make e Zapier

O padrão funciona em qualquer ferramenta com gatilho de webhook e um passo HTTP: o ZapClaw
envia para a URL da ferramenta, um filtro deixa passar `event` igual a `message.received`
e `data.type` igual a `text`, e um passo HTTP chama a API de envio com o cabeçalho
`X-API-Key`. Nenhuma das duas embrulha o payload em `body`, então mapeie `data.text.body`,
`data.from` (ou `data.user_id`) e `account.display_phone_number` direto do gatilho. Quando
o gatilho esperar uma amostra, mande uma mensagem de WhatsApp de verdade para o seu número:
o evento de teste do painel não tem campos de mensagem para a ferramenta aprender.

**Make** ([Custom webhook][make-webhooks], [HTTP][make-http], [API key][make-apikey],
[filtros][make-filter], em inglês):

1. **Webhooks > Custom webhook**: clique em **Add**, dê um nome e cole a URL dele na
   página **Webhook** do ZapClaw.
2. **HTTP > Make a request**: URL `https://api.zapclaw.app/api/v1/send/text`, método
   `POST`, **Authentication type** `API key` com um keychain cujo **API key placement** é o
   cabeçalho e cujo **API key parameter name** é `X-API-Key`, **Body content type**
   `application/json` e os campos `from`, `to` e `text`.
3. Na ligação entre os dois módulos, configure o filtro em `event` e `data.type`.

**Zapier** ([Catch Hook][zapier-catch], [ações de webhook][zapier-send],
[Filter][zapier-filter], em inglês):

1. Gatilho **Webhooks by Zapier**, evento **Catch Hook**. Cole a URL dele no ZapClaw e
   teste o gatilho depois que a sua mensagem de amostra chegar.
2. Um passo **Filter** em `event` e no tipo da mensagem.
3. Ação **Webhooks by Zapier**, evento **POST**: a URL de envio, **Payload Type** `json`,
   os campos de **Data** `from`, `to` e `text`, e o cabeçalho `X-API-Key` com a sua chave.

As páginas de ajuda do Zapier listam Webhooks by Zapier e Filter só nos planos pagos. Para
conferir a assinatura no Zapier, o gatilho **Catch Raw Hook** guarda o corpo bruto e os
cabeçalhos. Os detalhes do Make e do Zapier foram conferidos na documentação deles em
15/10/2026.

## Problemas comuns

- **O ZapClaw mostra um 404 do n8n.** O workflow não está publicado, ou a URL no ZapClaw é
  a **Test URL**, que o n8n só escuta enquanto o editor espera um evento de teste. Publique
  o workflow e use a **Production URL**.
- **A Production URL começa com `http://localhost`.** Um n8n self-hosted monta a URL a
  partir do próprio endereço, a não ser que `N8N_WEBHOOK_URL` (`WEBHOOK_URL` antes do n8n
  2.35.0) tenha o seu endereço HTTPS público ([n8n][n8n-webhook-url], em inglês).
- **A resposta falha com 401.** O **Name** da credencial tem de ser exatamente `X-API-Key`
  e o **Value**, a chave inteira.
- **A resposta falha com 422 e `meta_code: 131047`.** A janela de 24 horas fechou: mande
  um template.
- **A resposta falha com 402.** Leia o `code` da resposta.
  `message_quota_exceeded`: as 2.000 mensagens do teste grátis acabaram. Até você assinar,
  o envio pausa e as mensagens novas esperam numa fila em vez de ir para o seu webhook,
  então elas também param de chegar no n8n.
  `credit_balance_depleted`: um plano pago passou das mensagens incluídas com o saldo
  pré-pago esgotado. Até você adicionar crédito no painel ou o próximo ciclo começar, o
  envio pausa e as mensagens novas esperam na fila do mesmo jeito. [Planos][pricing].
- **Uma mensagem roda o workflow duas vezes.** O n8n levou mais de 10 segundos para
  responder, ou não respondeu `2xx`, e o ZapClaw tentou de novo. Deixe o nó Webhook
  respondendo na hora, ou descarte repetições por `body.data.message_id`.

## Rode o teste

```sh
node --test
```

Node.js 22 ou mais recente, sem dependências. Ele lê o workflow e confere os três nós, os
tipos e as conexões, o caminho do webhook, as condições do filtro, o endpoint de envio e
que o arquivo não traz credencial.

## Para ir além

- [WhatsApp no n8n][guide]: o guia de onde este workflow vem, com os requisitos e os
  planos.
- [A API oficial do WhatsApp com o ZapClaw][official], e as referências da
  [API de envio][docs-api] e do [webhook][docs-webhook] (em inglês).
- Outras ferramentas: [Make][make-guide], [Typebot][typebot-guide], [Dify][dify-guide] e
  [Flowise][flowise-guide].
- Saindo de outra API de WhatsApp: [Evolution API][migrate-evolution],
  [Z-API][migrate-zapi], [WAHA][migrate-waha] e [não oficial vs oficial][unofficial].
  Comparações: [ZapClaw vs Evolution API][vs-evolution], [ZapClaw vs Z-API][vs-zapi].
- Mais do ZapClaw no GitHub: [whatsapp-api-examples][repo-examples],
  [migrate-to-whatsapp-official-api][repo-migrate], [chatwoot-zapclaw][repo-chatwoot].
- [Sobre o ZapClaw][about].

## Segurança

Os issues daqui são públicos. Nunca cole neles uma chave de API, uma chave de assinatura
de webhook ou o telefone de um cliente. Se uma chave vazou, revogue no ZapClaw em
**Chaves de API** e crie outra. Para relatar uma vulnerabilidade, escreva para
[contato@zapclaw.app](mailto:contato@zapclaw.app) com o assunto começando por `SECURITY:`.

## Licença

MIT. Veja [LICENSE](LICENSE).

Este repositório é mantido pelo ZapClaw e não é afiliado a n8n, Make, Zapier ou Meta, nem
endossado por eles. WhatsApp é uma marca registrada da Meta Platforms, Inc.

[home]: https://zapclaw.app/pt/?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[register]: https://app.zapclaw.app/register?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[guide]: https://zapclaw.app/pt/n8n-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[official]: https://zapclaw.app/pt/whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[pricing]: https://zapclaw.app/pt/pricing.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[req]: https://zapclaw.app/pt/coexistence-requirements.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[docs-api]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#api
[docs-webhook]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#webhook
[docs-signature]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#webhook-signature
[docs-template]: https://zapclaw.app/docs.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api#send-template
[make-guide]: https://zapclaw.app/pt/make-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[typebot-guide]: https://zapclaw.app/pt/typebot-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[dify-guide]: https://zapclaw.app/pt/dify-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[flowise-guide]: https://zapclaw.app/pt/flowise-whatsapp-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-evolution]: https://zapclaw.app/pt/migrate-evolution-api-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-zapi]: https://zapclaw.app/pt/migrate-z-api-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[migrate-waha]: https://zapclaw.app/pt/migrate-waha-to-official-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[unofficial]: https://zapclaw.app/pt/unofficial-vs-official-whatsapp-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[vs-evolution]: https://zapclaw.app/pt/zapclaw-vs-evolution-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[vs-zapi]: https://zapclaw.app/pt/zapclaw-vs-z-api.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
[about]: https://zapclaw.app/pt/about.html?utm_source=github&utm_medium=referral&utm_campaign=n8n-whatsapp-official-api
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
