import { AUTOR, SECOES_DOS_CREDITOS } from "../creditos.js";
import { abrirFolha, botaoDaFolha, elemento } from "./folha.js";

const DESENHO = `<svg viewBox="0 0 320 110" aria-hidden="true">
  <path class="creditos-chao" d="M8 96 C70 92 130 99 190 95 S290 93 312 96" />
  <path class="creditos-ponte" d="M118 70 C150 62 182 62 214 70" />
  <g class="creditos-boneco">
    <circle cx="176" cy="22" r="11" />
    <path d="M176 33 L172 54 M174 40 L160 36 M174 40 L190 48 M172 54 L162 68 M172 54 L186 66" />
  </g>
  <g class="creditos-borracha">
    <rect x="22" y="44" width="70" height="40" rx="8" transform="rotate(-8 57 64)" />
    <path d="M30 54 L84 46" transform="rotate(-8 57 64)" />
    <circle cx="50" cy="62" r="3" />
    <circle cx="70" cy="59" r="3" />
  </g>
  <path class="creditos-rastro" d="M100 60 L112 58 M98 70 L110 70 M100 80 L112 82" />
</svg>`;

export function abrirCreditos({ aoFechar } = {}) {
  const folha = abrirFolha({ titulo: "Créditos", classe: "folha-creditos", aoFechar });
  const { corpo } = folha;
  corpo.tabIndex = 0;
  corpo.setAttribute("aria-label", "créditos do Rabisco 2.0");

  const capa = elemento("div", "creditos-capa", corpo);
  elemento("p", "creditos-jogo", capa, "Rabisco 2.0");
  elemento("p", "creditos-subtitulo", capa, "um jogo rabiscado na margem do caderno");
  elemento("div", "creditos-desenho", capa).innerHTML = DESENHO;

  const autor = elemento("section", "creditos-secao creditos-autor", corpo);
  elemento("h3", "", autor, "Criado e desenvolvido por");
  elemento("p", "creditos-nome", autor, AUTOR.nome);
  elemento("p", "", autor, AUTOR.papel);
  const link = elemento("a", "creditos-link", elemento("p", "", autor), `github.com/${AUTOR.github}`);
  link.href = `https://github.com/${AUTOR.github}`;
  link.target = "_blank";
  link.rel = "noopener noreferrer";

  for (const secao of SECOES_DOS_CREDITOS) {
    const el = elemento("section", "creditos-secao", corpo);
    elemento("h3", "", el, secao.titulo);
    for (const texto of secao.paragrafos ?? []) elemento("p", "", el, texto);
    if (secao.equipe) {
      const lista = elemento("ul", "creditos-equipe", el);
      for (const { nome, parte } of secao.equipe) {
        const item = elemento("li", "", lista);
        elemento("span", "creditos-membro", item, nome);
        elemento("span", "folha-nota", item, parte);
      }
    }
    if (secao.itens) {
      const lista = elemento("ul", "creditos-itens", el);
      for (const texto of secao.itens) elemento("li", "", lista, texto);
    }
  }

  const acoes = elemento("div", "folha-acoes creditos-acoes", corpo);
  botaoDaFolha(acoes, "← voltar", () => folha.fechar(), "secundario");
  folha.focar(corpo);
  return folha;
}
