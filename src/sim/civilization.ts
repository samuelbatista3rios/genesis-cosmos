import type { RNG } from './rng';
import type { Planet, Civilization, CosmicEvent, TechEra } from './types';
import { civName } from './names';
import { refreshEnvironment } from './life';

type AddEvent = (e: Omit<CosmicEvent, 'year'>) => void;

export const ERA_ORDER: TechEra[] = [
  'pre_historica', 'agricola', 'industrial', 'atomica',
  'informacao', 'espacial', 'interplanetaria', 'interestelar',
];

export const ERA_LABEL: Record<TechEra, string> = {
  pre_historica: 'Pré-histórica',
  agricola: 'Agrícola',
  industrial: 'Industrial',
  atomica: 'Atômica',
  informacao: 'Era da Informação',
  espacial: 'Espacial',
  interplanetaria: 'Interplanetária',
  interestelar: 'Interestelar',
};

// limiares do índice tecnológico (0..100) para cada era
const ERA_THRESHOLDS: [number, TechEra][] = [
  [0, 'pre_historica'], [15, 'agricola'], [30, 'industrial'], [45, 'atomica'],
  [58, 'informacao'], [70, 'espacial'], [82, 'interplanetaria'], [94, 'interestelar'],
];

function eraFromTech(tech: number): TechEra {
  let era: TechEra = 'pre_historica';
  for (const [t, e] of ERA_THRESHOLDS) if (tech >= t) era = e;
  return era;
}

function probOverYears(perYear: number, years: number): number {
  return 1 - Math.pow(1 - Math.min(1, perYear), years);
}

/** Surge a civilização quando há vida inteligente (organização social). */
export function tryFoundCivilization(p: Planet, year: number, years: number, rng: RNG, addEvent: AddEvent): void {
  if (p.life !== 'inteligente' || p.civilization) return;
  if (rng.next() < probOverYears(0.00002, years)) {
    p.civilization = {
      era: 'pre_historica', techLevel: 0,
      population: Math.round(rng.range(1000, 50000)),
      kardashev: 0, foundedYear: year, colonizedBodies: [], collapses: 0,
    };
    p.life = 'civilizacao';
    addEvent({ kind: 'civilizacao', planetId: p.id, text: `🏛️ Uma civilização (${civName(rng)}) nasce em ${p.name}` });
  }
}

/**
 * Avança tecnologia, população, expansão e colapsos de uma civilização.
 * O ritmo acelera (tecnologia gera tecnologia) e é modulado por recursos,
 * habitabilidade e estabilidade. Eventos marcam cada salto de era.
 */
export function advanceCivilization(
  p: Planet,
  allPlanets: Planet[],
  years: number,
  year: number,
  rng: RNG,
  addEvent: AddEvent,
): void {
  const c = p.civilization;
  if (!c) return;

  const resources = (p.minerals + p.energyPotential) / 200; // 0..~1
  const eduFactor = 0.5 + p.habitability * 0.5;
  const popFactor = Math.min(2, Math.log10(Math.max(10, c.population)) / 4);

  // crescimento tecnológico acelerante (logístico até 100)
  const accel = 1 + c.techLevel / 50; // tech gera tech
  const base = 0.004 * resources * eduFactor * popFactor * accel;
  const prevEra = c.era;
  c.techLevel = Math.min(100, c.techLevel + base * years * (1 - c.techLevel / 110));

  // população: logística até a capacidade de suporte (sobe com tecnologia)
  const capacity = p.habitability * 2e9 * (0.2 + c.techLevel / 40) * (0.5 + p.radiusEarth);
  const growth = 0.02 * (1 - c.population / Math.max(1, capacity));
  c.population = Math.max(100, Math.round(c.population * (1 + growth * years * 0.01)));

  c.era = eraFromTech(c.techLevel);
  // Kardashev realista p/ civilização de um sistema: ~K1 (planeta) a ~K2 (sistema)
  c.kardashev = Math.min(2.2, c.techLevel / 55);

  if (c.era !== prevEra) {
    addEvent({
      kind: 'tecnologia', planetId: p.id,
      text: `📈 ${p.name} alcançou a era ${ERA_LABEL[c.era]}`,
    });
    if (c.era === 'espacial') {
      addEvent({ kind: 'tecnologia', planetId: p.id, text: `🚀 ${p.name} lança suas primeiras naves ao espaço` });
    }
  }

  // EXPANSÃO: na era interplanetária, coloniza outros corpos do sistema
  if (c.techLevel >= 82 && rng.next() < probOverYears(0.002, years)) {
    colonizeBody(p, allPlanets, year, rng, addEvent);
  }
  if (c.era === 'interestelar' && rng.next() < probOverYears(0.0005, years)) {
    addEvent({ kind: 'expansao', planetId: p.id, text: `🌌 ${p.name} envia naves de colonização para outras estrelas` });
  }

  // TERRAFORMAGEM: civis avançados melhoram mundos colonizados
  if (c.techLevel >= 85 && p.colonizedByOrigin >= 0 && p.habitability < 0.6) {
    p.habitability = Math.min(0.65, p.habitability + (years / 1e3) * 0.0005);
  }

  // COLAPSO: instabilidade por superpopulação/escassez/guerra
  const strain = (c.population > capacity * 0.9 ? 0.4 : 0) + (resources < 0.3 ? 0.2 : 0) + (c.era === 'atomica' ? 0.2 : 0);
  if (strain > 0 && rng.next() < probOverYears(0.0004 * strain, years)) {
    collapse(p, year, rng, addEvent);
  }
}

function colonizeBody(origin: Planet, allPlanets: Planet[], year: number, rng: RNG, addEvent: AddEvent): void {
  const candidates = allPlanets.filter(
    (t) => t.id !== origin.id && !t.civilization && t.type !== 'gigante_gasoso' && t.type !== 'gigante_gelo' && t.massEarth > 0.1,
  );
  // também pode colonizar uma lua (abstraída): aqui priorizamos planetas
  if (candidates.length === 0) return;
  // prefere os mais habitáveis
  candidates.sort((a, b) => b.habitability - a.habitability);
  const target = candidates[Math.min(candidates.length - 1, rng.int(0, 2))];
  const oc = origin.civilization!;
  target.colonizedByOrigin = origin.id;
  target.civilization = {
    era: oc.era, techLevel: Math.max(70, oc.techLevel - 12),
    population: Math.round(rng.range(10000, 500000)),
    kardashev: oc.kardashev * 0.6, foundedYear: year, colonizedBodies: [], collapses: 0,
  };
  if (target.life === 'nenhuma') { target.life = 'civilizacao'; }
  oc.colonizedBodies.push(target.id);
  addEvent({ kind: 'expansao', planetId: target.id, text: `🛰️ ${origin.name} coloniza ${target.name}` });
}

function collapse(p: Planet, year: number, rng: RNG, addEvent: AddEvent): void {
  const c = p.civilization!;
  c.collapses++;
  const severity = rng.range(0.3, 0.9);
  c.population = Math.round(c.population * (1 - severity));
  c.techLevel = Math.max(10, c.techLevel - severity * 30);
  c.era = eraFromTech(c.techLevel);
  if (severity > 0.85 && rng.chance(0.4)) {
    // colapso terminal: civilização extinta, vida recua
    addEvent({ kind: 'catastrofe', planetId: p.id, text: `💥 A civilização de ${p.name} entrou em colapso total` });
    p.civilization = null;
    p.life = p.biosphereComplexity > 40 ? 'complexa' : 'microbiana';
  } else {
    addEvent({ kind: 'catastrofe', planetId: p.id, text: `⚠️ ${p.name} sofre um colapso (perde ${Math.round(severity * 100)}% da população)` });
  }
}
