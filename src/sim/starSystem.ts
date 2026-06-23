import { RNG } from './rng';
import { starName, planetName, moonName } from './names';
import type { Star, StarClass, Planet, Moon, SystemSnapshot } from './types';
import {
  luminosityFromMass, lifespanGy, habitableZone, frostLine, radiusFromMass,
  surfaceGravity, escapeVelocity, density, equilibriumTemp, orbitalPeriod,
} from './physics';
import { generateAtmosphere } from './atmosphere';
import { classify, habitabilityScore } from './habitability';

interface ClassDef { cls: StarClass; massMin: number; massMax: number; color: string; weight: number; }
// distribuição realista: anãs M são as mais comuns; O/B raríssimas
const CLASSES: ClassDef[] = [
  { cls: 'M', massMin: 0.08, massMax: 0.45, color: '#ffcc6f', weight: 76 },
  { cls: 'K', massMin: 0.45, massMax: 0.8, color: '#ffd9a0', weight: 12 },
  { cls: 'G', massMin: 0.8, massMax: 1.04, color: '#fff4e8', weight: 7.6 },
  { cls: 'F', massMin: 1.04, massMax: 1.4, color: '#f8f7ff', weight: 3 },
  { cls: 'A', massMin: 1.4, massMax: 2.1, color: '#cad7ff', weight: 0.6 },
  { cls: 'B', massMin: 2.1, massMax: 16, color: '#aabfff', weight: 0.13 },
  { cls: 'O', massMin: 16, massMax: 50, color: '#9bb0ff', weight: 0.00003 },
];

function pickClass(rng: RNG): ClassDef {
  const total = CLASSES.reduce((s, c) => s + c.weight, 0);
  let r = rng.next() * total;
  for (const c of CLASSES) { r -= c.weight; if (r <= 0) return c; }
  return CLASSES[0];
}

function tempFromClass(cls: StarClass): number {
  return { O: 40000, B: 20000, A: 8500, F: 6500, G: 5700, K: 4300, M: 3200 }[cls];
}

export function generateStar(rng: RNG): Star {
  const def = pickClass(rng);
  const mass = rng.range(def.massMin, def.massMax);
  const luminosity = luminosityFromMass(mass);
  const radius = Math.pow(mass, 0.8);
  const lifespan = lifespanGy(mass, luminosity);
  const hz = habitableZone(luminosity);
  return {
    name: starName(rng),
    starClass: def.cls,
    mass,
    luminosity,
    tempK: tempFromClass(def.cls) * rng.range(0.92, 1.08),
    radius,
    color: def.color,
    ageGy: rng.range(0.1, Math.min(lifespan * 0.6, 8)),
    lifespanGy: lifespan,
    habitableInner: hz.inner,
    habitableOuter: hz.outer,
  };
}

function generateMoons(rng: RNG, massEarth: number, gaseous: boolean): Moon[] {
  const maxMoons = gaseous ? rng.int(0, 6) : massEarth > 0.5 ? rng.int(0, 2) : 0;
  const moons: Moon[] = [];
  for (let i = 0; i < maxMoons; i++) {
    const m = rng.logRange(0.0001, gaseous ? 0.05 : 0.02);
    moons.push({
      name: moonName(rng),
      mass: m,
      radius: Math.pow(m, 0.27),
      distance: rng.range(3, 30) + i * 6,
    });
  }
  return moons;
}

export function generatePlanet(rng: RNG, star: Star, index: number, distanceAU: number): Planet {
  const frost = frostLine(star.luminosity);
  const gaseous = distanceAU > frost && rng.chance(0.6);

  const massEarth = gaseous
    ? rng.logRange(8, distanceAU > frost * 2 ? 300 : 80)
    : rng.logRange(0.04, 6);
  const radiusEarth = radiusFromMass(massEarth, gaseous);
  const gravityG = surfaceGravity(massEarth, radiusEarth);
  const escV = escapeVelocity(massEarth, radiusEarth);
  const dens = density(massEarth, radiusEarth);

  const albedo = gaseous ? rng.range(0.3, 0.5) : rng.range(0.1, 0.45);
  const eqTemp = equilibriumTemp(star.luminosity, distanceAU, albedo);

  const atmosphere = generateAtmosphere(rng, {
    gaseous, escapeKmS: escV, eqTempK: eqTemp, massEarth, distanceAU, frostAU: frost,
  });
  const surfaceTemp = eqTemp + (atmosphere?.greenhouseK ?? 0);

  // água líquida: precisa de faixa de temperatura + atmosfera + não ser gigante
  let waterFraction = 0;
  if (!gaseous && atmosphere && surfaceTemp > 250 && surfaceTemp < 360) {
    waterFraction = Math.max(0, Math.min(1, rng.range(0.1, 0.95) * (1 - Math.abs(surfaceTemp - 290) / 90)));
  }

  // magnetosfera: mundos massivos com rotação rápida e núcleo ativo
  const rotationHours = rng.range(8, 60);
  const hasMag = !gaseous && massEarth > 0.4 && dens > 3 && rotationHours < 48 && rng.chance(0.6);

  const type = classify({
    gaseous, massEarth, tempK: surfaceTemp, waterFraction,
    hasAtm: !!atmosphere, pressureAtm: atmosphere?.pressureAtm ?? 0,
  });

  const inHZ = distanceAU >= star.habitableInner && distanceAU <= star.habitableOuter;

  const planet: Planet = {
    id: index,
    name: planetName(rng, star.name, index),
    type,
    semiMajorAxisAU: distanceAU,
    orbitalPeriodYears: orbitalPeriod(distanceAU, star.mass),
    eccentricity: rng.range(0, 0.2),
    phase0: rng.range(0, Math.PI * 2),
    inclination: rng.gaussian(0, 0.04),
    massEarth, radiusEarth, densityGcc: dens, gravityG, escapeVelocity: escV,
    rotationHours, axialTiltDeg: Math.abs(rng.gaussian(23, 18)),
    tempSurfaceK: surfaceTemp, eqTempBase: eqTemp, albedo, hasMagnetosphere: hasMag, waterFraction,
    atmosphere,
    moons: generateMoons(rng, massEarth, gaseous),
    minerals: Math.round(rng.range(10, 100) * (dens / 5.5)),
    energyPotential: Math.round(rng.range(10, 100)),
    habitability: 0,
    life: 'nenhuma',
    lifeStartedYear: -1,
    biosphereComplexity: 0,
    civilization: null,
    colonizedByOrigin: -1,
    notableFacts: [],
  };
  planet.habitability = habitabilityScore(planet, inHZ);
  planet.notableFacts = describeFacts(planet, inHZ, star);
  return planet;
}

function describeFacts(p: Planet, inHZ: boolean, star: Star): string[] {
  const f: string[] = [];
  if (inHZ) f.push('Dentro da zona habitável da estrela');
  if (p.gravityG > 2) f.push(`Gravidade esmagadora (${p.gravityG.toFixed(1)}g)`);
  if (p.gravityG < 0.4) f.push(`Gravidade muito baixa (${p.gravityG.toFixed(2)}g)`);
  if (p.atmosphere && p.atmosphere.pressureAtm > 20) f.push('Atmosfera densa e esmagadora');
  if (!p.atmosphere) f.push('Sem atmosfera — exposto ao vácuo');
  if (p.waterFraction > 0.6) f.push('Vastos oceanos de água líquida');
  if (p.tempSurfaceK > 700) f.push('Superfície escaldante');
  if (p.tempSurfaceK < 180) f.push('Mundo congelado');
  if (p.hasMagnetosphere) f.push('Protegido por magnetosfera');
  if (p.moons.length >= 3) f.push(`${p.moons.length} luas`);
  if (p.minerals > 80) f.push('Riquíssimo em minerais');
  return f;
}

/** Gera um sistema estelar completo (estrela + planetas distribuídos por Titius-Bode). */
export function generateSystem(seed: number): SystemSnapshot {
  const rng = new RNG(seed);
  const star = generateStar(rng);
  const count = rng.int(3, 9);

  // distâncias: progressão geométrica (Titius-Bode-like) com ruído, escalada pela luminosidade
  const planets: Planet[] = [];
  const usedNames = new Set<string>();
  let dist = rng.range(0.2, 0.5) * Math.sqrt(star.luminosity);
  for (let i = 0; i < count; i++) {
    const p = generatePlanet(rng, star, i, dist);
    // garante nomes únicos no sistema (nomes próprios podem colidir)
    if (usedNames.has(p.name)) p.name = `${star.name} ${['I','II','III','IV','V','VI','VII','VIII','IX'][i] ?? i + 1}`;
    usedNames.add(p.name);
    planets.push(p);
    dist *= rng.range(1.4, 2.1);
  }

  return {
    seed,
    star,
    planets,
    events: [],
    stats: {
      year: 0, yearsPerSecond: 0, planetCount: count,
      habitablePlanets: planets.filter((p) => p.habitability > 0.4).length,
      planetsWithLife: 0, intelligentSpecies: 0, civilizations: 0,
      highestEra: null, highestKardashev: 0, colonizedWorlds: 0, extinctions: 0,
      starPhase: 'Sequência Principal',
    },
  };
}
