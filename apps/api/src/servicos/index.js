import { criarServicoDeJogadores } from "./jogadores.js";
import { criarServicoDePartidas } from "./partidas.js";
import { criarServicoDeRanking } from "./ranking.js";

export function criarServicos({ repositorios, config, relogio }) {
  const jogadores = criarServicoDeJogadores({ repositorios, segredoToken: config.segredoToken, relogio });
  const ranking = criarServicoDeRanking({ repositorios });
  const partidas = criarServicoDePartidas({ repositorios, ranking, config, relogio });
  return { jogadores, ranking, partidas };
}
