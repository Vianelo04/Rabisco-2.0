import "./estilo.css";
import { iniciarAplicacao } from "./app/aplicacao.js";

iniciarAplicacao().catch((erro) => {
  console.error(erro);
  const aviso = document.getElementById("carregando");
  if (aviso) aviso.textContent = "erro ao abrir o caderno :( veja o console";
});
