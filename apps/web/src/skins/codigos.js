export const LIMITE_DE_LOTES_ATIVOS = 5;

export const LOTES = [];

export function fimDaValidade(lote) {
  return new Date(`${lote.ate}T23:59:59.999`).getTime();
}

export function situacaoDoLote(lote, agora = Date.now()) {
  if (!lote) return "inexistente";
  if (lote.revogado) return "revogado";
  if (typeof lote.ate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(lote.ate)) return "vencido";
  if (agora > fimDaValidade(lote)) return "vencido";
  return "ativo";
}

export function lotesAtivos(lotes = LOTES, agora = Date.now()) {
  return lotes.filter((l) => situacaoDoLote(l, agora) === "ativo");
}

export function skinsDoLote(lote, catalogo) {
  const libera = lote.libera ?? {};
  if (libera.tudo) return catalogo.filter((s) => !s.gratis).map((s) => s.id);
  const pacotes = libera.pacotes ?? [];
  const avulsas = libera.skins ?? [];
  return catalogo.filter((s) => !s.gratis && (pacotes.includes(s.pacote) || avulsas.includes(s.id))).map((s) => s.id);
}
