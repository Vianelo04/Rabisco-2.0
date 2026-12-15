import { describe, expect, it } from "vitest";
import { alturaIdealDaInterface, escalaDeRenderizacao, telaCompacta } from "../src/interface/toque/aparelho.js";

describe("tela compacta", () => {
  it("considera compacta a altura de um celular deitado", () => {
    expect(telaCompacta(390)).toBe(true);
    expect(telaCompacta(375)).toBe(true);
    expect(telaCompacta(720)).toBe(false);
  });
});

describe("alturaIdealDaInterface", () => {
  it("mantém a escala do computador", () => {
    expect(alturaIdealDaInterface({ largura: 1280, altura: 720 })).toBe(900);
  });

  it("aumenta a interface em celulares deitados", () => {
    expect(alturaIdealDaInterface({ largura: 844, altura: 390 })).toBe(620);
    expect(alturaIdealDaInterface({ largura: 667, altura: 375 })).toBe(620);
  });

  it("encolhe a interface em janelas estreitas para caber na largura", () => {
    expect(alturaIdealDaInterface({ largura: 800, altura: 900 })).toBe(1125);
  });
});

describe("escalaDeRenderizacao", () => {
  it("respeita a densidade de tela dentro do orçamento de pixels", () => {
    expect(escalaDeRenderizacao({ largura: 844, altura: 390, densidade: 3 })).toBeCloseTo(1.257, 2);
    expect(escalaDeRenderizacao({ largura: 844, altura: 390, densidade: 1 })).toBe(1);
  });

  it("renderiza abaixo da tela em tablets grandes e tem um limite mínimo", () => {
    expect(escalaDeRenderizacao({ largura: 1180, altura: 820, densidade: 2 })).toBeCloseTo(0.733, 2);
    expect(escalaDeRenderizacao({ largura: 4000, altura: 3000, densidade: 2 })).toBe(0.6);
  });
});
