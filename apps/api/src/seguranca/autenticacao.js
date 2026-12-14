import { ErroDaApi } from "../erros.js";
import { tokenDoCabecalho } from "./token.js";

export function criarAutenticacao(servicoDeJogadores) {
  return async function autenticar(requisicao, resposta) {
    const token = tokenDoCabecalho(requisicao.headers.authorization);
    const jogador = token ? servicoDeJogadores.buscarPeloToken(token) : null;
    if (!jogador) {
      resposta.header("www-authenticate", 'Bearer realm="rabisco"');
      throw new ErroDaApi(401, "nao_autenticado");
    }
    requisicao.jogador = jogador;
  };
}
