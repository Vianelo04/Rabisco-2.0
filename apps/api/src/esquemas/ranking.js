import { ESCOPO_PADRAO } from "@rabisco/compartilhado";
import { data, objeto, posicao, texto } from "./comuns.js";

export const esquemaDeRanking = {
  querystring: objeto(
    {
      faseId: texto(64),
      dificuldade: texto(16),
      escopo: { ...texto(16), default: ESCOPO_PADRAO },
      pais: texto(8),
      limite: texto(4),
    },
    ["faseId", "dificuldade"]
  ),
  response: {
    200: objeto({
      itens: {
        type: "array",
        items: objeto({
          posicao,
          jogadorId: { type: "string" },
          apelido: { type: "string" },
          pais: { type: "string" },
          tempoMs: { type: "integer" },
          data,
        }),
      },
      total: { type: "integer", minimum: 0 },
    }),
  },
};
