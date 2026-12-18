import { MeshBuilder } from "@babylonjs/core";
import { materialDeCanvas } from "../../cena/papel.js";
import { trocaDoDoodle } from "../../cena/doodlesDoTema.js";

function giz(g, cor, largura = 9, alfa = 0.6) {
  g.strokeStyle = cor;
  g.fillStyle = cor;
  g.lineWidth = largura;
  g.lineCap = "round";
  g.lineJoin = "round";
  g.globalAlpha = alfa;
}

function linha(g, pontos) {
  g.beginPath();
  pontos.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
}

export const DESENHOS_DA_FEIRA = {
  rosaDosVentos(g, l, a, cor) {
    const cx = l / 2;
    const cy = a / 2;
    const r = l * 0.4;
    giz(g, cor, 7);
    g.beginPath();
    g.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
      const comp = i % 2 ? r * 0.55 : r;
      const lado = ang + Math.PI / 2;
      linha(g, [
        [cx + Math.cos(lado) * 12, cy + Math.sin(lado) * 12],
        [cx + Math.cos(ang) * comp, cy + Math.sin(ang) * comp],
        [cx - Math.cos(lado) * 12, cy - Math.sin(lado) * 12],
      ]);
    }
    g.font = "bold 34px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("N", cx, cy - r - 4);
  },
  montanhas(g, l, a, cor) {
    giz(g, cor, 8);
    linha(g, [
      [l * 0.04, a * 0.85],
      [l * 0.3, a * 0.3],
      [l * 0.46, a * 0.6],
      [l * 0.62, a * 0.18],
      [l * 0.96, a * 0.85],
    ]);
    giz(g, "#ffffff", 8, 0.9);
    linha(g, [
      [l * 0.54, a * 0.35],
      [l * 0.58, a * 0.32],
      [l * 0.62, a * 0.38],
      [l * 0.66, a * 0.31],
      [l * 0.7, a * 0.36],
    ]);
    giz(g, cor, 6);
    linha(g, [
      [l * 0.54, a * 0.35],
      [l * 0.62, a * 0.18],
      [l * 0.7, a * 0.36],
    ]);
  },
  globo(g, l, a, cor) {
    const cx = l / 2;
    const cy = a * 0.45;
    const r = l * 0.32;
    giz(g, cor, 7);
    g.beginPath();
    g.arc(cx, cy, r, 0, Math.PI * 2);
    g.stroke();
    for (const k of [0.35, 0.75]) {
      g.beginPath();
      g.ellipse(cx, cy, r * k, r, 0, 0, Math.PI * 2);
      g.stroke();
    }
    for (const k of [-0.5, 0, 0.5]) {
      const meia = r * Math.sqrt(1 - k * k);
      linha(g, [
        [cx - meia, cy + k * r],
        [cx + meia, cy + k * r],
      ]);
    }
    linha(g, [
      [cx, cy + r],
      [cx, a * 0.9],
    ]);
    linha(g, [
      [cx - r * 0.6, a * 0.92],
      [cx + r * 0.6, a * 0.92],
    ]);
  },
  mapa(g, l, a, cor) {
    giz(g, "#a8774a", 7);
    linha(g, [
      [l * 0.1, a * 0.2],
      [l * 0.37, a * 0.12],
      [l * 0.63, a * 0.2],
      [l * 0.9, a * 0.12],
      [l * 0.9, a * 0.8],
      [l * 0.63, a * 0.88],
      [l * 0.37, a * 0.8],
      [l * 0.1, a * 0.88],
      [l * 0.1, a * 0.2],
    ]);
    giz(g, cor, 6);
    g.setLineDash([12, 12]);
    linha(g, [
      [l * 0.2, a * 0.7],
      [l * 0.35, a * 0.45],
      [l * 0.55, a * 0.62],
      [l * 0.72, a * 0.38],
    ]);
    g.setLineDash([]);
    giz(g, "#d64545", 9, 0.75);
    linha(g, [
      [l * 0.7, a * 0.3],
      [l * 0.8, a * 0.42],
    ]);
    linha(g, [
      [l * 0.8, a * 0.3],
      [l * 0.7, a * 0.42],
    ]);
  },
  barco(g, l, a, cor) {
    giz(g, cor, 8);
    linha(g, [
      [l * 0.15, a * 0.65],
      [l * 0.85, a * 0.65],
      [l * 0.72, a * 0.82],
      [l * 0.28, a * 0.82],
      [l * 0.15, a * 0.65],
    ]);
    linha(g, [
      [l * 0.5, a * 0.65],
      [l * 0.5, a * 0.12],
    ]);
    giz(g, "#e06666", 8);
    linha(g, [
      [l * 0.53, a * 0.15],
      [l * 0.8, a * 0.55],
      [l * 0.53, a * 0.55],
    ]);
  },
  catavento(g, l, a) {
    const cx = l / 2;
    const cy = a * 0.38;
    giz(g, "#6b4226", 9);
    linha(g, [
      [cx, cy],
      [cx, a * 0.95],
    ]);
    const cores = ["#e06666", "#3a7bd5", "#f5c518", "#5aa469"];
    for (let i = 0; i < 4; i++) {
      const ang = (i / 4) * Math.PI * 2;
      giz(g, cores[i], 8, 0.7);
      linha(g, [
        [cx, cy],
        [cx + Math.cos(ang) * l * 0.3, cy + Math.sin(ang) * l * 0.3],
        [cx + Math.cos(ang + 0.6) * l * 0.16, cy + Math.sin(ang + 0.6) * l * 0.16],
        [cx, cy],
      ]);
    }
  },
  roldana(g, l, a, cor) {
    const cx = l / 2;
    const cy = a * 0.3;
    giz(g, cor, 7);
    linha(g, [
      [l * 0.2, a * 0.06],
      [l * 0.8, a * 0.06],
    ]);
    linha(g, [
      [cx, a * 0.06],
      [cx, cy],
    ]);
    g.beginPath();
    g.arc(cx, cy, l * 0.17, 0, Math.PI * 2);
    g.stroke();
    linha(g, [
      [cx - l * 0.17, cy],
      [cx - l * 0.17, a * 0.7],
    ]);
    linha(g, [
      [cx + l * 0.17, cy],
      [cx + l * 0.17, a * 0.85],
    ]);
    g.strokeRect(cx - l * 0.27, a * 0.7, l * 0.2, a * 0.18);
    g.font = "bold 30px sans-serif";
    g.textAlign = "center";
    g.fillText("F", cx + l * 0.17, a * 0.95);
  },
  balao(g, l, a, cor) {
    const cx = l / 2;
    giz(g, "#e06666", 8, 0.65);
    g.beginPath();
    g.ellipse(cx, a * 0.34, l * 0.24, a * 0.28, 0, 0, Math.PI * 2);
    g.stroke();
    giz(g, cor, 6);
    linha(g, [
      [cx, a * 0.62],
      [cx - 10, a * 0.75],
      [cx + 8, a * 0.85],
      [cx - 4, a * 0.96],
    ]);
  },
  pendulo(g, l, a, cor) {
    giz(g, cor, 7);
    linha(g, [
      [l * 0.2, a * 0.08],
      [l * 0.8, a * 0.08],
    ]);
    linha(g, [
      [l * 0.5, a * 0.08],
      [l * 0.68, a * 0.72],
    ]);
    g.beginPath();
    g.arc(l * 0.7, a * 0.8, l * 0.09, 0, Math.PI * 2);
    g.fill();
    g.setLineDash([8, 10]);
    g.beginPath();
    g.arc(l * 0.5, a * 0.08, a * 0.72, Math.PI * 0.3, Math.PI * 0.7);
    g.stroke();
    g.setLineDash([]);
  },
  maca(g, l, a, cor) {
    giz(g, "#d64545", 9, 0.7);
    g.beginPath();
    g.arc(l * 0.42, a * 0.58, l * 0.2, 0, Math.PI * 2);
    g.arc(l * 0.58, a * 0.58, l * 0.2, 0, Math.PI * 2);
    g.stroke();
    giz(g, "#6b4226", 8);
    linha(g, [
      [l * 0.5, a * 0.42],
      [l * 0.52, a * 0.26],
    ]);
    giz(g, "#2e7d32", 7);
    g.beginPath();
    g.ellipse(l * 0.62, a * 0.28, l * 0.1, a * 0.05, -0.5, 0, Math.PI * 2);
    g.stroke();
    giz(g, cor, 6);
    linha(g, [
      [l * 0.5, a * 0.82],
      [l * 0.5, a * 0.98],
    ]);
  },
  erlenmeyer(g, l, a, cor) {
    giz(g, cor, 8);
    linha(g, [
      [l * 0.42, a * 0.1],
      [l * 0.42, a * 0.38],
      [l * 0.18, a * 0.88],
      [l * 0.82, a * 0.88],
      [l * 0.58, a * 0.38],
      [l * 0.58, a * 0.1],
    ]);
    giz(g, "#8e44ad", 7, 0.5);
    linha(g, [
      [l * 0.29, a * 0.66],
      [l * 0.71, a * 0.66],
    ]);
    for (const [x, y, r] of [
      [0.48, 0.55, 0.03],
      [0.55, 0.45, 0.022],
      [0.5, 0.28, 0.035],
    ]) {
      g.beginPath();
      g.arc(l * x, a * y, l * r, 0, Math.PI * 2);
      g.stroke();
    }
  },
  molecula(g, l, a, cor) {
    const atomos = [
      [0.5, 0.5, 0.13, "#d64545"],
      [0.25, 0.7, 0.09, cor],
      [0.75, 0.7, 0.09, cor],
    ];
    giz(g, cor, 7);
    linha(g, [
      [l * 0.25, a * 0.7],
      [l * 0.5, a * 0.5],
      [l * 0.75, a * 0.7],
    ]);
    for (const [x, y, r, c] of atomos) {
      giz(g, c, 8, 0.65);
      g.beginPath();
      g.arc(l * x, a * y, l * r, 0, Math.PI * 2);
      g.stroke();
    }
  },
  elemento(g, l, a, cor) {
    giz(g, cor, 7);
    g.strokeRect(l * 0.18, a * 0.15, l * 0.64, a * 0.7);
    g.font = "bold 92px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText("O", l / 2, a * 0.52);
    g.font = "bold 32px sans-serif";
    g.textAlign = "left";
    g.fillText("8", l * 0.24, a * 0.25);
  },
  bunsen(g, l, a, cor) {
    giz(g, cor, 8);
    linha(g, [
      [l * 0.44, a * 0.45],
      [l * 0.44, a * 0.82],
      [l * 0.3, a * 0.9],
      [l * 0.7, a * 0.9],
      [l * 0.56, a * 0.82],
      [l * 0.56, a * 0.45],
    ]);
    giz(g, "#3a7bd5", 8, 0.7);
    linha(g, [
      [l * 0.44, a * 0.42],
      [l * 0.5, a * 0.12],
      [l * 0.56, a * 0.42],
    ]);
    giz(g, "#f0a500", 6, 0.7);
    linha(g, [
      [l * 0.47, a * 0.4],
      [l * 0.5, a * 0.25],
      [l * 0.53, a * 0.4],
    ]);
  },
};

export function criarDoodles(scene, ctx, lista) {
  for (const d of lista) {
    const desenhar = trocaDoDoodle(ctx.tema, d.tipo) ?? DESENHOS_DA_FEIRA[d.tipo];
    if (!desenhar) continue;
    const plano = MeshBuilder.CreatePlane("doodle", { size: d.tam }, scene);
    plano.position.set(d.x, d.y, d.z ?? 1.22);
    plano.material = materialDeCanvas(scene, "matDoodle", 256, 256, (g, l, a) => desenhar(g, l, a, d.cor ?? "#1d3c8f"));
    if (ctx.raiz) plano.parent = ctx.raiz;
  }
}
