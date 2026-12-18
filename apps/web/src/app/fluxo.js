export function nomeDaFase(def) {
  return def?.materia ?? def?.titulo ?? def?.id ?? "";
}

export function ehUltimaFase(fases, indice) {
  return indice === fases.length - 1;
}

export function fechaCapitulo(fases, indice) {
  const atual = fases[indice];
  const proxima = fases[indice + 1];
  return Boolean(atual) && (!proxima || proxima.capitulo !== atual.capitulo);
}

export function numeroNoCapitulo(fases, indice) {
  const capitulo = fases[indice]?.capitulo;
  return fases.slice(0, indice + 1).filter((f) => f.capitulo === capitulo).length;
}

export function destinoDaProxima(fases, indice) {
  const atual = fases[indice];
  const proxima = fases[indice + 1];
  if (!atual) return { tela: "capitulos" };
  if (!proxima) return { tela: "final", fase: indice };
  if (proxima.capitulo !== atual.capitulo) return { tela: "abertura", capitulo: proxima.capitulo, fase: indice + 1 };
  return { tela: "partida", fase: indice + 1 };
}

export function aberturaConcluida(capitulos, progresso) {
  return (capituloId) => {
    if (!progresso.aberturaVista(capituloId)) return false;
    const cena = capitulos.find((c) => c.id === capituloId)?.animacao;
    return !cena || progresso.cenaVista(cena);
  };
}

export function destinoAoJogar(fases, indice, aberturaVista) {
  const def = fases[indice];
  if (!def) return { tela: "capitulos" };
  if (!aberturaVista(def.capitulo)) return { tela: "abertura", capitulo: def.capitulo, fase: indice };
  return { tela: "partida", fase: indice };
}

export function destinoAoAbrirCapitulo(capituloId, aberturaVista) {
  return aberturaVista(capituloId) ? { tela: "capitulo", capitulo: capituloId } : { tela: "abertura", capitulo: capituloId, fase: null };
}

const ROTULOS_DA_PROXIMA = {
  partida: "próxima fase →",
  abertura: "próximo capítulo →",
  final: "ver o final →",
};

export function rotuloDaProxima(destino) {
  return ROTULOS_DA_PROXIMA[destino.tela] ?? "voltar ao caderno";
}

export function textoDaVitoria({ fases, capitulos, indice }) {
  const def = fases[indice];
  const nome = nomeDaFase(def);
  if (ehUltimaFase(fases, indice)) return { titulo: "Última página!", subtitulo: `${nome}: a Borracha ficou para trás de vez.` };
  if (fechaCapitulo(fases, indice)) {
    const capitulo = capitulos.find((c) => c.id === def.capitulo);
    return { titulo: "Capítulo concluído!", subtitulo: `${capitulo?.titulo ?? nome} chegou ao fim. A Borracha ficou para trás.` };
  }
  return { titulo: "Página concluída!", subtitulo: `${nome}: a Borracha ficou para trás.` };
}

export const MENSAGEM_FINAL_PADRAO = "Você escapou da Borracha até a contracapa!";

export function mensagemDoFinal(fases) {
  return fases.at(-1)?.mensagemFinal ?? MENSAGEM_FINAL_PADRAO;
}
