import { pendulo } from "./objetos.js";
import { criarDoodles } from "./doodles.js";

const LARANJA = "#e0573a";

export const fisica = {
  id: "fisica",
  materia: "Física",
  cor: LARANJA,
  papel: "quadriculada",
  corChao: "#fdfbf4",
  spawn: [-5, 0],
  saida: [107, 7],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 18.2, topo: 0 },
    { x0: 18.2, x1: 33, topo: 5.2 },
    { x0: 35.3, x1: 37.6, topo: 5.2, flutuante: true },
    { x0: 39.4, x1: 41.6, topo: 5.2, flutuante: true },
    { x0: 42.8, x1: 52, topo: 5.2 },
    { x0: 52, x1: 60, topo: 3 },
    { x0: 69.5, x1: 86, topo: 3 },
    { x0: 86, x1: 112, topo: 7 },
    { x0: 112, x1: 116, topo: 18 },
  ],

  correntes: [
    {
      tipo: "ventilador",
      x: 15.5,
      y: 1.35,
      direcao: [0, 1],
      alcance: 7.5,
      largura: 2.6,
      forca: 10,
      suporte: [0, -1.35],
      solido: [1.8, 1.2],
      ciclo: { ligado: 2.4, desligado: 1, aviso: 0.8 },
    },
    {
      tipo: "ventilador",
      x: 38.6,
      y: 10.6,
      direcao: [0, -1],
      alcance: 8.5,
      largura: 5.6,
      forca: 10,
      raio: 1.3,
      suporte: [0, 1.2],
      cor: "#2f7f7a",
      ciclo: { ligado: 3, desligado: 0.7, aviso: 0.6 },
    },
    {
      tipo: "ventilador",
      x: 53.1,
      y: 4.7,
      direcao: [1, 0],
      alcance: 20,
      largura: 3.6,
      forca: 6,
      suporte: [-1.1, 0],
      cor: "#d35400",
    },
    {
      tipo: "secador",
      x: 110.2,
      y: 8.75,
      direcao: [-1, 0],
      alcance: 6.5,
      largura: 2.6,
      forca: 10,
      escala: 1.1,
      ciclo: { ligado: 1.8, desligado: 1.8, aviso: 0.7 },
    },
  ],

  anotacoes: [
    { x: -1, y: 9, linhas: ["Física"], tam: 150, cor: LARANJA },
    { x: 5, y: 4.4, linhas: ["ventiladores ligam", "e desligam sozinhos"] },
    { x: 10, y: 6.4, linhas: ["luz amarela: vai ligar!", "pule no vento para subir"], largura: 1.2 },
    { x: 21, y: 9.6, linhas: ["passe quando o", "pêndulo se afastar"] },
    { x: 32, y: 10.9, linhas: ["o ventilador de teto esmaga os pulos:", "desenhe um forro embaixo"], largura: 1.3 },
    { x: 63.5, y: 9.4, linhas: ["pegue o vento", "e pule bem longe!"] },
    { x: 81, y: 9.6, linhas: ["desenhe uma rampa"] },
    { x: 101, y: 11, linhas: ["o secador sopra contra:", "passe quando ele desligar"], largura: 1.15 },
    { x: 6, y: 12, linhas: ["F = m · a"], cor: "#c98a6b" },
    { x: 58, y: 14.5, linhas: ["ação e reação"], cor: "#c98a6b" },
    { x: 95, y: 13.5, linhas: ["v = d / t"], cor: "#c98a6b" },
  ],
  doodles: [{ x: 74, y: 13, tipo: "estrela", tam: 2.5 }],

  checkpoints: [
    [21, 5.2],
    [47, 5.2],
  ],
  frascos: [
    [31.5, 6.4],
    [75, 4.2],
  ],
  tachinhas: [
    { x: 5, y: 0 },
    { x: 50.5, y: 5.2 },
    { x: 77.5, y: 3 },
    { x: 81, y: 3 },
  ],

  tinta: {
    trechos: [
      {
        x: 33,
        comprimento: 6,
        nota: "forro horizontal sob o ventilador de teto, de (35,6; 10) até (41,6; 10): sem ele cada pulo entre as plataformas é esmagado",
      },
      { x: 86, comprimento: 5.7, nota: "rampa a 45° de (82; 3) até a quina do degrau (86; 7)" },
    ],
  },

  especiais(scene, ctx) {
    const objetos = [pendulo(scene, ctx, { pivo: [27, 12.3], comprimento: 5.7, amplitude: 0.78, periodo: 2.8 })];
    criarDoodles(scene, ctx, [
      { x: 15, y: 12, tipo: "maca", tam: 2.6 },
      { x: 21.5, y: 13.6, tipo: "roldana", tam: 3.2 },
      { x: 55, y: 11.5, tipo: "balao", tam: 3 },
      { x: 67, y: 13, tipo: "balao", tam: 2.4 },
      { x: 89, y: 12.5, tipo: "pendulo", tam: 3 },
    ]);
    return objetos;
  },
};
