export const CATEGORIAS = ["personagem", "borracha", "tema"];

export const PACOTES = {
  espaco: { id: "espaco", nome: "Espaço" },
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
    cabeca: "#eef3ff",
    cachecol: "#ff7043",
    acessorios: [
      {
        forma: "toro",
        cor: "#b8c2d6",
        posicao: [0, 0.42, 0],
        rotacao: [Math.PI / 2, 0, 0],
        medidas: { diametro: 0.66, espessura: 0.05 },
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
        medidas: { diametro: 0.09, altura: 0.08 },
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
    marcaDagua: { desenho: "estrelas", opacidade: 0.08 },
  },
};

export const SKINS = [PERSONAGEM_PADRAO, ASTRONAUTA, BORRACHA_PADRAO, METEORO, TEMA_PADRAO, ESTRELAS];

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
