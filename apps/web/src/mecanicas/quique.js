export const GRAVIDADE_DO_QUIQUE = 28;
export const ALTURA_DO_QUIQUE = 5.2;
export const ALTURA_DO_QUIQUE_FORTE = 6.4;
export const INCLINACAO_PLANA = 0.14;
export const INCLINACAO_MAXIMA = 0.6;
export const JANELA_DA_NORMAL = 0.75;
export const ARRASTO_DO_EMBALO = 1.5;
export const VELOCIDADE_NO_AR = 7;
export const ACELERACAO_NO_AR = 32;

export function velocidadeParaAltura(altura, gravidade = GRAVIDADE_DO_QUIQUE) {
  return Math.sqrt(2 * gravidade * Math.max(0, altura));
}

export function alturaDaVelocidade(vy, gravidade = GRAVIDADE_DO_QUIQUE) {
  return (vy * vy) / (2 * gravidade);
}

export function comprimentoDoTraco(pontos) {
  let total = 0;
  for (let i = 1; i < pontos.length; i++) total += Math.hypot(pontos[i].x - pontos[i - 1].x, pontos[i].y - pontos[i - 1].y);
  return total;
}

export function pontoMaisProximo(pontos, px, py) {
  let melhor = { s: 0, x: pontos[0].x, y: pontos[0].y, distancia: Math.hypot(px - pontos[0].x, py - pontos[0].y) };
  let percorrido = 0;
  for (let i = 1; i < pontos.length; i++) {
    const a = pontos[i - 1];
    const b = pontos[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const comprimento = Math.hypot(dx, dy);
    if (comprimento < 1e-9) continue;
    const t = Math.max(0, Math.min(1, ((px - a.x) * dx + (py - a.y) * dy) / (comprimento * comprimento)));
    const x = a.x + dx * t;
    const y = a.y + dy * t;
    const distancia = Math.hypot(px - x, py - y);
    if (distancia < melhor.distancia) melhor = { s: percorrido + comprimento * t, x, y, distancia };
    percorrido += comprimento;
  }
  return melhor;
}

export function pontoNaDistancia(pontos, s) {
  let percorrido = 0;
  for (let i = 1; i < pontos.length; i++) {
    const a = pontos[i - 1];
    const b = pontos[i];
    const comprimento = Math.hypot(b.x - a.x, b.y - a.y);
    if (percorrido + comprimento >= s && comprimento > 1e-9) {
      const t = Math.max(0, (s - percorrido) / comprimento);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
    }
    percorrido += comprimento;
  }
  const ultimo = pontos[pontos.length - 1];
  return { x: ultimo.x, y: ultimo.y };
}

export function normalDoTraco(pontos, px, py, janela = JANELA_DA_NORMAL) {
  const comprimento = comprimentoDoTraco(pontos);
  const contato = pontoMaisProximo(pontos, px, py);
  const a = pontoNaDistancia(pontos, Math.max(0, contato.s - janela));
  const b = pontoNaDistancia(pontos, Math.min(comprimento, contato.s + janela));
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const tamanho = Math.hypot(dx, dy);
  if (tamanho < 1e-6) return { nx: 0, ny: 1, s: contato.s, x: contato.x, y: contato.y, comprimento };
  const sinal = dx >= 0 ? 1 : -1;
  return { nx: (-dy / tamanho) * sinal, ny: (dx / tamanho) * sinal, s: contato.s, x: contato.x, y: contato.y, comprimento };
}

export const ALCANCE_DO_CONTATO = 0.58;
export const ALTURA_DO_CONTATO = 0.15;
export const SUBIDA_MAXIMA_NO_CONTATO = 8;

export function contatoPorCima(pontos, cx, cy, vy = 0, alcance = ALCANCE_DO_CONTATO) {
  if (pontos.length < 2 || vy > SUBIDA_MAXIMA_NO_CONTATO) return null;
  const perto = pontoMaisProximo(pontos, cx, cy);
  if (perto.distancia > alcance || perto.y > cy - ALTURA_DO_CONTATO) return null;
  const contato = normalDoTraco(pontos, perto.x, perto.y);
  return contato.ny >= 0.5 ? contato : null;
}

export function velocidadeDoQuique(nx, ny, forte = false) {
  const velocidade = velocidadeParaAltura(forte ? ALTURA_DO_QUIQUE_FORTE : ALTURA_DO_QUIQUE);
  const inclinacao = Math.atan2(nx, ny);
  if (Math.abs(inclinacao) < INCLINACAO_PLANA) return { vx: null, vy: velocidade, inclinacao: 0 };
  const angulo = Math.max(-INCLINACAO_MAXIMA, Math.min(INCLINACAO_MAXIMA, inclinacao));
  return { vx: velocidade * Math.tan(angulo), vy: velocidade, inclinacao: angulo };
}

export const JANELA_DO_QUIQUE_FORTE = 0.15;

export function reforcoDoQuique() {
  return velocidadeParaAltura(ALTURA_DO_QUIQUE_FORTE) - velocidadeParaAltura(ALTURA_DO_QUIQUE);
}

export function aproximar(atual, alvo, passo) {
  return atual < alvo ? Math.min(atual + passo, alvo) : Math.max(atual - passo, alvo);
}

export function empurraoDoEmbalo({ vx, eixo, embalo, dt }) {
  if (!embalo || dt <= 0) return { empurrao: 0, embalo: 0 };
  const sentido = Math.sign(embalo);
  if (eixo * sentido < 0 || vx * sentido < 0.5) return { empurrao: 0, embalo: 0 };
  const restante = sentido * Math.max(0, Math.abs(embalo) - ARRASTO_DO_EMBALO * dt);
  const previsto = aproximar(vx, eixo * VELOCIDADE_NO_AR, ACELERACAO_NO_AR * dt);
  const piso = sentido * Math.min(Math.abs(restante), vx * sentido);
  if (previsto * sentido >= piso * sentido) return { empurrao: 0, embalo: restante };
  return { empurrao: (piso - previsto) / dt, embalo: restante };
}

export function pesoDaMola(s, centro, comprimento, alcance = 1.4) {
  const esquerda = Math.max(0.3, Math.min(alcance, centro));
  const direita = Math.max(0.3, Math.min(alcance, comprimento - centro));
  const k = s < centro ? 1 - (centro - s) / esquerda : 1 - (s - centro) / direita;
  if (k <= 0) return 0;
  return k * k * (3 - 2 * k);
}

export function amplitudeDaMola(t, inicial = 0.32, amortecimento = 7, frequencia = 24) {
  if (t < 0) return 0;
  return inicial * Math.exp(-amortecimento * t) * Math.cos(frequencia * t);
}
