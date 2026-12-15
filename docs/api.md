# API do ranking

Backend do ranking do Rabisco 2.0: guarda jogadores anônimos (apelido + país), partidas cronometradas pelo servidor e o melhor tempo de cada jogador por fase e dificuldade.

- Código: `apps/api` (Node 22, Fastify 5, SQLite com `better-sqlite3`).
- Regras compartilhadas com o jogo: `packages/compartilhado` (`@rabisco/compartilhado`).
- Cliente do jogo: `apps/web/src/servicos` (veja [Cliente do front](#cliente-do-front)).
- Todas as rotas ficam sob `/api/v1`.

## Como rodar localmente

```bash
npm install
cp apps/api/.env.example apps/api/.env
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
npm run dev:api
```

Cole o valor gerado em `SEGREDO_TOKEN` no `apps/api/.env`. Sem ele, em desenvolvimento a API usa um segredo temporário e os tokens deixam de valer a cada reinício (aparece um aviso no log). O servidor lê o `.env` da pasta em que roda (`apps/api` pelos scripts npm) quando ele existe; variáveis já definidas no ambiente têm prioridade.

- `npm run dev:api` sobe com `node --watch` (reinicia ao salvar). `npm run start:api` sobe sem watch.
- Para usar outra porta sem mexer no `.env`: `PORTA=3101 npm run dev:api`.
- O banco padrão fica em `apps/api/dados/rabisco.sqlite` (ignorado pelo git). `CAMINHO_BANCO=:memory:` usa um banco em memória.
- No front, copie `apps/web/.env.example` para `apps/web/.env` (`VITE_API_URL=http://localhost:3000/api/v1`) e rode `npm run dev`. Sem `VITE_API_URL` o jogo funciona offline.
- Testes: `npm test` na raiz roda os testes da API (`apps/api/test`, com `app.inject` e banco em memória), do pacote compartilhado e do front.

## Docker

O `Dockerfile` fica em `apps/api`, mas o contexto é a raiz do monorepo (ele precisa do `package-lock.json` e de `packages/compartilhado`). O arquivo `apps/api/Dockerfile.dockerignore` deixa entrar só os manifestos, `apps/api/src` e `packages/compartilhado/src`, então `.env` e bancos locais nunca vão para a imagem.

```bash
docker build -f apps/api/Dockerfile -t rabisco-api .
docker run -d --name rabisco-api -p 3000:3000 \
  -e SEGREDO_TOKEN="<segredo longo e aleatório>" \
  -e ORIGENS_PERMITIDAS="https://seu-dominio-do-jogo" \
  -v rabisco-dados:/dados \
  rabisco-api
```

- Imagem `node:22-slim`, só dependências de produção da API (`npm ci --omit=dev --ignore-scripts`; o `better-sqlite3` já traz binários prontos).
- Roda como o usuário `node` (sem root). O código pertence ao root e só `/dados` é gravável.
- `NODE_ENV=production`, `HOST=0.0.0.0`, `PORTA=3000` e `CAMINHO_BANCO=/dados/rabisco.sqlite` já vêm definidos. O volume `/dados` guarda o banco.
- Tem `HEALTHCHECK` chamando `/api/v1/saude`.
- Atrás de um proxy reverso (nginx, Caddy, balanceador), defina `CONFIAR_PROXY=1` para o limite de requisições usar o IP real do jogador.

## Variáveis de ambiente

| variável                          | padrão                              | descrição                                                                                                                   |
| --------------------------------- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `NODE_ENV`                        | `development`                       | `development`, `test` ou `production`.                                                                                      |
| `PORTA`                           | `3000`                              | Porta HTTP.                                                                                                                 |
| `HOST`                            | `127.0.0.1`                         | Endereço de escuta. Use `0.0.0.0` em contêiner.                                                                             |
| `CAMINHO_BANCO`                   | `./dados/rabisco.sqlite`            | Arquivo SQLite (a pasta é criada se faltar) ou `:memory:`. Obrigatória em produção.                                         |
| `ORIGENS_PERMITIDAS`              | `http://localhost:5173`             | Origens liberadas no CORS, separadas por vírgula, sem caminho. Obrigatória em produção.                                     |
| `SEGREDO_TOKEN`                   | segredo temporário fora de produção | Chave do HMAC-SHA256 dos tokens. Mínimo de 32 caracteres. Obrigatória em produção. Trocar o valor invalida todos os tokens. |
| `NIVEL_LOG`                       | `info`                              | `fatal`, `error`, `warn`, `info`, `debug`, `trace` ou `silent`.                                                             |
| `CONFIAR_PROXY`                   | `false`                             | `false`, `true` ou o número de proxies na frente da API.                                                                    |
| `LIMITE_REQUISICOES_POR_MINUTO`   | `120`                               | Limite global por IP.                                                                                                       |
| `LIMITE_NOVOS_JOGADORES_POR_HORA` | `10`                                | Limite por IP de `POST /jogadores`.                                                                                         |
| `LIMITE_CORPO_BYTES`              | `1024`                              | Tamanho máximo do corpo das requisições (256 a 65536).                                                                      |
| `TOLERANCIA_TEMPO_MS`             | `2000`                              | Folga aceita entre o tempo enviado e o tempo que passou no servidor.                                                        |
| `EXPIRACAO_PARTIDA_MINUTOS`       | `180`                               | Depois disso uma partida não pode mais ser concluída.                                                                       |

Valores inválidos impedem a API de subir e a mensagem lista todos os problemas de uma vez.

## Convenções

- Corpo e resposta em JSON. Requisições com corpo precisam de `Content-Type: application/json` (outros tipos recebem 415).
- Datas em ISO 8601 UTC (`2026-12-14T12:00:30.000Z`). Tempos de partida sempre em **milissegundos inteiros** (`tempoMs`).
- Ids de jogador e de partida são UUID v4.
- Campos que não estão no esquema são recusados (400), no corpo e na consulta. Não há conversão de tipos: `"30000"` não vale como número.
- Rotas autenticadas usam `Authorization: Bearer <token>`. O token é devolvido só na criação do jogador.
- Toda resposta vem com `Cache-Control: no-store` e os cabeçalhos `x-ratelimit-limit`, `x-ratelimit-remaining` e `x-ratelimit-reset`. Uma resposta 429 traz `retry-after` (segundos).

### Formato dos erros

```json
{ "erro": "apelido_curto", "mensagem": "O apelido precisa ter pelo menos 3 caracteres." }
```

`erro` é um código estável para a interface decidir o que fazer. `mensagem` é um texto em pt-BR pronto para mostrar (o mesmo de `mensagemDoErro(codigo)` do pacote compartilhado). Erros de esquema (400 `requisicao_invalida`) trazem também `detalhes`, com o campo que falhou. Erros 5xx nunca trazem detalhes internos; eles vão só para o log.

## Rotas

### `GET /api/v1/saude`

```http
GET /api/v1/saude
```

```json
200 { "ok": true, "versao": "2.0.0" }
```

### `POST /api/v1/jogadores`

Cria um jogador anônimo. Limite mais rígido: `LIMITE_NOVOS_JOGADORES_POR_HORA` por IP.

```http
POST /api/v1/jogadores
Content-Type: application/json

{ "apelido": "  Ana   Lúcia ", "pais": "br" }
```

```json
201 {
  "id": "b6c364fc-28d5-41e8-af1f-a4a8817d38f3",
  "apelido": "Ana Lúcia",
  "pais": "BR",
  "token": "XsWtWO5W9kPGp91bWzIfBljZSgPwhR8AmdfevKM3zuM"
}
```

- `apelido`: 3 a 16 caracteres depois de normalizar (espaços das pontas removidos, espaços repetidos viram um, formas de largura total viram letras comuns). Aceita letras latinas com acento, números, espaço, `_` e `-`, com pelo menos uma letra ou número. Apelidos não são únicos.
- `pais`: código ISO 3166-1 alfa-2 (maiúsculas ou minúsculas). Volta sempre em maiúsculas.
- `token`: 32 bytes aleatórios em base64url (43 caracteres). **Aparece só nesta resposta**; o banco guarda apenas o HMAC-SHA256 dele.

Erros: 400 `apelido_obrigatorio`, `apelido_curto`, `apelido_longo`, `apelido_caracteres_invalidos`, `pais_invalido`, `requisicao_invalida`, `json_invalido`; 413 `corpo_muito_grande`; 415 `tipo_de_conteudo_invalido`; 429 `muitas_requisicoes`.

### `GET /api/v1/jogadores/eu`

```http
GET /api/v1/jogadores/eu
Authorization: Bearer XsWtWO5W9kPGp91bWzIfBljZSgPwhR8AmdfevKM3zuM
```

```json
200 {
  "id": "b6c364fc-28d5-41e8-af1f-a4a8817d38f3",
  "apelido": "Ana Lúcia",
  "pais": "BR",
  "criadoEm": "2026-12-14T21:49:41.508Z",
  "atualizadoEm": "2026-12-14T21:49:41.508Z"
}
```

Erros: 401 `nao_autenticado` (sem cabeçalho, esquema diferente de Bearer, token mal formado ou desconhecido), com `WWW-Authenticate: Bearer realm="rabisco"`.

### `PATCH /api/v1/jogadores/eu`

Troca apelido, país ou os dois. Precisa de pelo menos um campo.

```http
PATCH /api/v1/jogadores/eu
Authorization: Bearer <token>
Content-Type: application/json

{ "pais": "PT" }
```

```json
200 {
  "id": "b6c364fc-28d5-41e8-af1f-a4a8817d38f3",
  "apelido": "Ana Lúcia",
  "pais": "PT",
  "criadoEm": "2026-12-14T21:49:41.508Z",
  "atualizadoEm": "2026-12-14T21:52:03.120Z"
}
```

Trocar o país move os recordes do jogador para o ranking nacional do país novo.

Erros: 400 (mesmos códigos de validação da criação, e `requisicao_invalida` para `{}` ou campos extras); 401 `nao_autenticado`.

### `GET /api/v1/jogadores/eu/recordes`

Melhor tempo do jogador em cada fase e dificuldade em que ele concluiu uma partida, na ordem do catálogo de fases e das dificuldades, com a posição atual nos rankings mundial e nacional (país atual do jogador).

```http
GET /api/v1/jogadores/eu/recordes
Authorization: Bearer <token>
```

```json
200 {
  "itens": [
    {
      "faseId": "portugues",
      "dificuldade": "medio",
      "tempoMs": 8500,
      "data": "2026-12-14T21:49:48.671Z",
      "posicaoMundial": 2,
      "posicaoNacional": 1
    }
  ]
}
```

Sem recordes: `{ "itens": [] }`. Erros: 401 `nao_autenticado`.

### `POST /api/v1/partidas`

Começa uma tentativa cronometrada. O servidor anota a hora de início; o tempo enviado na conclusão é comparado com ela.

```http
POST /api/v1/partidas
Authorization: Bearer <token>
Content-Type: application/json

{ "faseId": "portugues", "dificuldade": "medio" }
```

```json
201 { "partidaId": "011bf7a5-1755-4d24-829b-b59a5cbe9964", "iniciadaEm": "2026-12-14T21:49:41.587Z" }
```

- `faseId`: um id do catálogo (`portugues`, `matematica`, `ciencias`, `desenhos`, ...).
- `dificuldade`: `facil`, `medio` ou `dificil`.
- Cada jogador tem no máximo 10 partidas abertas. Ao iniciar uma nova, as abertas expiradas e as mais antigas além desse limite são apagadas.

Erros: 400 `fase_desconhecida`, `dificuldade_invalida`, `requisicao_invalida`; 401 `nao_autenticado`.

### `POST /api/v1/partidas/:id/conclusao`

Registra o tempo de uma partida e atualiza o recorde pessoal se ele melhorou (tempo estritamente menor).

```http
POST /api/v1/partidas/011bf7a5-1755-4d24-829b-b59a5cbe9964/conclusao
Authorization: Bearer <token>
Content-Type: application/json

{ "tempoMs": 8500 }
```

```json
200 {
  "tempoMs": 8500,
  "novoRecordePessoal": true,
  "melhorTempoMs": 8500,
  "recordeAnteriorMs": null,
  "posicaoMundial": 1,
  "posicaoNacional": 1
}
```

- `melhorTempoMs`: recorde pessoal depois desta partida.
- `recordeAnteriorMs`: recorde pessoal antes desta partida (`null` na primeira vez).
- `posicaoMundial` e `posicaoNacional`: posição do recorde pessoal (não do tempo desta partida) no ranking da fase e dificuldade.

Validações, nesta ordem:

| situação                                                                  | status | código                     |
| ------------------------------------------------------------------------- | ------ | -------------------------- |
| partida não existe ou é de outro jogador                                  | 404    | `partida_nao_encontrada`   |
| partida já concluída                                                      | 409    | `partida_ja_concluida`     |
| passou de `EXPIRACAO_PARTIDA_MINUTOS` desde o início                      | 410    | `partida_expirada`         |
| `tempoMs` menor ou igual a zero                                           | 422    | `tempo_invalido`           |
| `tempoMs` abaixo do tempo mínimo da fase                                  | 422    | `tempo_abaixo_do_minimo`   |
| `tempoMs` acima de 3 horas                                                | 422    | `tempo_acima_do_maximo`    |
| `tempoMs` maior que o tempo decorrido no servidor + `TOLERANCIA_TEMPO_MS` | 422    | `tempo_acima_do_decorrido` |

Uma conclusão recusada por tempo não consome a partida. Também: 400 `requisicao_invalida` (id que não é UUID, `tempoMs` que não é inteiro, campos extras) e 401 `nao_autenticado`.

### `GET /api/v1/ranking`

Público. Um item por jogador (o melhor tempo dele), do mais rápido para o mais lento; empate fica com quem fez o tempo primeiro.

| parâmetro     | obrigatório    | descrição                              |
| ------------- | -------------- | -------------------------------------- |
| `faseId`      | sim            | id do catálogo                         |
| `dificuldade` | sim            | `facil`, `medio` ou `dificil`          |
| `escopo`      | não            | `mundial` (padrão) ou `nacional`       |
| `pais`        | só no nacional | código ISO alfa-2; ignorado no mundial |
| `limite`      | não            | 1 a 50, padrão 10                      |

```http
GET /api/v1/ranking?faseId=portugues&dificuldade=medio&escopo=nacional&pais=BR&limite=5
```

```json
200 {
  "itens": [
    {
      "posicao": 1,
      "jogadorId": "b6c364fc-28d5-41e8-af1f-a4a8817d38f3",
      "apelido": "Ana Lúcia",
      "pais": "BR",
      "tempoMs": 8500,
      "data": "2026-12-14T21:49:48.671Z"
    }
  ],
  "total": 1
}
```

- `total`: quantos jogadores têm tempo nesse recorte (não só os devolvidos).
- `data`: quando o recorde foi feito.
- `jogadorId` serve para a interface destacar o próprio jogador.

Erros: 400 `fase_desconhecida`, `dificuldade_invalida`, `escopo_invalido`, `pais_obrigatorio`, `pais_invalido`, `limite_invalido`, `requisicao_invalida` (falta `faseId`/`dificuldade` ou há parâmetro desconhecido).

### Outros caminhos

Qualquer caminho desconhecido responde 404 `rota_nao_encontrada` (também conta para o limite de requisições).

## Códigos de erro

| código                                                                                          | status | origem                                      |
| ----------------------------------------------------------------------------------------------- | ------ | ------------------------------------------- |
| `requisicao_invalida`                                                                           | 400    | esquema do corpo, da consulta ou do caminho |
| `json_invalido`                                                                                 | 400    | corpo vazio ou JSON quebrado                |
| `apelido_obrigatorio`, `apelido_curto`, `apelido_longo`, `apelido_caracteres_invalidos`         | 400    | apelido                                     |
| `pais_invalido`                                                                                 | 400    | país fora da lista ISO                      |
| `fase_desconhecida`                                                                             | 400    | fase fora do catálogo                       |
| `dificuldade_invalida`                                                                          | 400    | dificuldade desconhecida                    |
| `escopo_invalido`                                                                               | 400    | escopo diferente de `mundial`/`nacional`    |
| `pais_obrigatorio`                                                                              | 400    | ranking nacional sem país                   |
| `limite_invalido`                                                                               | 400    | limite fora de 1 a 50                       |
| `nao_autenticado`                                                                               | 401    | token ausente, mal formado ou desconhecido  |
| `partida_nao_encontrada`                                                                        | 404    | partida inexistente ou de outro jogador     |
| `rota_nao_encontrada`                                                                           | 404    | caminho desconhecido                        |
| `partida_ja_concluida`                                                                          | 409    | segunda conclusão da mesma partida          |
| `partida_expirada`                                                                              | 410    | partida antiga demais                       |
| `corpo_muito_grande`                                                                            | 413    | corpo acima de `LIMITE_CORPO_BYTES`         |
| `tipo_de_conteudo_invalido`                                                                     | 415    | corpo sem `application/json`                |
| `tempo_invalido`, `tempo_abaixo_do_minimo`, `tempo_acima_do_maximo`, `tempo_acima_do_decorrido` | 422    | tempo recusado                              |
| `muitas_requisicoes`                                                                            | 429    | limite de requisições                       |
| `erro_interno`                                                                                  | 500    | falha inesperada                            |

As mensagens de todos os códigos ficam em `packages/compartilhado/src/erros.js`.

## Validação dos tempos

O jogo roda no navegador e o código do cliente é aberto, então a API não tem como provar que um tempo foi jogado. O que ela garante hoje:

1. **Hora de início no servidor.** O tempo enviado não pode passar do que passou de verdade desde `POST /partidas`, mais a tolerância (2 s por padrão, para cobrir a latência entre o jogo começar a contar e a requisição chegar).
2. **Piso de tempo por fase.** `tempoMinimoSegundos` no catálogo fica abaixo de dois limites: 90% da linha reta entre `spawn` e `saida` na velocidade máxima do jogador (7 u/s), e 75% do melhor tempo que o robô do júri fez jogando a fase (o vento e o marca-texto deixam andar mais rápido que 7 u/s). Hoje: Português 11 s, Matemática 15, Ciências 13, Desenhos 14, Educação Física 14, Música 15, Artes 15, Geografia 12, Física 14, Química 14, História 14, Inglês 15 e Última Página 15. Os testes `apps/web/test/catalogoDeFases.test.js` conferem os dois limites.
3. **Uma conclusão por partida**, partidas expiram, e cada jogador tem no máximo 10 partidas abertas.

O que ainda **não** é garantido: um script que espera o tempo certo e manda um tempo plausível, acima do piso, entra no ranking. A solução de verdade é o servidor reproduzir as entradas da partida (replay), registrada como issue Urgent; até lá o ranking não deve ser publicado para o público.

### Moderação

Enquanto não há replay, um tempo suspeito sai do ranking apagando o jogador. O script lê `CAMINHO_BANCO` (do ambiente ou do `.env` de `apps/api`):

```bash
npm run moderar -w @rabisco/api -- listar <apelido>
npm run moderar -w @rabisco/api -- remover <id do jogador>
```

`listar` mostra id, país, data de criação e quantos recordes cada jogador com aquele apelido tem (o apelido não é único). `remover` apaga o jogador, as partidas e os recordes dele e mostra o que apagou. Rode com o servidor parado ou fora do horário de pico: o banco está em modo WAL e aceita a escrita, mas o ranking muda na hora.

## Modelo de dados

SQLite em modo WAL, chaves estrangeiras ligadas, tabelas `STRICT`. As migrações ficam em `apps/api/src/banco/migracoes.js` e a versão aplicada em `PRAGMA user_version`. Para mudar o esquema, acrescente uma nova string ao fim de `MIGRACOES` (nunca edite uma já publicada). A API se recusa a abrir um banco de versão mais nova que ela.

Todos os horários são guardados como milissegundos desde 1970 (UTC).

**jogadores**

| coluna                       | tipo        |                                                |
| ---------------------------- | ----------- | ---------------------------------------------- |
| `id`                         | TEXT PK     | UUID                                           |
| `apelido`                    | TEXT        | já normalizado                                 |
| `pais`                       | TEXT        | ISO alfa-2                                     |
| `hash_token`                 | TEXT UNIQUE | HMAC-SHA256 (hex) do token com `SEGREDO_TOKEN` |
| `criado_em`, `atualizado_em` | INTEGER     |                                                |

**partidas** (índice `jogador_id, concluida_em, iniciada_em`)

| coluna                     | tipo    |                                  |
| -------------------------- | ------- | -------------------------------- |
| `id`                       | TEXT PK | UUID                             |
| `jogador_id`               | TEXT FK | `jogadores.id`, apaga em cascata |
| `fase_id`, `dificuldade`   | TEXT    |                                  |
| `iniciada_em`              | INTEGER | hora do servidor                 |
| `concluida_em`, `tempo_ms` | INTEGER | `NULL` enquanto aberta           |

**recordes** (PK `jogador_id, fase_id, dificuldade`; índice `fase_id, dificuldade, tempo_ms, alcancado_em, jogador_id` para o ranking)

| coluna                   | tipo    |                           |
| ------------------------ | ------- | ------------------------- |
| `jogador_id`             | TEXT FK | `jogadores.id`            |
| `fase_id`, `dificuldade` | TEXT    |                           |
| `tempo_ms`               | INTEGER | melhor tempo              |
| `partida_id`             | TEXT FK | partida que fez o recorde |
| `alcancado_em`           | INTEGER | desempate do ranking      |

O ranking é lido direto de `recordes` (uma linha por jogador), ordenado por `tempo_ms`, `alcancado_em` e `jogador_id`. O nacional junta com `jogadores.pais`.

## Segurança

- **Tokens**: 32 bytes de `crypto.randomBytes`. O banco guarda só o HMAC-SHA256 com `SEGREDO_TOKEN`, então um vazamento do banco não permite se passar por ninguém. `SEGREDO_TOKEN` é obrigatório em produção e precisa de pelo menos 32 caracteres.
- **CORS**: só as origens de `ORIGENS_PERMITIDAS`, métodos `GET`, `POST`, `PATCH`, cabeçalhos `Content-Type` e `Authorization`, sem cookies (`credentials: false`). Como só JSON é aceito, todo `POST`/`PATCH` vindo de outro site passa por preflight.
- **Cabeçalhos**: `@fastify/helmet` com o padrão (nosniff, frame-options, HSTS, CSP etc.) e `Cache-Control: no-store`.
- **Limites**: requisições por minuto por IP, criação de jogador por hora por IP, 404 também limitado, corpo de até 1 KB.
- **Validação**: JSON Schema em todas as rotas, sem campos extras e sem conversão de tipos; regras de domínio (apelido, país, fase, tempo) vêm do pacote compartilhado. As respostas também têm esquema, então só os campos declarados saem (o `hash_token` nunca sai).
- **SQL** só com comandos preparados.
- **Erros** sem detalhes internos. Partida de outro jogador responde 404, sem revelar que existe.
- **Logs**: a requisição é registrada só com método, URL e IP; `authorization` também é censurado se aparecer.
- **Docker**: usuário sem root, código só leitura, `--ignore-scripts` na instalação, `.dockerignore` em lista de permissão.

Limites conhecidos: a validação de tempo é de plausibilidade (um cliente modificado ainda pode mandar um tempo falso dentro dos limites); quem perde o `localStorage` perde o acesso ao jogador (não há recuperação); apelidos não passam por filtro de palavrões.

## Estrutura da API

```
apps/api/
  src/
    servidor.js           lê o ambiente, abre o banco, sobe o servidor e encerra com SIGINT/SIGTERM
    app.js                criarApp({ config, banco, relogio, logger }) monta o Fastify (usado nos testes com app.inject)
    versao.js             versão do package.json
    erros.js              ErroDaApi(status, codigo) e exigirValido()
    config/ambiente.js    lerAmbiente(env) valida as variáveis; carregarArquivoDeAmbiente() lê o .env
    banco/                conexão SQLite e migrações
    repositorios/         SQL de jogadores, partidas e recordes
    servicos/             regras de jogadores, partidas (validação de tempo), ranking e moderação
    rotas/                rotas HTTP por assunto, todas sob /api/v1
    esquemas/             JSON Schema de entrada e saída de cada rota
    seguranca/            token (HMAC), autenticação Bearer e proteções (CORS, helmet, limites)
    plugins/erros.js      formato único de erro e 404
  scripts/moderar.js      lista e remove jogadores do ranking (npm run moderar -w @rabisco/api)
  test/                   testes de integração (app.inject + banco em memória)
  Dockerfile, Dockerfile.dockerignore, .env.example
```

O relógio é injetável (`criarApp({ relogio })`), o que permite testar expiração e tempos sem esperar.

## Pacote compartilhado

`@rabisco/compartilhado` não tem dependências e roda no navegador e no Node.

| export                                                                                                                                                                                           | uso                                                                 |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| `FASES_OFICIAIS`, `IDS_DAS_FASES`, `faseOficial(id)`, `ehFaseOficial(id)`, `tempoMinimoMs(id)`                                                                                                   | catálogo de fases do ranking                                        |
| `calcularTempoMinimoSegundos(spawn, saida)`, `VELOCIDADE_MAXIMA_JOGADOR`, `FATOR_TEMPO_MINIMO`                                                                                                   | regra do tempo mínimo                                               |
| `DIFICULDADES_IDS`, `DIFICULDADE_PADRAO`, `ehDificuldade(id)`                                                                                                                                    | dificuldades                                                        |
| `ESCOPOS_RANKING`, `ESCOPO_PADRAO`, `LIMITE_RANKING_PADRAO` (10), `LIMITE_RANKING_MAXIMO` (50), `TEMPO_MAXIMO_MS`, `normalizarLimite(n)`                                                         | ranking                                                             |
| `CODIGOS_DOS_PAISES` (249), `ehPais`, `nomeDoPais(codigo, idioma = "pt-BR")`, `listarPaises(idioma)`, `paisPeloIdioma(idiomas)`, `bandeiraDoPais(codigo)`                                        | países                                                              |
| `normalizarApelido`, `validarApelido`, `validarPais`, `validarFase`, `validarDificuldade`, `validarEscopo`, `validarLimite`, `validarTempo(faseId, tempoMs)`, `APELIDO_MINIMO`, `APELIDO_MAXIMO` | validações (`{ valido: true, valor }` ou `{ valido: false, erro }`) |
| `MENSAGENS_DE_ERRO`, `mensagemDoErro(codigo)`                                                                                                                                                    | textos em pt-BR dos códigos de erro                                 |

### Como acrescentar uma fase ao ranking

1. Crie a fase no jogo com um `id` estável (o ranking depende dele).
2. Jogue a fase o mais rápido possível e anote o melhor tempo em `MELHORES_TEMPOS_DO_JURI` (`apps/web/test/catalogoDeFases.test.js`).
3. Acrescente uma linha em `FASES_OFICIAIS` (`packages/compartilhado/src/fases.js`) com `id`, `capitulo` e `tempoMinimoSegundos` igual ao menor entre `calcularTempoMinimoSegundos(spawn, saida)` e 75% do melhor tempo, arredondado para baixo.
4. Rode `npm test`. O teste `apps/web/test/catalogoDeFases.test.js` confere que toda fase de `FASES` está no catálogo e vice-versa, que o capítulo bate e que o tempo mínimo não passa dos dois limites. Se alguém mudar o `spawn` ou a `saida` de uma fase e o tempo mínimo ficar alto demais, esse teste falha.

## Cliente do front

Fica em `apps/web/src/servicos` e não depende de Babylon:

- `api.js`: `criarClienteDaApi({ urlBase, fetch, tempoLimiteMs })` faz `fetch` com base em `import.meta.env.VITE_API_URL` (vazio = offline), tempo limite de 8 s com `AbortController` e lança `ErroDaApi` com `tipo` (`offline`, `rede`, `tempo_esgotado`, `servidor`, `resposta`), `status`, `codigo` e `message`.
- `sessao.js`: guarda `{ id, apelido, pais, token }` no `localStorage` na chave `rabisco-jogador-v1`. Nunca lança erro (navegação privada, armazenamento cheio etc.).
- `ranking.js`: funções para a interface. **Nunca lançam erro.**

```js
import {
  estaDisponivel,
  verificarConexao,
  jogadorAtual,
  paisSugerido,
  esquecerJogador,
  criarOuAtualizarJogador,
  iniciarPartida,
  concluirPartida,
  buscarRanking,
  meusRecordes,
} from "../servicos/ranking.js";
```

Toda função assíncrona devolve um destes três formatos:

```js
{ disponivel: false, motivo: "offline" | "rede" | "tempo_esgotado" | "servidor" }
{ disponivel: true, ok: false, erro: { codigo, mensagem, status } }
{ disponivel: true, ok: true, ...dados }
```

- `disponivel: false`: a API não está configurada ou não respondeu. Mostre o ranking como indisponível e siga offline.
- `ok: false`: a API respondeu com um erro. `erro.mensagem` já vem em pt-BR. `erro.status` é `null` quando o erro foi detectado no próprio cliente (validação local, `sem_jogador`).

| função                                                                          | `dados` quando `ok: true`                                                                            |
| ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `estaDisponivel()`                                                              | síncrona: `true` se `VITE_API_URL` está configurada                                                  |
| `verificarConexao()`                                                            | `{ versao }`                                                                                         |
| `jogadorAtual()`                                                                | síncrona: `{ id, apelido, pais }` ou `null`                                                          |
| `paisSugerido()`                                                                | síncrona: país do jogador salvo, senão palpite por `navigator.languages`, senão `null`               |
| `esquecerJogador()`                                                             | síncrona: apaga a sessão local                                                                       |
| `criarOuAtualizarJogador({ apelido, pais })`                                    | `{ jogador: { id, apelido, pais }, criado }`                                                         |
| `iniciarPartida(faseId, dificuldade)`                                           | `{ partidaId, iniciadaEm }`                                                                          |
| `concluirPartida(partidaId, tempoMs)`                                           | `{ tempoMs, novoRecordePessoal, melhorTempoMs, recordeAnteriorMs, posicaoMundial, posicaoNacional }` |
| `buscarRanking({ faseId, dificuldade, escopo = "mundial", pais, limite = 10 })` | `{ escopo, pais, total, itens: [{ posicao, jogadorId, apelido, pais, tempoMs, data, ehVoce }] }`     |
| `meusRecordes()`                                                                | `{ itens: [{ faseId, dificuldade, tempoMs, data, posicaoMundial, posicaoNacional }] }`               |

Comportamentos do cliente:

- `criarOuAtualizarJogador` valida apelido e país antes de chamar a API. Sem sessão, cria o jogador e guarda o token; com sessão, faz `PATCH`. Se o token salvo não vale mais (banco apagado, segredo trocado), cria um jogador novo.
- Sem jogador salvo, `iniciarPartida`, `concluirPartida` e `meusRecordes` devolvem `ok: false` com `erro.codigo === "sem_jogador"` sem chamar a API.
- Qualquer resposta 401 apaga a sessão local (o jogador precisa cadastrar o apelido de novo).
- `concluirPartida` arredonda `tempoMs`. Sem `partidaId` devolve `partida_nao_encontrada` sem chamar a API.
- `buscarRanking` com `escopo: "nacional"` e sem `pais` usa o país do jogador salvo; sem nenhum dos dois devolve `pais_obrigatorio`. O `limite` é ajustado para 1 a 50.

### Fluxo sugerido na partida

O tempo do jogo (`jogo.tempo`) está em **segundos**; a API usa milissegundos.

```js
let partidaDoRanking = null;

function aoComecarTentativa(def, dif) {
  partidaDoRanking = estaDisponivel() && jogadorAtual() ? iniciarPartida(def.id, dif.id) : null;
}

async function aoVencer(jogo) {
  if (!partidaDoRanking) return null;
  const inicio = await partidaDoRanking;
  if (!inicio.ok) return inicio;
  return concluirPartida(inicio.partidaId, Math.round(jogo.tempo * 1000));
}
```

- Chame `iniciarPartida` quando o cronômetro começa do zero (início da fase e cada recomeço), sem esperar a resposta para liberar o jogo.
- O recorde local (`nucleo/progresso.js`) continua sendo salvo como hoje, com ou sem API.
- Para a lista de países do cadastro use `listarPaises()` e `bandeiraDoPais()` de `@rabisco/compartilhado`, com `paisSugerido()` como valor inicial.
