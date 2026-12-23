# Dino Pack Rush (v3) — Technical Architecture Blueprint

Pragmatic technical blueprint for **Dino Pack Rush** inside `/workspace/code/dino-nest-defense/`. Isolates the action-defense simulation in `src/game/packRush/` while reusing Classic TD's vector dino art, Silly Hats, Web Audio synth, object pools, and iOS Safari PWA foundation—with zero new runtime dependencies and zero regressions on the 30 existing v1/v2 tests.

---

## 1. Module Breakdown & Shared Reuse

### New Pack Rush Modules (`src/game/packRush/`)
Zero React imports inside `src/game/packRush/*`. All 60 FPS state stays outside React; `PackRushEngine` emits a discrete `PackRushHudSnapshot` only when UI values change.

```text
src/game/packRush/
├── types.ts              # ValleyId, PadKind, HeroState, PackUnit, SwarmInvader, CoinEntity, HudSnapshot
├── constants.ts          # 1400x900 world, CELL_SIZE=48, 12 coins/s drain, Cave/Outpost/Nest/Invader tables
├── maps.ts               # 3 valleys (Clover Valley, Twin-Bridge Basin, Crater Fortress), lanes, obstacles, waves
├── hero.ts               # Floating thumbstick + Tap-to-Run, auto-attack, Dino Dash (5s), Rally Whistle (8s), magnet
├── flock.ts              # SpatialHashGrid (48px cells, O(n) separation) + choke-point waypoint/flow steering
├── buildPads.ts          # Step-to-Build coin-drain state machine, Nest Lv.1-3 unlocks, Caves, Outposts, auto-rebuild
├── siegeDirector.ts      # Prep -> Siege -> Payday loop, Danger Arrows, Smart Prep glow, Battle Horn, Mama T-Rex rescue
├── packRushEngine.ts     # Fixed 1/60s loop, pooled entities, pointer dispatch, visibilitychange pause, HUD bridge
└── packRushRenderer.ts   # High-DPI transparent Canvas, iPad/iPhone smart camera, day/sunset shift, runes, hats, glow-up
```

### Shared Reuse from Classic TD (~75% Shared Foundation)
| Existing Module | Reused In Pack Rush |
| :--- | :--- |
| `src/game/drawCharacters.ts` | Vector dino bodies (Raptor, Trike, Rex, Ptero, Stego), Meteor Critters, and `drawHat()` for Shared Silly Hats. |
| `src/game/audio.ts` | `SoundEngine` extended with 5 lightweight Web Audio cues: `playCoinTick(step)`, `playBuildPop()`, `playBattleHorn()`, `playRallyWhistle()`, `playDinoDash()`. |
| `src/game/canvasPaths.ts` | `drawRoundRect()` used for all rounded badges/bars/pads (never `ctx.roundRect()`). |
| `src/game/pool.ts` | `ObjectPool<T>` for projectiles (160), particles (384), floating texts (64), and bouncing Amber Coins (160). |
| `src/game/observeResize.ts` | Safari-safe resize observation for `<canvas>`. |
| `src/game/storage.ts` & `data/hats.ts` | Shared `dino-nest-defense:v1:save` persistence, mute state, and Trophy Cave `equippedHat`. |

### React UI Surface (`src/components/` & `src/App.tsx`)
- **`TitleScreen.tsx`:** Clean 2-card mode selector (**Classic Defense** vs **Pack Rush**); Classic flows (Campaign + Endless Expedition) stay untouched.
- **`PackRushValleySelect.tsx`:** 3 valley cards (Clover Valley, Twin-Bridge Basin, Crater Fortress), **Sunny Stampede** vs **Volcano Siege** toggle, and per-valley star badges.
- **`PackRushHUD.tsx`:** Top-left Amber Coins + Nest HP bar; Top-center Wave pill (`Wave 3 / 8`) + Prep/Siege badge + Boss HP bar; Top-right Mute & Pause; Bottom-right tactile **Dino Dash (`5s`)**, **Rally Whistle (`8s`)**, and pulsing **Battle Horn** (visible in Prep).
- **`App.tsx`:** Mounts either Classic `GameSimulation` or `PackRushEngine` based on active mode; cleans up cleanly on mode switch.

---

## 2. Spatial Hash Grid, Flow Steering & Smart Camera (`flock.ts`, `packRushRenderer.ts`)

### `SpatialHashGrid` (`cellSize = 48px`, `O(n)` Separation)
- World `1400 × 900` maps to a fixed `30 × 19` (`570` cells) flat grid.
- **Zero per-frame allocation:** Each cell stores a reusable numeric index array plus a `cellStamp: Int32Array(570)` generation counter. `grid.clear()` simply increments `currentStamp` (`O(1)`).
- Every fixed `1/60s` tick:
  1. Insert all alive invaders (`<= 85`), pack dinos (`<= 28`), and the Alpha Hero into their grid cell (`cx = clamp(floor(x / 48), 0, 29)`, `cy = clamp(floor(y / 48), 0, 18)`).
  2. For each ground unit, iterate only the `3 × 3` adjacent cells and apply soft pairwise circle-separation pushes when `dist < rA + rB` (scaled by `0.45` so brawls feel bouncy, never jittery).
  3. Flying `ash_bat` units separate only against other flyers, keeping ground collisions completely unobstructed.
- Runs in `< 0.8ms` for `100+` units on mobile Safari.

### Choke-Point Waypoint Steering & Obstacle Avoidance (`maps.ts`, `flock.ts`)
- Each valley (`1400 × 900`) defines:
  - `obstacles`: static canyon rock circles/rounded-rects and river segments (with passable wooden bridge rects on Twin-Bridge Basin).
  - `lanes`: `2` lanes (Clover Valley), `3` lanes (Twin-Bridge Basin), `4` compass lanes (Crater Fortress). Each lane defines a cliff `entryPos`, `dangerArrowPos`, and ordered `waypoints: Vec2[]` funneling cleanly through choke points to the `nestPos`.
- **Unit Navigation Rules:**
  - **Ground Invaders:** Follow lane waypoints toward the Nest, switching to local target pursuit within `140px` per role:
    - `tar_blob`: nearest Pack Dino or live Barricade → Nest.
    - `ember_imp`: tries to slip past melee (`60px` aggro) toward Outpost Towers → Nest.
    - `rock_beetle`: prioritizes live Barricades (`2x` siege damage) → Nest.
    - `magma_golem` (Boss): marches directly down lane, smashes Barricades, spawns `3` Tar Blobs at `75%`, `50%`, and `25%` HP thresholds (`splitMask`).
  - **Flying `ash_bat`:** Ignores obstacles, Barricades, and ground Pack Dinos; flies directly toward nearest Watchtower/Slinger or Nest.
  - **Friendly Pack Dinos:** Station near their Cave's rally choke point; intercept nearest ground invader within `260px` (or follow Alpha Hero for `8s` during **Rally Whistle**). **Barricade Leap:** When a friendly pack dino crosses a live Barricade's bounding box, it is never blocked—it triggers a `0.35s` visual jump arc right over the wall.
  - **Obstacle Push-Out:** After velocity integration, resolve unit circles against static valley obstacles and world margins (`[28, 1372] × [28, 872]`) so no unit ever snags on a corner.

### Smart Camera Framing (`packRushRenderer.ts`)
- Base logical world: `1400 × 900`, `dpr = Math.min(window.devicePixelRatio || 1, 2)`, transparent `<canvas>`.
- Compute `overviewScale = Math.min(cssW / 1400, cssH / 900)`.
- **iPad / Desktop (`cssW >= 900` or `overviewScale >= 0.62`):** Render full valley overview at `overviewScale` with a subtle `±3%` pan bias toward the Alpha Hero.
- **iPhone / Compact Screens (`overviewScale < 0.62`):** Zoom to `camScale = Math.max(overviewScale, 0.72)` and smoothly follow the Alpha Hero via frame-rate-independent damped lerp (`1 - Math.exp(-8 * dt)`), clamped to `[0, 1400] × [0, 900]`.
- **Edge-Pinned Danger Arrows:** During Prep & Siege, any cliff `dangerArrowPos` outside the current camera viewport projects onto the visible screen edge (`margin = 38px + safeArea`) pointing toward the off-screen lane entrance.

---

## 3. Step-to-Build State Machine, Caves & Auto-Rebuild (`buildPads.ts`)

### Pad States & Nest Unlock Gating
```ts
export type PadKind = 'nest' | 'cave' | 'ptero_tower' | 'stego_slinger' | 'barricade' | 'berry_patch';
export type PadStatus = 'LOCKED' | 'EMPTY' | 'BUILT' | 'DESTROYED';
```
- **Unlock Gating:** Every pad specifies `unlockNestLevel: 1 | 2 | 3`. Pads remain `'LOCKED'` (dimmed stone silhouette) until the Main Golden Egg Nest reaches that level (`Lv.1 → Lv.2` at `40 Amber` unlocks outer ring; `Lv.2 → Lv.3` at `70 Amber` unlocks elite Cave/Tower pads).
- **Coin-Drain Loop (`12 coins/sec`):**
  - When Alpha Hero stands within `pad.radius + 22` of an unlocked pad that is `EMPTY` or upgradeable (`level < 3`), and `heroCoins > 0`:
    - `drainAccumulator += 12 * dt`.
    - For each whole coin drained: decrement `heroCoins`, increment `pad.paidCoins`, spawn a golden coin-stream arc from Hero to Pad, and play `audio.playCoinTick(step)` climbing `C5 → G5`.
    - Leaving the pad pauses the ring cleanly; `pad.paidCoins` stays banked in the pad so kids never lose coins.
    - When `pad.paidCoins >= pad.nextCost`: advance `pad.level` (`0 → 1 → 2 → 3`), set `status = 'BUILT'`, restore `hp = maxHp`, reset `paidCoins = 0`, trigger pop bounce (`scale 0.4 → 1.15 → 1.0`) + dust puff + `audio.playBuildPop()`.
- **Dino Caves (`Lv.1 Raptor Den`, `Lv.2 Triceratops Cave`, `Lv.3 Alpha Rex Lair`):**
  - Sunny Stampede adds `+1` bonus Raptor to every built Cave.
  - Each knocked-out pack dino poofs into dizzy stars and pushes a `5.0s` slot onto `cave.respawnTimers[]` (rendered as a radial progress arc above the cave entrance). When a timer hits `0`, a fresh dino sprints out.
- **Wave-Clear Auto-Heal & Free Auto-Rebuild:**
  - Transitioning `SIEGE → PAYDAY` heals all surviving pack dinos to `100% HP`, immediately respawns all knocked-out squad members (`respawnTimers = []`), and pops every `'DESTROYED'` Barricade and Outpost back to `'BUILT'` at `100% HP` for free.

---

## 4. All 5 Approved Enhancements (Section 10 Contracts)

1. **Shared Silly Hats + Alpha Hero Glow-Up:**
   - `packRushRenderer.ts` reads `save.equippedHat` and calls shared `drawHat()` atop both the Alpha Hero and every friendly Pack Dino.
   - Nest level drives Alpha Hero visual tier & power: `Lv.1` base (`1.0x` DMG), `Lv.2` larger silhouette + golden crest + subtle warm ground aura (`1.25x` DMG + 1 Nest Defender Slinger), `Lv.3` radiant golden crown + pulsing heroic aura (`1.5x` DMG + 2 Nest Defender Slingers).
2. **Dino Dash (`5s` Cooldown):**
   - Triggered via bottom-right **Dino Dash** button (or `Space` on desktop).
   - Launches a `0.26s` burst at `540 px/s` along the active thumbstick or hero facing vector, grants invulnerability during the dash, collects all coins touched along the path, and delivers a `95px` radial tail-slam (`28 DMG` + `110px` knockback impulse) to nearby invaders.
3. **Smart Prep-Phase Pad Glow:**
   - Each pad in `maps.ts` declares `laneIds: number[]` listing which approach lanes it defends.
   - During `PREP`, `siegeDirector` exposes `nextWaveLaneIds: number[]` matching the red cliff Danger Arrows. Any unlocked, affordable (`coins >= nextCost - paidCoins`) pad intersecting `nextWaveLaneIds` pulses with a warm gold highlight ring.
4. **Payday Coin Sweep:**
   - On `SIEGE → PAYDAY`, set `hero.paydayMagnetTimer = 4.0` (doubles coin magnet radius: `220px` Volcano / `330px` Sunny) while Amber Berry Patches erupt with wave-clear coin fountains.
   - Tapping the **Battle Horn** (or stepping on the central Rally Stone) sets `coin.vacuuming = true` on every active coin on the valley floor, pulling all remaining coins straight into the Hero with rapid rising chimes as the Siege begins.
5. **Clear Ground Runes on Empty Pads:**
   - Every `'EMPTY'` unlocked pad renders a crisp procedural silhouette rune (`cave` arch, `ptero_tower` wing/bow, `stego_slinger` boulder, `barricade` timber gate, `berry_patch` berry cluster) plus a high-contrast Amber coin pill showing exact remaining cost (`nextCost - paidCoins`) right on the pad.

---

## 5. Persistence (`storage.ts`) & Unit Test Plan

### Backward-Compatible `localStorage` (`dino-nest-defense:v1:save`)
- Keep `STORAGE_KEY = 'dino-nest-defense:v1:save'` unchanged.
- Extend `SaveData` in `src/game/types.ts`:
  ```ts
  export type ValleyId = 'clover_valley' | 'twin_bridge_basin' | 'crater_fortress';

  // Added to SaveData:
  packRushStars: Record<ValleyId, number>;   // 0..3 per valley (Volcano Siege)
  packRushSunnyCleared: ValleyId[];          // Valleys cleared in Sunny Stampede
  ```
- `sanitizeSaveData(raw)` defaults missing v3 keys to `{ clover_valley: 0, twin_bridge_basin: 0, crater_fortress: 0 }` and `[]`, preserving 100% of existing v1/v2 data (`stars`, `sunnyCleared`, `unlockedHats`, `equippedHat`, `muted`, `bestEndlessWave`, `dailyBestWave`) and keeping `getTotalStars()` unchanged so existing storage tests stay green.
- Add `recordPackRushResult(save, valleyId, difficulty, stars)` helper in `storage.ts`.

### Unit Test Plan (`tests/packRush.test.ts`)
Keep all **30 existing tests** (`path`, `simulation`, `storage`, `proceduralMap`, `endlessWaves`) 100% green, and add `tests/packRush.test.ts` verifying:
1. **Spatial Hash & Flock Separation:** `85+` invaders + `20` pack dinos separate cleanly in `O(n)` with zero `NaN`s, zero out-of-bounds leaks, and friendly Barricade leap-over.
2. **Step-to-Build & Nest Gating:** `12 coins/sec` drain rate, partial-deposit persistence on leave, Nest Lv.1→2→3 pad unlock gating, and upgrade pop.
3. **Caves & Auto-Rebuild:** `5s` mid-wave Cave respawn timers, wave-clear 100% heal + instant respawn, and free Barricade/Outpost auto-rebuild.
4. **Siege Director & Enhancements:** `PREP → SIEGE → PAYDAY` loop, Smart Prep `laneIds` glow matching, Payday `4s` 2x magnet, Battle Horn full-map coin vacuum, Dino Dash `5s` CD + knockback + coin sweep, and Sunny Stampede Mama T-Rex rescue.
5. **Save Migration:** Legacy v1/v2 JSON payloads load cleanly with defaulted `packRushStars` and `packRushSunnyCleared`.

---

## 6. Strict Constraints & Release Gates

- **Dependencies & CSP:** Runtime deps stay strictly `react` and `react-dom`; zero external scripts/fonts/CDNs; `<meta>` CSP unchanged.
- **Safari 13+ / iPadOS (`es2019` / `safari13`):** No `ctx.roundRect()` (use `drawRoundRect`), no `inset:`, `100%`/`100vh` fallbacks before `100dvh`, transparent `<canvas>`, no `Array.prototype.at` / `Object.hasOwn` / `replaceAll`.
- **Service Worker (`public/sw.js`):** Bump `CACHE_NAME` to `'dino-nest-defense-v4'` (network-first for `navigate`, cache-first for hashed `/assets/*`).
- **Verification:** `npm run build` + `npm test` green with zero TypeScript/lint errors before Dual Gate (QA + DevOps & Security).
