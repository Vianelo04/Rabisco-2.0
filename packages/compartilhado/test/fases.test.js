import { describe, expect, it } from "vitest";
import {
  DIFICULDADES_IDS,
  ESCOPOS_RANKING,
  FASES_EM_TESTE,
  FASES_OFICIAIS,
  IDS_DAS_FASES,
  LIMITE_RANKING_MAXIMO,
  LIMITE_RANKING_PADRAO,
  calcularTempoMinimoSegundos,
  ehDificuldade,
  ehEscopo,
  ehFaseEmTeste,
  ehFaseOficial,
  faseEmTeste,
  faseOficial,
  normalizarLimite,
  tempoMinimoMs,
} from "../src/index.js";

describe("catálogo de fases", () => {
  it("tem ids únicos, capítulo e tempo mínimo positivo", () => {
    expect(new Set(IDS_DAS_FASES).size).toBe(FASES_OFICIAIS.length);
    for (const fase of FASES_OFICIAIS) {
      expect(fase.id).toMatch(/^[a-z0-9-]+$/);
      expect(fase.capitulo).toMatch(/^[a-z0-9-]+$/);
      expect(Number.isInteger(fase.tempoMinimoSegundos)).toBe(true);
      expect(fase.tempoMinimoSegundos).toBeGreaterThan(0);
    }
  });

  it("traz as fases do capítulo de matérias", () => {
    expect(IDS_DAS_FASES).toEqual(expect.arrayContaining(["portugues", "matematica", "ciencias", "desenhos"]));
    expect(faseOficial("portugues")).toEqual({ id: "portugues", capitulo: "materias", tempoMinimoSegundos: 11 });
  });

  it("encontra fases pelo id", () => {
    expect(ehFaseOficial("ciencias")).toBe(true);
    expect(ehFaseOficial("inexistente")).toBe(false);
    expect(faseOficial("inexistente")).toBeNull();
    expect(tempoMinimoMs("matematica")).toBe(15000);
    expect(tempoMinimoMs("inexistente")).toBeNull();
  });

  it("não deixa o catálogo ser alterado em tempo de execução", () => {
    expect(Object.isFrozen(FASES_OFICIAIS)).toBe(true);
    expect(Object.isFrozen(FASES_OFICIAIS[0])).toBe(true);
  });

  it("guarda as fases em teste com id único e capítulo, fora do ranking", () => {
    const ids = FASES_EM_TESTE.map((fase) => fase.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const fase of FASES_EM_TESTE) {
      expect(fase.id).toMatch(/^[a-z0-9-]+$/);
      expect(fase.capitulo).toMatch(/^[a-z0-9-]+$/);
      expect(fase.tempoMinimoSegundos).toBeUndefined();
      expect(ehFaseEmTeste(fase.id)).toBe(true);
      expect(faseEmTeste(fase.id)).toBe(fase);
      expect(tempoMinimoMs(fase.id)).toBeNull();
    }
    expect(ehFaseEmTeste("portugues")).toBe(false);
    expect(faseEmTeste("inexistente")).toBeNull();
    expect(Object.isFrozen(FASES_EM_TESTE)).toBe(true);
  });

  it("não deixa a mesma fase estar no ranking e em teste", () => {
    const nasDuas = FASES_EM_TESTE.map((fase) => fase.id).filter((id) => ehFaseOficial(id));
    expect(nasDuas).toEqual([]);
    expect(IDS_DAS_FASES.filter((id) => ehFaseEmTeste(id))).toEqual([]);
  });

  it("calcula o tempo mínimo pela distância na velocidade máxima com folga", () => {
    expect(calcularTempoMinimoSegundos([-5, 0], [81, 3])).toBe(11);
    expect(calcularTempoMinimoSegundos([-5, 0], [113, 5.5])).toBe(15);
    expect(calcularTempoMinimoSegundos([0, 0], [0, 0])).toBe(0);
  });
});

describe("dificuldades e ranking", () => {
  it("reconhece as dificuldades", () => {
    expect(DIFICULDADES_IDS).toEqual(["facil", "medio", "dificil"]);
    expect(ehDificuldade("medio")).toBe(true);
    expect(ehDificuldade("impossivel")).toBe(false);
  });

  it("reconhece os escopos", () => {
    expect(ESCOPOS_RANKING).toEqual(["mundial", "nacional"]);
    expect(ehEscopo("nacional")).toBe(true);
    expect(ehEscopo("regional")).toBe(false);
  });

  it("normaliza o limite do ranking", () => {
    expect(normalizarLimite(undefined)).toBe(LIMITE_RANKING_PADRAO);
    expect(normalizarLimite("abc")).toBe(LIMITE_RANKING_PADRAO);
    expect(normalizarLimite(0)).toBe(1);
    expect(normalizarLimite(25.7)).toBe(25);
    expect(normalizarLimite(500)).toBe(LIMITE_RANKING_MAXIMO);
  });
});
