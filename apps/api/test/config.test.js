import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { ErroDeConfiguracao, carregarArquivoDeAmbiente, lerAmbiente } from "../src/config/ambiente.js";

const SEGREDO = "x".repeat(40);

function problemasDe(env) {
  try {
    lerAmbiente(env);
  } catch (erro) {
    expect(erro).toBeInstanceOf(ErroDeConfiguracao);
    return erro.problemas;
  }
  throw new Error("esperava erro de configuração");
}

describe("lerAmbiente", () => {
  it("usa padrões de desenvolvimento", () => {
    const config = lerAmbiente({});
    expect(config).toMatchObject({
      ambiente: "development",
      producao: false,
      porta: 3000,
      host: "127.0.0.1",
      caminhoBanco: "./dados/rabisco.sqlite",
      origensPermitidas: ["http://localhost:5173"],
      nivelLog: "info",
      confiarProxy: false,
      limites: { requisicoesPorMinuto: 120, novosJogadoresPorHora: 10, corpoBytes: 1024 },
      partidas: { toleranciaMs: 2000, expiracaoMs: 3 * 60 * 60 * 1000 },
    });
    expect(Object.isFrozen(config)).toBe(true);
  });

  it("gera um segredo temporário fora de produção quando falta SEGREDO_TOKEN", () => {
    const a = lerAmbiente({});
    const b = lerAmbiente({});
    expect(a.segredoTokenTemporario).toBe(true);
    expect(a.segredoToken.length).toBeGreaterThanOrEqual(32);
    expect(a.segredoToken).not.toBe(b.segredoToken);
    expect(lerAmbiente({ SEGREDO_TOKEN: SEGREDO }).segredoTokenTemporario).toBe(false);
  });

  it("lê os valores informados", () => {
    const config = lerAmbiente({
      PORTA: "8080",
      HOST: "0.0.0.0",
      CAMINHO_BANCO: ":memory:",
      ORIGENS_PERMITIDAS: "https://rabisco.exemplo.com, http://localhost:5173/ ,https://rabisco.exemplo.com",
      SEGREDO_TOKEN: SEGREDO,
      NIVEL_LOG: "warn",
      CONFIAR_PROXY: "1",
      LIMITE_REQUISICOES_POR_MINUTO: "60",
      LIMITE_NOVOS_JOGADORES_POR_HORA: "3",
      TOLERANCIA_TEMPO_MS: "500",
      EXPIRACAO_PARTIDA_MINUTOS: "30",
    });
    expect(config).toMatchObject({
      porta: 8080,
      host: "0.0.0.0",
      caminhoBanco: ":memory:",
      origensPermitidas: ["https://rabisco.exemplo.com", "http://localhost:5173"],
      segredoToken: SEGREDO,
      nivelLog: "warn",
      confiarProxy: 1,
      limites: { requisicoesPorMinuto: 60, novosJogadoresPorHora: 3 },
      partidas: { toleranciaMs: 500, expiracaoMs: 30 * 60 * 1000 },
    });
  });

  it("exige segredo, origens e banco em produção", () => {
    const problemas = problemasDe({ NODE_ENV: "production" });
    expect(problemas.join(" ")).toMatch(/SEGREDO_TOKEN/);
    expect(problemas.join(" ")).toMatch(/ORIGENS_PERMITIDAS/);
    expect(problemas.join(" ")).toMatch(/CAMINHO_BANCO/);
    const config = lerAmbiente({
      NODE_ENV: "production",
      SEGREDO_TOKEN: SEGREDO,
      ORIGENS_PERMITIDAS: "https://rabisco.exemplo.com",
      CAMINHO_BANCO: "/dados/rabisco.sqlite",
    });
    expect(config.producao).toBe(true);
  });

  it("recusa segredo curto", () => {
    expect(problemasDe({ SEGREDO_TOKEN: "curto" }).join(" ")).toMatch(/32 caracteres/);
  });

  it("recusa valores inválidos", () => {
    const problemas = problemasDe({
      NODE_ENV: "homologacao",
      PORTA: "porta",
      ORIGENS_PERMITIDAS: "*,ftp://x.com,https://x.com/caminho",
      NIVEL_LOG: "barulhento",
      CONFIAR_PROXY: "talvez",
      TOLERANCIA_TEMPO_MS: "-1",
    });
    expect(problemas).toHaveLength(9);
  });
});

describe("carregarArquivoDeAmbiente", () => {
  it("carrega o .env quando ele existe sem sobrescrever o ambiente", () => {
    const pasta = mkdtempSync(join(tmpdir(), "rabisco-env-"));
    const arquivo = join(pasta, ".env");
    writeFileSync(arquivo, "RABISCO_TESTE_NOVA=do-arquivo\nRABISCO_TESTE_EXISTENTE=do-arquivo\n");
    process.env.RABISCO_TESTE_EXISTENTE = "do-ambiente";
    try {
      expect(carregarArquivoDeAmbiente(arquivo)).toBe(true);
      expect(process.env.RABISCO_TESTE_NOVA).toBe("do-arquivo");
      expect(process.env.RABISCO_TESTE_EXISTENTE).toBe("do-ambiente");
      expect(carregarArquivoDeAmbiente(join(pasta, "nao-existe.env"))).toBe(false);
    } finally {
      delete process.env.RABISCO_TESTE_NOVA;
      delete process.env.RABISCO_TESTE_EXISTENTE;
      rmSync(pasta, { recursive: true, force: true });
    }
  });
});
