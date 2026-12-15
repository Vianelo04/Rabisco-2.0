import { describe, expect, it } from "vitest";
import { formatarMilissegundos, formatarTempo, formatarTempoPreciso } from "../src/nucleo/tempo.js";

describe("formatarTempo", () => {
  it("mostra minutos e segundos com dois dígitos", () => {
    expect(formatarTempo(0)).toBe("0:00");
    expect(formatarTempo(65.9)).toBe("1:05");
  });

  it("mostra centésimos no formato preciso", () => {
    expect(formatarTempoPreciso(83.456)).toBe("1:23.45");
  });

  it("não perde um centésimo por erro de ponto flutuante", () => {
    expect(formatarTempoPreciso(0.29)).toBe("0:00.29");
    expect(formatarTempoPreciso(1.15)).toBe("0:01.15");
    expect(formatarTempoPreciso(42.13)).toBe("0:42.13");
  });

  it("formata milissegundos da API igual ao tempo do jogo", () => {
    expect(formatarMilissegundos(8500)).toBe("0:08.50");
    expect(formatarMilissegundos(61005)).toBe("1:01.00");
    expect(formatarMilissegundos(3599999)).toBe("59:59.99");
    expect(formatarMilissegundos(Math.round(42.1299 * 1000))).toBe(formatarTempoPreciso(42.1299));
  });
});
