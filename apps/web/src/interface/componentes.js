import { Button, TextBlock } from "@babylonjs/gui";
import { CORES } from "../cena/papel.js";

export const FONTE_GUI = "Patrick Hand";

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
  b.pointerEnterAnimation = () => (b.scaleX = b.scaleY = 1.06);
  b.pointerOutAnimation = () => (b.scaleX = b.scaleY = 1);
  return b;
}
