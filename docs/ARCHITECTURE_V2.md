# Dino Nest Defense v2 — Architecture Addendum (Endless Expedition & Procedural Maps)

Focused technical addendum to `/workspace/code/dino-nest-defense/docs/ARCHITECTURE.md` for **v2: Endless Expedition & Procedural Maps**. Designed to drop cleanly into the existing codebase with zero regressions on the 3 campaign maps, zero new runtime dependencies, and full Safari `es2019`/`safari13` compatibility.

---

## 1. Seeded Procedural Map Generator (`src/game/proceduralMap.ts`)

### Deterministic PRNG & Seeds
- **PRNG (`mulberry32(seed: number)`):** Pure 32-bit seeded generator returning `() => number` in `[0, 1)`, plus typed helpers `randInt(rng, min, max)`, `randRange(rng, min, max)`, and `pick(rng, list)`.
- **Daily Expedition Seed:**
  - `getLocalDateKey(date = new Date()): string` formats the device's **local** calendar date as `YYYY-MM-DD` (using `getFullYear()`, `getMonth() + 1`, `getDate()`—never `toISOString()` UTC slice).
  - `getDailySeed(dateKey = getLocalDateKey()): number` hashes `dateKey` with 32-bit FNV-1a (`2166136261`) into an unsigned non-zero integer (`>>> 0`).
- **Random Expedition Seed:** `createRandomSeed(): number` returns a positive integer (`1..999999999`) for the Dice / Shuffle button.

### Guaranteed Non-Overlapping Winding Spline (`1280 × 720` HUD-Safe Bounds)
- **Playable Safe Envelope:**
  - Path samples stay strictly inside `x ∈ [96, 1170]`, `y ∈ [126, 608]`.
  - Cave entrance anchored on the left (`x = 112`, `y ∈ [185, 515]`).
  - Golden Egg Nest anchored on the right (`x = 1148`, `y ∈ [190, 470]`)—kept above `y = 470` so it never crowds the bottom-right Active Power buttons (`x > 1010, y > 535`).
- **Column-Isolated S-Curve / Switchback Construction:**
  - Partition horizontal travel into 5–6 strictly ascending X columns (`x0 = 112`, interior columns spaced `>= 165px` apart with `±22px` jitter, `xLast = 1148`).
  - Alternate vertical anchor bands between upper (`y ∈ [155, 245]`) and lower (`y ∈ [470, 565]`), optionally inserting a vertical leg within 1–2 interior columns to create rich switchback pockets while preserving monotonic left-to-right column separation.
- **Validation + Deterministic Retry Safety Net:**
  - Bake via existing `bakePath(controlPoints, 4)` (`src/game/path.ts`).
  - Validate every candidate map:
    1. All samples inside `[88, 1180] × [118, 616]`.
    2. Non-adjacent samples (`|i - j| > 30`, i.e., `> 120px` along arc) maintain Euclidean distance `>= 88px` (guarantees zero self-intersection and clean visual clearance at bends).
    3. `baked.totalLength` within `[1250, 2150]` px.
  - On failure, advance the same PRNG and retry (up to 12 attempts, with a deterministic canonical S-curve fallback) so **every seed is 100% playable**.

### Automated Build-Pad Placement (10–13 Pads + 1 High Ground Pedestal)
1. **Candidate Generation:** Walk the baked path every `~68px`, emitting normal-offset candidates at `±72px` and `±98px` (naturally finding high-value inner bend pockets), supplemented by a coarse jittered grid across `[165, 1095] × [148, 580]`.
2. **Hard Geometric Invariants:** Keep a candidate `(x, y)` only if:
   - Inside pad-safe bounds: `x ∈ [155, 1105]`, `y ∈ [145, 585]`, and outside the bottom-right Active Powers zone (`!(x > 995 && y > 530)`).
   - Distance to **every** baked path sample `>= 56px`.
   - Distance to cave `>= 96px` and nest `>= 108px`.
   - Distance to every accepted pad `>= 98px` (prevents overlap and keeps `46px` touch hitboxes cleanly separated).
3. **Greedy Pocket Selection:** Score candidates by count of path samples within `165px` range (favoring multi-leg bend pockets). Greedily accept top-scoring valid candidates until `targetCount = randInt(rng, 10, 13)` pads are placed.
4. **High Ground Pedestal (`+25%` Range):** Among placed pads in the mid-map band (`x ∈ [360, 920]`, fallback all pads), pick the highest-coverage pad and set `highGround: true`.

### 5 Visual Biomes (`MapTheme`)
- Extend `MapTheme` in `src/game/types.ts`:
  ```ts
  export type MapTheme = 'jungle' | 'canyon' | 'volcano' | 'ice_age' | 'dino_swamp';
  ```
- `generateProceduralMap(seed)` selects deterministically from all 5 themes (`BIOME_ORDER`) and returns a standard `MapDef` (`id: 'endless'`, `waves: []`, `startingAmber: { sunny: 225, volcano: 180 }`).
- **`renderer.ts` additions (zero `ctx.roundRect`, zero external assets):**
  - `ice_age` (**Ice Age Glacier**): Glacial teal-blue terrain, icy cyan path with snowdrifts, snowy pines, faceted ice crystals, subtle frost sparkles.
  - `dino_swamp` (**Misty Dino Swamp**): Deep olive-emerald marsh terrain, mossy mud/plank trail, lily-pad ponds, glowing bioluminescent mushrooms, lush swamp ferns.
- Export `drawMiniMapPreview(ctx, mapDef, w, h)` so `MapSelect.tsx` renders a crisp live preview of the seeded trail, biome palette, and golden High Ground dot on the Endless Expedition card.

---

## 2. Endless Wave Generator (`src/game/endlessWaves.ts`)

### Pure Contract
```ts
export interface EndlessWaveSpec {
  waveNumber: number;         // 1-based (1, 2, 3, ...)
  wave: WaveDef;              // Standard WaveDef consumed by GameSimulation
  hpMultiplier: number;       // Scales baseHp cleanly past Wave 12
  speedMultiplier: number;    // Mild capped speed bump (max 1.22x)
  rewardMultiplier: number;   // Gentle decay past Wave 12 to keep economy balanced
}

export function generateEndlessWave(
  waveNumber: number,
  pathCount: number,
  seed?: number,
): EndlessWaveSpec;
```

### Scaling Curve & Composition Rules
- **Waves 1–4 (Accessible On-Ramp):**
  - W1: Tar Blobs (`7`).
  - W2: Tar Blobs + Ember Imps.
  - W3: Pebble Swarms + Tar Blobs.
  - W4: **Ash Bats (flying)** + Tar Blobs (activates the pulsing sky-blue anti-air Wave Banner & BuildWheel glow).
- **Every 5th Wave (`waveNumber % 5 === 0`):** **Boss Wave.**
  - Spawns `bossCount = Math.min(3, 1 + Math.floor((waveNumber - 5) / 15))` scaling **Magma Golems** (`1` at W5/W10/W15, `2` at W20+, max `3`) plus themed escorts (Tar Blobs / Rock Beetles / Ash Bats).
  - Preserves the 1s ground-shake entrance, top Boss HP bar, and 75%/50%/25% Tar Blob splits.
- **Waves 6+ (Rotating Tactical Mixes):** Deterministically cycles across armored beetle pushes, fast imp/swarm rushes, air+ground assaults (guaranteeing regular Ash Bat waves so anti-air strategy stays relevant), and dense mixed waves past Wave 12. Multi-path maps (e.g., continuing Map 2 into Endless) alternate `pathIndex = i % pathCount`.
- **Smooth Formulas:**
  - `hpMultiplier = w <= 5 ? 1 : Number((1 + 0.14 * (w - 5) + 0.012 * Math.pow(w - 5, 1.55)).toFixed(2))`
  - `speedMultiplier = Math.min(1.22, Number((1 + Math.max(0, w - 10) * 0.008).toFixed(3)))`
  - `rewardMultiplier = Math.max(0.45, Number((1 / (1 + Math.max(0, w - 12) * 0.025)).toFixed(2)))`

### 60 FPS & Object-Pool Safety Caps (Wave 30+)
- **Spawn budget cap:** Never schedule more than **`48` critters** in a single endless wave (scale `hpMultiplier` instead of flooding hundreds of weak units).
- **Simultaneous board cap:** `MAX_ACTIVE_ENEMIES = 65` in `simulation.ts`. If `enemies.length >= 65` when a spawn is due, defer that spawn by `0.25s` so frame time stays flat.
- **Pool overflow safety:** Existing pre-allocated pools (`projectiles: 256`, `particles: 512`, `floatingTexts: 96`, `puddles: 32`, `amberGems: 96`) stay zero-GC. When `amberGems.acquire()` returns `null` at high wave intensity, credit `this.amber += value` directly so players never lose earned Amber.

---

## 3. Simulation, HUD & Storage Extensions

### Type Updates (`src/game/types.ts`)
- Separate campaign IDs cleanly so `MAPS` and `SaveData.stars` remain strictly typed:
  ```ts
  export type CampaignMapId = 'jungle_river' | 'tar_pit_canyon' | 'volcano_peak';
  export type MapId = CampaignMapId | 'endless';
  ```
- Extend `HudSnapshot` with 5 lightweight fields:
  ```ts
  isEndless: boolean;
  isDailyExpedition: boolean;
  expeditionSeed: number | null;
  bestEndlessWave: number;
  beatBestWave: boolean;
  ```
- Extend `ScheduledSpawn` (internal to `simulation.ts`) with optional `hpMultiplier`, `speedMultiplier`, and `rewardMultiplier` (all defaulting to `1` for campaign waves).

### `GameSimulation` Extensions (`src/game/simulation.ts`)
- **`startEndless(mode: GameMode, seed: number, isDaily: boolean): void`**
  - Generates `this.map = generateProceduralMap(seed)`, sets `this.mapId = 'endless'`, `this.isEndless = true`, `this.isDailyExpedition = isDaily`, `this.expeditionSeed = seed`, bakes paths, resets entities/pools, and preps Wave 1 via `generateEndlessWave(1, 1, seed)`.
- **`continueIntoEndless(): void` ("Keep Going (Endless!)" on Campaign Victory)**
  - Preserves all placed towers, current Amber, current Eggs, current campaign `map` & `bakedPaths` (including Map 2's twin paths!), and current `waveIndex` (continuing seamlessly at Wave 9, 11, or 13).
  - Sets `this.isEndless = true`, `this.isDailyExpedition = false`, `this.phase = 'PLAYING'`, `this.waveState = 'PREP'`, `this.nextWaveCountdown = 12`, and queues the next wave via `generateEndlessWave(this.waveIndex + 1, this.bakedPaths.length)`.
- **Unified Wave Lookup (`getWaveSpec(index)`):**
  - If `!this.isEndless && index < this.map.waves.length`, returns `{ wave: this.map.waves[index], hpMultiplier: 1, speedMultiplier: 1, rewardMultiplier: 1 }`.
  - Otherwise calls `generateEndlessWave(index + 1, this.bakedPaths.length, this.expeditionSeed ?? 1337)`.
- **Boss Bar Aggregation:** Sum `hp` and `maxHp` across all active alive `boss` enemies so multi-boss waves (Wave 20+) display one clean unified Boss HP bar.
- **Wave Clear Persistence:** In Endless mode, every cleared wave immediately updates `bestEndlessWave[mode]` (and `dailyBestWave[mode]` when `isDailyExpedition`) via `persistSaveData` and sets `beatBestWave = true` when surpassing the prior record. Endless runs never enter `VICTORY`—they loop smoothly into `PREP` for the next wave (Sunny Valley still triggers Mama T-Rex Rescue on 0 eggs; Volcano Siege ends in `DEFEAT` showing Waves Survived & Best Wave).

### Backward-Compatible Storage (`src/game/storage.ts`)
- Keep **`STORAGE_KEY = 'dino-nest-defense:v1:save'`** unchanged so existing stars, Sunny Valley clears, Silly Hats, and mute preference carry over untouched.
- Extend `SaveData`:
  ```ts
  bestEndlessWave: { sunny: number; volcano: number };
  dailyBestWave: { date: string; sunny: number; volcano: number };
  ```
- `sanitizeSaveData(raw)`:
  - Preserves all existing v1 fields identically.
  - Defaults missing `bestEndlessWave` to `{ sunny: 0, volcano: 0 }` and `dailyBestWave` to `{ date: '', sunny: 0, volcano: 0 }`.
  - Helper `recordEndlessWave(save, mode, waveCleared, isDaily, todayKey)` updates `bestEndlessWave[mode]` and resets/updates `dailyBestWave` whenever `save.dailyBestWave.date !== todayKey`.

---

## 4. Compatibility, PWA & Test Gates

- **Safari `es2019`/`safari13` Guardrails:** Zero `Array.prototype.at`, `Object.hasOwn`, `String.prototype.replaceAll`, `ctx.roundRect`, or CSS `inset`. Keep `<canvas>` transparent by default, `100%`/`100vh`/`100dvh` height fallbacks, `observeResize.ts`, `boot-guard.js`, and `ErrorBoundary.tsx` intact.
- **Dependencies & CSP:** Runtime dependencies stay strictly `react` and `react-dom`; zero third-party CDNs or CSP changes.
- **Service Worker (`public/sw.js`):** Bump `CACHE_NAME` to `'dino-nest-defense-v3'` (keeping network-first for `req.mode === 'navigate'` and cache-first for hashed `/assets/*`).
- **Required Unit Tests (`src/game/__tests__/`):**
  1. `proceduralMap.test.ts`: Mulberry32 determinism, `getDailySeed` stability, and invariant sweep across 25+ random seeds (in-bounds, zero self-intersection, 10–13 pads, `>= 56px` path clearance, `>= 98px` pad spacing, exactly 1 High Ground pad).
  2. `endlessWaves.test.ts`: Wave 1–40 scaling, Ash Bat air-wave cadence, every-5th-wave Magma Golem boss spawns, and `<= 48` spawn cap.
  3. `storage.test.ts`: Legacy v1 JSON payload migration without losing stars/hats, `bestEndlessWave` updates, and `dailyBestWave` date rollover.
