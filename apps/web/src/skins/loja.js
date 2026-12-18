import { criarLojaNenhuma } from "./lojas/nenhuma.js";

const METODOS = ["possuiPacote", "abrirCompra", "atualizarPosse"];

export function lojaValida(loja) {
  return !!loja && typeof loja.id === "string" && typeof loja.vende === "boolean" && METODOS.every((m) => typeof loja[m] === "function");
}

export function criarLoja(adaptador = criarLojaNenhuma()) {
  return lojaValida(adaptador) ? adaptador : criarLojaNenhuma();
}

export function avisoDoPacote(loja, nomeDoPacote) {
  return loja.vende ? `pacote ${nomeDoPacote}` : `pacote ${nomeDoPacote} · à venda em breve`;
}
