import type { Planet } from '../sim/types';

/** Escala compartilhada UA → raio de exibição (sqrt, comprimida) para um sistema. */
export function makeOrbitScale(planets: Planet[]): (au: number) => number {
  if (planets.length === 0) return (au) => au;
  const aus = planets.map((p) => p.semiMajorAxisAU);
  const sMin = Math.sqrt(Math.min(...aus));
  const sMax = Math.sqrt(Math.max(...aus));
  const span = Math.max(0.0001, sMax - sMin);
  return (au: number) => 11 + ((Math.sqrt(Math.max(0, au)) - sMin) / span) * 62;
}

/** Raios de exibição das órbitas dos planetas (com leve separação anti-sobreposição). */
export function orbitRadii(planets: Planet[]): number[] {
  const scale = makeOrbitScale(planets);
  return planets.map((p, i) => scale(p.semiMajorAxisAU) + i * 0.5);
}

/** Tamanho visual do planeta (log do raio terrestre, com teto p/ gigantes). */
export function planetSize(radiusEarth: number): number {
  return Math.max(0.55, Math.min(4.2, 0.6 + Math.log2(1 + radiusEarth) * 0.95));
}

/** Velocidade angular visual (kepleriana: interno mais rápido). Só estética. */
export function angularSpeed(displayRadius: number): number {
  return 0.12 / Math.sqrt(displayRadius / 11);
}
