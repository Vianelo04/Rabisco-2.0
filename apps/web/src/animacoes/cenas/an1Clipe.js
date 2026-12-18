const CHAO = 292;
const CLIPE_Y = CHAO - 77;
const CLIPE_NA_PROVA = 40;
const PROVA_X = 480;
const PROVA_TOPO = 40;
const PLANO = { x: 210, y: 80 };
const ESCRITO = { x: 104, y: 176 };
const TEXTO_DO_PLANO = "(depois da prova...)";

function ziguezague({ de, ate, passo, xs, y0, y1 }) {
  const faixa = [];
  let t = de;
  let i = 0;
  while (t <= ate + 1e-9) {
    faixa.push([Number(t.toFixed(2)), xs[i % xs.length], y0 + ((y1 - y0) * (t - de)) / (ate - de)]);
    t += passo;
    i++;
  }
  return faixa;
}

function faixasDaCaneta(opcoes) {
  const pontos = ziguezague(opcoes);
  return {
    x: pontos.map(([t, x]) => [t, x]),
    y: pontos.map(([t, , y]) => [t, y]),
  };
}

function sonsDaCaneta({ de, ate, passo }) {
  const sons = [];
  for (let t = de; t < ate; t += passo) sons.push({ em: Number(t.toFixed(2)), som: "tecTec" });
  return sons;
}

const CANETA_NA_PROVA = faixasDaCaneta({ de: 0.8, ate: 5.2, passo: 0.4, xs: [400, 515, 410, 510], y0: 225, y1: 255 });

export const AN1_CLIPE = {
  id: "an1-clipe",
  titulo: "O clipe",
  cenas: [
    {
      duracao: 5,
      objetos: [
        { tipo: "plano", ...PLANO, alfa: 0.8 },
        { tipo: "rabisco", x: 420, y: CHAO - 2, pose: "danca" },
        { tipo: "borracha", x: 650, y: CHAO, pose: "preso" },
        { tipo: "clipe", x: 650, y: CLIPE_Y, escala: 1.8 },
      ],
      legenda: { texto: "O caderno está salvo...", inicio: 0.4 },
      baloes: [],
      sons: [
        { em: 0.1, som: "riscar", valor: true, duracao: 1.4 },
        { em: 2.2, som: "vitoriaCurta" },
      ],
    },
    {
      duracao: 5,
      objetos: [
        { tipo: "plano", ...PLANO, alfa: 0.7 },
        { tipo: "escrito", texto: TEXTO_DO_PLANO, ...ESCRITO, tamanho: 26, inicio: 2.5, velocidade: 11 },
        { tipo: "rabisco", x: 470, y: CHAO, pose: "olhaCima" },
        { tipo: "borracha", x: 700, y: CHAO, pose: "preso" },
        { tipo: "clipe", x: 700, y: CLIPE_Y, escala: 1.8 },
        {
          tipo: "escurecer",
          alfa: [
            [0, 0],
            [1.6, 0.14],
            [4.2, 0.14],
            [5, 0],
          ],
        },
        {
          tipo: "sombraDaMao",
          x: [
            [0, 560],
            [1.6, 480],
          ],
          y: [
            [0, -80],
            [1.6, 250, "sai"],
          ],
          escala: 3.2,
          rotacao: 0.5,
        },
        {
          tipo: "mao",
          segura: "caneta",
          escala: 1.5,
          rotacao: 0.9,
          x: [
            [1.6, 520, "sai"],
            [2.5, ESCRITO.x + 6],
            [4.3, 330, "sai"],
            [4.9, 560],
          ],
          y: [
            [1.6, -220],
            [2.5, ESCRITO.y + 4, "sai"],
            [4.3, ESCRITO.y + 4],
            [4.9, -220],
          ],
        },
      ],
      legenda: null,
      baloes: [{ de: "rabisco", texto: "!?", inicio: 0.9, fim: 4.8, x: 470, y: 125, alvo: [470, 192] }],
      sons: [
        { em: 0.1, som: "folhear" },
        { em: 2.5, som: "tecTec" },
        { em: 3, som: "tecTec" },
        { em: 3.5, som: "tecTec" },
      ],
    },
    {
      duracao: 5,
      objetos: [
        { tipo: "plano", ...PLANO, alfa: 0.5 },
        { tipo: "escrito", texto: TEXTO_DO_PLANO, ...ESCRITO, tamanho: 26 },
        { tipo: "rabisco", x: 300, y: CHAO, pose: "olhaCima" },
        {
          tipo: "borracha",
          x: 700,
          y: CHAO,
          pose: [
            [0, "preso"],
            [1.3, "caida"],
          ],
        },
        { tipo: "clipe", x: 700, y: CLIPE_Y, escala: 1.8, de: 0, ate: 1.3 },
        {
          tipo: "prova",
          x: PROVA_X,
          y: [
            [2.3, -300],
            [3.2, PROVA_TOPO, "sai"],
          ],
        },
        { tipo: "clipe", x: PROVA_X, y: CLIPE_NA_PROVA, escala: 1.4, de: 3.3 },
        {
          tipo: "mao",
          escala: 1.5,
          segura: [
            [0, null],
            [1.3, "clipe"],
            [2.2, null],
          ],
          x: [
            [0.2, 700],
            [2.2, 700],
            [2.3, PROVA_X],
          ],
          y: [
            [0.2, -240],
            [1.3, CLIPE_Y - 75, "sai"],
            [2.2, -300],
            [2.3, -300],
            [3.2, PROVA_TOPO, "sai"],
            [3.4, PROVA_TOPO],
            [4.4, -300, "entra"],
          ],
        },
      ],
      legenda: { texto: "O dono precisou do clipe.", inicio: 0.8 },
      baloes: [],
      sons: [
        { em: 0.1, som: "sinalDaEscola" },
        { em: 1.35, som: "plop" },
        { em: 3.3, som: "clique" },
        { em: 3.32, som: "nhac" },
      ],
    },
    {
      duracao: 6,
      objetos: [
        {
          tipo: "prova",
          x: PROVA_X,
          y: PROVA_TOPO,
          resposta: [
            [0.8, 0],
            [5.4, 1],
          ],
        },
        { tipo: "clipe", x: PROVA_X, y: CLIPE_NA_PROVA, escala: 1.4 },
        { tipo: "rabisco", x: 330, y: CHAO, pose: "parado", olhar: "direita" },
        {
          tipo: "borracha",
          x: 700,
          y: CHAO,
          pose: [
            [0, "caida"],
            [0.9, "bravo"],
            [2, "aponta"],
          ],
          alvo: [-220, -120],
        },
        {
          tipo: "mao",
          segura: "caneta",
          escala: 1.5,
          rotacao: 0.35,
          x: CANETA_NA_PROVA.x,
          y: CANETA_NA_PROVA.y,
        },
      ],
      legenda: null,
      baloes: [{ de: "borracha", texto: "Até a caneta dele é rabisco!", inicio: 2.2, fim: 5.9, x: 680, y: 150, alvo: [710, 224] }],
      sons: [{ em: 1, som: "borracha", valor: 0.25, duracao: 1.6 }, ...sonsDaCaneta({ de: 0.8, ate: 5.2, passo: 0.4 })],
    },
    {
      duracao: 5,
      objetos: [
        { tipo: "prova", x: PROVA_X, y: PROVA_TOPO, resposta: 1 },
        { tipo: "clipe", x: PROVA_X, y: CLIPE_NA_PROVA, escala: 1.4 },
        {
          tipo: "rabisco",
          x: 330,
          y: CHAO,
          pose: [
            [0, "parado"],
            [1.9, "olhaFrente"],
          ],
          olhar: [
            [0, "direita"],
            [1.9, "frente"],
          ],
        },
        {
          tipo: "borracha",
          x: [
            [0.6, 700],
            [1.7, 470],
          ],
          y: [
            [0.6, CHAO],
            [1.15, 190, "sai"],
            [1.7, CHAO - 12, "entra"],
          ],
          pose: [
            [0, "bravo"],
            [0.6, "pula"],
            [1.7, "pousa"],
            [2.1, "bravo"],
          ],
        },
        { tipo: "farelo", x: 470, y: CHAO - 30, de: 1.7, ate: 3.6, quantidade: 18 },
        {
          tipo: "mao",
          segura: "caneta",
          escala: 1.5,
          rotacao: 0.35,
          x: 545,
          y: [
            [0, 255],
            [0.7, -240, "entra"],
          ],
        },
      ],
      legenda: { texto: "...por enquanto.", inicio: 2.9 },
      baloes: [{ de: "rabisco", texto: "!?", inicio: 2, fim: 4.8, x: 330, y: 115, alvo: [330, 174] }],
      sons: [
        { em: 1.7, som: "plop" },
        { em: 1.75, som: "apagar" },
      ],
    },
    {
      duracao: 5,
      objetos: [
        { tipo: "prova", x: PROVA_X, y: PROVA_TOPO, resposta: 1 },
        { tipo: "clipe", x: PROVA_X, y: CLIPE_NA_PROVA, escala: 1.4 },
        { tipo: "estojo", x: 200, y: CHAO, de: 0, ate: 1.3 },
        { tipo: "borracha", x: 510, y: CHAO - 12, pose: "bravo", olharPara: "esquerda" },
        {
          tipo: "rabisco",
          x: [
            [0, 70],
            [1.2, 160],
            [1.3, 200],
            [3.2, 345],
          ],
          y: [
            [0, CHAO],
            [1.3, CHAO],
            [2.25, 140, "sai"],
            [3.2, CHAO - 2, "entra"],
          ],
          pose: [
            [0, "corre"],
            [1.2, "parado"],
            [1.3, "pula"],
            [3.2, "parado"],
          ],
          olhar: "direita",
          segura: [
            [0, null],
            [1.3, "estojo"],
          ],
        },
      ],
      legenda: { texto: "Capítulo 5: A Prova Final", inicio: 1.4, tamanho: 36 },
      baloes: [],
      sons: [
        { em: 1.3, som: "pulo" },
        { em: 3.2, som: "plop" },
        { em: 3.6, som: "folhear" },
      ],
    },
  ],
};
