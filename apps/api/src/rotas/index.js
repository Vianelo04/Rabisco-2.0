import { criarAutenticacao } from "../seguranca/autenticacao.js";
import { rotasDeJogadores } from "./jogadores.js";
import { rotasDePartidas } from "./partidas.js";
import { rotasDeRanking } from "./ranking.js";
import { rotasDeSaude } from "./saude.js";

export const PREFIXO_DA_API = "/api/v1";

export async function rotas(app, { servicos, config, versao }) {
  const autenticar = criarAutenticacao(servicos.jogadores);
  app.decorateRequest("jogador", null);
  await app.register(rotasDeSaude, { versao });
  await app.register(rotasDeJogadores, { servicos, autenticar, limites: config.limites });
  await app.register(rotasDePartidas, { servicos, autenticar });
  await app.register(rotasDeRanking, { servicos });
}
