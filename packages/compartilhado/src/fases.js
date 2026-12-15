export const VELOCIDADE_MAXIMA_JOGADOR = 7;
export const FATOR_TEMPO_MINIMO = 0.7;

export function calcularTempoMinimoSegundos(spawn, saida) {
  const distancia = Math.hypot(saida[0] - spawn[0], saida[1] - spawn[1]);
  return Math.floor((distancia / VELOCIDADE_MAXIMA_JOGADOR) * FATOR_TEMPO_MINIMO);
}

export const FASES_OFICIAIS = Object.freeze(
  [
    { id: "portugues", capitulo: "materias", tempoMinimoSegundos: 8 },
    { id: "matematica", capitulo: "materias", tempoMinimoSegundos: 11 },
    { id: "ciencias", capitulo: "materias", tempoMinimoSegundos: 10 },
    { id: "desenhos", capitulo: "materias", tempoMinimoSegundos: 11 },
    { id: "educacao-fisica", capitulo: "recreio", tempoMinimoSegundos: 11 },
    { id: "musica", capitulo: "recreio", tempoMinimoSegundos: 12 },
    { id: "artes", capitulo: "recreio", tempoMinimoSegundos: 13 },
    { id: "geografia", capitulo: "feira", tempoMinimoSegundos: 10 },
    { id: "fisica", capitulo: "feira", tempoMinimoSegundos: 11 },
    { id: "quimica", capitulo: "feira", tempoMinimoSegundos: 11 },
    { id: "historia", capitulo: "contracapa", tempoMinimoSegundos: 11 },
    { id: "ingles", capitulo: "contracapa", tempoMinimoSegundos: 12 },
    { id: "ultima-pagina", capitulo: "contracapa", tempoMinimoSegundos: 11 },
  ].map((fase) => Object.freeze(fase))
);

const FASES_POR_ID = new Map(FASES_OFICIAIS.map((fase) => [fase.id, fase]));

export const IDS_DAS_FASES = Object.freeze(FASES_OFICIAIS.map((fase) => fase.id));

export function faseOficial(id) {
  return FASES_POR_ID.get(id) ?? null;
}

export function ehFaseOficial(id) {
  return FASES_POR_ID.has(id);
}

export function tempoMinimoMs(faseId) {
  const fase = faseOficial(faseId);
  return fase ? fase.tempoMinimoSegundos * 1000 : null;
}
