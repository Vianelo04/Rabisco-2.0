import { describe, expect, it } from "vitest";
import { FASES_EM_TESTE } from "@rabisco/compartilhado";
import {
  AVISO_EM_TESTE,
  AVISO_OFFLINE,
  estadoDaLista,
  fasesDoRanking,
  formatarPosicao,
  gruposDeFases,
  linhaDoRanking,
  opcoesDePaises,
  paisComBandeira,
  resumoDoRanking,
  tabelaDeRecordes,
  textoDoRecordeLocal,
} from "../src/interface/textosDoRanking.js";

const ANA = { id: "id-ana", apelido: "Ana Lúcia", pais: "BR" };

function item(posicao, apelido, pais, tempoMs, ehVoce = false) {
  return { posicao, jogadorId: `id-${apelido}`, apelido, pais, tempoMs, data: "2026-12-14T12:00:00.000Z", ehVoce };
}

describe("linhas do ranking", () => {
  it("formata posição, bandeira, país e tempo com centésimos", () => {
    expect(linhaDoRanking(item(1, "Ana", "BR", 8500, true))).toMatchObject({
      posicao: "1º",
      podio: 1,
      bandeira: "🇧🇷",
      pais: "Brasil",
      apelido: "Ana",
      tempo: "0:08.50",
      voce: true,
    });
    expect(linhaDoRanking(item(12, "Zé", "PT", 61234)).podio).toBe(0);
    expect(formatarPosicao(null)).toBe("—");
    expect(paisComBandeira("PT")).toBe("🇵🇹 Portugal");
  });

  it("descreve carregando, offline, erro e vazio", () => {
    expect(estadoDaLista(null).estado).toBe("carregando");
    expect(estadoDaLista({ disponivel: false, motivo: "rede" }).estado).toBe("offline");
    const erro = estadoDaLista({ disponivel: true, ok: false, erro: { codigo: "muitas_requisicoes", mensagem: "Espere." } });
    expect(erro).toEqual({ estado: "erro", mensagem: "Espere." });
    const vazio = estadoDaLista(
      { disponivel: true, ok: true, escopo: "nacional", pais: "BR", total: 0, itens: [] },
      { escopo: "nacional" }
    );
    expect(vazio.estado).toBe("vazio");
    expect(vazio.mensagem).toContain("Brasil");
  });

  it("acrescenta a linha do jogador quando ele está fora da lista", () => {
    const resultado = { disponivel: true, ok: true, escopo: "mundial", total: 40, itens: [item(1, "Bia", "AR", 9000)] };
    const meuRecorde = { faseId: "portugues", dificuldade: "medio", tempoMs: 20000, posicaoMundial: 14, posicaoNacional: 3 };
    const mundial = estadoDaLista(resultado, { escopo: "mundial", jogador: ANA, meuRecorde });
    expect(mundial.extra).toMatchObject({ posicao: "14º", apelido: "Ana Lúcia", voce: true, tempo: "0:20.00" });
    expect(mundial.rodape).toBe("40 jogadores nesta fase");

    const nacional = estadoDaLista({ ...resultado, escopo: "nacional", pais: "BR" }, { escopo: "nacional", jogador: ANA, meuRecorde });
    expect(nacional.extra.posicao).toBe("3º");
    const outroPais = estadoDaLista({ ...resultado, escopo: "nacional", pais: "AR" }, { escopo: "nacional", jogador: ANA, meuRecorde });
    expect(outroPais.extra).toBeNull();

    const naLista = { ...resultado, itens: [item(1, "Ana Lúcia", "BR", 8000, true)], total: 1 };
    expect(estadoDaLista(naLista, { jogador: ANA, meuRecorde }).extra).toBeNull();
    expect(estadoDaLista(naLista).rodape).toBe("1 jogador nesta fase");
  });
});

describe("resumo do ranking no fim da fase", () => {
  it("mostra posição mundial e nacional e o recorde pessoal online", () => {
    const resultado = {
      disponivel: true,
      ok: true,
      tempoMs: 8500,
      novoRecordePessoal: true,
      melhorTempoMs: 8500,
      recordeAnteriorMs: null,
      posicaoMundial: 3,
      posicaoNacional: 1,
    };
    const resumo = resumoDoRanking({ configurada: true, jogador: ANA, resultado });
    expect(resumo.tipo).toBe("ok");
    expect(resumo.texto).toBe("ranking: mundial 3º   🇧🇷 Brasil 1º");
    expect(resumo.destaque).toBe("novo recorde pessoal no ranking!");
    const pior = resumoDoRanking({
      configurada: true,
      jogador: ANA,
      resultado: { ...resultado, novoRecordePessoal: false, melhorTempoMs: 7010 },
    });
    expect(pior.destaque).toBe("seu melhor no ranking: 0:07.01");
  });

  it("fica discreto sem API e oferece o perfil quando falta jogador", () => {
    expect(resumoDoRanking({ configurada: false, jogador: null, resultado: null })).toEqual({ tipo: "offline", texto: AVISO_OFFLINE });
    expect(resumoDoRanking({ configurada: true, jogador: ANA, resultado: { disponivel: false, motivo: "rede" } }).tipo).toBe("offline");
    expect(resumoDoRanking({ configurada: true, jogador: null, resultado: null }).oferecerPerfil).toBe(true);
    const semJogador = { disponivel: true, ok: false, erro: { codigo: "sem_jogador", mensagem: "x", status: null } };
    expect(resumoDoRanking({ configurada: true, jogador: null, resultado: semJogador }).oferecerPerfil).toBe(true);
    expect(resumoDoRanking({ configurada: true, jogador: ANA, resultado: null }).tipo).toBe("proxima");
  });

  it("mostra a mensagem em português quando a API recusa o tempo", () => {
    const recusado = {
      disponivel: true,
      ok: false,
      erro: { codigo: "tempo_abaixo_do_minimo", mensagem: "Esse tempo é rápido demais para ser verdade." },
    };
    expect(resumoDoRanking({ configurada: true, jogador: ANA, resultado: recusado })).toEqual({
      tipo: "erro",
      texto: "Esse tempo é rápido demais para ser verdade.",
    });
  });

  it("avisa que a fase em teste fica fora do ranking, com ou sem API", () => {
    const emTeste = { tipo: "em_teste", texto: AVISO_EM_TESTE };
    expect(resumoDoRanking({ configurada: true, jogador: ANA, resultado: null, emTeste: true })).toEqual(emTeste);
    expect(resumoDoRanking({ configurada: false, jogador: null, resultado: null, emTeste: true })).toEqual(emTeste);
    expect(resumoDoRanking({ configurada: true, jogador: null, resultado: null, emTeste: true }).oferecerPerfil).toBeUndefined();
    expect(AVISO_EM_TESTE).toContain("fora do ranking");
  });

  it("descreve o recorde local", () => {
    expect(textoDoRecordeLocal({ novo: true, recorde: 3 })).toBe("novo recorde neste aparelho!");
    expect(textoDoRecordeLocal({ novo: false, recorde: 42.13 })).toBe("seu recorde: 0:42.13");
    expect(textoDoRecordeLocal({ novo: false, recorde: null })).toBe("");
  });
});

describe("fases e recordes por capítulo", () => {
  const capitulos = [
    { id: "um", numero: 1, titulo: "Matérias" },
    { id: "vazio", numero: 2, titulo: "Sem fases" },
    { id: "tres", numero: 3, titulo: "Recreio" },
  ];
  const fases = [
    { id: "a", materia: "Português", capitulo: "um" },
    { id: "b", materia: "Matemática", capitulo: "um" },
    { id: "c", titulo: "Pátio", capitulo: "tres" },
  ];

  it("agrupa as fases pelo capítulo com numeração própria", () => {
    expect(gruposDeFases(fases, capitulos)).toEqual([
      {
        id: "um",
        rotulo: "Capítulo 1 · Matérias",
        fases: [
          { id: "a", nome: "1. Português" },
          { id: "b", nome: "2. Matemática" },
        ],
      },
      { id: "tres", rotulo: "Capítulo 3 · Recreio", fases: [{ id: "c", nome: "1. Pátio" }] },
    ]);
  });

  it("deixa as fases em teste fora das listas do ranking", () => {
    const emTeste = FASES_EM_TESTE.map(({ id, capitulo }) => ({ id, titulo: id, capitulo }));
    expect(fasesDoRanking([...fases, ...emTeste])).toEqual(fases);
  });

  it("junta recorde do aparelho e recorde online da mesma dificuldade", () => {
    const local = { a: { medio: 42.13 }, c: { facil: 10 } };
    const tabela = tabelaDeRecordes({
      fases,
      capitulos,
      dificuldade: "medio",
      recordeLocal: (id, dif) => local[id]?.[dif] ?? null,
      online: [
        { faseId: "a", dificuldade: "medio", tempoMs: 41000, posicaoMundial: 2, posicaoNacional: 1 },
        { faseId: "c", dificuldade: "facil", tempoMs: 9000, posicaoMundial: 1, posicaoNacional: 1 },
      ],
    });
    expect(tabela[0].linhas[0]).toEqual({
      faseId: "a",
      nome: "1. Português",
      local: "0:42.13",
      online: "0:41.00",
      mundial: "2º",
      nacional: "1º",
    });
    expect(tabela[1].linhas[0]).toMatchObject({ local: "—", online: "—", mundial: "—" });
  });

  it("lista todos os países com bandeira em português", () => {
    const paises = opcoesDePaises();
    expect(paises.length).toBe(249);
    expect(paises.find((p) => p.codigo === "BR").rotulo).toBe("🇧🇷 Brasil");
  });
});
