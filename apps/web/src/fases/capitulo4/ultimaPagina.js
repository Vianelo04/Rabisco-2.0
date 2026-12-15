import { criarRabiscoSolido } from "../../objetos/rabiscoSolido.js";
import { liquido, gotejador } from "../../objetos/perigos.js";
import { botao, portao, bloco, tijolos, mecanismoLigado } from "../../objetos/mecanismos.js";
import { clipeGigante } from "../../objetos/clipeGigante.js";
import { rabiscos } from "./doodles.js";

const VERMELHO = "#c0392b";
const LARANJA = "#e8743b";
const PAPELAO = "#e7d3b0";
const TINTA = "#3a4bd8";

function elevador(scene, ctx, x, topo, subida, botoes) {
  return mecanismoLigado(scene, ctx, {
    botoes,
    vel: 1.6,
    caminho: (k) => [x, topo - 0.17 + subida * k, 0],
    rabisco: {
      tracos: [
        [
          [-1.3, 0],
          [1.3, 0],
        ],
        [
          [-1.1, -0.2],
          [0, -0.9],
          [1.1, -0.2],
        ],
      ],
      cor: LARANJA,
      raio: 0.17,
      nome: "elevador",
    },
  });
}

function prateleira(scene, ctx, x0, x1, topo) {
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [x0 + 0.2, topo - 0.8],
        [x0 + 0.6, topo + 1.2],
      ],
      [
        [x1 - 0.2, topo - 0.8],
        [x1 - 0.6, topo + 1.2],
      ],
    ],
    cor: "#7a5c3e",
    raio: 0.1,
    solido: false,
    nome: "suportes",
  });
}

export const ultimaPagina = {
  id: "ultima-pagina",
  materia: "Última Página",
  cor: VERMELHO,
  papel: "quadriculada",
  spawn: [-5, 0],
  saida: [113, 1],
  semRasgo: [[18, 27]],
  mensagemFinal: "A Borracha ficou presa no clipe. O caderno está salvo... até o próximo ano letivo!",

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 18, topo: 0, cor: PAPELAO },
    { x0: 27, x1: 44, topo: 0, cor: PAPELAO },
    { x0: 44, x1: 58, topo: 4.5, cor: "#dcc49a" },
    { x0: 61, x1: 72, topo: 8.5, cor: "#d2b98c" },
    { x0: 72, x1: 118, topo: 0, cor: PAPELAO },
    { x0: 89.5, x1: 92.5, topo: 5, flutuante: true, cor: "#b08a5a" },
    { x0: 118, x1: 122, topo: 14 },
  ],

  anotacoes: [
    { x: -2, y: 9, linhas: ["Última Página"], tam: 150, cor: VERMELHO },
    { x: 3.5, y: 3.4, linhas: ["três botões pesados", "e um clipe gigante..."], tam: 80 },
    { x: 12.5, y: 3.2, linhas: ["botão na ilha: peso 1", "= um giz de 2 ou mais"], tam: 70, cor: LARANJA },
    { x: 22.5, y: 6.4, linhas: ["não caia na tinta!"], tam: 70 },
    { x: 37, y: 5.6, linhas: ["degrau alto: rampa", "de caneta (Q)"] },
    { x: 53.5, y: 9.9, linhas: ["suba no elevador e jogue", "giz no botão lá em cima"] },
    { x: 48.5, y: 7.6, linhas: ["subiu sem você? desfaça (Z)"], tam: 64 },
    { x: 67, y: 12.6, linhas: ["lá embaixo, o último botão"], tam: 70 },
    { x: 83.5, y: 6.4, linhas: ["peso 1,4 na prateleira", "solta o clipe gigante!"], cor: VERMELHO },
    { x: 84, y: 3.2, linhas: ["o giz também é guarda-chuva"], tam: 64 },
    { x: 107.5, y: 5, linhas: ["fim do caderno →"] },
  ],
  doodles: [{ x: 108, y: 10.5, tipo: "nuvem", tam: 5 }],

  checkpoints: [
    [34, 0],
    [76, 0],
  ],
  frascos: [
    [36.5, 1.2],
    [47, 5.7],
    [78.5, 1.2],
  ],
  tachinhas: [
    { x: 5, y: 0 },
    { x: 11.5, y: 0 },
    { x: 69.5, y: 8.5 },
    { x: 81, y: 0 },
  ],
  lancadores: [{ x: 57.6, y: 5.7, intervalo: 3.4, vel: -4.5 }],

  tinta: {
    trechos: [
      {
        x: 18,
        comprimento: 2.4,
        custoPincel: 1.5,
        nota: "giz de 2,4 (peso 1,2) derrubado no botão da ilha (22,5) segura o portão em 30,5",
      },
      { x: 39.5, comprimento: 6.4, nota: "caneta: rampa a 45° do chão em 39,5 até a quina do degrau de 4,5 em 44" },
      {
        x: 59,
        comprimento: 3,
        custoPincel: 1.5,
        nota: "giz de 3 (peso 1,5) no botão de 1,4 lá em cima, em (64,5; 8,5), com você no elevador em 59,5: ele sobe até 8,5",
      },
      {
        x: 89,
        comprimento: 3,
        custoPincel: 1.5,
        nota: "giz de 3 (peso 1,5) na prateleira em (91; 5): o clipe gigante prende a Borracha e o portão final em 98,5 abre",
      },
    ],
  },

  especiais(scene, ctx) {
    rabiscos(scene, ctx, [
      { tipo: "letra", texto: "TABUADA", x: 8, y: 9.6, tam: 4.6, cor: "#8f7a5a" },
      { tipo: "letra", texto: "2×3=6", x: 30.5, y: 9.4, tam: 3.4, cor: "#8f7a5a" },
      { tipo: "letra", texto: "7×8=56", x: 41, y: 9.6, tam: 3.4, cor: "#8f7a5a" },
      { tipo: "letra", texto: "9×9=81", x: 72, y: 13.2, tam: 3.4, cor: "#8f7a5a" },
      { tipo: "lapis", x: 15.5, y: 5.2, tam: 2.6, giro: 0.3 },
      { tipo: "apontador", x: 46, y: 9.4, tam: 2.4 },
      { tipo: "estrela", x: 60, y: 14, tam: 2.2, cor: "#f5c518" },
      { tipo: "balao", texto: "FÉRIAS!", x: 103.5, y: 7.4, tam: 4, cor: VERMELHO },
      { tipo: "trofeu", x: 112, y: 6.8, tam: 3 },
      { tipo: "estrela", x: 116, y: 9.5, tam: 2, cor: LARANJA },
    ]);

    const fosso = liquido(scene, ctx, { x0: 18, x1: 27, y: -0.3, cor1: "#5b6bd6", cor2: "#1a1f5c", nome: "tinteiro" });
    bloco(scene, ctx, { x0: 21.7, x1: 23.3, y0: -8, y1: 0, cor: "#d9c7a5", desenhar: tijolos("rgba(80,60,30,0.4)"), nome: "ilha" });
    const b1 = botao(scene, ctx, {
      x: 22.5,
      y: 0,
      largura: 1.4,
      pesoMinimo: 1,
      rotulo: "peso 1",
      cor: LARANJA,
      fio: [
        [23.3, 0.2],
        [23.4, -0.7],
        [27.1, -0.7],
        [27.1, 0.3],
        [29.6, 0.3],
      ],
    });
    bloco(scene, ctx, { x0: 29.6, x1: 31.4, y0: 3.2, y1: 22, cor: "#c9b28a", desenhar: tijolos("rgba(80,60,30,0.4)"), nome: "muro1" });
    const g1 = portao(scene, ctx, { x: 30.5, y: 0, botoes: [b1] });

    const b2 = botao(scene, ctx, {
      x: 64.5,
      y: 8.5,
      pesoMinimo: 1.4,
      rotulo: "peso 1,4",
      cor: LARANJA,
      fio: [
        [63.6, 8.8],
        [61.3, 8.8],
      ],
    });
    const subida = elevador(scene, ctx, 59.5, 4.5, 4, [b2]);

    prateleira(scene, ctx, 89.5, 92.5, 5);
    const b3 = botao(scene, ctx, { x: 91, y: 5, largura: 2, pesoMinimo: 1.4, trava: true, rotulo: "peso 1,4", cor: VERMELHO });
    const gotas = gotejador(scene, ctx, { x: 87.4, yTopo: 9.6, intervalo: 1.5, cor: TINTA });
    const clipe = clipeGigante(scene, ctx, { botoes: [b3], espera: [95.5, 3.6] });
    bloco(scene, ctx, { x0: 97.6, x1: 99.4, y0: 3.2, y1: 22, cor: "#c9b28a", desenhar: tijolos("rgba(80,60,30,0.4)"), nome: "muroFinal" });
    const g3 = portao(scene, ctx, { x: 98.5, y: 0, botoes: [clipe], trava: true, cor: VERMELHO });

    return [b1, b2, b3, g1, subida, clipe, g3, fosso, gotas];
  },
};
