# Dino Nest Defense v2 — Endless Expedition & Procedural Maps Spec

## 1. Goal & Scope
Add infinite replayability to **Dino Nest Defense** (`/workspace/code/dino-nest-defense/`) without breaking or cluttering the 3 existing handcrafted maps, while preserving 100% of our iPad/iPhone Safari compatibility and zero-reading clarity.

## 2. Core Features

### A. Seeded Procedural Map Generator ("Endless Expedition")
- **Deterministic Seeded PRNG:** Use a pure, deterministic PRNG (e.g., Mulberry32) keyed by an integer seed so any seed always builds the exact same playable map (spline, build pads, biome, props).
- **Two Easy Entry Modes (Zero Reading Required):**
  - **Random Expedition (Dice icon):** Generates a fresh random seed every run (with a quick **Shuffle** button on the preview card so kids can roll a map they like before starting).
  - **Daily Expedition (Calendar/Sun icon):** Uses a deterministic seed derived from today's local date (`YYYY-MM-DD`) so everyone gets the same fresh map each day.
- **Playable Path & Pad Guarantees (Strict Invariants):**
  - Generated inside the `1280 × 720` logical safe playfield with generous HUD margins (avoiding top HUD bar, bottom-right active powers, cave entrance on left, nest on right).
  - Smooth, non-self-intersecting winding S-curve / switchback spline (minimum bend clearance so critters never overlap awkwardly).
  - Automatically places **10–13 stone build pads** in strong firing pockets near bends and choke points, guaranteed not to overlap the path, cave, nest, or each other (minimum spacing enforced).
  - Places **1 glowing golden High Ground Pedestal** (`+25%` range) on a strategic mid-map pad.
- **5 Visual Biomes:**
  - Cycles across the 3 existing themes (**Jungle River**, **Tar Pit Canyon**, **Volcano Peak**) plus **2 new procedural themes**:
    - **Ice Age Glacier** (icy cyan trail, snowy pines, frozen boulders, sparkling frost)
    - **Misty Dino Swamp** (mossy boardwalk/mud trail, glowing mushrooms, lily-pad ponds, ferns)

### B. Endless Wave Generator & Scaling
- **Procedural Wave Formula:** Generates waves infinitely (`Wave 1, 2, 3, ...`) with smooth difficulty ramp:
  - Early waves (1–4) ease players in with Tar Blobs, Pebble Swarms, and Ember Imps.
  - Introduces Rock Beetles and flying Ash Bats cleanly (preserving the pulsing sky-blue flying-wave anti-air hint on the Wave Banner and Build Wheel!).
  - Every 5th wave (`Wave 5, 10, 15, 20, ...`) spawns a scaling **Magma Golem** boss (with the 1s entrance shake, top boss HP bar, and minion splits).
  - Scales critter HP smoothly while capping simultaneous active entities/particles safely inside existing object pools so 60 FPS stays locked even at Wave 30+.
- **Works in Both Modes:**
  - **Sunny Valley:** Mama T-Rex Rescue still triggers on the final egg; tracks Best Endless Wave separately or displays waves survived.
  - **Volcano Siege:** Tracks **Best Endless Wave** (and Daily Expedition best) in versioned `localStorage` (backward-compatible with existing `dino-nest-defense:v1:save` so existing stars and Silly Hats are never lost!).
- **Continue Into Endless on Campaign Maps:**
  - When a player beats the final wave of any of the 3 handcrafted maps (Jungle River, Tar Pit Canyon, Volcano Peak), the Victory modal includes a **"Keep Going (Endless!)"** button alongside Next Map / Replay / Home so they can keep pushing their defense as far as it can go!

### C. Zero-Reading UI Additions
- **Map Select Screen:** Add an eye-catching **Endless Expedition** card alongside the 3 campaign landmarks, showing a live mini-preview of the generated trail/biome, **Daily** vs **Shuffle** toggle, and a **Best Wave** trophy pill.
- **Gameplay HUD:** In Endless mode, show `Wave 14 ∞` (instead of `Wave 3 / 8`) and a subtle trophy indicator when beating the player's Best Wave.

## 3. Non-Negotiable Technical & Compatibility Guardrails
- Preserve all iPad/iPhone Safari compatibility fixes (`build.target: ['es2019', 'safari13']`, `100%`/`100vh`/`100dvh` fallbacks, zero `inset`, zero `ctx.roundRect`, transparent `<canvas>`, `boot-guard.js`, `ErrorBoundary`, `ResizeObserver` fallback).
- Runtime dependencies stay strictly **`react` and `react-dom` only**.
- Zero third-party scripts/fonts/CDNs/trackers; strict `<meta>` CSP unchanged.
- Bump `public/sw.js` cache to **`dino-nest-defense-v3`** so installed iPad/iPhone PWAs immediately pull the v2 upgrade.
- Add unit tests covering: procedural map determinism, zero self-intersection/overlap/out-of-bounds invariants across 20+ random seeds, endless wave scaling & boss cadence, and backward-compatible `localStorage` migration.
