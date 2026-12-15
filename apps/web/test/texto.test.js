import { describe, expect, it } from "vitest";
import { caberNaPagina, quebrarLinhas } from "../src/interface/texto.js";

const medirPorLetra = (tamanho) => (texto) => texto.length * tamanho * 0.5;

describe("quebrarLinhas", () => {
  it("quebra nas palavras sem passar da largura", () => {
    const medir = (t) => t.length * 10;
    expect(quebrarLinhas("a Borracha acordou e quer apagar tudo", 120, medir)).toEqual(["a Borracha", "acordou e", "quer apagar", "tudo"]);
  });

  it("mantém palavra longa sozinha e respeita quebras de linha", () => {
    const medir = (t) => t.length * 10;
    expect(quebrarLinhas("supercalifragilístico\nok", 50, medir)).toEqual(["supercalifragilístico", "ok"]);
    expect(quebrarLinhas("", 50, medir)).toEqual([""]);
  });
});

describe("caberNaPagina", () => {
  it("usa a pauta maior quando o texto cabe", () => {
    const r = caberNaPagina({
      blocos: [{ textos: ["uma linha curta"] }],
      linhasFixas: 3,
      larguraTexto: 900,
      alturaDisponivel: 600,
      medir: medirPorLetra,
    });
    expect(r.passo).toBe(54);
    expect(r.total).toBe(4);
  });

  it("aperta a pauta quando a história é longa", () => {
    const historia = Array.from({ length: 12 }, (_, i) => `linha ${i} da história do capítulo`);
    const r = caberNaPagina({
      blocos: [{ textos: historia }],
      linhasFixas: 3,
      larguraTexto: 900,
      alturaDisponivel: 520,
      medir: medirPorLetra,
    });
    expect(r.passo).toBeLessThan(54);
    expect(r.total * r.passo).toBeLessThanOrEqual(520);
  });

  it("para no mínimo mesmo sem caber", () => {
    const historia = Array.from({ length: 40 }, () => "texto");
    const r = caberNaPagina({
      blocos: [{ textos: historia }],
      larguraTexto: 900,
      alturaDisponivel: 300,
      medir: medirPorLetra,
      passoMinimo: 30,
    });
    expect(r.passo).toBe(30);
  });
});
