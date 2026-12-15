import { criarRabiscoSolido, circulo } from "../../objetos/rabiscoSolido.js";
import { plataformaMovel, plataformaQueCai } from "../../objetos/plataformas.js";
import { capsulaDoJogador, capsulaTocaRetangulo } from "../../objetos/colisao.js";
import { trampolim, tracoDecorativo } from "./objetos.js";
import { criarDoodles } from "./doodles.js";

const ROXO = "#7b4bb7";
const TINTA_PRETA = "#2b2b2b";
const BATIDA = 0.6;

const suave = (k) => k * k * (3 - 2 * k);

function noRitmo([x, y], alturas, fase = 0) {
  return (t) => {
    const batidas = t / BATIDA + fase;
    const i = Math.floor(batidas);
    const k = suave(Math.min(1, (batidas - i) / 0.3));
    const de = alturas[(((i - 1) % alturas.length) + alturas.length) % alturas.length];
    const para = alturas[((i % alturas.length) + alturas.length) % alturas.length];
    return [x, y + de + (para - de) * k, 0];
  };
}

function tracosDaNota({ haste = true, bandeira = true } = {}) {
  const tracos = [
    circulo(0, 0, 0.85, 0.42, 18),
    [
      [-0.55, -0.12],
      [-0.2, 0.25],
      [0.05, -0.28],
      [0.35, 0.22],
      [0.6, -0.08],
    ],
  ];
  if (!haste) return tracos;
  tracos.push([
    [-0.8, -0.1],
    [-0.8, -2.2],
  ]);
  if (bandeira)
    tracos.push([
      [-0.8, -2.2],
      [-0.25, -1.6],
      [-0.3, -1.0],
    ]);
  return tracos;
}

function notaQueDanca(scene, ctx, base, alturas, fase, cor = ROXO) {
  return plataformaMovel(scene, ctx, { tracos: tracosDaNota(), cor, raio: 0.12, nome: "nota" }, noRitmo(base, alturas, fase));
}

function pentagrama(scene, ctx, x0, x1, y, cor = "#b9a6d6") {
  const linhas = [];
  for (let i = 0; i < 5; i++)
    linhas.push([
      [x0, y + i * 0.55],
      [x1, y + i * 0.55],
    ]);
  tracoDecorativo(scene, ctx, linhas, { cor, raio: 0.035, z: 1.15 });
}

function suavizar(pontos, voltas = 2) {
  let atual = pontos;
  for (let v = 0; v < voltas; v++) {
    const novo = [atual[0]];
    for (let i = 0; i < atual.length - 1; i++) {
      const [ax, ay] = atual[i];
      const [bx, by] = atual[i + 1];
      novo.push([ax * 0.75 + bx * 0.25, ay * 0.75 + by * 0.25], [ax * 0.25 + bx * 0.75, ay * 0.25 + by * 0.75]);
    }
    novo.push(atual[atual.length - 1]);
    atual = novo;
  }
  return atual;
}

const CLAVE_DE_SOL = [
  [-0.35, -0.5],
  [-0.15, -0.8],
  [0.15, -0.75],
  [0.3, -0.45],
  [0.25, -0.1],
  [0.18, 0.7],
  [0.1, 1.7],
  [0.05, 2.6],
  [0.1, 3.3],
  [0.32, 3.75],
  [0.48, 3.5],
  [0.38, 3.0],
  [0.0, 2.55],
  [-0.42, 2.1],
  [-0.66, 1.5],
  [-0.6, 0.9],
  [-0.3, 0.45],
  [0.15, 0.3],
  [0.6, 0.45],
  [0.8, 0.9],
  [0.65, 1.35],
  [0.25, 1.5],
  [-0.1, 1.3],
  [-0.15, 0.95],
  [0.1, 0.78],
];

function claveDeSol(scene, ctx, [x, y], escala, cor = ROXO) {
  const pontos = suavizar(CLAVE_DE_SOL).map(([a, b]) => [a * escala, b * escala]);
  tracoDecorativo(scene, ctx, [pontos], { cor, raio: 0.12, posicao: [x, y], nome: "claveDeSol", z: -1.25 });
  tracoDecorativo(scene, ctx, [circulo(-0.32 * escala, -0.5 * escala, 0.16 * escala, 0.16 * escala, 10)], {
    cor,
    raio: 0.12,
    posicao: [x, y],
    nome: "pingoDaClave",
    z: -1.25,
  });
}

function sustenidos(scene, ctx, { x0, x1, y, cor = "#c0392b" }) {
  const tracos = [];
  for (let x = x0 + 0.5; x < x1 - 0.3; x += 1.1) {
    tracos.push(
      [
        [x - 0.18, y + 0.05],
        [x - 0.12, y + 0.85],
      ],
      [
        [x + 0.16, y + 0.02],
        [x + 0.22, y + 0.82],
      ],
      [
        [x - 0.4, y + 0.3],
        [x + 0.45, y + 0.42],
      ],
      [
        [x - 0.42, y + 0.55],
        [x + 0.43, y + 0.67],
      ]
    );
  }
  criarRabiscoSolido(scene, ctx, { tracos, cor, raio: 0.065, solido: false, nome: "sustenidos" });
  return {
    atualizar(_dt, { jogador, perderVida }) {
      if (!jogador.morto && capsulaTocaRetangulo(capsulaDoJogador(jogador.posicao), x0, x1, y, y + 0.8)) perderVida();
    },
    resetar() {},
  };
}

export const musica = {
  id: "musica",
  materia: "Música",
  cor: ROXO,
  papel: "pautada",
  corChao: "#efe6f7",
  spawn: [-5, 0],
  saida: [118.5, 12],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 12, topo: 0 },
    { x0: 12, x1: 20, topo: 6.6 },
    { x0: 36, x1: 52, topo: 3 },
    { x0: 52, x1: 60, topo: 8.8 },
    { x0: 60, x1: 86, topo: 3 },
    { x0: 96.5, x1: 106, topo: 3 },
    { x0: 106, x1: 113, topo: 12 },
    { x0: 115, x1: 122, topo: 12 },
    { x0: 122, x1: 126, topo: 22 },
  ],

  anotacoes: [
    { x: -1, y: 9, linhas: ["Música"], tam: 150, cor: ROXO },
    { x: 3.5, y: 4.2, linhas: ["a mola quica sozinha.", "segure o pulo ao cair nela:", "quique forte!"] },
    { x: 28, y: 9.6, linhas: ["as notas dançam", "no ritmo: 1, 2, 1, 2"] },
    { x: 45.5, y: 8.6, linhas: ["clave de sol bem alta:", "marca-texto e quique forte"], cor: "#5c8a00" },
    { x: 73.5, y: 8.8, linhas: ["sustenidos espetam!", "dois marca-textos: pula-pula"], cor: "#5c8a00" },
    { x: 92, y: 8, linhas: ["as notas soltas caem"] },
    { x: 95.5, y: 8.4, linhas: ["escada de quiques:", "um no chão, outro na nota"], cor: "#5c8a00" },
    { x: 110, y: 16.6, linhas: ["pausa! espere o zero", "cair no buraco e pule"] },
    { x: 118.5, y: 16.2, linhas: ["bravo!"], tam: 130, cor: ROXO },
    { x: 8, y: 12.2, linhas: ["dó ré mi fá sol"], cor: "#b9a6d6" },
    { x: 64, y: 14, linhas: ["♩ = 100"], cor: "#b9a6d6" },
  ],

  checkpoints: [
    [38.5, 3],
    [82.5, 3],
  ],
  frascos: [
    [42, 4.2],
    [64, 4.2],
    [94, 5],
  ],
  lancadores: [{ x: 121, y: 13.2, intervalo: 3.2, vel: -4.5 }],
  estiloObstaculos: { bola: "zero" },

  tinta: {
    trechos: [
      {
        x: 52,
        comprimento: 2.5,
        custoPincel: 1.5,
        nota: "marca-texto plano no chão de 49,5 a 52 e segurar o pulo: a clave tem 5,8 e o quique forte sobe 6,4",
      },
      {
        x: 65,
        comprimento: 5.5,
        custoPincel: 1.5,
        nota: "pula-pula sobre os sustenidos: marca-texto de 66,6 a 69,1 e outro de 74,5 a 77,5, a 0,9 do chão",
      },
      {
        x: 98,
        comprimento: 5,
        custoPincel: 1.5,
        nota: "escada de quiques: marca-texto de 98,2 a 100,7 no chão e outro de 102,8 a 105,3 em cima da nota (104; 6,9), até o topo em 12",
      },
    ],
  },

  especiais(scene, ctx) {
    const objetos = [];
    objetos.push(trampolim(scene, ctx, { x: 10, y: 0.55, base: 0, largura: 1.8, estilo: "mola", cor: "#9aa3ad" }));

    objetos.push(notaQueDanca(scene, ctx, [23.5, 5], [0, 0.6], 0));
    objetos.push(notaQueDanca(scene, ctx, [27.5, 4], [0.6, 0], 0));
    objetos.push(notaQueDanca(scene, ctx, [31.5, 3], [0, 0.6], 0));
    pentagrama(scene, ctx, 20, 36, 11);

    claveDeSol(scene, ctx, [56, 4.4], 1.1);
    pentagrama(scene, ctx, 52, 60, 4.4, "#d8cce9");

    objetos.push(sustenidos(scene, ctx, { x0: 66, x1: 81, y: 3 }));

    for (const [x, y] of [
      [90, 3],
      [94, 3.4],
    ]) {
      objetos.push(
        plataformaQueCai(scene, ctx, { tracos: tracosDaNota({ bandeira: false }), cor: TINTA_PRETA, raio: 0.11, nome: "notaSolta" }, [x, y])
      );
    }

    criarRabiscoSolido(scene, ctx, {
      tracos: tracosDaNota({ haste: false }),
      cor: ROXO,
      raio: 0.13,
      posicao: [104, 6.9],
      nome: "notaDaEscada",
    });
    pentagrama(scene, ctx, 96.5, 106, 9.6);

    criarDoodles(scene, ctx, [
      { x: 17, y: 12.5, tipo: "colcheia", tam: 2.6 },
      { x: 47, y: 14, tipo: "semicolcheias", tam: 3 },
      { x: 78, y: 12.5, tipo: "colcheia", tam: 2.4, giro: 0.3 },
      { x: 108, y: 19, tipo: "claveDeSol", tam: 4 },
      { x: 88, y: 13, tipo: "semicolcheias", tam: 2.4 },
    ]);
    return objetos;
  },
};
