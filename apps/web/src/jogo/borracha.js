import { MeshBuilder, Mesh, Vector3, Color3, Color4, TransformNode, StandardMaterial, ParticleSystem } from "@babylonjs/core";
import { capsulaDoJogador, capsulaTocaRetangulo } from "../objetos/colisao.js";
import { BORRACHA_PADRAO } from "../skins/catalogo.js";

const LARGURA = 2.3;
const ALTURA = 2.5;
const DISTANCIA_CONFORTAVEL = 11;
const ELASTICO = 0.55;
const VEL_MAX = 11;
const PROFUNDIDADE = 1.4;

const ROCHA = { x: 0.35, raios: [0.8, 1.05] };
const LINGUAS_DA_CHAMA = [
  { diametro: 1.3, comprimento: 1.0, giro: 0, base: [-0.15, 0] },
  { diametro: 0.9, comprimento: 0.75, giro: -0.35, base: [-0.2, 0.5] },
  { diametro: 0.9, comprimento: 0.75, giro: 0.35, base: [-0.2, -0.5] },
];

function superficieDaRocha(x, y) {
  const [rx, ry] = ROCHA.raios;
  const dentro = 1 - ((x - ROCHA.x) / rx) ** 2 - (y / ry) ** 2;
  return -(PROFUNDIDADE / 2) * Math.sqrt(Math.max(0, dentro));
}

function cone(scene, nome, { diametro, comprimento, giro = 0, base: [bx, by] }, profundidade) {
  const malha = MeshBuilder.CreateCylinder(
    nome,
    { diameterTop: 0, diameterBottom: diametro, height: comprimento, tessellation: 12 },
    scene
  );
  const angulo = Math.PI / 2 + giro;
  malha.rotation.z = angulo;
  malha.scaling.z = profundidade;
  malha.position.set(bx - Math.sin(angulo) * (comprimento / 2), by + Math.cos(angulo) * (comprimento / 2), 0);
  return malha;
}

function detalhesDoMeteoro(scene) {
  const pecas = [];
  const cratera = material(scene, "matCratera", "#7d5c44", 0.3);
  for (const [x, y, d] of [
    [0.02, 0.52, 0.34],
    [0.06, -0.42, 0.3],
    [0.62, -0.66, 0.28],
  ]) {
    const buraco = MeshBuilder.CreateSphere("cratera", { diameter: d, segments: 10 }, scene);
    buraco.position.set(x, y, superficieDaRocha(x, y) * 0.97);
    buraco.scaling.z = 0.3;
    buraco.material = cratera;
    pecas.push(buraco);
  }
  const fogo = cone(scene, "fogo", { diametro: 0.8, comprimento: 0.75, base: [-0.25, 0] }, 0.12);
  fogo.position.z = -0.36;
  fogo.material = material(scene, "matFogo", "#ffd36b", 0.8);
  pecas.push(fogo);
  return Mesh.MergeMeshes(pecas, true, true, undefined, false, true);
}

export const MOLDES_DA_BORRACHA = {
  bloco: { corpo: { forma: "caixa", tamanho: [LARGURA, ALTURA] }, capa: { forma: "caixa", tamanho: [1.0, ALTURA + 0.16] }, extra: null },
  meteoro: {
    corpo: { forma: "rocha", tamanho: ROCHA.raios.map((r) => r * 2), x: ROCHA.x },
    capa: { forma: "chama", brilho: 0.55 },
    extra: detalhesDoMeteoro,
  },
};

function material(scene, nome, hex, emissao) {
  const m = new StandardMaterial(nome, scene);
  m.diffuseColor = Color3.FromHexString(hex);
  m.emissiveColor = Color3.FromHexString(hex).scale(emissao);
  m.specularColor = Color3.Black();
  return m;
}

function corpoDaBorracha(scene, { forma, tamanho: [largura, altura], x = 0 }) {
  if (forma === "caixa") return MeshBuilder.CreateBox("borrachaCorpo", { width: largura, height: altura, depth: PROFUNDIDADE }, scene);
  const rocha = MeshBuilder.CreateIcoSphere("borrachaCorpo", { radius: 0.5, subdivisions: 2, flat: false }, scene);
  rocha.scaling.set(largura, altura, PROFUNDIDADE);
  rocha.position.x = x;
  return rocha;
}

function capaDaBorracha(scene, { forma, tamanho }) {
  if (forma === "caixa") {
    const [largura, altura] = tamanho;
    const capa = MeshBuilder.CreateBox("borrachaCapa", { width: largura, height: altura, depth: PROFUNDIDADE + 0.16 }, scene);
    capa.position.x = -LARGURA / 2 + 0.45;
    return capa;
  }
  const chama = Mesh.MergeMeshes(
    LINGUAS_DA_CHAMA.map((lingua) => cone(scene, "lingua", lingua, 0.6)),
    true,
    true
  );
  chama.name = "borrachaCapa";
  return chama;
}

function coresDoFarelo(farelo) {
  if (!farelo) return [new Color4(0.96, 0.62, 0.72, 1), new Color4(0.85, 0.5, 0.6, 1)];
  return farelo.map((hex) => Color4.FromColor3(Color3.FromHexString(hex), 1));
}

export class Borracha {
  constructor(scene, sombras, texturaParticula, velBase = 4.6, aparencia = BORRACHA_PADRAO.visual) {
    this.velBase = velBase;
    this.raiz = new TransformNode("borracha", scene);
    const corpoNo = new TransformNode("borrachaCorpo", scene);
    corpoNo.parent = this.raiz;
    this.corpoNo = corpoNo;
    const contorno = new Color3(0.14, 0.14, 0.14);

    const molde = MOLDES_DA_BORRACHA[Object.hasOwn(MOLDES_DA_BORRACHA, aparencia.forma ?? "") ? aparencia.forma : "bloco"];
    const corpo = corpoDaBorracha(scene, molde.corpo);
    corpo.material = material(scene, "matBorracha", aparencia.corpo, 0.35);
    const capa = capaDaBorracha(scene, molde.capa);
    capa.material = material(scene, "matCapa", aparencia.capa, molde.capa.brilho ?? 0.3);
    const pecas = [corpo, capa];
    if (molde.extra) {
      const extra = molde.extra(scene);
      extra.name = "borrachaExtra";
      pecas.push(extra);
    }
    for (const m of pecas) {
      m.renderOutline = true;
      m.outlineColor = contorno;
      m.outlineWidth = 0.04;
      m.parent = corpoNo;
      sombras.addShadowCaster(m);
    }

    const branco = material(scene, "matOlhoB", "#ffffff", 0.9);
    const preto = material(scene, "matPupila", "#222222", 0.1);
    for (const x of [0.35, 0.85]) {
      const olho = MeshBuilder.CreateSphere("olhoB", { diameter: 0.42, segments: 10 }, scene);
      olho.position.set(x, 0.35, -0.72);
      olho.scaling.z = 0.4;
      olho.material = branco;
      olho.parent = corpoNo;
      const pupila = MeshBuilder.CreateSphere("pupila", { diameter: 0.17, segments: 8 }, scene);
      pupila.position.set(x + 0.08, 0.32, -0.81);
      pupila.material = preto;
      pupila.parent = corpoNo;
      const sobrancelha = MeshBuilder.CreateBox("sobrancelha", { width: 0.42, height: 0.08, depth: 0.05 }, scene);
      sobrancelha.position.set(x, 0.66, -0.78);
      sobrancelha.rotation.z = x < 0.6 ? -0.35 : 0.35;
      sobrancelha.material = preto;
      sobrancelha.parent = corpoNo;
    }
    const boca = MeshBuilder.CreateBox("boca", { width: 0.6, height: 0.09, depth: 0.05 }, scene);
    boca.position.set(0.6, -0.25, -0.73);
    boca.rotation.z = 0.12;
    boca.material = preto;
    boca.parent = corpoNo;

    const farelos = new ParticleSystem("farelosBorracha", 300, scene);
    farelos.particleTexture = texturaParticula;
    farelos.emitter = this.raiz;
    farelos.minEmitBox = new Vector3(-LARGURA / 2, -ALTURA / 2, -0.3);
    farelos.maxEmitBox = new Vector3(-LARGURA / 2 + 0.2, ALTURA / 2, 0.3);
    const [farelo1, farelo2] = coresDoFarelo(aparencia.farelo);
    farelos.color1 = farelo1;
    farelos.color2 = farelo2;
    farelos.colorDead = new Color4(farelo2.r, farelo2.g, farelo2.b, 0);
    farelos.minSize = 0.06;
    farelos.maxSize = 0.16;
    farelos.minLifeTime = 0.4;
    farelos.maxLifeTime = 0.9;
    farelos.emitRate = 70;
    farelos.direction1 = new Vector3(-1, 0.5, 0);
    farelos.direction2 = new Vector3(-0.3, 1.5, 0);
    farelos.minEmitPower = 1;
    farelos.maxEmitPower = 3;
    farelos.gravity = new Vector3(0, -9, 0);
    farelos.blendMode = ParticleSystem.BLENDMODE_STANDARD;
    this.farelos = farelos;

    this.x = 0;
    this.y = 0;
    this.t = 0;
    this.espera = 0;
    this.ativa = false;
    this.raiz.setEnabled(false);
  }

  resetar(posJogador, espera) {
    this.x = posJogador.x - DISTANCIA_CONFORTAVEL - 2;
    this.y = posJogador.y + 0.4;
    this.espera = espera;
    this.ativa = false;
    this.raiz.setEnabled(false);
    this.farelos.stop();
  }

  parar() {
    this.ativa = false;
    this.espera = Infinity;
    this.farelos.stop();
  }

  distancia(jogador) {
    return jogador.posicao.x - this.x;
  }

  atualizar(dt, jogador, desenho, derrotarJogador) {
    let acordou = false;
    if (!this.ativa) {
      this.espera -= dt;
      if (this.espera > 0) return false;
      this.ativa = true;
      acordou = true;
      this.raiz.setEnabled(true);
      this.farelos.start();
    }
    this.t += dt;

    const p = jogador.posicao;
    const atras = p.x - this.x;
    const vel = Math.min(VEL_MAX, this.velBase + Math.max(0, atras - DISTANCIA_CONFORTAVEL) * ELASTICO);
    this.x += vel * dt;
    const alvoY = Math.max(p.y + 0.4, 1);
    this.y += (alvoY - this.y) * Math.min(1, dt * 2.5);

    const esfrega = Math.sin(this.t * 14);
    this.raiz.position.set(this.x, this.y + Math.abs(esfrega) * 0.15, 0);
    this.corpoNo.rotation.z = esfrega * 0.08;

    for (const tr of [...desenho.tracos]) {
      const pontos = desenho.pontosNoMundo?.(tr) ?? tr.pontos;
      if (pontos.some((q) => q.x < this.x + LARGURA / 2 + 0.1 && q.x > this.x - LARGURA && Math.abs(q.y - this.y) < ALTURA / 2 + 0.6)) {
        desenho.apagar(tr);
      }
    }

    const y = this.raiz.position.y;
    if (
      !jogador.morto &&
      capsulaTocaRetangulo(capsulaDoJogador(p), this.x - LARGURA / 2, this.x + LARGURA / 2, y - ALTURA / 2, y + ALTURA / 2)
    ) {
      derrotarJogador();
    }
    return acordou;
  }
}
