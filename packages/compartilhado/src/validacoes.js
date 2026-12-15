import { ehDificuldade } from "./dificuldades.js";
import { faseOficial } from "./fases.js";
import { CODIGOS_DOS_PAISES, normalizarCodigoDoPais } from "./paises.js";
import { LIMITE_RANKING_MAXIMO, LIMITE_RANKING_PADRAO, TEMPO_MAXIMO_MS, ehEscopo } from "./ranking.js";

export const APELIDO_MINIMO = 3;
export const APELIDO_MAXIMO = 16;

const CARACTERES_DO_APELIDO = /^[\p{Script=Latin}0-9 _-]+$/u;
const LETRA_OU_NUMERO = /[\p{Script=Latin}0-9]/u;

function valido(valor) {
  return { valido: true, valor };
}

function invalido(erro) {
  return { valido: false, erro };
}

export function normalizarApelido(texto) {
  if (typeof texto !== "string") return "";
  return texto.normalize("NFKC").replace(/\s+/gu, " ").trim();
}

export function validarApelido(texto) {
  const apelido = normalizarApelido(texto);
  const tamanho = [...apelido].length;
  if (tamanho === 0) return invalido("apelido_obrigatorio");
  if (tamanho < APELIDO_MINIMO) return invalido("apelido_curto");
  if (tamanho > APELIDO_MAXIMO) return invalido("apelido_longo");
  if (!CARACTERES_DO_APELIDO.test(apelido) || !LETRA_OU_NUMERO.test(apelido)) return invalido("apelido_caracteres_invalidos");
  return valido(apelido);
}

export function validarPais(codigo) {
  const normalizado = normalizarCodigoDoPais(codigo);
  return CODIGOS_DOS_PAISES.includes(normalizado) ? valido(normalizado) : invalido("pais_invalido");
}

export function validarFase(faseId) {
  return faseOficial(faseId) ? valido(faseId) : invalido("fase_desconhecida");
}

export function validarDificuldade(dificuldade) {
  return ehDificuldade(dificuldade) ? valido(dificuldade) : invalido("dificuldade_invalida");
}

export function validarEscopo(escopo) {
  return ehEscopo(escopo) ? valido(escopo) : invalido("escopo_invalido");
}

export function validarLimite(limite) {
  if (limite === undefined || limite === null || limite === "") return valido(LIMITE_RANKING_PADRAO);
  const numero = typeof limite === "string" && /^\d+$/.test(limite) ? Number(limite) : limite;
  if (!Number.isInteger(numero) || numero < 1 || numero > LIMITE_RANKING_MAXIMO) return invalido("limite_invalido");
  return valido(numero);
}

export function validarTempo(faseId, tempoMs) {
  const fase = faseOficial(faseId);
  if (!fase) return invalido("fase_desconhecida");
  if (!Number.isSafeInteger(tempoMs) || tempoMs <= 0) return invalido("tempo_invalido");
  if (tempoMs < fase.tempoMinimoSegundos * 1000) return invalido("tempo_abaixo_do_minimo");
  if (tempoMs > TEMPO_MAXIMO_MS) return invalido("tempo_acima_do_maximo");
  return valido(tempoMs);
}
