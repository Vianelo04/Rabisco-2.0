import {
  DIFICULDADES_IDS,
  IDS_DAS_FASES,
  validarDificuldade,
  validarEscopo,
  validarFase,
  validarLimite,
  validarPais,
} from "@rabisco/compartilhado";
import { ErroDaApi, exigirValido } from "../erros.js";
import { paraIso } from "./datas.js";

function ordemDoRecorde(recorde) {
  return IDS_DAS_FASES.indexOf(recorde.faseId) * DIFICULDADES_IDS.length + DIFICULDADES_IDS.indexOf(recorde.dificuldade);
}

export function criarServicoDeRanking({ repositorios }) {
  function posicoes(recorde, pais) {
    return {
      posicaoMundial: repositorios.recordes.posicao({ ...recorde, pais: null }),
      posicaoNacional: repositorios.recordes.posicao({ ...recorde, pais }),
    };
  }

  return {
    posicoes,

    listar({ faseId, dificuldade, escopo, pais, limite }) {
      exigirValido(validarFase(faseId));
      exigirValido(validarDificuldade(dificuldade));
      exigirValido(validarEscopo(escopo));
      const quantidade = exigirValido(validarLimite(limite));
      let filtroDePais = null;
      if (escopo === "nacional") {
        if (pais === undefined) throw new ErroDaApi(400, "pais_obrigatorio");
        filtroDePais = exigirValido(validarPais(pais));
      }
      const filtro = { faseId, dificuldade, pais: filtroDePais };
      const itens = repositorios.recordes.ranking({ ...filtro, limite: quantidade }).map((linha, indice) => ({
        posicao: indice + 1,
        jogadorId: linha.jogadorId,
        apelido: linha.apelido,
        pais: linha.pais,
        tempoMs: linha.tempoMs,
        data: paraIso(linha.alcancadoEm),
      }));
      return { itens, total: repositorios.recordes.contar(filtro) };
    },

    recordesDoJogador(jogador) {
      const itens = repositorios.recordes
        .listarDoJogador(jogador.id)
        .filter((recorde) => validarFase(recorde.faseId).valido && validarDificuldade(recorde.dificuldade).valido)
        .sort((a, b) => ordemDoRecorde(a) - ordemDoRecorde(b))
        .map((recorde) => ({
          faseId: recorde.faseId,
          dificuldade: recorde.dificuldade,
          tempoMs: recorde.tempoMs,
          data: paraIso(recorde.alcancadoEm),
          ...posicoes(recorde, jogador.pais),
        }));
      return { itens };
    },
  };
}
