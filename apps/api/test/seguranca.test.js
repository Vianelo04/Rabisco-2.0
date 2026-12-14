import { Writable } from "node:stream";
import { afterEach, describe, expect, it } from "vitest";
import { opcoesDeLog } from "../src/app.js";
import { lerAmbiente } from "../src/config/ambiente.js";
import { AMBIENTE_DE_TESTE, criarCenario } from "./ajudantes.js";

describe("segurança", () => {
  let cenario;

  afterEach(() => cenario?.fechar());

  it("responde a saúde com a versão", async () => {
    cenario = await criarCenario();
    const resposta = await cenario.requisitar({ url: "/saude" });
    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()).toEqual({ ok: true, versao: expect.stringMatching(/^\d+\.\d+\.\d+/) });
  });

  it("libera CORS só para as origens configuradas", async () => {
    cenario = await criarCenario({ ambiente: { ORIGENS_PERMITIDAS: "https://rabisco.exemplo.com" } });
    const preflight = (origin) =>
      cenario.requisitar({
        metodo: "OPTIONS",
        url: "/jogadores/eu",
        cabecalhos: { origin, "access-control-request-method": "PATCH", "access-control-request-headers": "authorization,content-type" },
      });
    const permitida = await preflight("https://rabisco.exemplo.com");
    expect(permitida.headers["access-control-allow-origin"]).toBe("https://rabisco.exemplo.com");
    expect(permitida.headers["access-control-allow-methods"]).toContain("PATCH");
    expect(permitida.headers["access-control-allow-headers"]).toContain("Authorization");

    const bloqueada = await preflight("https://malicioso.exemplo.com");
    expect(bloqueada.headers["access-control-allow-origin"]).toBeUndefined();

    const simples = await cenario.requisitar({ url: "/saude", cabecalhos: { origin: "https://malicioso.exemplo.com" } });
    expect(simples.headers["access-control-allow-origin"]).toBeUndefined();
  });

  it("envia cabeçalhos de segurança e não guarda respostas em cache", async () => {
    cenario = await criarCenario();
    const resposta = await cenario.requisitar({ url: "/saude" });
    expect(resposta.headers["x-content-type-options"]).toBe("nosniff");
    expect(resposta.headers["x-frame-options"]).toBe("SAMEORIGIN");
    expect(resposta.headers["cache-control"]).toBe("no-store");
    expect(resposta.headers["x-powered-by"]).toBeUndefined();
  });

  it("limita as requisições por minuto", async () => {
    cenario = await criarCenario({ ambiente: { LIMITE_REQUISICOES_POR_MINUTO: "3" } });
    for (let i = 0; i < 3; i++) expect((await cenario.requisitar({ url: "/saude" })).statusCode).toBe(200);
    const bloqueada = await cenario.requisitar({ url: "/saude" });
    expect(bloqueada.statusCode).toBe(429);
    expect(bloqueada.json()).toEqual({ erro: "muitas_requisicoes", mensagem: expect.any(String) });
    expect(bloqueada.headers["retry-after"]).toBeDefined();
  });

  it("tem limite mais rígido para criar jogador", async () => {
    cenario = await criarCenario({ ambiente: { LIMITE_NOVOS_JOGADORES_POR_HORA: "2" } });
    await cenario.criarJogador("Ana");
    await cenario.criarJogador("Bia");
    const terceiro = await cenario.requisitar({ metodo: "POST", url: "/jogadores", corpo: { apelido: "Caio", pais: "BR" } });
    expect(terceiro.statusCode).toBe(429);
    expect((await cenario.requisitar({ url: "/saude" })).statusCode).toBe(200);
  });

  it("recusa corpo grande demais, JSON inválido e outros tipos de conteúdo", async () => {
    cenario = await criarCenario();
    const grande = await cenario.requisitar({ metodo: "POST", url: "/jogadores", corpo: { apelido: "a".repeat(5000), pais: "BR" } });
    expect(grande.statusCode).toBe(413);
    expect(grande.json().erro).toBe("corpo_muito_grande");

    const quebrado = await cenario.requisitar({
      metodo: "POST",
      url: "/jogadores",
      corpo: '{"apelido":',
      cabecalhos: { "content-type": "application/json" },
    });
    expect(quebrado.statusCode).toBe(400);
    expect(quebrado.json().erro).toBe("json_invalido");

    const texto = await cenario.requisitar({
      metodo: "POST",
      url: "/jogadores",
      corpo: "apelido=Ana",
      cabecalhos: { "content-type": "text/plain" },
    });
    expect(texto.statusCode).toBe(415);
    expect(texto.json().erro).toBe("tipo_de_conteudo_invalido");
  });

  it("responde 404 padronizado para caminhos desconhecidos", async () => {
    cenario = await criarCenario();
    const resposta = await cenario.requisitar({ url: "/admin" });
    expect(resposta.statusCode).toBe(404);
    expect(resposta.json()).toEqual({ erro: "rota_nao_encontrada", mensagem: expect.any(String) });
  });

  it("esconde detalhes de erros internos", async () => {
    cenario = await criarCenario({
      antesDePronto: (app) =>
        app.get("/api/v1/explodir", async () => {
          throw new Error("SQLITE_CORRUPT: /segredo/caminho.sqlite");
        }),
    });
    const resposta = await cenario.requisitar({ url: "/explodir" });
    expect(resposta.statusCode).toBe(500);
    expect(resposta.json()).toEqual({ erro: "erro_interno", mensagem: expect.any(String) });
    expect(resposta.body).not.toContain("SQLITE");
  });

  it("não registra o cabeçalho Authorization nos logs", async () => {
    const linhas = [];
    const stream = new Writable({
      write(pedaco, _codificacao, pronto) {
        linhas.push(pedaco.toString());
        pronto();
      },
    });
    const config = lerAmbiente({ ...AMBIENTE_DE_TESTE, NIVEL_LOG: "trace" });
    cenario = await criarCenario({ logger: { ...opcoesDeLog(config), stream } });
    const { token } = await cenario.criarJogador();
    await cenario.requisitar({ url: "/jogadores/eu", token });
    await cenario.requisitar({ url: "/jogadores/eu", token: "x".repeat(43) });
    const log = linhas.join("");
    expect(log).toContain("/api/v1/jogadores/eu");
    expect(log).not.toContain(token);
    expect(log.toLowerCase()).not.toContain("bearer");
    expect(log.toLowerCase()).not.toContain("authorization");
  });
});
