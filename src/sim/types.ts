/** Tipos compartilhados da simulação Genesis Cosmos. */

export type StarClass = 'O' | 'B' | 'A' | 'F' | 'G' | 'K' | 'M';

export interface Star {
  name: string;
  starClass: StarClass;
  mass: number; // massas solares
  luminosity: number; // luminosidades solares
  tempK: number; // temperatura superficial (K)
  radius: number; // raios solares
  color: string; // cor visível
  ageGy: number; // idade (bilhões de anos)
  lifespanGy: number; // expectativa na sequência principal (Gy)
  habitableInner: number; // borda interna da zona habitável (UA)
  habitableOuter: number; // borda externa (UA)
}

export type PlanetType =
  | 'lava'
  | 'rochoso'
  | 'deserto'
  | 'terrano' // potencialmente habitável
  | 'oceano'
  | 'gelo'
  | 'tundra'
  | 'venusiano' // efeito estufa descontrolado
  | 'gigante_gasoso'
  | 'gigante_gelo'
  | 'anao';

export type LifeStage =
  | 'nenhuma'
  | 'microbiana'
  | 'complexa'
  | 'inteligente'
  | 'civilizacao'
  | 'extinta';

export type TechEra =
  | 'pre_historica'
  | 'agricola'
  | 'industrial'
  | 'atomica'
  | 'informacao'
  | 'espacial'
  | 'interplanetaria'
  | 'interestelar';

export interface Atmosphere {
  pressureAtm: number; // pressão em atmosferas terrestres
  /** composição em frações (somam ~1) */
  composition: Record<string, number>; // ex: { N2: 0.78, O2: 0.21, CO2: 0.0004 }
  greenhouseK: number; // aquecimento adicional pelo efeito estufa (K)
  oxygen: number; // fração de O2 (0..1) — destacada por importar p/ vida complexa
}

export interface Civilization {
  era: TechEra;
  techLevel: number; // 0..100 (progresso contínuo dentro/entre eras)
  population: number; // habitantes
  kardashev: number; // escala de Kardashev (0..3)
  foundedYear: number; // ano simulado em que surgiu a civilização
  colonizedBodies: number[]; // índices de planetas/luas colonizados
  collapses: number; // quantos colapsos já sofreu
}

export interface Moon {
  name: string;
  radius: number; // raios terrestres
  mass: number; // massas terrestres
  distance: number; // raios planetários
}

export interface Planet {
  id: number;
  name: string;
  type: PlanetType;
  // órbita
  semiMajorAxisAU: number; // distância média à estrela (UA)
  orbitalPeriodYears: number;
  eccentricity: number;
  phase0: number; // fase orbital inicial (rad)
  inclination: number; // só visual (rad)
  // físico
  massEarth: number; // massas terrestres
  radiusEarth: number; // raios terrestres
  densityGcc: number; // g/cm³
  gravityG: number; // g terrestres
  escapeVelocity: number; // km/s
  rotationHours: number; // duração do dia (h)
  axialTiltDeg: number;
  // ambiente
  tempSurfaceK: number; // temperatura superficial média (K)
  eqTempBase: number; // temperatura de equilíbrio sem estufa (K) — base p/ recalcular
  albedo: number;
  hasMagnetosphere: boolean;
  waterFraction: number; // 0..1 cobertura de água líquida
  atmosphere: Atmosphere | null;
  moons: Moon[];
  // recursos
  minerals: number; // 0..100
  energyPotential: number; // 0..100 (geotérmico/solar/etc.)
  // habitabilidade e vida
  habitability: number; // 0..1
  life: LifeStage;
  lifeStartedYear: number; // ano em que a vida surgiu (-1 = nunca)
  biosphereComplexity: number; // 0..100 (riqueza ecológica)
  civilization: Civilization | null;
  colonizedByOrigin: number; // id do planeta de origem que colonizou (-1 = nativo/nenhum)
  notableFacts: string[];
}

export interface CosmicEvent {
  year: number;
  text: string;
  kind: 'vida' | 'civilizacao' | 'tecnologia' | 'catastrofe' | 'cosmico' | 'expansao';
  planetId?: number;
}

export interface SystemStats {
  year: number; // ano simulado (desde a formação)
  yearsPerSecond: number;
  planetCount: number;
  habitablePlanets: number;
  planetsWithLife: number;
  intelligentSpecies: number;
  civilizations: number;
  highestEra: TechEra | null;
  highestKardashev: number;
  colonizedWorlds: number;
  extinctions: number;
  starPhase: string; // sequência principal / gigante vermelha / etc.
}

export interface SystemSnapshot {
  seed: number;
  star: Star;
  planets: Planet[];
  events: CosmicEvent[];
  stats: SystemStats;
}
