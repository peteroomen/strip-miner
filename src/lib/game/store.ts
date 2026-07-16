import { create } from 'zustand';

import { generatePlanet, type PlanetState } from './planet';
import { applyOfflineProgress, loadSave, type PlayerState } from './save';
import { getDroneRate, getTapPower, upgradeCost, type UpgradeId } from './upgrades';

export interface FloatingEntry {
  id: number;
  value: number;
  x: number;
  y: number;
}

interface GameStore {
  planet: PlanetState;
  player: PlayerState;
  floatingNumbers: FloatingEntry[];
  isWarping: boolean;

  tap: (x: number, y: number) => number;
  buyUpgrade: (id: UpgradeId) => void;
  warp: () => void;
  removeFloatingNumber: (id: number) => void;
  init: () => void;
  tickDrones: (dt: number) => void;
}

let nextFloatId = 0;
let storeInitialized = false;

const defaultPlayer = (): PlayerState => ({
  resources: 0,
  upgrades: { drillPower: 0, drone: 0 },
});

export const useGameStore = create<GameStore>((set, get) => ({
  planet: generatePlanet((Math.random() * 1_000_000) | 0),
  player: defaultPlayer(),
  floatingNumbers: [],
  isWarping: false,

  tap: (x, y) => {
    const { planet, player } = get();
    if (planet.massRemaining <= 0) return 0;

    const power = getTapPower(player.upgrades.drillPower) * planet.richness;
    const gained = Math.min(power, planet.massRemaining);
    const floatId = ++nextFloatId;

    set((s) => ({
      planet: { ...s.planet, massRemaining: Math.max(0, s.planet.massRemaining - gained) },
      player: { ...s.player, resources: s.player.resources + gained },
      floatingNumbers: [...s.floatingNumbers, { id: floatId, value: gained, x, y }],
    }));

    return gained;
  },

  buyUpgrade: (id) => {
    const { player } = get();
    const level = player.upgrades[id];
    const cost = upgradeCost(id, level);
    if (player.resources < cost) return;
    set((s) => ({
      player: {
        ...s.player,
        resources: s.player.resources - cost,
        upgrades: { ...s.player.upgrades, [id]: level + 1 },
      },
    }));
  },

  warp: () => {
    const { planet, isWarping } = get();
    if (planet.massRemaining > 0 || isWarping) return;
    set({ isWarping: true });

    setTimeout(() => {
      const newSeed = (Math.random() * 1_000_000) | 0;
      set({ planet: generatePlanet(newSeed) });
    }, 500);

    setTimeout(() => {
      set({ isWarping: false });
    }, 1200);
  },

  removeFloatingNumber: (id) => {
    set((s) => ({ floatingNumbers: s.floatingNumbers.filter((n) => n.id !== id) }));
  },

  init: () => {
    if (storeInitialized) return;
    storeInitialized = true;

    const save = loadSave();
    if (save) {
      const { planet, player } = applyOfflineProgress(save);
      set({ planet, player });
    }
  },

  tickDrones: (dt) => {
    const { planet, player } = get();
    if (planet.massRemaining <= 0) return;

    const droneRate = getDroneRate(player.upgrades.drone);
    if (droneRate === 0) return;

    const mined = droneRate * dt;
    const gained = Math.min(mined, planet.massRemaining);

    set((s) => ({
      planet: { ...s.planet, massRemaining: Math.max(0, s.planet.massRemaining - gained) },
      player: { ...s.player, resources: s.player.resources + gained },
    }));
  },
}));
