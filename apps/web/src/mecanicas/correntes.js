export const AMOSTRAS_DO_CORPO = [-0.45, 0, 0.45];
export const AFASTAMENTO_DA_FONTE = 0.15;
export const INICIO_DO_DESBOTE = { alcance: 0.75, largura: 0.6 };
export const RAMPA_DO_CICLO = { subida: 0.3, descida: 0.35 };

export const PADROES_DAS_FONTES = {
  ventilador: { forca: 8, alcance: 10, largura: 2.4, puxa: false },
  secador: { forca: 9, alcance: 7, largura: 1.6, puxa: false },
  exaustor: { forca: 7, alcance: 8, largura: 2.4, puxa: true },
  vapor: { forca: 9, alcance: 8, largura: 2, puxa: false },
  nuvem: { forca: 7, alcance: 12, largura: 4, puxa: false },
};

export function prepararCorrente(def) {
  const padrao = PADROES_DAS_FONTES[def.tipo] ?? PADROES_DAS_FONTES.ventilador;
  const [ax, ay] = def.direcao ?? [1, 0];
  const norma = Math.hypot(ax, ay) || 1;
  const dx = ax / norma;
  const dy = ay / norma;
  return {
    ...padrao,
    ...def,
    dx,
    dy,
    nx: -dy,
    ny: dx,
    puxa: def.puxa ?? padrao.puxa,
    ciclo: def.ciclo ? { aviso: 0.8, fase: 0, ...def.ciclo } : null,
  };
}

export function estadoDoCiclo(ciclo, t) {
  if (!ciclo) return { intensidade: 1, ligada: true, avisando: false, aviso: 0 };
  const periodo = ciclo.ligado + ciclo.desligado;
  const s = (((t + ciclo.fase) % periodo) + periodo) % periodo;
  if (s < ciclo.ligado) {
    return { intensidade: Math.min(1, s / RAMPA_DO_CICLO.subida), ligada: true, avisando: false, aviso: 0 };
  }
  const falta = periodo - s;
  const avisando = falta <= ciclo.aviso;
  return {
    intensidade: Math.max(0, 1 - (s - ciclo.ligado) / RAMPA_DO_CICLO.descida),
    ligada: false,
    avisando,
    aviso: avisando ? 1 - falta / ciclo.aviso : 0,
  };
}

export function coordenadasNaCorrente(c, x, y) {
  const rx = x - c.x;
  const ry = y - c.y;
  return { ao: rx * c.dx + ry * c.dy, lado: rx * c.nx + ry * c.ny };
}

function desbote(k, inicio) {
  return k <= inicio ? 1 : Math.max(0, (1 - k) / (1 - inicio));
}

export function pesoNoPonto(c, x, y) {
  const { ao, lado } = coordenadasNaCorrente(c, x, y);
  const meia = c.largura / 2;
  if (ao < 0 || ao > c.alcance || Math.abs(lado) > meia) return 0;
  return desbote(ao / c.alcance, INICIO_DO_DESBOTE.alcance) * desbote(Math.abs(lado) / meia, INICIO_DO_DESBOTE.largura);
}

export function origemDoSopro(c, x, y) {
  const { lado } = coordenadasNaCorrente(c, x, y);
  const meia = c.largura / 2;
  const l = Math.max(-meia, Math.min(meia, lado));
  return [c.x + c.nx * l + c.dx * AFASTAMENTO_DA_FONTE, c.y + c.ny * l + c.dy * AFASTAMENTO_DA_FONTE];
}

export function precisaDeRaio(c, x, y) {
  return coordenadasNaCorrente(c, x, y).ao > AFASTAMENTO_DA_FONTE;
}

export function somarVento(correntes, intensidades, x, y, livre, out) {
  for (let i = 0; i < correntes.length; i++) {
    const k = intensidades[i];
    if (!(k > 0)) continue;
    const c = correntes[i];
    const peso = pesoNoPonto(c, x, y);
    if (peso <= 0) continue;
    if (livre && precisaDeRaio(c, x, y) && !livre(c, x, y)) continue;
    const s = (c.puxa ? -1 : 1) * c.forca * k * peso;
    out.x += c.dx * s;
    out.y += c.dy * s;
  }
  return out;
}

export function ventoNoCorpo(correntes, intensidades, x, y, livre, out = { x: 0, y: 0 }) {
  out.x = 0;
  out.y = 0;
  for (const dy of AMOSTRAS_DO_CORPO) somarVento(correntes, intensidades, x, y + dy, livre, out);
  out.x /= AMOSTRAS_DO_CORPO.length;
  out.y /= AMOSTRAS_DO_CORPO.length;
  return out;
}

export function distanciaDaCorrente(c, x, y) {
  const { ao, lado } = coordenadasNaCorrente(c, x, y);
  const foraAo = ao < 0 ? -ao : Math.max(0, ao - c.alcance);
  const foraLado = Math.max(0, Math.abs(lado) - c.largura / 2);
  return Math.hypot(foraAo, foraLado);
}

export function faixasDaCorrente(c, espaco = 0.55) {
  const n = Math.max(2, Math.round(c.largura / espaco));
  const passo = c.largura / n;
  return Array.from({ length: n }, (_, i) => -c.largura / 2 + passo * (i + 0.5));
}
