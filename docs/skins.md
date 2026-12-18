# Skins do Rabisco 2.0

Skins mudam só a aparência do boneco, da Borracha e do caderno de cada fase. Física, colisões, tinta, tempo e ranking são os mesmos com qualquer skin. Sem nenhuma skin equipada, o jogo fica idêntico ao que era antes delas.

## Onde fica cada coisa

```
apps/web/src/skins/
  catalogo.js        categorias, pacotes e skins (o padrão grátis de cada categoria e as pagas)
  validador.js       regras que toda skin precisa cumprir (só chaves visuais, cores, medidas e envelope)
  contraste.js       contas de luminância e contraste usadas nos testes de legibilidade
  colecao.js         posse, skins equipadas e códigos resgatados, salvos em rabisco-skins-v1
  visual.js          resolve a aparência em uso (cai no padrão se a skin não for do jogador)
  hashDoCodigo.js    formato dos códigos e hash PBKDF2
  codigos.js         lotes de códigos (só hashes) e validade
  resgate.js         fluxo de resgate e mensagens
  loja.js            interface da loja e aviso do pacote
  lojas/nenhuma.js   loja da versão online: não vende nada
apps/web/src/interface/folhas/folhaSkins.js   folha de skins aberta pela capa
apps/web/src/interface/textosDasSkins.js      abas, cartões, estados da folha e cartão do pacote completo
apps/web/src/jogo/derrota.js                  poses de derrota dos pacotes completos (osso)
apps/web/src/cena/doodlesDoTema.js            desenhos do fundo que trocam por tema (samambaia, ovo)
apps/web/src/fases/itensDoTema.js             itens do mapa por tema (ovo, folha de tinta, ninho)
apps/web/public/skins/                        imagem de cada pacote completo para a folha
scripts/criar-codigo-de-skin.mjs              cria um lote de códigos
```

`app/aplicacao.js` passa `visualDaColecao(colecao)` para a partida. O boneco (`jogo/boneco.js`), a Borracha (`jogo/borracha.js`) e o papel, os rasgos, a mesa e a viragem da página (`cena/papel.js`, `fases/construtor.js`) leem as cores desse objeto. Uma skin equipada vale a partir da próxima fase aberta.

## Catálogo

| categoria  | padrão grátis     | pacote Espaço        | pacote Férias     | pacote Dinossauros  |
| ---------- | ----------------- | -------------------- | ----------------- | ------------------- |
| personagem | Rabisco           | Astronauta           | Rabisco de Férias | Rabissauro          |
| borracha   | Borracha Clássica | Borracha Meteoro     | Borracha Picolé   | Meteoro da Extinção |
| tema       | Caderno           | Caderno das Estrelas | Caderno de Férias | Caderno Jurássico   |

Cada skin tem `id`, `categoria`, `nome`, `pacote`, `gratis` e `visual`, e nada além disso. O validador recusa qualquer chave que não seja visual, então uma skin nunca consegue mexer em regra de jogo.

- **Personagem**: `cabeca`, `cachecol`, `acessorios` e, se quiser, `derrota`. Cada acessório é uma forma simples (`esfera`, `caixa`, `cilindro`, `toro`, `cone` ou `capsula`); são no máximo 6 por boneco. Cada um tem cor, posição, rotação e medidas, e a cápsula não pode ser mais larga que alta. Todos precisam caber no envelope do boneco (`ENVELOPE` em `validador.js`), para não parecer maior que a caixa de colisão. A menor medida de cada peça é de pelo menos 0,09, para a cor aparecer por dentro do contorno de grafite; só um traço de propósito, como a antena do Astronauta, pode ter 0,04 ou menos.
- **Borracha**: `corpo`, `capa` e, se quiser, `farelo` (cores dos pedacinhos que ela solta) e `forma` (hoje só `meteoro`).
- **Tema**: cores do papel pautado, quadriculado e liso, da pauta, da grade, da margem e da mesa, o veio da mesa e uma marca-d'água opcional com opacidade de no máximo 0,08. Pode ter também `doodles` (troca de desenhos do fundo) e `itens` (troca dos itens do mapa).

Veios (`VEIOS_DA_MESA` em `cena/papel.js`): `madeira`, `estrelas`, `ondas` e `pegadas`. Marcas-d'água (`MARCAS_DAGUA`): `estrelas`, `conchas` e `folhas`. Ondas, pegadas, conchas e folhas são formas de `cena/carimbos.js` repetidas em grade por `carimbar` (passo, início e giro alternado por linha). Um nome novo só entra no validador junto com o desenho; o teste de `tema.test.js` falha se um lado tiver nome que o outro não tem.

## Para criar uma skin nova

1. Acrescente a skin em `catalogo.js` (e o pacote em `PACOTES`, se for um pacote novo).
2. Rode `npx vitest run apps/web/test/skins`. Os testes conferem o validador e a legibilidade:
   - temas: o contraste do papel com a pauta, o grafite e a mesa fica a até 10% do contraste do Caderno, e anotações, pincéis e HUD mantêm pelo menos 95% do contraste do Caderno;
   - Borrachas: corpo entre 1,5:1 e 1,95:1 de contraste com o papel de cada tema, capa com contraste parecido com o da Clássica, e capa e farelo longe do vermelho de perigo;
   - boneco: o cachecol continua visível em todos os papéis, a cabeça se destaca da folha pautada de cada tema pelo menos como a do Rabisco no Caderno (1,044:1), e nenhum acessório fica na faixa entre traço e peça (entre 0,04 e 0,09).
3. Abra as fases de cada capítulo com a skin equipada e confira as anotações, os perigos e a tinta.

## Pacote completo

Há duas faixas de pacote. O de **cor** troca cores e acessórios, como Espaço e Férias. O **completo** também usa as camadas abaixo; Dinossauros é o piloto. Um pacote é completo quando alguma skin dele tem `forma`, `doodles`, `itens` ou `derrota` (`pacoteCompleto` em `textosDasSkins.js`), e o cartão da folha lista sozinho o que ele muda (`camadasDoPacote`).

| camada        | chave                | Dinossauros                                       | o que nunca muda                                                                       |
| ------------- | -------------------- | ------------------------------------------------- | -------------------------------------------------------------------------------------- |
| boneco        | `acessorios` (até 6) | focinho de cápsula, três espinhos e rabo de cone  | cápsula de colisão, sombras, olhos e envelope                                          |
| Borracha      | `forma: "meteoro"`   | rocha com crateras e chama atrás                  | caixa de colisão 2,3 x 2,5, rosto, contorno 0,04, farelo                               |
| fundo         | `doodles`            | flor vira samambaia, balão da Física vira ovo     | tamanho, posição e camada; um tom só, sem vermelho, sem passar a opacidade do original |
| itens do mapa | `itens`              | checkpoint ovo, tinta numa folha, saída num ninho | posição, gatilho, brilho, dourado do checkpoint ativo e azul da tinta                  |
| derrota       | `derrota: "osso"`    | osso que quica 0,5 s onde o boneco caiu           | puf, tempo para reviver (750 ms) e para o fim (700 ms)                                 |

Perigos, colisão, tempo, respawn e a cor da tinta nunca mudam por skin. `test/skins/pacoteCompleto.test.js` monta as 13 fases com e sem o Caderno Jurássico e confere chão, perigos, corpos de física, posições dos itens e canvas de 256 px; confere também que a Borracha meteoro pega o jogador nos mesmos lugares que a de hoje e que a pose de derrota só gira e muda de escala.

Para fazer outro pacote completo: desenhe as trocas com formas simples (`cena/doodlesDoTema.js`, `fases/itensDoTema.js`, `jogo/derrota.js`, `MOLDES_DA_BORRACHA` em `jogo/borracha.js`), acrescente o nome no validador (`TROCAS_DE_DOODLE`, `ITENS_DO_TEMA`, `DERROTAS`, `FORMAS_DA_BORRACHA`), ponha a imagem em `public/skins/<pacote>.webp` (640 x 360, sem HUD) e o campo `imagem` em `PACOTES`.

## Posse

A coleção guarda, para cada skin paga, de onde ela veio: `codigo` (resgate de código de teste) ou `loja` (compra numa loja de verdade, no futuro). As grátis são de todo mundo. `fonteDaPosse` ignora uma posse de código cujo lote venceu, foi revogado ou não existe mais, e uma skin equipada que deixou de ser do jogador volta para o padrão sem erro.

O que está salvo em `rabisco-skins-v1` fica só neste navegador. Não há conta nem posse no servidor por enquanto.

## Códigos de teste

Formato: `RABISCO-XXXX-XXXX`, com letras e números que não se confundem (sem 0, O, 1, I e L). O jogador pode digitar com espaços, traços ou letras minúsculas.

O repositório é público, então **os códigos em texto nunca entram nele**. `codigos.js` guarda só o hash PBKDF2-SHA-256 (100 mil iterações) de cada código, com um sal sorteado por lote. Cada lote diz o que libera (`pacotes` ou `skins`) e até quando vale (`ate`, obrigatório). No máximo 5 lotes ativos ao mesmo tempo (o teste de `codigos.js` falha se passar disso). O script ainda aceita `--tudo`, mas nenhum lote do jogo pode usar: um código antigo liberaria de graça todo pacote novo, e o teste falha se algum lote tiver `tudo`.

Para criar um lote:

```
npm run criar-codigo -- --lote teste-04 --pacote espaco --quantidade 3 --ate 2027-02-28
```

O script mostra os códigos uma única vez (guarde fora do repositório) e a linha para colar na lista `LOTES` de `apps/web/src/skins/codigos.js`. Use nomes de lote neutros, sem nome de pessoa.

Para cancelar um lote, acrescente `revogado: true` nele. Quem resgatou perde as skins daquele lote, e o código passa a responder "Esse código não vale mais.". Quando a data `ate` passa, acontece o mesmo e o código responde "Esse código venceu.". Os lotes `teste-01` a `teste-03` liberam o Espaço e valem até 17/01/2027. O `teste-04` libera o Férias e o `teste-05` libera o Dinossauros; os dois valem até 31/01/2027. Com eles são 5 lotes ativos, o máximo: o próximo pacote precisa esperar um lote vencer ou ser revogado.

O resgate usa `crypto.subtle`, que o navegador só libera em https ou em localhost. Em outro endereço a folha avisa que precisa do endereço oficial do jogo.

### Limite conhecido

Tudo roda no navegador. Quem abrir as ferramentas do navegador consegue editar `rabisco-skins-v1` e liberar qualquer skin à força. Para skins que só mudam a aparência isso não afeta ninguém além da própria pessoa, e foi aceito para a fase de testes. Quando houver venda de verdade, a posse paga precisa ser conferida por quem vende (a loja ou um servidor).

## Regras de venda

O jogo é de caderno escolar e muita gente que joga é criança. Valem desde já, para qualquer loja que entrar:

- A oferta de skins aparece só na folha de skins. Nunca na pausa, na derrota, no fim de fase ou durante a partida.
- Sem urgência: nada de contagem regressiva, "só hoje" ou botão de comprar piscando.
- Sem caixa-surpresa: quem compra sabe exatamente o que leva. O cartão do pacote lista tudo o que ele muda.
- Tudo é cosmético. Nenhuma skin muda física, colisão, tinta, tempo, perigos ou ranking.
- Um pacote completo não cobra de novo o que já foi vendido como skin de cor.

## Regras de estilo

- Toda peça tem contorno de grafite, como o resto do caderno.
- No máximo três cores por peça, sem textura fotográfica.
- Todo PR de skin traz captura no celular deitado (360 px de altura) para o dono aprovar as cores antes do merge.

## Loja e Steam

A versão online usa a loja `nenhuma` (`lojas/nenhuma.js`): `vende` é falso, então a folha mostra "à venda em breve" e só aceita códigos. Uma loja é qualquer objeto com:

```
{ id, vende, possuiPacote(idDoPacote), abrirCompra(idDoPacote), atualizarPosse() }
```

Se a loja tiver também `precoDoPacote(idDoPacote)`, o texto que ela devolver aparece no cartão do pacote completo enquanto ele não for do jogador. `criarLoja` confere esse formato e cai na loja `nenhuma` se faltar algo. O catálogo não sabe nada de loja: o mapa entre pacote e produto da loja fica dentro do adaptador.

Para a versão da Steam, a ideia é um adaptador `lojas/steam.js` com um mapa como `{ espaco: <AppID da DLC> }`. A Steam exige que o que é vendido dentro do jogo use o pagamento dela, então cada pacote vira uma DLC. Pela documentação do Steamworks, `possuiPacote` consultaria `BIsDlcInstalled` e `abrirCompra` abriria a página da DLC na sobreposição da Steam. Isso ainda é hipótese: precisa ser conferido quando o jogo tiver página na Steam e a biblioteca escolhida para ligar o jogo a ela.

Skins liberadas por código de teste não passam para a Steam. Elas valem só no navegador em que foram resgatadas.
