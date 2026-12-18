export function criarLojaNenhuma() {
  return {
    id: "nenhuma",
    vende: false,
    possuiPacote: () => false,
    abrirCompra: () => false,
    atualizarPosse: async () => {},
  };
}
