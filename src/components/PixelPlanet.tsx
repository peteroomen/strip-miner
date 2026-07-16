'use client';

import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { Application, Sprite } from 'pixi.js';

import type { PlanetDescriptor } from '@/lib/game/planet';
import { depletionToUniforms } from '@/lib/game/planet';
import { useGameStore } from '@/lib/game/store';
import { createAnimatedPlanet, type AnimatedPlanet } from '@/lib/renderer/planet-renderer';

export interface PlanetHandle {
  flash: () => void;
  shake: () => void;
}

interface Props {
  descriptor: PlanetDescriptor;
  displaySize: number;
  onTap: (x: number, y: number) => void;
}

const INTERNAL_SIZE = 128;
const INTERNAL_PIXELS = 84;

export const PixelPlanet = forwardRef<PlanetHandle, Props>(function PixelPlanet(
  { descriptor, displaySize, onTap },
  ref,
) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFlashing, setIsFlashing] = useState(false);
  const [isShaking, setIsShaking] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);
  const flashTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useImperativeHandle(ref, () => ({
    flash: () => {
      if (flashTimerRef.current) clearTimeout(flashTimerRef.current);
      setIsFlashing(true);
      flashTimerRef.current = setTimeout(() => setIsFlashing(false), 220);
    },
    shake: () => {
      if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
      setIsShaking(false);
      requestAnimationFrame(() => {
        setIsShaking(true);
        shakeTimerRef.current = setTimeout(() => setIsShaking(false), 320);
      });
    },
  }));

  useEffect(() => {
    let destroyed = false;
    let app: Application | null = null;
    let planet: AnimatedPlanet | null = null;
    let rafId = 0;
    // Capture the container element so the cleanup closure holds the same ref
    const container = containerRef.current;

    if (!document.createElement('canvas').getContext('webgl2')) {
      setWebglFailed(true);
      return;
    }

    (async () => {
      try {
        const newApp = new Application();
        await newApp.init({
          width: displaySize,
          height: displaySize,
          backgroundAlpha: 0,
          antialias: false,
          resolution: 1,
        });

        if (destroyed) {
          newApp.destroy(true);
          return;
        }

        app = newApp;
        const canvas = app.canvas as HTMLCanvasElement;
        canvas.style.imageRendering = 'pixelated';
        canvas.style.display = 'block';
        canvas.style.width = `${displaySize}px`;
        canvas.style.height = `${displaySize}px`;

        container?.appendChild(canvas);

        planet = createAnimatedPlanet(app, descriptor, INTERNAL_SIZE, INTERNAL_PIXELS);
        const sprite = new Sprite(planet.texture);
        sprite.width = displaySize;
        sprite.height = displaySize;
        app.stage.addChild(sprite);

        let prev = performance.now();
        const tick = (now: number) => {
          if (destroyed) return;
          const dt = Math.min((now - prev) / 1000, 0.05);
          prev = now;

          const { planet: ps } = useGameStore.getState();
          const depletion = ps.massTotal > 0 ? 1 - ps.massRemaining / ps.massTotal : 1;
          const { seaLevel, huskBlend } = depletionToUniforms(depletion);
          planet!.update(dt, seaLevel, huskBlend);

          rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
      } catch {
        if (!destroyed) setWebglFailed(true);
      }
    })();

    return () => {
      destroyed = true;
      cancelAnimationFrame(rafId);
      planet?.destroy();
      app?.destroy(true);
      if (container) {
        while (container.firstChild) container.removeChild(container.firstChild);
      }
    };
  }, [descriptor.seed, displaySize]); // eslint-disable-line react-hooks/exhaustive-deps

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const r = displaySize / 2;
    // Only register taps on the sphere disc
    if ((x - r) ** 2 + (y - r) ** 2 > r * r) return;
    onTap(e.clientX, e.clientY);
    navigator.vibrate?.(50);
  };

  if (webglFailed) {
    return (
      <div
        className="flex items-center justify-center text-center font-mono text-xs p-6"
        style={{ width: displaySize, height: displaySize, color: '#7f708a', background: '#0a0a12' }}
      >
        This game needs WebGL2 — please update your browser or enable hardware acceleration.
      </div>
    );
  }

  return (
    <div
      className="relative select-none touch-none"
      style={{ width: displaySize, height: displaySize }}
    >
      <div
        ref={containerRef}
        className="cursor-pointer"
        style={{
          width: displaySize,
          height: displaySize,
          animation: isShaking ? 'planet-shake 0.32s ease-in-out' : 'none',
        }}
        onPointerDown={handlePointerDown}
      />

      {isFlashing && (
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{
            background: 'radial-gradient(circle, rgba(255,255,255,0.35) 0%, transparent 70%)',
            animation: 'flash-white 0.22s ease-out forwards',
          }}
        />
      )}
    </div>
  );
});
