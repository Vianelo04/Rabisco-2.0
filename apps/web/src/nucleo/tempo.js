const dois = (n) => String(n).padStart(2, "0");

export function formatarTempo(seg) {
  const m = Math.floor(seg / 60);
  const s = Math.floor(seg % 60);
  return `${m}:${dois(s)}`;
}

export function formatarMilissegundos(ms) {
  const centesimos = Math.max(0, Math.floor(Math.round(ms) / 10));
  const m = Math.floor(centesimos / 6000);
  const s = Math.floor(centesimos / 100) % 60;
  return `${m}:${dois(s)}.${dois(centesimos % 100)}`;
}

export function formatarTempoPreciso(seg) {
  return formatarMilissegundos(Math.round(seg * 1000));
}
