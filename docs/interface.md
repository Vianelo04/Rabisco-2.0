# Interface do Rabisco 2.0

Tudo o que o jogador vê fora da fase: menu, capítulos, história, fim de fase, ranking, perfil, créditos e final. O visual segue o caderno: papel creme, grafite, caneta azul e a fonte Patrick Hand.

## Telas

```
capa ──► dificuldade ──► capítulos ──► abertura do capítulo* ──► tela do capítulo ──► partida
 │                           ▲                                        │                  │
 ├─ ranking                  └────────────── ← capítulos ─────────────┘                  │
 ├─ perfil                                                                               ▼
 ├─ skins
 └─ créditos                                                   fim de fase ─► próxima fase
                                                                    │         (ou abertura do próximo capítulo*)
                                                                    │         (ou final ─► créditos)
                                                                    ├─ jogar de novo
                                                                    ├─ ranking desta fase
                                                                    └─ voltar ao caderno (tela do capítulo)
```

\* A abertura aparece na primeira vez que o jogador abre o capítulo e sempre que ele chega ao capítulo vindo da última fase do anterior. O botão principal mostra "pular ▸▸" enquanto o texto está sendo escrito.

| tela               | arquivo                                | tipo                        |
| ------------------ | -------------------------------------- | --------------------------- |
| capa e dificuldade | `interface/menu/menu.js`               | Babylon GUI                 |
| capítulos          | `interface/menu/telaCapitulos.js`      | Babylon GUI                 |
| tela do capítulo   | `interface/menu/telaCapitulo.js`       | Babylon GUI                 |
| abertura e final   | `interface/menu/pagina.js`             | Babylon GUI (folha pautada) |
| fim de fase        | `interface/hud.js` + `jogo/partida.js` | Babylon GUI                 |
| ranking            | `interface/folhas/folhaRanking.js`     | folha DOM                   |
| perfil             | `interface/folhas/folhaPerfil.js`      | folha DOM                   |
| créditos           | `interface/folhas/folhaCreditos.js`    | folha DOM                   |
| skins              | `interface/folhas/folhaSkins.js`       | folha DOM                   |

As folhas DOM (`interface/folhas/folha.js`) ficam por cima do canvas, prendem o foco, fecham com ESC, com o botão "← voltar" ou com um clique fora, e devolvem o foco para onde estava. Enquanto uma folha está aberta, os botões da GUI e a navegação por teclado ficam parados.

A navegação do menu funciona com mouse, toque e teclado (setas, Tab, Enter, ESC volta). Em telas baixas (celular deitado) a GUI entra no modo compacto.

## Regras puras

- `app/fluxo.js`: para onde ir depois de cada fase (`destinoDaProxima`), ao jogar uma fase (`destinoAoJogar`) e ao abrir um capítulo (`destinoAoAbrirCapitulo`), textos de vitória e o rótulo do botão principal ("próxima fase →", "próximo capítulo →", "ver o final →").
- `nucleo/progresso.js`: progresso salvo em `rabisco-progresso-v1`. Mantém `desbloqueadas`, `dificuldade` e `recordes` do formato antigo e acrescenta `aberturas` (capítulos cuja história já foi vista). Saves antigos são lidos sem perder nada.
- `interface/textosDoRanking.js`: textos de posição, bandeira, listas do ranking e resumo do fim de fase.
- `interface/texto.js`: quebra de linhas e tamanho da pauta das páginas de história.
- `interface/creditos.js`: conteúdo dos créditos.
- `interface/textosDasSkins.js`: abas, cartões e estados (equipada, sua, bloqueada) da folha de skins, e o cartão de cada pacote completo.

## Skins

O botão "skins" fica na linha de baixo da capa, junto com ranking, perfil e créditos (os quatro botões têm 165 px de largura para caber na capa). A folha tem uma aba para cada categoria (personagem, Borracha e tema), navegável com as setas. Cada cartão mostra as cores da skin e um estado:

- **equipada**: é a que aparece na próxima fase;
- **sua**: o jogador já tem e pode equipar;
- **bloqueada**: mostra o pacote ("à venda em breve" enquanto não há loja) e um botão que leva ao campo de código.

Acima das abas ficam os pacotes completos, um cartão por pacote, com a imagem do pacote, a frase do que ele muda e o mesmo estado dos outros cartões. Quando o jogador tem as três skins do pacote, o botão "equipar o pacote" equipa as três de uma vez. Não há botão de comprar nem oferta fora desta folha; o preço só aparece se a loja tiver `precoDoPacote`.

Embaixo fica "tem um código?", com o campo e o botão "resgatar". A resposta aparece numa região de status lida por leitores de tela. Regras, códigos e loja estão em `docs/skins.md`.

## Desbloqueio

Uma fase está liberada quando é a primeira, quando seu índice é menor que `desbloqueadas` ou quando ela ou a anterior já tem recorde em qualquer dificuldade. Um capítulo está liberado quando a primeira fase dele está liberada. Os recordes da tela do capítulo são da dificuldade escolhida; o canto do card mostra a soma dos recordes quando todas as fases do capítulo têm tempo nessa dificuldade.

## Ranking online

O cliente (`servicos/ranking.js`) nunca lança erro; responde `{ disponivel: false }` quando não há API, `{ disponivel: true, ok: false, erro }` quando a API recusou e `{ disponivel: true, ok: true, ... }` quando deu certo.

Na partida:

1. Toda vez que o cronômetro recomeça (início da fase, recomeço depois de perder, R, "jogar de novo"), se a API está configurada e existe perfil, chama `iniciarPartida(faseId, dificuldade)` sem esperar a resposta.
2. Ao vencer, salva o recorde local e chama `concluirPartida(partidaId, Math.round(jogo.tempo * 1000))`. O fim de fase mostra "enviando seu tempo..." e depois a posição mundial e no país do jogador, e "novo recorde pessoal no ranking!" quando for o caso.
3. Se a API caiu no meio do envio, aparece "tentar enviar de novo", que reenvia a mesma partida.
4. Sem perfil, o fim de fase testa a conexão e oferece "entrar no ranking". O perfil é criado na hora, mas aquele tempo não entra, porque a partida não foi aberta no servidor; o texto avisa que os próximos tempos entram.

A tela de ranking busca `GET /ranking` (mundial ou nacional, 25 linhas) e `GET /jogadores/eu/recordes` para "Meus recordes" e para mostrar a linha do jogador quando ele está fora da lista. A linha do próprio jogador aparece destacada com "você".

Sem a API (`VITE_API_URL` vazio) ou com ela fora do ar, nada trava: a capa diz "ranking offline", o fim de fase mostra só o recorde local com um aviso discreto, a tela de ranking mostra "Meus recordes" deste aparelho e o perfil explica que o ranking está indisponível.

## Sons

`nucleo/audio.js` sintetiza tudo com Web Audio. A interface usa `clique()` nos botões e folhas, `folhear()` ao abrir a abertura e o final, `riscar()` enquanto a história é escrita e `erro()` ao tocar num capítulo trancado. `fogo()` e `foguete()` ficam disponíveis para os perigos e para a fase de Desenhos.

## Para um capítulo novo aparecer certo no menu

- Acrescente o capítulo no fim de `CAPITULOS`, na ordem em que deve ser jogado, com `id` estável, `numero` seguindo a sequência, `titulo`, `cor` (hex) e `historia` (array de frases curtas; a página ajusta a pauta para caber, mas 3 a 5 frases ficam melhores).
- `mecanica` precisa ser um id registrado em `mecanicas/index.js` com `nome` e `descricao`: é o que a tela do capítulo mostra em "mecânica do capítulo". Id desconhecido cai na caneta.
- Cada fase precisa de `id` estável e de `materia` (ou `titulo`), que vira o nome da fase nos cards, na lista do capítulo, no HUD e no ranking.
- Para entrar no ranking, o id da fase precisa estar em `FASES_OFICIAIS` (`packages/compartilhado`). Sem isso a fase é jogável, mas o fim de fase mostra "Essa fase não faz parte do ranking.".
- `mensagemFinal` só é usada na última fase do último capítulo. Ao acrescentar um capítulo depois do atual último, mova a mensagem para a nova última fase.
- As fases de um capítulo ficam juntas em `FASES` porque `fases/index.js` achata os capítulos em ordem; o fluxo e o desbloqueio dependem disso.
- A tela de capítulos e a do capítulo ajustam a altura dos cards e das linhas ao número de capítulos e de fases. Foi conferido com 4 capítulos e 5 fases num capítulo, no computador e no celular deitado.
