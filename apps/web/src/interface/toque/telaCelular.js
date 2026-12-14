const CELULAR =
  '<svg viewBox="0 0 120 120" aria-hidden="true"><rect class="girar-aparelho" x="38" y="14" width="44" height="86" rx="9" /><path class="girar-tela" d="M45 26 L75 26 L75 84 L45 84 Z" /><circle cx="60" cy="92" r="3" /></svg>';
const SETA =
  '<svg viewBox="0 0 120 120" aria-hidden="true"><path class="girar-seta" d="M22 70 C18 40 40 18 70 20 M62 10 L72 20 L60 29" /></svg>';

function elemento(tag, classe, pai, html = "") {
  const el = document.createElement(tag);
  el.className = classe;
  el.innerHTML = html;
  pai?.appendChild(el);
  return el;
}

export function suportaTelaCheia() {
  return Boolean(document.fullscreenEnabled || document.webkitFullscreenEnabled);
}

function emTelaCheia() {
  return Boolean(document.fullscreenElement || document.webkitFullscreenElement);
}

function instalado() {
  return navigator.standalone === true || matchMedia("(display-mode: fullscreen), (display-mode: standalone)").matches;
}

export async function entrarEmTelaCheia() {
  const raiz = document.documentElement;
  try {
    if (!emTelaCheia()) await (raiz.requestFullscreen?.({ navigationUI: "hide" }) ?? raiz.webkitRequestFullscreen?.());
  } catch {}
  try {
    await screen.orientation?.lock?.("landscape");
  } catch {}
}

export class TelaCelular {
  constructor(entrada) {
    this.entrada = entrada;
    this.retrato = matchMedia("(orientation: portrait)");
    this.noMenu = false;

    this.aviso = elemento("div", "girar");
    this.aviso.hidden = true;
    const cartao = elemento("div", "girar-cartao", this.aviso);
    elemento("div", "girar-desenho", cartao, SETA + CELULAR);
    elemento("h1", "girar-titulo", cartao, "gire o celular");
    elemento("p", "girar-texto", cartao, "O caderno fica deitado: segure o celular na horizontal para desenhar e correr.");
    this.botaoAviso = elemento("button", "girar-botao", cartao, "jogar em tela cheia");
    this.botaoAviso.addEventListener("click", () => entrarEmTelaCheia());
    this.dicaInstalar = elemento(
      "p",
      "girar-dica",
      cartao,
      "Para jogar em tela cheia no iPhone, toque em compartilhar e depois em “Adicionar à Tela de Início”."
    );

    this.botaoTelaCheia = elemento("button", "tela-cheia", null, "⤢ tela cheia");
    this.botaoTelaCheia.hidden = true;
    this.botaoTelaCheia.addEventListener("click", () => entrarEmTelaCheia());

    document.body.append(this.aviso, this.botaoTelaCheia);

    const atualizar = () => this.atualizar();
    entrada.aoMudarModo(atualizar);
    this.retrato.addEventListener("change", atualizar);
    document.addEventListener("fullscreenchange", atualizar);
    document.addEventListener("webkitfullscreenchange", atualizar);
    this.atualizar();
  }

  get bloqueada() {
    return this.entrada.toque && this.retrato.matches;
  }

  mostrarNoMenu(sim) {
    this.noMenu = sim;
    this.atualizar();
  }

  atualizar() {
    document.documentElement.dataset.modo = this.entrada.modo;
    const podeTelaCheia = suportaTelaCheia() && !emTelaCheia() && !instalado();
    this.aviso.hidden = !this.bloqueada;
    this.botaoAviso.hidden = !podeTelaCheia;
    this.dicaInstalar.hidden = suportaTelaCheia() || instalado();
    this.botaoTelaCheia.hidden = !(this.noMenu && this.entrada.toque && podeTelaCheia && !this.retrato.matches);
  }
}
