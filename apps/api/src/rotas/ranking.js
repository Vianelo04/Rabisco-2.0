import { esquemaDeRanking } from "../esquemas/ranking.js";

export async function rotasDeRanking(app, { servicos }) {
  app.get("/ranking", { schema: esquemaDeRanking }, async (requisicao) => servicos.ranking.listar(requisicao.query));
}
