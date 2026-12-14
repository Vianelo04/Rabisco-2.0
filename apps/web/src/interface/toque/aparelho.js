export const ALTURA_IDEAL = 900;
export const ALTURA_IDEAL_COMPACTA = 620;
export const LIMITE_TELA_COMPACTA = 560;

export function telaDeToque() {
  return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
}

export function telaCompacta(altura) {
  return altura < LIMITE_TELA_COMPACTA;
}

export function alturaIdealDaInterface({ largura, altura, larguraMinima = 1000 }) {
  const base = telaCompacta(altura) ? ALTURA_IDEAL_COMPACTA : ALTURA_IDEAL;
  return Math.max(base, (larguraMinima * altura) / Math.max(1, largura));
}
