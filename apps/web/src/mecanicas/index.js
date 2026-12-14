import { caneta } from "./caneta.js";

export const MECANICAS = { caneta };

export function obterMecanica(id) {
  return MECANICAS[id] ?? caneta;
}
