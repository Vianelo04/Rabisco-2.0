import { CATEGORIAS } from "./catalogo.js";

export const ENVELOPE = { lado: 0.36, topo: 0.95 };

const CHAVES_DA_SKIN = ["id", "categoria", "nome", "pacote", "gratis", "visual"];

const CHAVES_VISUAIS = {
  personagem: ["cabeca", "cachecol", "acessorios", "derrota"],
  borracha: ["corpo", "capa", "farelo", "forma"],
  tema: ["papel", "pauta", "papelQuadriculado", "grade", "papelLiso", "margem", "mesa", "veio", "marcaDagua", "doodles", "itens"],
};

const OBRIGATORIAS = {
  personagem: ["cabeca", "cachecol", "acessorios"],
  borracha: ["corpo", "capa"],
  tema: ["papel", "pauta", "papelQuadriculado", "grade", "papelLiso", "margem", "mesa", "veio", "marcaDagua"],
};

const MEDIDAS = {
  esfera: ["diametro"],
  caixa: ["largura", "altura", "profundidade"],
  cilindro: ["diametro", "altura"],
  toro: ["diametro", "espessura"],
  cone: ["diametro", "altura"],
  capsula: ["diametro", "altura"],
};

const CHAVES_DO_ACESSORIO = ["forma", "cor", "posicao", "rotacao", "medidas"];
export const VEIOS = ["madeira", "estrelas", "ondas", "pegadas"];
export const DESENHOS_DE_MARCA = ["estrelas", "conchas", "folhas"];
export const DERROTAS = ["osso"];
export const FORMAS_DA_BORRACHA = ["meteoro"];
export const TROCAS_DE_DOODLE = { flor: ["samambaia"], balao: ["ovo"] };
export const ITENS_DO_TEMA = { checkpoint: ["ovo"], tinta: ["folha"], saida: ["ninho"] };
export const MAXIMO_DE_ACESSORIOS = 6;
const OPACIDADE_MAXIMA = 0.08;

const ehCor = (v) => typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
const ehNumero = (v) => typeof v === "number" && Number.isFinite(v);
const ehTrio = (v) => Array.isArray(v) && v.length === 3 && v.every(ehNumero);
const ehObjeto = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function sobras(objeto, permitidas) {
  return Object.keys(objeto).filter((k) => !permitidas.includes(k));
}

function trocasValidas(trocas, permitidas) {
  if (!ehObjeto(trocas) || !Object.keys(trocas).length) return false;
  return Object.entries(trocas).every(([original, troca]) => Object.hasOwn(permitidas, original) && permitidas[original].includes(troca));
}

function meiaCaixa(acessorio) {
  const m = acessorio.medidas;
  if (acessorio.forma === "esfera") return [m.diametro / 2, m.diametro / 2, m.diametro / 2];
  if (acessorio.forma === "caixa") return [m.largura / 2, m.altura / 2, m.profundidade / 2];
  if (["cilindro", "cone", "capsula"].includes(acessorio.forma)) return [m.diametro / 2, m.altura / 2, m.diametro / 2];
  const raio = m.diametro / 2 + m.espessura / 2;
  return [raio, m.espessura / 2, raio];
}

function girar([x, y, z], [rx, ry, rz]) {
  const [cz, sz] = [Math.cos(rz), Math.sin(rz)];
  [x, y] = [x * cz - y * sz, x * sz + y * cz];
  const [cx, sx] = [Math.cos(rx), Math.sin(rx)];
  [y, z] = [y * cx - z * sx, y * sx + z * cx];
  const [cy, sy] = [Math.cos(ry), Math.sin(ry)];
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  return [x, y, z];
}

export function caixaDoAcessorio(acessorio) {
  const [hx, hy, hz] = meiaCaixa(acessorio);
  const rotacao = acessorio.rotacao ?? [0, 0, 0];
  const extremos = [0, 0, 0];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      for (const sz of [-1, 1]) {
        const canto = girar([sx * hx, sy * hy, sz * hz], rotacao);
        for (let i = 0; i < 3; i++) extremos[i] = Math.max(extremos[i], Math.abs(canto[i]));
      }
  const [px, py, pz] = acessorio.posicao;
  return {
    min: [px - extremos[0], py - extremos[1], pz - extremos[2]],
    max: [px + extremos[0], py + extremos[1], pz + extremos[2]],
  };
}

function errosDoAcessorio(acessorio, i) {
  const onde = `acessório ${i}`;
  if (!ehObjeto(acessorio)) return [`${onde} não é um objeto`];
  const erros = sobras(acessorio, CHAVES_DO_ACESSORIO).map((k) => `${onde} tem a chave proibida ${k}`);
  if (!MEDIDAS[acessorio.forma]) return [...erros, `${onde} tem forma desconhecida`];
  if (!ehCor(acessorio.cor)) erros.push(`${onde} sem cor válida`);
  if (!ehTrio(acessorio.posicao)) erros.push(`${onde} sem posição válida`);
  if (acessorio.rotacao !== undefined && !ehTrio(acessorio.rotacao)) erros.push(`${onde} com rotação inválida`);
  const medidas = acessorio.medidas;
  if (!ehObjeto(medidas)) return [...erros, `${onde} sem medidas`];
  erros.push(...sobras(medidas, MEDIDAS[acessorio.forma]).map((k) => `${onde} tem a medida proibida ${k}`));
  if (!MEDIDAS[acessorio.forma].every((k) => ehNumero(medidas[k]) && medidas[k] > 0)) erros.push(`${onde} com medida inválida`);
  if (erros.length) return erros;
  if (acessorio.forma === "capsula" && medidas.altura < medidas.diametro) erros.push(`${onde} é uma cápsula mais larga que alta`);
  const { min, max } = caixaDoAcessorio(acessorio);
  const lado = ENVELOPE.lado + 1e-9;
  if (Math.max(Math.abs(min[0]), Math.abs(max[0])) > lado) erros.push(`${onde} passa de |x| ${ENVELOPE.lado}`);
  if (Math.max(Math.abs(min[2]), Math.abs(max[2])) > lado) erros.push(`${onde} passa de |z| ${ENVELOPE.lado}`);
  if (max[1] > ENVELOPE.topo + 1e-9) erros.push(`${onde} passa de y ${ENVELOPE.topo}`);
  return erros;
}

function errosDoVisual(categoria, visual) {
  if (!ehObjeto(visual)) return ["visual não é um objeto"];
  const erros = sobras(visual, CHAVES_VISUAIS[categoria]).map((k) => `chave não visual: ${k}`);
  for (const k of OBRIGATORIAS[categoria]) if (!(k in visual)) erros.push(`falta ${k}`);
  if (erros.length) return erros;

  if (categoria === "personagem") {
    if (!ehCor(visual.cabeca) || !ehCor(visual.cachecol)) erros.push("cor inválida");
    if (!Array.isArray(visual.acessorios)) return [...erros, "acessorios não é uma lista"];
    if (visual.acessorios.length > MAXIMO_DE_ACESSORIOS) erros.push(`mais de ${MAXIMO_DE_ACESSORIOS} acessórios`);
    visual.acessorios.forEach((a, i) => erros.push(...errosDoAcessorio(a, i)));
    if (visual.derrota !== undefined && !DERROTAS.includes(visual.derrota)) erros.push("derrota inválida");
  }
  if (categoria === "borracha") {
    if (!ehCor(visual.corpo) || !ehCor(visual.capa)) erros.push("cor inválida");
    if (visual.farelo !== undefined && !(Array.isArray(visual.farelo) && visual.farelo.length === 2 && visual.farelo.every(ehCor)))
      erros.push("farelo inválido");
    if (visual.forma !== undefined && !FORMAS_DA_BORRACHA.includes(visual.forma)) erros.push("forma inválida");
  }
  if (categoria === "tema") {
    for (const k of ["papel", "pauta", "papelQuadriculado", "grade", "papelLiso", "margem"])
      if (!ehCor(visual[k])) erros.push(`${k} inválido`);
    const mesa = visual.mesa;
    if (!ehObjeto(mesa) || sobras(mesa, ["cena", "rasgo"]).length || !ehCor(mesa.cena) || !ehCor(mesa.rasgo)) erros.push("mesa inválida");
    if (!VEIOS.includes(visual.veio)) erros.push("veio inválido");
    const marca = visual.marcaDagua;
    if (marca !== null) {
      const valida =
        ehObjeto(marca) &&
        !sobras(marca, ["desenho", "opacidade"]).length &&
        DESENHOS_DE_MARCA.includes(marca.desenho) &&
        ehNumero(marca.opacidade) &&
        marca.opacidade > 0 &&
        marca.opacidade <= OPACIDADE_MAXIMA;
      if (!valida) erros.push("marca-d'água inválida");
    }
    if (visual.doodles !== undefined && !trocasValidas(visual.doodles, TROCAS_DE_DOODLE)) erros.push("doodles inválidos");
    if (visual.itens !== undefined && !trocasValidas(visual.itens, ITENS_DO_TEMA)) erros.push("itens inválidos");
  }
  return erros;
}

export function errosDaSkin(skin) {
  if (!ehObjeto(skin)) return ["skin não é um objeto"];
  const erros = sobras(skin, CHAVES_DA_SKIN).map((k) => `chave não visual: ${k}`);
  if (typeof skin.id !== "string" || !/^[a-z0-9-]+$/.test(skin.id)) erros.push("id inválido");
  if (!CATEGORIAS.includes(skin.categoria)) return [...erros, "categoria desconhecida"];
  if (typeof skin.nome !== "string" || !skin.nome.trim()) erros.push("nome vazio");
  if (typeof skin.gratis !== "boolean") erros.push("gratis precisa ser verdadeiro ou falso");
  if (skin.pacote !== null && typeof skin.pacote !== "string") erros.push("pacote inválido");
  if (skin.gratis === false && !skin.pacote) erros.push("skin paga sem pacote");
  return [...erros, ...errosDoVisual(skin.categoria, skin.visual)];
}

export function errosDoCatalogo(catalogo) {
  const erros = [];
  const vistos = new Set();
  for (const skin of catalogo) {
    for (const e of errosDaSkin(skin)) erros.push(`${skin?.id ?? "?"}: ${e}`);
    if (vistos.has(skin?.id)) erros.push(`${skin.id}: id repetido`);
    vistos.add(skin?.id);
  }
  for (const categoria of CATEGORIAS) {
    const padroes = catalogo.filter((s) => s?.categoria === categoria && s.gratis);
    if (padroes.length !== 1) erros.push(`${categoria}: precisa de exatamente um padrão grátis`);
  }
  return erros;
}
