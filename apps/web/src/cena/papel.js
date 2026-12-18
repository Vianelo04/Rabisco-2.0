import { DynamicTexture, StandardMaterial, Color3, Texture } from "@babylonjs/core";
import { TEMA_PADRAO } from "../skins/catalogo.js";
import { carimbar, concha, folha, onda, pegada } from "./carimbos.js";

export const CORES = {
  papel: "#fbf7ea",
  pauta: "#9cc3e6",
  margem: "#e06666",
  grafite: "#2b2b2b",
  tinta: "#1d3c8f",
  mesa: "#4a3a2c",
};

export const FONTE = '"Patrick Hand", cursive';

export const TAMANHO_AZULEJO = 12.8;

function novaTextura(nome, largura, altura, scene, alfa = false) {
  const tex = new DynamicTexture(nome, { width: largura, height: altura }, scene, true);
  tex.hasAlpha = alfa;
  return tex;
}

function granular(ctx, largura, altura, quantidade, cor) {
  ctx.fillStyle = cor;
  for (let i = 0; i < quantidade; i++) {
    ctx.globalAlpha = Math.random() * 0.08;
    ctx.fillRect(Math.random() * largura, Math.random() * altura, 2, 2);
  }
  ctx.globalAlpha = 1;
}

const ESTRELAS_DA_MARCA = [
  [90, 120, 9],
  [260, 60, 6],
  [430, 210, 11],
  [610, 90, 7],
  [880, 160, 10],
  [150, 420, 7],
  [520, 470, 9],
  [960, 520, 6],
  [70, 700, 10],
  [330, 640, 6],
  [470, 860, 8],
  [700, 760, 11],
  [900, 900, 7],
  [220, 940, 9],
];

function estrela(ctx, x, y, raio) {
  ctx.beginPath();
  for (let i = 0; i <= 10; i++) {
    const r = i % 2 ? raio * 0.42 : raio;
    const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
    const px = x + Math.cos(ang) * r;
    const py = y + Math.sin(ang) * r;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
}

function estrelasEPlaneta(ctx, tam) {
  for (const [x, y, r] of ESTRELAS_DA_MARCA) estrela(ctx, (x * tam) / 1024, (y * tam) / 1024, (r * tam) / 1024);
  const cx = tam * 0.7;
  const cy = tam * 0.34;
  const raio = tam * 0.06;
  const espessura = tam * 0.012;
  const giro = -0.35;
  const aneis = [
    [raio * 1.8 + espessura, raio * 0.45 + espessura, false],
    [raio * 1.8, raio * 0.45, true],
  ];
  ctx.beginPath();
  ctx.arc(cx, cy, raio, 0, Math.PI * 2);
  for (const [rx, ry, inverso] of aneis) {
    ctx.moveTo(cx + rx * Math.cos(giro), cy + rx * Math.sin(giro));
    ctx.ellipse(cx, cy, rx, ry, giro, 0, Math.PI * 2, inverso);
  }
  ctx.fill();
}

function marcaCarimbada(forma, escala, giro) {
  return (ctx, tam, cor) => {
    ctx.strokeStyle = cor;
    ctx.lineWidth = tam * 0.004;
    carimbar(ctx, { largura: tam, altura: tam, passo: [tam / 4, tam / 4], inicio: [tam / 8, tam / 8], giro }, forma(tam * escala));
  };
}

export const MARCAS_DAGUA = {
  estrelas: estrelasEPlaneta,
  conchas: marcaCarimbada(concha, 0.045, 0.35),
  folhas: marcaCarimbada(folha, 0.05, 0.6),
};

export function desenharMarcaDagua(ctx, tam, tema) {
  const marca = tema.marcaDagua;
  const desenho = marca && MARCAS_DAGUA[marca.desenho];
  if (!desenho) return;
  ctx.save();
  ctx.globalAlpha = Math.min(marca.opacidade, 0.08);
  ctx.fillStyle = tema.margem;
  desenho(ctx, tam, tema.margem);
  ctx.restore();
}

export function desenharPautado(ctx, tam, tema = TEMA_PADRAO.visual) {
  ctx.fillStyle = tema.papel;
  ctx.fillRect(0, 0, tam, tam);
  granular(ctx, tam, tam, 6000, "#000");
  desenharMarcaDagua(ctx, tam, tema);
  ctx.strokeStyle = tema.pauta;
  ctx.lineWidth = 3;
  for (let y = 32; y < tam; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(tam, y);
    ctx.stroke();
  }
}

export function desenharQuadriculado(ctx, tam, tema = TEMA_PADRAO.visual) {
  ctx.fillStyle = tema.papelQuadriculado;
  ctx.fillRect(0, 0, tam, tam);
  granular(ctx, tam, tam, 6000, "#000");
  desenharMarcaDagua(ctx, tam, tema);
  ctx.strokeStyle = tema.grade;
  ctx.lineWidth = 2;
  for (let p = 0; p <= tam; p += 64) {
    ctx.beginPath();
    ctx.moveTo(p, 0);
    ctx.lineTo(p, tam);
    ctx.moveTo(0, p);
    ctx.lineTo(tam, p);
    ctx.stroke();
  }
}

export function desenharLiso(ctx, tam, tema = TEMA_PADRAO.visual) {
  ctx.fillStyle = tema.papelLiso;
  ctx.fillRect(0, 0, tam, tam);
  granular(ctx, tam, tam, 9000, "#000");
  desenharMarcaDagua(ctx, tam, tema);
}

function texturaDePapel(nome, desenhar) {
  return (scene, tema = TEMA_PADRAO.visual) => {
    const tam = 1024;
    const tex = novaTextura(nome, tam, tam, scene);
    desenhar(tex.getContext(), tam, tema);
    tex.update();
    tex.wrapU = tex.wrapV = Texture.WRAP_ADDRESSMODE;
    return tex;
  };
}

export const texturaPautada = texturaDePapel("pautada", desenharPautado);

export const texturaQuadriculada = texturaDePapel("quadriculada", desenharQuadriculado);

export const texturaLisa = texturaDePapel("lisa", desenharLiso);

export function materialPapel(scene, nome, textura, uEscala = 1, vEscala = 1) {
  const mat = new StandardMaterial(nome, scene);
  const tex = textura;
  tex.uScale = uEscala;
  tex.vScale = vEscala;
  mat.diffuseTexture = tex;
  mat.specularColor = Color3.Black();
  mat.emissiveColor = new Color3(0.18, 0.17, 0.15);
  return mat;
}

export function materialTinta(scene, nome, hex, emissao = 0.6) {
  const mat = new StandardMaterial(nome, scene);
  const cor = Color3.FromHexString(hex);
  mat.diffuseColor = cor;
  mat.emissiveColor = cor.scale(emissao);
  mat.specularColor = Color3.Black();
  return mat;
}

export function materialDeCanvas(scene, nome, largura, altura, desenhar) {
  const tex = novaTextura(nome, largura, altura, scene, true);
  const ctx = tex.getContext();
  ctx.clearRect(0, 0, largura, altura);
  desenhar(ctx, largura, altura);
  tex.update();
  const mat = new StandardMaterial(nome, scene);
  mat.diffuseTexture = tex;
  mat.useAlphaFromDiffuseTexture = true;
  mat.emissiveColor = Color3.White();
  mat.disableLighting = true;
  mat.backFaceCulling = false;
  return mat;
}

export function desenharTexto(linhas, tamanho = 64, cor = CORES.grafite) {
  return (ctx, largura, altura) => {
    ctx.font = `${tamanho}px ${FONTE}`;
    ctx.fillStyle = cor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const alturaLinha = tamanho * 1.15;
    const inicio = altura / 2 - ((linhas.length - 1) * alturaLinha) / 2;
    linhas.forEach((l, i) => ctx.fillText(l, largura / 2, inicio + i * alturaLinha));
  };
}

export function desenharRasgo(ctx, largura, altura, tema = TEMA_PADRAO.visual) {
  const borda = 26;
  const pontos = [];
  for (let x = 0; x <= largura; x += 18) pontos.push([x, borda + (Math.random() - 0.5) * borda]);
  pontos.push([largura - Math.random() * 10, altura]);
  pontos.push([Math.random() * 10, altura]);
  const lados = [];
  for (let y = altura; y > borda; y -= 30) lados.push([6 + Math.random() * 16, y]);
  const caminho = [...pontos, ...lados];

  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  caminho.forEach(([x, y], i) => (i ? ctx.lineTo(x, y - 6) : ctx.moveTo(x, y - 6)));
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = tema.mesa.rasgo;
  ctx.beginPath();
  caminho.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();

  (VEIOS_DA_MESA[tema.veio] ?? VEIOS_DA_MESA.madeira)(ctx, largura, altura, borda);
}

export const VEIOS_DA_MESA = {
  madeira(ctx, largura, altura, borda) {
    ctx.strokeStyle = "rgba(0,0,0,0.18)";
    ctx.lineWidth = 3;
    for (let y = borda + 40; y < altura; y += 34) {
      ctx.beginPath();
      ctx.moveTo(20, y);
      ctx.bezierCurveTo(largura * 0.3, y + 8, largura * 0.6, y - 8, largura - 20, y + 4);
      ctx.stroke();
    }
  },
  estrelas(ctx, largura, altura, borda) {
    ctx.fillStyle = "rgba(255,255,255,0.55)";
    for (let y = borda + 40; y < altura; y += 34) {
      for (let x = 24 + Math.random() * 30; x < largura - 20; x += 60 + Math.random() * 70) {
        ctx.beginPath();
        ctx.arc(x, y + (Math.random() - 0.5) * 24, 1.5 + Math.random() * 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  },
  ondas(ctx, largura, altura, borda) {
    ctx.strokeStyle = "rgba(255,255,255,0.18)";
    ctx.lineWidth = 3;
    carimbar(ctx, { largura: largura - 30, altura, passo: [84, 46], inicio: [40, borda + 44] }, onda(9));
  },
  pegadas(ctx, largura, altura, borda) {
    ctx.fillStyle = "rgba(255,255,255,0.22)";
    carimbar(ctx, { largura: largura - 24, altura, passo: [96, 68], inicio: [40, borda + 50], giro: 0.35 }, pegada(11));
  },
};

export function desenharDoodle(tipo, cor = CORES.tinta, opacidade = 0.55) {
  if (DOODLES_COLORIDOS[tipo]) return DOODLES_COLORIDOS[tipo];
  return (ctx, l, a) => {
    ctx.strokeStyle = cor;
    ctx.globalAlpha = opacidade;
    ctx.lineWidth = 7;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const cx = l / 2;
    const cy = a / 2;
    ctx.beginPath();
    if (tipo === "sol") {
      ctx.arc(cx, cy, l * 0.18, 0, Math.PI * 2);
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2;
        ctx.moveTo(cx + Math.cos(ang) * l * 0.25, cy + Math.sin(ang) * l * 0.25);
        ctx.lineTo(cx + Math.cos(ang) * l * 0.38, cy + Math.sin(ang) * l * 0.38);
      }
    } else if (tipo === "nuvem") {
      ctx.arc(cx - l * 0.18, cy + 10, l * 0.14, Math.PI * 0.5, Math.PI * 1.5);
      ctx.arc(cx, cy - 10, l * 0.2, Math.PI, Math.PI * 2);
      ctx.arc(cx + l * 0.2, cy + 10, l * 0.14, Math.PI * 1.5, Math.PI * 0.5);
      ctx.closePath();
    } else if (tipo === "estrela") {
      for (let i = 0; i <= 10; i++) {
        const r = i % 2 ? l * 0.15 : l * 0.38;
        const ang = (i / 10) * Math.PI * 2 - Math.PI / 2;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
    } else if (tipo === "coracao") {
      ctx.moveTo(cx, cy + a * 0.3);
      ctx.bezierCurveTo(cx - l * 0.5, cy - a * 0.05, cx - l * 0.2, cy - a * 0.4, cx, cy - a * 0.12);
      ctx.bezierCurveTo(cx + l * 0.2, cy - a * 0.4, cx + l * 0.5, cy - a * 0.05, cx, cy + a * 0.3);
    } else if (tipo === "espiral") {
      for (let i = 0; i < 80; i++) {
        const ang = i * 0.25;
        const r = i * 2.4;
        const x = cx + Math.cos(ang) * r;
        const y = cy + Math.sin(ang) * r;
        i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
      }
    }
    ctx.stroke();
  };
}

function giz(ctx, cor, largura = 12) {
  ctx.strokeStyle = cor;
  ctx.fillStyle = cor;
  ctx.lineWidth = largura;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.globalAlpha = 0.85;
}

function hachura(ctx, x0, y0, x1, y1, cor) {
  ctx.save();
  giz(ctx, cor, 6);
  ctx.globalAlpha = 0.45;
  ctx.beginPath();
  for (let x = x0; x < x1; x += 14) {
    ctx.moveTo(x, y1);
    ctx.lineTo(x + 10, y0);
  }
  ctx.stroke();
  ctx.restore();
}

const DOODLES_COLORIDOS = {
  solSorridente(ctx, l, a) {
    const cx = l / 2,
      cy = a / 2,
      r = l * 0.2;
    hachura(ctx, cx - r, cy - r, cx + r, cy + r, "#f5c518");
    giz(ctx, "#f0a500");
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    for (let i = 0; i < 12; i++) {
      const g = (i / 12) * Math.PI * 2;
      ctx.moveTo(cx + Math.cos(g) * r * 1.3, cy + Math.sin(g) * r * 1.3);
      ctx.lineTo(cx + Math.cos(g) * r * 1.8, cy + Math.sin(g) * r * 1.8);
    }
    ctx.stroke();
    giz(ctx, "#333", 8);
    ctx.beginPath();
    ctx.arc(cx - r * 0.35, cy - r * 0.2, 5, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.35, cy - r * 0.2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, cy + r * 0.05, r * 0.5, 0.2 * Math.PI, 0.8 * Math.PI);
    ctx.stroke();
  },
  casinha(ctx, l, a) {
    const x0 = l * 0.2,
      x1 = l * 0.8,
      yb = a * 0.85,
      yt = a * 0.45;
    hachura(ctx, x0, yt, x1, yb, "#f28c8c");
    giz(ctx, "#c0392b");
    ctx.beginPath();
    ctx.rect(x0, yt, x1 - x0, yb - yt);
    ctx.moveTo(x0 - 20, yt);
    ctx.lineTo(l / 2, a * 0.15);
    ctx.lineTo(x1 + 20, yt);
    ctx.stroke();
    giz(ctx, "#6b4226");
    ctx.beginPath();
    ctx.rect(l * 0.44, a * 0.62, l * 0.12, yb - a * 0.62);
    ctx.stroke();
    giz(ctx, "#3a7bd5");
    ctx.beginPath();
    ctx.rect(l * 0.26, a * 0.52, l * 0.12, a * 0.1);
    ctx.rect(l * 0.62, a * 0.52, l * 0.12, a * 0.1);
    ctx.stroke();
  },
  arvore(ctx, l, a) {
    hachura(ctx, l * 0.25, a * 0.1, l * 0.75, a * 0.55, "#5aa469");
    giz(ctx, "#2e7d32");
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const g = (i / 7) * Math.PI * 2;
      ctx.arc(l / 2 + Math.cos(g) * l * 0.16, a * 0.33 + Math.sin(g) * a * 0.14, l * 0.12, 0, Math.PI * 2);
    }
    ctx.stroke();
    giz(ctx, "#6b4226", 16);
    ctx.beginPath();
    ctx.moveTo(l * 0.47, a * 0.95);
    ctx.lineTo(l * 0.48, a * 0.55);
    ctx.moveTo(l * 0.55, a * 0.95);
    ctx.lineTo(l * 0.53, a * 0.55);
    ctx.stroke();
  },
  flor(ctx, l, a) {
    giz(ctx, "#2e7d32");
    ctx.beginPath();
    ctx.moveTo(l / 2, a * 0.95);
    ctx.quadraticCurveTo(l * 0.4, a * 0.7, l / 2, a * 0.42);
    ctx.stroke();
    giz(ctx, "#e056a0");
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const g = (i / 6) * Math.PI * 2;
      ctx.moveTo(l / 2 + Math.cos(g) * l * 0.2 + l * 0.1, a * 0.3 + Math.sin(g) * l * 0.2);
      ctx.arc(l / 2 + Math.cos(g) * l * 0.2, a * 0.3 + Math.sin(g) * l * 0.2, l * 0.1, 0, Math.PI * 2);
    }
    ctx.stroke();
    giz(ctx, "#f5c518");
    ctx.beginPath();
    ctx.arc(l / 2, a * 0.3, l * 0.08, 0, Math.PI * 2);
    ctx.fill();
  },
  bonequinho(ctx, l, a) {
    giz(ctx, "#333", 9);
    ctx.beginPath();
    ctx.arc(l / 2, a * 0.22, l * 0.12, 0, Math.PI * 2);
    ctx.moveTo(l / 2, a * 0.34);
    ctx.lineTo(l / 2, a * 0.65);
    ctx.lineTo(l * 0.35, a * 0.92);
    ctx.moveTo(l / 2, a * 0.65);
    ctx.lineTo(l * 0.65, a * 0.92);
    ctx.moveTo(l * 0.28, a * 0.3);
    ctx.lineTo(l / 2, a * 0.45);
    ctx.lineTo(l * 0.72, a * 0.3);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(l / 2, a * 0.24, l * 0.06, 0.15 * Math.PI, 0.85 * Math.PI);
    ctx.stroke();
  },
  nuvemColorida(ctx, l, a) {
    hachura(ctx, l * 0.15, a * 0.35, l * 0.85, a * 0.7, "#8ec5ff");
    giz(ctx, "#3a7bd5");
    ctx.beginPath();
    ctx.arc(l * 0.32, a * 0.55, l * 0.15, Math.PI * 0.5, Math.PI * 1.5);
    ctx.arc(l * 0.5, a * 0.42, l * 0.2, Math.PI, Math.PI * 2);
    ctx.arc(l * 0.7, a * 0.55, l * 0.15, Math.PI * 1.5, Math.PI * 0.5);
    ctx.closePath();
    ctx.stroke();
  },
  coracaoColorido(ctx, l, a) {
    hachura(ctx, l * 0.2, a * 0.2, l * 0.8, a * 0.8, "#ff6b8b");
    giz(ctx, "#e0245e");
    ctx.beginPath();
    ctx.moveTo(l / 2, a * 0.85);
    ctx.bezierCurveTo(l * 0.0, a * 0.5, l * 0.25, a * 0.05, l / 2, a * 0.32);
    ctx.bezierCurveTo(l * 0.75, a * 0.05, l, a * 0.5, l / 2, a * 0.85);
    ctx.stroke();
  },
  atomo(ctx, l, a) {
    ctx.strokeStyle = "#2e7d32";
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 6;
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.ellipse(l / 2, a / 2, l * 0.4, l * 0.14, (i * Math.PI) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.fillStyle = "#2e7d32";
    ctx.beginPath();
    ctx.arc(l / 2, a / 2, 12, 0, Math.PI * 2);
    ctx.fill();
  },
  dna(ctx, l, a) {
    ctx.globalAlpha = 0.5;
    ctx.lineWidth = 6;
    for (const [cor, fase] of [
      ["#1d3c8f", 0],
      ["#e06666", Math.PI],
    ]) {
      ctx.strokeStyle = cor;
      ctx.beginPath();
      for (let y = 10; y < a - 10; y += 6) {
        const x = l / 2 + Math.sin(y * 0.04 + fase) * l * 0.25;
        y === 10 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = "#888";
    ctx.lineWidth = 4;
    for (let y = 20; y < a - 10; y += 22) {
      ctx.beginPath();
      ctx.moveTo(l / 2 + Math.sin(y * 0.04) * l * 0.25, y);
      ctx.lineTo(l / 2 + Math.sin(y * 0.04 + Math.PI) * l * 0.25, y);
      ctx.stroke();
    }
  },
};
