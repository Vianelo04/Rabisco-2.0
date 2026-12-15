import { MeshBuilder } from "@babylonjs/core";
import { materialDeCanvas, FONTE } from "../../cena/papel.js";

function giz(c, cor, largura = 10, opacidade = 0.8) {
  c.strokeStyle = cor;
  c.fillStyle = cor;
  c.lineWidth = largura;
  c.lineCap = "round";
  c.lineJoin = "round";
  c.globalAlpha = opacidade;
}

function hachura(c, x0, y0, x1, y1, cor, dentro = null) {
  c.save();
  if (dentro) {
    c.beginPath();
    dentro();
    c.clip();
  }
  giz(c, cor, 5, 0.4);
  c.beginPath();
  for (let x = x0 - (y1 - y0); x < x1; x += 13) {
    c.moveTo(x, y1);
    c.lineTo(x + (y1 - y0), y0);
  }
  c.stroke();
  c.restore();
}

function caminho(c, pontos, fechar = false) {
  c.beginPath();
  pontos.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (fechar) c.closePath();
}

const DESENHOS = {
  piramide(c, l, a) {
    const base = a * 0.88;
    const pontos = [
      [l * 0.08, base],
      [l * 0.5, a * 0.14],
      [l * 0.92, base],
    ];
    hachura(c, l * 0.08, a * 0.14, l * 0.92, base, "#e0b65a", () => caminho(c, pontos, true));
    giz(c, "#b5832a");
    caminho(c, pontos, true);
    c.stroke();
    giz(c, "#b5832a", 4, 0.6);
    for (let k = 1; k < 5; k++) {
      const y = a * 0.14 + ((base - a * 0.14) * k) / 5;
      const meia = ((y - a * 0.14) / (base - a * 0.14)) * l * 0.42;
      c.beginPath();
      c.moveTo(l * 0.5 - meia, y);
      c.lineTo(l * 0.5 + meia, y);
      c.stroke();
    }
  },
  esfinge(c, l, a) {
    hachura(c, l * 0.1, a * 0.35, l * 0.9, a * 0.85, "#e0b65a");
    giz(c, "#9c6b1f");
    caminho(c, [
      [l * 0.1, a * 0.85],
      [l * 0.1, a * 0.65],
      [l * 0.55, a * 0.6],
      [l * 0.6, a * 0.35],
      [l * 0.72, a * 0.25],
      [l * 0.85, a * 0.35],
      [l * 0.85, a * 0.6],
      [l * 0.92, a * 0.85],
    ]);
    c.closePath();
    c.stroke();
    giz(c, "#3a7bd5", 6);
    c.beginPath();
    c.moveTo(l * 0.62, a * 0.32);
    c.lineTo(l * 0.6, a * 0.5);
    c.moveTo(l * 0.83, a * 0.32);
    c.lineTo(l * 0.86, a * 0.5);
    c.stroke();
  },
  coluna(c, l, a) {
    hachura(c, l * 0.34, a * 0.2, l * 0.66, a * 0.86, "#c9c2b0");
    giz(c, "#6d6a60", 8);
    c.strokeRect(l * 0.26, a * 0.1, l * 0.48, a * 0.1);
    c.strokeRect(l * 0.22, a * 0.86, l * 0.56, a * 0.08);
    c.beginPath();
    for (const x of [0.34, 0.44, 0.56, 0.66]) {
      c.moveTo(l * x, a * 0.2);
      c.lineTo(l * x, a * 0.86);
    }
    c.stroke();
    c.beginPath();
    c.arc(l * 0.3, a * 0.15, l * 0.05, 0, Math.PI * 2);
    c.arc(l * 0.7, a * 0.15, l * 0.05, 0, Math.PI * 2);
    c.stroke();
  },
  vaso(c, l, a) {
    const corpo = () => {
      c.moveTo(l * 0.4, a * 0.12);
      c.lineTo(l * 0.6, a * 0.12);
      c.bezierCurveTo(l * 0.62, a * 0.3, l * 0.85, a * 0.4, l * 0.7, a * 0.75);
      c.lineTo(l * 0.6, a * 0.9);
      c.lineTo(l * 0.4, a * 0.9);
      c.lineTo(l * 0.3, a * 0.75);
      c.bezierCurveTo(l * 0.15, a * 0.4, l * 0.38, a * 0.3, l * 0.4, a * 0.12);
    };
    hachura(c, 0, 0, l, a, "#e08a4a", corpo);
    giz(c, "#8a3b12");
    c.beginPath();
    corpo();
    c.stroke();
    giz(c, "#222", 5, 0.7);
    c.beginPath();
    for (let x = l * 0.3; x < l * 0.72; x += 16) {
      c.moveTo(x, a * 0.52);
      c.lineTo(x + 8, a * 0.46);
      c.lineTo(x + 16, a * 0.52);
    }
    c.stroke();
  },
  castelo(c, l, a) {
    const muro = () => {
      c.rect(l * 0.12, a * 0.45, l * 0.76, a * 0.45);
      c.rect(l * 0.08, a * 0.25, l * 0.2, a * 0.65);
      c.rect(l * 0.72, a * 0.25, l * 0.2, a * 0.65);
    };
    hachura(c, 0, 0, l, a, "#a7a29a", muro);
    giz(c, "#55514b", 8);
    c.beginPath();
    muro();
    c.stroke();
    c.beginPath();
    for (const x0 of [0.08, 0.72]) {
      for (let k = 0; k < 3; k++) c.rect(l * (x0 + k * 0.07), a * 0.19, l * 0.04, a * 0.06);
    }
    c.stroke();
    giz(c, "#6b4226", 8);
    c.beginPath();
    c.arc(l * 0.5, a * 0.72, l * 0.1, Math.PI, 0);
    c.lineTo(l * 0.6, a * 0.9);
    c.lineTo(l * 0.4, a * 0.9);
    c.closePath();
    c.stroke();
    giz(c, "#d64545", 6);
    c.beginPath();
    c.moveTo(l * 0.18, a * 0.19);
    c.lineTo(l * 0.18, a * 0.05);
    c.lineTo(l * 0.3, a * 0.09);
    c.lineTo(l * 0.18, a * 0.12);
    c.stroke();
  },
  escudo(c, l, a) {
    const forma = () => {
      c.moveTo(l * 0.2, a * 0.15);
      c.lineTo(l * 0.8, a * 0.15);
      c.bezierCurveTo(l * 0.82, a * 0.55, l * 0.7, a * 0.75, l * 0.5, a * 0.9);
      c.bezierCurveTo(l * 0.3, a * 0.75, l * 0.18, a * 0.55, l * 0.2, a * 0.15);
    };
    hachura(c, 0, 0, l, a, "#e06666", forma);
    giz(c, "#8a2020");
    c.beginPath();
    forma();
    c.stroke();
    giz(c, "#f5c518", 9);
    c.beginPath();
    c.moveTo(l * 0.5, a * 0.22);
    c.lineTo(l * 0.5, a * 0.78);
    c.moveTo(l * 0.28, a * 0.42);
    c.lineTo(l * 0.72, a * 0.42);
    c.stroke();
  },
  ampulheta(c, l, a) {
    giz(c, "#8a5a3c", 9);
    c.beginPath();
    c.moveTo(l * 0.25, a * 0.1);
    c.lineTo(l * 0.75, a * 0.1);
    c.moveTo(l * 0.25, a * 0.9);
    c.lineTo(l * 0.75, a * 0.9);
    c.stroke();
    const vidro = () => {
      c.moveTo(l * 0.3, a * 0.12);
      c.lineTo(l * 0.7, a * 0.12);
      c.lineTo(l * 0.52, a * 0.5);
      c.lineTo(l * 0.7, a * 0.88);
      c.lineTo(l * 0.3, a * 0.88);
      c.lineTo(l * 0.48, a * 0.5);
      c.closePath();
    };
    hachura(c, l * 0.3, a * 0.62, l * 0.7, a * 0.88, "#e0b65a", vidro);
    giz(c, "#3a7bd5", 6);
    c.beginPath();
    vidro();
    c.stroke();
  },
  balao(c, l, a, { texto = "Hi!", cor = "#2a9d8f" }) {
    giz(c, cor, 8);
    c.beginPath();
    c.ellipse(l * 0.5, a * 0.42, l * 0.44, a * 0.3, 0, 0, Math.PI * 2);
    c.stroke();
    c.beginPath();
    c.moveTo(l * 0.3, a * 0.68);
    c.lineTo(l * 0.18, a * 0.92);
    c.lineTo(l * 0.45, a * 0.71);
    c.stroke();
    c.globalAlpha = 0.9;
    c.font = `${Math.round(a * 0.22)}px ${FONTE}`;
    const cabe = Math.min(1, (l * 0.74) / c.measureText(texto).width);
    c.font = `${Math.round(a * 0.22 * cabe)}px ${FONTE}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = "#2b2b2b";
    c.fillText(texto, l * 0.5, a * 0.43);
  },
  letra(c, l, a, { texto = "A", cor = "#2a9d8f" }) {
    c.font = `${Math.round(a * 0.8)}px ${FONTE}`;
    const cabe = Math.min(1, (l * 0.9) / c.measureText(texto).width);
    c.font = `${Math.round(a * 0.8 * cabe)}px ${FONTE}`;
    c.textAlign = "center";
    c.textBaseline = "middle";
    giz(c, cor, 7, 0.35);
    for (let k = 0; k < 3; k++) c.fillText(texto, l * 0.5 + (k - 1) * 3, a * 0.54 + (k - 1) * 2);
    giz(c, cor, 7, 0.85);
    c.strokeText(texto, l * 0.5, a * 0.54);
  },
  livro(c, l, a) {
    hachura(c, l * 0.12, a * 0.3, l * 0.88, a * 0.72, "#3a7bd5");
    giz(c, "#1d3c8f");
    c.strokeRect(l * 0.12, a * 0.3, l * 0.76, a * 0.42);
    c.beginPath();
    c.moveTo(l * 0.12, a * 0.72);
    c.lineTo(l * 0.16, a * 0.8);
    c.lineTo(l * 0.92, a * 0.8);
    c.lineTo(l * 0.88, a * 0.72);
    c.stroke();
    c.globalAlpha = 0.9;
    c.font = `${Math.round(a * 0.14)}px ${FONTE}`;
    c.textAlign = "center";
    c.fillStyle = "#fdfbf4";
    c.fillText("BOOK", l * 0.5, a * 0.56);
  },
  bandeirinhas(c, l, a) {
    giz(c, "#555", 4);
    c.beginPath();
    c.moveTo(0, a * 0.2);
    c.quadraticCurveTo(l * 0.5, a * 0.45, l, a * 0.2);
    c.stroke();
    const cores = ["#e06666", "#3a7bd5", "#f5c518", "#2a9d8f", "#e056a0"];
    for (let i = 0; i < 6; i++) {
      const t = (i + 0.5) / 6;
      const x = l * t;
      const y = a * 0.2 + Math.sin(t * Math.PI) * a * 0.12;
      giz(c, cores[i % cores.length], 4, 0.75);
      caminho(
        c,
        [
          [x - 14, y],
          [x + 14, y],
          [x, y + 34],
        ],
        true
      );
      c.fill();
    }
  },
  estrela(c, l, a, { cor = "#f5c518" }) {
    const pontos = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? l * 0.17 : l * 0.4;
      const g = (i / 10) * Math.PI * 2 - Math.PI / 2;
      pontos.push([l / 2 + Math.cos(g) * r, a / 2 + Math.sin(g) * r]);
    }
    hachura(c, 0, 0, l, a, cor, () => caminho(c, pontos, true));
    giz(c, "#c48a00");
    caminho(c, pontos, true);
    c.stroke();
  },
  trofeu(c, l, a) {
    const taca = () => {
      c.moveTo(l * 0.28, a * 0.15);
      c.lineTo(l * 0.72, a * 0.15);
      c.bezierCurveTo(l * 0.72, a * 0.5, l * 0.6, a * 0.58, l * 0.52, a * 0.6);
      c.lineTo(l * 0.48, a * 0.6);
      c.bezierCurveTo(l * 0.4, a * 0.58, l * 0.28, a * 0.5, l * 0.28, a * 0.15);
    };
    hachura(c, 0, 0, l, a, "#f5c518", taca);
    giz(c, "#c48a00");
    c.beginPath();
    taca();
    c.stroke();
    c.beginPath();
    c.arc(l * 0.25, a * 0.3, l * 0.08, Math.PI * 0.5, Math.PI * 1.5);
    c.arc(l * 0.75, a * 0.3, l * 0.08, -Math.PI * 0.5, Math.PI * 0.5);
    c.moveTo(l * 0.5, a * 0.6);
    c.lineTo(l * 0.5, a * 0.78);
    c.rect(l * 0.34, a * 0.78, l * 0.32, a * 0.1);
    c.stroke();
  },
  apontador(c, l, a) {
    const corpo = () => c.rect(l * 0.2, a * 0.3, l * 0.5, a * 0.4);
    hachura(c, 0, 0, l, a, "#e06666", corpo);
    giz(c, "#8a2020");
    c.beginPath();
    corpo();
    c.stroke();
    giz(c, "#777", 8);
    c.beginPath();
    c.arc(l * 0.45, a * 0.5, l * 0.1, 0, Math.PI * 2);
    c.stroke();
    giz(c, "#e8b931", 10);
    c.beginPath();
    c.moveTo(l * 0.55, a * 0.5);
    c.lineTo(l * 0.92, a * 0.5);
    c.stroke();
  },
  lapis(c, l, a) {
    giz(c, "#e8b931", 22);
    c.beginPath();
    c.moveTo(l * 0.12, a * 0.7);
    c.lineTo(l * 0.72, a * 0.3);
    c.stroke();
    giz(c, "#e8b7a0", 16);
    c.beginPath();
    c.moveTo(l * 0.72, a * 0.3);
    c.lineTo(l * 0.86, a * 0.2);
    c.stroke();
    giz(c, "#e06666", 22);
    c.beginPath();
    c.moveTo(l * 0.08, a * 0.73);
    c.lineTo(l * 0.14, a * 0.69);
    c.stroke();
  },
};

export function rabiscos(scene, ctx, lista) {
  for (const d of lista) {
    const plano = MeshBuilder.CreatePlane("doodle4", { size: d.tam }, scene);
    plano.position.set(d.x, d.y, d.z ?? 1.22);
    if (d.giro) plano.rotation.z = d.giro;
    plano.material = materialDeCanvas(scene, "matDoodle4", 256, 256, (c, l, a) => DESENHOS[d.tipo](c, l, a, d));
    if (ctx.raiz) plano.parent = ctx.raiz;
  }
}
