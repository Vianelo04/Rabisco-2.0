import { VertexBuffer, Vector3 } from "@babylonjs/core";
import { PINCEL_CANETA } from "./pinceis.js";
import {
  contatoPorCima,
  normalDoTraco,
  velocidadeDoQuique,
  empurraoDoEmbalo,
  pontoMaisProximo,
  pesoDaMola,
  amplitudeDaMola,
  comprimentoDoTraco,
  reforcoDoQuique,
  JANELA_DO_QUIQUE_FORTE,
} from "./quique.js";

export const COR_MARCA_TEXTO = "#a3d900";
const ESPERA_ENTRE_QUIQUES = 0.2;
const CENTRO_DOS_PES = 0.45;
const DURACAO_DA_MOLA = 0.65;

export const PINCEL_MARCA_TEXTO = {
  id: "marcaTexto",
  nome: "marca-texto elástico",
  cor: COR_MARCA_TEXTO,
  fisica: "estatico",
  custo: 1.5,
  espessura: 2.3,
  emissao: 0.3,
  elastico: true,
};

export function somDeBoing(audio, forte = false) {
  if (!audio?._tom) return;
  const k = forte ? 1.15 : 1;
  audio._tom(110 * k, 0.34, { tipo: "sine", ate: 330 * k, vol: 0.2 });
  audio._tom(220 * k, 0.12, { tipo: "triangle", ate: 520 * k, vol: 0.08, atraso: 0.02 });
  audio._tom(360 * k, 0.16, { tipo: "triangle", ate: 300 * k, vol: 0.05, atraso: 0.12 });
  audio._chiado?.(0.06, { vol: 0.18, freq: 220, tipo: "lowpass" });
}

function prepararDeformacao(traco) {
  if (traco.deformacao) return traco.deformacao;
  traco.deformacao = traco.malhas
    .filter((malha) => !malha.isDisposed())
    .map((malha) => {
      const base = Float32Array.from(malha.getVerticesData(VertexBuffer.PositionKind) ?? []);
      const parametros = new Float32Array(base.length / 3);
      for (let i = 0; i < parametros.length; i++) parametros[i] = pontoMaisProximo(traco.pontos, base[i * 3], base[i * 3 + 1]).s;
      const atual = Float32Array.from(base);
      malha.setVerticesData(VertexBuffer.PositionKind, atual, true);
      return { malha, base, parametros, atual };
    });
  return traco.deformacao;
}

function deformar(traco, mola, amplitude) {
  for (const parte of prepararDeformacao(traco)) {
    if (parte.malha.isDisposed()) continue;
    const { base, parametros, atual } = parte;
    for (let i = 0; i < parametros.length; i++) {
      const k = amplitude * pesoDaMola(parametros[i], mola.s, mola.comprimento);
      atual[i * 3] = base[i * 3] - mola.nx * k;
      atual[i * 3 + 1] = base[i * 3 + 1] - mola.ny * k;
    }
    parte.malha.updateVerticesData(VertexBuffer.PositionKind, atual, false);
  }
}

export function criarControleElastico({ jogador, desenho, audio, efeitos, cor = COR_MARCA_TEXTO }) {
  let espera = 0;
  let embalo = 0;
  let janelaForte = 0;
  const molas = new Map();

  function animarMolas(dt) {
    for (const [traco, mola] of molas) {
      if (!desenho.tracos.includes(traco)) {
        molas.delete(traco);
        continue;
      }
      mola.t += dt;
      const fim = mola.t >= DURACAO_DA_MOLA;
      deformar(traco, mola, fim ? 0 : amplitudeDaMola(mola.t, mola.forca));
      if (fim) molas.delete(traco);
    }
  }

  function aplicarEmbalo(dt, vx) {
    const eixo = jogador.travado ? 0 : jogador.entrada.eixoX;
    const r = empurraoDoEmbalo({ vx, eixo, embalo, dt });
    embalo = r.embalo;
    jogador.empurrao.x += r.empurrao;
  }

  function acharContato() {
    const pos = jogador.posicao;
    const pisado = desenho.tracoDoCorpo(jogador.corpoChao);
    if (pisado?.pincel?.elastico) return { traco: pisado, contato: normalDoTraco(pisado.pontos, pos.x, pos.y - 0.8) };
    const vy = jogador.corpo.getLinearVelocity().y;
    for (const traco of desenho.tracos) {
      if (!traco.pincel?.elastico) continue;
      const contato = contatoPorCima(traco.pontos, pos.x, pos.y - CENTRO_DOS_PES, vy);
      if (contato) return { traco, contato };
    }
    return null;
  }

  function quicar({ traco, contato }, dt) {
    const forte = jogador.entrada.segurandoPulo;
    const { vx, vy } = velocidadeDoQuique(contato.nx, contato.ny, forte);
    jogador.impulsionar(vy, vx);
    janelaForte = forte ? 0 : JANELA_DO_QUIQUE_FORTE;
    espera = ESPERA_ENTRE_QUIQUES;
    embalo = vx ?? 0;
    if (embalo) aplicarEmbalo(dt, embalo);
    somDeBoing(audio, forte);
    efeitos?.respingo?.(new Vector3(contato.x, contato.y + 0.1, -0.1), cor);
    molas.set(traco, {
      t: 0,
      s: contato.s,
      nx: contato.nx,
      ny: contato.ny,
      comprimento: comprimentoDoTraco(traco.pontos),
      forca: forte ? 0.4 : 0.32,
    });
  }

  function reforcarSeApertou(dt) {
    if (janelaForte <= 0) return;
    janelaForte = Math.max(0, janelaForte - dt);
    if (!jogador.entrada.segurandoPulo) return;
    janelaForte = 0;
    const vy = jogador.corpo.getLinearVelocity().y;
    if (vy <= 0) return;
    jogador.impulsionar(vy + reforcoDoQuique(), embalo || null);
    somDeBoing(audio, true);
  }

  return {
    atualizar(dt) {
      espera = Math.max(0, espera - dt);
      animarMolas(dt);
      if (jogador.morto) {
        embalo = 0;
        janelaForte = 0;
        return;
      }
      reforcarSeApertou(dt);
      const toque = espera <= 0 ? acharContato() : null;
      if (toque) {
        quicar(toque, dt);
        return;
      }
      if (!embalo) return;
      if (jogador.noChao) {
        embalo = 0;
        return;
      }
      aplicarEmbalo(dt, jogador.corpo.getLinearVelocity().x);
    },
    reiniciar() {
      espera = 0;
      embalo = 0;
      janelaForte = 0;
      for (const [traco, mola] of molas) if (desenho.tracos.includes(traco)) deformar(traco, mola, 0);
      molas.clear();
    },
    descartar() {
      molas.clear();
    },
  };
}

export const elastica = {
  id: "elastica",
  nome: "Marca-texto elástico",
  descricao: "Q ou Tab troca para o marca-texto verde: quem cai no traço dele quica bem alto, na direção do traço.",
  pinceis: [PINCEL_CANETA, PINCEL_MARCA_TEXTO],
  instalar(ctx) {
    const controle = criarControleElastico(ctx);
    return {
      atualizar: (dt) => controle.atualizar(dt),
      aoReviver: () => controle.reiniciar(),
      aoRecomecar: () => controle.reiniciar(),
      descartar: () => controle.descartar(),
    };
  },
};
