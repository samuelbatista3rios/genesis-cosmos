import type { RNG } from './rng';
import type { SystemSnapshot, Planet, CosmicEvent } from './types';
import { habitableZone } from './physics';
import { refreshEnvironment } from './life';

type AddEvent = (e: Omit<CosmicEvent, 'year'>) => void;

function probOverYears(perMy: number, years: number): number {
  return 1 - Math.pow(1 - Math.min(1, perMy), years / 1e6);
}

/** Impacto de asteroide: extinção em massa proporcional à energia. */
function asteroidImpact(p: Planet, year: number, rng: RNG, addEvent: AddEvent): void {
  if (p.life === 'nenhuma' || p.life === 'extinta') return;
  const severity = rng.range(0.2, 1);
  if (severity > 0.75) {
    addEvent({ kind: 'catastrofe', planetId: p.id, text: `☄️ Impacto cataclísmico em ${p.name} causa extinção em massa` });
    if (p.civilization) p.civilization = null;
    p.biosphereComplexity *= 0.3;
    p.life = severity > 0.92 ? 'microbiana' : p.biosphereComplexity > 30 ? 'complexa' : 'microbiana';
  } else if (severity > 0.45) {
    addEvent({ kind: 'catastrofe', planetId: p.id, text: `☄️ Asteroide atinge ${p.name} — biosfera abalada` });
    p.biosphereComplexity *= 0.7;
    if (p.civilization) p.civilization.population = Math.round(p.civilization.population * 0.7);
  }
}

/**
 * Evolução estelar: ao esgotar o combustível, a estrela vira GIGANTE VERMELHA —
 * a luminosidade dispara, a zona habitável migra para fora: planetas internos
 * são calcinados e mundos externos congelados podem degelar e, quem sabe,
 * ganhar uma janela de habitabilidade.
 */
export function advanceStar(snap: SystemSnapshot, years: number, addEvent: AddEvent): void {
  const star = snap.star;
  star.ageGy += years / 1e9;

  if (snap.stats.starPhase === 'Sequência Principal' && star.ageGy >= star.lifespanGy) {
    snap.stats.starPhase = 'Gigante Vermelha';
    star.luminosity *= 1000;
    star.radius *= 100;
    star.color = '#ff6b3d';
    star.tempK = 3200;
    const hz = habitableZone(star.luminosity);
    star.habitableInner = hz.inner;
    star.habitableOuter = hz.outer;
    addEvent({ kind: 'cosmico', text: `🔴 ${star.name} tornou-se uma Gigante Vermelha — o sistema é transformado` });
    // recalcula ambiente de todos os planetas sob a nova estrela
    for (const p of snap.planets) recomputeUnderNewStar(p, star);
  }

  if (snap.stats.starPhase === 'Gigante Vermelha' && star.ageGy >= star.lifespanGy * 1.12) {
    snap.stats.starPhase = 'Anã Branca';
    star.luminosity *= 0.0005;
    star.radius *= 0.01;
    star.color = '#cfe0ff';
    star.tempK = 12000;
    const hz = habitableZone(star.luminosity);
    star.habitableInner = hz.inner;
    star.habitableOuter = hz.outer;
    addEvent({ kind: 'cosmico', text: `⚪ ${star.name} colapsou em Anã Branca — resta um sistema gélido e escuro` });
    for (const p of snap.planets) recomputeUnderNewStar(p, star);
  }
}

function recomputeUnderNewStar(p: Planet, star: { luminosity: number; habitableInner: number; habitableOuter: number }): void {
  // nova temperatura de equilíbrio sob a luminosidade atual da estrela
  const SUN_TEMP_REF = 278;
  p.eqTempBase = SUN_TEMP_REF * Math.pow(star.luminosity, 0.25) / Math.sqrt(p.semiMajorAxisAU) * Math.pow(1 - p.albedo, 0.25);
  const inHZ = p.semiMajorAxisAU >= star.habitableInner && p.semiMajorAxisAU <= star.habitableOuter;
  refreshEnvironment(p, inHZ);
  // mundos calcinados perdem a vida
  if (p.tempSurfaceK > 600 && p.life !== 'nenhuma' && p.life !== 'extinta') {
    p.life = 'extinta';
    p.civilization = null;
  }
}

/** Eventos cósmicos por intervalo de tempo. */
export function advanceEvents(snap: SystemSnapshot, years: number, year: number, rng: RNG, addEvent: AddEvent): void {
  advanceStar(snap, years, addEvent);

  for (const p of snap.planets) {
    // impactos: mais frequentes onde há mais detritos (sistemas jovens)
    if (rng.next() < probOverYears(0.0008, years)) asteroidImpact(p, year, rng, addEvent);
  }

  // supernova/raios gama de vizinhança (raríssimo) — esteriliza mundos expostos
  if (rng.next() < probOverYears(0.00002, years)) {
    addEvent({ kind: 'cosmico', text: `💫 Uma supernova próxima banha o sistema em radiação` });
    for (const p of snap.planets) {
      if (!p.hasMagnetosphere && p.life !== 'nenhuma' && p.life !== 'extinta' && rng.chance(0.6)) {
        p.biosphereComplexity *= 0.4;
        if (p.civilization) p.civilization.population = Math.round(p.civilization.population * 0.5);
      }
    }
  }
}
