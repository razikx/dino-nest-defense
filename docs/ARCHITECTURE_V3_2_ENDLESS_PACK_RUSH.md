# Dino Nest Defense v3.2 — Architecture Blueprint (Endless Pack Rush, Procedural Valley Builder & Boss Boosts)

Concise, implementation-ready addendum to `ARCHITECTURE_V3_PACK_RUSH.md` for `/workspace/code/dino-nest-defense/`. Extends `src/game/packRush/` cleanly with zero new runtime dependencies, full Safari 13+ / `es2019` compatibility, and all 46 existing tests staying green.

---

## 1. Procedural Valley Builder (`src/game/packRush/proceduralValley.ts`)

### Deterministic PRNG & Daily Seed
- **PRNG:** Pure 32-bit `mulberry32(seed)` matching Classic `proceduralMap.ts`.
- **Daily Valley Seed:** `getDailyValleySeed(dateKey = getLocalDateKey())` hashes `'pack-rush-valley:' + dateKey` (local `YYYY-MM-DD`, never UTC) via FNV-1a (`2166136261`) into an unsigned 32-bit int—distinct from Classic Daily Expedition so both daily maps feel fresh.
- **Options Contract:**
  ```ts
  export type PackRushBiome = 'sunny' | 'jungle' | 'volcano' | 'glacier' | 'swamp';
  export type ValleyPalette = 'clover' | 'basin' | 'crater' | 'glacier' | 'swamp';

  export interface ProceduralValleyOptions {
    seed: number;
    biome?: PackRushBiome | 'random';
    laneCount?: 2 | 3 | 4 | 'random';
    isDaily?: boolean;
  }

  export function generateProceduralValley(opts: ProceduralValleyOptions): ValleyDef;
  ```
- **5 Biomes:** Maps `sunny → 'clover'`, `jungle → 'basin'`, `volcano → 'crater'`, `glacier → 'glacier'`, `swamp → 'swamp'`. `packRushRenderer.ts` adds two procedural palettes (`glacier`: snowfields, cyan ice ridges/crevices, frost sparkles; `swamp`: muted sage turf, glowing bog pools, mossy boulders) using `drawRoundRect` (zero `ctx.roundRect()`).

### Guaranteed Non-Overlapping `1400×900` Topology & 50/50 Seed Diversity
To guarantee **50/50 distinct valid layouts** without collapsing into a static fallback, geometry is generated parametrically with per-element clearance validation:

1. **Nest & Rally Stone:**
   - `2 | 3` lanes: `nestPos` jittered inside `x ∈ [620..780]`, `y ∈ [500..650]` (`>= 130px` clear walking halo); `rallyStonePos` placed `130px` toward valley center.
   - `4` lanes: `nestPos` jittered near center `x ∈ [650..750]`, `y ∈ [430..490]`; `rallyStonePos` placed `120px` along an open diagonal between two lanes.
2. **2, 3, or 4 Approach Passes (`ValleyLane[]`):**
   - Partition outer canyon walls into `laneCount` non-overlapping angular sectors with seeded position jitter:
     - `2` lanes: NW + NE (or W + E flanking) passes.
     - `3` lanes: NW + N + NE (or W + N + E) passes.
     - `4` lanes: N, E, S, W compass passes.
   - Each lane generates `entryPos` (outer wall), `dangerArrowPos` (inset `36px`), a mid-valley `chokePos` (at `~48%` of distance to Nest, laterally jittered), an `approachPos` (`~76%`), and ends at `nestPos`.
3. **Pads & Nest Unlock Rings (`1 | 2 | 3`):**
   - **Barricades (`1` per lane):** Placed at each lane's `chokePos` with `angle` aligned perpendicular to the lane vector, `unlockNestLevel: 1`.
   - **Dino Caves:** `2–3` (2 lanes), `3` (3 lanes), `4` (4 lanes), placed `88–132px` laterally behind each Barricade choke with `rallyPos` just behind the Barricade.
   - **Outposts (`ptero_tower`, `stego_slinger`, `berry_patch`):** `6–7` (2 lanes), `8` (3 lanes), `9–10` (4 lanes) sampled from lane-flanking offsets and Nest courtyard arcs.
   - **Hard Clearance Checks:** Every pad enforces:
     - Safe bounds `x ∈ [110..1290]`, `y ∈ [110..790]`.
     - `>= 98px` center-to-center from all other pads, `>= 130px` from `nestPos`, `>= 88px` from `rallyStonePos`.
     - Non-barricade pads maintain `>= 62px` clearance from every lane polyline segment.
   - **Nest Unlock Rings:** Barricades start at `unlockNestLevel: 1`. Remaining non-Nest pads are sorted by distance from `nestPos` and bucketed into `ring 1` (~45%, guaranteeing at least 1 Cave, 1 Ptero Watchtower, and 1 Berry Patch on Wave 1), `ring 2` (~35%), and `ring 3` (~20%).
4. **Obstacles & Mini-Preview:**
   - Place `5–8` canyon rock circles (plus optional river + aligned wooden bridges on `jungle`) strictly `>= 78px` from lane segments and `>= 82px` from every pad/Nest/Rally Stone—zero stuck units.
   - Export `drawMiniValleyPreview(ctx, valleyDef, w, h)` using `drawRoundRect` for the Valley Builder preview card in `PackRushValleySelect.tsx`.

---

## 2. Infinite Scaling Siege Waves (`src/game/packRush/endlessSiege.ts`)

### Pure Generator Contract
```ts
export interface EndlessSiegeWaveSpec {
  waveNumber: number;           // 1-based
  wave: ValleyWaveDef;          // Directly consumed by SiegeDirector
  hpMultiplier: number;         // Scales invader maxHp cleanly
  speedMultiplier: number;      // Capped mild bump (max 1.20x)
  amberMultiplier: number;      // Gentle reward scaling
  isBossWave: boolean;          // waveNumber % 5 === 0
}

export function getEndlessSiegeWave(
  waveNumber: number,
  laneIds: number[],
  mode: GameMode,
  seed?: number,
): EndlessSiegeWaveSpec;
```

### Scaling & 60 FPS Safety Ceiling
- **Waves 1–4 On-Ramp:** Wave 1 (Tar Blobs + light Ember Imps on 1–2 lanes) → Wave 2 introduces Rock Beetles → Wave 3 introduces flying Ash Bats → Wave 4 multi-lane mixed push. All lanes active by Wave 5+.
- **Every 5th Wave (`waveNumber % 5 === 0`):** **Magma Golem Boss Siege** spawning `Math.min(4, 1 + Math.floor((waveNumber - 5) / 10))` Magma Golems across distinct lanes + staggered escort swarms.
- **Hard Performance Ceiling (`<= 95` invaders/wave):** Total scheduled invaders per wave is strictly capped at `95` with staggered spawn intervals (`>= 0.25s`), ensuring `SpatialHashGrid` (`cellSize = 48px`) and pooled particles hold 60 FPS on iPad/iPhone Safari past Wave 40.
- **Smooth Formulas:**
  - `hpMultiplier = w <= 4 ? 1 : Number((1 + 0.13 * (w - 4) + 0.011 * Math.pow(w - 4, 1.5)).toFixed(2))`
  - `speedMultiplier = Math.min(1.20, Number((1 + Math.max(0, w - 8) * 0.007).toFixed(3)))`
  - `amberMultiplier = Number((1 + Math.min(0.6, Math.max(0, w - 5) * 0.025)).toFixed(2))`
- **Handcrafted `∞ Keep Going!` Continuation:**
  - `PackRushEngine.continueIntoEndless()` transitions a `VICTORY` run on Clover Valley (W8), Twin-Bridge Basin (W10), or Crater Fortress (W12) directly into `isEndless = true`, `gamePhase = 'PLAYING'`, `siegePhase = 'PREP'` at Wave `N + 1`—keeping all built pads, Nest level, Amber, Hero, and Pack units intact and enabling Boss-Clear Boost Cards on every subsequent 5th wave (`W10, W15, W20…`).

---

## 3. Boss-Clear Power-Up Cards (`src/game/packRush/boosts.ts`)

### 6 Permanent Stacking Dino Boosts
```ts
export type BossBoostId =
  | 'turbo_spawns'
  | 'mega_pop'
  | 'iron_barricades'
  | 'hyper_dash'
  | 'super_towers'
  | 'amber_fever';

export type BoostStacks = Record<BossBoostId, number>;
```

| Boost ID | Display & Icon | Per-Stack Formula & Safety Floor |
| :--- | :--- | :--- |
| `turbo_spawns` | ⚡ Turbo Spawns | Nest & Cave soldier spawn interval: `Math.max(0.35, baseInterval * Math.pow(0.82, stacks))` (floored at `0.35s` to protect the 48-unit pool). |
| `mega_pop` | 💥 Mega Pop | Soldier pop-on-contact burst damage (including Trike & Rex AOE): `1 + 0.25 * stacks`. |
| `iron_barricades` | 🛡️ Iron Barricades | Barricade max HP: `Math.round(baseMaxHp * (1 + 0.35 * stacks))` + immediate full repair on pick. |
| `hyper_dash` | 💨 Hyper Dash | Dino Dash cooldown: `Math.max(1.8, 5.0 - 1.2 * stacks)` (floored at `1.8s`); Dash tail-slam knockback damage: `1 + 0.35 * stacks`. |
| `super_towers` | 🏹 Super Towers | Attack rate multiplier `1 + 0.25 * stacks` on Ptero Watchtowers, Stego Rock-Slingers, and Nest Defender Slingers. |
| `amber_fever` | 🪙 Amber Fever | Bonus Amber multiplier `1 + 0.30 * stacks` on Berry Patch payouts and invader coin drops. |

### Pause-on-Boss-Clear & HUD Bridge (`packRushEngine.ts`, `types.ts`)
- On clearing any 5th-wave Boss Siege (`clearedWave % 5 === 0`) while `isEndless === true`, `PackRushEngine` enters `PAYDAY`, calls `rollBossBoostChoices(clearedWave, valleySeed)` to pick **3 distinct** boosts, and pauses simulation stepping while `pendingBoostChoices.length > 0`.
- `engine.selectBossBoost(boostId)` increments `boostStacks[boostId]`, applies immediate effects (recalculates Barricade `maxHp` + heals to full, refreshes Cave/Nest `spawnInterval` and `dashMaxCooldown`), clears `pendingBoostChoices`, plays a celebratory chime, and resumes Payday cleanly.
- **`PackRushHudSnapshot` Additions:**
  ```ts
  isEndless: boolean;
  isDailyValley: boolean;
  valleySeed: number | null;
  bestEndlessWave: number;
  beatBestWave: boolean;
  pendingBoostChoices: BossBoostId[];
  boostStacks: BoostStacks;
  ```
- `PackRushHUD.tsx` displays the 3 big visual Boost Cards when `pendingBoostChoices.length > 0`, shows `Wave N ∞` in Endless mode, and renders compact `icon ×N` Boost Badges for active stacks.

---

## 4. Backward-Compatible `storage.ts` & Unit Test Plan

### `storage.ts` (`STORAGE_KEY = 'dino-nest-defense:v1:save'` unchanged)
- Extend `SaveData` in `src/game/types.ts`:
  ```ts
  packRushBestEndlessWave: number;                        // clamped non-negative int, default 0
  packRushDailyBest: { date: string; wave: number } | null; // YYYY-MM-DD + clamped int, default null
  ```
- `sanitizeSaveData(raw)` preserves all v1/v2/v3/v3.1 fields untouched and safely defaults missing v3.2 keys.
- Add `recordPackRushEndlessWave(save, waveCleared, isDaily, todayKey)` helper updating `packRushBestEndlessWave` and rolling over `packRushDailyBest` when `date !== todayKey`.

### Unit Tests (`tests/packRushEndless.test.ts`)
Keep all **46 existing tests** 100% green and add `tests/packRushEndless.test.ts` covering:
1. **Procedural Valley Determinism & Diversity:** Same seed → identical `ValleyDef`; 50 random seeds produce 50 distinct valid valleys across all 5 biomes & `2|3|4` lane counts with zero pad/obstacle/lane overlaps, `>= 130px` Nest clearance, and Nest rings `1..3` present; Daily Valley date seed determinism & distinctness from Classic Daily.
2. **Endless Siege Waves:** Waves 1–40 smooth HP/Amber scaling, Ash Bat & Rock Beetle introduction, every-5th-wave Magma Golem boss scaling (1 → 4), and strict `<= 95` total invader cap.
3. **Boss-Clear Power-Up Cards:** 3 distinct choices triggered on Wave 5/10/15 clear, simulation pauses until pick, all 6 stacking multipliers verified including `Turbo Spawns >= 0.35s` and `Hyper Dash >= 1.8s` floors and `Iron Barricades` instant repair.
4. **`∞ Keep Going!` Continuation:** Winning Clover Valley / Twin-Bridge Basin / Crater Fortress and calling `continueIntoEndless()` preserves built pads & Nest level and advances into Wave `N + 1` with Boss Boosts active.
5. **Storage Backward Compatibility:** Legacy v1/v2/v3 JSON saves sanitize cleanly; `packRushBestEndlessWave` and `packRushDailyBest` persist and roll over across dates.

### Guardrails
- Zero new runtime npm dependencies (`react` & `react-dom` only), strict `<meta>` CSP, `no-referrer`.
- Safari 13+ / `es2019` target: zero `ctx.roundRect()`, zero CSS `inset:`, `100%`/`100vh`/`100dvh`, transparent `<canvas>`.
- Bump `public/sw.js` `CACHE_NAME` from `'dino-nest-defense-v5'` → `'dino-nest-defense-v6'`.
