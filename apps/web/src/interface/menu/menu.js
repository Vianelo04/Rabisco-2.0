import {
  Scene,
  Color4,
  Color3,
  Vector3,
  ArcRotateCamera,
  HemisphericLight,
  DirectionalLight,
  ShadowGenerator,
  MeshBuilder,
  StandardMaterial,
} from "@babylonjs/core";
import { AdvancedDynamicTexture, Rectangle, StackPanel, Control } from "@babylonjs/gui";
import { bandeiraDoPais } from "@rabisco/compartilhado";
import { texto, botao, aoAcionar, criarNavegacao, escalarInterface } from "../componentes.js";
import { CORES } from "../../cena/papel.js";
import { DIFICULDADES } from "../../nucleo/dificuldades.js";
import { progresso } from "../../nucleo/progresso.js";
import { mecanicaDoCapitulo } from "../../mecanicas/index.js";
import { mensagemDoFinal, nomeDaFase } from "../../app/fluxo.js";
import { estaDisponivel, jogadorAtual, verificarConexao } from "../../servicos/ranking.js";
import { fecharTodasAsFolhas } from "../folhas/folha.js";
import { abrirRanking } from "../folhas/folhaRanking.js";
import { abrirPerfil } from "../folhas/folhaPerfil.js";
import { abrirCreditos } from "../folhas/folhaCreditos.js";
import { montarCaderno } from "./caderno3d.js";
import { criarPagina } from "./pagina.js";
import { montarTelaCapitulos } from "./telaCapitulos.js";
import { montarTelaCapitulo } from "./telaCapitulo.js";
import { tocarAnimacaoPorId } from "../../animacoes/index.js";
import { VISUAL_DO_KIT_PADRAO } from "../../animacoes/kit.js";

const CADERNO_X = -6.3;
const LARGURA_PAINEL = 760;
const MARGEM_PAINEL = 60;
const ALTURA_PAINEL = 820;
const ALTURA_PAINEL_COMPACTO = 600;
const TELAS_DE_PAGINA = new Set(["abertura", "final"]);

const CONTROLES = {
  teclado: "A D / ← → andar  ·  ESPAÇO pular  ·  MOUSE desenhar\nZ desfazer  ·  R recomeçar  ·  ESC pausa  ·  M som",
  toque: "◀ ▶ andar  ·  PULAR pular  ·  ↶ desfazer\narraste o dedo na página para desenhar",
  controle: "analógico ou direcional anda  ·  A pula  ·  START pausa\nMOUSE desenha  ·  X desfaz  ·  Y troca o pincel",
};

export function criarMenu({ engine, audio, entrada, fases, capitulos, acoes, destino = "capa" }) {
  const scene = new Scene(engine);
  scene.clearColor = new Color4(0.29, 0.23, 0.17, 1);

  const camera = new ArcRotateCamera("cameraMenu", -Math.PI / 2, Math.PI / 2.15, 15, new Vector3(-3.2, 0, 0), scene);
  camera.inputs.clear();
  new HemisphericLight("luzMenu", new Vector3(0, 1, -0.5), scene).intensity = 0.65;
  const sol = new DirectionalLight("solMenu", new Vector3(0.4, -0.6, 0.7), scene);
  sol.position = new Vector3(-8, 10, -12);
  sol.intensity = 0.7;
  const sombras = new ShadowGenerator(1024, sol);
  sombras.usePercentageCloserFiltering = true;

  const mesa = MeshBuilder.CreatePlane("mesa", { size: 60 }, scene);
  mesa.position.z = 0.6;
  const matMesa = new StandardMaterial("matMesa", scene);
  matMesa.diffuseColor = Color3.FromHexString("#6b5038");
  matMesa.specularColor = Color3.Black();
  mesa.material = matMesa;
  mesa.receiveShadows = true;

  const caderno = montarCaderno(scene, sombras);
  caderno.position.set(CADERNO_X, 0, 0);
  const enquadrarCaderno = (compacta) => {
    if (!compacta) {
      caderno.position.x = CADERNO_X;
      return;
    }
    const largura = engine.getRenderWidth();
    const altura = engine.getRenderHeight();
    const livre = largura - (LARGURA_PAINEL + MARGEM_PAINEL) * (altura / ui.idealHeight);
    const pixelsPorUnidade = altura / (2 * camera.radius * Math.tan(camera.fov / 2));
    caderno.position.x = camera.target.x - (largura - livre) / 2 / pixelsPorUnidade;
  };

  const ui = AdvancedDynamicTexture.CreateFullscreenUI("menu", true, scene);

  const painel = new Rectangle("painel");
  painel.width = `${LARGURA_PAINEL}px`;
  painel.height = `${ALTURA_PAINEL}px`;
  painel.horizontalAlignment = Control.HORIZONTAL_ALIGNMENT_RIGHT;
  painel.left = `-${MARGEM_PAINEL}px`;
  painel.thickness = 4;
  painel.color = CORES.grafite;
  painel.cornerRadius = 18;
  painel.background = "rgba(251, 247, 234, 0.96)";
  ui.addControl(painel);

  const pagina = criarPagina(ui, { audio });
  let compacta = false;
  const alturaDoPainel = () => (compacta ? ALTURA_PAINEL_COMPACTO : ALTURA_PAINEL);

  let t = 0;
  scene.onBeforeRenderObservable.add(() => {
    const dt = engine.getDeltaTime() / 1000;
    t += dt;
    caderno.rotation.y = Math.sin(t * 0.6) * 0.35;
    caderno.rotation.x = Math.sin(t * 0.4) * 0.08;
    caderno.position.y = Math.sin(t * 1.1) * 0.15;
    pagina.atualizar(Math.min(dt, 0.1));
  });

  const telas = {};
  const navegaveis = {};
  const navegacao = criarNavegacao(entrada);
  let telaAtual = null;
  const novaTela = (nome) => {
    const pilha = new StackPanel(nome);
    pilha.verticalAlignment = Control.VERTICAL_ALIGNMENT_CENTER;
    painel.addControl(pilha);
    telas[nome] = pilha;
    return pilha;
  };
  const mostrar = (nome) => {
    telaAtual = nome;
    const naPagina = TELAS_DE_PAGINA.has(nome);
    painel.isVisible = !naPagina;
    if (naPagina) pagina.raiz.isVisible = true;
    else pagina.esconder();
    for (const [n, tela] of Object.entries(telas)) tela.isVisible = n === nome;
    const { botoes, ...opcoes } = navegaveis[nome]?.() ?? { botoes: [] };
    navegacao.definir(botoes, opcoes);
  };

  const recordeLocal = (faseId, difId) => progresso.recorde(faseId, difId);
  const faseParaRanking = () => fases[Math.max(0, Math.min(fases.length - 1, progresso.desbloqueadas - 1))]?.id;
  const verRanking = (faseId = faseParaRanking()) =>
    abrirRanking({ fases, capitulos, faseId, dificuldade: progresso.dificuldade, recordeLocal });

  const capa = novaTela("capa");
  const marca = new Rectangle("marca");
  marca.height = "176px";
  marca.thickness = 0;
  marca.addControl(texto("Rabisco", 150, CORES.tinta));
  const versao = texto("2.0", 54, CORES.margem);
  versao.width = "120px";
  versao.left = "220px";
  versao.top = "-38px";
  versao.rotation = -0.18;
  marca.addControl(versao);
  capa.addControl(marca);
  const historia = texto(
    "Um bonequinho rabiscado na margem do caderno ganhou vida.\nUma Borracha gigante está apagando tudo e vem atrás dele.\nDesenhe o caminho, capítulo por capítulo, até a contracapa!",
    28,
    "#555"
  );
  historia.textWrapping = true;
  historia.width = "720px";
  historia.height = "126px";
  capa.addControl(historia);
  const controles = texto("", 22);
  controles.textWrapping = true;
  controles.width = "680px";
  controles.height = "62px";
  capa.addControl(controles);
  const mostrarControles = () => (controles.text = CONTROLES[entrada.modo] ?? CONTROLES.teclado);
  mostrarControles();
  const pararDeOuvir = entrada.aoMudarModo(mostrarControles);
  const bJogar = aoAcionar(botao("jogar", "abrir o caderno", { largura: 340, altura: 78, tamanho: 40 }), () => {
    audio.iniciar();
    mostrar("dificuldade");
  });
  capa.addControl(bJogar);
  const linhaCapa = new StackPanel("linhaCapa");
  linhaCapa.isVertical = false;
  linhaCapa.height = "70px";
  capa.addControl(linhaCapa);
  const menor = { largura: 200, altura: 62, fundo: "#ffffff", tamanho: 30 };
  const bRanking = aoAcionar(botao("ranking", "ranking", menor), () => verRanking());
  const bPerfil = aoAcionar(botao("perfil", "perfil", menor), () => abrirPerfil({ aoFechar: () => atualizarJogador() }));
  const bCreditos = aoAcionar(botao("creditos", "créditos", menor), () => abrirCreditos());
  for (const b of [bRanking, bPerfil, bCreditos]) {
    b.paddingLeft = b.paddingRight = "10px";
    linhaCapa.addControl(b);
  }
  const linhaJogador = texto("", 24, "#777");
  linhaJogador.height = "40px";
  capa.addControl(linhaJogador);
  let conexao = estaDisponivel() ? "verificando" : "offline";
  const atualizarJogador = () => {
    const eu = jogadorAtual();
    if (conexao === "offline") linhaJogador.text = "ranking offline";
    else if (eu) linhaJogador.text = `jogando como ${bandeiraDoPais(eu.pais)} ${eu.apelido}`;
    else linhaJogador.text = "crie um perfil para entrar no ranking";
  };
  atualizarJogador();
  if (estaDisponivel()) {
    verificarConexao().then((r) => {
      if (scene.isDisposed) return;
      conexao = r.disponivel && r.ok ? "online" : "offline";
      atualizarJogador();
    });
  }
  navegaveis.capa = () => {
    atualizarJogador();
    return { botoes: [bJogar, bRanking, bPerfil, bCreditos] };
  };

  const telaDif = novaTela("dificuldade");
  telaDif.addControl(texto("Dificuldade", 84, CORES.tinta));
  const corDif = { facil: "#d9f2dc", medio: "#fff6c9", dificil: "#ffd9d9" };
  const botoesDif = Object.values(DIFICULDADES).map((dif) => {
    const b = aoAcionar(botao("dif-" + dif.id, dif.nome, { largura: 420, altura: 78, fundo: corDif[dif.id], tamanho: 42 }), () => {
      progresso.dificuldade = dif.id;
      mostrar("capitulos");
    });
    telaDif.addControl(b);
    const d = texto(dif.descricao, 26, "#555");
    telaDif.addControl(d);
    return b;
  });
  const voltar1 = aoAcionar(botao("voltar1", "← voltar", { largura: 200, altura: 60, fundo: "#ffffff", tamanho: 30 }), () =>
    mostrar("capa")
  );
  telaDif.addControl(voltar1);
  navegaveis.dificuldade = () => ({
    botoes: [...botoesDif, voltar1],
    inicial: Math.max(0, Object.keys(DIFICULDADES).indexOf(progresso.dificuldade)),
    voltar: () => mostrar("capa"),
  });

  let cenaAtiva = null;
  function tocarCena(cenaId, aoFim) {
    cenaAtiva?.parar();
    cenaAtiva = tocarAnimacaoPorId(cenaId, {
      audio,
      visual: VISUAL_DO_KIT_PADRAO,
      aoTerminar: () => {
        cenaAtiva = null;
        progresso.marcarCena(cenaId);
        aoFim();
      },
    });
  }

  const contexto = {
    novaTela,
    navegaveis,
    mostrar,
    ir,
    audio,
    capitulos,
    fases,
    progresso,
    alturaDoPainel,
    abrirRanking: verRanking,
    tocarCena,
  };
  montarTelaCapitulos(contexto);
  const telaCapitulo = montarTelaCapitulo(contexto);

  function abrirAbertura(capituloId, fase) {
    const capitulo = capitulos.find((c) => c.id === capituloId);
    if (!capitulo) return mostrar("capitulos");
    progresso.marcarAbertura(capitulo.id);
    telaCapitulo.abrir(capitulo.id);
    if (capitulo.animacao && !progresso.cenaVista(capitulo.animacao)) {
      return tocarCena(capitulo.animacao, () => mostrarAbertura(capitulo, fase));
    }
    mostrarAbertura(capitulo, fase);
  }

  function mostrarAbertura(capitulo, fase) {
    const mecanica = mecanicaDoCapitulo(capitulo);
    const comFase = fase != null && fases[fase];
    pagina.mostrar({
      rotulo: `Capítulo ${capitulo.numero}`,
      titulo: capitulo.titulo,
      cor: capitulo.cor ?? CORES.tinta,
      linhas: capitulo.historia,
      nota: { titulo: `mecânica: ${mecanica.nome}`, texto: mecanica.descricao ?? "" },
      botoes: [
        { rotulo: "← capítulos", acao: () => mostrar("capitulos") },
        comFase
          ? { rotulo: `começar: ${nomeDaFase(fases[fase])} ▶`, acao: () => acoes.jogar(fase), principal: true }
          : { rotulo: "ver as fases ▶", acao: () => mostrar("capitulo"), principal: true },
      ],
    });
    audio.folhear();
    mostrar("abertura");
  }

  function abrirFinal() {
    pagina.mostrar({
      rotulo: "a última página",
      titulo: "Fim do caderno!",
      cor: CORES.margem,
      linhas: [mensagemDoFinal(fases), "Obrigado por jogar o Rabisco 2.0!"],
      nota: { titulo: "e agora?", texto: "Volte às páginas, bata os seus tempos e deixe o seu nome no ranking." },
      botoes: [
        { rotulo: "voltar ao caderno", acao: () => mostrar("capitulos") },
        { rotulo: "ver os créditos", acao: () => abrirCreditos(), principal: true },
      ],
    });
    audio.folhear();
    mostrar("final");
  }

  navegaveis.abertura = navegaveis.final = () => ({
    botoes: pagina.botoes,
    inicial: pagina.indicePrincipal,
    voltar: () => mostrar("capitulos"),
  });

  function ir(alvo) {
    const d = typeof alvo === "string" ? { tela: alvo } : (alvo ?? { tela: "capa" });
    if (d.tela === "partida") return acoes.jogar(d.fase);
    if (d.tela === "abertura") return abrirAbertura(d.capitulo, d.fase);
    if (d.tela === "final") return abrirFinal();
    if (d.tela === "capitulo") {
      telaCapitulo.abrir(d.capitulo ?? telaCapitulo.capituloAtual ?? capitulos[0]?.id);
      return mostrar("capitulo");
    }
    mostrar(telas[d.tela] ? d.tela : "capa");
  }

  escalarInterface(ui, {
    aoMudar(novaCompacta) {
      compacta = novaCompacta;
      painel.height = `${alturaDoPainel()}px`;
      enquadrarCaderno(compacta);
      const escala = engine.getRenderHeight() / ui.idealHeight;
      pagina.ajustar({ largura: engine.getRenderWidth() / escala - 60, altura: compacta ? 580 : 760 });
      if (telaAtual === "capitulos" || telaAtual === "capitulo") mostrar(telaAtual);
    },
  });

  entrada.limparAtalhos();
  for (const codigo of ["ArrowUp", "KeyW"]) entrada.aoPressionar(codigo, () => navegacao.mover(-1));
  for (const codigo of ["ArrowDown", "KeyS", "Tab"]) entrada.aoPressionar(codigo, () => navegacao.mover(1));
  for (const codigo of ["Enter", "NumpadEnter", "Space"]) entrada.aoPressionar(codigo, () => navegacao.confirmar());
  for (const codigo of ["Escape", "Backspace"]) entrada.aoPressionar(codigo, () => navegacao.voltar());
  ir(destino);

  return {
    scene,
    ir,
    dispose() {
      cenaAtiva?.parar();
      pararDeOuvir();
      fecharTodasAsFolhas();
      audio.riscar(false);
      scene.dispose();
    },
  };
}
