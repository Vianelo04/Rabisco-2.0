import { criarRabiscoSolido } from "../../objetos/rabiscoSolido.js";
import { botao, portao, bloco, balanca, portaoDeContrapeso } from "../../objetos/mecanismos.js";
import { rabiscos } from "./doodles.js";

const VERDE = "#2a9d8f";
const PAPEL = "#e3f1ee";
const LARANJA = "#e8743b";
const MADEIRA = "#8a5a3c";
const LOMBADAS = ["#e06666", "#3a7bd5", "#f5c518", "#2a9d8f", "#9b6bd1", "#e8743b"];

function estante(c, l, a, px) {
  c.fillStyle = "#a9744f";
  c.fillRect(0, 0, l, a);
  const prateleira = px * 1.6;
  let i = 0;
  for (let y = a; y > 0; y -= prateleira) {
    let x = px * 0.12;
    while (x < l - px * 0.2) {
      const largura = px * (0.18 + ((i * 7) % 5) * 0.04);
      const altura = prateleira * (0.62 + ((i * 3) % 4) * 0.07);
      c.fillStyle = LOMBADAS[i % LOMBADAS.length];
      c.fillRect(x, y - altura - px * 0.12, largura, altura);
      c.strokeStyle = "rgba(40,30,20,0.5)";
      c.lineWidth = Math.max(1, px * 0.03);
      c.strokeRect(x, y - altura - px * 0.12, largura, altura);
      x += largura + px * 0.03;
      i++;
    }
    c.fillStyle = "#6b4226";
    c.fillRect(0, y - px * 0.12, l, px * 0.12);
  }
}

function capaDoLivro(c, l, a) {
  c.strokeStyle = "rgba(255,255,255,0.85)";
  c.lineWidth = 3;
  c.strokeRect(4, 4, l - 8, a - 8);
  c.fillStyle = "#fdfbf4";
  c.font = `${Math.round(a * 0.55)}px sans-serif`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillText("BOOK", l / 2, a / 2);
}

function mesa(scene, ctx, x0, x1, topo) {
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [x0, topo - 0.17],
        [x1, topo - 0.17],
      ],
    ],
    cor: MADEIRA,
    raio: 0.17,
    nome: "mesa",
  });
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [x0 + 0.4, topo - 0.3],
        [x0 + 0.5, 0],
      ],
      [
        [x1 - 0.4, topo - 0.3],
        [x1 - 0.5, 0],
      ],
    ],
    cor: MADEIRA,
    raio: 0.12,
    solido: false,
    nome: "pernasDaMesa",
  });
  bloco(scene, ctx, { x0: x0 + 1.6, x1: x0 + 3.4, y0: topo, y1: topo + 0.6, cor: "#3a7bd5", desenhar: capaDoLivro, nome: "livroNaMesa" });
}

function balaoSolido(scene, ctx, x, topo, largura) {
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [x - largura / 2, topo - 0.17],
        [x + largura / 2, topo - 0.17],
      ],
    ],
    cor: VERDE,
    raio: 0.17,
    nome: "balao",
  });
}

export const ingles = {
  id: "ingles",
  materia: "Inglês",
  cor: VERDE,
  papel: "pautada",
  spawn: [-5, 0],
  saida: [116, 1],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 13.9, topo: 0, cor: PAPEL },
    { x0: 13.9, x1: 25, topo: 5, cor: "#cfe6e1" },
    { x0: 25, x1: 40, topo: 0, cor: PAPEL },
    { x0: 56.5, x1: 122, topo: 0, cor: PAPEL },
    { x0: 122, x1: 126, topo: 14 },
  ],

  anotacoes: [
    { x: -2, y: 9, linhas: ["Inglês"], tam: 150, cor: VERDE },
    { x: 2.5, y: 6.2, linhas: ["suba no prato UP e jogue", "o giz no cesto DOWN"] },
    { x: 2.5, y: 3.6, linhas: ["o giz tem que pesar mais", "que você: um traço de 3"], cor: LARANJA },
    { x: 19.5, y: 6.7, linhas: ["subiu sem você?", "desfaça o giz (Z)"] },
    { x: 33.2, y: 5.5, linhas: ["THE BOOK IS ON THE TABLE"], tam: 100, largura: 1.3, cor: VERDE },
    { x: 33.2, y: 4.3, linhas: ["(o livro está na mesa)"], tam: 64 },
    { x: 48.5, y: 2.4, linhas: ["responda com a caneta (Q):", "uma ponte entre os balões"], tam: 70, largura: 1.1 },
    { x: 60, y: 7.3, linhas: ["THE GATE IS HEAVY"], tam: 80, cor: VERDE },
    { x: 64.5, y: 3.3, linhas: ["o cesto precisa pesar", "mais que a grade: 1,2"], tam: 70 },
    { x: 79.5, y: 5.4, linhas: ["HEAVY = pesado: só", "desce com peso 1,4"] },
    { x: 79.5, y: 3.4, linhas: ["você sozinho não basta!"], tam: 70, cor: LARANJA },
    { x: 96, y: 4.4, linhas: ["as bolas de papel", "param no giz"] },
    { x: 113.5, y: 5, linhas: ["fim da página →"] },
  ],
  doodles: [{ x: 104, y: 10.5, tipo: "nuvem", tam: 5 }],

  checkpoints: [
    [29.5, 0],
    [72.5, 0],
  ],
  frascos: [
    [17.5, 6.2],
    [58.5, 1.2],
    [74.5, 1.2],
  ],
  tachinhas: [
    { x: 20.5, y: 5 },
    { x: 76.5, y: 0 },
    { x: 110.5, y: 0 },
  ],
  lancadores: [{ x: 119.5, y: 1.2, intervalo: 3.4, vel: -4.5 }],

  tinta: {
    trechos: [
      {
        x: 12,
        comprimento: 3,
        custoPincel: 1.5,
        nota: "giz de 3 (peso 1,5) no cesto DOWN em 8,5 com você no prato UP em 12,5: o prato sobe até a beirada de 5",
      },
      { x: 44.8, comprimento: 7.5, nota: "caneta: ponte reta de 7,5 do balão HELLO! (44,8) até o balão I'M FINE (52,3)" },
      {
        x: 62,
        comprimento: 2.6,
        custoPincel: 1.5,
        nota: "giz de 2,6 (peso 1,3) no cesto em 64,5 vence a grade de 1,2: o portão em 69,5 sobe",
      },
      {
        x: 79,
        comprimento: 3,
        custoPincel: 1.5,
        nota: "giz de 3 (peso 1,5, o botão HEAVY pede 1,4) no botão em 81 abre o portão da estante em 86,5",
      },
    ],
  },

  especiais(scene, ctx) {
    rabiscos(scene, ctx, [
      { tipo: "letra", texto: "ABC", x: -5, y: 3.6, tam: 3.4, cor: VERDE },
      { tipo: "bandeirinhas", x: 6, y: 10.6, tam: 6 },
      { tipo: "letra", texto: "UP", x: 15.5, y: 9, tam: 2.4, cor: LARANJA },
      { tipo: "letra", texto: "DOWN", x: 4.8, y: 1.6, tam: 2.4, cor: "#3a7bd5" },
      { tipo: "livro", x: 26.5, y: 7.5, tam: 2.6 },
      { tipo: "balao", texto: "HELLO!", x: 43.5, y: 3.4, tam: 3.8 },
      { tipo: "balao", texto: "HOW ARE YOU?", x: 48.5, y: 5.8, tam: 4.2, cor: LARANJA },
      { tipo: "balao", texto: "I'M FINE, THANK YOU!", x: 53.6, y: 3.4, tam: 4.4, cor: "#3a7bd5" },
      { tipo: "estrela", x: 71.5, y: 7.5, tam: 2, cor: "#f5c518" },
      { tipo: "livro", x: 91, y: 7.2, tam: 2.2 },
      { tipo: "letra", texto: "THE END?", x: 106.5, y: 5.6, tam: 5, cor: VERDE },
      { tipo: "estrela", x: 117.5, y: 8.5, tam: 2.2, cor: LARANJA },
    ]);

    const elevador = balanca(scene, ctx, {
      polia: 8.4,
      a: { x: 12.5, topo: 0.3 },
      b: { x: 8.5, topo: 5.6 },
      curso: 4.7,
      vel: 4,
      larguraA: 2.6,
      larguraB: 3.6,
      cor: VERDE,
    });

    mesa(scene, ctx, 31, 35.5, 2.3);
    balaoSolido(scene, ctx, 43.5, 0.8, 2.6);
    balaoSolido(scene, ctx, 53.3, 0.8, 2);

    bloco(scene, ctx, { x0: 68.6, x1: 70.4, y0: 3.2, y1: 22, cor: "#a9744f", desenhar: estante, nome: "estanteDoPortao" });
    const contrapeso = portaoDeContrapeso(scene, ctx, {
      x: 69.5,
      y: 0,
      cesto: { x: 64.5, topo: 5.6, largura: 3.4 },
      polia: 8.2,
      tara: 1.2,
      subida: 3.2,
      corCesto: VERDE,
    });

    bloco(scene, ctx, { x0: 85.6, x1: 87.4, y0: 3.2, y1: 22, cor: "#a9744f", desenhar: estante, nome: "estante" });
    const pesado = botao(scene, ctx, {
      x: 81,
      y: 0,
      pesoMinimo: 1.4,
      rotulo: "HEAVY",
      cor: LARANJA,
      fio: [
        [81.9, 0.3],
        [85.6, 0.3],
      ],
    });
    const g = portao(scene, ctx, { x: 86.5, y: 0, botoes: [pesado] });

    return [elevador, contrapeso, pesado, g];
  },
};
