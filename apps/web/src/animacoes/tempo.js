export const QUADROS_POR_SEGUNDO = 8;
export const LETRAS_POR_SEGUNDO = 30;

export function quadroDoTempo(t) {
  return Math.max(0, Math.floor(t * QUADROS_POR_SEGUNDO + 1e-9));
}

export function tempoDoQuadro(quadro) {
  return quadro / QUADROS_POR_SEGUNDO;
}

export function duracaoTotal(cena) {
  return cena.cenas.reduce((soma, c) => soma + c.duracao, 0);
}

export function inicioDaCena(cena, indice) {
  return cena.cenas.slice(0, indice).reduce((soma, c) => soma + c.duracao, 0);
}

export function localizar(cena, t) {
  const total = duracaoTotal(cena);
  const limitado = Math.max(0, Math.min(t, total));
  let inicio = 0;
  for (let indice = 0; indice < cena.cenas.length; indice++) {
    const duracao = cena.cenas[indice].duracao;
    const ultima = indice === cena.cenas.length - 1;
    if (limitado < inicio + duracao || ultima) {
      return { indice, inicio, local: Math.min(limitado - inicio, duracao), duracao, ultima };
    }
    inicio += duracao;
  }
  return { indice: 0, inicio: 0, local: 0, duracao: 0, ultima: true };
}

const CURVAS = {
  linear: (u) => u,
  suave: (u) => u * u * (3 - 2 * u),
  entra: (u) => u * u,
  sai: (u) => 1 - (1 - u) * (1 - u),
};

export function valorEm(faixa, t) {
  if (!Array.isArray(faixa) || !Array.isArray(faixa[0])) return faixa;
  const primeiro = faixa[0];
  if (t <= primeiro[0]) return primeiro[1];
  for (let i = 0; i < faixa.length - 1; i++) {
    const [t0, v0, curva] = faixa[i];
    const [t1, v1] = faixa[i + 1];
    if (t >= t1) continue;
    if (typeof v0 !== "number" || typeof v1 !== "number") return v0;
    const u = (t - t0) / (t1 - t0);
    return v0 + (v1 - v0) * (CURVAS[curva] ?? CURVAS.linear)(u);
  }
  return faixa[faixa.length - 1][1];
}

export function visivelEm(objeto, t) {
  const de = objeto.de ?? -Infinity;
  const ate = objeto.ate ?? Infinity;
  return t >= de && t < ate;
}

export function letrasVisiveis(texto, t, inicio = 0, velocidade = LETRAS_POR_SEGUNDO) {
  if (t < inicio) return 0;
  return Math.min(texto.length, Math.floor((t - inicio) * velocidade) + 1);
}

export function sonsDoIntervalo(cenaDoTocador, de, ate) {
  const achados = [];
  let inicio = 0;
  for (const c of cenaDoTocador.cenas) {
    for (const som of c.sons ?? []) {
      const quando = inicio + som.em;
      if (quando >= de && quando < ate) achados.push({ ...som, quando });
    }
    inicio += c.duracao;
  }
  return achados.sort((a, b) => a.quando - b.quando);
}

export function criarRelogio(cena) {
  const total = duracaoTotal(cena);
  let t = 0;
  let acabou = false;
  return {
    get t() {
      return t;
    },
    get total() {
      return total;
    },
    get terminou() {
      return acabou;
    },
    get posicao() {
      return localizar(cena, t);
    },
    avancar(dt) {
      if (acabou) return { de: t, ate: t };
      const de = t;
      t = Math.min(total, t + Math.max(0, dt));
      if (t >= total) acabou = true;
      return { de, ate: acabou ? total + 1 : t };
    },
    passar() {
      if (acabou) return { de: t, ate: t };
      const { indice } = localizar(cena, t);
      const de = t;
      if (indice >= cena.cenas.length - 1) {
        t = total;
        acabou = true;
        return { de, ate: t };
      }
      t = inicioDaCena(cena, indice + 1);
      return { de: t, ate: t };
    },
  };
}
