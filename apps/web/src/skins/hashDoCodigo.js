export const PREFIXO = "RABISCO";
export const ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const TAMANHO_DO_CORPO = 8;
export const ITERACOES = 100000;
export const MODELO = `${PREFIXO}-XXXX-XXXX`;

const SEPARADORES = /[\s\-\u2010-\u2015\u2212.\u00b7]/g;

export function normalizarCodigo(texto) {
  if (typeof texto !== "string") return null;
  let limpo = texto.normalize("NFKC").toUpperCase().replace(SEPARADORES, "");
  if (limpo.startsWith(PREFIXO)) limpo = limpo.slice(PREFIXO.length);
  if (limpo.length !== TAMANHO_DO_CORPO) return null;
  if (![...limpo].every((c) => ALFABETO.includes(c))) return null;
  return limpo;
}

export function formatarCodigo(corpo) {
  return `${PREFIXO}-${corpo.slice(0, 4)}-${corpo.slice(4)}`;
}

export function criptografia() {
  try {
    return globalThis.crypto?.subtle ?? null;
  } catch {
    return null;
  }
}

function deHex(hex) {
  return Uint8Array.from(hex.match(/../g) ?? [], (par) => parseInt(par, 16));
}

export function paraHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function hashDoCodigo(corpo, salHex, subtle = criptografia()) {
  const chave = await subtle.importKey("raw", new TextEncoder().encode(corpo), "PBKDF2", false, ["deriveBits"]);
  const bits = await subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: deHex(salHex), iterations: ITERACOES }, chave, 256);
  return paraHex(new Uint8Array(bits));
}

function bytesAleatorios(quantidade) {
  return globalThis.crypto.getRandomValues(new Uint8Array(quantidade));
}

export function sortearCorpo(aleatorio = bytesAleatorios) {
  const limite = 256 - (256 % ALFABETO.length);
  let corpo = "";
  while (corpo.length < TAMANHO_DO_CORPO) {
    for (const byte of aleatorio(16)) {
      if (byte >= limite) continue;
      corpo += ALFABETO[byte % ALFABETO.length];
      if (corpo.length === TAMANHO_DO_CORPO) break;
    }
  }
  return corpo;
}

export function sortearSal(aleatorio = bytesAleatorios) {
  return paraHex(aleatorio(16));
}
