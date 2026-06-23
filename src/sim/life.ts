import type { RNG } from './rng';
import type { Planet, CosmicEvent } from './types';
import { recomputeGreenhouse } from './atmosphere';
import { classify, habitabilityScore } from './habitability';

type AddEvent = (e: Omit<CosmicEvent, 'year'>) => void;

/** Converte taxa por milhão de anos em probabilidade para um intervalo de `years`. */
function probOverYears(perMy: number, years: number): number {
  return 1 - Math.pow(1 - Math.min(1, perMy), years / 1e6);
}

/**
 * Evolução biológica ao longo do tempo profundo. As transições são
 * probabilísticas e condicionadas ao ambiente; a vida microbiana OXIGENA a
 * atmosfera (fotossíntese), alterando clima, tipo e habitabilidade do planeta —
 * exatamente como a Grande Oxigenação terrestre habilitou a vida complexa.
 */
export function advanceLife(
  p: Planet,
  years: number,
  year: number,
  inHZ: boolean,
  rng: RNG,
  addEvent: AddEvent,
): void {
  if (!p.atmosphere) return;
  const h = p.habitability;

  // 1) ABIOGÊNESE — surgimento da vida microbiana
  if (p.life === 'nenhuma' && h > 0.25) {
    if (rng.next() < probOverYears(Math.pow(h, 3) * 0.025, years)) {
      p.life = 'microbiana';
      p.lifeStartedYear = year;
      p.biosphereComplexity = 5;
      addEvent({ kind: 'vida', planetId: p.id, text: `🦠 Vida microbiana surgiu em ${p.name}` });
    }
    return;
  }

  if (p.life === 'nenhuma' || p.life === 'extinta') return;

  // ESTRESSE TÉRMICO — a vida (como a conhecemos) não tolera extremos. Micróbios
  // extremófilos aguentam até ~360 K; vida complexa colapsa acima de ~333 K.
  const t = p.tempSurfaceK;
  const hot = p.life === 'microbiana' ? 360 : 333;
  if (t > hot || t < 213) {
    p.biosphereComplexity = Math.max(0, p.biosphereComplexity - (years / 1e6) * 3);
    if (p.life !== 'microbiana') {
      // vida avançada regride sob estresse prolongado
      if (rng.next() < probOverYears(0.02, years)) {
        p.life = p.biosphereComplexity > 30 ? 'complexa' : 'microbiana';
        if (p.civilization) p.civilization = null;
      }
    } else if (p.biosphereComplexity < 2 && rng.next() < probOverYears(0.03, years)) {
      p.life = 'extinta';
      addEvent({ kind: 'catastrofe', planetId: p.id, text: `🌑 A vida em ${p.name} foi extinta por condições extremas` });
      return;
    }
  }

  // 2) OXIGENAÇÃO — micróbios fotossintéticos liberam O2 ao longo de eras
  const atm = p.atmosphere;
  if (p.life === 'microbiana' || p.life === 'complexa' || p.life === 'inteligente' || p.life === 'civilizacao') {
    const before = atm.oxygen;
    const targetO2 = 0.21 * h;
    if (atm.oxygen < targetO2) {
      atm.oxygen = Math.min(targetO2, atm.oxygen + (years / 1e6) * 0.0009 * (0.5 + h));
      // a vida converte CO2 → O2 + N2 (rebalanceia a composição)
      const dO2 = atm.oxygen - before;
      atm.composition.O2 = atm.oxygen;
      atm.composition.CO2 = Math.max(0.0003, (atm.composition.CO2 ?? 0) - dO2 * 1.2);
      atm.composition.N2 = (atm.composition.N2 ?? 0) + dO2 * 0.2;
      recomputeGreenhouse(atm);
      // menos CO2 → resfriamento; recalcula temperatura/tipo/habitabilidade
      refreshEnvironment(p, inHZ);
      if (before < 0.04 && atm.oxygen >= 0.04) {
        addEvent({ kind: 'vida', planetId: p.id, text: `🌬️ Grande Oxigenação transforma a atmosfera de ${p.name}` });
      }
    }
  }

  p.biosphereComplexity = Math.min(100, p.biosphereComplexity + (years / 1e6) * 0.4 * h);

  // 3) VIDA COMPLEXA — exige oxigênio e tempo
  if (p.life === 'microbiana' && atm.oxygen > 0.05 && h > 0.35) {
    if (rng.next() < probOverYears(0.012 * h, years)) {
      p.life = 'complexa';
      p.biosphereComplexity = Math.max(p.biosphereComplexity, 35);
      addEvent({ kind: 'vida', planetId: p.id, text: `🐚 Vida complexa (multicelular) evolui em ${p.name}` });
    }
  }

  // 4) VIDA INTELIGENTE
  if (p.life === 'complexa' && p.biosphereComplexity > 55) {
    if (rng.next() < probOverYears(0.004 * h, years)) {
      p.life = 'inteligente';
      p.biosphereComplexity = Math.max(p.biosphereComplexity, 70);
      addEvent({ kind: 'vida', planetId: p.id, text: `🧠 Vida inteligente desperta em ${p.name}` });
    }
  }
}

/** Recalcula temperatura/tipo/habitabilidade após mudança atmosférica. */
export function refreshEnvironment(p: Planet, inHZ: boolean): void {
  if (!p.atmosphere) return;
  // temperatura = equilíbrio base (sem estufa) + estufa atual
  p.tempSurfaceK = p.eqTempBase + p.atmosphere.greenhouseK;
  // água pode aparecer/sumir com a nova temperatura
  if (p.tempSurfaceK > 273 && p.tempSurfaceK < 360 && p.waterFraction < 0.1 && p.type !== 'deserto') {
    p.waterFraction = Math.min(0.6, p.waterFraction + 0.2);
  }
  const gaseous = p.type === 'gigante_gasoso' || p.type === 'gigante_gelo';
  p.type = classify({
    gaseous, massEarth: p.massEarth, tempK: p.tempSurfaceK,
    waterFraction: p.waterFraction, hasAtm: true, pressureAtm: p.atmosphere.pressureAtm,
  });
  p.habitability = habitabilityScore(p, inHZ);
}
