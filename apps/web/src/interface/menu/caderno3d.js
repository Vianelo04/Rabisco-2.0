import { Color3, MeshBuilder, StandardMaterial, DynamicTexture, TransformNode } from "@babylonjs/core";
import { CORES, FONTE, texturaPautada } from "../../cena/papel.js";

function capaDoCaderno(scene) {
  const tex = new DynamicTexture("capa", { width: 768, height: 1024 }, scene, true);
  const c = tex.getContext();
  c.fillStyle = "#2f5bb7";
  c.fillRect(0, 0, 768, 1024);
  for (let i = 0; i < 9000; i++) {
    c.fillStyle = `rgba(0,0,0,${Math.random() * 0.12})`;
    c.fillRect(Math.random() * 768, Math.random() * 1024, 2, 2);
  }
  c.fillStyle = "#fdfbf4";
  c.fillRect(150, 330, 470, 300);
  c.strokeStyle = "#1d3c8f";
  c.lineWidth = 6;
  c.strokeRect(150, 330, 470, 300);
  c.fillStyle = CORES.tinta;
  c.font = `140px ${FONTE}`;
  c.textAlign = "center";
  c.fillText("Rabisco", 385, 470);
  c.font = `46px ${FONTE}`;
  c.fillStyle = CORES.grafite;
  c.fillText("caderno de: ________", 385, 560);
  c.strokeStyle = "#fdfbf4";
  c.lineWidth = 8;
  c.lineCap = "round";
  c.beginPath();
  c.arc(600, 850, 50, 0, Math.PI * 2);
  c.moveTo(600, 900);
  c.lineTo(600, 980);
  c.stroke();
  tex.update();
  return tex;
}

export function montarCaderno(scene, sombras) {
  const raiz = new TransformNode("caderno", scene);
  const matCapa = new StandardMaterial("matCapa", scene);
  matCapa.diffuseTexture = capaDoCaderno(scene);
  matCapa.specularColor = new Color3(0.1, 0.1, 0.1);
  const matMiolo = new StandardMaterial("matMiolo", scene);
  matMiolo.diffuseTexture = texturaPautada(scene);
  matMiolo.specularColor = Color3.Black();

  const capa = MeshBuilder.CreatePlane("capaFrente", { width: 6, height: 8 }, scene);
  capa.position.z = -0.36;
  capa.material = matCapa;
  capa.parent = raiz;
  const miolo = MeshBuilder.CreateBox("miolo", { width: 6, height: 8, depth: 0.7 }, scene);
  miolo.material = matMiolo;
  miolo.parent = raiz;
  sombras.addShadowCaster(miolo);

  const matEspiral = new StandardMaterial("matEspiral", scene);
  matEspiral.diffuseColor = new Color3(0.75, 0.77, 0.8);
  matEspiral.specularColor = Color3.White();
  for (let i = 0; i < 16; i++) {
    const anel = MeshBuilder.CreateTorus("anel", { diameter: 0.9, thickness: 0.07, tessellation: 20 }, scene);
    anel.rotation.y = Math.PI / 2;
    anel.position.set(-3, -3.6 + i * 0.48, 0);
    anel.material = matEspiral;
    anel.parent = raiz;
  }
  return raiz;
}
