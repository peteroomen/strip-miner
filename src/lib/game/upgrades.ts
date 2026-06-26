export type UpgradeId = 'drillPower' | 'drone';

interface UpgradeDef {
  name: string;
  icon: string;
  baseCost: number;
  describe: (level: number) => string;
}

export const UPGRADE_DEFS: Record<UpgradeId, UpgradeDef> = {
  drillPower: {
    name: 'Drill Power',
    icon: '⛏',
    baseCost: 10,
    describe: (level) => `${getTapPower(level)}/tap → ${getTapPower(level + 1)}/tap`,
  },
  drone: {
    name: 'Drone',
    icon: '🤖',
    baseCost: 25,
    describe: (level) =>
      level === 0 ? 'Deploy first drone (1/s)' : `${level} → ${level + 1} drones`,
  },
};

export const UPGRADE_IDS: UpgradeId[] = ['drillPower', 'drone'];

/** Cost for next level of an upgrade. base * 1.15^currentLevel */
export function upgradeCost(id: UpgradeId, currentLevel: number): number {
  return Math.ceil(UPGRADE_DEFS[id].baseCost * Math.pow(1.15, currentLevel));
}

/** Mass mined per tap at a given drillPower level (multiplicative: base * 1.5^level). */
export function getTapPower(level: number): number {
  return Math.round(5 * Math.pow(1.5, level) * 10) / 10;
}

/** Passive drone mining rate in mass/second. */
export function getDroneRate(droneLevel: number): number {
  return droneLevel; // 1 mass/s per drone
}
