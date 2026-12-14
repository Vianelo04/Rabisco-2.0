import { MeshBuilder, Vector3, Color3, StandardMaterial, PhysicsAggregate, PhysicsShapeType, VertexBuffer } from "@babylonjs/core";
import { capsulaDoJogador, capsulaTocaCirculo, capsulaTocaSegmento, capsulaTocaRetangulo } from "../objetos/colisao.js";

const MASCARA_CENARIO = 1;
const MASCARA_BOLA = 4;
const RAIO_BOLA = 0.42;
const ZERO = { raio: 0.47, meio: 0.06, fisico: 0.5 };

function material(scene, nome, hex, emissao, especular = 0) {
  const m = new StandardMaterial(nome, scene);
  m.diffuseColor = Color3.FromHexString(hex);
  m.emissiveColor = Color3.FromHexString(hex).scale(emissao);
  m.specularColor = new Color3(especular, especular, especular);
  return m;
}

export class Obstaculos {
  constructor(scene, sombras, defs) {
    this.scene = scene;
    this.sombras = sombras;
    this.bolas = [];
    this.tachinhas = [];
    this.lancadores = defs.lancadores.map((l) => ({ ...l, tempo: l.intervalo * 0.5 }));

    this.estilo = { tachinha: "tachinha", bola: "papel", ...(defs.estilo ?? {}) };
    const cores = ["#e06666", "#e8b931", "#5aa469", "#3a7bd5", "#e056a0"];
    const matPino = material(scene, "matPino", "#b9bec6", 0.2, 0.9);
    defs.tachinhas.forEach((d, i) => {
      const cor = cores[i % cores.length];
      let base;
      if (this.estilo.tachinha === "giz") {
        base = MeshBuilder.CreateCylinder("giz", { height: 0.7, diameter: 0.32, tessellation: 12 }, scene);
        base.position.set(d.x, d.y + 0.35, 0);
        base.material = material(scene, "matGiz" + i, cor, 0.5);
        const ponta = MeshBuilder.CreateCylinder(
          "pontaGiz",
          { height: 0.35, diameterTop: 0, diameterBottom: 0.32, tessellation: 12 },
          scene
        );
        ponta.position.y = 0.52;
        ponta.material = base.material;
        ponta.parent = base;
        const rotulo = MeshBuilder.CreateCylinder("rotuloGiz", { height: 0.4, diameter: 0.34, tessellation: 12 }, scene);
        rotulo.position.y = -0.05;
        rotulo.material = material(scene, "matRotuloGiz", "#fdfbf4", 0.5);
        rotulo.parent = base;
      } else {
        base = MeshBuilder.CreateCylinder("tachinha", { height: 0.18, diameter: 0.75, tessellation: 20 }, scene);
        base.position.set(d.x, d.y + 0.09, 0);
        base.material = material(scene, "matTachinha" + i, cor, 0.45, 0.4);
        const pino = MeshBuilder.CreateCylinder("pino", { height: 0.6, diameterTop: 0, diameterBottom: 0.12, tessellation: 10 }, scene);
        pino.position.y = 0.38;
        pino.material = matPino;
        pino.parent = base;
      }
      base.renderOutline = true;
      base.outlineColor = new Color3(0.14, 0.14, 0.14);
      base.outlineWidth = 0.03;
      sombras.addShadowCaster(base, true);
      this.tachinhas.push({ x: d.x, y: d.y });
    });

    this.matBola = material(scene, "matBola", "#f7f3e6", 0.4);
    this._eixo = new Vector3();
  }

  _criarBola(x, y, vel) {
    const s = this.scene;
    const malha = this.estilo.bola === "zero" ? this._malhaZero() : this._malhaPapel();
    malha.position.set(x, y, 0);
    this.sombras.addShadowCaster(malha);

    const agg = new PhysicsAggregate(
      malha,
      PhysicsShapeType.SPHERE,
      { mass: 0.6, friction: 0.5, restitution: 0.35, radius: this.estilo.bola === "zero" ? ZERO.fisico : RAIO_BOLA },
      s
    );
    agg.shape.filterMembershipMask = MASCARA_BOLA;
    agg.shape.filterCollideMask = MASCARA_CENARIO | MASCARA_BOLA;
    agg.body.setLinearVelocity(new Vector3(vel, 0, 0));
    agg.body.setAngularVelocity(new Vector3(0, 0, -vel * 2));
    this.bolas.push({ malha, agg, idade: 0 });
  }

  _malhaZero() {
    const s = this.scene;
    const malha = MeshBuilder.CreateTorus("zero", { diameter: 0.78, thickness: 0.16, tessellation: 24 }, s);
    malha.rotation.x = Math.PI / 2;
    malha.bakeCurrentTransformIntoVertices();
    malha.scaling.y = (ZERO.raio + ZERO.meio) / ZERO.raio;
    malha.bakeCurrentTransformIntoVertices();
    this.matZero ??= material(s, "matZero", "#d64545", 0.6);
    malha.material = this.matZero;
    return malha;
  }

  _malhaPapel() {
    const s = this.scene;
    const malha = MeshBuilder.CreateIcoSphere("bolaPapel", { radius: 0.45, subdivisions: 2, flat: true, updatable: true }, s);
    const pos = malha.getVerticesData(VertexBuffer.PositionKind);
    const deslocamentos = new Map();
    for (let i = 0; i < pos.length; i += 3) {
      const chave = `${pos[i].toFixed(3)},${pos[i + 1].toFixed(3)},${pos[i + 2].toFixed(3)}`;
      if (!deslocamentos.has(chave)) deslocamentos.set(chave, 0.78 + Math.random() * 0.35);
      const k = deslocamentos.get(chave);
      pos[i] *= k;
      pos[i + 1] *= k;
      pos[i + 2] *= k;
    }
    malha.updateVerticesData(VertexBuffer.PositionKind, pos);
    malha.createNormals(false);
    malha.material = this.matBola;
    malha.renderOutline = true;
    malha.outlineColor = new Color3(0.3, 0.3, 0.3);
    malha.outlineWidth = 0.02;
    return malha;
  }

  _tocaBola(c, b) {
    const bp = b.malha.position;
    if (this.estilo.bola !== "zero") return capsulaTocaCirculo(c, bp.x, bp.y, RAIO_BOLA);
    b.malha.getDirectionToRef(Vector3.UpReadOnly, this._eixo);
    const ex = this._eixo.x * ZERO.meio;
    const ey = this._eixo.y * ZERO.meio;
    return capsulaTocaSegmento(c, bp.x - ex, bp.y - ey, bp.x + ex, bp.y + ey, ZERO.raio);
  }

  _tocaTachinha(c, t) {
    if (this.estilo.tachinha === "giz") return capsulaTocaSegmento(c, t.x, t.y + 0.16, t.x, t.y + 0.88, 0.16);
    return (
      capsulaTocaRetangulo(c, t.x - 0.375, t.x + 0.375, t.y, t.y + 0.18) || capsulaTocaSegmento(c, t.x, t.y + 0.18, t.x, t.y + 0.68, 0.05)
    );
  }

  _removerBola(b) {
    this.sombras.removeShadowCaster(b.malha);
    b.agg.dispose();
    b.malha.dispose();
  }

  limpar() {
    this.bolas.forEach((b) => this._removerBola(b));
    this.bolas = [];
    this.lancadores.forEach((l) => (l.tempo = l.intervalo * 0.5));
  }

  atualizar(dt, jogador, derrotarJogador) {
    const p = jogador.posicao;
    const c = capsulaDoJogador(p);

    for (const l of this.lancadores) {
      const dx = l.x - p.x;
      if (dx < 1 || dx > 26) continue;
      l.tempo -= dt;
      if (l.tempo <= 0 && this.bolas.length < 8) {
        l.tempo = l.intervalo;
        this._criarBola(l.x, l.y, l.vel);
      }
    }

    const v = new Vector3();
    for (const b of [...this.bolas]) {
      b.idade += dt;
      const bp = b.malha.position;
      b.agg.body.getLinearVelocityToRef(v);
      if (Math.abs(bp.z) > 0.02 || Math.abs(v.z) > 0.01) {
        v.z = -bp.z * 6;
        b.agg.body.setLinearVelocity(v);
      }
      if (bp.y < -12 || b.idade > 14) {
        this._removerBola(b);
        this.bolas.splice(this.bolas.indexOf(b), 1);
        continue;
      }
      if (!jogador.morto && this._tocaBola(c, b)) derrotarJogador();
    }

    if (!jogador.morto && this.tachinhas.some((t) => this._tocaTachinha(c, t))) derrotarJogador();
  }
}
