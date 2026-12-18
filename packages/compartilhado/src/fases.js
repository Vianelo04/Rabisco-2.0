export const VELOCIDADE_MAXIMA_JOGADOR = 7;
export const FATOR_TEMPO_MINIMO = 0.9;

export function calcularTempoMinimoSegundos(spawn, saida) {
  const distancia = Math.hypot(saida[0] - spawn[0], saida[1] - spawn[1]);
  return Math.floor((distancia / VELOCIDADE_MAXIMA_JOGADOR) * FATOR_TEMPO_MINIMO);
}

export const FASES_OFICIAIS = Object.freeze(
  [
    { id: "portugues", capitulo: "materias", tempoMinimoSegundos: 11 },
    { id: "matematica", capitulo: "materias", tempoMinimoSegundos: 15 },
    { id: "ciencias", capitulo: "materias", tempoMinimoSegundos: 13 },
    { id: "desenhos", capitulo: "materias", tempoMinimoSegundos: 14 },
    { id: "educacao-fisica", capitulo: "recreio", tempoMinimoSegundos: 14 },
    { id: "musica", capitulo: "recreio", tempoMinimoSegundos: 15 },
    { id: "artes", capitulo: "recreio", tempoMinimoSegundos: 15 },
    { id: "geografia", capitulo: "feira", tempoMinimoSegundos: 12 },
    { id: "fisica", capitulo: "feira", tempoMinimoSegundos: 14 },
    { id: "quimica", capitulo: "feira", tempoMinimoSegundos: 14 },
    { id: "historia", capitulo: "contracapa", tempoMinimoSegundos: 14 },
    { id: "ingles", capitulo: "contracapa", tempoMinimoSegundos: 15 },
    { id: "ultima-pagina", capitulo: "contracapa", tempoMinimoSegundos: 15 },
  ].map((fase) => Object.freeze(fase))
);

export const FASES_EM_TESTE = Object.freeze([{ id: "multipla-escolha", capitulo: "prova" }].map((fase) => Object.freeze(fase)));

const FASES_POR_ID = new Map(FASES_OFICIAIS.map((fase) => [fase.id, fase]));
const FASES_EM_TESTE_POR_ID = new Map(FASES_EM_TESTE.map((fase) => [fase.id, fase]));

export const IDS_DAS_FASES = Object.freeze(FASES_OFICIAIS.map((fase) => fase.id));

export function faseOficial(id) {
  return FASES_POR_ID.get(id) ?? null;
}

export function ehFaseOficial(id) {
  return FASES_POR_ID.has(id);
}

export function faseEmTeste(id) {
  return FASES_EM_TESTE_POR_ID.get(id) ?? null;
}

export function ehFaseEmTeste(id) {
  return FASES_EM_TESTE_POR_ID.has(id);
}

export function tempoMinimoMs(faseId) {
  const fase = faseOficial(faseId);
  return fase ? fase.tempoMinimoSegundos * 1000 : null;
}
