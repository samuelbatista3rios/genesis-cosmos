/** Formata anos simulados em escala legível (anos / mil / Mi / Bi de anos). */
export function fmtYears(y: number): string {
  if (y >= 1e9) return `${(y / 1e9).toFixed(2)} bilhões de anos`;
  if (y >= 1e6) return `${(y / 1e6).toFixed(1)} milhões de anos`;
  if (y >= 1e3) return `${(y / 1e3).toFixed(0)} mil anos`;
  return `${Math.round(y)} anos`;
}

export function fmtYps(yps: number): string {
  if (yps >= 1e9) return `${(yps / 1e9).toFixed(0)} Ba/s`;
  if (yps >= 1e6) return `${(yps / 1e6).toFixed(0)} Ma/s`;
  if (yps >= 1e3) return `${(yps / 1e3).toFixed(0)} mil a/s`;
  return `${yps} a/s`;
}

/** Kelvin → Celsius com 0 casas. */
export function kToC(k: number): string {
  return `${Math.round(k - 273.15)}°C`;
}

export function fmtPop(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)} bi`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)} mi`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)} mil`;
  return `${Math.round(n)}`;
}

export function fmtNum(n: number): string {
  return n.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}
