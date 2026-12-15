import { CUSTO_TINTA_POR_UNIDADE } from "./regras.js";

const ORDEM_NO_MESMO_X = { checkpoint: 0, trecho: 1, frasco: 2 };

export function custoDoTrecho(trecho) {
  return trecho.comprimento * CUSTO_TINTA_POR_UNIDADE * (trecho.custoPincel ?? 1);
}

export function necessidadeDoTrecho(trecho, perfil) {
  return Math.ceil(custoDoTrecho(trecho) * (1 + perfil.folga) + perfil.folgaFixa);
}

function grupoDoTrecho(trecho, frascosOrdenados) {
  let grupo = 0;
  frascosOrdenados.forEach((f, k) => {
    if (f.x < trecho.x) grupo = k + 1;
  });
  return grupo;
}

export function orcarTinta({ trechos = [], frascos = [] }, perfil) {
  const frascosOrdenados = frascos.map(([x], indice) => ({ x, indice })).sort((a, b) => a.x - b.x);
  const grupos = new Array(frascosOrdenados.length + 1).fill(0);
  for (const trecho of trechos) grupos[grupoDoTrecho(trecho, frascosOrdenados)] += necessidadeDoTrecho(trecho, perfil);

  const quantidades = new Array(frascos.length).fill(0);
  frascosOrdenados.forEach((f, k) => (quantidades[f.indice] = grupos[k + 1] + perfil.reserva));
  const inicialExato = grupos[0] + perfil.reserva;
  const max = Math.max(1, inicialExato, ...quantidades);

  return {
    inicial: perfil.comecaCheio ? max : inicialExato,
    max,
    frascos: quantidades,
    necessidade: trechos.reduce((soma, t) => soma + custoDoTrecho(t), 0),
  };
}

function montarEventos({ trechos = [], frascos = [], checkpoints = [] }, orcamento, perfil) {
  return [
    ...checkpoints.map(([x]) => ({ tipo: "checkpoint", x })),
    ...trechos.map((t) => ({ tipo: "trecho", x: t.x, custo: custoDoTrecho(t), necessidade: necessidadeDoTrecho(t, perfil) })),
    ...frascos.map(([x], i) => ({ tipo: "frasco", x, quantidade: orcamento.frascos[i] })),
  ].sort((a, b) => a.x - b.x || ORDEM_NO_MESMO_X[a.tipo] - ORDEM_NO_MESMO_X[b.tipo]);
}

function percorrer(eventos, inicio, tintaInicial, orcamento, perfil, origem) {
  let tinta = tintaInicial;
  const chegadas = [];
  const falhas = [];
  const checkpoints = [];
  for (let i = inicio; i < eventos.length; i++) {
    const e = eventos[i];
    if (e.tipo === "frasco") {
      if (e.quantidade <= 0) continue;
      tinta = Math.min(orcamento.max, tinta + e.quantidade);
      tinta -= Math.min(tinta, perfil.reserva);
    } else if (e.tipo === "checkpoint") {
      checkpoints.push({ indice: i, x: e.x, tinta });
    } else {
      chegadas.push({ x: e.x, custo: e.custo, necessidade: e.necessidade, tinta });
      if (tinta < e.necessidade) falhas.push({ origem, x: e.x, tinta, necessidade: e.necessidade });
      tinta = Math.max(0, tinta - e.necessidade);
    }
  }
  return { chegadas, falhas, checkpoints, tintaFinal: tinta };
}

export function simularOrcamento(fase, orcamento, perfil) {
  const eventos = montarEventos(fase, orcamento, perfil);
  const tintaNoInicio = orcamento.inicial - Math.min(orcamento.inicial, perfil.reserva);
  const ida = percorrer(eventos, 0, tintaNoInicio, orcamento, perfil, "início");
  const retornos = ida.checkpoints.map((c) => ({
    x: c.x,
    tinta: c.tinta,
    ...percorrer(eventos, c.indice + 1, c.tinta, orcamento, perfil, `checkpoint ${c.x}`),
  }));
  const falhas = [...ida.falhas, ...retornos.flatMap((r) => r.falhas)];
  return {
    ok: falhas.length === 0,
    falhas,
    chegadas: ida.chegadas,
    retornos,
    oferta: orcamento.inicial + orcamento.frascos.reduce((soma, q) => soma + q, 0),
    necessidade: orcamento.necessidade,
  };
}

export function tintaPrevistaNosCheckpoints(fase, orcamento, perfil) {
  return simularOrcamento(fase, orcamento, perfil).retornos.map(({ x, tinta }) => ({ x, tinta }));
}

export function pisoDoCheckpoint(previstas, x) {
  let maisPerto = null;
  for (const p of previstas) if (!maisPerto || Math.abs(p.x - x) < Math.abs(maisPerto.x - x)) maisPerto = p;
  return maisPerto?.tinta ?? 0;
}

export function tintaAoReviver({ guardada, piso, maximo }) {
  return Math.min(maximo, Math.max(guardada, piso));
}

export function simularRetorno(fase, orcamento, perfil, xDoCheckpoint, tinta) {
  const eventos = montarEventos(fase, orcamento, perfil);
  const indice = eventos.findIndex((e) => e.tipo === "checkpoint" && e.x === xDoCheckpoint);
  return percorrer(eventos, indice + 1, tinta, orcamento, perfil, `checkpoint ${xDoCheckpoint}`);
}
