export const LIMITE_DE_LOTES_ATIVOS = 5;

export const LOTES = [
  {
    lote: "teste-01",
    sal: "b1b23b19ea1b3bfde715880e0a4f8b43",
    hashes: [
      "9eeee742bf16395c421a8f5a946172731de4984e822c2ebb1dc7e8eff64ade2c",
      "ce074d927ad24c438fb0ad0b10e367d992414b82d9a84dc35b02a18f1a58f2b3",
      "5ebd0d8979c8e0c79e9b003ae9981fdd21de92023b03cdf8faa73359a9e0b8c9",
    ],
    libera: { pacotes: ["espaco"] },
    ate: "2027-01-17",
  },
  {
    lote: "teste-02",
    sal: "ba50761a1bf49ae029366c23401a54a4",
    hashes: [
      "72d436678ae18a3bc52d0c921a615878137da97f91826f25bd6b8bf292b0702b",
      "5173a3656739a7363e34627d692845df474043a74108e9a07b133034ef52aa33",
      "6cc83053ecd90f5a3a72f0d85f9b0e06da04f20a282661101228b4989f653f1a",
    ],
    libera: { pacotes: ["espaco"] },
    ate: "2027-01-17",
  },
  {
    lote: "teste-03",
    sal: "7ac61015241a903b697cde81b992b402",
    hashes: [
      "00c319d706ecc71676211403c7b0d0d6da94809ef67f6d05f3c7d80fead33a49",
      "fab0811817621c1ea3071a4f14aa14367340c453262216448f526825acbbc178",
      "9d7656fd01809802e253e5f097e2f4e9d6c3659668e8a429b3909e9a04074bb8",
    ],
    libera: { pacotes: ["espaco"] },
    ate: "2027-01-17",
  },
  {
    lote: "teste-04",
    sal: "ea15e418a95b65b0eed9f08915bd5cca",
    hashes: [
      "b8e488f000f29d84a833723efecb677dd27100b172f3e991d0eafc07bb5fee58",
      "0a922a0df79c485ffc0577ceee813b06fdbdc7e1b538bba5918c81ae4b4c26c1",
      "cf0ca18ae49fcf3b97fc094d0ab51236e0579158f141d62a8aeaf3c463fd1c5b",
    ],
    libera: { pacotes: ["ferias"] },
    ate: "2027-01-31",
  },
  {
    lote: "teste-05",
    sal: "ae34fb5d721fb8eba1cdd2d3fe5416b1",
    hashes: [
      "d49a546d52caca77b614ef5ddfcce84106c2ff456057b9d350c8c1597cfaf4d1",
      "d645ecc2e8fae643842ef45d8db87b6818cd6acc5d295a9f92ae126b4b38dcba",
      "65100b761d98f76983c40c6884f3446696fa058564b3153032b7a87d2d6e208b",
    ],
    libera: { pacotes: ["dinossauros"] },
    ate: "2027-01-31",
  },
];

export function fimDaValidade(lote) {
  return new Date(`${lote.ate}T23:59:59.999`).getTime();
}

export function situacaoDoLote(lote, agora = Date.now()) {
  if (!lote) return "inexistente";
  if (lote.revogado) return "revogado";
  if (typeof lote.ate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(lote.ate)) return "vencido";
  if (agora > fimDaValidade(lote)) return "vencido";
  return "ativo";
}

export function lotesAtivos(lotes = LOTES, agora = Date.now()) {
  return lotes.filter((l) => situacaoDoLote(l, agora) === "ativo");
}

export function skinsDoLote(lote, catalogo) {
  const libera = lote.libera ?? {};
  if (libera.tudo) return catalogo.filter((s) => !s.gratis).map((s) => s.id);
  const pacotes = libera.pacotes ?? [];
  const avulsas = libera.skins ?? [];
  return catalogo.filter((s) => !s.gratis && (pacotes.includes(s.pacote) || avulsas.includes(s.id))).map((s) => s.id);
}
