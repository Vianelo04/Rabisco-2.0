# Rabisco 2.0

Continuação do **Rabisco**, o jogo de plataforma em que um bonequinho rabiscado na margem do caderno desenha o próprio caminho para fugir da Borracha.

**[▶ Jogar agora no navegador](https://vianelo04.github.io/Rabisco-2.0/)** (versão atual da `main`, funciona no PC e no celular; o ranking online ainda está desligado).

A versão 1.0 nasceu como trabalho da faculdade e está em [Vianelo04/Rabisco](https://github.com/Vianelo04/Rabisco). Este repositório guarda a continuação: correções, quatro capítulos com história, ranking online e suporte a celular.

Criado por **João Pedro Vianelo Saçço**. A versão 1.0 foi feita em grupo com João Pedro Maniezzi, Lucas Haddad e Arthur Falcetti.

## O jogo

Plataforma 2.5D no navegador, no visual de um caderno rabiscado. Você desenha plataformas com o mouse (ou com o dedo), gastando uma tinta limitada, e foge da Borracha gigante que apaga tudo pelo caminho. Cada capítulo traz um pincel ou uma regra nova:

| capítulo                 | mecânica                                            | fases                                     |
| ------------------------ | --------------------------------------------------- | ----------------------------------------- |
| 1. O Caderno de Matérias | caneta azul: traço fixo, ponte e rampa              | Português, Matemática, Ciências, Desenhos |
| 2. O Recreio             | marca-texto elástico: o traço quica                 | Educação Física, Música, Artes            |
| 3. A Feira de Ciências   | vento: correntes empurram, traços bloqueiam o vento | Geografia, Física, Química                |
| 4. A Contracapa          | giz de cera pesado: o traço cai e aperta botões     | História, Inglês, Última Página           |

Três dificuldades mudam a velocidade da Borracha, as vidas e a tinta. No Difícil a tinta dá só para o traço certo de cada trecho, com uma folga pequena.

### Controles

| ação           | teclado e mouse          | celular                 | controle                |
| -------------- | ------------------------ | ----------------------- | ----------------------- |
| andar          | A/D ou ← →               | cruz ◀ ▶                | analógico ou direcional |
| pular          | W, espaço ou ↑           | botão PULAR             | A                       |
| desenhar       | segurar o botão esquerdo | arrastar o dedo na tela |                         |
| desfazer traço | Z                        | botão desfazer          | X                       |
| trocar pincel  | Q ou Tab                 | botão do pincel         | Y                       |
| pausar         | ESC                      | botão pausa             | Start                   |
| recomeçar fase | R                        |                         |                         |
| som            | M                        |                         |                         |

Os menus também andam pelo teclado (setas e Enter). No celular o jogo pede a tela deitada e oferece tela cheia, e tem ícone e manifesto para ser adicionado à tela inicial.

### Ranking

Com a API ligada, cada fase concluída manda o tempo para o ranking mundial, o nacional (pelo país do perfil) e os seus recordes. Sem API o jogo funciona offline e guarda só o progresso local.

## Como rodar

Requisitos: Node 22.12 ou mais novo (veja `.nvmrc`) e npm.

```bash
npm ci
npm run dev
```

O jogo abre em http://localhost:5173. Assim ele roda offline, sem ranking.

Para jogar com o ranking, suba a API em outro terminal e diga ao front onde ela está:

```bash
cp apps/api/.env.example apps/api/.env
cp apps/web/.env.example apps/web/.env
npm run dev:api
npm run dev
```

A API sobe em http://localhost:3000/api/v1 com um banco SQLite em `apps/api/dados/`. Em desenvolvimento, sem `SEGREDO_TOKEN`, ela usa um segredo temporário (os perfis deixam de valer quando ela reinicia). Todas as variáveis estão em [docs/api.md](docs/api.md#variáveis-de-ambiente).

### Verificações

```bash
npm run verificar
```

Roda o ESLint, a checagem de que o código não tem comentários, os testes (Vitest) e o build. O mesmo roda no CI a cada push e pull request. Separadamente: `npm run lint`, `npm run verificar:comentarios`, `npm test` e `npm run build`.

### Moderação do ranking

```bash
npm run moderar -w @rabisco/api -- listar <apelido>
npm run moderar -w @rabisco/api -- remover <id do jogador>
```

## Publicação

- **Front**: o workflow `.github/workflows/deploy.yml` publica `apps/web` no GitHub Pages a cada push na `main`. Para ativar, em Settings → Pages escolha "GitHub Actions" como fonte. Para ligar o ranking no site publicado, crie a variável de repositório `VITE_API_URL` (Settings → Secrets and variables → Actions → Variables) com a URL pública da API; sem ela o site roda offline.
- **API**: há um `Dockerfile` em `apps/api` (veja [docs/api.md](docs/api.md#docker)). Ela precisa de um servidor com disco persistente para o SQLite e das variáveis `SEGREDO_TOKEN`, `ORIGENS_PERMITIDAS` e `CAMINHO_BANCO`. Antes de abrir o ranking ao público, leia a seção [Validação dos tempos](docs/api.md#validação-dos-tempos).

## Organização

```
apps/
  web/                    o jogo (Vite + BabylonJS + Havok)
    src/
      app/                inicialização, troca de telas, ganchos de depuração (só em desenvolvimento)
      nucleo/             regras, entrada unificada, tempo, dificuldades e orçamento de tinta
      cena/               câmera, luz, papel, fogo e efeitos
      jogo/               partida, jogador, desenho e Borracha
      mecanicas/          caneta, marca-texto elástico, vento e giz, com os pincéis
      objetos/            perigos, plataformas, mecanismos e colisão
      fases/              capítulos (capitulo1..4) e o construtor das fases
      interface/          menu, HUD, controles de toque e folhas (perfil, ranking, créditos)
      servicos/           cliente da API, sessão do jogador e ranking
    test/
  api/                    API do ranking (Fastify + SQLite)
packages/
  compartilhado/          catálogo de fases, países e validações usados pelo front e pela API
docs/                     documentação
scripts/                  verificação de comentários
```

## Documentação

- [docs/arquitetura.md](docs/arquitetura.md): camadas, regras de dependência e o contrato das mecânicas
- [docs/api.md](docs/api.md): rotas, erros, segurança, modelo de dados e cliente do front
- [docs/interface.md](docs/interface.md): fluxo das telas, ranking na interface e como acrescentar capítulos
- [docs/balanceamento.md](docs/balanceamento.md): dificuldades, orçamento de tinta e como balancear uma fase nova
- [docs/capitulos/](docs/capitulos/): mecânica, fases e soluções dos capítulos 2, 3 e 4

## Créditos

Feito por João Pedro Vianelo Saçço, como continuação do trabalho de faculdade feito com João Pedro Maniezzi, Lucas Haddad e Arthur Falcetti. A história completa está na tela de créditos do jogo.
