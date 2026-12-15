import { Vector3, PhysicsRaycastResult } from "@babylonjs/core";
import { PINCEL_CANETA } from "./pinceis.js";
import { prepararCorrente, estadoDoCiclo, ventoNoCorpo, somarVento, origemDoSopro, distanciaDaCorrente } from "./correntes.js";
import { criarFonteDeVento } from "../objetos/ventiladores.js";
import { criarLinhasDeVento } from "../objetos/linhasDeVento.js";
import { capsulaDoJogador, capsulaTocaCirculo } from "../objetos/colisao.js";

const MASCARA_CENARIO = 1;
const DISTANCIA_AUDIVEL = 16;
const NOMES_DAS_BOLAS = new Set(["bolaPapel", "zero"]);
const ARRASTO_DAS_BOLAS = 1.6;

function estiloDaCorrente(c) {
  if (c.estilo) return c.estilo;
  if (c.tipo === "vapor") return "vapor";
  if (c.tipo === "secador") return "quente";
  return c.puxa ? "puxa" : "sopro";
}

function criarSopro(audio) {
  let cadeia = null;
  function montar() {
    const ctx = audio.ctx;
    const fonte = ctx.createBufferSource();
    fonte.buffer = audio.ruido;
    fonte.loop = true;
    const filtro = ctx.createBiquadFilter();
    filtro.type = "bandpass";
    filtro.frequency.value = 600;
    filtro.Q.value = 0.6;
    const ganho = ctx.createGain();
    ganho.gain.value = 0;
    fonte.connect(filtro).connect(ganho).connect(audio.mestre);
    fonte.start(0, Math.random());
    cadeia = { fonte, filtro, ganho };
  }
  return {
    volume(alvo) {
      if (!audio?.ctx || !audio.ruido) return;
      if (!cadeia) {
        if (alvo <= 0) return;
        montar();
      }
      const agora = audio.ctx.currentTime;
      cadeia.ganho.gain.setTargetAtTime(alvo, agora, 0.15);
      cadeia.filtro.frequency.setTargetAtTime(450 + alvo * 4000, agora, 0.2);
    },
    parar() {
      if (!cadeia) return;
      cadeia.fonte.stop();
      cadeia.fonte.disconnect();
      cadeia.ganho.disconnect();
      cadeia = null;
    },
  };
}

function rastrearBolas(scene) {
  const bolas = new Set();
  const observador = scene.onNewMeshAddedObservable.add((malha) => {
    if (!NOMES_DAS_BOLAS.has(malha.name)) return;
    bolas.add(malha);
    malha.onDisposeObservable.addOnce(() => bolas.delete(malha));
  });
  return {
    bolas,
    descartar() {
      scene.onNewMeshAddedObservable.remove(observador);
    },
  };
}

function soprarNaVelocidade(v, vento, dt) {
  if (vento > 0 && v < vento) return Math.min(vento, v + vento * ARRASTO_DAS_BOLAS * dt);
  if (vento < 0 && v > vento) return Math.max(vento, v + vento * ARRASTO_DAS_BOLAS * dt);
  return v;
}

export const vento = {
  id: "vento",
  nome: "Corrente de ar",
  descricao: "O vento empurra o Rabisco. Use as correntes a favor e desenhe paredes para se proteger delas.",
  pinceis: [PINCEL_CANETA],
  instalar({ scene, jogo, jogador, fase, audio, brilho, sombras, efeitos }) {
    const correntes = (fase.def.correntes ?? []).map(prepararCorrente);
    if (!correntes.length) return {};
    const ctxObjetos = { brilho, sombras, efeitos, audio };
    const fontes = correntes.map((c) => criarFonteDeVento(scene, ctxObjetos, c));
    const linhas = correntes.map((c) => criarLinhasDeVento(scene, c, estiloDaCorrente(c)));
    const estados = correntes.map((c) => estadoDoCiclo(c.ciclo, 0));
    const intensidades = estados.map((e) => e.intensidade);
    const tiques = correntes.map(() => 0);
    const sopro = criarSopro(audio);
    const rastreio = rastrearBolas(scene);
    const fisica = scene.getPhysicsEngine();
    const resultado = new PhysicsRaycastResult();
    const de = new Vector3();
    const ate = new Vector3();
    const noJogador = { x: 0, y: 0 };
    const naBola = { x: 0, y: 0 };
    const velBola = new Vector3();
    let t = 0;

    function livre(c, x, y) {
      if (!fisica) return true;
      const [ox, oy] = origemDoSopro(c, x, y);
      de.set(ox, oy, 0);
      ate.set(x, y, 0);
      fisica.raycastToRef(de, ate, resultado, { collideWith: MASCARA_CENARIO });
      return !resultado.hasHit;
    }

    function ventoEm(x, y, out = { x: 0, y: 0 }) {
      out.x = 0;
      out.y = 0;
      return somarVento(correntes, intensidades, x, y, livre, out);
    }

    scene.metadata = { ...(scene.metadata ?? {}), vento: { ventoEm, estados, correntes } };

    const silenciar = scene.onBeforeRenderObservable.add(() => {
      if (jogo.estado !== "jogando") sopro.volume(0);
    });

    function avisarComSom(i, antes, depois, dt) {
      const p = jogador.posicao;
      const perto = distanciaDaCorrente(correntes[i], p.x, p.y) < DISTANCIA_AUDIVEL;
      if (!perto || !audio) return;
      if (depois.ligada && !antes.ligada) audio._chiado?.(0.55, { vol: 0.14, freq: 750, q: 0.5 });
      if (depois.avisando) {
        tiques[i] -= dt;
        if (tiques[i] <= 0) {
          tiques[i] = 0.22;
          audio._tom?.(1250, 0.035, { tipo: "square", vol: 0.025 });
        }
      } else tiques[i] = 0;
    }

    function soprarBolas(dt) {
      for (const malha of rastreio.bolas) {
        const corpo = malha.physicsBody;
        if (!corpo) continue;
        ventoEm(malha.position.x, malha.position.y, naBola);
        if (!naBola.x && !naBola.y) continue;
        corpo.getLinearVelocityToRef(velBola);
        velBola.x = soprarNaVelocidade(velBola.x, naBola.x, dt);
        velBola.y = soprarNaVelocidade(velBola.y, naBola.y, dt);
        corpo.setLinearVelocity(velBola);
      }
    }

    function tocouFonteMortal(p) {
      const capsula = capsulaDoJogador(p);
      return correntes.some(
        (c, i) => c.mortal && intensidades[i] > 0.2 && capsulaTocaCirculo(capsula, c.x - c.dx * 0.3, c.y - c.dy * 0.3, c.mortal)
      );
    }

    function reiniciar() {
      t = 0;
      fontes.forEach((f) => f.resetar());
      linhas.forEach((l) => l.resetar());
    }

    return {
      atualizar(dt, { perderVida }) {
        t += dt;
        let ambiente = 0;
        const p = jogador.posicao;
        for (let i = 0; i < correntes.length; i++) {
          const antes = estados[i];
          const depois = estadoDoCiclo(correntes[i].ciclo, t);
          estados[i] = depois;
          intensidades[i] = depois.intensidade;
          fontes[i].atualizar(dt, depois, t);
          linhas[i].atualizar(dt, depois.intensidade);
          avisarComSom(i, antes, depois, dt);
          const d = distanciaDaCorrente(correntes[i], p.x, p.y);
          ambiente += depois.intensidade * Math.max(0, 1 - d / DISTANCIA_AUDIVEL);
        }
        let exposto = 0;
        if (!jogador.morto) {
          ventoNoCorpo(correntes, intensidades, p.x, p.y, livre, noJogador);
          jogador.vento.x += noJogador.x;
          jogador.vento.y += noJogador.y;
          exposto = Math.min(1, Math.hypot(noJogador.x, noJogador.y) / 10);
          if (tocouFonteMortal(p)) perderVida();
        }
        soprarBolas(dt);
        sopro.volume(Math.min(0.24, ambiente * 0.05 + exposto * 0.17));
      },
      aoRecomecar: reiniciar,
      descartar() {
        sopro.parar();
        rastreio.descartar();
        scene.onBeforeRenderObservable.remove(silenciar);
        linhas.forEach((l) => l.descartar());
      },
    };
  },
};
