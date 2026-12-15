import { DynamicTexture, ParticleSystem, Vector3, Color4, PhysicsRaycastResult } from "@babylonjs/core";
import { faixasDaCorrente, AFASTAMENTO_DA_FONTE } from "../mecanicas/correntes.js";

const PROFUNDIDADE = 0.55;
const RECALCULO_DAS_FAIXAS = 0.12;
const CELULAS = 4;

export const ESTILOS_DE_LINHA = {
  sopro: { cor: "#3f5f93", alfa: 0.85, folha: "risco", tamanho: [1.1, 1.6], escalaY: 0.25, velocidade: 1.35, vida: [0.55, 0.9] },
  quente: { cor: "#d9662b", alfa: 0.85, folha: "risco", tamanho: [0.9, 1.3], escalaY: 0.25, velocidade: 1.35, vida: [0.45, 0.75] },
  puxa: { cor: "#6a4f9a", alfa: 0.85, folha: "risco", tamanho: [0.9, 1.3], escalaY: 0.25, velocidade: 1.1, vida: [0.6, 1] },
  vapor: { cor: "#7f93ad", alfa: 0.8, folha: "fumaca", tamanho: [0.55, 0.8], escalaY: 1, velocidade: 0.6, vida: [0.9, 1.5] },
};

function riscoDeVento(c, oy, l, a, variante) {
  const meio = oy + a / 2 + 6;
  const r = a * 0.26;
  const xFim = l - r * 2.4;
  c.beginPath();
  for (let x = 14; x <= xFim; x += 5) {
    const y = meio + Math.sin(x * 0.04 + variante * 0.9) * 4 + (Math.random() - 0.5) * 1.6;
    x === 14 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  const cx = xFim;
  const cy = meio - r;
  for (let k = 0; k <= 1; k += 0.04) {
    const ang = Math.PI / 2 - k * Math.PI * 1.75;
    const raio = r * (1 - k * 0.5) + (Math.random() - 0.5) * 1.2;
    c.lineTo(cx + Math.cos(ang) * raio, cy + Math.sin(ang) * raio);
  }
  c.stroke();
}

function nuvemDeVapor(c, oy, l, a, variante) {
  const cx = l / 2;
  const cy = oy + a / 2;
  const r = a * 0.2;
  const bolhas = 5 + (variante % 2);
  const caminho = new Path2D();
  for (let i = 0; i < bolhas; i++) {
    const ang = (i / bolhas) * Math.PI * 2 + variante;
    const x = cx + Math.cos(ang) * r * 1.1;
    const y = cy + Math.sin(ang) * r * 0.9;
    const raio = r * (0.75 + Math.random() * 0.25);
    caminho.moveTo(x + raio, y);
    caminho.arc(x, y, raio, 0, Math.PI * 2);
  }
  caminho.moveTo(cx + r * 1.2, cy);
  caminho.arc(cx, cy, r * 1.2, 0, Math.PI * 2);
  c.save();
  c.lineWidth *= 2;
  c.stroke(caminho);
  c.globalCompositeOperation = "destination-out";
  c.fill(caminho);
  c.globalCompositeOperation = "source-over";
  c.fillStyle = "rgba(255,255,255,0.25)";
  c.fill(caminho);
  c.restore();
  c.beginPath();
  for (let k = 0; k <= 1; k += 0.05) {
    const ang = k * Math.PI * 1.5 + variante;
    const raio = r * 0.7 * (1 - k * 0.6);
    const x = cx + Math.cos(ang) * raio;
    const y = cy + Math.sin(ang) * raio;
    k === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke();
}

const FOLHAS = {
  risco: { largura: 256, altura: 64, desenhar: riscoDeVento, traco: 7 },
  fumaca: { largura: 128, altura: 128, desenhar: nuvemDeVapor, traco: 6 },
};

const texturas = new WeakMap();

function texturaDaFolha(scene, nome) {
  let porCena = texturas.get(scene);
  if (!porCena) texturas.set(scene, (porCena = new Map()));
  if (!porCena.has(nome)) {
    const f = FOLHAS[nome];
    const tex = new DynamicTexture("linhasDeVento-" + nome, { width: f.largura, height: f.altura * CELULAS }, scene, true);
    tex.hasAlpha = true;
    const c = tex.getContext();
    c.clearRect(0, 0, f.largura, f.altura * CELULAS);
    c.strokeStyle = "#ffffff";
    c.lineWidth = f.traco;
    c.lineCap = "round";
    c.lineJoin = "round";
    for (let i = 0; i < CELULAS; i++) f.desenhar(c, i * f.altura, f.largura, f.altura, i);
    tex.update();
    porCena.set(nome, tex);
  }
  return porCena.get(nome);
}

function corComAlfa(hex, alfa) {
  const c = Color4.FromHexString(hex + "ff");
  c.a = alfa;
  return c;
}

export function criarLinhasDeVento(scene, corrente, estiloId) {
  const estilo = ESTILOS_DE_LINHA[estiloId] ?? ESTILOS_DE_LINHA.sopro;
  const folha = FOLHAS[estilo.folha];
  const faixas = faixasDaCorrente(corrente);
  const livres = faixas.map(() => corrente.alcance);
  const espaco = corrente.largura / faixas.length;
  const sentido = corrente.puxa ? -1 : 1;
  const velocidade = Math.max(2.5, corrente.forca * estilo.velocidade);
  const taxaBase = Math.max(6, corrente.largura * corrente.alcance * (estilo.folha === "fumaca" ? 0.45 : 0.55));

  const ps = new ParticleSystem("linhasDeVento", Math.ceil(taxaBase * estilo.vida[1] * 1.6) + 4, scene, null, true);
  ps.particleTexture = texturaDaFolha(scene, estilo.folha);
  ps.blendMode = ParticleSystem.BLENDMODE_STANDARD;
  ps.emitter = new Vector3(corrente.x, corrente.y, PROFUNDIDADE);
  ps.spriteCellWidth = folha.largura;
  ps.spriteCellHeight = folha.altura;
  ps.startSpriteCellID = 0;
  ps.endSpriteCellID = CELULAS - 1;
  ps.spriteRandomStartCell = true;
  ps.spriteCellLoop = true;
  ps.spriteCellChangeSpeed = estilo.folha === "fumaca" ? 1.5 : 3;
  ps.minSize = estilo.tamanho[0];
  ps.maxSize = estilo.tamanho[1];
  ps.minScaleX = ps.maxScaleX = 1;
  ps.minScaleY = ps.maxScaleY = estilo.escalaY;
  ps.minLifeTime = estilo.vida[0];
  ps.maxLifeTime = estilo.vida[1];
  ps.minEmitPower = ps.maxEmitPower = 1;
  ps.gravity = Vector3.Zero();
  const angulo = Math.atan2(corrente.dy * sentido, corrente.dx * sentido);
  ps.minInitialRotation = ps.maxInitialRotation = estilo.folha === "fumaca" ? 0 : angulo;
  if (estilo.folha === "fumaca") {
    ps.minInitialRotation = -Math.PI;
    ps.maxInitialRotation = Math.PI;
    ps.minAngularSpeed = -0.8;
    ps.maxAngularSpeed = 0.8;
    ps.addSizeGradient(0, 0.45);
    ps.addSizeGradient(1, 1.25);
  }
  const cor = corComAlfa(estilo.cor, estilo.alfa);
  const transparente = corComAlfa(estilo.cor, 0);
  ps.addColorGradient(0, transparente);
  ps.addColorGradient(0.18, cor);
  ps.addColorGradient(0.72, cor);
  ps.addColorGradient(1, transparente);
  ps.emitRate = 0;

  ps.startPositionFunction = (_matriz, pos, particula) => {
    const i = Math.floor(Math.random() * faixas.length);
    const livre = livres[i];
    const lado = faixas[i] + (Math.random() - 0.5) * espaco * 0.6;
    let ao;
    let percurso;
    if (sentido > 0) {
      ao = AFASTAMENTO_DA_FONTE + Math.random() * Math.max(0, livre * 0.55);
      percurso = livre - ao;
    } else {
      ao = livre * (0.35 + Math.random() * 0.65);
      percurso = ao - 0.3;
    }
    particula.lifeTime = Math.max(0.05, Math.min(particula.lifeTime, percurso / velocidade));
    particula.faixaDoVento = i;
    pos.set(corrente.x + corrente.nx * lado + corrente.dx * ao, corrente.y + corrente.ny * lado + corrente.dy * ao, PROFUNDIDADE);
  };
  ps.startDirectionFunction = (_matriz, dir) => {
    const desvio = estilo.folha === "fumaca" ? (Math.random() - 0.5) * 0.35 : 0;
    dir.set((corrente.dx + corrente.nx * desvio) * velocidade * sentido, (corrente.dy + corrente.ny * desvio) * velocidade * sentido, 0);
  };

  const atualizarOriginal = ps.updateFunction;
  ps.updateFunction = (particulas) => {
    atualizarOriginal(particulas);
    for (const p of particulas) {
      const i = p.faixaDoVento;
      if (i == null) continue;
      const ao = (p.position.x - corrente.x) * corrente.dx + (p.position.y - corrente.y) * corrente.dy;
      if (ao > livres[i] + 0.1) p.lifeTime = Math.min(p.lifeTime, p.age + 0.05);
    }
  };
  ps.start();

  const fisica = scene.getPhysicsEngine();
  const resultado = new PhysicsRaycastResult();
  const de = new Vector3();
  const ate = new Vector3();
  let espera = 0;

  function medirFaixas() {
    if (!fisica) return;
    for (let i = 0; i < faixas.length; i++) {
      const ox = corrente.x + corrente.nx * faixas[i] + corrente.dx * AFASTAMENTO_DA_FONTE;
      const oy = corrente.y + corrente.ny * faixas[i] + corrente.dy * AFASTAMENTO_DA_FONTE;
      de.set(ox, oy, 0);
      ate.set(ox + corrente.dx * corrente.alcance, oy + corrente.dy * corrente.alcance, 0);
      fisica.raycastToRef(de, ate, resultado, { collideWith: 1 });
      livres[i] = resultado.hasHit
        ? AFASTAMENTO_DA_FONTE + Math.hypot(resultado.hitPointWorld.x - ox, resultado.hitPointWorld.y - oy)
        : corrente.alcance;
    }
  }

  return {
    livres,
    atualizar(dt, intensidade) {
      espera -= dt;
      if (espera <= 0) {
        espera = RECALCULO_DAS_FAIXAS;
        medirFaixas();
      }
      ps.emitRate = taxaBase * intensidade;
    },
    resetar() {
      ps.reset();
      espera = 0;
    },
    descartar() {
      ps.dispose(false);
    },
  };
}
