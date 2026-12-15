import { MeshBuilder, StandardMaterial, Color3, Vector3, PhysicsRaycastResult } from "@babylonjs/core";
import { criarRabiscoSolido, materialCaneta, circulo } from "../../objetos/rabiscoSolido.js";
import { capsulaDoJogador, capsulaTocaCirculo } from "../../objetos/colisao.js";

const GRAFITE = "#2b2b2b";

export function pendulo(
  scene,
  ctx,
  { pivo: [px, py], comprimento, amplitude = 0.8, periodo = 2.8, fase = 0, raio = 0.55, cor = "#e0573a" }
) {
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-0.9, 0.25],
        [0.9, 0.25],
      ],
      circulo(0, 0, 0.18, 0.18, 10),
    ],
    cor: GRAFITE,
    raio: 0.08,
    solido: false,
    posicao: [px, py],
    nome: "suporteDoPendulo",
  });
  const r = criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [0, 0],
        [0, -comprimento + raio],
      ],
      circulo(0, -comprimento, raio, raio, 20),
    ],
    cor: GRAFITE,
    raio: 0.06,
    solido: false,
    posicao: [px, py],
    nome: "pendulo",
  });
  const peso = MeshBuilder.CreateSphere("pesoDoPendulo", { diameter: raio * 1.8, segments: 16 }, scene);
  peso.position.y = -comprimento;
  peso.material = materialCaneta(scene, cor, 0.45);
  peso.parent = r.no;
  ctx.sombras.addShadowCaster(peso);
  let t = 0;
  const angulo = () => amplitude * Math.sin((t / periodo) * Math.PI * 2 + fase);
  return {
    atualizar(dt, { jogador, perderVida }) {
      t += dt;
      const a = angulo();
      r.mover(px, py, a);
      if (jogador.morto) return;
      const bx = px + Math.sin(a) * comprimento;
      const by = py - Math.cos(a) * comprimento;
      if (capsulaTocaCirculo(capsulaDoJogador(jogador.posicao), bx, by, raio * 0.9)) perderVida();
    },
    resetar() {
      t = 0;
      r.mover(px, py, angulo());
    },
  };
}

export function borbulhador(scene, ctx, { x, y, intervalo = 1.2, vel = 2.4, altura = 9, raio = 0.32, cor = "#7bc950" }) {
  criarRabiscoSolido(scene, ctx, {
    tracos: [
      [
        [-0.22, 1.5],
        [-0.22, 0.95],
        [-0.75, 0],
        [0.75, 0],
        [0.22, 0.95],
        [0.22, 1.5],
      ],
      [
        [-0.45, 0.45],
        [0.45, 0.45],
      ],
    ],
    cor: "#6d7680",
    raio: 0.07,
    solido: false,
    posicao: [x, y],
    nome: "frascoDeGas",
  });
  const mat = new StandardMaterial("matGas", scene);
  mat.diffuseColor = Color3.FromHexString(cor);
  mat.emissiveColor = Color3.FromHexString(cor).scale(0.6);
  mat.specularColor = Color3.Black();
  mat.alpha = 0.8;
  const contorno = materialCaneta(scene, "#3f6b25", 0.3);
  const fisica = scene.getPhysicsEngine();
  const resultado = new PhysicsRaycastResult();
  const de = new Vector3();
  const ate = new Vector3();
  const vento = { x: 0, y: 0 };
  const bolhas = [];
  let espera = intervalo * 0.5;

  function soltar() {
    const malha = MeshBuilder.CreateSphere("bolhaDeGas", { diameter: raio * 2, segments: 12 }, scene);
    malha.material = mat;
    malha.position.set(x, y + 1.6, -0.05);
    const anel = MeshBuilder.CreateTorus("contornoDoGas", { diameter: raio * 2.05, thickness: 0.05, tessellation: 20 }, scene);
    anel.rotation.x = Math.PI / 2;
    anel.material = contorno;
    anel.parent = malha;
    ctx.brilho?.addIncludedOnlyMesh(malha);
    bolhas.push({ malha, idade: 0, fase: Math.random() * 6 });
  }

  function estourar(b, respingo) {
    if (respingo) ctx.efeitos.respingo?.(b.malha.position.clone(), cor);
    b.malha.dispose();
    bolhas.splice(bolhas.indexOf(b), 1);
  }

  return {
    atualizar(dt, { jogador, perderVida }) {
      espera -= dt;
      if (espera <= 0) {
        espera = intervalo;
        soltar();
      }
      const api = scene.metadata?.vento;
      const c = jogador.morto ? null : capsulaDoJogador(jogador.posicao);
      for (const b of [...bolhas]) {
        b.idade += dt;
        const p = b.malha.position;
        vento.x = 0;
        vento.y = 0;
        api?.ventoEm(p.x, p.y, vento);
        const dx = (vento.x * 0.7 + Math.sin(b.idade * 3 + b.fase) * 0.4) * dt;
        const dy = (vel + vento.y * 0.5) * dt;
        if (fisica) {
          de.set(p.x, p.y, 0);
          ate.set(p.x + dx * 2 + Math.sign(dx) * raio, p.y + dy * 2 + raio, 0);
          fisica.raycastToRef(de, ate, resultado, { collideWith: 1 });
          if (resultado.hasHit) {
            estourar(b, true);
            continue;
          }
        }
        p.x += dx;
        p.y += dy;
        b.malha.scaling.setAll(1 + Math.sin(b.idade * 6 + b.fase) * 0.08);
        if (c && capsulaTocaCirculo(c, p.x, p.y, raio * 0.9)) {
          estourar(b, true);
          perderVida();
          continue;
        }
        if (p.y > y + altura) estourar(b, false);
      }
    },
    resetar() {
      [...bolhas].forEach((b) => estourar(b, false));
      espera = intervalo * 0.5;
    },
  };
}
