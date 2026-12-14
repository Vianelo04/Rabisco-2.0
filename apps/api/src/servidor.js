import { criarApp } from "./app.js";
import { abrirBanco } from "./banco/conexao.js";
import { ErroDeConfiguracao, carregarArquivoDeAmbiente, lerAmbiente } from "./config/ambiente.js";

async function iniciar() {
  carregarArquivoDeAmbiente();
  const config = lerAmbiente();
  const banco = abrirBanco(config.caminhoBanco);
  const app = await criarApp({ config, banco });

  if (config.segredoTokenTemporario) {
    app.log.warn("SEGREDO_TOKEN não definido: usando um segredo temporário, e os tokens deixam de valer quando o servidor reinicia.");
  }

  let encerrando = false;
  const encerrar = async (sinal) => {
    if (encerrando) return;
    encerrando = true;
    app.log.info({ sinal }, "encerrando o servidor");
    try {
      await app.close();
    } finally {
      banco.close();
    }
  };
  process.once("SIGINT", encerrar);
  process.once("SIGTERM", encerrar);

  await app.listen({ port: config.porta, host: config.host });
}

iniciar().catch((erro) => {
  console.error(erro instanceof ErroDeConfiguracao ? erro.message : erro);
  process.exit(1);
});
