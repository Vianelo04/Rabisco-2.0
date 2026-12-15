import { criarRabiscoSolido } from "../../objetos/rabiscoSolido.js";
import { liquido } from "../../objetos/perigos.js";
import { botao, portao, bloco, tijolos, mecanismoLigado } from "../../objetos/mecanismos.js";
import { rabiscos } from "./doodles.js";

const AREIA = "#e6cf98";
const PEDRA = "#b9b4aa";
const MARMORE = "#d8d3c4";
const LARANJA = "#e8743b";

function hieroglifos(c, l, a, px) {
  tijolos("rgba(140,100,40,0.45)", 0.9, 1.2)(c, l, a, px);
  c.strokeStyle = "rgba(120,70,20,0.7)";
  c.lineWidth = Math.max(2, px * 0.07);
  for (let y = a - px * 1.2; y > 0; y -= px * 2.2) {
    const x = l / 2;
    c.beginPath();
    c.ellipse(x, y, px * 0.35, px * 0.18, 0, 0, Math.PI * 2);
    c.moveTo(x, y - px * 0.25);
    c.lineTo(x, y - px * 0.7);
    c.moveTo(x - px * 0.3, y + px * 0.5);
    c.lineTo(x + px * 0.3, y + px * 0.5);
    c.stroke();
  }
}

function colunaQueSobe(scene, ctx, x, botoes) {
  const fuste = -7;
  return mecanismoLigado(scene, ctx, {
    botoes,
    vel: 1.3,
    caminho: (k) => [x, -7.3 + 7.5 * k, 0],
    rabisco: {
      tracos: [
        [
          [-1, 0],
          [1, 0],
        ],
        [
          [-0.5, -0.3],
          [-0.5, fuste],
        ],
        [
          [0.5, -0.3],
          [0.5, fuste],
        ],
        [
          [0, -0.4],
          [0, fuste],
        ],
      ],
      cor: "#8d8a80",
      raio: 0.13,
      nome: "colunaGrega",
    },
  });
}

function ponteLevadica(scene, ctx, botoes) {
  const comprimento = 9.2;
  return mecanismoLigado(scene, ctx, {
    botoes,
    vel: 1.5,
    caminho: (k) => [88.5, -0.17, (-Math.PI / 2) * (1 - k)],
    rabisco: {
      tracos: [
        [
          [0, 0],
          [-comprimento, 0],
        ],
      ],
      cor: "#8a5a3c",
      raio: 0.17,
      nome: "ponteLevadica",
    },
    extras: (r) => {
      criarRabiscoSolido(scene, ctx, {
        tracos: [-2, -4, -6, -8].map((x) => [
          [x, -0.15],
          [x, 0.15],
        ]),
        cor: "#5a3a22",
        raio: 0.05,
        solido: false,
        nome: "tabuas",
      }).no.parent = r.no;
    },
  });
}

function templo(scene, ctx) {
  const tracos = [];
  for (const x of [63, 66.5, 70]) {
    tracos.push([
      [x - 0.45, 2.3],
      [x - 0.45, 6.6],
    ]);
    tracos.push([
      [x + 0.45, 2.3],
      [x + 0.45, 6.6],
    ]);
    tracos.push([
      [x - 0.75, 6.75],
      [x + 0.75, 6.75],
    ]);
  }
  tracos.push([
    [61.8, 7.1],
    [71.2, 7.1],
    [66.5, 9],
    [61.8, 7.1],
  ]);
  const r = criarRabiscoSolido(scene, ctx, { tracos, cor: "#9a9488", raio: 0.1, solido: false, sombra: false, nome: "templo" });
  r.no.position.z = 0.9;
}

export const historia = {
  id: "historia",
  materia: "História",
  cor: "#b5651d",
  papel: "pautada",
  spawn: [-5, 0],
  saida: [111, 1],
  semRasgo: [[80, 88.5]],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 20, topo: 0, cor: "#f1e3bf" },
    { x0: 29, x1: 44, topo: 0, cor: "#f1e3bf" },
    { x0: 39.4, x1: 41.6, topo: 4.6, flutuante: true, cor: MARMORE },
    { x0: 58, x1: 62, topo: 0 },
    { x0: 62, x1: 71, topo: 2.2, cor: MARMORE },
    { x0: 71, x1: 80, topo: 0 },
    { x0: 88.5, x1: 114, topo: 0, cor: "#e4e1da" },
    { x0: 114, x1: 118, topo: 14, cor: PEDRA },
  ],

  anotacoes: [
    { x: -1, y: 9, linhas: ["História"], tam: 150, cor: "#b5651d" },
    { x: -2.5, y: 4.6, linhas: ["Q ou Tab troca para", "o giz de cera pesado"] },
    { x: 4.2, y: 6.6, linhas: ["o giz cai de verdade!"], cor: LARANJA },
    { x: 9.5, y: 3.6, linhas: ["pise no botão:", "o portão abre"] },
    { x: 13, y: 7.6, linhas: ["mas ele fecha quando você sai...", "deixe um peso de giz no botão!"], largura: 1.5 },
    { x: 24.5, y: 4.4, linhas: ["ponte? volte para", "a caneta azul (Q)"] },
    { x: 36, y: 7.2, linhas: ["derrube o giz no botão", "lá em cima: ele trava!"] },
    { x: 51, y: 5.6, linhas: ["as colunas sobem!"] },
    { x: 66.5, y: 11.2, linhas: ["um templo grego!"], cor: "#8f9bb0" },
    { x: 106.5, y: 9.4, linhas: ["o giz também segura", "as bolas de papel"] },
    { x: 80.5, y: 6.4, linhas: ["o botão da ponte levadiça", "fica do outro lado do fosso"], largura: 1.4 },
    { x: 92, y: 8.6, linhas: ["duas travas lá dentro:", "um peso em cada botão"], largura: 1.2 },
    { x: 110.5, y: 5.2, linhas: ["fim da página →"] },
    { x: 8, y: 12.4, linhas: ["Egito · 2500 a.C."], cor: "#b09a70" },
    { x: 50, y: 12.6, linhas: ["Grécia · 400 a.C."], cor: "#8f9bb0" },
    { x: 93, y: 13.6, linhas: ["Idade Média · 1200"], cor: "#9a8f80" },
  ],
  doodles: [
    { x: 74, y: 12, tipo: "estrela", tam: 2.6 },
    { x: 106, y: 12, tipo: "nuvem", tam: 5 },
  ],

  checkpoints: [
    [31, 0],
    [74.5, 0],
  ],
  frascos: [
    [19, 1.2],
    [37.2, 1.2],
    [76.5, 1.2],
  ],
  tachinhas: [
    { x: 33.5, y: 0 },
    { x: 66.5, y: 2.2 },
    { x: 106.5, y: 0 },
  ],
  lancadores: [{ x: 112.5, y: 1.2, intervalo: 3.2, vel: -4.5 }],

  tinta: {
    trechos: [
      { x: 9, comprimento: 3, custoPincel: 1.5, nota: "giz: traço de 3 em cima do botão em 9 segura o portão em 17 aberto" },
      { x: 20, comprimento: 9, nota: "caneta: ponte reta de 20 a 29 sobre o rasgo" },
      { x: 38, comprimento: 3, custoPincel: 1.5, nota: "giz derrubado no botão da prateleira em (40,5; 4,6): as colunas sobem no poço" },
      { x: 78, comprimento: 3, custoPincel: 1.5, nota: "giz no botão em 89,7, do outro lado do fosso: a ponte levadiça baixa" },
      {
        x: 93,
        comprimento: 4,
        custoPincel: 1.5,
        nota: "giz: dois traços de 2, um em cada botão do pátio (99,6 e 101,9), abrem o portão em 97; no Difícil, desenhados já da ponte",
      },
    ],
  },

  especiais(scene, ctx) {
    rabiscos(scene, ctx, [
      { tipo: "piramide", x: 3, y: 8.6, tam: 6 },
      { tipo: "piramide", x: 26, y: 9.8, tam: 8 },
      { tipo: "esfinge", x: 36.5, y: 2, tam: 4 },
      { tipo: "ampulheta", x: 13, y: 11.6, tam: 2.4 },
      { tipo: "coluna", x: 46, y: 9.5, tam: 4 },
      { tipo: "vaso", x: 59.5, y: 2.2, tam: 2.6 },
      { tipo: "vaso", x: 76.5, y: 9.5, tam: 2.4 },
      { tipo: "castelo", x: 86, y: 11, tam: 6.5 },
      { tipo: "escudo", x: 104.5, y: 6.4, tam: 2.6 },
    ]);
    templo(scene, ctx);
    bloco(scene, ctx, { x0: 15.8, x1: 18.2, y0: 3.2, y1: 22, cor: AREIA, desenhar: hieroglifos, nome: "pilone" });
    bloco(scene, ctx, { x0: 95.6, x1: 98.4, y0: 3.2, y1: 22, cor: PEDRA, desenhar: tijolos("rgba(60,60,60,0.45)"), nome: "muralha" });

    const b1 = botao(scene, ctx, {
      x: 9,
      y: 0,
      fio: [
        [9.9, 0.3],
        [15.8, 0.3],
        [15.8, 2.6],
      ],
    });
    const g1 = portao(scene, ctx, { x: 17, y: 0, botoes: [b1] });

    const b2 = botao(scene, ctx, {
      x: 40.5,
      y: 4.6,
      largura: 1.6,
      trava: true,
      fio: [
        [41.5, 4.3],
        [46.5, 4.3],
        [46.5, 0.3],
        [56, 0.3],
      ],
    });
    const colunas = [48.5, 53.5].map((x) => colunaQueSobe(scene, ctx, x, [b2]));

    const fosso = liquido(scene, ctx, { x0: 80, x1: 88.5, y: -0.3, cor1: "#7fc0f0", cor2: "#2a6fb8", nome: "fosso" });
    const b3 = botao(scene, ctx, {
      x: 89.7,
      y: 0,
      fio: [
        [90.6, 0.3],
        [91.6, 0.3],
        [91.6, 3],
        [88.9, 3],
      ],
    });
    const ponte = ponteLevadica(scene, ctx, [b3]);

    const b4 = botao(scene, ctx, {
      x: 99.6,
      y: 0,
      largura: 1.6,
      fio: [
        [98.7, 0.3],
        [98.4, 0.3],
      ],
    });
    const b5 = botao(scene, ctx, {
      x: 101.9,
      y: 0,
      largura: 1.6,
      fio: [
        [101, 0.3],
        [100.5, 0.3],
      ],
    });
    const g2 = portao(scene, ctx, { x: 97, y: 0, botoes: [b4, b5] });

    return [b1, b2, b3, b4, b5, g1, ...colunas, ponte, g2, fosso];
  },
};
