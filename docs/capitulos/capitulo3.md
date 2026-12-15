# Capítulo 3 — A Feira de Ciências

| campo    | valor                                            |
| -------- | ------------------------------------------------ |
| id       | `feira`                                          |
| número   | 3                                                |
| mecânica | `vento` (`apps/web/src/mecanicas/vento.js`)      |
| pincéis  | só a caneta azul (`PINCEL_CANETA`)               |
| fases    | Geografia, Física e Química (`fases/capitulo3/`) |
| cor      | `#5bb5e8` (azul-céu)                             |

## História

> Quicando de página em página, Rabisco caiu no caderno da feira de ciências.
> Ventiladores, secadores e cata-ventos sopram para todo lado.
> Use o vento a seu favor e desenhe paredes para se proteger dele.

O capítulo ensina uma ideia só: **o vento empurra o Rabisco, mas não atravessa os traços**. Cada fase tem pelo menos um trecho em que a corrente é a única saída (aproveitar) e um em que ela mata se o jogador não desenhar um anteparo (proteger).

## A mecânica de vento

### Arquivos

| arquivo                       | o que faz                                                                                           |
| ----------------------------- | --------------------------------------------------------------------------------------------------- |
| `mecanicas/correntes.js`      | matemática pura das correntes (sem Babylon): área, desbote, ciclo, soma do vento, amostras do corpo |
| `mecanicas/vento.js`          | a mecânica: instala as fontes, aplica o vento no jogador e nas bolas de papel, som e morte nas pás  |
| `objetos/ventiladores.js`     | modelos das fontes: ventilador, exaustor, secador, nuvem, béquer e gêiser, com luz de aviso         |
| `objetos/linhasDeVento.js`    | linhas de vento rabiscadas e fumaça (partículas com `BLENDMODE_STANDARD`) que param nos obstáculos  |
| `fases/capitulo3/objetos.js`  | pêndulo (Física) e frasco de gás tóxico (Química)                                                   |
| `fases/capitulo3/doodles.js`  | rabiscos de fundo do capítulo (rosa dos ventos, roldana, erlenmeyer…) via `materialDeCanvas`        |
| `apps/web/test/vento.test.js` | testes da parte pura e das correntes das três fases                                                 |

### Como a fase declara uma corrente

```js
correntes: [
  { tipo: "ventilador", x: 15.5, y: 1.35, direcao: [0, 1], alcance: 7.5, largura: 2.6, forca: 10,
    ciclo: { ligado: 2.4, desligado: 1, aviso: 0.8 } },
],
```

- `tipo`: `ventilador`, `secador`, `exaustor`, `vapor` ou `nuvem`. Define os padrões e o modelo; `modelo` troca só o desenho (`bequer`, `geiser`).
- `x, y`: a boca da fonte. `direcao`: para onde o ar vai (é normalizada).
- `alcance` e `largura`: um retângulo que começa na boca. O vento vale inteiro até 75% do alcance e até 60% da meia largura, e cai em linha reta até zero nas pontas.
- `forca`: velocidade do ar em u/s (o jogador anda a 7).
- `puxa`: inverte o sentido (padrão do exaustor: o ar vai para a fonte).
- `ciclo` (opcional): `ligado` e `desligado` em segundos, `aviso` (padrão 0,8 s: a luz pisca amarela e a fonte treme antes de ligar) e `fase`. Liga em 0,3 s e desliga em 0,35 s.
- `mortal` (opcional): raio em volta da boca em que as pás matam quando a fonte está ligada.
- Visuais opcionais: `raio`, `cor`, `suporte`, `solido` (caixa invisível de colisão sob o ventilador de chão), `tamanho`, `escala`.

Padrões por tipo:

| tipo       | força | alcance | largura | puxa |
| ---------- | ----- | ------- | ------- | ---- |
| ventilador | 8     | 10      | 2,4     | não  |
| secador    | 9     | 7       | 1,6     | não  |
| exaustor   | 7     | 8       | 2,4     | sim  |
| vapor      | 9     | 8       | 2       | não  |
| nuvem      | 7     | 12      | 4       | não  |

### O que bloqueia o vento

Para cada ponto que recebe vento, `vento.js` lança um raio de física (máscara 1: cenário e traços) da boca da fonte, na mesma faixa lateral do ponto, até o ponto. Se o raio bate em algo, aquela fonte não sopra ali. Por isso uma parede desenhada na frente da nuvem cria uma "sombra de vento" exatamente do tamanho dela, e o chão e as plataformas também cortam as correntes. As linhas de vento fazem o mesmo: cada faixa mede de novo, a cada 0,12 s, até onde vai livre, e as partículas morrem ali.

### Como o vento age no Rabisco

O corpo é amostrado em três alturas (−0,45, 0 e +0,45 em volta do centro) e o vento é a média delas. A mecânica soma esse vetor em `jogador.vento` a cada quadro; `jogo/jogador.js` lê e zera:

- **Horizontal**: o vento desloca o alvo do controle (`eixo × 7 + vento.x`), e o jogador chega lá com a aceleração normal dele (60 no chão, 32 no ar). Correndo a favor de um vento de 6, ele corre a 13; parado, é levado a 6; contra, avança a 1. Vale igual no chão e no ar, então o vento é previsível.
- **Vertical** (só no ar): arrasto proporcional `10 × min(1, |vento.y| / 4)` puxando a velocidade vertical para a do ar. Isso dá uma flutuação estável no topo das correntes de subida, onde o vento enfraquece até equilibrar a gravidade.
- **Decolagem**: se o vento vertical suavizado passa de 5, o jogador sai do chão (ventilador de chão, vapor, exaustor).
- O vento é suavizado (resposta 8/s no horizontal e 16/s no vertical) para não dar trancos ao entrar e sair das correntes, e é zerado ao reviver.

Sem vento (`jogador.vento` zero) o controle é idêntico ao de antes.

### Bolas de papel e outros objetos

As bolas dos lançadores (`bolaPapel`, `zero`) também são sopradas, com arrasto 1,6 em direção à velocidade do ar. A mecânica publica `scene.metadata.vento = { ventoEm(x, y, out), estados, correntes }`, que o frasco de gás da Química usa para as bolhas desviarem com as correntes.

### Som

Um ruído em laço (o `audio.ruido` do núcleo, com passa-banda) que fica mais alto quando o Rabisco está dentro de uma corrente, um sopro curto (`audio._chiado`) quando uma fonte perto liga e tiques de aviso enquanto a luz pisca. Tudo fica em `vento.js`, sem mexer em `nucleo/audio.js`, e silencia fora do estado `jogando`.

## As fases

As três fases têm 106–112 unidades, dois checkpoints e dois frascos. A tinta segue `docs/balanceamento.md`:

| fase      | trecho                     | comprimento | custo | Difícil (exato + 10% + 2) |
| --------- | -------------------------- | ----------- | ----- | ------------------------- |
| Geografia | parede contra a tempestade | 5,4         | 21,6  | 26                        |
| Geografia | rampa final                | 5,1         | 20,4  | 25                        |
| Física    | forro sob o ventilador     | 6           | 24    | 29                        |
| Física    | rampa final                | 5,7         | 22,8  | 28                        |
| Química   | tampa sob o exaustor       | 6,2         | 24,8  | 30                        |
| Química   | rampa final                | 5           | 20    | 24                        |

### Geografia (tutorial)

Papel liso, cor ocre, rabiscos de rosa dos ventos, montanhas, barco, globo e mapa. O mar (líquido azul) mata. Uma tachinha em 0, antes da nuvem, aquece o pulo.

1. **Vento a favor** (aproveitar): uma nuvem em 3 sopra para a direita (força 6, alcance 24). Sem ela o vão de 14 a 23,5 (9,5 unidades) não se pula; correndo no vento o Rabisco vai a 13 u/s e o pulo da borda cai em ~25. Checkpoint em 27,5.
2. **Gêiser** (aproveitar): o paredão de 7 em 37 só se sobe entrando no gêiser em 35,6 (força 10), flutuando no topo e indo para a direita. Frasco em 47,2.
3. **Tempestade** (proteger): uma nuvem em (62; 6,6) sopra para baixo e para a esquerda (força 11) sobre duas ilhotas no mar. Sem proteção ela joga o Rabisco na água. Solução: uma parede inclinada na boca da nuvem, de (59,3; 6,9) até (64,4; 5,3), e atravessar as ilhotas com pulinhos. Checkpoint antes, em 54,8.
4. **Rampa**: depois do frasco em 70, duas tachinhas juntas (um pulo longo passa as duas) e a rampa a 45° de (82,4; 1) até a quina (86; 4,6). Um lançador no fim do degrau de cima (104,5) rola bolas para a esquerda: elas caem da quina e descem a rampa, então suba logo depois que uma passar.

### Física

Papel quadriculado, cor laranja, rabiscos de maçã, roldana, balões e pêndulo.

1. **Ventilador de chão** (aproveitar): em 15,5, liga 2,4 s e desliga 1 s, com luz amarela antes de ligar. Pule no ar quando estiver ligado para subir ao degrau de 5,2. Desligado, cai-se de volta no chão (sem perigo).
2. **Pêndulo**: um peso que balança sobre o caminho (período 2,8 s). Passe logo depois que ele cruzar o meio indo para a esquerda; correndo sem parar, 41% dos momentos de saída passam.
3. **Ventilador de teto** (proteger): em (38,6; 10,6), sopra para baixo com força 10 (3 s ligado, 0,7 s desligado) sobre duas plataformas pequenas. Ligado, ele esmaga qualquer pulo e o Rabisco cai no buraco. Solução: um forro horizontal de (35,6; 10) a (41,6; 10) e três pulinhos curtos. Uma janela desligada não basta para atravessar tudo; sem forro é preciso parar na primeira plataforma durante um ciclo ligado inteiro, o que a Borracha do Difícil não deixa: por isso o forro entra como trecho de tinta.
4. **Ventilador de parede** (aproveitar): em 53,1, sopra para a direita (força 6, alcance 20) sobre um vão de 9,5. Corra no vento e pule da borda em 60 para cair em ~72.
5. **Rampa e secador**: frasco em 75, duas tachinhas juntas (um pulo longo passa as duas), rampa de (82; 3) a (86; 7). No fim, um secador encostado na parede (força 10, 1,8 s ligado e 1,8 s desligado) sopra contra a saída: passe quando ele desligar.

### Química (a mais difícil)

Papel pautado, cor roxa, rabiscos de erlenmeyer, molécula, bico de Bunsen e elemento. O ácido mata.

1. **Béquer de vapor** (aproveitar): o primeiro buraco de ácido (12 a 18,6) só se atravessa parando dentro do vapor de 15,3, subindo e indo para a direita até o degrau de 5,5. Correndo direto, o vapor não dá altura para o degrau. Checkpoint em 21, tachinha em 28, frasco em 32,6.
2. **Exaustor** (proteger): em (38,7; 11,6), puxa para cima com força 13 sobre duas plataformas acima do ácido; as pás matam num raio de 1,6. Sem proteção, ou mesmo correndo, o Rabisco é sugado para as pás. Solução: uma tampa horizontal de (35,6; 10,2) a (41,8; 10,2) e pulinhos até o degrau de 6.
3. **Gás tóxico**: um frasco em 51,5 solta uma bolha a cada 1,5 s. Passe por baixo logo depois que uma bolha sair; pular por cima é pior. Checkpoint antes, em 46,5.
4. **Cadeia de vapores** (aproveitar): o lago de ácido de 58 a 74,8 (superfície em 2,8) tem três béqueres com a boca em 3,6 (x 61,2, 66,6 e 71,8). O do meio ferve 2,5 s e para 0,9 s. Quem entra no primeiro logo que o do meio acende a luz amarela atravessa os três segurando para a direita; quem chega no do meio apagado cai no ácido.
5. **Rampa**: frasco em 80, tachinha em 85, rampa de (88,5; 6) a (92; 9,5) e uma tachinha final em 98,5.

## Verificação no jogo

Robôs em Playwright (passo fixo de 1/60, Difícil, tinta real dos frascos, sem trapaça) completaram as três fases sem perder vida: Geografia em 18,8 s, Física em 20,6 s e Química em 21,2 s de jogo, com a Borracha a 4–11 unidades atrás nos piores pontos. Também foram conferidos:

- sem anteparo, a tempestade, o ventilador de teto e o exaustor matam; com o traço da solução o vento no corpo vai a zero;
- sem a corrente certa (vapor do meio apagado, correndo direto pelo primeiro vapor da Química) o jogador cai, e sem forro uma janela desligada do ventilador de teto não basta;
- nenhum erro no console.
