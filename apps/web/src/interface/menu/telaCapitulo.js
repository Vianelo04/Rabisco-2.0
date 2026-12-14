import { Rectangle, StackPanel, Control, TextBlock } from "@babylonjs/gui";
import { texto, botao, aoAcionar, FONTE_GUI } from "../componentes.js";
import { CORES } from "../../cena/papel.js";
import { DIFICULDADES } from "../../nucleo/dificuldades.js";
import { formatarTempoPreciso } from "../../nucleo/tempo.js";
import { obterMecanica } from "../../mecanicas/index.js";
import { destinoAoJogar, nomeDaFase } from "../../app/fluxo.js";
import { quebrarLinhas, medidorDeTexto } from "../texto.js";

const LARGURA = 720;
const COLUNA_ESQUERDA = 300;
const COLUNA_DIREITA = 396;
const RESERVADO = 214;

function alturaDoBloco(tamanho, linhas) {
  return Math.ceil(tamanho * 1.32 * linhas + 4);
}

function bloco(conteudo, tamanho, cor, largura, linhas = 1) {
  const t = new TextBlock();
  t.text = conteudo;
  t.fontFamily = FONTE_GUI;
  t.fontSize = tamanho;
  t.color = cor;
  t.width = `${largura}px`;
  t.height = `${alturaDoBloco(tamanho, linhas)}px`;
  t.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
  t.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
  return t;
}

function linhaDeFase(cor) {
  const b = botao("fase", "", { largura: COLUNA_DIREITA, altura: 90, fundo: "#ffffff", tamanho: 30 });
  b.paddingTop = "8px";
  const nome = new TextBlock();
  const sub = new TextBlock();
  const icone = new TextBlock();
  for (const t of [nome, sub, icone]) {
    t.fontFamily = FONTE_GUI;
    b.addControl(t);
  }
  for (const t of [nome, sub]) {
    t.horizontalAlignment = t.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    t.left = "22px";
    t.width = `${COLUNA_DIREITA - 100}px`;
  }
  nome.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
  sub.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
  nome.color = CORES.grafite;
  icone.horizontalAlignment = icone.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
  icone.width = "70px";
  icone.left = "-16px";
  icone.color = cor;
  return { b, nome, sub, icone };
}

export function montarTelaCapitulo({ novaTela, navegaveis, mostrar, ir, capitulos, fases, progresso, alturaDoPainel, abrirRanking }) {
  const medir = medidorDeTexto(`"${FONTE_GUI}"`);
  const tela = novaTela("capitulo");
  const cabecalho = texto("", 28, CORES.tinta);
  tela.addControl(cabecalho);
  const titulo = texto("", 50, CORES.tinta);
  titulo.height = "70px";
  tela.addControl(titulo);

  const corpo = new Rectangle("corpoCapitulo");
  corpo.width = `${LARGURA}px`;
  corpo.thickness = 0;
  tela.addControl(corpo);
  const esquerda = new StackPanel("historiaCapitulo");
  esquerda.width = `${COLUNA_ESQUERDA}px`;
  esquerda.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
  esquerda.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
  corpo.addControl(esquerda);
  const direita = new StackPanel("fasesCapitulo");
  direita.width = `${COLUNA_DIREITA}px`;
  direita.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
  direita.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
  corpo.addControl(direita);

  const rodape = new StackPanel("rodapeCapitulo");
  rodape.isVertical = false;
  rodape.height = "74px";
  tela.addControl(rodape);
  const opcoesRodape = { largura: 230, altura: 64, fundo: "#ffffff", tamanho: 30 };
  const voltar = aoAcionar(botao("voltarCapitulo", "← capítulos", opcoesRodape), () => mostrar("capitulos"));
  const ranking = aoAcionar(botao("rankingCapitulo", "ranking", { ...opcoesRodape, largura: 200 }), () => abrirRanking(atual?.rankingFase));
  for (const b of [voltar, ranking]) {
    b.paddingLeft = b.paddingRight = "10px";
    rodape.addControl(b);
  }

  let atual = null;

  function montarHistoria(capitulo, altura) {
    esquerda.clearControls();
    const mecanica = obterMecanica(capitulo.mecanica);
    for (let tamanho = 23; tamanho >= 15; tamanho--) {
      const historia = capitulo.historia.flatMap((l) => quebrarLinhas(l, COLUNA_ESQUERDA - 6, medir(tamanho)));
      const descricao = quebrarLinhas(mecanica.descricao ?? "", COLUNA_ESQUERDA - 6, medir(tamanho - 1));
      const total =
        alturaDoBloco(tamanho, historia.length) +
        14 +
        alturaDoBloco(20, 1) +
        alturaDoBloco(30, 1) +
        alturaDoBloco(tamanho - 1, descricao.length);
      if (total > altura && tamanho > 15) continue;
      esquerda.addControl(bloco(historia.join("\n"), tamanho, "#555", COLUNA_ESQUERDA, historia.length));
      const espaco = new Rectangle();
      espaco.height = "14px";
      espaco.thickness = 0;
      esquerda.addControl(espaco);
      esquerda.addControl(bloco("mecânica do capítulo", 20, "#888", COLUNA_ESQUERDA));
      esquerda.addControl(bloco(`✎ ${mecanica.nome}`, 30, capitulo.cor ?? CORES.tinta, COLUNA_ESQUERDA));
      esquerda.addControl(bloco(descricao.join("\n"), tamanho - 1, CORES.grafite, COLUNA_ESQUERDA, descricao.length));
      return total;
    }
    return altura;
  }

  function montarFases(capitulo, resumo, altura) {
    direita.clearControls();
    const dif = progresso.dificuldade;
    const alturaLinha = Math.max(62, Math.min(98, Math.floor(altura / Math.max(1, resumo.fases.length))));
    const linhas = resumo.fases.map(({ def, indice, liberada }, i) => {
      const linha = linhaDeFase(capitulo.cor ?? CORES.tinta);
      const visivel = alturaLinha - 8;
      linha.b.height = `${alturaLinha}px`;
      const tamanhoNome = Math.round(Math.max(22, Math.min(32, visivel * 0.38)));
      const tamanhoSub = Math.round(Math.max(16, Math.min(22, visivel * 0.26)));
      linha.nome.fontSize = tamanhoNome;
      linha.sub.fontSize = tamanhoSub;
      linha.icone.fontSize = Math.round(Math.max(26, Math.min(40, visivel * 0.46)));
      linha.nome.height = `${Math.round(tamanhoNome * 1.3)}px`;
      linha.sub.height = `${Math.round(tamanhoSub * 1.3)}px`;
      linha.nome.top = `${Math.round(visivel * 0.06)}px`;
      linha.sub.top = `${-Math.round(visivel * 0.08)}px`;
      linha.nome.text = `${i + 1}. ${nomeDaFase(def)}`;
      const recorde = progresso.recorde(def.id, dif);
      linha.sub.text = !liberada ? "complete a anterior" : recorde != null ? `recorde ${formatarTempoPreciso(recorde)}` : "ainda sem tempo";
      linha.sub.color = recorde != null ? "#c98a00" : "#777";
      linha.icone.text = liberada ? "▶" : "🔒";
      linha.b.alpha = liberada ? 1 : 0.5;
      aoAcionar(linha.b, () => {
        if (liberada) ir(destinoAoJogar(fases, indice, (id) => progresso.aberturaVista(id)));
      });
      direita.addControl(linha.b);
      return { ...linha, liberada, indice };
    });
    return { linhas, altura: alturaLinha * linhas.length };
  }

  let escolhido = null;

  function construir() {
    const capitulo = capitulos.find((c) => c.id === escolhido) ?? capitulos[0];
    const dif = DIFICULDADES[progresso.dificuldade] ?? DIFICULDADES.medio;
    const resumo = progresso.resumoDoCapitulo(fases, capitulo.id, dif.id);
    const altura = alturaDoPainel() - RESERVADO;
    cabecalho.text = `Capítulo ${capitulo.numero}  ·  ${resumo.concluidas}/${resumo.total} fases  ·  ${dif.nome}`;
    cabecalho.color = capitulo.cor ?? CORES.tinta;
    titulo.text = capitulo.titulo;
    let tamanhoTitulo = 50;
    while (tamanhoTitulo > 30 && medir(tamanhoTitulo)(capitulo.titulo) > LARGURA - 20) tamanhoTitulo -= 2;
    titulo.fontSize = tamanhoTitulo;
    const alturaHistoria = montarHistoria(capitulo, altura);
    const { linhas, altura: alturaFases } = montarFases(capitulo, resumo, altura);
    corpo.height = `${Math.min(altura, Math.max(alturaHistoria, alturaFases) + 8)}px`;
    const proxima = linhas.find((l) => l.indice === resumo.proxima);
    atual = { capitulo, linhas, proxima, rankingFase: fases[resumo.proxima ?? linhas[0]?.indice]?.id };
  }

  navegaveis.capitulo = () => {
    construir();
    const liberadas = atual.linhas.filter((l) => l.liberada).map((l) => l.b);
    return {
      botoes: [...liberadas, voltar, ranking],
      inicial: Math.max(0, liberadas.indexOf(atual.proxima?.b)),
      voltar: () => mostrar("capitulos"),
    };
  };

  return {
    abrir(capituloId) {
      escolhido = capituloId;
    },
    get capituloAtual() {
      return escolhido;
    },
  };
}
