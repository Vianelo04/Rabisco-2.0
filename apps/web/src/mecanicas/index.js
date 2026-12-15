import { caneta } from "./caneta.js";
import { elastica } from "./elastica.js";
import { vento } from "./vento.js";

export const MECANICAS = { caneta, elastica, vento };

export function obterMecanica(id) {
  return MECANICAS[id] ?? caneta;
}
