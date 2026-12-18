import { campoDoCabecalho, carimbo, VERMELHO_DA_PROVA } from "./prova.js";

export const multiplaEscolha = {
  id: "multipla-escolha",
  materia: "Múltipla Escolha",
  mecanica: "vento",
  cor: VERMELHO_DA_PROVA,
  papel: "prova",
  spawn: [-5, 0],
  saida: [30, 1],

  chaos: [
    { x0: -12, x1: -9, topo: 12 },
    { x0: -9, x1: 3, topo: 0 },
    { x0: 19, x1: 34, topo: 0 },
    { x0: 34, x1: 38, topo: 14 },
  ],

  anotacoes: [{ x: -1, y: 9, linhas: ["Múltipla Escolha"], tam: 130, cor: VERMELHO_DA_PROVA }],

  checkpoints: [],
  frascos: [],

  tinta: { trechos: [] },

  especiais(scene, ctx) {
    campoDoCabecalho(scene, ctx, { rotulo: "Nome:", x0: 5, x1: 10.5, y: 1.6 });
    campoDoCabecalho(scene, ctx, { rotulo: "Turma:", x0: 12.5, x1: 16.5, y: 3 });
    campoDoCabecalho(scene, ctx, { rotulo: "Data:", x0: 22.5, x1: 26, y: 5.2, solido: false });
    carimbo(scene, ctx, { x: 14, y: 8.2, linhas: ["PROVA FINAL"] });
    return [];
  },
};
