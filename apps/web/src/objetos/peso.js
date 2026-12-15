import { capsulaTocaRetangulo, distanciaSegmentoPoligono } from "./colisao.js";

export function anguloEmZ(q) {
  return q ? 2 * Math.atan2(q.z, q.w) : 0;
}

export function pontosNoMundo(pontos, x, y, angulo) {
  const c = Math.cos(angulo);
  const s = Math.sin(angulo);
  return pontos.map((p) => ({ x: x + p.x * c - p.y * s, y: y + p.x * s + p.y * c }));
}

function poligonoDaZona({ x0, x1, y0, y1 }) {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

export function tocaZona(pontos, zona) {
  const poligono = poligonoDaZona(zona);
  if (pontos.length === 1) return distanciaSegmentoPoligono(pontos[0].x, pontos[0].y, pontos[0].x, pontos[0].y, poligono) <= 0;
  for (let i = 0; i < pontos.length - 1; i++) {
    const a = pontos[i];
    const b = pontos[i + 1];
    if (distanciaSegmentoPoligono(a.x, a.y, b.x, b.y, poligono) <= 0) return true;
  }
  return false;
}

export function pesoNaZona(corpos, zona) {
  let peso = 0;
  for (const c of corpos) if (tocaZona(c.pontos, zona)) peso += c.massa;
  return peso;
}

export function zonaSobre(x0, x1, topo, alcance = 0.5) {
  return { x0, x1, y0: topo - 0.08, y1: topo + alcance };
}

export function novoEstadoDoBotao() {
  return { pressionado: false, travado: false, semPeso: 0 };
}

export function avancarBotao(estado, peso, { pesoMinimo = 0.5, atraso = 0.15, trava = false }, dt) {
  const antes = estado.pressionado;
  const carregado = peso >= pesoMinimo;
  estado.semPeso = carregado ? 0 : estado.semPeso + dt;
  if (carregado) estado.pressionado = true;
  else if (!estado.travado && estado.semPeso >= atraso) estado.pressionado = false;
  if (estado.pressionado && trava) estado.travado = true;
  return estado.pressionado !== antes;
}

export function avancarAbertura(abertura, alvo, vel, dt, obstruido = false) {
  if (alvo < abertura && obstruido) return abertura;
  if (alvo > abertura) return Math.min(alvo, abertura + vel * dt);
  return Math.max(alvo, abertura - vel * dt);
}

export function alvoDaBalanca(pesoA, pesoB, tara = 0) {
  return pesoB > pesoA + tara ? 1 : 0;
}

export function vaoLivre(jogador, corpos, zona) {
  if (jogador && capsulaTocaRetangulo(jogador, zona.x0, zona.x1, zona.y0, zona.y1)) return false;
  return !corpos.some((c) => tocaZona(c.pontos, zona));
}
