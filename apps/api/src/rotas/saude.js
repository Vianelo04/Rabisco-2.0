import { esquemaDeSaude } from "../esquemas/saude.js";

export async function rotasDeSaude(app, { versao }) {
  app.get("/saude", { schema: esquemaDeSaude }, async () => ({ ok: true, versao }));
}
