import { readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { NullEngine, Scene, Vector3, HavokPlugin } from "@babylonjs/core";
import HavokPhysics from "@babylonjs/havok";
import { Jogador } from "../../src/jogo/jogador.js";
import { Borracha, MOLDES_DA_BORRACHA } from "../../src/jogo/borracha.js";
import { DURACAO_DA_DERROTA, POSES_DE_DERROTA, criarDerrota } from "../../src/jogo/derrota.js";
import { ESPERA_PARA_O_FIM_MS, ESPERA_PARA_REVIVER_MS } from "../../src/jogo/esperas.js";
import { construirFase } from "../../src/fases/construtor.js";
import { TAMPA_ABERTA } from "../../src/fases/itensDoTema.js";
import { FASES } from "../../src/fases/index.js";
import { DOODLES_DO_TEMA } from "../../src/cena/doodlesDoTema.js";
import { desenharDoodle } from "../../src/cena/papel.js";
import { DESENHOS_DA_FEIRA } from "../../src/fases/capitulo3/doodles.js";
import { SKINS, TEMA_PADRAO, skinPorId } from "../../src/skins/catalogo.js";
import {
  DERROTAS,
  FORMAS_DA_BORRACHA,
  ITENS_DO_TEMA,
  MAXIMO_DE_ACESSORIOS,
  TROCAS_DE_DOODLE,
  errosDaSkin,
} from "../../src/skins/validador.js";
import { CHAVE_DAS_SKINS, criarColecao } from "../../src/skins/colecao.js";
import { camadasDoPacote, cartoesDePacotes, pacoteCompleto } from "../../src/interface/textosDasSkins.js";

const WASM = new URL("../../../../node_modules/@babylonjs/havok/lib/esm/HavokPhysics.wasm", import.meta.url);
const RABISSAURO = skinPorId("rabissauro");
const METEORO = skinPorId("meteoro-da-extincao");
const JURASSICO = skinPorId("caderno-jurassico");
const PERIGO = "#d64545";

let havok;
let engine;
let cenas = [];
const larguras = [];

const nada = () =>
  new Proxy(function () {}, {
    get: (alvo, chave) => (chave === "measureText" ? () => ({ width: 10 }) : nada()),
    apply: () => nada(),
    set: () => true,
  });

beforeAll(async () => {
  globalThis.OffscreenCanvas = class {
    constructor(largura, altura) {
      this.width = largura;
      this.height = altura;
      larguras.push(`${largura}x${altura}`);
    }
    getContext() {
      return nada();
    }
  };
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  havok = await HavokPhysics({ wasmBinary: readFileSync(WASM) });
  engine = new NullEngine();
});

afterAll(() => {
  delete globalThis.OffscreenCanvas;
  vi.restoreAllMocks();
});

afterEach(() => {
  cenas.forEach((c) => c.dispose());
  cenas = [];
});

function novaCena() {
  const scene = new Scene(engine);
  scene.enablePhysics(new Vector3(0, -9.8, 0), new HavokPlugin(false, havok));
  cenas.push(scene);
  return scene;
}

function sombrasFalsas() {
  const nomes = [];
  return { addShadowCaster: (m) => nomes.push(m.name), nomes };
}

const arredondar = (lista) => lista.map((v) => +v.toFixed(4));

function caixaNoMundo(malha) {
  malha.computeWorldMatrix(true);
  const caixa = malha.getBoundingInfo().boundingBox;
  return { min: arredondar(caixa.minimumWorld.asArray()), max: arredondar(caixa.maximumWorld.asArray()) };
}

function caixaEm(malha, no) {
  no.computeWorldMatrix(true);
  malha.computeWorldMatrix(true);
  const inversa = no.getWorldMatrix().clone().invert();
  const cantos = malha.getBoundingInfo().boundingBox.vectorsWorld.map((v) => Vector3.TransformCoordinates(v, inversa));
  const min = [0, 1, 2].map((i) => Math.min(...cantos.map((c) => c.asArray()[i])));
  const max = [0, 1, 2].map((i) => Math.max(...cantos.map((c) => c.asArray()[i])));
  return { min, max };
}

function matiz(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const saturacao = max === 0 ? 0 : (max - min) / max;
  if (max === min) return { graus: 0, saturacao };
  let graus;
  if (max === r) graus = ((g - b) / (max - min)) % 6;
  else if (max === g) graus = (b - r) / (max - min) + 2;
  else graus = (r - g) / (max - min) + 4;
  return { graus: (graus * 60 + 360) % 360, saturacao };
}

const ehVermelho = (hex) => {
  const { graus, saturacao } = matiz(hex);
  return saturacao > 0.3 && (graus < 25 || graus > 335);
};

describe("regras do pacote completo", () => {
  it("o validador só aceita camadas que têm desenho ou molde no jogo", () => {
    expect([...DERROTAS].sort()).toEqual([...POSES_DE_DERROTA].sort());
    expect([...FORMAS_DA_BORRACHA].sort()).toEqual(
      Object.keys(MOLDES_DA_BORRACHA)
        .filter((k) => k !== "bloco")
        .sort()
    );
    for (const trocas of Object.values(TROCAS_DE_DOODLE)) for (const t of trocas) expect(DOODLES_DO_TEMA[t]).toBeTypeOf("function");
    expect(Object.keys(ITENS_DO_TEMA).sort()).toEqual(["checkpoint", "saida", "tinta"]);
  });

  it("recusa camadas desconhecidas, trocas vazias e boneco com mais de 6 peças", () => {
    const comVisual = (skin, visual) => errosDaSkin({ ...skin, visual: { ...skin.visual, ...visual } });
    expect(comVisual(RABISSAURO, { derrota: "explosao" })).toContain("derrota inválida");
    expect(comVisual(METEORO, { forma: "estrela" })).toContain("forma inválida");
    expect(comVisual(JURASSICO, { doodles: {} })).toContain("doodles inválidos");
    expect(comVisual(JURASSICO, { doodles: { tachinha: "ovo" } })).toContain("doodles inválidos");
    expect(comVisual(JURASSICO, { doodles: { constructor: "ovo" } })).toContain("doodles inválidos");
    expect(comVisual(JURASSICO, { itens: { saida: "ovo" } })).toContain("itens inválidos");
    expect(comVisual(JURASSICO, { itens: { perigo: "ovo" } })).toContain("itens inválidos");
    const espinho = RABISSAURO.visual.acessorios[1];
    const sete = Array.from({ length: MAXIMO_DE_ACESSORIOS + 1 }, () => espinho);
    expect(comVisual(RABISSAURO, { acessorios: sete })).toContain(`mais de ${MAXIMO_DE_ACESSORIOS} acessórios`);
    const largaDemais = { ...RABISSAURO.visual.acessorios[0], medidas: { diametro: 0.3, altura: 0.2 } };
    expect(comVisual(RABISSAURO, { acessorios: [largaDemais] })).toContain("acessório 0 é uma cápsula mais larga que alta");
  });

  it("o pacote Dinossauros é completo e lista tudo que muda; os outros são só de cor", () => {
    expect(pacoteCompleto("dinossauros")).toBe(true);
    expect(camadasDoPacote("dinossauros")).toEqual([
      "o boneco",
      "o formato da Borracha",
      "o papel e a mesa",
      "os desenhos do fundo",
      "os itens do mapa",
      "a pose de derrota",
    ]);
    for (const pacote of ["espaco", "ferias"]) {
      expect(pacoteCompleto(pacote)).toBe(false);
      expect(camadasDoPacote(pacote)).toEqual(["o boneco", "as cores da Borracha", "o papel e a mesa"]);
    }
  });
});

describe("boneco do pacote completo", () => {
  function montar(aparencia) {
    const scene = novaCena();
    const sombras = sombrasFalsas();
    const efeitos = { derrota: vi.fn() };
    const jogador = aparencia ? new Jogador(scene, {}, sombras, efeitos, {}, aparencia) : new Jogador(scene, {}, sombras, efeitos, {});
    return { scene, sombras, jogador, efeitos };
  }

  it("nenhum personagem passa de 6 peças extras, e a cápsula e as sombras não mudam", () => {
    const padrao = montar();
    for (const skin of SKINS.filter((s) => s.categoria === "personagem")) {
      const { scene, sombras, jogador } = montar(skin.visual);
      expect(scene.meshes.length - padrao.scene.meshes.length).toBeLessThanOrEqual(MAXIMO_DE_ACESSORIOS);
      expect(caixaNoMundo(jogador.capsula)).toEqual(caixaNoMundo(padrao.jogador.capsula));
      expect(sombras.nomes).toEqual(padrao.sombras.nomes);
    }
  });

  it("o Rabissauro tem focinho de cápsula e espinhos e rabo de cone dentro do envelope", () => {
    const { scene, jogador } = montar(RABISSAURO.visual);
    const acessorios = scene.meshes.filter((m) => m.name.startsWith("acessorio"));
    expect(acessorios).toHaveLength(5);
    expect(acessorios[0].getTotalVertices()).toBeGreaterThan(0);
    for (const malha of acessorios) {
      const { min, max } = caixaEm(malha, jogador.raiz);
      expect(Math.max(Math.abs(min[0]), Math.abs(max[0]))).toBeLessThanOrEqual(0.36 + 1e-3);
      expect(max[1]).toBeLessThanOrEqual(0.95 + 1e-3);
    }
  });

  it("morrer e reviver ficam iguais; o Rabissauro só pede o osso no lugar onde caiu", () => {
    const padrao = montar();
    const dino = montar(RABISSAURO.visual);
    for (const { jogador } of [padrao, dino]) {
      jogador.teleportar(new Vector3(3, 2, 0));
      jogador.morrer();
      expect(jogador.morto).toBe(true);
      expect(jogador.raiz.isEnabled()).toBe(false);
      expect(jogador.corpo.getLinearVelocity().asArray()).toEqual([0, 0, 0]);
      jogador.reviver(new Vector3(1, 1, 0));
      expect(jogador.morto).toBe(false);
      expect(jogador.raiz.isEnabled()).toBe(true);
      expect(jogador.squash).toBe(1.4);
    }
    expect(padrao.efeitos.derrota).not.toHaveBeenCalled();
    expect(dino.efeitos.derrota).toHaveBeenCalledTimes(1);
    const [onde, tipo] = dino.efeitos.derrota.mock.calls[0];
    expect(tipo).toBe("osso");
    expect(onde.asArray()).toEqual([3, 2, 0]);
  });
});

describe("pose de derrota", () => {
  it("dura meio segundo, termina antes de reviver e só gira e muda de escala", () => {
    expect(DURACAO_DA_DERROTA).toBe(0.5);
    expect(DURACAO_DA_DERROTA * 1000).toBeLessThan(Math.min(ESPERA_PARA_REVIVER_MS, ESPERA_PARA_O_FIM_MS));
    expect([ESPERA_PARA_REVIVER_MS, ESPERA_PARA_O_FIM_MS]).toEqual([750, 700]);
    const scene = novaCena();
    const derrota = criarDerrota(scene, new Vector3(4, 1.5, 0), "osso");
    const malha = derrota.malha;
    const posicoes = new Set();
    const giros = new Set();
    for (let i = 0; i < 9; i++) {
      posicoes.add(malha.position.asArray().join());
      giros.add(+malha.rotation.z.toFixed(3));
      expect(malha.rotation.x).toBe(0);
      expect(malha.rotation.y).toBe(0);
      derrota.avancar(0.05);
    }
    expect([...posicoes]).toEqual(["4,1.5,-1"]);
    expect(giros.size).toBeGreaterThan(1);
    expect(malha.isDisposed()).toBe(false);
    derrota.avancar(0.1);
    expect(derrota.terminou).toBe(true);
    expect(malha.isDisposed()).toBe(true);
    expect(scene.meshes).toHaveLength(0);
    derrota.avancar(0.1);
  });
});

describe("Borracha meteoro", () => {
  function montar(aparencia) {
    const scene = novaCena();
    const sombras = sombrasFalsas();
    const borracha = aparencia ? new Borracha(scene, sombras, null, 4.6, aparencia) : new Borracha(scene, sombras, null);
    return { scene, sombras, borracha };
  }

  const rosto = (scene) =>
    scene.meshes.filter((m) => ["olhoB", "pupila", "sobrancelha", "boca"].includes(m.name)).map((m) => arredondar(m.position.asArray()));

  it("ganha uma forma só, fica dentro da caixa de 2,3 por 2,5 e mantém rosto, contorno e farelo", () => {
    const padrao = montar();
    const { scene, sombras, borracha } = montar(METEORO.visual);
    const nomes = scene.meshes.map((m) => m.name);
    expect(nomes.filter((n) => !padrao.scene.meshes.some((m) => m.name === n))).toEqual(["borrachaExtra"]);
    expect(scene.meshes.length - padrao.scene.meshes.length).toBe(1);
    expect(sombras.nomes).toEqual([...padrao.sombras.nomes, "borrachaExtra"]);
    expect(rosto(scene)).toEqual(rosto(padrao.scene));
    for (const nome of ["borrachaCorpo", "borrachaExtra"]) {
      const malha = scene.meshes.find((m) => m.name === nome);
      const { min, max } = caixaEm(malha, borracha.corpoNo);
      expect(Math.max(-min[0], max[0])).toBeLessThanOrEqual(1.15 + 1e-3);
      expect(Math.max(-min[1], max[1])).toBeLessThanOrEqual(1.25 + 1e-3);
      expect(Math.max(-min[2], max[2])).toBeLessThanOrEqual(0.7 + 1e-3);
    }
    for (const nome of ["borrachaCorpo", "borrachaExtra", "borrachaCapa"]) {
      const malha = scene.getMeshByName(nome);
      expect(malha.renderOutline).toBe(true);
      expect(malha.outlineWidth).toBe(0.04);
      expect(malha.parent).toBe(borracha.corpoNo);
    }
    const corpoDeHoje = caixaEm(padrao.scene.getMeshByName("borrachaCorpo"), padrao.borracha.corpoNo);
    const capaDeHoje = caixaEm(padrao.scene.getMeshByName("borrachaCapa"), padrao.borracha.corpoNo);
    for (const nome of ["borrachaCorpo", "borrachaExtra", "borrachaCapa"]) {
      const { min, max } = caixaEm(scene.getMeshByName(nome), borracha.corpoNo);
      for (let i = 0; i < 3; i++) {
        expect(min[i]).toBeGreaterThanOrEqual(Math.min(corpoDeHoje.min[i], capaDeHoje.min[i]) - 1e-3);
        expect(max[i]).toBeLessThanOrEqual(Math.max(corpoDeHoje.max[i], capaDeHoje.max[i]) + 1e-3);
      }
    }
    expect(scene.particleSystems).toHaveLength(padrao.scene.particleSystems.length);
    expect(borracha.farelos.getCapacity()).toBe(padrao.borracha.farelos.getCapacity());
  });

  it("pega o jogador nos mesmos lugares que a Borracha de hoje", () => {
    const resultado = (aparencia) => {
      const { borracha } = montar(aparencia);
      borracha.resetar({ x: 13, y: -0.4 }, 0);
      const toques = [];
      for (let x = -3; x <= 3; x += 0.25)
        for (let y = -3; y <= 3; y += 0.25) {
          const jogador = { morto: false, posicao: new Vector3(x, y + 1, 0) };
          let tocou = false;
          borracha.atualizar(0, jogador, { tracos: [] }, () => (tocou = true));
          toques.push(tocou);
        }
      return toques;
    };
    const hoje = resultado();
    expect(hoje.some(Boolean)).toBe(true);
    expect(resultado(METEORO.visual)).toEqual(hoje);
  });
});

describe("fases com o Caderno Jurássico", () => {
  const ITENS = new Set([
    "clipe",
    "vidro",
    "liquido",
    "rolha",
    "orelha",
    "ovoBase",
    "ovoTampa",
    "ovoPinta",
    "folhaDeTinta",
    "gota",
    "bicoDaGota",
    "ninho",
    "graveto",
    "ovoDoNinho",
  ]);

  function montar(def, tema) {
    const scene = new Scene(engine);
    scene.enablePhysics(new Vector3(0, -9.8, 0), new HavokPlugin(false, havok));
    const ctx = { scene, sombras: { addShadowCaster() {} }, brilho: nada(), efeitos: nada(), audio: nada(), plataformas: new Map() };
    if (tema) ctx.tema = tema;
    larguras.length = 0;
    const fase = construirFase(def, ctx);
    const canvas = [...larguras].sort();
    const malhas = scene.meshes.filter((m) => !ITENS.has(m.name)).map((m) => [m.name, ...Object.values(caixaNoMundo(m)).flat()]);
    const itens = scene.meshes.filter((m) => ITENS.has(m.name)).map((m) => m.name);
    const dados = {
      malhas,
      itens,
      canvas,
      corpos: scene.getPhysicsEngine().getBodies().length,
      spawn: fase.spawn.asArray(),
      checkpoints: fase.checkpoints.map((c) => c.posicao.asArray()),
      frascos: fase.frascos.map((f) => f.posicao.asArray()),
      saida: fase.saida.posicao.asArray(),
      no: fase.saida.no.position.asArray(),
    };
    return { scene, fase, dados };
  }

  it("as 13 fases mantêm chão, perigos, gatilhos e posições; só os itens e os desenhos trocam", () => {
    for (const def of FASES) {
      const hoje = montar(def, TEMA_PADRAO.visual);
      const dino = montar(def, JURASSICO.visual);
      const { itens: itensDeHoje, ...restoDeHoje } = hoje.dados;
      const { itens: itensDino, ...restoDino } = dino.dados;
      expect(restoDino).toEqual(restoDeHoje);
      expect(restoDino.canvas.every((c) => c === "256x256" || restoDeHoje.canvas.includes(c))).toBe(true);
      expect(itensDino).not.toContain("clipe");
      expect(itensDino).not.toContain("orelha");
      expect(itensDino.filter((n) => n === "ninho")).toHaveLength(1);
      expect(itensDino.filter((n) => n === "ovoBase")).toHaveLength(def.checkpoints.length);
      expect(itensDino.filter((n) => n === "gota")).toHaveLength(def.frascos.length);
      expect(itensDeHoje.filter((n) => n === "clipe")).toHaveLength(def.checkpoints.length);
      hoje.scene.dispose();
      dino.scene.dispose();
    }
  });

  it("o ovo racha ao ativar, volta ao resetar e a folha de tinta some como o frasco", () => {
    const def = FASES.find((f) => f.checkpoints.length && f.frascos.length);
    const { scene, fase } = montar(def, JURASSICO.visual);
    const ovo = fase.checkpoints[0];
    const casca = () => scene.meshes.find((m) => m.name === "ovoBase" && m.parent === ovo.malha).material.name;
    expect(casca()).toBe("matCasca");
    ovo.ativar();
    expect(ovo.ativo).toBe(true);
    expect(casca()).toBe("matClipeAtivo");
    expect([ovo.tampa.rotation.z, ovo.tampa.position.y]).toEqual([TAMPA_ABERTA.giro, TAMPA_ABERTA.subida]);
    ovo.malha.rotation.y = 0.3;
    ovo.resetar();
    expect(ovo.ativo).toBe(false);
    expect(casca()).toBe("matCasca");
    expect([ovo.tampa.rotation.z, ovo.tampa.position.y, ovo.malha.rotation.y]).toEqual([0, 0, 0]);
    const folha = fase.frascos[0];
    folha.quantidade = 0;
    folha.resetar();
    expect(folha.no.isEnabled()).toBe(false);
    folha.quantidade = 20;
    folha.resetar();
    expect(folha.no.isEnabled()).toBe(true);
    expect(folha.coletado).toBe(false);
    scene.dispose();
  });
});

describe("desenhos do fundo do tema", () => {
  function gravar(desenhar, ...extra) {
    const cores = new Set();
    const alfas = [];
    const ctx = new Proxy(
      {},
      {
        get: (alvo, chave) => (chave in alvo ? alvo[chave] : () => {}),
        set: (alvo, chave, valor) => {
          if (chave === "strokeStyle" || chave === "fillStyle") cores.add(valor.toLowerCase());
          if (chave === "globalAlpha") alfas.push(valor);
          alvo[chave] = valor;
          return true;
        },
      }
    );
    desenhar(ctx, 256, 256, ...extra);
    return { cores: [...cores], alfa: Math.max(...alfas) };
  }

  const ORIGINAIS = {
    flor: () => gravar(desenharDoodle("flor")),
    balao: () => gravar(DESENHOS_DA_FEIRA.balao, "#1d3c8f"),
  };

  it("cada troca usa um tom só, sem vermelho, e nunca fica mais forte que o original", () => {
    expect(Object.keys(ORIGINAIS).sort()).toEqual(Object.keys(TROCAS_DE_DOODLE).sort());
    for (const [original, trocas] of Object.entries(TROCAS_DE_DOODLE)) {
      const antes = ORIGINAIS[original]();
      for (const troca of trocas) {
        const depois = gravar(DOODLES_DO_TEMA[troca]);
        expect(depois.cores).toHaveLength(1);
        expect(ehVermelho(depois.cores[0])).toBe(false);
        expect(depois.cores[0]).not.toBe(PERIGO);
        expect(depois.alfa).toBeLessThanOrEqual(antes.alfa);
      }
    }
  });
});

describe("cartão do pacote completo", () => {
  const HOJE = new Date("2026-12-18T12:00:00").getTime();
  const LOTES = [{ lote: "teste-d", sal: "x", hashes: [], libera: { pacotes: ["dinossauros"] }, ate: "2027-01-31" }];

  function colecaoCom(estado, loja) {
    const dados = new Map(estado ? [[CHAVE_DAS_SKINS, JSON.stringify(estado)]] : []);
    const armazenamento = { getItem: (c) => dados.get(c) ?? null, setItem: (c, v) => dados.set(c, String(v)) };
    return criarColecao({ armazenamento, lotes: LOTES, relogio: () => HOJE, ...(loja ? { loja } : {}) });
  }

  it("só aparece para pacotes completos, bloqueado e pedindo código enquanto não há loja", () => {
    const cartoes = cartoesDePacotes(colecaoCom());
    expect(cartoes.map((c) => c.id)).toEqual(["dinossauros"]);
    expect(cartoes[0]).toMatchObject({
      nome: "Dinossauros",
      imagem: "skins/dinossauros.webp",
      muda: "muda o boneco, o formato da Borracha, o papel e a mesa, os desenhos do fundo, os itens do mapa e a pose de derrota.",
      estado: "bloqueada",
      aviso: "pacote Dinossauros · à venda em breve",
      preco: null,
      podeEquipar: false,
      pedeCodigo: true,
    });
    expect(cartoes[0].skins).toEqual(["rabissauro", "meteoro-da-extincao", "caderno-jurassico"]);
  });

  it("depois do código pode equipar o pacote inteiro e então aparece equipado", () => {
    const posse = { fonte: "codigo", ref: "teste-d", em: "2026-12-18T12:00:00.000Z" };
    const colecao = colecaoCom({
      versao: 1,
      posse: { rabissauro: posse, "meteoro-da-extincao": posse, "caderno-jurassico": posse },
      equipadas: { personagem: "rabisco", borracha: "classica", tema: "caderno" },
      resgatados: ["teste-d"],
    });
    const [antes] = cartoesDePacotes(colecao);
    expect(antes).toMatchObject({ estado: "sua", rotuloDoEstado: "seu", podeEquipar: true, pedeCodigo: false, aviso: "pacote completo" });
    antes.skins.forEach((id) => colecao.equipar(id));
    const [depois] = cartoesDePacotes(colecao);
    expect(depois).toMatchObject({ estado: "equipada", rotuloDoEstado: "pacote equipado", podeEquipar: false });
  });
});
