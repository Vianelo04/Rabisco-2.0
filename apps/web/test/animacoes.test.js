import { describe, expect, it } from "vitest";
import {
  QUADROS_POR_SEGUNDO,
  criarRelogio,
  duracaoTotal,
  inicioDaCena,
  letrasVisiveis,
  localizar,
  quadroDoTempo,
  sonsDoIntervalo,
  valorEm,
  visivelEm,
} from "../src/animacoes/tempo.js";
import { AN1_CLIPE } from "../src/animacoes/cenas/an1Clipe.js";
import { DESENHISTAS, VISUAL_DO_KIT_PADRAO, mesclarVisual } from "../src/animacoes/kit.js";
import { Audio } from "../src/nucleo/audio.js";
import { CAPITULOS, FASES } from "../src/fases/index.js";
import { ANIMACOES } from "../src/animacoes/index.js";
import { aberturaConcluida, destinoAoAbrirCapitulo, destinoAoJogar, destinoDaProxima } from "../src/app/fluxo.js";
import { criarProgresso } from "../src/nucleo/progresso.js";

const MINI = {
  cenas: [
    {
      duracao: 2,
      sons: [
        { em: 0, som: "a" },
        { em: 1, som: "b" },
      ],
    },
    { duracao: 3, sons: [{ em: 0.5, som: "c" }] },
  ],
};

function armazenamentoFalso(inicial = null) {
  let valor = inicial;
  return {
    getItem: () => valor,
    setItem: (_chave, novo) => (valor = novo),
    lido: () => JSON.parse(valor),
  };
}

describe("tempo das animações", () => {
  it("anda a 8 quadros por segundo", () => {
    expect(QUADROS_POR_SEGUNDO).toBe(8);
    expect(quadroDoTempo(0)).toBe(0);
    expect(quadroDoTempo(0.124)).toBe(0);
    expect(quadroDoTempo(0.125)).toBe(1);
    expect(quadroDoTempo(1)).toBe(8);
  });

  it("soma as durações e localiza a cena", () => {
    expect(duracaoTotal(MINI)).toBe(5);
    expect(inicioDaCena(MINI, 1)).toBe(2);
    expect(localizar(MINI, 0.5)).toMatchObject({ indice: 0, local: 0.5, ultima: false });
    expect(localizar(MINI, 2)).toMatchObject({ indice: 1, local: 0, ultima: true });
    expect(localizar(MINI, 99)).toMatchObject({ indice: 1, local: 3 });
  });

  it("interpola faixas e aceita valores fixos e em degraus", () => {
    expect(valorEm(7, 3)).toBe(7);
    expect(valorEm([1, 2], 3)).toEqual([1, 2]);
    expect(
      valorEm(
        [
          [0, 0],
          [2, 10],
        ],
        1
      )
    ).toBe(5);
    expect(
      valorEm(
        [
          [1, 4],
          [2, 8],
        ],
        0
      )
    ).toBe(4);
    expect(
      valorEm(
        [
          [1, 4],
          [2, 8],
        ],
        5
      )
    ).toBe(8);
    expect(
      valorEm(
        [
          [0, "a"],
          [1, "b"],
        ],
        0.5
      )
    ).toBe("a");
    expect(
      valorEm(
        [
          [0, "a"],
          [1, "b"],
        ],
        1
      )
    ).toBe("b");
    expect(
      valorEm(
        [
          [0, 0, "entra"],
          [2, 10],
        ],
        1
      )
    ).toBe(2.5);
    expect(
      valorEm(
        [
          [0, 0, "sai"],
          [2, 10],
        ],
        1
      )
    ).toBe(7.5);
  });

  it("respeita o intervalo de visibilidade", () => {
    expect(visivelEm({}, 3)).toBe(true);
    expect(visivelEm({ de: 1, ate: 2 }, 0.5)).toBe(false);
    expect(visivelEm({ de: 1, ate: 2 }, 1)).toBe(true);
    expect(visivelEm({ de: 1, ate: 2 }, 2)).toBe(false);
  });

  it("escreve o texto no ritmo pedido", () => {
    expect(letrasVisiveis("abc", 0.5, 1)).toBe(0);
    expect(letrasVisiveis("abc", 1, 1, 10)).toBe(1);
    expect(letrasVisiveis("abcdefghijkl", 1.5, 1, 10)).toBe(6);
    expect(letrasVisiveis("abc", 9, 1, 10)).toBe(3);
  });

  it("acha os sons de um intervalo em tempo absoluto", () => {
    expect(sonsDoIntervalo(MINI, 0, 0.5).map((s) => s.som)).toEqual(["a"]);
    expect(sonsDoIntervalo(MINI, 0.5, 5).map((s) => [s.som, s.quando])).toEqual([
      ["b", 1],
      ["c", 2.5],
    ]);
  });

  it("o relógio anda sozinho, passa de cena com um toque e termina", () => {
    const relogio = criarRelogio(MINI);
    expect(relogio.avancar(0.5)).toEqual({ de: 0, ate: 0.5 });
    expect(relogio.posicao.indice).toBe(0);
    relogio.passar();
    expect(relogio.t).toBe(2);
    expect(relogio.posicao.indice).toBe(1);
    expect(relogio.terminou).toBe(false);
    relogio.avancar(1);
    expect(relogio.t).toBe(3);
    relogio.passar();
    expect(relogio.terminou).toBe(true);
    expect(relogio.avancar(1)).toEqual({ de: 5, ate: 5 });
  });

  it("o relógio termina sozinho quando o tempo acaba", () => {
    const relogio = criarRelogio(MINI);
    relogio.avancar(4);
    expect(relogio.terminou).toBe(false);
    relogio.avancar(4);
    expect(relogio.terminou).toBe(true);
  });
});

describe("AN1 O clipe", () => {
  it("tem 6 cenas e 31 segundos nos tempos do roteiro", () => {
    expect(AN1_CLIPE.id).toBe("an1-clipe");
    expect(AN1_CLIPE.cenas.map((c) => c.duracao)).toEqual([5, 5, 5, 6, 5, 5]);
    expect(duracaoTotal(AN1_CLIPE)).toBe(31);
  });

  it("tem balões de até 8 palavras e textos do roteiro", () => {
    const baloes = AN1_CLIPE.cenas.flatMap((c) => c.baloes);
    for (const b of baloes) expect(b.texto.split(/\s+/).length).toBeLessThanOrEqual(8);
    expect(baloes.map((b) => b.texto)).toEqual(["!?", "Até a caneta dele é rabisco!", "!?"]);
    expect(AN1_CLIPE.cenas.map((c) => c.legenda?.texto ?? null)).toEqual([
      "O caderno está salvo...",
      null,
      "O dono precisou do clipe.",
      null,
      "...por enquanto.",
      "Capítulo 5: A Prova Final",
    ]);
    const escritos = AN1_CLIPE.cenas.flatMap((c) => c.objetos.filter((o) => o.tipo === "escrito"));
    expect(escritos.some((o) => o.texto === "(depois da prova...)")).toBe(true);
  });

  it("só usa objetos do kit e sons que o áudio tem", () => {
    const audio = Object.getOwnPropertyNames(Audio.prototype);
    for (const cena of AN1_CLIPE.cenas) {
      for (const objeto of cena.objetos) expect(DESENHISTAS[objeto.tipo], objeto.tipo).toBeTypeOf("function");
      for (const som of cena.sons) {
        expect(audio, som.som).toContain(som.som);
        expect(som.em).toBeLessThan(cena.duracao);
      }
    }
    for (const novo of ["tecTec", "nhac", "plop", "sinalDaEscola", "vitoriaCurta", "acordeSuave"]) expect(audio).toContain(novo);
  });

  it("fica registrada e ligada ao capítulo 5", () => {
    expect(ANIMACOES["an1-clipe"]).toBe(AN1_CLIPE);
    expect(CAPITULOS.find((c) => c.id === "prova").animacao).toBe("an1-clipe");
    expect(CAPITULOS.filter((c) => c.animacao).map((c) => c.id)).toEqual(["prova"]);
  });
});

describe("kit 2D", () => {
  it("mescla um visual parcial com o padrão", () => {
    expect(mesclarVisual()).toEqual(VISUAL_DO_KIT_PADRAO);
    const visual = mesclarVisual({ personagem: { cachecol: "#00ff00" } });
    expect(visual.personagem).toEqual({ cabeca: "#fffcf2", cachecol: "#00ff00" });
    expect(visual.borracha).toEqual(VISUAL_DO_KIT_PADRAO.borracha);
  });
});

describe("a AN1 pelos três caminhos do capítulo 5", () => {
  const ultimaDoCapitulo4 = FASES.findLastIndex((f) => f.capitulo === "contracapa");
  const primeiraDoCapitulo5 = FASES.findIndex((f) => f.capitulo === "prova");

  function saveQueJaZerou() {
    return criarProgresso({
      armazenamento: armazenamentoFalso(
        JSON.stringify({ desbloqueadas: 14, recordes: {}, dificuldade: "medio", aberturas: ["materias", "recreio", "feira", "contracapa"] })
      ),
    });
  }

  it("o save que já zerou ainda não viu a cena", () => {
    const progresso = saveQueJaZerou();
    expect(progresso.desbloqueadas).toBe(14);
    expect(progresso.cenaVista("an1-clipe")).toBe(false);
    expect(aberturaConcluida(CAPITULOS, progresso)("contracapa")).toBe(true);
    expect(aberturaConcluida(CAPITULOS, progresso)("prova")).toBe(false);
  });

  it("toca pela tela de capítulos, pela lista de fases e ao terminar o capítulo 4", () => {
    const progresso = saveQueJaZerou();
    const concluida = aberturaConcluida(CAPITULOS, progresso);
    expect(destinoAoAbrirCapitulo("prova", concluida)).toEqual({ tela: "abertura", capitulo: "prova", fase: null });
    expect(destinoAoJogar(FASES, primeiraDoCapitulo5, concluida)).toEqual({
      tela: "abertura",
      capitulo: "prova",
      fase: primeiraDoCapitulo5,
    });
    expect(destinoDaProxima(FASES, ultimaDoCapitulo4)).toMatchObject({ tela: "abertura", capitulo: "prova" });
  });

  it("não toca de novo depois de marcada e a marca fica salva", () => {
    const armazenamento = armazenamentoFalso(
      JSON.stringify({
        desbloqueadas: 14,
        recordes: {},
        dificuldade: "medio",
        aberturas: ["materias", "recreio", "feira", "contracapa", "prova"],
      })
    );
    const progresso = criarProgresso({ armazenamento });
    const concluida = () => aberturaConcluida(CAPITULOS, progresso);
    expect(concluida()("prova")).toBe(false);
    expect(destinoAoAbrirCapitulo("prova", concluida())).toMatchObject({ tela: "abertura" });
    progresso.marcarCena("an1-clipe");
    progresso.marcarCena("an1-clipe");
    expect(concluida()("prova")).toBe(true);
    expect(destinoAoAbrirCapitulo("prova", concluida())).toEqual({ tela: "capitulo", capitulo: "prova" });
    expect(destinoAoJogar(FASES, primeiraDoCapitulo5, concluida())).toEqual({ tela: "partida", fase: primeiraDoCapitulo5 });
    expect(armazenamento.lido().aberturas.filter((id) => id === "an1-clipe")).toHaveLength(1);
    expect(criarProgresso({ armazenamento }).cenaVista("an1-clipe")).toBe(true);
  });

  it("capítulos sem cena não mudam de comportamento", () => {
    const progresso = criarProgresso({ armazenamento: armazenamentoFalso() });
    progresso.marcarAbertura("materias");
    expect(aberturaConcluida(CAPITULOS, progresso)("materias")).toBe(true);
    expect(aberturaConcluida(CAPITULOS, progresso)("recreio")).toBe(false);
  });
});
