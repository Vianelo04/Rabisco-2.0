import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import Database from "better-sqlite3";
import { migrar } from "./migracoes.js";

export const BANCO_EM_MEMORIA = ":memory:";

export function abrirBanco(caminho = BANCO_EM_MEMORIA) {
  const emMemoria = caminho === BANCO_EM_MEMORIA;
  if (!emMemoria) mkdirSync(dirname(resolve(caminho)), { recursive: true });
  const banco = new Database(caminho);
  if (!emMemoria) banco.pragma("journal_mode = WAL");
  banco.pragma("foreign_keys = ON");
  banco.pragma("busy_timeout = 5000");
  migrar(banco);
  return banco;
}
