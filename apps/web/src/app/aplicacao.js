import { Engine } from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";

import { Entrada } from "../nucleo/entrada.js";
import { Audio } from "../nucleo/audio.js";
import { DIFICULDADES } from "../nucleo/dificuldades.js";
import { progresso } from "../nucleo/progresso.js";
import { FASES } from "../fases/index.js";
import { criarMenu } from "../interface/menu/menu.js";
import { criarPartida } from "../jogo/partida.js";

const FONTE_PRINCIPAL = '64px "Patrick Hand"';

async function carregarFonte() {
  await Promise.race([document.fonts.load(FONTE_PRINCIPAL), new Promise((r) => setTimeout(r, 2500))]);
}

export async function iniciarAplicacao() {
  const canvas = document.getElementById("jogo");
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  const engine = new Engine(canvas, true, { stencil: true, preserveDrawingBuffer: false });

  await carregarFonte();
  const havok = await HavokPhysics();

  const audio = new Audio();
  const entrada = new Entrada();
  let atual = null;

  function trocar(criar) {
    setTimeout(() => {
      atual?.dispose();
      atual = criar();
    }, 0);
  }

  function abrirMenu(tela = "capa") {
    trocar(() => criarMenu({ engine, audio, entrada, fases: FASES, telaInicial: tela, acoes: { jogar } }));
  }

  function jogar(indice, difId = progresso.dificuldade) {
    const def = FASES[indice];
    if (!def) return abrirMenu("sumario");
    trocar(() =>
      criarPartida({
        engine,
        havok,
        audio,
        entrada,
        def,
        indice,
        dif: DIFICULDADES[difId] ?? DIFICULDADES.medio,
        acoes: { menu: () => abrirMenu("sumario"), jogar: (i) => jogar(i), temProxima: indice < FASES.length - 1 },
      })
    );
  }

  abrirMenu();
  document.getElementById("carregando")?.remove();
  engine.runRenderLoop(() => atual?.scene.render());
  window.addEventListener("resize", () => engine.resize());

  if (import.meta.env.DEV) {
    const { instalarDepuracao } = await import("./depuracao.js");
    instalarDepuracao({ obterAtual: () => atual, jogar, abrirMenu, progresso });
  }
}
