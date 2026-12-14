export const CAPSULA_JOGADOR = { raio: 0.3, base: -0.52, topo: 0.42 };

export function capsulaDoJogador(p) {
  return {
    ax: p.x,
    ay: p.y + CAPSULA_JOGADOR.base,
    bx: p.x,
    by: p.y + CAPSULA_JOGADOR.topo,
    raio: CAPSULA_JOGADOR.raio,
  };
}

export function distanciaPontoSegmento(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const comprimento2 = dx * dx + dy * dy;
  const t = comprimento2 > 0 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / comprimento2)) : 0;
  return Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
}

function lado(ax, ay, bx, by, px, py) {
  return (bx - ax) * (py - ay) - (by - ay) * (px - ax);
}

function cruzam(ax, ay, bx, by, cx, cy, dx, dy) {
  return lado(cx, cy, dx, dy, ax, ay) * lado(cx, cy, dx, dy, bx, by) < 0 && lado(ax, ay, bx, by, cx, cy) * lado(ax, ay, bx, by, dx, dy) < 0;
}

export function distanciaSegmentos(ax, ay, bx, by, cx, cy, dx, dy) {
  if (cruzam(ax, ay, bx, by, cx, cy, dx, dy)) return 0;
  return Math.min(
    distanciaPontoSegmento(ax, ay, cx, cy, dx, dy),
    distanciaPontoSegmento(bx, by, cx, cy, dx, dy),
    distanciaPontoSegmento(cx, cy, ax, ay, bx, by),
    distanciaPontoSegmento(dx, dy, ax, ay, bx, by)
  );
}

export function pontoNoPoligono(px, py, pontos) {
  let dentro = false;
  for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
    const [xi, yi] = pontos[i];
    const [xj, yj] = pontos[j];
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

export function distanciaSegmentoPoligono(ax, ay, bx, by, pontos) {
  if (pontoNoPoligono(ax, ay, pontos) || pontoNoPoligono(bx, by, pontos)) return 0;
  let menor = Infinity;
  for (let i = 0, j = pontos.length - 1; i < pontos.length; j = i++) {
    menor = Math.min(menor, distanciaSegmentos(ax, ay, bx, by, pontos[j][0], pontos[j][1], pontos[i][0], pontos[i][1]));
  }
  return menor;
}

export function capsulaTocaCirculo(c, cx, cy, raio) {
  return distanciaPontoSegmento(cx, cy, c.ax, c.ay, c.bx, c.by) < c.raio + raio;
}

export function capsulaTocaSegmento(c, ax, ay, bx, by, espessura = 0) {
  return distanciaSegmentos(c.ax, c.ay, c.bx, c.by, ax, ay, bx, by) < c.raio + espessura;
}

export function capsulaTocaTracos(c, tracos, espessura = 0, ox = 0, oy = 0) {
  for (const traco of tracos) {
    for (let i = 0; i < traco.length - 1; i++) {
      const [ax, ay] = traco[i];
      const [bx, by] = traco[i + 1];
      if (capsulaTocaSegmento(c, ox + ax, oy + ay, ox + bx, oy + by, espessura)) return true;
    }
  }
  return false;
}

export function capsulaTocaPoligono(c, pontos) {
  return distanciaSegmentoPoligono(c.ax, c.ay, c.bx, c.by, pontos) < c.raio;
}

export function capsulaTocaRetangulo(c, x0, x1, y0, y1) {
  return capsulaTocaPoligono(c, [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ]);
}
