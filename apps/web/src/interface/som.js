let somDeClique = null;

export function definirSomDeClique(acao) {
  somDeClique = acao;
}

export function tocarClique() {
  somDeClique?.();
}
