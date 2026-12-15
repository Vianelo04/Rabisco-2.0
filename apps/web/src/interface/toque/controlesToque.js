const ICONES = {
  esquerda: '<svg viewBox="0 0 48 48"><path d="M31 9 L13 24.5 L32 39 Z" /></svg>',
  direita: '<svg viewBox="0 0 48 48"><path d="M17 9 L35 23.5 L16 39 Z" /></svg>',
  pulo: '<svg viewBox="0 0 48 48"><path d="M24 8 L39 27 L29 27 L29 40 L19 40 L19 27 L9 27 Z" /></svg>',
  desfazer:
    '<svg viewBox="0 0 48 48"><path class="linha" d="M16 18 H28 C35 18 40 23 40 29.5 C40 36 35 40 28 40 H20" /><path d="M5 18 L18 7 L18 29 Z" /></svg>',
  pincel: '<svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="12" /></svg>',
  pausa: '<svg viewBox="0 0 48 48"><path d="M15 11 L21 11 L20 37 L14 37 Z M28 11 L34 11 L33 37 L27 37 Z" /></svg>',
};

function elemento(tag, classe, pai, html = "") {
  const el = document.createElement(tag);
  el.className = classe;
  el.innerHTML = html;
  pai?.appendChild(el);
  return el;
}

export class ControlesToque {
  constructor({ entrada, comPincel, acoes }) {
    this.entrada = entrada;
    this._soltadores = [];

    this.raiz = elemento("div", "toque");
    this.raiz.hidden = true;
    this.raiz.addEventListener("contextmenu", (e) => e.preventDefault());

    const cruz = elemento("div", "toque-cruz", this.raiz);
    const metades = {
      esquerda: elemento("span", "toque-botao toque-seta", cruz, ICONES.esquerda),
      direita: elemento("span", "toque-botao toque-seta", cruz, ICONES.direita),
    };
    cruz.setAttribute("aria-label", "andar");
    this._direcional(cruz, metades);

    const lado = elemento("div", "toque-lado", this.raiz);
    const extras = elemento("div", "toque-extras", lado);
    if (comPincel) {
      this.botaoPincel = this._tocar(extras, "pincel", "trocar pincel", acoes.trocarPincel);
    }
    this._tocar(extras, "desfazer", "desfazer traço", acoes.desfazer);
    const pulo = elemento("button", "toque-botao toque-pulo", lado, `${ICONES.pulo}<span>pular</span>`);
    pulo.setAttribute("aria-label", "pular");
    this._segurar(pulo, (ativo) => entrada.definirVirtual("pulo", ativo));

    const pausa = this._tocar(this.raiz, "pausa", "pausar", acoes.pausar);
    pausa.classList.add("toque-pausa");

    document.body.appendChild(this.raiz);
  }

  get visivel() {
    return !this.raiz.hidden;
  }

  mostrar(visivel) {
    if (visivel === this.visivel) return;
    this.raiz.hidden = !visivel;
    if (!visivel) this.soltar();
  }

  mostrarPincel(pincel) {
    this.botaoPincel?.style.setProperty("--cor-pincel", pincel.cor);
  }

  soltar() {
    this._soltadores.forEach((soltar) => soltar());
    this.entrada.soltarVirtuais();
  }

  dispose() {
    this.soltar();
    this.raiz.remove();
  }

  _capturar(el, e) {
    e.preventDefault();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {}
  }

  _segurar(el, aoMudar) {
    const dedos = new Set();
    const soltar = (e) => {
      if (!dedos.delete(e.pointerId) || dedos.size) return;
      el.classList.remove("apertado");
      aoMudar(false);
    };
    el.addEventListener("pointerdown", (e) => {
      this._capturar(el, e);
      dedos.add(e.pointerId);
      el.classList.add("apertado");
      aoMudar(true);
    });
    for (const tipo of ["pointerup", "pointercancel", "lostpointercapture"]) el.addEventListener(tipo, soltar);
    this._soltadores.push(() => {
      dedos.clear();
      el.classList.remove("apertado");
    });
  }

  _tocar(pai, icone, rotulo, acao) {
    const el = elemento("button", `toque-botao toque-${icone}`, pai, ICONES[icone]);
    el.setAttribute("aria-label", rotulo);
    this._segurar(el, (ativo) => ativo && acao());
    return el;
  }

  _direcional(cruz, metades) {
    const dedos = new Map();
    const aplicar = () => {
      const direcao = [...dedos.values()].at(-1) ?? null;
      for (const [nome, metade] of Object.entries(metades)) {
        metade.classList.toggle("apertado", direcao === nome);
        this.entrada.definirVirtual(nome, direcao === nome);
      }
    };
    const ler = (e) => {
      const caixa = cruz.getBoundingClientRect();
      const direcao = e.clientX < caixa.left + caixa.width / 2 ? "esquerda" : "direita";
      if (dedos.get(e.pointerId) === direcao) return;
      dedos.delete(e.pointerId);
      dedos.set(e.pointerId, direcao);
      aplicar();
    };
    const soltar = (e) => {
      if (dedos.delete(e.pointerId)) aplicar();
    };
    cruz.addEventListener("pointerdown", (e) => {
      this._capturar(cruz, e);
      ler(e);
    });
    cruz.addEventListener("pointermove", (e) => dedos.has(e.pointerId) && ler(e));
    for (const tipo of ["pointerup", "pointercancel", "lostpointercapture"]) cruz.addEventListener(tipo, soltar);
    this._soltadores.push(() => {
      dedos.clear();
      Object.values(metades).forEach((m) => m.classList.remove("apertado"));
    });
  }
}
