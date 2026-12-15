import {
  Vector3,
  Quaternion,
  Color3,
  StandardMaterial,
  DynamicTexture,
  Texture,
  PhysicsMaterialCombineMode,
  PhysicsMotionType,
  PhysicsRaycastResult,
} from "@babylonjs/core";
import { PINCEL_CANETA } from "./pinceis.js";
import { anguloEmZ } from "../objetos/peso.js";
import { capsulaDoJogador, capsulaTocaSegmento } from "../objetos/colisao.js";

const MASSA_POR_UNIDADE = 0.5;
const MASSA_MINIMA = 0.5;
const INERCIA_DO_PESO = 20;
const VEL_MAXIMA = 16;
const QUEDA_QUE_FAZ_BARULHO = 5;
const TEMPO_PARA_ASSENTAR = 0.1;
const QUIETO = 0.35;
const MEIA_ESPESSURA = 0.13;
const MASCARA_JOGADOR = 2;
const TODAS_AS_MASCARAS = 0xffffffff;
const ALCANCE_DO_APOIO = 0.3;
const EIXO_Z = new Vector3(0, 0, 1);
const MATERIAL_FISICO = {
  friction: 0.85,
  staticFriction: 1.1,
  restitution: 0,
  frictionCombine: PhysicsMaterialCombineMode.MAXIMUM,
  restitutionCombine: PhysicsMaterialCombineMode.MINIMUM,
};
const MATERIAL_ASSENTADO = {
  friction: 0,
  staticFriction: 0,
  restitution: 0,
  frictionCombine: PhysicsMaterialCombineMode.MINIMUM,
  restitutionCombine: PhysicsMaterialCombineMode.MINIMUM,
};

function inerciaEmZ(inercia, orientacao) {
  const eixo = new Vector3();
  let soma = 0;
  for (const [base, valor] of [
    [Vector3.Right(), inercia.x],
    [Vector3.Up(), inercia.y],
    [Vector3.Forward(), inercia.z],
  ]) {
    base.rotateByQuaternionToRef(orientacao, eixo);
    soma += eixo.z * eixo.z * valor;
  }
  return soma;
}

function atravessarJogador(tr, sim) {
  const mascara = sim ? TODAS_AS_MASCARAS & ~MASCARA_JOGADOR : TODAS_AS_MASCARAS;
  const material = sim ? MATERIAL_FISICO : MATERIAL_ASSENTADO;
  for (const forma of [tr.forma, ...tr.filhos]) {
    forma.filterCollideMask = mascara;
    forma.material = material;
  }
}

export function massaDoGiz(comprimento) {
  return Math.max(MASSA_MINIMA, comprimento * MASSA_POR_UNIDADE);
}

function prepararGiz(tr) {
  const corpo = tr.corpo;
  const massa = massaDoGiz(tr.comprimento);
  const massaFisica = massa * INERCIA_DO_PESO;
  corpo.setMassProperties({});
  const calculada = corpo.getMassProperties();
  const proporcao = calculada.mass > 0 ? massaFisica / calculada.mass : 1;
  tr.propriedadesDeMassa = {
    mass: massaFisica,
    centerOfMass: calculada.centerOfMass,
    inertia: new Vector3(0, 0, Math.max(0.01, inerciaEmZ(calculada.inertia, calculada.inertiaOrientation) * proporcao)),
    inertiaOrientation: Quaternion.Identity(),
  };
  corpo.setMassProperties(tr.propriedadesDeMassa);
  corpo.setLinearDamping(0.12);
  corpo.setAngularDamping(0.9);
  atravessarJogador(tr, true);
  tr.massa = massa;
  tr.vyAnterior = 0;
  tr.quieto = 0;
  tr.assentado = false;
}

export const PINCEL_GIZ = {
  id: "giz",
  nome: "giz de cera pesado",
  cor: "#f08a24",
  fisica: "dinamico",
  custo: 1.5,
  espessura: 2.1,
  emissao: 0.4,
  aoCriar: prepararGiz,
};

function texturaDeGiz(scene) {
  const largura = 64;
  const altura = 512;
  const tex = new DynamicTexture("texGiz", { width: largura, height: altura }, scene, true);
  const c = tex.getContext();
  c.fillStyle = "#f39a3d";
  c.fillRect(0, 0, largura, altura);
  for (let i = 0; i < 260; i++) {
    const y = Math.random() * altura;
    const x = Math.random() * largura;
    c.strokeStyle = Math.random() < 0.6 ? "rgba(196,92,18,0.55)" : "rgba(255,214,150,0.6)";
    c.lineWidth = 1 + Math.random() * 2.5;
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + (Math.random() - 0.5) * 4, y + 20 + Math.random() * 60);
    c.stroke();
  }
  tex.update();
  tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
  tex.vScale = 3;
  return tex;
}

function materiaisDoGiz(scene) {
  const tinta = new StandardMaterial("matTraco-giz", scene);
  tinta.diffuseTexture = texturaDeGiz(scene);
  tinta.diffuseColor = Color3.White();
  tinta.emissiveColor = Color3.FromHexString(PINCEL_GIZ.cor).scale(0.38);
  tinta.specularColor = Color3.Black();
  const eco = new StandardMaterial("matTracoEco-giz", scene);
  eco.diffuseColor = Color3.FromHexString("#c4621a");
  eco.emissiveColor = Color3.FromHexString("#c4621a").scale(0.5);
  eco.alpha = 0.35;
  eco.specularColor = Color3.Black();
  return { tinta, eco };
}

function criarFirmador(scene, desenho, jogador, audio, efeitos) {
  const v = new Vector3();
  const w = new Vector3();
  const de = new Vector3();
  const ate = new Vector3();
  const acerto = new PhysicsRaycastResult();
  const velApoio = new Vector3();
  const fisica = scene.getPhysicsEngine();

  function apoioFirme(tr) {
    const pontos = desenho.pontosNoMundo(tr);
    let menor = Infinity;
    let maior = -Infinity;
    let soma = 0;
    for (const p of pontos) {
      soma += p.x;
      de.set(p.x, p.y, 0);
      ate.set(p.x, p.y - ALCANCE_DO_APOIO, 0);
      fisica.raycastToRef(de, ate, acerto, { collideWith: 1, ignoreBody: tr.corpo });
      if (!acerto.hasHit || !acerto.body) continue;
      const outro = desenho.tracoDoCorpo(acerto.body);
      if (outro && !outro.assentado) return false;
      if (!outro && acerto.body.getMotionType() !== PhysicsMotionType.STATIC) {
        acerto.body.getLinearVelocityToRef(velApoio);
        if (velApoio.lengthSquared() > 0.0004) return false;
      }
      menor = Math.min(menor, p.x);
      maior = Math.max(maior, p.x);
    }
    const centro = soma / pontos.length;
    return menor <= centro + 0.05 && maior >= centro - 0.05;
  }

  function assentar(tr) {
    tr.corpo.setMotionType(PhysicsMotionType.ANIMATED);
    tr.corpo.setLinearVelocity(Vector3.Zero());
    tr.corpo.setAngularVelocity(Vector3.Zero());
    atravessarJogador(tr, false);
    tr.assentado = true;
  }

  function soltar(tr) {
    tr.corpo.setMotionType(PhysicsMotionType.DYNAMIC);
    tr.corpo.setMassProperties(tr.propriedadesDeMassa);
    atravessarJogador(tr, true);
    tr.assentado = false;
    tr.quieto = 0;
    tr.vyAnterior = 0;
  }

  function tocaJogador(tr) {
    if (jogador.morto) return false;
    const c = capsulaDoJogador(jogador.posicao);
    const pontos = desenho.pontosNoMundo(tr);
    for (let i = 0; i < pontos.length - 1; i++) {
      const a = pontos[i];
      const b = pontos[i + 1];
      if (capsulaTocaSegmento(c, a.x, a.y, b.x, b.y, MEIA_ESPESSURA + 0.1)) return true;
    }
    return false;
  }

  function cair(tr) {
    const corpo = tr.corpo;
    const no = tr.no;
    corpo.getLinearVelocityToRef(v);
    corpo.getAngularVelocityToRef(w);
    let corrigir = false;
    if (Math.abs(no.position.z) > 0.01 || Math.abs(v.z) > 0.01) {
      v.z = -no.position.z * 8;
      corrigir = true;
    }
    const rapidez = Math.hypot(v.x, v.y);
    if (rapidez > VEL_MAXIMA) {
      v.x *= VEL_MAXIMA / rapidez;
      v.y *= VEL_MAXIMA / rapidez;
      corrigir = true;
    }
    if (corrigir) corpo.setLinearVelocity(v);
    if (Math.abs(w.x) > 0.01 || Math.abs(w.y) > 0.01) {
      w.x = 0;
      w.y = 0;
      corpo.setAngularVelocity(w);
    }
    const q = no.rotationQuaternion;
    if (q && (Math.abs(q.x) > 0.02 || Math.abs(q.y) > 0.02)) {
      corpo.disablePreStep = false;
      no.rotationQuaternion = Quaternion.RotationAxis(EIXO_Z, anguloEmZ(q));
      scene.onAfterPhysicsObservable.addOnce(() => (corpo.disablePreStep = true));
    }
    if (tr.vyAnterior < -QUEDA_QUE_FAZ_BARULHO && v.y > -1.5) {
      const forca = Math.min(1, -tr.vyAnterior / 14);
      audio?._chiado(0.2, { vol: 0.3 + forca * 0.3, freq: 170, tipo: "lowpass" });
      audio?._tom(70, 0.2, { tipo: "sine", vol: 0.1 + forca * 0.12, ate: 45 });
      const pontos = desenho.pontosNoMundo(tr);
      const baixo = pontos.reduce((menor, p) => (p.y < menor.y ? p : menor), pontos[0]);
      efeitos?.poeira(new Vector3(baixo.x, baixo.y - 0.12, 0));
    }
    tr.vyAnterior = v.y;
    return Math.hypot(v.x, v.y) < QUIETO && Math.abs(w.z) < QUIETO;
  }

  return (tr, dt) => {
    if (tr.assentado) {
      if (!apoioFirme(tr)) soltar(tr);
      return;
    }
    tr.quieto = cair(tr) ? tr.quieto + dt : 0;
    if (tr.quieto >= TEMPO_PARA_ASSENTAR && apoioFirme(tr) && !tocaJogador(tr)) assentar(tr);
  };
}

export const giz = {
  id: "giz",
  nome: "Giz de Cera",
  descricao: "Q ou Tab troca para o giz de cera pesado: o que ele desenha cai de verdade e aperta botões.",
  pinceis: [PINCEL_CANETA, PINCEL_GIZ],
  instalar({ scene, desenho, jogador, fase, jogo, audio, efeitos }) {
    desenho.materiais.set(PINCEL_GIZ.id, materiaisDoGiz(scene));
    const firmar = criarFirmador(scene, desenho, jogador, audio, efeitos);
    let checkpoint = jogo.checkpoint;
    return {
      atualizar(dt, estado) {
        if (estado.jogo.checkpoint !== checkpoint) {
          checkpoint = estado.jogo.checkpoint;
          for (const e of fase.especiais) e.salvar?.();
        }
        for (const tr of [...desenho.tracos]) {
          if (tr.pincel !== PINCEL_GIZ) continue;
          if (tr.no.position.y + tr.pontos[0].y < fase.limiteQueda - 6) desenho.apagar(tr, true);
          else firmar(tr, dt);
        }
      },
      aoReviver() {
        for (const e of fase.especiais) e.restaurar?.();
      },
    };
  },
};
