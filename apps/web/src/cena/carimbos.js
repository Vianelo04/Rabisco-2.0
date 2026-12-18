export function carimbar(ctx, { largura, altura, passo, inicio = [0, 0], giro = 0 }, forma) {
  const [passoX, passoY] = passo;
  let linha = 0;
  for (let y = inicio[1]; y < altura; y += passoY, linha++) {
    const par = linha % 2 === 0;
    for (let x = inicio[0] + (par ? 0 : passoX / 2); x < largura; x += passoX) forma(ctx, x, y, par ? giro : -giro);
  }
}

const girar = (x, y, dx, dy, giro) => [x + dx * Math.cos(giro) - dy * Math.sin(giro), y + dx * Math.sin(giro) + dy * Math.cos(giro)];

export function onda(raio) {
  return (ctx, x, y) => {
    ctx.beginPath();
    ctx.arc(x - raio, y, raio, Math.PI, 0);
    ctx.arc(x + raio, y, raio, Math.PI, 0, true);
    ctx.stroke();
  };
}

export function pegada(tamanho) {
  return (ctx, x, y, giro) => {
    ctx.beginPath();
    const [cx, cy] = girar(x, y, 0, tamanho * 0.5, giro);
    ctx.arc(cx, cy, tamanho * 0.55, 0, Math.PI * 2);
    ctx.fill();
    for (const dx of [-0.6, 0, 0.6]) {
      const [dedoX, dedoY] = girar(x, y, dx * tamanho, -tamanho * (dx === 0 ? 0.75 : 0.5), giro);
      ctx.beginPath();
      ctx.ellipse(dedoX, dedoY, tamanho * 0.18, tamanho * 0.38, giro + dx * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  };
}

export function concha(raio) {
  return (ctx, x, y, giro) => {
    ctx.beginPath();
    const [baseX, baseY] = girar(x, y, 0, raio * 0.55, giro);
    ctx.moveTo(baseX, baseY);
    ctx.arc(x, y, raio, Math.PI + giro, giro);
    ctx.closePath();
    ctx.fill();
    for (const ang of [0.2, 0.4, 0.6, 0.8]) {
      const [pontaX, pontaY] = girar(x, y, -Math.cos(ang * Math.PI) * raio, -Math.sin(ang * Math.PI) * raio, giro);
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(pontaX, pontaY);
      ctx.stroke();
    }
  };
}

export function folha(tamanho) {
  return (ctx, x, y, giro) => {
    ctx.beginPath();
    ctx.ellipse(x, y, tamanho * 0.32, tamanho, giro, 0, Math.PI * 2);
    ctx.fill();
    const [baseX, baseY] = girar(x, y, 0, tamanho * 1.3, giro);
    const [pontaX, pontaY] = girar(x, y, 0, -tamanho * 0.8, giro);
    ctx.beginPath();
    ctx.moveTo(baseX, baseY);
    ctx.lineTo(pontaX, pontaY);
    ctx.stroke();
  };
}
