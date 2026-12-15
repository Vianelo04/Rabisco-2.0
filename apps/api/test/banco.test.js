import { describe, expect, it } from "vitest";
import { abrirBanco } from "../src/banco/conexao.js";
import { MIGRACOES, migrar, versaoDoBanco } from "../src/banco/migracoes.js";

describe("banco", () => {
  it("cria as tabelas e marca a versão", () => {
    const banco = abrirBanco();
    const tabelas = banco
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
      .all()
      .map((t) => t.name);
    expect(tabelas).toEqual(["jogadores", "partidas", "recordes"]);
    expect(versaoDoBanco(banco)).toBe(MIGRACOES.length);
    expect(banco.pragma("foreign_keys", { simple: true })).toBe(1);
    banco.close();
  });

  it("não reaplica migrações", () => {
    const banco = abrirBanco();
    expect(migrar(banco)).toBe(MIGRACOES.length);
    banco.close();
  });

  it("recusa banco mais novo que a API", () => {
    const banco = abrirBanco();
    banco.pragma(`user_version = ${MIGRACOES.length + 1}`);
    expect(() => migrar(banco)).toThrow(/mais nova/);
    banco.close();
  });
});
