# Dino Nest Defense v2 — UI/UX & Visual Design Addendum (Endless Expedition)

**Applies To:** `/workspace/code/dino-nest-defense/` (extends `DESIGN_SPEC.md`)  
**Compatibility Guardrails:** Transparent `<canvas>` default, `height: 100%; height: 100vh; height: 100dvh;` fallbacks, zero CSS `inset` shorthand (explicit `top/right/bottom/left`), zero `ctx.roundRect` (use `arcTo`/`quadraticCurveTo` helpers), and `env(safe-area-inset-*)` padding on all overlays.

---

## 1. New Procedural Biomes (`ice_age` & `dino_swamp`)

Both biomes render inside the existing `1280 × 720` playable safe world + `1600 × 960` decorative bleed and maintain strong luminance and hue separation against all 6 Hero Dinos, all 6 dark/lava Meteor Critters, and golden Amber Gems (`#F59E0B`).

### 1.1 Biome 4: Ice Age Glacier (`ice_age`)
* **Design Goal:** Crisp, sunlit alpine snowfield with a gleaming icy-cyan trail so dark purple/obsidian critters pop sharply on the path while bright Hero Dinos stand out on dark granite build pads.

| Element | Hex / Value | Visual Spec |
| :--- | :--- | :--- |
| **Terrain Base** | `#DCEBFF` → `#BFD9FA` | Soft radial sunlit snowfield gradient with subtle `#9EC5F8` contour drifts |
| **Bleed / Outer Rim** | `#93B8EA` / `#648CC8` | Deep glacier ridges & shaded snowbanks in `1600 × 960` bleed |
| **Trail Surface** | `#BAE6FD` (fill), `#E0F2FE` (ice sheen) | Smooth frosted glacier trail with diagonal white-cyan specular ice streaks (`rgba(255,255,255,0.45)`) |
| **Trail Curb / Border** | `#38BDF8` inner / `#0284C7` outer | Carved translucent ice edge (`5px`) + soft snowy outer drift |
| **Stone Build Pads** | `#64748B` face, `#334155` bevel | Deeper alpine granite so **Sky Blue Ptero Sniper** (`#38BDF8`) and **Yellow Dilopho** (`#FACC15`) stay razor-sharp |
| **Volcano Cave (Spawn)** | `#1E293B` arch, `#93C5FD` icicles | Dark frost-rimmed glacier cavern with 3–4 pointed pale-cyan icicles along the upper lip |
| **Egg Nest Base** | `#92400E` twigs, `#15803D` pine needles | Cozy warm twig nest ringed with evergreen boughs & light snow dusting outside the rim |

* **Decorative Props (Procedural Canvas 2D):**
  * **Snowy Pines:** 2–3 stacked deep-spruce triangles (`#0F766E` / `#115E59`) with curved white snow caps (`#F8FAFC`) and soft cool drop-shadow (`rgba(30, 58, 138, 0.16)`).
  * **Frozen Boulders & Ice Crystals:** Faceted 5-point polygonal shards (`#E0F2FE` lit face, `#7DD3FC` mid face, `#0369A1` `2px` outline) clustered near bends and bleed edges.
  * **Sparkling Frost Motes:** 12–18 lightweight pooled 4-point white/cyan sparkles (`#FFFFFF` / `#BAE6FD`, alpha `0.3–0.8` sine twinkle) drifting gently across the map.

### 1.2 Biome 5: Misty Dino Swamp (`dino_swamp`)
* **Design Goal:** Warm, storybook mossy bog with a timber-and-mud boardwalk trail—earthy olive terrain keeps **Deep Emerald Brachio Sun-Tree** (`#059669`) and bright Hero Dinos distinct, while warm ochre planks give dark Meteor Critters high contrast.

| Element | Hex / Value | Visual Spec |
| :--- | :--- | :--- |
| **Terrain Base** | `#4D7C0F` → `#3F6212` | Sun-dappled olive-moss bog with lighter `#65A30D` soft moss islands |
| **Bleed / Outer Rim** | `#2D4A0A` / `#1A2E05` | Deep peat shadows & dense prehistoric fern silhouettes |
| **Trail Surface** | `#A16207` (packed mud) + `#B45309` planks | Repeating rounded timber boardwalk planks (`#D97706` top highlight, `#451A03` `2px` gaps) spaced evenly along arc-length |
| **Trail Curb / Border** | `#713F12` log rails + `#84CC16` moss tufts | Rustic wooden side-rails with occasional bright lime moss dots |
| **Stone Build Pads** | `#94A3B8` face, `#475569` bevel | Standard carved stone pad accented with 2–3 tiny `#84CC16` moss dots on the rim |
| **Volcano Cave (Spawn)** | `#1C1917` hollow, `#65A30D` vines | Ancient moss-draped stone cave with hanging leafy vine strands |
| **Egg Nest Base** | `#78350F` twigs, `#4ADE80` ferns | Warm woven nest cradled in lush curved swamp fronds |

* **Decorative Props (Procedural Canvas 2D):**
  * **Lily-Pad Ponds:** Organic oval teal-jade pools (`#0D9488` center, `#115E59` rim) dotted with notched lime lily pads (`#84CC16`) and 1–2 small pink lotus blooms (`#F472B6` with `#FEF08A` center).
  * **Glowing Mushrooms:** Pairs/trios of chibi toadstools—warm cream stalks (`#FEF3C7`) topped with domed bioluminescent cyan (`#2DD4BF`) or amber-coral (`#FB923C`) spotted caps and a soft `rgba(45, 212, 191, 0.22)` radial glow.
  * **Misty Bleed Wisps:** 4–6 slow-drifting translucent pale-mint mist ovals (`rgba(236, 253, 245, 0.14)`) gliding along the outer bleed (disabled under `prefers-reduced-motion: reduce`).

### 1.3 Biome Badge Identity (Used on MapSelect & Endless Preview)
| Biome ID | Icon | Accent Chip Fill | Chip Border |
| :--- | :--- | :--- | :--- |
| `jungle` | `🌉` | `#DCFCE7` | `#16A34A` |
| `canyon` | `🫧` | `#FEF3C7` | `#D97706` |
| `volcano` | `🌋` | `#FEE2E2` | `#DC2626` |
| `ice_age` | `❄️` | `#E0F2FE` | `#0284C7` |
| `dino_swamp` | `🍄` | `#ECFCCB` | `#65A30D` |

---

## 2. Endless Expedition Entry on `MapSelect`

### 2.1 Visual Identity (`.endless-expedition-card`)
* **Container:** Distinct twilight-adventure expedition frame so kids instantly spot it as the special infinite mode:
  * Background: `linear-gradient(135deg, #1E1B4B 0%, #312E81 55%, #0F766E 100%)`
  * Border & 3D Lip: `4px solid #F59E0B`, `border-radius: 22px`, `box-shadow: 0 6px 0 #78350F`
  * Text: `#FFFBEB` primary, `#FDE68A` gold accents
* **Three Zero-Reading Sub-Components:**
  1. **Live Procedural Mini-Map Preview (`160 × 96px` on iPad, `100% × 62px` on compact iPhone):**
     * Lightweight transparent `<canvas>` (or inline `<svg viewBox="0 0 1280 720">`) rendering the current seed's biome fill, scaled trail stroke (`width: 44`), Volcano Cave dot (`#1C1917` left), Egg Nest dot (`#FACC15` right), stone build pad dots (`#CBD5E1`), and a gleaming star dot (`#FACC15`) for the High Ground Pedestal.
     * Top-left floating **Biome Icon Badge** (e.g. `❄️` or `🍄`) in a crisp `28 × 28px` rounded pill.
     * Re-rolling via Shuffle triggers a snappy `180ms` `scale(0.95 → 1.03 → 1.0)` pop on the preview.
  2. **Mode & Seed Controls (All `>= 44 × 44px` hit targets):**
     * Segmented pill toggle: **`🎲 Random`** vs **`📅 Daily`** (`#F59E0B` active fill with `#1C1917` text; translucent `#FFFFFF` 15% inactive).
     * When **Random** is active: adjacent **`🔀` Shuffle** circular button (`48 × 48px` iPad / `44 × 44px` iPhone, `#38BDF8` fill, `#0369A1` lip) generates a new random seed immediately.
     * When **Daily** is active: Shuffle hides and a compact golden date chip (e.g. `Dec 23`) displays beside `📅 Daily`.
     * **Best Wave Trophy Pill:** Warm gold-parchment badge (`#FEF3C7` fill, `#92400E` text, `tabular-num`): shows `🏆 Wave N` (or `🏆 —` before first run), tracking Random Best and Daily Best cleanly.
  3. **Start CTA (`▶ GO!`):**
     * Oversized emerald 3D button (`#22C55E` fill, `#15803D` lip, `min 104 × 64px` iPad / `88 × 48px` iPhone). Tapping either the card preview or `▶ GO!` launches the currently previewed seed.

### 2.2 Responsive Layout Geometry (Zero Scroll on iPad & iPhone)
* **iPad / Desktop (`min-height: 520px` and `min-width: 760px`):**
  * `.island-stage` stacks **2 clean rows** centered vertically with `16px` gap:
    * **Row 1:** Existing 3-column `.landmark-grid` (Jungle River, Tar Pit Canyon, Volcano Peak) with dotted `.island-trail-svg`.
    * **Row 2:** Wide horizontal `.endless-expedition-card` (`max-width: 820px`, `width: 92%`, `height: 156px`, 3-zone flex row: Preview | Controls & Best Wave | `▶ GO!`).
* **iPhone Landscape (`max-height: 519px`, e.g. `844 × 390`):**
  * `.island-stage` switches to a **4-column single-row grid** (`grid-template-columns: repeat(3, 1fr) 1.45fr`, `gap: 10px`, respecting `env(safe-area-inset-left/right/bottom)`):
    * Columns 1–3: Compact campaign `.landmark-card`s.
    * Column 4: Vertical `.endless-expedition-card` stacking: Mini Preview (`62px` tall) → `🎲 / 📅` + `🔀` `44px` icon row → `🏆 W14` + `▶ GO!` (`44px` tall).
  * Zero vertical scrolling, zero clipped buttons, and `>= 44px` tap targets everywhere.

---

## 3. Endless HUD & Campaign Victory Continuation

### 3.1 Endless Gameplay HUD (`GameHUD.tsx`)
* **Endless Wave Pill (`.wave-pill.endless`):**
  * Replaces `Wave 3 / 8` with **`Wave 14 ∞`** (`tabular-num`), styling `∞` in bold golden-amber (`#FACC15`, `font-size: 1.15em`) and adding a `2px solid rgba(250, 204, 21, 0.6)` rim on `.wave-pill`.
  * Retains the 3 mini `PortraitCanvas` critter icons right beside the wave text.
* **New-Record Trophy Shimmer (`.record-badge`):**
  * Appears tucked cleanly beside/below `.wave-pill` whenever the player surpasses their saved Best Endless Wave (`waveNumber > previousBestWave && previousBestWave > 0`, or after clearing Wave 1 on a fresh save):
    * Pill styling: `linear-gradient(110deg, #D97706 20%, #FEF08A 50%, #D97706 80%)`, `background-size: 200% 100%`, `color: #451A03`, bold `🏆 NEW BEST!` (`🏆 BEST` on compact iPhone `< 640px`).
    * Animation: Smooth `2.2s` gold shimmer sweep + one-shot `1.0 → 1.18 → 1.0` pop (`280ms`) when a new record wave starts (shimmer pauses under `prefers-reduced-motion: reduce`).
* **Boss Wave Telegraph (Waves `5, 10, 15, ...`):**
  * When the upcoming Endless wave is a boss wave (`nextWave % 5 === 0`), `.wave-banner-btn` adds `.is-boss` (`border-color: #EF4444`, warm crimson-gold glow `0 0 14px rgba(239, 68, 68, 0.55)`) with the Magma Golem portrait icon front-and-center.
  * When Ash Bats are also present, the existing pulsing sky-blue `🪽` `.air-wing-badge` and Build Wheel anti-air highlight remain active unchanged.

### 3.2 Campaign Victory Continuation (`EndModal.tsx`)
* On any of the 3 handcrafted campaign maps (`VICTORY` phase), add a high-craft **"Keep Going (Endless!)"** button alongside **Next Map**, **Replay**, and **Maps**:
  * **Button Style (`.big-cta.purple`):** Royal starlight-violet (`#8B5CF6` fill, `3px solid #5B21B6`, `box-shadow: 0 5px 0 #4C1D95`, `#FFFFFF` bold text), label **`∞ Keep Going!`**.
  * **Button Row Layout:**
    * Primary Row (`flex`, `gap: 12px`): **`Next Map ▶`** (if available, emerald) + **`∞ Keep Going!`** (violet).
    * Secondary Row (`flex`, `gap: 12px`): **`↻ Replay`** (sky-blue) + **`🗺 Maps`** (warm amber).
    * Every button maintains `min-height: 54px` on iPad and `44px` on compact iPhone.
  * **Transition:** Tapping **`∞ Keep Going!`** closes the modal, keeps all placed Hero Dinos, current Amber, and remaining Golden Eggs intact, switches the HUD to `Wave 9 ∞` (or `11 ∞` / `13 ∞`), and immediately shows the next Wave Banner Bubble.

### 3.3 Endless Run End Modal (`DEFEAT` while `hud.isEndless`)
* Replace the sad campaign defeat copy with an upbeat **Expedition Complete!** summary card:
  * **Header Art:** Gleaming Golden Trophy / Crowned Raptor icon (`PortraitCanvas`).
  * **Headline:** `Expedition Complete!` + prominent **`Wave 14 ∞`** badge.
  * **Best Wave Pill:** Shows `🏆 Best: Wave 14` (plus tilted gold **`NEW RECORD!`** ribbon if beaten this run).
  * **Stats Row:** Compact icon chips (`👾 Popped`, `🔶 Amber`).
  * **Action Row:** **`↻ Same Map`** (emerald, replays same seed), **`🎲 New Map`** (violet, rolls fresh random seed—hidden on Daily), and **`🗺 Maps`** (amber).
