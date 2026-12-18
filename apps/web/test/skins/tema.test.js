import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { NullEngine, Scene, Vector3, HavokPlugin } from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
import { desenharLiso, desenharPautado, desenharQuadriculado, desenharRasgo } from "../../src/cena/papel.js";
import { construirFase } from "../../src/fases/construtor.js";
import { FASES } from "../../src/fases/index.js";
import { TEMA_PADRAO, skinPorId } from "../../src/skins/catalogo.js";

const WASM = new URL("../../../../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm", import.meta.url);
const ESTRELAS = skinPorId("estrelas").visual;

function contextoGravado() {
  const registro = { fill: [], stroke: [], alfa: [], salvos: 0 };
  const ctx = {
    set fillStyle(v) {
      registro.fill.push(v);
    },
    set strokeStyle(v) {
      registro.stroke.push(v);
    },
    set globalAlpha(v) {
      registro.alfa.push(v);
    },
    set lineWidth(v) {},
    save: () => registro.salvos++,
  };
  for (const f of [
    "fillRect",
    "beginPath",
    "moveTo",
    "lineTo",
    "stroke",
    "fill",
    "arc",
    "ellipse",
    "closePath",
    "bezierCurveTo",
    "restore",
  ])
    ctx[f] ??= () => {};
  return { ctx, registro };
}

function desenhar(funcao, ...args) {
  const { ctx, registro } = contextoGravado();
  funcao(ctx, ...args);
  return registro;
}

const unicos = (lista) => [...new Set(lista)];

describe("papel sem tema", () => {
  it("o pautado usa as cores de hoje e não tem marca-d'água", () => {
    for (const r of [desenhar(desenharPautado, 1024), desenhar(desenharPautado, 1024, TEMA_PADRAO.visual)]) {
      expect(unicos(r.fill)).toEqual(["#fbf7ea", "#000"]);
      expect(r.stroke).toEqual(["#9cc3e6"]);
      expect(r.salvos).toBe(0);
    }
  });

  it("o quadriculado e o liso usam as cores de hoje", () => {
    const q = desenhar(desenharQuadriculado, 1024);
    expect(unicos(q.fill)).toEqual(["#f3ecd8", "#000"]);
    expect(q.stroke).toEqual(["#c9c0a8"]);
    const l = desenhar(desenharLiso, 1024);
    expect(unicos(l.fill)).toEqual(["#fdfbf4", "#000"]);
    expect(l.salvos).toBe(0);
  });

  it("o rasgo tem a mesa e o veio de madeira de hoje", () => {
    const r = desenhar(desenharRasgo, 512, 900);
    expect(r.fill).toEqual(["#ffffff", "#4a3a2c"]);
    expect(r.stroke).toEqual(["rgba(0,0,0,0.18)"]);
  });
});

describe("papel com o Caderno das Estrelas", () => {
  it("troca fundo e pauta e desenha a marca-d'água fraca", () => {
    const r = desenhar(desenharPautado, 1024, ESTRELAS);
    expect(r.fill).toContain(ESTRELAS.papel);
    expect(r.fill).toContain(ESTRELAS.margem);
    expect(r.stroke).toEqual([ESTRELAS.pauta]);
    expect(r.salvos).toBe(1);
    expect(r.alfa.filter((a) => a !== 1).every((a) => a <= 0.08)).toBe(true);
    for (const funcao of [desenharQuadriculado, desenharLiso]) expect(desenhar(funcao, 1024, ESTRELAS).salvos).toBe(1);
  });

  it("o rasgo tem a mesa do tema e pontos de estrela no lugar do veio", () => {
    const r = desenhar(desenharRasgo, 512, 900, ESTRELAS);
    expect(r.fill.slice(0, 2)).toEqual(["#ffffff", ESTRELAS.mesa.rasgo]);
    expect(r.fill.length).toBeGreaterThan(2);
    expect(r.stroke).toEqual([]);
  });
});

describe("fases com tema", () => {
  let havok;
  let engine;
  const nada = () =>
    new Proxy(function () {}, {
      get: (alvo, chave) => (chave === "measureText" ? () => ({ width: 10 }) : nada()),
      apply: () => nada(),
      set: () => true,
    });

  beforeAll(async () => {
    globalThis.OffscreenCanvas = class {
      constructor(largura, altura) {
        this.width = largura;
        this.height = altura;
      }
      getContext() {
        return nada();
      }
    };
    vi.spyOn(Math, "random").mockReturnValue(0.5);
    havok = await HavokPhysics({ wasmBinary: readFileSync(WASM) });
    engine = new NullEngine();
  });

  afterAll(() => {
    delete globalThis.OffscreenCanvas;
    vi.restoreAllMocks();
  });

  function montar(def, tema) {
    const scene = new Scene(engine);
    scene.enablePhysics(new Vector3(0, -9.8, 0), new HavokPlugin(false, havok));
    const ctx = { scene, sombras: { addShadowCaster() {} }, brilho: nada(), efeitos: nada(), audio: nada(), plataformas: new Map() };
    if (tema) ctx.tema = tema;
    construirFase(def, ctx);
    const malhas = scene.meshes.map((m) => {
      m.computeWorldMatrix(true);
      const caixa = m.getBoundingInfo().boundingBox;
      return [m.name, ...caixa.minimumWorld.asArray(), ...caixa.maximumWorld.asArray()].map((v) =>
        typeof v === "number" ? +v.toFixed(5) : v
      );
    });
    const margem = scene.getMaterialByName("matMargem")?.diffuseColor.toHexString() ?? null;
    const resultado = { malhas, texturas: scene.textures.length, corpos: scene.getPhysicsEngine().getBodies().length, margem };
    scene.dispose();
    return resultado;
  }

  it("as 13 fases têm a mesma geometria com e sem tema", () => {
    expect(FASES).toHaveLength(13);
    for (const def of FASES) {
      const sem = montar(def);
      const comPadrao = montar(def, TEMA_PADRAO.visual);
      const comEstrelas = montar(def, ESTRELAS);
      expect(comPadrao).toEqual(sem);
      expect(comEstrelas.malhas).toEqual(sem.malhas);
      expect(comEstrelas.texturas).toBe(sem.texturas);
      expect(comEstrelas.corpos).toBe(sem.corpos);
      if (sem.margem) {
        expect(sem.margem).toBe(TEMA_PADRAO.visual.margem.toUpperCase());
        expect(comEstrelas.margem).toBe(ESTRELAS.margem.toUpperCase());
      }
    }
  });
});
