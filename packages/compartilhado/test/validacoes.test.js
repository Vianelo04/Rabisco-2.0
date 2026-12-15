import { describe, expect, it } from "vitest";
import {
  MENSAGENS_DE_ERRO,
  TEMPO_MAXIMO_MS,
  mensagemDoErro,
  normalizarApelido,
  validarApelido,
  validarDificuldade,
  validarEscopo,
  validarFase,
  validarLimite,
  validarPais,
  validarTempo,
} from "../src/index.js";

describe("validarApelido", () => {
  it("aceita letras com acento, números, espaço, _ e -", () => {
    for (const apelido of ["Ana", "João_Silva-2", "Ação 123", "ñandú", "Zoë", "abcdefghijklmnop"]) {
      expect(validarApelido(apelido)).toEqual({ valido: true, valor: apelido });
    }
  });

  it("tira espaços das pontas e junta espaços repetidos", () => {
    expect(normalizarApelido("  Ana \t  Maria  ")).toBe("Ana Maria");
    expect(validarApelido("  Ana   Maria  ")).toEqual({ valido: true, valor: "Ana Maria" });
  });

  it("normaliza formas de largura total", () => {
    expect(validarApelido("Ｒａｂｉｓｃｏ")).toEqual({ valido: true, valor: "Rabisco" });
  });

  it("recusa tamanhos fora de 3 a 16", () => {
    expect(validarApelido("")).toEqual({ valido: false, erro: "apelido_obrigatorio" });
    expect(validarApelido("   ")).toEqual({ valido: false, erro: "apelido_obrigatorio" });
    expect(validarApelido("ab")).toEqual({ valido: false, erro: "apelido_curto" });
    expect(validarApelido(" ab ")).toEqual({ valido: false, erro: "apelido_curto" });
    expect(validarApelido("abcdefghijklmnopq")).toEqual({ valido: false, erro: "apelido_longo" });
  });

  it("recusa símbolos, emojis e outros alfabetos", () => {
    for (const apelido of ["x<script>", "😀😀😀", "Иван", "a.b.c", "___", "- -"]) {
      expect(validarApelido(apelido)).toEqual({ valido: false, erro: "apelido_caracteres_invalidos" });
    }
  });

  it("recusa o que não é texto", () => {
    expect(validarApelido(null)).toEqual({ valido: false, erro: "apelido_obrigatorio" });
    expect(validarApelido(123)).toEqual({ valido: false, erro: "apelido_obrigatorio" });
  });
});

describe("validarPais", () => {
  it("aceita códigos da lista e devolve em maiúsculas", () => {
    expect(validarPais("br")).toEqual({ valido: true, valor: "BR" });
    expect(validarPais(" PT ")).toEqual({ valido: true, valor: "PT" });
  });

  it("recusa códigos fora da lista", () => {
    expect(validarPais("XX")).toEqual({ valido: false, erro: "pais_invalido" });
    expect(validarPais("BRA")).toEqual({ valido: false, erro: "pais_invalido" });
    expect(validarPais(undefined)).toEqual({ valido: false, erro: "pais_invalido" });
  });
});

describe("validarTempo", () => {
  it("aceita tempos a partir do mínimo da fase", () => {
    expect(validarTempo("portugues", 11000)).toEqual({ valido: true, valor: 11000 });
    expect(validarTempo("portugues", 95_432)).toEqual({ valido: true, valor: 95_432 });
  });

  it("recusa tempos impossíveis", () => {
    expect(validarTempo("portugues", 10999)).toEqual({ valido: false, erro: "tempo_abaixo_do_minimo" });
    expect(validarTempo("portugues", TEMPO_MAXIMO_MS + 1)).toEqual({ valido: false, erro: "tempo_acima_do_maximo" });
  });

  it("recusa valores que não são milissegundos inteiros positivos", () => {
    for (const tempo of [0, -1, 1.5, NaN, Infinity, "9000", null]) {
      expect(validarTempo("portugues", tempo)).toEqual({ valido: false, erro: "tempo_invalido" });
    }
  });

  it("recusa fases fora do catálogo", () => {
    expect(validarTempo("inexistente", 60_000)).toEqual({ valido: false, erro: "fase_desconhecida" });
  });
});

describe("outras validações", () => {
  it("valida fase, dificuldade e escopo", () => {
    expect(validarFase("desenhos").valido).toBe(true);
    expect(validarFase("recreio")).toEqual({ valido: false, erro: "fase_desconhecida" });
    expect(validarDificuldade("dificil").valido).toBe(true);
    expect(validarDificuldade("DIFICIL")).toEqual({ valido: false, erro: "dificuldade_invalida" });
    expect(validarEscopo("nacional").valido).toBe(true);
    expect(validarEscopo("estadual")).toEqual({ valido: false, erro: "escopo_invalido" });
  });

  it("valida o limite do ranking", () => {
    expect(validarLimite(undefined)).toEqual({ valido: true, valor: 10 });
    expect(validarLimite("")).toEqual({ valido: true, valor: 10 });
    expect(validarLimite("25")).toEqual({ valido: true, valor: 25 });
    expect(validarLimite(50)).toEqual({ valido: true, valor: 50 });
    for (const limite of [0, 51, "51", "dez", 2.5, "-3"]) expect(validarLimite(limite)).toEqual({ valido: false, erro: "limite_invalido" });
  });

  it("tem mensagem em português para cada código de erro", () => {
    for (const [codigo, mensagem] of Object.entries(MENSAGENS_DE_ERRO)) {
      expect(codigo).toMatch(/^[a-z_]+$/);
      expect(mensagem.length).toBeGreaterThan(0);
    }
    expect(mensagemDoErro("pais_invalido")).toBe("Escolha um país da lista.");
    expect(mensagemDoErro("desconhecido")).toBe("Algo deu errado.");
  });
});
