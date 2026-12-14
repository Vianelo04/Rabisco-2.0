import { describe, expect, it } from "vitest";
import { DIFICULDADES_IDS, FASES_OFICIAIS, calcularTempoMinimoSegundos, faseOficial } from "@rabisco/compartilhado";
import { FASES } from "../src/fases/index.js";
import { DIFICULDADES } from "../src/nucleo/dificuldades.js";

describe("catálogo de fases do ranking", () => {
  it("tem toda fase do jogo", () => {
    const faltando = FASES.map((fase) => fase.id).filter((id) => !faseOficial(id));
    expect(faltando).toEqual([]);
  });

  it("não tem fase que o jogo não conhece", () => {
    const idsDoJogo = new Set(FASES.map((fase) => fase.id));
    const sobrando = FASES_OFICIAIS.map((fase) => fase.id).filter((id) => !idsDoJogo.has(id));
    expect(sobrando).toEqual([]);
  });

  it("usa o mesmo capítulo do jogo", () => {
    for (const fase of FASES) expect(faseOficial(fase.id)?.capitulo).toBe(fase.capitulo);
  });

  it("não exige tempo mínimo maior que o possível pela distância entre spawn e saída", () => {
    for (const fase of FASES) {
      expect(faseOficial(fase.id).tempoMinimoSegundos).toBeLessThanOrEqual(calcularTempoMinimoSegundos(fase.spawn, fase.saida));
    }
  });

  it("usa as mesmas dificuldades do jogo", () => {
    expect(Object.keys(DIFICULDADES)).toEqual(DIFICULDADES_IDS);
  });
});
