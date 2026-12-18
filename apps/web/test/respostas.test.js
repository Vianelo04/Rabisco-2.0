import { describe, expect, it } from "vitest";
import {
  ALCANCE_DA_MARCA,
  APARENCIA_DA_BOLINHA,
  bolinhaDoPonto,
  copiarEstadoDasRespostas,
  marcarComTraco,
  novoEstadoDasRespostas,
  pontaDoTraco,
  posicoesDasBolinhas,
  visualDaBolinha,
} from "../src/objetos/respostas.js";
import { DIFICULDADES } from "../src/nucleo/dificuldades.js";

const BOLINHAS = posicoesDasBolinhas({ x: 10, y: 5, quantas: 4, espaco: 2.5 });
const traco = (...pontos) => pontos.map(([x, y]) => ({ x, y }));

function luminancia(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const canal = (c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * canal(r) + 0.7152 * canal(g) + 0.0722 * canal(b);
}

function contraste(a, b) {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
}

describe("bolinhas de resposta", () => {
  it("ficam em fila, com as letras a, b, c e d", () => {
    expect(BOLINHAS.map((b) => b.letra)).toEqual(["a", "b", "c", "d"]);
    expect(BOLINHAS.map((b) => b.x)).toEqual([10, 12.5, 15, 17.5]);
    expect(BOLINHAS.every((b) => b.y === 5)).toBe(true);
  });

  it("acham a bolinha mais perto do ponto, dentro do alcance", () => {
    expect(bolinhaDoPonto(BOLINHAS, { x: 12.6, y: 5.2 })).toBe(1);
    expect(bolinhaDoPonto(BOLINHAS, { x: 15, y: 5 + ALCANCE_DA_MARCA })).toBe(2);
    expect(bolinhaDoPonto(BOLINHAS, { x: 13.75, y: 5 })).toBe(-1);
    expect(bolinhaDoPonto(BOLINHAS, { x: 10, y: 6 })).toBe(-1);
    expect(bolinhaDoPonto(BOLINHAS, null)).toBe(-1);
  });

  it("usam a ponta final do traço", () => {
    expect(pontaDoTraco(traco([0, 0], [1, 1], [2, 3]))).toEqual({ x: 2, y: 3 });
    expect(pontaDoTraco([])).toBeNull();
    expect(pontaDoTraco(undefined)).toBeNull();
  });
});

describe("marcar a resposta", () => {
  it("marca a bolinha onde o traço termina, com qualquer pincel", () => {
    const estado = novoEstadoDasRespostas(4);
    expect(marcarComTraco(estado, BOLINHAS, traco([11.5, 3.5], [12.5, 5.1]))).toBe(1);
    expect(estado.marcadas).toEqual([false, true, false, false]);
  });

  it("não marca quando o traço só começa ou passa pela bolinha", () => {
    const estado = novoEstadoDasRespostas(4);
    expect(marcarComTraco(estado, BOLINHAS, traco([10, 5], [10, 7]))).toBe(-1);
    expect(marcarComTraco(estado, BOLINHAS, traco([9, 5], [15, 5], [16.2, 3]))).toBe(-1);
    expect(estado.marcadas).toEqual([false, false, false, false]);
  });

  it("não marca de novo uma bolinha já marcada e deixa marcar outra", () => {
    const estado = novoEstadoDasRespostas(4);
    expect(marcarComTraco(estado, BOLINHAS, traco([16, 4], [17.4, 5]))).toBe(3);
    expect(marcarComTraco(estado, BOLINHAS, traco([16, 6], [17.6, 5.1]))).toBe(-1);
    expect(marcarComTraco(estado, BOLINHAS, traco([9, 4], [10, 5]))).toBe(0);
    expect(estado.marcadas).toEqual([true, false, false, true]);
  });

  it("guarda o estado sem dividir a lista", () => {
    const estado = novoEstadoDasRespostas(2);
    const copia = copiarEstadoDasRespostas(estado);
    estado.marcadas[0] = true;
    expect(copia.marcadas).toEqual([false, false]);
  });
});

describe("marca fantasma", () => {
  it("aparece só na resposta certa ainda não marcada", () => {
    expect(visualDaBolinha({ certa: true, marcada: false }).comFantasma).toBe(true);
    expect(visualDaBolinha({ certa: true, marcada: true }).comFantasma).toBe(false);
    expect(visualDaBolinha({ certa: false, marcada: false }).comFantasma).toBe(false);
    expect(visualDaBolinha({ certa: true, marcada: true }).correcao).toBe("certo");
    expect(visualDaBolinha({ certa: false, marcada: true }).correcao).toBe("errado");
  });

  it("tem contorno e contraste fixos, iguais em todas as dificuldades", () => {
    const visuais = Object.values(DIFICULDADES).map((dif) => visualDaBolinha({ certa: true, marcada: false, dificuldade: dif.id }));
    for (const v of visuais) expect(v).toEqual(visuais[0]);
    expect(Object.isFrozen(APARENCIA_DA_BOLINHA)).toBe(true);
    const { papel, contorno, fantasma, hachuraDoFantasma } = APARENCIA_DA_BOLINHA;
    expect(contraste(contorno, papel)).toBeGreaterThanOrEqual(7);
    expect(contraste(fantasma, papel)).toBeGreaterThanOrEqual(1.8);
    expect(contraste(fantasma, papel)).toBeLessThan(3);
    expect(contraste(hachuraDoFantasma, papel)).toBeGreaterThanOrEqual(3);
  });
});
