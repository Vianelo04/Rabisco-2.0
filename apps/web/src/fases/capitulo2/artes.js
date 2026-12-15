import { criarRabiscoSolido, circulo } from "../../objetos/rabiscoSolido.js";
import { plataformaQueCai } from "../../objetos/plataformas.js";
import { liquido, gotejador } from "../../objetos/perigos.js";
import { capsulaDoJogador, capsulaTocaRetangulo } from "../../objetos/colisao.js";
import { tracoDecorativo } from "./objetos.js";
import { criarDoodles } from "./doodles.js";

const TURQUESA = "#1fa39a";
const MADEIRA = "#a8774a";
const CORES_DE_TINTA = ["#d64545", "#f5c518", "#3a7bd5", "#2e9e4f", "#e056a0", "#f0a500"];

function paletaQueCai(scene, ctx, [x, y], indice) {
  const plataforma = plataformaQueCai(
    scene,
    ctx,
    {
      tracos: [circulo(0, 0, 1.3, 0.42, 22), circulo(0.72, 0.02, 0.16, 0.12, 10)],
      cor: "#c98b4d",
      raio: 0.12,
      nome: "paleta",
    },
    [x, y]
  );
  CORES_DE_TINTA.slice(0, 4).forEach((cor, i) => {
    const manchas = criarRabiscoSolido(scene, ctx, {
      tracos: [circulo(0, 0, 0.13, 0.08, 8)],
      cor: CORES_DE_TINTA[(i + indice) % CORES_DE_TINTA.length] ?? cor,
      raio: 0.08,
      solido: false,
      sombra: false,
      nome: "manchaDaPaleta",
    });
    manchas.no.parent = plataforma.r.no;
    manchas.no.position.set(-0.85 + i * 0.4, 0.12 + (i % 2) * 0.04, -0.12);
  });
  return plataforma;
}

function poteDeTinta(scene, ctx, { x0, x1, tinta, cor1, cor2 }) {
  return liquido(scene, ctx, { x0, x1, y: tinta, cor1, cor2, nome: "tinta" + x0 });
}

function cavalete(scene, ctx, x0, x1, topo, base) {
  const meio = (x0 + x1) / 2;
  const alto = topo - 0.3;
  tracoDecorativo(
    scene,
    ctx,
    [
      [
        [meio - 3.4, base + 0.1],
        [meio - 0.3, alto],
        [meio + 2.8, base + 0.1],
      ],
      [
        [meio - 0.3, alto - 0.3],
        [meio + 0.4, base + 0.1],
      ],
      [
        [meio - 2.9, base + 1.3],
        [meio + 2.5, base + 1.3],
      ],
    ],
    { cor: MADEIRA, raio: 0.11, z: -1.25 }
  );
  tracoDecorativo(
    scene,
    ctx,
    [
      [
        [meio - 2.4, base + 1.5],
        [meio + 1.9, base + 1.5],
        [meio + 1.9, alto - 0.6],
        [meio - 2.4, alto - 0.6],
        [meio - 2.4, base + 1.5],
      ],
    ],
    { cor: "#fbf7ea", raio: 0.1, z: -1.3 }
  );
  tracoDecorativo(
    scene,
    ctx,
    [
      circulo(meio + 0.9, alto - 1.6, 0.55, 0.55, 16),
      [
        [meio - 2.1, base + 1.9],
        [meio - 1.1, base + 3.1],
        [meio - 0.2, base + 2.3],
        [meio + 0.8, base + 3.6],
        [meio + 1.6, base + 2.6],
      ],
    ],
    { cor: "#e056a0", raio: 0.08, z: -1.35 }
  );
}

function varalDePinceis(scene, ctx, { x0, x1, ponta, corda }) {
  const pinceis = [];
  const cerdas = [];
  let i = 0;
  for (let x = x0 + 0.5; x <= x1 - 0.4; x += 1.05, i++) {
    const balanco = (i % 2 ? 0.15 : -0.1) + (i % 3) * 0.05;
    pinceis.push([
      [x, corda],
      [x + balanco * 0.4, ponta + 0.65],
    ]);
    cerdas.push({ x: x + balanco * 0.4, cor: CORES_DE_TINTA[i % CORES_DE_TINTA.length] });
  }
  tracoDecorativo(
    scene,
    ctx,
    [
      [
        [x0 - 0.6, corda + 0.25],
        [(x0 + x1) / 2, corda - 0.05],
        [x1 + 0.6, corda + 0.25],
      ],
    ],
    { cor: "#6d7680", raio: 0.04, z: 0.2 }
  );
  criarRabiscoSolido(scene, ctx, { tracos: pinceis, cor: MADEIRA, raio: 0.1, solido: false, nome: "cabosDosPinceis" });
  for (const c of cerdas) {
    criarRabiscoSolido(scene, ctx, {
      tracos: [
        [
          [c.x - 0.16, ponta + 0.65],
          [c.x - 0.1, ponta + 0.2],
          [c.x, ponta],
          [c.x + 0.1, ponta + 0.2],
          [c.x + 0.16, ponta + 0.65],
        ],
      ],
      cor: c.cor,
      raio: 0.09,
      solido: false,
      nome: "cerdas",
    });
  }
  return {
    atualizar(_dt, { jogador, perderVida }) {
      if (!jogador.morto && capsulaTocaRetangulo(capsulaDoJogador(jogador.posicao), x0, x1, ponta, corda)) perderVida();
    },
    resetar() {},
  };
}

export const artes = {
  id: "artes",
  materia: "Artes",
  cor: TURQUESA,
  papel: "lisa",
  corChao: "#f7efe2",
  spawn: [-5, 0],
  saida: [125, 6.3],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 16, topo: 0 },
    { x0: 16, x1: 20, topo: 2 },
    { x0: 20, x1: 30, topo: -1.6, cor: "#d9d2c3" },
    { x0: 30, x1: 44, topo: 2.5 },
    { x0: 56, x1: 70, topo: 2.5 },
    { x0: 70, x1: 82, topo: 8.3 },
    { x0: 88, x1: 100, topo: 8.3 },
    { x0: 100, x1: 111, topo: 4, cor: "#d9d2c3" },
    { x0: 111, x1: 117.5, topo: 6.3 },
    { x0: 119.5, x1: 128, topo: 6.3 },
    { x0: 128, x1: 132, topo: 18 },
  ],

  anotacoes: [
    { x: -1, y: 9, linhas: ["Artes"], tam: 150, cor: TURQUESA },
    { x: -2.5, y: 4.4, linhas: ["a aula mais bagunçada:", "cuidado onde pisa!"] },
    { x: 25, y: 6.4, linhas: ["pote de tinta! um marca-texto", "no meio, em cima da tinta"], cor: "#5c8a00" },
    { x: 50, y: 7.4, linhas: ["as paletas caem:", "não pare!"] },
    { x: 61.5, y: 8.4, linhas: ["cavalete alto: quique forte", "entre uma gota e outra"], cor: "#5c8a00" },
    { x: 79.5, y: 13.4, linhas: ["varal de pincéis: nada de pular!", "aqui é com a caneta azul"], cor: "#1d3c8f" },
    { x: 95.5, y: 13, linhas: ["o grande pote:", "quique inclinado na beirada"], cor: "#5c8a00" },
    { x: 25, y: 3.4, linhas: ["guache azul"], cor: "#3a7bd5", tam: 80 },
    { x: 105.5, y: 7.4, linhas: ["guache rosa"], cor: "#e056a0", tam: 80 },
    { x: 122.5, y: 11.4, linhas: ["fim do recreio!"], tam: 120, cor: TURQUESA },
    { x: 37, y: 11, linhas: ["azul + amarelo = verde"], cor: "#9fc9c4" },
    { x: 96, y: 18, linhas: ["obra-prima"], cor: "#9fc9c4" },
  ],

  checkpoints: [
    [33, 2.5],
    [74, 8.3],
  ],
  frascos: [
    [12, 1.2],
    [60, 3.7],
    [77, 9.5],
  ],
  tachinhas: [
    { x: 6.4, y: 0 },
    { x: 7.4, y: 0 },
    { x: 40, y: 2.5 },
  ],
  lancadores: [{ x: 127.5, y: 7.5, intervalo: 2.8, vel: -5 }],

  tinta: {
    trechos: [
      {
        x: 20,
        comprimento: 2.5,
        custoPincel: 1.5,
        nota: "marca-texto plano de 25 a 27,5 a 0,4, em cima da tinta do pote: pular da beirada em 20 nele e quicar até a outra borda em 30",
      },
      {
        x: 70,
        comprimento: 2.5,
        custoPincel: 1.5,
        nota: "marca-texto plano de 67,5 a 70 e segurar o pulo: o cavalete tem 5,8, entre as gotas do conta-gotas",
      },
      {
        x: 82,
        comprimento: 6,
        nota: "ponte de caneta reta de 82 a 88 por baixo do varal: quicar ou pular ali encosta nos pincéis",
      },
      {
        x: 100,
        comprimento: 3,
        custoPincel: 1.5,
        nota: "marca-texto bem inclinado \\ na beirada, de (99,6; 8,4) a (101,8; 6,4): voa por cima do grande pote até 111",
      },
    ],
  },

  especiais(scene, ctx) {
    const objetos = [];
    objetos.push(poteDeTinta(scene, ctx, { x0: 20, x1: 30, tinta: -0.4, cor1: "#7fd3ff", cor2: "#3a7bd5" }));

    [
      [47, 2.4],
      [50.5, 2.9],
      [54, 2.4],
    ].forEach((p, i) => objetos.push(paletaQueCai(scene, ctx, p, i)));

    objetos.push(gotejador(scene, ctx, { x: 68.6, yTopo: 11.5, intervalo: 1.5, cor: "#f5c518" }));
    cavalete(scene, ctx, 70, 82, 8.3, 2.5);

    objetos.push(varalDePinceis(scene, ctx, { x0: 82.2, x1: 87.8, ponta: 10.9, corda: 12.6 }));

    objetos.push(poteDeTinta(scene, ctx, { x0: 100, x1: 111, tinta: 5.2, cor1: "#ff9ad5", cor2: "#e056a0" }));

    criarDoodles(scene, ctx, [
      { x: 6, y: 12, tipo: "paleta", tam: 3.4 },
      { x: 18, y: 10, tipo: "respingo", tam: 2.2, cor: "#3a7bd5" },
      { x: 42, y: 13, tipo: "arcoIris", tam: 5, largura: 1.6 },
      { x: 58, y: 12.5, tipo: "pincel", tam: 3, giro: -0.2 },
      { x: 76, y: 16.5, tipo: "respingo", tam: 2.6, cor: "#f5c518" },
      { x: 95, y: 13, tipo: "respingo", tam: 2, cor: "#2e9e4f" },
      { x: 114, y: 13.5, tipo: "paleta", tam: 2.6, giro: 0.3 },
      { x: 126, y: 14, tipo: "respingo", tam: 2.4, cor: "#e056a0" },
    ]);
    return objetos;
  },
};
