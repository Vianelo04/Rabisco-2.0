import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { criarCenario } from "./ajudantes.js";

describe("ranking", () => {
  let cenario;
  let jogadores;

  beforeEach(async () => {
    cenario = await criarCenario();
    jogadores = {
      ana: await cenario.criarJogador("Ana", "BR"),
      bia: await cenario.criarJogador("Bia", "PT"),
      caio: await cenario.criarJogador("Caio", "BR"),
      davi: await cenario.criarJogador("Davi", "AR"),
    };
    await cenario.jogar(jogadores.ana, { tempoMs: 50_000 });
    await cenario.jogar(jogadores.bia, { tempoMs: 40_000 });
    await cenario.jogar(jogadores.caio, { tempoMs: 45_000 });
    await cenario.jogar(jogadores.davi, { tempoMs: 60_000 });
    await cenario.jogar(jogadores.ana, { tempoMs: 44_000 });
    await cenario.jogar(jogadores.davi, { dificuldade: "dificil", tempoMs: 30_000 });
  });

  afterEach(() => cenario.fechar());

  const buscar = (consulta) => cenario.requisitar({ url: `/ranking?${new URLSearchParams(consulta)}` });

  it("lista o ranking mundial com o melhor tempo de cada jogador", async () => {
    const resposta = await buscar({ faseId: "portugues", dificuldade: "medio" });
    expect(resposta.statusCode).toBe(200);
    const { itens, total } = resposta.json();
    expect(total).toBe(4);
    expect(itens.map((i) => [i.posicao, i.apelido, i.pais, i.tempoMs])).toEqual([
      [1, "Bia", "PT", 40_000],
      [2, "Ana", "BR", 44_000],
      [3, "Caio", "BR", 45_000],
      [4, "Davi", "AR", 60_000],
    ]);
    expect(itens[1]).toEqual({
      posicao: 2,
      jogadorId: jogadores.ana.id,
      apelido: "Ana",
      pais: "BR",
      tempoMs: 44_000,
      data: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T/),
    });
  });

  it("filtra o ranking nacional pelo país", async () => {
    const resposta = await buscar({ faseId: "portugues", dificuldade: "medio", escopo: "nacional", pais: "br" });
    expect(resposta.json()).toEqual({
      itens: [expect.objectContaining({ posicao: 1, apelido: "Ana" }), expect.objectContaining({ posicao: 2, apelido: "Caio" })],
      total: 2,
    });
  });

  it("ignora o país no ranking mundial", async () => {
    const resposta = await buscar({ faseId: "portugues", dificuldade: "medio", escopo: "mundial", pais: "BR" });
    expect(resposta.json().total).toBe(4);
  });

  it("separa por dificuldade e devolve lista vazia quando ninguém jogou", async () => {
    expect((await buscar({ faseId: "portugues", dificuldade: "dificil" })).json()).toMatchObject({
      total: 1,
      itens: [{ apelido: "Davi" }],
    });
    expect((await buscar({ faseId: "desenhos", dificuldade: "medio" })).json()).toEqual({ itens: [], total: 0 });
  });

  it("respeita o limite e mantém o total", async () => {
    const resposta = await buscar({ faseId: "portugues", dificuldade: "medio", limite: "2" });
    expect(resposta.json().itens).toHaveLength(2);
    expect(resposta.json().total).toBe(4);
  });

  it("desempata pela data mais antiga", async () => {
    const eva = await cenario.criarJogador("Eva", "BR");
    await cenario.jogar(eva, { tempoMs: 40_000 });
    const { itens } = (await buscar({ faseId: "portugues", dificuldade: "medio" })).json();
    expect(itens.slice(0, 2).map((i) => i.apelido)).toEqual(["Bia", "Eva"]);
  });

  it.each([
    [{ dificuldade: "medio" }, 400, "requisicao_invalida"],
    [{ faseId: "recreio", dificuldade: "medio" }, 400, "fase_desconhecida"],
    [{ faseId: "portugues", dificuldade: "x" }, 400, "dificuldade_invalida"],
    [{ faseId: "portugues", dificuldade: "medio", escopo: "galactico" }, 400, "escopo_invalido"],
    [{ faseId: "portugues", dificuldade: "medio", escopo: "nacional" }, 400, "pais_obrigatorio"],
    [{ faseId: "portugues", dificuldade: "medio", escopo: "nacional", pais: "XX" }, 400, "pais_invalido"],
    [{ faseId: "portugues", dificuldade: "medio", limite: "51" }, 400, "limite_invalido"],
    [{ faseId: "portugues", dificuldade: "medio", limite: "0" }, 400, "limite_invalido"],
    [{ faseId: "portugues", dificuldade: "medio", limite: "dez" }, 400, "limite_invalido"],
    [{ faseId: "portugues", dificuldade: "medio", ordem: "desc" }, 400, "requisicao_invalida"],
  ])("valida a consulta %j", async (consulta, status, codigo) => {
    const resposta = await buscar(consulta);
    expect(resposta.statusCode).toBe(status);
    expect(resposta.json().erro).toBe(codigo);
  });

  it("lista os recordes do jogador com posições mundial e nacional", async () => {
    await cenario.jogar(jogadores.caio, { faseId: "ciencias", dificuldade: "facil", tempoMs: 70_000 });
    const resposta = await cenario.requisitar({ url: "/jogadores/eu/recordes", token: jogadores.caio.token });
    expect(resposta.statusCode).toBe(200);
    expect(resposta.json().itens).toEqual([
      { faseId: "portugues", dificuldade: "medio", tempoMs: 45_000, data: expect.any(String), posicaoMundial: 3, posicaoNacional: 2 },
      { faseId: "ciencias", dificuldade: "facil", tempoMs: 70_000, data: expect.any(String), posicaoMundial: 1, posicaoNacional: 1 },
    ]);
  });

  it("devolve lista vazia para quem ainda não tem recorde", async () => {
    const novo = await cenario.criarJogador("Novo", "BR");
    const resposta = await cenario.requisitar({ url: "/jogadores/eu/recordes", token: novo.token });
    expect(resposta.json()).toEqual({ itens: [] });
  });

  it("muda o ranking nacional quando o jogador troca de país", async () => {
    await cenario.requisitar({ metodo: "PATCH", url: "/jogadores/eu", token: jogadores.bia.token, corpo: { pais: "BR" } });
    const resposta = await buscar({ faseId: "portugues", dificuldade: "medio", escopo: "nacional", pais: "BR" });
    expect(resposta.json().itens.map((i) => i.apelido)).toEqual(["Bia", "Ana", "Caio"]);
  });

  it("informa a posição nacional na conclusão", async () => {
    const eva = await cenario.criarJogador("Eva", "AR");
    const resposta = await cenario.jogar(eva, { tempoMs: 41_000 });
    expect(resposta.json()).toMatchObject({ posicaoMundial: 2, posicaoNacional: 1 });
  });
});
