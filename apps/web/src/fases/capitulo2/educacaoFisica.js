import { trampolim, cone, bolaQuicando, cesta, trave, tracoDecorativo } from "./objetos.js";
import { criarDoodles } from "./doodles.js";

const LARANJA = "#e8892b";
const MADEIRA = "#c98b4d";

function espaldar(scene, ctx, x0, x1, topo) {
  const tracos = [];
  for (let x = x0 + 0.6; x < x1; x += 1.6)
    tracos.push([
      [x, 0.2],
      [x, topo - 0.2],
    ]);
  for (let y = 0.7; y < topo; y += 0.75)
    tracos.push([
      [x0 + 0.4, y],
      [x1 - 0.4, y],
    ]);
  tracoDecorativo(scene, ctx, tracos, { cor: MADEIRA, raio: 0.06, z: -1.12 });
}

function plinto(scene, ctx, x0, x1, topo) {
  const tracos = [];
  for (let y = 0.9; y < topo; y += 0.9)
    tracos.push([
      [x0 + 0.1, y],
      [x1 - 0.1, y],
    ]);
  tracos.push([
    [x0 + 0.6, topo - 0.15],
    [x1 - 0.6, topo - 0.15],
  ]);
  tracoDecorativo(scene, ctx, tracos, { cor: MADEIRA, raio: 0.05, z: -1.12 });
}

export const educacaoFisica = {
  id: "educacao-fisica",
  materia: "Educação Física",
  cor: LARANJA,
  papel: "quadriculada",
  corChao: "#f2d9ae",
  spawn: [-5, 0],
  saida: [108, 3],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 14, topo: 0 },
    { x0: 14, x1: 19, topo: 4.5 },
    { x0: 19, x1: 33, topo: 0 },
    { x0: 33, x1: 42, topo: 4.6 },
    { x0: 42, x1: 62, topo: 0 },
    { x0: 62, x1: 76, topo: 5.6 },
    { x0: 85.5, x1: 111, topo: 3 },
    { x0: 111, x1: 115, topo: 14 },
  ],

  anotacoes: [
    { x: -1, y: 9, linhas: ["Educação Física"], tam: 150, cor: LARANJA },
    { x: -2.5, y: 4.4, linhas: ["recreio! mas a borracha", "não desistiu: corra!"] },
    { x: 4.5, y: 3, linhas: ["pule os cones"] },
    { x: 8, y: 7.2, linhas: ["cama elástica:", "pise e quique!"] },
    { x: 24.5, y: 6, linhas: ["Q ou Tab troca o pincel:", "o marca-texto verde quica!"], cor: "#5c8a00" },
    { x: 28.5, y: 3.4, linhas: ["rabisque no chão", "e pise nele: boing!"] },
    { x: 52, y: 6.2, linhas: ["bolas quicando:", "passe na hora certa"] },
    { x: 55, y: 7.4, linhas: ["parede alta? segure o pulo", "ao cair no marca-texto"], cor: "#5c8a00" },
    { x: 66.5, y: 10.6, linhas: ["faça a cesta!"] },
    { x: 81, y: 10.4, linhas: ["salto em distância:", "marca-texto inclinado na beirada"], cor: "#5c8a00" },
    { x: 99, y: 8.6, linhas: ["reta final!"] },
    { x: 6, y: 12, linhas: ["1, 2, 3... já!"], cor: "#c9a27a" },
    { x: 46, y: 12.5, linhas: ["placar 2 × 1"], cor: "#c9a27a" },
    { x: 92, y: 12, linhas: ["recorde da escola: 4 m"], cor: "#c9a27a" },
  ],

  checkpoints: [
    [37.5, 4.6],
    [69, 5.6],
  ],
  frascos: [
    [25, 1.2],
    [50, 1.2],
    [62.4, 7.2],
  ],
  tachinhas: [
    { x: 92.5, y: 3 },
    { x: 102, y: 3 },
  ],
  lancadores: [{ x: 110, y: 4.2, intervalo: 3, vel: -5 }],

  tinta: {
    trechos: [
      {
        x: 33,
        comprimento: 3,
        custoPincel: 1.5,
        nota: "marca-texto plano no chão de 30 a 33, colado ao espaldar de 4,6: o quique sobe 5,2",
      },
      {
        x: 62,
        comprimento: 2.5,
        custoPincel: 1.5,
        nota: "marca-texto plano de 59,5 a 62 e segurar o pulo: o quique forte sobe 6,4 e passa pela cesta até o topo em 5,6",
      },
      {
        x: 76,
        comprimento: 3,
        custoPincel: 1.5,
        nota: "marca-texto bem inclinado \\ na beirada, de (75; 5,75) a (77,6; 4,25): o quique inclinado voa os 9,5 do salto em distância",
      },
    ],
  },

  especiais(scene, ctx) {
    const objetos = [];
    espaldar(scene, ctx, 33, 42, 4.6);
    plinto(scene, ctx, 14, 19, 4.5);
    for (const x of [3, 6.2]) cone(scene, ctx, { x, y: 0 });
    for (const x of [95.5, 98.5]) cone(scene, ctx, { x, y: 3 });
    objetos.push(trampolim(scene, ctx, { x: 11.4, y: 0.5, base: 0, largura: 2 }));

    objetos.push(bolaQuicando(scene, ctx, { x: 48, yChao: 0, altura: 3.4, periodo: 1.14 }));
    objetos.push(bolaQuicando(scene, ctx, { x: 52, yChao: 0, altura: 3.4, periodo: 1.14, fase: 0.5 }));

    cesta(scene, ctx, { x: 62.6, y: 7.4, chao: 5.6, lado: 1 });

    const dicas = [];
    for (let k = 0; k < 5; k++) {
      const a = k / 5 + 0.03;
      const b = (k + 0.55) / 5;
      dicas.push([
        [75 + 2.6 * a, 5.75 - 1.5 * a],
        [75 + 2.6 * b, 5.75 - 1.5 * b],
      ]);
    }
    tracoDecorativo(scene, ctx, dicas, { cor: "#cfe98a", raio: 0.06, z: 0.3 });
    trave(scene, ctx, { x: 105.5, y: 3, largura: 4.4, altura: 2.8 });

    criarDoodles(scene, ctx, [
      { x: 18, y: 10.5, tipo: "apito", tam: 3 },
      { x: 40, y: 11, tipo: "bola", tam: 2.6 },
      { x: 72, y: 12.5, tipo: "trofeu", tam: 3.4 },
      { x: 104, y: 10.5, tipo: "trofeu", tam: 2.4 },
    ]);
    return objetos;
  },
};
