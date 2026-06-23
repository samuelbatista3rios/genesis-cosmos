import type { RNG } from './rng';

const STAR_PREFIX = [
  'Kepler', 'Gliese', 'Proxima', 'Trappist', 'Vega', 'Altair', 'Rigel', 'Sirius',
  'Aldebaran', 'Antares', 'Cygnus', 'Lyra', 'Helios', 'Erebus', 'Nyx', 'Eos',
  'Tau', 'Zeta', 'Eta', 'Theta', 'Kronos', 'Hyperion', 'Solara', 'Auralis',
];

const GREEK = ['Alfa', 'Beta', 'Gama', 'Delta', 'Épsilon', 'Zeta', 'Eta', 'Teta'];

export function starName(rng: RNG): string {
  if (rng.chance(0.5)) return `${rng.pick(STAR_PREFIX)}-${rng.int(100, 9999)}`;
  return `${rng.pick(GREEK)} ${rng.pick(STAR_PREFIX)}`;
}

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

export function planetName(rng: RNG, system: string, index: number): string {
  // estilo astronômico: "<estrela> <letra>" (b, c, d…) ou nome próprio ocasional
  const PROPER = [
    'Aurora', 'Gaia', 'Théia', 'Vulcano', 'Poseidon', 'Cibele', 'Atlas', 'Pandora',
    'Tellus', 'Hespera', 'Boreas', 'Caelum', 'Nova Terra', 'Eden', 'Ignis', 'Glacius',
    'Vesper', 'Selene', 'Oceanus', 'Tartarus', 'Elysium', 'Arcadia',
  ];
  if (rng.chance(0.35)) return rng.pick(PROPER);
  return `${system} ${ROMAN[index] ?? index + 1}`;
}

export function moonName(rng: RNG): string {
  const M = ['Luna', 'Phobos', 'Deimos', 'Io', 'Europa', 'Titã', 'Encélado', 'Caronte', 'Tritão', 'Mímir', 'Rhea', 'Ganimedes'];
  return rng.pick(M);
}

const CIV_NAMES = [
  'Vorlani', 'Aethari', 'Khelt', 'Soluvianos', 'Terranos', 'Ny\'ari', 'Zorúnidas',
  'Helíades', 'Cronari', 'Veska', 'Aurorianos', 'Drelth', 'Síntari', 'Ophidanos',
];

export function civName(rng: RNG): string {
  return rng.pick(CIV_NAMES);
}
