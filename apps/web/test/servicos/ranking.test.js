import { describe, expect, it } from "vitest";
import { criarClienteDaApi } from "../../src/servicos/api.js";
import { criarServicoDeRanking } from "../../src/servicos/ranking.js";
import { CHAVE_DA_SESSAO, criarSessao } from "../../src/servicos/sessao.js";
import { criarArmazenamentoFalso, criarFetchFalso, respostaJson } from "./fetchFalso.js";

const URL_BASE = "https://api.exemplo.com/api/v1";
const TOKEN = "t".repeat(43);
const ANA = { id: "id-ana", apelido: "Ana", pais: "BR", token: TOKEN };

function montar(responder, { sessaoInicial = null, urlBase = URL_BASE, idiomas = () => ["pt-BR"] } = {}) {
  const armazenamento = criarArmazenamentoFalso(sessaoInicial ? { [CHAVE_DA_SESSAO]: JSON.stringify(sessaoInicial) } : {});
  const { fetch, chamadas } = criarFetchFalso(responder);
  const sessao = criarSessao({ armazenamento });
  const servico = criarServicoDeRanking({ api: criarClienteDaApi({ urlBase, fetch, tempoLimiteMs: 50 }), sessao, idiomas });
  return { servico, chamadas, sessao, armazenamento };
}

describe("serviço de ranking sem API", () => {
  it("responde indisponível para tudo sem lançar erro", async () => {
    const { servico, chamadas } = montar(() => respostaJson(200, {}), { urlBase: "", sessaoInicial: ANA });
    expect(servico.estaDisponivel()).toBe(false);
    for (const resultado of [
      await servico.verificarConexao(),
      await servico.criarOuAtualizarJogador({ apelido: "Ana", pais: "BR" }),
      await servico.iniciarPartida("portugues", "medio"),
      await servico.concluirPartida("p1", 30_000),
      await servico.buscarRanking({ faseId: "portugues", dificuldade: "medio" }),
      await servico.meusRecordes(),
    ]) {
      expect(resultado).toEqual({ disponivel: false, motivo: "offline" });
    }
    expect(chamadas).toHaveLength(0);
  });

  it.each([
    ["falha de rede", () => Promise.reject(new TypeError("Failed to fetch")), "rede"],
    ["erro 500", () => respostaJson(500, { erro: "erro_interno" }), "servidor"],
    [
      "tempo esgotado",
      (c) => new Promise((_, rejeitar) => c.opcoes.signal.addEventListener("abort", () => rejeitar(new Error("x")))),
      "tempo_esgotado",
    ],
    ["resposta inesperada", () => respostaJson(200, { coisa: 1 }), "servidor"],
  ])("responde indisponível com %s", async (_nome, responder, motivo) => {
    const { servico } = montar(responder, { sessaoInicial: ANA });
    expect(await servico.buscarRanking({ faseId: "portugues", dificuldade: "medio" })).toEqual({ disponivel: false, motivo });
  });
});

describe("serviço de ranking com API", () => {
  it("cria o jogador, guarda a sessão e não expõe o token", async () => {
    const { servico, chamadas, sessao } = montar((c) =>
      respostaJson(201, { id: "novo", apelido: c.corpo.apelido, pais: c.corpo.pais, token: TOKEN })
    );
    const resultado = await servico.criarOuAtualizarJogador({ apelido: "  Ana  ", pais: "br" });
    expect(resultado).toEqual({ disponivel: true, ok: true, jogador: { id: "novo", apelido: "Ana", pais: "BR" }, criado: true });
    expect(chamadas[0]).toMatchObject({ metodo: "POST", caminho: "/api/v1/jogadores", corpo: { apelido: "Ana", pais: "BR" } });
    expect(sessao.token()).toBe(TOKEN);
    expect(servico.jogadorAtual()).toEqual({ id: "novo", apelido: "Ana", pais: "BR" });
  });

  it("valida apelido e país antes de chamar a API", async () => {
    const { servico, chamadas } = montar(() => respostaJson(201, {}));
    const curto = await servico.criarOuAtualizarJogador({ apelido: "A", pais: "BR" });
    expect(curto).toEqual({ disponivel: true, ok: false, erro: { codigo: "apelido_curto", mensagem: expect.any(String), status: null } });
    expect((await servico.criarOuAtualizarJogador({ apelido: "Ana", pais: "ZZ" })).erro.codigo).toBe("pais_invalido");
    expect(chamadas).toHaveLength(0);
  });

  it("atualiza o jogador que já tem sessão", async () => {
    const { servico, chamadas, sessao } = montar((c) => respostaJson(200, { id: ANA.id, apelido: c.corpo.apelido, pais: c.corpo.pais }), {
      sessaoInicial: ANA,
    });
    const resultado = await servico.criarOuAtualizarJogador({ apelido: "Ana Clara", pais: "PT" });
    expect(resultado).toEqual({ disponivel: true, ok: true, jogador: { id: ANA.id, apelido: "Ana Clara", pais: "PT" }, criado: false });
    expect(chamadas[0]).toMatchObject({ metodo: "PATCH", caminho: "/api/v1/jogadores/eu" });
    expect(chamadas[0].cabecalhos.authorization).toBe(`Bearer ${TOKEN}`);
    expect(sessao.jogador().apelido).toBe("Ana Clara");
    expect(sessao.token()).toBe(TOKEN);
  });

  it("cria um jogador novo quando o token guardado não vale mais", async () => {
    const novoToken = "n".repeat(43);
    const { servico, chamadas, sessao } = montar(
      (c) =>
        c.metodo === "PATCH"
          ? respostaJson(401, { erro: "nao_autenticado", mensagem: "Sessão inválida." })
          : respostaJson(201, { id: "novo", apelido: "Ana", pais: "BR", token: novoToken }),
      { sessaoInicial: ANA }
    );
    const resultado = await servico.criarOuAtualizarJogador({ apelido: "Ana", pais: "BR" });
    expect(resultado).toMatchObject({ ok: true, criado: true, jogador: { id: "novo" } });
    expect(chamadas.map((c) => c.metodo)).toEqual(["PATCH", "POST"]);
    expect(sessao.token()).toBe(novoToken);
  });

  it("devolve o erro da API ao criar jogador", async () => {
    const { servico } = montar(() => respostaJson(429, { erro: "muitas_requisicoes", mensagem: "Calma." }));
    expect(await servico.criarOuAtualizarJogador({ apelido: "Ana", pais: "BR" })).toEqual({
      disponivel: true,
      ok: false,
      erro: { codigo: "muitas_requisicoes", mensagem: "Calma.", status: 429 },
    });
  });

  it("pede cadastro antes de jogar valendo ranking", async () => {
    const { servico, chamadas } = montar(() => respostaJson(201, {}));
    expect((await servico.iniciarPartida("portugues", "medio")).erro.codigo).toBe("sem_jogador");
    expect((await servico.concluirPartida("p1", 1000)).erro.codigo).toBe("sem_jogador");
    expect((await servico.meusRecordes()).erro.codigo).toBe("sem_jogador");
    expect(chamadas).toHaveLength(0);
  });

  it("inicia e conclui partidas", async () => {
    const conclusao = {
      tempoMs: 42_346,
      novoRecordePessoal: true,
      melhorTempoMs: 42_346,
      recordeAnteriorMs: null,
      posicaoMundial: 3,
      posicaoNacional: 1,
    };
    const { servico, chamadas } = montar(
      (c) =>
        c.caminho === "/api/v1/partidas"
          ? respostaJson(201, { partidaId: "p-1", iniciadaEm: "2026-12-14T12:00:00.000Z" })
          : respostaJson(200, conclusao),
      { sessaoInicial: ANA }
    );
    expect(await servico.iniciarPartida("portugues", "medio")).toEqual({
      disponivel: true,
      ok: true,
      partidaId: "p-1",
      iniciadaEm: "2026-12-14T12:00:00.000Z",
    });
    expect(await servico.concluirPartida("p-1", 42_345.6)).toEqual({ disponivel: true, ok: true, ...conclusao });
    expect(chamadas[0].corpo).toEqual({ faseId: "portugues", dificuldade: "medio" });
    expect(chamadas[1]).toMatchObject({ caminho: "/api/v1/partidas/p-1/conclusao", corpo: { tempoMs: 42_346 } });
  });

  it("não chama a API ao concluir sem partida", async () => {
    const { servico, chamadas } = montar(() => respostaJson(200, {}), { sessaoInicial: ANA });
    expect((await servico.concluirPartida(null, 30_000)).erro.codigo).toBe("partida_nao_encontrada");
    expect(chamadas).toHaveLength(0);
  });

  it("devolve a recusa de tempo impossível", async () => {
    const { servico } = montar(() => respostaJson(422, { erro: "tempo_abaixo_do_minimo", mensagem: "Rápido demais." }), {
      sessaoInicial: ANA,
    });
    expect(await servico.concluirPartida("p-1", 10)).toEqual({
      disponivel: true,
      ok: false,
      erro: { codigo: "tempo_abaixo_do_minimo", mensagem: "Rápido demais.", status: 422 },
    });
  });

  it("esquece a sessão quando a API recusa o token", async () => {
    const { servico, sessao } = montar(() => respostaJson(401, { erro: "nao_autenticado", mensagem: "x" }), { sessaoInicial: ANA });
    expect((await servico.meusRecordes()).erro.codigo).toBe("nao_autenticado");
    expect(sessao.jogador()).toBeNull();
  });

  it("busca o ranking mundial e marca o próprio jogador", async () => {
    const itens = [
      { posicao: 1, jogadorId: "outro", apelido: "Bia", pais: "PT", tempoMs: 40_000, data: "2026-12-14T12:00:00.000Z" },
      { posicao: 2, jogadorId: ANA.id, apelido: "Ana", pais: "BR", tempoMs: 44_000, data: "2026-12-14T12:00:00.000Z" },
    ];
    const { servico, chamadas } = montar(() => respostaJson(200, { itens, total: 2 }), { sessaoInicial: ANA });
    const resultado = await servico.buscarRanking({ faseId: "portugues", dificuldade: "medio", limite: 500 });
    expect(resultado).toEqual({
      disponivel: true,
      ok: true,
      escopo: "mundial",
      pais: null,
      total: 2,
      itens: [
        { ...itens[0], ehVoce: false },
        { ...itens[1], ehVoce: true },
      ],
    });
    expect(chamadas[0].consulta).toEqual({ faseId: "portugues", dificuldade: "medio", escopo: "mundial", limite: "50" });
    expect(chamadas[0].cabecalhos.authorization).toBeUndefined();
  });

  it("usa o país do jogador no ranking nacional", async () => {
    const { servico, chamadas } = montar(() => respostaJson(200, { itens: [], total: 0 }), { sessaoInicial: ANA });
    const resultado = await servico.buscarRanking({ faseId: "ciencias", dificuldade: "facil", escopo: "nacional" });
    expect(resultado).toMatchObject({ ok: true, escopo: "nacional", pais: "BR", itens: [], total: 0 });
    expect(chamadas[0].consulta).toMatchObject({ escopo: "nacional", pais: "BR", limite: "10" });
  });

  it("pede o país no ranking nacional sem jogador", async () => {
    const { servico, chamadas } = montar(() => respostaJson(200, { itens: [], total: 0 }));
    expect((await servico.buscarRanking({ faseId: "ciencias", dificuldade: "facil", escopo: "nacional" })).erro.codigo).toBe(
      "pais_obrigatorio"
    );
    expect(chamadas).toHaveLength(0);
  });

  it("lista os recordes do jogador", async () => {
    const itens = [{ faseId: "portugues", dificuldade: "medio", tempoMs: 44_000, data: "x", posicaoMundial: 2, posicaoNacional: 1 }];
    const { servico } = montar(() => respostaJson(200, { itens }), { sessaoInicial: ANA });
    expect(await servico.meusRecordes()).toEqual({ disponivel: true, ok: true, itens });
  });

  it("verifica a conexão", async () => {
    const { servico } = montar(() => respostaJson(200, { ok: true, versao: "2.0.0" }));
    expect(await servico.verificarConexao()).toEqual({ disponivel: true, ok: true, versao: "2.0.0" });
  });

  it("sugere o país pelo jogador ou pelo idioma do navegador", () => {
    expect(montar(() => null, { sessaoInicial: { ...ANA, pais: "AR" } }).servico.paisSugerido()).toBe("AR");
    expect(montar(() => null, { idiomas: () => ["pt-PT", "en"] }).servico.paisSugerido()).toBe("PT");
    expect(montar(() => null, { idiomas: () => [] }).servico.paisSugerido()).toBeNull();
  });

  it("esquece o jogador", () => {
    const { servico } = montar(() => null, { sessaoInicial: ANA });
    servico.esquecerJogador();
    expect(servico.jogadorAtual()).toBeNull();
  });
});
