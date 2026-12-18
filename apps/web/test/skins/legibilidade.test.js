import { describe, expect, it } from "vitest";
import { PADROES, SKINS } from "../../src/skins/catalogo.js";
import { contraste, dentroDaFaixa, distanciaDeCor } from "../../src/skins/contraste.js";
import { FASES } from "../../src/fases/index.js";
import { CORES } from "../../src/cena/papel.js";

const FOLGA = 0.1;
const ESPESSURA_MINIMA = 0.09;
const ESPESSURA_DE_TRACO = 0.04;
const PISO = 0.95;
const FAIXA_DO_CORPO = [1.5, 1.95];
const FOLGA_DA_CAPA = 0.25;
const PERIGO = "#d64545";
const DISTANCIA_DO_PERIGO = 40;
const GRAFITE = CORES.grafite;
const HUD = ["#2b2b2b", "#1d3c8f"];
const PINCEIS = ["#1d3c8f", "#a3d900", "#f08a24"];
const PAPEIS = { pautada: "papel", quadriculada: "papelQuadriculado", lisa: "papelLiso" };
const LINHAS = { papel: "pauta", papelQuadriculado: "grade" };

const CADERNO = PADROES.tema.visual;
const TEMAS = SKINS.filter((s) => s.categoria === "tema");
const BORRACHAS = SKINS.filter((s) => s.categoria === "borracha");

function falhasDoTema(tema) {
  const falhas = [];
  const confere = (nome, valor, referencia) => {
    if (!dentroDaFaixa(valor, referencia, FOLGA)) falhas.push(`${nome}: ${valor.toFixed(2)} fora de ±10% de ${referencia.toFixed(2)}`);
  };
  for (const papel of Object.values(PAPEIS))
    for (const mesa of ["cena", "rasgo"]) {
      confere(`${papel} x mesa ${mesa}`, contraste(tema[papel], tema.mesa[mesa]), contraste(CADERNO[papel], CADERNO.mesa[mesa]));
    }
  for (const [papel, linha] of Object.entries(LINHAS))
    confere(`${linha} x ${papel}`, contraste(tema[linha], tema[papel]), contraste(CADERNO[linha], CADERNO[papel]));
  for (const mesa of ["cena", "rasgo"])
    confere(`grafite x mesa ${mesa}`, contraste(GRAFITE, tema.mesa[mesa]), contraste(GRAFITE, CADERNO.mesa[mesa]));
  return falhas;
}

function coresDasFases() {
  const pares = [];
  for (const def of FASES) {
    const papel = PAPEIS[def.papel] ?? "papel";
    for (const a of def.anotacoes ?? []) pares.push({ onde: `${def.id}: ${a.linhas.join(" ")}`, cor: a.cor ?? GRAFITE, papel });
    for (const cor of PINCEIS) pares.push({ onde: `${def.id}: pincel ${cor}`, cor, papel });
  }
  return pares;
}

describe("legibilidade dos temas", () => {
  it("existem fases e anotações para conferir", () => {
    expect(FASES).toHaveLength(13);
    expect(coresDasFases().length).toBeGreaterThan(13 * PINCEIS.length);
  });

  for (const skin of TEMAS) {
    const tema = skin.visual;

    it(`${skin.nome}: papel, pauta, grafite e mesa ficam a ±10% do Caderno`, () => {
      expect(falhasDoTema(tema)).toEqual([]);
    });

    it(`${skin.nome}: anotações e pincéis mantêm 95% do contraste do Caderno`, () => {
      const falhas = coresDasFases()
        .filter(({ cor, papel }) => contraste(cor, tema[papel]) < PISO * contraste(cor, CADERNO[papel]))
        .map(({ onde }) => onde);
      expect(falhas).toEqual([]);
    });

    it(`${skin.nome}: o HUD mantém 95% do contraste do Caderno`, () => {
      for (const cor of HUD)
        for (const papel of Object.values(PAPEIS))
          expect(contraste(cor, tema[papel])).toBeGreaterThanOrEqual(PISO * contraste(cor, CADERNO[papel]));
    });

    it(`${skin.nome}: marca-d'água de no máximo 0,08`, () => {
      expect(tema.marcaDagua === null || tema.marcaDagua.opacidade <= 0.08).toBe(true);
    });
  }

  it("a mesa escura da proposta reprova", () => {
    const estrelas = SKINS.find((s) => s.id === "estrelas").visual;
    const escura = { ...estrelas, mesa: { cena: "#1f2440", rasgo: "#1f2440" } };
    expect(falhasDoTema(escura).length).toBeGreaterThan(0);
  });
});

describe("legibilidade das Borrachas", () => {
  const classica = PADROES.borracha.visual;

  for (const skin of BORRACHAS) {
    const { corpo, capa } = skin.visual;

    it(`${skin.nome}: corpo entre 1,5:1 e 1,95:1 contra o papel de cada tema`, () => {
      for (const tema of TEMAS)
        for (const papel of Object.values(PAPEIS)) {
          const valor = contraste(corpo, tema.visual[papel]);
          expect(valor).toBeGreaterThanOrEqual(FAIXA_DO_CORPO[0]);
          expect(valor).toBeLessThanOrEqual(FAIXA_DO_CORPO[1]);
        }
    });

    it(`${skin.nome}: capa com contraste parecido com o da Clássica`, () => {
      for (const tema of TEMAS)
        for (const papel of Object.values(PAPEIS))
          expect(dentroDaFaixa(contraste(capa, tema.visual[papel]), contraste(classica.capa, tema.visual[papel]), FOLGA_DA_CAPA)).toBe(
            true
          );
    });

    it(`${skin.nome}: capa e farelo não se confundem com o vermelho de perigo`, () => {
      expect(distanciaDeCor(capa, PERIGO)).toBeGreaterThanOrEqual(DISTANCIA_DO_PERIGO);
      expect(distanciaDeCor(corpo, PERIGO)).toBeGreaterThanOrEqual(DISTANCIA_DO_PERIGO);
      for (const cor of skin.visual.farelo ?? []) expect(distanciaDeCor(cor, PERIGO)).toBeGreaterThanOrEqual(DISTANCIA_DO_PERIGO);
    });
  }
});

describe("legibilidade do boneco", () => {
  it("o cachecol de cada boneco continua visível no papel", () => {
    for (const skin of SKINS.filter((s) => s.categoria === "personagem"))
      for (const tema of TEMAS)
        for (const papel of Object.values(PAPEIS))
          expect(distanciaDeCor(skin.visual.cachecol, tema.visual[papel])).toBeGreaterThanOrEqual(DISTANCIA_DO_PERIGO);
  });

  it("a cabeça de cada boneco se destaca da folha pautada de cada tema pelo menos como a de hoje", () => {
    const piso = contraste(PADROES.personagem.visual.cabeca, CADERNO.papel);
    const falhas = [];
    for (const skin of SKINS.filter((s) => s.categoria === "personagem"))
      for (const tema of TEMAS) {
        const valor = contraste(skin.visual.cabeca, tema.visual.papel);
        if (valor < piso - 1e-9) falhas.push(`${skin.nome} no ${tema.nome}: ${valor.toFixed(3)} < ${piso.toFixed(3)}`);
      }
    expect(falhas).toEqual([]);
  });

  it("todo acessório mostra a cor por dentro do contorno ou é um traço fino de propósito", () => {
    const menorMedida = ({ forma, medidas: m }) =>
      forma === "esfera"
        ? m.diametro
        : forma === "caixa"
          ? Math.min(m.largura, m.altura, m.profundidade)
          : ["cilindro", "cone", "capsula"].includes(forma)
            ? Math.min(m.diametro, m.altura)
            : m.espessura;
    const falhas = [];
    for (const skin of SKINS.filter((s) => s.categoria === "personagem"))
      skin.visual.acessorios.forEach((acessorio, i) => {
        const medida = menorMedida(acessorio);
        if (medida > ESPESSURA_DE_TRACO && medida < ESPESSURA_MINIMA) falhas.push(`${skin.nome} ${i}: ${medida}`);
      });
    expect(falhas).toEqual([]);
  });
});
