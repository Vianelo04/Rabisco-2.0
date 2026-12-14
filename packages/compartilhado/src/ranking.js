export const ESCOPOS_RANKING = Object.freeze(["mundial", "nacional"]);

export const ESCOPO_PADRAO = "mundial";

export const LIMITE_RANKING_PADRAO = 10;

export const LIMITE_RANKING_MAXIMO = 50;

export const TEMPO_MAXIMO_MS = 3 * 60 * 60 * 1000;

export function ehEscopo(escopo) {
  return ESCOPOS_RANKING.includes(escopo);
}

export function normalizarLimite(limite) {
  const numero = Number(limite);
  if (!Number.isFinite(numero)) return LIMITE_RANKING_PADRAO;
  return Math.min(LIMITE_RANKING_MAXIMO, Math.max(1, Math.floor(numero)));
}
