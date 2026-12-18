import { Scene, Vector3, Color3, Color4, HavokPlugin, GlowLayer } from "@babylonjs/core";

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
import { tintaDaFase, trechosDaFase } from "../nucleo/dificuldades.js";
import { tintaPrevistaNosCheckpoints, pisoDoCheckpoint, tintaAoReviver } from "../nucleo/orcamentoTinta.js";
import { VIDAS, GRAVIDADE, PASSO_MAXIMO } from "../nucleo/regras.js";
import { progresso } from "../nucleo/progresso.js";
import { formatarTempoPreciso } from "../nucleo/tempo.js";
import { CAPITULOS, FASES, capituloDaFase } from "../fases/index.js";
import { destinoDaProxima, nomeDaFase, numeroNoCapitulo, rotuloDaProxima, textoDaVitoria } from "../app/fluxo.js";
import { concluirPartida, estaDisponivel, iniciarPartida, jogadorAtual, verificarConexao } from "../servicos/ranking.js";
import { resumoDoRanking, textoDoRecordeLocal } from "../interface/textosDoRanking.js";
import { fecharFolhaDoTopo, fecharTodasAsFolhas, folhaAberta } from "../interface/folhas/folha.js";
import { abrirRanking } from "../interface/folhas/folhaRanking.js";
import { abrirPerfil } from "../interface/folhas/folhaPerfil.js";
import { VISUAL_PADRAO } from "../skins/visual.js";
import { ESPERA_PARA_O_FIM_MS, ESPERA_PARA_REVIVER_MS } from "./esperas.js";

const MESA_DE_HOJE = { cor: VISUAL_PADRAO.tema.mesa.cena, valor: [0.29, 0.23, 0.17] };

function corDaMesa(tema) {
  if (tema.mesa.cena === MESA_DE_HOJE.cor) return new Color4(...MESA_DE_HOJE.valor, 1);
  const cor = Color3.FromHexString(tema.mesa.cena);
  return new Color4(cor.r, cor.g, cor.b, 1);
}

export function criarPartida({ engine, havok, audio, entrada, tela, leve = false, def, indice, dif, acoes, visual = VISUAL_PADRAO }) {
  entrada.limparAtalhos();
  const scene = new Scene(engine);
  scene.clearColor = corDaMesa(visual.tema);
  scene.enablePhysics(new Vector3(0, GRAVIDADE, 0), new HavokPlugin(false, havok));
  const fisica = scene.getPhysicsEngine();

  const brilho = new GlowLayer("brilho", scene, leve ? { blurKernelSize: 32, mainTextureRatio: 0.35 } : { blurKernelSize: 48 });
  brilho.intensity = 0.7;

  const cam = criarCamera(scene);
  const luz = criarIluminacao(scene, { leve });
  const efeitos = new Efeitos(scene);
  const capitulo = capituloDaFase(def);
  const nome = nomeDaFase(def);
  const titulo = `${capitulo ? `cap. ${capitulo.numero} · ` : ""}${numeroNoCapitulo(FASES, indice)}. ${nome}`;
  const hud = new Hud(scene, { titulo, dificuldade: dif.nome }, entrada);

  const plataformas = new Map();
  const fase = construirFase(def, { scene, sombras: luz.sombras, brilho, efeitos, audio, plataformas, tema: visual.tema });
  const tinta = tintaDaFase(def, dif);
  const tintaPrevista = tintaPrevistaNosCheckpoints(
    { trechos: trechosDaFase(def), frascos: def.frascos ?? [], checkpoints: def.checkpoints ?? [] },
    tinta,
    dif.tinta
  );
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
    pisoNoCheckpoint: tinta.inicial,
    tracosNoCheckpoint: [],
  };

  const jogador = new Jogador(scene, entrada, luz.sombras, efeitos, audio, visual.personagem);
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
  const borracha = new Borracha(scene, luz.sombras, efeitos.textura, dif.velBorracha, visual.borracha);
  const obstaculos = new Obstaculos(scene, luz.sombras, fase.obstaculos);
  let paginaVirada = null;
  let virandoPagina = false;
  const controleMecanica =
    mecanica.instalar({ scene, jogo, jogador, desenho, borracha, fase, efeitos, audio, hud, sombras: luz.sombras, brilho }) ?? {};
  hud.mostrarPincel(desenho.pincel, desenho.pinceis.length > 1);

  function salvarCheckpoint() {
    jogo.tintaNoCheckpoint = jogo.tinta;
    jogo.pisoNoCheckpoint = pisoDoCheckpoint(tintaPrevista, jogo.checkpoint.x);
    jogo.tracosNoCheckpoint = desenho.retrato();
    fase.frascos.forEach((f) => (f.garantido = f.coletado));
  }

  function voltarAoCheckpoint() {
    jogo.tinta = tintaAoReviver({ guardada: jogo.tintaNoCheckpoint, piso: jogo.pisoNoCheckpoint, maximo: jogo.tintaMax });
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
    esperaDaMorte = { restante: ms / 1000, acao };
  }

  function avancarEsperaDaMorte(dt) {
    if (!esperaDaMorte) return;
    esperaDaMorte.restante -= dt;
    if (esperaDaMorte.restante > 0) return;
    const { acao } = esperaDaMorte;
    esperaDaMorte = null;
    acao();
  }

  function perderVida() {
    if (jogador.morto || jogo.estado !== "jogando") return;
    efeitos.puf(jogador.posicao.clone());
    jogador.morrer();
    desenho.cancelar();
    jogo.vidas--;
    audio.derrota();
    if (jogo.vidas <= 0) {
      depoisDaMorte(fimDeJogo, ESPERA_PARA_O_FIM_MS);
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
    }, ESPERA_PARA_REVIVER_MS);
  }

  function fimDeJogo() {
    jogo.estado = "fim";
    borracha.parar();
    audio.borracha(0);
    audio.fimDeJogo();
    tentativa = null;
    hud.mostrarFim({
      venceu: false,
      titulo: "Apagado!",
      subtitulo: "Suas vidas acabaram. A fase recomeça do início.",
      resumo: `você chegou a ${Math.round(jogo.progresso * 100)}% da página`,
      botao: "tentar de novo",
    });
    acaoPrincipal = recomecar;
  }

  let tentativa = null;
  let pendente = null;
  let acaoDoRanking = null;
  let rodada = 0;

  function comecarTentativa() {
    rodada++;
    tentativa = estaDisponivel() && jogadorAtual() ? iniciarPartida(def.id, dif.id) : null;
    pendente = null;
  }

  async function registrarVitoria(tempoMs) {
    const pedido = tentativa;
    tentativa = null;
    pendente = { tempoMs, partidaId: null };
    if (!pedido) return null;
    const inicio = await pedido;
    if (!inicio.ok) return inicio;
    pendente.partidaId = inicio.partidaId;
    return concluirComPendente();
  }

  async function concluirComPendente() {
    const atual = pendente;
    const resultado = await concluirPartida(atual.partidaId, atual.tempoMs);
    if (resultado.disponivel) atual.partidaId = null;
    return resultado;
  }

  function mostrarRanking(resultado) {
    if (scene.isDisposed) return;
    const resumo = resumoDoRanking({ configurada: estaDisponivel(), jogador: jogadorAtual(), resultado });
    const podeReenviar = resultado && !resultado.disponivel && pendente?.partidaId && estaDisponivel();
    acaoDoRanking = resumo.oferecerPerfil ? entrarNoRanking : podeReenviar ? reenviar : null;
    hud.definirRanking({
      texto: resumo.texto,
      destaque: resumo.destaque ?? "",
      erro: resumo.tipo === "erro",
      acao: resumo.oferecerPerfil ? "entrar no ranking" : podeReenviar ? "tentar enviar de novo" : null,
    });
  }

  async function reenviar({ depoisDoPerfil = false } = {}) {
    if (!pendente?.partidaId) return mostrarRanking(null);
    const estaRodada = rodada;
    hud.definirRanking({ texto: "enviando seu tempo para o ranking..." });
    const resultado = await concluirComPendente();
    if (estaRodada !== rodada) return;
    if (depoisDoPerfil && !resultado.ok) return mostrarRanking(null);
    mostrarRanking(resultado);
  }

  function entrarNoRanking() {
    abrirPerfil({
      titulo: "Entrar no ranking",
      aoFechar: (salvo) => {
        if (salvo && !scene.isDisposed) reenviar({ depoisDoPerfil: true });
      },
    });
  }

  function vencer() {
    jogo.estado = "fim";
    jogador.parar();
    desenho.cancelar();
    borracha.parar();
    audio.borracha(0);
    audio.vitoria();
    const tempoMs = Math.round(jogo.tempo * 1000);
    const novoRecorde = progresso.concluir(indice, def.id, dif.id, jogo.tempo);
    const estaRodada = rodada;
    const comTentativa = Boolean(tentativa);
    if (comTentativa) hud.definirRanking({ texto: "enviando seu tempo para o ranking..." });
    else if (estaDisponivel()) hud.definirRanking({});
    else mostrarRanking(null);
    registrarVitoria(tempoMs).then((resultado) => {
      if (resultado && estaRodada === rodada) mostrarRanking(resultado);
    });
    if (!comTentativa && estaDisponivel()) {
      verificarConexao().then((conexao) => {
        if (estaRodada === rodada) mostrarRanking(conexao.disponivel ? null : conexao);
      });
    }
    virandoPagina = true;
    virarPagina(scene, cam.camera, visual.tema).then((p) => {
      if (scene.isDisposed) return;
      virandoPagina = false;
      paginaVirada = p;
      brilho.isEnabled = false;
      const textos = textoDaVitoria({ fases: FASES, capitulos: CAPITULOS, indice });
      hud.mostrarFim({
        venceu: true,
        titulo: textos.titulo,
        subtitulo: textos.subtitulo,
        tempo: formatarTempoPreciso(jogo.tempo),
        resumo: `vidas ${jogo.vidas}/${vidasMax}  ·  dificuldade ${dif.nome}`,
        recorde: textoDoRecordeLocal({ novo: novoRecorde, recorde: progresso.recorde(def.id, dif.id) }),
        botao: rotuloDaProxima(destinoDaProxima(FASES, indice)),
        comDeNovo: true,
        comRanking: true,
      });
      acaoPrincipal = acoes.proxima;
    });
  }

  function recomecar() {
    esperaDaMorte = null;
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
      pisoNoCheckpoint: tinta.inicial,
      tracosNoCheckpoint: [],
    });
    jogador.travado = false;
    jogador.reviver(jogo.checkpoint);
    controleMecanica.aoRecomecar?.();
    borracha.resetar(jogo.checkpoint, dif.esperaBorracha);
    cam.seguir(jogo.checkpoint, 1, 0, true);
    hud.mostrar("jogo");
    hud.aviso(nome, 2.2);
    comecarTentativa();
  }

  function pausar(sim) {
    if (jogo.estado === "fim") return;
    jogo.estado = sim ? "pausado" : "jogando";
    entrada.consumirPulo();
    audio.borracha(0);
    audio.riscar(false);
    desenho.cancelar();
    hud.mostrar(sim ? "pausa" : "jogo");
  }

  let acaoPrincipal = recomecar;
  aoAcionar(hud.botaoPrincipal, () => acaoPrincipal());
  aoAcionar(hud.botaoMenuFim, () => acoes.menu());
  aoAcionar(hud.botaoDeNovo, () => recomecar());
  aoAcionar(hud.botaoRankingAcao, () => acaoDoRanking?.());
  aoAcionar(hud.botaoRankingFase, () =>
    abrirRanking({
      fases: FASES,
      capitulos: CAPITULOS,
      faseId: def.id,
      dificuldade: dif.id,
      recordeLocal: (faseId, difId) => progresso.recorde(faseId, difId),
    })
  );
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
  entrada.aoPressionar("Escape", () => (folhaAberta() ? fecharFolhaDoTopo() : alternarPausa()));
  entrada.aoPressionar("KeyP", alternarPausa);
  entrada.aoPressionar("KeyR", () => !virandoPagina && recomecar());
  for (const codigo of ["Enter", "NumpadEnter"]) entrada.aoPressionar(codigo, () => hud.navegacao.confirmar());
  for (const codigo of ["ArrowUp", "KeyW"]) entrada.aoPressionar(codigo, () => hud.navegacao.mover(-1));
  for (const codigo of ["ArrowDown", "KeyS"]) entrada.aoPressionar(codigo, () => hud.navegacao.mover(1));

  let relogio = 0;
  const larguraFase = fase.saida.posicao.x - fase.spawn.x;
  const estadoEspeciais = { jogador, desenho, borracha, perderVida, audio, efeitos, fisica, jogo, hud };

  const passoDoQuadro = () => Math.min(engine.getDeltaTime() / 1000, PASSO_MAXIMO);

  scene.onBeforeAnimationsObservable.add(() => {
    scene.physicsEnabled = jogo.estado !== "pausado";
    fisica.setTimeStep(passoDoQuadro());
  });

  scene.onBeforeRenderObservable.add(() => {
    const dt = passoDoQuadro();
    if (tela?.bloqueada && jogo.estado === "jogando") pausar(true);
    toque.mostrar(entrada.toque && jogo.estado === "jogando");
    if (jogo.estado === "pausado") return;
    avancarEsperaDaMorte(dt);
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
      fecharTodasAsFolhas();
      document.removeEventListener("visibilitychange", aoEsconderPagina);
      toque.dispose();
      controleMecanica.descartar?.();
      audio.borracha(0);
      audio.riscar(false);
      scene.dispose();
    },
  };
}
