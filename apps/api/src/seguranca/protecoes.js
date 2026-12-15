import cors from "@fastify/cors";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";

export const CABECALHOS_EXPOSTOS = ["retry-after", "x-ratelimit-limit", "x-ratelimit-remaining", "x-ratelimit-reset"];

export async function registrarProtecoes(app, config) {
  await app.register(helmet, { global: true });

  await app.register(cors, {
    origin: [...config.origensPermitidas],
    methods: ["GET", "POST", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    exposedHeaders: CABECALHOS_EXPOSTOS,
    credentials: false,
    maxAge: 600,
  });

  await app.register(rateLimit, {
    global: true,
    max: config.limites.requisicoesPorMinuto,
    timeWindow: "1 minute",
    errorResponseBuilder: (_requisicao, contexto) => ({ statusCode: contexto.statusCode, message: "muitas requisições" }),
  });

  app.addHook("onSend", async (_requisicao, resposta) => {
    resposta.header("cache-control", "no-store");
  });
}
