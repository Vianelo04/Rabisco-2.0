import { portugues } from "./capitulo1/portugues.js";
import { matematica } from "./capitulo1/matematica.js";
import { ciencias } from "./capitulo1/ciencias.js";
import { desenhos } from "./capitulo1/desenhos.js";
import { educacaoFisica } from "./capitulo2/educacaoFisica.js";
import { musica } from "./capitulo2/musica.js";
import { artes } from "./capitulo2/artes.js";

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
      "Na contracapa, Rabisco escorregou para dentro da agenda do recreio.",
      "No estojo ele achou um marca-texto verde que deixa os traços elásticos.",
      "A Borracha não desistiu: quique por cima dela!",
    ],
    fases: [educacaoFisica, musica, artes],
  },
];
