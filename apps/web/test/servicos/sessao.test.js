import { describe, expect, it } from "vitest";
import { CHAVE_DA_SESSAO, criarSessao } from "../../src/servicos/sessao.js";
import { criarArmazenamentoFalso } from "./fetchFalso.js";

const JOGADOR = { id: "id-1", apelido: "Ana", pais: "BR", token: "t".repeat(43) };

describe("sessão do jogador", () => {
  it("guarda token e perfil na chave rabisco-jogador-v1", () => {
    const armazenamento = criarArmazenamentoFalso();
    const sessao = criarSessao({ armazenamento });
    expect(sessao.jogador()).toBeNull();
    expect(sessao.token()).toBeNull();
    expect(sessao.salvar({ ...JOGADOR, extra: "x" })).toBe(true);
    expect(JSON.parse(armazenamento.dados.get(CHAVE_DA_SESSAO))).toEqual(JOGADOR);
    expect(sessao.jogador()).toEqual({ id: "id-1", apelido: "Ana", pais: "BR" });
    expect(sessao.token()).toBe(JOGADOR.token);
  });

  it("atualiza o perfil mantendo o token", () => {
    const sessao = criarSessao({ armazenamento: criarArmazenamentoFalso() });
    expect(sessao.atualizarPerfil({ apelido: "Bia", pais: "PT" })).toBe(false);
    sessao.salvar(JOGADOR);
    sessao.atualizarPerfil({ apelido: "Bia", pais: "PT" });
    expect(sessao.jogador()).toEqual({ id: "id-1", apelido: "Bia", pais: "PT" });
    expect(sessao.token()).toBe(JOGADOR.token);
  });

  it("limpa a sessão", () => {
    const armazenamento = criarArmazenamentoFalso();
    const sessao = criarSessao({ armazenamento });
    sessao.salvar(JOGADOR);
    sessao.limpar();
    expect(armazenamento.dados.has(CHAVE_DA_SESSAO)).toBe(false);
    expect(sessao.jogador()).toBeNull();
  });

  it("ignora dados corrompidos ou incompletos", () => {
    expect(criarSessao({ armazenamento: criarArmazenamentoFalso({ [CHAVE_DA_SESSAO]: "{quebrado" }) }).jogador()).toBeNull();
    expect(criarSessao({ armazenamento: criarArmazenamentoFalso({ [CHAVE_DA_SESSAO]: '{"id":"x"}' }) }).token()).toBeNull();
  });

  it("não quebra quando o armazenamento falha ou não existe", () => {
    const quebrado = {
      getItem: () => {
        throw new Error("bloqueado");
      },
      setItem: () => {
        throw new Error("cheio");
      },
      removeItem: () => {
        throw new Error("bloqueado");
      },
    };
    const sessao = criarSessao({ armazenamento: quebrado });
    expect(sessao.jogador()).toBeNull();
    expect(sessao.salvar(JOGADOR)).toBe(false);
    expect(() => sessao.limpar()).not.toThrow();
    expect(criarSessao({ armazenamento: null }).jogador()).toBeNull();
  });
});
