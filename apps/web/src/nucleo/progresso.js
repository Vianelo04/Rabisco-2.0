export const CHAVE_DO_PROGRESSO = "rabisco-progresso-v1";

function padrao() {
  return { desbloqueadas: 1, recordes: {}, dificuldade: "medio", aberturas: [] };
}

function armazenamentoDoNavegador() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function normalizar(bruto) {
  const dados = { ...padrao(), ...(bruto && typeof bruto === "object" ? bruto : {}) };
  if (!Number.isInteger(dados.desbloqueadas) || dados.desbloqueadas < 1) dados.desbloqueadas = 1;
  if (!dados.recordes || typeof dados.recordes !== "object") dados.recordes = {};
  if (!Array.isArray(dados.aberturas)) dados.aberturas = [];
  return dados;
}

export function criarProgresso({ armazenamento, chave = CHAVE_DO_PROGRESSO } = {}) {
  const local = () => armazenamento ?? armazenamentoDoNavegador();

  function ler() {
    try {
      const bruto = local()?.getItem(chave);
      if (bruto) return normalizar(JSON.parse(bruto));
    } catch {}
    return padrao();
  }

  function gravar(dados) {
    try {
      local()?.setItem(chave, JSON.stringify(dados));
    } catch {}
  }

  return {
    dados: ler(),

    get desbloqueadas() {
      return this.dados.desbloqueadas;
    },

    get dificuldade() {
      return this.dados.dificuldade ?? "medio";
    },

    set dificuldade(id) {
      this.dados.dificuldade = id;
      gravar(this.dados);
    },

    recorde(faseId, difId) {
      return this.dados.recordes?.[faseId]?.[difId] ?? null;
    },

    concluir(indiceFase, faseId, difId, tempo) {
      this.dados.desbloqueadas = Math.max(this.dados.desbloqueadas, indiceFase + 2);
      this.dados.recordes ??= {};
      this.dados.recordes[faseId] ??= {};
      const anterior = this.dados.recordes[faseId][difId];
      const novo = anterior == null || tempo < anterior;
      if (novo) this.dados.recordes[faseId][difId] = tempo;
      gravar(this.dados);
      return novo;
    },

    faseConcluida(faseId) {
      return Object.values(this.dados.recordes?.[faseId] ?? {}).some((t) => typeof t === "number");
    },

    faseLiberada(fases, indice) {
      if (!fases[indice]) return false;
      if (indice === 0 || indice < this.desbloqueadas) return true;
      return this.faseConcluida(fases[indice].id) || this.faseConcluida(fases[indice - 1].id);
    },

    aberturaVista(capituloId) {
      return this.dados.aberturas.includes(capituloId);
    },

    marcarAbertura(capituloId) {
      if (this.aberturaVista(capituloId)) return;
      this.dados.aberturas.push(capituloId);
      gravar(this.dados);
    },

    cenaVista(cenaId) {
      return this.dados.aberturas.includes(cenaId);
    },

    marcarCena(cenaId) {
      if (this.cenaVista(cenaId)) return;
      this.dados.aberturas.push(cenaId);
      gravar(this.dados);
    },

    fasesDoCapitulo(fases, capituloId) {
      return fases
        .map((def, indice) => ({ def, indice }))
        .filter(({ def }) => def.capitulo === capituloId)
        .map(({ def, indice }) => ({
          def,
          indice,
          liberada: this.faseLiberada(fases, indice),
          concluida: this.faseConcluida(def.id),
        }));
    },

    resumoDoCapitulo(fases, capituloId, difId) {
      const lista = this.fasesDoCapitulo(fases, capituloId);
      const concluidas = lista.filter((f) => f.concluida).length;
      const recordes = lista.map(({ def }) => this.recorde(def.id, difId));
      const completoNaDificuldade = lista.length > 0 && recordes.every((t) => t != null);
      const proxima = lista.find((f) => f.liberada && !f.concluida) ?? [...lista].reverse().find((f) => f.liberada) ?? null;
      return {
        total: lista.length,
        concluidas,
        liberado: lista.some((f) => f.liberada),
        completo: lista.length > 0 && concluidas === lista.length,
        tempoTotal: completoNaDificuldade ? recordes.reduce((soma, t) => soma + t, 0) : null,
        proxima: proxima?.indice ?? null,
        fases: lista,
      };
    },
  };
}

export const progresso = criarProgresso();
