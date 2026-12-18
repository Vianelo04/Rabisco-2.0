import { readFileSync } from "node:fs";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import { NullEngine, Scene, Vector3, HavokPlugin, Color4 } from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
import { Jogador } from "../../src/jogo/jogador.js";
import { Borracha } from "../../src/jogo/borracha.js";
import { CAPSULA_JOGADOR } from "../../src/objetos/colisao.js";
import { SKINS, skinPorId } from "../../src/skins/catalogo.js";

const WASM = new URL("../../../../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm", import.meta.url);

let havok;
let engine;
let cenas = [];

beforeAll(async () => {
  havok = await HavokPhysics({ wasmBinary: readFileSync(WASM) });
  engine = new NullEngine();
});

afterEach(() => {
  cenas.forEach((c) => c.dispose());
  cenas = [];
});

function novaCena() {
  const scene = new Scene(engine);
  scene.enablePhysics(new Vector3(0, -9.8, 0), new HavokPlugin(false, havok));
  cenas.push(scene);
  return scene;
}

function sombrasFalsas() {
  const nomes = [];
  return { addShadowCaster: (m) => nomes.push(m.name), nomes };
}

function montarJogador(aparencia) {
  const scene = novaCena();
  const sombras = sombrasFalsas();
  const jogador = aparencia ? new Jogador(scene, {}, sombras, {}, {}, aparencia) : new Jogador(scene, {}, sombras, {}, {});
  return { scene, sombras, jogador };
}

function montarBorracha(aparencia) {
  const scene = novaCena();
  const sombras = sombrasFalsas();
  const borracha = aparencia ? new Borracha(scene, sombras, null, 4.6, aparencia) : new Borracha(scene, sombras, null);
  return { scene, sombras, borracha };
}

const hex = (scene, nome) => scene.getMaterialByName(nome).diffuseColor.toHexString();
const extensao = (malha) =>
  malha
    .getBoundingInfo()
    .boundingBox.extendSize.asArray()
    .map((v) => +v.toFixed(4));

describe("boneco com skin", () => {
  it("sem skin fica igual ao de hoje", () => {
    const { scene, sombras } = montarJogador();
    expect(hex(scene, "matCachecol")).toBe("#E06666");
    expect(hex(scene, "matCabeca")).toBe("#FFFCF2");
    expect(hex(scene, "matPalito")).toBe("#242424");
    const cabeca = scene.getMaterialByName("matCabeca");
    expect(cabeca.diffuseColor.asArray()).toEqual([1, 0.99, 0.95]);
    expect(cabeca.emissiveColor.asArray()).toEqual([0.45, 0.44, 0.42]);
    expect(sombras.nomes).toEqual(["pernaAMalha", "pernaBMalha", "bracoAMalha", "bracoBMalha", "cabeca", "tronco", "cachecol"]);
    expect(scene.meshes.filter((m) => m.name.startsWith("acessorio"))).toHaveLength(0);
  });

  it("o padrão do catálogo dá o mesmo boneco que sem skin", () => {
    const sem = montarJogador();
    const com = montarJogador(skinPorId("rabisco").visual);
    for (const nome of ["matCachecol", "matCabeca", "matPalito"]) {
      expect(com.scene.getMaterialByName(nome).diffuseColor.asArray()).toEqual(sem.scene.getMaterialByName(nome).diffuseColor.asArray());
      expect(com.scene.getMaterialByName(nome).emissiveColor.asArray()).toEqual(sem.scene.getMaterialByName(nome).emissiveColor.asArray());
    }
    expect(com.scene.meshes.map((m) => m.name)).toEqual(sem.scene.meshes.map((m) => m.name));
  });

  it("o Astronauta muda cores e acessórios sem mudar cápsula nem sombras", () => {
    const padrao = montarJogador();
    const { scene, sombras, jogador } = montarJogador(skinPorId("astronauta").visual);
    expect(hex(scene, "matCabeca")).toBe("#EEF3FF");
    expect(hex(scene, "matCachecol")).toBe("#FF7043");
    expect(hex(scene, "matPalito")).toBe("#242424");
    expect(extensao(jogador.capsula)).toEqual(extensao(padrao.jogador.capsula));
    expect(extensao(jogador.capsula)).toEqual([0.35, 0.8, 0.35]);
    expect(sombras.nomes).toEqual(padrao.sombras.nomes);
    const acessorios = scene.meshes.filter((m) => m.name.startsWith("acessorio"));
    expect(acessorios).toHaveLength(skinPorId("astronauta").visual.acessorios.length);
    expect(acessorios.every((m) => m.parent === jogador.raiz && m.renderOutline)).toBe(true);
    expect(CAPSULA_JOGADOR).toEqual({ raio: 0.3, base: -0.52, topo: 0.42 });
  });

  it("toda cabeça tem contorno grafite e olhos escuros", () => {
    for (const skin of SKINS.filter((s) => s.categoria === "personagem")) {
      const { scene } = montarJogador(skin.visual);
      const cabeca = scene.getMeshByName("cabeca");
      expect(cabeca.renderOutline).toBe(true);
      expect(cabeca.outlineColor.toHexString()).toBe("#242424");
      expect(scene.meshes.filter((m) => m.name === "olho").every((o) => o.material.name === "matPalito")).toBe(true);
    }
  });
});

describe("Borracha com skin", () => {
  it("sem skin fica igual à de hoje", () => {
    const { scene, borracha } = montarBorracha();
    expect(hex(scene, "matBorracha")).toBe("#F4A7B9");
    expect(hex(scene, "matCapa")).toBe("#4F7CC4");
    expect(borracha.farelos.color1).toEqual(new Color4(0.96, 0.62, 0.72, 1));
    expect(borracha.farelos.color2).toEqual(new Color4(0.85, 0.5, 0.6, 1));
    expect(borracha.farelos.colorDead).toEqual(new Color4(0.85, 0.5, 0.6, 0));
  });

  it("a Meteoro troca só as cores", () => {
    const padrao = montarBorracha();
    const meteoro = skinPorId("meteoro").visual;
    const { scene, sombras, borracha } = montarBorracha(meteoro);
    expect(hex(scene, "matBorracha")).toBe(meteoro.corpo.toUpperCase());
    expect(hex(scene, "matCapa")).toBe(meteoro.capa.toUpperCase());
    expect(borracha.farelos.color1.toHexString().slice(0, 7)).toBe(meteoro.farelo[0].toUpperCase());
    expect(borracha.corpoNo.parent).toBe(borracha.raiz);
    expect(sombras.nomes).toEqual(padrao.sombras.nomes);
    for (const nome of ["borrachaCorpo", "borrachaCapa"]) {
      const malha = scene.meshes.find((m) => m.name === nome);
      const original = padrao.scene.meshes.find((m) => m.name === nome);
      expect(extensao(malha)).toEqual(extensao(original));
      expect(malha.parent).toBe(borracha.corpoNo);
    }
    expect(scene.meshes.map((m) => m.name)).toEqual(padrao.scene.meshes.map((m) => m.name));
  });
});
