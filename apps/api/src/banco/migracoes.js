export const MIGRACOES = [
  `
  CREATE TABLE jogadores (
    id TEXT PRIMARY KEY,
    apelido TEXT NOT NULL,
    pais TEXT NOT NULL,
    hash_token TEXT NOT NULL UNIQUE,
    criado_em INTEGER NOT NULL,
    atualizado_em INTEGER NOT NULL
  ) STRICT;

  CREATE TABLE partidas (
    id TEXT PRIMARY KEY,
    jogador_id TEXT NOT NULL REFERENCES jogadores (id) ON DELETE CASCADE,
    fase_id TEXT NOT NULL,
    dificuldade TEXT NOT NULL,
    iniciada_em INTEGER NOT NULL,
    concluida_em INTEGER,
    tempo_ms INTEGER
  ) STRICT;

  CREATE INDEX partidas_por_jogador ON partidas (jogador_id, concluida_em, iniciada_em);

  CREATE TABLE recordes (
    jogador_id TEXT NOT NULL REFERENCES jogadores (id) ON DELETE CASCADE,
    fase_id TEXT NOT NULL,
    dificuldade TEXT NOT NULL,
    tempo_ms INTEGER NOT NULL,
    partida_id TEXT NOT NULL REFERENCES partidas (id),
    alcancado_em INTEGER NOT NULL,
    PRIMARY KEY (jogador_id, fase_id, dificuldade)
  ) STRICT;

  CREATE INDEX recordes_por_ranking ON recordes (fase_id, dificuldade, tempo_ms, alcancado_em, jogador_id);
  `,
];

export function versaoDoBanco(banco) {
  return banco.pragma("user_version", { simple: true });
}

export function migrar(banco) {
  const atual = versaoDoBanco(banco);
  if (atual > MIGRACOES.length) {
    throw new Error(`O banco está na versão ${atual}, mais nova que esta API (${MIGRACOES.length}).`);
  }
  const pendentes = MIGRACOES.slice(atual);
  if (!pendentes.length) return atual;
  banco.transaction(() => {
    for (const sql of pendentes) banco.exec(sql);
    banco.pragma(`user_version = ${MIGRACOES.length}`);
  })();
  return MIGRACOES.length;
}
