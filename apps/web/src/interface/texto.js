export function quebrarLinhas(texto, larguraMaxima, medir) {
  const linhas = [];
  for (const paragrafo of String(texto ?? "").split("\n")) {
    let atual = "";
    for (const palavra of paragrafo.split(/\s+/).filter(Boolean)) {
      const tentativa = atual ? `${atual} ${palavra}` : palavra;
      if (!atual || medir(tentativa) <= larguraMaxima) {
        atual = tentativa;
      } else {
        linhas.push(atual);
        atual = palavra;
      }
    }
    linhas.push(atual);
  }
  return linhas;
}

export function medidorDeTexto(familia) {
  const contexto = document.createElement("canvas").getContext("2d");
  return (tamanho) => {
    const fonte = `${tamanho}px ${familia}`;
    return (texto) => {
      contexto.font = fonte;
      return contexto.measureText(texto).width;
    };
  };
}

export function caberNaPagina({ blocos, linhasFixas = 0, larguraTexto, alturaDisponivel, medir, passoMaximo = 54, passoMinimo = 30 }) {
  let resultado = null;
  for (let passo = passoMaximo; passo >= passoMinimo; passo -= 2) {
    const fonte = Math.round(passo * 0.64);
    const linhas = blocos.map(({ textos, escala = 1 }) =>
      textos.flatMap((t) => quebrarLinhas(t, larguraTexto, medir(Math.round(fonte * escala))))
    );
    const total = linhas.reduce((soma, l) => soma + l.length, linhasFixas);
    resultado = { passo, fonte, linhas, total };
    if (total * passo <= alturaDisponivel) break;
  }
  return resultado;
}
