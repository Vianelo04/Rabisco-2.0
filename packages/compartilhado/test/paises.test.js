import { describe, expect, it } from "vitest";
import { CODIGOS_DOS_PAISES, bandeiraDoPais, ehPais, listarPaises, nomeDoPais, paisPeloIdioma } from "../src/index.js";

describe("países", () => {
  it("lista os 249 códigos ISO 3166-1 alfa-2 sem repetição", () => {
    expect(CODIGOS_DOS_PAISES).toHaveLength(249);
    expect(new Set(CODIGOS_DOS_PAISES).size).toBe(249);
    for (const codigo of CODIGOS_DOS_PAISES) expect(codigo).toMatch(/^[A-Z]{2}$/);
  });

  it("reconhece códigos válidos sem diferenciar maiúsculas", () => {
    expect(ehPais("BR")).toBe(true);
    expect(ehPais("br")).toBe(true);
    expect(ehPais("XX")).toBe(false);
    expect(ehPais("EU")).toBe(false);
    expect(ehPais(null)).toBe(false);
  });

  it("dá o nome em português", () => {
    expect(nomeDoPais("BR")).toBe("Brasil");
    expect(nomeDoPais("de")).toBe("Alemanha");
    expect(nomeDoPais("US", "en")).toBe("United States");
    expect(nomeDoPais("XX")).toBeNull();
    for (const codigo of CODIGOS_DOS_PAISES) expect(nomeDoPais(codigo)).not.toBe(codigo);
  });

  it("lista países em ordem alfabética do nome", () => {
    const lista = listarPaises();
    expect(lista).toHaveLength(249);
    expect(lista[0]).toEqual({ codigo: "AF", nome: "Afeganistão" });
    const nomes = lista.map((p) => p.nome);
    expect([...nomes].sort(new Intl.Collator("pt-BR", { sensitivity: "base" }).compare)).toEqual(nomes);
  });

  it("palpita o país pelo idioma do navegador", () => {
    expect(paisPeloIdioma("pt-BR")).toBe("BR");
    expect(paisPeloIdioma("pt-PT")).toBe("PT");
    expect(paisPeloIdioma("pt_PT")).toBe("PT");
    expect(paisPeloIdioma("pt")).toBe("BR");
    expect(paisPeloIdioma("en-US")).toBe("US");
    expect(paisPeloIdioma("fr-CA")).toBe("CA");
    expect(paisPeloIdioma(["es-419", "es-AR"])).toBe("AR");
    expect(paisPeloIdioma("")).toBeNull();
    expect(paisPeloIdioma("!!")).toBeNull();
    expect(paisPeloIdioma(undefined)).toBeNull();
  });

  it("monta a bandeira em emoji", () => {
    expect(bandeiraDoPais("BR")).toBe("🇧🇷");
    expect(bandeiraDoPais("XX")).toBe("");
  });
});
