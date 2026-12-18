import { Rectangle, Control, TextBlock } from "@babylonjs/gui";
import { texto, botao, aoAcionar, FONTE_GUI } from "../componentes.js";
import { CORES } from "../../cena/papel.js";
import { DIFICULDADES } from "../../nucleo/dificuldades.js";
import { formatarTempoPreciso } from "../../nucleo/tempo.js";
import { mecanicaDoCapitulo } from "../../mecanicas/index.js";
import { aberturaConcluida, destinoAoAbrirCapitulo } from "../../app/fluxo.js";

const LARGURA = 680;
const RESERVADO = 226;
const ESQUERDA_TEXTO = 112;

function rotulo(alinhamento) {
  const t = new TextBlock();
  t.fontFamily = FONTE_GUI;
  t.horizontalAlignment = alinhamento;
  t.textHorizontalAlignment = alinhamento;
  return t;
}

function cartao(capitulo) {
  const b = botao(`cap-${capitulo.id}`, "", { largura: LARGURA, altura: 120, fundo: "#ffffff" });
  b.paddingTop = "10px";
  const aba = new Rectangle("aba");
  aba.width = "18px";
  aba.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
  aba.thickness = 0;
  aba.background = capitulo.cor ?? CORES.tinta;
  b.addControl(aba);

  const esquerda = Control.HORIZONTAL_ALIGNMENT_LEFT;
  const direita = Control.HORIZONTAL_ALIGNMENT_RIGHT;
  const partes = {
    numero: rotulo(Control.HORIZONTAL_ALIGNMENT_CENTER),
    titulo: rotulo(esquerda),
    detalhe: rotulo(esquerda),
    cantoTopo: rotulo(direita),
    cantoValor: rotulo(direita),
  };
  partes.numero.horizontalAlignment = esquerda;
  partes.numero.text = `${capitulo.numero}`;
  partes.numero.color = capitulo.cor ?? CORES.tinta;
  partes.numero.width = "84px";
  partes.numero.left = "24px";
  partes.titulo.text = capitulo.titulo;
  partes.titulo.color = CORES.grafite;
  for (const t of [partes.titulo, partes.detalhe]) {
    t.left = `${ESQUERDA_TEXTO}px`;
    t.width = `${LARGURA - ESQUERDA_TEXTO - 200}px`;
  }
  for (const t of [partes.cantoTopo, partes.cantoValor]) {
    t.left = "-22px";
    t.width = "200px";
  }
  partes.titulo.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
  partes.cantoTopo.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
  partes.detalhe.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
  partes.cantoValor.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
  Object.values(partes).forEach((t) => b.addControl(t));
  return { b, partes };
}

function dimensionar({ b, partes }, altura) {
  const visivel = altura - 10;
  const px = (n) => `${Math.round(n)}px`;
  const limite = (n, min, max) => Math.round(Math.max(min, Math.min(max, n)));
  const tamanhos = {
    numero: limite(visivel * 0.62, 40, 76),
    titulo: limite(visivel * 0.31, 24, 38),
    detalhe: limite(visivel * 0.22, 17, 26),
    cantoTopo: limite(visivel * 0.2, 16, 24),
    cantoValor: limite(visivel * 0.3, 22, 36),
  };
  b.height = px(altura);
  for (const [nome, tamanho] of Object.entries(tamanhos)) {
    partes[nome].fontSize = tamanho;
    partes[nome].height = px(tamanho * 1.3);
  }
  const folga = Math.max(4, visivel * 0.08);
  partes.titulo.top = partes.cantoTopo.top = px(folga);
  partes.detalhe.top = partes.cantoValor.top = px(-folga);
}

export function montarTelaCapitulos({ novaTela, navegaveis, mostrar, ir, audio, capitulos, fases, progresso, alturaDoPainel }) {
  const tela = novaTela("capitulos");
  tela.addControl(texto("Capítulos", 72, CORES.tinta));
  const sub = texto("", 26, "#555");
  tela.addControl(sub);

  const cartoes = capitulos.map((capitulo) => {
    const c = { ...cartao(capitulo), capitulo, liberado: false };
    aoAcionar(c.b, () => {
      if (!c.liberado) {
        audio.erro();
        sub.text = "complete o capítulo anterior para abrir este";
        return;
      }
      ir(destinoAoAbrirCapitulo(capitulo.id, aberturaConcluida(capitulos, progresso)));
    });
    tela.addControl(c.b);
    return c;
  });

  const voltar = aoAcionar(botao("voltarCapitulos", "← dificuldade", { largura: 240, altura: 60, fundo: "#ffffff", tamanho: 30 }), () =>
    mostrar("dificuldade")
  );
  tela.addControl(voltar);

  function atualizar() {
    const dif = DIFICULDADES[progresso.dificuldade] ?? DIFICULDADES.medio;
    sub.text = `dificuldade: ${dif.nome}`;
    const altura = Math.max(72, Math.min(140, Math.floor((alturaDoPainel() - RESERVADO) / Math.max(1, cartoes.length))));
    for (const c of cartoes) {
      const resumo = progresso.resumoDoCapitulo(fases, c.capitulo.id, dif.id);
      const mecanica = mecanicaDoCapitulo(c.capitulo);
      c.liberado = resumo.liberado;
      dimensionar(c, altura);
      c.b.alpha = resumo.liberado ? 1 : 0.5;
      c.partes.detalhe.color = "#666";
      c.partes.detalhe.text = `${mecanica.nome}  ·  ${resumo.concluidas}/${resumo.total} fases`;
      const novo = resumo.liberado && resumo.concluidas === 0 && !progresso.aberturaVista(c.capitulo.id);
      if (!resumo.liberado) {
        c.partes.cantoTopo.text = "trancado";
        c.partes.cantoTopo.color = "#777";
        c.partes.cantoValor.text = "🔒";
        c.partes.cantoValor.color = CORES.grafite;
      } else if (novo) {
        c.partes.cantoTopo.text = "novo capítulo!";
        c.partes.cantoTopo.color = CORES.margem;
        c.partes.cantoValor.text = "";
      } else {
        c.partes.cantoTopo.text = "melhor tempo";
        c.partes.cantoTopo.color = "#777";
        c.partes.cantoValor.text = resumo.tempoTotal == null ? "—" : formatarTempoPreciso(resumo.tempoTotal);
        c.partes.cantoValor.color = resumo.tempoTotal == null ? "#999" : "#c98a00";
      }
    }
  }

  navegaveis.capitulos = () => {
    atualizar();
    const liberados = cartoes.filter((c) => c.liberado);
    return {
      botoes: [...liberados.map((c) => c.b), voltar],
      inicial: Math.max(0, liberados.length - 1),
      voltar: () => mostrar("dificuldade"),
    };
  };

  return { atualizar };
}
