import { describe, expect, it } from "vitest";
import { CAPITULOS, FASES, indiceDaFase } from "../src/fases/index.js";
import { obterMecanica } from "../src/mecanicas/index.js";
import { PINCEL_MARCA_TEXTO } from "../src/mecanicas/elastica.js";

const recreio = CAPITULOS.find((c) => c.id === "recreio");

describe("capítulo 2, o recreio", () => {
  it("vem depois das matérias com a mecânica elástica", () => {
    expect(CAPITULOS.indexOf(recreio)).toBe(1);
    expect(recreio.numero).toBe(2);
    expect(recreio.mecanica).toBe("elastica");
    expect(obterMecanica(recreio.mecanica).id).toBe("elastica");
    expect(recreio.historia).toHaveLength(3);
  });

  it("tem educação física, música e artes nessa ordem", () => {
    expect(recreio.fases.map((f) => f.id)).toEqual(["educacao-fisica", "musica", "artes"]);
    expect(recreio.fases.map((f) => indiceDaFase(f.id))).toEqual([4, 5, 6]);
    for (const f of recreio.fases) expect(FASES[indiceDaFase(f.id)].mecanica).toBe("elastica");
  });

  it("cada fase tem o tamanho do capítulo 1, dois checkpoints e três frascos", () => {
    for (const f of recreio.fases) {
      expect(f.saida[0] - f.spawn[0]).toBeGreaterThanOrEqual(100);
      expect(f.saida[0] - f.spawn[0]).toBeLessThanOrEqual(135);
      expect(f.checkpoints).toHaveLength(2);
      expect(f.frascos).toHaveLength(3);
    }
  });

  it("cada fase tem pelo menos dois trechos de marca-texto, em ordem", () => {
    for (const f of recreio.fases) {
      const trechos = f.tinta.trechos;
      const doMarcaTexto = trechos.filter((t) => t.custoPincel === PINCEL_MARCA_TEXTO.custo);
      expect(doMarcaTexto.length).toBeGreaterThanOrEqual(2);
      expect(trechos.map((t) => t.x)).toEqual([...trechos.map((t) => t.x)].sort((a, b) => a - b));
      for (const t of trechos) expect(t.nota.length).toBeGreaterThan(10);
    }
  });
});
