import { MeshBuilder, Mesh, StandardMaterial, Color3 } from "@babylonjs/core";

export const DURACAO_DA_DERROTA = 0.5;

const GRAFITE = new Color3(0.14, 0.14, 0.14);

const MOLDES = {
  osso: {
    cor: "#f3ead2",
    montar(scene) {
      const haste = MeshBuilder.CreateCapsule("ossoHaste", { radius: 0.1, height: 0.86, tessellation: 10, subdivisions: 2 }, scene);
      haste.rotation.z = Math.PI / 2;
      const pontas = [];
      for (const lado of [-1, 1])
        for (const alto of [-1, 1]) {
          const ponta = MeshBuilder.CreateSphere("ossoPonta", { diameter: 0.26, segments: 8 }, scene);
          ponta.position.set(lado * 0.4, alto * 0.1, 0);
          pontas.push(ponta);
        }
      return Mesh.MergeMeshes([haste, ...pontas], true, true);
    },
  },
};

export const POSES_DE_DERROTA = Object.keys(MOLDES);

export function poseDaDerrota(t) {
  const k = Math.min(1, Math.max(0, t / DURACAO_DA_DERROTA));
  const entrada = Math.min(1, k * 5);
  const quique = Math.abs(Math.sin(k * Math.PI * 3)) * (1 - k);
  return {
    escalaX: entrada * (1 + quique * 0.3),
    escalaY: entrada * (1 - quique * 0.25),
    giro: Math.sin(k * Math.PI * 2) * 0.5 * (1 - k),
  };
}

export function criarDerrota(scene, posicao, tipo) {
  const molde = MOLDES[tipo];
  const malha = molde.montar(scene);
  malha.name = "derrota-" + tipo;
  malha.position.set(posicao.x, posicao.y, -1);
  const material = new StandardMaterial("matDerrota", scene);
  material.diffuseColor = Color3.FromHexString(molde.cor);
  material.emissiveColor = Color3.FromHexString(molde.cor).scale(0.45);
  material.specularColor = Color3.Black();
  malha.material = material;
  malha.renderOutline = true;
  malha.outlineColor = GRAFITE;
  malha.outlineWidth = 0.03;
  let t = 0;
  const posar = () => {
    const pose = poseDaDerrota(t);
    malha.scaling.set(pose.escalaX, pose.escalaY, 1);
    malha.rotation.z = pose.giro;
  };
  posar();
  return {
    malha,
    get terminou() {
      return t >= DURACAO_DA_DERROTA;
    },
    avancar(dt) {
      if (t >= DURACAO_DA_DERROTA) return;
      t += dt;
      if (t < DURACAO_DA_DERROTA) return posar();
      material.dispose();
      malha.dispose();
    },
  };
}
