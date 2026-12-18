import { CORES, FONTE } from "../cena/papel.js";
import { DESENHISTAS, VISUAL_DO_KIT_PADRAO, criarPincel, elipse, retanguloArredondado } from "./kit.js";
import {
  LETRAS_POR_SEGUNDO,
  criarRelogio,
  letrasVisiveis,
  localizar,
  quadroDoTempo,
  sonsDoIntervalo,
  tempoDoQuadro,
  valorEm,
  visivelEm,
} from "./tempo.js";

export const FOLHA = { largura: 844, altura: 390 };
const PASSO_DA_PAUTA = 26;
const ROTULO_PULAR = "pular ▸▸";
const DICA = "toque para passar ▸";

function resolver(objeto, t) {
  const resolvido = {};
  for (const [chave, valor] of Object.entries(objeto)) resolvido[chave] = valorEm(valor, t);
  return resolvido;
}

function desenharPapel(ctx, largura, altura, geometria) {
  ctx.fillStyle = CORES.papel;
  ctx.fillRect(0, 0, largura, altura);
  const passo = PASSO_DA_PAUTA * geometria.escala;
  ctx.strokeStyle = CORES.pauta;
  ctx.lineWidth = Math.max(1, 1.6 * geometria.escala);
  ctx.globalAlpha = 0.8;
  const primeira = geometria.oy - Math.ceil(geometria.oy / passo) * passo + passo * 0.5;
  for (let y = primeira; y < altura; y += passo) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(largura, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = CORES.margem;
  ctx.lineWidth = Math.max(1.5, 2.2 * geometria.escala);
  const margem = geometria.ox + 44 * geometria.escala;
  ctx.beginPath();
  ctx.moveTo(margem, 0);
  ctx.lineTo(margem, altura);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function desenharCantoDobrado(ctx, largura, altura, escala, quadro) {
  const lado = 46 * escala;
  const sobe = Math.sin(quadro * 0.7) * 2 * escala;
  ctx.fillStyle = "#e9dfc3";
  ctx.strokeStyle = CORES.grafite;
  ctx.lineWidth = Math.max(1.5, 2 * escala);
  ctx.beginPath();
  ctx.moveTo(largura, altura - lado - sobe);
  ctx.lineTo(largura - lado - sobe, altura);
  ctx.lineTo(largura - lado * 0.15, altura - lado * 0.15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function quebrar(ctx, texto, larguraMaxima) {
  const palavras = texto.split(" ");
  const linhas = [];
  let atual = "";
  for (const palavra of palavras) {
    const tentativa = atual ? `${atual} ${palavra}` : palavra;
    if (atual && ctx.measureText(tentativa).width > larguraMaxima) {
      linhas.push(atual);
      atual = palavra;
    } else atual = tentativa;
  }
  if (atual) linhas.push(atual);
  return linhas;
}

function desenharBalao(ctx, quadro, balao, t) {
  const idade = t - balao.inicio;
  const p = criarPincel(ctx, quadro, 40);
  const tamanho = 24;
  ctx.font = `${tamanho}px ${FONTE}`;
  const linhas = quebrar(ctx, balao.texto, 300);
  const largura = Math.max(...linhas.map((l) => ctx.measureText(l).width)) + 34;
  const altura = linhas.length * tamanho * 1.15 + 22;
  const surgimento = Math.min(1, 0.55 + idade * 5);
  ctx.save();
  ctx.translate(balao.x, balao.y);
  ctx.scale(surgimento, surgimento);
  const [ax, ay] = balao.alvo;
  const dx = ax - balao.x;
  const dy = ay - balao.y;
  const base = altura / 2;
  p.forma(
    [
      [Math.max(-largura / 2 + 14, Math.min(largura / 2 - 14, dx * 0.5)) - 11, base - 2],
      [dx, dy],
      [Math.max(-largura / 2 + 14, Math.min(largura / 2 - 14, dx * 0.5)) + 11, base - 2],
    ],
    { cor: CORES.grafite, largura: 3, preenche: "#ffffff" }
  );
  p.forma(retanguloArredondado(-largura / 2, -altura / 2, largura, altura, 16), { cor: CORES.grafite, largura: 3, preenche: "#ffffff" });
  linhas.forEach((linha, i) => {
    p.texto(linha, 0, -altura / 2 + 11 + tamanho * 0.9 + i * tamanho * 1.15, { tamanho, cor: CORES.grafite, alinhar: "center" });
  });
  ctx.restore();
}

function desenharLegenda(ctx, quadro, legenda, t) {
  if (!legenda || t < legenda.inicio) return;
  const tamanho = legenda.tamanho ?? 28;
  ctx.font = `${tamanho}px ${FONTE}`;
  const cheio = ctx.measureText(legenda.texto).width;
  const letras = letrasVisiveis(legenda.texto, t, legenda.inicio, LETRAS_POR_SEGUNDO);
  const p = criarPincel(ctx, quadro, 50);
  const largura = cheio + 44;
  const altura = tamanho * 1.5;
  const cx = FOLHA.largura / 2;
  const topo = 358 - altura;
  p.forma(retanguloArredondado(cx - largura / 2, topo, largura, altura, 12), {
    cor: CORES.tinta,
    largura: 2.5,
    preenche: "rgba(251, 247, 234, 0.92)",
    amplitude: 1,
  });
  p.texto(legenda.texto.slice(0, letras), cx - cheio / 2, topo + altura * 0.72, { tamanho, cor: CORES.grafite });
}

function desenharMarcadores(ctx, quadro, posicao, total) {
  const p = criarPincel(ctx, quadro, 60);
  for (let i = 0; i < total; i++) {
    const ativo = i === posicao.indice;
    p.forma(elipse(24 + i * 18, 20, ativo ? 6 : 4, ativo ? 6 : 4, 10), {
      cor: CORES.tinta,
      largura: 2,
      preenche: i <= posicao.indice ? CORES.tinta : "#ffffff",
      amplitude: 0.4,
    });
  }
  ctx.font = `15px ${FONTE}`;
  ctx.fillStyle = "#8a8578";
  ctx.textAlign = "right";
  ctx.fillText(DICA, FOLHA.largura - 14, FOLHA.altura - 8);
}

export function geometriaDaFolha(largura, altura) {
  const escala = Math.min(largura / FOLHA.largura, altura / FOLHA.altura);
  return { escala, ox: (largura - FOLHA.largura * escala) / 2, oy: (altura - FOLHA.altura * escala) / 2 };
}

export function desenharQuadro(ctx, animacao, t, { visual = VISUAL_DO_KIT_PADRAO } = {}) {
  const largura = ctx.canvas.width;
  const altura = ctx.canvas.height;
  const geometria = geometriaDaFolha(largura, altura);
  const quadro = quadroDoTempo(t);
  const tq = tempoDoQuadro(quadro);
  const posicao = localizar(animacao, tq);
  const cena = animacao.cenas[posicao.indice];
  const tl = posicao.local;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  desenharPapel(ctx, largura, altura, geometria);
  desenharCantoDobrado(ctx, largura, altura, geometria.escala, quadro);
  ctx.setTransform(geometria.escala, 0, 0, geometria.escala, geometria.ox, geometria.oy);
  cena.objetos.forEach((objeto, indice) => {
    if (!visivelEm(objeto, tl)) return;
    const desenhar = DESENHISTAS[objeto.tipo];
    if (!desenhar) return;
    const estado = resolver(objeto, tl);
    estado.quadro = quadro;
    estado.t = tl;
    estado.semente = (estado.semente ?? 1) + indice * 7;
    if (objeto.tipo === "escrito") estado.letras = letrasVisiveis(objeto.texto, tl, objeto.inicio ?? 0, objeto.velocidade);
    desenhar(ctx, estado, visual);
  });
  for (const balao of cena.baloes ?? []) {
    if (tl >= balao.inicio && tl < (balao.fim ?? Infinity)) desenharBalao(ctx, quadro, balao, tl);
  }
  desenharLegenda(ctx, quadro, cena.legenda, tl);
  desenharMarcadores(ctx, quadro, posicao, animacao.cenas.length);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

function acionarSom(audio, som, pendentes) {
  const funcao = audio?.[som.som];
  if (typeof funcao !== "function") return;
  if (som.duracao) {
    const valor = som.valor ?? true;
    funcao.call(audio, valor);
    const fim = typeof valor === "number" ? 0 : false;
    pendentes.push(setTimeout(() => funcao.call(audio, fim), som.duracao * 1000));
    return;
  }
  funcao.call(audio, som.valor);
}

export function tocarAnimacao(
  animacao,
  { audio, visual = VISUAL_DO_KIT_PADRAO, aoTerminar = () => {}, documento = document, janela = window } = {}
) {
  const relogio = criarRelogio(animacao);
  const raiz = documento.createElement("div");
  raiz.className = "animacao";
  raiz.setAttribute("role", "img");
  raiz.setAttribute("aria-label", `Animação: ${animacao.titulo ?? animacao.id}`);
  const canvas = documento.createElement("canvas");
  const botao = documento.createElement("button");
  botao.type = "button";
  botao.className = "animacao-pular";
  botao.textContent = ROTULO_PULAR;
  raiz.append(canvas, botao);
  documento.body.append(raiz);
  const ctx = canvas.getContext("2d");
  const pendentes = [];
  let ativo = true;
  let quadroDesenhado = -1;
  let frameId = 0;
  let anterior = performance.now();
  let tamanho = "";

  function ajustar() {
    const caixa = raiz.getBoundingClientRect();
    const densidade = Math.min(janela.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(caixa.width * densidade));
    const h = Math.max(1, Math.round(caixa.height * densidade));
    const chave = `${w}x${h}`;
    if (chave === tamanho) return;
    tamanho = chave;
    canvas.width = w;
    canvas.height = h;
    quadroDesenhado = -1;
  }

  function silenciar() {
    for (const id of pendentes) clearTimeout(id);
    pendentes.length = 0;
    audio?.riscar?.(false);
    audio?.borracha?.(0);
  }

  function encerrar(motivo, avisar = true) {
    if (!ativo) return;
    ativo = false;
    cancelAnimationFrame(frameId);
    janela.removeEventListener("keydown", aoTecla, true);
    janela.removeEventListener("resize", ajustar);
    silenciar();
    raiz.remove();
    if (avisar) aoTerminar(motivo);
  }

  function disparar(intervalo) {
    for (const som of sonsDoIntervalo(animacao, intervalo.de, intervalo.ate)) acionarSom(audio, som, pendentes);
  }

  function passar() {
    const antes = relogio.posicao.indice;
    relogio.passar();
    if (relogio.terminou) return encerrar("fim");
    if (relogio.posicao.indice !== antes) silenciar();
  }

  function aoTecla(e) {
    if (e.repeat || ["Shift", "Control", "Alt", "Meta"].includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.code === "Escape") return encerrar("pulou");
    passar();
  }

  botao.addEventListener("pointerdown", (e) => e.stopPropagation());
  botao.addEventListener("click", (e) => {
    e.stopPropagation();
    encerrar("pulou");
  });
  raiz.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    passar();
  });
  janela.addEventListener("keydown", aoTecla, true);
  janela.addEventListener("resize", ajustar);

  function tick(agora) {
    if (!ativo) return;
    const dt = Math.min(0.1, (agora - anterior) / 1000);
    anterior = agora;
    ajustar();
    const intervalo = relogio.avancar(dt);
    disparar(intervalo);
    if (relogio.terminou) return encerrar("fim");
    const quadro = quadroDoTempo(relogio.t);
    if (quadro !== quadroDesenhado) {
      quadroDesenhado = quadro;
      desenharQuadro(ctx, animacao, relogio.t, { visual });
    }
    frameId = requestAnimationFrame(tick);
  }

  ajustar();
  desenharQuadro(ctx, animacao, 0, { visual });
  quadroDesenhado = 0;
  frameId = requestAnimationFrame((agora) => {
    anterior = agora;
    tick(agora);
  });

  return {
    parar: () => encerrar("parado", false),
    get ativo() {
      return ativo;
    },
  };
}
