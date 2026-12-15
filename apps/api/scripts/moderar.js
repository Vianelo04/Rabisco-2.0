import { abrirBanco } from "../src/banco/conexao.js";
import { carregarArquivoDeAmbiente, lerAmbiente } from "../src/config/ambiente.js";
import { criarModeracao } from "../src/servicos/moderacao.js";

const USO = [
  "Uso:",
  "  npm run moderar -w @rabisco/api -- listar <apelido>",
  "  npm run moderar -w @rabisco/api -- remover <id do jogador>",
].join("\n");

function executar([comando, argumento]) {
  if (!["listar", "remover"].includes(comando) || !argumento) {
    console.error(USO);
    return 1;
  }
  carregarArquivoDeAmbiente();
  const { caminhoBanco } = lerAmbiente({ ...process.env, NODE_ENV: "development" });
  const banco = abrirBanco(caminhoBanco);
  try {
    const moderacao = criarModeracao(banco);
    if (comando === "listar") {
      const jogadores = moderacao.listar(argumento);
      if (!jogadores.length) console.log(`Nenhum jogador com o apelido "${argumento}".`);
      for (const j of jogadores)
        console.log(`${j.id}  ${j.apelido}  ${j.pais}  criado em ${new Date(j.criadoEm).toISOString()}  ${j.recordes} recorde(s)`);
      return 0;
    }
    const removido = moderacao.remover(argumento);
    if (!removido) {
      console.error(`Nenhum jogador com o id ${argumento}.`);
      return 1;
    }
    console.log(
      `Removido ${removido.apelido} (${removido.pais}, ${removido.id}) com ${removido.partidas} partida(s) e ${removido.recordes} recorde(s).`
    );
    return 0;
  } finally {
    banco.close();
  }
}

process.exitCode = executar(process.argv.slice(2));
