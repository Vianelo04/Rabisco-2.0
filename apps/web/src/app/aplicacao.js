import { Engine } from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";

import { Entrada } from "../nucleo/entrada.js";
import { Audio } from "../nucleo/audio.js";
import { DIFICULDADES } from "../nucleo/dificuldades.js";
import { progresso } from "../nucleo/progresso.js";
import { CAPITULOS, FASES } from "../fases/index.js";
import { criarMenu } from "../interface/menu/menu.js";
import { criarPartida } from "../jogo/partida.js";
import { TelaCelular } from "../interface/toque/telaCelular.js";
import { aparelhoLeve, escalaDeRenderizacao } from "../interface/toque/aparelho.js";
import { definirSomDeClique } from "../interface/som.js";
import { destinoDaProxima } from "./fluxo.js";
import { colecao } from "../skins/colecao.js";
import { visualDaColecao } from "../skins/visual.js";

const FONTE_PRINCIPAL = '64px "Patrick Hand"';

const GESTOS = ["pointerdown", "pointerup", "touchend", "click", "keydown"];

function destravarSomNoGesto(audio) {
  const destravar = () => {
    audio.iniciar();
    if (audio.ctx && audio.ctx.state !== "running" && !document.hidden) audio.ctx.resume().catch(() => {});
  };
  for (const tipo of GESTOS) window.addEventListener(tipo, destravar, { capture: true, passive: true });
  document.addEventListener("visibilitychange", () => {
    if (!audio.ctx) return;
    (document.hidden ? audio.ctx.suspend() : audio.ctx.resume()).catch(() => {});
  });
}

function ajustarResolucao(engine, leve) {
  const densidade = window.devicePixelRatio;
  const escala = leve ? escalaDeRenderizacao({ largura: window.innerWidth, altura: window.innerHeight, densidade }) : 1;
  const nivel = Math.round(100 / escala) / 100;
  if (nivel !== engine.getHardwareScalingLevel()) engine.setHardwareScalingLevel(nivel);
  else engine.resize();
}

async function carregarFonte() {
  await Promise.race([document.fonts.load(FONTE_PRINCIPAL), new Promise((r) => setTimeout(r, 2500))]);
}

export async function iniciarAplicacao() {
  const canvas = document.getElementById("jogo");
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  const engine = new Engine(canvas, true, { stencil: true, preserveDrawingBuffer: false });
  const audio = new Audio();
  destravarSomNoGesto(audio);
  definirSomDeClique(() => audio.clique());
  const leve = aparelhoLeve();
  ajustarResolucao(engine, leve);

  await carregarFonte();
  const havok = await HavokPhysics();

  const entrada = new Entrada();
  const tela = new TelaCelular(entrada);
  let atual = null;

  function trocar(criar) {
    setTimeout(() => {
      atual?.dispose();
      atual = criar();
    }, 0);
  }

  function abrirMenu(destino = "capa") {
    tela.mostrarNoMenu(true);
    trocar(() => criarMenu({ engine, audio, entrada, fases: FASES, capitulos: CAPITULOS, destino, acoes: { jogar } }));
  }

  function seguir(indice) {
    const destino = destinoDaProxima(FASES, indice);
    if (destino.tela === "partida") jogar(destino.fase);
    else abrirMenu(destino);
  }

  function jogar(indice, difId = progresso.dificuldade) {
    const def = FASES[indice];
    if (!def) return abrirMenu("capitulos");
    tela.mostrarNoMenu(false);
    trocar(() =>
      criarPartida({
        engine,
        havok,
        audio,
        entrada,
        tela,
        leve,
        def,
        indice,
        dif: DIFICULDADES[difId] ?? DIFICULDADES.medio,
        visual: visualDaColecao(colecao),
        acoes: { menu: () => abrirMenu({ tela: "capitulo", capitulo: def.capitulo }), proxima: () => seguir(indice) },
      })
    );
  }

  abrirMenu();
  document.getElementById("carregando")?.remove();
  engine.runRenderLoop(() => atual?.scene.render());
  const redimensionar = () => ajustarResolucao(engine, leve);
  window.addEventListener("resize", redimensionar);
  window.addEventListener("orientationchange", () => setTimeout(redimensionar, 250));

  if (import.meta.env.DEV) {
    const { instalarDepuracao } = await import("./depuracao.js");
    instalarDepuracao({ obterAtual: () => atual, jogar, abrirMenu, progresso, colecao });
  }
}
