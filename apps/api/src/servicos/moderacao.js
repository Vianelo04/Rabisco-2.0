export function criarModeracao(banco) {
  const listarPorApelido = banco.prepare(
    `SELECT j.id, j.apelido, j.pais, j.criado_em AS criadoEm,
       (SELECT COUNT(*) FROM recordes r WHERE r.jogador_id = j.id) AS recordes
     FROM jogadores j WHERE j.apelido = ? COLLATE NOCASE ORDER BY j.criado_em`
  );
  const buscar = banco.prepare("SELECT id, apelido, pais FROM jogadores WHERE id = ?");
  const contarPartidas = banco.prepare("SELECT COUNT(*) AS total FROM partidas WHERE jogador_id = ?");
  const contarRecordes = banco.prepare("SELECT COUNT(*) AS total FROM recordes WHERE jogador_id = ?");
  const apagarRecordes = banco.prepare("DELETE FROM recordes WHERE jogador_id = ?");
  const apagarJogador = banco.prepare("DELETE FROM jogadores WHERE id = ?");

  const remover = banco.transaction((id) => {
    const jogador = buscar.get(id);
    if (!jogador) return null;
    const partidas = contarPartidas.get(id).total;
    const recordes = contarRecordes.get(id).total;
    apagarRecordes.run(id);
    apagarJogador.run(id);
    return { ...jogador, partidas, recordes };
  });

  return {
    listar(apelido) {
      return listarPorApelido.all(apelido);
    },
    remover(id) {
      return remover(id);
    },
  };
}
