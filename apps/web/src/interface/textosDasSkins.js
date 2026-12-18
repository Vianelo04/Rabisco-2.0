import { CATEGORIAS, PACOTES, skinsDaCategoria } from "../skins/catalogo.js";
import { avisoDoPacote } from "../skins/loja.js";
import { skinEmUso } from "../skins/visual.js";

export const ABAS_DE_SKINS = [
  { id: "personagem", rotulo: "personagem" },
  { id: "borracha", rotulo: "Borracha" },
  { id: "tema", rotulo: "tema" },
];

export const ROTULOS_DE_ESTADO = { equipada: "equipada", sua: "sua", bloqueada: "bloqueada" };

export function amostrasDaSkin(skin) {
  const v = skin.visual;
  if (skin.categoria === "personagem") return [...new Set([v.cabeca, v.cachecol, ...v.acessorios.map((a) => a.cor)])];
  if (skin.categoria === "borracha") return [v.corpo, v.capa];
  return [v.papel, v.pauta, v.margem, v.mesa.rasgo];
}

export function cartoesDaCategoria(colecao, categoria) {
  if (!CATEGORIAS.includes(categoria)) return [];
  const contexto = colecao.contexto();
  const emUso = skinEmUso(colecao.estado, categoria, contexto).id;
  return skinsDaCategoria(categoria, colecao.catalogo).map((skin) => {
    const sua = colecao.possui(skin.id);
    const estado = skin.id === emUso ? "equipada" : sua ? "sua" : "bloqueada";
    const pacote = skin.pacote ? (PACOTES[skin.pacote]?.nome ?? skin.pacote) : null;
    return {
      id: skin.id,
      nome: skin.nome,
      amostras: amostrasDaSkin(skin),
      estado,
      rotuloDoEstado: ROTULOS_DE_ESTADO[estado],
      podeEquipar: estado === "sua",
      pacote: pacote ? (estado === "bloqueada" ? avisoDoPacote(colecao.loja, pacote) : `pacote ${pacote}`) : "grátis",
      pedeCodigo: estado === "bloqueada" && !colecao.loja.vende,
    };
  });
}
