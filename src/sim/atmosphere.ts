import type { RNG } from './rng';
import type { Atmosphere } from './types';
import { canRetainAtmosphere } from './physics';

/** Aquecimento por efeito estufa (K) a partir da composição e pressão. */
export function greenhouseWarming(comp: Record<string, number>, pressureAtm: number): number {
  const co2 = comp.CO2 ?? 0;
  const ch4 = comp.CH4 ?? 0;
  const h2o = comp.H2O ?? 0;
  // gases-estufa ponderados por potência; escala com a pressão (log)
  const forcing = co2 * 1.0 + ch4 * 8.0 + h2o * 1.5;
  return forcing * 60 * Math.log10(1 + pressureAtm * 4);
}

/**
 * Gera a atmosfera inicial (geológica, pré-vida) de um planeta rochoso conforme
 * sua capacidade de retenção, vulcanismo (massa) e distância. Gigantes recebem
 * envelope de H2/He à parte.
 */
export function generateAtmosphere(
  rng: RNG,
  opts: {
    gaseous: boolean;
    escapeKmS: number;
    eqTempK: number;
    massEarth: number;
    distanceAU: number;
    frostAU: number;
  },
): Atmosphere | null {
  const { gaseous, escapeKmS, eqTempK, massEarth, distanceAU, frostAU } = opts;

  if (gaseous) {
    const comp = { H2: rng.range(0.7, 0.9), He: rng.range(0.1, 0.25), CH4: rng.range(0, 0.05) };
    return { pressureAtm: rng.logRange(50, 5000), composition: comp, greenhouseK: 0, oxygen: 0 };
  }

  const retention = canRetainAtmosphere(escapeKmS, eqTempK);
  if (retention < 0.18 || massEarth < 0.08) return null; // mundo sem ar (tipo Mercúrio/Lua)

  // pressão cresce com massa/retenção; cai com calor extremo
  let pressure = rng.range(0.3, 2.5) * massEarth * retention;
  if (eqTempK > 600) pressure *= rng.range(2, 40); // mundos quentes acumulam CO2 (tipo Vênus)
  pressure = Math.max(0.01, Math.min(120, pressure));

  // composição geológica (vulcânica) — sem vida ainda: dominada por CO2/N2
  let co2 = rng.range(0.4, 0.95);
  let n2 = rng.range(0.05, 0.5);
  const ch4 = distanceAU > frostAU ? rng.range(0, 0.1) : rng.range(0, 0.02);
  const h2o = eqTempK > 273 && eqTempK < 500 ? rng.range(0.001, 0.03) : 0.0005;
  const sum = co2 + n2 + ch4 + h2o;
  co2 /= sum; n2 /= sum;
  const comp: Record<string, number> = { CO2: co2, N2: n2, CH4: ch4 / sum, H2O: h2o / sum, O2: 0.0 };

  const greenhouseK = greenhouseWarming(comp, pressure);
  return { pressureAtm: pressure, composition: comp, greenhouseK, oxygen: 0 };
}

/** Recalcula o efeito estufa após mudanças na composição (ex.: vida → O2). */
export function recomputeGreenhouse(atm: Atmosphere): void {
  atm.greenhouseK = greenhouseWarming(atm.composition, atm.pressureAtm);
}
