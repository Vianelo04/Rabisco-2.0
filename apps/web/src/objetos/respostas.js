export const LETRAS_DAS_RESPOSTAS = ["a", "b", "c", "d", "e", "f"];
export const RAIO_DA_BOLINHA = 0.6;
export const ALCANCE_DA_MARCA = 0.75;

export const APARENCIA_DA_BOLINHA = Object.freeze({
  papel: "#ffffff",
  contorno: "#2b2b2b",
  larguraDoContorno: 0.11,
  fantasma: "#bdb5a6",
  hachuraDoFantasma: "#8f8778",
  tinta: "#1d3c8f",
  corDaCorrecao: "#d64545",
});

export function posicoesDasBolinhas({ x, y, quantas, espaco }) {
  return Array.from({ length: quantas }, (_, i) => ({ x: x + i * espaco, y, letra: LETRAS_DAS_RESPOSTAS[i] }));
}

export function pontaDoTraco(pontos) {
  return pontos?.length ? pontos[pontos.length - 1] : null;
}

export function bolinhaDoPonto(bolinhas, ponto, alcance = ALCANCE_DA_MARCA) {
  if (!ponto) return -1;
  let escolhida = -1;
  let menor = Infinity;
  bolinhas.forEach((b, i) => {
    const d = Math.hypot(ponto.x - b.x, ponto.y - b.y);
    if (d <= alcance && d < menor) {
      menor = d;
      escolhida = i;
    }
  });
  return escolhida;
}

export function novoEstadoDasRespostas(quantas) {
  return { marcadas: Array.from({ length: quantas }, () => false) };
}

export function copiarEstadoDasRespostas(estado) {
  return { marcadas: [...estado.marcadas] };
}

export function marcarComTraco(estado, bolinhas, pontos, alcance = ALCANCE_DA_MARCA) {
  const i = bolinhaDoPonto(bolinhas, pontaDoTraco(pontos), alcance);
  if (i < 0 || estado.marcadas[i]) return -1;
  estado.marcadas[i] = true;
  return i;
}

export function visualDaBolinha({ certa, marcada }) {
  return {
    ...APARENCIA_DA_BOLINHA,
    comFantasma: certa && !marcada,
    preenchida: marcada,
    correcao: marcada ? (certa ? "certo" : "errado") : null,
  };
}
