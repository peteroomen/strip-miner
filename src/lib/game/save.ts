import type { PlanetState } from './planet';
import type { UpgradeId } from './upgrades';
import { getDroneRate } from './upgrades';

export interface PlayerState {
  resources: number;
  upgrades: Record<UpgradeId, number>;
}

export interface SaveState {
  planet: PlanetState;
  player: PlayerState;
  lastSeen: number;
  version: number;
}

const SAVE_KEY = 'strip-miner-v1';
const SAVE_VERSION = 1;
const OFFLINE_CAP_MS = 8 * 60 * 60 * 1000;

export function loadSave(): SaveState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    return sanitizeSave(JSON.parse(raw));
  } catch {
    return null;
  }
}

const clampMin = (n: unknown, min: number): number =>
  Number.isFinite(n) ? Math.max(min, n as number) : min;

const toLevel = (n: unknown): number =>
  Number.isFinite(n) ? Math.max(0, Math.floor(n as number)) : 0;

function sanitizeSave(data: unknown): SaveState | null {
  if (typeof data !== 'object' || data === null) return null;
  const d = data as Record<string, unknown>;
  if (d.version !== SAVE_VERSION) return null;

  const planet = d.planet as Record<string, unknown> | undefined;
  const player = d.player as Record<string, unknown> | undefined;
  if (typeof planet !== 'object' || planet === null) return null;
  if (typeof player !== 'object' || player === null) return null;

  const massTotal = clampMin(planet.massTotal, 0);
  const massRemaining = Math.min(clampMin(planet.massRemaining, 0), massTotal);

  const upgrades = (player.upgrades ?? {}) as Record<string, unknown>;

  return {
    planet: {
      seed: clampMin(planet.seed, 0),
      type: 'terran',
      resource: 'metals',
      richness: clampMin(planet.richness, 0),
      massTotal,
      massRemaining,
    },
    player: {
      resources: clampMin(player.resources, 0),
      upgrades: {
        drillPower: toLevel(upgrades.drillPower),
        drone: toLevel(upgrades.drone),
      },
    },
    lastSeen: Math.min(clampMin(d.lastSeen, 0), Date.now()),
    version: SAVE_VERSION,
  };
}

export function writeSave(planet: PlanetState, player: PlayerState): void {
  if (typeof window === 'undefined') return;
  try {
    const state: SaveState = {
      planet,
      player,
      lastSeen: Date.now(),
      version: SAVE_VERSION,
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
  } catch {}
}

/** Apply offline drone gains (capped at 8h) and return the patched state. */
export function applyOfflineProgress(save: SaveState): Pick<SaveState, 'planet' | 'player'> {
  const { planet, player, lastSeen } = save;
  const offlineMs = Math.min(Date.now() - lastSeen, OFFLINE_CAP_MS);
  if (offlineMs <= 0 || planet.massRemaining <= 0) return { planet, player };

  const droneRate = getDroneRate(player.upgrades.drone);
  if (droneRate <= 0) return { planet, player };

  const offlineMined = droneRate * (offlineMs / 1000);
  const actualMined = Math.min(offlineMined, planet.massRemaining);

  return {
    planet: { ...planet, massRemaining: Math.max(0, planet.massRemaining - actualMined) },
    player: { ...player, resources: player.resources + actualMined },
  };
}
