import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

function evento(tipo, dados = {}) {
  return Object.assign(new Event(tipo), dados);
}

describe("Entrada", () => {
  let Entrada;
  let entrada;
  const apertar = (code, dados = {}) => window.dispatchEvent(evento("keydown", { code, repeat: false, ...dados }));
  const soltar = (code) => window.dispatchEvent(evento("keyup", { code }));

  beforeEach(async () => {
    vi.stubGlobal("window", new EventTarget());
    vi.stubGlobal("Element", class {});
    ({ Entrada } = await import("../src/nucleo/entrada.js"));
    entrada = new Entrada();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("anda com o teclado e dá prioridade à última direção apertada", () => {
    apertar("KeyD");
    expect(entrada.eixoX).toBe(1);
    apertar("ArrowLeft");
    expect(entrada.eixoX).toBe(-1);
    soltar("ArrowLeft");
    expect(entrada.eixoX).toBe(1);
    soltar("KeyD");
    expect(entrada.eixoX).toBe(0);
  });

  it("junta os botões virtuais de toque com o teclado", () => {
    entrada.definirVirtual("esquerda", true);
    expect(entrada.eixoX).toBe(-1);
    apertar("KeyD");
    expect(entrada.eixoX).toBe(1);
    entrada.definirVirtual("direita", true);
    soltar("KeyD");
    entrada.definirVirtual("esquerda", false);
    expect(entrada.eixoX).toBe(1);
    entrada.soltarVirtuais();
    expect(entrada.eixoX).toBe(0);
  });

  it("guarda um pedido de pulo por toque e mostra se o pulo está seguro", () => {
    entrada.definirVirtual("pulo", true);
    entrada.definirVirtual("pulo", true);
    expect(entrada.segurandoPulo).toBe(true);
    expect(entrada.consumirPulo()).toBe(true);
    expect(entrada.consumirPulo()).toBe(false);
    entrada.definirVirtual("pulo", false);
    expect(entrada.segurandoPulo).toBe(false);
    apertar("Space");
    expect(entrada.segurandoPulo).toBe(true);
    expect(entrada.consumirPulo()).toBe(true);
  });

  it("dispara atalhos uma vez e ignora a repetição da tecla", () => {
    const acao = vi.fn();
    entrada.aoPressionar("KeyR", acao);
    apertar("KeyR");
    apertar("KeyR", { repeat: true });
    expect(acao).toHaveBeenCalledTimes(1);
    entrada.limparAtalhos();
    apertar("KeyR");
    expect(acao).toHaveBeenCalledTimes(1);
  });

  it("troca o modo entre toque e teclado conforme o último uso", () => {
    const aoMudar = vi.fn();
    const parar = entrada.aoMudarModo(aoMudar);
    window.dispatchEvent(evento("pointerdown", { pointerType: "touch" }));
    expect(entrada.toque).toBe(true);
    apertar("KeyA");
    expect(entrada.modo).toBe("teclado");
    expect(aoMudar.mock.calls.map(([modo]) => modo)).toEqual(["toque", "teclado"]);
    parar();
    window.dispatchEvent(evento("pointerdown", { pointerType: "pen" }));
    expect(aoMudar).toHaveBeenCalledTimes(2);
  });

  it("solta tudo quando a janela perde o foco", () => {
    apertar("KeyD");
    entrada.definirVirtual("pulo", true);
    window.dispatchEvent(evento("blur"));
    expect(entrada.eixoX).toBe(0);
    expect(entrada.segurandoPulo).toBe(false);
  });
});
