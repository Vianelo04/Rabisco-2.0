import {
  MeshBuilder,
  Mesh,
  Vector3,
  Matrix,
  Quaternion,
  StandardMaterial,
  Color3,
  TransformNode,
  PhysicsBody,
  PhysicsMotionType,
  PhysicsShapeBox,
  PhysicsShapeContainer,
  PointerEventTypes,
} from "@babylonjs/core";
import { CUSTO_TINTA_POR_UNIDADE as CUSTO_POR_UNIDADE } from "../nucleo/regras.js";
import { PINCEL_CANETA } from "../mecanicas/pinceis.js";
import { anguloEmZ, pontosNoMundo } from "../objetos/peso.js";

const PASSO_MINIMO = 0.18;
const PASSO_MAXIMO = 0.45;
const RAIO = 0.075;
const ESPESSURA_COLISAO = 0.26;
const EIXO_Z = new Vector3(0, 0, 1);
const MASSA_POR_UNIDADE = 0.35;

export class Desenho {
  constructor(scene, camera, ctx) {
    this.scene = scene;
    this.camera = camera;
    this.ctx = ctx;
    this.tracos = [];
    this.atual = null;
    this.porCorpo = new Map();
    this.materiais = new Map();
    this.pinceis = ctx.pinceis?.length ? ctx.pinceis : [PINCEL_CANETA];
    this.indicePincel = 0;
    this.ponteiro = null;
    this.ponteiroX = 0;
    this.ponteiroY = 0;

    scene.onPointerObservable.add((info) => {
      const e = info.event;
      const doTraco = this.atual && e.pointerId === this.ponteiro;
      switch (info.type) {
        case PointerEventTypes.POINTERDOWN:
          if (e.button === 2) this.desfazer();
          else if (e.button === 0 && !this.atual) {
            this.ponteiro = e.pointerId;
            this._lerPonteiro(e);
            this.comecar();
          }
          break;
        case PointerEventTypes.POINTERMOVE:
          if (doTraco) {
            this._lerPonteiro(e);
            this.continuar();
          }
          break;
        case PointerEventTypes.POINTERUP:
          if (doTraco && e.button === 0) this.terminar();
          break;
      }
    });
  }

  _lerPonteiro(e) {
    const motor = this.scene.getEngine();
    const caixa = motor.getInputElementClientRect();
    if (!caixa?.width || !caixa.height) return;
    this.ponteiroX = ((e.clientX - caixa.left) * motor.getRenderWidth()) / caixa.width;
    this.ponteiroY = ((e.clientY - caixa.top) * motor.getRenderHeight()) / caixa.height;
  }

  get pincel() {
    return this.pinceis[this.indicePincel];
  }

  trocarPincel(indice = (this.indicePincel + 1) % this.pinceis.length) {
    if (this.atual || indice === this.indicePincel || !this.pinceis[indice]) return false;
    this.indicePincel = indice;
    return true;
  }

  tracoDoCorpo(corpo) {
    return corpo ? (this.porCorpo.get(corpo) ?? null) : null;
  }

  pontosNoMundo(tr) {
    if (!tr.dinamico) return tr.pontos;
    const p = tr.no.position;
    return pontosNoMundo(tr.pontos, p.x, p.y, anguloEmZ(tr.no.rotationQuaternion));
  }

  _custo(distancia, pincel = this.pincel) {
    return distancia * CUSTO_POR_UNIDADE * (pincel.custo ?? 1);
  }

  _materiais(pincel) {
    if (!this.materiais.has(pincel.id)) {
      const cor = Color3.FromHexString(pincel.cor);
      const tinta = new StandardMaterial("matTraco-" + pincel.id, this.scene);
      tinta.diffuseColor = cor;
      tinta.emissiveColor = cor.scale(pincel.emissao ?? 0.55);
      tinta.specularColor = new Color3(0.25, 0.25, 0.3);
      const eco = new StandardMaterial("matTracoEco-" + pincel.id, this.scene);
      eco.diffuseColor = cor;
      eco.emissiveColor = cor.scale(0.7);
      eco.alpha = 0.4;
      eco.specularColor = Color3.Black();
      this.materiais.set(pincel.id, { tinta, eco });
    }
    return this.materiais.get(pincel.id);
  }

  _pontoDoMouse() {
    const escala = this.scene.getEngine().getHardwareScalingLevel();
    const raio = this.scene.createPickingRay(this.ponteiroX * escala, this.ponteiroY * escala, Matrix.Identity(), this.camera);
    const t = -raio.origin.z / raio.direction.z;
    const p = raio.origin.add(raio.direction.scale(t));
    p.z = 0;
    return p;
  }

  comecar() {
    if (!this.ctx.podeDesenhar() || this.atual) return;
    if (this.ctx.jogo.tinta <= 0.5) {
      this.ctx.hud.aviso("sem tinta!");
      this.ctx.audio.erro();
      return;
    }
    const p = this._pontoDoMouse();
    this.atual = { pontos: [p], visual: [this._tremer(p)], comprimento: 0, malhas: [], pincel: this.pincel };
    this.ctx.audio.riscar(true);
  }

  _tremer(p) {
    return new Vector3(p.x + (Math.random() - 0.5) * 0.05, p.y + (Math.random() - 0.5) * 0.05, 0);
  }

  continuar() {
    const tr = this.atual;
    const alvo = this._pontoDoMouse();
    let ultimo = tr.pontos[tr.pontos.length - 1];
    let dist = Vector3.Distance(ultimo, alvo);
    if (dist < PASSO_MINIMO) return;

    const partes = Math.ceil(dist / PASSO_MAXIMO);
    let adicionou = false;
    for (let i = 1; i <= partes; i++) {
      const p = Vector3.Lerp(ultimo, alvo, i / partes);
      const d = Vector3.Distance(tr.pontos[tr.pontos.length - 1], p);
      const custo = this._custo(d, tr.pincel);
      if (this.ctx.jogo.tinta < custo) {
        this.ctx.hud.aviso("sem tinta!");
        this.ctx.audio.erro();
        this._redesenhar();
        this.terminar();
        return;
      }
      this.ctx.jogo.tinta -= custo;
      tr.pontos.push(p);
      tr.visual.push(this._tremer(p));
      tr.comprimento += d;
      adicionou = true;
    }
    if (adicionou) this._redesenhar();
  }

  _redesenhar() {
    const tr = this.atual;
    tr.malhas.forEach((m) => m.dispose());
    tr.malhas = [];
    if (tr.visual.length < 2) return;
    const materiais = this._materiais(tr.pincel);
    const raio = RAIO * (tr.pincel.espessura ?? 1);
    const principal = MeshBuilder.CreateTube("traco", { path: tr.visual, radius: raio, tessellation: 7, cap: Mesh.CAP_ALL }, this.scene);
    principal.material = materiais.tinta;
    const eco = MeshBuilder.CreateTube(
      "tracoEco",
      { path: tr.visual.map((p) => new Vector3(p.x + 0.05, p.y - 0.04, -0.05)), radius: raio * 0.6, tessellation: 5 },
      this.scene
    );
    eco.material = materiais.eco;
    tr.malhas.push(principal, eco);
  }

  terminar() {
    const tr = this.atual;
    if (!tr) return;
    this.atual = null;
    this.ctx.audio.riscar(false);

    if (tr.pontos.length < 2 || tr.comprimento < 0.4) {
      this.ctx.jogo.tinta += this._custo(tr.comprimento, tr.pincel);
      tr.malhas.forEach((m) => m.dispose());
      return;
    }

    const no = new TransformNode("tracoFisico", this.scene);
    const forma = new PhysicsShapeContainer(this.scene);
    const filhos = [];
    for (let i = 0; i < tr.pontos.length - 1; i++) {
      const a = tr.pontos[i];
      const b = tr.pontos[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const comp = Math.hypot(dx, dy);
      if (comp < 0.001) continue;
      const caixa = new PhysicsShapeBox(
        Vector3.Zero(),
        Quaternion.Identity(),
        new Vector3(comp + 0.08, ESPESSURA_COLISAO, 1.6),
        this.scene
      );
      caixa.filterMembershipMask = 1;
      forma.addChild(caixa, new Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, 0), Quaternion.RotationAxis(EIXO_Z, Math.atan2(dy, dx)));
      filhos.push(caixa);
    }
    forma.filterMembershipMask = 1;
    const dinamico = tr.pincel.fisica === "dinamico";
    if (dinamico) tr.malhas.forEach((m) => (m.parent = no));
    const corpo = new PhysicsBody(no, dinamico ? PhysicsMotionType.DYNAMIC : PhysicsMotionType.STATIC, false, this.scene);
    corpo.shape = forma;
    if (dinamico) corpo.setMassProperties({ mass: Math.max(0.3, tr.comprimento * MASSA_POR_UNIDADE) });

    tr.malhas.forEach((m) => this.ctx.sombras.addShadowCaster(m));
    Object.assign(tr, { no, corpo, forma, filhos, dinamico });
    this.tracos.push(tr);
    this.porCorpo.set(corpo, tr);
    tr.pincel.aoCriar?.(tr, this);
    this.ctx.audio.traco();
  }

  apagar(tr, silencioso = false) {
    const i = this.tracos.indexOf(tr);
    if (i < 0) return;
    this.tracos.splice(i, 1);
    this.porCorpo.delete(tr.corpo);
    if (!silencioso) {
      this.ctx.efeitos.farelos(tr.pontos[Math.floor(tr.pontos.length / 2)]);
      this.ctx.audio.apagar();
    }
    tr.malhas.forEach((m) => {
      this.ctx.sombras.removeShadowCaster(m);
      m.dispose();
    });
    tr.corpo.dispose();
    tr.filhos.forEach((f) => f.dispose());
    tr.forma.dispose();
    tr.no.dispose();
  }

  desfazer() {
    if (this.atual || !this.ctx.podeDesenhar()) return;
    const tr = this.tracos[this.tracos.length - 1];
    if (!tr) return;
    const j = this.ctx.jogo;
    j.tinta = Math.min(j.tintaMax, j.tinta + this._custo(tr.comprimento, tr.pincel) * (this.ctx.reembolsoDesfazer ?? 0.5));
    this.apagar(tr);
  }

  cancelar() {
    if (!this.atual) return;
    this.ctx.jogo.tinta += this._custo(this.atual.comprimento, this.atual.pincel);
    this.atual.malhas.forEach((m) => m.dispose());
    this.atual = null;
    this.ctx.audio.riscar(false);
  }

  limpar() {
    this.cancelar();
    [...this.tracos].forEach((t) => this.apagar(t, true));
  }

  retrato() {
    return this.tracos.map((tr) => ({
      traco: tr,
      pontos: tr.pontos.map((p) => p.clone()),
      visual: tr.visual.map((p) => p.clone()),
      comprimento: tr.comprimento,
      pincel: tr.pincel,
      posicao: tr.dinamico ? tr.no.position.clone() : null,
      rotacao: tr.dinamico ? (tr.no.rotationQuaternion?.clone() ?? null) : null,
    }));
  }

  restaurar(retrato) {
    this.cancelar();
    const guardados = new Set(retrato.map((r) => r.traco));
    for (const tr of [...this.tracos]) if (!guardados.has(tr)) this.apagar(tr, true);
    for (const r of retrato) {
      if (!this.tracos.includes(r.traco)) r.traco = this._recriar(r);
      if (r.traco && r.posicao) this._reposicionar(r.traco, r.posicao, r.rotacao);
    }
    this.tracos = retrato.map((r) => r.traco).filter(Boolean);
  }

  _recriar({ pontos, visual, comprimento, pincel }) {
    const antes = this.tracos.length;
    this.atual = { pontos: pontos.map((p) => p.clone()), visual: visual.map((p) => p.clone()), comprimento, malhas: [], pincel };
    this._redesenhar();
    this.terminar();
    return this.tracos.length > antes ? this.tracos[this.tracos.length - 1] : null;
  }

  _reposicionar(tr, posicao, rotacao) {
    tr.corpo.disablePreStep = false;
    tr.no.position.copyFrom(posicao);
    if (rotacao) tr.no.rotationQuaternion = rotacao.clone();
    tr.corpo.setLinearVelocity(Vector3.Zero());
    tr.corpo.setAngularVelocity(Vector3.Zero());
    this.scene.onAfterPhysicsObservable.addOnce(() => (tr.corpo.disablePreStep = true));
  }
}
