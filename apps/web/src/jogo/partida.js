import { Scene, Vector3, Color4, HavokPlugin, GlowLayer } from "@babylonjs/core";

import { Efeitos } from "./efeitos.js";
import { Hud } from "../interface/hud.js";
import { aoAcionar } from "../interface/componentes.js";
import { ControlesToque } from "../interface/toque/controlesToque.js";
import { Jogador } from "./jogador.js";
import { Desenho } from "./desenho.js";
import { Borracha } from "./borracha.js";
import { Obstaculos } from "./obstaculos.js";
import { criarCamera } from "./camera.js";
import { criarIluminacao } from "../cena/luz.js";
import { virarPagina } from "../cena/viragem.js";
import { construirFase } from "../fases/construtor.js";
import { obterMecanica } from "../mecanicas/index.js";
import { tintaDaFase } from "../nucleo/dificuldades.js";
import { VIDAS, GRAVIDADE, PASSO_FISICA } from "../nucleo/regras.js";
import { progresso } from "../nucleo/progresso.js";
import { formatarTempo } from "../nucleo/tempo.js";

export function criarPartida({ engine, havok, audio, entrada, tela, leve = false, def, indice, dif, acoes }) {
  entrada.limparAtalhos();
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.29, 0.23, 0.17, 1);
  scene.enablePhysics(new Vector3(0, GRAVIDADE, 0), new HavokPlugin(true, havok));
  const fisica = scene.getPhysicsEngine();

  const brilho = new GlowLayer("brilho", scene, leve ? { blurKernelSize: 32, mainTextureRatio: 0.35 } : { blurKernelSize: 48 });
  brilho.intensity = 0.7;

  const cam = criarCamera(scene);
  const luz = criarIluminacao(scene, { leve });
  const efeitos = new Efeitos(scene);
  const hud = new Hud(scene, { titulo: `${indice + 1}. ${def.materia}`, dificuldade: dif.nome }, entrada);

  const plataformas = new Map();
  const fase = construirFase(def, { scene, sombras: luz.sombras, brilho, efeitos, audio, plataformas });
  const tinta = tintaDaFase(def, dif);
  const vidasMax = dif.vidas ?? VIDAS;
  fase.frascos.forEach((f, i) => (f.quantidade = tinta.frascos[i]));

  const jogo = {
    estado: "jogando",
    tinta: tinta.inicial,
    tintaMax: tinta.max,
    vidas: vidasMax,
    vidasMax,
    tempo: 0,
    progresso: 0,
    checkpoint: fase.spawn.clone(),
    tintaNoCheckpoint: tinta.inicial,
    tracosNoCheckpoint: [],
  };

  const jogador = new Jogador(scene, entrada, luz.sombras, efeitos, audio);
  jogador.plataformas = plataformas;
  const mecanica = obterMecanica(def.mecanica);
  const desenho = new Desenho(scene, cam.camera, {
    pinceis: mecanica.pinceis,
    jogo,
    hud,
    audio,
    efeitos,
    sombras: luz.sombras,
    reembolsoDesfazer: dif.reembolsoDesfazer,
    podeDesenhar: () => jogo.estado === "jogando" && !jogador.morto,
  });
  const borracha = new Borracha(scene, luz.sombras, efeitos.textura, dif.velBorracha);
  const obstaculos = new Obstaculos(scene, luz.sombras, fase.obstaculos);
  let paginaVirada = null;
  let rodada = 0;
  let virandoPagina = false;
  const controleMecanica =
    mecanica.instalar({ scene, jogo, jogador, desenho, fase, efeitos, audio, hud, sombras: luz.sombras, brilho }) ?? {};
  hud.mostrarPincel(desenho.pincel, desenho.pinceis.length > 1);

  function salvarCheckpoint() {
    jogo.tintaNoCheckpoint = jogo.tinta;
    jogo.tracosNoCheckpoint = desenho.retrato();
    fase.frascos.forEach((f) => (f.garantido = f.coletado));
  }

  function voltarAoCheckpoint() {
    jogo.tinta = jogo.tintaNoCheckpoint;
    for (const f of fase.frascos) {
      if (f.coletado && !f.garantido) {
        f.coletado = false;
        f.no.setEnabled(f.quantidade > 0);
      }
    }
    desenho.restaurar(jogo.tracosNoCheckpoint);
  }

  let esperaDaMorte = null;

  function depoisDaMorte(acao, ms) {
    esperaDaMorte = setTimeout(() => {
      esperaDaMorte = null;
      if (!scene.isDisposed) acao();
    }, ms);
  }

  function perderVida() {
    if (jogador.morto || jogo.estado !== "jogando") return;
    efeitos.puf(jogador.posicao.clone());
    jogador.morrer();
    desenho.cancelar();
    jogo.vidas--;
    audio.derrota();
    if (jogo.vidas <= 0) {
      depoisDaMorte(fimDeJogo, 700);
      return;
    }
    hud.aviso(jogo.vidas === 1 ? "última vida!" : `restam ${jogo.vidas} vidas`);
    depoisDaMorte(() => {
      if (jogo.estado === "fim") return;
      obstaculos.limpar();
      voltarAoCheckpoint();
      jogador.reviver(jogo.checkpoint);
      controleMecanica.aoReviver?.();
      borracha.resetar(jogo.checkpoint, Math.min(dif.esperaBorracha, 1.8));
    }, 750);
  }

  function fimDeJogo() {
    jogo.estado = "fim";
    borracha.parar();
    audio.borracha(0);
    audio.fimDeJogo();
    hud.mostrarFim({
      venceu: false,
      titulo: "Apagado!",
      subtitulo: "Suas vidas acabaram. A fase recomeça do início.",
      resumo: `você chegou a ${Math.round(jogo.progresso * 100)}% da página`,
      botao: "tentar de novo",
    });
    acaoPrincipal = recomecar;
  }

  function vencer() {
    jogo.estado = "fim";
    jogador.parar();
    desenho.cancelar();
    borracha.parar();
    audio.borracha(0);
    audio.vitoria();
    const recorde = progresso.concluir(indice, def.id, dif.id, jogo.tempo);
    virandoPagina = true;
    virarPagina(scene, cam.camera).then((p) => {
      if (scene.isDisposed) return;
      virandoPagina = false;
      paginaVirada = p;
      brilho.isEnabled = false;
      const final = !acoes.temProxima;
      hud.mostrarFim({
        venceu: true,
        titulo: final ? "Fim do caderno!" : "Página concluída!",
        subtitulo: final
          ? (def.mensagemFinal ?? "Você escapou da Borracha até a contracapa!")
          : `${def.materia}: a Borracha ficou para trás.`,
        resumo: `tempo ${formatarTempo(jogo.tempo)}     vidas ${jogo.vidas}/${vidasMax}     dificuldade ${dif.nome}`,
        recorde: recorde ? "novo recorde!" : `recorde: ${formatarTempo(progresso.recorde(def.id, dif.id))}`,
        botao: final ? "jogar de novo" : "próxima matéria →",
      });
      acaoPrincipal = final ? recomecar : () => acoes.jogar(indice + 1);
    });
  }

  function recomecar() {
    clearTimeout(esperaDaMorte);
    esperaDaMorte = null;
    rodada++;
    entrada.consumirPulo();
    desenho.limpar();
    obstaculos.limpar();
    fase.resetar();
    fase.frascos.forEach((f, i) => {
      f.quantidade = tinta.frascos[i];
      f.no.setEnabled(f.quantidade > 0);
    });
    paginaVirada?.dispose();
    paginaVirada = null;
    brilho.isEnabled = true;
    Object.assign(jogo, {
      estado: "jogando",
      tinta: tinta.inicial,
      vidas: vidasMax,
      tempo: 0,
      progresso: 0,
      checkpoint: fase.spawn.clone(),
      tintaNoCheckpoint: tinta.inicial,
      tracosNoCheckpoint: [],
    });
    jogador.travado = false;
    jogador.reviver(jogo.checkpoint);
    controleMecanica.aoRecomecar?.();
    borracha.resetar(jogo.checkpoint, dif.esperaBorracha);
    cam.seguir(jogo.checkpoint, 1, 0, true);
    fisica.setTimeStep(PASSO_FISICA);
    hud.mostrar("jogo");
    hud.aviso(`${def.materia}`, 2.2);
  }

  function pausar(sim) {
    if (jogo.estado === "fim") return;
    jogo.estado = sim ? "pausado" : "jogando";
    entrada.consumirPulo();
    fisica.setTimeStep(sim ? 0 : PASSO_FISICA);
    audio.borracha(0);
    audio.riscar(false);
    desenho.cancelar();
    hud.mostrar(sim ? "pausa" : "jogo");
  }

  let acaoPrincipal = recomecar;
  aoAcionar(hud.botaoPrincipal, () => acaoPrincipal());
  aoAcionar(hud.botaoMenuFim, () => acoes.menu());
  aoAcionar(hud.botaoContinuar, () => pausar(false));
  aoAcionar(hud.botaoReiniciar, () => recomecar());
  aoAcionar(hud.botaoMenuPausa, () => acoes.menu());

  entrada.aoPressionar("KeyZ", () => desenho.desfazer());
  const trocarPincel = () => {
    if (jogo.estado !== "jogando" || !desenho.trocarPincel()) return;
    hud.mostrarPincel(desenho.pincel, true);
    toque.mostrarPincel(desenho.pincel);
    hud.aviso(desenho.pincel.nome);
    audio.coleta();
  };
  const toque = new ControlesToque({
    entrada,
    comPincel: desenho.pinceis.length > 1,
    acoes: { desfazer: () => desenho.desfazer(), trocarPincel, pausar: () => jogo.estado === "jogando" && pausar(true) },
  });
  toque.mostrarPincel(desenho.pincel);
  const aoEsconderPagina = () => document.hidden && jogo.estado === "jogando" && pausar(true);
  document.addEventListener("visibilitychange", aoEsconderPagina);
  if (desenho.pinceis.length > 1) {
    entrada.aoPressionar("KeyQ", trocarPincel);
    entrada.aoPressionar("Tab", trocarPincel);
  }
  entrada.aoPressionar("KeyM", () => hud.aviso(audio.alternarMudo() ? "som desligado" : "som ligado"));
  const alternarPausa = () => jogo.estado !== "fim" && pausar(jogo.estado !== "pausado");
  entrada.aoPressionar("Escape", alternarPausa);
  entrada.aoPressionar("KeyP", alternarPausa);
  entrada.aoPressionar("KeyR", () => !virandoPagina && recomecar());
  for (const codigo of ["Enter", "NumpadEnter"]) entrada.aoPressionar(codigo, () => hud.navegacao.confirmar());
  for (const codigo of ["ArrowUp", "KeyW"]) entrada.aoPressionar(codigo, () => hud.navegacao.mover(-1));
  for (const codigo of ["ArrowDown", "KeyS"]) entrada.aoPressionar(codigo, () => hud.navegacao.mover(1));

  let relogio = 0;
  const larguraFase = fase.saida.posicao.x - fase.spawn.x;
  const estadoEspeciais = { jogador, desenho, perderVida, audio, efeitos, fisica, jogo, hud };

  scene.onBeforeRenderObservable.add(() => {
    const dt = Math.min(engine.getDeltaTime() / 1000, 1 / 20);
    if (tela?.bloqueada && jogo.estado === "jogando") pausar(true);
    toque.mostrar(entrada.toque && jogo.estado === "jogando");
    if (jogo.estado === "pausado") return;
    relogio += dt;
    fase.animar(relogio);

    if (jogo.estado === "jogando") {
      jogo.tempo += dt;
      controleMecanica.atualizar?.(dt, estadoEspeciais);
      jogador.atualizar(dt);
      for (const e of fase.especiais) e.atualizar(dt, estadoEspeciais);
      if (borracha.atualizar(dt, jogador, desenho, perderVida)) hud.aviso("a borracha acordou! corra!");
      obstaculos.atualizar(dt, jogador, perderVida);

      const p = jogador.posicao;
      jogo.progresso = Math.max(jogo.progresso, Math.min(1, (p.x - fase.spawn.x) / larguraFase));

      const dist = borracha.ativa ? borracha.distancia(jogador) : Infinity;
      audio.borracha(borracha.ativa ? Math.max(0, Math.min(1, 1 - (dist - 2) / 14)) : 0);
      hud.alertarBorracha(borracha.ativa && dist > 9 && dist < 20);

      if (!jogador.morto) {
        if (p.y < fase.limiteQueda) perderVida();

        fase.checkpoints.forEach((c) => {
          if (!c.ativo && !jogador.morto && Vector3.Distance(p, c.posicao) < 1.3) {
            fase.checkpoints.forEach((o) => o.ativo && o.resetar());
            c.ativar();
            jogo.checkpoint = c.posicao.clone();
            salvarCheckpoint();
            audio.checkpoint();
            hud.aviso("checkpoint!");
          }
        });
        for (const f of fase.frascos) {
          if (!f.coletado && f.quantidade > 0 && Vector3.Distance(p, f.no.position) < 1.1) {
            f.coletado = true;
            f.no.setEnabled(false);
            jogo.tinta = Math.min(jogo.tintaMax, jogo.tinta + f.quantidade);
            efeitos.brilho(f.no.position.clone());
            audio.coleta();
            hud.aviso(`+ ${Math.round(f.quantidade)} de tinta`);
          }
        }
        if (Vector3.Distance(p, fase.saida.posicao) < 1.6) vencer();
      }
    } else {
      hud.alertarBorracha(false);
    }

    if (jogo.estado !== "fim" || !paginaVirada) cam.seguir(jogador.posicao, jogador.olhando, dt);
    luz.seguir(cam.foco);
    hud.atualizar(jogo, dt);
  });

  jogador.teleportar(fase.spawn);
  recomecar();

  if (import.meta.env.DEV) window.__rabisco = { scene, jogo, jogador, desenho, borracha, obstaculos, fase, recomecar };

  return {
    scene,
    dispose() {
      document.removeEventListener("visibilitychange", aoEsconderPagina);
      toque.dispose();
      controleMecanica.descartar?.();
      audio.borracha(0);
      audio.riscar(false);
      scene.dispose();
    },
  };
}
