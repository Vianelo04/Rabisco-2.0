import { tocarClique } from "../som.js";

const abertas = [];
let contador = 0;

const FOCAVEIS = [
  "button:not([disabled])",
  "a[href]",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "[tabindex]:not([tabindex='-1'])",
].join(", ");

export function folhaAberta() {
  return abertas.length > 0;
}

export function fecharFolhaDoTopo() {
  const folha = abertas.at(-1);
  if (!folha) return false;
  folha.fechar();
  return true;
}

export function fecharTodasAsFolhas() {
  while (abertas.length) abertas.at(-1).fechar();
}

export function elemento(tag, classe, pai, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto != null) el.textContent = texto;
  pai?.appendChild(el);
  return el;
}

export function botaoDaFolha(pai, rotulo, acao, classe = "") {
  const b = elemento("button", `folha-botao ${classe}`.trim(), pai, rotulo);
  b.type = "button";
  b.addEventListener("click", () => {
    tocarClique();
    acao();
  });
  return b;
}

function visivel(el) {
  return el.offsetParent !== null || el === document.activeElement;
}

function prenderFoco(e, folha) {
  const focaveis = [...folha.querySelectorAll(FOCAVEIS)].filter(visivel);
  if (!focaveis.length) {
    e.preventDefault();
    folha.focus();
    return;
  }
  const primeiro = focaveis[0];
  const ultimo = focaveis.at(-1);
  if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === folha)) {
    e.preventDefault();
    ultimo.focus();
  } else if (!e.shiftKey && document.activeElement === ultimo) {
    e.preventDefault();
    primeiro.focus();
  }
}

export function abrirFolha({ titulo, classe = "", aoFechar } = {}) {
  const id = `folha-titulo-${++contador}`;
  const anterior = document.activeElement;
  const fundo = elemento("div", "folha-fundo");
  const folha = elemento("section", `folha ${classe}`.trim(), fundo);
  folha.setAttribute("role", "dialog");
  folha.setAttribute("aria-modal", "true");
  folha.setAttribute("aria-labelledby", id);
  folha.tabIndex = -1;
  const cabecalho = elemento("header", "folha-cabecalho", folha);
  const tituloEl = elemento("h2", "folha-titulo", cabecalho, titulo);
  tituloEl.id = id;
  const botaoFechar = elemento("button", "folha-fechar", cabecalho, "✕");
  botaoFechar.type = "button";
  botaoFechar.setAttribute("aria-label", "fechar");
  const corpo = elemento("div", "folha-corpo", folha);

  let fechada = false;
  const api = {
    fundo,
    folha,
    cabecalho,
    corpo,
    titulo: tituloEl,
    get aberta() {
      return !fechada;
    },
    focar(alvo = folha) {
      requestAnimationFrame(() => {
        if (!fechada) alvo.focus({ preventScroll: alvo === folha });
      });
    },
    fechar(...argumentos) {
      if (fechada) return;
      fechada = true;
      abertas.splice(abertas.indexOf(api), 1);
      fundo.remove();
      if (anterior?.isConnected && !folhaAberta()) anterior.focus?.({ preventScroll: true });
      aoFechar?.(...argumentos);
    },
  };

  botaoFechar.addEventListener("click", () => {
    tocarClique();
    api.fechar();
  });
  fundo.addEventListener("click", (e) => {
    if (e.target === fundo) api.fechar();
  });
  fundo.addEventListener("keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") {
      e.preventDefault();
      api.fechar();
    } else if (e.key === "Tab") {
      prenderFoco(e, folha);
    }
  });
  fundo.addEventListener("contextmenu", (e) => e.target.matches("input, textarea") || e.preventDefault());

  document.body.appendChild(fundo);
  abertas.push(api);
  api.focar();
  return api;
}
