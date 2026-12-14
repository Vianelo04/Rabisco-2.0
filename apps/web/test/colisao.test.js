import { describe, expect, it } from "vitest";
import {
  CAPSULA_JOGADOR,
  capsulaDoJogador,
  distanciaPontoSegmento,
  distanciaSegmentos,
  pontoNoPoligono,
  distanciaSegmentoPoligono,
  capsulaTocaCirculo,
  capsulaTocaSegmento,
  capsulaTocaTracos,
  capsulaTocaPoligono,
  capsulaTocaRetangulo,
} from "../src/objetos/colisao.js";

const jogadorEm = (x, y) => capsulaDoJogador({ x, y });

describe("distanciaPontoSegmento", () => {
  it("projeta o ponto no meio do segmento", () => {
    expect(distanciaPontoSegmento(1, 2, 0, 0, 2, 0)).toBeCloseTo(2);
  });

  it("usa a ponta mais próxima quando a projeção cai fora", () => {
    expect(distanciaPontoSegmento(5, 4, 0, 0, 2, 0)).toBeCloseTo(5);
    expect(distanciaPontoSegmento(-3, 0, 0, 0, 2, 0)).toBeCloseTo(3);
  });

  it("trata segmento de comprimento zero como ponto", () => {
    expect(distanciaPontoSegmento(3, 4, 0, 0, 0, 0)).toBeCloseTo(5);
  });
});

describe("distanciaSegmentos", () => {
  it("é zero quando os segmentos se cruzam", () => {
    expect(distanciaSegmentos(-1, -1, 1, 1, -1, 1, 1, -1)).toBe(0);
  });

  it("mede a folga entre segmentos paralelos", () => {
    expect(distanciaSegmentos(0, 0, 4, 0, 1, 0.5, 3, 0.5)).toBeCloseTo(0.5);
  });

  it("é zero quando uma ponta encosta no outro segmento", () => {
    expect(distanciaSegmentos(0, 0, 2, 0, 1, 0, 1, 3)).toBeCloseTo(0);
  });

  it("mede entre pontas de segmentos alinhados e separados", () => {
    expect(distanciaSegmentos(0, 0, 1, 0, 3, 0, 4, 0)).toBeCloseTo(2);
  });
});

describe("polígonos", () => {
  const triangulo = [
    [0, 0],
    [4, 0],
    [2, 3],
  ];

  it("sabe se o ponto está dentro", () => {
    expect(pontoNoPoligono(2, 1, triangulo)).toBe(true);
    expect(pontoNoPoligono(0.2, 2.5, triangulo)).toBe(false);
  });

  it("é zero para segmento dentro e mede a distância para segmento fora", () => {
    expect(distanciaSegmentoPoligono(1.5, 0.5, 2.5, 0.5, triangulo)).toBe(0);
    expect(distanciaSegmentoPoligono(-1, -2, 5, -2, triangulo)).toBeCloseTo(2);
  });
});

describe("cápsula do jogador", () => {
  it("é vertical e cobre do pé à cabeça do bonequinho", () => {
    const c = jogadorEm(3, 1);
    expect(c.ax).toBe(3);
    expect(c.bx).toBe(3);
    expect(c.ay - c.raio).toBeCloseTo(1 + CAPSULA_JOGADOR.base - CAPSULA_JOGADOR.raio);
    expect(c.by + c.raio).toBeCloseTo(1 + CAPSULA_JOGADOR.topo + CAPSULA_JOGADOR.raio);
    expect(c.ay - c.raio).toBeCloseTo(0.18);
    expect(c.by + c.raio).toBeCloseTo(1.72);
  });

  it("é atingida por uma bola na altura da cabeça", () => {
    expect(capsulaTocaCirculo(jogadorEm(0, 0.8), 0.6, 1.3, 0.42)).toBe(true);
  });

  it("não é atingida por uma bola que passa acima da cabeça", () => {
    expect(capsulaTocaCirculo(jogadorEm(0, 0.8), 0, 2.6, 0.42)).toBe(false);
  });

  it("não é atingida por uma bola que só passa perto do lado", () => {
    expect(capsulaTocaCirculo(jogadorEm(0, 0.8), 0.8, 0.8, 0.42)).toBe(false);
  });

  it("encosta num segmento grosso e escapa quando há folga", () => {
    expect(capsulaTocaSegmento(jogadorEm(0, 0.8), 0.4, -1, 0.4, 3, 0.13)).toBe(true);
    expect(capsulaTocaSegmento(jogadorEm(0, 0.8), 0.5, -1, 0.5, 3, 0.25)).toBe(true);
    expect(capsulaTocaSegmento(jogadorEm(0, 0.8), 0.6, -1, 0.6, 3, 0.05)).toBe(false);
  });

  it("testa traços desenhados com deslocamento", () => {
    const tracos = [
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
    ];
    expect(capsulaTocaTracos(jogadorEm(0.5, 0.8), tracos, 0.1)).toBe(true);
    expect(capsulaTocaTracos(jogadorEm(0.5, 0.8), tracos, 0.1, 10, 0)).toBe(false);
    expect(capsulaTocaTracos(jogadorEm(10.5, 0.8), tracos, 0.1, 10, 0)).toBe(true);
    expect(capsulaTocaTracos(jogadorEm(10.5, 3), tracos, 0.1, 10, 0)).toBe(false);
  });

  it("mergulha num retângulo de líquido só quando o pé passa da superfície", () => {
    expect(capsulaTocaRetangulo(jogadorEm(5, 1), 0, 10, -100, 0)).toBe(false);
    expect(capsulaTocaRetangulo(jogadorEm(5, 0.7), 0, 10, -100, 0)).toBe(true);
    expect(capsulaTocaRetangulo(jogadorEm(-0.25, -0.5), 0, 10, -100, 0)).toBe(true);
    expect(capsulaTocaRetangulo(jogadorEm(-0.4, 1.5), 0, 10, -100, 0)).toBe(false);
  });

  it("encosta em polígonos pela borda", () => {
    const chama = [
      [-0.5, 0],
      [0.5, 0],
      [0.15, 3],
      [-0.15, 3],
    ];
    expect(capsulaTocaPoligono(jogadorEm(0, 1), chama)).toBe(true);
    expect(capsulaTocaPoligono(jogadorEm(0.95, 0.85), chama)).toBe(false);
    expect(capsulaTocaPoligono(jogadorEm(0, 4.2), chama)).toBe(false);
  });
});
