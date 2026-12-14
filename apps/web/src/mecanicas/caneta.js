import { PINCEL_CANETA } from "./pinceis.js";

export const caneta = {
  id: "caneta",
  nome: "Caneta Azul",
  descricao: "Segure e arraste para desenhar pontes e rampas. Cada traço gasta tinta.",
  pinceis: [PINCEL_CANETA],
  instalar() {
    return {};
  },
};
