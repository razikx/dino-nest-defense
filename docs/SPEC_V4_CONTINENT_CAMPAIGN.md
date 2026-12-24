# Dino Nest Defense v4.0 — Continent 1: Pangaea Prime (100-Level Campaign for Classic Defense & Dino Pack Rush)

## 1. Vision & Scope
Expand both **Classic Defense** and **Dino Pack Rush** from 3 standalone maps into a **100-Level Progressive Campaign** organized by **Continents**, while preserving Endless Expedition / Daily Expedition (Classic) and Endless Valley Builder / Daily Valley (Pack Rush) right alongside the Campaign.

- **Continent 1: Pangaea Prime (Levels 1–100)** — live in v4.0 for **both** Classic Defense and Dino Pack Rush.
- **Future-Proof Continent Architecture:** Data structures, UI continent switcher, and save schema are keyed by `continentId` (`'pangaea-1'`), with a clean locked **"Continent 2 — Coming Soon (Levels 101–200)"** preview card so future 100-level continents plug in with zero rewrite.

---

## 2. Continent 1 Structure: 5 Regions × 20 Levels = 100 Levels

Each 100-level Continent is divided into **5 themed Regions of 20 levels** matching our 5 biomes, so browsing on iPad/iPhone is effortless and joyful:

| Region | Levels | Biome | Difficulty & Identity |
| :--- | :--- | :--- | :--- |
| **1. Sunny Meadows** | `1 – 20` | `sunny` | **Beginner / Easy:** Gentle intro, shorter wave counts (5→7), 2 passes (Pack Rush) / gentle curves (Classic). Level 1 uses the iconic handcrafted starter (**Sunny Valley** in Classic / **Clover Valley** in Pack Rush) tuned as an approachable Level 1! |
| **2. Jungle Rivers** | `21 – 40` | `jungle` | **Early Intermediate:** Introduces 3 passes / river bridges (**Jungle River** / **Twin-Bridge Basin** as signature Region 2 opener at Level 21), steady Ash Bat & Rock Beetle waves. |
| **3. Misty Dino Swamp** | `41 – 60` | `swamp` | **Intermediate:** Armored Beetle marches, multi-wave mixes, tighter Amber pacing. |
| **4. Ice Age Glacier** | `61 – 80` | `glacier` | **Advanced:** Fast Ember Imp rushes, Sky Raids, brisk multi-lane pressure. |
| **5. Volcano Core** | `81 – 100` | `volcano` | **Master / Challenge:** 4-pass fortresses (**Volcano Crater** / **Crater Fortress** as signature Region 5 opener at Level 81), Twin/Triple Magma Golem sieges, culminating in the epic **Level 100 Continent Finale**! |

### Curated Deterministic Levels & Signature Handcrafted Anchors
- **Every single level (`1..100`) is deterministic and repeatable** — Level 14 in Classic (and Level 14 in Pack Rush) always generates the exact same map/valley layout, wave script, and stage twist for every player via a fixed per-level seed (`continentId + mode + levelNumber`).
- **Signature Handcrafted Maps Preserved:**
  - Classic: Level 1 = `meadow` (Sunny Valley), Level 21 = `jungle` (Jungle River), Level 81 = `volcano` (Volcano Crater); all other 97 levels use the deterministic `proceduralMap.ts` generator locked to the Region's biome with progressive track complexity.
  - Pack Rush: Level 1 = `clover` (Clover Valley), Level 21 = `basin` (Twin-Bridge Basin), Level 81 = `crater` (Crater Fortress); all other 97 levels use the deterministic `proceduralValley.ts` generator locked to the Region's biome and progressive pass count (`2` in R1, `2–3` in R2–R3, `3–4` in R4, `4` in R5).

---

## 3. Progressive Difficulty Curve, Boss Milestones & Stage Twists

### 3.1 Smooth 1 → 100 Difficulty Scaling
- **Wave Count:** Starts breezy (`5` waves on Level 1–5, `6` on 6–15, `7` on 16–30, `8` on 31–55, `9` on 56–80, `10` on 81–99, `12` on Level 100 Finale) so early levels feel quick and rewarding for a 7-year-old while late levels feel epic.
- **Enemy HP, Speed & Composition:** Smooth continuous ramp across Levels 1–100 (capped safely for 60 FPS on iPad/iPhone: Classic max critters/wave bounded, Pack Rush `<= 95` invaders/wave and `MAX_ACTIVE_INVADERS = 88`).
- **Boss Milestones:**
  - **Every 10th Level (`10, 30, 50, 70, 90`):** **Mini-Boss Stage** (guaranteed Magma Golem finale with bonus Amber).
  - **Every 20th Level (`20, 40, 60, 80`):** **Region Boss** (tougher Magma Golem / Twin Golems + dramatic boss badge).
  - **Level 100:** **Continent 1 Finale** (epic multi-Golem siege + celebratory Continent Crown unlock!).

### 3.2 Fun Stage Twists (Zero Clutter, High Variety)
Select levels carry a single readable visual Twist Tag shown on the Level Node & Victory/Prep banner:
- **🦇 Sky Raid:** Extra flying Ash Bats (teaches Ptero Sniper / Ptero Watchtower).
- **🛡️ Beetle March:** Heavy armored Rock Beetle waves (teaches Stego Splasher / Stego Rock-Slinger & Trike/Rex pop).
- **⚡ Imp Stampede:** Fast Ember Imp swarms (teaches Raptor / Barricades / Dino Dash).
- **💰 Amber Rush:** Bonus `+30%` Amber drops & rich waves (fun breather/power-trip stages!).
- **🔥 Boss Siege:** Mini-Boss / Region Boss / Continent Finale stage.

---

## 4. Progression, Unlocking & Milestone Rewards
- **Separate Campaign Progress per Game Mode:** Classic Defense (`classic`) and Dino Pack Rush (`packRush`) each track their own 1–100 level progression and 1–3 Star ratings per level.
- **Unlocking:**
  - Level 1 starts unlocked; beating Level `N` (on either **Sunny/Kid Mode** or **Volcano/Challenge Mode**) unlocks Level `N + 1`.
  - **Existing Player Migration:** Players who already beat maps in v1–v3.3 keep all their existing stars/hats untouched; if they already completed all 3 original maps in a mode, automatically unlock up to Level 5 (or keep Level 1 + migrated stars on Levels 1, 21, 81) cleanly without losing any prior data!
  - **Optional Kid-Friendly Region Jump / Next Level Flow:** Victory modal features a big **`Next Level (Lv. N+1) →`** button right alongside **`∞ Keep Going!`** and **Replay** so kids can breeze from Level 1 → 2 → 3 seamlessly!
- **Milestone Silly Hat / Trophy Unlocks (Shared Trophy Cave!):**
  - Add 5 new celebratory **Campaign Milestone Hats** (rendered procedurally via existing `drawSillyHat`, zero external assets) unlocked by reaching key Campaign milestones in *either* Classic or Pack Rush:
    - **Level 10:** `explorer_pith` (Dino Explorer Helmet)
    - **Level 20:** `jungle_leaf` (Jungle Leaf Crown)
    - **Level 40:** `swamp_frog` (Swamp Frog Hat)
    - **Level 60:** `glacier_beanie` (Ice Age Beanie)
    - **Level 80:** `volcano_visor` (Lava Knight Visor)
    - **Level 100:** `pangaea_crown` (Continent 1 Golden Crown — glowing jewel crown!)
  - All existing Silly Hats remain 100% preserved and unlockable as before.

---

## 5. UX & Continent Campaign Map Selector
- **Mode Screens (Classic Map Select & Pack Rush Map Select):**
  - Clean **Continent Bar** at top: `🌍 Continent 1: Pangaea Prime (X/100)` + locked `🏝️ Continent 2: Coming Soon`.
  - **5 Region Tabs** (`1–20 Sunny`, `21–40 Jungle`, `41–60 Swamp`, `61–80 Glacier`, `81–100 Volcano`) showing stars earned (`⭐ X/60`) and a clean **20-level grid/trail** (`4×5` or `5×4` touch-friendly tiles on iPad/iPhone with level number, 1–3 star pips, Twist icon badge, Boss crown on 10/20, and glowing "Next Up" pulse on the highest unlocked level).
  - **Mode Toggle** (Sunny Kid Mode vs Volcano Challenge) + **Endless & Daily** cards cleanly accessible right below or via a crisp top tab (`Campaign (1–100)` | `Endless & Daily`) so the screen stays completely uncluttered on iPhone & iPad!

---

## 6. Persistence, Performance & Technical Standards
- **Backward-Compatible `storage.ts` (`dino-nest-defense:v1:save`):**
  - Add compact, sanitized `campaignProgress`:
    ```ts
    campaignProgress: {
      classic: Record<string, { highestUnlocked: number; stars: Record<string, number>; cleared: Record<string, boolean> }>;
      packRush: Record<string, { highestUnlocked: number; stars: Record<string, number>; cleared: Record<string, boolean> }>;
    }
    ```
  - Keyed by `continentId` (`'pangaea-1'`), validating level keys `1..100`, clamping stars `0..3`, clamping `highestUnlocked` `1..100`, keeping `try/catch` + `memoryFallback`, zero PII.
  - All existing v1–v3.3 fields (`bestStars`, `packRushStars`, `bestEndlessWave`, `packRushBestEndlessWave`, `unlockedHats`, etc.) remain 100% intact.
- **Technical Guardrails:**
  - Zero new runtime deps (`react` & `react-dom` only), strict `<meta>` CSP, `no-referrer`, Safari 13+ / `es2019` target, `0` `ctx.roundRect()`, `0` CSS `inset:`, `100%`/`100vh`/`100dvh`, transparent `<canvas>`, `vite.config.ts` chunking cleanly without warnings.
  - Bump `public/sw.js` `CACHE_NAME` from `dino-nest-defense-v7` → `dino-nest-defense-v8`.
- **Unit Tests (`tests/campaign.test.ts`):**
  - Verify all **100 Classic levels** and all **100 Pack Rush levels** generate deterministically with valid geometry (zero overlaps/invalid paths across all 100 × 2 = 200 levels!).
  - Verify smooth 1→100 progressive difficulty curve, Boss milestones on 10/20/40/60/80/100, Stage Twists, signature handcrafted anchors at 1/21/81, level unlock progression, milestone hat unlocks, and backward-compatible `storage.ts` migration.
  - All 70 existing tests remain 100% green.
