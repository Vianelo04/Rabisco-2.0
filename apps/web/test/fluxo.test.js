import { describe, expect, it } from "vitest";
import {
  MENSAGEM_FINAL_PADRAO,
  destinoAoAbrirCapitulo,
  destinoAoJogar,
  destinoDaProxima,
  ehUltimaFase,
  fechaCapitulo,
  mensagemDoFinal,
  nomeDaFase,
  numeroNoCapitulo,
  rotuloDaProxima,
  textoDaVitoria,
} from "../src/app/fluxo.js";
import { CAPITULOS, FASES } from "../src/fases/index.js";
import { MECANICAS, mecanicaDoCapitulo } from "../src/mecanicas/index.js";

const CAPS = [
  { id: "materias", titulo: "O Caderno de Matérias" },
  { id: "recreio", titulo: "Hora do Recreio" },
];
const LISTA = [
  { id: "portugues", materia: "Português", capitulo: "materias" },
  { id: "desenhos", materia: "Desenhos", capitulo: "materias", mensagemFinal: "o caderno está salvo" },
  { id: "patio", materia: "Pátio", capitulo: "recreio" },
  { id: "quadra", titulo: "Quadra", capitulo: "recreio", mensagemFinal: "fim de verdade" },
];

describe("próxima fase", () => {
  it("segue direto dentro do mesmo capítulo", () => {
    expect(destinoDaProxima(LISTA, 0)).toEqual({ tela: "partida", fase: 1 });
  });

  it("passa pela abertura quando a próxima fase é de outro capítulo", () => {
    expect(destinoDaProxima(LISTA, 1)).toEqual({ tela: "abertura", capitulo: "recreio", fase: 2 });
  });

  it("leva ao final depois da última fase de todas", () => {
    expect(destinoDaProxima(LISTA, 3)).toEqual({ tela: "final", fase: 3 });
    expect(destinoDaProxima(LISTA, 9)).toEqual({ tela: "capitulos" });
  });

  it("dá um rótulo para cada destino", () => {
    expect(rotuloDaProxima(destinoDaProxima(LISTA, 0))).toBe("próxima fase →");
    expect(rotuloDaProxima(destinoDaProxima(LISTA, 1))).toBe("próximo capítulo →");
    expect(rotuloDaProxima(destinoDaProxima(LISTA, 3))).toBe("ver o final →");
  });
});

describe("começar uma fase pelo menu", () => {
  it("mostra a abertura do capítulo na primeira vez", () => {
    const vistas = new Set();
    expect(destinoAoJogar(LISTA, 2, (id) => vistas.has(id))).toEqual({ tela: "abertura", capitulo: "recreio", fase: 2 });
    vistas.add("recreio");
    expect(destinoAoJogar(LISTA, 2, (id) => vistas.has(id))).toEqual({ tela: "partida", fase: 2 });
    expect(destinoAoJogar(LISTA, 7, () => true)).toEqual({ tela: "capitulos" });
  });

  it("abre a história antes da lista de fases do capítulo ainda não visto", () => {
    expect(destinoAoAbrirCapitulo("recreio", () => false)).toEqual({ tela: "abertura", capitulo: "recreio", fase: null });
    expect(destinoAoAbrirCapitulo("recreio", () => true)).toEqual({ tela: "capitulo", capitulo: "recreio" });
  });
});

describe("textos do fim de fase", () => {
  it("diferencia página, capítulo e última página", () => {
    expect(textoDaVitoria({ fases: LISTA, capitulos: CAPS, indice: 0 }).titulo).toBe("Página concluída!");
    const capitulo = textoDaVitoria({ fases: LISTA, capitulos: CAPS, indice: 1 });
    expect(capitulo.titulo).toBe("Capítulo concluído!");
    expect(capitulo.subtitulo).toContain("O Caderno de Matérias");
    expect(textoDaVitoria({ fases: LISTA, capitulos: CAPS, indice: 3 }).titulo).toBe("Última página!");
  });

  it("usa só a mensagem final da última fase de todas", () => {
    expect(mensagemDoFinal(LISTA)).toBe("fim de verdade");
    expect(mensagemDoFinal(LISTA.slice(0, 3))).toBe(MENSAGEM_FINAL_PADRAO);
    expect(mensagemDoFinal(LISTA.slice(0, 2))).toBe("o caderno está salvo");
  });

  it("numera a fase dentro do capítulo e acha o nome", () => {
    expect(numeroNoCapitulo(LISTA, 3)).toBe(2);
    expect(nomeDaFase(LISTA[3])).toBe("Quadra");
    expect(fechaCapitulo(LISTA, 0)).toBe(false);
    expect(fechaCapitulo(LISTA, 1)).toBe(true);
    expect(ehUltimaFase(LISTA, 3)).toBe(true);
  });
});

describe("capítulos do jogo", () => {
  it("cada capítulo tem os campos que o menu usa", () => {
    for (const capitulo of CAPITULOS) {
      expect(typeof capitulo.id).toBe("string");
      expect(typeof capitulo.titulo).toBe("string");
      expect(Number.isInteger(capitulo.numero)).toBe(true);
      expect(Array.isArray(capitulo.historia) && capitulo.historia.length > 0).toBe(true);
      expect(capitulo.fases.length).toBeGreaterThan(0);
    }
  });

  it("mostra no menu a mecânica de cada capítulo, com nome e descrição", () => {
    for (const capitulo of CAPITULOS) {
      expect(MECANICAS[capitulo.mecanica]).toBeDefined();
      const noMenu = mecanicaDoCapitulo(capitulo);
      expect(typeof noMenu.nome).toBe("string");
      expect(noMenu.descricao.length).toBeGreaterThan(10);
    }
    expect(mecanicaDoCapitulo(CAPITULOS.find((c) => c.id === "prova")).nome).toBe("Marcar a resposta");
    expect(mecanicaDoCapitulo({ mecanica: "giz" })).toBe(MECANICAS.giz);
  });

  it("as fases de um capítulo ficam juntas na lista achatada", () => {
    const vistos = [];
    for (const fase of FASES) if (vistos.at(-1) !== fase.capitulo) vistos.push(fase.capitulo);
    expect(vistos).toEqual(CAPITULOS.map((c) => c.id));
  });
});
