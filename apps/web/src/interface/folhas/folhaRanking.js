import { bandeiraDoPais } from "@rabisco/compartilhado";
import { DIFICULDADES } from "../../nucleo/dificuldades.js";
import { formatarTempoPreciso } from "../../nucleo/tempo.js";
import { buscarRanking, estaDisponivel, jogadorAtual, meusRecordes, paisSugerido } from "../../servicos/ranking.js";
import { estadoDaLista, fasesDoRanking, gruposDeFases, opcoesDePaises, tabelaDeRecordes } from "../textosDoRanking.js";
import { abrirFolha, botaoDaFolha, elemento } from "./folha.js";
import { abrirPerfil } from "./folhaPerfil.js";

const LIMITE = 25;

const ABAS = [
  { id: "mundial", rotulo: () => "🌎 Mundial" },
  { id: "nacional", rotulo: (pais) => `${bandeiraDoPais(pais)} Nacional`.trim() },
  { id: "meus", rotulo: () => "★ Meus recordes" },
];

function linhaDaLista(lista, linha) {
  const li = elemento("li", "ranking-linha", lista);
  if (linha.voce) li.classList.add("voce");
  if (linha.podio) li.classList.add(`podio-${linha.podio}`);
  elemento("span", "ranking-posicao", li, linha.posicao);
  const nome = elemento("span", "ranking-nome", li);
  const bandeira = elemento("span", "ranking-bandeira", nome, linha.bandeira);
  bandeira.title = linha.pais;
  bandeira.setAttribute("aria-label", linha.pais);
  elemento("span", "ranking-apelido", nome, linha.apelido);
  if (linha.voce) elemento("span", "ranking-voce", nome, "você");
  elemento("span", "ranking-tempo", li, linha.tempo);
}

export function abrirRanking({ fases: todas, capitulos, faseId, dificuldade, aba, recordeLocal, aoFechar }) {
  const fases = fasesDoRanking(todas);
  const online = estaDisponivel();
  const estado = {
    faseId: fases.some((f) => f.id === faseId) ? faseId : fases[0]?.id,
    dificuldade: DIFICULDADES[dificuldade] ? dificuldade : "medio",
    aba: aba ?? (online ? "mundial" : "meus"),
    pais: jogadorAtual()?.pais ?? paisSugerido() ?? "BR",
  };
  let pedido = 0;
  let meus = null;

  const folha = abrirFolha({ titulo: "Ranking", classe: "folha-ranking", aoFechar });
  const { corpo } = folha;

  const quem = elemento("div", "ranking-quem", corpo);

  const filtros = elemento("div", "ranking-filtros", corpo);
  const rotuloFase = elemento("label", "ranking-filtro", filtros);
  elemento("span", "", rotuloFase, "fase");
  const selecaoFase = elemento("select", "folha-campo", rotuloFase);
  for (const grupo of gruposDeFases(fases, capitulos)) {
    const optgroup = elemento("optgroup", "", selecaoFase);
    optgroup.label = grupo.rotulo;
    for (const { id, nome } of grupo.fases) elemento("option", "", optgroup, nome).value = id;
  }
  selecaoFase.value = estado.faseId;
  selecaoFase.addEventListener("change", () => {
    estado.faseId = selecaoFase.value;
    carregar();
  });

  const grupoDif = elemento("div", "ranking-dificuldades", filtros);
  grupoDif.setAttribute("role", "group");
  grupoDif.setAttribute("aria-label", "dificuldade");
  const botoesDif = Object.values(DIFICULDADES).map((dif) => {
    const b = botaoDaFolha(
      grupoDif,
      dif.nome,
      () => {
        estado.dificuldade = dif.id;
        carregar();
      },
      `ranking-dif dif-${dif.id}`
    );
    b.dataset.dif = dif.id;
    return b;
  });

  const listaDeAbas = elemento("div", "ranking-abas", corpo);
  listaDeAbas.setAttribute("role", "tablist");
  const botoesAba = ABAS.map(({ id }) => {
    const b = botaoDaFolha(
      listaDeAbas,
      "",
      () => {
        estado.aba = id;
        carregar();
      },
      "ranking-aba"
    );
    b.setAttribute("role", "tab");
    b.dataset.aba = id;
    return b;
  });
  listaDeAbas.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    const atual = ABAS.findIndex((a) => a.id === estado.aba);
    const proxima = (atual + (e.key === "ArrowRight" ? 1 : -1) + ABAS.length) % ABAS.length;
    estado.aba = ABAS[proxima].id;
    carregar();
    botoesAba[proxima].focus();
  });

  const linhaPais = elemento("label", "ranking-filtro ranking-pais", corpo);
  elemento("span", "", linhaPais, "país");
  const selecaoPais = elemento("select", "folha-campo", linhaPais);
  for (const { codigo, rotulo } of opcoesDePaises()) elemento("option", "", selecaoPais, rotulo).value = codigo;
  selecaoPais.value = estado.pais;
  selecaoPais.addEventListener("change", () => {
    estado.pais = selecaoPais.value;
    carregar();
  });

  const painel = elemento("div", "ranking-painel", corpo);
  painel.setAttribute("role", "tabpanel");
  painel.setAttribute("aria-live", "polite");
  const rodape = elemento("p", "ranking-rodape folha-nota", corpo);

  function abrirOPerfil() {
    abrirPerfil({
      aoFechar(salvo) {
        if (!salvo || !folha.aberta) return;
        estado.pais = salvo.pais;
        selecaoPais.value = salvo.pais;
        meus = null;
        atualizarQuem();
        carregar();
      },
    });
  }

  function atualizarQuem() {
    quem.replaceChildren();
    if (!online) {
      elemento("span", "folha-offline", quem, "ranking offline");
      elemento("span", "folha-nota", quem, "seus recordes ficam salvos neste aparelho");
      return;
    }
    const eu = jogadorAtual();
    if (eu) {
      elemento("span", "ranking-eu", quem, `você: ${bandeiraDoPais(eu.pais)} ${eu.apelido}`);
      botaoDaFolha(quem, "editar perfil", abrirOPerfil, "secundario pequeno");
    } else {
      elemento("span", "ranking-eu", quem, "Crie um perfil para o seu tempo entrar aqui.");
      botaoDaFolha(quem, "criar perfil", abrirOPerfil, "pequeno");
    }
  }

  function atualizarControles() {
    for (const b of botoesDif) b.setAttribute("aria-pressed", String(b.dataset.dif === estado.dificuldade));
    botoesAba.forEach((b, i) => {
      const selecionada = ABAS[i].id === estado.aba;
      b.textContent = ABAS[i].rotulo(estado.pais);
      b.setAttribute("aria-selected", String(selecionada));
      b.tabIndex = selecionada ? 0 : -1;
    });
    linhaPais.hidden = estado.aba !== "nacional";
    selecaoFase.disabled = estado.aba === "meus";
    const local = recordeLocal(estado.faseId, estado.dificuldade);
    rodape.textContent =
      estado.aba === "meus"
        ? `dificuldade ${DIFICULDADES[estado.dificuldade].nome}`
        : local == null
          ? "você ainda não terminou esta fase nesta dificuldade neste aparelho"
          : `seu recorde neste aparelho: ${formatarTempoPreciso(local)}`;
  }

  function carregarMeus() {
    if (!online || !jogadorAtual()) return Promise.resolve(null);
    meus ??= meusRecordes().then((r) => {
      if (!r.ok) meus = null;
      return r;
    });
    return meus;
  }

  function mostrarMensagem({ estado: tipo, mensagem }, comRepetir = false) {
    painel.replaceChildren();
    const p = elemento("p", `ranking-mensagem ranking-${tipo}`, painel, mensagem);
    if (comRepetir) botaoDaFolha(p, "tentar de novo", carregar, "secundario pequeno");
  }

  function mostrarLista(lista) {
    painel.replaceChildren();
    const ol = elemento("ol", "ranking-lista", painel);
    lista.linhas.forEach((linha) => linhaDaLista(ol, linha));
    if (lista.extra) {
      elemento("li", "ranking-reticencias", ol, "⋯");
      linhaDaLista(ol, lista.extra);
    }
    rodape.textContent = `${lista.rodape}  ·  ${rodape.textContent}`;
  }

  async function mostrarMeus(meuPedido) {
    painel.replaceChildren();
    const eu = online ? jogadorAtual() : null;
    const resultado = eu ? await carregarMeus() : null;
    if (meuPedido !== pedido || !folha.aberta) return;
    const comOnline = Boolean(resultado?.ok);
    const tabela = tabelaDeRecordes({
      fases,
      capitulos,
      dificuldade: estado.dificuldade,
      recordeLocal,
      online: comOnline ? resultado.itens : null,
    });
    if (online && !eu) elemento("p", "ranking-mensagem", painel, "Crie um perfil para guardar seus tempos no ranking online.");
    if (eu && !comOnline) {
      const motivo = resultado?.disponivel === false ? "Ranking offline agora." : (resultado?.erro?.mensagem ?? "");
      const p = elemento("p", "ranking-mensagem ranking-erro", painel, `${motivo} Mostrando só os recordes deste aparelho.`.trim());
      botaoDaFolha(p, "tentar de novo", carregar, "secundario pequeno");
    }
    const table = elemento("table", `ranking-tabela${comOnline ? "" : " so-local"}`, painel);
    const cabeca = elemento("tr", "", elemento("thead", "", table));
    for (const titulo of ["fase", "neste aparelho", "ranking", "mundial", "nacional"]) elemento("th", "", cabeca, titulo);
    const corpoTabela = elemento("tbody", "", table);
    for (const grupo of tabela) {
      const th = elemento("th", "ranking-grupo", elemento("tr", "", corpoTabela), grupo.rotulo);
      th.colSpan = 5;
      for (const linha of grupo.linhas) {
        const tr = elemento("tr", linha.faseId === estado.faseId ? "atual" : "", corpoTabela);
        const nome = elemento("td", "", tr);
        if (online) {
          botaoDaFolha(
            nome,
            linha.nome,
            () => {
              estado.faseId = linha.faseId;
              selecaoFase.value = linha.faseId;
              estado.aba = "mundial";
              carregar();
            },
            "ranking-ver"
          );
        } else {
          nome.textContent = linha.nome;
        }
        for (const valor of [linha.local, linha.online, linha.mundial, linha.nacional]) elemento("td", "", tr, valor);
      }
    }
  }

  async function carregar() {
    const meuPedido = ++pedido;
    atualizarControles();
    if (estado.aba === "meus") return mostrarMeus(meuPedido);
    if (!online) return mostrarMensagem(estadoDaLista({ disponivel: false }));
    mostrarMensagem(estadoDaLista(null));
    const escopo = estado.aba;
    const [resultado, recordes] = await Promise.all([
      buscarRanking({
        faseId: estado.faseId,
        dificuldade: estado.dificuldade,
        escopo,
        pais: escopo === "nacional" ? estado.pais : undefined,
        limite: LIMITE,
      }),
      carregarMeus(),
    ]);
    if (meuPedido !== pedido || !folha.aberta) return;
    const meuRecorde = recordes?.ok
      ? (recordes.itens.find((r) => r.faseId === estado.faseId && r.dificuldade === estado.dificuldade) ?? null)
      : null;
    const lista = estadoDaLista(resultado, { escopo, jogador: jogadorAtual(), meuRecorde });
    if (lista.estado === "lista") return mostrarLista(lista);
    mostrarMensagem(lista, lista.estado === "erro" || lista.estado === "offline");
  }

  atualizarQuem();
  carregar();
  folha.focar(botoesAba.find((b) => b.dataset.aba === estado.aba));
  return folha;
}
