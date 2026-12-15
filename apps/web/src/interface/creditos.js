export const AUTOR = {
  nome: "João Pedro Vianelo Saçço",
  github: "Vianelo04",
  papel: "criação, programação, design de fases e direção do Rabisco 2.0",
};

export const EQUIPE_DA_VERSAO_1 = [
  { nome: "João Pedro Vianelo Saçço", parte: "estrutura do projeto, menu, dificuldades e regras da partida" },
  { nome: "João Pedro Maniezzi", parte: "personagem, desenho de plataformas, som e fase Português" },
  { nome: "Lucas Haddad", parte: "visual do caderno, Borracha, obstáculos, HUD e fase Matemática" },
  { nome: "Arthur Falcetti", parte: "objetos temáticos e fases Ciências e Desenhos" },
];

export const SECOES_DOS_CREDITOS = [
  {
    titulo: "A ideia",
    paragrafos: [
      "Todo estudante já rabiscou um bonequinho na margem do caderno no meio de uma aula. No Rabisco, esse bonequinho ganha vida.",
      "A vilã é a Borracha, que apaga tudo o que encontra pela frente. Para fugir dela, o bonequinho desenha o próprio caminho com a caneta: pontes e rampas, página por página.",
      "Cada fase é uma matéria da escola, e as últimas páginas são os desenhos do dono do caderno.",
    ],
  },
  {
    titulo: "Como começou",
    paragrafos: [
      "O Rabisco nasceu em novembro de 2026 como trabalho da faculdade, na disciplina de desenvolvimento de jogos, feito com a ferramenta BabylonJS.",
      "O jogo foi apresentado em sala nos dias 24 e 25 de novembro de 2026. A versão 1.0 foi feita em grupo:",
    ],
    equipe: EQUIPE_DA_VERSAO_1,
  },
  {
    titulo: "A continuação",
    paragrafos: [
      "Depois da entrega, João Pedro seguiu com o Rabisco 2.0 como projeto próprio: uma continuação com melhorias e mais conteúdo.",
      "Vieram correções de bugs, capítulos que contam uma história, cada um com uma mecânica nova, dificuldades rebalanceadas, ranking online mundial e nacional e suporte a celular.",
    ],
  },
  {
    titulo: "Como foi feito",
    itens: [
      "BabylonJS 9 para o 3D no navegador",
      "física Havok",
      "Babylon GUI nos menus e no HUD",
      "texturas do papel e dos rabiscos desenhadas por código em canvas",
      "sons e música sintetizados com Web Audio, sem nenhum arquivo de áudio",
      "Vite para montar o jogo",
      "ranking com API própria em Node.js, Fastify e SQLite",
    ],
  },
  {
    titulo: "Obrigado por jogar!",
    paragrafos: [
      "Se você chegou até aqui, o bonequinho agradece: cada traço que você desenhou ajudou a salvar o caderno.",
      "Agora é com você: volte às páginas, bata o seu tempo e deixe o seu nome no ranking.",
    ],
  },
];
