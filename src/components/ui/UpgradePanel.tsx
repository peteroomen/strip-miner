'use client';

import { useGameStore } from '@/lib/game/store';
import { fmt } from '@/lib/game/numbers';
import { UPGRADE_DEFS, UPGRADE_IDS, upgradeCost, type UpgradeId } from '@/lib/game/upgrades';

export function UpgradePanel() {
  const upgrades = useGameStore((s) => s.player.upgrades);
  const resources = useGameStore((s) => s.player.resources);
  const buyUpgrade = useGameStore((s) => s.buyUpgrade);

  return (
    <div className="space-y-2">
      <p className="text-xs font-mono text-[#7f708a] uppercase tracking-wider mb-3">Upgrades</p>
      {UPGRADE_IDS.map((id: UpgradeId) => {
        const def = UPGRADE_DEFS[id];
        const level = upgrades[id];
        const cost = upgradeCost(id, level);
        const canAfford = resources >= cost;

        return (
          <button
            key={id}
            onClick={() => buyUpgrade(id)}
            disabled={!canAfford}
            className="w-full text-left px-3 py-2 rounded border transition-all"
            style={{
              borderColor: canAfford ? '#547e64' : '#313638',
              background: canAfford ? 'rgba(84,126,100,0.12)' : 'rgba(49,54,56,0.3)',
              opacity: canAfford ? 1 : 0.6,
              cursor: canAfford ? 'pointer' : 'not-allowed',
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base leading-none">{def.icon}</span>
                <div>
                  <div className="text-xs font-mono text-[#c7dcd0] font-bold">
                    {def.name}
                    <span className="text-[#7f708a] font-normal ml-1">Lv{level}</span>
                  </div>
                  <div className="text-xs font-mono text-[#547e64] mt-0.5">
                    {def.describe(level)}
                  </div>
                </div>
              </div>
              <div className="text-right">
                <div
                  className="text-xs font-mono font-bold"
                  style={{ color: canAfford ? '#f9c22b' : '#7f708a' }}
                >
                  {fmt(cost)}
                </div>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
