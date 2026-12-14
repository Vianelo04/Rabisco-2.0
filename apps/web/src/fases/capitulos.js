import { portugues } from "./capitulo1/portugues.js";
import { matematica } from "./capitulo1/matematica.js";
import { ciencias } from "./capitulo1/ciencias.js";
import { desenhos } from "./capitulo1/desenhos.js";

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
];
