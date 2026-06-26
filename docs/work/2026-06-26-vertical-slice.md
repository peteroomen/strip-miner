# Strip-Miner — Vertical Slice

**Date:** 2026-06-26
**Branch:** main (initial scaffold)
**Roadmap item:** Vertical Slice — mining depletion loop

## Goal

Ship the complete vertical slice: planet renders + rotates + visibly depletes via shader; tapping and drones mine mass; upgrades scale output; at husk the player warps to a fresh planet. State survives reload.

## Decisions confirmed

1. **Single resource** (`metals`) — four types deferred.
2. **Husk = dead palette on the Land shader** — no cross-fade to asteroid shader (deferred).
3. **Save cadence** — on `beforeunload` + every 10s interval.
4. **Repo name** — `strip-miner` on peteroomen GitHub.

## Approach

### Shader depletion mechanic (heart of the game)

Port the Deep-Fold pixel-planet shader from pixel-horizons with two new uniforms:

| Uniform | pristine | husk | Effect |
|---|---|---|---|
| `uSeaLevel` | 0.48 | 0.10 | Sea level drops → oceans drain to lowest basins |
| `uHuskBlend` | 0.0 | 1.0 | Lerps land + ocean colors toward scorched-grey ramp |

The husk ramp is a constant `['#9babb2','#7f708a','#625565','#3e3546','#313638','#2e222f']` (all Resurrect 64). Mapping lives in a pure function `depletionToUniforms(d)` in `lib/game/planet.ts`.

### Architecture

- **Zustand store** (`lib/game/store.ts`) — all game state. rAF loop reads/writes via `getState()`/`setState()` so no re-renders on every tick.
- **`lib/game/loop.ts`** — `setInterval` at 50ms for drone sim + auto-save. Applies offline gains on mount.
- **`PixelPlanet.tsx`** — owns its own rAF for the shader (60fps rotation + depletion uniforms). Reads store without subscribing.
- **UI components** — subscribe only to the slices they display (mass, resources, upgrades).

### Tap juice (do not skip)

Hit flash (CSS white overlay), planet shake (CSS keyframe), floating `+N` (CSS float-up animation), `navigator.vibrate(50)`.

### Warp transition

Warp button appears when `massRemaining ≤ 0`. Click: `isWarping = true` → CSS `warp-flash` overlay (fade in/out 1s) → at 500ms new seed generated → at 1000ms overlay gone. `key={planet.seed}` on `<PixelPlanet>` forces remount with fresh descriptor.

### Layout (landscape-locked)

```
[flex-row h-full]
  Left (flex-1): planet centered
  Right (w-64): title | resource bar | upgrade panel | warp button
```

Portrait → `<OrientationGate>` shows rotate prompt.

## Steps

- [x] Create directory structure
- [x] Write this plan file
- [ ] Infrastructure: package.json, tsconfig, eslint, prettier, postcss, vitest, husky
- [ ] `lib/renderer/palette.ts` — port from reference (remove pixel-horizons import aliases)
- [ ] `lib/renderer/planet-renderer.ts` — port + add uSeaLevel/uHuskBlend/uHusk uniforms
- [ ] `lib/game/planet.ts` — PlanetDescriptor, generatePlanet(), depletionToUniforms()
- [ ] `lib/game/upgrades.ts` — UpgradeId, defs, upgradeCost(), getTapPower()
- [ ] `lib/game/numbers.ts` — fmt()
- [ ] `lib/game/save.ts` — loadSave(), writeSave(), applyOfflineProgress()
- [ ] `lib/game/store.ts` — Zustand store (tap, buyUpgrade, warp, removeFloatingNumber, init)
- [ ] `lib/game/loop.ts` — drone sim interval + auto-save + offline gains
- [ ] `components/ui/OrientationGate.tsx`
- [ ] `components/ui/ResourceBar.tsx`
- [ ] `components/ui/UpgradePanel.tsx`
- [ ] `components/ui/WarpButton.tsx`
- [ ] `components/ui/FloatingNumbers.tsx`
- [ ] `components/PixelPlanet.tsx` — PixiJS app + shader rAF + tap events + flash/shake
- [ ] `components/Game.tsx` — orchestrator
- [ ] `app/globals.css`, `app/layout.tsx`, `app/page.tsx`
- [ ] `git init`, create GitHub repo, push
- [ ] Link Vercel project

## Acceptance criteria

- [ ] Planet renders, rotates, is tappable with flash/shake/float/haptic
- [ ] Shader visibly transforms across 0→1 arc (blue-green terran → scorched grey husk)
- [ ] Drones auto-mine; offline progress applied on reload (capped 8h)
- [ ] 2 upgrades (drillPower, drone) with scaling costs
- [ ] Warp generates visibly different planet, resets loop
- [ ] Landscape-locked, smooth on phone, state survives reload

## Manual test steps

- [ ] Open localhost:3000 landscape — planet renders and spins
- [ ] Tap planet — flash + shake + floating +N + haptic
- [ ] Resource counter increments; mass bar depletes
- [ ] Buy drillPower upgrade — tap yield increases
- [ ] Buy drone upgrade — mass depletes without tapping
- [ ] Mine to 0 — Warp button appears
- [ ] Click Warp — transition flash, new planet (different look), loop resets
- [ ] Reload — resources/mass/upgrades persisted; offline drone gain applied
- [ ] Rotate to portrait — rotate-device prompt shows

## Out of scope

Galaxy map · multiple planet types · lava/ice/ocean/gas shaders · Supabase · multiple resources · prestige · particles flying to counter

---

## What actually happened

(fill in during/after session)

## Files created / modified

(list here)

## Status

- [ ] In progress
- [ ] Complete
