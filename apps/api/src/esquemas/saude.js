import { objeto } from "./comuns.js";

export const esquemaDeSaude = {
  response: {
    200: objeto({ ok: { type: "boolean" }, versao: { type: "string" } }),
  },
};
