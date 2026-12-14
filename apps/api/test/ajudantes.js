import { criarApp } from "../src/app.js";
import { abrirBanco } from "../src/banco/conexao.js";
import { lerAmbiente } from "../src/config/ambiente.js";

export const INICIO = Date.parse("2026-12-14T12:00:00.000Z");

export const SEGREDO_DE_TESTE = "segredo-de-teste-com-mais-de-trinta-e-dois-caracteres";

export const AMBIENTE_DE_TESTE = {
  NODE_ENV: "test",
  SEGREDO_TOKEN: SEGREDO_DE_TESTE,
  NIVEL_LOG: "silent",
  LIMITE_REQUISICOES_POR_MINUTO: "10000",
  LIMITE_NOVOS_JOGADORES_POR_HORA: "10000",
};

export async function criarCenario({ ambiente = {}, logger = false, antesDePronto } = {}) {
  const config = lerAmbiente({ ...AMBIENTE_DE_TESTE, ...ambiente });
  const banco = abrirBanco();
  let agora = INICIO;
  const app = await criarApp({ config, banco, relogio: () => agora, logger });
  antesDePronto?.(app);

  const cenario = {
    app,
    banco,
    config,
    avancar(ms) {
      agora += ms;
    },
    requisitar({ metodo = "GET", url, corpo, token, cabecalhos = {} }) {
      const headers = { ...cabecalhos };
      if (token) headers.authorization = `Bearer ${token}`;
      return app.inject({ method: metodo, url: `/api/v1${url}`, payload: corpo, headers });
    },
    async criarJogador(apelido = "Ana", pais = "BR") {
      const resposta = await cenario.requisitar({ metodo: "POST", url: "/jogadores", corpo: { apelido, pais } });
      if (resposta.statusCode !== 201) throw new Error(`falha ao criar jogador: ${resposta.body}`);
      return resposta.json();
    },
    async iniciarPartida(jogador, faseId = "portugues", dificuldade = "medio") {
      const resposta = await cenario.requisitar({ metodo: "POST", url: "/partidas", token: jogador.token, corpo: { faseId, dificuldade } });
      if (resposta.statusCode !== 201) throw new Error(`falha ao iniciar partida: ${resposta.body}`);
      return resposta.json().partidaId;
    },
    concluirPartida(jogador, partidaId, tempoMs) {
      return cenario.requisitar({ metodo: "POST", url: `/partidas/${partidaId}/conclusao`, token: jogador.token, corpo: { tempoMs } });
    },
    async jogar(jogador, { faseId = "portugues", dificuldade = "medio", tempoMs }) {
      const partidaId = await cenario.iniciarPartida(jogador, faseId, dificuldade);
      cenario.avancar(tempoMs);
      return cenario.concluirPartida(jogador, partidaId, tempoMs);
    },
    async fechar() {
      await app.close();
      banco.close();
    },
  };
  return cenario;
}
