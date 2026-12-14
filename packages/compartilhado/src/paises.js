export const CODIGOS_DOS_PAISES = Object.freeze(
  [
    "AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ",
    "BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ",
    "CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ",
    "DE DJ DK DM DO DZ",
    "EC EE EG EH ER ES ET",
    "FI FJ FK FM FO FR",
    "GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY",
    "HK HM HN HR HT HU",
    "ID IE IL IM IN IO IQ IR IS IT",
    "JE JM JO JP",
    "KE KG KH KI KM KN KP KR KW KY KZ",
    "LA LB LC LI LK LR LS LT LU LV LY",
    "MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ",
    "NA NC NE NF NG NI NL NO NP NR NU NZ",
    "OM",
    "PA PE PF PG PH PK PL PM PN PR PS PT PW PY",
    "QA",
    "RE RO RS RU RW",
    "SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ",
    "TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ",
    "UA UG UM US UY UZ",
    "VA VC VE VG VI VN VU",
    "WF WS",
    "YE YT",
    "ZA ZM ZW",
  ].flatMap((linha) => linha.split(" "))
);

const CONJUNTO_DE_PAISES = new Set(CODIGOS_DOS_PAISES);

export const IDIOMA_PADRAO = "pt-BR";

const nomesPorIdioma = new Map();

function nomesNoIdioma(idioma) {
  if (!nomesPorIdioma.has(idioma)) {
    let nomes = null;
    try {
      nomes = new Intl.DisplayNames([idioma, IDIOMA_PADRAO], { type: "region", fallback: "code" });
    } catch {}
    nomesPorIdioma.set(idioma, nomes);
  }
  return nomesPorIdioma.get(idioma);
}

export function normalizarCodigoDoPais(codigo) {
  return typeof codigo === "string" ? codigo.trim().toUpperCase() : "";
}

export function ehPais(codigo) {
  return CONJUNTO_DE_PAISES.has(normalizarCodigoDoPais(codigo));
}

export function nomeDoPais(codigo, idioma = IDIOMA_PADRAO) {
  const normalizado = normalizarCodigoDoPais(codigo);
  if (!CONJUNTO_DE_PAISES.has(normalizado)) return null;
  try {
    return nomesNoIdioma(idioma)?.of(normalizado) ?? normalizado;
  } catch {
    return normalizado;
  }
}

export function listarPaises(idioma = IDIOMA_PADRAO) {
  const ordem = new Intl.Collator(idioma, { sensitivity: "base" });
  return CODIGOS_DOS_PAISES.map((codigo) => ({ codigo, nome: nomeDoPais(codigo, idioma) })).sort((a, b) => ordem.compare(a.nome, b.nome));
}

function regiaoDoIdioma(idioma) {
  try {
    const local = new Intl.Locale(idioma);
    return local.region ?? local.maximize().region ?? null;
  } catch {
    return null;
  }
}

export function paisPeloIdioma(idiomas) {
  const lista = Array.isArray(idiomas) ? idiomas : [idiomas];
  for (const idioma of lista) {
    if (typeof idioma !== "string" || !idioma.trim()) continue;
    const regiao = regiaoDoIdioma(idioma.trim().replace("_", "-"));
    if (regiao && CONJUNTO_DE_PAISES.has(regiao)) return regiao;
  }
  return null;
}

export function bandeiraDoPais(codigo) {
  const normalizado = normalizarCodigoDoPais(codigo);
  if (!CONJUNTO_DE_PAISES.has(normalizado)) return "";
  return String.fromCodePoint(...[...normalizado].map((letra) => 0x1f1e6 + letra.charCodeAt(0) - 65));
}
