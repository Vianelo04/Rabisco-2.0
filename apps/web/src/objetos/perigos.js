import {
  MeshBuilder,
  Vector3,
  Color4,
  Color3,
  Matrix,
  ParticleSystem,
  StandardMaterial,
  PhysicsAggregate,
  PhysicsShapeType,
  PhysicsRaycastResult,
} from "@babylonjs/core";
import { criarRabiscoSolido, materialCaneta } from "./rabiscoSolido.js";
import { materialDeCanvas } from "../cena/papel.js";
import { CORES_FOGO, materialDeQuadros, desenharColunaDeFogo, desenharBolhaDeLava, desenharBolaDeFogo } from "../cena/fogo.js";
import {
  capsulaDoJogador,
  capsulaTocaCirculo,
  capsulaTocaSegmento,
  capsulaTocaRetangulo,
  capsulaTocaTracos,
  capsulaTocaPoligono,
} from "./colisao.js";

function particulas(scene, ctx, nome, emissor, cfg) {
  const ps = new ParticleSystem(nome, cfg.capacidade ?? 200, scene);
  ps.particleTexture = cfg.textura ?? ctx.efeitos.textura;
  ps.emitter = emissor;
  ps.minEmitBox = cfg.caixaMin ?? new Vector3(-0.2, 0, 0);
  ps.maxEmitBox = cfg.caixaMax ?? new Vector3(0.2, 0, 0);
  ps.color1 = cfg.cor1;
  ps.color2 = cfg.cor2;
  ps.colorDead = new Color4(cfg.cor2.r, cfg.cor2.g, cfg.cor2.b, 0);
  ps.minSize = cfg.tamanho?.[0] ?? 0.1;
  ps.maxSize = cfg.tamanho?.[1] ?? 0.3;
  ps.minLifeTime = cfg.vida?.[0] ?? 0.4;
  ps.maxLifeTime = cfg.vida?.[1] ?? 0.9;
  ps.emitRate = cfg.taxa ?? 60;
  ps.direction1 = cfg.dir1;
  ps.direction2 = cfg.dir2;
  ps.minEmitPower = cfg.forca?.[0] ?? 1;
  ps.maxEmitPower = cfg.forca?.[1] ?? 3;
  ps.gravity = cfg.gravidade ?? new Vector3(0, -5, 0);
  ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  return ps;
}

export function perigoGiratorio(scene, ctx, { centro: [cx, cy], braco = 1.1, vel = 2, cor = "#d64545" }) {
  const raio = 0.13;
  const r = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-braco, -braco],
        [braco, braco],
      ],
      [
        [-braco, braco],
        [braco, -braco],
      ],
    ].map((t) => t.map(([x, y]) => [x * 0.7071, y * 0.7071])),
    cor,
    raio,
    solido: false,
    posicao: [cx, cy],
    nome: "vezes",
  });
  ctx.brilho?.addIncludedOnlyMesh(r.malhas[0]);
  let ang = 0;
  return {
    atualizar(dt, { jogador, perderVida }) {
      ang += vel * dt;
      r.mover(cx, cy, ang);
      if (jogador.morto) return;
      const c = capsulaDoJogador(jogador.posicao);
      for (const a of [ang + Math.PI / 4, ang - Math.PI / 4]) {
        const ex = Math.cos(a) * braco;
        const ey = Math.sin(a) * braco;
        if (capsulaTocaSegmento(c, cx - ex, cy - ey, cx + ex, cy + ey, raio)) return perderVida();
      }
    },
    resetar() {
      ang = 0;
    },
  };
}

export function liquido(scene, ctx, { x0, x1, y, cor1 = "#ff7a1a", cor2 = "#d62f2f", nome = "lava" }) {
  const largura = x1 - x0;
  const plano = MeshBuilder.CreatePlane(nome, { width: largura, height: 1.2 }, scene);
  plano.position.set((x0 + x1) / 2, y - 0.4, -0.15);
  plano.material = materialDeCanvas(scene, "mat" + nome, 1024, Math.round((1024 * 1.2) / largura) * 2, (c, l, a) => {
    c.fillStyle = cor2;
    c.fillRect(0, a * 0.35, l, a);
    c.strokeStyle = cor1;
    c.lineWidth = 10;
    c.lineCap = "round";
    for (let fileira = 0; fileira < 4; fileira++) {
      c.beginPath();
      for (let x = 0; x <= l; x += 12) {
        const yy = a * 0.35 + fileira * a * 0.16 + Math.sin(x * 0.05 + fileira) * 10;
        x ? c.lineTo(x, yy) : c.moveTo(x, yy);
      }
      c.stroke();
    }
  });
  plano.material.emissiveColor = new Color3(0.95, 0.95, 0.95);
  if (ctx.raiz) plano.parent = ctx.raiz;

  const emissor = new Vector3((x0 + x1) / 2, y - 0.1, -0.2);
  const bolhas = particulas(scene, ctx, nome + "Bolhas", emissor, {
    caixaMin: new Vector3(-largura / 2, 0, 0),
    caixaMax: new Vector3(largura / 2, 0, 0),
    cor1: Color4.FromHexString(cor1 + "ff"),
    cor2: Color4.FromHexString(cor2 + "ff"),
    tamanho: [0.12, 0.3],
    taxa: 25,
    dir1: new Vector3(0, 1, 0),
    dir2: new Vector3(0, 2, 0),
    forca: [0.5, 1.5],
    gravidade: new Vector3(0, -2, 0),
  });
  bolhas.start();

  let t = 0;
  return {
    atualizar(dt, { jogador, perderVida }) {
      t += dt;
      plano.position.y = y - 0.4 + Math.sin(t * 2) * 0.06;
      if (!jogador.morto && capsulaTocaRetangulo(capsulaDoJogador(jogador.posicao), x0, x1, -100, y - 0.15)) perderVida();
    },
    resetar() {},
  };
}

export function gotejador(scene, ctx, { x, yTopo, intervalo = 1.6, cor = "#5bd16b" }) {
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-0.15, 0],
        [-0.15, 1.2],
        [-0.35, 1.5],
        [-0.3, 2],
        [0, 2.2],
        [0.3, 2],
        [0.35, 1.5],
        [0.15, 1.2],
        [0.15, 0],
      ],
    ],
    cor: "#555555",
    raio: 0.06,
    solido: false,
    posicao: [x, yTopo],
    nome: "contaGotas",
  });
  const mat = materialCaneta(scene, cor, 0.8);
  const gotas = [];
  let tempo = intervalo * 0.5;
  return {
    atualizar(dt, { jogador, perderVida }) {
      tempo -= dt;
      if (tempo <= 0) {
        tempo = intervalo;
        const g = MeshBuilder.CreateSphere("gota", { diameter: 0.35, segments: 8 }, scene);
        g.scaling.y = 1.4;
        g.material = mat;
        g.position.set(x, yTopo - 0.1, 0);
        ctx.brilho?.addIncludedOnlyMesh(g);
        gotas.push({ malha: g, vel: 0 });
      }
      const pe = scene.getPhysicsEngine();
      for (const g of [...gotas]) {
        g.vel += 18 * dt;
        g.malha.position.y -= g.vel * dt;
        const p = g.malha.position;
        const hit = pe.raycast(p, new Vector3(p.x, p.y - g.vel * dt - 0.2, 0), { collideWith: 1 });
        const bateu = hit.hasHit || p.y < -14;
        if (!jogador.morto && capsulaTocaSegmento(capsulaDoJogador(jogador.posicao), p.x, p.y - 0.07, p.x, p.y + 0.07, 0.175)) perderVida();
        if (bateu) {
          if (p.y > -14) ctx.efeitos.respingo?.(p.clone(), cor);
          g.malha.dispose();
          gotas.splice(gotas.indexOf(g), 1);
        }
      }
    },
    resetar() {
      gotas.forEach((g) => g.malha.dispose());
      gotas.length = 0;
      tempo = intervalo * 0.5;
    },
  };
}

const COLUNA = { largura: 1.6, altura: 3.9, afundada: 0.25 };
const QUADRO_COLUNA = { largura: 160, altura: 390 };
const QUADRO_BOLHA = { tamanho: 64, raio: 25.6 };
const QUADRO_BOLA = { largura: 192, altura: 96, centro: 48, raio: 38 };
const RAIO_BOLA_DE_FOGO = 0.3;
const VEL_BOLA_DE_FOGO = 9.5;
const INCLINACOES_BOLA_DE_FOGO = [0.1, 0.22, 0.34];
const TROCA_DE_QUADRO = 0.08;

function poligonoDaColuna(x, y, k) {
  const l = COLUNA.largura;
  const a = COLUNA.altura * k;
  return [
    [x - 0.36 * l, y],
    [x + 0.36 * l, y],
    [x + 0.22 * l, y + 0.5 * a],
    [x + 0.1 * l, y + 0.8 * a],
    [x - 0.1 * l, y + 0.8 * a],
    [x - 0.22 * l, y + 0.5 * a],
  ];
}

export function vulcao(scene, ctx, { x, yBase, altura = 2.4, base = 5.2, intervalo = 4, duracao = 1.4 }) {
  const raioTopo = 0.45;
  const raioBase = base / 2;
  const cone = MeshBuilder.CreateCylinder(
    "vulcao",
    { height: altura, diameterTop: raioTopo * 2, diameterBottom: base, tessellation: 24 },
    scene
  );
  cone.position.set(x, yBase + altura / 2, 0);
  const mat = new StandardMaterial("matVulcao", scene);
  mat.diffuseColor = Color3.FromHexString("#8a5a3c");
  mat.emissiveColor = Color3.FromHexString("#8a5a3c").scale(0.35);
  mat.specularColor = Color3.Black();
  cone.material = mat;
  cone.renderOutline = true;
  cone.outlineColor = new Color3(0.14, 0.14, 0.14);
  cone.outlineWidth = 0.05;
  cone.receiveShadows = true;
  if (ctx.raiz) cone.parent = ctx.raiz;
  ctx.sombras.addShadowCaster(cone);
  const agg = new PhysicsAggregate(cone, PhysicsShapeType.CONVEX_HULL, { mass: 0, friction: 0 }, scene);
  agg.shape.filterMembershipMask = 1;

  const cratera = new Vector3(x, yBase + altura, 0);
  const superficie = (px) => {
    const d = Math.abs(px - x);
    if (d <= raioTopo) return cratera.y;
    if (d >= raioBase) return yBase;
    return yBase + (altura * (raioBase - d)) / (raioBase - raioTopo);
  };

  const fumaca = particulas(scene, ctx, "fumaca", cratera, {
    cor1: new Color4(0.5, 0.5, 0.5, 0.6),
    cor2: new Color4(0.8, 0.8, 0.8, 0.3),
    tamanho: [0.3, 0.7],
    vida: [1, 2],
    taxa: 8,
    dir1: new Vector3(-0.2, 1, 0),
    dir2: new Vector3(0.2, 1.5, 0),
    gravidade: new Vector3(0, 0.5, 0),
  });
  fumaca.start();
  const chamas = particulas(scene, ctx, "chamasVulcao", new Vector3(x, cratera.y, -0.1), {
    textura: ctx.efeitos.texturaChama,
    capacidade: 120,
    caixaMin: new Vector3(-0.3, 0, 0),
    caixaMax: new Vector3(0.3, 0.1, 0),
    cor1: new Color4(1, 1, 1, 1),
    cor2: new Color4(1, 0.92, 0.85, 1),
    tamanho: [0.35, 0.65],
    vida: [0.25, 0.4],
    taxa: 50,
    dir1: new Vector3(-0.25, 1, 0),
    dir2: new Vector3(0.25, 1, 0),
    forca: [2.5, 4],
    gravidade: new Vector3(0, -2, 0),
  });

  const quadrosColuna = materialDeQuadros(scene, "matColunaDeFogo", QUADRO_COLUNA.largura, QUADRO_COLUNA.altura, 3, desenharColunaDeFogo);
  const coluna = MeshBuilder.CreatePlane("colunaDeFogo", { width: COLUNA.largura, height: COLUNA.altura }, scene);
  coluna.bakeTransformIntoVertices(Matrix.Translation(0, COLUNA.altura / 2, 0));
  coluna.material = quadrosColuna.material;
  coluna.position.set(x, cratera.y - COLUNA.afundada, 0);
  coluna.setEnabled(false);
  if (ctx.raiz) coluna.parent = ctx.raiz;

  const quadrosBolha = materialDeQuadros(scene, "matBolhaDeLava", QUADRO_BOLHA.tamanho, QUADRO_BOLHA.tamanho, 2, (c, ox, l, a, q) =>
    desenharBolhaDeLava(c, ox + l / 2, a / 2, QUADRO_BOLHA.raio, q)
  );
  const modeloBolha = MeshBuilder.CreatePlane("bolhaDeLava", { size: QUADRO_BOLHA.tamanho / QUADRO_BOLHA.raio }, scene);
  modeloBolha.material = quadrosBolha.material;
  modeloBolha.setEnabled(false);
  const bolhas = [];

  function soltarBolha() {
    const malha = modeloBolha.clone("bolhaDeLava");
    malha.setEnabled(true);
    const raio = 0.16 + Math.random() * 0.08;
    malha.scaling.setAll(raio);
    malha.position.set(x + (Math.random() - 0.5) * 0.4, cratera.y, -0.35);
    bolhas.push({ malha, raio, vx: (Math.random() - 0.5) * 2.8, vy: 6 + Math.random() * 3, giro: (Math.random() - 0.5) * 6 });
  }

  function removerBolha(b, respingar) {
    if (respingar) ctx.efeitos.respingo?.(b.malha.position.clone(), CORES_FOGO.lava);
    b.malha.dispose();
    bolhas.splice(bolhas.indexOf(b), 1);
  }

  let t = 0;
  let erupcao = false;
  let proximaBolha = 0;
  return {
    atualizar(dt, { jogador, perderVida }) {
      t += dt;
      const ciclo = t % intervalo;
      const inicio = intervalo - duracao;
      const ativa = ciclo > inicio;
      const aviso = ciclo > inicio - 0.8 && !ativa;
      cone.position.x = x + (aviso ? Math.sin(t * 60) * 0.04 : 0);
      if (ativa !== erupcao) {
        erupcao = ativa;
        proximaBolha = 0;
        if (ativa) chamas.start();
        else {
          chamas.stop();
          chamas.reset();
        }
      }

      const k = ativa ? Math.min(1, (ciclo - inicio) / 0.15, (intervalo - ciclo) / 0.25) : 0;
      coluna.setEnabled(k > 0);
      coluna.scaling.y = Math.max(k, 0.01);
      const quadro = Math.floor(t / TROCA_DE_QUADRO);
      quadrosColuna.mostrar(quadro);
      quadrosBolha.mostrar(quadro);

      if (ativa && intervalo - ciclo > 0.3) {
        proximaBolha -= dt;
        if (proximaBolha <= 0) {
          proximaBolha = 0.1;
          soltarBolha();
        }
      }
      for (const b of [...bolhas]) {
        const p = b.malha.position;
        b.vy -= 14 * dt;
        p.x += b.vx * dt;
        p.y += b.vy * dt;
        b.malha.rotation.z += b.giro * dt;
        if (b.vy < 0 && p.y < superficie(p.x) + b.raio * 0.5) removerBolha(b, true);
      }

      if (jogador.morto) return;
      const c = capsulaDoJogador(jogador.posicao);
      if (k > 0 && capsulaTocaPoligono(c, poligonoDaColuna(x, cratera.y - COLUNA.afundada, k))) return perderVida();
      if (bolhas.some((b) => capsulaTocaCirculo(c, b.malha.position.x, b.malha.position.y, b.raio))) perderVida();
    },
    resetar() {
      t = 0;
      erupcao = false;
      chamas.stop();
      chamas.reset();
      coluna.setEnabled(false);
      [...bolhas].forEach((b) => removerBolha(b, false));
    },
  };
}

const DRAGAO = {
  corpo: [
    [-1.2, 1.2],
    [-0.6, 0.6],
    [0.4, 0.5],
    [1.2, 0.8],
    [1.9, 1.5],
    [2.3, 1.1],
  ],
  pernas: [
    [-0.6, 0.6],
    [-0.5, 0],
    [-0.2, 0.5],
    [0.4, 0],
    [0.5, 0.5],
  ],
  cabeca: [
    [-1.2, 1.2],
    [-1.1, 2.0],
    [-1.6, 2.3],
    [-2.1, 2.1],
    [-1.8, 1.8],
    [-1.2, 1.7],
  ],
  asa: [
    [0, 0.9],
    [0.2, 2.1],
    [0.8, 1.5],
    [1.1, 2.2],
    [1.2, 0.9],
  ],
  espinhos: [
    [-0.4, 0.75],
    [-0.25, 1.05],
    [-0.05, 0.7],
    [0.15, 1.0],
    [0.35, 0.65],
  ],
};

export function dragao(scene, ctx, { x, y, alcance = 7, intervalo = 3.4, duracao = 1.3 }) {
  const { corpo, pernas, cabeca, asa, espinhos } = DRAGAO;
  const perigosos = [corpo, pernas, asa, espinhos];
  const desenho = criarRabiscoSolido(scene, ctx, {
    tracos: [corpo, pernas, cabeca, asa, espinhos],
    cor: "#3f9e4d",
    raio: 0.12,
    solido: false,
    posicao: [x, y],
    nome: "dragao",
  });
  const olho = MeshBuilder.CreateSphere("olhoDragao", { diameter: 0.18 }, scene);
  olho.material = materialCaneta(scene, "#222222", 0.2);
  olho.position.set(-1.6, 2.1, -0.15);
  olho.parent = desenho.no;

  const boca = new Vector3(x - 2.2, y + 1.95, -0.1);
  const escala = RAIO_BOLA_DE_FOGO / QUADRO_BOLA.raio;
  const quadros = materialDeQuadros(scene, "matBolaDeFogo", QUADRO_BOLA.largura, QUADRO_BOLA.altura, 3, (c, ox, l, a, q) =>
    desenharBolaDeFogo(c, ox + QUADRO_BOLA.centro, a / 2, QUADRO_BOLA.raio, q)
  );
  const modelo = MeshBuilder.CreatePlane("bolaDeFogo", { width: QUADRO_BOLA.largura * escala, height: QUADRO_BOLA.altura * escala }, scene);
  modelo.bakeTransformIntoVertices(Matrix.Translation((QUADRO_BOLA.largura / 2 - QUADRO_BOLA.centro) * escala, 0, 0));
  modelo.material = quadros.material;
  modelo.setEnabled(false);
  const bolas = [];
  const fisica = scene.getPhysicsEngine();
  const acerto = new PhysicsRaycastResult();
  const de = new Vector3();
  const ate = new Vector3();

  function cuspir(indice) {
    const inclinacao = INCLINACOES_BOLA_DE_FOGO[indice % INCLINACOES_BOLA_DE_FOGO.length];
    const norma = Math.hypot(1, inclinacao);
    const malha = modelo.clone("bolaDeFogo");
    malha.setEnabled(true);
    malha.position.copyFrom(boca);
    malha.rotation.z = Math.atan2(inclinacao, 1);
    bolas.push({ malha, vx: -VEL_BOLA_DE_FOGO / norma, vy: (-VEL_BOLA_DE_FOGO * inclinacao) / norma, tamanho: 0.3, sumindo: false });
  }

  function removerBola(b, faiscas) {
    if (faiscas) ctx.efeitos.faiscas?.(b.malha.position.clone());
    b.malha.dispose();
    bolas.splice(bolas.indexOf(b), 1);
  }

  function moverBola(b, dt) {
    const p = b.malha.position;
    if (b.sumindo) {
      b.tamanho -= dt * 7;
      if (b.tamanho <= 0) return removerBola(b, false);
    } else {
      b.tamanho = Math.min(1, b.tamanho + dt * 8);
      const passo = Math.hypot(b.vx, b.vy) * dt;
      const k = (passo + RAIO_BOLA_DE_FOGO) / passo;
      de.set(p.x, p.y, 0);
      ate.set(p.x + b.vx * dt * k, p.y + b.vy * dt * k, 0);
      if (fisica) {
        fisica.raycastToRef(de, ate, acerto, { collideWith: 1 });
        if (acerto.hasHit) return removerBola(b, true);
      }
      p.x += b.vx * dt;
      p.y += b.vy * dt;
      const excesso = boca.x - alcance + RAIO_BOLA_DE_FOGO - p.x;
      if (excesso >= 0) {
        p.x += excesso;
        p.y += (excesso * b.vy) / b.vx;
        b.sumindo = true;
      }
    }
    b.malha.scaling.setAll(b.tamanho);
  }

  let t = 0;
  let cuspindo = false;
  let disparos = 0;
  let proxima = 0;
  return {
    atualizar(dt, { jogador, perderVida }) {
      t += dt;
      const ciclo = t % intervalo;
      const ativo = ciclo > intervalo - duracao;
      const tremor = ciclo > intervalo - duracao - 0.6 ? Math.sin(t * 30) * 0.05 : 0;
      desenho.mover(x, y + tremor, 0);
      if (ativo !== cuspindo) {
        cuspindo = ativo;
        proxima = 0;
        if (ativo) ctx.audio?.fogo?.();
      }
      if (cuspindo) {
        proxima -= dt;
        if (proxima <= 0) {
          proxima = 0.28;
          cuspir(disparos++);
        }
      }
      quadros.mostrar(Math.floor(t / TROCA_DE_QUADRO));
      for (const b of [...bolas]) moverBola(b, dt);

      if (jogador.morto) return;
      const c = capsulaDoJogador(jogador.posicao);
      if (capsulaTocaTracos(c, perigosos, 0, x, y + tremor)) return perderVida();
      if (bolas.some(({ malha, tamanho }) => capsulaTocaCirculo(c, malha.position.x, malha.position.y, RAIO_BOLA_DE_FOGO * tamanho))) {
        perderVida();
      }
    },
    resetar() {
      t = 0;
      cuspindo = false;
      disparos = 0;
      [...bolas].forEach((b) => removerBola(b, false));
    },
  };
}
