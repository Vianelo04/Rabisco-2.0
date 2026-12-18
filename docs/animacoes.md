# Animações do Rabisco 2.0

Cenas de folioscópio entre capítulos, desenhadas por código num canvas 2D. Sem imagem, vídeo nem voz. O roteiro de cada cena está em `roteiro/4-roteiro-final.md` (seção 4). Hoje existe a AN1, "O clipe", que abre o capítulo 5.

## Arquivos

| arquivo                       | o que faz                                                                                 |
| ----------------------------- | ----------------------------------------------------------------------------------------- |
| `animacoes/tempo.js`          | lógica pura de tempo: 8 quadros por segundo, cena atual, faixas de valores, relógio, sons |
| `animacoes/kit.js`            | desenha Rabisco, Borracha, mão, sombra da mão, clipe, prova, estojo, plano e farelo       |
| `animacoes/tocador.js`        | cria a folha na tela, anda no tempo, desenha cada quadro e trata toque, tecla e "pular"   |
| `animacoes/cenas/an1Clipe.js` | os dados da AN1                                                                           |
| `animacoes/index.js`          | registro das cenas por id (`ANIMACOES`, `animacaoPorId`, `tocarAnimacaoPorId`)            |

## Uma cena é dado

```js
{
  id: "an1-clipe",
  titulo: "O clipe",
  cenas: [
    {
      duracao: 5,
      objetos: [{ tipo: "rabisco", x: 420, y: 290, pose: "danca" }],
      legenda: { texto: "O caderno está salvo...", inicio: 0.4 },
      baloes: [{ de: "rabisco", texto: "!?", inicio: 0.9, fim: 4.8, x: 470, y: 125, alvo: [470, 192] }],
      sons: [{ em: 0.1, som: "riscar", valor: true, duracao: 1.4 }, { em: 2.2, som: "vitoriaCurta" }],
    },
  ],
}
```

- Cada item de `cenas` é um quadro-chave: dura `duracao` segundos e é o que um toque pula. O tempo dentro dela (`t`) começa em 0.
- Coordenadas lógicas de 844 x 390, a folha do celular deitado. O tocador escala essa área para caber na tela e a pauta cobre a tela inteira.
- `objetos` são desenhados na ordem da lista. `tipo` escolhe a função de `DESENHISTAS` em `kit.js`. `de` e `ate` limitam o tempo em que o objeto aparece.
- Qualquer propriedade numérica (ou de texto, como `pose`) pode ser uma faixa: `[[tempo, valor, curva?], ...]`. Entre dois números o valor é interpolado (`curva`: `linear`, `suave`, `entra`, `sai`, aplicada ao trecho que começa naquela marca). Entre textos o valor muda em degrau. Antes da primeira marca vale a primeira, depois da última vale a última. Vetores como `alvo: [x, y]` são valores fixos.
- `escrito` aparece letra por letra (`inicio`, `velocidade`). `legenda` fica embaixo e também é escrita no ritmo de 30 letras por segundo. Balões têm até 8 palavras.
- `sons`: `em` é o segundo dentro da cena, `som` é o nome de um método de `nucleo/audio.js`. Com `duracao`, o som é ligado com `valor` (padrão `true`) e desligado no fim, como `riscar` e `borracha`.

## Tocador

`tocarAnimacao(animacao, { audio, visual, aoTerminar })` põe uma `div.animacao` por cima do jogo (`estilo.css`), com um `<canvas>` e o botão "pular ▸▸". Funciona igual no computador e no celular.

- A cena anda sozinha. A 8 quadros por segundo o tempo é arredondado para baixo e o quadro é redesenhado, com o traço tremido de novo a cada quadro (`criarPincel` em `kit.js`).
- Um toque, clique ou tecla passa para a próxima cena; na última, termina. ESC e o botão "pular ▸▸" terminam na hora. As teclas não chegam ao menu enquanto a cena toca.
- `aoTerminar("fim" | "pulou")` é chamado uma vez. `parar()` encerra sem chamar nada (usado quando o menu é fechado).
- Os sons respeitam o mudo, porque passam pelo ganho mestre de `Audio`.
- Cenas só tocam no menu. A partida nunca cria uma, então o cronômetro de fase não corre durante elas.

## Kit 2D

Cada função de desenho recebe `(ctx, estado, visual)`. `estado` traz `x`, `y` (pés ou ponto de apoio), `escala`, `rotacao`, `alfa`, `pose` e o que for específico (`olhar`, `segura`, `alvo`, `resposta`, `texto`).

O `visual` tem o formato do sistema de skins e o padrão é `VISUAL_DO_KIT_PADRAO`:

```js
{ personagem: { cabeca: "#fffcf2", cachecol: "#e06666" }, borracha: { corpo: "#f4a7b9", capa: "#4f7cc4" } }
```

O menu passa o padrão. Depois que as skins forem mescladas, basta passar o visual da skin equipada (o que `resolverVisual` devolve) em `tocarCena` de `interface/menu/menu.js`. Chaves que faltarem usam o padrão (`mesclarVisual`).

Poses: Rabisco (`parado`, `danca`, `olhaCima`, `olhaFrente`, `pula`, `corre`, `assustado`, `segura: "estojo"`), Borracha (`bravo`, `preso`, `caida`, `aponta`, `pula`, `pousa`), mão (`segura: "caneta" | "clipe"`).

## Sons novos

Em `nucleo/audio.js`, curtos e sintetizados como `clique` e `folhear`: `tecTec` (caneta), `nhac` (mordida do clipe), `plop`, `sinalDaEscola`, `vitoriaCurta` e `acordeSuave` (reservado para a AN2).

## Marca no progresso

A cena guarda o próprio id (`"an1-clipe"`) na lista `aberturas` de `nucleo/progresso.js`, junto com os ids de capítulo. `cenaVista(id)` e `marcarCena(id)` leem e gravam. O capítulo aponta para a cena com `animacao: "an1-clipe"` em `fases/capitulos.js`.

`app/fluxo.js` tem `aberturaConcluida(capitulos, progresso)`: a abertura só conta como vista se o capítulo foi aberto e, quando há `animacao`, a cena também foi vista. As três entradas usam essa regra: `destinoAoAbrirCapitulo` (tela de capítulos), `destinoAoJogar` (lista de fases) e, como `destinoDaProxima` sempre manda para a abertura, ao terminar o capítulo 4. Quem já zerou o jogo antes da AN1 tem os quatro capítulos antigos em `aberturas` e nenhuma cena, então vê a AN1 ao abrir o capítulo 5 e não vê de novo depois. `abrirAbertura` toca a cena, marca ao fim ou ao pular e só então mostra a página de abertura.

Na tela do capítulo, "rever a história" toca a cena de novo (só para capítulos com `animacao`) e volta para a mesma tela.

## Como acrescentar a AN2

1. Criar `animacoes/cenas/an2Nemtodo.js` com `id: "an2-..."` e as 8 cenas da tabela do roteiro (44 s). Se faltar algum objeto, acrescentar a função em `kit.js` e registrar em `DESENHISTAS`.
2. Registrar em `animacoes/index.js` dentro de `ANIMACOES`.
3. A AN2 toca antes da tela final do capítulo, não na abertura. Quando for ligada, chame `tocarCena(id, aoFim)` do menu no ponto certo do fluxo e use `progresso.cenaVista(id)` para decidir, do mesmo jeito que a AN1. O save de quem já zerou não tem a marca, então a cena toca uma vez.
4. Testar em `apps/web/test/animacoes.test.js`: duração total, balões de até 8 palavras, objetos do kit e sons existentes em `Audio`, e o caso do save que já zerou.
