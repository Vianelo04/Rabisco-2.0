import { describe, expect, it } from "vitest";
import {
  ALTURA_DO_QUIQUE,
  ALTURA_DO_QUIQUE_FORTE,
  INCLINACAO_MAXIMA,
  ARRASTO_DO_EMBALO,
  velocidadeParaAltura,
  alturaDaVelocidade,
  comprimentoDoTraco,
  pontoMaisProximo,
  pontoNaDistancia,
  normalDoTraco,
  velocidadeDoQuique,
  contatoPorCima,
  empurraoDoEmbalo,
  aproximar,
  pesoDaMola,
  amplitudeDaMola,
  reforcoDoQuique,
  JANELA_DO_QUIQUE_FORTE,
  GRAVIDADE_DO_QUIQUE,
} from "../src/mecanicas/quique.js";
import { elastica, PINCEL_MARCA_TEXTO } from "../src/mecanicas/elastica.js";
import { PINCEL_CANETA } from "../src/mecanicas/pinceis.js";
import { obterMecanica } from "../src/mecanicas/index.js";

const reta = (ax, ay, bx, by, n = 8) =>
  Array.from({ length: n + 1 }, (_, i) => ({ x: ax + ((bx - ax) * i) / n, y: ay + ((by - ay) * i) / n }));

const graus = (rad) => (rad * 180) / Math.PI;

describe("altura e velocidade do quique", () => {
  it("convertem uma na outra com a gravidade do jogo", () => {
    expect(alturaDaVelocidade(velocidadeParaAltura(5.2))).toBeCloseTo(5.2);
    expect(velocidadeParaAltura(2.79)).toBeCloseTo(12.5, 1);
  });

  it("o quique normal sobe bem mais que o pulo e o forte sobe um pouco mais", () => {
    expect(ALTURA_DO_QUIQUE).toBeGreaterThan(5);
    expect(ALTURA_DO_QUIQUE_FORTE).toBeLessThanOrEqual(6.5);
    expect(ALTURA_DO_QUIQUE_FORTE).toBeGreaterThan(ALTURA_DO_QUIQUE);
    const normal = velocidadeDoQuique(0, 1);
    const forte = velocidadeDoQuique(0, 1, true);
    expect(alturaDaVelocidade(normal.vy)).toBeCloseTo(ALTURA_DO_QUIQUE);
    expect(alturaDaVelocidade(forte.vy)).toBeCloseTo(ALTURA_DO_QUIQUE_FORTE);
  });

  it("apertar o pulo logo depois do quique ainda dá quase a altura do forte", () => {
    const normal = velocidadeDoQuique(0, 1).vy;
    expect(normal + reforcoDoQuique()).toBeCloseTo(velocidadeDoQuique(0, 1, true).vy);
    const t = JANELA_DO_QUIQUE_FORTE;
    const subiu = normal * t - (GRAVIDADE_DO_QUIQUE * t * t) / 2;
    const altura = subiu + alturaDaVelocidade(normal - GRAVIDADE_DO_QUIQUE * t + reforcoDoQuique());
    expect(altura).toBeGreaterThan(ALTURA_DO_QUIQUE_FORTE - 0.3);
    expect(altura).toBeLessThanOrEqual(ALTURA_DO_QUIQUE_FORTE);
  });
});

describe("pontos do traço", () => {
  it("mede o comprimento e acha o ponto mais próximo com a distância percorrida", () => {
    const pontos = [
      { x: 0, y: 0 },
      { x: 3, y: 0 },
      { x: 3, y: 4 },
    ];
    expect(comprimentoDoTraco(pontos)).toBeCloseTo(7);
    const p = pontoMaisProximo(pontos, 1, 0.8);
    expect(p.s).toBeCloseTo(1);
    expect(p.distancia).toBeCloseTo(0.8);
    expect(pontoMaisProximo(pontos, 3.5, 2).s).toBeCloseTo(5);
  });

  it("anda pelo traço até uma distância e para na ponta", () => {
    const pontos = reta(0, 0, 4, 0, 4);
    expect(pontoNaDistancia(pontos, 2.5)).toEqual({ x: 2.5, y: 0 });
    expect(pontoNaDistancia(pontos, 10)).toEqual({ x: 4, y: 0 });
  });
});

describe("normal do traço", () => {
  it("aponta para cima num traço plano, desenhado para qualquer lado", () => {
    for (const pontos of [reta(0, 0, 4, 0), reta(4, 0, 0, 0)]) {
      const n = normalDoTraco(pontos, 2, 0.9);
      expect(n.nx).toBeCloseTo(0);
      expect(n.ny).toBeCloseTo(1);
    }
  });

  it("aponta para a direita num traço que desce para a direita e para a esquerda num que sobe", () => {
    const desce = normalDoTraco(reta(0, 2, 2, 0), 1, 1.5);
    expect(desce.nx).toBeCloseTo(Math.SQRT1_2);
    expect(desce.ny).toBeCloseTo(Math.SQRT1_2);
    const desceAoContrario = normalDoTraco(reta(2, 0, 0, 2), 1, 1.5);
    expect(desceAoContrario.nx).toBeCloseTo(Math.SQRT1_2);
    const sobe = normalDoTraco(reta(0, 0, 2, 2), 1, 1.5);
    expect(sobe.nx).toBeCloseTo(-Math.SQRT1_2);
    expect(sobe.ny).toBeCloseTo(Math.SQRT1_2);
  });

  it("ignora o tremor da mão olhando uma janela do traço", () => {
    const pontos = reta(0, 0, 4, 0, 16).map((p, i) => ({ x: p.x, y: i % 2 ? 0.06 : -0.06 }));
    const n = normalDoTraco(pontos, 2.1, 0.8);
    expect(Math.abs(graus(Math.atan2(n.nx, n.ny)))).toBeLessThan(5);
  });

  it("usa o trecho perto dos pés num traço em V", () => {
    const pontos = [...reta(0, 3, 3, 0, 6), ...reta(3, 0, 6, 3, 6).slice(1)];
    expect(normalDoTraco(pontos, 1, 2.8).nx).toBeGreaterThan(0.6);
    expect(normalDoTraco(pontos, 5, 2.8).nx).toBeLessThan(-0.6);
  });
});

describe("contato por cima", () => {
  const pes = (x, y) => [x, y - 0.45];

  it("acontece quando os pés encostam no traço vindo de cima", () => {
    const pontos = reta(0, 0, 3, 0);
    expect(contatoPorCima(pontos, ...pes(1.5, 0.93), -3)).not.toBeNull();
    expect(contatoPorCima(pontos, ...pes(1.5, 1.4), -3)).toBeNull();
  });

  it("não acontece de lado, por baixo nem subindo depressa", () => {
    const pontos = reta(0, 0, 3, 0);
    expect(contatoPorCima(pontos, ...pes(3.5, 0.45), 0)).toBeNull();
    expect(contatoPorCima(pontos, 1.5, -0.4, 0)).toBeNull();
    expect(contatoPorCima(pontos, ...pes(1.5, 0.93), 12.5)).toBeNull();
  });

  it("pega quem entra correndo num traço que desce, antes de passar voando por cima", () => {
    const pontos = reta(0, 0.05, 2.6, -1.45);
    const c = contatoPorCima(pontos, ...pes(-0.2, 0.85), 3.5);
    expect(c).not.toBeNull();
    expect(c.nx).toBeGreaterThan(0.4);
  });

  it("não quica numa parede de marca-texto", () => {
    expect(contatoPorCima(reta(0, 0, 0.3, 3), ...pes(0.45, 1.6), 0)).toBeNull();
  });
});

describe("velocidade do quique", () => {
  it("num traço quase plano só lança para cima e mantém o embalo do jogador", () => {
    const n = normalDoTraco(reta(0, 0, 4, 0.3), 2, 1);
    const v = velocidadeDoQuique(n.nx, n.ny);
    expect(v.vx).toBeNull();
    expect(v.vy).toBeCloseTo(velocidadeParaAltura(ALTURA_DO_QUIQUE));
  });

  it("num traço inclinado sai na direção da normal e sobe a mesma altura do plano", () => {
    const angulo = (25 * Math.PI) / 180;
    const v = velocidadeDoQuique(Math.sin(angulo), Math.cos(angulo));
    const plano = velocidadeParaAltura(ALTURA_DO_QUIQUE);
    expect(v.vy).toBeCloseTo(plano);
    expect(Math.atan2(v.vx, v.vy)).toBeCloseTo(angulo);
    const espelhado = velocidadeDoQuique(-Math.sin(angulo), Math.cos(angulo));
    expect(espelhado.vx).toBeCloseTo(-v.vx);
    expect(espelhado.vy).toBeCloseTo(plano);
  });

  it("quanto mais inclinado, mais forte o empurrão para o lado, até o ângulo máximo", () => {
    const lado = (g) => velocidadeDoQuique(Math.sin((g * Math.PI) / 180), Math.cos((g * Math.PI) / 180)).vx;
    expect(lado(15)).toBeLessThan(lado(25));
    expect(lado(25)).toBeLessThan(lado(32));
    const v = velocidadeDoQuique(Math.sin(1.0), Math.cos(1.0));
    expect(v.inclinacao).toBeCloseTo(INCLINACAO_MAXIMA);
    expect(Math.atan2(v.vx, v.vy)).toBeCloseTo(INCLINACAO_MAXIMA);
    expect(v.vx).toBeLessThan(12);
  });
});

describe("embalo do quique inclinado", () => {
  const dt = 1 / 60;
  const passoDoJogador = (vx, eixo, empurrao) => aproximar(vx, eixo * 7, 32 * dt) + empurrao * dt;

  it("segura a velocidade lateral quando o jogador solta as teclas", () => {
    let vx = 9;
    let embalo = 9;
    for (let i = 0; i < 20; i++) {
      const r = empurraoDoEmbalo({ vx, eixo: 0, embalo, dt });
      vx = passoDoJogador(vx, 0, r.empurrao);
      embalo = r.embalo;
    }
    expect(vx).toBeCloseTo(9 - ARRASTO_DO_EMBALO * 20 * dt, 5);
  });

  it("não empurra quem já corre mais rápido no mesmo sentido", () => {
    expect(empurraoDoEmbalo({ vx: 7, eixo: 1, embalo: 4, dt }).empurrao).toBe(0);
  });

  it("devolve o controle quando o jogador aponta para o outro lado ou bate numa parede", () => {
    expect(empurraoDoEmbalo({ vx: 8, eixo: -1, embalo: 8, dt })).toEqual({ empurrao: 0, embalo: 0 });
    expect(empurraoDoEmbalo({ vx: 0, eixo: 0, embalo: 8, dt })).toEqual({ empurrao: 0, embalo: 0 });
  });

  it("funciona para a esquerda também", () => {
    const r = empurraoDoEmbalo({ vx: -8, eixo: 0, embalo: -8, dt });
    expect(passoDoJogador(-8, 0, r.empurrao)).toBeCloseTo(r.embalo);
    expect(r.embalo).toBeLessThan(0);
  });
});

describe("mola do traço", () => {
  it("afunda mais no ponto do contato e nada longe dele", () => {
    expect(pesoDaMola(2, 2, 5)).toBeCloseTo(1);
    expect(pesoDaMola(1.5, 2, 5)).toBeGreaterThan(pesoDaMola(1, 2, 5));
    expect(pesoDaMola(4, 2, 5)).toBe(0);
    expect(pesoDaMola(0.2, 2, 5)).toBe(0);
  });

  it("balança e para", () => {
    expect(amplitudeDaMola(0)).toBeGreaterThan(0);
    expect(Math.abs(amplitudeDaMola(0.6))).toBeLessThan(0.01);
    expect(amplitudeDaMola(-1)).toBe(0);
  });
});

describe("mecânica elástica", () => {
  it("está registrada com a caneta primeiro e o marca-texto mais caro e mais grosso", () => {
    expect(obterMecanica("elastica")).toBe(elastica);
    expect(elastica.pinceis).toEqual([PINCEL_CANETA, PINCEL_MARCA_TEXTO]);
    expect(PINCEL_MARCA_TEXTO.custo).toBe(1.5);
    expect(PINCEL_MARCA_TEXTO.espessura).toBeGreaterThan(1);
    expect(PINCEL_MARCA_TEXTO.elastico).toBe(true);
    expect(PINCEL_MARCA_TEXTO.fisica).toBe("estatico");
  });
});
