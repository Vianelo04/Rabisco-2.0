import { mensagemDoErro } from "@rabisco/compartilhado";

export const TEMPO_LIMITE_PADRAO_MS = 8000;

export const TIPOS_DE_ERRO = Object.freeze({
  offline: "offline",
  rede: "rede",
  tempoEsgotado: "tempo_esgotado",
  servidor: "servidor",
  resposta: "resposta",
});

export class ErroDaApi extends Error {
  constructor({ tipo, status = null, codigo = null, mensagem = null }) {
    super(mensagem ?? mensagemDoErro(codigo ?? tipo));
    this.name = "ErroDaApi";
    this.tipo = tipo;
    this.status = status;
    this.codigo = codigo;
  }

  get apiIndisponivel() {
    return this.tipo !== TIPOS_DE_ERRO.resposta;
  }
}

export function normalizarUrlBase(url) {
  return typeof url === "string" ? url.trim().replace(/\/+$/, "") : "";
}

export function urlDaApiConfigurada() {
  return normalizarUrlBase(import.meta.env?.VITE_API_URL);
}

function montarConsulta(consulta) {
  if (!consulta) return "";
  const parametros = new URLSearchParams();
  for (const [nome, valor] of Object.entries(consulta)) {
    if (valor !== undefined && valor !== null && valor !== "") parametros.set(nome, String(valor));
  }
  const texto = parametros.toString();
  return texto ? `?${texto}` : "";
}

async function lerJson(resposta) {
  try {
    return await resposta.json();
  } catch {
    return null;
  }
}

export function criarClienteDaApi({ urlBase = urlDaApiConfigurada(), fetch: buscar, tempoLimiteMs = TEMPO_LIMITE_PADRAO_MS } = {}) {
  const base = normalizarUrlBase(urlBase);
  const fazerFetch = buscar ?? ((...argumentos) => globalThis.fetch(...argumentos));

  return {
    get configurada() {
      return Boolean(base) && (Boolean(buscar) || typeof globalThis.fetch === "function");
    },

    async requisitar(caminho, { metodo = "GET", corpo, token, consulta } = {}) {
      if (!this.configurada) throw new ErroDaApi({ tipo: TIPOS_DE_ERRO.offline });

      const cabecalhos = { accept: "application/json" };
      if (corpo !== undefined) cabecalhos["content-type"] = "application/json";
      if (token) cabecalhos.authorization = `Bearer ${token}`;

      const controle = new AbortController();
      const temporizador = setTimeout(() => controle.abort(), tempoLimiteMs);
      try {
        let resposta;
        try {
          resposta = await fazerFetch(`${base}${caminho}${montarConsulta(consulta)}`, {
            method: metodo,
            headers: cabecalhos,
            body: corpo === undefined ? undefined : JSON.stringify(corpo),
            signal: controle.signal,
            mode: "cors",
            credentials: "omit",
            cache: "no-store",
          });
        } catch {
          throw new ErroDaApi({ tipo: controle.signal.aborted ? TIPOS_DE_ERRO.tempoEsgotado : TIPOS_DE_ERRO.rede });
        }

        const dados = await lerJson(resposta);
        if (controle.signal.aborted) throw new ErroDaApi({ tipo: TIPOS_DE_ERRO.tempoEsgotado });
        if (resposta.ok) return dados;
        if (resposta.status >= 500) throw new ErroDaApi({ tipo: TIPOS_DE_ERRO.servidor, status: resposta.status });
        throw new ErroDaApi({
          tipo: TIPOS_DE_ERRO.resposta,
          status: resposta.status,
          codigo: typeof dados?.erro === "string" ? dados.erro : "requisicao_invalida",
          mensagem: typeof dados?.mensagem === "string" ? dados.mensagem : null,
        });
      } finally {
        clearTimeout(temporizador);
      }
    },
  };
}
