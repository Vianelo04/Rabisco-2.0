import { mensagemDoErro } from "@rabisco/compartilhado";
import { ErroDaApi } from "../erros.js";

const CODIGOS_DO_FASTIFY = {
  FST_ERR_CTP_BODY_TOO_LARGE: [413, "corpo_muito_grande"],
  FST_ERR_CTP_INVALID_CONTENT_LENGTH: [400, "requisicao_invalida"],
  FST_ERR_CTP_INVALID_MEDIA_TYPE: [415, "tipo_de_conteudo_invalido"],
  FST_ERR_CTP_EMPTY_JSON_BODY: [400, "json_invalido"],
  FST_ERR_CTP_INVALID_JSON_BODY: [400, "json_invalido"],
};

function corpoDeErro(codigo, detalhes) {
  return detalhes ? { erro: codigo, mensagem: mensagemDoErro(codigo), detalhes } : { erro: codigo, mensagem: mensagemDoErro(codigo) };
}

function classificar(erro) {
  if (erro instanceof ErroDaApi) return { status: erro.status, codigo: erro.codigo };
  if (erro.validation) return { status: 400, codigo: "requisicao_invalida", detalhes: erro.message };
  if (CODIGOS_DO_FASTIFY[erro.code]) {
    const [status, codigo] = CODIGOS_DO_FASTIFY[erro.code];
    return { status, codigo };
  }
  const status = Number(erro.statusCode);
  if (status === 429) return { status, codigo: "muitas_requisicoes" };
  if (status === 400 && erro instanceof SyntaxError) return { status, codigo: "json_invalido" };
  if (status >= 400 && status < 500) return { status, codigo: "requisicao_invalida" };
  return { status: 500, codigo: "erro_interno" };
}

export function registrarTratamentoDeErros(app) {
  app.setErrorHandler((erro, requisicao, resposta) => {
    const { status, codigo, detalhes } = classificar(erro);
    if (status >= 500) requisicao.log.error({ err: erro }, "erro inesperado");
    return resposta.status(status).send(corpoDeErro(codigo, detalhes));
  });

  app.setNotFoundHandler({ preHandler: app.rateLimit() }, (_requisicao, resposta) => {
    return resposta.status(404).send(corpoDeErro("rota_nao_encontrada"));
  });
}
