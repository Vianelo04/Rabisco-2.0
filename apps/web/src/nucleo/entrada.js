const ESQUERDA = ["KeyA", "ArrowLeft"];
const DIREITA = ["KeyD", "ArrowRight"];
const PULO = ["Space", "KeyW", "ArrowUp"];
const BLOQUEAR_ROLAGEM = ["Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Tab"];

const ZONA_MORTA = 0.4;
const BOTAO_PULO = 0;
const ATALHOS_CONTROLE = { 0: "Enter", 2: "KeyZ", 3: "KeyQ", 9: "Escape", 12: "ArrowUp", 13: "ArrowDown" };

function digitando(e) {
  return e.target instanceof Element && e.target.matches("input, textarea, select, [contenteditable]");
}

function modoInicial() {
  return typeof matchMedia === "function" && matchMedia("(pointer: coarse)").matches ? "toque" : "teclado";
}

export class Entrada {
  constructor() {
    this.teclas = new Set();
    this.virtuais = new Set();
    this.pedidoDePulo = false;
    this.atalhos = new Map();
    this.modo = modoInicial();
    this._ouvintesModo = new Set();
    this._ultimaDirecao = 0;
    this._controle = { eixo: 0, pulo: false, botoes: [] };
    this._lendoControle = false;

    window.addEventListener("keydown", (e) => {
      if (digitando(e)) return;
      if (BLOQUEAR_ROLAGEM.includes(e.code)) e.preventDefault();
      if (e.repeat) return;
      this._usar("teclado");
      this.teclas.add(e.code);
      if (ESQUERDA.includes(e.code)) this._ultimaDirecao = -1;
      if (DIREITA.includes(e.code)) this._ultimaDirecao = 1;
      if (PULO.includes(e.code)) this.pedidoDePulo = true;
      this.atalhos.get(e.code)?.();
    });
    window.addEventListener("keyup", (e) => this.teclas.delete(e.code));
    window.addEventListener("blur", () => this.soltarTudo());
    window.addEventListener("pointerdown", (e) => this._usar(e.pointerType === "mouse" ? "teclado" : "toque"), true);
    window.addEventListener("gamepadconnected", () => this._lerControle());
  }

  get toque() {
    return this.modo === "toque";
  }

  get eixoX() {
    const esq = ESQUERDA.some((k) => this.teclas.has(k)) || this.virtuais.has("esquerda") || this._controle.eixo < 0;
    const dir = DIREITA.some((k) => this.teclas.has(k)) || this.virtuais.has("direita") || this._controle.eixo > 0;
    if (esq && dir) return this._ultimaDirecao;
    return (dir ? 1 : 0) - (esq ? 1 : 0);
  }

  get segurandoPulo() {
    return PULO.some((k) => this.teclas.has(k)) || this.virtuais.has("pulo") || this._controle.pulo;
  }

  consumirPulo() {
    const p = this.pedidoDePulo;
    this.pedidoDePulo = false;
    return p;
  }

  definirVirtual(nome, ativo) {
    if (ativo === this.virtuais.has(nome)) return;
    if (!ativo) {
      this.virtuais.delete(nome);
      return;
    }
    this.virtuais.add(nome);
    if (nome === "esquerda") this._ultimaDirecao = -1;
    if (nome === "direita") this._ultimaDirecao = 1;
    if (nome === "pulo") this.pedidoDePulo = true;
  }

  soltarVirtuais() {
    this.virtuais.clear();
  }

  soltarTudo() {
    this.teclas.clear();
    this.virtuais.clear();
  }

  aoPressionar(codigo, acao) {
    this.atalhos.set(codigo, acao);
  }

  limparAtalhos() {
    this.atalhos.clear();
  }

  aoMudarModo(acao) {
    this._ouvintesModo.add(acao);
    return () => this._ouvintesModo.delete(acao);
  }

  _usar(modo) {
    if (modo === this.modo) return;
    this.modo = modo;
    this._ouvintesModo.forEach((acao) => acao(modo));
  }

  _lerControle() {
    if (this._lendoControle || !navigator.getGamepads) return;
    this._lendoControle = true;
    const ler = () => {
      const pad = [...navigator.getGamepads()].find((p) => p?.connected);
      if (!pad) {
        this._lendoControle = false;
        this._controle = { eixo: 0, pulo: false, botoes: [] };
        return;
      }
      const atuais = pad.buttons.map((b) => b.pressed);
      const anteriores = this._controle.botoes;
      const x = pad.axes[0] ?? 0;
      const eixo = atuais[14] ? -1 : atuais[15] ? 1 : Math.abs(x) > ZONA_MORTA ? Math.sign(x) : 0;
      const apertou = (i) => atuais[i] && !anteriores[i];
      if (eixo !== 0 || atuais.some((p, i) => p !== !!anteriores[i])) this._usar("controle");
      if (eixo !== 0 && eixo !== this._controle.eixo) this._ultimaDirecao = eixo;
      if (apertou(BOTAO_PULO)) this.pedidoDePulo = true;
      this._controle = { eixo, pulo: atuais[BOTAO_PULO], botoes: atuais };
      for (const [i, codigo] of Object.entries(ATALHOS_CONTROLE)) if (apertou(Number(i))) this.atalhos.get(codigo)?.();
      requestAnimationFrame(ler);
    };
    requestAnimationFrame(ler);
  }
}
