import { describe, expect, it } from "vitest";
import { formatarTempo, formatarTempoPreciso } from "../src/nucleo/tempo.js";

describe("formatarTempo", () => {
  it("mostra minutos e segundos com dois dígitos", () => {
    expect(formatarTempo(0)).toBe("0:00");
    expect(formatarTempo(65.9)).toBe("1:05");
  });

  it("mostra centésimos no formato preciso", () => {
    expect(formatarTempoPreciso(83.456)).toBe("1:23.45");
  });
});
