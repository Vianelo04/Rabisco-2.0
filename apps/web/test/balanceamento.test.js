import { describe, expect, it } from "vitest";
import { FASES } from "../src/fases/index.js";
import { DIFICULDADES, tintaDaFase, trechosDaFase } from "../src/nucleo/dificuldades.js";
import {
  custoDoTrecho,
  simularOrcamento,
  tintaPrevistaNosCheckpoints,
  pisoDoCheckpoint,
  tintaAoReviver,
  simularRetorno,
} from "../src/nucleo/orcamentoTinta.js";

const FAIXA_DIFICIL = { min: 0.1, max: 0.25 };
const CUSTO_MINIMO_PARA_FAIXA = 40;
const ORDEM = ["facil", "medio", "dificil"];

function simular(def, dif) {
  const orcamento = tintaDaFase(def, dif);
  const sim = simularOrcamento(
    { trechos: trechosDaFase(def), frascos: def.frascos, checkpoints: def.checkpoints ?? [] },
    orcamento,
    dif.tinta
  );
  return { orcamento, sim };
}

describe("parâmetros das dificuldades", () => {
  it("ficam em ordem: Borracha mais rápida, menos vidas e menos folga de tinta", () => {
    const [facil, medio, dificil] = ORDEM.map((id) => DIFICULDADES[id]);
    expect(facil.velBorracha).toBeLessThan(medio.velBorracha);
    expect(medio.velBorracha).toBeLessThan(dificil.velBorracha);
    expect(dificil.velBorracha).toBeLessThan(7);
    expect(facil.vidas).toBeGreaterThanOrEqual(medio.vidas);
    expect(medio.vidas).toBeGreaterThanOrEqual(dificil.vidas);
    expect(dificil.vidas).toBeGreaterThanOrEqual(1);
    expect(facil.tinta.folga).toBeGreaterThan(medio.tinta.folga);
    expect(medio.tinta.folga).toBeGreaterThan(dificil.tinta.folga);
    expect(dificil.tinta.reserva).toBe(0);
  });

  it("devolvem toda a tinta ao desfazer no Difícil, porque lá não há tinta sobrando", () => {
    expect(DIFICULDADES.dificil.reembolsoDesfazer).toBe(1);
    for (const dif of Object.values(DIFICULDADES)) {
      expect(dif.reembolsoDesfazer).toBeGreaterThan(0);
      expect(dif.reembolsoDesfazer).toBeLessThanOrEqual(1);
    }
  });

  it("no Médio, a folga cobre refazer o maior traço com o reembolso parcial", () => {
    const { folga } = DIFICULDADES.medio.tinta;
    expect(folga).toBeGreaterThanOrEqual(1 - DIFICULDADES.medio.reembolsoDesfazer);
  });
});

describe.each(FASES.map((def) => [def.id, def]))("fase %s", (_id, def) => {
  it("declara os trechos de tinta com x, comprimento e nota", () => {
    expect(Array.isArray(def.tinta?.trechos)).toBe(true);
    for (const t of def.tinta.trechos) {
      expect(Number.isFinite(t.x)).toBe(true);
      expect(t.comprimento).toBeGreaterThan(0);
      expect(typeof t.nota).toBe("string");
      expect(t.nota.length).toBeGreaterThan(5);
    }
  });

  it.each(ORDEM)("no %s nunca falta tinta, na ida e voltando de cada checkpoint", (difId) => {
    const dif = DIFICULDADES[difId];
    const { orcamento, sim } = simular(def, dif);
    expect(sim.falhas).toEqual([]);
    expect(sim.retornos).toHaveLength((def.checkpoints ?? []).length);
    expect(orcamento.frascos).toHaveLength(def.frascos.length);
    for (const q of [orcamento.inicial, orcamento.max, ...orcamento.frascos]) {
      expect(Number.isInteger(q)).toBe(true);
      expect(q).toBeGreaterThanOrEqual(0);
    }
    expect(orcamento.inicial).toBeLessThanOrEqual(orcamento.max);
    for (const q of orcamento.frascos) expect(q).toBeLessThanOrEqual(orcamento.max);
    for (const c of sim.chegadas) {
      expect(c.tinta).toBeGreaterThanOrEqual(c.custo * (1 + dif.tinta.folga) + dif.tinta.folgaFixa);
    }
  });

  it("no Difícil dá só a folga escolhida, sem tinta sobrando além dela", () => {
    const dif = DIFICULDADES.dificil;
    const { orcamento, sim } = simular(def, dif);
    const trechos = trechosDaFase(def);
    const custoTotal = trechos.reduce((soma, t) => soma + custoDoTrecho(t), 0);
    const teto = trechos.reduce((soma, t) => soma + custoDoTrecho(t) * (1 + dif.tinta.folga) + dif.tinta.folgaFixa + 1, 0);
    expect(sim.oferta).toBeLessThanOrEqual(teto);
    expect(orcamento.max).toBe(Math.max(1, orcamento.inicial, ...orcamento.frascos));
    if (custoTotal >= CUSTO_MINIMO_PARA_FAIXA) {
      const folgaReal = sim.oferta / custoTotal - 1;
      expect(folgaReal).toBeGreaterThanOrEqual(FAIXA_DIFICIL.min);
      expect(folgaReal).toBeLessThanOrEqual(FAIXA_DIFICIL.max);
    }
  });

  it("dá mais tinta quanto mais fácil a dificuldade", () => {
    const [facil, medio, dificil] = ORDEM.map((id) => simular(def, DIFICULDADES[id]).sim.oferta);
    expect(facil).toBeGreaterThanOrEqual(medio);
    expect(medio).toBeGreaterThanOrEqual(dificil);
  });
});

describe.each(FASES.map((def) => [def.id, def]))("reviver no checkpoint da fase %s", (_id, def) => {
  it.each(ORDEM)("no %s devolve ao menos a tinta prevista, mesmo chegando com 5 a menos", (difId) => {
    const dif = DIFICULDADES[difId];
    const fase = { trechos: trechosDaFase(def), frascos: def.frascos, checkpoints: def.checkpoints ?? [] };
    const orcamento = tintaDaFase(def, dif);
    const previstas = tintaPrevistaNosCheckpoints(fase, orcamento, dif.tinta);
    for (const [x] of fase.checkpoints) {
      const piso = pisoDoCheckpoint(previstas, x);
      const tinta = tintaAoReviver({ guardada: Math.max(0, piso - 5), piso, maximo: orcamento.max });
      expect(tinta).toBe(Math.min(orcamento.max, piso));
      expect(simularRetorno(fase, orcamento, dif.tinta, x, tinta).falhas).toEqual([]);
    }
  });

  it("mantém a tinta de quem chega ao checkpoint com mais que o previsto", () => {
    const dif = DIFICULDADES.dificil;
    const fase = { trechos: trechosDaFase(def), frascos: def.frascos, checkpoints: def.checkpoints ?? [] };
    const orcamento = tintaDaFase(def, dif);
    const previstas = tintaPrevistaNosCheckpoints(fase, orcamento, dif.tinta);
    for (const [x] of fase.checkpoints) {
      const piso = pisoDoCheckpoint(previstas, x);
      const guardada = Math.min(orcamento.max, piso + 3);
      expect(tintaAoReviver({ guardada, piso, maximo: orcamento.max })).toBe(guardada);
    }
  });
});
