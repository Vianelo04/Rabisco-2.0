import { MeshBuilder } from "@babylonjs/core";
import { criarRabiscoSolido } from "../../objetos/rabiscoSolido.js";
import { materialDeCanvas, desenharTexto, desenharCarimbo, CORES } from "../../cena/papel.js";

export const VERMELHO_DA_PROVA = "#d64545";

function placa(scene, ctx, { x, y, z = 1.2, largura, altura, desenhar, giro = 0, nome }) {
  const plano = MeshBuilder.CreatePlane(nome, { width: largura, height: altura }, scene);
  plano.position.set(x, y, z);
  plano.rotation.z = giro;
  plano.material = materialDeCanvas(scene, "mat" + nome, Math.round(256 * (largura / altura)), 256, desenhar);
  if (ctx.raiz) plano.parent = ctx.raiz;
  return plano;
}

function riscoTremido(x0, x1, passo = 0.7) {
  const pontos = [];
  const n = Math.max(2, Math.round((x1 - x0) / passo));
  for (let i = 0; i <= n; i++) pontos.push([x0 + ((x1 - x0) * i) / n, i === 0 || i === n ? 0 : (Math.random() - 0.5) * 0.06]);
  return pontos;
}

export function campoDoCabecalho(scene, ctx, { rotulo, x0, x1, y, solido = true }) {
  const largura = rotulo.length * 0.32 + 0.4;
  placa(scene, ctx, {
    x: x0 - largura / 2 - 0.15,
    y: y + 0.45,
    largura,
    altura: 0.9,
    desenhar: desenharTexto([rotulo], 150, CORES.grafite),
    nome: "rotuloDoCampo",
  });
  return criarRabiscoSolido(scene, ctx, {
    tracos: [riscoTremido(0, x1 - x0)],
    cor: CORES.grafite,
    raio: solido ? 0.12 : 0.05,
    solido,
    posicao: [x0, y],
    nome: solido ? "campo" : "campoDesenhado",
  });
}

export function carimbo(scene, ctx, { x, y, linhas, largura = 6, altura = 2.4, giro = -0.18, cor = VERMELHO_DA_PROVA }) {
  return placa(scene, ctx, { x, y, z: 1.19, largura, altura, giro, desenhar: desenharCarimbo(linhas, cor), nome: "carimbo" });
}

export function letreiro(scene, ctx, { x, y, z = -1.2, texto, cor = VERMELHO_DA_PROVA, largura = 1.4, altura = 0.9 }) {
  return placa(scene, ctx, { x, y, z, largura, altura, desenhar: desenharTexto([texto], 170, cor), nome: "letreiro" });
}
