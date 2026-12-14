import { randomUUID } from "node:crypto";
import { validarDificuldade, validarFase, validarTempo } from "@rabisco/compartilhado";
import { ErroDaApi, exigirValido } from "../erros.js";
import { paraIso } from "./datas.js";

export const PARTIDAS_ABERTAS_POR_JOGADOR = 10;

export function criarServicoDePartidas({ repositorios, ranking, config, relogio }) {
  const { toleranciaMs, expiracaoMs } = config.partidas;

  return {
    iniciar(jogador, { faseId, dificuldade }) {
      const partida = {
        id: randomUUID(),
        jogadorId: jogador.id,
        faseId: exigirValido(validarFase(faseId)),
        dificuldade: exigirValido(validarDificuldade(dificuldade)),
        iniciadaEm: relogio(),
      };
      repositorios.emTransacao(() => {
        repositorios.partidas.removerAbertasAntigas({
          jogadorId: jogador.id,
          iniciadasAntesDe: partida.iniciadaEm - expiracaoMs,
          manter: PARTIDAS_ABERTAS_POR_JOGADOR - 1,
        });
        repositorios.partidas.inserir(partida);
      });
      return { partidaId: partida.id, iniciadaEm: paraIso(partida.iniciadaEm) };
    },

    concluir(jogador, partidaId, { tempoMs }) {
      const agora = relogio();
      return repositorios.emTransacao(() => {
        const partida = repositorios.partidas.buscarDoJogador(partidaId, jogador.id);
        if (!partida) throw new ErroDaApi(404, "partida_nao_encontrada");
        if (partida.concluidaEm !== null) throw new ErroDaApi(409, "partida_ja_concluida");
        const decorridoMs = agora - partida.iniciadaEm;
        if (decorridoMs > expiracaoMs) throw new ErroDaApi(410, "partida_expirada");
        exigirValido(validarTempo(partida.faseId, tempoMs), 422);
        if (tempoMs > decorridoMs + toleranciaMs) throw new ErroDaApi(422, "tempo_acima_do_decorrido");

        if (!repositorios.partidas.concluir({ id: partida.id, concluidaEm: agora, tempoMs })) {
          throw new ErroDaApi(409, "partida_ja_concluida");
        }

        const anterior = repositorios.recordes.buscar(jogador.id, partida.faseId, partida.dificuldade);
        const novoRecordePessoal = !anterior || tempoMs < anterior.tempoMs;
        const recorde = novoRecordePessoal
          ? {
              jogadorId: jogador.id,
              faseId: partida.faseId,
              dificuldade: partida.dificuldade,
              tempoMs,
              partidaId: partida.id,
              alcancadoEm: agora,
            }
          : anterior;
        if (novoRecordePessoal) repositorios.recordes.gravar(recorde);

        return {
          tempoMs,
          novoRecordePessoal,
          melhorTempoMs: recorde.tempoMs,
          recordeAnteriorMs: anterior?.tempoMs ?? null,
          ...ranking.posicoes(recorde, jogador.pais),
        };
      });
    },
  };
}
