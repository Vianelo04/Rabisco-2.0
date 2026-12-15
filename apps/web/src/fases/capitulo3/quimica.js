import { liquido } from "../../objetos/perigos.js";
import { borbulhador } from "./objetos.js";
import { criarDoodles } from "./doodles.js";

const ROXO = "#7b4fc4";
const ACIDO = { cor1: "#c9ff8a", cor2: "#5bb53b" };
const VAPOR = { tipo: "vapor", modelo: "bequer", direcao: [0, 1], largura: 2.6, alcance: 9, forca: 10, altura: 1.5 };

export const quimica = {
  id: "quimica",
  materia: "Química",
  cor: ROXO,
  papel: "pautada",
  spawn: [-5, 0],
  saida: [107, 9.5],
  semRasgo: [
    [12, 18.6],
    [58, 74.8],
  ],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 12, topo: 0 },
    { x0: 18.6, x1: 34, topo: 5.5 },
    { x0: 36, x1: 37.8, topo: 5.5, flutuante: true },
    { x0: 39.6, x1: 41.4, topo: 5.5, flutuante: true },
    { x0: 43.4, x1: 58, topo: 6 },
    { x0: 74.8, x1: 92, topo: 6 },
    { x0: 92, x1: 112, topo: 9.5 },
    { x0: 112, x1: 116, topo: 20 },
  ],

  correntes: [
    { ...VAPOR, x: 15.3, y: 0.9, largura: 3.4, alcance: 9.5 },
    {
      tipo: "exaustor",
      x: 38.7,
      y: 11.6,
      direcao: [0, -1],
      alcance: 6.6,
      largura: 6,
      forca: 13,
      mortal: 1.6,
      raio: 1.2,
    },
    { ...VAPOR, x: 61.2, y: 3.6 },
    { ...VAPOR, x: 66.6, y: 3.6, ciclo: { ligado: 2.5, desligado: 0.9, aviso: 0.7 } },
    { ...VAPOR, x: 71.8, y: 3.6 },
  ],

  anotacoes: [
    { x: -1, y: 9, linhas: ["Química"], tam: 150, cor: ROXO },
    { x: 4, y: 4.4, linhas: ["o vapor quente sobe:", "pare nele e suba!"], largura: 1.15 },
    { x: 50, y: 10.6, linhas: ["bolhas de gás tóxico:", "passe logo depois de uma"], largura: 1.1 },
    { x: 31.5, y: 11.8, linhas: ["o exaustor suga tudo:", "tampe com um traço"], largura: 1.1 },
    { x: 67, y: 11.6, linhas: ["vá de vapor em vapor:", "o do meio ferve e para"], largura: 1.15 },
    { x: 86, y: 10.6, linhas: ["desenhe uma rampa"] },
    { x: 103, y: 13.5, linhas: ["fim da página →"] },
    { x: 8, y: 12, linhas: ["H₂O → vapor"], cor: "#9b86c9" },
    { x: 56, y: 15.5, linhas: ["2H₂ + O₂ → 2H₂O"], cor: "#9b86c9", largura: 1.2 },
    { x: 96, y: 15.5, linhas: ["pH < 7: ácido"], cor: "#9b86c9" },
  ],
  doodles: [{ x: 80, y: 14, tipo: "atomo", tam: 3 }],

  checkpoints: [
    [21, 5.5],
    [46.5, 6],
  ],
  frascos: [
    [32.6, 6.7],
    [80, 7.2],
  ],
  tachinhas: [
    { x: 28, y: 5.5 },
    { x: 85, y: 6 },
    { x: 98.5, y: 9.5 },
  ],

  tinta: {
    trechos: [
      {
        x: 34,
        comprimento: 6.2,
        nota: "tampa horizontal sob o exaustor, de (35,6; 10,2) até (41,8; 10,2): sem ela o exaustor suga o Rabisco das plataformas",
      },
      { x: 92, comprimento: 5, nota: "rampa a 45° de (88,5; 6) até a quina do degrau (92; 9,5)" },
    ],
  },

  especiais(scene, ctx) {
    const objetos = [
      liquido(scene, ctx, { x0: 12, x1: 18.6, y: -0.2, ...ACIDO, nome: "acido" }),
      liquido(scene, ctx, { x0: 34, x1: 43.4, y: 0.6, ...ACIDO, nome: "acidoDoExaustor" }),
      liquido(scene, ctx, { x0: 58, x1: 74.8, y: 2.8, ...ACIDO, nome: "lagoDeAcido" }),
      borbulhador(scene, ctx, { x: 51.5, y: 6, intervalo: 1.5 }),
    ];
    criarDoodles(scene, ctx, [
      { x: 14, y: 11.5, tipo: "erlenmeyer", tam: 3, cor: ROXO },
      { x: 44.5, y: 13.6, tipo: "molecula", tam: 3, cor: ROXO },
      { x: 62, y: 13, tipo: "bunsen", tam: 3, cor: ROXO },
      { x: 90, y: 14, tipo: "elemento", tam: 2.6, cor: ROXO },
    ]);
    return objetos;
  },
};
