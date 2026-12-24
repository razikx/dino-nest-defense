# Dino Nest Defense v4.0 — Architecture Blueprint (Continent 1: Pangaea Prime — 100-Level Campaign)

Implementation-ready technical blueprint for **v4.0: Continent 1 — Pangaea Prime** inside `/workspace/code/dino-nest-defense/`. Scales both **Classic Defense** and **Dino Pack Rush** to 100 curated deterministic levels across 5 themed Regions, keeps Endless & Daily modes intact alongside Campaign, adds 6 Milestone Silly Hats, and preserves 100% backward compatibility with existing saves and all 70 existing tests.

---

## 1. Shared Plug-and-Play Continent Registry (`src/game/campaign/`)

Isolate all continent metadata and level synthesis in `src/game/campaign/` (zero React imports):

```text
src/game/campaign/
├── continents.ts         # ContinentDef registry ('pangaea-1' + locked 'continent-2'), 5 Regions, LevelMeta & Twists
└── campaignGenerator.ts  # Deterministic getClassicCampaignLevel() & getPackRushCampaignLevel()
```

### 1.1 `src/game/campaign/continents.ts`
```ts
export type CampaignMode = 'classic' | 'packRush';
export type RegionBiome = 'sunny' | 'jungle' | 'swamp' | 'glacier' | 'volcano';
export type StageTwistId = 'none' | 'sky_raid' | 'beetle_march' | 'imp_stampede' | 'amber_rush' | 'boss_siege';
export type BossTier = 'none' | 'mini' | 'region' | 'finale';

export interface RegionDef {
  index: 0 | 1 | 2 | 3 | 4;
  id: string;
  name: string;
  icon: string;
  biome: RegionBiome;             // Maps 1:1 to PackRushBiome
  classicTheme: MapTheme;         // Maps to Classic MapTheme (jungle | canyon | dino_swamp | ice_age | volcano)
  startLevel: number;             // 1, 21, 41, 61, 81
  endLevel: number;               // 20, 40, 60, 80, 100
  accentColor: string;
}

export interface ContinentDef {
  id: string;                     // 'pangaea-1' | 'continent-2'
  order: number;
  name: string;
  subtitle: string;
  icon: string;
  totalLevels: number;            // 100
  comingSoon?: boolean;
  regions: RegionDef[];           // 5 regions x 20 levels
}

export interface CampaignLevelMeta {
  continentId: string;
  mode: CampaignMode;
  levelNumber: number;            // 1..100
  regionIndex: 0 | 1 | 2 | 3 | 4;
  regionName: string;
  biome: RegionBiome;
  classicTheme: MapTheme;
  twist: StageTwistId;
  bossTier: BossTier;
  waveCount: number;              // 5..12
  handcraftedMapId?: CampaignMapId | ValleyId;
  seed: number;                   // Deterministic FNV-1a(continentId + mode + levelNumber)
}
```
- **Continent Registry (`CONTINENTS`):**
  1. `'pangaea-1'` (**Continent 1: Pangaea Prime**, 100 levels, 5 Regions × 20):
     - R1 `1–20` **Sunny Meadows** (`biome: 'sunny'`, `classicTheme: 'jungle'`) — Anchor Lv.1: `jungle_river` / `clover_valley`
     - R2 `21–40` **Jungle Rivers** (`biome: 'jungle'`, `classicTheme: 'canyon'`) — Anchor Lv.21: `tar_pit_canyon` / `twin_bridge_basin`
     - R3 `41–60` **Misty Dino Swamp** (`biome: 'swamp'`, `classicTheme: 'dino_swamp'`)
     - R4 `61–80` **Ice Age Glacier** (`biome: 'glacier'`, `classicTheme: 'ice_age'`)
     - R5 `81–100` **Volcano Core** (`biome: 'volcano'`, `classicTheme: 'volcano'`) — Anchor Lv.81: `volcano_peak` / `crater_fortress`
  2. `'continent-2'` (**Continent 2: Coming Soon**, `totalLevels: 100`, `comingSoon: true`, Levels 101–200 preview).
- **Deterministic Seed & Metadata (`getCampaignLevelMeta(continentId, mode, levelNumber)`):**
  - `seed = fnv1a('campaign:' + continentId + ':' + mode + ':' + levelNumber)` (non-zero unsigned 32-bit int).
  - `waveCount`: `5` (Lv.1–5), `6` (Lv.6–15), `7` (Lv.16–30), `8` (Lv.31–55), `9` (Lv.56–80), `10` (Lv.81–99), `12` (Lv.100).
  - `bossTier`: `100 → 'finale'`, `level % 20 === 0 → 'region'`, `level % 10 === 0 → 'mini'`, else `'none'`.
  - `twist`: `'boss_siege'` when `bossTier !== 'none'`; otherwise deterministic curated cadence (~35% of levels get `'sky_raid'`, `'beetle_march'`, `'imp_stampede'`, or `'amber_rush'`; Lv.1–2 stay `'none'` for a clean welcome).

### 1.2 `src/game/campaign/campaignGenerator.ts`
- **`getClassicCampaignLevel(continentId, level)` → `{ meta, mapDef, hpMultiplier, speedMultiplier, amberBonusMultiplier }`:**
  - **Lv.1 / 21 / 81:** Clones handcrafted `MAPS[anchor]` paths/pads/theme and replaces `waves` with `buildClassicCampaignWaves(meta, pathCount)`.
  - **Other 97 levels:** Calls `generateProceduralMap(meta.seed, { theme: meta.classicTheme })` (extend `generateProceduralMap` with an optional `{ theme?: MapTheme }` override so Region biome locks cleanly) and attaches `buildClassicCampaignWaves(meta, 1)`.
  - **Scaling & Safety:** Smooth `hpMultiplier` (`0.85` at Lv.1 → `3.8` at Lv.100), capped `speedMultiplier` (`0.95` → `1.18`), Twist wave weighting (`sky_raid` → extra Ash Bats; `beetle_march` → extra Rock Beetles; `imp_stampede` → extra Ember Imps; `amber_rush` → `amberBonusMultiplier = 1.30`), Boss Milestones (`mini`: 1 Golem; `region`: 1–2 Golems; `finale` Lv.100: 3 Golems), strict **`<= 48` critters/wave** cap.
- **`getPackRushCampaignLevel(continentId, level)` → `{ meta, valleyDef, hpMultiplier, speedMultiplier, amberBonusMultiplier }`:**
  - **Lv.1 / 21 / 81:** Clones handcrafted `PACK_RUSH_VALLEYS[anchor]` geometry/pads/lanes and attaches `buildPackRushCampaignWaves(meta, laneIds)`.
  - **Other 97 levels:** Calls `generateProceduralValley({ seed: meta.seed, biome: meta.biome, laneCount })` with progressive pass counts (`2` in R1, `2 | 3` in R2–R3, `3 | 4` in R4, `4` in R5) and attaches `buildPackRushCampaignWaves(meta, laneIds)`.
  - **Scaling & Safety:** Smooth `hpMultiplier` (`0.85` at Lv.1 → `3.4` at Lv.100), capped `speedMultiplier` (`0.95` → `1.16`), same 5 Twists + `amber_rush` (`1.30x`), Boss Milestones (`1 → 2 → 3` Magma Golems at Lv.100), strict **`<= 95` invaders/wave** ceiling (`MAX_ACTIVE_INVADERS = 88`).

---

## 2. Six Campaign Milestone Silly Hats

- Extend `HatId` in `src/game/types.ts` and `HAT_ORDER` / `HATS` in `src/game/data/hats.ts` with 6 new procedural hats:
  | Level | `HatId` | Display Name | Visual Cue in `drawHat()` |
  | :--- | :--- | :--- | :--- |
  | **10** | `explorer_pith` | Explorer Helmet | Tan safari pith helmet with brown band |
  | **20** | `jungle_leaf` | Jungle Leaf Crown | Lush emerald leaf wreath with berry accents |
  | **40** | `swamp_frog` | Swamp Frog Hat | Cute green frog cap with big peeking eyes |
  | **60** | `glacier_beanie` | Ice Age Beanie | Sky-blue knit winter beanie with white pom-pom |
  | **80** | `volcano_visor` | Lava Knight Visor | Charcoal knight helm with glowing lava slit |
  | **100** | `pangaea_crown` | Pangaea Crown | Radiant multi-jewel golden Continent 1 crown |
- **Safe Unlock Rule:** Add optional `campaignMilestoneLevel?: number` to `HatDef` and make `starThreshold?: number` optional (omit `starThreshold` on the 6 milestone hats so `totalStars >= starThreshold` never triggers prematurely).
- `computeUnlockedHats(save)` checks `getMaxCampaignClearedLevel(save, 'pangaea-1') >= def.campaignMilestoneLevel` across **either** `classic` or `packRush`.
- Render all 6 procedurally in `drawHat()` (`src/game/drawCharacters.ts`, zero `ctx.roundRect()`), automatically flowing into Trophy Cave, Classic Hero Dinos, and Pack Rush Alpha Hero + Pack Dinos.

---

## 3. Backward-Compatible `storage.ts` (`dino-nest-defense:v1:save`)

Keep `STORAGE_KEY = 'dino-nest-defense:v1:save'` unchanged. Extend `SaveData` in `src/game/types.ts`:

```ts
export interface ContinentProgress {
  highestUnlocked: number;            // Clamped 1..100
  stars: Record<string, number>;      // Valid keys "1".."100", values clamped 0..3
  cleared: Record<string, boolean>;   // Valid keys "1".."100", boolean true
}

export interface CampaignProgressMap {
  classic: Record<string, ContinentProgress>;
  packRush: Record<string, ContinentProgress>;
}

// Added to SaveData:
campaignProgress: CampaignProgressMap;
```

- **Sanitization (`sanitizeSaveData`):**
  - Preserves 100% of existing v1–v3.3 fields (`stars`, `sunnyCleared`, `unlockedHats`, `equippedHat`, `muted`, `bestEndlessWave`, `dailyBestWave`, `packRushStars`, `packRushSunnyCleared`, `packRushBestEndlessWave`, `packRushDailyBest`).
  - Validates `continentId` keys, filters level keys strictly to integers `1..100`, clamps `stars` to `0..3`, clamps `highestUnlocked` to `1..100`.
- **Non-Destructive Legacy Migration:**
  - When `raw.campaignProgress` is missing (upgrading from v1–v3.3), seed `'pangaea-1'` by migrating existing stars/clears onto the 3 signature anchors (`1`, `21`, `81`):
    - Classic: `jungle_river → 1`, `tar_pit_canyon → 21`, `volcano_peak → 81`.
    - Pack Rush: `clover_valley → 1`, `twin_bridge_basin → 21`, `crater_fortress → 81`.
    - If Lv.1 was already cleared, set `highestUnlocked >= 2`; if all 3 original maps were cleared in that mode, set `highestUnlocked >= 5`.
- **Helper (`recordCampaignLevelClear`):** Marks `cleared[level] = true`, updates `stars[level] = Math.max(prev, starsEarned)`, advances `highestUnlocked = Math.min(100, Math.max(prev, level + 1))`, and recomputes `unlockedHats` (returning newly unlocked hats for the Victory modal).

---

## 4. Engine & UI Integration + `tests/campaign.test.ts` Plan

### Engine & HUD Hooks
- **`GameSimulation` (`simulation.ts`) & `PackRushEngine` (`packRushEngine.ts`):**
  - Add `startCampaignLevel(continentId: string, levelNumber: number, mode: GameMode)` loading from `campaignGenerator.ts`, applying `hpMultiplier`, `speedMultiplier`, and `amberBonusMultiplier` (`1.30x` on `amber_rush`), and exposing `campaignLevel: CampaignLevelMeta | null` in `HudSnapshot` / `PackRushHudSnapshot`.
  - On Victory: call `recordCampaignLevelClear(...)` and persist; Victory modal shows **`Next Level (Lv. N+1) →`** (when `level < 100`), **`∞ Keep Going!`** (seamlessly transitioning into Endless waves), and **Replay**.
- **Map Select UI (`MapSelect.tsx` & `PackRushValleySelect.tsx`):**
  - Crisp top tab switcher: **`Campaign (1–100)`** | **`Endless & Daily`** (zero clutter on iPhone & iPad).
  - Campaign view: Continent Bar (`🌍 Continent 1: Pangaea Prime (X/100)` + locked `🏝️ Continent 2: Coming Soon`), 5 Region Tabs (`1–20 Sunny` … `81–100 Volcano`, showing `⭐ X/60`), and a touch-friendly 20-level grid (`4×5` / `5×4` tiles with level number, 1–3 star pips, Twist icon, Boss crown on 10/20, and glowing pulse on `highestUnlocked`).

### Unit Test Plan (`tests/campaign.test.ts`)
Keep all **70 existing tests** 100% green and add `tests/campaign.test.ts` verifying:
1. **200-Level Determinism & Geometry Sweep:** All 100 Classic levels + all 100 Pack Rush levels for `'pangaea-1'` generate deterministically with valid geometry (zero path self-intersections, zero pad/obstacle/lane overlaps, in-bounds coordinates) and handcrafted anchors at Lv.1, Lv.21, Lv.81.
2. **Progression Curve, Bosses & Twists:** Wave counts (`5 → 12`), smooth HP ramp, Boss Milestones on `10/20/30/40/50/60/70/80/90/100`, valid Twists, and `<= 48` (Classic) / `<= 95` (Pack Rush) spawn ceilings.
3. **Unlock Flow & 6 Milestone Hats:** Beating Lv.N unlocks Lv.N+1 (clamped at 100); reaching Lv.10/20/40/60/80/100 in either mode unlocks the 6 milestone hats while preserving all 5 original hats.
4. **Backward-Compatible Migration:** Legacy v1–v3.3 saves migrate anchor stars onto Lv.1/21/81 cleanly with zero data loss and clamp invalid keys/values.

### Technical Guardrails
- Zero new runtime npm deps (`react` & `react-dom` only), strict `<meta>` CSP, `no-referrer`.
- Safari 13+ / `es2019` target: zero `ctx.roundRect()`, zero CSS `inset:`, `100%`/`100vh`/`100dvh`, transparent `<canvas>`.
- Bump `public/sw.js` `CACHE_NAME` from `'dino-nest-defense-v7'` → `'dino-nest-defense-v8'`.
