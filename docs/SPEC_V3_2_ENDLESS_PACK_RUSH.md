# Dino Nest Defense v3.2 — Endless Pack Rush, Procedural Valley Builder & Boss Boosts

## 1. Goals
Bring the replayability of Classic Mode's Endless Expedition into **Dino Pack Rush**, supercharged with:
1. **Procedural Valley Generator ("Valley Builder"):** Deterministic seeded generator creating fresh, playable `1400×900` open valleys across all **5 biomes** (Sunny Meadow, Jungle River, Volcano, Ice Age Glacier, Misty Dino Swamp) with 2, 3, or 4 approach passes, canyon walls/rivers, Barricade choke points, Dino Caves, and Tower/Berry pads.
2. **Quick Valley Customizer:** Kid-friendly **Biome** picker (Random or any of the 5 biomes) + **Passes** picker (`2`, `3`, or `4` lanes) + live visual mini-map preview + **🎲 New Valley** reroll button.
3. **Daily Valley & `∞ Keep Going!`:** A deterministic local-date `YYYY-MM-DD` **Daily Valley** (with Daily Best Wave tracking) AND an **`∞ Keep Going!`** button after winning any of the 3 handcrafted valleys (Clover Valley, Twin-Bridge Basin, Crater Fortress).
4. **Infinite Scaling Siege Waves:** Endless waves scaling swarm count, speed, armor (Rock Beetles), flyers (Ash Bats), and **Magma Golem** boss sieges every 5th wave (Wave 5, 10, 15, ...), with Best Endless Wave saved.
5. **Boss-Clear Power-Up Cards (Every 5 Waves):** After clearing every 5th-wave Magma Golem in Endless / Keep Going runs, show **3 big, kid-friendly visual Dino Boost cards** so players choose 1 permanent stacking upgrade for the run (keeping Wave 15, 25, 40+ exciting even after all pads hit Lv.3).

---

## 2. Procedural Valley Generator (`src/game/packRush/proceduralValley.ts`)
- **Deterministic PRNG:** Reuse the same Mulberry32 seeded PRNG pattern used in Classic Endless (`proceduralMap.ts`).
- **Inputs:** `{ seed: number, biome?: PackRushBiome | 'random', laneCount?: 2 | 3 | 4 | 'random', isDaily?: boolean }`.
- **5 Biomes:**
  - `sunny` (Sunny Meadow — bright emerald grass, wildflowers, tan canyon cliffs)
  - `jungle` (Jungle River — deep moss, sparkling river & wooden bridges, vine rocks)
  - `volcano` (Volcano — basalt ash ground, glowing lava fissures, dark crater walls)
  - `glacier` (Ice Age Glacier — crisp snowfields, frozen cyan ice ridges & crevices)
  - `swamp` (Misty Dino Swamp — muted sage turf, glowing bog pools, mossy boulders)
- **Guaranteed Playable Topology (`1400×900` logical world):**
  - **Nest Placement:** Centered or center-south (`x ∈ [620..780]`, `y ∈ [450..620]` for 2–3 lanes; centered `[700, 460]` for 4 compass lanes) with generous clear walking radius (`>= 130px`) around the Nest.
  - **2, 3, or 4 Approach Passes:** Spawn portals placed cleanly on distinct outer canyon edges with natural funnel corridors (rock/river obstacles) that narrow into 1 **Barricade choke point** per lane (`2–4` Barricades).
  - **Balanced Pad Placement (Zero overlaps, zero stuck paths):**
    - `2` lanes → 2 Barricades, 2–3 Dino Caves, 6–7 Outpost Pads (Ptero Watchtower, Stego Rock-Slinger, Amber Berry Patch).
    - `3` lanes → 3 Barricades, 3 Dino Caves, 8 Outpost Pads.
    - `4` lanes → 4 Barricades, 4 Dino Caves, 9–10 Outpost Pads.
    - Nest Lv.1 → Lv.2 → Lv.3 unlock rings assigned cleanly by distance from Nest (`ring: 1 | 2 | 3`) so starter pads are immediately usable on Wave 1 and outer pads unlock as the Nest upgrades.
  - **Invariant Validation + Safe Fallback:** Verify minimum clearance between every pad, obstacle, and lane waypoint so invaders and rushing soldiers never get stuck; guarantee high seed diversity (e.g., 50/50 distinct valid layouts on random seeds without collapsing to one static fallback).
- **Daily Valley Seed:** Deterministic local-date `YYYY-MM-DD` hash (distinct salt from Classic Daily so both feel fresh) with preset biome/lanes derived from the date.

---

## 3. Infinite Scaling Siege Waves (`src/game/packRush/endlessSiege.ts`)
- **Seamless Wave Generator (`getEndlessSiegeWave(waveNumber, laneIds, mode)`):**
  - Waves 1–4 ramp smoothly from Tar Blobs & Ember Imps into Rock Beetles (Wave 2+) and Ash Bats (Wave 3+), activating 1–2 lanes early and scaling up to all lanes by Wave 5+.
  - **Every 5th Wave (5, 10, 15, ...):** **Boss Siege** featuring `Math.min(4, 1 + Math.floor((wave - 5) / 10))` **Magma Golems** (with HP scaling gently per boss tier) + escort swarm across multiple lanes.
  - **Smooth Post-Wave-10 Scaling:** Invader count caps at a safe performance ceiling (`<= 95` total invaders per wave, staggered spawn cadence) while HP & Amber rewards scale smoothly so iPad/iPhone Safari stays locked at **60 FPS**.
  - **Handcrafted `∞ Keep Going!`:** When a player beats the final wave of Clover Valley (Wave 8), Twin-Bridge Basin (Wave 10), or Crater Fortress (Wave 12), the Victory modal offers **`∞ Keep Going!`** alongside Replay / Next Valley. Clicking `∞ Keep Going!` transitions that exact valley + all built pads & Nest level seamlessly into Endless Siege Wave `N + 1` (triggering Boss Boosts on every 5th wave thereafter!).

---

## 4. Boss-Clear Power-Up Cards (Every 5 Waves)
- Whenever the player clears a **5th-wave Boss Siege** (Wave 5, 10, 15, ...) in Endless Valley, Daily Valley, or `∞ Keep Going!`, pause cleanly into **Payday** and present **3 distinct, zero-reading visual Dino Boost cards** (drawn deterministically/cleanly from a 6-boost pool) to pick **1 permanent stacking upgrade** for the rest of that run:
  1. **Turbo Spawns:** `-18%` Nest & Cave soldier spawn interval (stacks multiplicatively, floored at `0.35s` so the 48-unit pool stays crisp).
  2. **Mega Pop:** `+25%` soldier pop-on-contact burst damage (including Trike & Rex AOE).
  3. **Iron Barricades:** `+35%` max HP on all Barricades (and instant full repair).
  4. **Hyper Dash:** `-1.2s` Dino Dash cooldown (floored at `1.8s`) & `+35%` Dash tail-slam knockback damage.
  5. **Super Towers:** `+25%` attack rate on all Ptero Watchtowers, Stego Rock-Slingers, and Nest Defender Slingers.
  6. **Amber Fever:** `+30%` bonus Amber coins from Berry Patches and enemy coin drops.
- Show compact active **Boost Badges** (icon + `×N` stack count) subtly in the Pack Rush HUD so players can admire their overpowered build!

---

## 5. Persistence, Technical & Release Standards
- **Backward-Compatible `storage.ts` (`dino-nest-defense:v1:save`):**
  - Add `packRushBestEndlessWave: number` (non-negative clamped int, default `0`) and `packRushDailyBest: { date: string; wave: number } | null` (validated `YYYY-MM-DD` date + clamped int wave, default `null`).
  - Existing v1/v2/v3/v3.1 saves load untouched with zero data loss.
- **Zero new runtime deps** (`react` & `react-dom` only), strict `<meta>` CSP, `no-referrer`, Safari 13+ / `es2019` target, zero `ctx.roundRect()`, zero CSS `inset:`, `100%`/`100vh`/`100dvh`, transparent `<canvas>`, `public/sw.js` bumped from `dino-nest-defense-v5` → `dino-nest-defense-v6`.
- **Unit Tests:** Add `tests/packRushEndless.test.ts` verifying:
  - Deterministic seeded valley generation & high diversity across 50 random seeds (zero pad/obstacle overlaps, all lanes valid, Nest rings 1–3 present, all 5 biomes & 2/3/4 lane counts supported).
  - Infinite wave scaling, 5th-wave Magma Golem boss cadence, and safe wave spawn ceiling.
  - Boss-Clear Power-Up card selection & stacking effects (Turbo Spawns floor, Mega Pop, Iron Barricades, Hyper Dash floor, Super Towers, Amber Fever).
  - `∞ Keep Going!` continuation from handcrafted valley Victory without losing built pads.
  - Backward-compatible `storage.ts` save/load for `packRushBestEndlessWave` & `packRushDailyBest`.
  - All 46 existing tests remain 100% green.
