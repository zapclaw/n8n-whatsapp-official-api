# WhatsApp no n8n pela API Cloud oficial: workflows prontos

Workflows prontos do n8n que recebem mensagens do WhatsApp e respondem pela API Cloud do
WhatsApp da Meta, através do [ZapClaw][home]: com o **nó do ZapClaw**, verificado pelo n8n,
com um **assistente de IA** que se cala quando a sua equipe responde pelo celular, ou com
os nós **Webhook** e **HTTP Request** do próprio n8n. O número continua funcionando no app
WhatsApp Business do celular, pela Coexistência do WhatsApp, e você não precisa criar um
app próprio na Meta.

**[Comece grátis][register]** · [Guia do n8n][guide] · [Nó do ZapClaw][repo-node] (em inglês) · [Referência do webhook][docs-webhook] (em inglês) · [Preços][pricing] · [English](README.md) · [Español](README.es.md)

## Os workflows

| Workflow | O que faz | Do que precisa |
|---|---|---|
| [`answer-with-zapclaw-node.json`](workflows/answer-with-zapclaw-node.json) | Responde a cada texto recebido, com três nós. Comece por aqui e ponha a sua lógica no meio. Os eventos que o gatilho ignora, como os status de entrega, não viram execução no n8n. | O nó do ZapClaw |
| [`ai-assistant-with-team-handover.json`](workflows/ai-assistant-with-team-handover.json) | Responde aos clientes a partir de um texto sobre a sua empresa e sai de cena quando é hora de uma pessoa assumir. [Mais abaixo](#o-assistente-de-ia-que-sai-de-cena). | O nó do ZapClaw e um modelo de chat (o Claude, no arquivo) |
| [`answer-whatsapp-messages.json`](workflows/answer-whatsapp-messages.json) | O mesmo que o primeiro, com um Webhook e um HTTP Request; todo evento que o ZapClaw envia vira uma execução. O mesmo JSON do fluxo do [guia do n8n][guide]. | Nada para instalar. Não confere a assinatura: serve para testar |

As formas de importar e as notas sobre cada arquivo estão em
[`workflows/README.md`](workflows/README.md) (em inglês).

Os três foram importados e executados num n8n 3.7.9 self-hosted em 02/01/2027, os dois
primeiros com a versão 1.0.3 do nó. Nessas execuções, a API do ZapClaw e o modelo de chat
eram simulações locais. O assistente de IA precisa do n8n 2.37.0 ou mais novo.

## Como funciona

```
WhatsApp do cliente → API Cloud da Meta → ZapClaw → o seu workflow do n8n
o seu workflow do n8n → API de envio do ZapClaw → API Cloud da Meta → WhatsApp do cliente
```

1. Um cliente escreve para o seu número. A Meta entrega a mensagem ao ZapClaw, e o ZapClaw
   a envia para o seu workflow como um evento `message.received`, assinado com
   `X-ZapClaw-Signature`.
2. O workflow fica com as mensagens que interessam e decide a resposta.
3. Ele chama a API de envio do ZapClaw com a sua chave de API, e a resposta sai do mesmo
   número.

## Por que a API oficial

- **Nenhuma biblioteca não oficial por trás do workflow.** Integrações que imitam o
  WhatsApp Web contrariam os termos do WhatsApp e põem o número em risco. O ZapClaw usa a
  API Cloud da Meta, e as políticas da Meta valem para você como para qualquer empresa
  que usa essa API.
- **O app continua no celular.** Pela Coexistência, a sua equipe continua respondendo no
  app WhatsApp Business enquanto o n8n trabalha no mesmo número.
- **Um nó, ou HTTP simples.** O nó do ZapClaw confere a assinatura de cada evento e lista os
  seus números para você. Por HTTP, migrar um fluxo de outra API de WhatsApp é trocar a
  URL, a chave e alguns nomes de campo.

## Configure com o nó do ZapClaw

O número que você vai conectar precisa estar no app WhatsApp Business, e há mais alguns
requisitos: [a lista completa][req].

O n8n precisa de um endereço `https://` público: o ZapClaw só entrega nesse tipo de
endereço e recusa `localhost` e redes privadas. O n8n Cloud já dá um. Um n8n self-hosted
precisa de um na frente dele, como o seu próprio domínio atrás de um proxy reverso.

1. **Conecte o seu número.** [Crie a sua conta no ZapClaw][register] e conecte o número
   pelo Embedded Signup da Meta. O teste grátis cobre 2.000 mensagens, enviadas e
   recebidas, uma única vez, sem cartão e sem prazo.
2. **Crie uma chave de API.** No ZapClaw, abra **Chaves de API**, crie uma chave e copie
   na hora: ela não aparece de novo.
3. **Instale o nó.** No n8n, abra o painel de nós, procure por **ZapClaw**, clique nele
   nos resultados e clique em **Install node** ([passo a passo do n8n][n8n-verified], em
   inglês). É um nó da comunidade verificado pelo n8n, então funciona no n8n Cloud e num
   n8n self-hosted. Só o dono e os administradores da instância podem instalar.
4. **Importe o workflow.** Abra este endereço no navegador, selecione todo o texto e copie:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-with-zapclaw-node.json
   ```

   Depois abra um workflow vazio no n8n, clique no canvas e cole com Ctrl+V (Cmd+V no
   Mac). Se o n8n perguntar se isso vem de uma ferramenta de IA, escolha **Skip**. O
   arquivo baixado também serve: no menu do workflow (os três pontos no cabeçalho do
   canvas), escolha **Import JSON**. Antes do n8n 3.0, o mesmo menu tem uma opção para
   importar de um arquivo e outra para importar do próprio endereço.
5. **Passe o endereço dele para o ZapClaw.** Abra **WhatsApp message received** e copie a
   **Production URL**. No ZapClaw, abra **Webhook**, clique em **Conectar meu sistema**,
   cole a URL e salve. A sua chave de assinatura aparece ali.

   Se a conta já envia para o Chatwoot ou para um sistema seu, esse botão não aparece: na
   aba **Seu sistema**, cole a URL em **Endereço (URL)** e salve. Um endereço que já
   estivesse ali deixa de receber. A chave de assinatura fica então em **Segurança e
   identificadores**, e o botão de teste do passo 7 é **Enviar teste**.
6. **Adicione as credenciais.** A chave de assinatura vai em **WhatsApp message received** e
   a chave de API, em **Reply through ZapClaw**. O n8n não publica o workflow sem elas.
7. **Publique o workflow** com o botão **Publish** (nas versões mais antigas do n8n, ele
   se chama **Activate**) e clique em **Enviar evento de teste** no ZapClaw. A aba
   **Executions** do n8n mostra uma execução que termina no Filter: o evento de teste não
   é uma mensagem, então nada é enviado.
8. **Teste.** De um celular cujo número não está conectado ao ZapClaw, mande uma mensagem de
   WhatsApp para o seu número. O workflow responde com o mesmo texto.

Depois, troque o **Text** do **Reply through ZapClaw** pela sua lógica: um nó AI Agent,
uma consulta ao seu CRM ou uma resposta fixa. O nó também envia mídia e templates, e o
gatilho dele também é disparado por status de entrega e eventos da conta:
[o README do nó][repo-node] (em inglês) tem todos os campos.

## O assistente de IA que sai de cena

[![O workflow no canvas do n8n, do evento do WhatsApp até a resposta ou a passagem para uma pessoa](images/ai-assistant-with-team-handover.png)](images/ai-assistant-with-team-handover.png)

Para uma empresa que conversa com os clientes no app WhatsApp Business e quer ajuda com as
perguntas mais comuns. A IA responde a partir de um texto que você escreve sobre a empresa,
e a sua equipe vê todas as respostas no app.

| O que acontece na conversa | O que o workflow faz |
|---|---|
| O cliente pergunta algo que o seu texto responde | Responde, no idioma do cliente |
| O seu texto não tem a resposta, ou o cliente pede uma pessoa, reclama ou quer reembolso, desconto, mudança ou cancelamento | Avisa que uma pessoa vai responder e se cala naquela conversa |
| O cliente manda foto, áudio, arquivo, localização ou um pedido do catálogo | O mesmo |
| O modelo falha ou não devolve nada | O mesmo |
| A sua equipe responde pelo celular ou pelo WhatsApp Web | Cala-se naquela conversa. Uma resposta que a IA ainda estava escrevendo não é enviada |
| O cliente manda uma reação, uma figurinha ou toca num botão | Nada |

O silêncio dura 12 horas e recomeça a cada resposta da sua equipe. O número de horas fica
em `pause_hours`, em **Your settings**.

O seu n8n precisa de um endereço `https://` público, como acima. Siga os passos acima, com
este arquivo no passo 4:

```
https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/ai-assistant-with-team-handover.json
```

O que muda:

- **Passo 5.** O endereço está em **WhatsApp events**. No ZapClaw, antes de salvar, clique
  na linha que começa com **Eventos** e marque também **Mensagens enviadas pelo app
  WhatsApp Business**: é assim que o workflow sabe que a sua equipe respondeu. Num webhook
  que você já tem, fica em **Eventos avançados**, como **Enviadas pelo celular**.
- **Passo 6.** A chave de assinatura vai em **WhatsApp events**, a chave de API, em **Say
  that a person will reply** e em **Send the answer**, e a sua chave da Anthropic, em
  **Claude**. Qualquer outro modelo de chat do n8n funciona no lugar dele.
- **Antes do passo 7.** Em **Your settings**, troque o texto de exemplo e ponha em
  `timezone` o fuso horário da sua empresa, um nome como `America/Sao_Paulo`: é por ele que
  a IA sabe o dia e a hora, e, com o campo vazio ou um valor inválido, vale o fuso do
  próprio n8n. Se quiser outras palavras, mude também o aviso que o cliente recebe.
- **Passos 7 e 8.** A execução do evento de teste termina em **Customer or team?**, porque
  este workflow não tem Filter, e a resposta à sua mensagem vem do seu texto sobre a
  empresa.
- **No app.** Desligue as mensagens de saudação e de ausência do WhatsApp Business: o
  workflow pode tomar uma delas por uma resposta da sua equipe.

Bom saber:

- Ele é para os seus clientes, com respostas só sobre a sua empresa. Não é um assistente de
  uso geral.
- O ZapClaw envia os eventos de todos os números da conta para o mesmo endereço, então a
  IA responde em todos. Para deixar a IA em um número só, ponha um Filter depois de **Read
  the event** em que `{{ $json.our_number }}` seja igual a esse número escrito como o
  ZapClaw envia, com os espaços, por exemplo `+55 11 99999-0000`. Copie o valor da saída
  de **Read the event** numa execução.
- Algumas respostas não calam a IA. Uma é a enviada pelo WhatsApp para Windows, que a Meta
  não informa. Outra é a enviada pelo painel do ZapClaw ou por um Chatwoot conectado ao
  ZapClaw: ela chega como outro evento (`message.sent`), que este workflow não lê. Se a sua
  equipe responde pelo Chatwoot, a IA continua respondendo junto com ela.
- Ela não lê o que a sua equipe e o cliente disseram durante o silêncio. Depois de um
  silêncio de uma hora ou mais (o padrão é 12), ela volta a responder conhecendo só o
  seu texto sobre a empresa, sem nada da conversa anterior.
- Enquanto a conversa segue, ela se lembra das últimas mensagens que trocou ali. Elas
  ficam na memória do n8n, que esquece uma conversa uma hora depois da última mensagem que
  a IA leu nela e esquece tudo quando é reiniciado. O modo de fila (queue mode) precisa de
  outro nó de memória, como o Postgres Chat Memory ou o Redis Chat Memory.
- Quando o modelo falha, o cliente recebe mesmo assim o aviso de que uma pessoa vai
  responder. Antes do primeiro teste, confira se a sua conta no provedor tem crédito.
  Quando o provedor está só instável, o n8n tenta de novo várias vezes antes, então o
  aviso pode levar cerca de um minuto e meio para sair. Para a falha que não passa
  sozinha, veja [Problemas comuns](#problemas-comuns).
- Uma mensagem que chega ao n8n mais de 15 minutos depois de o cliente enviar fica sem
  resposta: horas depois, a resposta pode estar errada. Isso acontece quando o seu n8n ficou
  fora do ar ou quando o ZapClaw segurou as mensagens porque o teste ou o crédito tinha
  acabado. O limite fica em `answer_within_minutes`, em **Your settings**.
- Não há limite de respostas por conversa. Se do outro lado também houver um sistema
  automático, ou outro número seu conectado ao ZapClaw, os dois ficam se respondendo.
- Cada mensagem recebida e cada resposta da sua equipe pelo celular é uma execução no n8n.
- Duas mensagens seguidas recebem duas respostas. Se uma delas passar para uma pessoa enquanto a IA ainda escreve a resposta da outra, só o aviso é enviado.
- O texto de cada mensagem respondida vai para o provedor do modelo, na sua própria conta
  lá.

## Sem nó da comunidade

**Este workflow não confere quem está chamando.** O endereço dele termina igual em todo
n8n (`/webhook/zapclaw-whatsapp`), então quem achar o seu n8n pode enviar para ele uma
mensagem inventada, e a resposta sai do seu número, com a sua chave de API e no seu plano,
para um telefone que a pessoa escolher e que tenha escrito para você nas últimas 24 horas.
Use para testar. Com clientes de verdade, use o primeiro workflow, cujo gatilho recusa a
requisição que o ZapClaw não assinou. Se ficar com este, troque o **Path** do nó **ZapClaw
webhook** por um valor longo e aleatório, publique o workflow (um Path só salvo não muda
nada: o endereço antigo continua respondendo até você publicar de novo) e acrescente a
conferência descrita em [Confira a assinatura](#confira-a-assinatura).

O terceiro workflow não tem nada para instalar. Aqui o seu n8n também precisa de um
endereço `https://` público. Conecte o seu número e crie uma chave de API, como nos passos
1 e 2 acima, e depois:

1. **Importe o workflow**, do mesmo jeito, a partir de:

   ```
   https://raw.githubusercontent.com/zapclaw/n8n-whatsapp-official-api/main/workflows/answer-whatsapp-messages.json
   ```

2. **Adicione a sua chave.** Abra **Reply through ZapClaw** e escolha a credencial Header
   Auth descrita [mais abaixo](#a-credencial-header-auth).
3. **Publique o workflow** com o botão **Publish**. Abra **ZapClaw webhook** e copie a
   **Production URL**, que termina em `/webhook/zapclaw-whatsapp` (ou no Path que você
   escolheu).
4. **Passe o endereço dele para o ZapClaw.** No ZapClaw, abra **Webhook**, clique em
   **Conectar meu sistema**, cole a URL, salve e clique em **Enviar evento de teste** (se já
   houver um sistema seu ali, faça como no passo 5 acima). A execução termina no Filter, como
   deve ser.

No n8n Cloud, cada evento que o ZapClaw envia a este workflow é uma execução, inclusive os
status de entrega. Para deixar de receber os status, abra **Webhook** no ZapClaw, depois
**Eventos avançados**, e desmarque **Status de entrega** (na configuração do primeiro
webhook, clique na linha que começa com **Eventos** e desmarque **Atualizações de
status**).

### ZapClaw webhook (Webhook)

- Recebe `POST` no caminho `zapclaw-whatsapp`, então a URL de produção é
  `https://<seu n8n>/webhook/zapclaw-whatsapp`.
- Responde assim que a requisição chega, então o ZapClaw registra a entrega antes de o
  resto do workflow rodar. O ZapClaw espera até 10 segundos por um `2xx` e faz até 3
  tentativas no total (na hora, depois 30 e 120 segundos após uma falha). Deixe
  **Respond** como está. Configurado para esperar o último nó, o n8n responde com erro a
  todo evento que para em **Incoming text only** (status de entrega, fotos e áudios, o
  evento de teste do painel, que passa a aparecer como falho). O ZapClaw repete cada
  entrega que falha, e uma sequência delas pausa o seu endereço.
- Tem um `webhookId` fixo, então o caminho é o mesmo qualquer que seja a forma de importar.
  Se outro workflow do seu n8n já usa `zapclaw-whatsapp`, troque o caminho num deles.

### Incoming text only (Filter)

Duas condições, as duas obrigatórias:

- `{{ $json.body.event }}` igual a `message.received`
- `{{ $json.body.data.type }}` igual a `text`

O Filter barra todo o resto: o `webhook.test` do painel, os status de entrega
(`message.status`), as mensagens que a sua equipe manda pelo app (`message.echo`, quando
você marca esse evento), os eventos da conta e as mensagens de mídia. A resposta que o
workflow envia nunca volta como `message.received`, então ele não responde a si mesmo em
loop. Dois números seus conectados ao ZapClaw podem entrar em loop: um responde ao outro.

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
fixa. Quando a mensagem é enviada, a API responde `201`.

### A credencial Header Auth

1. Em **Reply through ZapClaw**, abra o campo de credencial em **Header Auth** e crie uma
   credencial nova.
2. **Name**: `X-API-Key`
3. **Value**: a sua chave de API do ZapClaw, que começa com `zc_live_`.
4. Salve com um nome que você reconheça, como `ZapClaw API key`, e confira se o nó usa
   essa credencial.

O arquivo do workflow não traz credencial nenhuma, então a sua chave nunca viaja junto com
o JSON. Mantenha assim quando compartilhar um workflow: um workflow exportado do n8n leva
os nomes e os IDs das credenciais que usa ([n8n][n8n-export], em inglês).

## O que chega no n8n

O ZapClaw envia um JSON por evento. O nó Webhook entrega a requisição como `headers`,
`params`, `query` e `body`, então todos os campos ficam em `body`. O gatilho do ZapClaw põe
os mesmos campos no topo do item: tire o `body.` dos caminhos abaixo. O JSON de um texto
recebido é assim:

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
| `body.data.user_id` | O BSUID do cliente (Business-Scoped User ID), no formato `CC.alfanumérico`. Sempre presente e estável para a sua empresa: use como a chave do contato. |
| `body.account.display_phone_number` | O seu número que recebeu a mensagem. |
| `body.account.phone_number_id` | O ID da Meta para esse número. Com vários números conectados, use para separar um do outro. |

Também úteis: `body.data.contact_name` (o nome do perfil, que pode vir `null`),
`body.data.message_id` e, nas mensagens de mídia, uma `media_url` que você baixa com a sua
chave de API. Use o ID junto com o tipo para descartar uma entrega repetida: a Meta pode
mandar como `unsupported` uma mensagem que não conseguiu ler e, segundos depois, o mesmo ID
com o conteúdo. Um reenvio que você dispara pelo painel traz o cabeçalho
`X-ZapClaw-Redelivery`. Todos os eventos e campos: [referência do webhook][docs-webhook]
(em inglês).

### Confira a assinatura

Toda requisição traz `X-ZapClaw-Signature: sha256=<hex>`, um HMAC-SHA256 do corpo bruto da
requisição, feito com a chave de assinatura do seu webhook (no ZapClaw, **Webhook**). O
gatilho do ZapClaw confere e recusa uma assinatura errada com `401`. O workflow com o nó
Webhook não confere. Para acrescentar a conferência com nós do próprio n8n: no
**ZapClaw webhook**, adicione a opção **Raw Body**; depois dele, ponha um nó **Crypto**
com **Action** `Hmac`, **Binary File** ligado, **Binary Property Name** `data`, **Type**
`SHA256`, **Property Name** `computed_hmac` e **Encoding** `HEX`, com uma credencial
Crypto em que **Hmac Secret** é a sua chave de assinatura; por fim, no Filter, adicione
uma condição com `{{ 'sha256=' + $json.computed_hmac }}`, o operador **is equal to** e
`{{ $json.headers['x-zapclaw-signature'] ?? '' }}`. A requisição que o ZapClaw não assinou
passa a parar no Filter. No seu próprio código, o HMAC precisa do corpo bruto e de uma
comparação em tempo constante. Exemplos de código:
[verificação da assinatura][docs-signature] (em inglês).

## Fora da janela de 24 horas: templates

Cada vez que um cliente escreve para você, a Meta abre uma janela de atendimento de 24
horas, e enquanto ela está aberta você pode mandar texto livre ([Meta][meta-window], em
inglês). Estes workflows respondem em segundos, então estão sempre dentro da janela. Para
escrever primeiro, ou mais de 24 horas depois da última mensagem do cliente, a Meta só
aceita um template aprovado. Texto livre ou mídia fora da janela é aceito pela API (`201`)
e recusado depois: a recusa chega num evento `message.status` com `data.status` igual a
`failed` e `data.error_code` igual a `WINDOW_CLOSED` (o código da Meta, `131047`, vem em
`data.errors[0].code`). Às vezes o próprio envio responde `422` com `code: WINDOW_CLOSED`.
Com o nó do ZapClaw, use **Send Template**. Por HTTP, chame `POST /api/v1/send/template`:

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
envia para a URL da ferramenta, um filtro deixa passar só o que tem `event` igual a
`message.received` e `data.type` igual a `text`, e um passo HTTP chama a API de envio com
o cabeçalho `X-API-Key`. Nenhuma dessas ferramentas põe o payload dentro de `body`, então
mapeie `data.text.body`, `data.from` (ou `data.user_id`) e `account.display_phone_number`
direto do gatilho. Quando o gatilho esperar uma amostra, mande uma mensagem de WhatsApp de
verdade para o seu número: o evento de teste do painel não tem campos de mensagem para a
ferramenta aprender.

**Make** ([Custom webhook][make-webhooks], [HTTP][make-http], [API key][make-apikey],
[filtros][make-filter], em inglês):

1. **Webhooks > Custom webhook**: clique em **Add**, dê um nome e cole a URL dele na
   página **Webhook** do ZapClaw.
2. **HTTP > Make a request**: URL `https://api.zapclaw.app/api/v1/send/text`, método
   `POST`, **Authentication type** `API key` com um keychain cujo **API key placement** é
   o cabeçalho e cujo **API key parameter name** é `X-API-Key`, **Body content type**
   `application/json` e os campos `from`, `to` e `text`. Se o keychain mostrar **Restrict
   requests to service URLs**, deixe ligado e ponha `https://api.zapclaw.app` em **Allowed
   service origins**.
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
cabeçalhos. Uma chave digitada num passo de webhook fica guardada em texto puro no Zap, e
quem consegue abrir o Zap consegue ler. O Zapier hoje pede para não pôr chaves nesses
passos e para enviar a requisição pelo **API by Zapier** (em beta, planos pagos), em que a
chave fica numa conexão do tipo **Static Headers (API key)**. A ação **API Request** dele
recebe o corpo como um JSON escrito por você, e o Zapier pede que você confira se ele
continua válido quando o texto de um cliente entra ali. Os detalhes do Make e do Zapier
foram conferidos na documentação deles em 01/01/2027.

## Problemas comuns

- **O ZapClaw mostra um 404 do n8n.** O workflow não está publicado, ou a URL no ZapClaw é
  a **Test URL**, que o n8n só escuta enquanto o editor espera um evento de teste. Publique
  o workflow e use a **Production URL**.
- **O ZapClaw mostra um 401 do n8n.** O gatilho do ZapClaw recusou a assinatura: a chave na
  credencial dele não é a que o ZapClaw mostra agora, em **Webhook**, **Segurança e
  identificadores**. Copie de novo.
- **A Production URL começa com `http://localhost`.** Um n8n self-hosted monta a URL a
  partir do próprio endereço, a não ser que `N8N_WEBHOOK_URL` (`WEBHOOK_URL` antes do n8n
  2.35.0) tenha o seu endereço HTTPS público ([n8n][n8n-webhook-url], em inglês).
- **A resposta falha com 401.** A chave de API está errada, incompleta ou foi revogada. Na
  credencial Header Auth, o **Name** também tem de ser exatamente `X-API-Key`.
- **A resposta é aceita com `201`, mas não chega.** A Meta aceitou o envio e recusou
  depois. O motivo vem num evento `message.status` com `data.status` igual a `failed`:
  leia `data.error_code` e `data.error_action`. `WINDOW_CLOSED` quer dizer que a janela de
  24 horas fechou: mande um template. Quando esses dois campos faltam, `data.errors` traz
  o código da própria Meta. Para receber o evento com o gatilho do ZapClaw, acrescente
  **Message Status** em **Events**.
- **A resposta falha com `422` e `code: WINDOW_CLOSED`.** É o caso menos comum, em que a
  janela fechada é avisada na hora. Mande um template.
- **A resposta falha com 402.** Leia o `code` da resposta.
  `message_quota_exceeded`: as 2.000 mensagens do teste grátis acabaram. Até você assinar,
  o envio pausa e as mensagens novas esperam numa fila em vez de ir para o seu webhook,
  então elas também param de chegar no n8n.
  `credit_balance_depleted`: num plano pago, as mensagens incluídas acabaram e o saldo
  pré-pago também. Até você adicionar crédito no painel ou o próximo ciclo começar, o
  envio pausa e as mensagens novas esperam na fila do mesmo jeito. [Planos][pricing].
- **A IA não responde.** A conversa está em pausa: para encerrar a pausa, apague a linha da
  conversa na tabela `whatsapp_ai_pauses` (no seu projeto do n8n, em **Data tables**). Ou o
  relógio do servidor do seu n8n está mais de 15 minutos adiantado, e toda mensagem parece
  antiga.
- **A IA continua respondendo depois que a sua equipe respondeu.** O evento **Mensagens
  enviadas pelo app WhatsApp Business** está desligado no ZapClaw, ou a resposta saiu do
  WhatsApp para Windows, que a Meta não informa, ou do painel do ZapClaw ou do Chatwoot,
  que este workflow não lê.
- **Todo cliente recebe o aviso de que uma pessoa vai responder.** O modelo está falhando:
  chave errada, conta sem crédito no provedor ou modelo descontinuado. A execução termina
  em erro: abra-a e veja no nó **Claude** a mensagem do provedor. Para testar de novo na
  mesma conversa, encerre a pausa dela como explicado acima. O aviso não sai duas vezes para
  a mesma conversa em menos de 10 minutos.
- **Uma mensagem roda o workflow duas vezes.** O n8n levou mais de 10 segundos para
  responder, ou não respondeu `2xx`, e o ZapClaw tentou de novo. O gatilho do ZapClaw sempre
  responde na hora. Deixe o nó Webhook fazendo o mesmo, ou descarte repetições por ID e
  tipo.

## Rode o teste

```sh
node --test
```

Node.js 22 ou mais recente, sem dependências. Ele lê os três workflows e confere os nós, as
conexões, os endereços do webhook, as condições e os campos, as regras que reconhecem uma
conversa e uma mensagem repetida, e que nenhum arquivo traz credencial.

## Para ir além

- [WhatsApp no n8n][guide]: o guia, com os requisitos e os planos.
- [n8n-nodes-zapclaw][repo-node] (em inglês): todas as operações, credenciais e erros do nó.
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

As issues daqui são públicas. Nunca cole nelas uma chave de API, uma chave de assinatura
de webhook ou o telefone de um cliente. Se uma chave vazou, revogue no ZapClaw em
**Chaves de API** e crie outra. Para relatar uma vulnerabilidade, escreva para
[contato@zapclaw.app](mailto:contato@zapclaw.app) contando o que você encontrou e como
reproduzir.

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
[repo-node]: https://github.com/zapclaw/n8n-nodes-zapclaw
[repo-examples]: https://github.com/zapclaw/whatsapp-api-examples/blob/main/README.pt-BR.md
[repo-migrate]: https://github.com/zapclaw/migrate-to-whatsapp-official-api/blob/main/README.pt-BR.md
[repo-chatwoot]: https://github.com/zapclaw/chatwoot-zapclaw/blob/main/README.pt-BR.md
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
