import { MeshBuilder } from "@babylonjs/core";
import { criarRabiscoSolido, materialCaneta, circulo } from "./rabiscoSolido.js";

const LARGURA = 3;
const ALTURA = 2.1;
const ACIMA_DA_BORRACHA = 1.7;
const Z_DO_CLIPE = -0.98;
const VEL_LADO = 40;
const VEL_QUEDA = 26;

function desenhoDoClipe() {
  const pontos = [
    [0, 0.6],
    [0, 3.1],
    ...circulo(0.5, 3.1, 0.5, 0.5, 12, Math.PI, 0),
    [1, 0.6],
    ...circulo(0.55, 0.6, 0.45, 0.45, 12, 0, -Math.PI),
    [0.1, 2.7],
    ...circulo(0.45, 2.7, 0.35, 0.35, 10, Math.PI, 0),
    [0.8, 1.2],
  ];
  return pontos.map(([x, y]) => [(x - 0.5) * LARGURA, y * ALTURA]);
}

function aproximar(valor, alvo, passo) {
  if (Math.abs(alvo - valor) <= passo) return alvo;
  return valor + Math.sign(alvo - valor) * passo;
}

export function clipeGigante(scene, ctx, { botoes, espera: [xEspera, yEspera] }) {
  const clipe = criarRabiscoSolido(scene, ctx, {
    tracos: [desenhoDoClipe()],
    cor: "#9aa3ad",
    raio: 0.17,
    solido: false,
    posicao: [xEspera, yEspera],
    nome: "clipeGigante",
  });
  clipe.no.position.z = Z_DO_CLIPE;
  clipe.malhas[0].material = materialCaneta(scene, "#8a94a0", 0.3);
  const fio = MeshBuilder.CreateCylinder("fioDoClipe", { height: 1, diameter: 0.06, tessellation: 6 }, scene);
  fio.material = materialCaneta(scene, "#555555", 0.3);
  if (ctx.raiz) fio.parent = ctx.raiz;
  const topoDoFio = yEspera + 30;

  let estado = "pendurado";
  let pego = null;
  let tempo = 0;
  let guardado = null;

  function colocar(x, y) {
    clipe.no.position.x = x;
    clipe.no.position.y = y;
    const base = y + 3.4 * ALTURA;
    fio.scaling.y = Math.max(0.1, topoDoFio - base);
    fio.position.set(x, (topoDoFio + base) / 2, Z_DO_CLIPE);
  }
  colocar(xEspera, yEspera);

  function prender(borracha) {
    borracha.parar();
    borracha.raiz.setEnabled(true);
    borracha.x = pego.x;
    borracha.y = pego.y;
    borracha.raiz.position.set(pego.x, pego.y + Math.abs(Math.sin(tempo * 9)) * 0.06, 0);
    borracha.corpoNo.rotation.z = Math.sin(tempo * 23) * 0.05;
  }

  function somDoClipe(audio) {
    audio?._tom(880, 0.08, { tipo: "square", vol: 0.06, ate: 660 });
    audio?._tom(1320, 0.14, { tipo: "triangle", vol: 0.05 });
    audio?._chiado(0.15, { vol: 0.25, freq: 2400, q: 3 });
  }

  return {
    get pego() {
      return estado === "preso";
    },
    get pressionado() {
      return estado === "preso";
    },
    atualizar(dt, { borracha, hud, audio, efeitos }) {
      tempo += dt;
      if (estado === "pendurado") {
        colocar(xEspera, yEspera + Math.sin(tempo * 1.3) * 0.15);
        if (botoes.every((b) => b.pressionado)) {
          estado = "caindo";
          audio?._tom(220, 0.25, { tipo: "sawtooth", vol: 0.04, ate: 440 });
        }
        return;
      }
      if (estado === "caindo") {
        const x = clipe.no.position.x;
        const y = clipe.no.position.y;
        if (!borracha.ativa) {
          colocar(aproximar(x, xEspera, VEL_LADO * dt), aproximar(y, yEspera, VEL_QUEDA * dt));
          return;
        }
        const alvoX = borracha.x;
        const alvoY = borracha.y - ACIMA_DA_BORRACHA;
        const novoX = aproximar(x, alvoX, VEL_LADO * dt);
        const novoY = Math.abs(alvoX - novoX) < 3 ? aproximar(y, alvoY, VEL_QUEDA * dt) : y;
        colocar(novoX, novoY);
        if (Math.abs(alvoX - novoX) < 0.4 && Math.abs(alvoY - novoY) < 0.4) {
          estado = "preso";
          pego = { x: borracha.x, y: borracha.y };
          somDoClipe(audio);
          efeitos?.puf(borracha.raiz.position.clone());
          hud?.aviso("a Borracha ficou presa no clipe!", 2.6);
        }
        return;
      }
      prender(borracha);
      colocar(pego.x, pego.y - ACIMA_DA_BORRACHA);
    },
    salvar() {
      guardado = { estado: estado === "preso" ? "preso" : "pendurado", pego };
    },
    restaurar() {
      if (!guardado) return;
      estado = guardado.estado;
      pego = guardado.pego;
      if (estado === "pendurado") colocar(xEspera, yEspera);
    },
    resetar() {
      estado = "pendurado";
      pego = null;
      guardado = null;
      colocar(xEspera, yEspera);
    },
  };
}
