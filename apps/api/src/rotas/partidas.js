import { esquemaDeConcluirPartida, esquemaDeIniciarPartida } from "../esquemas/partidas.js";

export async function rotasDePartidas(app, { servicos, autenticar }) {
  app.post("/partidas", { schema: esquemaDeIniciarPartida, onRequest: autenticar }, async (requisicao, resposta) =>
    resposta.status(201).send(servicos.partidas.iniciar(requisicao.jogador, requisicao.body))
  );

  app.post("/partidas/:id/conclusao", { schema: esquemaDeConcluirPartida, onRequest: autenticar }, async (requisicao) =>
    servicos.partidas.concluir(requisicao.jogador, requisicao.params.id, requisicao.body)
  );
}
