export function respostaJson(status, corpo) {
  return new Response(corpo === undefined ? null : JSON.stringify(corpo), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export function criarFetchFalso(responder) {
  const chamadas = [];
  const fetch = async (url, opcoes = {}) => {
    const endereco = new URL(url);
    const chamada = {
      url,
      caminho: endereco.pathname,
      consulta: Object.fromEntries(endereco.searchParams),
      metodo: opcoes.method ?? "GET",
      cabecalhos: opcoes.headers ?? {},
      corpo: opcoes.body ? JSON.parse(opcoes.body) : undefined,
      opcoes,
    };
    chamadas.push(chamada);
    return responder(chamada);
  };
  return { fetch, chamadas };
}

export function criarArmazenamentoFalso(inicial = {}) {
  const dados = new Map(Object.entries(inicial));
  return {
    dados,
    getItem: (chave) => (dados.has(chave) ? dados.get(chave) : null),
    setItem: (chave, valor) => dados.set(chave, String(valor)),
    removeItem: (chave) => dados.delete(chave),
  };
}
