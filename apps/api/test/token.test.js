import { describe, expect, it } from "vitest";
import { gerarToken, hashDoToken, tokenDoCabecalho } from "../src/seguranca/token.js";

describe("token", () => {
  it("gera 32 bytes aleatórios em base64url", () => {
    const token = gerarToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(Buffer.from(token, "base64url")).toHaveLength(32);
    expect(gerarToken()).not.toBe(token);
  });

  it("guarda só o HMAC-SHA256 do token", () => {
    const token = gerarToken();
    const hash = hashDoToken(token, "segredo-a".repeat(4));
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).toBe(hashDoToken(token, "segredo-a".repeat(4)));
    expect(hash).not.toBe(hashDoToken(token, "segredo-b".repeat(4)));
  });

  it("lê o token do cabeçalho Authorization", () => {
    const token = gerarToken();
    expect(tokenDoCabecalho(`Bearer ${token}`)).toBe(token);
    expect(tokenDoCabecalho(`bearer   ${token}`)).toBe(token);
    expect(tokenDoCabecalho(token)).toBeNull();
    expect(tokenDoCabecalho(`Basic ${token}`)).toBeNull();
    expect(tokenDoCabecalho(`Bearer ${token} extra`)).toBeNull();
    expect(tokenDoCabecalho("Bearer curto")).toBeNull();
    expect(tokenDoCabecalho(undefined)).toBeNull();
  });
});
