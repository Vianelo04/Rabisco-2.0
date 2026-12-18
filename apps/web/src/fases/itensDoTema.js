import { MeshBuilder, Mesh, Vector3, TransformNode, Color3 } from "@babylonjs/core";
import { materialTinta, CORES } from "../cena/papel.js";

const GRAFITE = Color3.FromHexString(CORES.grafite);

function contornar(malha, largura = 0.03) {
  malha.renderOutline = true;
  malha.outlineColor = GRAFITE;
  malha.outlineWidth = largura;
  return malha;
}

export function frascoColetavel(no, x, y) {
  return {
    posicao: new Vector3(x, y, 0),
    no,
    quantidade: 0,
    coletado: false,
    garantido: false,
    resetar() {
      this.coletado = false;
      this.garantido = false;
      no.setEnabled(this.quantidade > 0);
    },
  };
}

export const TAMPA_ABERTA = { giro: 0.15, subida: 0.3 };

export function criarOvos(lista, { scene, raiz, sombras }) {
  const matCasca = materialTinta(scene, "matCasca", "#e3d3ae", 0.45);
  const matCascaAtiva = materialTinta(scene, "matClipeAtivo", "#e8b931", 0.55);
  matCascaAtiva.specularColor = new Color3(1, 1, 0.8);
  const matPinta = materialTinta(scene, "matPinta", "#6aa84f", 0.35);

  return lista.map(([x, topo]) => {
    const no = new TransformNode("ovo", scene);
    no.position.set(x, topo + 0.41, -0.2);
    no.parent = raiz;
    const base = MeshBuilder.CreateSphere("ovoBase", { diameter: 0.9, segments: 14, slice: 0.5, sideOrientation: Mesh.DOUBLESIDE }, scene);
    base.rotation.x = Math.PI;
    base.scaling.y = 0.9;
    const dobradica = new TransformNode("ovoDobradica", scene);
    dobradica.position.x = -0.45;
    dobradica.parent = no;
    const tampa = MeshBuilder.CreateSphere(
      "ovoTampa",
      { diameter: 0.9, segments: 14, slice: 0.5, sideOrientation: Mesh.DOUBLESIDE },
      scene
    );
    tampa.position.x = 0.45;
    tampa.scaling.y = 1.3;
    tampa.parent = dobradica;
    base.parent = no;
    for (const casca of [base, tampa]) {
      casca.material = matCasca;
      contornar(casca);
      sombras.addShadowCaster(casca);
    }
    for (const [px, py, d] of [
      [0.32, 0.26, 0.17],
      [0.6, 0.12, 0.13],
    ]) {
      const pinta = MeshBuilder.CreateSphere("ovoPinta", { diameter: d, segments: 8 }, scene);
      pinta.position.set(px, py, -0.4);
      pinta.scaling.z = 0.35;
      pinta.material = matPinta;
      pinta.parent = dobradica;
    }
    return {
      posicao: new Vector3(x, topo + 1.2, 0),
      malha: no,
      tampa: dobradica,
      ativo: false,
      ativar() {
        this.ativo = true;
        base.material = matCascaAtiva;
        tampa.material = matCascaAtiva;
        dobradica.rotation.z = TAMPA_ABERTA.giro;
        dobradica.position.y = TAMPA_ABERTA.subida;
      },
      resetar() {
        this.ativo = false;
        base.material = matCasca;
        tampa.material = matCasca;
        dobradica.rotation.z = 0;
        dobradica.position.y = 0;
        no.rotation.y = 0;
      },
    };
  });
}

export function criarFolhas(lista, { scene, raiz, sombras, brilho }) {
  const matFolha = materialTinta(scene, "matFolhaDeTinta", "#6aa84f", 0.35);
  const matTintaFrasco = materialTinta(scene, "matTintaFrasco", "#2d5fd8", 0.8);

  return lista.map(([x, y]) => {
    const no = new TransformNode("frasco", scene);
    no.position.set(x, y, 0);
    no.parent = raiz;
    const folha = MeshBuilder.CreateSphere("folhaDeTinta", { diameter: 1, segments: 12 }, scene);
    folha.scaling.set(0.46, 0.82, 0.12);
    folha.rotation.z = -0.45;
    folha.material = matFolha;
    contornar(folha);
    folha.parent = no;
    const gota = MeshBuilder.CreateSphere("gota", { diameter: 0.36, segments: 12 }, scene);
    gota.position.set(0, -0.06, 0);
    gota.material = matTintaFrasco;
    gota.parent = no;
    const bico = MeshBuilder.CreateCylinder("bicoDaGota", { diameterTop: 0, diameterBottom: 0.3, height: 0.24, tessellation: 12 }, scene);
    bico.position.set(0, 0.16, 0);
    bico.material = matTintaFrasco;
    bico.parent = no;
    sombras.addShadowCaster(folha);
    brilho.addIncludedOnlyMesh(gota);
    brilho.addIncludedOnlyMesh(bico);
    return frascoColetavel(no, x, y);
  });
}

export function criarNinho([sx, sy], { scene, raiz, brilho }) {
  const saida = new TransformNode("saida", scene);
  saida.position.set(sx, sy + 0.4, 0);
  saida.parent = raiz;
  const matNinho = materialTinta(scene, "matNinho", "#8a6a3d", 0.3);
  const ninho = MeshBuilder.CreateTorus("ninho", { diameter: 1.8, thickness: 0.42, tessellation: 24 }, scene);
  ninho.rotation.x = -0.35;
  ninho.position.y = -0.2;
  ninho.material = matNinho;
  contornar(ninho, 0.05);
  ninho.parent = saida;
  for (const [x, y, giro] of [
    [-0.45, -0.18, 0.5],
    [0.1, -0.26, -0.35],
    [0.5, -0.16, 0.25],
  ]) {
    const graveto = MeshBuilder.CreateCylinder("graveto", { diameter: 0.04, height: 0.7, tessellation: 6 }, scene);
    graveto.position.set(x, y, -0.62);
    graveto.rotation.z = Math.PI / 2 + giro;
    graveto.material = matNinho;
    contornar(graveto);
    graveto.parent = saida;
  }
  const matOvo = materialTinta(scene, "matOrelha", "#fff6c9", 0.6);
  for (const [x, y, z] of [
    [-0.36, 0.12, 0.05],
    [0.02, 0.22, 0.12],
    [0.38, 0.12, 0.05],
  ]) {
    const ovo = MeshBuilder.CreateSphere("ovoDoNinho", { diameter: 0.5, segments: 12 }, scene);
    ovo.position.set(x, y, z);
    ovo.scaling.y = 1.25;
    ovo.material = matOvo;
    contornar(ovo, 0.05);
    ovo.parent = saida;
    brilho.addIncludedOnlyMesh(ovo);
  }
  return saida;
}
