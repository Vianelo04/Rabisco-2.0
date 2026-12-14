import { DynamicTexture } from "@babylonjs/core";
import { CORES, materialDeCanvas } from "./papel.js";

export const CORES_FOGO = {
  brasa: "#d93a1e",
  laranja: "#ff8f1f",
  amarelo: "#ffd84a",
  sombra: "#9c2614",
  lava: "#e2491f",
};

function perfil(v, redonda, expoente) {
  if (redonda && v < 0.22) return Math.sqrt(1 - ((0.22 - v) / 0.22) ** 2);
  const k = redonda ? (v - 0.22) / 0.78 : v;
  return (1 - k) ** expoente;
}

function caminhoChama(ctx, cx, base, largura, altura, { redonda = true, semente = 0, curva = 0, expoente = 0.85 } = {}) {
  const esquerda = [];
  const direita = [];
  const n = 36;
  for (let i = 0; i <= n; i++) {
    const v = i / n;
    const meia = (perfil(v, redonda, expoente) * largura) / 2;
    const desvio = largura * (curva * v * v + 0.06 * v * Math.sin(v * 6 + semente * 1.7));
    const y = base - v * altura;
    esquerda.push([cx + desvio - meia * (1 + 0.2 * v * Math.sin(v * 15 + semente * 2.3)), y]);
    direita.push([cx + desvio + meia * (1 + 0.2 * v * Math.sin(v * 13 + semente * 3.1 + 1)), y]);
  }
  ctx.beginPath();
  [...esquerda, ...direita.reverse()].forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

function hachurar(ctx, x0, y0, x1, y1, passo, espessura) {
  ctx.strokeStyle = CORES_FOGO.sombra;
  ctx.lineWidth = espessura;
  ctx.globalAlpha = 0.3;
  ctx.beginPath();
  for (let x = x0 - (y1 - y0); x < x1; x += passo) {
    ctx.moveTo(x, y1);
    ctx.lineTo(x + (y1 - y0) * 0.5, y0);
  }
  ctx.stroke();
  ctx.globalAlpha = 1;
}

export function desenharChama(ctx, cx, base, largura, altura, opcoes = {}) {
  const { redonda = true, semente = 0, curva = 0, expoente = 0.85 } = opcoes;
  const contorno = opcoes.contorno ?? Math.max(2, largura * 0.07);
  ctx.save();
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  caminhoChama(ctx, cx, base, largura, altura, opcoes);
  ctx.fillStyle = CORES_FOGO.brasa;
  ctx.fill();
  ctx.save();
  ctx.clip();
  const elevar = redonda ? largura * 0.1 : 0;
  caminhoChama(ctx, cx, base - elevar, largura * 0.66, altura * 0.72, { redonda, semente: semente + 1, curva, expoente });
  ctx.fillStyle = CORES_FOGO.laranja;
  ctx.fill();
  caminhoChama(ctx, cx, base - elevar * 1.8, largura * 0.34, altura * 0.42, { redonda, semente: semente + 2, curva, expoente });
  ctx.fillStyle = CORES_FOGO.amarelo;
  ctx.fill();
  hachurar(ctx, cx - largura, base - altura, cx + largura, base, Math.max(4, largura * 0.12), Math.max(1.5, contorno * 0.45));
  ctx.restore();
  caminhoChama(ctx, cx, base, largura, altura, opcoes);
  ctx.strokeStyle = CORES.grafite;
  ctx.lineWidth = contorno;
  ctx.stroke();
  ctx.restore();
}

export function desenharBolaDeFogo(ctx, cx, cy, raio, semente = 0) {
  const contorno = raio * 0.16;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(Math.PI / 2);
  desenharChama(ctx, 0, raio * 0.3, raio * 1.6, raio * 3.1, { redonda: false, semente, contorno });
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, raio, 0, Math.PI * 2);
  ctx.fillStyle = CORES_FOGO.brasa;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - raio * 0.12, cy - raio * 0.05, raio * 0.68, 0, Math.PI * 2);
  ctx.fillStyle = CORES_FOGO.laranja;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(cx - raio * 0.28, cy - raio * 0.18, raio * 0.34, 0, Math.PI * 2);
  ctx.fillStyle = CORES_FOGO.amarelo;
  ctx.fill();
  ctx.lineCap = "round";
  ctx.strokeStyle = CORES_FOGO.sombra;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = raio * 0.1;
  ctx.beginPath();
  ctx.arc(cx, cy, raio * 0.8, semente * 2.1, semente * 2.1 + 2.2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.arc(cx, cy, raio, 0, Math.PI * 2);
  ctx.strokeStyle = CORES.grafite;
  ctx.lineWidth = contorno;
  ctx.stroke();
  ctx.restore();
}

export function desenharBolhaDeLava(ctx, cx, cy, raio, semente = 0) {
  const rx = raio * (1 + 0.06 * Math.sin(semente * 2.4));
  const ry = raio * (1 - 0.06 * Math.sin(semente * 2.4));
  ctx.save();
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fillStyle = CORES_FOGO.lava;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + raio * 0.1, cy + raio * 0.12, rx * 0.62, ry * 0.58, 0, 0, Math.PI * 2);
  ctx.fillStyle = CORES_FOGO.laranja;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx - raio * 0.32, cy - raio * 0.36, raio * 0.22, raio * 0.14, -0.6, 0, Math.PI * 2);
  ctx.fillStyle = CORES_FOGO.amarelo;
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.82, ry * 0.82, 0, 0.3 + semente, 1.9 + semente);
  ctx.strokeStyle = CORES_FOGO.sombra;
  ctx.globalAlpha = 0.5;
  ctx.lineWidth = raio * 0.12;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.strokeStyle = CORES.grafite;
  ctx.lineWidth = raio * 0.18;
  ctx.stroke();
  ctx.restore();
}

export function desenharColunaDeFogo(ctx, ox, largura, altura, semente = 0) {
  const base = altura - 3;
  const contorno = largura * 0.05;
  desenharChama(ctx, ox + largura * 0.3, base, largura * 0.44, altura * 0.5, {
    redonda: false,
    semente: semente + 3,
    curva: -0.35,
    contorno,
  });
  desenharChama(ctx, ox + largura * 0.7, base, largura * 0.44, altura * 0.42, {
    redonda: false,
    semente: semente + 5,
    curva: 0.35,
    contorno,
  });
  desenharChama(ctx, ox + largura * 0.5, base, largura * 0.7, altura * 0.97, {
    redonda: false,
    semente,
    curva: 0.12 * Math.sin(semente * 2),
    expoente: 0.6,
    contorno,
  });
}

export function texturaChama(scene) {
  const tam = 128;
  const tex = new DynamicTexture("chama", tam, scene, true);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, tam, tam);
  desenharChama(ctx, tam / 2, tam - 6, tam * 0.55, tam - 14, { semente: 1 });
  tex.hasAlpha = true;
  tex.update();
  return tex;
}

export function materialDeQuadros(scene, nome, largura, altura, quadros, desenhar) {
  const material = materialDeCanvas(scene, nome, largura * quadros, altura, (ctx) => {
    for (let q = 0; q < quadros; q++) desenhar(ctx, q * largura, largura, altura, q);
  });
  const textura = material.diffuseTexture;
  textura.uScale = 1 / quadros;
  return {
    material,
    mostrar(indice) {
      textura.uOffset = (indice % quadros) / quadros;
    },
  };
}
