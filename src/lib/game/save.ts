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
    const data = JSON.parse(raw) as SaveState;
    if (data.version !== SAVE_VERSION) return null;
    return data;
  } catch {
    return null;
  }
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
