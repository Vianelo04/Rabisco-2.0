import { caneta } from "./caneta.js";
import { elastica } from "./elastica.js";
import { vento } from "./vento.js";
import { giz } from "./giz.js";

export const MECANICAS = { caneta, elastica, vento, giz };

export function obterMecanica(id) {
  return MECANICAS[id] ?? caneta;
}

export function mecanicaDoCapitulo(capitulo) {
  return capitulo?.mecanicaNoMenu ?? obterMecanica(capitulo?.mecanica);
}
