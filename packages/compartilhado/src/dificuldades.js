export const DIFICULDADES_IDS = Object.freeze(["facil", "medio", "dificil"]);

export const DIFICULDADE_PADRAO = "medio";

export function ehDificuldade(id) {
  return DIFICULDADES_IDS.includes(id);
}
