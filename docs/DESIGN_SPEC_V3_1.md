# Dino Nest Defense v3.1 — In-Game Dino Guide & Kingshot Pop-on-Contact Rush UI/UX Spec

**Applies To:** `/workspace/code/dino-nest-defense/` (extends `DESIGN_SPEC.md`, `DESIGN_SPEC_V2.md`, `DESIGN_SPEC_V3_PACK_RUSH.md`)  
**Strict Safari 13+ Compatibility Rules:**
- Every fullscreen overlay/modal backdrop uses explicit height cascade: `height: 100%; height: 100vh; height: 100dvh;`.
- **Zero `inset:` CSS shorthands** — always explicit `top: 0; right: 0; bottom: 0; left: 0;`.
- **Zero `ctx.roundRect()`** — use the shared `drawRoundRect(...)` Canvas 2D helper everywhere.
- `<canvas>` stays `background: transparent` by default; pad controls with `max(12px, env(safe-area-inset-*))`.

---

## 1. `DinoGuideModal` (`?` Entry Points & Card System)

### 1.1 Entry Points (`?` Button)
* **Title Screen:** Compact circular wood-trimmed **`?`** button (`56 × 56px` iPad / `44 × 44px` iPhone) placed cleanly beside Mute in `.title-top-bar`. Opens `DinoGuideModal` on the currently active Title pillar tab (`Classic Defense` or `Pack Rush`).
* **Classic Defense HUD (`GameHUD.tsx`) & Pack Rush HUD (`PackRushHUD.tsx`):** Matching **`?`** button (`56 × 56px` iPad / `44 × 44px` iPhone) in `.hud-top-right` right beside Mute/Pause. Opening auto-pauses the active simulation; closing resumes cleanly to `PLAYING`.

### 1.2 Modal Shell & Touch Scrolling (iPad & iPhone Landscape)
* **Backdrop:** `position: fixed; top: 0; right: 0; bottom: 0; left: 0; height: 100%; height: 100vh; height: 100dvh; background: rgba(15, 23, 42, 0.72);`
* **Container (`.guide-modal`):** Warm parchment storybook frame (`#FFFBEB` fill, `5px solid #78350F`, `border-radius: 24px`, `width: min(860px, 94vw)`, `max-height: 88vh; max-height: 88dvh; display: flex; flex-direction: column; overflow: hidden;`).
* **Sticky Header (`flex-shrink: 0`):**
  * Left: Book/Dino title **`📖 Dino Guide`**.
  * Center: **2-Tab Segmented Switcher** (`min-height: 44px`):
    * **`🏰 Classic Defense`** (active fill `#38BDF8`, text `#FFFFFF`)
    * **`🐾 Pack Rush`** (active fill `#F97316`, text `#FFFFFF`)
  * Right: Large circular coral-red **Close `✕`** button (`52 × 52px` iPad / `44 × 44px` iPhone, `#EF4444`, lip `#991B1B`).
* **Scrollable Body (`.guide-scroll`):**
  * `flex: 1; overflow-y: auto; -webkit-overflow-scrolling: touch; touch-action: pan-y; overscroll-behavior: contain; padding: 14px 18px 20px;`
  * Notice `touch-action: pan-y` on `.guide-scroll` so kids can smoothly flick-scroll on iPad/iPhone even though `#root` locks `touch-action: none`!

### 1.3 Visual Card Anatomy & Role Badge Palette
* **How-to-Play 3-Step Strip (Top of each tab):** 3 compact horizontal numbered pills (`1`, `2`, `3` in `#F59E0B` circles on `#FEF3C7` cards, `grid-template-columns: repeat(3, 1fr)` on iPad / `1fr` or compact 3-col on iPhone):
  * **Classic Defense:** `1. Tap a glowing pad to place a dino.` | `2. Tap a placed dino to upgrade.` | `3. Tap or swipe Amber Gems!`
  * **Pack Rush:** `1. Drag or tap to run & vacuum coins.` | `2. Stand on glowing pads to build.` | `3. Soldiers rush automatically — use Dash, Whistle & Horn!`
* **Entity Card Grid:** `grid-template-columns: repeat(2, minmax(0, 1fr))` on iPad & iPhone Landscape (`gap: 10px`). Each card (`#FFFFFF`, `2px solid #E7E5E4`, `border-radius: 16px`, `padding: 10px 12px`) has:
  * **Left (`52 × 52px` swatch):** Live `PortraitCanvas` (for Hero Dinos & Critters) or crisp color-matched inline SVG mini-icon (for Pack Rush Caves, Nest, Barricade, Towers, Berry Patch) sitting on a soft tinted circle (`border-radius: 14px`).
  * **Right:** Bold **Name** (`15–16px`, `#1C1917`), **1–2 Role Badges** (`11px`, uppercase, `font-weight: 800`, `border-radius: 999px`, `padding: 2px 8px`), and a **1-line kid-friendly description** (`13px`, `#57534E`).

| Role Badge | Fill | Text | Used On |
| :--- | :--- | :--- | :--- |
| **`HITS FLYERS`** | `#E0F2FE` | `#0369A1` | Raptor Ranger, Ptero Sniper, Ptero Watchtower |
| **`SPLASH`** / **`ARMOR SPLASH`** | `#F3E8FF` | `#6B21A8` | Ankylo Crusher, Stego Mortar, Stego Rock-Slinger, Trike Cave, Rex Lair |
| **`SLOWS`** | `#ECFCCB` | `#3F6212` | Dilopho Goo, Stego Rock-Slinger (20% slow) |
| **`BLOCKS`** | `#FEF3C7` | `#92400E` | Log & Bone Barricade |
| **`POPS ON CONTACT`** | `#FFEDD5` | `#C2410C` | Golden Egg Nest Soldiers, Raptor Den, Trike Cave, Alpha Rex Lair |
| **`+AMBER`** / **`+COINS`** | `#FEF9C3` | `#854D0E` | Brachio Sun-Tree, Amber Berry Patch |
| **`FLYING`** | `#DBEAFE` | `#1D4ED8` | Ash Bat |
| **`ARMORED`** / **`2X WALL DMG`** | `#E2E8F0` | `#334155` | Rock Beetle |
| **`BOSS`** | `#FEE2E2` | `#B91C1C` | Magma Golem |

* **Tab 1 — Classic Defense Sections:**
  1. **Your Hero Dinos (all 6):** Raptor Ranger (`FAST`, `HITS FLYERS`), Dilopho Goo (`SLOWS`), Ankylo Crusher (`SPLASH`), Ptero Sniper (`HITS FLYERS`), Stego Mortar (`ARMOR SPLASH`), Brachio Sun-Tree (`+AMBER`).
  2. **Meteor Critters (all 6):** Tar Blob, Ember Imp (`FAST`), Pebble Swarm (`SWARM`), Rock Beetle (`ARMORED`), Ash Bat (`FLYING`), Magma Golem (`BOSS`).
* **Tab 2 — Pack Rush Sections:**
  1. **Rushing Soldiers & Spawners:** Golden Egg Nest (`POPS ON CONTACT` — streams basic Dino Soldiers automatically; Lv.2/3 spawn more & faster), Raptor Den (`POPS ON CONTACT` — fast 1v1 poppers), Triceratops Cave (`POPS ON CONTACT`, `SPLASH` — heavy knockback chargers), Alpha Rex Lair (`POPS ON CONTACT`, `ARMOR SPLASH` — mega stomp shockwave).
  2. **Towers, Walls & Farms:** Log & Bone Barricade (`BLOCKS` — stalls horde; friendly dinos leap over!), Ptero Watchtower (`HITS FLYERS` — snipes Ash Bats & fast imps), Stego Rock-Slinger (`ARMOR SPLASH`, `SLOWS` — splashes armor & slows horde 20%), Amber Berry Patch (`+COINS` — showers extra coins every wave).
  3. **Swarm Invaders:** Tar Blob, Ember Imp, Rock Beetle (`2X WALL DMG`), Ash Bat (`FLYING`), Magma Golem (`BOSS`).

---

## 2. In-Match Quick Identity Labels

### 2.1 Classic Defense `BuildWheel` & Upgrade Popover (`BuildWheel.tsx`)
* **Build Wheel (6 Empty-Pad Slots):**
  * Add a compact, high-contrast **2-line micro-tag** cleanly anchored below each circular `.wheel-slot` button (`background: rgba(28, 25, 23, 0.88)`, `color: #FFFBEB`, `border-radius: 8px`, `padding: 2px 6px`, `font-size: 10px` iPhone / `11px` iPad, `white-space: nowrap`, `pointer-events: none`):
    * **Raptor** • `Fast/Air`
    * **Dilopho** • `Slows`
    * **Ankylo** • `Splash`
    * **Ptero** • `Anti-Air`
    * **Stego** • `Armor Boom`
    * **Brachio** • `+Amber`
  * Bump `BuildWheel` `margin` by `+14px` so edge-clamping keeps all 6 role pills 100% inside the safe viewport on both iPad and iPhone.
* **Upgrade / Sell Popover (Placed Dino):**
  * Render a crisp **Tower Identity Pill** centered right above the Upgrade button (e.g., `Ptero Sniper Lv.2 • Anti-Air`, `#FFFBEB` fill, `#78350F` border) so players confirm which dino they're upgrading at a glance.

### 2.2 Pack Rush Canvas Floating Pad Callout Pill (`< 85px` Hero Proximity)
* Whenever the Alpha Hero is within **`85px`** (logical world units) of any Build or Upgrade Pad (empty, built, or Nest), render a crisp **floating pill** directly above the pad (`y = pad.y - pad.radius - 26`, clamped inside the visible camera viewport) using `drawRoundRect(...)`:
  * **Styling:** Dark warm wood backing (`rgba(28, 25, 23, 0.88)`), `2px` `#FACC15` border when affordable (or `#94A3B8` when locked/unaffordable), bold white title + golden `•` + sky/mint role cue (`13px` bold, crisp `1px` drop shadow).
  * **Exact Callout Copy:**
    * Empty / Upgradeable Cave: `Raptor Cave • Faster Rush` → `Trike Cave • Splash Charge` → `Rex Lair • Mega Stomp`
    * Barricade: `Barricade • Slows Horde` → `Stone Wall • +HP` → `Thorn Wall • Reflects`
    * Ptero Watchtower: `Ptero Tower • Hits Flyers` → `Twin Perch • 2x Shots` → `Fire Nest • Pierces`
    * Stego Rock-Slinger: `Stego Slinger • Splash + Slow` → `Heavy Melons • Big Splash` → `Cluster Pop • 3x Boom`
    * Amber Berry Patch: `Berry Patch • +8 Coins` → `+15 Coins` → `+25 Coins`
    * Golden Egg Nest: `Nest Lv.2 • Faster Soldiers` / `Nest Lv.3 • Max Soldiers`
    * Locked Pad: `Needs Nest Lv.2 🥚` / `Needs Nest Lv.3 🥚`

---

## 3. Kingshot Pop-on-Contact Visual Feedback (Canvas 2D)

### 3.1 Circular Spawn-Timer Ring (Main Nest & Dino Caves)
* During **Volcano Siege**, render a crisp clockwise radial spawn-progress ring directly around the **Main Golden Egg Nest** rim (`r = 42px`) and above each built **Dino Cave** arch (`r = 18px`):
  * **Track:** `rgba(28, 25, 23, 0.45)`, `4px` stroke.
  * **Fill Arc:** Bright emerald-gold (`#4ADE80` → `#FACC15` as it nears `100%`), `4px` rounded cap (`ctx.lineCap = 'round'`).
  * **Spawn Burst Pulse:** When the ring hits `100%` and launches a soldier burst, flash the ring white (`#FFFFFF`, `140ms`) and apply a snappy `1.0 → 1.12 → 1.0` bounce on the Nest/Cave so kids *feel* the faster cadence after upgrading!
  * **Rally Whistle Bonus Burst:** Firing **Rally Whistle** flashes a golden `⚡ BONUS RUSH!` ripple across the Nest and every Cave simultaneously.

### 3.2 Differentiated Pop-on-Contact Star-Burst & Dust Puff
When a rushing Pack Soldier collides with a ground invader and **pops on contact**, trigger a crisp, readable cartoon impact scaled by unit tier (all pooled, zero GC):

| Unit Tier | Star-Burst Radius | Star Color & Outline | Shockwave Ring | Dust Puffs & Extra Cue |
| :--- | :--- | :--- | :--- | :--- |
| **Basic Nest Soldier / Lv.1 Raptor** (`40 DMG`) | `22px` (6-point star) | `#FEF08A` fill, `#F97316` stroke (`160ms`) | Subtle white pop ring (`14 → 28px`) | 4 small cream dust puffs + `60ms` white flash on invader |
| **Lv.2 Armored Trike** (`85 DMG`, `42px` knockback) | `34px` (8-point star) | `#38BDF8` core, `#FACC15` outer spikes (`210ms`) | Bold cobalt-gold knockback ring (`18 → 46px`) | 6 dust puffs + tiny comic `POW!` / knockback hop on hit critters |
| **Lv.3 Alpha Rex** (`140 DMG`, `65px` mega-stomp) | `48px` (10-point jagged burst) | `#FFFFFF` core, `#EF4444` & `#FACC15` spikes (`260ms`) | Heavy crimson-gold stomp ring (`24 → 68px`) | 10 radial pebble/dust puffs + brief `±3px` `140ms` micro screen-shake |
