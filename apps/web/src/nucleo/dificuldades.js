import { orcarTinta } from "./orcamentoTinta.js";

export const DIFICULDADES = {
  facil: {
    id: "facil",
    nome: "Fácil",
    descricao: "Borracha lenta e tinta de sobra.",
    velBorracha: 3.6,
    esperaBorracha: 3.5,
    reembolsoDesfazer: 1,
    tinta: { folga: 1, folgaFixa: 8, reserva: 40, comecaCheio: true },
  },
  medio: {
    id: "medio",
    nome: "Médio",
    descricao: "O equilíbrio pensado para o jogo.",
    velBorracha: 4.6,
    esperaBorracha: 2.5,
    reembolsoDesfazer: 0.5,
    tinta: { folga: 0.5, folgaFixa: 4, reserva: 20, comecaCheio: true },
  },
  dificil: {
    id: "dificil",
    nome: "Difícil",
    descricao: "Borracha rápida e a tinta exata para terminar.",
    velBorracha: 5.6,
    esperaBorracha: 2,
    reembolsoDesfazer: 1,
    tinta: { folga: 0.1, folgaFixa: 2, reserva: 0, comecaCheio: false },
  },
};

export function trechosDaFase(def) {
  return def.tinta?.trechos ?? [];
}

export function tintaDaFase(def, dif) {
  return orcarTinta({ trechos: trechosDaFase(def), frascos: def.frascos ?? [] }, dif.tinta);
}
