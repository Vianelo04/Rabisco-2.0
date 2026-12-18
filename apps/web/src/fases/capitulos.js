import { portugues } from "./capitulo1/portugues.js";
import { matematica } from "./capitulo1/matematica.js";
import { ciencias } from "./capitulo1/ciencias.js";
import { desenhos } from "./capitulo1/desenhos.js";
import { educacaoFisica } from "./capitulo2/educacaoFisica.js";
import { musica } from "./capitulo2/musica.js";
import { artes } from "./capitulo2/artes.js";
import { geografia } from "./capitulo3/geografia.js";
import { fisica } from "./capitulo3/fisica.js";
import { quimica } from "./capitulo3/quimica.js";
import { historia } from "./capitulo4/historia.js";
import { ingles } from "./capitulo4/ingles.js";
import { ultimaPagina } from "./capitulo4/ultimaPagina.js";
import { multiplaEscolha } from "./capitulo5/multiplaEscolha.js";

export const CAPITULOS = [
  {
    id: "materias",
    numero: 1,
    titulo: "O Caderno de Matérias",
    mecanica: "caneta",
    cor: "#1d3c8f",
    historia: [
      "Um bonequinho rabiscado na margem do caderno ganhou vida.",
      "A Borracha gigante acordou e quer apagar tudo o que vê.",
      "Com a caneta azul, desenhe pontes e rampas, matéria por matéria.",
    ],
    fases: [portugues, matematica, ciencias, desenhos],
  },
  {
    id: "recreio",
    numero: 2,
    titulo: "O Recreio",
    mecanica: "elastica",
    cor: "#a3d900",
    historia: [
      "Depois da última matéria, Rabisco escorregou para dentro da agenda do recreio.",
      "No estojo ele achou um marca-texto verde que deixa os traços elásticos.",
      "A Borracha não desistiu: quique por cima dela!",
    ],
    fases: [educacaoFisica, musica, artes],
  },
  {
    id: "feira",
    numero: 3,
    titulo: "A Feira de Ciências",
    mecanica: "vento",
    cor: "#5bb5e8",
    historia: [
      "Quicando de página em página, Rabisco caiu no caderno da feira de ciências.",
      "Ventiladores, secadores e cata-ventos sopram para todo lado.",
      "Use o vento a seu favor e desenhe paredes para se proteger dele.",
    ],
    fases: [geografia, fisica, quimica],
  },
  {
    id: "contracapa",
    numero: 4,
    titulo: "A Contracapa",
    mecanica: "giz",
    cor: "#f08a24",
    historia: [
      "Cansado de fugir, Rabisco resolveu enfrentar a Borracha.",
      "No fundo do estojo ele achou um giz de cera pesado: o que ele desenha cai de verdade.",
      "Derrube pesos nos botões, abra os portões e prenda a Borracha de uma vez.",
    ],
    fases: [historia, ingles, ultimaPagina],
  },
  {
    id: "prova",
    numero: 5,
    titulo: "A Prova Final",
    mecanica: "vento",
    cor: "#d64545",
    animacao: "an1-clipe",
    mecanicaNoMenu: {
      nome: "Marcar a resposta",
      descricao: "Um traço que termina dentro da bolinha marca a resposta e abre a porta.",
    },
    historia: [
      "O dono do caderno precisou do clipe para prender a prova, e a Borracha escapou.",
      "Agora ela quer apagar a prova final inteira.",
      "Cada questão pede um pincel do estojo.",
    ],
    fases: [multiplaEscolha],
  },
];
