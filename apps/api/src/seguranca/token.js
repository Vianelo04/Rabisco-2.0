import { createHmac, randomBytes } from "node:crypto";

export const BYTES_DO_TOKEN = 32;

const FORMATO_DO_TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function gerarToken() {
  return randomBytes(BYTES_DO_TOKEN).toString("base64url");
}

export function hashDoToken(token, segredo) {
  return createHmac("sha256", segredo).update(token, "utf8").digest("hex");
}

export function tokenDoCabecalho(cabecalho) {
  if (typeof cabecalho !== "string") return null;
  const partes = cabecalho.trim().split(/\s+/);
  if (partes.length !== 2 || partes[0].toLowerCase() !== "bearer") return null;
  return FORMATO_DO_TOKEN.test(partes[1]) ? partes[1] : null;
}
