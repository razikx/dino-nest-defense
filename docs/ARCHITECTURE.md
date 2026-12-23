# Dino Nest Defense — Technical Architecture Blueprint

Pragmatic, touch-first technical blueprint for **Dino Nest Defense** (`/workspace/code/dino-nest-defense/`). Designed for straight-through M1–M4 delivery, locked 60 FPS on iPad/iPhone Safari & Home Screen PWA, zero Matter.js overhead, and zero 60 FPS React re-renders.

---

## 1. Tech Stack & Project Layout

- **Stack:** Vite + React 19 + TypeScript (`strict: true`) + HTML5 2D Canvas + Web Audio API.
- **No Physics Engine:** Deterministic 2D TD simulation (arc-length splines + fixed timestep + object pools).
- **Deployment Portability:** `vite.config.ts` sets `base: './'` for GitHub Pages (`https://razikx.github.io/dino-nest-defense/`) and local preview without broken paths.

```text
/workspace/code/dino-nest-defense/
├── docs/
│   ├── SPEC.md
│   └── ARCHITECTURE.md
├── public/
│   ├── sw.js                     # Network-first for navigate/HTML; cache-first for hashed assets
│   ├── manifest.json             # Standalone landscape PWA manifest
│   ├── apple-touch-icon.png      # 180x180 iOS Home Screen icon
│   ├── pwa-192x192.png
│   └── pwa-512x512.png
├── src/
│   ├── game/
│   │   ├── data/
│   │   │   ├── towers.ts         # 6 Hero Dinos, Lv.1–3 stats, costs, perks, target rules
│   │   │   ├── enemies.ts        # 6 Meteor Critters, HP, speed, armor, boss split thresholds
│   │   │   └── maps.ts           # 3 maps: control points, build pads, high ground, wave tables
│   │   ├── path.ts               # Centripetal Catmull-Rom baker -> 4px arc-length LUT
│   │   ├── pool.ts               # Zero-GC object pools (projectiles, particles, text, gems, puddles)
│   │   ├── simulation.ts         # Fixed 1/60s loop, targeting, combat, waves, powers, rescue
│   │   ├── renderer.ts           # 1280x720 safe / 1600x960 bleed Canvas 2D, vector art, FX
│   │   ├── audio.ts              # Web Audio synth, pentatonic chimes, Safari unlock & suspend
│   │   └── storage.ts            # localStorage stars, Sunny Valley clears, Silly Hats
│   ├── components/
│   │   ├── TitleScreen.tsx       # PLAY audio unlock + Sunny Valley / Volcano Siege cards
│   │   ├── MapSelect.tsx         # 3-landmark island map with earned star badges
│   │   ├── GameHUD.tsx           # Amber, Eggs, Wave pill, Boss HP bar, 1x/2x, Active Powers
│   │   ├── BuildWheel.tsx        # Clamped radial build/upgrade/sell wheel + anti-air glow
│   │   ├── TrophyCave.tsx        # Silly Hat selector & unlocked hat showcase
│   │   ├── RotateOverlay.tsx     # iPhone portrait-to-landscape nudge
│   │   └── EndModal.tsx          # Victory stars / Defeat / stats + Next/Replay/Home
│   ├── App.tsx                   # Canvas mount, Simulation ref, discrete HUD bridge
│   ├── index.css                 # Safari gesture locks, 100dvh, safe-area insets
│   └── main.tsx
├── index.html                    # iOS PWA meta tags & viewport-fit=cover
├── vite.config.ts
├── tsconfig.json
└── package.json
```

---

## 2. Module Boundaries & TypeScript Contracts

### Strict Separation: Simulation vs. React UI
- `src/game/*` has **zero React imports**. `GameSimulation` owns the `requestAnimationFrame` loop, pools, waves, and `CanvasRenderer`.
- React **never** receives 60 FPS entity arrays. `GameSimulation` pushes a lightweight `HudSnapshot` **only when discrete UI values change** (Amber, Eggs, Wave index/countdown, Speed, Pause, Mute, Power cooldowns quantized to `0.1s`, Boss HP quantized to `1%`, Selected Pad screen anchor, End state).

### Core Contracts (`src/game/data/` & `src/game/simulation.ts`)

```ts
export type GameMode = 'sunny' | 'volcano';
export type GamePhase = 'TITLE' | 'MAP_SELECT' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';
export type MapId = 'jungle_river' | 'tar_pit_canyon' | 'volcano_peak';
export type TowerId = 'raptor' | 'dilopho' | 'ankylo' | 'ptero' | 'stego' | 'brachio';
export type EnemyId = 'tar_blob' | 'ember_imp' | 'rock_beetle' | 'pebble_swarm' | 'ash_bat' | 'magma_golem';
export type HatId = 'party_hat' | 'pixel_shades' | 'viking_helmet' | 'pirate_bandana' | 'golden_crown';

export interface TowerLevelStats {
  cost: number;                   // Build cost (Lv.1) or upgrade cost (Lv.2, Lv.3)
  damage: number;
  fireRate: number;               // Shots per second (0 for brachio)
  range: number;                  // Logical px in 1280x720 space
  splashRadius?: number;
  slowPercent?: number;           // 0.35..0.50
  slowDuration?: number;          // Seconds
  airBonus?: number;              // 0.50 or 0.75
  amberAmount?: number;           // Brachio drop value
  amberInterval?: number;         // Brachio drop cadence (s)
  auraSpeedBonus?: number;        // 0.10..0.20
  auraRadius?: number;
}

export interface TowerDef {
  id: TowerId;
  name: string;
  color: string;
  accentColor: string;
  canTargetAir: boolean;
  canTargetGround: boolean;
  armorRule: 'reduced' | 'full';  // 'full' for ankylo & stego; 'reduced' takes 50% vs Rock Beetle
  levels: [TowerLevelStats, TowerLevelStats, TowerLevelStats];
  lv3Perk: 'double_shot' | 'sticky_puddle' | 'dizzy_slam' | 'feather_pierce' | 'cluster_melon' | 'golden_harvest';
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  baseHp: number;
  speed: number;                  // Logical px/s
  armor: boolean;                 // 50% dmg reduction vs armorRule === 'reduced'
  flying: boolean;                // Immune to ground slams & sticky puddles
  boss: boolean;                  // Immune to full stun, slow capped at 50%, 3 split thresholds
  amberReward: number;
  eggCost: number;                // 1 (3 for Magma Golem)
  radius: number;
}

export interface BuildPadDef {
  id: string;
  x: number;                      // 0..1280 safe world
  y: number;                      // 0..720 safe world
  highGround?: boolean;           // Map 3 central pedestal (+25% tower range)
}

export interface SelectedPadInfo {
  padId: string;
  screenX: number;                // Projected CSS px relative to viewport
  screenY: number;
  highGround: boolean;
  tower: {
    id: TowerId;
    level: 1 | 2 | 3;
    upgradeCost: number | null;
    sellRefund: number;
    effectiveRange: number;
  } | null;
}

export interface HudSnapshot {
  mode: GameMode;
  mapId: MapId;
  phase: GamePhase;
  amber: number;
  eggs: number;
  maxEggs: number;
  waveIndex: number;              // 0-based active or upcoming wave
  totalWaves: number;
  waveState: 'PREP' | 'ACTIVE' | 'CLEARING';
  nextWaveCountdown: number;      // Seconds until auto-start (0 when active)
  nextWavePreview: EnemyId[];     // Unique critter types in upcoming wave
  nextWaveHasAir: boolean;        // Drives pulsing wing icon & BuildWheel anti-air glow
  speed: 1 | 2;
  muted: boolean;
  roarCooldown: number;           // 0..45s
  showerCooldown: number;         // 0..60s
  bossBar: { hp: number; maxHp: number } | null;
  selectedPad: SelectedPadInfo | null;
  starsEarned: number;            // 0..3 on VICTORY
  newlyUnlockedHats: HatId[];
  stats: { crittersPopped: number; maxGemCombo: number; eggsSaved: number };
}
```

---

## 3. Deterministic 2D Simulation (`path.ts`, `pool.ts`, `simulation.ts`)

### Arc-Length Spline Baking (`path.ts`)
- Each map defines `paths: Vec2[][]` (1 path for Maps 1 & 3; **2 paths** for Map 2 **Tar Pit Canyon** starting from two Volcano Caves and sharing identical control points from the central canyon merge point to the nest).
- At map load, `bakePath(controlPoints, stepPx = 4)`:
  1. Subdivides each centripetal Catmull-Rom segment (`alpha = 0.5`) into 32 micro-segments to compute cumulative arc length.
  2. Resamples at uniform `4px` intervals into `samples: Array<{ x: number; y: number; angle: number }>` plus `totalLength`.
- `samplePath(baked, distance)` performs O(1) index lookup (`i = Math.floor(d / 4)`) with linear interpolation.
- **Fair twin-path targeting:** Every critter exposes `remainingDistance = bakedPath.totalLength - enemy.distance` so towers on Map 2 always prioritize whichever critter is truly closest to the nest across both branches.

### Fixed `1/60s` Timestep & `2x` Speed Consistency (`simulation.ts`)
```ts
const FIXED_DT = 1 / 60;
const MAX_FRAME_DT = 0.05; // Clamp after iOS app backgrounding
const MAX_SUB_STEPS = 4;

// Inside requestAnimationFrame(now):
const frameDt = Math.min((now - lastTime) / 1000, MAX_FRAME_DT);
lastTime = now;

if (phase === 'PLAYING') {
  accumulator += frameDt * speed; // 1x or 2x
  let steps = 0;
  while (accumulator >= FIXED_DT && steps < MAX_SUB_STEPS) {
    stepSimulation(FIXED_DT);
    accumulator -= FIXED_DT;
    steps++;
  }
  if (accumulator >= FIXED_DT) accumulator %= FIXED_DT;
}
stepVisualFX(frameDt); // Screen shake, egg wiggles, Mama T-Rex rescue anim
renderer.render(renderState);
```
- Because `2x` runs **2 fixed `1/60s` ticks** instead of doubling `dt`, fast projectiles never tunnel past Ember Imps, and 120Hz ProMotion iPads run at identical simulation speed to 60Hz devices.

### Anti-Overkill Targeting (`incomingDamage`)
- Each active enemy tracks `hp` and `incomingDamage` (sum of expected damage from in-flight targeted projectiles committed to it).
- Tower targeting picks the in-range, valid-domain (`canTargetAir` / `canTargetGround`) enemy with the **lowest `remainingDistance`** where `enemy.hp - enemy.incomingDamage > 0`. If all in-range enemies are already doomed, the tower holds fire.
- When firing a targeted shot, compute `expectedDmg` (applying `airBonus` and `armor` rule) and add it to `target.incomingDamage`. When the projectile hits or expires, subtract that exact `reservedDmg` (`Math.max(0, enemy.incomingDamage - reservedDmg)`).
- Splash (`ankylo`, `stego`), pierce secondary hits (`ptero` Lv.3), and puddles apply damage directly on impact without reserving `incomingDamage`.

### Zero-GC Object Pools (`pool.ts`)
- Pre-allocated fixed-size arrays with `active: boolean` flags and `acquire() / release()` helpers:
  - `projectiles` (cap 256): darts, goo globs, mortar melons, feathers, cluster sub-pops.
  - `particles` (cap 512): pebble bursts, sparkles, goo drips, explosion rings, confetti.
  - `floatingTexts` (cap 96): `+8`, `STUN!`, `CRIT!`, `+15!`.
  - `puddles` (cap 32): Dilopho Lv.3 lingering 3s slow zones on trail.
  - `amberGems` (cap 96): bouncing tappable Amber Gems.

---

## 4. Complete Gameplay Mechanics

### 6 Hero Dinos & Combat Rules (`data/towers.ts`)
- **Raptor Ranger:** Ground & Air, `armorRule: 'reduced'`. Lv.1 `50` (`12 / 1.8s / 150px`), Lv.2 `45` (`18 / 2.2s / 165px`), Lv.3 `80` (`24 / 2.6s / 180px`, *Double-Shot*: fires twin darts separated by `0.07s` or slight lateral offset).
- **Dilopho Goo:** Ground only, `armorRule: 'reduced'`. Lv.1 `70` (`8 / 0.9s / 140px`, 35% slow `2.0s`), Lv.2 `60` (`12 / 1.0s / 155px`, 45% slow `2.5s`), Lv.3 `100` (`16 / 1.1s / 170px`, 50% slow `3.0s`, *Sticky Puddle*: leaves `3s` `48px` slow puddle on impact).
- **Ankylo Crusher:** Ground only, `armorRule: 'full'`, AOE shockwave slam. Lv.1 `90` (`28 / 0.7s / 115px`, splash `65px`), Lv.2 `75` (`42 / 0.8s / 125px`, splash `75px`), Lv.3 `120` (`60 / 0.9s / 135px`, splash `85px`, *Dizzy Slam*: every 3rd slam stuns non-boss ground critters in splash for `0.8s`).
- **Ptero Sniper:** Ground & Air, `armorRule: 'reduced'`, `+50%` vs Air (Lv.1–2) / `+75%` vs Air (Lv.3). Lv.1 `85` (`30 / 0.8s / 260px`), Lv.2 `70` (`48 / 0.95s / 295px`), Lv.3 `115` (`72 / 1.1s / 330px`, *Feather Pierce*: projectile continues along flight vector for `110px` to pierce 1 additional critter).
- **Stego Mortar:** Ground only, `armorRule: 'full'` (ignores armor), arcing shell to target point. Lv.1 `120` (`45 / 0.45s / 230px`, splash `70px`), Lv.2 `100` (`70 / 0.5s / 250px`, splash `80px`), Lv.3 `150` (`105 / 0.55s / 270px`, splash `90px`, *Cluster Melon*: spawns 3 mini-pops at 45% DMG around impact).
- **Brachio Sun-Tree:** Economy & Support. Drops `20/30/45` Amber Gem every `10s/9s/8s` (active during waves only to prevent pre-wave stalling). Aura grants `+10%/+15%/+20%` fire rate to towers within `130/150/175px` (non-stacking: take highest aura in range). Lv.3 *Golden Harvest* spawns a bonus `+35` Amber Gem on every wave clear.
- **High Ground Pedestal (Map 3):** Pad with `highGround: true` multiplies any placed tower's range by `1.25` (rendered with a glowing golden rune).
- **Sell Refund:** `Math.floor(totalInvestedAmber * 0.8)`.

### 6 Meteor Critters & Boss Logic (`data/enemies.ts`)
- **Tar Blob** (`45 HP`, `55 px/s`, `8 Amber`, `1 Egg`), **Ember Imp** (`28 HP`, `105 px/s`, `9 Amber`, `1 Egg`), **Rock Beetle** (`130 HP`, `42 px/s`, `50%` armor vs `reduced`, `15 Amber`, `1 Egg`), **Pebble Swarm** (`5` units × `18 HP`, `72 px/s`, `3 Amber` each, `1 Egg`), **Ash Bat** (`55 HP`, `78 px/s`, `flying: true`, `12 Amber`, `1 Egg`).
- **Magma Golem (Boss):** `950 HP`, `30 px/s`, `100 Amber`, `3 Eggs`, immune to full stun, slow capped at `50%`.
  - **Entrance (Sec. 9):** On spawn, triggers a `1.0s` ground-shake + low rumble SFX and activates `hud.bossBar`.
  - **Splits:** Tracks `splitMask` for `75%`, `50%`, and `25%` HP thresholds; each crossing spawns `2` Tar Blobs at the Golem's current `pathIndex` and `distance ± 14px`.

### Modes, Waves, Powers, Amber Gems & Hats
- **Sunny Valley vs. Volcano Siege:**
  - *Sunny Valley:* `10` Eggs, `0.8x` critter speed, `+3` Amber passive trickle every `4s` during active waves. If eggs reach `0`, trigger **Mama T-Rex Rescue** (`1.6s` sneeze animation clears all critters on-screen and refills eggs to `3`, never Game Over).
  - *Volcano Siege:* `5` Eggs, `1.0x` critter speed, 1–3 Star rating (`1★` clear, `2★` ≥ 3 eggs, `3★` all 5 eggs).
- **Wave Banner & Early-Call Bonus:**
  - Wave 1 waits for tap (or starts after a gentle `12s` countdown once a tower is placed); subsequent waves auto-start after `12s`. Tapping the Wave Banner launches immediately and awards `+15` Bonus Amber.
  - `nextWaveHasAir` triggers the pulsing wing badge on the banner and sky-blue glow on `ptero` and `raptor` in `BuildWheel`.
- **Expressive Nest Eggs:** Wiggle/cheer for `1.2s` on wave clear; widen eyes and glance nervously whenever any critter is within `220px` of the nest.
- **Active Powers:**
  - **T-Rex Mega Roar (`45s` CD):** `0.9s` T-Rex head peek + shake + synth roar; stuns non-boss critters `2.0s` (slows boss `50%` for `2.0s`) and pushes all critters back `95px` along their path (clamped `>= 0`).
  - **Ptero Berry Shower (`60s` CD):** Pterodactyl flock swoops across screen over `1.4s`, dropping `6` tappable Amber Gems (`+10` Amber each) inside safe playfield bounds.
- **Amber Gems:** Bounce onto the ground from popped critters, Brachio trees, and Berry Showers. Tap or swipe within `40px` logical radius to collect with rising C-major pentatonic marimba chime (`combo` resets after `1.2s` idle). After `6.0s` uncollected, magnetize smoothly into the top-left Amber bank.
- **Persistence & Silly Hat Unlocks (`storage.ts`):**
  - Key: `dino_nest_defense_save_v1` (wrapped in `try/catch` for Private Browsing).
  - Schema: `{ version: 1, stars: Record<MapId, number>, sunnyCleared: MapId[], unlockedHats: HatId[], equippedHat: HatId | null, muted: boolean }`.
  - **Unlock Rules (Sec. 9):**
    - Sunny Valley clears immediately unlock starter hats: Map 1 → `party_hat`, Map 2 → `pixel_shades`, Map 3 → `pirate_bandana`.
    - Volcano Siege cumulative stars unlock all 5 hats: `1★` `party_hat`, `3★` `pixel_shades`, `5★` `viking_helmet`, `7★` `pirate_bandana`, `9★` `golden_crown`.
    - `equippedHat` renders atop every Hero Dino in `renderer.ts`.

---

## 5. Responsive Framing, Touch Priority, Lifecycle & PWA

### `1280×720` Safe World inside `1600×960` Bleed (`renderer.ts`)
- Canonical coordinates place the playable safe zone at `x: [0, 1280]`, `y: [0, 720]`. Decorative jungle/river/volcano bleed extends across `x: [-160, 1440]`, `y: [-120, 840]` (`1600 × 960` total).
- On resize (`ResizeObserver` on root container):
  - `dpr = Math.min(window.devicePixelRatio || 1, 2)`
  - `scale = Math.min(cssW / 1280, cssH / 720)`
  - `offsetX = (cssW - 1280 * scale) / 2`, `offsetY = (cssH - 720 * scale) / 2`
  - Every frame applies `ctx.setTransform(scale * dpr, 0, 0, scale * dpr, offsetX * dpr, offsetY * dpr)`.
  - Result: iPad (`4:3`) reveals top/bottom jungle bleed; iPhone (`19.5:9`) reveals left/right bleed; zero pads or paths are ever cropped.
- **Transparency Rule (Sec. 9):** Keep `<canvas>` transparent by default in CSS (never set a global opaque background on `canvas`).

### Unified Pointer Events & Hit Priority
- Bind `pointerdown`, `pointermove`, `pointerup`, `pointercancel` on `<canvas>` with `setPointerCapture`.
- Convert `(clientX, clientY)` to logical `(wx, wy)` via inverse transform: `wx = (clientX - rect.left - offsetX) / scale`.
- **Hit Priority on `pointerdown`:**
  1. **Amber Gems (`40px` radius):** Collect immediately, enter `isSwipingGems = true`, **stop propagation** (never opens a pad underneath).
  2. **Build Pads (`46px` radius):** Select pad, compute screen anchor `(rect.left + offsetX + pad.x * scale, rect.top + offsetY + pad.y * scale)`, emit `HudSnapshot` so `BuildWheel` opens clamped inward to safe-area margins (`[wheelRadius + 16 + safeLeft, cssW - wheelRadius - 16 - safeRight]`, same vertically).
  3. **Empty ground:** Dismiss open `BuildWheel`.
- **On `pointermove` (while down):** Sweep-collect any Amber Gems within `40px` logical radius without triggering build pads.

### Lifecycle, Safari Locks & PWA
- **`visibilitychange`:** When `document.hidden`, auto-pause active simulation and call `audio.suspend()`. On return, remain paused so kids never lose eggs while switching apps; resume `AudioContext` on next tap.
- **Safari Gesture Locks (`index.css`):** `touch-action: none`, `user-select: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`, `overscroll-behavior: none`, `height: 100dvh`, and `env(safe-area-inset-*)` on all HUD edge bars.
- **Portrait Phone Nudge:** `RotateOverlay.tsx` activates on narrow portrait viewports (`max-width: 900px` and `orientation: portrait`).
- **Service Worker (`public/sw.js`):** **Network-first with cache fallback** for `req.mode === 'navigate'` (HTML), **cache-first** for hashed static assets (`/assets/*`). Register cleanly from `main.tsx` with relative `./sw.js`.

---

## 6. Clean Code Standards & M1–M4 Verification Gates

- **Hygiene:** Everything lives inside `/workspace/code/dino-nest-defense/` with zero clutter or unused files. Strict TypeScript (`strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`), zero `any`.
- **Lean Comments:** Comment only non-obvious invariants (arc-length LUT lookup, `2x` fixed-step loop, `incomingDamage` reservation, gem-over-pad hit priority, SW network-first rule).
- **Verification Gates:**
  - **M1:** Arc-length splines (including Map 2 twin merge), `1x`/`2x` fixed timestep with zero tunneling, build pads, radial wheel, Raptor/Dilopho/Ankylo, 3 critters, wave loop, Egg counter.
  - **M2:** All 6 Hero Dinos (Lv.1–3 visuals + perks), all 6 critters + Magma Golem entrance shake/splits/boss bar, hit flashes, squash-and-stretch, upgrade bounce/pad shimmer, expressive eggs, Web Audio SFX.
  - **M3:** All 3 maps + Map 3 High Ground `+25%`, Sunny Valley (Mama T-Rex Rescue + starter hats) vs Volcano Siege (3-star), tappable/magnetizing Amber Gems, T-Rex Mega Roar, Ptero Berry Shower, Trophy Cave + `localStorage`.
  - **M4:** `1280×720`/`1600×960` bleed framing, clamped Radial Wheel on iPad `4:3` & iPhone `19.5:9`, `RotateOverlay`, `visibilitychange` auto-pause, `sw.js` network-first HTML + PWA manifest/icons, Playwright smoke checks, clean `npm run build`.
