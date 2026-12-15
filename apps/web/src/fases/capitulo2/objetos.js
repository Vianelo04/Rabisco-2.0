import { MeshBuilder, Color3, TransformNode, PhysicsAggregate, PhysicsShapeType } from "@babylonjs/core";
import { criarRabiscoSolido, materialCaneta } from "../../objetos/rabiscoSolido.js";
import { capsulaDoJogador, capsulaTocaCirculo } from "../../objetos/colisao.js";
import { materialDeCanvas, CORES } from "../../cena/papel.js";
import {
  velocidadeParaAltura,
  ALTURA_DO_QUIQUE,
  ALTURA_DO_QUIQUE_FORTE,
  JANELA_DO_QUIQUE_FORTE,
  amplitudeDaMola,
} from "../../mecanicas/quique.js";
import { somDeBoing, COR_MARCA_TEXTO, PINCEL_MARCA_TEXTO } from "../../mecanicas/elastica.js";

function contornar(malha, largura = 0.05) {
  malha.renderOutline = true;
  malha.outlineColor = Color3.FromHexString(CORES.grafite);
  malha.outlineWidth = largura;
}

export function trampolim(
  scene,
  ctx,
  { x, y, base = 0, largura = 2, altura = ALTURA_DO_QUIQUE, alturaForte = ALTURA_DO_QUIQUE_FORTE, estilo = "cama", cor = COR_MARCA_TEXTO }
) {
  const meia = largura / 2;
  const topo = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-meia, 0],
        [meia, 0],
      ],
    ],
    cor,
    raio: 0.16,
    posicao: [x, y],
    nome: "lonaTrampolim",
  });
  topo.malhas.forEach((m) => (m.isVisible = false));

  const visual = new TransformNode("trampolim", scene);
  visual.position.set(x, y, 0);
  if (ctx.raiz) visual.parent = ctx.raiz;
  const lona = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-meia, 0],
        [meia, 0],
      ],
    ],
    cor,
    raio: 0.17,
    solido: false,
    nome: "lona",
  });
  lona.malhas.forEach((m) => (m.material = materialCaneta(scene, cor, PINCEL_MARCA_TEXTO.emissao)));
  lona.no.parent = visual;
  const fundo = base - y;
  const suporte =
    estilo === "mola"
      ? [
          [
            [0, -0.05],
            ...Array.from({ length: 8 }, (_, i) => [(i % 2 ? 0.42 : -0.42) * meia, -0.1 + ((fundo + 0.2) * (i + 1)) / 9]),
            [0, fundo + 0.05],
          ],
          [
            [-meia * 0.7, fundo + 0.03],
            [meia * 0.7, fundo + 0.03],
          ],
        ]
      : [
          [
            [-meia * 0.85, 0],
            [-meia * 0.7, fundo],
          ],
          [
            [meia * 0.85, 0],
            [meia * 0.7, fundo],
          ],
          [
            [-meia * 0.95, 0],
            [meia * 0.95, 0],
          ],
        ];
  const pernas = criarRabiscoSolido(scene, ctx, {
    tracos: suporte,
    cor: estilo === "mola" ? "#6d7680" : CORES.grafite,
    raio: 0.06,
    solido: false,
    nome: "suporteTrampolim",
  });
  pernas.no.parent = visual;

  let espera = 0;
  let janela = 0;
  let t = 10;
  const vel = velocidadeParaAltura(altura);
  const velForte = velocidadeParaAltura(alturaForte);
  return {
    corpo: topo.corpo,
    atualizar(dt, { jogador, audio }) {
      espera = Math.max(0, espera - dt);
      t += dt;
      const k = t < 0.7 ? amplitudeDaMola(t, 0.35) : 0;
      lona.no.position.y = -k;
      pernas.no.scaling.y = 1 - k * 0.6;
      if (jogador.morto) return;
      if (janela > 0) {
        janela = Math.max(0, janela - dt);
        const vy = jogador.corpo.getLinearVelocity().y;
        if (jogador.entrada.segurandoPulo && vy > 0) {
          janela = 0;
          jogador.impulsionar(vy + velForte - vel);
          somDeBoing(audio, true);
        }
      }
      if (espera > 0 || jogador.corpoChao !== topo.corpo) return;
      const forte = jogador.entrada.segurandoPulo;
      jogador.impulsionar(forte ? velForte : vel);
      espera = 0.25;
      janela = forte ? 0 : JANELA_DO_QUIQUE_FORTE;
      t = 0;
      somDeBoing(audio, forte);
    },
    resetar() {
      espera = 0;
      janela = 0;
      t = 10;
    },
  };
}

export function cone(scene, ctx, { x, y, altura = 1 }) {
  const malha = MeshBuilder.CreateCylinder("cone", { height: altura, diameterTop: 0.14, diameterBottom: 0.95, tessellation: 18 }, scene);
  malha.position.set(x, y + altura / 2, 0);
  malha.material = materialCaneta(scene, "#f07c1e", 0.45);
  contornar(malha, 0.04);
  const faixa = MeshBuilder.CreateCylinder(
    "faixaCone",
    { height: altura * 0.2, diameterTop: 0.36, diameterBottom: 0.52, tessellation: 18 },
    scene
  );
  faixa.position.y = altura * 0.12;
  faixa.material = materialCaneta(scene, "#fbf7ea", 0.6);
  faixa.parent = malha;
  const base = MeshBuilder.CreateBox("baseCone", { width: 1.1, height: 0.08, depth: 1.1 }, scene);
  base.position.y = -altura / 2 + 0.04;
  base.material = malha.material;
  base.parent = malha;
  if (ctx.raiz) malha.parent = ctx.raiz;
  ctx.sombras.addShadowCaster(malha, true);
  const agg = new PhysicsAggregate(malha, PhysicsShapeType.CONVEX_HULL, { mass: 0, friction: 0 }, scene);
  agg.shape.filterMembershipMask = 1;
  return { malha };
}

function desenharBolaDeBasquete(c, l, a) {
  c.fillStyle = "#e8742a";
  c.fillRect(0, 0, l, a);
  c.strokeStyle = "#3a2414";
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(0, a / 2);
  c.lineTo(l, a / 2);
  c.moveTo(l / 4, 0);
  c.lineTo(l / 4, a);
  c.moveTo((l * 3) / 4, 0);
  c.lineTo((l * 3) / 4, a);
  for (const cx of [l / 2, 0, l]) {
    c.moveTo(cx + l * 0.1, a * 0.08);
    c.quadraticCurveTo(cx - l * 0.06, a / 2, cx + l * 0.1, a * 0.92);
  }
  c.stroke();
}

export function bolaQuicando(scene, ctx, { x, x2 = x, yChao, altura = 3, periodo = 1.2, fase = 0, raio = 0.55, periodoLado = 4 }) {
  const malha = MeshBuilder.CreateSphere("bolaDeBasquete", { diameter: raio * 2, segments: 18 }, scene);
  malha.material = materialDeCanvas(scene, "matBasquete", 256, 128, desenharBolaDeBasquete);
  malha.material.backFaceCulling = true;
  contornar(malha, 0.03);
  if (ctx.raiz) malha.parent = ctx.raiz;
  ctx.sombras.addShadowCaster(malha);
  const sombra = MeshBuilder.CreateDisc("sombraBola", { radius: raio * 0.9, tessellation: 20 }, scene);
  sombra.rotation.x = Math.PI / 2;
  sombra.material = materialCaneta(scene, "#2b2b2b", 0);
  sombra.material.alpha = 0.25;
  if (ctx.raiz) sombra.parent = ctx.raiz;

  let t = 0;
  let quicou = false;
  const posicao = (tempo) => {
    const u = (((tempo / periodo + fase) % 1) + 1) % 1;
    const lado = x2 === x ? 0 : (1 - Math.cos((tempo / periodoLado) * Math.PI * 2)) / 2;
    return { bx: x + (x2 - x) * lado, by: yChao + raio + altura * 4 * u * (1 - u), u };
  };
  const mostrar = (tempo) => {
    const { bx, by, u } = posicao(tempo);
    const achata = u < 0.06 || u > 0.94 ? 0.82 : 1;
    malha.position.set(bx, by - raio * (1 - achata), 0);
    malha.scaling.set(1 / Math.sqrt(achata), achata, 1);
    malha.rotation.z = -tempo * 2;
    sombra.position.set(bx, yChao + 0.02, -0.05);
    sombra.scaling.setAll(1 - (by - yChao - raio) / (altura * 2.2));
    return u;
  };
  mostrar(0);
  return {
    atualizar(dt, { jogador, perderVida, audio }) {
      t += dt;
      const u = mostrar(t);
      const noChao = u < 0.05 || u > 0.95;
      if (noChao && !quicou && Math.abs(jogador.posicao.x - malha.position.x) < 12)
        audio?._chiado?.(0.07, { vol: 0.12, freq: 180, tipo: "lowpass" });
      quicou = noChao;
      if (!jogador.morto && capsulaTocaCirculo(capsulaDoJogador(jogador.posicao), malha.position.x, malha.position.y, raio * 0.92))
        perderVida();
    },
    resetar() {
      t = 0;
      mostrar(0);
    },
  };
}

export function cesta(scene, ctx, { x, y, chao = 0, lado = 1 }) {
  const no = new TransformNode("cesta", scene);
  no.position.set(x, y, 0);
  if (ctx.raiz) no.parent = ctx.raiz;
  const tabela = MeshBuilder.CreateBox("tabela", { width: 2, height: 1.3, depth: 0.08 }, scene);
  tabela.position.set(lado * 0.35, 0.75, 0.75);
  tabela.material = materialCaneta(scene, "#fbf7ea", 0.6);
  contornar(tabela);
  tabela.parent = no;
  const quadrado = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-0.4, 0],
        [-0.4, 0.5],
        [0.4, 0.5],
        [0.4, 0],
        [-0.4, 0],
      ],
    ],
    cor: "#d64545",
    raio: 0.045,
    solido: false,
    sombra: false,
    nome: "quadradoTabela",
  });
  quadrado.no.parent = no;
  quadrado.no.position.set(lado * 0.35, 0.3, 0.68);
  const aro = MeshBuilder.CreateTorus("aro", { diameter: 1.5, thickness: 0.1, tessellation: 28 }, scene);
  aro.scaling.z = 0.55;
  aro.material = materialCaneta(scene, "#e8742a", 0.55);
  aro.parent = no;
  ctx.sombras.addShadowCaster(aro);
  const rede = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-0.72, 0],
        [-0.45, -0.9],
        [0.45, -0.9],
        [0.72, 0],
      ],
      [
        [-0.72, 0],
        [0.45, -0.9],
      ],
      [
        [0.72, 0],
        [-0.45, -0.9],
      ],
      [
        [-0.6, -0.45],
        [0.6, -0.45],
      ],
    ],
    cor: "#b7b0a0",
    raio: 0.03,
    solido: false,
    sombra: false,
    nome: "redeCesta",
  });
  rede.no.parent = no;
  const poste = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [lado * 0.35, 1.4],
        [lado * 1.7, 1.4],
        [lado * 1.7, chao - y + 0.05],
      ],
    ],
    cor: "#6d7680",
    raio: 0.1,
    solido: false,
    nome: "posteCesta",
  });
  poste.no.parent = no;
  poste.no.position.z = 0.9;
  return { no };
}

export function trave(scene, ctx, { x, y, largura = 4, altura = 2.6 }) {
  const meia = largura / 2;
  const estrutura = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-meia, 0],
        [-meia, altura],
        [meia, altura],
        [meia, 0],
      ],
    ],
    cor: "#fbf7ea",
    raio: 0.13,
    solido: false,
    posicao: [x, y],
    nome: "trave",
  });
  estrutura.malhas.forEach((m) => contornar(m, 0.03));
  const rede = [];
  for (let i = 1; i < 6; i++) {
    const k = -meia + (largura * i) / 6;
    rede.push([
      [k, altura],
      [k * 0.8, 0],
    ]);
  }
  for (let j = 1; j < 4; j++) {
    const h = (altura * j) / 4;
    rede.push([
      [-meia * (0.8 + 0.2 * (h / altura)), h],
      [meia * (0.8 + 0.2 * (h / altura)), h],
    ]);
  }
  const malhaRede = criarRabiscoSolido(scene, ctx, {
    tracos: rede,
    cor: "#b7b0a0",
    raio: 0.025,
    solido: false,
    sombra: false,
    posicao: [x, y],
    nome: "redeTrave",
  });
  malhaRede.no.position.z = 0.5;
  return { estrutura };
}

export function tracoDecorativo(
  scene,
  ctx,
  tracos,
  { cor = CORES.grafite, raio = 0.05, posicao = [0, 0], nome = "decoracao", z = 0.4 } = {}
) {
  const r = criarRabiscoSolido(scene, ctx, { tracos, cor, raio, solido: false, sombra: false, posicao, nome });
  r.no.position.z = z;
  return r;
}
