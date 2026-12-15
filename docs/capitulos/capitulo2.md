# Capítulo 2 — O Recreio

| campo    | valor                                                                  |
| -------- | ---------------------------------------------------------------------- |
| id       | `recreio`                                                              |
| número   | 2                                                                      |
| mecânica | `elastica` (`apps/web/src/mecanicas/elastica.js`)                      |
| cor      | verde-limão de marca-texto, `#a3d900`                                  |
| fases    | `educacao-fisica`, `musica`, `artes` (índices 4, 5 e 6)                |
| código   | `apps/web/src/fases/capitulo2/` e `mecanicas/quique.js`                |
| testes   | `apps/web/test/quique.test.js` e os testes de balanceamento e catálogo |

## História

> Depois da última matéria, Rabisco escorregou para dentro da agenda do recreio.
> No estojo ele achou um marca-texto verde que deixa os traços elásticos.
> A Borracha não desistiu: quique por cima dela!

O capítulo passa no recreio da escola: a quadra de Educação Física, a sala de Música e a sala de Artes. Os perigos do capítulo 1 voltam (tachinhas, bolas lançadas, plataformas que caem, gotejadores, líquidos) e cada sala ganha objetos próprios desenhados à mão: cones, bolas de basquete quicando, cesta, trave, notas que dançam, clave de sol, sustenidos, paletas, potes de guache, cavalete e varal de pincéis.

## Mecânica: marca-texto elástico

### Pincéis

| pincel               | cor       | física   | custo                  | espessura |
| -------------------- | --------- | -------- | ---------------------- | --------- |
| caneta azul          | azul      | estático | 1 (4 de tinta/unid.)   | normal    |
| marca-texto elástico | `#a3d900` | estático | 1,5 (6 de tinta/unid.) | 2,3×      |

Q ou Tab troca o pincel, e o HUD mostra o pincel atual na cor dele. O marca-texto é mais grosso e tem emissão 0,3 (com 0,7 a luz estourava a cor e ele parecia amarelo); a lona da cama elástica usa o mesmo material.

### O quique

- **Qualquer toque por cima quica.** Não dá para andar sobre o marca-texto: pisou, sobe. A regra é simples de ler ("verde é boing") e evita que o marca-texto vire ponte. Para ponte existe a caneta.
- **Altura.** O quique normal sobe 5,2 (o pulo sobe 2,8). Segurando o pulo no contato, o quique forte sobe 6,4. Quem aperta o pulo até 0,15 s depois do boing também ganha o reforço (perde no máximo ~0,3 de altura), então não é preciso adivinhar o quadro exato.
- **Direção.** A normal do traço é medida numa janela de 0,75 unidade em volta do ponto mais próximo dos pés, para ignorar o tremor da mão. Traço quase plano (até ~8°) só lança para cima e o jogador mantém o próprio embalo. Traço inclinado lança na direção da normal sem perder subida: a velocidade vertical é a mesma do quique plano e a lateral é `V·tan(ângulo)`, com o ângulo limitado a 0,6 rad (~34°). No limite, o quique sai a ~11,7 u/s para o lado e voa ~14 unidades na mesma altura.
- **Embalo.** A velocidade lateral do quique inclinado é mantida no ar por `jogador.empurrao` e cai 1,5 u/s². Ela acaba quando o jogador aponta para o outro lado, bate numa parede ou pousa.
- **Contato.** A mecânica roda antes de `jogador.atualizar` (usa o estado do quadro anterior). Ela aceita o contato quando o corpo do chão do jogador é um traço elástico ou, por proximidade, quando um ponto do traço está a até 0,58 do centro dos pés (0,45 acima da sola), pelo menos 0,15 abaixo dele, com normal para cima (y ≥ 0,5) e o jogador sem subir depressa (vy ≤ 8). A proximidade é o que pega quem entra correndo num traço que desce: sem ela, o jogador subia o degrau e passava voando por cima do traço inclinado.
- **Sem quique repetido.** Depois de um quique há 0,2 s de espera.
- **Mola.** O traço é desenhado com malha atualizável; no quique os vértices perto do contato afundam (peso em sino até 1,4 unidade de distância) com amplitude `0,32·e^(−7t)·cos(24t)` por 0,65 s.
- **Boing.** Seno de 110 a 330 Hz com dois harmônicos triangulares e um chiado grave curto, feitos com `audio._tom` e `audio._chiado` dentro de `elastica.js`. O quique forte sai 15% mais agudo. Um respingo verde marca o ponto do contato.

Medido no jogo (passo fixo de 1/60): quique normal 5,16, forte 6,36; o gasto do marca-texto é 6 de tinta por unidade, como a conta prevê.

### Objetos do capítulo que quicam sozinhos

`trampolim` (em `fases/capitulo2/objetos.js`) é uma cama elástica (Educação Física) ou uma mola (Música) com as mesmas alturas do marca-texto: 5,2, ou 6,4 segurando o pulo. Eles ensinam o quique antes de o jogador gastar tinta.

## As fases

Todas têm de 116 a 130 unidades, dois checkpoints e três frascos, como o capítulo 1. Os trechos com `custoPincel: 1.5` são os que pedem o marca-texto. Para cada um, a solução da caneta pelas regras de `docs/balanceamento.md` (rampa a 45° ou ponte) custa mais que a parcela do Difícil, então no Difícil a solução pretendida é o quique.

### Educação Física (`educacao-fisica`)

A quadra: cones, cama elástica, plinto, espaldar, duas bolas de basquete quicando em contratempo, a cesta, o salto em distância e a trave no fim. É o tutorial do capítulo.

| x   | trecho                 | solução pretendida                                                                                        | sem marca-texto                         |
| --- | ---------------------- | --------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| 33  | espaldar de 4,6        | marca-texto plano no chão de 30 a 33, colado ao espaldar: o quique sobe 5,2                               | rampa de 6,5 = 26 de tinta (parcela 22) |
| 62  | cesta, parede de 5,6   | marca-texto plano de 59,5 a 62 e segurar o pulo: o quique forte (6,4) passa pelo aro até o topo           | rampa de 7,9 = 32 de tinta (parcela 19) |
| 76  | salto em distância 9,5 | marca-texto bem inclinado `\` na beirada, de (75; 5,75) a (77,6; 4,25): voa o vão e pousa em 85,5 ou além | ponte de 9,9 = 39 de tinta (parcela 22) |

Antes do primeiro trecho a cama elástica (x 11,4) já leva o jogador ao plinto de 4,5, e as anotações ensinam Q/Tab e "rabisque no chão e pise nele: boing!". Um tracejado verde-claro mostra onde riscar o traço inclinado. Depois do salto vem a reta final com tachinhas, cones e bolas de papel lançadas da trave.

### Música (`musica`)

A sala de Música: pentagramas, uma mola, notas que dançam no ritmo, a clave de sol, um campo de sustenidos, notas soltas que caem e a escada de quiques até o "bravo!".

| x   | trecho                   | solução pretendida                                                                                                        | sem marca-texto                          |
| --- | ------------------------ | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| 52  | clave de sol, 5,8        | marca-texto plano de 49,5 a 52 e segurar o pulo: o forte sobe 6,4                                                         | rampa de 8,2 = 33 de tinta (parcela 19)  |
| 65  | sustenidos de 66 a 81    | pula-pula: marca-texto de 66,6 a 69,1 e outro de 74,5 a 77,5, a 0,9 do chão; cada quique leva ~7 unidades adiante         | ponte de 15 = 60 de tinta (parcela 39)   |
| 98  | escada de quiques até 12 | marca-texto no chão de 98,2 a 100,7 e outro em cima da nota roxa (104; 6,9), de 102,8 a 105,3; no segundo, segurar o pulo | rampa de 12,7 = 51 de tinta (parcela 35) |

Na escada, o segundo quique encosta na parede do degrau em 106 e sobe raspando por ela até o topo; foi o mesmo comportamento usado na cesta de Educação Física. As bolas "0" lançadas do fim caem num buraco em 113–115 antes de chegar à escada, então o pouso depois do quique forte nunca é uma loteria; o buraco é o último pulo da fase.

### Artes (`artes`)

A sala de Artes é a mais difícil: tachinhas logo no começo, o pote de guache azul, paletas que caem, o cavalete com o conta-gotas amarelo, o varal de pincéis e o grande pote de guache rosa.

| x   | trecho                       | solução pretendida                                                                                                 | sem marca-texto                          |
| --- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| 20  | pote de guache azul, 20 a 30 | marca-texto plano a 0,4 sobre a tinta (de 25 a 27,5 para quem pula da borda correndo) e quicar até a borda em 30   | ponte de 10 = 40 de tinta (parcela 19)   |
| 70  | cavalete de 5,8              | marca-texto plano de 67,5 a 70 e segurar o pulo, entre duas gotas do conta-gotas em 68,6                           | rampa de 8,2 = 33 de tinta (parcela 19)  |
| 82  | varal de pincéis, 82 a 88    | **caneta**: ponte reta a 8,3 por baixo dos pincéis; pular ou quicar ali encosta neles                              | é o trecho da caneta                     |
| 100 | grande pote de guache rosa   | marca-texto bem inclinado `\` na beirada, de (99,6; 8,4) a (101,8; 6,4): voa ~14 unidades e pousa por volta de 113 | ponte de 11,2 = 45 de tinta (parcela 22) |

O varal inverte a regra: ali o marca-texto mata (o quique joga o jogador nos pincéis) e a caneta é a resposta. As bolas lançadas no fim caem no buraco de 117,5 a 119,5, longe do pouso do quique inclinado. O guache rosa fica a 5,2, alto o bastante para aparecer na parte de baixo da tela de quem está na beirada.

## Tinta

Números de `tintaDaFase` (mesmo formato da tabela de `docs/balanceamento.md`):

| fase            | dificuldade | inicial | máximo | frascos        | necessidade | oferta | acima do exato |
| --------------- | ----------- | ------- | ------ | -------------- | ----------- | ------ | -------------- |
| Educação Física | Fácil       | 84      | 84     | 84 / 78 / 84   | 51          | 330    | 547%           |
| Educação Física | Médio       | 51      | 51     | 51 / 47 / 51   | 51          | 200    | 292%           |
| Educação Física | Difícil     | 0       | 22     | 22 / 19 / 22   | 51          | 63     | 24%            |
| Música          | Fácil       | 114     | 114    | 78 / 114 / 108 | 78          | 414    | 431%           |
| Música          | Médio       | 74      | 74     | 47 / 74 / 69   | 78          | 264    | 238%           |
| Música          | Difícil     | 0       | 39     | 19 / 39 / 35   | 78          | 93     | 19%            |
| Artes           | Fácil       | 140     | 140    | 78 / 78 / 140  | 72          | 436    | 506%           |
| Artes           | Médio       | 91      | 91     | 47 / 47 / 91   | 72          | 276    | 283%           |
| Artes           | Difícil     | 0       | 51     | 19 / 19 / 51   | 72          | 89     | 24%            |

Cada frasco fica logo antes do trecho que paga, e o terceiro frasco de Artes paga a ponte do varal e o grande pote.

## Validação no jogo

Robôs no Playwright (passo fixo de 1/60, teclado e desenho pelo `desenho` da partida, reta com tremor de ±0,05) jogaram as três fases do começo ao fim no Difícil, no Médio e no Fácil, sem morrer e sem erro no console. No Difícil, gasto / parcela de cada traço:

| fase            | trecho         | traço feito | gasto / parcela |
| --------------- | -------------- | ----------- | --------------- |
| Educação Física | espaldar       | 2,71        | 16,4 / 22       |
| Educação Física | cesta          | 2,39        | 14,4 / 19       |
| Educação Física | salto          | 2,88        | 17,3 / 22       |
| Música          | clave          | 2,37        | 14,2 / 19       |
| Música          | sustenidos     | 2,37 + 3,02 | 32,5 / 39       |
| Música          | escada         | 2,38 + 2,38 | 28,6 / 35       |
| Artes           | pote azul      | 2,39        | 14,4 / 19       |
| Artes           | cavalete       | 2,37        | 14,2 / 19       |
| Artes           | varal (caneta) | 6,49        | 26,0 / 29       |
| Artes           | grande pote    | 2,99        | 17,9 / 22       |

A Borracha do Difícil é o que aperta. Ela apaga o traço inteiro quando encosta em qualquer ponto dele, então a ponte do varal tem 6 unidades (com 10, ela apagava a ponte com o jogador no meio) e o robô a desenha ainda andando pelo cavalete. Na escada de Música o robô desenhou os dois traços parado e a Borracha chegou a 3,4 dele: dá, mas quem desenha devagar deve riscar o traço da nota ainda em cima das notas soltas, que já mostram a nota roxa.

## Limitações

- **Degraus de caneta.** Um traço curto de caneta parado no ar vira degrau, e dois ou três degraus vencem quase qualquer altura ou vão com pouca tinta. Isso já valia no capítulo 1 (as rampas também se trocam por degraus). Os trechos deste capítulo pedem o marca-texto no sentido do orçamento: a rampa ou a ponte da caneta não cabem na tinta do Difícil, e os degraus custam mais tempo de Borracha que um quique. Não há trava que proíba a caneta.
- **No Fácil e no Médio** sobra tinta para resolver tudo com rampas e pontes de caneta. É de propósito.
- **Traço inclinado raso.** Abaixo de ~30° o quique inclinado não leva longe o bastante no salto em distância e no grande pote; a anotação e o tracejado de Educação Física mostram a inclinação certa.
- **Não dá para andar no marca-texto.** Quem desenhar marca-texto como ponte vai quicar; a dica do varal deixa isso claro na hora em que importa.
- **Conta-gotas de Artes.** A espera média pelas gotas é de ~0,75 s (no pior caso 1,5 s); somada ao traço do cavalete, é o ponto em que a Borracha mais encosta antes do varal.
