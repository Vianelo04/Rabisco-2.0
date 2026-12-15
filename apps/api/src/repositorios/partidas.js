const COLUNAS =
  "id, jogador_id AS jogadorId, fase_id AS faseId, dificuldade, iniciada_em AS iniciadaEm, concluida_em AS concluidaEm, tempo_ms AS tempoMs";

export function criarRepositorioDePartidas(banco) {
  const inserir = banco.prepare(
    "INSERT INTO partidas (id, jogador_id, fase_id, dificuldade, iniciada_em) VALUES (@id, @jogadorId, @faseId, @dificuldade, @iniciadaEm)"
  );
  const buscarDoJogador = banco.prepare(`SELECT ${COLUNAS} FROM partidas WHERE id = ? AND jogador_id = ?`);
  const concluir = banco.prepare(
    "UPDATE partidas SET concluida_em = @concluidaEm, tempo_ms = @tempoMs WHERE id = @id AND concluida_em IS NULL"
  );
  const removerAbertasAntigas = banco.prepare(`
    DELETE FROM partidas
    WHERE jogador_id = @jogadorId
      AND concluida_em IS NULL
      AND (
        iniciada_em < @iniciadasAntesDe
        OR id NOT IN (
          SELECT id FROM partidas
          WHERE jogador_id = @jogadorId AND concluida_em IS NULL
          ORDER BY iniciada_em DESC, id DESC
          LIMIT @manter
        )
      )
  `);

  return {
    inserir(partida) {
      inserir.run(partida);
    },
    buscarDoJogador(id, jogadorId) {
      return buscarDoJogador.get(id, jogadorId) ?? null;
    },
    concluir(dados) {
      return concluir.run(dados).changes === 1;
    },
    removerAbertasAntigas({ jogadorId, iniciadasAntesDe, manter }) {
      return removerAbertasAntigas.run({ jogadorId, iniciadasAntesDe, manter }).changes;
    },
  };
}
