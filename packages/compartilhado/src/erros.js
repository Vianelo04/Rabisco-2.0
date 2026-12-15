export const MENSAGENS_DE_ERRO = Object.freeze({
  apelido_obrigatorio: "Escolha um apelido.",
  apelido_curto: "O apelido precisa ter pelo menos 3 caracteres.",
  apelido_longo: "O apelido pode ter no máximo 16 caracteres.",
  apelido_caracteres_invalidos: "Use só letras, números, espaço, _ e -.",
  pais_invalido: "Escolha um país da lista.",
  fase_desconhecida: "Essa fase não faz parte do ranking.",
  dificuldade_invalida: "Dificuldade desconhecida.",
  escopo_invalido: "Escolha o ranking mundial ou nacional.",
  limite_invalido: "O ranking mostra de 1 a 50 posições.",
  tempo_invalido: "Tempo inválido.",
  tempo_abaixo_do_minimo: "Esse tempo é rápido demais para ser verdade.",
  tempo_acima_do_maximo: "Esse tempo passou do limite de uma partida.",
  tempo_acima_do_decorrido: "O tempo enviado é maior que o tempo da partida.",
  requisicao_invalida: "Dados inválidos.",
  json_invalido: "O corpo da requisição não é um JSON válido.",
  corpo_muito_grande: "O corpo da requisição é grande demais.",
  tipo_de_conteudo_invalido: "Envie o corpo como application/json.",
  nao_autenticado: "Sessão inválida. Cadastre o apelido de novo.",
  partida_nao_encontrada: "Partida não encontrada.",
  partida_ja_concluida: "Essa partida já foi registrada.",
  partida_expirada: "Essa partida demorou demais e expirou.",
  pais_obrigatorio: "Informe o país para ver o ranking nacional.",
  rota_nao_encontrada: "Caminho não encontrado.",
  muitas_requisicoes: "Muitas tentativas. Espere um pouco e tente de novo.",
  sem_jogador: "Cadastre um apelido para entrar no ranking.",
  erro_interno: "O servidor do ranking teve um problema.",
});

export function mensagemDoErro(codigo) {
  return MENSAGENS_DE_ERRO[codigo] ?? "Algo deu errado.";
}
