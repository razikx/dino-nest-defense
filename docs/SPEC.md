# Dino Nest Defense — Complete Game Design & Engineering Blueprint

**Dino Nest Defense** is a colorful, touch-first Tower Defense game built for **Web, iPad, and iOS (iPhone)**. A squad of friendly **Hero Dinosaurs** defends a nest of **Golden Eggs** from goofy waves of **Meteor Critters** marching down winding prehistoric trails.

Designed for family play across age groups, the game replaces dense stat menus and tiny mouse UI with **fixed stone build pads**, **oversized tap-to-pop Radial Wheels**, **visual 3-tier dino evolutions**, and **interactive falling Amber Gems** that even turn a single iPad into a natural 2-player co-op experience.

---

## 1. Core Concept & Design Pillars

* **Zero-Reading Clarity:** Every tower role, upgrade tier, enemy type, and power-up is communicated through bold color palettes, distinct silhouettes, and simple icons rather than paragraphs of text.
* **Touch-First Ergonomics:** Built natively for iPad kickstands and iPhone landscape play—large hit targets (`56–64px` on iPad, `44pt+` on iPhone), forgiving 80% sell refunds, and zero drag-and-drop precision frustration.
* **Two-Speed Accessibility:** **Sunny Valley** mode lets younger kids experiment and enjoy the spectacle without hitting a frustrating Game Over wall, while **Volcano Siege** delivers genuine 3-star tactical depth.
* **Zero-Asset Reliability:** Procedural vector/Canvas art and Web Audio API synthesized sound effects keep the bundle tiny, load instantaneously over local Wi-Fi or mobile data, and eliminate external asset pipeline bottlenecks.

---

## 2. The 6 Hero Dino Towers (Stats & 3-Tier Evolutions)

Each tower has **3 visual upgrade levels** (**Lv.1 Baby** → **Lv.2 Geared Up** → **Lv.3 Crowned Hero**). Tapping a placed dino opens its range ring, a big green **Upgrade** button, and an **80% Amber Refund** sell button.

### Tower Roster & Progression Table

| Hero Dino | Color Identity | Role & Targeting | Lv.1 Cost / Stats | Lv.2 Upgrade / Stats | Lv.3 Upgrade / Stats & Evolution Perk |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Raptor Ranger** | Bright Orange | Fast All-Rounder (Ground & Air) | **50 Amber**<br>DMG: 12 \| Rate: 1.8/s \| Range: 150 | **45 Amber**<br>DMG: 18 \| Rate: 2.2/s \| Range: 165 | **80 Amber**<br>DMG: 24 \| Rate: 2.6/s \| Range: 180<br>**Perk:** *Double-Shot* (fires twin pebble darts) |
| **Dilopho Goo** | Neon Yellow-Lime | Crowd Control / Slow (Ground) | **70 Amber**<br>DMG: 8 \| Rate: 0.9/s \| Range: 140<br>Slow: 35% (2.0s) | **60 Amber**<br>DMG: 12 \| Rate: 1.0/s \| Range: 155<br>Slow: 45% (2.5s) | **100 Amber**<br>DMG: 16 \| Rate: 1.1/s \| Range: 170<br>Slow: 50% (3.0s)<br>**Perk:** *Sticky Puddle* (lingers on trail for 3s) |
| **Ankylo Crusher** | Warm Amber-Brown | Heavy Splash / AOE (Ground) | **90 Amber**<br>DMG: 28 \| Rate: 0.7/s \| Range: 115<br>Splash: 65px | **75 Amber**<br>DMG: 42 \| Rate: 0.8/s \| Range: 125<br>Splash: 75px | **120 Amber**<br>DMG: 60 \| Rate: 0.9/s \| Range: 135<br>Splash: 85px<br>**Perk:** *Dizzy Slam* (every 3rd hit stuns for 0.8s) |
| **Ptero Sniper** | Sky Blue | Long-Range & Anti-Air (Ground & Air) | **85 Amber**<br>DMG: 30 \| Rate: 0.8/s \| Range: 260<br>+50% DMG vs. Air | **70 Amber**<br>DMG: 48 \| Rate: 0.95/s \| Range: 295<br>+50% DMG vs. Air | **115 Amber**<br>DMG: 72 \| Rate: 1.1/s \| Range: 330<br>+75% DMG vs. Air<br>**Perk:** *Feather Pierce* (shots pierce 2 critters) |
| **Stego Mortar** | Royal Purple | Heavy Artillery / Armor-Breaker (Ground) | **120 Amber**<br>DMG: 45 \| Rate: 0.45/s \| Range: 230<br>Splash: 70px \| Ignores Armor | **100 Amber**<br>DMG: 70 \| Rate: 0.5/s \| Range: 250<br>Splash: 80px \| Ignores Armor | **150 Amber**<br>DMG: 105 \| Rate: 0.55/s \| Range: 270<br>Splash: 90px \| Ignores Armor<br>**Perk:** *Cluster Melon* (splits into 3 mini-pops) |
| **Brachio Sun-Tree** | Deep Emerald | Economy & Support Aura | **100 Amber**<br>Drops 20 Amber every 10s<br>Aura: +10% Speed (130px) | **85 Amber**<br>Drops 30 Amber every 9s<br>Aura: +15% Speed (150px) | **130 Amber**<br>Drops 45 Amber every 8s<br>Aura: +20% Speed (175px)<br>**Perk:** *Golden Harvest* (bonus gem on wave clear) |

*\*All ranges and splash radii assume a logical `1280 × 720` playfield.*

---

## 3. The Invaders (Meteor Critters) & Wave System

Cartoony purple, charcoal, and lava-orange **Meteor Critters** stand out sharply against the lush jungle and bright Hero Dinos. Defeated critters pop into colorful pebbles, sparkles, and Amber Gems.

### Critter Roster

| Critter | Visual Identity | Base HP | Speed (px/s) | Armor / Trait | Amber Reward | Egg Cost |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Tar Blob** | Goofy purple slime with big wobbly eyes | 45 | 55 | None (baseline walker) | 8 | 1 Egg |
| **Ember Imp** | Tiny zooming orange spark with grin | 28 | 105 | Very fast; weak to Dilopho Goo | 9 | 1 Egg |
| **Rock Beetle** | Chunky grey shell with glowing cracks | 130 | 42 | **50% Armor** vs. rapid-fire; weak to Stego Mortar & Ankylo | 15 | 1 Egg |
| **Pebble Swarm** | Cluster of 5 mini rolling stones | 18 each | 72 | Spawns tightly packed; weak to Ankylo splash | 3 each | 1 Egg |
| **Ash Bat** | Flapping smoky winged critter | 55 | 78 | **Flying** (immune to ground slams & puddles); weak to Ptero Sniper | 12 | 1 Egg |
| **Magma Golem (Boss)** | Massive stomping volcano giant | 950 | 30 | **Boss:** Immune to full stun (50% slow cap); spawns 2 Tar Blobs at 75%, 50%, and 25% HP | 100 | 3 Eggs |

### Wave Telegraphing & Pacing
* **Incoming Bubble:** Before each wave begins, a pulsing **Wave Banner Bubble** floats near the Volcano Cave showing icons of the upcoming critter types.
* **Early-Call Bonus:** Tapping the bubble launches the wave immediately and awards **+15 Bonus Amber**. Otherwise, a gentle 12-second countdown starts the wave automatically.
* **Standard Map Length:** 8 waves on Map 1, 10 waves on Map 2, and 12 waves on Map 3 (always culminating in the **Magma Golem** boss wave).

---

## 4. Game Modes, Maps & Interactive Toys

### Two Visual Difficulty Modes
1. **Sunny Valley (Relaxed / Kid Mode):**
   * **10 Golden Eggs**, 20% slower critter march speed, generous passive Amber trickle (+3 Amber every 4s).
   * **Friendly Rescue:** If critters ever swipe the final egg, a giant cartoon Mama T-Rex sneezes all critters off the screen and refills 3 eggs so younger players never hit a frustrating Game Over screen.
2. **Volcano Siege (Classic Strategy):**
   * **5 Golden Eggs**, standard critter speed, tighter Amber economy, `1x / 2x` speed toggle, and **1–3 Star Ratings** per map:
     * **1 Star:** Complete the final wave.
     * **2 Stars:** Finish with at least 3 Eggs intact.
     * **3 Stars:** Finish with all 5 Eggs intact.

### 3 Handcrafted Maps
1. **Jungle River (Beginner — 8 Waves, 10 Build Pads):**
   * Wide, looping S-curve trail crossing a wooden bridge over a sparkling river. Plenty of overlapping firing pockets for learning tower combos.
2. **Tar Pit Canyon (Intermediate — 10 Waves, 12 Build Pads):**
   * Twin Volcano Caves feed two separate trails that merge at a central canyon bottleneck before reaching the nest. Rewards Ankylo Crushers and Dilopho Goo at the choke point.
3. **Volcano Peak (Challenge — 12 Waves, 11 Build Pads):**
   * Brisker, tighter trail winding around a central **High Ground Pedestal** (marked with a glowing golden rune) that grants **+25% Bonus Range** to whichever Hero Dino sits on it.

### Interactive "Make It Better" Toys
* **Tap-to-Collect Falling Amber:** Popped critters and Brachio Sun-Trees bounce glowing Amber Gems onto the map. Tapping or swiping over them collects them with a rising marimba chime. Ignored gems gently magnetize into the bank after 6 seconds so players are rewarded for tapping without ever being punished for missing them.
  * *Natural 2-Player Co-Op:* On an iPad, one kid can manage tower placement/upgrades while the other acts as the "Amber Collector & Roar Button Presser."
* **Two Big Active Dino Powers (Bottom-Right Corner):**
  * **T-Rex Mega Roar (`45s` cooldown):** A giant cartoon T-Rex head peeks over the screen edge and lets out a goofy roar that **stuns for 2s and pushes back** every critter on the trail.
  * **Ptero Berry Shower (`60s` cooldown):** A flock of Pterodactyls swoops across the screen, raining down 6 tappable bonus Amber Gems (+10 Amber each).
* **Silly Hat Trophy Cave (Meta-Progression):**
  * Stars earned across maps unlock cosmetic hats (**Party Hat, Pixel Sunglasses, Viking Helmet, Pirate Bandana, Golden Crown**) that can be toggled onto all Hero Dinos on the battlefield.

---

## 5. Screen-by-Screen UI & iPad / iOS Adaptive Layout

### Screen Flow
1. **Title Screen:** Animated jungle backdrop, big **PLAY** button (unlocks iOS Web Audio), **Sunny Valley / Volcano Siege** visual mode cards, and a **Trophy Cave** button.
2. **Map Select:** Illustrated island map with 3 glowing prehistoric landmarks showing earned stars (`0/3`).
3. **Gameplay HUD:**
   * **Top-Left:** Golden Egg counter + Amber Gem bank.
   * **Top-Center:** Wave progress pill (`Wave 3 / 8`) with subtle critter icons.
   * **Top-Right:** `1x / 2x` Speed Toggle, Mute/Sound Toggle, and Pause button.
   * **Bottom-Right:** Two large circular Active Power buttons (**T-Rex Roar** & **Ptero Shower**) with radial cooldown fill rings.
4. **Build / Upgrade Radial Wheel:**
   * Tapping an empty stone pad pops open a circular wheel of the 6 Hero Dinos around the pad. Unaffordable dinos appear dimmed with their Amber price badge.
   * Tapping a placed dino displays its translucent range circle, a large green **Upgrade** button (with cost), and a red **Sell (80%)** button.
5. **Victory / Rescue Modal:** Star celebration confetti, stats summary (Critters Popped, Biggest Combo, Eggs Saved), and oversized **Next Map / Replay / Home** buttons.

### iPad & iPhone (iOS) Responsive Rules
* **Landscape-First Safe Framing:** Render the playable map inside a centered `1280 × 720` logical world with decorative jungle/volcano bleed extending to `1600 × 960`.
  * **iPad (`4:3`):** Shows extra jungle treetops top and bottom without cropping any build pads.
  * **iPhone (`19.5:9`):** Shows extra jungle scenery left and right without squishing the path.
* **iOS Safe-Area Insets:** Apply CSS `env(safe-area-inset-left)`, `env(safe-area-inset-right)`, and `env(safe-area-inset-bottom)` to all HUD containers so the Dynamic Island, notch, and home indicator never obstruct buttons.
* **Viewport Height Lock:** Use `height: 100dvh` (not `100vh`) so Safari's dynamic address bar never clips the bottom powers when played in-browser.
* **Portrait Phone Nudge:** If opened on an iPhone held vertically, display a friendly animated **"Rotate Your Phone Sideways!"** overlay rather than shrinking the map into an unplayable strip.
* **PWA Home Screen Ready:** Include `manifest.json` (`display: "standalone"`, `orientation: "landscape"`), `apple-mobile-web-app-capable="yes"`, `apple-mobile-web-app-status-bar-style="black-translucent"`, and a `180 × 180` custom app icon.

---

## 6. Visual Polish & Zero-Asset Web Audio

### Visual "Juice"
* **Tower Expressiveness:** Dinos flip/rotate toward their target, squash-and-stretch on every shot (`scaleX: 1.15, scaleY: 0.85` → `1.0`), and do a celebratory hop with golden sparkles when upgraded.
* **Combat Clarity:** Critters flash solid white for `60ms` on hit. Slowed critters drip lime-green bubbles. Health bars remain hidden until a critter takes damage to keep the battlefield clean.
* **Floating Feedback:** Subtle rising `+8` Amber pops, `STUN!` stars, and `CRIT!` bursts.

### Web Audio Synthesizer Spec
* **Audio Unlock & Lifecycle:** Resume `AudioContext` on the first `pointerdown` / `touchend`. Listen to `visibilitychange` to auto-pause simulation and suspend audio when the user switches apps on iPad/iPhone.
* **Sound Palette:**
  * **Pebble Dart:** Short high-pass white noise burst (`35ms`) + crisp triangle pitch drop (`600Hz → 220Hz`).
  * **Dilopho Goo:** Filtered sine squelch (`420Hz → 140Hz`, resonant low-pass).
  * **Ankylo Slam / Mortar Boom:** Sub-bass sine drop (`120Hz → 35Hz`, `220ms`) + low-pass noise thump.
  * **Amber Collect:** C-major pentatonic marimba chime; consecutive swipes climb the scale.
  * **T-Rex Mega Roar:** Layered sawtooth oscillators sweeping `240Hz → 75Hz` through a resonant bandpass filter with light LFO wobble.

---

## 7. Engineering Architecture & Critical TD Pitfalls

A Tower Defense game should **not** use a physics engine like Matter.js. A deterministic 2D simulation on **HTML5 2D Canvas** is faster, simpler to balance, and guarantees locked 60 FPS on older iPads and iPhones.

### 5 Pitfalls Prevented by Design
1. **Constant-Speed Curved Paths (Arc-Length Baking):** Pre-sample each map's Catmull-Rom / Bezier spline into an evenly spaced **arc-length lookup table** (every `4px`) at map load. Advancing `enemy.distance += enemy.speed * dt` guarantees silky-smooth, constant velocity around tight turns.
2. **120Hz ProMotion & `2x` Speed Consistency:** Run all simulation logic on a **fixed `1/60s` timestep accumulator**. When `2x` speed is active, execute **2 fixed ticks per rendered frame**—never double `dt` directly, or fast projectiles will tunnel past Ember Imps.
3. **Smart Targeting (No Wasted Overkill):** Default towers to **"First"** (highest `distance` along the trail) and track `incomingDamage` per critter so 3 Raptor Rangers don't all waste shots on a 1-HP Tar Blob.
4. **Zero-GC Stutter (Object Pooling):** Pre-allocate reusable pools for `Projectiles`, `Particles`, and `FloatingTexts` (`active: boolean`) so iOS Safari never pauses to garbage-collect mid-wave.
5. **Gesture Locking:** Apply `touch-action: none`, `-webkit-user-select: none`, `-webkit-touch-callout: none`, and `overscroll-behavior: none` to the root container so rapid Amber tapping never triggers Safari zoom or rubber-banding.

### Recommended Tech Stack & Folder Layout
**Vite + React + TypeScript + HTML5 2D Canvas**. Keep the 60 FPS simulation loop completely outside React state; push lightweight HUD snapshots (Amber, Eggs, Wave, Cooldowns) to React only when values change.

```text
src/
├── game/
│   ├── data/
│   │   ├── towers.ts        # 6 Hero Dinos, 3-level stats, costs, perks
│   │   ├── enemies.ts       # 6 Meteor Critters, HP, speed, armor, rewards
│   │   └── maps.ts          # 3 maps: spline points, build pads, wave tables
│   ├── path.ts              # Arc-length spline baker & position/angle lookup
│   ├── simulation.ts        # Fixed-timestep loop, waves, targeting, powers
│   ├── pool.ts              # Object pools for projectiles, particles, text
│   ├── renderer.ts          # High-DPI Canvas world, vector dinos, effects
│   ├── audio.ts             # Web Audio synthesizer + iOS unlock/pause handler
│   └── storage.ts           # localStorage stars, mode unlocks, Silly Hats
├── components/
│   ├── TitleScreen.tsx      # Play button + Sunny Valley / Volcano Siege cards
│   ├── MapSelect.tsx        # 3-map island trail + star badges
│   ├── GameHUD.tsx          # Amber, Eggs, Wave, 1x/2x, Active Powers
│   ├── BuildWheel.tsx       # Touch-friendly radial tower & upgrade menu
│   ├── TrophyCave.tsx       # Silly Hat selector & unlocked dino gallery
│   ├── RotateOverlay.tsx    # iPhone portrait-to-landscape nudge
│   └── EndModal.tsx         # Victory stars / Friendly Rescue / Replay
└── App.tsx
```

---

## 8. Phased 4-Milestone Build Plan

| Milestone | Scope & Deliverable | "Done" Criteria |
| :--- | :--- | :--- |
| **M1: Core TD Greybox** | Arc-length spline path, fixed-timestep loop (`1x`/`2x`), stone build pads, radial menu, 3 basic towers (Raptor, Dilopho, Ankylo), 3 enemy shapes, wave spawner, Egg counter. | Full 5-wave test map is winnable and loseable with clean geometric placeholders; zero projectile tunneling or stalled waves. |
| **M2: Full Roster, Art & Juice** | All 6 Hero Dinos (Lv.1–3 vector art), all 6 Meteor Critters including Magma Golem boss, hit flashes, recoil squash-and-stretch, sticky puddles, explosions, Web Audio SFX. | Every tower role and upgrade tier is instantly readable without text; combat feels lively and snappy. |
| **M3: Maps, Kid Modes & Toys** | All 3 maps, Sunny Valley (with Mama T-Rex Rescue) vs. Volcano Siege (3-star ratings), tappable Amber Gems, T-Rex Mega Roar & Ptero Berry Shower, Silly Hat Trophy Cave, `localStorage` saves. | Younger players have a blast in Sunny Valley (or co-op tapping Amber/Roar) while older players chase 3-star Volcano Siege clears. |
| **M4: iPad & iOS PWA Polish** | Safe-area insets, `100dvh` + `16:9`/`4:3` bleed framing, portrait rotate prompt, Safari gesture locking, Home Screen icons, automated Playwright smoke tests, production deploy. | Launches fullscreen on both iPad and iPhone Home Screens, locks 60 FPS during the final Magma Golem boss wave, and pauses cleanly when switching apps. |
---

## 9. Approved Enhancements & Delivery Decisions

Approved by Juan for **M1–M4** full build, GitHub repo `razikx/dino-nest-defense`, and live GitHub Pages iPad/iPhone PWA (`https://razikx.github.io/dino-nest-defense/`):

1. **Upgrade Bounce & Pad Shimmer:** Placed Hero Dinos display a small bouncing green upgrade arrow whenever the player has enough Amber for their next upgrade (Lv.1→2 or Lv.2→3); empty stone build pads emit a subtle warm shimmer when the player can afford at least one tower.
2. **Anti-Air Visual Hint:** Whenever the upcoming wave (shown in the Wave Banner Bubble) includes **Ash Bats** (flying), display a pulsing winged icon on the banner and highlight **Ptero Sniper** and **Raptor Ranger** with a sky-blue glow inside the Build Radial Wheel so players learn anti-air counters visually without text.
3. **Expressive Nest Eggs & Magma Golem Entrance:** Golden Eggs in the nest wiggle/cheer on wave clear and glance nervously with wide eyes whenever a critter approaches within ~220px of the nest. When the **Magma Golem** spawns on the final wave, trigger a 1-second ground-shake entrance and display a dedicated top boss health bar.
4. **Sunny Valley Silly Hat Unlocks:** In addition to Volcano Siege star unlocks, beating maps in **Sunny Valley** also unlocks starter Silly Hats (e.g., Party Hat on Map 1 clear, Pixel Sunglasses on Map 2 clear) so relaxed runs earn Trophy Cave rewards immediately.
5. **Touch Ergonomics & Radial Wheel Clamping:**
   * Prioritize Amber Gem tap/swipe collection over build-pad taps so swiping across gems never accidentally opens a pad menu underneath.
   * Auto-clamp Build and Upgrade Radial Wheels inward on pads near screen edges so all 6 dino buttons stay 100% inside the safe area on both iPad (`4:3`) and iPhone (`19.5:9`).
6. **Lessons Carried Forward from Dino Drop:**
   * Keep `<canvas>` elements transparent by default (never set a global opaque background on `canvas`).
   * Service worker (`public/sw.js`) must use **network-first with cache fallback** for navigation/HTML requests (`req.mode === 'navigate'`) and cache-first for hashed static assets.
