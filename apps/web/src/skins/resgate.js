import { SKINS, skinPorId } from "./catalogo.js";
import { LOTES, situacaoDoLote, skinsDoLote } from "./codigos.js";
import { MODELO, criptografia, hashDoCodigo, normalizarCodigo } from "./hashDoCodigo.js";

export const MENSAGENS = {
  vazio: "Digite o código.",
  formato: `Os códigos têm o formato ${MODELO}.`,
  naoAchado: "Não achamos esse código. Confira as letras.",
  revogado: "Esse código não vale mais.",
  vencido: "Esse código venceu.",
  jaUsado: "Esse código já foi resgatado neste aparelho.",
  https: "O resgate precisa do endereço oficial do jogo (https).",
};

export function listarNomes(nomes) {
  if (nomes.length <= 1) return nomes.join("");
  return `${nomes.slice(0, -1).join(", ")} e ${nomes.at(-1)}`;
}

export function mensagemDeSucesso(nomes) {
  return `Código resgatado! Agora são suas: ${listarNomes(nomes)}.`;
}

async function loteDoCodigo(corpo, lotes, subtle) {
  for (const lote of lotes) {
    if (!Array.isArray(lote.hashes) || !lote.hashes.length) continue;
    const hash = await hashDoCodigo(corpo, lote.sal, subtle);
    if (lote.hashes.includes(hash)) return lote;
  }
  return null;
}

export async function resgatarCodigo(texto, { colecao, lotes = LOTES, catalogo = SKINS, subtle = criptografia(), agora = Date.now() }) {
  const falha = (motivo) => ({ ok: false, motivo, mensagem: MENSAGENS[motivo], novas: [] });
  if (typeof texto !== "string" || !texto.trim()) return falha("vazio");
  const corpo = normalizarCodigo(texto);
  if (!corpo) return falha("formato");
  if (!subtle) return falha("https");

  const ativos = lotes.filter((l) => situacaoDoLote(l, agora) === "ativo");
  const inativos = lotes.filter((l) => situacaoDoLote(l, agora) !== "ativo");
  let lote;
  try {
    lote = await loteDoCodigo(corpo, ativos, subtle);
    if (!lote) {
      const antigo = await loteDoCodigo(corpo, inativos, subtle);
      if (antigo) return falha(situacaoDoLote(antigo, agora));
    }
  } catch {
    return falha("https");
  }
  if (!lote) return falha("naoAchado");

  const ids = skinsDoLote(lote, catalogo);
  if (colecao.jaResgatado(lote.lote) && ids.every((id) => colecao.possui(id))) return falha("jaUsado");
  const novas = colecao.registrarResgate(lote.lote, ids);
  const nomes = ids.map((id) => skinPorId(id, catalogo).nome);
  return { ok: true, motivo: "resgatado", mensagem: mensagemDeSucesso(nomes), novas, lote: lote.lote };
}
