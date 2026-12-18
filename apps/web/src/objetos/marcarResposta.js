import { MeshBuilder, Vector3 } from "@babylonjs/core";
import { materialDeCanvas, FONTE, CORES } from "../cena/papel.js";
import {
  RAIO_DA_BOLINHA,
  ALCANCE_DA_MARCA,
  posicoesDasBolinhas,
  novoEstadoDasRespostas,
  copiarEstadoDasRespostas,
  marcarComTraco,
  visualDaBolinha,
} from "./respostas.js";

const Z_DA_CAMADA = 0.35;
const TAMANHO_DO_CANVAS = 256;

function desenharFantasma(c, cx, cy, r, v) {
  c.fillStyle = v.fantasma;
  c.beginPath();
  c.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.beginPath();
  c.arc(cx, cy, r * 0.72, 0, Math.PI * 2);
  c.clip();
  c.strokeStyle = v.hachuraDoFantasma;
  c.lineWidth = r * 0.07;
  for (let d = -r; d <= r; d += r * 0.22) {
    c.beginPath();
    c.moveTo(cx + d - r, cy + r);
    c.lineTo(cx + d + r, cy - r);
    c.stroke();
  }
  c.restore();
}

function desenharCorrecao(c, cx, cy, r, v) {
  c.strokeStyle = v.corDaCorrecao;
  c.lineWidth = r * 0.16;
  c.lineCap = "round";
  c.beginPath();
  if (v.correcao === "certo") {
    c.moveTo(cx - r * 0.55, cy);
    c.lineTo(cx - r * 0.1, cy + r * 0.5);
    c.lineTo(cx + r * 0.85, cy - r * 0.75);
  } else {
    c.moveTo(cx - r * 0.7, cy - r * 0.7);
    c.lineTo(cx + r * 0.7, cy + r * 0.7);
    c.moveTo(cx + r * 0.7, cy - r * 0.7);
    c.lineTo(cx - r * 0.7, cy + r * 0.7);
  }
  c.stroke();
}

function desenharBolinha(c, l, a, letra, v) {
  c.clearRect(0, 0, l, a);
  const cx = l / 2;
  const cy = a / 2;
  const r = l * 0.36;
  c.fillStyle = v.preenchida ? v.tinta : v.papel;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
  if (v.comFantasma) desenharFantasma(c, cx, cy, r, v);
  c.strokeStyle = v.contorno;
  c.lineWidth = r * v.larguraDoContorno * 2;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.stroke();
  c.font = `${Math.round(r * 1.25)}px ${FONTE}`;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.fillStyle = v.preenchida ? v.papel : v.contorno;
  c.fillText(letra, cx, cy - r * 0.08);
  if (v.correcao) desenharCorrecao(c, cx, cy, r, v);
}

function desenharRotulo(texto, cor, proporcao = 0.62) {
  const linhas = Array.isArray(texto) ? texto : [texto];
  return (c, l, a) => {
    const alturaDaLinha = a / linhas.length;
    let tamanho = Math.round(alturaDaLinha * proporcao);
    c.font = `${tamanho}px ${FONTE}`;
    const largura = Math.max(...linhas.map((linha) => c.measureText(linha).width));
    if (largura > l * 0.94) tamanho = Math.floor((tamanho * l * 0.94) / largura);
    c.font = `${tamanho}px ${FONTE}`;
    c.fillStyle = cor;
    c.textAlign = "center";
    c.textBaseline = "middle";
    linhas.forEach((linha, i) => c.fillText(linha, l / 2, alturaDaLinha * (i + 0.5)));
  };
}

function plano(scene, ctx, { nome, x, y, largura, altura, desenhar, resolucao = TAMANHO_DO_CANVAS }) {
  const malha = MeshBuilder.CreatePlane(nome, { width: largura, height: altura }, scene);
  malha.position.set(x, y, Z_DA_CAMADA);
  malha.material = materialDeCanvas(scene, "mat" + nome, Math.round(resolucao * (largura / altura)), resolucao, desenhar);
  if (ctx.raiz) malha.parent = ctx.raiz;
  return malha;
}

export function marcarResposta(
  scene,
  ctx,
  { x, y, pergunta, opcoes, certa, espaco = 2.5, raio = RAIO_DA_BOLINHA, alcance = ALCANCE_DA_MARCA, corDaPergunta = CORES.grafite }
) {
  const bolinhas = posicoesDasBolinhas({ x, y, quantas: opcoes.length, espaco });
  let estado = novoEstadoDasRespostas(opcoes.length);
  let guardado = null;
  const vistos = new WeakSet();
  const meio = x + ((opcoes.length - 1) * espaco) / 2;

  if (pergunta) {
    const linhas = Array.isArray(pergunta) ? pergunta : [pergunta];
    const largura = Math.max(espaco * opcoes.length, ...linhas.map((linha) => linha.length * 0.36));
    const altura = 1.1 * linhas.length;
    plano(scene, ctx, {
      nome: "pergunta",
      x: meio,
      y: y + raio + 1.35 + altura / 2,
      largura,
      altura,
      resolucao: 256 * linhas.length,
      desenhar: desenharRotulo(linhas, corDaPergunta),
    });
  }

  const telas = bolinhas.map((b, i) => {
    plano(scene, ctx, {
      nome: "opcao",
      x: b.x,
      y: b.y + raio + 0.5,
      largura: espaco * 0.96,
      altura: 0.7,
      desenhar: desenharRotulo(opcoes[i], CORES.grafite),
    });
    const malha = plano(scene, ctx, {
      nome: "bolinha",
      x: b.x,
      y: b.y,
      largura: raio * 2.8,
      altura: raio * 2.8,
      desenhar: (c, l, a) => desenharBolinha(c, l, a, b.letra, visualDaBolinha({ certa: i === certa, marcada: false })),
    });
    return malha.material.diffuseTexture;
  });

  function redesenhar(i) {
    const textura = telas[i];
    const c = textura.getContext();
    const { width, height } = textura.getSize();
    desenharBolinha(c, width, height, bolinhas[i].letra, visualDaBolinha({ certa: i === certa, marcada: estado.marcadas[i] }));
    textura.update();
  }

  function redesenharTodas() {
    bolinhas.forEach((_, i) => redesenhar(i));
  }

  function avisar(i, { hud, audio, efeitos }) {
    efeitos?.brilho(new Vector3(bolinhas[i].x, bolinhas[i].y, 0));
    if (i === certa) {
      audio?.coleta();
      hud?.aviso(`resposta ${bolinhas[i].letra}: a porta abriu!`, 1.8);
    } else {
      audio?.erro();
      hud?.aviso(`resposta ${bolinhas[i].letra}? pegadinha!`, 1.8);
    }
  }

  return {
    bolinhas: bolinhas.map((b, i) => ({
      x: b.x,
      y: b.y,
      letra: b.letra,
      get pressionado() {
        return estado.marcadas[i];
      },
    })),
    get marcadas() {
      return [...estado.marcadas];
    },
    atualizar(dt, partida) {
      for (const tr of partida.desenho.tracos) {
        if (vistos.has(tr)) continue;
        vistos.add(tr);
        const i = marcarComTraco(estado, bolinhas, tr.pontos, alcance);
        if (i < 0) continue;
        redesenhar(i);
        avisar(i, partida);
      }
    },
    salvar() {
      guardado = copiarEstadoDasRespostas(estado);
    },
    restaurar() {
      if (!guardado) return;
      estado = copiarEstadoDasRespostas(guardado);
      redesenharTodas();
    },
    resetar() {
      estado = novoEstadoDasRespostas(opcoes.length);
      guardado = null;
      redesenharTodas();
    },
  };
}
