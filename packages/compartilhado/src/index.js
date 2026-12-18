export {
  FASES_OFICIAIS,
  FASES_EM_TESTE,
  IDS_DAS_FASES,
  VELOCIDADE_MAXIMA_JOGADOR,
  FATOR_TEMPO_MINIMO,
  calcularTempoMinimoSegundos,
  faseOficial,
  ehFaseOficial,
  faseEmTeste,
  ehFaseEmTeste,
  tempoMinimoMs,
} from "./fases.js";
export { DIFICULDADES_IDS, DIFICULDADE_PADRAO, ehDificuldade } from "./dificuldades.js";
export {
  ESCOPOS_RANKING,
  ESCOPO_PADRAO,
  LIMITE_RANKING_PADRAO,
  LIMITE_RANKING_MAXIMO,
  TEMPO_MAXIMO_MS,
  ehEscopo,
  normalizarLimite,
} from "./ranking.js";
export {
  CODIGOS_DOS_PAISES,
  IDIOMA_PADRAO,
  normalizarCodigoDoPais,
  ehPais,
  nomeDoPais,
  listarPaises,
  paisPeloIdioma,
  bandeiraDoPais,
} from "./paises.js";
export {
  APELIDO_MINIMO,
  APELIDO_MAXIMO,
  normalizarApelido,
  validarApelido,
  validarPais,
  validarFase,
  validarDificuldade,
  validarEscopo,
  validarLimite,
  validarTempo,
} from "./validacoes.js";
export { MENSAGENS_DE_ERRO, mensagemDoErro } from "./erros.js";
