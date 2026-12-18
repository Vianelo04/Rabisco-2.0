import { execFileSync, spawnSync } from "node:child_process";
import { describe, expect, it } from "vitest";
import { criarColecao } from "../apps/web/src/skins/colecao.js";
import { resgatarCodigo } from "../apps/web/src/skins/resgate.js";

const SCRIPT = new URL("./criar-codigo-de-skin.mjs", import.meta.url).pathname;
const ATE = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

function rodar(...args) {
  const saida = execFileSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
  const linhas = saida.split("\n");
  const codigos = linhas.filter((l) => /^[A-Z]+-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(l));
  const entrada = JSON.parse(linhas.find((l) => l.startsWith("{")).replace(/,$/, ""));
  return { codigos, entrada };
}

function armazenamentoFalso() {
  const dados = new Map();
  return { getItem: (c) => dados.get(c) ?? null, setItem: (c, v) => dados.set(c, v) };
}

describe("script de códigos", () => {
  it("imprime códigos que resgatam com a linha impressa", async () => {
    const { codigos, entrada } = rodar("--lote", "teste-script", "--pacote", "espaco", "--quantidade", "2", "--ate", ATE);
    expect(codigos).toHaveLength(2);
    expect(entrada).toMatchObject({ lote: "teste-script", libera: { pacotes: ["espaco"] }, ate: ATE });
    expect(entrada.hashes).toHaveLength(2);
    const lotes = [entrada];
    const colecao = criarColecao({ armazenamento: armazenamentoFalso(), lotes });
    const r = await resgatarCodigo(codigos[1], { colecao, lotes });
    expect(r.ok).toBe(true);
    expect(colecao.possui("estrelas")).toBe(true);
  });

  it("falha sem --ate, sem o que liberar ou com nome de lote estranho", () => {
    for (const args of [
      ["--lote", "teste-x", "--pacote", "espaco"],
      ["--lote", "teste-x", "--ate", ATE],
      ["--lote", "Fulano de Tal", "--tudo", "--ate", ATE],
      ["--lote", "teste-x", "--tudo", "--ate", "2020-01-01"],
    ]) {
      const r = spawnSync(process.execPath, [SCRIPT, ...args], { encoding: "utf8" });
      expect(r.status).not.toBe(0);
      expect(r.stdout).toBe("");
    }
  });

  it("dois lotes têm sais diferentes", () => {
    const a = rodar("--lote", "teste-a", "--tudo", "--ate", ATE).entrada;
    const b = rodar("--lote", "teste-b", "--tudo", "--ate", ATE).entrada;
    expect(a.sal).not.toBe(b.sal);
    expect(a.libera).toEqual({ tudo: true });
  });
});
