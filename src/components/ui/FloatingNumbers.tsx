'use client';

import { useGameStore } from '@/lib/game/store';
import { fmt } from '@/lib/game/numbers';

export function FloatingNumbers() {
  const floatingNumbers = useGameStore((s) => s.floatingNumbers);
  const removeFloatingNumber = useGameStore((s) => s.removeFloatingNumber);

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden">
      {floatingNumbers.map(({ id, value, x, y }) => (
        <div
          key={id}
          className="absolute font-mono font-bold text-base select-none"
          style={{
            left: x - 20,
            top: y - 20,
            color: '#f9c22b',
            textShadow: '0 0 8px rgba(249,194,43,0.8)',
            animation: 'float-up 1.1s ease-out forwards',
          }}
          onAnimationEnd={() => removeFloatingNumber(id)}
        >
          +{fmt(value)}
        </div>
      ))}
    </div>
  );
}
