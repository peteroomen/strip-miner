import type { PlanetDescriptor } from '@/lib/game/planet';

export const RESURRECT_64 = [
  '#2e222f', '#3e3546', '#625565', '#966c6c', '#ab947a', '#694f62',
  '#7f708a', '#9babb2', '#c7dcd0', '#ffffff', '#6e2727', '#b33831',
  '#ea4f36', '#f57d4a', '#ae2334', '#e83b3b', '#fb6b1d', '#f79617',
  '#f9c22b', '#7a3045', '#9e4539', '#cd683d', '#e6904e', '#fbb954',
  '#4c3e24', '#676633', '#a2a947', '#d5e04b', '#fbff86', '#165a4c',
  '#239063', '#1ebc73', '#91db69', '#cddf6c', '#313638', '#374e4a',
  '#547e64', '#92a984', '#b2ba90', '#0b5e65', '#0b8a8f', '#0eaf9b',
  '#30e1b9', '#8ff8e2', '#323353', '#484a77', '#4d65b4', '#4d9be6',
  '#8fd3ff', '#45293f', '#6b3e75', '#905ea9', '#a884f3', '#eaaded',
  '#753c54', '#a24b6f', '#cf657f', '#ed8099', '#831c5d', '#c32454',
  '#f04f78', '#f68181', '#fca790', '#fdcbb0',
] as const;

export type Ramp = readonly [string, string, string, string, string, string];

export interface PlanetRamps {
  ocean: Ramp;
  land: Ramp;
}

const OCEAN_RAMPS: readonly Ramp[] = [
  ['#8fd3ff', '#4d9be6', '#4d65b4', '#484a77', '#323353', '#2e222f'],
  ['#8ff8e2', '#30e1b9', '#0eaf9b', '#0b8a8f', '#0b5e65', '#323353'],
];

const LAND_RAMPS: readonly Ramp[] = [
  ['#cddf6c', '#91db69', '#1ebc73', '#239063', '#165a4c', '#0b5e65'],
  ['#b2ba90', '#92a984', '#547e64', '#374e4a', '#313638', '#2e222f'],
  ['#fbb954', '#e6904e', '#cd683d', '#9e4539', '#7a3045', '#45293f'],
];

/** Dead / scorched-grey ramp. Every step is a Resurrect 64 colour. */
export const HUSK_RAMP: Ramp = ['#9babb2', '#7f708a', '#625565', '#3e3546', '#313638', '#2e222f'];

const hexToRgb = (hex: string): [number, number, number] => {
  const s = hex.replace('#', '');
  return [
    Number.parseInt(s.slice(0, 2), 16),
    Number.parseInt(s.slice(2, 4), 16),
    Number.parseInt(s.slice(4, 6), 16),
  ];
};

export function snapToPalette(rgb: readonly [number, number, number]): string {
  let best: string = RESURRECT_64[0];
  let bestDist = Infinity;
  for (const hex of RESURRECT_64) {
    const [r, g, b] = hexToRgb(hex);
    const d = (r - rgb[0]) ** 2 + (g - rgb[1]) ** 2 + (b - rgb[2]) ** 2;
    if (d < bestDist) {
      bestDist = d;
      best = hex;
    }
  }
  return best;
}

const hash01 = (seed: number): number => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export function planetRamps(seed: number): PlanetRamps {
  const ocean = OCEAN_RAMPS[Math.floor(hash01(seed) * OCEAN_RAMPS.length) % OCEAN_RAMPS.length];
  const land = LAND_RAMPS[Math.floor(hash01(seed + 1) * LAND_RAMPS.length) % LAND_RAMPS.length];
  return { ocean: ocean as Ramp, land: land as Ramp };
}

export function rampToFloats(ramp: Ramp): number[] {
  return ramp.flatMap((hex) => hexToRgb(hex).map((c) => c / 255));
}

export function surfaceRampFor(descriptor: PlanetDescriptor): Ramp {
  switch (descriptor.type) {
    case 'terran':
    default:
      return planetRamps(descriptor.seed).land;
  }
}
