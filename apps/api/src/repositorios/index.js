import { criarRepositorioDeJogadores } from "./jogadores.js";
import { criarRepositorioDePartidas } from "./partidas.js";
import { criarRepositorioDeRecordes } from "./recordes.js";

export function criarRepositorios(banco) {
  return {
    jogadores: criarRepositorioDeJogadores(banco),
    partidas: criarRepositorioDePartidas(banco),
    recordes: criarRepositorioDeRecordes(banco),
    emTransacao(funcao) {
      return banco.transaction(funcao)();
    },
  };
}
