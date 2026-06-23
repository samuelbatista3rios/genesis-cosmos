import type { Planet, PlanetType } from './types';

const KELVIN_FREEZE = 273.15;
const KELVIN_BOIL = 373.15;

/** Classifica o tipo do planeta a partir do estado físico/ambiental. */
export function classify(p: {
  gaseous: boolean;
  massEarth: number;
  tempK: number;
  waterFraction: number;
  hasAtm: boolean;
  pressureAtm: number;
}): PlanetType {
  if (p.gaseous) return p.massEarth > 50 ? 'gigante_gasoso' : 'gigante_gelo';
  if (p.massEarth < 0.1) return 'anao';
  if (p.tempK > 700) return p.pressureAtm > 10 ? 'venusiano' : 'lava';
  if (p.tempK > 320 && p.waterFraction < 0.1) return 'deserto';
  if (p.tempK < 200) return 'gelo';
  if (p.tempK < 255) return 'tundra';
  if (p.waterFraction > 0.7) return 'oceano';
  if (p.tempK >= KELVIN_FREEZE && p.tempK <= 305 && p.waterFraction > 0.1 && p.hasAtm) return 'terrano';
  return 'rochoso';
}

/**
 * Índice de habitabilidade (0..1) — quão propício à vida (tal como a conhecemos).
 * Combina temperatura (água líquida), atmosfera respirável-em-potencial, gravidade,
 * presença de água e proteção magnética contra radiação.
 */
export function habitabilityScore(p: Planet, inHZ: boolean): number {
  if (!p.atmosphere || p.type === 'gigante_gasoso' || p.type === 'gigante_gelo') return 0;

  const t = p.tempSurfaceK;
  // temperatura: pico ~288 K (Terra), tolerância em torno
  const tempScore = Math.max(0, 1 - Math.abs(t - 288) / 80);
  const waterScore = t > KELVIN_FREEZE - 10 && t < KELVIN_BOIL ? Math.min(1, p.waterFraction * 1.5) : 0;
  const pressure = p.atmosphere.pressureAtm;
  const pressureScore = pressure > 0.1 && pressure < 8 ? 1 - Math.abs(Math.log10(pressure)) * 0.4 : 0.1;
  const gravityScore = p.gravityG > 0.3 && p.gravityG < 2.5 ? 1 - Math.abs(p.gravityG - 1) * 0.4 : 0.1;
  const magScore = p.hasMagnetosphere ? 1 : 0.5;
  const hzScore = inHZ ? 1 : 0.4;

  const score =
    tempScore * 0.3 +
    waterScore * 0.25 +
    pressureScore * 0.15 +
    gravityScore * 0.12 +
    magScore * 0.08 +
    hzScore * 0.1;
  return Math.max(0, Math.min(1, score));
}

export const PLANET_TYPE_LABEL: Record<PlanetType, string> = {
  lava: 'Mundo de Lava',
  rochoso: 'Rochoso',
  deserto: 'Desértico',
  terrano: 'Terrano (habitável)',
  oceano: 'Oceânico',
  gelo: 'Gelado',
  tundra: 'Tundra',
  venusiano: 'Venusiano (estufa)',
  gigante_gasoso: 'Gigante Gasoso',
  gigante_gelo: 'Gigante de Gelo',
  anao: 'Planeta Anão',
};

export const PLANET_TYPE_COLOR: Record<PlanetType, string> = {
  lava: '#d24a2a',
  rochoso: '#9a8a78',
  deserto: '#d8a85a',
  terrano: '#4a9d5b',
  oceano: '#2b7fc4',
  gelo: '#cfe6f2',
  tundra: '#8fae9b',
  venusiano: '#d8c06a',
  gigante_gasoso: '#c9a06a',
  gigante_gelo: '#7fb4d6',
  anao: '#6b6b73',
};
