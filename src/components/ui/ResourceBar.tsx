'use client';

import { useGameStore } from '@/lib/game/store';
import { fmt } from '@/lib/game/numbers';

export function ResourceBar() {
  const massRemaining = useGameStore((s) => s.planet.massRemaining);
  const massTotal = useGameStore((s) => s.planet.massTotal);
  const resources = useGameStore((s) => s.player.resources);
  const pct = massTotal > 0 ? (massRemaining / massTotal) * 100 : 0;

  return (
    <div className="space-y-3">
      <div>
        <div className="flex justify-between text-xs font-mono text-[#7f708a] mb-1 uppercase tracking-wider">
          <span>Planet Mass</span>
          <span>
            {fmt(massRemaining)} / {fmt(massTotal)}
          </span>
        </div>
        <div className="h-2 bg-[#1a1a2e] rounded-full overflow-hidden border border-[#323353]">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${pct}%`,
              background: `hsl(${210 + (1 - pct / 100) * 30}, 60%, ${40 + pct * 0.2}%)`,
            }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-xs font-mono text-[#7f708a] uppercase tracking-wider">Metals</span>
        <span className="text-[#f9c22b] font-mono font-bold text-lg">{fmt(resources)}</span>
      </div>
    </div>
  );
}
