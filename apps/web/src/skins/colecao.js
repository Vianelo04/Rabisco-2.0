import { CATEGORIAS, PADROES, SKINS, skinPorId } from "./catalogo.js";
import { LOTES, fimDaValidade, situacaoDoLote } from "./codigos.js";
import { criarLoja } from "./loja.js";

export const CHAVE_DAS_SKINS = "rabisco-skins-v1";

const FONTES_SALVAS = ["codigo"];

export function estadoPadrao() {
  return {
    versao: 1,
    posse: {},
    equipadas: Object.fromEntries(CATEGORIAS.map((c) => [c, PADROES[c].id])),
    resgatados: [],
  };
}

function armazenamentoDoNavegador() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

const ehObjeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const ehTexto = (v) => typeof v === "string" && v.length > 0;

function entradaValida(entrada) {
  return ehObjeto(entrada) && FONTES_SALVAS.includes(entrada.fonte) && ehTexto(entrada.ref) && ehTexto(entrada.em);
}

export function normalizarEstado(bruto) {
  const estado = estadoPadrao();
  if (!ehObjeto(bruto) || bruto.versao !== 1) return estado;
  if (ehObjeto(bruto.posse))
    for (const [id, entrada] of Object.entries(bruto.posse))
      if (entradaValida(entrada)) estado.posse[id] = { fonte: entrada.fonte, ref: entrada.ref, em: entrada.em };
  if (ehObjeto(bruto.equipadas)) for (const c of CATEGORIAS) if (ehTexto(bruto.equipadas[c])) estado.equipadas[c] = bruto.equipadas[c];
  if (Array.isArray(bruto.resgatados)) estado.resgatados = [...new Set(bruto.resgatados.filter(ehTexto))];
  return estado;
}

export function fonteDaPosse(estado, id, { catalogo = SKINS, lotes = LOTES, loja, agora = Date.now() } = {}) {
  const skin = skinPorId(id, catalogo);
  if (!skin) return null;
  if (skin.gratis) return "gratis";
  const entrada = estado.posse[id];
  if (entrada?.fonte === "codigo") {
    const lote = lotes.find((l) => l.lote === entrada.ref);
    if (situacaoDoLote(lote, agora) === "ativo") return "codigo";
  }
  if (skin.pacote && loja?.possuiPacote(skin.pacote)) return "loja";
  return null;
}

export function possui(estado, id, contexto) {
  return fonteDaPosse(estado, id, contexto) !== null;
}

export function criarColecao({
  armazenamento,
  chave = CHAVE_DAS_SKINS,
  catalogo = SKINS,
  lotes = LOTES,
  loja = criarLoja(),
  relogio = () => Date.now(),
} = {}) {
  const local = () => armazenamento ?? armazenamentoDoNavegador();

  function ler() {
    try {
      const bruto = local()?.getItem(chave);
      if (bruto) return normalizarEstado(JSON.parse(bruto));
    } catch {}
    return estadoPadrao();
  }

  function gravar(estado) {
    try {
      local()?.setItem(chave, JSON.stringify(estado));
    } catch {}
  }

  const contexto = () => ({ catalogo, lotes, loja, agora: relogio() });

  return {
    estado: ler(),
    catalogo,
    lotes,
    loja,

    contexto,

    recarregar() {
      this.estado = ler();
      return this.estado;
    },

    possui(id) {
      return possui(this.estado, id, contexto());
    },

    fonte(id) {
      return fonteDaPosse(this.estado, id, contexto());
    },

    equipada(categoria) {
      return this.estado.equipadas[categoria];
    },

    equipar(id) {
      const skin = skinPorId(id, catalogo);
      if (!skin || !this.possui(id)) return false;
      this.estado.equipadas[skin.categoria] = id;
      gravar(this.estado);
      return true;
    },

    jaResgatado(lote) {
      return this.estado.resgatados.includes(lote);
    },

    registrarResgate(lote, ids, quando = new Date(relogio()).toISOString()) {
      const novas = [];
      const novo = lotes.find((l) => l.lote === lote);
      for (const id of ids) {
        const fonte = this.fonte(id);
        if (fonte === "gratis") continue;
        if (fonte === "codigo") {
          const atual = lotes.find((l) => l.lote === this.estado.posse[id].ref);
          if (!novo || fimDaValidade(atual) >= fimDaValidade(novo)) continue;
        }
        if (!fonte) novas.push(id);
        this.estado.posse[id] = { fonte: "codigo", ref: lote, em: quando };
      }
      if (!this.jaResgatado(lote)) this.estado.resgatados.push(lote);
      gravar(this.estado);
      return novas;
    },
  };
}

export const colecao = criarColecao();
