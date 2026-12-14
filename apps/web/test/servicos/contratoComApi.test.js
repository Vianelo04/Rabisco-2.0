import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { criarApp } from "../../../api/src/app.js";
import { abrirBanco } from "../../../api/src/banco/conexao.js";
import { lerAmbiente } from "../../../api/src/config/ambiente.js";
import { criarClienteDaApi } from "../../src/servicos/api.js";
import { criarServicoDeRanking } from "../../src/servicos/ranking.js";
import { criarSessao } from "../../src/servicos/sessao.js";
import { criarArmazenamentoFalso } from "./fetchFalso.js";

describe("contrato entre o cliente do front e a API", () => {
  let app;
  let banco;
  let urlBase;
  let agora = Date.parse("2026-12-14T12:00:00.000Z");

  beforeAll(async () => {
    const config = lerAmbiente({
      NODE_ENV: "test",
      SEGREDO_TOKEN: "segredo-do-contrato-com-mais-de-trinta-e-dois-caracteres",
      LIMITE_REQUISICOES_POR_MINUTO: "1000",
      LIMITE_NOVOS_JOGADORES_POR_HORA: "1000",
    });
    banco = abrirBanco();
    app = await criarApp({ config, banco, relogio: () => agora, logger: false });
    const endereco = await app.listen({ port: 0, host: "127.0.0.1" });
    urlBase = `${endereco}/api/v1`;
  });

  afterAll(async () => {
    await app.close();
    banco.close();
  });

  const novoServico = () =>
    criarServicoDeRanking({
      api: criarClienteDaApi({ urlBase }),
      sessao: criarSessao({ armazenamento: criarArmazenamentoFalso() }),
      idiomas: () => ["pt-BR"],
    });

  it("cadastra, joga, consulta o ranking e os recordes", async () => {
    const ana = novoServico();
    const bia = novoServico();

    expect(await ana.verificarConexao()).toMatchObject({ disponivel: true, ok: true });
    expect(await ana.criarOuAtualizarJogador({ apelido: "Ana", pais: "BR" })).toMatchObject({ ok: true, criado: true });
    expect(await bia.criarOuAtualizarJogador({ apelido: "Bia", pais: "PT" })).toMatchObject({ ok: true, criado: true });

    const partidaDaAna = await ana.iniciarPartida("portugues", "medio");
    const partidaDaBia = await bia.iniciarPartida("portugues", "medio");
    expect(partidaDaAna).toMatchObject({ ok: true, partidaId: expect.any(String), iniciadaEm: expect.any(String) });
    agora += 45_000;

    expect(await ana.concluirPartida(partidaDaAna.partidaId, 44_000.4)).toEqual({
      disponivel: true,
      ok: true,
      tempoMs: 44_000,
      novoRecordePessoal: true,
      melhorTempoMs: 44_000,
      recordeAnteriorMs: null,
      posicaoMundial: 1,
      posicaoNacional: 1,
    });
    expect(await bia.concluirPartida(partidaDaBia.partidaId, 40_000)).toMatchObject({ ok: true, posicaoMundial: 1, posicaoNacional: 1 });
    expect((await ana.concluirPartida(partidaDaAna.partidaId, 44_000)).erro.codigo).toBe("partida_ja_concluida");

    const mundial = await ana.buscarRanking({ faseId: "portugues", dificuldade: "medio" });
    expect(mundial).toMatchObject({ ok: true, total: 2 });
    expect(mundial.itens.map((i) => [i.posicao, i.apelido, i.ehVoce])).toEqual([
      [1, "Bia", false],
      [2, "Ana", true],
    ]);

    const nacional = await ana.buscarRanking({ faseId: "portugues", dificuldade: "medio", escopo: "nacional" });
    expect(nacional).toMatchObject({ ok: true, pais: "BR", total: 1 });

    expect(await ana.meusRecordes()).toEqual({
      disponivel: true,
      ok: true,
      itens: [
        { faseId: "portugues", dificuldade: "medio", tempoMs: 44_000, data: expect.any(String), posicaoMundial: 2, posicaoNacional: 1 },
      ],
    });

    expect(await ana.criarOuAtualizarJogador({ apelido: "Ana Clara", pais: "BR" })).toMatchObject({ ok: true, criado: false });
    expect(ana.jogadorAtual().apelido).toBe("Ana Clara");
  });

  it("recebe os códigos de erro da API", async () => {
    const caio = novoServico();
    await caio.criarOuAtualizarJogador({ apelido: "Caio", pais: "BR" });
    const partida = await caio.iniciarPartida("matematica", "dificil");
    agora += 5_000;
    expect((await caio.concluirPartida(partida.partidaId, 5_000)).erro).toMatchObject({ codigo: "tempo_abaixo_do_minimo", status: 422 });
    expect((await caio.concluirPartida(partida.partidaId, 60_000)).erro).toMatchObject({ codigo: "tempo_acima_do_decorrido", status: 422 });
    expect((await caio.iniciarPartida("recreio", "medio")).erro).toMatchObject({ codigo: "fase_desconhecida", status: 400 });
  });
});
