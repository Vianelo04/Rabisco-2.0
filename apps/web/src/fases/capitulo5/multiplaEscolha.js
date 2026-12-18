import { botao, portao, bloco } from "../../objetos/mecanismos.js";
import { criarDoodles } from "../capitulo3/doodles.js";
import { rabiscos } from "../capitulo4/doodles.js";
import { campoDoCabecalho, carimbo, letreiro, VERMELHO_DA_PROVA } from "./prova.js";
import { planoDaSala, salaDeQuestao } from "./sala.js";

const AZUL = "#1d3c8f";
const LARANJA = "#e8743b";

const SALAS = [
  {
    plano: planoDaSala({ x: 22, certa: 1 }),
    pergunta: "1. Quanto é 7 × 8?",
    opcoes: ["54", "56", "58", "63"],
  },
  {
    plano: planoDaSala({ x: 60, certa: 2 }),
    pergunta: "2. Qual palavra é um verbo?",
    opcoes: ["mesa", "azul", "pular", "ontem"],
  },
  {
    plano: planoDaSala({ x: 98, certa: 0 }),
    pergunta: "3. O que gira um cata-vento?",
    opcoes: ["o vento", "a chuva", "o sol", "a lua"],
  },
  {
    plano: planoDaSala({ x: 137, certa: 3 }),
    pergunta: ["4. O que pesa mais: 1 kg de", "algodão ou 1 kg de ferro?"],
    opcoes: ["algodão", "ferro", "depende", "os dois igual"],
  },
];

const [S1, S2, S3, S4] = SALAS.map((s) => s.plano);

export const multiplaEscolha = {
  id: "multipla-escolha",
  materia: "Múltipla Escolha",
  mecanica: "vento",
  cor: VERMELHO_DA_PROVA,
  papel: "prova",
  spawn: [-5, 0],
  saida: [169, 1],
  mensagemFinal: "Múltipla Escolha entregue! As outras questões da prova chegam em breve.",

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 3, topo: 0 },
    { x0: 19, x1: S1.x, topo: 0 },
    S1.degrau,
    { x0: S1.inicioDaLaje, x1: 47, topo: 0 },
    { x0: 56, x1: S2.x, topo: 0 },
    S2.degrau,
    { x0: S2.inicioDaLaje, x1: 88, topo: 0 },
    { x0: 88, x1: 94, topo: 4.6, cor: "#e7d3b0" },
    { x0: 94, x1: S3.x, topo: 0 },
    S3.degrau,
    { x0: S3.inicioDaLaje, x1: 124.5, topo: 0 },
    { x0: 124.5, x1: 131, topo: 8, cor: "#cfe3f2" },
    { x0: 131, x1: S4.x, topo: 0 },
    S4.degrau,
    { x0: S4.inicioDaLaje, x1: 175, topo: 0 },
    { x0: 175, x1: 179, topo: 14 },
  ],

  correntes: [
    {
      tipo: "ventilador",
      x: 122.5,
      y: 1.35,
      direcao: [0, 1],
      alcance: 10.5,
      largura: 2.6,
      forca: 11,
      suporte: [0, -1.35],
      solido: [1.8, 1.2],
      cor: AZUL,
    },
  ],

  anotacoes: [
    { x: -1, y: 9, linhas: ["Múltipla Escolha"], tam: 130, cor: VERMELHO_DA_PROVA },
    { x: -3, y: 4.4, linhas: ["primeiro, o cabeçalho:", "pule nos riscos"] },
    { x: 19.5, y: 4.2, linhas: ["um traço que termina", "dentro da bolinha", "marca a resposta"], tam: 80, cor: VERMELHO_DA_PROVA },
    { x: 30, y: 1.6, linhas: ["porta errada? pegadinha!"], tam: 64 },
    { x: 51.5, y: 3.6, linhas: ["ponte de caneta"] },
    { x: 84, y: 6.6, linhas: ["rampa de caneta", "até a prateleira"] },
    { x: 118.5, y: 7.2, linhas: ["deixe o vento", "levar você"] },
    { x: 158, y: 4.6, linhas: ["pise no botão:", "você também pesa!"], tam: 80, cor: LARANJA },
    { x: 168, y: 5, linhas: ["entregar a prova →"] },
  ],

  checkpoints: [
    [58, 0],
    [134, 0],
  ],
  frascos: [
    [59.5, 1.2],
    [96, 1.2],
    [135.5, 1.2],
  ],
  tachinhas: SALAS.flatMap((s) => s.plano.tachinhas),

  tinta: {
    trechos: [
      {
        x: S1.inicioDaLaje,
        comprimento: 10.2,
        nota: "traço curto (~1,2) que termina na bolinha b (56) abre o portão; depois, ponte reta de caneta de 47 a 56 sobre o rasgo",
      },
      {
        x: S2.inicioDaLaje,
        comprimento: 7.7,
        nota: "traço curto (~1,2) na bolinha c (pular); depois, rampa a 45° de (83,4; 0) até a quina da prateleira (88; 4,6)",
      },
      {
        x: S3.inicioDaLaje,
        comprimento: 1.2,
        nota: "traço curto na bolinha a (o vento); a corrente do ventilador em 122,5 leva até a prateleira de 8, sem tinta",
      },
      {
        x: S4.inicioDaLaje,
        comprimento: 1.2,
        nota: "traço curto na bolinha d (os dois igual); pise no botão de 1 kg em 160 e o portão final em 164 abre",
      },
    ],
  },

  especiais(scene, ctx) {
    campoDoCabecalho(scene, ctx, { rotulo: "Nome:", x0: 5, x1: 10.5, y: 1.6 });
    campoDoCabecalho(scene, ctx, { rotulo: "Turma:", x0: 12.5, x1: 16.5, y: 3 });
    campoDoCabecalho(scene, ctx, { rotulo: "Data:", x0: 23.5, x1: 27, y: 7.6, solido: false });
    carimbo(scene, ctx, { x: 12, y: 8.6, linhas: ["PROVA FINAL"] });
    criarDoodles(scene, ctx, [{ x: 117, y: 12.5, tipo: "catavento", tam: 3.4 }]);
    rabiscos(scene, ctx, [
      { tipo: "letra", texto: "7×8=?", x: 51.5, y: 9.4, tam: 3.4, cor: "#8f7a5a" },
      { tipo: "lapis", x: 91, y: 8.6, tam: 2.6, giro: 0.3 },
      { tipo: "estrela", x: 128, y: 12.4, tam: 2.2, cor: "#f5c518" },
      { tipo: "apontador", x: 160, y: 9.6, tam: 2.4 },
    ]);

    const salas = SALAS.flatMap((s) => salaDeQuestao(scene, ctx, s.plano, s));

    const quilo = botao(scene, ctx, { x: 160, y: 0, pesoMinimo: 0.5, trava: true, rotulo: "1 kg", cor: LARANJA });
    bloco(scene, ctx, { x0: 163.1, x1: 164.9, y0: 3.2, y1: 20, cor: "#e2d5b8", nome: "muroFinal" });
    letreiro(scene, ctx, { x: 164, y: 3.75, texto: "fim", cor: LARANJA });
    const portaFinal = portao(scene, ctx, { x: 164, y: 0, botoes: [quilo], trava: true, cor: LARANJA });

    return [...salas, quilo, portaFinal];
  },
};
