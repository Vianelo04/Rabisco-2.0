import { MeshBuilder } from "@babylonjs/core";
import { materialDeCanvas } from "../../cena/papel.js";

function giz(c, cor, largura = 10, alfa = 0.8) {
  c.strokeStyle = cor;
  c.fillStyle = cor;
  c.lineWidth = largura;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.globalAlpha = alfa;
}

function hachura(c, x0, y0, x1, y1, cor) {
  c.save();
  giz(c, cor, 6, 0.4);
  c.beginPath();
  for (let x = x0; x < x1; x += 14) {
    c.moveTo(x, y1);
    c.lineTo(x + 10, y0);
  }
  c.stroke();
  c.restore();
}

function notaMusical(c, x, y, r, cor, haste = 3.2, bandeira = true) {
  giz(c, cor, 8);
  c.beginPath();
  c.ellipse(x, y, r * 1.25, r, -0.4, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(x + r * 1.1, y - r * 0.3);
  c.lineTo(x + r * 1.1, y - r * haste);
  if (bandeira) c.quadraticCurveTo(x + r * 2.4, y - r * (haste - 1.2), x + r * 1.9, y - r * (haste - 2.2));
  c.stroke();
}

const DESENHOS = {
  apito(c, l, a) {
    hachura(c, l * 0.2, a * 0.42, l * 0.72, a * 0.78, "#9aa3ad");
    giz(c, "#4a5560");
    c.beginPath();
    c.arc(l * 0.42, a * 0.6, l * 0.19, Math.PI * 0.35, Math.PI * 2.05);
    c.lineTo(l * 0.86, a * 0.44);
    c.lineTo(l * 0.86, a * 0.6);
    c.lineTo(l * 0.6, a * 0.62);
    c.stroke();
    giz(c, "#d64545", 7);
    c.beginPath();
    c.moveTo(l * 0.3, a * 0.44);
    c.quadraticCurveTo(l * 0.15, a * 0.1, l * 0.5, a * 0.12);
    c.stroke();
  },
  trofeu(c, l, a) {
    hachura(c, l * 0.3, a * 0.15, l * 0.7, a * 0.55, "#f5c518");
    giz(c, "#d49a00");
    c.beginPath();
    c.moveTo(l * 0.28, a * 0.15);
    c.lineTo(l * 0.72, a * 0.15);
    c.quadraticCurveTo(l * 0.72, a * 0.58, l / 2, a * 0.6);
    c.quadraticCurveTo(l * 0.28, a * 0.58, l * 0.28, a * 0.15);
    c.moveTo(l * 0.28, a * 0.22);
    c.quadraticCurveTo(l * 0.1, a * 0.25, l * 0.27, a * 0.42);
    c.moveTo(l * 0.72, a * 0.22);
    c.quadraticCurveTo(l * 0.9, a * 0.25, l * 0.73, a * 0.42);
    c.moveTo(l / 2, a * 0.6);
    c.lineTo(l / 2, a * 0.76);
    c.moveTo(l * 0.34, a * 0.86);
    c.lineTo(l * 0.66, a * 0.86);
    c.lineTo(l * 0.6, a * 0.76);
    c.lineTo(l * 0.4, a * 0.76);
    c.closePath();
    c.stroke();
  },
  bola(c, l, a) {
    hachura(c, l * 0.25, a * 0.25, l * 0.75, a * 0.75, "#e8742a");
    giz(c, "#a8501a");
    c.beginPath();
    c.arc(l / 2, a / 2, l * 0.27, 0, Math.PI * 2);
    c.moveTo(l * 0.23, a / 2);
    c.lineTo(l * 0.77, a / 2);
    c.moveTo(l / 2, a * 0.23);
    c.lineTo(l / 2, a * 0.77);
    c.moveTo(l * 0.33, a * 0.29);
    c.quadraticCurveTo(l * 0.45, a / 2, l * 0.33, a * 0.71);
    c.moveTo(l * 0.67, a * 0.29);
    c.quadraticCurveTo(l * 0.55, a / 2, l * 0.67, a * 0.71);
    c.stroke();
  },
  colcheia(c, l, a) {
    notaMusical(c, l * 0.38, a * 0.72, l * 0.1, "#7b4bb7");
  },
  semicolcheias(c, l, a) {
    giz(c, "#7b4bb7", 8);
    notaMusical(c, l * 0.25, a * 0.75, l * 0.08, "#7b4bb7", 4.5, false);
    notaMusical(c, l * 0.62, a * 0.68, l * 0.08, "#7b4bb7", 4.5, false);
    giz(c, "#7b4bb7", 12);
    c.beginPath();
    c.moveTo(l * 0.33, a * 0.39);
    c.lineTo(l * 0.7, a * 0.32);
    c.moveTo(l * 0.33, a * 0.47);
    c.lineTo(l * 0.7, a * 0.4);
    c.stroke();
  },
  claveDeSol(c, l, a) {
    giz(c, "#5b3a8c", 9, 0.6);
    c.beginPath();
    c.moveTo(l * 0.55, a * 0.95);
    c.quadraticCurveTo(l * 0.4, a * 0.98, l * 0.42, a * 0.88);
    c.lineTo(l * 0.56, a * 0.1);
    c.quadraticCurveTo(l * 0.7, a * 0.02, l * 0.64, a * 0.22);
    c.quadraticCurveTo(l * 0.2, a * 0.45, l * 0.3, a * 0.66);
    c.quadraticCurveTo(l * 0.5, a * 0.82, l * 0.66, a * 0.66);
    c.quadraticCurveTo(l * 0.7, a * 0.5, l * 0.5, a * 0.52);
    c.quadraticCurveTo(l * 0.4, a * 0.58, l * 0.48, a * 0.64);
    c.stroke();
  },
  paleta(c, l, a) {
    hachura(c, l * 0.15, a * 0.25, l * 0.85, a * 0.75, "#c98b4d");
    giz(c, "#8a5a2c");
    c.beginPath();
    c.ellipse(l / 2, a / 2, l * 0.36, a * 0.26, -0.2, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.arc(l * 0.62, a * 0.6, l * 0.06, 0, Math.PI * 2);
    c.stroke();
    ["#d64545", "#f5c518", "#3a7bd5", "#2e9e4f", "#e056a0"].forEach((cor, i) => {
      giz(c, cor, 1, 0.85);
      c.beginPath();
      c.arc(l * (0.3 + i * 0.1), a * (0.38 + (i % 2) * 0.08), l * 0.045, 0, Math.PI * 2);
      c.fill();
    });
  },
  respingo(c, l, a, cor = "#e056a0") {
    giz(c, cor, 1, 0.6);
    c.beginPath();
    for (let i = 0; i <= 18; i++) {
      const g = (i / 18) * Math.PI * 2;
      const r = l * (i % 2 ? 0.16 : 0.27) * (0.85 + ((i * 37) % 10) / 30);
      const x = l / 2 + Math.cos(g) * r;
      const y = a / 2 + Math.sin(g) * r;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    }
    c.fill();
    for (const [dx, dy, r] of [
      [0.38, -0.2, 0.04],
      [-0.36, 0.28, 0.035],
      [0.3, 0.34, 0.025],
    ]) {
      c.beginPath();
      c.arc(l / 2 + dx * l, a / 2 + dy * a, r * l, 0, Math.PI * 2);
      c.fill();
    }
  },
  pincel(c, l, a) {
    giz(c, "#a8774a", 14);
    c.beginPath();
    c.moveTo(l * 0.12, a * 0.88);
    c.lineTo(l * 0.6, a * 0.4);
    c.stroke();
    giz(c, "#9aa3ad", 18);
    c.beginPath();
    c.moveTo(l * 0.6, a * 0.4);
    c.lineTo(l * 0.68, a * 0.32);
    c.stroke();
    giz(c, "#3a7bd5", 1);
    c.beginPath();
    c.moveTo(l * 0.64, a * 0.3);
    c.quadraticCurveTo(l * 0.9, a * 0.04, l * 0.88, a * 0.12);
    c.quadraticCurveTo(l * 0.86, a * 0.3, l * 0.72, a * 0.38);
    c.closePath();
    c.fill();
  },
  arcoIris(c, l, a) {
    ["#d64545", "#f0a500", "#f5c518", "#2e9e4f", "#3a7bd5", "#7b4bb7"].forEach((cor, i) => {
      giz(c, cor, 11, 0.6);
      c.beginPath();
      c.arc(l / 2, a * 0.85, l * (0.42 - i * 0.05), Math.PI, Math.PI * 2);
      c.stroke();
    });
  },
};

export function desenharDoodleDoRecreio(tipo, cor) {
  const desenhar = DESENHOS[tipo];
  return (c, l, a) => desenhar?.(c, l, a, cor);
}

export function criarDoodles(scene, ctx, lista) {
  return lista.map((d) => {
    const plano = MeshBuilder.CreatePlane("doodleRecreio", { width: d.tam * (d.largura ?? 1), height: d.tam }, scene);
    plano.position.set(d.x, d.y, d.z ?? 1.22);
    plano.rotation.z = d.giro ?? 0;
    plano.material = materialDeCanvas(
      scene,
      "matDoodleRecreio",
      Math.round(256 * (d.largura ?? 1)),
      256,
      desenharDoodleDoRecreio(d.tipo, d.cor)
    );
    if (ctx.raiz) plano.parent = ctx.raiz;
    return plano;
  });
}
