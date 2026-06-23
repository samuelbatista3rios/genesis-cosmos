/**
 * Física planetária (aproximações realistas, em unidades terrestres/solares).
 * Não é precisão de pesquisa — é "plausível o bastante" para um simulador.
 */

export const SUN_TEMP_REF = 278; // K — temperatura de equilíbrio de referência a 1 UA

/** Luminosidade da estrela (sois) pela massa (relação massa-luminosidade da sequência principal). */
export function luminosityFromMass(mass: number): number {
  if (mass < 0.43) return 0.23 * Math.pow(mass, 2.3);
  if (mass < 2) return Math.pow(mass, 4);
  if (mass < 55) return 1.4 * Math.pow(mass, 3.5);
  return 32000 * mass;
}

/** Tempo na sequência principal (Gy). Sol ~10 Gy. Estrelas massivas vivem pouco. */
export function lifespanGy(mass: number, luminosity: number): number {
  return 10 * (mass / luminosity);
}

/** Zona habitável (UA) — onde água líquida é possível na superfície (fluxo estelar). */
export function habitableZone(luminosity: number): { inner: number; outer: number } {
  return {
    inner: Math.sqrt(luminosity / 1.1),
    outer: Math.sqrt(luminosity / 0.53),
  };
}

/** Linha de gelo (UA): além dela, voláteis congelam → gigantes gasosos/gelo. */
export function frostLine(luminosity: number): number {
  return 4.85 * Math.sqrt(luminosity);
}

/** Raio (raios terrestres) a partir da massa, por relações massa-raio distintas. */
export function radiusFromMass(massEarth: number, gaseous: boolean): number {
  if (gaseous) {
    // gigantes: raio quase constante numa larga faixa de massa
    if (massEarth < 50) return Math.pow(massEarth / 5.5, 0.5) * 3.5;
    return Math.min(15, 11 * Math.pow(massEarth / 318, 0.1));
  }
  // rochosos: R ∝ M^0.27
  return Math.pow(massEarth, 0.27);
}

/** Gravidade superficial (g terrestres) = M / R². */
export function surfaceGravity(massEarth: number, radiusEarth: number): number {
  return massEarth / (radiusEarth * radiusEarth);
}

/** Velocidade de escape (km/s). Terra ≈ 11.2. */
export function escapeVelocity(massEarth: number, radiusEarth: number): number {
  return 11.186 * Math.sqrt(massEarth / radiusEarth);
}

/** Densidade média (g/cm³) a partir de massa e raio (Terra ≈ 5.51). */
export function density(massEarth: number, radiusEarth: number): number {
  return 5.513 * (massEarth / Math.pow(radiusEarth, 3));
}

/** Temperatura de equilíbrio (K), sem estufa: T = 278 * (L)^0.25 / sqrt(d) * (1-A)^0.25. */
export function equilibriumTemp(luminosity: number, distanceAU: number, albedo: number): number {
  return SUN_TEMP_REF * Math.pow(luminosity, 0.25) / Math.sqrt(distanceAU) * Math.pow(1 - albedo, 0.25);
}

/** Período orbital (anos) pela 3ª lei de Kepler: P = sqrt(a³ / M). */
export function orbitalPeriod(semiMajorAU: number, starMass: number): number {
  return Math.sqrt(Math.pow(semiMajorAU, 3) / starMass);
}

/**
 * Pode reter atmosfera? Compara velocidade de escape com a velocidade térmica
 * das moléculas (regra de Jeans simplificada): planetas pequenos e quentes a perdem.
 */
export function canRetainAtmosphere(escapeKmS: number, tempK: number): number {
  // razão entre v_escape e v_térmica de referência; >~5-6 retém bem
  const vThermal = 0.157 * Math.sqrt(tempK); // km/s aprox p/ moléculas leves-médias
  const ratio = escapeKmS / (vThermal * 6);
  return Math.max(0, Math.min(1, ratio)); // 0..1 capacidade de retenção
}
