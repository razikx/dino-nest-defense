# Dino Nest Defense v4.0 — Continent 1: Pangaea Prime (100-Level Campaign) UI/UX Spec

**Applies To:** `/workspace/code/dino-nest-defense/` (shared across **Classic Defense** & **Dino Pack Rush**)  
**Strict Safari 13+ Compatibility Guardrails:**
- Height cascade on every fullscreen screen/overlay: `height: 100%; height: 100vh; height: 100dvh;` (fallbacks always before `dvh`).
- **Zero `inset:` CSS shorthands** — always explicit `top: 0; right: 0; bottom: 0; left: 0;`.
- **Zero `ctx.roundRect()`** — always use the shared `drawRoundRect(...)` Canvas 2D helper.
- Keep `<canvas>` **transparent by default** (`background: transparent`).
- All scrollable panels declare `overflow-y: auto; -webkit-overflow-scrolling: touch; touch-action: pan-y; overscroll-behavior: contain;`.

---

## 1. Unified Continent Campaign Selector (`ContinentCampaignPanel`)

Build one clean, reusable **Continent Campaign** view embedded inside both `MapSelect.tsx` (Classic Defense) and `PackRushMapSelect.tsx` (Dino Pack Rush) so kids learn the layout once and enjoy zero clutter on both iPad (`1024 × 768`) and iPhone (`844 × 390`).

### 1.1 Top Sub-Switcher (Zero-Clutter View Split)
Directly in (or immediately below) `.map-top-bar`, add a chunky 2-tab pill switcher (`min-height: 44px`, `#78350F` wood trim):
* **`🗺️ Campaign (1–100)`** *(default active tab)* — renders the Continent Strip, 5 Region Tabs, 20-Level Grid, and Sticky Play Bar.
* **`∞ Endless & Daily`** — renders the existing Endless Expedition / Daily Expedition cards (Classic) or Valley Builder / Daily Valley cards (Pack Rush) completely uncluttered!

### 1.2 Continent Strip (`.continent-strip`)
Compact horizontal bar (`gap: 10px`, `padding: 6px 14px`, `flex-shrink: 0`):
* **Active Pill:** **`🌍 Continent 1: Pangaea Prime`** + progress badge **`X / 100`** (`#FFFBEB` fill, `3px solid #F59E0B`, `#78350F` bold text, thin `#22C55E` progress underline).
* **Locked Teaser Pill:** **`🏝️ Continent 2: Coming Soon (101–200)`** (`rgba(28, 25, 23, 0.45)`, `2px dashed rgba(255,251,235,0.45)`, `#E7E5E4` text, small `🔒` icon; non-blocking gentle wiggle on tap).

### 1.3 5 Region Tabs (`.region-tabs-bar`)
Horizontal 5-tab row (`display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 8px;` on iPad; `overflow-x: auto; touch-action: pan-x;` fallback on narrow widths, `min-height: 48px`):

| Tab | Label | Biome Icon | Active Accent Fill / Border | Progress Pill |
| :--- | :--- | :--- | :--- | :--- |
| **1** | `1–20` Sunny | `🍀` | `#DCFCE7` / `#16A34A` | `⭐ X/60` |
| **2** | `21–40` Jungle | `🌉` | `#CCFBF1` / `#0D9488` | `⭐ X/60` |
| **3** | `41–60` Swamp | `🍄` | `#ECFCCB` / `#65A30D` | `⭐ X/60` |
| **4** | `61–80` Glacier | `❄️` | `#E0F2FE` / `#0284C7` | `⭐ X/60` |
| **5** | `81–100` Volcano | `🌋` | `#FEE2E2` / `#DC2626` | `⭐ X/60` |

* Automatically selects the Region containing the player's current `highestUnlocked` level on open.

### 1.4 20-Level Touch Grid (`.level-grid-scroll` → `.level-grid`)
* **Layout:** `display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px;` (`5 × 4` = 20 levels visible cleanly at once on iPad; smoothly scrolls vertically via `touch-action: pan-y` on compact iPhone landscape).
* **Tile Sizing:** `min-height: 64px` on iPad (`>= 600px` tall), `min-height: 50px` on iPhone landscape (`border-radius: 16px`, `3px solid` border, `0 4px 0` 3D lip).
* **Tile Visual States:**
  * **Cleared / Unlocked:** Warm `#FFFBEB` parchment fill, bold `tabular-num` **Level Number** (`18–20px`), bottom row of **3 Star Pips** (`★` `#F59E0B` earned / `#D6D3D1` unearned).
  * **Current Frontier (`level === highestUnlocked`):** Bright emerald-gold **`NEXT`** ring (`3px solid #22C55E`, gentle `2s` golden pulse `box-shadow: 0 0 0 4px rgba(250, 204, 21, 0.55)` — paused under `prefers-reduced-motion: reduce`).
  * **Selected Tile:** Crisp high-contrast golden-amber highlight (`background: #FEF3C7; border-color: #D97706; transform: translateY(-2px);`).
  * **Locked (`level > highestUnlocked`):** Muted slate (`rgba(30, 41, 59, 0.55)`), subtle `#94A3B8` number + corner `🔒` icon (`opacity: 0.75`).
* **Corner Micro-Badges on Tiles:**
  * **Top-Right Stage Twist / Boss Badge (`18–20px`):**
    * `🦇` Sky Raid (`#E0F2FE`) | `🛡️` Beetle March (`#E2E8F0`) | `⚡` Imp Stampede (`#FFEDD5`) | `💰` Amber Rush (`#FEF9C3`) | `👑` Boss Stage (`10, 20, 30, ..., 100`, `#FEE2E2` with `#DC2626` rim; gold-crimson double rim on **Level 100**).
  * **Top-Left Milestone Hat Pip (uncleared `10, 20, 40, 60, 80, 100`):** Tiny `🎩` golden badge telegraphing an upcoming Trophy Cave reward.

### 1.5 Sticky Selected-Level Preview & Quick-Play Footer (`.campaign-play-bar`)
Anchored at the bottom of the screen (`flex-shrink: 0`, `#78350F` wood bar with `#FFFBEB` inner card, `padding-bottom: max(10px, env(safe-area-inset-bottom))`):
* **Left Info Block:** Bold **`Lv. 24 — Whispering Rapids`** (or compact `Lv. 24`) + compact chip row: Biome chip (`🌉 Jungle`), Wave count (`7 Waves`), and Stage Twist chip (e.g., `🦇 Sky Raid` or `👑 Region Boss`).
* **Right Controls:**
  * Compact Difficulty Toggle pill (`☀ Sunny` / `🌋 Volcano`) if not duplicated in top bar (keeping existing top-bar mode switch as single source of truth avoids clutter!).
  * Giant emerald 3D CTA button: **`▶ PLAY LEVEL 24`** (`min-width: 176px` iPad / `144px` iPhone, `min-height: 52px` iPad / `44px` iPhone, `#22C55E` fill, `#15803D` lip).

---

## 2. In-Game HUD & Campaign Victory Flow

### 2.1 Subtle In-Game Level + Twist Pill (`GameHUD.tsx` & `PackRushHUD.tsx`)
* When playing a Campaign level (`levelNumber != null`), display a compact, non-intrusive pill tucked neatly inside `.hud-center-stack` / `.pr-hud-center` (or prefixed into `.wave-pill`):
  * Format: **`Lv. 24 • 🦇 Sky Raid`** (or simply **`Lv. 24`** on standard levels; **`Lv. 100 • 👑 Finale`** in gold-crimson on Level 100).
  * Styling: `font-size: 12px`, `font-weight: 800`, dark stone pill (`rgba(28, 25, 23, 0.84)`), twist-matched accent border (`#38BDF8` Sky Raid, `#94A3B8` Beetle March, `#F97316` Imp Stampede, `#FACC15` Amber Rush, `#EF4444` Boss).

### 2.2 Campaign Victory Modal (`EndModal.tsx` & `PackRushEndModal.tsx`)
* **Primary CTA (`level < 100`):** Oversized emerald **`Next Level (Lv. N+1) →`** (`#22C55E`, `#15803D` lip) so kids can chain Level 1 → 2 → 3 effortlessly.
* **Level 100 Finale Celebration:** Golden banner **`🌍 PANGAEA PRIME CONQUERED!`** with confetti burst.
* **Secondary Actions:** Starlight-violet **`∞ Keep Going!`** (seamlessly continues that level into Endless waves!), **`↻ Replay`**, and **`🗺️ Campaign`**.
* **Milestone Hat Unlocked Banner (Levels `10, 20, 40, 60, 80, 100`):**
  * Gleaming gold-trimmed callout card (`#FEF3C7` fill, `3px solid #F59E0B`, subtle shimmer) showing live `PortraitCanvas` (`size={52}`) of the unlocked hat, kicker **`🎩 MILESTONE HAT UNLOCKED!`**, hat name, and a crisp **`Equip`** pill button right inside the banner.

---

## 3. 6 New Procedural Silly Hats (`drawSillyHat` & `TrophyCave.tsx`)

All 6 hats render procedurally in Canvas 2D (zero external assets, zero `ctx.roundRect()`, anchored at `(0, -0.78r)` scaling proportionally to `r`, matching the `2px` dark-outline chibi style of existing hats):

| Hat ID | Milestone | Display Name | Canvas 2D Silhouette & Hex Palette |
| :--- | :--- | :--- | :--- |
| `explorer_pith` | **Lv. 10** | Dino Explorer Helmet | Domed khaki-tan pith helmet (`#D6C29F` crown, `#B59B72` wide curved brim, `#78350F` outline) with an olive safari band (`#4D7C0F`) and tiny brass buckle (`#FACC15`). |
| `jungle_leaf` | **Lv. 20** | Jungle Leaf Crown | Woven emerald-vine circlet (`#15803D`) sprouting 5 radiating lush tropical leaves (`#22C55E` & `#4ADE80`) with a bright hibiscus pink flower (`#F472B6`, `#FEF08A` center) tucked on the left. |
| `swamp_frog` | **Lv. 40** | Swamp Frog Hat | Rounded lime-green plush frog hood (`#65A30D` dome, `#84CC16` highlight, `#365314` outline) topped with two big cute protruding frog eyes (`#FFFFFF` sclera, `#1C1917` pupils) and rosy cheeks (`#FB7185`). |
| `glacier_beanie` | **Lv. 60** | Ice Age Beanie | Cozy ribbed sky-blue knit beanie (`#0284C7` dome, `#38BDF8` chevron stripe, `#E0F2FE` folded cuff with vertical stitch ticks) topped with a fluffy white snow pom-pom (`#F8FAFC`). |
| `volcano_visor` | **Lv. 80** | Lava Knight Visor | Forged dark-obsidian knight helm (`#334155` dome, `#1E293B` visor slit) with a glowing molten-lava eye slit (`#F97316` → `#FACC15`) and a fiery swept crimson plume (`#EF4444` / `#FACC15`) on top. |
| `pangaea_crown` | **Lv. 100** | Pangaea Golden Crown | Grand 5-point royal gold crown (`#FACC15` body, `#FEF08A` shine, `#92400E` outline) set with 3 gleaming continent jewels (emerald `#10B981`, sapphire `#38BDF8`, ruby `#EF4444`) and an animated soft golden twinkle halo. |

### `TrophyCave.tsx` 12-Tile Grid Update
* `No Hat` + 5 original hats + 6 milestone hats = **12 tiles**.
* Style `.hat-grid` as `grid-template-columns: repeat(4, minmax(0, 1fr))` on iPad (`4 × 3` exact fit!) and `repeat(3, minmax(0, 1fr))` inside a `touch-action: pan-y; overflow-y: auto; -webkit-overflow-scrolling: touch;` container on compact iPhone landscape so all 12 tiles remain crisp and easy to tap.
