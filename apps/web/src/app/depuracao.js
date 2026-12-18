export function instalarDepuracao({ obterAtual, jogar, abrirMenu, progresso, colecao }) {
  window.addEventListener("keydown", async (e) => {
    const atual = obterAtual();
    if (e.shiftKey && e.ctrlKey && e.altKey && e.code === "KeyI" && atual) {
      await import("@babylonjs/inspector");
      atual.scene.debugLayer.show({ embedMode: true });
    }
  });
  window.__jogo = { jogar, abrirMenu, progresso, colecao, obterAtual };
}
