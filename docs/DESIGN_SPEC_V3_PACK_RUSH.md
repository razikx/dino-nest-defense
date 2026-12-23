# Dino Nest Defense v3 — Dino Pack Rush UI/UX & Visual Design Spec

**Applies To:** `/workspace/code/dino-nest-defense/` (extends `DESIGN_SPEC.md` & `DESIGN_SPEC_V2.md`)  
**Target Devices:** iPad (`4:3` Landscape primary, tuned for a 7-year-old's thumbs) & iPhone (`19.5:9` Landscape) Safari + Home Screen PWA  
**Strict Compatibility Guardrails:**
- Height cascade on every fullscreen screen/overlay: `height: 100%; height: 100vh; height: 100dvh;` (fallbacks always before `dvh`).
- **Zero `inset:` CSS shorthands** — always use explicit `top: 0; right: 0; bottom: 0; left: 0;`.
- **Zero `ctx.roundRect()`** — always use the shared `drawRoundRect(...)` Canvas 2D helper.
- Keep `<canvas>` **transparent by default** (`background: transparent`).
- Pad all HUD clusters with `max(12px, env(safe-area-inset-*))` and lock gestures (`touch-action: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`, `overscroll-behavior: none`).

---

## 1. Title Screen Mode Switcher & Valley Picker

### 1.1 Title Screen Pillar Switcher (`TitleScreen.tsx`)
* **First-Load Audio Gate:** Keep the existing giant pulsing emerald **`▶ PLAY`** button unchanged so iOS Safari Web Audio unlocks cleanly on tap.
* **Post-Unlock Layout:** Place a chunky, zero-reading **2-Pillar Segmented Switcher** directly above the Difficulty Mode Cards (`max-width: 520px`, `min-height: 54px` iPad / `46px` iPhone, warm wood frame `#78350F`, `border-radius: 999px`):
  * **Tab 1 — `🏰 Classic Defense`** (active fill `#38BDF8`, `#0369A1` lip): Shows the existing **Sunny Valley** & **Volcano Siege** cards (Campaign + Endless Expedition untouched).
  * **Tab 2 — `🐾 Pack Rush`** (active fill `#F97316`, `#9A3412` lip, tiny golden `NEW!` pill badge): Swaps the two cards below to Pack Rush difficulties:
    * **Card A — Sunny Stampede (Kid Mode):** Mint-emerald gradient (`#ECFDF5 → #D1FAE5`, border `#10B981`, lip `#047857`), chibi Alpha Hero + sparkles + badge `Mega Magnet • +1 Pack Dino • Mama T-Rex`.
    * **Card B — Volcano Siege (Challenge):** Warm gold-crimson gradient (`#FFFBEB → #FEF3C7`, border `#F59E0B`, lip `#B45309`), Lv.3 Crowned Alpha Hero + badge `★ X/9 Valley Stars`.
* **Trophy Cave & Mute:** Remain in the top-left / top-right corners (`>= 56px` iPad, `>= 44px` iPhone); hats equipped here apply to **both** Classic Defense and Pack Rush.

### 1.2 Pack Rush Valley Picker (`PackRushMapSelect.tsx`)
Mirrors `MapSelect.tsx` top bar (`◀ Back`, **☀ Sunny Stampede / 🌋 Volcano Siege** mode switcher pill, `★ X/9` Pack Rush stars pill, Trophy Cave shortcut) above **3 illustrated Valley Cards** linked by a dashed cream trail (`#FEF3C7`):

| Valley | Icon | Card Gradient / Border | Waves & Layout Cues | Terrain Palette (In-Game) |
| :--- | :--- | :--- | :--- | :--- |
| **1. Clover Valley** *(Beginner)* | `🍀` | `#DCFCE7 → #86EFAC` / `#16A34A` | `8 Waves` • 2 Northern Passes • 2 Caves / 2 Barricades / 6 Outposts | Sunlit clover meadow `#4ADE80 → #22C55E`, warm dirt valley floor `#E7C891`, soft rocky canyon walls `#78716C` |
| **2. Twin-Bridge Basin** *(Intermediate)* | `🌉` | `#E0F2FE → #7DD3FC` / `#0284C7` | `10 Waves` • 3 River Bridges • 3 Caves / 3 Barricades / 8 Outposts | Lush basin grass `#34D399 → #10B981`, sparkling turquoise river `#38BDF8` with `#E0F2FE` ripples, 3 chunky timber bridges `#B45309` |
| **3. Crater Fortress** *(Challenge)* | `🌋` | `#FEE2E2 → #FCA5A5` / `#DC2626` | `12 Waves` • 4-Compass Siege • Twin Bosses • 4 Caves / 4 Gates / 10 Outposts | Obsidian crater plateau `#334155 → #1E293B`, glowing magma vents `#F97316 → #FACC15`, carved basalt ramparts `#64748B` |

* Each card shows `1–3` golden star slots (`★`), a `☀ Stampede Clear` chip once beaten in Sunny Stampede, and `>= 100%` tap-friendly card surface (`min-height: 180px` iPad / `140px` compact iPhone landscape, zero vertical scroll).

---

## 2. Touch Controls & Gameplay HUD (`PackRushHUD.tsx`)

### 2.1 Dual Seamless Touch Controls (Zero Settings Needed)
* **Floating Left-Thumb Joystick (Drag `>= 12px`):**
  * Spawns at the touch-down point anywhere on the playfield (ignoring HUD buttons).
  * **Base Ring:** `r = 54px` (iPad) / `46px` (iPhone), fill `rgba(255, 251, 235, 0.22)`, stroke `3px solid rgba(255, 251, 235, 0.72)`.
  * **Thumb Puck:** `r = 22px` (iPad) / `19px` (iPhone), fill `#FACC15`, stroke `3px solid #78350F`, clamped within base ring radius. Fades out in `160ms` on release.
* **Tap-to-Run (Quick Tap `< 12px` drag):**
  * Tapping any pad, coin cluster, invader, or open grass spawns a crisp golden target ring (`#FACC15`, `r: 28px → 8px` over `320ms`) and auto-sprints the Alpha Hero straight there.

### 2.2 HUD Layout (iPad & iPhone Landscape)
```text
+-------------------------------------------------------------------------+
| [🔶 85] [❤ 120]     [ ☀ Prep • Wave 3 / 8 ]         [1x/2x] [🔊] [⏸]    |
|                     [ 🥚 ===== NEST HP ===== ]                          |
|                     [ 🌋 == MAGMA GOLEM HP == ] (boss wave only)        |
|                                                                         |
|   [◀ 👾 ×24]  (Cliff Danger Arrows, edge-pinned on iPhone)              |
|                                                                         |
|                                                  [📯 GO!] (Prep only)   |
|  (Floating Joystick)                         [📣 Rally]  [💨 DASH]      |
+-------------------------------------------------------------------------+
```

* **Top-Left Cluster:**
  * **Amber Coin Pill:** Faceted Amber icon + bold `tabular-num` counter; pops `1.0 → 1.18 → 1.0` on coin vacuum.
  * **Hero HP Mini-Pill (Volcano Siege only):** Compact crimson-rose pill (`#EF4444` bar, `84px` wide) or `5s` respawn ring if KO'd. (In Sunny Stampede, hidden or replaced by a tiny `☀` smile chip.)
* **Top-Center Cluster:**
  * **Phase & Wave Pill:** Warm sunlit cream (`#FEF3C7` / `#78350F`) during **Sunny Prep** (`☀ Prep • Wave 3/8`), smoothly shifting to fiery amber-charcoal (`#1C1917` with `#F97316` border) during **Volcano Siege** (`🌋 Siege • Wave 3/8`).
  * **Golden Egg Nest HP Bar:** Placed directly beneath the Wave Pill (`width: min(240px, 34vw)`, `height: 16px`, `#1C1917` stone frame, smiling Golden Egg icon on left, `#22C55E → #FACC15 → #EF4444` fill, `tabular-num` HP). Flashes red briefly when hit.
  * **Boss Health Bar:** Reuses the v1/v2 Magma Golem bar beneath Nest HP whenever a boss is active (supports Twin Magma Golems on Crater Fortress Wave 12 via combined or stacked HP bar).
* **Top-Right Cluster:** `1x / 2x` Speed Toggle, Mute (`🔊`/`🔇`), Pause (`⏸`) — `56 × 56px` iPad / `44 × 44px` iPhone.
* **Bottom-Right Tactile Action Buttons (`gap: 14px`, safe-area padded):**
  * **Dino Dash (`5s` CD — Primary Largest Button):** `76 × 76px` iPad / `60 × 60px` iPhone, vibrant lava-orange (`#F97316`, `3px solid #9A3412`, `box-shadow: 0 6px 0 #7C2D12`), bold dashing-dino/wind icon + `DASH` micro-label. Shows radial dark SVG cooldown sweep + bold countdown numeral while recharging; glows soft gold when ready.
  * **Rally Whistle (`8s` CD):** `68 × 68px` iPad / `54 × 54px` iPhone, bright sky-blue (`#0EA5E9`, `3px solid #0369A1`, `box-shadow: 0 5px 0 #075985`), whistle + paw icon + `RALLY` micro-label + radial cooldown sweep. Emits a `240px` golden soundwave ring around the Hero and puts tiny bouncing golden chevrons over rallied Pack Dinos for `8s`.
  * **Battle Horn (Sunny Prep Phase Only):** `80 × 80px` iPad / `64 × 64px` iPhone, pulsing emerald-gold (`#22C55E`, `3px solid #15803D`, `box-shadow: 0 6px 0 #14532D`, breathing `1.0 → 1.07` loop), brassy horn icon + `GO!`. Tapping vacuums all remaining valley coins and triggers the Siege! Cleanly unmounts/hides during Siege so combat stays uncluttered.

---

## 3. Ground Runes, Step-to-Build VFX & Smart Prep Glow

### 3.1 Clear Ground Runes on Empty Pads (Canvas 2D via `drawRoundRect`)
Every buildable pad draws a recessed stone foundation (`r = 34px` for Caves/Nest, `r = 26px` for Outposts/Barricades) with a warm translucent interior (`rgba(255, 251, 235, 0.24)`), `2.5px` dashed `#FEF3C7` border, a **crisp white silhouette rune** (`#FFFBEB` fill, `2px` `#451A03` outline), and an **exact Amber cost pill** (`#78350F` fill, `#FACC15` gem dot + bold white `tabular-num` cost) anchored at the bottom rim:

| Pad Type | Ground Rune Silhouette | Lv.1 / Lv.2 / Lv.3 Cost |
| :--- | :--- | :--- |
| **Dino Cave** | Prehistoric cave arch with two tiny glowing dino eyes inside | `20` / `35` / `55` |
| **Ptero Watchtower** | Swept feather-arrow & wooden perch crossbar | `15` / `25` / `40` |
| **Stego Rock-Slinger** | Striped round melon-boulder resting in a curved sling cup | `25` / `35` / `55` |
| **Log & Bone Barricade** | Three vertical palisade logs bound by a crossed bone bar | `12` / `20` / `35` |
| **Amber Berry Patch** | Plump scalloped leaf bush dotted with 3 bright golden berries | `15` / `25` / `40` |
| **Golden Egg Nest (Upgrade)** | Floating golden upward chevron + crown icon around Nest rim | `40` / `70` |

* **Locked Outer Pads (Before Nest Lv.2/Lv.3):** Muted cool-slate dashed outline (`rgba(148, 163, 184, 0.45)`) with a small lock + `🥚 Lv.2` or `🥚 Lv.3` badge so kids see how to unlock them without text.
* **Built Pad Upgrade State:** Once built (Lv.1 or Lv.2), stepping near or having enough Amber displays a compact green-gold upgrade cost pill (`⬆ 35`) at the pad's lower rim (hidden at `MAX ★`).

### 3.2 Step-to-Build Coin-Stream Arcs (`12 coins/sec`)
* Stepping onto an affordable pad starts an automatic coin drain (`12 coins/sec`, completing smoothly in `~0.5s` visual fill):
  * **Flying Coin Arcs:** Glowing golden coins (`r = 6px`, `#FACC15` fill, `#FEF08A` shine, `#92400E` outline) launch from the Hero's backpack along a parabolic arc (`peak +36px`) directly into the pad center.
  * **Radial Progress Ring:** Clockwise `5px` emerald-to-gold arc (`#22C55E → #FACC15`) fills around the pad perimeter while the cost pill counts down live (`20 → 12 → 0`).
  * **Pop-In Finish:** 8 cream dust puffs (`#FEF3C7`) burst radially as the structure bounces up (`scale 0.4 → 1.15 → 1.0` over `220ms`).

### 3.3 Smart Prep-Phase Gold Pulse & Cliff Danger Arrows
* **Smart Prep Pad Glow:** During **Sunny Prep**, any affordable empty or upgradeable pad sitting along the approach lane behind the next wave's red **Danger Arrows** emits a warm **pulsing golden highlight ring** (`#FACC15`, `1.8Hz` sine breath, expanding `+10px` soft halo `rgba(250, 204, 21, 0.42)` + tiny gently bobbing gold arrow) so young players immediately spot high-value spots to fortify.
* **Cliff Danger Arrows:** Pulsing crimson chevrons (`#EF4444` fill, `2.5px` `#FFFFFF` outline) with mini critter portrait + bold count (`×24`) at each active cliff entrance. On iPhone camera-follow view, off-screen arrows clamp cleanly `24px` inside the safe viewport edges pointing toward the incoming flank.

---

## 4. Atmosphere, Hero Glow-Up, Leaping Pack & Shared Hats

### 4.1 Day-to-Sunset Volcano Siege Lighting Transition
| Phase | Transition | Atmospheric Overlay & Accent Lighting |
| :--- | :--- | :--- |
| **Sunny Prep** | `0.8s` fade-in | Bright, crisp daylight (`rgba(254, 240, 138, 0.05)` warm sun tint). Torches dormant. |
| **Volcano Siege** | `1.2s` cross-fade | Warm burnt-orange sunset wash (`rgba(234, 88, 12, 0.22)`) + subtle outer twilight vignette (`rgba(49, 46, 129, 0.18)`). Cave arches, Watchtowers, Nest, and volcano vents ignite with flickering warm radial light pools (`rgba(251, 146, 60, 0.32)` → `transparent`). |
| **Victory Payday** | `0.8s` sunrise return | Brief golden celebration flash (`rgba(254, 240, 138, 0.26) → 0`). Alpha Hero displays a shimmering **`2×` Magnet Aura Ring** (`#FACC15` dashed spinning ring) for `4s` as Berry Patches erupt in bouncing coins. |

### 4.2 Leaping Friendly Dinos Over Barricades & Cave Respawns
* **Barricade Vault:** Whenever a friendly Pack Dino or the Alpha Hero crosses a friendly **Log & Bone Barricade**, render a bouncy parabolic leap (`visualOffsetY = -sin(t * PI) * 28px`, `scale: 1.0 → 1.16 → 1.0` over `280ms`) while its ground shadow shrinks to `0.6×` underneath—visibly proving friendly units leap over walls while Meteor Critters stop to chew!
* **Cave Respawn Pie:** Knocked-out Pack Dinos pop into 3 golden dizzy stars and zip back into their cave; a crisp `r = 16px` emerald circular timer pie fills above the cave arch over `5s` before the fresh dino sprints out.

### 4.3 Alpha Hero Lv.1–3 Visual Glow-Up & Shared Silly Hats
Upgrading the **Main Golden Egg Nest** visibly levels up the **Alpha Hero** on the battlefield:

| Nest / Hero Level | Hero Radius | Visual Glow-Up & Cues |
| :--- | :--- | :--- |
| **Lv.1 Alpha Scout** | `24px` | Energetic bright-orange chibi hero (`#FB923C`, `#FFEDD5` belly, `#9A3412` outline), forest-green explorer scarf (`#22C55E`), and tiny amber coin-pouch on back. |
| **Lv.2 Alpha Captain** *(+25% DMG)* | `27px` | Flared golden-amber head crest (`#FACC15`), bronze shoulder bands (`#F59E0B`), brighter auto-attack pebble/chomp arcs, and tiny golden dust puffs while sprinting. |
| **Lv.3 Alpha Champion** *(+50% DMG)* | `30px` | Gleaming royal golden crest & permanent soft radiant ground aura (`rgba(250, 204, 21, 0.34)`), larger tail-slam shockwave ring on **Dino Dash**, and fiery-gold impact sparks. |

* **Pack Dino Visual Roster:**
  * **Pack Raptor:** Spring-orange (`#FB923C`, `#9A3412` outline, `r = 14px`) — fast, low lean.
  * **Armored Triceratops:** Cobalt-blue (`#2563EB`) with golden scalloped frill (`#FBBF24`) & 3 ivory horns (`#FFFBEB`, `r = 19px`).
  * **Brawler Rex:** Bold crimson-red (`#DC2626`) with golden brow ridge (`#FACC15`, `r = 25px`) & `55px` amber-white stomp shockwave ring.
* **Shared Trophy Cave Silly Hats:** Reuse the existing `drawHat(...)` Canvas 2D helper on **both** the Alpha Hero and every rushing Pack Dino (anchored at `(0, -0.78r)`, bobbing with stride and tilting slightly during **Dino Dash**).

---

## 5. End-of-Run Modals & QA Verification Checklist
* **Victory Modal:** Reuses `EndModal` styling with `1–3` golden stars (Volcano Siege, based on remaining Nest HP) or `☀ Stampede Champion!` (Sunny Stampede), newly unlocked Silly Hat callout if earned, compact stat chips (`👾 Popped`, `🥚 Nest HP%`, `🔶 Coins`), and oversized **Next Valley ▶**, **↻ Replay**, and **🗺 Valleys** buttons.
* **Sunny Stampede Mama T-Rex Rescue:** Seamless in-game stomp across the valley clearing invaders and healing the Nest to `50% HP` with cheerful toast `🦖 Mama T-Rex Saved the Nest!`—zero Game Over screen.
* **Strict Safari/iOS Audit Points:**
  1. Every fullscreen overlay/container declares `height: 100%; height: 100vh; height: 100dvh;` in that exact order.
  2. Zero `inset:` shorthands in CSS; zero `ctx.roundRect(` calls in TS.
  3. `<canvas>` has `background: transparent` by default.
  4. All primary action buttons (`Dino Dash`, `Rally Whistle`, `Battle Horn`) are `>= 68–80px` on iPad and `>= 54–64px` on iPhone with zero overlap against `env(safe-area-inset-*)`.
