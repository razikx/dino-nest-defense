# Dino Nest Defense v3.2 — Endless Pack Rush, Valley Builder & Boss Boosts UI/UX Spec

**Applies To:** `/workspace/code/dino-nest-defense/` (extends `DESIGN_SPEC_V3_PACK_RUSH.md` & `DESIGN_SPEC_V3_1.md`)  
**Strict Safari 13+ Compatibility Rules:**
- Every fullscreen overlay/modal backdrop declares `height: 100%; height: 100vh; height: 100dvh;` in that exact cascade.
- **Zero `inset:` CSS shorthands** — always use explicit `top: 0; right: 0; bottom: 0; left: 0;`.
- **Zero `ctx.roundRect()`** — always use the shared `drawRoundRect(...)` helper.
- Keep `<canvas>` **transparent by default** (`background: transparent`) and pad HUD edges with `max(12px, env(safe-area-inset-*))`.

---

## 1. Enhanced `PackRushMapSelect.tsx` (Valley Builder + Daily Valley)

Keep the existing `.map-top-bar` (`◀ Back`, **☀ Sunny Stampede / 🌋 Volcano Siege** pill, `★ X/9`, Trophy Cave) and the 3 clean handcrafted `.valley-card`s (**Clover Valley**, **Twin-Bridge Basin**, **Crater Fortress**) in `.valley-cards-row`.

Directly below `.valley-cards-row`, add a **2-Card Endless Row (`.pr-endless-row`)** (`max-width: 940px`, `width: 94%`, `display: grid; grid-template-columns: 1.65fr 1fr; gap: 14px`):

### 1.1 Card A — Endless Valley Builder (`.pr-endless-builder-card`)
* **Container:** Starry twilight-adventure gradient (`linear-gradient(135deg, #1E1B4B 0%, #312E81 55%, #0F766E 100%)`), `4px solid #F59E0B`, `border-radius: 22px`, `box-shadow: 0 6px 0 #78350F`, `#FFFBEB` text.
* **Left Column — Live Mini-Map Preview (`168 × 108px` iPad / `136 × 88px` compact iPhone):**
  * Inline `<svg viewBox="0 0 1400 900">` (or transparent `<canvas>` using `drawRoundRect`) rendering the generated valley's biome backdrop, canyon walls/river, golden **Nest** circle (`#FACC15`), pulsing crimson **Pass Arrows** (`#EF4444`) on each active edge, brown **Barricade** ticks, and bright **Cave / Outpost** pad dots.
  * Snappy `180ms` `scale(0.95 → 1.03 → 1.0)` pop animation whenever the player rerolls or changes Biome/Passes.
* **Right Column — Zero-Reading Customizer Controls:**
  * **Header Row:** Bold **`∞ Valley Builder`** + golden **Best Endless Wave Badge** (`🏆 Best: W14` in `#FEF3C7` pill, `#92400E` text, `tabular-num`).
  * **Biome Pill Selector (6 icon pills, `min 40 × 40px` iPhone / `44 × 44px` iPad):**
    * `🎲` (Random) | `🍀` (`sunny`) | `🌉` (`jungle`) | `🌋` (`volcano`) | `❄️` (`glacier`) | `🍄` (`swamp`)
    * Active pill: `#FACC15` fill, `2.5px solid #78350F`, `#1C1917` text; inactive: `rgba(255, 255, 255, 0.14)`.
  * **Passes Selector (`min 40px` tall segmented pill):** `⚔` icon + `🎲` | `2` | `3` | `4` (active pill `#38BDF8` fill, `#FFFFFF` text).
  * **Action Row (`gap: 10px`):**
    * **`🎲 New Valley`** reroll button (`#38BDF8` fill, `#0369A1` lip, `min-height: 44px`).
    * **`▶ PLAY!`** primary emerald button (`#22C55E` fill, `#15803D` lip, `min-height: 44–50px`, `flex: 1`).

### 1.2 Card B — Daily Valley (`.pr-daily-valley-card`)
* **Container:** Warm sunrise-amber gradient (`linear-gradient(135deg, #7C2D12 0%, #B45309 60%, #D97706 100%)`), `4px solid #FDE047`, `border-radius: 22px`, `box-shadow: 0 6px 0 #78350F`, `#FFFBEB` text.
* **Content (Vertical Stack):**
  * **Header:** **`📅 Daily Valley`** + crisp cream date pill (e.g., `Dec 23`).
  * **Compact Live Mini-Map Preview (`100% × 68px`):** Shows today's deterministic valley + preset chips (e.g., `❄️ Glacier • 3 Passes`).
  * **Footer Row:** **Daily Best Badge** (`🏆 Today: W12` or `🏆 Today: —`, `tabular-num`) + bright emerald **`▶ PLAY!`** CTA (`min-height: 44px`).

### 1.3 Responsive iPad & iPhone Scroll Safety
* Wrap the valley content area (`.packrush-select-scroll`) below `.map-top-bar` with `flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; touch-action: pan-y; overscroll-behavior: contain; padding-bottom: max(18px, env(safe-area-inset-bottom));` so iPad (`4:3`) displays all cards cleanly without scrolling while compact iPhone landscape (`390px` tall) scrolls smoothly with zero clipped buttons and `>= 44px` tap targets everywhere.

---

## 2. 5-Biome Canvas Palettes (`packRushRenderer.ts`)

Every biome defines both **Sunny Prep (Day)** and **Volcano Siege (Sunset)** lighting tokens so Hero Dinos, Pack Soldiers, dark Meteor Critters, and Amber Coins stay razor-sharp in both phases.

| Biome ID | Terrain Base (Day) | Obstacles / Cliffs | Water / Accent Feature | Trail / Dirt Wash | Sunset Siege Wash (`sunsetBlend = 1`) | Torch / Glow Pool |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`sunny`** *(Sunny Meadow)* | `#4ADE80` → `#22C55E` + `#FEF08A` wildflowers | `#A8A29E` / `#78716C` tan canyon rocks | Soft clover patches `#16A34A` | `#E7C891` warm sand | `rgba(234, 88, 12, 0.22)` + `rgba(49, 46, 129, 0.16)` vignette | `rgba(251, 146, 60, 0.32)` |
| **`jungle`** *(Jungle River)* | `#34D399` → `#10B981` deep moss | `#57534E` vine-draped boulders (`#15803D` vines) | `#38BDF8` river + `#E0F2FE` ripples + `#B45309` timber bridges | `#D6B884` riverbank earth | `rgba(217, 119, 6, 0.24)` + `rgba(30, 58, 138, 0.18)` vignette | `rgba(253, 224, 71, 0.30)` |
| **`volcano`** *(Volcano Crater)* | `#334155` → `#1E293B` basalt ash | `#0F172A` obsidian walls (`#475569` bevel) | Glowing lava fissures `#EF4444` → `#FACC15` | `#64748B` scorched gravel | `rgba(220, 38, 38, 0.24)` + `rgba(15, 23, 42, 0.24)` vignette | `rgba(249, 115, 22, 0.40)` |
| **`glacier`** *(Ice Age Glacier)* | `#DCEBFF` → `#BFD9FA` sunlit snowfield | `#7DD3FC` / `#0369A1` faceted ice ridges + snowy `#0F766E` pines | Frozen cyan ice crevices `#BAE6FD` (`#E0F2FE` sheen) | `#E0F2FE` packed snow (`#38BDF8` curb) | `rgba(124, 58, 237, 0.18)` arctic alpenglow + `rgba(244, 63, 94, 0.14)` pink dusk | `rgba(56, 189, 248, 0.30)` frost-gold lanterns |
| **`swamp`** *(Misty Dino Swamp)* | `#4D7C0F` → `#3F6212` olive-moss turf | `#44403C` mossy boulders (`#84CC16` tufts) + glowing `#2DD4BF` mushrooms | `#0D9488` bog pools + `#84CC16` lily pads | `#A16207` mud & `#B45309` boardwalk planks | `rgba(180, 83, 9, 0.22)` amber-mist + `rgba(30, 27, 75, 0.22)` indigo haze | `rgba(45, 212, 191, 0.30)` bioluminescent glow |

* **Glacier Build Pad Contrast Rule:** On `glacier`, draw empty/built stone pad bases in deeper slate granite (`#64748B` face, `#334155` rim) so Sky-Blue Ptero Watchtowers and golden ground runes pop sharply against the snowfield.

---

## 3. Boss-Clear Dino Boost Picker (`PackRushBoostModal.tsx`) & HUD Badges

### 3.1 `PackRushBoostModal` (Triggered After Every 5th-Wave Boss Clear)
* **Backdrop:** `position: fixed; top: 0; right: 0; bottom: 0; left: 0; height: 100%; height: 100vh; height: 100dvh; background: rgba(15, 23, 42, 0.78);`
* **Header:** Celebratory gold-amber ribbon **`⚡ BOSS DEFEATED!`** + bold **`Pick 1 Dino Boost!`** (compact subtitle: `Stacks forever this run!`).
* **3 Giant Visual Power-Up Cards (`.pr-boost-grid`):**
  * `display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; width: min(820px, 94vw);`
  * Each card (`min-height: 210px` iPad / `156px` compact iPhone, `border-radius: 22px`, `border: 4px solid`, `box-shadow: 0 6px 0`, `#FFFBEB` inner fill) displays:
    1. **Stack Badge (top-right, if `currentStacks > 0`):** Golden pill `×1 → ×2` (`#FACC15` fill, `#451A03` bold text).
    2. **Giant Medallion Icon (`56 × 56px` iPad / `44 × 44px` iPhone):** Centered colored circle with bold crisp emoji/icon.
    3. **Bold 2-Word Title (`17–19px` iPad / `14–15px` iPhone).**
    4. **High-Contrast Stat Pill (`12–13px`, bold, colored fill):** Instant zero-fluff effect readout.

| Boost ID | Icon | Title | Stat Pill | Card Border / Accent |
| :--- | :--- | :--- | :--- | :--- |
| `turbo_spawns` | `⚡` | **Turbo Spawns** | `-18% Spawn Time` | `#22C55E` (Emerald) |
| `mega_pop` | `💥` | **Mega Pop** | `+25% Pop Blast` | `#EF4444` (Crimson) |
| `iron_barricades` | `🛡️` | **Iron Walls** | `+35% Wall HP` | `#64748B` (Steel) |
| `hyper_dash` | `💨` | **Hyper Dash** | `-1.2s Dash CD` | `#F97316` (Lava Orange) |
| `super_towers` | `🏹` | **Super Towers** | `+25% Tower Rate` | `#38BDF8` (Sky Blue) |
| `amber_fever` | `🔶` | **Amber Fever** | `+30% Bonus Coins` | `#F59E0B` (Gold) |

* Tapping any card plays a triumphant chime, closes the modal immediately, and shows a brief floating toast (`⚡ Turbo Spawns ×2!`) as Payday continues.

### 3.2 Compact HUD Boost Badges & Endless Wave Pill (`PackRushHUD.tsx`)
* **Endless Wave Pill (`.pr-wave-pill.endless`):** Displays `🌋 Siege • Wave 14 ∞` (or `☀ Prep • Wave 14 ∞`) with golden `#FACC15` `∞` and `2px solid rgba(250, 204, 21, 0.65)`. When passing the saved Best Endless Wave (or Daily Best), show a compact shimmering **`🏆 NEW BEST!`** gold pill directly beside it.
* **Active Boost Strip (`.pr-boost-strip`):** Tucked neatly below `.pr-hud-left` (`display: flex; flex-wrap: wrap; gap: 5px; max-width: 240px; pointer-events: none;`). Each acquired boost renders as a compact `26–30px` pill (`rgba(28, 25, 23, 0.84)`, `1.5px solid #F59E0B`, `border-radius: 999px`, `padding: 2px 7px`, `#FFFBEB` text) showing `⚡×2`, `💥×1`, etc.

---

## 4. `∞ Keep Going!` & Endless Summary (`PackRushEndModal.tsx`)

### 4.1 Handcrafted Valley Victory (`∞ Keep Going!`)
* On Victory in **Clover Valley**, **Twin-Bridge Basin**, or **Crater Fortress**, add a prominent starlight-violet **`∞ Keep Going!`** button (`.wood-btn.keep-going-btn`: `#8B5CF6` fill, `3px solid #5B21B6`, `box-shadow: 0 5px 0 #4C1D95`, `#FFFFFF` bold text) in `.end-actions` alongside **Next Valley ▶**, **↻ Replay**, and **🗺 Valleys**.
* Tapping **`∞ Keep Going!`** closes the modal, preserves every built pad, Cave, Nest level, and Amber balance on the valley, switches the HUD to `Wave N+1 ∞`, and enables Boss Boosts on every 5th wave thereafter.

### 4.2 Endless / Daily / Keep Going End Card (`DEFEAT` while `hud.isEndless`)
* Reframe defeat into an upbeat **`🏆 EXPEDITION COMPLETE!`** summary card:
  * **Headline:** `🏆 EXPEDITION COMPLETE!` + prominent **`Wave N ∞`** badge (`tabular-num`).
  * **Record Pill:** `🏆 Best: Wave M` (plus tilted gold **`NEW RECORD!`** ribbon if beaten this run).
  * **Active Boosts Row (if any):** Compact horizontal chips of the Boosts stacked during the run (`⚡×2`, `💥×1`, `🔶×1`).
  * **Stats Row:** `👾 Popped` • `🔶 Coins`.
  * **Action Row (`min-height: 48px` buttons):** **`↻ Same Valley`** (emerald), **`🎲 New Valley`** (sky-blue — hidden on Daily Valley), and **`🗺 Valleys`** (warm wood).
