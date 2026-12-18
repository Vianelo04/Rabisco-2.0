import { colecao as colecaoPadrao } from "../../skins/colecao.js";
import { MODELO } from "../../skins/hashDoCodigo.js";
import { resgatarCodigo } from "../../skins/resgate.js";
import { ABAS_DE_SKINS, cartoesDaCategoria, cartoesDePacotes } from "../textosDasSkins.js";
import { abrirFolha, botaoDaFolha, elemento } from "./folha.js";

const AVISO = "A skin equipada aparece na próxima fase que você abrir. Skins só mudam a aparência: o tempo e o ranking são os mesmos.";

export function abrirSkins({ colecao = colecaoPadrao, aba = "personagem", aoFechar } = {}) {
  const estado = { aba: ABAS_DE_SKINS.some((a) => a.id === aba) ? aba : "personagem", conferindo: false };
  const folha = abrirFolha({ titulo: "Skins", classe: "folha-skins", aoFechar });
  const { corpo } = folha;

  elemento("p", "folha-nota skins-aviso", corpo, AVISO);

  const pacotes = elemento("ul", "skins-pacotes", corpo);
  pacotes.setAttribute("aria-label", "pacotes completos");

  const listaDeAbas = elemento("div", "ranking-abas skins-abas", corpo);
  listaDeAbas.setAttribute("role", "tablist");
  listaDeAbas.setAttribute("aria-label", "tipo de skin");
  const botoesAba = ABAS_DE_SKINS.map(({ id, rotulo }) => {
    const b = botaoDaFolha(
      listaDeAbas,
      rotulo,
      () => {
        estado.aba = id;
        desenhar();
      },
      "ranking-aba"
    );
    b.setAttribute("role", "tab");
    b.id = `skins-aba-${id}`;
    b.setAttribute("aria-controls", "skins-painel");
    b.dataset.aba = id;
    return b;
  });
  listaDeAbas.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const atual = ABAS_DE_SKINS.findIndex((a) => a.id === estado.aba);
    const proxima = (atual + (e.key === "ArrowRight" ? 1 : -1) + ABAS_DE_SKINS.length) % ABAS_DE_SKINS.length;
    estado.aba = ABAS_DE_SKINS[proxima].id;
    desenhar();
    botoesAba[proxima].focus();
  });

  const painel = elemento("div", "skins-painel", corpo);
  painel.id = "skins-painel";
  painel.setAttribute("role", "tabpanel");
  const lista = elemento("ul", "skins-cartoes", painel);

  const form = elemento("form", "skins-codigo", corpo);
  form.noValidate = true;
  const rotulo = elemento("label", "skins-codigo-rotulo", form, "tem um código?");
  rotulo.htmlFor = "skins-codigo";
  const linha = elemento("div", "skins-codigo-linha", form);
  const campo = elemento("input", "folha-campo skins-codigo-campo", linha);
  Object.assign(campo, { id: "skins-codigo", type: "text", autocomplete: "off", spellcheck: false, placeholder: MODELO, maxLength: 40 });
  campo.setAttribute("autocapitalize", "characters");
  campo.setAttribute("autocorrect", "off");
  campo.setAttribute("enterkeyhint", "done");
  campo.setAttribute("aria-describedby", "skins-mensagem");
  const resgatar = elemento("button", "folha-botao skins-resgatar", linha, "resgatar");
  resgatar.type = "submit";
  const mensagem = elemento("p", "skins-mensagem", form);
  mensagem.id = "skins-mensagem";
  mensagem.setAttribute("role", "status");

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (estado.conferindo) return;
    estado.conferindo = true;
    resgatar.disabled = true;
    mensagem.className = "skins-mensagem";
    mensagem.textContent = "conferindo...";
    const resultado = await resgatarCodigo(campo.value, { colecao });
    estado.conferindo = false;
    if (!folha.aberta) return;
    resgatar.disabled = false;
    mensagem.textContent = resultado.mensagem;
    mensagem.classList.add(resultado.ok ? "skins-ok" : "skins-falha");
    if (resultado.ok) campo.value = "";
    desenhar();
  });

  function cartao(dados) {
    const li = elemento("li", `skins-cartao skins-${dados.estado}`, lista);
    li.dataset.skin = dados.id;
    elemento("h3", "skins-nome", li, dados.nome);
    const amostras = elemento("div", "skins-amostras", li);
    amostras.setAttribute("aria-hidden", "true");
    for (const cor of dados.amostras) elemento("span", "skins-amostra", amostras).style.background = cor;
    elemento("p", "skins-pacote", li, dados.pacote);
    const rodape = elemento("div", "skins-rodape", li);
    elemento("span", "skins-estado", rodape, dados.rotuloDoEstado);
    if (dados.podeEquipar) {
      const b = botaoDaFolha(
        rodape,
        "equipar",
        () => {
          colecao.equipar(dados.id);
          desenhar();
          lista.querySelector(`[data-skin="${dados.id}"] .skins-estado`)?.focus();
        },
        "pequeno"
      );
      b.setAttribute("aria-label", `equipar ${dados.nome}`);
    } else if (dados.pedeCodigo) {
      const b = botaoDaFolha(rodape, "tem um código?", () => campo.focus(), "secundario pequeno");
      b.setAttribute("aria-label", `tem um código para ${dados.nome}?`);
    }
  }

  function cartaoDePacote(dados) {
    const li = elemento("li", `skins-cartao skins-pacote-completo skins-${dados.estado}`, pacotes);
    li.dataset.pacote = dados.id;
    if (dados.imagem) {
      const imagem = elemento("img", "skins-pacote-imagem", li);
      Object.assign(imagem, {
        src: import.meta.env.BASE_URL + dados.imagem,
        alt: "",
        width: 320,
        height: 180,
        loading: "lazy",
        decoding: "async",
      });
    }
    const texto = elemento("div", "skins-pacote-texto", li);
    elemento("h3", "skins-nome", texto, `pacote ${dados.nome} completo`);
    elemento("p", "skins-pacote-muda", texto, dados.muda);
    elemento("p", "skins-pacote", texto, dados.preco ? `${dados.aviso} · ${dados.preco}` : dados.aviso);
    const rodape = elemento("div", "skins-rodape", texto);
    elemento("span", "skins-estado", rodape, dados.rotuloDoEstado);
    if (dados.podeEquipar) {
      const b = botaoDaFolha(
        rodape,
        "equipar o pacote",
        () => {
          dados.skins.forEach((id) => colecao.equipar(id));
          desenhar();
          pacotes.querySelector(`[data-pacote="${dados.id}"] .skins-estado`)?.focus();
        },
        "pequeno"
      );
      b.setAttribute("aria-label", `equipar o pacote ${dados.nome}`);
    } else if (dados.pedeCodigo) {
      const b = botaoDaFolha(rodape, "tem um código?", () => campo.focus(), "secundario pequeno");
      b.setAttribute("aria-label", `tem um código para o pacote ${dados.nome}?`);
    }
  }

  function desenhar() {
    pacotes.replaceChildren();
    cartoesDePacotes(colecao).forEach(cartaoDePacote);
    pacotes.hidden = !pacotes.children.length;
    botoesAba.forEach((b, i) => {
      const selecionada = ABAS_DE_SKINS[i].id === estado.aba;
      b.setAttribute("aria-selected", String(selecionada));
      b.tabIndex = selecionada ? 0 : -1;
    });
    painel.setAttribute("aria-labelledby", `skins-aba-${estado.aba}`);
    lista.replaceChildren();
    cartoesDaCategoria(colecao, estado.aba).forEach(cartao);
    for (const s of corpo.querySelectorAll(".skins-estado")) s.tabIndex = -1;
  }

  desenhar();
  folha.focar(botoesAba.find((b) => b.dataset.aba === estado.aba));
  return folha;
}
