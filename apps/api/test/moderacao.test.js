import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { criarModeracao } from "../src/servicos/moderacao.js";
import { criarCenario } from "./ajudantes.js";

describe("moderação do ranking", () => {
  let cenario;
  let moderacao;

  beforeEach(async () => {
    cenario = await criarCenario();
    moderacao = criarModeracao(cenario.banco);
  });

  afterEach(async () => {
    await cenario.fechar();
  });

  const ranking = async (faseId = "portugues") =>
    (await cenario.requisitar({ url: `/ranking?${new URLSearchParams({ faseId, dificuldade: "medio" })}` })).json().itens;

  it("lista os jogadores com o mesmo apelido, sem diferenciar maiúsculas", async () => {
    const a = await cenario.criarJogador("Trapaceiro", "BR");
    const b = await cenario.criarJogador("trapaceiro", "PT");
    await cenario.criarJogador("Ana", "BR");
    await cenario.jogar(a, { tempoMs: 20_000 });
    const lista = moderacao.listar("TRAPACEIRO");
    expect(lista.map((j) => j.id)).toEqual([a.id, b.id]);
    expect(lista[0].recordes).toBe(1);
    expect(lista[1].recordes).toBe(0);
  });

  it("remove o jogador com as partidas e os recordes, e o ranking deixa de mostrá-lo", async () => {
    const trapaceiro = await cenario.criarJogador("Trapaceiro", "BR");
    const ana = await cenario.criarJogador("Ana", "BR");
    await cenario.jogar(trapaceiro, { tempoMs: 12_000 });
    await cenario.jogar(trapaceiro, { faseId: "matematica", tempoMs: 30_000 });
    await cenario.jogar(ana, { tempoMs: 25_000 });
    expect((await ranking()).map((i) => i.apelido)).toEqual(["Trapaceiro", "Ana"]);

    const removido = moderacao.remover(trapaceiro.id);

    expect(removido).toMatchObject({ id: trapaceiro.id, apelido: "Trapaceiro", pais: "BR", partidas: 2, recordes: 2 });
    expect((await ranking()).map((i) => i.apelido)).toEqual(["Ana"]);
    expect(await ranking("matematica")).toEqual([]);
    const restantes = cenario.banco.prepare("SELECT COUNT(*) AS total FROM partidas WHERE jogador_id = ?").get(trapaceiro.id);
    expect(restantes.total).toBe(0);
  });

  it("devolve null para um id que não existe", () => {
    expect(moderacao.remover("00000000-0000-4000-8000-000000000000")).toBeNull();
  });
});
