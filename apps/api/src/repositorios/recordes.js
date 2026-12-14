const COLUNAS =
  "r.jogador_id AS jogadorId, r.fase_id AS faseId, r.dificuldade, r.tempo_ms AS tempoMs, r.alcancado_em AS alcancadoEm, r.partida_id AS partidaId";

const FILTRO = "r.fase_id = @faseId AND r.dificuldade = @dificuldade AND (@pais IS NULL OR j.pais = @pais)";

export function criarRepositorioDeRecordes(banco) {
  const buscar = banco.prepare(
    `SELECT ${COLUNAS} FROM recordes r WHERE r.jogador_id = @jogadorId AND r.fase_id = @faseId AND r.dificuldade = @dificuldade`
  );
  const gravar = banco.prepare(`
    INSERT INTO recordes (jogador_id, fase_id, dificuldade, tempo_ms, partida_id, alcancado_em)
    VALUES (@jogadorId, @faseId, @dificuldade, @tempoMs, @partidaId, @alcancadoEm)
    ON CONFLICT (jogador_id, fase_id, dificuldade) DO UPDATE SET
      tempo_ms = excluded.tempo_ms,
      partida_id = excluded.partida_id,
      alcancado_em = excluded.alcancado_em
  `);
  const listarDoJogador = banco.prepare(`SELECT ${COLUNAS} FROM recordes r WHERE r.jogador_id = ?`);
  const ranking = banco.prepare(`
    SELECT ${COLUNAS}, j.apelido, j.pais
    FROM recordes r JOIN jogadores j ON j.id = r.jogador_id
    WHERE ${FILTRO}
    ORDER BY r.tempo_ms, r.alcancado_em, r.jogador_id
    LIMIT @limite
  `);
  const contar = banco.prepare(`SELECT COUNT(*) AS total FROM recordes r JOIN jogadores j ON j.id = r.jogador_id WHERE ${FILTRO}`);
  const posicao = banco.prepare(`
    SELECT COUNT(*) + 1 AS posicao
    FROM recordes r JOIN jogadores j ON j.id = r.jogador_id
    WHERE ${FILTRO}
      AND (
        r.tempo_ms < @tempoMs
        OR (r.tempo_ms = @tempoMs AND r.alcancado_em < @alcancadoEm)
        OR (r.tempo_ms = @tempoMs AND r.alcancado_em = @alcancadoEm AND r.jogador_id < @jogadorId)
      )
  `);

  return {
    buscar(jogadorId, faseId, dificuldade) {
      return buscar.get({ jogadorId, faseId, dificuldade }) ?? null;
    },
    gravar(recorde) {
      gravar.run(recorde);
    },
    listarDoJogador(jogadorId) {
      return listarDoJogador.all(jogadorId);
    },
    ranking({ faseId, dificuldade, pais = null, limite }) {
      return ranking.all({ faseId, dificuldade, pais, limite });
    },
    contar({ faseId, dificuldade, pais = null }) {
      return contar.get({ faseId, dificuldade, pais }).total;
    },
    posicao({ faseId, dificuldade, pais = null, tempoMs, alcancadoEm, jogadorId }) {
      return posicao.get({ faseId, dificuldade, pais, tempoMs, alcancadoEm, jogadorId }).posicao;
    },
  };
}
