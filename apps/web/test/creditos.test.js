import { describe, expect, it } from "vitest";
import { AUTOR, EQUIPE_DA_VERSAO_1, SECOES_DOS_CREDITOS } from "../src/interface/creditos.js";

const textoCompleto = SECOES_DOS_CREDITOS.flatMap((s) => [s.titulo, ...(s.paragrafos ?? []), ...(s.itens ?? [])]).join(" ");

describe("créditos", () => {
  it("dá o crédito ao criador do Rabisco 2.0", () => {
    expect(AUTOR.nome).toBe("João Pedro Vianelo Saçço");
    expect(AUTOR.github).toBe("Vianelo04");
    expect(AUTOR.papel).toContain("direção do Rabisco 2.0");
  });

  it("conta que o jogo começou como trabalho da faculdade e lista o grupo da versão 1.0", () => {
    expect(textoCompleto).toContain("trabalho da faculdade");
    expect(textoCompleto).toContain("novembro de 2026");
    expect(textoCompleto).toContain("24 e 25 de novembro de 2026");
    expect(EQUIPE_DA_VERSAO_1.map((m) => m.nome)).toEqual([
      "João Pedro Vianelo Saçço",
      "João Pedro Maniezzi",
      "Lucas Haddad",
      "Arthur Falcetti",
    ]);
  });

  it("explica a ideia, a continuação e as ferramentas", () => {
    expect(textoCompleto).toContain("Borracha");
    expect(textoCompleto).toContain("ranking online mundial e nacional");
    for (const ferramenta of ["BabylonJS 9", "Havok", "Babylon GUI", "Web Audio", "Vite", "Fastify", "SQLite"]) {
      expect(textoCompleto).toContain(ferramenta);
    }
  });
});
