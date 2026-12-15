import { data, objeto, posicao, texto } from "./comuns.js";

export const esquemaDeIniciarPartida = {
  body: objeto({ faseId: texto(64), dificuldade: texto(16) }),
  response: {
    201: objeto({ partidaId: { type: "string" }, iniciadaEm: data }),
  },
};

export const esquemaDeConcluirPartida = {
  params: objeto({
    id: { type: "string", pattern: "^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$" },
  }),
  body: objeto({ tempoMs: { type: "integer" } }),
  response: {
    200: objeto({
      tempoMs: { type: "integer" },
      novoRecordePessoal: { type: "boolean" },
      melhorTempoMs: { type: "integer" },
      recordeAnteriorMs: { type: ["integer", "null"] },
      posicaoMundial: posicao,
      posicaoNacional: posicao,
    }),
  },
};
