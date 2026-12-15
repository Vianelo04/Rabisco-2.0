import { MeshBuilder, Mesh, Vector3, Quaternion, TransformNode, PhysicsAggregate, PhysicsShapeType } from "@babylonjs/core";
import { criarRabiscoSolido, materialCaneta, circulo } from "./rabiscoSolido.js";
import { materialDeCanvas } from "../cena/papel.js";

const GRAFITE = "#2b2b2b";
const FRENTE = new Vector3(0, 0, -1);
const CORES_DA_LUZ = { desligada: "#9a9a9a", aviso: "#f2b705", ligada: "#3fae5a" };

function tubo(scene, nome, pontos, raio, material, pai) {
  const caminho = pontos.map(([x, y, z = 0]) => new Vector3(x, y, z));
  const malha = MeshBuilder.CreateTube(nome, { path: caminho, radius: raio, tessellation: 8, cap: Mesh.CAP_ALL }, scene);
  malha.material = material;
  malha.parent = pai;
  return malha;
}

function noNaFonte(scene, ctx, nome, c) {
  const no = new TransformNode(nome, scene);
  no.position.set(c.x, c.y, 0);
  if (ctx.raiz) no.parent = ctx.raiz;
  return no;
}

function orientarCabeca(cabeca, c, inclinacao = 0.75) {
  const alvo = new Vector3(c.dx * inclinacao, c.dy * inclinacao, -1).normalize();
  cabeca.rotationQuaternion = Quaternion.Identity();
  Quaternion.FromUnitVectorsToRef(FRENTE, alvo, cabeca.rotationQuaternion);
}

function luzDeAviso(scene, ctx, pai, [x, y]) {
  const luz = MeshBuilder.CreateSphere("luzDoVento", { diameter: 0.26, segments: 10 }, scene);
  luz.position.set(x, y, -0.2);
  luz.parent = pai;
  const materiais = Object.fromEntries(Object.entries(CORES_DA_LUZ).map(([k, hex]) => [k, materialCaneta(scene, hex, 0.8)]));
  luz.material = materiais.desligada;
  ctx.brilho?.addIncludedOnlyMesh(luz);
  return {
    mostrar(estado, t) {
      if (estado.ligada) luz.material = materiais.ligada;
      else if (estado.avisando) luz.material = Math.sin(t * 28) > 0 ? materiais.aviso : materiais.desligada;
      else luz.material = materiais.desligada;
    },
  };
}

function giroDaHelice(estado, giro, dt) {
  const alvo = estado.ligada ? 26 * estado.intensidade : estado.avisando ? 5 * estado.aviso : 0;
  return giro + (alvo - giro) * Math.min(1, dt * (estado.ligada ? 4 : 1.5));
}

function helice(scene, pai, raio, material, pas = 3) {
  const no = new TransformNode("helice", scene);
  no.parent = pai;
  for (let i = 0; i < pas; i++) {
    const a = (i / pas) * Math.PI * 2;
    const pontos = [];
    for (let k = 0; k <= 12; k++) {
      const s = k / 12;
      const ang = a + Math.sin(s * Math.PI) * 0.55 - 0.1;
      const r = raio * (0.18 + 0.78 * Math.sin(s * Math.PI * 0.5));
      pontos.push([Math.cos(ang) * r, Math.sin(ang) * r, -0.02]);
    }
    for (let k = 12; k >= 0; k--) {
      const s = k / 12;
      const ang = a - 0.25 + Math.sin(s * Math.PI) * 0.1;
      const r = raio * (0.18 + 0.78 * Math.sin(s * Math.PI * 0.5));
      pontos.push([Math.cos(ang) * r, Math.sin(ang) * r, -0.02]);
    }
    tubo(scene, "pa", pontos, 0.045, material, no);
  }
  tubo(
    scene,
    "cubo",
    circulo(0, 0, raio * 0.16, raio * 0.16, 12).map(([x, y]) => [x, y, -0.05]),
    0.05,
    material,
    no
  );
  return no;
}

function grade(scene, pai, raio, material) {
  tubo(scene, "aro", circulo(0, 0, raio, raio, 32), 0.06, material, pai);
  tubo(scene, "aroInterno", circulo(0, 0, raio * 0.55, raio * 0.55, 24), 0.03, material, pai);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    tubo(
      scene,
      "raioDaGrade",
      [
        [Math.cos(a) * raio * 0.18, Math.sin(a) * raio * 0.18, -0.08],
        [Math.cos(a) * raio, Math.sin(a) * raio, 0],
      ],
      0.025,
      material,
      pai
    );
  }
  tubo(
    scene,
    "motor",
    circulo(0, 0, raio * 0.32, raio * 0.32, 14).map(([x, y]) => [x, y, 0.45]),
    0.06,
    material,
    pai
  );
}

function corpoSolido(scene, c) {
  const [largura, altura] = c.solido;
  const caixa = MeshBuilder.CreateBox("corpoDoVentilador", { width: largura, height: altura, depth: 1.6 }, scene);
  caixa.position.set(c.x, c.y - 0.12 - altura / 2, 0);
  caixa.isVisible = false;
  const agg = new PhysicsAggregate(caixa, PhysicsShapeType.BOX, { mass: 0, friction: 0 }, scene);
  agg.shape.filterMembershipMask = 1;
}

function ventilador(scene, ctx, c) {
  const cor = c.cor ?? "#3d6fb6";
  const raio = c.raio ?? Math.min(1.25, c.largura * 0.36);
  const no = noNaFonte(scene, ctx, "ventilador", c);
  const centro = [-c.dx * 0.35, -c.dy * 0.35];
  const [sx, sy] = c.suporte ?? [0, -(raio + 1)];
  if (sx || sy) {
    const comp = Math.hypot(sx, sy);
    const ux = sx / comp;
    const uy = sy / comp;
    criarRabiscoSolido(scene, ctx, {
      tracos: [
        [centro, [sx, sy]],
        [
          [sx - uy * 0.75, sy + ux * 0.75],
          [sx + uy * 0.75, sy - ux * 0.75],
        ],
        [
          [sx - uy * 0.55 - ux * 0.25, sy + ux * 0.55 - uy * 0.25],
          [sx + uy * 0.55 - ux * 0.25, sy - ux * 0.55 - uy * 0.25],
        ],
      ],
      cor: GRAFITE,
      raio: 0.08,
      solido: false,
      posicao: [c.x, c.y],
      nome: "pe",
    });
  }
  if (c.solido) corpoSolido(scene, c);
  const cabeca = new TransformNode("cabecaVentilador", scene);
  cabeca.parent = no;
  cabeca.position.set(centro[0], centro[1], 0);
  orientarCabeca(cabeca, c);
  const mat = materialCaneta(scene, cor);
  grade(scene, cabeca, raio, mat);
  const pas = helice(scene, cabeca, raio * 0.92, materialCaneta(scene, "#e8eef8", 0.5));
  const luz = c.ciclo ? luzDeAviso(scene, ctx, no, [sx + (sy ? 0.5 : 0), sy + (sx ? 0.5 : 0.35)]) : null;
  let giro = 0;
  return {
    atualizar(dt, estado, t) {
      giro = giroDaHelice(estado, giro, dt);
      pas.rotation.z -= giro * dt;
      const tremor = estado.avisando ? Math.sin(t * 50) * 0.04 : estado.ligada ? Math.sin(t * 70) * 0.012 : 0;
      cabeca.position.x = centro[0] + tremor;
      luz?.mostrar(estado, t);
    },
    resetar() {
      giro = 0;
    },
  };
}

function exaustor(scene, ctx, c) {
  const cor = c.cor ?? "#6a4f9a";
  const raio = c.raio ?? Math.min(1.3, c.largura * 0.38);
  const no = noNaFonte(scene, ctx, "exaustor", c);
  const cabeca = new TransformNode("cabecaExaustor", scene);
  cabeca.parent = no;
  cabeca.position.set(-c.dx * 0.2, -c.dy * 0.2, 0);
  orientarCabeca(cabeca, c, 0.55);
  const mat = materialCaneta(scene, cor);
  const l = raio * 1.12;
  tubo(
    scene,
    "moldura",
    [
      [-l, -l],
      [l, -l],
      [l, l],
      [-l, l],
      [-l, -l],
    ],
    0.07,
    mat,
    cabeca
  );
  for (let i = -2; i <= 2; i++) {
    tubo(
      scene,
      "grelha",
      [
        [-l, (i * l) / 2.5, -0.06],
        [l, (i * l) / 2.5, -0.06],
      ],
      0.022,
      mat,
      cabeca
    );
  }
  const pas = helice(scene, cabeca, raio * 0.9, materialCaneta(scene, "#cfc4e6", 0.5), 4);
  pas.position.z = 0.12;
  const duto = [-c.dx, -c.dy];
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [c.nx * l * 0.8 + duto[0] * 0.3, c.ny * l * 0.8 + duto[1] * 0.3],
        [c.nx * l * 0.8 + duto[0] * 2.2, c.ny * l * 0.8 + duto[1] * 2.2],
      ],
      [
        [-c.nx * l * 0.8 + duto[0] * 0.3, -c.ny * l * 0.8 + duto[1] * 0.3],
        [-c.nx * l * 0.8 + duto[0] * 2.2, -c.ny * l * 0.8 + duto[1] * 2.2],
      ],
    ],
    cor: GRAFITE,
    raio: 0.07,
    solido: false,
    sombra: false,
    posicao: [c.x, c.y],
    nome: "duto",
  });
  const luz = c.ciclo ? luzDeAviso(scene, ctx, no, [c.nx * (l + 0.4), c.ny * (l + 0.4)]) : null;
  let giro = 0;
  return {
    atualizar(dt, estado, t) {
      giro = giroDaHelice(estado, giro, dt);
      pas.rotation.z += giro * dt;
      luz?.mostrar(estado, t);
    },
    resetar() {
      giro = 0;
    },
  };
}

const PERFIL_DO_SECADOR = {
  corpo: [
    [0, 0.22],
    [-0.35, 0.3],
    [-1.2, 0.44],
    [-1.45, 0.38],
    [-1.6, 0.18],
    [-1.62, -0.05],
    [-1.5, -0.3],
    [-1.25, -0.44],
    [-0.35, -0.3],
    [0, -0.22],
    [0, 0.22],
  ],
  cabo: [
    [-0.85, -0.4],
    [-1.0, -1.45],
    [-0.62, -1.5],
    [-0.5, -0.36],
  ],
  fio: [
    [-0.82, -1.5],
    [-0.7, -1.8],
    [-0.95, -2.0],
    [-0.75, -2.3],
  ],
  grade: [
    [
      [-1.4, 0.25],
      [-1.4, -0.25],
    ],
    [
      [-1.28, 0.3],
      [-1.28, -0.3],
    ],
  ],
};

function secador(scene, ctx, c) {
  const cor = c.cor ?? "#d9488b";
  const escala = c.escala ?? Math.max(0.8, c.largura / 1.4);
  const espelho = c.dx < -0.01 ? -1 : 1;
  const ang = Math.atan2(c.dy * espelho, c.dx * espelho);
  const transformar = (pts) =>
    pts.map(([x, y]) => {
      const px = x * escala * espelho;
      const py = y * escala;
      return [px * Math.cos(ang) - py * Math.sin(ang), px * Math.sin(ang) + py * Math.cos(ang)];
    });
  const r = criarRabiscoSolido(scene, ctx, {
    tracos: [PERFIL_DO_SECADOR.corpo, PERFIL_DO_SECADOR.cabo].map(transformar),
    cor,
    raio: 0.09,
    solido: false,
    posicao: [c.x, c.y],
    nome: "secador",
  });
  criarRabiscoSolido(scene, ctx, {
    tracos: [PERFIL_DO_SECADOR.fio, ...PERFIL_DO_SECADOR.grade].map(transformar),
    cor: GRAFITE,
    raio: 0.045,
    solido: false,
    sombra: false,
    posicao: [c.x, c.y],
    nome: "fioDoSecador",
  });
  const [lx, ly] = transformar([[-0.75, -0.75]])[0];
  const luz = c.ciclo ? luzDeAviso(scene, ctx, r.no, [lx, ly]) : null;
  return {
    atualizar(_dt, estado, t) {
      const tremor = estado.ligada ? Math.sin(t * 80) * 0.02 * estado.intensidade : estado.avisando ? Math.sin(t * 45) * 0.035 : 0;
      r.no.position.set(c.x + tremor, c.y + tremor * 0.5, 0);
      luz?.mostrar(estado, t);
    },
    resetar() {},
  };
}

const BOLHAS_DA_NUVEM = [
  [-0.27, 0.08, 0.17],
  [-0.13, -0.12, 0.19],
  [0.08, -0.15, 0.18],
  [0.23, 0.0, 0.16],
  [0.1, 0.16, 0.17],
  [-0.12, 0.17, 0.16],
  [0, 0.02, 0.2],
];

function desenharNuvemSoprando(soprando) {
  return (g, l, a) => {
    const cx = l * 0.44;
    const cy = a * 0.5;
    const contorno = new Path2D();
    for (const [x, y, r] of BOLHAS_DA_NUVEM) {
      contorno.moveTo(cx + x * l + r * l, cy + y * a);
      contorno.arc(cx + x * l, cy + y * a, r * l, 0, Math.PI * 2);
    }
    g.lineCap = "round";
    g.lineJoin = "round";
    g.strokeStyle = "#3a6db5";
    g.lineWidth = 18;
    g.stroke(contorno);
    g.globalCompositeOperation = "destination-out";
    g.fill(contorno);
    g.globalCompositeOperation = "source-over";
    g.fillStyle = soprando ? "rgba(170,205,245,0.55)" : "rgba(200,222,248,0.45)";
    g.fill(contorno);
    g.save();
    g.clip(contorno);
    g.strokeStyle = "rgba(58,109,181,0.25)";
    g.lineWidth = 5;
    g.beginPath();
    for (let x = -a; x < l; x += 22) {
      g.moveTo(x, a);
      g.lineTo(x + a * 0.8, 0);
    }
    g.stroke();
    g.restore();
    g.strokeStyle = "#2b2b2b";
    g.fillStyle = "#2b2b2b";
    g.lineWidth = 8;
    const olho = cy - a * 0.06;
    if (soprando) {
      g.beginPath();
      g.moveTo(cx - l * 0.06, olho - 6);
      g.lineTo(cx + l * 0.01, olho + 2);
      g.moveTo(cx + l * 0.07, olho + 2);
      g.lineTo(cx + l * 0.14, olho - 6);
      g.stroke();
      g.strokeStyle = "#e06666";
      g.lineWidth = 6;
      g.beginPath();
      g.arc(cx + l * 0.13, cy + a * 0.1, l * 0.05, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = "#2b2b2b";
      g.lineWidth = 8;
      g.beginPath();
      g.ellipse(cx + l * 0.27, cy + a * 0.06, l * 0.035, a * 0.07, 0, 0, Math.PI * 2);
      g.stroke();
      g.strokeStyle = "#3a6db5";
      g.lineWidth = 7;
      g.beginPath();
      for (const dy of [-0.08, 0.06, 0.2]) {
        g.moveTo(cx + l * 0.34, cy + a * (0.06 + dy * 0.6));
        g.lineTo(cx + l * 0.46, cy + a * (0.06 + dy));
      }
      g.stroke();
    } else {
      g.beginPath();
      g.arc(cx - l * 0.02, olho, 8, 0, Math.PI * 2);
      g.arc(cx + l * 0.12, olho, 8, 0, Math.PI * 2);
      g.fill();
      g.beginPath();
      g.arc(cx + l * 0.05, cy + a * 0.06, l * 0.05, 0.15 * Math.PI, 0.85 * Math.PI);
      g.stroke();
    }
  };
}

function nuvem(scene, ctx, c) {
  const tamanho = c.tamanho ?? Math.max(3, c.largura * 1.05);
  const no = noNaFonte(scene, ctx, "nuvemQueSopra", c);
  const espelho = c.dx < -0.01 ? -1 : 1;
  const ang = Math.max(-0.45, Math.min(0.45, Math.atan2(c.dy * espelho, c.dx * espelho)));
  const planos = [true, false].map((soprando) => {
    const plano = MeshBuilder.CreatePlane("nuvemQueSopra", { width: tamanho, height: tamanho * 0.75 }, scene);
    plano.material = materialDeCanvas(scene, "matNuvemQueSopra", 512, 384, desenharNuvemSoprando(soprando));
    plano.parent = no;
    plano.position.set(-c.dx * tamanho * 0.3, -c.dy * tamanho * 0.3, 0.9);
    plano.scaling.x = espelho;
    plano.rotation.z = ang;
    return plano;
  });
  return {
    atualizar(_dt, estado, t) {
      const soprando = estado.intensidade > 0.05;
      planos[0].setEnabled(soprando);
      planos[1].setEnabled(!soprando);
      const k = soprando ? 1 + Math.sin(t * 9) * 0.03 : estado.avisando ? 1 + estado.aviso * 0.14 : 1;
      for (const p of planos) p.scaling.set(espelho * k, k, 1);
    },
    resetar() {},
  };
}

function bequer(scene, ctx, c) {
  const largura = c.largura * 0.95 + 0.6;
  const altura = c.altura ?? 1.6;
  const meia = largura / 2;
  const cor = c.cor ?? "#6d7680";
  const liquido = c.corLiquido ?? "#8ad0e8";
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-meia - 0.25, 0.25],
        [-meia, 0],
        [-meia + 0.1, -altura],
        [meia - 0.1, -altura],
        [meia, 0],
        [meia + 0.15, 0.2],
      ],
      [
        [-meia + 0.25, -altura * 0.35],
        [-meia + 0.65, -altura * 0.35],
      ],
      [
        [-meia + 0.25, -altura * 0.65],
        [-meia + 0.55, -altura * 0.65],
      ],
    ],
    cor,
    raio: 0.08,
    solido: false,
    posicao: [c.x, c.y - 0.15],
    nome: "bequer",
  });
  const superficie = MeshBuilder.CreatePlane("liquidoDoBequer", { width: largura - 0.3, height: altura * 0.7 }, scene);
  superficie.position.set(c.x, c.y - 0.15 - altura * 0.62, 0.15);
  superficie.material = materialCaneta(scene, liquido, 0.6);
  superficie.material.alpha = 0.55;
  if (ctx.raiz) superficie.parent = ctx.raiz;
  const bolhas = [];
  const matBolha = materialCaneta(scene, "#ffffff", 0.9);
  for (let i = 0; i < 4; i++) {
    const b = MeshBuilder.CreateTorus("bolha", { diameter: 0.22, thickness: 0.05, tessellation: 10 }, scene);
    b.rotation.x = Math.PI / 2;
    b.material = matBolha;
    if (ctx.raiz) b.parent = ctx.raiz;
    bolhas.push({ malha: b, fase: i / 4, x: (Math.random() - 0.5) * (largura - 0.8) });
  }
  return {
    atualizar(_dt, estado, t) {
      for (const b of bolhas) {
        const k = (t * (0.5 + estado.intensidade * 0.9) + b.fase) % 1;
        b.malha.position.set(c.x + b.x + Math.sin(t * 3 + b.fase * 9) * 0.06, c.y - 0.15 - altura * 0.92 + k * altura * 0.62, 0.05);
        b.malha.scaling.setAll(0.6 + k * 0.6);
      }
    },
    resetar() {},
  };
}

function geiser(scene, ctx, c) {
  const meia = c.largura / 2;
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-meia - 0.3, 0],
        [-meia * 0.4, -0.06],
        [-meia * 0.2, -0.35],
        [0, -0.1],
        [meia * 0.25, -0.4],
        [meia * 0.5, -0.05],
        [meia + 0.3, 0],
      ],
      circulo(-meia - 0.7, 0.15, 0.22, 0.15, 10),
      circulo(meia + 0.65, 0.12, 0.17, 0.12, 10),
    ],
    cor: "#7a5a3a",
    raio: 0.07,
    solido: false,
    posicao: [c.x, c.y],
    nome: "geiser",
  });
  return { atualizar() {}, resetar() {} };
}

const MODELOS = { ventilador, exaustor, secador, nuvem, bequer, geiser };

export function criarFonteDeVento(scene, ctx, c) {
  const modelo = c.modelo === undefined ? c.tipo : c.modelo;
  const criar = MODELOS[modelo];
  return criar ? criar(scene, ctx, c) : { atualizar() {}, resetar() {} };
}
