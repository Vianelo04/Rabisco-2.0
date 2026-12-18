# Arquitetura do Rabisco 2.0

O projeto é um monorepo com npm workspaces. Cada parte tem uma pasta e uma responsabilidade.

```
apps/
  web/                 jogo no navegador (Vite + BabylonJS + Havok)
    src/
      app/             inicialização, troca de cenas e depuração (só em desenvolvimento)
      nucleo/          regras, dificuldades, progresso, entrada, áudio e tempo
      jogo/            partida, jogador, desenho, Borracha, obstáculos, câmera e efeitos
      cena/            papel do caderno, luz e página virando
      objetos/         rabiscos sólidos, plataformas e perigos reutilizáveis
      mecanicas/       mecânica de cada capítulo (pincéis e regras extras)
      fases/           capítulos, construtor de fases e uma pasta por capítulo
      interface/       HUD, componentes de GUI e menu
      servicos/        comunicação com a API
    test/              testes do front (Vitest)
  api/                 backend do ranking (Node + Fastify + SQLite)
packages/
  compartilhado/       catálogo de fases, dificuldades, países e validações usados pelo front e pela API
scripts/               ferramentas do repositório
docs/                  documentação
```

## Regras gerais

- Código sem comentários. O CI roda `npm run verificar:comentarios` e falha se encontrar algum.
- Nomes em português, como no jogo original.
- Dados sensíveis (segredos, caminho do banco, origens liberadas) ficam só na API, em variáveis de ambiente. O front conhece apenas a URL pública da API (`VITE_API_URL`).
- O front funciona sem a API: o ranking aparece como indisponível e o melhor tempo local continua salvo.

## Fluxo de uma partida

`app/aplicacao.js` cria o `Engine`, carrega o Havok uma vez e troca entre o menu (`interface/menu/menu.js`) e a partida (`jogo/partida.js`). A partida monta a fase com `fases/construtor.js`, instala a mecânica do capítulo e roda o laço do jogo.

O laço usa um passo por quadro limitado a 1/20 s (`PASSO_MAXIMO` em `nucleo/regras.js`). O mesmo passo vai para a física (`HavokPlugin(false)` com `setTimeStep` antes de cada quadro) e para o relógio da partida, então o tempo do ranking não muda com a taxa de quadros. Na pausa a física fica desligada (`scene.physicsEnabled = false`) e a espera depois de uma morte é contada no próprio laço, então nada anda enquanto a pausa está aberta.

## Capítulos

`fases/capitulos.js` lista os capítulos em ordem. Cada capítulo tem `id`, `numero`, `titulo`, `historia` (linhas de texto), `mecanica` (id em `mecanicas/index.js`), `cor` e `fases`. `fases/index.js` achata tudo em `FASES`, copiando `capitulo` e `mecanica` para cada fase.

## Animações

Cenas de folioscópio são dados em `animacoes/cenas/`, desenhadas pelo kit 2D (`animacoes/kit.js`) e tocadas por `animacoes/tocador.js` num `<canvas>` DOM sobre o jogo, só no menu. A marca de cena vista fica em `aberturas` no progresso. Detalhes em `docs/animacoes.md`.

## Mecânicas

Hoje são quatro, uma por capítulo: `caneta` (traço fixo), `elastica` (marca-texto que quica, `docs/capitulos/capitulo2.md`), `vento` (correntes de ar bloqueadas pelos traços, `docs/capitulos/capitulo3.md`) e `giz` (traço dinâmico que pesa e aperta botões, `docs/capitulos/capitulo4.md`).

Uma mecânica é um objeto registrado em `mecanicas/index.js`:

```js
export const minhaMecanica = {
  id: "minha",
  nome: "Nome curto",
  descricao: "Uma frase para o jogador.",
  pinceis: [PINCEL_CANETA, PINCEL_ESPECIAL],
  instalar(ctx) {
    return { atualizar(dt, estado) {}, aoReviver() {}, aoRecomecar() {}, descartar() {} };
  },
};
```

- `pinceis`: tintas disponíveis na fase. O primeiro é o inicial; com mais de um, Q ou Tab troca. Um pincel tem `id`, `nome`, `cor`, `fisica` (`"estatico"` ou `"dinamico"`), `custo` (multiplicador da tinta), `espessura` opcional e `aoCriar(traco, desenho)` opcional.
- `instalar(ctx)` recebe `{ scene, jogo, jogador, desenho, fase, efeitos, audio, hud, sombras, brilho }` e devolve ganchos opcionais.
- `atualizar(dt, estado)` roda antes do jogador em cada quadro. `estado` traz `{ jogador, desenho, perderVida, audio, efeitos, fisica, jogo, hud }`.
- Ganchos do jogador: `jogador.empurrao` (aceleração do quadro, zerada depois de aplicada), `jogador.impulsionar(vy, vx)` (lançamento, como uma cama elástica) e `jogador.corpoChao` (corpo em que ele está pisando).
- Ganchos do desenho: `desenho.tracos`, `desenho.tracoDoCorpo(corpo)` e `desenho.pincel`. Cada traço guarda `pontos`, `comprimento`, `pincel`, `corpo`, `no` e `dinamico`.

## Fases

Uma fase é um objeto de dados lido por `fases/construtor.js`: `id`, `materia`, `cor`, `papel`, `spawn`, `saida`, `chaos`, `anotacoes`, `doodles`, `checkpoints`, `frascos`, `tachinhas`, `lancadores`, `estiloObstaculos`, `tinta` e `especiais(scene, ctx)`. Os ids das fases são estáveis porque o ranking usa esses ids.

## Máscaras de colisão

| máscara | uso               |
| ------- | ----------------- |
| 1       | cenário e traços  |
| 2       | jogador           |
| 4       | bolas e projéteis |
