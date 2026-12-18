function giz(ctx, cor, largura, alfa) {
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  ctx.lineWidth = largura;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = alfa;
}

function pontoDaHaste(t, l, a) {
  const u = 1 - t;
  const x = u * u * (l * 0.5) + 2 * u * t * (l * 0.36) + t * t * (l * 0.56);
  const y = u * u * (a * 0.95) + 2 * u * t * (a * 0.5) + t * t * (a * 0.08);
  return [x, y];
}

export const DOODLES_DO_TEMA = {
  samambaia(ctx, l, a) {
    giz(ctx, "#4f7a3a", 10, 0.85);
    ctx.beginPath();
    ctx.moveTo(l * 0.5, a * 0.95);
    ctx.quadraticCurveTo(l * 0.36, a * 0.5, l * 0.56, a * 0.08);
    ctx.stroke();
    ctx.lineWidth = 8;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const t = 0.16 + i * 0.1;
      const [x, y] = pontoDaHaste(t, l, a);
      const comprimento = l * (0.3 - i * 0.03);
      for (const lado of [-1, 1]) {
        ctx.moveTo(x, y);
        ctx.quadraticCurveTo(x + lado * comprimento * 0.6, y - a * 0.02, x + lado * comprimento, y - a * 0.08);
      }
    }
    ctx.stroke();
  },
  ovo(ctx, l, a) {
    const cx = l / 2;
    giz(ctx, "#8c7853", 8, 0.65);
    ctx.beginPath();
    ctx.moveTo(cx, a * 0.08);
    ctx.bezierCurveTo(cx + l * 0.3, a * 0.08, cx + l * 0.34, a * 0.88, cx, a * 0.92);
    ctx.bezierCurveTo(cx - l * 0.34, a * 0.88, cx - l * 0.3, a * 0.08, cx, a * 0.08);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(cx - l * 0.25, a * 0.48);
    for (let i = 1; i <= 6; i++) ctx.lineTo(cx - l * 0.25 + (i * l * 0.5) / 6, a * (i % 2 ? 0.42 : 0.5));
    ctx.stroke();
    ctx.beginPath();
    for (const [x, y, r] of [
      [-0.1, 0.28, 0.035],
      [0.1, 0.66, 0.045],
      [-0.12, 0.74, 0.03],
    ]) {
      ctx.moveTo(cx + x * l + r * l, y * a);
      ctx.arc(cx + x * l, y * a, r * l, 0, Math.PI * 2);
    }
    ctx.fill();
  },
};

export function trocaDoDoodle(tema, tipo) {
  const troca = tema?.doodles && Object.hasOwn(tema.doodles, tipo) ? tema.doodles[tipo] : null;
  return troca && Object.hasOwn(DOODLES_DO_TEMA, troca) ? DOODLES_DO_TEMA[troca] : null;
}
