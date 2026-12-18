import { bandeiraDoPais, ehFaseEmTeste, listarPaises, nomeDoPais } from "@rabisco/compartilhado";
import { formatarMilissegundos, formatarTempoPreciso } from "../nucleo/tempo.js";
import { nomeDaFase } from "../app/fluxo.js";

export const AVISO_OFFLINE = "ranking offline";
export const AVISO_EM_TESTE = "fase em teste: fica fora do ranking por enquanto, o tempo fica salvo neste aparelho";

export function formatarPosicao(posicao) {
  return Number.isInteger(posicao) && posicao > 0 ? `${posicao}º` : "—";
}

export function paisComBandeira(codigo) {
  if (!codigo) return "";
  return `${bandeiraDoPais(codigo)} ${nomeDoPais(codigo) ?? codigo}`.trim();
}

export function linhaDoRanking(item) {
  return {
    chave: item.jogadorId ?? `${item.posicao}-${item.apelido}`,
    posicao: formatarPosicao(item.posicao),
    podio: Number.isInteger(item.posicao) && item.posicao <= 3 ? item.posicao : 0,
    bandeira: bandeiraDoPais(item.pais),
    pais: nomeDoPais(item.pais) ?? item.pais ?? "",
    apelido: item.apelido,
    tempo: formatarMilissegundos(item.tempoMs),
    voce: Boolean(item.ehVoce),
  };
}

function linhaDoJogadorForaDaLista({ escopo, jogador, meuRecorde, pais }) {
  if (!jogador || !meuRecorde) return null;
  if (escopo === "nacional" && pais && pais !== jogador.pais) return null;
  const posicao = escopo === "nacional" ? meuRecorde.posicaoNacional : meuRecorde.posicaoMundial;
  return linhaDoRanking({
    posicao,
    jogadorId: jogador.id,
    apelido: jogador.apelido,
    pais: jogador.pais,
    tempoMs: meuRecorde.tempoMs,
    ehVoce: true,
  });
}

export function estadoDaLista(resultado, { escopo = "mundial", jogador = null, meuRecorde = null } = {}) {
  if (!resultado) return { estado: "carregando", mensagem: "procurando os tempos..." };
  if (!resultado.disponivel) {
    return { estado: "offline", mensagem: "Ranking offline. Seus recordes continuam salvos neste aparelho." };
  }
  if (!resultado.ok) return { estado: "erro", mensagem: resultado.erro?.mensagem ?? "Algo deu errado." };
  const linhas = resultado.itens.map(linhaDoRanking);
  if (!linhas.length) {
    const onde = escopo === "nacional" ? ` em ${paisComBandeira(resultado.pais)}` : "";
    return { estado: "vazio", mensagem: `Ninguém terminou esta fase${onde} ainda. Seja o primeiro!` };
  }
  const estaNaLista = linhas.some((l) => l.voce);
  const extra = estaNaLista ? null : linhaDoJogadorForaDaLista({ escopo, jogador, meuRecorde, pais: resultado.pais });
  const total = resultado.total ?? linhas.length;
  return {
    estado: "lista",
    linhas,
    extra,
    total,
    rodape: total === 1 ? "1 jogador nesta fase" : `${total} jogadores nesta fase`,
  };
}

export function textoDoRecordeLocal({ novo, recorde }) {
  if (novo) return "novo recorde neste aparelho!";
  return recorde == null ? "" : `seu recorde: ${formatarTempoPreciso(recorde)}`;
}

export function resumoDoRanking({ configurada, jogador, resultado, emTeste = false }) {
  if (emTeste) return { tipo: "em_teste", texto: AVISO_EM_TESTE };
  if (!configurada) return { tipo: "offline", texto: AVISO_OFFLINE };
  if (!resultado && !jogador) return { tipo: "sem_perfil", texto: "", oferecerPerfil: true };
  if (!resultado) return { tipo: "proxima", texto: "perfil pronto! seus próximos tempos entram no ranking" };
  if (!resultado.disponivel) return { tipo: "offline", texto: `${AVISO_OFFLINE}: o tempo ficou salvo neste aparelho` };
  if (!resultado.ok) {
    if (resultado.erro?.codigo === "sem_jogador") return { tipo: "sem_perfil", texto: "", oferecerPerfil: true };
    return { tipo: "erro", texto: resultado.erro?.mensagem ?? "Algo deu errado." };
  }
  const nacional = jogador?.pais ? `   ${paisComBandeira(jogador.pais)} ${formatarPosicao(resultado.posicaoNacional)}` : "";
  return {
    tipo: "ok",
    texto: `ranking: mundial ${formatarPosicao(resultado.posicaoMundial)}${nacional}`,
    destaque: resultado.novoRecordePessoal
      ? "novo recorde pessoal no ranking!"
      : `seu melhor no ranking: ${formatarMilissegundos(resultado.melhorTempoMs)}`,
    novoRecorde: Boolean(resultado.novoRecordePessoal),
  };
}

export function fasesDoRanking(fases) {
  return fases.filter((def) => !ehFaseEmTeste(def.id));
}

export function gruposDeFases(fases, capitulos) {
  return capitulos
    .map((capitulo) => ({
      id: capitulo.id,
      rotulo: `Capítulo ${capitulo.numero} · ${capitulo.titulo}`,
      fases: fases.filter((def) => def.capitulo === capitulo.id).map((def, i) => ({ id: def.id, nome: `${i + 1}. ${nomeDaFase(def)}` })),
    }))
    .filter((grupo) => grupo.fases.length);
}

export function tabelaDeRecordes({ fases, capitulos, dificuldade, recordeLocal, online = null }) {
  const porFase = new Map((online ?? []).filter((r) => r.dificuldade === dificuldade).map((r) => [r.faseId, r]));
  return gruposDeFases(fases, capitulos).map((grupo) => ({
    ...grupo,
    linhas: grupo.fases.map(({ id, nome }) => {
      const local = recordeLocal(id, dificuldade);
      const daApi = porFase.get(id);
      return {
        faseId: id,
        nome,
        local: local == null ? "—" : formatarTempoPreciso(local),
        online: daApi ? formatarMilissegundos(daApi.tempoMs) : "—",
        mundial: formatarPosicao(daApi?.posicaoMundial),
        nacional: formatarPosicao(daApi?.posicaoNacional),
      };
    }),
  }));
}

export function opcoesDePaises() {
  return listarPaises().map(({ codigo, nome }) => ({ codigo, rotulo: `${bandeiraDoPais(codigo)} ${nome}` }));
}
