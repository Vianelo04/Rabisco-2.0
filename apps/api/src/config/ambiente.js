import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";

export class ErroDeConfiguracao extends Error {
  constructor(problemas) {
    super(`Configuração inválida:\n- ${problemas.join("\n- ")}`);
    this.name = "ErroDeConfiguracao";
    this.problemas = problemas;
  }
}

export const TAMANHO_MINIMO_DO_SEGREDO = 32;

const AMBIENTES = ["development", "test", "production"];
const NIVEIS_DE_LOG = ["fatal", "error", "warn", "info", "debug", "trace", "silent"];

const PADROES = {
  PORTA: "3000",
  HOST: "127.0.0.1",
  CAMINHO_BANCO: "./dados/rabisco.sqlite",
  ORIGENS_PERMITIDAS: "http://localhost:5173",
  NIVEL_LOG: "info",
  CONFIAR_PROXY: "false",
  LIMITE_REQUISICOES_POR_MINUTO: "120",
  LIMITE_NOVOS_JOGADORES_POR_HORA: "10",
  LIMITE_CORPO_BYTES: "1024",
  TOLERANCIA_TEMPO_MS: "2000",
  EXPIRACAO_PARTIDA_MINUTOS: "180",
};

const OBRIGATORIAS_EM_PRODUCAO = ["SEGREDO_TOKEN", "ORIGENS_PERMITIDAS", "CAMINHO_BANCO"];

function lerOrigens(texto, problemas) {
  const origens = [];
  for (const parte of texto.split(",")) {
    const origem = parte.trim();
    if (!origem) continue;
    let url = null;
    try {
      url = new URL(origem);
    } catch {}
    const soOrigem = url && url.pathname === "/" && !url.search && !url.hash && !url.username && !url.password;
    if (!soOrigem || !["http:", "https:"].includes(url.protocol)) {
      problemas.push(`ORIGENS_PERMITIDAS tem uma origem inválida: "${origem}". Use algo como https://exemplo.com, sem caminho.`);
      continue;
    }
    origens.push(url.origin);
  }
  if (!origens.length) problemas.push("ORIGENS_PERMITIDAS precisa de pelo menos uma origem.");
  return [...new Set(origens)];
}

function lerConfiancaNoProxy(texto, problemas) {
  if (texto === "false") return false;
  if (texto === "true") return true;
  if (/^\d+$/.test(texto)) return Number(texto);
  problemas.push('CONFIAR_PROXY deve ser "false", "true" ou o número de proxies na frente da API.');
  return false;
}

export function carregarArquivoDeAmbiente(caminho = ".env") {
  if (!existsSync(caminho)) return false;
  process.loadEnvFile(caminho);
  return true;
}

export function lerAmbiente(env = process.env) {
  const problemas = [];
  const texto = (nome) => {
    const bruto = env[nome];
    return typeof bruto === "string" && bruto.trim() !== "" ? bruto.trim() : PADROES[nome];
  };
  const inteiro = (nome, minimo, maximo) => {
    const valor = texto(nome);
    const numero = Number(valor);
    if (!/^\d+$/.test(valor) || numero < minimo || numero > maximo) {
      problemas.push(`${nome} deve ser um número inteiro entre ${minimo} e ${maximo}.`);
      return Number(PADROES[nome]);
    }
    return numero;
  };

  const ambiente = env.NODE_ENV?.trim() || "development";
  if (!AMBIENTES.includes(ambiente)) problemas.push(`NODE_ENV deve ser um destes: ${AMBIENTES.join(", ")}.`);
  const producao = ambiente === "production";

  if (producao) {
    for (const nome of OBRIGATORIAS_EM_PRODUCAO) {
      if (!env[nome]?.trim()) problemas.push(`${nome} é obrigatória em produção.`);
    }
  }

  let segredoToken = env.SEGREDO_TOKEN?.trim() ?? "";
  let segredoTokenTemporario = false;
  if (segredoToken && segredoToken.length < TAMANHO_MINIMO_DO_SEGREDO) {
    problemas.push(`SEGREDO_TOKEN precisa ter pelo menos ${TAMANHO_MINIMO_DO_SEGREDO} caracteres.`);
  } else if (!segredoToken && !producao) {
    segredoToken = randomBytes(32).toString("base64url");
    segredoTokenTemporario = true;
  }

  const nivelLog = texto("NIVEL_LOG");
  if (!NIVEIS_DE_LOG.includes(nivelLog)) problemas.push(`NIVEL_LOG deve ser um destes: ${NIVEIS_DE_LOG.join(", ")}.`);

  const config = {
    ambiente,
    producao,
    porta: inteiro("PORTA", 0, 65535),
    host: texto("HOST"),
    caminhoBanco: texto("CAMINHO_BANCO"),
    origensPermitidas: lerOrigens(texto("ORIGENS_PERMITIDAS"), problemas),
    segredoToken,
    segredoTokenTemporario,
    nivelLog,
    confiarProxy: lerConfiancaNoProxy(texto("CONFIAR_PROXY"), problemas),
    limites: {
      requisicoesPorMinuto: inteiro("LIMITE_REQUISICOES_POR_MINUTO", 1, 100000),
      novosJogadoresPorHora: inteiro("LIMITE_NOVOS_JOGADORES_POR_HORA", 1, 100000),
      corpoBytes: inteiro("LIMITE_CORPO_BYTES", 256, 65536),
    },
    partidas: {
      toleranciaMs: inteiro("TOLERANCIA_TEMPO_MS", 0, 60000),
      expiracaoMs: inteiro("EXPIRACAO_PARTIDA_MINUTOS", 1, 1440) * 60 * 1000,
    },
  };

  if (problemas.length) throw new ErroDeConfiguracao(problemas);
  return Object.freeze({
    ...config,
    origensPermitidas: Object.freeze(config.origensPermitidas),
    limites: Object.freeze(config.limites),
    partidas: Object.freeze(config.partidas),
  });
}
