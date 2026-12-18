import { describe, expect, it } from "vitest";
import { criarColecao } from "../../src/skins/colecao.js";
import { avisoDoPacote, criarLoja, lojaValida } from "../../src/skins/loja.js";
import { criarLojaNenhuma } from "../../src/skins/lojas/nenhuma.js";
import { visualDaColecao } from "../../src/skins/visual.js";
import { skinPorId } from "../../src/skins/catalogo.js";

function lojaFalsa(pacotesDoServidor) {
  let carregados = new Set();
  return {
    id: "falsa",
    vende: true,
    possuiPacote: (pacote) => carregados.has(pacote),
    abrirCompra: () => true,
    atualizarPosse: async () => {
      await new Promise((r) => setTimeout(r, 1));
      carregados = new Set(pacotesDoServidor);
    },
  };
}

function armazenamentoFalso() {
  const dados = new Map();
  return { getItem: (c) => dados.get(c) ?? null, setItem: (c, v) => dados.set(c, v), dados };
}

describe("loja", () => {
  it("a versão online não vende nada", async () => {
    const loja = criarLoja();
    expect(loja).toMatchObject({ id: "nenhuma", vende: false });
    expect(loja.possuiPacote("espaco")).toBe(false);
    expect(loja.abrirCompra("espaco")).toBe(false);
    await expect(loja.atualizarPosse()).resolves.toBeUndefined();
    expect(avisoDoPacote(loja, "Espaço")).toBe("pacote Espaço · à venda em breve");
  });

  it("adaptador incompleto cai na loja nenhuma", () => {
    expect(lojaValida({ id: "x", vende: true })).toBe(false);
    expect(criarLoja({ id: "x", vende: true }).id).toBe("nenhuma");
    expect(lojaValida(criarLojaNenhuma())).toBe(true);
  });

  it("a posse da loja só muda depois de atualizarPosse e nunca é salva", async () => {
    const loja = lojaFalsa(["espaco"]);
    const armazenamento = armazenamentoFalso();
    const colecao = criarColecao({ armazenamento, loja, lotes: [] });
    expect(colecao.possui("estrelas")).toBe(false);
    const pendente = loja.atualizarPosse();
    expect(colecao.possui("estrelas")).toBe(false);
    await pendente;
    expect(colecao.possui("estrelas")).toBe(true);
    expect(colecao.fonte("estrelas")).toBe("loja");
    expect(colecao.equipar("estrelas")).toBe(true);
    expect(visualDaColecao(colecao).tema).toBe(skinPorId("estrelas").visual);
    const salvo = JSON.parse(armazenamento.dados.get("rabisco-skins-v1"));
    expect(salvo.posse).toEqual({});
  });
});
