import { describe, expect, it } from "vitest";
import { custoDoTrecho, necessidadeDoTrecho, orcarTinta, simularOrcamento } from "../src/nucleo/orcamentoTinta.js";
import { CUSTO_TINTA_POR_UNIDADE } from "../src/nucleo/regras.js";

const EXATO = { folga: 0, folgaFixa: 0, reserva: 0, comecaCheio: false };
const JUSTO = { folga: 0.1, folgaFixa: 2, reserva: 0, comecaCheio: false };
const FOLGADO = { folga: 0.5, folgaFixa: 4, reserva: 20, comecaCheio: true };

describe("custo e necessidade de um trecho", () => {
  it("converte o comprimento do traço em tinta", () => {
    expect(custoDoTrecho({ x: 0, comprimento: 5 })).toBe(5 * CUSTO_TINTA_POR_UNIDADE);
    expect(custoDoTrecho({ x: 0, comprimento: 5, custoPincel: 1.5 })).toBe(7.5 * CUSTO_TINTA_POR_UNIDADE);
  });

  it("soma a folga relativa e a fixa e arredonda para cima", () => {
    expect(necessidadeDoTrecho({ x: 0, comprimento: 10 }, EXATO)).toBe(40);
    expect(necessidadeDoTrecho({ x: 0, comprimento: 9 }, JUSTO)).toBe(42);
    expect(necessidadeDoTrecho({ x: 0, comprimento: 10 }, FOLGADO)).toBe(64);
  });
});

describe("orcarTinta", () => {
  it("paga com a tinta inicial o que vem antes do primeiro frasco e com cada frasco o que vem depois dele", () => {
    const orcamento = orcarTinta(
      {
        trechos: [
          { x: 10, comprimento: 5 },
          { x: 30, comprimento: 2 },
          { x: 35, comprimento: 3 },
        ],
        frascos: [[20, 1]],
      },
      EXATO
    );
    expect(orcamento).toEqual({ inicial: 20, max: 20, frascos: [20], necessidade: 40 });
  });

  it("devolve as quantidades na ordem original dos frascos, mesmo fora de ordem no mapa", () => {
    const orcamento = orcarTinta(
      {
        trechos: [
          { x: 15, comprimento: 1 },
          { x: 45, comprimento: 3 },
        ],
        frascos: [
          [40, 1],
          [10, 1],
          [60, 1],
        ],
      },
      EXATO
    );
    expect(orcamento.inicial).toBe(0);
    expect(orcamento.frascos).toEqual([12, 4, 0]);
    expect(orcamento.max).toBe(12);
  });

  it("não conta um frasco que está no mesmo x do trecho", () => {
    const orcamento = orcarTinta({ trechos: [{ x: 20, comprimento: 2 }], frascos: [[20, 1]] }, EXATO);
    expect(orcamento.inicial).toBe(8);
    expect(orcamento.frascos).toEqual([0]);
  });

  it("dá a reserva no início e em todo frasco e começa cheio quando o perfil pede", () => {
    const orcamento = orcarTinta(
      {
        trechos: [{ x: 30, comprimento: 10 }],
        frascos: [
          [10, 1],
          [20, 1],
        ],
      },
      FOLGADO
    );
    expect(orcamento.frascos).toEqual([20, 84]);
    expect(orcamento.max).toBe(84);
    expect(orcamento.inicial).toBe(84);
  });

  it("mantém a barra com tamanho válido numa fase sem trechos", () => {
    const orcamento = orcarTinta({ trechos: [], frascos: [[5, 1]] }, JUSTO);
    expect(orcamento).toEqual({ inicial: 0, max: 1, frascos: [0], necessidade: 0 });
  });
});

describe("simularOrcamento", () => {
  const fase = {
    trechos: [
      { x: 10, comprimento: 9 },
      { x: 40, comprimento: 6 },
    ],
    frascos: [
      [30, 1],
      [60, 1],
    ],
    checkpoints: [
      [20, 0],
      [50, 0],
    ],
  };

  it("aprova o orçamento calculado, na ida e voltando de cada checkpoint", () => {
    const orcamento = orcarTinta(fase, JUSTO);
    const sim = simularOrcamento(fase, orcamento, JUSTO);
    expect(sim.ok).toBe(true);
    expect(sim.retornos.map((r) => r.x)).toEqual([20, 50]);
    expect(sim.chegadas.map((c) => c.tinta)).toEqual([42, 29]);
    expect(sim.retornos[0].tinta).toBe(0);
    expect(sim.retornos[0].chegadas).toEqual([{ x: 40, custo: 24, necessidade: 29, tinta: 29 }]);
  });

  it("acusa falta de tinta quando o frasco fica depois do trecho que precisa dele", () => {
    const orcamento = { inicial: 42, max: 42, frascos: [0, 29], necessidade: 60 };
    const sim = simularOrcamento(fase, orcamento, JUSTO);
    expect(sim.ok).toBe(false);
    expect(sim.falhas.map((f) => f.origem)).toEqual(["início", "checkpoint 20"]);
    expect(sim.falhas[0]).toMatchObject({ x: 40, tinta: 0, necessidade: 29 });
  });

  it("corta no máximo da barra sem deixar faltar quando sobra tinta antes do frasco", () => {
    const iguais = {
      trechos: [
        { x: 10, comprimento: 9 },
        { x: 40, comprimento: 9 },
      ],
      frascos: [[30, 1]],
      checkpoints: [],
    };
    const orcamento = orcarTinta(iguais, JUSTO);
    expect(orcamento).toMatchObject({ inicial: 42, max: 42, frascos: [42] });
    const tracoPerfeito = simularOrcamento(iguais, orcamento, EXATO);
    expect(tracoPerfeito.ok).toBe(true);
    expect(tracoPerfeito.chegadas.map((c) => c.tinta)).toEqual([42, 42]);
  });

  it("gasta a reserva inteira no pior caso e ainda assim cobre os trechos", () => {
    const orcamento = orcarTinta(fase, FOLGADO);
    const sim = simularOrcamento(fase, orcamento, FOLGADO);
    expect(sim.ok).toBe(true);
    for (const c of sim.chegadas) expect(c.tinta).toBeGreaterThanOrEqual(c.necessidade);
  });
});
