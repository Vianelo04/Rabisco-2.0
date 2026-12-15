import { liquido } from "../../objetos/perigos.js";
import { criarDoodles } from "./doodles.js";

const OCRE = "#b5762a";
const MAR = { cor1: "#8ec5ff", cor2: "#3a7bd5" };

export const geografia = {
  id: "geografia",
  materia: "Geografia",
  cor: OCRE,
  papel: "lisa",
  spawn: [-5, 0],
  saida: [101, 4.6],
  semRasgo: [[56.5, 67.8]],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 14, topo: 0 },
    { x0: 23.5, x1: 37, topo: 0 },
    { x0: 37, x1: 49, topo: 7 },
    { x0: 49, x1: 56.5, topo: 1 },
    { x0: 58.6, x1: 61.2, topo: 0.5 },
    { x0: 63.4, x1: 65.6, topo: 0.5 },
    { x0: 67.8, x1: 86, topo: 1 },
    { x0: 86, x1: 106, topo: 4.6 },
    { x0: 106, x1: 110, topo: 16 },
  ],

  correntes: [
    { tipo: "nuvem", x: 3, y: 2.2, direcao: [1, 0], alcance: 24, largura: 4.4, forca: 6, tamanho: 4.2 },
    { tipo: "vapor", modelo: "geiser", x: 35.6, y: 0.05, direcao: [0, 1], alcance: 10.5, largura: 2.6, forca: 10 },
    { tipo: "nuvem", x: 62, y: 6.6, direcao: [-0.3, -0.95], alcance: 8, largura: 5.2, forca: 11, tamanho: 3.2 },
  ],

  anotacoes: [
    { x: -1, y: 9, linhas: ["Geografia"], tam: 150, cor: OCRE },
    { x: -3, y: 4.4, linhas: ["o vento sopra", "forte nesta página"] },
    { x: 9, y: 6.2, linhas: ["vento a favor:", "corra e pule longe!"] },
    { x: 29.5, y: 4.4, linhas: ["ar quente sobe:", "entre no gêiser"] },
    { x: 54.5, y: 6.2, linhas: ["tempestade! desenhe uma", "parede na boca da nuvem"], largura: 1.2 },
    { x: 74, y: 5.6, linhas: ["o vento não atravessa", "os seus traços"], largura: 1.15 },
    { x: 83, y: 7, linhas: ["desenhe uma rampa"] },
    { x: 98, y: 9, linhas: ["fim da página →"] },
  ],
  doodles: [{ x: 90, y: 13, tipo: "nuvemColorida", tam: 4 }],

  checkpoints: [
    [27.5, 0],
    [54.8, 1],
  ],
  frascos: [
    [47.2, 8.2],
    [70, 2.2],
  ],
  tachinhas: [
    { x: 0, y: 0 },
    { x: 30.5, y: 0 },
    { x: 41.5, y: 7 },
    { x: 75.5, y: 1 },
    { x: 79, y: 1 },
  ],
  lancadores: [{ x: 104.5, y: 5.8, intervalo: 3.2, vel: -4.5 }],

  tinta: {
    trechos: [
      { x: 56.5, comprimento: 5.4, nota: "anteparo na boca da nuvem de tempestade, de (59,3; 6,9) até (64,4; 5,3)" },
      { x: 86, comprimento: 5.1, nota: "rampa a 45° de (82,4; 1) até a quina (86; 4,6)" },
    ],
  },

  especiais(scene, ctx) {
    const objetos = [liquido(scene, ctx, { x0: 56.5, x1: 67.8, y: -0.2, ...MAR, nome: "mar" })];
    criarDoodles(scene, ctx, [
      { x: 16, y: 10.5, tipo: "rosaDosVentos", tam: 4 },
      { x: 42, y: 12.5, tipo: "montanhas", tam: 5 },
      { x: 30, y: 11, tipo: "barco", tam: 3 },
      { x: 80, y: 11.5, tipo: "globo", tam: 3.6 },
      { x: 95, y: 11.5, tipo: "mapa", tam: 4 },
    ]);
    return objetos;
  },
};
