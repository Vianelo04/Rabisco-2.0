import { describe, expect, it } from "vitest";
import {
  AFASTAMENTO_DA_FONTE,
  AMOSTRAS_DO_CORPO,
  PADROES_DAS_FONTES,
  RAMPA_DO_CICLO,
  coordenadasNaCorrente,
  distanciaDaCorrente,
  estadoDoCiclo,
  faixasDaCorrente,
  origemDoSopro,
  pesoNoPonto,
  precisaDeRaio,
  prepararCorrente,
  somarVento,
  ventoNoCorpo,
} from "../src/mecanicas/correntes.js";
import { CAPITULOS } from "../src/fases/capitulos.js";
import { MECANICAS } from "../src/mecanicas/index.js";
import { PINCEL_CANETA } from "../src/mecanicas/pinceis.js";

const paraDireita = (extra = {}) =>
  prepararCorrente({ tipo: "ventilador", x: 0, y: 0, direcao: [1, 0], alcance: 10, largura: 2, forca: 8, ...extra });

const ventoEm = (correntes, x, y, livre = null, intensidades = correntes.map(() => 1)) =>
  somarVento(correntes, intensidades, x, y, livre, { x: 0, y: 0 });

describe("prepararCorrente", () => {
  it("normaliza a direção e calcula a normal", () => {
    const c = prepararCorrente({ tipo: "ventilador", x: 1, y: 2, direcao: [3, 4] });
    expect(c.dx).toBeCloseTo(0.6);
    expect(c.dy).toBeCloseTo(0.8);
    expect(c.nx).toBeCloseTo(-0.8);
    expect(c.ny).toBeCloseTo(0.6);
  });

  it("usa os padrões do tipo e deixa a fase sobrescrever", () => {
    const secador = prepararCorrente({ tipo: "secador", x: 0, y: 0 });
    expect(secador.forca).toBe(PADROES_DAS_FONTES.secador.forca);
    expect(secador.alcance).toBe(PADROES_DAS_FONTES.secador.alcance);
    expect(prepararCorrente({ tipo: "secador", x: 0, y: 0, forca: 3 }).forca).toBe(3);
  });

  it("faz o exaustor puxar e completa o ciclo com aviso e fase", () => {
    const c = prepararCorrente({ tipo: "exaustor", x: 0, y: 0, ciclo: { ligado: 2, desligado: 1 } });
    expect(c.puxa).toBe(true);
    expect(c.ciclo).toEqual({ ligado: 2, desligado: 1, aviso: 0.8, fase: 0 });
    expect(prepararCorrente({ tipo: "ventilador", x: 0, y: 0 }).ciclo).toBeNull();
  });
});

describe("estadoDoCiclo", () => {
  const ciclo = { ligado: 2, desligado: 1, aviso: 0.5, fase: 0 };

  it("sem ciclo a fonte fica sempre ligada", () => {
    expect(estadoDoCiclo(null, 123)).toEqual({ intensidade: 1, ligada: true, avisando: false, aviso: 0 });
  });

  it("liga com uma rampa curta e fica cheia até o fim do tempo ligado", () => {
    expect(estadoDoCiclo(ciclo, RAMPA_DO_CICLO.subida / 2).intensidade).toBeCloseTo(0.5);
    const cheio = estadoDoCiclo(ciclo, 1.5);
    expect(cheio.ligada).toBe(true);
    expect(cheio.intensidade).toBe(1);
  });

  it("desliga com uma rampa e avisa só no fim do tempo desligado", () => {
    const desligando = estadoDoCiclo(ciclo, 2 + RAMPA_DO_CICLO.descida / 2);
    expect(desligando.ligada).toBe(false);
    expect(desligando.intensidade).toBeCloseTo(0.5);
    expect(desligando.avisando).toBe(false);
    const quieto = estadoDoCiclo(ciclo, 2.4);
    expect(quieto.intensidade).toBe(0);
    const avisando = estadoDoCiclo(ciclo, 2.75);
    expect(avisando.avisando).toBe(true);
    expect(avisando.aviso).toBeCloseTo(0.5);
  });

  it("repete a cada período e respeita a fase", () => {
    expect(estadoDoCiclo(ciclo, 1)).toEqual(estadoDoCiclo(ciclo, 4));
    expect(estadoDoCiclo({ ...ciclo, fase: 1.5 }, 1).ligada).toBe(false);
  });
});

describe("área da corrente", () => {
  const c = paraDireita();

  it("mede a distância ao longo do sopro e para o lado", () => {
    expect(coordenadasNaCorrente(c, 4, 0.5)).toEqual({ ao: 4, lado: 0.5 });
  });

  it("vale inteira no miolo e zero atrás da fonte, depois do alcance ou fora da largura", () => {
    expect(pesoNoPonto(c, 3, 0)).toBe(1);
    expect(pesoNoPonto(c, -0.5, 0)).toBe(0);
    expect(pesoNoPonto(c, 10.5, 0)).toBe(0);
    expect(pesoNoPonto(c, 3, 1.2)).toBe(0);
  });

  it("enfraquece aos poucos perto do fim do alcance e das bordas", () => {
    expect(pesoNoPonto(c, 8.75, 0)).toBeCloseTo(0.5);
    expect(pesoNoPonto(c, 3, 0.8)).toBeCloseTo(0.5);
  });

  it("calcula a distância de um ponto até a área", () => {
    expect(distanciaDaCorrente(c, 5, 0)).toBe(0);
    expect(distanciaDaCorrente(c, -3, 0)).toBeCloseTo(3);
    expect(distanciaDaCorrente(c, 13, 5)).toBeCloseTo(5);
  });

  it("espalha as faixas das linhas de vento dentro da largura", () => {
    const faixas = faixasDaCorrente(c, 0.5);
    expect(faixas).toHaveLength(4);
    expect(faixas[0]).toBeCloseTo(-0.75);
    expect(faixas[3]).toBeCloseTo(0.75);
    expect(faixasDaCorrente(prepararCorrente({ tipo: "secador", x: 0, y: 0, largura: 0.2 }))).toHaveLength(2);
  });
});

describe("somarVento", () => {
  it("empurra na direção do sopro com a força da fonte", () => {
    expect(ventoEm([paraDireita()], 3, 0)).toEqual({ x: 8, y: 0 });
    const subindo = prepararCorrente({ tipo: "vapor", x: 0, y: 0, direcao: [0, 1], forca: 10 });
    const v = ventoEm([subindo], 0, 2);
    expect(v.x).toBeCloseTo(0);
    expect(v.y).toBeCloseTo(10);
  });

  it("o exaustor puxa para a própria fonte", () => {
    const exaustor = prepararCorrente({ tipo: "exaustor", x: 0, y: 10, direcao: [0, -1], alcance: 6, largura: 4, forca: 9 });
    const v = ventoEm([exaustor], 0, 7);
    expect(v.y).toBeCloseTo(9);
  });

  it("escala com a intensidade do ciclo e ignora fontes desligadas", () => {
    const c = paraDireita();
    expect(ventoEm([c], 3, 0, null, [0.25]).x).toBeCloseTo(2);
    expect(ventoEm([c], 3, 0, null, [0])).toEqual({ x: 0, y: 0 });
  });

  it("soma correntes que se cruzam", () => {
    const contra = paraDireita({ x: 6, direcao: [-1, 0], forca: 5 });
    expect(ventoEm([paraDireita(), contra], 3, 0).x).toBeCloseTo(3);
  });

  it("não atravessa traços nem cenário entre a fonte e o ponto", () => {
    const c = paraDireita();
    const paredeEm4 = (corrente, x) => x < 4;
    expect(ventoEm([c], 3, 0, paredeEm4).x).toBe(8);
    expect(ventoEm([c], 6, 0, paredeEm4)).toEqual({ x: 0, y: 0 });
  });

  it("não lança raio para pontos colados na boca da fonte", () => {
    const c = paraDireita();
    expect(precisaDeRaio(c, AFASTAMENTO_DA_FONTE / 2, 0)).toBe(false);
    expect(precisaDeRaio(c, 1, 0)).toBe(true);
    expect(ventoEm([c], AFASTAMENTO_DA_FONTE / 2, 0, () => false).x).toBe(8);
  });
});

describe("origemDoSopro", () => {
  it("sai da boca da fonte na altura do ponto, sem passar da largura", () => {
    const c = paraDireita();
    const [x, y] = origemDoSopro(c, 5, 0.4);
    expect(x).toBeCloseTo(AFASTAMENTO_DA_FONTE);
    expect(y).toBeCloseTo(0.4);
    expect(origemDoSopro(c, 5, 9)[1]).toBeCloseTo(1);
  });
});

describe("ventoNoCorpo", () => {
  it("faz a média das amostras ao longo do corpo do Rabisco", () => {
    const c = paraDireita({ largura: 1 });
    const v = ventoNoCorpo([c], [1], 3, 0.45, null);
    const esperado = AMOSTRAS_DO_CORPO.reduce((soma, dy) => soma + pesoNoPonto(c, 3, 0.45 + dy) * 8, 0) / 3;
    expect(v.x).toBeCloseTo(esperado);
    expect(v.x).toBeGreaterThan(0);
    expect(v.x).toBeLessThan(8);
  });

  it("zera o vetor de saída antes de somar", () => {
    const saida = { x: 99, y: 99 };
    ventoNoCorpo([paraDireita()], [1], -5, 0, null, saida);
    expect(saida).toEqual({ x: 0, y: 0 });
  });
});

describe("capítulo da feira de ciências", () => {
  const feira = CAPITULOS.find((c) => c.id === "feira");

  it("usa a mecânica de vento só com a caneta azul", () => {
    expect(feira.mecanica).toBe("vento");
    const mecanica = MECANICAS[feira.mecanica];
    expect(mecanica.id).toBe("vento");
    expect(mecanica.pinceis).toEqual([PINCEL_CANETA]);
    expect(typeof mecanica.instalar).toBe("function");
  });

  it.each(feira.fases.map((f) => [f.id, f]))("a fase %s tem correntes válidas que sopram de verdade", (_id, def) => {
    expect(def.correntes.length).toBeGreaterThan(0);
    for (const bruta of def.correntes) {
      expect(Object.keys(PADROES_DAS_FONTES)).toContain(bruta.tipo);
      const c = prepararCorrente(bruta);
      expect(c.forca).toBeGreaterThan(0);
      expect(c.alcance).toBeGreaterThan(0);
      expect(c.largura).toBeGreaterThan(0);
      const meio = { x: c.x + c.dx * c.alcance * 0.5, y: c.y + c.dy * c.alcance * 0.5 };
      expect(Math.hypot(...Object.values(ventoEm([c], meio.x, meio.y)))).toBeCloseTo(c.forca);
      if (c.ciclo) {
        expect(c.ciclo.ligado).toBeGreaterThan(RAMPA_DO_CICLO.subida);
        expect(c.ciclo.aviso).toBeLessThanOrEqual(c.ciclo.desligado);
      }
    }
  });
});
