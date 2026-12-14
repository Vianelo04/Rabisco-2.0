import { describe, expect, it } from "vitest";
import { CHAVE_DO_PROGRESSO, criarProgresso } from "../src/nucleo/progresso.js";

function armazenamentoFalso(inicial = {}) {
  const dados = new Map(Object.entries(inicial));
  return {
    getItem: (chave) => dados.get(chave) ?? null,
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
    lido: (chave) => JSON.parse(dados.get(chave)),
  };
}

const FASES = [
  { id: "a1", capitulo: "um" },
  { id: "a2", capitulo: "um" },
  { id: "b1", capitulo: "dois" },
  { id: "b2", capitulo: "dois" },
  { id: "b3", capitulo: "dois" },
  { id: "c1", capitulo: "tres" },
];

describe("progresso salvo", () => {
  it("começa com a primeira fase liberada e sem aberturas vistas", () => {
    const progresso = criarProgresso({ armazenamento: armazenamentoFalso() });
    expect(progresso.desbloqueadas).toBe(1);
    expect(progresso.dificuldade).toBe("medio");
    expect(progresso.faseLiberada(FASES, 0)).toBe(true);
    expect(progresso.faseLiberada(FASES, 1)).toBe(false);
    expect(progresso.aberturaVista("um")).toBe(false);
  });

  it("lê o formato antigo da versão 1.0 sem perder recordes", () => {
    const antigo = { desbloqueadas: 3, recordes: { a1: { medio: 40.5 }, a2: { facil: 61 } }, dificuldade: "facil" };
    const armazenamento = armazenamentoFalso({ [CHAVE_DO_PROGRESSO]: JSON.stringify(antigo) });
    const progresso = criarProgresso({ armazenamento });
    expect(progresso.recorde("a1", "medio")).toBe(40.5);
    expect(progresso.dificuldade).toBe("facil");
    expect(progresso.faseLiberada(FASES, 2)).toBe(true);
    expect(progresso.faseLiberada(FASES, 3)).toBe(false);
    progresso.marcarAbertura("um");
    expect(armazenamento.lido(CHAVE_DO_PROGRESSO)).toMatchObject({ ...antigo, aberturas: ["um"] });
  });

  it("ignora dados corrompidos", () => {
    const armazenamento = armazenamentoFalso({ [CHAVE_DO_PROGRESSO]: "{quebrado" });
    expect(criarProgresso({ armazenamento }).desbloqueadas).toBe(1);
    const estranho = armazenamentoFalso({ [CHAVE_DO_PROGRESSO]: JSON.stringify({ desbloqueadas: -4, aberturas: "x" }) });
    const progresso = criarProgresso({ armazenamento: estranho });
    expect(progresso.desbloqueadas).toBe(1);
    expect(progresso.aberturaVista("x")).toBe(false);
  });

  it("funciona sem localStorage", () => {
    const progresso = criarProgresso({
      armazenamento: {
        getItem() {
          throw new Error("bloqueado");
        },
        setItem() {
          throw new Error("cheio");
        },
      },
    });
    expect(progresso.concluir(0, "a1", "medio", 30)).toBe(true);
    expect(progresso.recorde("a1", "medio")).toBe(30);
  });

  it("guarda o melhor tempo e libera a fase seguinte, mesmo de outro capítulo", () => {
    const progresso = criarProgresso({ armazenamento: armazenamentoFalso() });
    expect(progresso.concluir(0, "a1", "medio", 50)).toBe(true);
    expect(progresso.concluir(0, "a1", "medio", 55)).toBe(false);
    expect(progresso.concluir(0, "a1", "medio", 45)).toBe(true);
    expect(progresso.recorde("a1", "medio")).toBe(45);
    progresso.concluir(1, "a2", "dificil", 80);
    expect(progresso.faseLiberada(FASES, 2)).toBe(true);
    expect(progresso.faseLiberada(FASES, 3)).toBe(false);
  });

  it("libera pela fase anterior concluída quando a ordem das fases muda", () => {
    const antigo = { desbloqueadas: 1, recordes: { b1: { facil: 20 } } };
    const progresso = criarProgresso({ armazenamento: armazenamentoFalso({ [CHAVE_DO_PROGRESSO]: JSON.stringify(antigo) }) });
    expect(progresso.faseLiberada(FASES, 2)).toBe(true);
    expect(progresso.faseLiberada(FASES, 3)).toBe(true);
    expect(progresso.faseLiberada(FASES, 4)).toBe(false);
    expect(progresso.faseLiberada(FASES, 99)).toBe(false);
  });
});

describe("resumo do capítulo", () => {
  it("conta fases concluídas, cadeado e próxima fase", () => {
    const progresso = criarProgresso({ armazenamento: armazenamentoFalso() });
    progresso.concluir(0, "a1", "medio", 30);
    progresso.concluir(1, "a2", "facil", 40);
    progresso.concluir(2, "b1", "medio", 25);

    const um = progresso.resumoDoCapitulo(FASES, "um", "medio");
    expect(um).toMatchObject({ total: 2, concluidas: 2, liberado: true, completo: true, tempoTotal: null, proxima: 1 });

    const dois = progresso.resumoDoCapitulo(FASES, "dois", "medio");
    expect(dois).toMatchObject({ total: 3, concluidas: 1, liberado: true, completo: false, proxima: 3 });
    expect(dois.fases.map((f) => [f.indice, f.liberada, f.concluida])).toEqual([
      [2, true, true],
      [3, true, false],
      [4, false, false],
    ]);

    const tres = progresso.resumoDoCapitulo(FASES, "tres", "medio");
    expect(tres).toMatchObject({ total: 1, concluidas: 0, liberado: false, proxima: null });
  });

  it("soma os recordes do capítulo só quando todas as fases têm tempo na dificuldade", () => {
    const progresso = criarProgresso({ armazenamento: armazenamentoFalso() });
    progresso.concluir(0, "a1", "dificil", 30.25);
    expect(progresso.resumoDoCapitulo(FASES, "um", "dificil").tempoTotal).toBeNull();
    progresso.concluir(1, "a2", "dificil", 40.5);
    expect(progresso.resumoDoCapitulo(FASES, "um", "dificil").tempoTotal).toBeCloseTo(70.75);
    expect(progresso.resumoDoCapitulo(FASES, "um", "facil").tempoTotal).toBeNull();
  });

  it("marca a abertura só uma vez", () => {
    const armazenamento = armazenamentoFalso();
    const progresso = criarProgresso({ armazenamento });
    progresso.marcarAbertura("dois");
    progresso.marcarAbertura("dois");
    expect(progresso.aberturaVista("dois")).toBe(true);
    expect(armazenamento.lido(CHAVE_DO_PROGRESSO).aberturas).toEqual(["dois"]);
  });
});
