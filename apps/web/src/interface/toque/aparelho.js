export const ALTURA_IDEAL = 900;
export const ALTURA_IDEAL_COMPACTA = 620;
export const LIMITE_TELA_COMPACTA = 560;
export const ORCAMENTO_DE_PIXELS = 520000;

export function telaDeToque() {
  return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches;
}

export function aparelhoLeve() {
  if (typeof window === "undefined") return false;
  return telaDeToque() || Math.min(window.screen?.width ?? Infinity, window.screen?.height ?? Infinity) < 600;
}

export function telaCompacta(altura) {
  return altura < LIMITE_TELA_COMPACTA;
}

export function alturaIdealDaInterface({ largura, altura, larguraMinima = 1000 }) {
  const base = telaCompacta(altura) ? ALTURA_IDEAL_COMPACTA : ALTURA_IDEAL;
  return Math.max(base, (larguraMinima * altura) / Math.max(1, largura));
}

export function escalaDeRenderizacao({ largura, altura, densidade = 1, orcamento = ORCAMENTO_DE_PIXELS }) {
  const area = Math.max(1, largura * altura);
  const escala = Math.min(Math.max(1, densidade), 1.5, Math.sqrt(orcamento / area));
  return Math.max(0.6, escala);
}
