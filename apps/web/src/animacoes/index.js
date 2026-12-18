import { AN1_CLIPE } from "./cenas/an1Clipe.js";
import { tocarAnimacao } from "./tocador.js";

export const ANIMACOES = {
  [AN1_CLIPE.id]: AN1_CLIPE,
};

export function animacaoPorId(id) {
  return ANIMACOES[id] ?? null;
}

export function tocarAnimacaoPorId(id, opcoes) {
  const animacao = animacaoPorId(id);
  if (!animacao) {
    opcoes?.aoTerminar?.("ausente");
    return { parar() {}, ativo: false };
  }
  return tocarAnimacao(animacao, opcoes);
}
