import { RNG } from './rng';
import { generateSystem } from './starSystem';
import { advanceLife } from './life';
import { tryFoundCivilization, advanceCivilization, ERA_ORDER } from './civilization';
import { advanceEvents } from './events';
import type { SystemSnapshot, CosmicEvent, TechEra } from './types';

/**
 * Cosmos — orquestrador da simulação de um sistema estelar ao longo do tempo
 * profundo. `advance(years)` processa o intervalo em sub-passos adaptativos:
 * passos grandes nas eras geológicas (bilhões de anos de micróbios), passos
 * finos quando há civilizações (para acompanhar o avanço tecnológico).
 */
export class Cosmos {
  snap: SystemSnapshot;
  private rng: RNG;
  year = 0;

  constructor(seed: number) {
    this.snap = generateSystem(seed);
    // seed própria para a dinâmica temporal (separada da geração)
    this.rng = new RNG(seed ^ 0x9e3779b9);
    this.recomputeStats();
  }

  private addEvent = (e: Omit<CosmicEvent, 'year'>) => {
    this.snap.events.push({ year: Math.round(this.year), ...e });
    if (this.snap.events.length > 300) this.snap.events.shift();
  };

  advance(years: number): void {
    if (years <= 0) return;
    const civExists = this.snap.planets.some((p) => p.civilization);
    const minChunk = civExists ? 100 : 2000;
    const maxChunk = civExists ? 1000 : 100_000;
    // limita a ~1500 sub-passos por chamada (custo previsível)
    const iterations = Math.max(1, Math.min(1500, Math.ceil(years / minChunk)));
    const chunk = Math.min(maxChunk, years / iterations);

    let remaining = years;
    while (remaining > 0.0001) {
      const step = Math.min(chunk, remaining);
      this.year += step;
      this.stepChunk(step);
      remaining -= step;
    }
    this.recomputeStats();
  }

  private stepChunk(step: number): void {
    const snap = this.snap;
    advanceEvents(snap, step, this.year, this.rng, this.addEvent);

    for (const p of snap.planets) {
      const inHZ =
        p.semiMajorAxisAU >= snap.star.habitableInner &&
        p.semiMajorAxisAU <= snap.star.habitableOuter;
      advanceLife(p, step, this.year, inHZ, this.rng, this.addEvent);
      tryFoundCivilization(p, this.year, step, this.rng, this.addEvent);
      advanceCivilization(p, snap.planets, step, this.year, this.rng, this.addEvent);
    }
  }

  private recomputeStats(): void {
    const { planets, stats } = this.snap;
    let life = 0, intelligent = 0, civs = 0, colonized = 0, extinct = 0, habitable = 0;
    let highestEraIdx = -1, highestK = 0;
    for (const p of planets) {
      if (p.habitability > 0.4) habitable++;
      if (p.life !== 'nenhuma' && p.life !== 'extinta') life++;
      if (p.life === 'extinta') extinct++;
      if (p.life === 'inteligente' || p.life === 'civilizacao') intelligent++;
      if (p.colonizedByOrigin >= 0) colonized++;
      if (p.civilization) {
        civs++;
        const idx = ERA_ORDER.indexOf(p.civilization.era);
        if (idx > highestEraIdx) highestEraIdx = idx;
        if (p.civilization.kardashev > highestK) highestK = p.civilization.kardashev;
      }
    }
    stats.year = Math.round(this.year);
    stats.habitablePlanets = habitable;
    stats.planetsWithLife = life;
    stats.intelligentSpecies = intelligent;
    stats.civilizations = civs;
    stats.colonizedWorlds = colonized;
    stats.extinctions = extinct;
    stats.highestEra = highestEraIdx >= 0 ? (ERA_ORDER[highestEraIdx] as TechEra) : null;
    stats.highestKardashev = highestK;
  }

  /** Eventos mais recentes (para o feed da UI). */
  recentEvents(n = 40): CosmicEvent[] {
    return this.snap.events.slice(-n).reverse();
  }
}
