'use client';

import { useGameStore } from '@/lib/game/store';

export function WarpButton() {
  const massRemaining = useGameStore((s) => s.planet.massRemaining);
  const isWarping = useGameStore((s) => s.isWarping);
  const warp = useGameStore((s) => s.warp);

  if (massRemaining > 0) return null;

  return (
    <button
      onClick={warp}
      disabled={isWarping}
      className="w-full py-3 font-mono font-bold text-sm uppercase tracking-widest rounded border transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      style={{
        color: '#8fd3ff',
        borderColor: '#4d9be6',
        background: 'rgba(77, 155, 230, 0.08)',
        animation: isWarping ? 'none' : 'pulse-glow 1.5s ease-in-out infinite',
      }}
    >
      {isWarping ? 'Warping…' : '⚡ Warp'}
    </button>
  );
}
