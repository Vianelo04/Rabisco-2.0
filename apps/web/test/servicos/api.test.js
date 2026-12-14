import { describe, expect, it } from "vitest";
import { ErroDaApi, TIPOS_DE_ERRO, criarClienteDaApi, normalizarUrlBase } from "../../src/servicos/api.js";
import { criarFetchFalso, respostaJson } from "./fetchFalso.js";

const URL_BASE = "https://api.exemplo.com/api/v1";

async function capturar(promessa) {
  try {
    await promessa;
  } catch (erro) {
    return erro;
  }
  throw new Error("esperava erro");
}

describe("cliente da API", () => {
  it("normaliza a URL base", () => {
    expect(normalizarUrlBase(" https://api.exemplo.com/api/v1/ ")).toBe(URL_BASE);
    expect(normalizarUrlBase(undefined)).toBe("");
  });

  it("fica em modo offline sem URL", async () => {
    const { fetch, chamadas } = criarFetchFalso(() => respostaJson(200, {}));
    const api = criarClienteDaApi({ urlBase: "", fetch });
    expect(api.configurada).toBe(false);
    const erro = await capturar(api.requisitar("/saude"));
    expect(erro).toBeInstanceOf(ErroDaApi);
    expect(erro.tipo).toBe(TIPOS_DE_ERRO.offline);
    expect(erro.apiIndisponivel).toBe(true);
    expect(chamadas).toHaveLength(0);
  });

  it("envia JSON, token e consulta", async () => {
    const { fetch, chamadas } = criarFetchFalso(() => respostaJson(201, { ok: true }));
    const api = criarClienteDaApi({ urlBase: `${URL_BASE}/`, fetch });
    const dados = await api.requisitar("/partidas", {
      metodo: "POST",
      corpo: { faseId: "portugues" },
      token: "abc",
      consulta: { a: 1, b: undefined, c: "" },
    });
    expect(dados).toEqual({ ok: true });
    const [chamada] = chamadas;
    expect(chamada.url).toBe(`${URL_BASE}/partidas?a=1`);
    expect(chamada.metodo).toBe("POST");
    expect(chamada.cabecalhos).toEqual({ accept: "application/json", "content-type": "application/json", authorization: "Bearer abc" });
    expect(chamada.corpo).toEqual({ faseId: "portugues" });
    expect(chamada.opcoes.credentials).toBe("omit");
  });

  it("não envia content-type sem corpo", async () => {
    const { fetch, chamadas } = criarFetchFalso(() => respostaJson(200, {}));
    await criarClienteDaApi({ urlBase: URL_BASE, fetch }).requisitar("/saude");
    expect(chamadas[0].cabecalhos).toEqual({ accept: "application/json" });
    expect(chamadas[0].opcoes.body).toBeUndefined();
  });

  it("transforma respostas 4xx em erro tipado com código e mensagem da API", async () => {
    const { fetch } = criarFetchFalso(() => respostaJson(422, { erro: "tempo_abaixo_do_minimo", mensagem: "Rápido demais." }));
    const erro = await capturar(criarClienteDaApi({ urlBase: URL_BASE, fetch }).requisitar("/x"));
    expect(erro).toMatchObject({ tipo: TIPOS_DE_ERRO.resposta, status: 422, codigo: "tempo_abaixo_do_minimo", message: "Rápido demais." });
    expect(erro.apiIndisponivel).toBe(false);
  });

  it("usa mensagem padrão quando a resposta de erro não é JSON", async () => {
    const { fetch } = criarFetchFalso(() => new Response("oops", { status: 404 }));
    const erro = await capturar(criarClienteDaApi({ urlBase: URL_BASE, fetch }).requisitar("/x"));
    expect(erro).toMatchObject({ tipo: TIPOS_DE_ERRO.resposta, status: 404, codigo: "requisicao_invalida" });
  });

  it("trata 5xx como servidor indisponível", async () => {
    const { fetch } = criarFetchFalso(() => respostaJson(503, { erro: "erro_interno" }));
    const erro = await capturar(criarClienteDaApi({ urlBase: URL_BASE, fetch }).requisitar("/x"));
    expect(erro).toMatchObject({ tipo: TIPOS_DE_ERRO.servidor, status: 503 });
    expect(erro.apiIndisponivel).toBe(true);
  });

  it("trata falha de rede", async () => {
    const fetch = async () => {
      throw new TypeError("Failed to fetch");
    };
    const erro = await capturar(criarClienteDaApi({ urlBase: URL_BASE, fetch }).requisitar("/x"));
    expect(erro.tipo).toBe(TIPOS_DE_ERRO.rede);
  });

  it("cancela a requisição quando passa do tempo limite", async () => {
    let sinal;
    const fetch = (_url, { signal }) =>
      new Promise((_resolver, rejeitar) => {
        sinal = signal;
        signal.addEventListener("abort", () => rejeitar(new DOMException("cancelada", "AbortError")));
      });
    const erro = await capturar(criarClienteDaApi({ urlBase: URL_BASE, fetch, tempoLimiteMs: 10 }).requisitar("/x"));
    expect(erro.tipo).toBe(TIPOS_DE_ERRO.tempoEsgotado);
    expect(sinal.aborted).toBe(true);
  });
});
