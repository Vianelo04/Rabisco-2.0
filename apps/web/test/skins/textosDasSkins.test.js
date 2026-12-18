import { describe, expect, it } from "vitest";
import { CHAVE_DAS_SKINS, criarColecao } from "../../src/skins/colecao.js";
import { ABAS_DE_SKINS, amostrasDaSkin, cartoesDaCategoria } from "../../src/interface/textosDasSkins.js";
import { SKINS, skinPorId } from "../../src/skins/catalogo.js";

const HOJE = new Date("2026-12-18T12:00:00").getTime();
const LOTES = [{ lote: "teste-a", sal: "x", hashes: [], libera: { pacotes: ["espaco"] }, ate: "2027-01-17" }];

function colecaoCom(estado) {
  const dados = new Map(estado ? [[CHAVE_DAS_SKINS, JSON.stringify(estado)]] : []);
  const armazenamento = { getItem: (c) => dados.get(c) ?? null, setItem: (c, v) => dados.set(c, String(v)) };
  return criarColecao({ armazenamento, lotes: LOTES, relogio: () => HOJE });
}

const porId = (cartoes) => Object.fromEntries(cartoes.map((c) => [c.id, c]));

describe("cartões da folha de skins", () => {
  it("tem uma aba por categoria do catálogo", () => {
    expect(ABAS_DE_SKINS.map((a) => a.id)).toEqual(["personagem", "borracha", "tema"]);
  });

  it("sem código o padrão está equipado e o pacote aparece bloqueado, à venda em breve e pedindo código", () => {
    const cartoes = porId(cartoesDaCategoria(colecaoCom(), "personagem"));
    expect(cartoes.rabisco).toMatchObject({ estado: "equipada", rotuloDoEstado: "equipada", pacote: "grátis", podeEquipar: false });
    expect(cartoes.astronauta).toMatchObject({
      estado: "bloqueada",
      podeEquipar: false,
      pedeCodigo: true,
      pacote: "pacote Espaço · à venda em breve",
    });
  });

  it("com o pacote resgatado a skin fica sua, pode ser equipada e depois aparece equipada", () => {
    const posse = { fonte: "codigo", ref: "teste-a", em: "2026-12-18T12:00:00.000Z" };
    const colecao = colecaoCom({
      versao: 1,
      posse: { astronauta: posse, meteoro: posse, estrelas: posse },
      equipadas: { personagem: "rabisco", borracha: "classica", tema: "caderno" },
      resgatados: ["teste-a"],
    });
    const antes = porId(cartoesDaCategoria(colecao, "borracha"));
    expect(antes.meteoro).toMatchObject({ estado: "sua", podeEquipar: true, pedeCodigo: false, pacote: "pacote Espaço" });
    expect(colecao.equipar("meteoro")).toBe(true);
    const depois = porId(cartoesDaCategoria(colecao, "borracha"));
    expect(depois.meteoro.estado).toBe("equipada");
    expect(depois.classica).toMatchObject({ estado: "sua", podeEquipar: true });
  });

  it("categoria desconhecida não gera cartões", () => {
    expect(cartoesDaCategoria(colecaoCom(), "chapeu")).toEqual([]);
  });

  it("toda skin do catálogo tem amostras de cor em hexadecimal", () => {
    for (const skin of SKINS) {
      const amostras = amostrasDaSkin(skin);
      expect(amostras.length).toBeGreaterThan(0);
      for (const cor of amostras) expect(cor).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(amostrasDaSkin(skinPorId("estrelas"))).toHaveLength(4);
  });
});
