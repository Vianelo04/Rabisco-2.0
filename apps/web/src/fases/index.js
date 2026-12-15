import { CAPITULOS } from "./capitulos.js";

export { CAPITULOS };

export const FASES = CAPITULOS.flatMap((capitulo) =>
  capitulo.fases.map((def) => ({ ...def, capitulo: capitulo.id, mecanica: def.mecanica ?? capitulo.mecanica }))
);

export function capituloDaFase(def) {
  return CAPITULOS.find((c) => c.id === def.capitulo) ?? null;
}

export function indiceDaFase(id) {
  return FASES.findIndex((f) => f.id === id);
}
