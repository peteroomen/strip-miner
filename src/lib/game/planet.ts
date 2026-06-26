export type PlanetType = 'terran';
export type ResourceType = 'metals';

export interface PlanetDescriptor {
  seed: number;
  type: PlanetType;
}

export interface PlanetState extends PlanetDescriptor {
  resource: ResourceType;
  richness: number;
  massTotal: number;
  massRemaining: number;
}

const fract = (x: number) => x - Math.floor(x);
const hash01 = (seed: number) => fract(Math.abs(Math.sin(seed * 127.1 + 311.7)) * 43758.5453);

export function generatePlanet(seed: number): PlanetState {
  const richness = 0.8 + hash01(seed) * 0.7; // [0.8, 1.5]
  const massTotal = Math.round(1000 * richness);
  return {
    seed,
    type: 'terran',
    resource: 'metals',
    richness,
    massTotal,
    massRemaining: massTotal,
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeIn = (t: number) => t * t;
const easeOut = (t: number) => 1 - (1 - t) * (1 - t);

export interface DepletionUniforms {
  seaLevel: number;
  huskBlend: number;
}

/**
 * Maps a 0→1 depletion ratio to shader uniforms.
 * seaLevel drops (oceans drain to lowest basins), huskBlend rises (palette scorches).
 * Lives here as a pure function so it's trivially testable and tunable.
 */
export function depletionToUniforms(d: number): DepletionUniforms {
  const t = Math.max(0, Math.min(1, d));
  // Sea level drops from 0.48 (normal terran) to 0.10 (just the deepest basins)
  const seaLevel = lerp(0.48, 0.10, easeIn(t));
  // Husk palette starts blending in at 20% depletion, fully scorched at 100%
  const huskBlend = easeOut(Math.max(0, (t - 0.2) / 0.8));
  return { seaLevel, huskBlend };
}
