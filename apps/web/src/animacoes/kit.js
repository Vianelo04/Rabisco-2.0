import { CORES, FONTE } from "../cena/papel.js";

export const VISUAL_DO_KIT_PADRAO = {
  personagem: { cabeca: "#fffcf2", cachecol: "#e06666" },
  borracha: { corpo: "#f4a7b9", capa: "#4f7cc4" },
};

const PELE = "#f2c9a5";
const SOMBRA_DA_MAO = "rgba(30, 24, 40, 0.3)";
const TREMOR = 1.5;

function ruido(semente) {
  const x = Math.sin(semente * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x) - 0.5;
}

export function mesclarVisual(visual = {}) {
  return {
    personagem: { ...VISUAL_DO_KIT_PADRAO.personagem, ...(visual.personagem ?? {}) },
    borracha: { ...VISUAL_DO_KIT_PADRAO.borracha, ...(visual.borracha ?? {}) },
  };
}

export function elipse(cx, cy, rx, ry, passos = 14) {
  const pontos = [];
  for (let i = 0; i <= passos; i++) {
    const a = (i / passos) * Math.PI * 2;
    pontos.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  return pontos;
}

export function arco(cx, cy, r, de, ate, passos = 6) {
  const pontos = [];
  for (let i = 0; i <= passos; i++) {
    const a = de + ((ate - de) * i) / passos;
    pontos.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
  }
  return pontos;
}

export function retanguloArredondado(x, y, largura, altura, raio) {
  const r = Math.min(raio, largura / 2, altura / 2);
  const q = Math.PI / 2;
  return [
    ...arco(x + r, y + r, r, Math.PI, Math.PI + q, 3),
    ...arco(x + largura - r, y + r, r, -q, 0, 3),
    ...arco(x + largura - r, y + altura - r, r, 0, q, 3),
    ...arco(x + r, y + altura - r, r, q, Math.PI, 3),
  ];
}

export function capsula(a, b, largura) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const angulo = Math.atan2(dy, dx);
  const r = largura / 2;
  return [
    ...arco(b[0], b[1], r, angulo - Math.PI / 2, angulo + Math.PI / 2, 5),
    ...arco(a[0], a[1], r, angulo + Math.PI / 2, angulo + (Math.PI * 3) / 2, 5),
  ];
}

export function criarPincel(ctx, quadro, semente = 0) {
  let n = 0;
  const tremor = (amplitude) => {
    n++;
    return ruido(quadro * 17.31 + semente * 3.7 + n * 1.913) * 2 * amplitude;
  };

  function caminho(pontos, fecha, amplitude) {
    ctx.beginPath();
    pontos.forEach(([x, y], i) => {
      const px = x + tremor(amplitude);
      const py = y + tremor(amplitude);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    if (fecha) ctx.closePath();
  }

  return {
    ctx,
    tremor,
    linha(pontos, { cor = CORES.tinta, largura = 3, fecha = false, preenche = null, amplitude = TREMOR } = {}) {
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
      if (preenche) {
        caminho(pontos, true, amplitude * 0.5);
        ctx.fillStyle = preenche;
        ctx.fill();
      }
      ctx.strokeStyle = cor;
      ctx.lineWidth = largura;
      caminho(pontos, fecha, amplitude);
      ctx.stroke();
      ctx.lineWidth = Math.max(1, largura * 0.45);
      ctx.globalAlpha *= 0.45;
      caminho(pontos, fecha, amplitude * 1.4);
      ctx.stroke();
      ctx.globalAlpha /= 0.45;
    },
    forma(pontos, opcoes) {
      this.linha(pontos, { ...opcoes, fecha: true });
    },
    ponto(x, y, raio, cor) {
      ctx.fillStyle = cor;
      ctx.beginPath();
      ctx.arc(x + tremor(0.6), y + tremor(0.6), raio, 0, Math.PI * 2);
      ctx.fill();
    },
    texto(conteudo, x, y, { tamanho = 24, cor = CORES.grafite, negrito = false, alinhar = "left" } = {}) {
      ctx.font = `${negrito ? "bold " : ""}${tamanho}px ${FONTE}`;
      ctx.fillStyle = cor;
      ctx.textAlign = alinhar;
      ctx.textBaseline = "alphabetic";
      ctx.fillText(conteudo, x + tremor(0.8), y + tremor(0.8));
    },
  };
}

function com(ctx, e, desenhar) {
  ctx.save();
  ctx.translate(e.x ?? 0, e.y ?? 0);
  if (e.rotacao) ctx.rotate(e.rotacao);
  const esc = e.escala ?? 1;
  ctx.scale(esc * (e.espelho ? -1 : 1), esc);
  if (e.alfa != null) ctx.globalAlpha *= e.alfa;
  desenhar();
  ctx.restore();
}

const OLHARES = {
  frente: [0, 0],
  esquerda: [-2.2, 0.4],
  direita: [2.2, 0.4],
  cima: [0.6, -2.6],
  baixo: [0, 2.4],
};

export function desenharRabisco(ctx, e, visual = VISUAL_DO_KIT_PADRAO) {
  const cores = mesclarVisual(visual).personagem;
  const p = criarPincel(ctx, e.quadro ?? 0, e.semente ?? 1);
  const fase = (e.quadro ?? 0) * 0.95;
  const pose = e.pose ?? "parado";
  com(ctx, e, () => {
    let braco = [
      [-24, -34],
      [24, -34],
    ];
    let perna = [
      [-11, 0],
      [11, 0],
    ];
    let cabecaX = 0;
    let cabecaY = -80;
    let inclina = 0;
    let boca = "sorriso";
    let olhar = e.olhar ?? "frente";
    if (pose === "danca") {
      const s = Math.sin(fase * 1.4);
      braco = [
        [-30, -62 + s * 26],
        [30, -62 - s * 26],
      ];
      perna = [
        [-14 + s * 8, -2 - Math.max(0, s) * 8],
        [14 + s * 8, -2 - Math.max(0, -s) * 8],
      ];
      cabecaX = s * 4;
      inclina = s * 0.12;
      boca = "aberta";
    } else if (pose === "olhaCima") {
      braco = [
        [-22, -30],
        [22, -30],
      ];
      cabecaY = -82;
      inclina = -0.08;
      olhar = "cima";
      boca = "o";
    } else if (pose === "olhaFrente") {
      braco = [
        [-22, -32],
        [24, -42],
      ];
      boca = "reta";
      olhar = "frente";
    } else if (pose === "pula") {
      braco = [
        [-30, -74],
        [30, -74],
      ];
      perna = [
        [-14, -10],
        [14, -8],
      ];
      boca = "aberta";
    } else if (pose === "corre") {
      const s = Math.sin(fase * 1.8);
      braco = [
        [-24 - s * 8, -40 + s * 10],
        [24 + s * 8, -40 - s * 10],
      ];
      perna = [
        [-14 + s * 14, 0],
        [14 - s * 14, -Math.abs(s) * 6],
      ];
      inclina = 0.1;
      olhar = "direita";
    } else if (pose === "assustado") {
      braco = [
        [-22, -70],
        [22, -70],
      ];
      boca = "o";
    } else {
      const balanco = Math.sin(fase * 0.6);
      cabecaY += balanco * 1.2;
    }
    const tracoCorpo = { cor: CORES.tinta, largura: 4 };
    p.linha(
      [
        [0, -61],
        [0, -30],
      ],
      tracoCorpo
    );
    p.linha(
      [
        [0, -30],
        [perna[0][0], perna[0][1]],
      ],
      tracoCorpo
    );
    p.linha(
      [
        [0, -30],
        [perna[1][0], perna[1][1]],
      ],
      tracoCorpo
    );
    p.linha(
      [
        [0, -54],
        [braco[0][0], braco[0][1]],
      ],
      tracoCorpo
    );
    p.linha(
      [
        [0, -54],
        [braco[1][0], braco[1][1]],
      ],
      tracoCorpo
    );
    if (e.segura === "estojo") desenharEstojoLocal(p, braco[1][0], braco[1][1] - 6, 0.55);
    const swing = Math.sin(fase * 1.1);
    const pescoco = [0, -60];
    p.linha(
      [
        [pescoco[0] - 14, pescoco[1] + 3],
        [pescoco[0] + 14, pescoco[1] + 3],
      ],
      { cor: cores.cachecol, largura: 8 }
    );
    p.linha(
      [
        [pescoco[0] + 10, pescoco[1] + 5],
        [pescoco[0] + 22, pescoco[1] + 12 + swing * 4],
        [pescoco[0] + 32, pescoco[1] + 10 + swing * 8],
      ],
      { cor: cores.cachecol, largura: 6 }
    );
    ctx.save();
    ctx.translate(cabecaX, cabecaY);
    ctx.rotate(inclina);
    p.forma(elipse(0, 0, 19, 19, 16), { cor: CORES.tinta, largura: 4, preenche: cores.cabeca });
    const [ox, oy] = OLHARES[olhar] ?? OLHARES.frente;
    const aberto = pose === "assustado" || pose === "olhaFrente" ? 3.6 : 3;
    p.ponto(-7 + ox, -3 + oy, aberto, CORES.grafite);
    p.ponto(7 + ox, -3 + oy, aberto, CORES.grafite);
    if (pose === "olhaFrente" || pose === "olhaCima") {
      p.linha(
        [
          [-12, -11],
          [-4, -13],
        ],
        { cor: CORES.grafite, largura: 2 }
      );
      p.linha(
        [
          [4, -13],
          [12, -11],
        ],
        { cor: CORES.grafite, largura: 2 }
      );
    }
    if (boca === "sorriso") p.linha(arco(0, 3, 7, 0.3, Math.PI - 0.3, 5), { cor: CORES.grafite, largura: 2 });
    else if (boca === "aberta") p.forma(arco(0, 4, 6, 0, Math.PI, 5), { cor: CORES.grafite, largura: 2, preenche: "#e8a0a0" });
    else if (boca === "o") p.forma(elipse(0, 8, 3.4, 4, 8), { cor: CORES.grafite, largura: 2 });
    else
      p.linha(
        [
          [-5, 8],
          [5, 8],
        ],
        { cor: CORES.grafite, largura: 2 }
      );
    ctx.restore();
  });
}

function desenharEstojoLocal(p, x, y, escala) {
  const ctx = p.ctx;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(escala, escala);
  p.forma(retanguloArredondado(-45, -17, 90, 34, 12), { cor: CORES.grafite, largura: 4, preenche: "#f2c14e" });
  p.linha(
    [
      [-34, -4],
      [34, -4],
    ],
    { cor: CORES.grafite, largura: 3 }
  );
  for (let i = -30; i <= 30; i += 10) {
    p.linha(
      [
        [i, -8],
        [i, 0],
      ],
      { cor: CORES.grafite, largura: 2 }
    );
  }
  p.forma(
    [
      [20, -17],
      [36, -34],
      [42, -28],
      [30, -17],
    ],
    { cor: CORES.grafite, largura: 3, preenche: "#f4a7b9" }
  );
  ctx.restore();
}

export function desenharEstojo(ctx, e) {
  const p = criarPincel(ctx, e.quadro ?? 0, e.semente ?? 5);
  com(ctx, e, () => desenharEstojoLocal(p, 0, -17, 1));
}

export function desenharBorracha(ctx, e, visual = VISUAL_DO_KIT_PADRAO) {
  const cores = mesclarVisual(visual).borracha;
  const p = criarPincel(ctx, e.quadro ?? 0, e.semente ?? 3);
  const pose = e.pose ?? "bravo";
  const fase = (e.quadro ?? 0) * 0.9;
  com(ctx, e, () => {
    let largura = 100;
    let altura = 64;
    let balanco = Math.sin(fase * 0.8) * 1.2;
    if (pose === "preso") {
      largura = 92;
      altura = 68;
      balanco = Math.sin(fase * 2.2) * 1.6;
    } else if (pose === "pula") {
      largura = 88;
      altura = 74;
    } else if (pose === "pousa") {
      largura = 112;
      altura = 54;
    } else if (pose === "caida") {
      balanco = 0;
    }
    ctx.save();
    if (pose === "caida") {
      ctx.rotate(-0.28);
      ctx.translate(0, 4);
    }
    ctx.translate(0, balanco);
    const x = -largura / 2;
    const y = -altura;
    const larguraCapa = largura * 0.34;
    p.forma(retanguloArredondado(x, y, largura, altura, 12), { cor: CORES.grafite, largura: 4, preenche: cores.corpo });
    p.forma(retanguloArredondado(x, y, larguraCapa, altura, 12), { cor: CORES.grafite, largura: 4, preenche: cores.capa });
    p.linha(
      [
        [x + larguraCapa * 0.45, y + 6],
        [x + larguraCapa * 0.45, y + altura - 6],
      ],
      { cor: "#ffffff", largura: 3 }
    );
    const rosto = x + larguraCapa + (largura - larguraCapa) / 2;
    const olhosY = y + altura * 0.38;
    const bravo = pose !== "caida";
    for (const lado of [-1, 1]) {
      const cx = rosto + lado * 13;
      p.forma(elipse(cx, olhosY, 6, 7, 10), { cor: CORES.grafite, largura: 2, preenche: "#ffffff" });
      const px = e.olharPara === "esquerda" ? -2 : e.olharPara === "baixo" ? 0 : e.olharPara === "direita" ? 2 : 0;
      const py = e.olharPara === "baixo" ? 2.4 : 1;
      if (pose === "caida") {
        p.linha(
          [
            [cx - 4, olhosY - 4],
            [cx + 4, olhosY + 4],
          ],
          { cor: CORES.grafite, largura: 2 }
        );
        p.linha(
          [
            [cx + 4, olhosY - 4],
            [cx - 4, olhosY + 4],
          ],
          { cor: CORES.grafite, largura: 2 }
        );
      } else p.ponto(cx + px, olhosY + py, 2.6, CORES.grafite);
      if (bravo) {
        p.linha(
          [
            [cx - lado * 9, olhosY - 13 + (lado === 1 ? 0 : 0)],
            [cx + lado * 7, olhosY - 6],
          ],
          { cor: CORES.grafite, largura: 3 }
        );
      }
    }
    const bocaY = y + altura * 0.78;
    if (pose === "caida") p.forma(elipse(rosto, bocaY, 4, 3, 8), { cor: CORES.grafite, largura: 2 });
    else
      p.linha(
        [
          [rosto - 14, bocaY + 3],
          [rosto - 7, bocaY - 3],
          [rosto, bocaY + 3],
          [rosto + 7, bocaY - 3],
          [rosto + 14, bocaY + 3],
        ],
        { cor: CORES.grafite, largura: 3 }
      );
    if (pose === "aponta") {
      const alvo = e.alvo ?? [120, -80];
      const dx = alvo[0];
      const dy = alvo[1];
      const tam = Math.hypot(dx, dy) || 1;
      const lado = dx < 0 ? -1 : 1;
      const raiz = lado === 1 ? x + largura - 2 : x + 2;
      const ponta = [raiz + (dx / tam) * 34, y + altura * 0.4 + (dy / tam) * 34];
      p.linha([[raiz, y + altura * 0.4], ponta], { cor: CORES.grafite, largura: 5 });
      p.forma(elipse(ponta[0], ponta[1], 6, 6, 8), { cor: CORES.grafite, largura: 3, preenche: cores.corpo });
    }
    if (pose === "preso") {
      for (const lado of [-1, 1]) {
        p.linha(
          [
            [lado * (largura / 2), y + altura * 0.5],
            [lado * (largura / 2 + 12), y + altura * 0.3 + Math.sin(fase * 2 + lado) * 3],
          ],
          { cor: CORES.grafite, largura: 4 }
        );
      }
    }
    ctx.restore();
  });
}

function pontosDoClipe() {
  return [
    [-4, -12],
    [-4, 30],
    ...arco(1, 30, 5, Math.PI, 0, 5)
      .map(([x, y]) => [x, y + 0])
      .slice(1, -1),
    [6, 30],
    [6, -34],
    ...arco(-4, -34, 10, 0, -Math.PI, 6),
    [-14, -34],
    [-14, 38],
    ...arco(0, 38, 14, Math.PI, 0, 8),
    [14, 38],
    [14, -20],
  ];
}

export function desenharClipe(ctx, e) {
  const p = criarPincel(ctx, e.quadro ?? 0, e.semente ?? 7);
  com(ctx, e, () => {
    p.linha(pontosDoClipe(), { cor: "#6b7280", largura: 4.5, amplitude: 0.9 });
    p.linha(pontosDoClipe(), { cor: "#cbd5e1", largura: 1.8, amplitude: 0.9 });
  });
}

export function desenharProva(ctx, e) {
  const p = criarPincel(ctx, e.quadro ?? 0, e.semente ?? 9);
  const largura = 200;
  const altura = 260;
  com(ctx, e, () => {
    p.forma(retanguloArredondado(-largura / 2, 0, largura, altura, 6), { cor: CORES.grafite, largura: 3.5, preenche: "#ffffff" });
    p.texto("PROVA FINAL", 0, 108, { tamanho: 34, cor: CORES.margem, negrito: true, alinhar: "center" });
    p.linha(
      [
        [-70, 118],
        [70, 118],
      ],
      { cor: CORES.margem, largura: 3 }
    );
    p.texto("nome: ____________", -76, 146, { tamanho: 17, cor: "#666" });
    for (let i = 0; i < 5; i++) {
      const y = 170 + i * 17;
      p.linha(
        [
          [-76, y],
          [i % 2 ? 40 : 72, y],
        ],
        { cor: CORES.pauta, largura: 2.4, amplitude: 0.9 }
      );
    }
    p.texto("nota:", 30, 250, { tamanho: 17, cor: "#666" });
    if (e.resposta) {
      const n = Math.max(0, Math.min(1, e.resposta));
      const meio = [];
      for (let i = 0; i <= 10 * n; i++) meio.push([-68 + i * 13, 190 + Math.sin(i * 1.3) * 5]);
      if (meio.length > 1) p.linha(meio, { cor: CORES.tinta, largura: 3 });
    }
  });
}

export function desenharPlano(ctx, e) {
  const p = criarPincel(ctx, e.quadro ?? 0, e.semente ?? 11);
  com(ctx, e, () => {
    p.forma(retanguloArredondado(-118, -46, 236, 92, 18), { cor: "#d9822b", largura: 3.5, preenche: "#fff3c4", amplitude: 1.1 });
    p.forma(elipse(-86, -4, 15, 15, 12), { cor: "#e0a000", largura: 3, preenche: "#ffd84d" });
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (e.quadro ?? 0) * 0.05;
      p.linha(
        [
          [-86 + Math.cos(a) * 20, -4 + Math.sin(a) * 20],
          [-86 + Math.cos(a) * 28, -4 + Math.sin(a) * 28],
        ],
        { cor: "#e0a000", largura: 3 }
      );
    }
    p.texto("FÉRIAS!", 22, 14, { tamanho: 46, cor: "#d9822b", negrito: true, alinhar: "center" });
  });
}

export function desenharEscrito(ctx, e) {
  const p = criarPincel(ctx, e.quadro ?? 0, e.semente ?? 13);
  const texto = (e.texto ?? "").slice(0, e.letras ?? (e.texto ?? "").length);
  com(ctx, e, () => p.texto(texto, 0, 0, { tamanho: e.tamanho ?? 24, cor: e.cor ?? CORES.tinta, alinhar: e.alinhar ?? "left" }));
}

function corpoDaMao(p, ctx, e, sombra) {
  const dedos = [
    [[-14, -100], [-6, -6], 16],
    [[30, -86], [7, -8], 17],
    [[-30, -96], [-38, -50], 15],
    [[-42, -86], [-52, -48], 14],
    [[-52, -74], [-62, -44], 13],
  ];
  const palma = elipse(-4, -70, 44, 50, 16);
  const braco = [
    [-36, -70],
    [-34, -700],
    [38, -700],
    [40, -70],
  ];
  if (sombra) {
    ctx.fillStyle = SOMBRA_DA_MAO;
    for (const forma of [braco, palma, ...dedos.map(([a, b, l]) => capsula(a, b, l))]) {
      ctx.beginPath();
      forma.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y)));
      ctx.closePath();
      ctx.fill();
    }
    return;
  }
  const traco = { cor: CORES.grafite, largura: 3.5, preenche: PELE };
  p.forma(braco, { ...traco, preenche: "#6f8fc9" });
  p.linha(
    [
      [-35, -170],
      [39, -170],
    ],
    { cor: "#ffffff", largura: 8 }
  );
  p.forma(palma, traco);
  for (const [a, b, l] of dedos) p.forma(capsula(a, b, l), traco);
  p.forma(elipse(-4, -70, 41, 47, 16), { cor: PELE, largura: 0.1, preenche: PELE, amplitude: 0.2 });
}

function desenharCanetaNaMao(p) {
  p.linha(
    [
      [-2, 6],
      [4, -14],
    ],
    { cor: CORES.grafite, largura: 4 }
  );
  p.forma(capsula([4, -14], [58, -150], 11), { cor: CORES.tinta, largura: 3, preenche: "#2f5fd0" });
  p.linha(
    [
      [14, -36],
      [30, -64],
    ],
    { cor: "#ffffff", largura: 2.5 }
  );
}

export function desenharMao(ctx, e) {
  const p = criarPincel(ctx, e.quadro ?? 0, e.semente ?? 15);
  com(ctx, e, () => {
    if (e.sombra) {
      corpoDaMao(p, ctx, e, true);
      return;
    }
    if (e.segura === "caneta") desenharCanetaNaMao(p);
    if (e.segura === "clipe") {
      ctx.save();
      ctx.translate(0, 50);
      ctx.scale(1.2, 1.2);
      const pc = criarPincel(ctx, e.quadro ?? 0, 21);
      pc.linha(pontosDoClipe(), { cor: "#6b7280", largura: 6, amplitude: 1 });
      pc.linha(pontosDoClipe(), { cor: "#cbd5e1", largura: 2.4, amplitude: 1 });
      ctx.restore();
    }
    corpoDaMao(p, ctx, e, false);
  });
}

export function desenharSombraDaMao(ctx, e) {
  desenharMao(ctx, { ...e, sombra: true });
}

export function desenharFarelo(ctx, e, visual = VISUAL_DO_KIT_PADRAO) {
  const cores = mesclarVisual(visual).borracha;
  const de = e.de ?? 0;
  const ate = e.ate ?? de + 1;
  const quantidade = e.quantidade ?? 14;
  const t = e.t ?? 0;
  for (let i = 0; i < quantidade; i++) {
    const nasce = de + (i / quantidade) * (ate - de);
    const idade = t - nasce;
    if (idade < 0 || idade > 1.1) continue;
    const dx = ruido(i * 3.1 + 5) * 90;
    const impulso = 20 + (ruido(i * 7.7 + 1) + 0.5) * 50;
    const x = e.x + dx * idade;
    const y = e.y - impulso * idade + 150 * idade * idade;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(i + idade * 4);
    ctx.globalAlpha = Math.max(0, 1 - idade / 1.1);
    ctx.fillStyle = i % 3 === 0 ? cores.capa : cores.corpo;
    ctx.fillRect(-3, -3, 6, 5);
    ctx.restore();
  }
}

export function desenharEscurecer(ctx, e) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = `rgba(30, 24, 40, ${e.alfa ?? 0.2})`;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.restore();
}

export const DESENHISTAS = {
  rabisco: desenharRabisco,
  borracha: desenharBorracha,
  mao: desenharMao,
  sombraDaMao: desenharSombraDaMao,
  clipe: desenharClipe,
  prova: desenharProva,
  estojo: desenharEstojo,
  plano: desenharPlano,
  escrito: desenharEscrito,
  farelo: desenharFarelo,
  escurecer: desenharEscurecer,
};
