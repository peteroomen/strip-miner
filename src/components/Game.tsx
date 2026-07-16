'use client';

import { useCallback, useEffect, useRef } from 'react';

import { useGameStore } from '@/lib/game/store';
import { startLoop } from '@/lib/game/loop';
import { PixelPlanet, type PlanetHandle } from './PixelPlanet';
import { FloatingNumbers } from './ui/FloatingNumbers';
import { OrientationGate } from './ui/OrientationGate';
import { ResourceBar } from './ui/ResourceBar';
import { UpgradePanel } from './ui/UpgradePanel';
import { WarpButton } from './ui/WarpButton';

const PLANET_SIZE = 300;

export function Game() {
  const planetRef = useRef<PlanetHandle>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const tap = useGameStore((s) => s.tap);
  const init = useGameStore((s) => s.init);
  const planet = useGameStore((s) => s.planet);
  const isWarping = useGameStore((s) => s.isWarping);

  // Load save + apply offline progress
  useEffect(() => {
    init();
  }, [init]);

  // Start drone sim loop + auto-save + beforeunload save
  useEffect(() => {
    return startLoop();
  }, []);

  const handleTap = useCallback(
    (x: number, y: number) => {
      const rect = panelRef.current?.getBoundingClientRect();
      const gain = tap(x - (rect?.left ?? 0), y - (rect?.top ?? 0));
      if (gain > 0) {
        planetRef.current?.flash();
        planetRef.current?.shake();
      }
    },
    [tap],
  );

  return (
    <OrientationGate>
      <div className="relative h-full flex overflow-hidden bg-[#0a0a12]">
        {/* Warp transition overlay */}
        {isWarping && (
          <div
            className="absolute inset-0 z-50 pointer-events-none"
            style={{
              background: '#0a0a12',
              animation: 'warp-flash 1s ease-in-out forwards',
            }}
            onAnimationEnd={() => useGameStore.setState({ isWarping: false })}
          />
        )}

        {/* Left panel: planet */}
        <div ref={panelRef} className="flex-1 flex items-center justify-center relative">
          <PixelPlanet
            key={planet.seed}
            ref={planetRef}
            descriptor={{ seed: planet.seed, type: planet.type }}
            displaySize={PLANET_SIZE}
            onTap={handleTap}
          />
          <FloatingNumbers />
        </div>

        {/* Right panel: HUD */}
        <div className="w-64 flex flex-col gap-4 p-5 border-l" style={{ borderColor: '#1a1a2e' }}>
          {/* Title */}
          <div>
            <h1 className="font-mono text-xs uppercase tracking-[0.25em] text-[#484a77]">
              Strip-Miner
            </h1>
            <p className="font-mono text-[10px] text-[#323353] mt-0.5">
              Seed #{planet.seed.toString(16).padStart(5, '0')}
            </p>
          </div>

          <ResourceBar />
          <UpgradePanel />

          {/* Spacer pushes warp button to the bottom */}
          <div className="flex-1" />
          <WarpButton />
        </div>
      </div>
    </OrientationGate>
  );
}
