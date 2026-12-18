import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { SKINS, skinPorId } from "../../src/skins/catalogo.js";
import { LIMITE_DE_LOTES_ATIVOS, LOTES, lotesAtivos, situacaoDoLote, skinsDoLote } from "../../src/skins/codigos.js";
import {
  ALFABETO,
  PREFIXO,
  formatarCodigo,
  hashDoCodigo,
  normalizarCodigo,
  sortearCorpo,
  sortearSal,
} from "../../src/skins/hashDoCodigo.js";
import { MENSAGENS, resgatarCodigo } from "../../src/skins/resgate.js";
import { criarColecao } from "../../src/skins/colecao.js";
import { visualDaColecao } from "../../src/skins/visual.js";

const HOJE = new Date("2026-12-18T12:00:00").getTime();
const RAIZ = new URL("../../../../", import.meta.url).pathname;

function armazenamentoFalso() {
  const dados = new Map();
  return { getItem: (c) => dados.get(c) ?? null, setItem: (c, v) => dados.set(c, v), dados };
}

async function loteDeTeste(nome, libera, extra = {}) {
  const sal = sortearSal();
  const corpos = [sortearCorpo(), sortearCorpo()];
  const hashes = await Promise.all(corpos.map((c) => hashDoCodigo(c, sal)));
  return { lote: { lote: nome, sal, hashes, libera, ate: "2027-01-17", ...extra }, codigos: corpos.map(formatarCodigo) };
}

describe("formato do código", () => {
  it("tem 31 letras e números sem os que confundem", () => {
    expect(ALFABETO).toHaveLength(31);
    for (const c of "01OIL") expect(ALFABETO).not.toContain(c);
  });

  it("aceita hífen, travessão, espaço, ponto, minúsculas e sem o prefixo", () => {
    const corpo = sortearCorpo();
    const [a, b] = [corpo.slice(0, 4), corpo.slice(4)];
    const variantes = [
      `${PREFIXO}-${a}-${b}`,
      `${PREFIXO}-${a}-${b}`.toLowerCase(),
      `${PREFIXO} — ${a} – ${b}`,
      `  ${PREFIXO}.${a}.${b} `,
      `${a}-${b}`,
      `${a}${b}`.toLowerCase(),
      `${a} ${b}`.normalize("NFKC").replace(/[A-Z0-9]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0xfee0)),
    ];
    for (const v of variantes) expect(normalizarCodigo(v)).toBe(corpo);
  });

  it("recusa tamanho errado e letras fora do alfabeto", () => {
    const corpo = sortearCorpo();
    for (const v of [corpo.slice(1), corpo + "A", "O" + corpo.slice(1), "1" + corpo.slice(1), "", "rabisco"])
      expect(normalizarCodigo(v)).toBeNull();
  });

  it("sorteia sem viés e só com o alfabeto", () => {
    const contagem = new Map();
    for (let i = 0; i < 4000; i++) for (const c of sortearCorpo()) contagem.set(c, (contagem.get(c) ?? 0) + 1);
    expect([...contagem.keys()].sort().join("")).toBe([...ALFABETO].sort().join(""));
    const media = 32000 / 31;
    for (const n of contagem.values()) expect(Math.abs(n - media)).toBeLessThan(media * 0.2);
  });
});

describe("resgate", () => {
  const ESPACO = ["astronauta", "meteoro", "estrelas"];

  async function cenario() {
    const ativo = await loteDeTeste("lote-a", { pacotes: ["espaco"] });
    const pacote = await loteDeTeste("lote-b", { pacotes: ["espaco"] });
    const avulso = await loteDeTeste("lote-c", { skins: ["meteoro"] });
    const revogado = await loteDeTeste("lote-d", { pacotes: ["espaco"] }, { revogado: true });
    const vencido = await loteDeTeste("lote-e", { pacotes: ["espaco"] }, { ate: "2026-12-01" });
    const lotes = [ativo, pacote, avulso, revogado, vencido].map((l) => l.lote);
    const colecao = criarColecao({ armazenamento: armazenamentoFalso(), lotes, relogio: () => HOJE });
    const resgatar = (texto, extra = {}) => resgatarCodigo(texto, { colecao, lotes, agora: HOJE, ...extra });
    return { ativo, pacote, avulso, revogado, vencido, colecao, resgatar };
  }

  it("dá as mensagens de vazio, formato e https", async () => {
    const { resgatar, ativo } = await cenario();
    expect((await resgatar("   ")).mensagem).toBe(MENSAGENS.vazio);
    expect((await resgatar("abc")).mensagem).toBe(MENSAGENS.formato);
    expect(MENSAGENS.formato).toBe("Os códigos têm o formato RABISCO-XXXX-XXXX.");
    expect((await resgatar(ativo.codigos[0], { subtle: null })).mensagem).toBe(MENSAGENS.https);
  });

  it("resgata o código certo, libera o pacote e diz o que liberou", async () => {
    const { resgatar, ativo, colecao } = await cenario();
    const r = await resgatar(ativo.codigos[1].toLowerCase());
    expect(r.ok).toBe(true);
    expect(r.novas).toEqual(ESPACO);
    expect(r.mensagem).toBe("Código resgatado! Agora são suas: Astronauta, Borracha Meteoro e Caderno das Estrelas.");
    expect(ESPACO.every((id) => colecao.possui(id))).toBe(true);
    expect(colecao.equipar("estrelas")).toBe(true);
    expect(visualDaColecao(colecao).tema).toBe(SKINS.find((s) => s.id === "estrelas").visual);
  });

  it("separa código errado, revogado, vencido e já usado", async () => {
    const { resgatar, ativo, revogado, vencido } = await cenario();
    let errado = sortearCorpo();
    while (ativo.codigos.includes(formatarCodigo(errado))) errado = sortearCorpo();
    expect((await resgatar(errado)).mensagem).toBe(MENSAGENS.naoAchado);
    expect((await resgatar(revogado.codigos[0])).mensagem).toBe("Esse código não vale mais.");
    expect((await resgatar(vencido.codigos[0])).mensagem).toBe("Esse código venceu.");
    expect((await resgatar(ativo.codigos[0])).ok).toBe(true);
    expect((await resgatar(ativo.codigos[0])).mensagem).toBe("Esse código já foi resgatado neste aparelho.");
    expect((await resgatar(ativo.codigos[1])).mensagem).toBe(MENSAGENS.jaUsado);
  });

  it("um lote já resgatado libera o que faltar", async () => {
    const { resgatar, avulso, pacote, colecao } = await cenario();
    expect((await resgatar(avulso.codigos[0])).novas).toEqual(["meteoro"]);
    const r = await resgatar(pacote.codigos[0]);
    expect(r.novas).toEqual(["astronauta", "estrelas"]);
    colecao.estado.posse = {};
    const de_novo = await resgatar(pacote.codigos[1]);
    expect(de_novo.ok).toBe(true);
    expect(de_novo.novas).toEqual(ESPACO);
  });

  it("a posse por código some quando o lote é revogado ou vence", async () => {
    const { ativo } = await cenario();
    const armazenamento = armazenamentoFalso();
    const lotes = [ativo.lote];
    const colecao = criarColecao({ armazenamento, lotes, relogio: () => HOJE });
    await resgatarCodigo(ativo.codigos[0], { colecao, lotes, agora: HOJE });
    expect(colecao.possui("astronauta")).toBe(true);
    const revogada = criarColecao({ armazenamento, lotes: [{ ...ativo.lote, revogado: true }], relogio: () => HOJE });
    expect(revogada.possui("astronauta")).toBe(false);
    const depois = criarColecao({ armazenamento, lotes, relogio: () => new Date("2027-01-18T00:00:01").getTime() });
    expect(depois.possui("astronauta")).toBe(false);
  });
});

describe("tabela de códigos do jogo", () => {
  it("tem lotes bem formados, sais diferentes e no máximo 5 ativos", () => {
    expect(lotesAtivos(LOTES, HOJE).length).toBeLessThanOrEqual(LIMITE_DE_LOTES_ATIVOS);
    expect(lotesAtivos(LOTES).length).toBeLessThanOrEqual(LIMITE_DE_LOTES_ATIVOS);
    expect(new Set(LOTES.map((l) => l.lote)).size).toBe(LOTES.length);
    expect(new Set(LOTES.map((l) => l.sal)).size).toBe(LOTES.length);
    for (const lote of LOTES) {
      expect(lote.lote).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(lote.sal).toMatch(/^[0-9a-f]{32}$/);
      expect(lote.hashes.every((h) => /^[0-9a-f]{64}$/.test(h))).toBe(true);
      expect(lote.ate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(Object.keys(lote).every((k) => ["lote", "sal", "hashes", "libera", "ate", "revogado"].includes(k))).toBe(true);
      expect(skinsDoLote(lote, SKINS).length).toBeGreaterThan(0);
    }
  });

  it("os lotes de teste valem 30 dias a partir de 18/12/2026", () => {
    for (const nome of ["teste-01", "teste-02", "teste-03"]) {
      const lote = LOTES.find((l) => l.lote === nome);
      expect(lote.ate).toBe("2027-01-17");
      expect(situacaoDoLote(lote, HOJE)).toBe("ativo");
      expect(lote.hashes).toHaveLength(3);
    }
    expect(
      skinsDoLote(
        LOTES.find((l) => l.lote === "teste-01"),
        SKINS
      )
    ).toEqual(["astronauta", "meteoro", "estrelas"]);
    expect(LOTES.find((l) => l.lote === "teste-03").libera).toEqual({ pacotes: ["espaco"] });
  });

  it("nenhum lote do jogo libera tudo, então um pacote novo não sai de graça com código antigo", () => {
    const novo = { ...skinPorId("astronauta"), id: "pacote-novo-boneco", pacote: "pacote-novo" };
    for (const lote of LOTES) {
      expect(lote.libera.tudo).toBeUndefined();
      expect(skinsDoLote(lote, [...SKINS, novo])).not.toContain("pacote-novo-boneco");
    }
  });
});

describe("nenhum código vaza no repositório", () => {
  const PASTAS = ["apps", "packages", "docs", "scripts"];
  const IGNORAR = new Set(["node_modules", "dist", "coverage", ".git"]);
  const SEP = "[\\s\\-\\u2010-\\u2015\\u2212.\\u00b7]*";
  const LETRA = `[${ALFABETO}]`;
  const PADRAO = new RegExp(`\\b${PREFIXO}${SEP}(${LETRA}{4})${SEP}(${LETRA}{4})\\b`, "gi");

  function arquivos(pasta) {
    const lista = [];
    for (const nome of readdirSync(pasta)) {
      if (IGNORAR.has(nome)) continue;
      const caminho = join(pasta, nome);
      if (statSync(caminho).isDirectory()) lista.push(...arquivos(caminho));
      else if (!/\.(png|jpg|jpeg|webp|ico|wasm|woff2?)$/i.test(nome)) lista.push(caminho);
    }
    return lista;
  }

  it("só aparece o modelo RABISCO-XXXX-XXXX", () => {
    const todos = [...PASTAS.flatMap((p) => arquivos(join(RAIZ, p))), join(RAIZ, "README.md")];
    expect(todos.length).toBeGreaterThan(50);
    const achados = [];
    for (const caminho of todos) {
      const texto = readFileSync(caminho, "utf8");
      for (const m of texto.matchAll(PADRAO)) if (`${m[1]}${m[2]}`.toUpperCase() !== "XXXXXXXX") achados.push(`${caminho}: ${m[0]}`);
    }
    expect(achados).toEqual([]);
  });
});
