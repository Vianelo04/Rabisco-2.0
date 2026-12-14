export function formatarTempo(seg) {
  const m = Math.floor(seg / 60);
  const s = Math.floor(seg % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function formatarTempoPreciso(seg) {
  const m = Math.floor(seg / 60);
  const s = Math.floor(seg % 60);
  const c = Math.floor((seg * 100) % 100);
  return `${m}:${String(s).padStart(2, "0")}.${String(c).padStart(2, "0")}`;
}
