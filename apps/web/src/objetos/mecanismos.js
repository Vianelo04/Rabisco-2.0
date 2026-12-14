import { MeshBuilder, Color3, PhysicsAggregate, PhysicsShapeType } from "@babylonjs/core";
import { criarRabiscoSolido, materialCaneta, circulo } from "./rabiscoSolido.js";
import { materialDeCanvas, desenharTexto, CORES } from "../cena/papel.js";
import { capsulaDoJogador } from "./colisao.js";
import { pesoNaZona, zonaSobre, novoEstadoDoBotao, avancarBotao, avancarAbertura, alvoDaBalanca, vaoLivre } from "./peso.js";

const MASSA_JOGADOR = 1;
const MASSA_PADRAO_DO_GIZ = 1;
const MEIA_ESPESSURA = 0.17;
const Z_DO_FIO = 1.15;
const cacheDeCorpos = new WeakMap();

export function corposPesados(scene, desenho) {
  const quadro = scene.getFrameId();
  const cache = cacheDeCorpos.get(desenho);
  if (cache?.quadro === quadro && cache.quantos === desenho.tracos.length) return cache.corpos;
  const corpos = [];
  for (const tr of desenho.tracos) {
    if (tr.dinamico) corpos.push({ pontos: desenho.pontosNoMundo(tr), massa: tr.massa ?? MASSA_PADRAO_DO_GIZ });
  }
  cacheDeCorpos.set(desenho, { quadro, quantos: desenho.tracos.length, corpos });
  return corpos;
}

function registrarPlataforma(ctx, corpo, estado) {
  ctx.plataformas.set(corpo, {
    velocidadeEm(p, out) {
      out.x = estado.vx - estado.w * (p.y - estado.y);
      out.y = estado.vy + estado.w * (p.x - estado.x);
    },
  });
}

function mover(estado, r, [x, y, rot = 0], dt) {
  if (dt > 0) {
    estado.vx = (x - estado.x) / dt;
    estado.vy = (y - estado.y) / dt;
    estado.w = (rot - estado.rot) / dt;
  } else estado.vx = estado.vy = estado.w = 0;
  estado.x = x;
  estado.y = y;
  estado.rot = rot;
  r.mover(x, y, rot);
}

function contornar(malha, largura = 0.05) {
  malha.renderOutline = true;
  malha.outlineColor = Color3.FromHexString(CORES.grafite);
  malha.outlineWidth = largura;
}

function sons(audio) {
  return {
    apertar() {
      audio?._tom(196, 0.09, { tipo: "square", vol: 0.07 });
      audio?._chiado(0.1, { vol: 0.25, freq: 500, tipo: "lowpass" });
    },
    soltar() {
      audio?._tom(262, 0.08, { tipo: "triangle", vol: 0.06, ate: 180 });
    },
    roncar() {
      audio?._chiado(0.45, { vol: 0.28, freq: 260, tipo: "lowpass" });
      audio?._tom(82, 0.3, { tipo: "sawtooth", vol: 0.05 });
    },
    bater() {
      audio?._tom(130, 0.12, { tipo: "square", vol: 0.06 });
      audio?._chiado(0.12, { vol: 0.2, freq: 900, q: 2 });
    },
  };
}

function fio(scene, ctx, pontos, cor) {
  if (!pontos?.length) return null;
  const r = criarRabiscoSolido(scene, ctx, { tracos: [pontos], cor: "#9a9a9a", raio: 0.06, solido: false, sombra: false, nome: "fio" });
  r.no.position.z = Z_DO_FIO;
  const apagado = materialCaneta(scene, "#9a9a9a", 0.4);
  const aceso = materialCaneta(scene, cor, 0.95);
  ctx.brilho?.addIncludedOnlyMesh(r.malhas[0]);
  return {
    acender(sim) {
      r.malhas.forEach((m) => (m.material = sim ? aceso : apagado));
    },
  };
}

export function botao(
  scene,
  ctx,
  { x, y, largura = 1.8, pesoMinimo = 0.5, jogador: aceitaJogador = true, trava = false, cor = "#e8743b", rotulo, fio: caminhoDoFio }
) {
  const opcoes = { pesoMinimo, trava, atraso: 0.15 };
  const yCima = y + 0.2;
  const afunda = 0.18;
  const r = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-largura / 2, 0],
        [largura / 2, 0],
      ],
    ],
    cor,
    raio: 0.16,
    espessura: 0.32,
    movel: true,
    posicao: [x, yCima],
    nome: "botao",
  });
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-largura / 2 - 0.3, 0.32],
        [-largura / 2 - 0.3, 0.02],
        [largura / 2 + 0.3, 0.02],
        [largura / 2 + 0.3, 0.32],
      ],
    ],
    cor: "#555555",
    raio: 0.06,
    solido: false,
    posicao: [x, y],
    nome: "encaixeBotao",
  });
  if (rotulo) {
    const placa = MeshBuilder.CreatePlane("rotuloBotao", { width: 1.8, height: 0.9 }, scene);
    placa.position.set(x, y + 1.25, 0.9);
    placa.material = materialDeCanvas(scene, "matRotuloBotao", 256, 128, desenharTexto([rotulo], 84, cor));
    if (ctx.raiz) placa.parent = ctx.raiz;
  }
  const luz = fio(scene, ctx, caminhoDoFio, cor);
  const som = sons(ctx.audio);
  const estado = novoEstadoDoBotao();
  let k = 0;
  let guardado = null;

  const ajustar = () => r.mover(x, yCima - afunda * k, 0);

  return {
    get pressionado() {
      return estado.pressionado;
    },
    get travado() {
      return estado.travado;
    },
    corpo: r.corpo,
    atualizar(dt, { jogador, desenho }) {
      const topo = yCima - afunda * k + 0.16;
      let peso = pesoNaZona(corposPesados(scene, desenho), zonaSobre(x - largura / 2, x + largura / 2, topo, 0.55));
      if (aceitaJogador && !jogador.morto && jogador.corpoChao === r.corpo) peso += MASSA_JOGADOR;
      this.peso = peso;
      if (avancarBotao(estado, peso, opcoes, dt)) {
        estado.pressionado ? som.apertar() : som.soltar();
        luz?.acender(estado.pressionado);
      }
      const alvo = estado.pressionado ? 1 : 0;
      if (k !== alvo) {
        k = avancarAbertura(k, alvo, 6, dt);
        ajustar();
      }
    },
    salvar() {
      guardado = { ...estado, k };
    },
    restaurar() {
      if (!guardado) return;
      Object.assign(estado, { pressionado: guardado.pressionado, travado: guardado.travado, semPeso: 0 });
      k = guardado.k;
      luz?.acender(estado.pressionado);
      ajustar();
    },
    resetar() {
      Object.assign(estado, novoEstadoDoBotao());
      k = 0;
      guardado = null;
      luz?.acender(false);
      ajustar();
    },
  };
}

export function mecanismoLigado(scene, ctx, { botoes, todos = true, trava = false, vel = 2, caminho, rabisco, vao, extras }) {
  const inicio = caminho(0);
  const r = criarRabiscoSolido(scene, ctx, { ...rabisco, movel: true, posicao: inicio, rotacao: inicio[2] ?? 0 });
  extras?.(r);
  const estado = { x: inicio[0], y: inicio[1], rot: inicio[2] ?? 0, vx: 0, vy: 0, w: 0 };
  registrarPlataforma(ctx, r.corpo, estado);
  const som = sons(ctx.audio);
  let k = 0;
  let travado = false;
  let andando = false;
  let guardado = null;

  const ativo = () => (todos ? botoes.every((b) => b.pressionado) : botoes.some((b) => b.pressionado));

  return {
    r,
    get abertura() {
      return k;
    },
    atualizar(dt, { jogador, desenho }) {
      if (trava && ativo()) travado = true;
      const alvo = travado || ativo() ? 1 : 0;
      let obstruido = false;
      if (alvo < k && vao) {
        const c = jogador.morto ? null : capsulaDoJogador(jogador.posicao);
        obstruido = !vaoLivre(c, corposPesados(scene, desenho), vao(k));
      }
      const antes = k;
      k = avancarAbertura(k, alvo, vel, dt, obstruido);
      const mexendo = k !== antes;
      if (mexendo && !andando) som.roncar();
      if (!mexendo && andando && (k === 0 || k === 1)) som.bater();
      andando = mexendo;
      mover(estado, r, caminho(k), mexendo ? dt : 0);
    },
    salvar() {
      guardado = { k, travado };
    },
    restaurar() {
      if (!guardado) return;
      k = guardado.k;
      travado = guardado.travado;
      andando = false;
      mover(estado, r, caminho(k), 0);
    },
    resetar() {
      k = 0;
      travado = false;
      andando = false;
      guardado = null;
      mover(estado, r, caminho(0), 0);
    },
  };
}

export function portao(scene, ctx, { x, y, altura = 3.2, largura = 0.9, botoes, todos, trava, vel = 7, cor = "#5b4636" }) {
  const barras = [];
  const meio = largura / 2;
  for (let bx = -meio; bx <= meio + 0.001; bx += largura / 2) {
    barras.push([
      [bx, 0.1],
      [bx, altura - 0.1],
    ]);
  }
  for (let by = 0.35; by < altura; by += 0.95) {
    barras.push([
      [-meio, by],
      [meio, by],
    ]);
  }
  return mecanismoLigado(scene, ctx, {
    botoes,
    todos,
    trava,
    vel: vel / altura,
    caminho: (k) => [x, y + altura * k, 0],
    rabisco: { tracos: barras, cor, raio: 0.1, espessura: 0.36, nome: "portao" },
    vao: (k) => ({ x0: x - meio - 0.2, x1: x + meio + 0.2, y0: y, y1: y + altura * k + 0.1 }),
  });
}

export function bloco(scene, ctx, { x0, x1, y0, y1, cor = "#d9cdb0", desenhar, nome = "bloco", contorno = true, fisico = true }) {
  const largura = x1 - x0;
  const altura = y1 - y0;
  const caixa = MeshBuilder.CreateBox(nome, { width: largura, height: altura, depth: 2.2 }, scene);
  caixa.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0);
  const pxPorUnidade = Math.min(48, 1400 / Math.max(largura, altura));
  caixa.material = materialDeCanvas(
    scene,
    "mat" + nome,
    Math.max(16, Math.round(largura * pxPorUnidade)),
    Math.max(16, Math.round(altura * pxPorUnidade)),
    (c, l, a) => {
      c.fillStyle = cor;
      c.fillRect(0, 0, l, a);
      desenhar?.(c, l, a, pxPorUnidade);
    }
  );
  caixa.material.backFaceCulling = true;
  caixa.material.useAlphaFromDiffuseTexture = false;
  caixa.material.diffuseTexture.hasAlpha = false;
  caixa.receiveShadows = true;
  if (contorno) contornar(caixa, 0.06);
  if (ctx.raiz) caixa.parent = ctx.raiz;
  ctx.sombras.addShadowCaster(caixa);
  if (fisico) {
    const agg = new PhysicsAggregate(caixa, PhysicsShapeType.BOX, { mass: 0, friction: 0, restitution: 0 }, scene);
    agg.shape.filterMembershipMask = 1;
  }
  return caixa;
}

export function tijolos(corLinha = "rgba(60,40,20,0.45)", alturaTijolo = 0.7, larguraTijolo = 1.4) {
  return (c, l, a, px) => {
    c.strokeStyle = corLinha;
    c.lineWidth = Math.max(2, px * 0.06);
    const h = alturaTijolo * px;
    const w = larguraTijolo * px;
    let fileira = 0;
    for (let y = a; y > -h; y -= h, fileira++) {
      c.beginPath();
      c.moveTo(0, y);
      c.lineTo(l, y + (Math.random() - 0.5) * 3);
      c.stroke();
      for (let xx = (fileira % 2) * (w / 2); xx < l; xx += w) {
        c.beginPath();
        c.moveTo(xx, y);
        c.lineTo(xx + (Math.random() - 0.5) * 3, y - h);
        c.stroke();
      }
    }
  };
}

export function balanca(
  scene,
  ctx,
  { polia, a, b, curso, vel = 2.4, tara = 0, inicio = 0, larguraA = 2.6, larguraB = 2.4, cor = "#2a6f97" }
) {
  const yPolia = polia;
  const pratoA = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-larguraA / 2, 0],
        [larguraA / 2, 0],
      ],
    ],
    cor,
    raio: 0.15,
    movel: true,
    posicao: [a.x, a.topo - MEIA_ESPESSURA],
    nome: "pratoA",
  });
  const cestoB = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-larguraB / 2, 0.9],
        [-larguraB / 2, 0],
        [larguraB / 2, 0],
        [larguraB / 2, 0.9],
      ],
    ],
    cor,
    raio: 0.13,
    movel: true,
    posicao: [b.x, b.topo - MEIA_ESPESSURA],
    nome: "cestoB",
  });
  const alcas = [
    [pratoA, larguraA],
    [cestoB, larguraB],
  ].map(([prato, larg]) =>
    criarRabiscoSolido(scene, ctx, {
      tracos: [
        [
          [-larg / 2, 0],
          [0, 1.6],
          [larg / 2, 0],
        ],
      ],
      cor: "#6b4f3a",
      raio: 0.05,
      solido: false,
      posicao: [prato.no.position.x, prato.no.position.y],
      nome: "alca",
    })
  );
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      circulo(a.x, yPolia, 0.55, 0.55, 16),
      circulo(b.x, yPolia, 0.55, 0.55, 16),
      [
        [a.x, yPolia + 0.55],
        [b.x, yPolia + 0.55],
      ],
      [
        [a.x - 0.8, yPolia + 1.3],
        [b.x + 0.8, yPolia + 1.3],
      ],
      [
        [(a.x + b.x) / 2, yPolia + 1.3],
        [(a.x + b.x) / 2, yPolia + 9],
      ],
    ],
    cor: "#6b4f3a",
    raio: 0.09,
    solido: false,
    nome: "polia",
  });
  const matCorda = materialCaneta(scene, "#6b4f3a", 0.3);
  const cordas = [a.x, b.x].map((cx) => {
    const corda = MeshBuilder.CreateCylinder("corda", { height: 1, diameter: 0.07, tessellation: 6 }, scene);
    corda.material = matCorda;
    corda.position.set(cx, yPolia, 0.05);
    if (ctx.raiz) corda.parent = ctx.raiz;
    return corda;
  });

  const estadoA = { x: a.x, y: a.topo - MEIA_ESPESSURA, rot: 0, vx: 0, vy: 0, w: 0 };
  const estadoB = { x: b.x, y: b.topo - MEIA_ESPESSURA, rot: 0, vx: 0, vy: 0, w: 0 };
  registrarPlataforma(ctx, pratoA.corpo, estadoA);
  registrarPlataforma(ctx, cestoB.corpo, estadoB);
  const som = sons(ctx.audio);
  let s = inicio;
  let andando = false;
  let guardado = null;

  function posicionar(dt) {
    mover(estadoA, pratoA, [a.x, a.topo + curso * s - MEIA_ESPESSURA, 0], dt);
    mover(estadoB, cestoB, [b.x, b.topo - curso * s - MEIA_ESPESSURA, 0], dt);
    alcas[0].mover(a.x, estadoA.y);
    alcas[1].mover(b.x, estadoB.y);
    [estadoA.y + 1.6, estadoB.y + 1.6].forEach((topoDaAlca, i) => {
      const comprimento = Math.max(0.1, yPolia - topoDaAlca);
      cordas[i].scaling.y = comprimento;
      cordas[i].position.y = topoDaAlca + comprimento / 2;
    });
  }
  posicionar(0);

  function pesoDoPrato(corpos, prato, xc, larg, topo, jogador) {
    let peso = pesoNaZona(corpos, zonaSobre(xc - larg / 2, xc + larg / 2, topo, 0.6));
    if (!jogador.morto && jogador.corpoChao === prato.corpo) peso += MASSA_JOGADOR;
    return peso;
  }

  return {
    pratoA,
    cestoB,
    get posicao() {
      return s;
    },
    atualizar(dt, { jogador, desenho }) {
      const corpos = corposPesados(scene, desenho);
      const pesoA = pesoDoPrato(corpos, pratoA, a.x, larguraA, estadoA.y + MEIA_ESPESSURA, jogador);
      const pesoB = pesoDoPrato(corpos, cestoB, b.x, larguraB, estadoB.y + MEIA_ESPESSURA, jogador);
      this.pesos = [pesoA, pesoB];
      const antes = s;
      s = avancarAbertura(s, alvoDaBalanca(pesoA, pesoB, tara), vel / curso, dt);
      const mexendo = s !== antes;
      if (mexendo && !andando) som.roncar();
      if (!mexendo && andando) som.bater();
      andando = mexendo;
      posicionar(mexendo ? dt : 0);
    },
    salvar() {
      guardado = s;
    },
    restaurar() {
      if (guardado == null) return;
      s = guardado;
      andando = false;
      posicionar(0);
    },
    resetar() {
      s = inicio;
      andando = false;
      guardado = null;
      posicionar(0);
    },
  };
}

export function placa(scene, ctx, { x, y, linhas, cor = CORES.grafite, largura = 3.2, tam = 80, z = 1.1 }) {
  const plano = MeshBuilder.CreatePlane("placa", { width: largura, height: 0.9 * linhas.length }, scene);
  plano.position.set(x, y, z);
  plano.material = materialDeCanvas(
    scene,
    "matPlaca",
    Math.round(256 * (largura / 1.8)),
    128 * linhas.length,
    desenharTexto(linhas, tam, cor)
  );
  if (ctx.raiz) plano.parent = ctx.raiz;
  return plano;
}
