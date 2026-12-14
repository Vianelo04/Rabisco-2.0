import { caneta } from "./caneta.js";
import { elastica } from "./elastica.js";

export const MECANICAS = { caneta, elastica };

export function obterMecanica(id) {
  return MECANICAS[id] ?? caneta;
}
