import { describe, expect, it } from "vitest";
import {
  anguloEmZ,
  pontosNoMundo,
  tocaZona,
  pesoNaZona,
  zonaSobre,
  novoEstadoDoBotao,
  avancarBotao,
  avancarAbertura,
  alvoDaBalanca,
  vaoLivre,
} from "../src/objetos/peso.js";
import { capsulaDoJogador } from "../src/objetos/colisao.js";

const pts = (...lista) => lista.map(([x, y]) => ({ x, y }));

describe("pontos de um traço no mundo", () => {
  it("lê o ângulo em z de um quatérnio de giro em z", () => {
    const a = 0.7;
    expect(anguloEmZ({ x: 0, y: 0, z: Math.sin(a / 2), w: Math.cos(a / 2) })).toBeCloseTo(a);
    expect(anguloEmZ(null)).toBe(0);
  });

  it("gira e desloca os pontos do traço como o nó do corpo", () => {
    const [p] = pontosNoMundo(pts([1, 0]), 5, 2, Math.PI / 2);
    expect(p.x).toBeCloseTo(5);
    expect(p.y).toBeCloseTo(3);
  });

  it("sem giro, só desloca", () => {
    expect(pontosNoMundo(pts([1, 1], [2, 3]), -1, 0.5, 0)).toEqual([
      { x: 0, y: 1.5 },
      { x: 1, y: 3.5 },
    ]);
  });
});

describe("peso em cima do botão", () => {
  const zona = zonaSobre(9, 11, 0.35);

  it("a zona começa um pouco abaixo do topo e vai até o alcance", () => {
    expect(zona.x0).toBe(9);
    expect(zona.x1).toBe(11);
    expect(zona.y0).toBeCloseTo(0.27);
    expect(zona.y1).toBeCloseTo(0.85);
  });

  it("um traço deitado sobre o botão conta", () => {
    expect(tocaZona(pts([8.5, 0.5], [11.5, 0.5]), zona)).toBe(true);
  });

  it("um traço que só cruza a zona por um segmento também conta", () => {
    expect(tocaZona(pts([7, 1.5], [10, 0.4], [13, 1.5]), zona)).toBe(true);
  });

  it("um traço ao lado ou alto demais não conta", () => {
    expect(tocaZona(pts([11.3, 0.5], [13, 0.5]), zona)).toBe(false);
    expect(tocaZona(pts([9, 2], [11, 2]), zona)).toBe(false);
  });

  it("um ponto solto dentro da zona conta", () => {
    expect(tocaZona(pts([10, 0.5]), zona)).toBe(true);
  });

  it("soma a massa só dos traços que encostam", () => {
    const corpos = [
      { pontos: pts([9.2, 0.5], [10.8, 0.5]), massa: 1.5 },
      { pontos: pts([9.5, 0.6], [10.2, 0.7]), massa: 0.5 },
      { pontos: pts([20, 0.5], [22, 0.5]), massa: 3 },
    ];
    expect(pesoNaZona(corpos, zona)).toBeCloseTo(2);
    expect(pesoNaZona([], zona)).toBe(0);
  });
});

describe("estado do botão", () => {
  const opcoes = { pesoMinimo: 1, atraso: 0.2 };

  it("aperta assim que o peso chega ao mínimo", () => {
    const e = novoEstadoDoBotao();
    expect(avancarBotao(e, 0.6, opcoes, 1 / 60)).toBe(false);
    expect(e.pressionado).toBe(false);
    expect(avancarBotao(e, 1, opcoes, 1 / 60)).toBe(true);
    expect(e.pressionado).toBe(true);
  });

  it("só solta depois do atraso sem peso, para não piscar", () => {
    const e = novoEstadoDoBotao();
    avancarBotao(e, 2, opcoes, 1 / 60);
    expect(avancarBotao(e, 0, opcoes, 0.1)).toBe(false);
    expect(e.pressionado).toBe(true);
    avancarBotao(e, 2, opcoes, 1 / 60);
    expect(avancarBotao(e, 0, opcoes, 0.15)).toBe(false);
    expect(avancarBotao(e, 0, opcoes, 0.1)).toBe(true);
    expect(e.pressionado).toBe(false);
  });

  it("com trava, fica apertado para sempre", () => {
    const e = novoEstadoDoBotao();
    avancarBotao(e, 1, { ...opcoes, trava: true }, 1 / 60);
    avancarBotao(e, 0, { ...opcoes, trava: true }, 5);
    expect(e.pressionado).toBe(true);
    expect(e.travado).toBe(true);
  });
});

describe("abertura de portões e plataformas", () => {
  it("anda na direção do alvo sem passar dele", () => {
    expect(avancarAbertura(0, 1, 2, 0.25)).toBeCloseTo(0.5);
    expect(avancarAbertura(0.9, 1, 2, 0.25)).toBe(1);
    expect(avancarAbertura(0.5, 0, 2, 0.1)).toBeCloseTo(0.3);
    expect(avancarAbertura(0.1, 0, 2, 0.1)).toBe(0);
  });

  it("não fecha enquanto o vão está ocupado, mas abre normalmente", () => {
    expect(avancarAbertura(0.6, 0, 2, 0.1, true)).toBe(0.6);
    expect(avancarAbertura(0.6, 1, 2, 0.1, true)).toBeCloseTo(0.8);
  });

  it("o vão fica ocupado pelo jogador ou por um traço de giz", () => {
    const vao = { x0: 16.4, x1: 17.6, y0: 0, y1: 2 };
    expect(vaoLivre(capsulaDoJogador({ x: 17, y: 0.8 }), [], vao)).toBe(false);
    expect(vaoLivre(capsulaDoJogador({ x: 14, y: 0.8 }), [], vao)).toBe(true);
    expect(vaoLivre(null, [{ pontos: pts([16, 0.2], [18, 0.2]), massa: 1 }], vao)).toBe(false);
    expect(vaoLivre(null, [{ pontos: pts([19, 0.2], [21, 0.2]), massa: 1 }], vao)).toBe(true);
  });
});

describe("balança de contrapeso", () => {
  it("o cesto desce só quando pesa mais que o prato e a tara", () => {
    expect(alvoDaBalanca(1, 1.5)).toBe(1);
    expect(alvoDaBalanca(1, 1)).toBe(0);
    expect(alvoDaBalanca(0, 0)).toBe(0);
    expect(alvoDaBalanca(1, 1.4, 0.5)).toBe(0);
    expect(alvoDaBalanca(1, 1.6, 0.5)).toBe(1);
  });
});
