# Balanceamento das dificuldades

Este documento explica como as três dificuldades são calibradas e como a tinta de cada fase é calculada. Os números saem do código (`apps/web/src/nucleo/dificuldades.js`, `nucleo/orcamentoTinta.js`) e das medições feitas no jogo.

## Números de referência

| o quê                                  | valor                   | de onde vem                              |
| -------------------------------------- | ----------------------- | ---------------------------------------- |
| velocidade do jogador                  | 7 u/s                   | `jogo/jogador.js`                        |
| altura do pulo (pés)                   | 2,8 (use 2,5 com folga) | pulo 12,5 com gravidade 28               |
| alcance do pulo correndo, mesma altura | ~6,2                    | 0,89 s no ar a 7 u/s                     |
| degrau que o jogador sobe sozinho      | até 0,8                 | `_degrauAFrente`                         |
| rampa mais íngreme que ainda é chão    | 60°                     | normal com y > 0,5                       |
| custo do traço                         | 4 de tinta por unidade  | `CUSTO_TINTA_POR_UNIDADE`                |
| largura visível da tela                | ~20 unidades            | traços maiores que ~11 viram dois traços |

Medido no jogo (Playwright com passo fixo de 1/60): um vão de 9 (Português) ou de 8 descendo 1,5 (Matemática) não se pula de jeito nenhum; um vão de 7 na mesma altura (ácido de Ciências) ou de 8 descendo 2 (fim de Desenhos) só se pula saindo da borda no limite do tempo de coyote, um ou dois quadros. Para o orçamento, esses quatro vãos exigem desenho.

## A Borracha

A Borracha anda a `velBorracha` e, quando o jogador está mais de 11 unidades à frente, ganha 0,55 u/s por unidade extra (até 11 u/s). Correndo sem parar, o jogador fica a `11 + (7 − v) / 0,55` dela. Se ele parar (para desenhar ou esperar uma plataforma), a Borracha o alcança em

```
tempo parado = ln(7 / v) / 0,55 + 9,6 / v
```

| dificuldade | velocidade    | distância correndo | tempo parado    | espera inicial | vidas     | reembolso ao desfazer |
| ----------- | ------------- | ------------------ | --------------- | -------------- | --------- | --------------------- |
| Fácil       | 3,6           | 17,2               | 3,9 s           | 4 s (era 3,5)  | 5 (era 3) | 100%                  |
| Médio       | 4,6           | 15,4               | 2,9 s           | 3 s (era 2,5)  | 3         | 50%                   |
| Difícil     | 5,4 (era 5,6) | 13,9               | 2,3 s (era 2,1) | 3 s (era 2)    | 3         | 100%                  |

Por que esses valores:

- **Velocidade.** Com a tinta do Difícil contada, errar um traço custa tempo (desfazer e redesenhar), não tinta, então o Difícil precisa deixar um pouco mais de tempo parado. O trecho mais longo de desenhar é a ponte dos planetas, em dois traços com uma caminhada no meio: simulando a perseguição, cada traço tem de sair em 1,19 s com a Borracha a 5,6, em 1,28 s a 5,4 e em 1,69 s no Médio. A 5,4 a Borracha continua a 77% da velocidade do jogador, bem acima do Médio.
- **Espera inicial.** Desenhos começa com o carrinho sobre a lava, que não reinicia nem espera o jogador. Um robô no jogo (corre até a borda, embarca na primeira janela, salta no fim) mostrou: Difícil 5,6 com 2 s de espera é pego aos 6,2 s; 5,4 com 2,5 s também; 5,4 com 3 s passa com 2,3 unidades de folga; o Médio (4,6 com 2,5 s) passava com 3,3. A espera do Médio e do Difícil fica em 3 s e a do Fácil em 4 s. Ao reviver, a partida continua usando `min(espera, 1,8)`.
- **Vidas.** O Fácil é o modo de quem está aprendendo a desenhar correndo, então ganha 5. Médio e Difícil ficam com 3: o Difícil já é difícil pela Borracha e pela tinta, e com menos vidas os trechos de espera (abaixo) viravam sorte. `jogo/partida.js` lê `dif.vidas` (com `VIDAS` de `nucleo/regras.js` como padrão).
- **Reembolso ao desfazer.** No Difícil não existe tinta sobrando, então desfazer devolve tudo: sem isso, um único traço errado tornaria a fase impossível. No Médio desfazer devolve metade, e a folga de 50% do Médio cobre exatamente refazer o maior traço uma vez (o teste confere `folga ≥ 1 − reembolso`). No Fácil devolve tudo.

## Orçamento de tinta por trecho

### O bloco `tinta` de cada fase

Cada fase declara os trechos que **exigem** desenho, na ordem em que aparecem:

```js
tinta: {
  trechos: [
    { x: 12, comprimento: 9, nota: "ponte reta sobre o rasgo, da borda em 12 até 21" },
    { x: 32, comprimento: 5.7, nota: "rampa a 45° do chão em 28 até a quina do degrau de 4 em 32" },
  ],
},
```

- `x`: onde o jogador está quando precisa desenhar (a borda do vão ou o pé do degrau). Frascos com `x` menor contam para o trecho; um frasco no mesmo `x` não conta.
- `comprimento`: comprimento em unidades do traço da solução pretendida, medido na geometria da fase (o módulo multiplica por `CUSTO_TINTA_POR_UNIDADE`).
- `nota`: a solução pretendida, curta, para quem for mexer na fase depois.
- `custoPincel` (opcional): multiplicador do pincel, para um capítulo em que o trecho precisa de um pincel mais caro.

Como medir a solução pretendida:

- **Ponte**: reta de borda a borda (use `Math.hypot` quando as bordas têm alturas diferentes). Vale para vãos que não se pulam com folga: mais de ~6 na mesma altura.
- **Rampa**: reta a 45° do chão (ou do ponto de apoio mais alto, como o 7 de Matemática) até a quina de cima, para degraus maiores que 2,8.
- **Atalho por causa da Borracha**: se o caminho sem desenho depende de esperar ou andar numa plataforma móvel por mais tempo do que a Borracha do Difícil permite, o desenho que substitui a espera entra como trecho (é o caso dos planetas de Ciências).
- Não entram: barreiras contra bolas de papel, guarda-chuva contra o ácido, atalhos opcionais. Para isso o Fácil e o Médio têm reserva.

### As fórmulas

`nucleo/orcamentoTinta.js` é puro (sem Babylon):

```
custo(trecho)       = comprimento × 4 × (custoPincel ou 1)
necessidade(trecho) = arredonda para cima(custo × (1 + folga) + folgaFixa)
grupo 0             = trechos antes do primeiro frasco
grupo k             = trechos depois do frasco k e antes do frasco k + 1 (frascos em ordem de x)
inicial             = soma das necessidades do grupo 0 + reserva
frasco k            = soma das necessidades do grupo k + reserva
máximo da barra     = maior entre a inicial e os frascos (no mínimo 1)
começa cheio        = no Fácil e no Médio a tinta inicial é o máximo da barra
```

| perfil  | folga | folgaFixa        | reserva          | começa cheio |
| ------- | ----- | ---------------- | ---------------- | ------------ |
| Fácil   | 100%  | 8 (2 unidades)   | 40 (10 unidades) | sim          |
| Médio   | 50%   | 4 (1 unidade)    | 20 (5 unidades)  | sim          |
| Difícil | 10%   | 2 (meia unidade) | 0                | não          |

Por que: ninguém desenha a reta perfeita. No jogo, uma reta com 0,25 de sobra em cada ponta e um leve tremor gasta de 5% a 12% a mais que a reta exata (medido nas oito soluções abaixo). A folga relativa cobre o tremor e a fixa cobre as pontas. No Difícil isso dá de 16% a 21% acima do mínimo em cada fase; o teste exige que fique entre 10% e 25%. O Médio cobre um traço refeito com reembolso de 50% mais 5 unidades de traço livre entre frascos (barreira, guarda-chuva). O Fácil cobre dois traços inteiros e 10 unidades livres. A barra máxima é a maior parcela, então no Difícil não dá para acumular tinta de um trecho para o outro além da folga.

### A garantia

`simularOrcamento` percorre a fase da esquerda para a direita com checkpoints, trechos e frascos ordenados por x (no mesmo x: checkpoint, depois trecho, depois frasco) e supõe o pior caso: o jogador gasta toda a folga de cada trecho e toda a reserva logo depois de cada frasco. Em cada trecho a tinta disponível tem de ser pelo menos a necessidade. Depois, para cada checkpoint, refaz o percurso a partir da tinta salva nele, como a partida faz ao morrer (tinta do checkpoint, frascos pegos depois dele voltam, traços feitos depois dele somem). Como o máximo da barra é pelo menos cada frasco, sobrar tinta antes de um frasco nunca atrapalha: depois de pegá-lo o jogador tem no mínimo o valor do frasco.

### Tabela final

Necessidade é o custo exato das soluções pretendidas; oferta é inicial + frascos.

| fase       | dificuldade | inicial | máximo | frascos       | necessidade | oferta | acima do exato |
| ---------- | ----------- | ------- | ------ | ------------- | ----------- | ------ | -------------- |
| Português  | Fácil       | 120     | 120    | 94 / 40 / 40  | 58,8        | 294    | 400%           |
| Português  | Médio       | 78      | 78     | 59 / 20 / 20  | 58,8        | 177    | 201%           |
| Português  | Difícil     | 42      | 42     | 28 / 0 / 0    | 58,8        | 70     | 19%            |
| Matemática | Fácil       | 114     | 114    | 84 / 40 / 114 | 50,4        | 352    | 598%           |
| Matemática | Médio       | 74      | 74     | 51 / 20 / 74  | 50,4        | 219    | 335%           |
| Matemática | Difícil     | 0       | 39     | 22 / 0 / 39   | 50,4        | 61     | 21%            |
| Ciências   | Fácil       | 194     | 194    | 194 / 100     | 126,4       | 488    | 286%           |
| Ciências   | Médio       | 134     | 134    | 134 / 63      | 126,4       | 331    | 162%           |
| Ciências   | Difícil     | 33      | 83     | 83 / 31       | 126,4       | 147    | 16%            |
| Desenhos   | Fácil       | 115     | 115    | 88 / 115 / 40 | 53,2        | 358    | 573%           |
| Desenhos   | Médio       | 74      | 74     | 54 / 74 / 20  | 53,2        | 222    | 317%           |
| Desenhos   | Difícil     | 0       | 39     | 24 / 39 / 0   | 53,2        | 63     | 18%            |

Antes, o Difícil dava 66 em Português, 19 em Matemática, 54 em Ciências e 18 em Desenhos. Em Matemática e Desenhos isso mal pagava meia ponte; em Ciências não havia tinta para os planetas. No Difícil, um frasco com 0 fica escondido, e Matemática e Desenhos começam sem tinta, porque o primeiro desenho vem depois do primeiro frasco.

### Soluções pretendidas e validação no jogo

Cada solução foi desenhada no jogo, no Difícil, com o mouse do Playwright (reta com 0,25 de sobra em cada ponta e tremor de 0,07), e o jogador atravessou em seguida. "Gasto" é o que a barra perdeu; "parcela" é a necessidade do trecho no Difícil.

| fase       | trecho | solução                                                              | reta | traço feito | gasto / parcela |
| ---------- | ------ | -------------------------------------------------------------------- | ---- | ----------- | --------------- |
| Português  | x 12   | ponte de 12 a 21                                                     | 9    | 9,50        | 38,0 / 42       |
| Português  | x 32   | rampa (28; 0) → (32; 4)                                              | 5,66 | 6,17        | 24,7 / 28       |
| Matemática | x 28   | rampa de cima do 7, (26,9; 3,4) → (30; 6,5)                          | 4,38 | 4,90        | 19,6 / 22       |
| Matemática | x 96   | ponte (96; 7) → (104; 5,5)                                           | 8,14 | 8,65        | 34,6 / 39       |
| Ciências   | x 12   | ponte de 12 a 19 sobre o ácido                                       | 7    | 7,50        | 30,0 / 33       |
| Ciências   | x 60   | ponte em dois traços por baixo do Sol, (60; 2) → (69; 2,3) → (78; 4) | 18,1 | 18,95       | 75,8 / 83       |
| Ciências   | x 90   | rampa (85,5; 4) → (90; 8,5)                                          | 6,36 | 6,87        | 27,5 / 31       |
| Desenhos   | x 40   | rampa (36,5; 0) → (40; 3,5), depois do giz                           | 4,95 | 5,46        | 21,8 / 24       |
| Desenhos   | x 88   | ponte (88; 8) → (96; 6)                                              | 8,25 | 8,75        | 35,0 / 39       |

A ponte dos planetas precisa passar por baixo do Sol: a reta direta (60; 2) → (78; 4) deixa o jogador a 1,52 do centro do Sol aos 68,5 e ele morre (o raio de dano é 1,55). Com o ponto do meio em 2,3 ele passa a 2,15 do Sol, e os planetas que cruzam a ponte não o derrubaram em três horários diferentes.

O frasco 1 de Ciências saiu de (21,5; 1,2) para (58,5; 3,2), logo antes da travessia dos planetas. No lugar antigo, o Difícil entregava a tinta dos planetas antes dos elétrons, e quem a gastasse ali chegava aos planetas sem tinta. Os outros frascos já ficavam logo antes do trecho que pagam.

### Trechos de espera que não entram no orçamento

Estes trechos têm solução sem desenho e foram conferidos contra a Borracha do Difícil, com o modelo de perseguição acima e robôs no jogo:

- **Carrinho na lava (Desenhos)**: passa no Difícil com a espera inicial de 3 s (ver acima). Ao reviver, o carrinho continua de onde estava, então a janela de embarque vira questão de sorte. Fica registrado como limitação.
- **Sinal de menos (Matemática)**: logo no começo, protegido pela espera inicial.
- **Sinal de mais e pontos da divisão (Matemática)**: um braço passa a cada 1,4 s; os pontos só caem depois de pisados.
- **Elevador "=" (Matemática)**: a pior espera é ~2,6 s, mais do que os 2,3 s do Difícil na primeira passada, mas o checkpoint em 72 fica logo antes e, ao reviver, sobram ~4 s.
- **Elétrons (Ciências)**: o trecho de espera mais apertado do Difícil. A volta até o alto da órbita leva ~3 s com pouco avanço em x; o robô chegou ao ponto de saída com a Borracha a 4,6 e a 5,0, mas a 5,4 só quando embarcou assim que chegou. Só dá certo chegando numa boa fase da órbita, ou revivendo no checkpoint em 30,5, que fica logo antes. Uma ponte que desviasse dos elétrons precisaria cruzar a órbita (eles atravessam qualquer reta entre as bordas) e custaria ~61 de tinta, então ficou fora do orçamento. Sugestão para quem mexer na fase: órbita mais rápida ou elétrons maiores.
- **Planetas (Ciências)**: entram no orçamento. A volta no planeta leva ~4 s avançando ~2 u/s. Com a Borracha a 4,6, o robô só chegou ao ponto de saída quando embarcou sem esperar; a 5,0 e a 5,6, morreu em cima do planeta mesmo embarcando na hora.
- **Dragão, gotejadores, vulcão, foguete**: esperas de até 1,4 s ou percursos que avançam rápido; cabem nos 2,3 s.

## Como fazer uma fase nova

1. Monte a fase e jogue no Médio sem desenhar nada. Cada lugar em que isso for impossível vira um trecho.
2. Para cada trecho, meça a solução pretendida pelas regras acima e escreva `{ x, comprimento, nota }` no bloco `tinta.trechos`.
3. Se o caminho sem desenho depende de esperar uma plataforma móvel, compare a espera com o tempo parado do Difícil (2,3 s). Se não couber, o desenho que substitui a espera também vira trecho.
4. Ponha os frascos no caminho (o jogador passa a menos de 1,1 do centro) e, de preferência, logo antes do trecho que eles pagam.
5. Rode `npm test`: `test/balanceamento.test.js` percorre `FASES` inteira, então a fase nova já é testada nas três dificuldades, voltando de cada checkpoint.
6. Desenhe no jogo a solução do Difícil e confira que sobra tinta.

## Testes

- `apps/web/test/orcamentoTinta.test.js`: o módulo com casos pequenos (grupos por frasco, frascos fora de ordem, empate de x, reserva, barra cheia, corte no máximo, falha quando o frasco vem depois do trecho, retorno ao checkpoint).
- `apps/web/test/balanceamento.test.js`: para cada fase de `FASES` e cada dificuldade, a simulação não acusa falta de tinta (na ida e voltando de cada checkpoint, inclusive chegando ao checkpoint com 5 de tinta a menos que o previsto); no Difícil a oferta não passa da soma das necessidades e fica entre 10% e 25% acima do exato quando a fase pede pelo menos 10 unidades de traço; e a tinta não aumenta do Fácil para o Difícil. As fases importam o Babylon, mas o import roda no Node sem problema (os módulos só criam malhas quando `especiais(scene, ctx)` é chamado), então os testes usam `FASES` direto.

## Limitações conhecidas

- O checkpoint salva a tinta do momento, e ao reviver a partida devolve `min(máximo, max(tinta salva, tinta prevista naquele checkpoint))` (`tintaAoReviver` e `tintaPrevistaNosCheckpoints`). Quem desperdiçou tinta antes dele (por exemplo, traços apagados pela Borracha, que não devolvem tinta) volta com pelo menos o que o orçamento previa ali, então nunca fica preso sem tinta para o trecho seguinte; quem economizou mantém a sobra.
- As plataformas móveis não reiniciam ao reviver. A janela do carrinho de Desenhos depois de uma morte é sorte.
- Os elétrons de Ciências no Difícil dependem de chegar na hora certa (ver acima).
- O modelo supõe que o jogador passa pelos frascos em ordem de x e que todo frasco com tinta obrigatória está no caminho. Isso vale para as quatro fases de hoje.
