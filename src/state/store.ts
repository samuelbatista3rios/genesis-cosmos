import { create } from 'zustand';
import { Cosmos } from '../sim/simulation';
import type { Star, Planet, SystemStats, CosmicEvent } from '../sim/types';

export interface SpeedPreset { label: string; yps: number; }
export const SPEEDS: SpeedPreset[] = [
  { label: 'Lento', yps: 10_000 },
  { label: 'Médio', yps: 1_000_000 },
  { label: 'Rápido', yps: 50_000_000 },
  { label: 'Turbo', yps: 1_000_000_000 },
];

interface CosmosState {
  cosmos: Cosmos | null;
  seed: number;
  star: Star | null;
  planets: Planet[];
  stats: SystemStats | null;
  events: CosmicEvent[];
  selectedId: number | null;
  speedIdx: number;
  paused: boolean;
  /** incrementa a cada atualização da UI (força re-render dos painéis) */
  version: number;

  boot: (seed?: number) => void;
  reseed: (seed?: number) => void;
  setSpeed: (idx: number) => void;
  togglePause: () => void;
  select: (id: number | null) => void;
  getPlanet: (id: number) => Planet | undefined;
}

let loopHandle: ReturnType<typeof setInterval> | null = null;
let lastUiPush = 0;

export const useCosmos = create<CosmosState>((set, get) => ({
  cosmos: null,
  seed: 1337,
  star: null,
  planets: [],
  stats: null,
  events: [],
  selectedId: null,
  speedIdx: 1,
  paused: false,
  version: 0,

  boot: (seed = 1337) => {
    const cosmos = new Cosmos(seed);
    set({
      cosmos, seed,
      star: cosmos.snap.star,
      planets: cosmos.snap.planets,
      stats: { ...cosmos.snap.stats },
      events: [],
      selectedId: null,
      version: get().version + 1,
    });

    if (loopHandle) clearInterval(loopHandle);
    let last = performance.now();
    loopHandle = setInterval(() => {
      const st = get();
      if (st.paused || !st.cosmos) { last = performance.now(); return; }
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const yps = SPEEDS[st.speedIdx].yps;
      st.cosmos.advance(yps * dt);

      // empurra atualização para a UI ~6x/s (não a cada frame)
      if (now - lastUiPush >= 160) {
        lastUiPush = now;
        set({
          stats: { ...st.cosmos.snap.stats, yearsPerSecond: yps },
          events: st.cosmos.recentEvents(40),
          star: st.cosmos.snap.star,
          version: get().version + 1,
        });
      }
    }, 50);
  },

  reseed: (seed) => {
    const s = seed ?? Math.floor(Math.random() * 1e9);
    get().boot(s);
  },

  setSpeed: (idx) => set({ speedIdx: idx, paused: false }),
  togglePause: () => set((s) => ({ paused: !s.paused })),
  select: (id) => set({ selectedId: id }),
  getPlanet: (id) => get().cosmos?.snap.planets.find((p) => p.id === id),
}));



/*
// Acesso ao store no console em desenvolvimento (depuração).
if (import.meta.env.DEV) {
  (window as unknown as { __cosmos: typeof useCosmos }).__cosmos = useCosmos;
}
*/