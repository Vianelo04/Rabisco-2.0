import { describe, expect, it } from "vitest";
import { DIFICULDADES_IDS, FASES_OFICIAIS, calcularTempoMinimoSegundos, faseOficial } from "@rabisco/compartilhado";
import { FASES } from "../src/fases/index.js";
import { DIFICULDADES } from "../src/nucleo/dificuldades.js";

const MELHORES_TEMPOS_DO_JURI = {
  portugues: 14.7,
  matematica: 24.2,
  ciencias: 19.8,
  desenhos: 24.6,
  "educacao-fisica": 19,
  musica: 22.5,
  artes: 21.3,
  geografia: 16.9,
  fisica: 20.5,
  quimica: 21,
  historia: 22.4,
  ingles: 22.8,
  "ultima-pagina": 22.1,
};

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

  it("fica abaixo de 75% do melhor tempo que o robô do júri fez jogando cada fase", () => {
    for (const fase of FASES) {
      expect(MELHORES_TEMPOS_DO_JURI[fase.id]).toBeDefined();
      expect(faseOficial(fase.id).tempoMinimoSegundos).toBeLessThanOrEqual(MELHORES_TEMPOS_DO_JURI[fase.id] * 0.75);
    }
  });

  it("usa as mesmas dificuldades do jogo", () => {
    expect(Object.keys(DIFICULDADES)).toEqual(DIFICULDADES_IDS);
  });
});
