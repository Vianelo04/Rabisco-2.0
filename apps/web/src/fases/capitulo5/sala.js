import { portao, bloco, mecanismoLigado } from "../../objetos/mecanismos.js";
import { marcarResposta } from "../../objetos/marcarResposta.js";
import { letreiro, VERMELHO_DA_PROVA } from "./prova.js";

const ALTURA_DO_DEGRAU = 1.7;
const ALTURA_DA_LAJE = 3.4;
const ESPESSURA_DA_LAJE = 0.4;
const LARGURA_DO_ALCAPAO = 1.6;
const ESPACO_ENTRE_BOLINHAS = 2.5;
const ACIMA_DA_LAJE = 3;
const COR_DA_LAJE = "#eadfc6";
const COR_DO_ALCAPAO = "#b9824f";
const COR_DO_MURO = "#e2d5b8";

export function planoDaSala({ x, base = 0, quantas = 4, certa }) {
  const laje = base + ALTURA_DA_LAJE;
  const inicioDaLaje = x + 2;
  const bolinhas = Array.from({ length: quantas }, (_, i) => inicioDaLaje + 2 + i * ESPACO_ENTRE_BOLINHAS);
  const xPortao = bolinhas[quantas - 1] + 2.5;
  const fimDaLaje = xPortao + 5;
  const alcapoes = bolinhas.map((xb, i) => ({ i, x: xb })).filter(({ i }) => i !== certa);
  const buracos = alcapoes.map(({ x: xb }) => [xb - LARGURA_DO_ALCAPAO / 2, xb + LARGURA_DO_ALCAPAO / 2]);
  const pedacos = [];
  let x0 = inicioDaLaje;
  for (const [b0, b1] of buracos) {
    pedacos.push([x0, b0]);
    x0 = b1;
  }
  pedacos.push([x0, fimDaLaje]);
  return {
    x,
    base,
    laje,
    certa,
    inicioDaLaje,
    fimDaLaje,
    xPortao,
    yBolinhas: laje + ACIMA_DA_LAJE,
    bolinhas,
    alcapoes,
    pedacos,
    degrau: { x0: x, x1: inicioDaLaje, topo: base + ALTURA_DO_DEGRAU },
    tachinhas: [
      { x: fimDaLaje - 2.4, y: base },
      { x: fimDaLaje - 1.2, y: base },
    ],
  };
}

function metadeDoAlcapao(scene, ctx, { xDobradica, y, lado, botoes }) {
  const meia = LARGURA_DO_ALCAPAO / 4;
  return mecanismoLigado(scene, ctx, {
    botoes,
    trava: true,
    vel: 4,
    caminho: (k) => {
      const angulo = (Math.PI / 2) * k;
      return [xDobradica + lado * meia * Math.cos(angulo), y - meia * Math.sin(angulo), -lado * angulo];
    },
    rabisco: {
      tracos: [
        [
          [-meia + 0.05, 0],
          [meia - 0.05, 0],
        ],
      ],
      cor: COR_DO_ALCAPAO,
      raio: 0.2,
      espessura: ESPESSURA_DA_LAJE,
      nome: "alcapao",
    },
  });
}

export function salaDeQuestao(scene, ctx, plano, { pergunta, opcoes }) {
  const { laje } = plano;
  for (const [x0, x1] of plano.pedacos) {
    if (x1 - x0 > 0.01) bloco(scene, ctx, { x0, x1, y0: laje - ESPESSURA_DA_LAJE, y1: laje, cor: COR_DA_LAJE, nome: "laje" });
  }
  const questao = marcarResposta(scene, ctx, {
    x: plano.bolinhas[0],
    y: plano.yBolinhas,
    pergunta,
    opcoes,
    certa: plano.certa,
    espaco: ESPACO_ENTRE_BOLINHAS,
  });
  const alcapoes = plano.alcapoes.flatMap(({ i, x }) => {
    const botoes = [questao.bolinhas[i]];
    const y = laje - ESPESSURA_DA_LAJE / 2;
    return [
      metadeDoAlcapao(scene, ctx, { xDobradica: x - LARGURA_DO_ALCAPAO / 2, y, lado: 1, botoes }),
      metadeDoAlcapao(scene, ctx, { xDobradica: x + LARGURA_DO_ALCAPAO / 2, y, lado: -1, botoes }),
    ];
  });
  bloco(scene, ctx, {
    x0: plano.xPortao - 0.9,
    x1: plano.xPortao + 0.9,
    y0: laje + 3.2,
    y1: laje + 18,
    cor: COR_DO_MURO,
    nome: "muroDaSala",
  });
  letreiro(scene, ctx, { x: plano.xPortao, y: laje + 3.75, texto: `${questao.bolinhas[plano.certa].letra})` });
  const porta = portao(scene, ctx, {
    x: plano.xPortao,
    y: laje,
    botoes: [questao.bolinhas[plano.certa]],
    trava: true,
    cor: VERMELHO_DA_PROVA,
  });
  return [questao, ...alcapoes, porta];
}
