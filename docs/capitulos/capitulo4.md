# Capítulo 4 — A Contracapa

| campo    | valor                                                                                                   |
| -------- | ------------------------------------------------------------------------------------------------------- |
| id       | `contracapa`                                                                                            |
| número   | 4                                                                                                       |
| mecânica | `giz` (`apps/web/src/mecanicas/giz.js`)                                                                 |
| cor      | laranja de giz de cera, `#f08a24`                                                                       |
| fases    | `historia`, `ingles`, `ultima-pagina` (índices 10, 11 e 12)                                             |
| código   | `apps/web/src/fases/capitulo4/`, `objetos/mecanismos.js`, `objetos/peso.js` e `objetos/clipeGigante.js` |
| testes   | `apps/web/test/peso.test.js` e os testes de balanceamento e catálogo                                    |

## História

> Cansado de fugir, Rabisco resolveu enfrentar a Borracha.
> No fundo do estojo ele achou um giz de cera pesado: o que ele desenha cai de verdade.
> Derrube pesos nos botões, abra os portões e prenda a Borracha de uma vez.

É o último capítulo. Rabisco deixa de só fugir: usa o peso do giz para abrir caminho e, na Última Página, para prender a Borracha num clipe gigante. Ao terminar a fase, o jogo mostra a mensagem final ("A Borracha ficou presa no clipe. O caderno está salvo... até o próximo ano letivo!") e segue para a tela de final do jogo.

## Mecânica: giz de cera pesado

### Pincéis

| pincel             | cor       | física   | custo                  | espessura |
| ------------------ | --------- | -------- | ---------------------- | --------- |
| caneta azul        | azul      | estático | 1 (4 de tinta/unid.)   | normal    |
| giz de cera pesado | `#f08a24` | dinâmico | 1,5 (6 de tinta/unid.) | 2,1×      |

Q ou Tab troca o pincel, e o HUD mostra o pincel atual na cor dele. A caneta continua servindo para pontes e rampas; o giz é o que pesa.

### Como o giz se comporta

- O traço de giz nasce como corpo dinâmico do Havok e cai com a gravidade do jogo. O peso dele é `max(0,5; comprimento × 0,5)`: um traço de 2 pesa 1, um de 3 pesa 1,5 (`massaDoGiz`).
- Enquanto cai, o giz atravessa o jogador (não empurra nem esmaga o Rabisco). Quando para em cima de algo firme, ele "assenta": vira apoio sólido e o jogador pode subir nele.
- Giz que cai para fora da página, abaixo do limite de queda da fase, é removido.
- A Borracha apaga o giz onde ele está de fato no mundo (`desenho.pontosNoMundo`), não onde foi desenhado.

### Mecanismos que reagem ao peso

A lógica pura fica em `objetos/peso.js` e é testada sem Babylon; os modelos ficam em `objetos/mecanismos.js`.

- **Botão de pressão**: soma o peso dos traços de giz sobre ele (`pesoNaZona`) e aperta quando passa do `pesoMinimo` (o padrão é 0,5; o botão HEAVY de Inglês pede 1,4). Pode ter trava (fica apertado) ou não (solta quando o peso sai).
- **Portão**: abre enquanto os botões ligados a ele estão apertados (`todos` exige todos ao mesmo tempo). Não fecha em cima do jogador nem de um traço (`vaoLivre`).
- **Mecanismo ligado**: colunas, ponte levadiça e elevador que se movem por um caminho quando os botões apertam.
- **Balança**: dois pratos; o lado mais pesado desce (`alvoDaBalanca`), e o jogador conta como peso. Não desce em cima do jogador.
- **Portão de contrapeso**: um cesto pendurado; com peso suficiente no cesto, a grade sobe.
- **Clipe gigante** (`objetos/clipeGigante.js`): desce quando o botão final aperta e prende a Borracha.
- Ao voltar a um checkpoint, os mecanismos voltam ao estado salvo nele (`salvar` e `restaurar`), sem varrer o giz que já está no lugar.

## As fases

### História (`historia`)

Egito, Grécia e um castelo medieval. Spawn em -5, saída em 111. Checkpoints em 31 e 74,5; frascos em 19, 37,2 e 76,5.

1. Giz de 3 no botão em 9 segura aberto o portão em 17.
2. Caneta: ponte reta de 20 a 29 sobre o rasgo.
3. Giz derrubado no botão da prateleira em (40,5; 4,6): as colunas gregas sobem no poço.
4. Giz no botão em 89,7, do outro lado do fosso: a ponte levadiça baixa.
5. Dois traços de giz de 2, um em cada botão do pátio (99,6 e 101,9), abrem o portão do castelo em 97. No Difícil, desenhe os dois já da ponte.

### Inglês (`ingles`)

Letras gigantes e balões de fala. Spawn em -5, saída em 116. Checkpoints em 29,5 e 72,5; frascos em 17,5, 58,5 e 74,5.

1. Balança-elevador: giz de 3 (peso 1,5) no cesto DOWN em 8,5, com você no prato UP em 12,5; o prato sobe até a beirada de 5.
2. Caneta: ponte reta de 7,5 do balão HELLO! (44,8) até o balão I'M FINE (52,3).
3. Portão de contrapeso: giz de 2,6 (peso 1,3) no cesto em 64,5 vence a grade de 1,2 e o portão em 69,5 sobe.
4. Botão HEAVY: giz de 3 (peso 1,5; o botão pede 1,4) no botão em 81 abre o portão da estante em 86,5.

### Última Página (`ultima-pagina`)

A tabuada no fim do caderno e o final da história. Spawn em -5, saída em 113. Checkpoints em 34 e 76; frascos em 36,5, 47 e 78,5.

1. Giz de 2,4 (peso 1,2) derrubado no botão da ilha (22,5), no meio do tinteiro, segura o portão em 30,5.
2. Caneta: rampa a 45° do chão em 39,5 até a quina do degrau de 4,5 em 44.
3. Elevador: giz de 3 no botão de 1,4 lá em cima, em (64,5; 8,5), com você no elevador em 59,5; ele sobe até 8,5.
4. Final: giz de 3 na prateleira em (91; 5). O clipe gigante desce, prende a Borracha e o portão final em 98,5 abre.

## Tinta

Cada fase declara os trechos acima em `tinta.trechos` com `custoPincel: 1.5` nos traços de giz, e `nucleo/orcamentoTinta.js` calcula a tinta inicial e os frascos de cada dificuldade a partir deles (veja `docs/balanceamento.md`). Ao reviver num checkpoint, a tinta volta a pelo menos o previsto pelo orçamento naquele ponto, então um giz que a Borracha apagou antes do checkpoint não deixa o jogador sem saída.

## Validação no jogo

O robô do júri (Playwright, passo fixo de 1/60, sem teletransporte) terminou as três fases no Médio e no Difícil: História em 22,4 s, Inglês em 22,8 s e Última Página em 22,1 s no Difícil. Os pisos de tempo do ranking para essas fases (14, 15 e 15 s) ficam abaixo de 75% desses tempos.

## Limitações

- O giz é física de verdade: um traço desenhado torto pode rolar para fora do botão. A solução é desenhar mais perto do botão ou um traço mais curto e reto.
- Os mecanismos voltam ao estado do checkpoint ao reviver, mas plataformas e elevadores que estavam no meio do caminho voltam para a posição salva, não para uma posição de embarque (registrado como issue).
