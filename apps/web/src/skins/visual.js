import { CATEGORIAS, PADROES, SKINS, skinPorId } from "./catalogo.js";
import { possui } from "./colecao.js";

export const VISUAL_PADRAO = Object.fromEntries(CATEGORIAS.map((c) => [c, PADROES[c].visual]));

export function skinEmUso(estado, categoria, contexto = {}) {
  const catalogo = contexto.catalogo ?? SKINS;
  const skin = skinPorId(estado.equipadas[categoria], catalogo);
  if (skin && skin.categoria === categoria && possui(estado, skin.id, { ...contexto, catalogo })) return skin;
  return PADROES[categoria];
}

export function resolverVisual(estado, contexto = {}) {
  return Object.fromEntries(CATEGORIAS.map((c) => [c, skinEmUso(estado, c, contexto).visual]));
}

export function visualDaColecao(colecao) {
  return resolverVisual(colecao.estado, colecao.contexto());
}
