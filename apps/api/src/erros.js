import { mensagemDoErro } from "@rabisco/compartilhado";

export class ErroDaApi extends Error {
  constructor(status, codigo, mensagem = mensagemDoErro(codigo)) {
    super(mensagem);
    this.name = "ErroDaApi";
    this.status = status;
    this.codigo = codigo;
  }
}

export function exigirValido(resultado, status = 400) {
  if (!resultado.valido) throw new ErroDaApi(status, resultado.erro);
  return resultado.valor;
}
