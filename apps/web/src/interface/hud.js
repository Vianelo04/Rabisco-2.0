import { AdvancedDynamicTexture, Rectangle, StackPanel, Control } from "@babylonjs/gui";
import { CORES } from "../cena/papel.js";
import { formatarTempo } from "../nucleo/tempo.js";
import { texto, botao, criarNavegacao, escalarInterface } from "./componentes.js";

const DICAS = {
  teclado: "segure o botão esquerdo para desenhar  ·  Z desfaz  ·  R recomeça  ·  ESC pausa  ·  M som",
  toque: "arraste o dedo na página para desenhar",
  controle: "use o mouse para desenhar  ·  A pula  ·  X desfaz  ·  START pausa",
};
const TROCA_DE_PINCEL = { teclado: "Q troca", toque: "toque ● para trocar", controle: "Y troca" };

function painelDeTela(nome, fundo = "rgba(251, 247, 234, 0.9)") {
  const ret = new Rectangle(nome);
  ret.width = 1;
  ret.height = 1;
  ret.thickness = 0;
  ret.background = fundo;
  const pilha = new StackPanel();
  pilha.verticalAlignment = Control.VERTICAL_ALIGNMENT_CENTER;
  ret.addControl(pilha);
  return { fundo: ret, pilha };
}

export class Hud {
  constructor(scene, info, entrada) {
    this.ui = AdvancedDynamicTexture.CreateFullscreenUI("hud", true, scene);
    escalarInterface(this.ui);
    this.entrada = entrada;
    this.navegacao = criarNavegacao(entrada);
    this._tempoAviso = 0;
    this._pulso = 0;
    this._pincel = null;

    this._montarJogo(info);
    this._montarPausa();
    this._montarFim();
    this.mostrar("jogo");

    const pararDeOuvir = entrada.aoMudarModo(() => this._atualizarDicas());
    scene.onDisposeObservable.addOnce(pararDeOuvir);
    this._atualizarDicas();
  }

  _montarJogo(info) {
    const jogo = new Rectangle("hudJogo");
    jogo.thickness = 0;
    jogo.isPointerBlocker = false;
    this.ui.addControl(jogo);
    this.telaJogo = jogo;

    const caixa = new StackPanel();
    caixa.width = "320px";
    caixa.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    caixa.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    caixa.left = "28px";
    caixa.top = "18px";
    jogo.addControl(caixa);
    this.rotuloTinta = texto("tinta", 34);
    this.rotuloTinta.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    caixa.addControl(this.rotuloTinta);
    const barra = new Rectangle("barraTinta");
    barra.width = "300px";
    barra.height = "28px";
    barra.thickness = 4;
    barra.color = CORES.grafite;
    barra.cornerRadius = 10;
    barra.background = "#fbf7ea";
    barra.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    caixa.addControl(barra);
    this.preenchimento = new Rectangle("tinta");
    this.preenchimento.thickness = 0;
    this.preenchimento.background = CORES.tinta;
    this.preenchimento.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.preenchimento.width = 1;
    barra.addControl(this.preenchimento);
    this.barra = barra;

    const canto = (conteudo, tamanho, cor, topo) => {
      const t = texto(conteudo, tamanho, cor);
      t.width = "460px";
      t.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
      t.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
      t.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
      t.left = "-28px";
      t.top = topo;
      jogo.addControl(t);
      return t;
    };
    this.info = canto("", 34, CORES.grafite, "18px");
    this.vidas = canto("", 40, CORES.margem, "62px");
    canto(`${info.titulo} · ${info.dificuldade}`, 26, "#777", "112px");

    this.alerta = texto("◀ BORRACHA!", 54, CORES.margem);
    this.alerta.width = "360px";
    this.alerta.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.alerta.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.alerta.left = "24px";
    this.alerta.outlineColor = "#fbf7ea";
    this.alerta.outlineWidth = 8;
    this.alerta.isVisible = false;
    jogo.addControl(this.alerta);

    this.textoAviso = texto("", 64, CORES.tinta);
    this.textoAviso.verticalAlignment = Control.VERTICAL_ALIGNMENT_TOP;
    this.textoAviso.top = "150px";
    this.textoAviso.outlineColor = "#fbf7ea";
    this.textoAviso.outlineWidth = 8;
    this.textoAviso.alpha = 0;
    jogo.addControl(this.textoAviso);

    this.rotuloPincel = texto("", 26, CORES.tinta);
    this.rotuloPincel.textHorizontalAlignment = Control.HORIZONTAL_ALIGNMENT_LEFT;
    this.rotuloPincel.isVisible = false;
    caixa.addControl(this.rotuloPincel);

    this.dica = texto("", 26, "#5a5a5a");
    this.dica.verticalAlignment = Control.VERTICAL_ALIGNMENT_BOTTOM;
    this.dica.top = "-14px";
    jogo.addControl(this.dica);
  }

  _atualizarDicas() {
    const modo = this.entrada.modo;
    this.dica.text = DICAS[modo] ?? DICAS.teclado;
    if (this._pincel) this.rotuloPincel.text = `● ${this._pincel.nome}  (${TROCA_DE_PINCEL[modo] ?? TROCA_DE_PINCEL.teclado})`;
  }

  _montarPausa() {
    const { fundo, pilha } = painelDeTela("pausa");
    pilha.addControl(texto("Pausa", 110, CORES.tinta));
    this.botaoContinuar = botao("continuar", "continuar");
    this.botaoReiniciar = botao("reiniciar", "recomeçar fase");
    this.botaoMenuPausa = botao("menuPausa", "voltar ao caderno", { fundo: "#ffffff" });
    [this.botaoContinuar, this.botaoReiniciar, this.botaoMenuPausa].forEach((b) => pilha.addControl(b));
    this.ui.addControl(fundo);
    this.telaPausa = fundo;
  }

  _montarFim() {
    const { fundo, pilha } = painelDeTela("fim");
    this.tituloFim = texto("", 110, CORES.tinta);
    this.subtituloFim = texto("", 38);
    this.resumo = texto("", 40, CORES.grafite);
    this.resumo.paddingTop = "10px";
    this.recordeFim = texto("", 34, "#c98a00");
    this.botaoPrincipal = botao("principal", "");
    this.botaoMenuFim = botao("menuFim", "voltar ao caderno", { fundo: "#ffffff" });
    [this.tituloFim, this.subtituloFim, this.resumo, this.recordeFim, this.botaoPrincipal, this.botaoMenuFim].forEach((c) =>
      pilha.addControl(c)
    );
    this.ui.addControl(fundo);
    this.telaFim = fundo;
  }

  mostrar(qual) {
    this.telaJogo.isVisible = qual === "jogo";
    this.telaPausa.isVisible = qual === "pausa";
    this.telaFim.isVisible = qual === "fim";
    this._aparecerFim = false;
    const botoes = {
      pausa: [this.botaoContinuar, this.botaoReiniciar, this.botaoMenuPausa],
      fim: [this.botaoPrincipal, this.botaoMenuFim],
    };
    this.navegacao.definir(botoes[qual] ?? []);
  }

  mostrarFim(o) {
    this.telaFim.background = o.venceu ? "rgba(251, 247, 234, 0)" : "rgba(251, 247, 234, 0.88)";
    this.tituloFim.text = o.titulo;
    this.tituloFim.color = o.venceu ? CORES.tinta : CORES.margem;
    this.subtituloFim.text = o.subtitulo;
    this.resumo.text = o.resumo;
    this.recordeFim.text = o.recorde ?? "";
    this.botaoPrincipal.textBlock.text = o.botao;
    this.mostrar("fim");
    this.telaFim.alpha = 0;
    this._aparecerFim = true;
  }

  mostrarPincel(pincel, comTroca) {
    this._pincel = pincel;
    this.rotuloPincel.isVisible = comTroca;
    this.rotuloPincel.color = pincel.cor;
    this._atualizarDicas();
  }

  aviso(msg, duracao = 1.4) {
    this.textoAviso.text = msg;
    this._tempoAviso = duracao;
  }

  alertarBorracha(visivel) {
    this.alerta.isVisible = visivel;
    if (visivel) this.alerta.alpha = 0.55 + Math.abs(Math.sin(this._pulso * 6)) * 0.45;
  }

  atualizar(jogo, dt) {
    this._pulso += dt;
    const pct = Math.max(0, jogo.tinta / jogo.tintaMax);
    this.preenchimento.width = pct;
    const pouca = pct < 0.25;
    this.preenchimento.background = pouca ? CORES.margem : CORES.tinta;
    this.barra.scaleX = this.barra.scaleY = pouca ? 1 + Math.abs(Math.sin(this._pulso * 5)) * 0.04 : 1;
    this.rotuloTinta.text = `tinta ${Math.floor(jogo.tinta)}`;
    this.info.text = `tempo ${formatarTempo(jogo.tempo)}`;
    this.vidas.text = "vidas " + "♥ ".repeat(Math.max(0, jogo.vidas)) + "♡ ".repeat(Math.max(0, jogo.vidasMax - jogo.vidas));

    this._tempoAviso -= dt;
    this.textoAviso.alpha = Math.max(0, Math.min(1, this._tempoAviso * 2.5));
    if (this._aparecerFim) this.telaFim.alpha = Math.min(1, this.telaFim.alpha + dt * 2);
  }
}
