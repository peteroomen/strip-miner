import { writeSave } from './save';
import { useGameStore } from './store';

const SIM_STEP_MS = 100;
const SAVE_INTERVAL_MS = 10_000;

export function startLoop(): () => void {
  let simAccum = 0;
  let lastSimTime = Date.now();
  let saveTimer = 0;

  const intervalId = setInterval(() => {
    const now = Date.now();
    const elapsed = now - lastSimTime;
    lastSimTime = now;
    simAccum += elapsed;
    saveTimer += elapsed;

    while (simAccum >= SIM_STEP_MS) {
      simAccum -= SIM_STEP_MS;
      useGameStore.getState().tickDrones(SIM_STEP_MS / 1000);
    }

    if (saveTimer >= SAVE_INTERVAL_MS) {
      saveTimer = 0;
      const { planet, player } = useGameStore.getState();
      writeSave(planet, player);
    }
  }, 50);

  const saveNow = () => {
    const { planet, player } = useGameStore.getState();
    writeSave(planet, player);
  };

  const handleVisibilityChange = () => {
    if (document.visibilityState === 'hidden') saveNow();
  };

  window.addEventListener('beforeunload', saveNow);
  window.addEventListener('pagehide', saveNow);
  document.addEventListener('visibilitychange', handleVisibilityChange);

  return () => {
    clearInterval(intervalId);
    window.removeEventListener('beforeunload', saveNow);
    window.removeEventListener('pagehide', saveNow);
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}
