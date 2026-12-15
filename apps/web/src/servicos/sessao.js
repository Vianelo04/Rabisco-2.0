export const CHAVE_DA_SESSAO = "rabisco-jogador-v1";

function armazenamentoDoNavegador() {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
}

function sessaoValida(dados) {
  return (
    dados !== null &&
    typeof dados === "object" &&
    typeof dados.id === "string" &&
    typeof dados.apelido === "string" &&
    typeof dados.pais === "string" &&
    typeof dados.token === "string"
  );
}

export function criarSessao({ armazenamento, chave = CHAVE_DA_SESSAO } = {}) {
  const local = () => armazenamento ?? armazenamentoDoNavegador();

  function ler() {
    try {
      const bruto = local()?.getItem(chave);
      if (!bruto) return null;
      const dados = JSON.parse(bruto);
      return sessaoValida(dados) ? dados : null;
    } catch {
      return null;
    }
  }

  function gravar(dados) {
    try {
      local()?.setItem(chave, JSON.stringify(dados));
      return true;
    } catch {
      return false;
    }
  }

  return {
    jogador() {
      const dados = ler();
      return dados ? { id: dados.id, apelido: dados.apelido, pais: dados.pais } : null;
    },

    token() {
      return ler()?.token ?? null;
    },

    salvar({ id, apelido, pais, token }) {
      return gravar({ id, apelido, pais, token });
    },

    atualizarPerfil({ apelido, pais }) {
      const atual = ler();
      return atual ? gravar({ ...atual, apelido, pais }) : false;
    },

    limpar() {
      try {
        local()?.removeItem(chave);
      } catch {}
    },
  };
}

export const sessao = criarSessao();
