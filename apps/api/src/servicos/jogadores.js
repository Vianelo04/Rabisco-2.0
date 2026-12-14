import { randomUUID } from "node:crypto";
import { validarApelido, validarPais } from "@rabisco/compartilhado";
import { exigirValido } from "../erros.js";
import { gerarToken, hashDoToken } from "../seguranca/token.js";
import { paraIso } from "./datas.js";

function perfilPublico(jogador) {
  return {
    id: jogador.id,
    apelido: jogador.apelido,
    pais: jogador.pais,
    criadoEm: paraIso(jogador.criadoEm),
    atualizadoEm: paraIso(jogador.atualizadoEm),
  };
}

export function criarServicoDeJogadores({ repositorios, segredoToken, relogio }) {
  return {
    criar({ apelido, pais }) {
      const token = gerarToken();
      const jogador = {
        id: randomUUID(),
        apelido: exigirValido(validarApelido(apelido)),
        pais: exigirValido(validarPais(pais)),
        hashToken: hashDoToken(token, segredoToken),
        criadoEm: relogio(),
      };
      repositorios.jogadores.inserir(jogador);
      return { id: jogador.id, apelido: jogador.apelido, pais: jogador.pais, token };
    },

    buscarPeloToken(token) {
      return repositorios.jogadores.buscarPorHashDoToken(hashDoToken(token, segredoToken));
    },

    perfil(jogador) {
      return perfilPublico(jogador);
    },

    atualizar(jogador, { apelido, pais }) {
      const dados = {
        id: jogador.id,
        apelido: apelido === undefined ? jogador.apelido : exigirValido(validarApelido(apelido)),
        pais: pais === undefined ? jogador.pais : exigirValido(validarPais(pais)),
        atualizadoEm: relogio(),
      };
      repositorios.jogadores.atualizar(dados);
      return perfilPublico({ ...jogador, ...dados });
    },
  };
}
