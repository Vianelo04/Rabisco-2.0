import { CATEGORIAS, PACOTES, SKINS, skinsDaCategoria, skinsDoPacote } from "../skins/catalogo.js";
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

export function camadasDoPacote(pacote, catalogo = SKINS) {
  const skins = skinsDoPacote(pacote, catalogo);
  const tem = (categoria, teste = () => true) => skins.some((s) => s.categoria === categoria && teste(s.visual));
  return [
    tem("personagem") && "o boneco",
    tem("borracha") && (tem("borracha", (v) => v.forma) ? "o formato da Borracha" : "as cores da Borracha"),
    tem("tema") && "o papel e a mesa",
    tem("tema", (v) => v.doodles) && "os desenhos do fundo",
    tem("tema", (v) => v.itens) && "os itens do mapa",
    tem("personagem", (v) => v.derrota) && "a pose de derrota",
  ].filter(Boolean);
}

export function pacoteCompleto(pacote, catalogo = SKINS) {
  return skinsDoPacote(pacote, catalogo).some((s) => ["forma", "doodles", "itens", "derrota"].some((k) => k in s.visual));
}

export function listaEmTexto(itens) {
  if (itens.length < 2) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens.at(-1)}`;
}

export function cartoesDePacotes(colecao) {
  const contexto = colecao.contexto();
  return Object.values(PACOTES)
    .filter((p) => pacoteCompleto(p.id, colecao.catalogo))
    .map((p) => {
      const skins = skinsDoPacote(p.id, colecao.catalogo);
      const seu = skins.every((s) => colecao.possui(s.id));
      const equipado = seu && skins.every((s) => skinEmUso(colecao.estado, s.categoria, contexto).id === s.id);
      const preco = colecao.loja.precoDoPacote?.(p.id) ?? null;
      return {
        id: p.id,
        nome: p.nome,
        imagem: p.imagem ?? null,
        muda: `muda ${listaEmTexto(camadasDoPacote(p.id, colecao.catalogo))}.`,
        skins: skins.map((s) => s.id),
        estado: equipado ? "equipada" : seu ? "sua" : "bloqueada",
        rotuloDoEstado: equipado ? "pacote equipado" : seu ? "seu" : "bloqueado",
        aviso: seu ? "pacote completo" : avisoDoPacote(colecao.loja, p.nome),
        preco: seu ? null : preco,
        podeEquipar: seu && !equipado,
        pedeCodigo: !seu && !colecao.loja.vende,
      };
    });
}
