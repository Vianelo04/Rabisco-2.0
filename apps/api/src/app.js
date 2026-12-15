import Fastify from "fastify";
import { registrarTratamentoDeErros } from "./plugins/erros.js";
import { criarRepositorios } from "./repositorios/index.js";
import { PREFIXO_DA_API, rotas } from "./rotas/index.js";
import { registrarProtecoes } from "./seguranca/protecoes.js";
import { criarServicos } from "./servicos/index.js";
import { VERSAO } from "./versao.js";

export function opcoesDeLog(config) {
  return {
    level: config.nivelLog,
    redact: { paths: ["req.headers.authorization", "headers.authorization"], censor: "[oculto]" },
    serializers: {
      req: (requisicao) => ({ method: requisicao.method, url: requisicao.url, ip: requisicao.ip }),
    },
  };
}

export async function criarApp({ config, banco, relogio = Date.now, logger = opcoesDeLog(config) }) {
  const app = Fastify({
    logger,
    bodyLimit: config.limites.corpoBytes,
    trustProxy: config.confiarProxy,
    ajv: { customOptions: { removeAdditional: false, coerceTypes: false } },
  });
  app.removeContentTypeParser("text/plain");

  const repositorios = criarRepositorios(banco);
  const servicos = criarServicos({ repositorios, config, relogio });

  await registrarProtecoes(app, config);
  registrarTratamentoDeErros(app);
  await app.register(rotas, { prefix: PREFIXO_DA_API, servicos, config, versao: VERSAO });

  return app;
}
