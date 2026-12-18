import { parseArgs } from "node:util";
import { PACOTES, SKINS, skinPorId } from "../apps/web/src/skins/catalogo.js";
import { formatarCodigo, hashDoCodigo, sortearCorpo, sortearSal } from "../apps/web/src/skins/hashDoCodigo.js";

const USO = `uso: npm run criar-codigo -- --lote teste-01 (--pacote espaco | --skin astronauta | --tudo) --quantidade 3 --ate AAAA-MM-DD`;
const MAXIMO = 200;

function falhar(mensagem) {
  process.stderr.write(`${mensagem}\n${USO}\n`);
  process.exit(1);
}

function lerOpcoes() {
  try {
    return parseArgs({
      options: {
        lote: { type: "string" },
        pacote: { type: "string", multiple: true },
        skin: { type: "string", multiple: true },
        tudo: { type: "boolean" },
        quantidade: { type: "string", default: "1" },
        ate: { type: "string" },
      },
    }).values;
  } catch (erro) {
    return falhar(erro.message);
  }
}

function dataValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto ?? "")) return false;
  const data = new Date(`${texto}T00:00:00Z`);
  return !Number.isNaN(data.getTime()) && data.toISOString().startsWith(texto);
}

const opcoes = lerOpcoes();
if (!opcoes.lote || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(opcoes.lote)) falhar("--lote precisa de um nome neutro, como teste-01.");
if (!dataValida(opcoes.ate)) falhar("--ate é obrigatório, no formato AAAA-MM-DD.");
if (new Date(`${opcoes.ate}T23:59:59.999`).getTime() < Date.now()) falhar("--ate já passou.");

const pacotes = opcoes.pacote ?? [];
const skins = opcoes.skin ?? [];
const escolhas = [opcoes.tudo, pacotes.length > 0, skins.length > 0].filter(Boolean).length;
if (escolhas !== 1) falhar("Escolha um: --pacote, --skin ou --tudo.");
for (const p of pacotes) if (!PACOTES[p]) falhar(`Pacote desconhecido: ${p}.`);
for (const s of skins) if (!skinPorId(s) || skinPorId(s).gratis) falhar(`Skin desconhecida ou grátis: ${s}.`);

const quantidade = Number(opcoes.quantidade);
if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > MAXIMO) falhar(`--quantidade vai de 1 a ${MAXIMO}.`);

const libera = opcoes.tudo ? { tudo: true } : pacotes.length ? { pacotes } : { skins };
const sal = sortearSal();
const corpos = new Set();
while (corpos.size < quantidade) corpos.add(sortearCorpo());
const hashes = [];
for (const corpo of corpos) hashes.push(await hashDoCodigo(corpo, sal));

const nomes = opcoes.tudo
  ? "todas as skins pagas"
  : SKINS.filter((s) => !s.gratis && (pacotes.includes(s.pacote) || skins.includes(s.id)))
      .map((s) => s.nome)
      .join(", ");

process.stdout.write(`Códigos do lote ${opcoes.lote} (${nomes}, valem até ${opcoes.ate}). Guarde agora, eles não aparecem de novo:\n`);
for (const corpo of corpos) process.stdout.write(`${formatarCodigo(corpo)}\n`);
process.stdout.write(`\nCole esta linha na lista LOTES de apps/web/src/skins/codigos.js:\n`);
process.stdout.write(`${JSON.stringify({ lote: opcoes.lote, sal, hashes, libera, ate: opcoes.ate })},\n`);
