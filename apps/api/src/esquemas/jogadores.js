import { data, objeto, posicao, texto } from "./comuns.js";

const apelido = texto(64);
const pais = { type: "string", minLength: 2, maxLength: 2 };

const perfil = objeto({
  id: { type: "string" },
  apelido: { type: "string" },
  pais: { type: "string" },
  criadoEm: data,
  atualizadoEm: data,
});

export const esquemaDeCriarJogador = {
  body: objeto({ apelido, pais }),
  response: {
    201: objeto({ id: { type: "string" }, apelido: { type: "string" }, pais: { type: "string" }, token: { type: "string" } }),
  },
};

export const esquemaDeMeuPerfil = {
  response: { 200: perfil },
};

export const esquemaDeAtualizarPerfil = {
  body: { ...objeto({ apelido, pais }, []), minProperties: 1 },
  response: { 200: perfil },
};

export const esquemaDeMeusRecordes = {
  response: {
    200: objeto({
      itens: {
        type: "array",
        items: objeto({
          faseId: { type: "string" },
          dificuldade: { type: "string" },
          tempoMs: { type: "integer" },
          data,
          posicaoMundial: posicao,
          posicaoNacional: posicao,
        }),
      },
    }),
  },
};
