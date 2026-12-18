# Capítulo 5 — A Prova Final

| campo    | valor                                                                                                                   |
| -------- | ----------------------------------------------------------------------------------------------------------------------- |
| id       | `prova`                                                                                                                 |
| número   | 5                                                                                                                       |
| mecânica | cada fase usa um pincel que já existe; no menu aparece "Marcar a resposta" (`mecanicaNoMenu`)                           |
| cor      | vermelho de correção, `#d64545`                                                                                         |
| fases    | `multipla-escolha` (índice 13); `dissertativa` e `questao-bonus` entram na onda 1b                                      |
| código   | `apps/web/src/fases/capitulo5/`, `objetos/marcarResposta.js` e `objetos/respostas.js`                                   |
| testes   | `apps/web/test/respostas.test.js`, `packages/compartilhado/test/fases.test.js` e os testes de catálogo, fluxo e ranking |
| estado   | fase em teste (`FASES_EM_TESTE`): jogável, com recorde local, fora do ranking                                           |

## História

> O dono do caderno precisou do clipe para prender a prova, e a Borracha escapou.
> Agora ela quer apagar a prova final inteira.
> Cada questão pede um pincel do estojo.

Começa logo depois da Última Página. O roteiro completo da continuação (desfecho da Borracha, capítulos 6 a 8 e as animações) foi aprovado pelo tribunal de agentes e pelo dono do projeto; o capítulo 5 entra em duas ondas:

- **1a**: fases em teste, marcar a resposta, Múltipla Escolha e a animação do clipe (AN1) na abertura do capítulo.
- **1b**: Dissertativa (elástica), Questão Bônus (caneta), a animação "Nem todo rabisco é erro" (AN2), as falas novas da Borracha e os textos de final ("Fim do ano letivo!").

## Papel de prova

`papel: "prova"` usa `texturaProva` (`cena/papel.js`): folha branca com pauta fina. Os enfeites da prova ficam em `fases/capitulo5/prova.js`:

- `campoDoCabecalho`: os riscos de Nome, Turma e Data, que servem de plataforma (o de Data é só desenho).
- `carimbo`: o carimbo "PROVA FINAL", gasto como carimbo de verdade (`desenharCarimbo`).
- `letreiro`: a letra da resposta certa em cima de cada porta e o "fim" no portão final.

## Marcar a resposta

Não é um pincel novo: é um objeto de fase (`objetos/marcarResposta.js`), que funciona com qualquer mecânica. A regra pura fica em `objetos/respostas.js` e é testada sem Babylon.

- Cada questão tem bolinhas `a`, `b`, `c`, `d` em fila. A bolinha certa tem um preenchimento fantasma hachurado, para o jogador achar a resposta mesmo sem saber.
- Um traço marca a bolinha quando a **ponta final** dele termina a até 0,75 do centro (`ALCANCE_DA_MARCA`). O começo do traço não conta. Uma bolinha marcada fica pintada de azul com um certo ou um X vermelho e não desmarca.
- Marcar a certa aperta o "botão" da porta da sala (`portao` com `trava`). Marcar uma errada abre o alçapão daquela bolinha na laje: quem estiver em cima cai no desvio de baixo, com tachinhas no fim. É a pegadinha.
- Cada bolinha se comporta como botão (`pressionado`), então portões e mecanismos de `objetos/mecanismos.js` ligam nela sem código novo.
- Ao voltar a um checkpoint, as respostas voltam ao estado salvo nele (`salvar` e `restaurar`).

`fases/capitulo5/sala.js` monta uma sala de questão a partir de um x: degrau, laje com os alçapões das erradas, muro com a letra certa e o portão. `planoDaSala` devolve as medidas da sala (laje, bolinhas, portão, tachinhas) para a fase posicionar o resto.

## As fases

### Múltipla Escolha (`multipla-escolha`)

Mecânica da fase: `vento` (caneta azul e as correntes da própria fase). Spawn em -5, saída em 169. Checkpoints em 58 e 134; frascos em 59,5, 96 e 135,5.

1. Cabeçalho: pule nos riscos de Nome e Turma até a primeira sala.
2. Sala 1 (22), "Quanto é 7 × 8?": traço curto na bolinha b (56). Depois, ponte reta de caneta de 47 a 56 sobre o rasgo.
3. Sala 2 (60), "Qual palavra é um verbo?": traço na bolinha c (pular). Depois, rampa a 45° de (83,4; 0) até a quina da prateleira em (88; 4,6).
4. Sala 3 (98), "O que gira um cata-vento?": traço na bolinha a (o vento). O ventilador em 122,5 sopra para cima e leva até a prateleira de 8, sem tinta.
5. Sala 4 (137), "O que pesa mais: 1 kg de algodão ou 1 kg de ferro?": traço na bolinha d (os dois igual). Pise no botão de 1 kg em 160 ("você também pesa!") e o portão final em 164 abre.

## Fases em teste

Uma fase nova entra primeiro em `FASES_EM_TESTE` (`packages/compartilhado/src/fases.js`). Ela é jogável e guarda recorde local, mas não abre partida no servidor, não aparece na tela de ranking e o fim de fase mostra "fase em teste: fica fora do ranking por enquanto, o tempo fica salvo neste aparelho". A fase só passa para `FASES_OFICIAIS`, com piso de tempo, quando o robô medir os tempos, e isso espera a issue #22.

## Tinta

Os trechos de `tinta.trechos` são os quatro traços acima: as marcas custam pouco (um traço de ~1,2), a ponte e a rampa são os gastos grandes. `nucleo/orcamentoTinta.js` calcula a tinta inicial e os frascos de cada dificuldade a partir deles (veja `docs/balanceamento.md`).

## Validação no jogo

O robô (Playwright, passo fixo de 1/60, sem teletransporte) marca as quatro respostas, desenha a ponte e a rampa, sobe no vento e pisa no botão final. Ele terminou a Múltipla Escolha com as 3 vidas no Médio (27,97 s, 76 de tinta sobrando) e no Difícil (27,93 s, 7 de tinta sobrando). As capturas e o roteiro do robô ficam em `capturas/capitulo5/` nos arquivos do projeto.

## Limitações

- Enquanto a onda 1b não chega, a Múltipla Escolha é a última fase do jogo: o texto de vitória ainda diz "Última página!" e a tela final usa a mensagem provisória da fase. A onda 1b troca para "Prova entregue!" e "Fim do ano letivo!".
- Uma resposta errada não desmarca. Quem errou ainda pode marcar a certa, mas precisa contornar o alçapão aberto.
