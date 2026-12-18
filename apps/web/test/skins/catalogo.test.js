import { describe, expect, it } from "vitest";
import { CATEGORIAS, PADROES, SKINS, skinPorId } from "../../src/skins/catalogo.js";
import { ENVELOPE, caixaDoAcessorio, errosDaSkin, errosDoCatalogo } from "../../src/skins/validador.js";
import { CORES } from "../../src/cena/papel.js";

const clonar = (v) => JSON.parse(JSON.stringify(v));

describe("catálogo de skins", () => {
  it("passa no validador", () => {
    expect(errosDoCatalogo(SKINS)).toEqual([]);
  });

  it("tem ids únicos", () => {
    const ids = SKINS.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("tem exatamente um padrão grátis por categoria", () => {
    for (const categoria of CATEGORIAS) {
      const gratis = SKINS.filter((s) => s.categoria === categoria && s.gratis);
      expect(gratis).toHaveLength(1);
      expect(gratis[0]).toBe(PADROES[categoria]);
    }
  });

  it("os padrões têm as cores de hoje", () => {
    expect(PADROES.personagem.visual).toEqual({ cabeca: "#fffcf2", cachecol: "#e06666", acessorios: [] });
    expect(PADROES.borracha.visual).toEqual({ corpo: "#f4a7b9", capa: "#4f7cc4" });
    expect(PADROES.tema.visual).toEqual({
      papel: "#fbf7ea",
      pauta: "#9cc3e6",
      papelQuadriculado: "#f3ecd8",
      grade: "#c9c0a8",
      papelLiso: "#fdfbf4",
      margem: "#e06666",
      mesa: { cena: "#4a3b2b", rasgo: "#4a3a2c" },
      veio: "madeira",
      marcaDagua: null,
    });
    const tema = PADROES.tema.visual;
    expect([tema.papel, tema.pauta, tema.margem, tema.mesa.rasgo]).toEqual([CORES.papel, CORES.pauta, CORES.margem, CORES.mesa]);
  });

  it("o pacote Espaço tem as três peças", () => {
    const espaco = SKINS.filter((s) => s.pacote === "espaco");
    expect(espaco.map((s) => s.categoria).sort()).toEqual(["borracha", "personagem", "tema"]);
    expect(espaco.every((s) => !s.gratis)).toBe(true);
  });

  it("não fala de loja nenhuma", () => {
    expect(JSON.stringify(SKINS).toLowerCase()).not.toContain("steam");
  });

  it("recusa chave que não é visual", () => {
    for (const chave of ["velocidade", "tamanho", "tinta"]) {
      const skin = clonar(skinPorId("astronauta"));
      skin.visual[chave] = 2;
      expect(errosDaSkin(skin).join()).toContain(`chave não visual: ${chave}`);
      const solta = { ...clonar(skinPorId("meteoro")), [chave]: 2 };
      expect(errosDaSkin(solta).join()).toContain(`chave não visual: ${chave}`);
    }
  });

  it("recusa acessório com chave de sombra ou de jogo", () => {
    const skin = clonar(skinPorId("astronauta"));
    skin.visual.acessorios[0].sombra = true;
    expect(errosDaSkin(skin).join()).toContain("chave proibida sombra");
  });

  it("mantém os acessórios dentro do envelope do boneco", () => {
    for (const skin of SKINS.filter((s) => s.categoria === "personagem"))
      for (const acessorio of skin.visual.acessorios) {
        const { min, max } = caixaDoAcessorio(acessorio);
        expect(Math.max(-min[0], max[0])).toBeLessThanOrEqual(ENVELOPE.lado + 1e-9);
        expect(Math.max(-min[2], max[2])).toBeLessThanOrEqual(ENVELOPE.lado + 1e-9);
        expect(max[1]).toBeLessThanOrEqual(ENVELOPE.topo + 1e-9);
      }
  });

  it("recusa acessório fora do envelope", () => {
    const largo = clonar(skinPorId("astronauta"));
    largo.visual.acessorios[0].medidas.diametro = 0.8;
    expect(errosDaSkin(largo).join()).toContain("passa de |x|");
    const alto = clonar(skinPorId("astronauta"));
    alto.visual.acessorios[4].posicao[1] = 1;
    expect(errosDaSkin(alto).join()).toContain("passa de y");
  });

  it("recusa marca-d'água forte demais e catálogo com dois padrões", () => {
    const tema = clonar(skinPorId("estrelas"));
    tema.visual.marcaDagua.opacidade = 0.2;
    expect(errosDaSkin(tema).join()).toContain("marca-d'água");
    const duplo = [...SKINS, { ...clonar(skinPorId("meteoro")), id: "outra", gratis: true, pacote: null }];
    expect(errosDoCatalogo(duplo).join()).toContain("borracha: precisa de exatamente um padrão grátis");
  });
});
