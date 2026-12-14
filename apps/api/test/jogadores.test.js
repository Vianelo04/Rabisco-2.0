import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { criarCenario, INICIO } from "./ajudantes.js";

describe("jogadores", () => {
  let cenario;

  beforeEach(async () => {
    cenario = await criarCenario();
  });

  afterEach(() => cenario.fechar());

  it("cria jogador com apelido normalizado e devolve o token uma única vez", async () => {
    const resposta = await cenario.requisitar({ metodo: "POST", url: "/jogadores", corpo: { apelido: "  João   Silva ", pais: "br" } });
    expect(resposta.statusCode).toBe(201);
    const corpo = resposta.json();
    expect(corpo).toEqual({
      id: expect.any(String),
      apelido: "João Silva",
      pais: "BR",
      token: expect.stringMatching(/^[A-Za-z0-9_-]{43}$/),
    });

    const perfil = await cenario.requisitar({ url: "/jogadores/eu", token: corpo.token });
    expect(perfil.statusCode).toBe(200);
    expect(perfil.json()).toEqual({
      id: corpo.id,
      apelido: "João Silva",
      pais: "BR",
      criadoEm: new Date(INICIO).toISOString(),
      atualizadoEm: new Date(INICIO).toISOString(),
    });
    expect(perfil.json()).not.toHaveProperty("token");
  });

  it("guarda só o hash do token no banco", async () => {
    const { token } = await cenario.criarJogador();
    const linha = cenario.banco.prepare("SELECT * FROM jogadores").get();
    expect(linha.hash_token).toMatch(/^[0-9a-f]{64}$/);
    expect(JSON.stringify(linha)).not.toContain(token);
  });

  it.each([
    [{ apelido: "ab", pais: "BR" }, "apelido_curto"],
    [{ apelido: "abcdefghijklmnopq", pais: "BR" }, "apelido_longo"],
    [{ apelido: "<script>", pais: "BR" }, "apelido_caracteres_invalidos"],
    [{ apelido: "   ", pais: "BR" }, "apelido_obrigatorio"],
    [{ apelido: "Ana", pais: "XX" }, "pais_invalido"],
    [{ apelido: "Ana", pais: "B1" }, "pais_invalido"],
  ])("recusa %j com %s", async (corpo, codigo) => {
    const resposta = await cenario.requisitar({ metodo: "POST", url: "/jogadores", corpo });
    expect(resposta.statusCode).toBe(400);
    expect(resposta.json()).toEqual({ erro: codigo, mensagem: expect.any(String) });
  });

  it.each([
    [{ apelido: "Ana" }],
    [{ apelido: "Ana", pais: "BR", admin: true }],
    [{ apelido: 123, pais: "BR" }],
    [{ apelido: "Ana", pais: "BRA" }],
    [{ apelido: "A".repeat(65), pais: "BR" }],
  ])("recusa corpo fora do esquema %j", async (corpo) => {
    const resposta = await cenario.requisitar({ metodo: "POST", url: "/jogadores", corpo });
    expect(resposta.statusCode).toBe(400);
    expect(resposta.json().erro).toBe("requisicao_invalida");
  });

  it("atualiza apelido e país", async () => {
    const jogador = await cenario.criarJogador("Ana", "BR");
    cenario.avancar(1000);
    const resposta = await cenario.requisitar({
      metodo: "PATCH",
      url: "/jogadores/eu",
      token: jogador.token,
      corpo: { apelido: "Ana Clara", pais: "pt" },
    });
    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()).toMatchObject({
      id: jogador.id,
      apelido: "Ana Clara",
      pais: "PT",
      atualizadoEm: new Date(INICIO + 1000).toISOString(),
    });

    const soPais = await cenario.requisitar({ metodo: "PATCH", url: "/jogadores/eu", token: jogador.token, corpo: { pais: "AR" } });
    expect(soPais.json()).toMatchObject({ apelido: "Ana Clara", pais: "AR" });
  });

  it("valida a atualização", async () => {
    const jogador = await cenario.criarJogador();
    const vazio = await cenario.requisitar({ metodo: "PATCH", url: "/jogadores/eu", token: jogador.token, corpo: {} });
    expect(vazio.statusCode).toBe(400);
    const curto = await cenario.requisitar({ metodo: "PATCH", url: "/jogadores/eu", token: jogador.token, corpo: { apelido: "x" } });
    expect(curto.json().erro).toBe("apelido_curto");
    const extra = await cenario.requisitar({ metodo: "PATCH", url: "/jogadores/eu", token: jogador.token, corpo: { id: "outro" } });
    expect(extra.statusCode).toBe(400);
  });
});

describe("autenticação", () => {
  let cenario;

  beforeEach(async () => {
    cenario = await criarCenario();
  });

  afterEach(() => cenario.fechar());

  it.each([
    ["sem cabeçalho", {}],
    ["com esquema errado", { authorization: "Basic abc" }],
    ["com token mal formado", { authorization: "Bearer abc" }],
    ["com token desconhecido", { authorization: `Bearer ${"a".repeat(43)}` }],
  ])("recusa requisição %s", async (_nome, cabecalhos) => {
    for (const [metodo, url, corpo] of [
      ["GET", "/jogadores/eu"],
      ["PATCH", "/jogadores/eu", { pais: "BR" }],
      ["GET", "/jogadores/eu/recordes"],
      ["POST", "/partidas", { faseId: "portugues", dificuldade: "medio" }],
      ["POST", "/partidas/00000000-0000-4000-8000-000000000000/conclusao", { tempoMs: 10000 }],
    ]) {
      const resposta = await cenario.requisitar({ metodo, url, corpo, cabecalhos });
      expect(resposta.statusCode).toBe(401);
      expect(resposta.headers["www-authenticate"]).toMatch(/^Bearer/);
      expect(resposta.json()).toEqual({ erro: "nao_autenticado", mensagem: expect.any(String) });
    }
  });

  it("não aceita token de outro segredo", async () => {
    const jogador = await cenario.criarJogador();
    const outro = await criarCenario({ ambiente: { SEGREDO_TOKEN: "outro-segredo-com-mais-de-trinta-e-dois-caracteres" } });
    outro.banco.exec("DELETE FROM jogadores");
    const resposta = await outro.requisitar({ url: "/jogadores/eu", token: jogador.token });
    expect(resposta.statusCode).toBe(401);
    await outro.fechar();
  });
});
