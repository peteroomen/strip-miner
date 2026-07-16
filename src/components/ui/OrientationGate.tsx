'use client';

import { useEffect, useState } from 'react';

export function OrientationGate({ children }: { children: React.ReactNode }) {
  const [isPortrait, setIsPortrait] = useState(false);

  useEffect(() => {
    const check = () =>
      setIsPortrait(
        window.innerWidth < window.innerHeight && window.matchMedia('(pointer: coarse)').matches,
      );
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
  }, []);

  if (isPortrait) {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-[#0a0a12] text-center p-8 gap-6">
        <div className="text-6xl">↻</div>
        <p className="text-[#9babb2] font-mono text-lg tracking-widest uppercase">
          Rotate your device
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
