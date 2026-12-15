import { esquemaDeAtualizarPerfil, esquemaDeCriarJogador, esquemaDeMeuPerfil, esquemaDeMeusRecordes } from "../esquemas/jogadores.js";

export async function rotasDeJogadores(app, { servicos, autenticar, limites }) {
  app.post(
    "/jogadores",
    {
      schema: esquemaDeCriarJogador,
      config: { rateLimit: { max: limites.novosJogadoresPorHora, timeWindow: "1 hour" } },
    },
    async (requisicao, resposta) => resposta.status(201).send(servicos.jogadores.criar(requisicao.body))
  );

  app.get("/jogadores/eu", { schema: esquemaDeMeuPerfil, onRequest: autenticar }, async (requisicao) =>
    servicos.jogadores.perfil(requisicao.jogador)
  );

  app.patch("/jogadores/eu", { schema: esquemaDeAtualizarPerfil, onRequest: autenticar }, async (requisicao) =>
    servicos.jogadores.atualizar(requisicao.jogador, requisicao.body)
  );

  app.get("/jogadores/eu/recordes", { schema: esquemaDeMeusRecordes, onRequest: autenticar }, async (requisicao) =>
    servicos.ranking.recordesDoJogador(requisicao.jogador)
  );
}
