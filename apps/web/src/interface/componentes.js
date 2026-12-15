import { Button, TextBlock } from "@babylonjs/gui";
import { CORES } from "../cena/papel.js";
import { alturaIdealDaInterface, telaCompacta } from "./toque/aparelho.js";
import { folhaAberta, fecharFolhaDoTopo } from "./folhas/folha.js";
import { tocarClique } from "./som.js";

export const FONTE_GUI = "Patrick Hand";

const INTERVALO_ENTRE_ACOES = 280;
const ESPERA_AO_TROCAR_TELA = 320;
let ultimaAcao = -Infinity;

export function texto(conteudo, tamanho, cor = CORES.grafite) {
  const t = new TextBlock();
  t.text = conteudo;
  t.fontFamily = FONTE_GUI;
  t.fontSize = tamanho;
  t.color = cor;
  t.height = `${Math.round(tamanho * 1.35)}px`;
  t.width = 1;
  return t;
}

function escurecer(hex, fator = 0.86) {
  const n = parseInt(hex.slice(1), 16);
  const canal = (deslocamento) => Math.round(((n >> deslocamento) & 255) * fator);
  return `rgb(${canal(16)}, ${canal(8)}, ${canal(0)})`;
}

export function botao(nome, rotulo, { largura = 300, altura = 70, fundo = "#fff6c9", tamanho = 36 } = {}) {
  const b = Button.CreateSimpleButton(nome, rotulo);
  b.width = `${largura}px`;
  b.height = `${altura}px`;
  b.color = CORES.grafite;
  b.background = fundo;
  b.thickness = 4;
  b.cornerRadius = 14;
  b.fontFamily = FONTE_GUI;
  b.fontSize = tamanho;
  b.paddingTop = "12px";
  b.shadowColor = "rgba(43, 43, 43, 0.35)";

  const estado = { sobre: false, apertado: false, foco: false };
  const apertado = escurecer(fundo);
  const aplicar = () => {
    const escala = estado.apertado ? 0.94 : estado.sobre || estado.foco ? 1.06 : 1;
    b.scaleX = b.scaleY = escala;
    b.background = estado.apertado ? apertado : fundo;
    b.color = estado.foco ? CORES.tinta : CORES.grafite;
    b.thickness = estado.foco ? 6 : 4;
    b.shadowOffsetX = estado.apertado ? 0 : 3;
    b.shadowOffsetY = estado.apertado ? 0 : 4;
  };
  b.pointerEnterAnimation = () => {
    estado.sobre = true;
    aplicar();
  };
  b.pointerOutAnimation = () => {
    estado.sobre = false;
    estado.apertado = false;
    aplicar();
  };
  b.pointerDownAnimation = () => {
    estado.apertado = true;
    aplicar();
  };
  b.pointerUpAnimation = () => {
    estado.apertado = false;
    aplicar();
  };
  b.destacar = (sim) => {
    estado.foco = sim;
    aplicar();
  };
  b.acionar = () => {};
  aplicar();
  return b;
}

export function aoAcionar(b, acao) {
  b.acionar = () => {
    const agora = performance.now();
    if (!b.isVisible || folhaAberta() || agora - ultimaAcao < INTERVALO_ENTRE_ACOES) return;
    ultimaAcao = agora;
    tocarClique();
    acao();
  };
  b.onPointerClickObservable.add(() => b.acionar());
  return b;
}

export function criarNavegacao(entrada) {
  let botoes = [];
  let indice = -1;
  let inicial = 0;
  let voltar = null;
  let desde = 0;

  const destacar = (i) => {
    botoes[indice]?.destacar(false);
    indice = i;
    botoes[indice]?.destacar(true);
  };

  return {
    definir(lista, opcoes = {}) {
      destacar(-1);
      botoes = lista;
      inicial = Math.min(opcoes.inicial ?? 0, Math.max(0, botoes.length - 1));
      voltar = opcoes.voltar ?? null;
      desde = performance.now();
      if (botoes.length && !entrada.toque) destacar(inicial);
    },
    mover(passo) {
      if (!botoes.length || folhaAberta()) return false;
      destacar(indice < 0 ? inicial : (indice + passo + botoes.length) % botoes.length);
      return true;
    },
    confirmar() {
      if (!botoes.length || folhaAberta() || performance.now() - desde < ESPERA_AO_TROCAR_TELA) return false;
      (botoes[indice] ?? botoes[inicial]).acionar();
      return true;
    },
    voltar() {
      if (folhaAberta()) return fecharFolhaDoTopo();
      if (!voltar || performance.now() - desde < ESPERA_AO_TROCAR_TELA) return false;
      voltar();
      return true;
    },
  };
}

export function escalarInterface(ui, { larguraMinima = 1000, aoMudar } = {}) {
  const scene = ui.getScene();
  const motor = scene.getEngine();
  const ajustar = () => {
    const largura = window.innerWidth;
    const altura = window.innerHeight;
    ui.idealHeight = alturaIdealDaInterface({ largura, altura, larguraMinima });
    aoMudar?.(telaCompacta(altura));
  };
  const observador = motor.onResizeObservable.add(ajustar);
  scene.onDisposeObservable.addOnce(() => motor.onResizeObservable.remove(observador));
  ajustar();
}
