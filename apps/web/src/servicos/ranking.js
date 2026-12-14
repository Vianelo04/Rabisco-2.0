import {
  ESCOPO_PADRAO,
  LIMITE_RANKING_PADRAO,
  mensagemDoErro,
  normalizarLimite,
  paisPeloIdioma,
  validarApelido,
  validarPais,
} from "@rabisco/compartilhado";
import { ErroDaApi, TIPOS_DE_ERRO, criarClienteDaApi } from "./api.js";
import { criarSessao } from "./sessao.js";

function idiomasDoNavegador() {
  const navegador = globalThis.navigator;
  if (!navegador) return [];
  return navegador.languages?.length ? [...navegador.languages] : [navegador.language];
}

function indisponivel(motivo) {
  return { disponivel: false, motivo };
}

function falha(codigo, { mensagem = mensagemDoErro(codigo), status = null } = {}) {
  return { disponivel: true, ok: false, erro: { codigo, mensagem, status } };
}

function sucesso(dados) {
  return { disponivel: true, ok: true, ...dados };
}

export function criarServicoDeRanking({ api = criarClienteDaApi(), sessao = criarSessao(), idiomas = idiomasDoNavegador } = {}) {
  async function chamar(caminho, opcoes, transformar) {
    if (!api.configurada) return indisponivel(TIPOS_DE_ERRO.offline);
    try {
      return sucesso(transformar(await api.requisitar(caminho, opcoes)));
    } catch (erro) {
      if (!(erro instanceof ErroDaApi)) return indisponivel(TIPOS_DE_ERRO.servidor);
      if (erro.apiIndisponivel) return indisponivel(erro.tipo);
      if (erro.status === 401 && opcoes?.token) sessao.limpar();
      return falha(erro.codigo, { mensagem: erro.message, status: erro.status });
    }
  }

  async function chamarAutenticado(caminho, opcoes, transformar) {
    if (!api.configurada) return indisponivel(TIPOS_DE_ERRO.offline);
    const token = sessao.token();
    if (!token) return falha("sem_jogador");
    return chamar(caminho, { ...opcoes, token }, transformar);
  }

  async function criarJogador(apelido, pais) {
    const resultado = await chamar("/jogadores", { metodo: "POST", corpo: { apelido, pais } }, (dados) => dados);
    if (!resultado.ok) return resultado;
    const { id, token } = resultado;
    sessao.salvar({ id, apelido: resultado.apelido, pais: resultado.pais, token });
    return sucesso({ jogador: { id, apelido: resultado.apelido, pais: resultado.pais }, criado: true });
  }

  return {
    estaDisponivel() {
      return api.configurada;
    },

    async verificarConexao() {
      return chamar("/saude", {}, ({ versao }) => ({ versao }));
    },

    jogadorAtual() {
      return sessao.jogador();
    },

    paisSugerido() {
      return sessao.jogador()?.pais ?? paisPeloIdioma(idiomas());
    },

    esquecerJogador() {
      sessao.limpar();
    },

    async criarOuAtualizarJogador({ apelido, pais }) {
      if (!api.configurada) return indisponivel(TIPOS_DE_ERRO.offline);
      const apelidoValido = validarApelido(apelido);
      if (!apelidoValido.valido) return falha(apelidoValido.erro);
      const paisValido = validarPais(pais);
      if (!paisValido.valido) return falha(paisValido.erro);

      if (!sessao.token()) return criarJogador(apelidoValido.valor, paisValido.valor);

      const atualizado = await chamarAutenticado(
        "/jogadores/eu",
        { metodo: "PATCH", corpo: { apelido: apelidoValido.valor, pais: paisValido.valor } },
        ({ id, apelido: novoApelido, pais: novoPais }) => ({ jogador: { id, apelido: novoApelido, pais: novoPais }, criado: false })
      );
      if (atualizado.ok) sessao.atualizarPerfil(atualizado.jogador);
      if (!atualizado.ok && atualizado.erro?.codigo === "nao_autenticado") return criarJogador(apelidoValido.valor, paisValido.valor);
      return atualizado;
    },

    async iniciarPartida(faseId, dificuldade) {
      return chamarAutenticado("/partidas", { metodo: "POST", corpo: { faseId, dificuldade } }, ({ partidaId, iniciadaEm }) => ({
        partidaId,
        iniciadaEm,
      }));
    },

    async concluirPartida(partidaId, tempoMs) {
      if (!api.configurada) return indisponivel(TIPOS_DE_ERRO.offline);
      if (!partidaId) return falha("partida_nao_encontrada");
      return chamarAutenticado(
        `/partidas/${encodeURIComponent(partidaId)}/conclusao`,
        { metodo: "POST", corpo: { tempoMs: Math.round(tempoMs) } },
        (dados) => ({
          tempoMs: dados.tempoMs,
          novoRecordePessoal: dados.novoRecordePessoal,
          melhorTempoMs: dados.melhorTempoMs,
          recordeAnteriorMs: dados.recordeAnteriorMs,
          posicaoMundial: dados.posicaoMundial,
          posicaoNacional: dados.posicaoNacional,
        })
      );
    },

    async buscarRanking({ faseId, dificuldade, escopo = ESCOPO_PADRAO, pais, limite = LIMITE_RANKING_PADRAO } = {}) {
      if (!api.configurada) return indisponivel(TIPOS_DE_ERRO.offline);
      const eu = sessao.jogador();
      const paisDoFiltro = escopo === "nacional" ? (pais ?? eu?.pais ?? null) : null;
      if (escopo === "nacional" && !paisDoFiltro) return falha("pais_obrigatorio");
      return chamar(
        "/ranking",
        { consulta: { faseId, dificuldade, escopo, pais: paisDoFiltro, limite: normalizarLimite(limite) } },
        ({ itens, total }) => ({
          escopo,
          pais: paisDoFiltro,
          total,
          itens: itens.map((item) => ({ ...item, ehVoce: Boolean(eu) && item.jogadorId === eu.id })),
        })
      );
    },

    async meusRecordes() {
      return chamarAutenticado("/jogadores/eu/recordes", {}, ({ itens }) => ({ itens }));
    },
  };
}

export const ranking = criarServicoDeRanking();

export const {
  estaDisponivel,
  verificarConexao,
  jogadorAtual,
  paisSugerido,
  esquecerJogador,
  criarOuAtualizarJogador,
  iniciarPartida,
  concluirPartida,
  buscarRanking,
  meusRecordes,
} = ranking;
