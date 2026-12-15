import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { PARTIDAS_ABERTAS_POR_JOGADOR } from "../src/servicos/partidas.js";
import { criarCenario, INICIO } from "./ajudantes.js";

describe("partidas", () => {
  let cenario;
  let ana;

  beforeEach(async () => {
    cenario = await criarCenario();
    ana = await cenario.criarJogador("Ana", "BR");
  });

  afterEach(() => cenario.fechar());

  it("inicia uma partida com a hora do servidor", async () => {
    const resposta = await cenario.requisitar({
      metodo: "POST",
      url: "/partidas",
      token: ana.token,
      corpo: { faseId: "matematica", dificuldade: "dificil" },
    });
    expect(resposta.statusCode).toBe(201);
    expect(resposta.json()).toEqual({ partidaId: expect.stringMatching(/^[0-9a-f-]{36}$/), iniciadaEm: new Date(INICIO).toISOString() });
  });

  it.each([
    [{ faseId: "recreio", dificuldade: "medio" }, "fase_desconhecida"],
    [{ faseId: "portugues", dificuldade: "insano" }, "dificuldade_invalida"],
  ])("recusa %j", async (corpo, codigo) => {
    const resposta = await cenario.requisitar({ metodo: "POST", url: "/partidas", token: ana.token, corpo });
    expect(resposta.statusCode).toBe(400);
    expect(resposta.json().erro).toBe(codigo);
  });

  it("conclui a partida, grava o recorde e informa as posições", async () => {
    const resposta = await cenario.jogar(ana, { tempoMs: 42_000 });
    expect(resposta.statusCode).toBe(200);
    expect(resposta.json()).toEqual({
      tempoMs: 42_000,
      novoRecordePessoal: true,
      melhorTempoMs: 42_000,
      recordeAnteriorMs: null,
      posicaoMundial: 1,
      posicaoNacional: 1,
    });
  });

  it("só troca o recorde pessoal quando o tempo melhora", async () => {
    await cenario.jogar(ana, { tempoMs: 40_000 });
    const pior = await cenario.jogar(ana, { tempoMs: 45_000 });
    expect(pior.json()).toMatchObject({ tempoMs: 45_000, novoRecordePessoal: false, melhorTempoMs: 40_000, recordeAnteriorMs: 40_000 });
    const igual = await cenario.jogar(ana, { tempoMs: 40_000 });
    expect(igual.json()).toMatchObject({ novoRecordePessoal: false, melhorTempoMs: 40_000 });
    const melhor = await cenario.jogar(ana, { tempoMs: 35_000 });
    expect(melhor.json()).toMatchObject({ tempoMs: 35_000, novoRecordePessoal: true, melhorTempoMs: 35_000, recordeAnteriorMs: 40_000 });
  });

  it("separa recordes por dificuldade", async () => {
    await cenario.jogar(ana, { dificuldade: "facil", tempoMs: 30_000 });
    const medio = await cenario.jogar(ana, { dificuldade: "medio", tempoMs: 50_000 });
    expect(medio.json()).toMatchObject({ novoRecordePessoal: true, recordeAnteriorMs: null });
  });

  it("recusa tempo abaixo do mínimo da fase", async () => {
    const partidaId = await cenario.iniciarPartida(ana, "portugues");
    cenario.avancar(60_000);
    const resposta = await cenario.concluirPartida(ana, partidaId, 7_999);
    expect(resposta.statusCode).toBe(422);
    expect(resposta.json().erro).toBe("tempo_abaixo_do_minimo");
  });

  it("recusa tempo maior que o decorrido no servidor mais a tolerância", async () => {
    const partidaId = await cenario.iniciarPartida(ana);
    cenario.avancar(20_000);
    const demais = await cenario.concluirPartida(ana, partidaId, 22_001);
    expect(demais.statusCode).toBe(422);
    expect(demais.json().erro).toBe("tempo_acima_do_decorrido");
    const noLimite = await cenario.concluirPartida(ana, partidaId, 22_000);
    expect(noLimite.statusCode).toBe(200);
  });

  it("não deixa concluir a mesma partida duas vezes", async () => {
    const partidaId = await cenario.iniciarPartida(ana);
    cenario.avancar(30_000);
    expect((await cenario.concluirPartida(ana, partidaId, 30_000)).statusCode).toBe(200);
    const segunda = await cenario.concluirPartida(ana, partidaId, 25_000);
    expect(segunda.statusCode).toBe(409);
    expect(segunda.json().erro).toBe("partida_ja_concluida");
    const recordes = await cenario.requisitar({ url: "/jogadores/eu/recordes", token: ana.token });
    expect(recordes.json().itens[0].tempoMs).toBe(30_000);
  });

  it("recusa partida expirada", async () => {
    const partidaId = await cenario.iniciarPartida(ana);
    cenario.avancar(cenario.config.partidas.expiracaoMs + 1);
    const resposta = await cenario.concluirPartida(ana, partidaId, 60_000);
    expect(resposta.statusCode).toBe(410);
    expect(resposta.json().erro).toBe("partida_expirada");
  });

  it("não deixa concluir a partida de outro jogador", async () => {
    const bia = await cenario.criarJogador("Bia", "BR");
    const partidaId = await cenario.iniciarPartida(ana);
    cenario.avancar(30_000);
    const resposta = await cenario.concluirPartida(bia, partidaId, 30_000);
    expect(resposta.statusCode).toBe(404);
    expect(resposta.json().erro).toBe("partida_nao_encontrada");
  });

  it("responde 404 para partida inexistente e 400 para id mal formado", async () => {
    const inexistente = await cenario.concluirPartida(ana, "00000000-0000-4000-8000-000000000000", 30_000);
    expect(inexistente.statusCode).toBe(404);
    const malFormado = await cenario.concluirPartida(ana, "1%20OR%201%3D1", 30_000);
    expect(malFormado.statusCode).toBe(400);
  });

  it.each([[0], [-5], [1.5], ["trinta"], ["30000"], [null]])("recusa tempoMs %j", async (tempoMs) => {
    const partidaId = await cenario.iniciarPartida(ana);
    cenario.avancar(30_000);
    const resposta = await cenario.concluirPartida(ana, partidaId, tempoMs);
    expect([400, 422]).toContain(resposta.statusCode);
    expect(["requisicao_invalida", "tempo_invalido"]).toContain(resposta.json().erro);
  });

  it("recusa campos extras na conclusão", async () => {
    const partidaId = await cenario.iniciarPartida(ana);
    cenario.avancar(30_000);
    const resposta = await cenario.requisitar({
      metodo: "POST",
      url: `/partidas/${partidaId}/conclusao`,
      token: ana.token,
      corpo: { tempoMs: 30_000, faseId: "desenhos" },
    });
    expect(resposta.statusCode).toBe(400);
  });

  it("limita as partidas abertas de cada jogador e apaga as expiradas", async () => {
    const contarAbertas = () => cenario.banco.prepare("SELECT COUNT(*) AS n FROM partidas WHERE concluida_em IS NULL").get().n;
    const primeira = await cenario.iniciarPartida(ana);
    for (let i = 0; i < PARTIDAS_ABERTAS_POR_JOGADOR + 5; i++) {
      cenario.avancar(10);
      await cenario.iniciarPartida(ana);
    }
    expect(contarAbertas()).toBe(PARTIDAS_ABERTAS_POR_JOGADOR);
    cenario.avancar(60_000);
    expect((await cenario.concluirPartida(ana, primeira, 30_000)).statusCode).toBe(404);

    cenario.avancar(cenario.config.partidas.expiracaoMs + 1);
    await cenario.iniciarPartida(ana);
    expect(contarAbertas()).toBe(1);
  });
});
