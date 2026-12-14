import {
  APELIDO_MAXIMO,
  APELIDO_MINIMO,
  bandeiraDoPais,
  mensagemDoErro,
  normalizarApelido,
  validarApelido,
  validarPais,
} from "@rabisco/compartilhado";
import { criarOuAtualizarJogador, estaDisponivel, jogadorAtual, paisSugerido } from "../../servicos/ranking.js";
import { opcoesDePaises } from "../textosDoRanking.js";
import { abrirFolha, botaoDaFolha, elemento } from "./folha.js";

const EXPLICACAO =
  "Escolha um apelido e o seu país. Eles aparecem no ranking ao lado do seu tempo, com a bandeira. Não precisa de e-mail nem senha: o perfil fica guardado neste aparelho.";

const SEM_CONEXAO = "Não deu para falar com o ranking agora. Confira a internet e tente de novo.";

function campo(pai, rotulo, id) {
  const linha = elemento("div", "perfil-linha", pai);
  const label = elemento("label", "perfil-rotulo", linha, rotulo);
  label.htmlFor = id;
  return linha;
}

export function abrirPerfil({ titulo, explicacao = EXPLICACAO, rotuloSalvar, aoFechar } = {}) {
  const jogador = jogadorAtual();
  const folha = abrirFolha({
    titulo: titulo ?? (jogador ? "Seu perfil" : "Entrar no ranking"),
    classe: "folha-perfil",
    aoFechar: (salvo = null) => aoFechar?.(salvo),
  });
  const { corpo } = folha;

  if (!estaDisponivel()) {
    elemento("p", "folha-offline", corpo, "ranking offline");
    elemento("p", "", corpo, "Esta versão do jogo está sem o servidor do ranking. Seus recordes continuam salvos neste aparelho.");
    const acoes = elemento("div", "folha-acoes", corpo);
    folha.focar(botaoDaFolha(acoes, "entendi", () => folha.fechar()));
    return folha;
  }

  elemento("p", "", corpo, explicacao);
  const form = elemento("form", "perfil-form", corpo);
  form.noValidate = true;

  const linhaApelido = campo(form, "apelido", "perfil-apelido");
  const apelido = elemento("input", "folha-campo perfil-apelido", linhaApelido);
  Object.assign(apelido, {
    id: "perfil-apelido",
    type: "text",
    value: jogador?.apelido ?? "",
    maxLength: APELIDO_MAXIMO,
    autocomplete: "nickname",
    spellcheck: false,
    placeholder: "seu apelido",
  });
  apelido.setAttribute("autocapitalize", "off");
  apelido.setAttribute("enterkeyhint", "done");
  apelido.setAttribute("aria-describedby", "perfil-dica");
  const dica = elemento(
    "p",
    "folha-nota perfil-dica",
    form,
    `de ${APELIDO_MINIMO} a ${APELIDO_MAXIMO} caracteres: letras, números, espaço, _ e -`
  );
  dica.id = "perfil-dica";

  const linhaPais = campo(form, "país", "perfil-pais");
  const pais = elemento("select", "folha-campo perfil-pais", linhaPais);
  pais.id = "perfil-pais";
  const inicial = jogador?.pais ?? paisSugerido();
  if (!inicial) elemento("option", "", pais, "escolha o país").value = "";
  for (const { codigo, rotulo } of opcoesDePaises()) elemento("option", "", pais, rotulo).value = codigo;
  pais.value = inicial ?? "";

  const previa = elemento("p", "perfil-previa", form);
  const erro = elemento("p", "folha-erro", form);
  erro.setAttribute("role", "alert");

  const acoes = elemento("div", "folha-acoes", form);
  const salvar = elemento("button", "folha-botao", acoes, rotuloSalvar ?? (jogador ? "salvar" : "entrar no ranking"));
  salvar.type = "submit";
  botaoDaFolha(acoes, "cancelar", () => folha.fechar(), "secundario");

  const atualizarPrevia = () => {
    const nome = normalizarApelido(apelido.value);
    previa.textContent = nome ? `assim você aparece no ranking: ${`${bandeiraDoPais(pais.value)} ${nome}`.trim()}` : "";
  };
  const mostrarErro = (mensagem, alvo) => {
    erro.textContent = mensagem;
    alvo?.focus();
  };
  apelido.addEventListener("input", () => {
    erro.textContent = "";
    atualizarPrevia();
  });
  pais.addEventListener("change", () => {
    erro.textContent = "";
    atualizarPrevia();
  });
  apelido.addEventListener("focus", () => setTimeout(() => apelido.scrollIntoView({ block: "center" }), 300));
  atualizarPrevia();

  let enviando = false;
  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (enviando) return;
    const apelidoValido = validarApelido(apelido.value);
    if (!apelidoValido.valido) return mostrarErro(mensagemDoErro(apelidoValido.erro), apelido);
    const paisValido = validarPais(pais.value);
    if (!paisValido.valido) return mostrarErro(mensagemDoErro(paisValido.erro), pais);

    enviando = true;
    salvar.disabled = true;
    const rotulo = salvar.textContent;
    salvar.textContent = "salvando...";
    erro.textContent = "";
    const resultado = await criarOuAtualizarJogador({ apelido: apelidoValido.valor, pais: paisValido.valor });
    enviando = false;
    if (!folha.aberta) return;
    salvar.disabled = false;
    salvar.textContent = rotulo;
    if (!resultado.disponivel) return mostrarErro(SEM_CONEXAO);
    if (!resultado.ok) return mostrarErro(resultado.erro?.mensagem ?? mensagemDoErro(resultado.erro?.codigo));
    apelido.blur();
    folha.fechar(resultado.jogador);
  });

  folha.focar(matchMedia("(pointer: coarse)").matches ? folha.folha : apelido);
  return folha;
}
