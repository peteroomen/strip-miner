'use client';

import dynamic from 'next/dynamic';

// PixiJS is browser-only — skip SSR
const Game = dynamic(() => import('@/components/Game').then((m) => m.Game), {
  ssr: false,
  loading: () => (
    <div className="h-full flex items-center justify-center bg-[#0a0a12]">
      <p className="font-mono text-xs text-[#323353] tracking-widest uppercase">Loading…</p>
    </div>
  ),
});

export default function Page() {
  return (
    <main className="h-full">
      <Game />
    </main>
  );
}
