const COLUNAS = "id, apelido, pais, criado_em AS criadoEm, atualizado_em AS atualizadoEm";

export function criarRepositorioDeJogadores(banco) {
  const inserir = banco.prepare(
    "INSERT INTO jogadores (id, apelido, pais, hash_token, criado_em, atualizado_em) VALUES (@id, @apelido, @pais, @hashToken, @criadoEm, @criadoEm)"
  );
  const buscarPorHash = banco.prepare(`SELECT ${COLUNAS} FROM jogadores WHERE hash_token = ?`);
  const buscarPorId = banco.prepare(`SELECT ${COLUNAS} FROM jogadores WHERE id = ?`);
  const atualizar = banco.prepare("UPDATE jogadores SET apelido = @apelido, pais = @pais, atualizado_em = @atualizadoEm WHERE id = @id");

  return {
    inserir(jogador) {
      inserir.run(jogador);
    },
    buscarPorHashDoToken(hashToken) {
      return buscarPorHash.get(hashToken) ?? null;
    },
    buscarPorId(id) {
      return buscarPorId.get(id) ?? null;
    },
    atualizar(dados) {
      return atualizar.run(dados).changes === 1;
    },
  };
}
