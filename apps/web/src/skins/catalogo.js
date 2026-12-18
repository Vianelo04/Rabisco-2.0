export const CATEGORIAS = ["personagem", "borracha", "tema"];

export const PACOTES = {
  espaco: { id: "espaco", nome: "Espaço" },
  ferias: { id: "ferias", nome: "Férias" },
};

export const PERSONAGEM_PADRAO = {
  id: "rabisco",
  categoria: "personagem",
  nome: "Rabisco",
  pacote: null,
  gratis: true,
  visual: { cabeca: "#fffcf2", cachecol: "#e06666", acessorios: [] },
};

export const BORRACHA_PADRAO = {
  id: "classica",
  categoria: "borracha",
  nome: "Borracha Clássica",
  pacote: null,
  gratis: true,
  visual: { corpo: "#f4a7b9", capa: "#4f7cc4" },
};

export const TEMA_PADRAO = {
  id: "caderno",
  categoria: "tema",
  nome: "Caderno",
  pacote: null,
  gratis: true,
  visual: {
    papel: "#fbf7ea",
    pauta: "#9cc3e6",
    papelQuadriculado: "#f3ecd8",
    grade: "#c9c0a8",
    papelLiso: "#fdfbf4",
    margem: "#e06666",
    mesa: { cena: "#4a3b2b", rasgo: "#4a3a2c" },
    veio: "madeira",
    marcaDagua: null,
  },
};

const ASTRONAUTA = {
  id: "astronauta",
  categoria: "personagem",
  nome: "Astronauta",
  pacote: "espaco",
  gratis: false,
  visual: {
    cabeca: "#e6eeff",
    cachecol: "#ff7043",
    acessorios: [
      {
        forma: "toro",
        cor: "#b8c2d6",
        posicao: [0, 0.19, 0],
        medidas: { diametro: 0.5, espessura: 0.09 },
      },
      {
        forma: "caixa",
        cor: "#8fa0bf",
        posicao: [-0.13, -0.2, 0],
        medidas: { largura: 0.18, altura: 0.3, profundidade: 0.22 },
      },
      {
        forma: "cilindro",
        cor: "#ff7043",
        posicao: [-0.13, -0.39, 0],
        medidas: { diametro: 0.09, altura: 0.09 },
      },
      {
        forma: "cilindro",
        cor: "#8fa0bf",
        posicao: [0, 0.79, 0],
        medidas: { diametro: 0.03, altura: 0.14 },
      },
      {
        forma: "esfera",
        cor: "#ff7043",
        posicao: [0, 0.9, 0],
        medidas: { diametro: 0.09 },
      },
    ],
  },
};

const METEORO = {
  id: "meteoro",
  categoria: "borracha",
  nome: "Borracha Meteoro",
  pacote: "espaco",
  gratis: false,
  visual: { corpo: "#bdb8cc", capa: "#7a62c0", farelo: ["#bdb8cc", "#8f80c4"] },
};

const ESTRELAS = {
  id: "estrelas",
  categoria: "tema",
  nome: "Caderno das Estrelas",
  pacote: "espaco",
  gratis: false,
  visual: {
    papel: "#f4f3fb",
    pauta: "#a9bde6",
    papelQuadriculado: "#eceaf6",
    grade: "#bfb8d8",
    papelLiso: "#f7f6fd",
    margem: "#7e57c2",
    mesa: { cena: "#343b5e", rasgo: "#343b5e" },
    veio: "estrelas",
    marcaDagua: { desenho: "estrelas", opacidade: 0.06 },
  },
};

const FERIAS_BONECO = {
  id: "rabisco-de-ferias",
  categoria: "personagem",
  nome: "Rabisco de Férias",
  pacote: "ferias",
  gratis: false,
  visual: {
    cabeca: "#fffcf2",
    cachecol: "#2bb3a8",
    acessorios: [
      {
        forma: "cilindro",
        cor: "#e9c46a",
        posicao: [0, 0.66, 0],
        medidas: { diametro: 0.7, altura: 0.09 },
      },
      {
        forma: "cilindro",
        cor: "#e9c46a",
        posicao: [0, 0.78, 0],
        medidas: { diametro: 0.36, altura: 0.16 },
      },
      {
        forma: "cilindro",
        cor: "#ff7b6b",
        posicao: [0, 0.72, 0],
        medidas: { diametro: 0.38, altura: 0.09 },
      },
    ],
  },
};

const PICOLE = {
  id: "picole",
  categoria: "borracha",
  nome: "Borracha Picolé",
  pacote: "ferias",
  gratis: false,
  visual: { corpo: "#ffab5a", capa: "#258a7d", farelo: ["#ffab5a", "#ffd6a5"] },
};

const CADERNO_DE_FERIAS = {
  id: "caderno-de-ferias",
  categoria: "tema",
  nome: "Caderno de Férias",
  pacote: "ferias",
  gratis: false,
  visual: {
    papel: "#fdf3e1",
    pauta: "#7fcfd8",
    papelQuadriculado: "#f7ebd5",
    grade: "#c9bc9c",
    papelLiso: "#fefaf0",
    margem: "#ff7b6b",
    mesa: { cena: "#2a404f", rasgo: "#2a404f" },
    veio: "ondas",
    marcaDagua: { desenho: "conchas", opacidade: 0.06 },
  },
};

export const SKINS = [
  PERSONAGEM_PADRAO,
  ASTRONAUTA,
  FERIAS_BONECO,
  BORRACHA_PADRAO,
  METEORO,
  PICOLE,
  TEMA_PADRAO,
  ESTRELAS,
  CADERNO_DE_FERIAS,
];

export const PADROES = {
  personagem: PERSONAGEM_PADRAO,
  borracha: BORRACHA_PADRAO,
  tema: TEMA_PADRAO,
};

export function skinPorId(id, catalogo = SKINS) {
  return catalogo.find((s) => s.id === id) ?? null;
}

export function skinsDaCategoria(categoria, catalogo = SKINS) {
  return catalogo.filter((s) => s.categoria === categoria);
}

export function skinsDoPacote(pacote, catalogo = SKINS) {
  return catalogo.filter((s) => s.pacote === pacote);
}
