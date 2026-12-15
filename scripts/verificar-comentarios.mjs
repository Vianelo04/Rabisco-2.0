import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, extname } from "node:path";
import { parse } from "acorn";

const RAIZ = new URL("..", import.meta.url).pathname;
const PASTAS = ["apps", "packages", "scripts"];
const IGNORAR = new Set(["node_modules", "dist", "coverage"]);
const EXTENSOES = new Set([".js", ".mjs"]);

function arquivos(pasta) {
  const lista = [];
  for (const nome of readdirSync(pasta)) {
    if (IGNORAR.has(nome)) continue;
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) lista.push(...arquivos(caminho));
    else if (EXTENSOES.has(extname(nome))) lista.push(caminho);
  }
  return lista;
}

function comentariosEm(caminho) {
  const encontrados = [];
  const codigo = readFileSync(caminho, "utf8");
  parse(codigo, {
    ecmaVersion: "latest",
    sourceType: "module",
    allowHashBang: true,
    locations: true,
    onComment: (_bloco, _texto, _inicio, _fim, local) => encontrados.push(local.line),
  });
  return encontrados;
}

const problemas = [];
for (const pasta of PASTAS) {
  let lista;
  try {
    lista = arquivos(join(RAIZ, pasta));
  } catch {
    continue;
  }
  for (const caminho of lista) {
    for (const linha of comentariosEm(caminho)) problemas.push(`${relative(RAIZ, caminho)}:${linha}`);
  }
}

if (problemas.length) {
  console.error("Comentários encontrados (o projeto não usa comentários no código):");
  for (const p of problemas) console.error("  " + p);
  process.exit(1);
}
console.log("Nenhum comentário no código.");
