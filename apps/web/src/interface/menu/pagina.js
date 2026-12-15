import { Rectangle, StackPanel, Control, TextBlock } from "@babylonjs/gui";
import { botao, aoAcionar, FONTE_GUI } from "../componentes.js";
import { CORES } from "../../cena/papel.js";
import { caberNaPagina, medidorDeTexto } from "../texto.js";

const LARGURA_MAXIMA = 1120;
const MARGEM_VERMELHA = 112;
const RECUO = 140;
const TOPO = 26;
const AREA_BOTOES = 112;
const LETRAS_POR_SEGUNDO = 44;
const PAUSA_ENTRE_LINHAS = 0.28;
const ROTULO_PULAR = "pular ▸▸";

function linhaDeTexto(conteudo, { tamanho, cor, topo, altura, esquerda, largura }) {
  const t = new TextBlock();
  t.text = conteudo;
  t.fontFamily = FONTE_GUI;
  t.fontSize = tamanho;
  t.color = cor;
  t.width = `${largura}px`;
  t.height = `${altura}px`;
  t.left = `${esquerda}px`;
  t.top = `${topo}px`;
  t.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
  t.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
  t.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
  t.textVerticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
  t.paddingBottom = `${Math.round(altura * 0.08)}px`;
  return t;
}

function regua(pai, { largura, altura, passo }) {
  for (let y = TOPO + passo; y < altura - AREA_BOTOES + passo * 0.5; y += passo) {
    const linha = new Rectangle();
    linha.width = `${largura - 8}px`;
    linha.height = "2px";
    linha.thickness = 0;
    linha.background = CORES.pauta;
    linha.alpha = 0.75;
    linha.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    linha.top = `${y}px`;
    pai.addControl(linha);
  }
  const margem = new Rectangle();
  margem.width = "3px";
  margem.thickness = 0;
  margem.background = CORES.margem;
  margem.alpha = 0.85;
  margem.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
  margem.left = `${MARGEM_VERMELHA}px`;
  pai.addControl(margem);
}

export function criarPagina(ui, { audio }) {
  const medir = medidorDeTexto(`"${FONTE_GUI}"`);
  const raiz = new Rectangle("pagina");
  raiz.thickness = 0;
  raiz.background = "rgba(30, 22, 15, 0.38)";
  raiz.isVisible = false;
  ui.addControl(raiz);

  const folha = new Rectangle("folhaPagina");
  folha.thickness = 4;
  folha.color = CORES.grafite;
  folha.background = CORES.papel;
  folha.cornerRadius = 10;
  folha.rotation = -0.01;
  folha.shadowColor = "rgba(0, 0, 0, 0.35)";
  folha.shadowOffsetX = 8;
  folha.shadowOffsetY = 10;
  raiz.addControl(folha);

  const conteudo = new Rectangle("conteudoPagina");
  conteudo.thickness = 0;
  folha.addControl(conteudo);

  const barra = new StackPanel("botoesPagina");
  barra.isVertical = false;
  barra.height = "92px";
  barra.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
  barra.top = "-14px";
  folha.addControl(barra);

  const medidas = { largura: LARGURA_MAXIMA, altura: 740 };
  let opcoes = null;
  let escrita = null;
  let principal = null;
  let botoes = [];

  function terminarEscrita() {
    if (!escrita) return;
    for (const { bloco, texto } of escrita.linhas) bloco.text = texto;
    for (const extra of escrita.depois) extra.alpha = 1;
    escrita = null;
    audio.riscar(false);
    if (principal) principal.botao.textBlock.text = principal.rotulo;
  }

  function montar() {
    terminarEscrita();
    conteudo.clearControls();
    barra.clearControls();
    const { largura, altura } = medidas;
    folha.width = `${largura}px`;
    folha.height = `${altura}px`;
    const larguraTexto = largura - RECUO - 46;
    const nota = opcoes.nota;
    const ajuste = caberNaPagina({
      blocos: [{ textos: opcoes.linhas }, { textos: nota ? [nota.texto] : [], escala: 0.86 }],
      linhasFixas: 3 + (nota ? 2 : 0),
      larguraTexto,
      alturaDisponivel: altura - TOPO - AREA_BOTOES,
      medir,
    });
    const { passo, fonte } = ajuste;
    const [linhasHistoria, linhasNota] = ajuste.linhas;
    regua(conteudo, { largura, altura, passo });

    let linha = 0;
    const proxima = (n = 1) => {
      const topo = TOPO + linha * passo;
      linha += n;
      return topo;
    };
    const base = { esquerda: RECUO, largura: larguraTexto };
    conteudo.addControl(
      linhaDeTexto(opcoes.rotulo, { ...base, tamanho: Math.round(passo * 0.6), cor: opcoes.cor, topo: proxima(), altura: passo })
    );
    let tamanhoTitulo = Math.round(passo * 1.4);
    while (tamanhoTitulo > fonte && medir(tamanhoTitulo)(opcoes.titulo) > larguraTexto) tamanhoTitulo -= 2;
    conteudo.addControl(
      linhaDeTexto(opcoes.titulo, { ...base, tamanho: tamanhoTitulo, cor: CORES.tinta, topo: proxima(2), altura: passo * 2 })
    );

    const linhas = linhasHistoria.map((texto) => {
      const bloco = linhaDeTexto("", { ...base, tamanho: fonte, cor: CORES.grafite, topo: proxima(), altura: passo });
      conteudo.addControl(bloco);
      return { bloco, texto };
    });

    const depois = [];
    if (nota) {
      proxima();
      const titulo = linhaDeTexto(nota.titulo, { ...base, tamanho: fonte, cor: opcoes.cor, topo: proxima(), altura: passo });
      depois.push(titulo);
      for (const texto of linhasNota) {
        depois.push(linhaDeTexto(texto, { ...base, tamanho: Math.round(fonte * 0.86), cor: "#555", topo: proxima(), altura: passo }));
      }
      for (const extra of depois) {
        extra.alpha = 0;
        conteudo.addControl(extra);
      }
    }

    principal = null;
    botoes = opcoes.botoes.map((def) => {
      const tamanho = 34;
      const medirBotao = medir(tamanho);
      const texto = Math.max(medirBotao(def.rotulo), def.principal ? medirBotao(ROTULO_PULAR) : 0);
      const larguraBotao = Math.max(220, Math.ceil(texto + 70));
      const b = botao(`pagina-${def.rotulo}`, def.rotulo, {
        largura: larguraBotao,
        altura: 76,
        fundo: def.principal ? "#fff6c9" : "#ffffff",
        tamanho,
      });
      b.paddingLeft = b.paddingRight = "10px";
      aoAcionar(b, () => {
        if (def.principal && escrita) return terminarEscrita();
        def.acao();
      });
      if (def.principal) principal = { botao: b, rotulo: def.rotulo };
      barra.addControl(b);
      return b;
    });

    escrita = { linhas, depois, indice: 0, letras: 0, espera: 0.35 };
    if (principal) principal.botao.textBlock.text = ROTULO_PULAR;
  }

  folha.onPointerClickObservable.add(() => {
    if (escrita) terminarEscrita();
  });

  return {
    raiz,
    get botoes() {
      return botoes;
    },
    get indicePrincipal() {
      return Math.max(0, botoes.indexOf(principal?.botao));
    },
    get escrevendo() {
      return Boolean(escrita);
    },
    mostrar(novas) {
      opcoes = novas;
      montar();
    },
    ajustar({ largura, altura }) {
      medidas.largura = Math.min(LARGURA_MAXIMA, Math.round(largura));
      medidas.altura = Math.round(altura);
      if (opcoes && raiz.isVisible) {
        montar();
        terminarEscrita();
      }
    },
    esconder() {
      terminarEscrita();
      raiz.isVisible = false;
    },
    atualizar(dt) {
      if (!escrita || !raiz.isVisible) return;
      if (escrita.espera > 0) {
        escrita.espera -= dt;
        audio.riscar(false);
        return;
      }
      const atual = escrita.linhas[escrita.indice];
      if (!atual) {
        for (const extra of escrita.depois) extra.alpha = Math.min(1, extra.alpha + dt * 2.5);
        if (escrita.depois.every((e) => e.alpha >= 1)) terminarEscrita();
        else audio.riscar(false);
        return;
      }
      audio.riscar(true);
      escrita.letras += dt * LETRAS_POR_SEGUNDO;
      const n = Math.min(atual.texto.length, Math.floor(escrita.letras));
      atual.bloco.text = atual.texto.slice(0, n);
      if (n >= atual.texto.length) {
        escrita.indice++;
        escrita.letras = 0;
        escrita.espera = PAUSA_ENTRE_LINHAS;
      }
    },
  };
}
