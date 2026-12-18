import { MeshBuilder, StandardMaterial, Color3, TransformNode } from "@babylonjs/core";
import { PERSONAGEM_PADRAO } from "../skins/catalogo.js";

const GRAFITE = [0.14, 0.14, 0.14];
const CABECA_DE_HOJE = { cor: PERSONAGEM_PADRAO.visual.cabeca, difusa: [1, 0.99, 0.95], emissiva: [0.45, 0.44, 0.42] };

function coresDaCabeca(hex) {
  if (hex.toLowerCase() === CABECA_DE_HOJE.cor) {
    return { difusa: new Color3(...CABECA_DE_HOJE.difusa), emissiva: new Color3(...CABECA_DE_HOJE.emissiva) };
  }
  const difusa = Color3.FromHexString(hex);
  return { difusa, emissiva: difusa.scale(0.45) };
}

function materialDeCor(scene, nome, hex, emissao) {
  const m = new StandardMaterial(nome, scene);
  m.diffuseColor = Color3.FromHexString(hex);
  m.emissiveColor = Color3.FromHexString(hex).scale(emissao);
  m.specularColor = Color3.Black();
  return m;
}

function malhaDoAcessorio(acessorio, nome, scene) {
  const m = acessorio.medidas;
  if (acessorio.forma === "esfera") return MeshBuilder.CreateSphere(nome, { diameter: m.diametro, segments: 12 }, scene);
  if (acessorio.forma === "caixa") return MeshBuilder.CreateBox(nome, { width: m.largura, height: m.altura, depth: m.profundidade }, scene);
  if (acessorio.forma === "cilindro")
    return MeshBuilder.CreateCylinder(nome, { diameter: m.diametro, height: m.altura, tessellation: 12 }, scene);
  if (acessorio.forma === "cone")
    return MeshBuilder.CreateCylinder(nome, { diameterTop: 0, diameterBottom: m.diametro, height: m.altura, tessellation: 12 }, scene);
  if (acessorio.forma === "capsula")
    return MeshBuilder.CreateCapsule(nome, { radius: m.diametro / 2, height: m.altura, tessellation: 12, subdivisions: 2 }, scene);
  return MeshBuilder.CreateTorus(nome, { diameter: m.diametro, thickness: m.espessura, tessellation: 24 }, scene);
}

export function montarBoneco(scene, pai, sombras, aparencia = PERSONAGEM_PADRAO.visual) {
  const s = scene;
  const tinta = new StandardMaterial("matPalito", s);
  tinta.diffuseColor = new Color3(...GRAFITE);
  tinta.emissiveColor = new Color3(0.08, 0.08, 0.08);
  tinta.specularColor = Color3.Black();
  const papel = new StandardMaterial("matCabeca", s);
  const cabecaCores = coresDaCabeca(aparencia.cabeca);
  papel.diffuseColor = cabecaCores.difusa;
  papel.emissiveColor = cabecaCores.emissiva;
  papel.specularColor = Color3.Black();
  const vermelho = materialDeCor(s, "matCachecol", aparencia.cachecol, 0.4);

  const raiz = new TransformNode("visual", s);
  raiz.parent = pai;

  const cabeca = MeshBuilder.CreateSphere("cabeca", { diameter: 0.62, segments: 16 }, s);
  cabeca.position.y = 0.42;
  cabeca.material = papel;
  cabeca.renderOutline = true;
  cabeca.outlineColor = new Color3(...GRAFITE);
  cabeca.outlineWidth = 0.045;
  cabeca.parent = raiz;

  const olhos = [];
  for (const [x, z] of [
    [0.09, -0.27],
    [0.22, -0.2],
  ]) {
    const olho = MeshBuilder.CreateSphere("olho", { diameter: 0.09, segments: 6 }, s);
    olho.position.set(x, 0.47, z);
    olho.material = tinta;
    olho.parent = raiz;
    olhos.push(olho);
  }

  const cachecol = MeshBuilder.CreateTorus("cachecol", { diameter: 0.26, thickness: 0.09, tessellation: 16 }, s);
  cachecol.position.y = 0.12;
  cachecol.material = vermelho;
  cachecol.parent = raiz;
  const pontaCachecol = MeshBuilder.CreateBox("pontaCachecol", { width: 0.28, height: 0.08, depth: 0.05 }, s);
  pontaCachecol.position.set(-0.22, 0.08, 0);
  pontaCachecol.rotation.z = -0.4;
  pontaCachecol.material = vermelho;
  pontaCachecol.parent = raiz;

  const tronco = MeshBuilder.CreateCylinder("tronco", { height: 0.55, diameter: 0.075 }, s);
  tronco.position.y = -0.1;
  tronco.material = tinta;
  tronco.parent = raiz;

  const membro = (nome, y, comprimento) => {
    const pivo = new TransformNode(nome, s);
    pivo.position.y = y;
    pivo.parent = raiz;
    const m = MeshBuilder.CreateCylinder(nome + "Malha", { height: comprimento, diameter: 0.07 }, s);
    m.position.y = -comprimento / 2;
    m.material = tinta;
    m.parent = pivo;
    sombras.addShadowCaster(m);
    return pivo;
  };
  const pernas = [membro("pernaA", -0.37, 0.45), membro("pernaB", -0.37, 0.45)];
  const bracos = [membro("bracoA", 0.08, 0.4), membro("bracoB", 0.08, 0.4)];

  [cabeca, tronco, cachecol].forEach((m) => sombras.addShadowCaster(m));

  const acessorios = aparencia.acessorios.map((acessorio, i) => {
    const malha = malhaDoAcessorio(acessorio, "acessorio" + i, s);
    malha.position.set(...acessorio.posicao);
    if (acessorio.rotacao) malha.rotation.set(...acessorio.rotacao);
    malha.material = materialDeCor(s, "matAcessorio" + i, acessorio.cor, 0.4);
    malha.renderOutline = true;
    malha.outlineColor = new Color3(...GRAFITE);
    malha.outlineWidth = 0.03;
    malha.parent = raiz;
    return malha;
  });

  return { raiz, cabeca, olhos, cachecol, pontaCachecol, pernas, bracos, acessorios, materiais: { tinta, papel, cachecol: vermelho } };
}
