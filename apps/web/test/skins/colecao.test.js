import { describe, expect, it } from "vitest";
import { CHAVE_DAS_SKINS, criarColecao, estadoPadrao, possui } from "../../src/skins/colecao.js";
import { resolverVisual, visualDaColecao } from "../../src/skins/visual.js";
import { PADROES, skinPorId } from "../../src/skins/catalogo.js";
import { CHAVE_DO_PROGRESSO } from "../../src/nucleo/progresso.js";

function armazenamentoFalso(inicial = {}) {
  const dados = new Map(Object.entries(inicial));
  return {
    getItem: (chave) => dados.get(chave) ?? null,
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
    dados,
  };
}

const DIA = 24 * 60 * 60 * 1000;
const HOJE = new Date("2026-12-18T12:00:00").getTime();
const LOTES = [
  { lote: "teste-a", sal: "x", hashes: [], libera: { pacotes: ["espaco"] }, ate: "2027-01-17" },
  { lote: "teste-b", sal: "y", hashes: [], libera: { tudo: true }, ate: "2027-01-17", revogado: true },
  { lote: "teste-c", sal: "z", hashes: [], libera: { skins: ["meteoro"] }, ate: "2026-12-01" },
];

function colecaoCom(estado, extra = {}) {
  const armazenamento = armazenamentoFalso(
    estado === undefined ? {} : { [CHAVE_DAS_SKINS]: typeof estado === "string" ? estado : JSON.stringify(estado) }
  );
  return { colecao: criarColecao({ armazenamento, lotes: LOTES, relogio: () => HOJE, ...extra }), armazenamento };
}

const posseDe = (ref) => ({ fonte: "codigo", ref, em: "2026-12-18T12:00:00.000Z" });

describe("coleção de skins", () => {
  it("sem save começa com os padrões e só eles são seus", () => {
    const { colecao } = colecaoCom();
    expect(colecao.estado).toEqual(estadoPadrao());
    expect(colecao.possui("rabisco")).toBe(true);
    expect(colecao.possui("astronauta")).toBe(false);
    expect(visualDaColecao(colecao)).toEqual({
      personagem: PADROES.personagem.visual,
      borracha: PADROES.borracha.visual,
      tema: PADROES.tema.visual,
    });
  });

  it("JSON quebrado vira o padrão sem tocar no progresso do jogo", () => {
    const progresso = JSON.stringify({ desbloqueadas: 5 });
    const armazenamento = armazenamentoFalso({ [CHAVE_DAS_SKINS]: "{quebrado", [CHAVE_DO_PROGRESSO]: progresso });
    const colecao = criarColecao({ armazenamento, lotes: LOTES, relogio: () => HOJE });
    expect(colecao.estado).toEqual(estadoPadrao());
    colecao.equipar("caderno");
    expect(armazenamento.dados.get(CHAVE_DO_PROGRESSO)).toBe(progresso);
  });

  it("descarta entradas malformadas e guarda ids desconhecidos", () => {
    const { colecao } = colecaoCom({
      versao: 1,
      posse: { astronauta: "sim", meteoro: { fonte: "loja", ref: "x", em: "y" }, futura: posseDe("teste-a"), estrelas: posseDe("teste-a") },
      equipadas: { personagem: 3, borracha: "futura-borracha", tema: "estrelas" },
      resgatados: ["teste-a", 7, "teste-a"],
    });
    expect(Object.keys(colecao.estado.posse).sort()).toEqual(["estrelas", "futura"]);
    expect(colecao.estado.equipadas).toEqual({ personagem: "rabisco", borracha: "futura-borracha", tema: "estrelas" });
    expect(colecao.estado.resgatados).toEqual(["teste-a"]);
    expect(colecao.possui("futura")).toBe(false);
    expect(visualDaColecao(colecao).borracha).toBe(PADROES.borracha.visual);
    expect(visualDaColecao(colecao).tema).toBe(skinPorId("estrelas").visual);
  });

  it("lote revogado ou vencido tira a posse", () => {
    const { colecao } = colecaoCom({
      versao: 1,
      posse: { astronauta: posseDe("teste-a"), estrelas: posseDe("teste-b"), meteoro: posseDe("teste-c") },
      equipadas: { personagem: "astronauta", borracha: "meteoro", tema: "estrelas" },
      resgatados: [],
    });
    expect(colecao.possui("astronauta")).toBe(true);
    expect(colecao.possui("estrelas")).toBe(false);
    expect(colecao.possui("meteoro")).toBe(false);
    expect(colecao.possui("fantasma")).toBe(false);
  });

  it("a posse por código vence no fim do dia de ate", () => {
    const estado = { ...estadoPadrao(), posse: { astronauta: posseDe("teste-a") } };
    const fim = new Date("2027-01-17T23:59:59").getTime();
    expect(possui(estado, "astronauta", { lotes: LOTES, agora: fim })).toBe(true);
    expect(possui(estado, "astronauta", { lotes: LOTES, agora: fim + DIA })).toBe(false);
    expect(possui(estado, "astronauta", { lotes: [], agora: HOJE })).toBe(false);
  });

  it("equipada sem posse volta ao padrão e a escolha continua salva", () => {
    const { colecao, armazenamento } = colecaoCom({
      versao: 1,
      posse: { astronauta: posseDe("teste-c") },
      equipadas: { personagem: "astronauta", borracha: "classica", tema: "caderno" },
      resgatados: ["teste-c"],
    });
    expect(visualDaColecao(colecao).personagem).toBe(PADROES.personagem.visual);
    expect(colecao.equipada("personagem")).toBe("astronauta");
    expect(colecao.equipar("astronauta")).toBe(false);
    expect(armazenamento.dados.get(CHAVE_DAS_SKINS)).toContain('"personagem":"astronauta"');
  });

  it("registrar um resgate dá posse, equipa só o que é seu e salva", () => {
    const { colecao, armazenamento } = colecaoCom();
    const novas = colecao.registrarResgate("teste-a", ["astronauta", "meteoro", "estrelas"]);
    expect(novas).toEqual(["astronauta", "meteoro", "estrelas"]);
    expect(colecao.jaResgatado("teste-a")).toBe(true);
    expect(colecao.equipar("meteoro")).toBe(true);
    const salvo = JSON.parse(armazenamento.dados.get(CHAVE_DAS_SKINS));
    expect(salvo.posse.meteoro).toMatchObject({ fonte: "codigo", ref: "teste-a" });
    expect(salvo.equipadas.borracha).toBe("meteoro");
    expect(colecao.registrarResgate("teste-a", ["astronauta"])).toEqual([]);
  });

  it("resolverVisual é puro sobre o estado", () => {
    const estado = {
      ...estadoPadrao(),
      posse: { meteoro: posseDe("teste-a") },
      equipadas: { personagem: "rabisco", borracha: "meteoro", tema: "caderno" },
    };
    const antes = JSON.stringify(estado);
    const visual = resolverVisual(estado, { lotes: LOTES, agora: HOJE });
    expect(visual.borracha).toBe(skinPorId("meteoro").visual);
    expect(JSON.stringify(estado)).toBe(antes);
  });
});
