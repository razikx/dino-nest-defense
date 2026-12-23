# Dino Pack Rush — Complete Mode Design & Engineering Blueprint

**Dino Pack Rush** is an arcade action-defense mode inspired by *Kingshot* ads and *Thronefall*, built as a companion mode to **Dino Nest Defense** for **Web, iPad, and iOS (iPhone)**.

Instead of managing menus from above while enemies walk in a single-file line, players steer a playable **Alpha Dino Hero** around a prehistoric valley, vacuum up bouncing piles of **Amber Coins**, step onto glowing ground pads to pop up **Dino Caves** that flood the field with rushing pack dinos, and construct small **Outpost Towers** and **Barricades** to hold back massive swarms of Meteor Critters.

---

## 1. Core Concept & Design Pillars

* **Zero-Menu Friction ("Step-to-Build"):** No pop-up spreadsheets or nested upgrade trees. Running onto a glowing pad streams coins directly from your hero into the ground, fills a radial progress ring in `0.5s`, and pops the building into place with a dusty bounce.
* **Tactile Coin-Vacuum Loop:** Defeated invaders burst into physical Amber Coins that bounce across the grass and zip into your hero's backpack with a rapid, pitch-climbing *clink-clink-clink* magnet pull.
* **Rushing Pack Chaos:** Dino Caves actively flood the valley with squads of friendly raptors, triceratops, and brawler rexes that sprint out to clash head-on with swarming invaders.
* **Two-Phase Rhythm:** Alternates between a calm **Sunny Prep Phase** (explore, collect coins, build) and an intense **Volcano Siege Phase** (sunset sky shift, swarming waves, frantic hero support), ending with an automatic **Rebuild & Payday** lap.

---

## 2. Playable Alpha Dino Hero & Touch Controls

### Dual Kid-Friendly Control Schemes
Players can seamlessly use either control style without toggling a setting (or lock their favorite in Options):
1. **Floating Thumbstick (Default):** Touch and drag anywhere on the screen; a soft translucent joystick appears under the thumb to steer the Alpha Hero smoothly in 360 degrees.
2. **Tap-to-Run (Toddler / One-Tap Friendly):** Tapping any glowing build pad, coin pile, or invader makes the Alpha Hero automatically sprint straight to that target.

### Hero Mechanics & Stats
* **Auto-Attack:** Whenever an invader enters the hero's attack radius (`95px`), the Alpha Hero automatically lunges/chomps or fires a quick pebble burst—zero attack buttons required.
* **Base Hero Stats:**
  * **Move Speed:** `210 px/s` (fast enough to cross the valley between flanks).
  * **Auto-Attack:** `18 DMG` every `0.45s` (scales up automatically when the Main Golden Egg Nest is upgraded).
  * **Coin Magnet Radius:** `110px` (standard) / `165px` (Sunny Stampede mode).
* **Hero Rally Whistle (Optional Tactical Move):** Holding a finger directly on the Alpha Hero for `0.8s` emits a pulsing golden ring and cheerful chirp, calling up to 6 nearby Pack Dinos to follow the hero to a weak flank for `8 seconds`.
* **Hero Knockout Rules:**
  * **Sunny Stampede (Kid Mode):** Hero never dies—taking heavy hits just causes a silly `2s` dizzy-stars hop before popping right back up.
  * **Volcano Siege (Challenge):** Hero has `120 HP` (regenerates out of combat). If knocked out, they retreat in a dust cloud and respawn at the **Golden Egg Nest** after `5 seconds`.

---

## 3. The Dino Caves / Dens (Your Rushing Pack)

Positioned behind natural canyon choke points are **2 to 4 Large Cave Pads**. Stepping onto them builds and upgrades spawning dens that automatically deploy friendly squads whenever invaders enter the valley.

### Cave Progression & Pack Stats

| Cave Tier | Build / Upgrade Cost | Squad Spawned | Unit HP | Unit DMG | Attack Rate | Move Speed | Combat Behavior & Role |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Lv.1 Raptor Den** | **20 Amber** | 4 Velociraptors | 55 | 12 | 1.6/s | 165 px/s | Sprints straight down the lane, intercepts fast Ember Imps, flanks larger foes. |
| **Lv.2 Triceratops Cave** | **35 Amber** | 3 Armored Trikes + 2 Raptors | Trike: 160<br>Raptor: 65 | Trike: 18<br>Raptor: 14 | Trike: 0.9/s<br>Raptor: 1.6/s | Trike: 115 px/s<br>Raptor: 165 px/s | Trikes charge to the front, deal a mini knockback on first contact, and act as living shields. |
| **Lv.3 Alpha Rex Lair** | **55 Amber** | 1 Brawler Rex + 4 Raptors | Rex: 340<br>Raptor: 80 | Rex: 45 (AOE)<br>Raptor: 16 | Rex: 0.75/s<br>Raptor: 1.8/s | Rex: 105 px/s<br>Raptor: 175 px/s | Rex stomps with a `55px` shockwave that cracks Rock Beetle armor and body-blocks Magma Golems. |

### Cave Rules
* **Mid-Wave Respawns:** When a pack dino is knocked out, it poofs into cartoon dizzy stars and dashes back into its cave. A visible circular timer fills over the cave entrance, and a fresh dino sprints back out every **5 seconds**.
* **Auto-Heal Between Waves:** The instant a wave ends, all surviving pack dinos heal to 100% HP and any knocked-out squad members immediately respawn for free.

---

## 4. Small Outpost Locations (Towers, Barricades & Economy)

Scattered along cliff edges, river bends, and narrow passes are **8 to 12 small glowing Outpost Pads** that support your rushing pack.

| Outpost Plot | Ad Equivalent | Lv.1 Cost & Effect | Lv.2 Upgrade | Lv.3 Upgrade |
| :--- | :--- | :--- | :--- | :--- |
| **Ptero Watchtower** | Archer Tower | **15 Amber**<br>Fires rapid feather darts (`14 DMG`, `1.4/s`, `220px` range); hits flyers. | **25 Amber**<br>*Twin Perch:* 2 Pteros firing simultaneously. | **40 Amber**<br>*Fire-Feather Nest:* Shots pierce 2 critters. |
| **Stego Rock-Slinger** | Catapult / Ballista | **25 Amber**<br>Lobs arcing melon-boulders (`35 DMG`, `65px` splash, `260px` range); ignores armor. | **35 Amber**<br>*Heavy Melons:* `55 DMG`, `80px` splash radius. | **55 Amber**<br>*Cluster Pop:* Splits into 3 mini-explosions. |
| **Log & Bone Barricade** | Castle Gate / Wall | **12 Amber**<br>Seals a choke point (`220 HP`). Invaders stop to chew it; **friendly dinos leap right over it!** | **20 Amber**<br>*Stone Wall:* `450 HP`, resists beetle attacks. | **35 Amber**<br>*Spiky Thorns:* `700 HP` + reflects `10 DMG` per bite. |
| **Amber Berry Patch** | Farm / Mill | **15 Amber**<br>Showers **+8 Amber** in collectible coins after every survived wave. | **25 Amber**<br>Showers **+15 Amber** per wave. | **40 Amber**<br>Showers **+25 Amber** per wave. |
| **Main Golden Egg Nest** | Town Hall / Keep | **Starts at Lv.1** (`500 HP`)<br>Heart of the valley. | **40 Amber**<br>`900 HP`, unlocks outer-ring Outpost Pads, +25% Hero DMG, adds 1 Nest Defender Slinger. | **70 Amber**<br>`1400 HP`, unlocks final elite Cave/Tower pads, +50% Hero DMG, adds 2 Nest Defender Slingers. |

* **Zero-Punishment Auto-Rebuild:** Any Barricade or Outpost smashed during a Siege Wave automatically pops back up at full HP for free once the wave is cleared—keeping the pacing snappy and frustration-free.

---

## 5. Invader Hordes & The Prep-to-Siege Rhythm

### The 3-Step Wave Loop
1. **Sunny Prep Phase:**
   * Bright daylight lighting. Pulsing red **Danger Arrows** appear along the cliff edges showing exactly which lanes the next horde will enter from (with mini critter icons and a count badge like `×24`).
   * Players run around collecting any leftover coins and stepping onto glowing pads to build/upgrade.
   * Tap the big **Battle Horn** button (or step onto the central Rally Stone) to start the wave immediately.
2. **Volcano Siege Phase:**
   * The sky smoothly shifts to dramatic sunset orange and torches/volcano vents glow.
   * Large swarms of **20 to 80 Meteor Critters** pour in from the marked cliff entrances, flowing around obstacles toward the nearest Barricade, Pack Dino, or the **Golden Egg Nest**.
3. **Victory Lap & Payday:**
   * When the final critter pops, the sun returns with a cheerful fanfare.
   * Broken barricades rebuild, knocked-out pack dinos respawn, and every **Amber Berry Patch** erupts in a fountain of bouncing coins for a satisfying pickup lap.

### Swarm Invader Roster

| Critter | Visual Cue | HP | Speed | Target Priority | Coin Drop |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tar Blob** | Bouncy purple slime | 35 | 62 px/s | Nearest Pack Dino / Barricade → Nest | 2 Amber |
| **Ember Imp** | Zooming orange spark | 20 | 115 px/s | Tries to slip past melee toward Towers/Nest | 2 Amber |
| **Rock Beetle** | Armored grey shell | 110 | 45 px/s | **Siege Breaker:** Deals `2x DMG` to Barricades | 5 Amber |
| **Ash Bat** | Flapping smoky flyer | 45 | 85 px/s | **Flying:** Ignores Barricades & ground dinos; targets Towers/Nest | 4 Amber |
| **Magma Golem (Boss)** | Giant stomping lava brute | 850 | 32 px/s | Smashes straight through Barricades; drops 3 Tar Blobs every 25% HP lost | 30 Amber (giant coin shower!) |

---

## 6. Valley Arena Design & 3 Handcrafted Maps

Unlike Classic TD's painted single-file tracks, Pack Rush maps are **open mini-valleys** (`1400 × 900` logical world with smooth camera follow on smaller screens, or full-valley overview on iPad) featuring natural canyon walls, rivers, and 2–3 defensive choke points.

1. **Clover Valley (Beginner — 8 Waves):**
   * Golden Egg Nest sits in the center-south; invaders approach from 2 northern canyon passes.
   * 2 Cave Pads, 2 Barricade passes, 6 Tower/Berry plots. Perfect for learning the step-to-build rhythm.
2. **Twin-Bridge Basin (Intermediate — 10 Waves):**
   * A sparkling river splits the valley with 3 wooden bridge choke points.
   * 3 Cave Pads, 3 Bridge Barricades, 8 Tower/Berry plots. Rewards using the Hero Rally Whistle to reinforce whichever bridge is under heaviest siege.
3. **Crater Fortress (Challenge — 12 Waves):**
   * Circular volcano crater where invaders can attack from all 4 compass points on later waves.
   * 4 Cave Pads, 4 Barricade gates, 10 Tower/Berry plots, culminating in a twin **Magma Golem** final siege.

---

## 7. Visual Polish, Audio & Kid-Friendly Modes

### Difficulty Modes
* **Sunny Stampede (Kid Mode):** Larger coin-vacuum magnet (`165px`), Alpha Hero cannot die (just gets `2s` dizzy stars), every Dino Cave spawns **+1 bonus dino**, and if the Golden Egg Nest ever hits 0 HP, a giant **Mama T-Rex** stomps across the valley, clears the invaders, and heals the Nest to 50% HP.
* **Volcano Siege (Classic Challenge):** Standard Hero HP with `5s` respawn, tighter Amber economy, and **1–3 Star Ratings** per valley based on remaining Nest HP.

### Visual "Juice" & Synthesized Audio
* **Coin Stream Animation:** Standing on a build pad launches glowing golden arcs of coins from the hero's back into the pad at 12 coins/sec, accompanied by rapid rising woodblock ticks (`C5 → G5`), finishing with a deep **pop-thump** and dust puff as the building bounces up (`scale 0.4 → 1.15 → 1.0`).
* **Lively Melee Feedback:** Cartoon dust clouds, `60ms` white hit-flashes, tiny knockback hops, and flying coins keep 60-unit brawls readable and joyful without clutter.
* **Web Audio Cues:** Rapid marimba *clink-clink-clink* on coin vacuum, brassy synth **Battle Horn** on wave start, playful dino chirps on Rally Whistle, and a triumphant chord fanfare on Victory Payday.

---

## 8. Shared Architecture & Engineering Spec (iPad / iOS 60 FPS)

Approximately **75% of the codebase is shared** with Classic Mode (`dinoTDPlan.md`): the Vite + React + TypeScript shell, HTML5 2D Canvas renderer, fixed `1/60s` timestep loop, vector dino art, projectile/particle object pools, Web Audio synthesizer, and iOS PWA safe-area setup.

### 4 Dedicated Pack Rush Modules
Add a clean `packRush/` subfolder alongside the Classic TD engine:

```text
src/game/packRush/
├── hero.ts          # Floating thumbstick + Tap-to-Run steering, auto-attack, coin magnet, Rally Whistle
├── flock.ts         # Spatial-hash Boids & circle separation for 80+ swarming critters & pack dinos
├── buildPads.ts     # Proximity coin-drain animation, Cave spawners, Barricades, Nest upgrades
└── siegeDirector.ts # Prep vs. Siege state machine, cliff danger arrows, auto-rebuild & coin payday
```

### Key Performance & Feel Rules for iPad / iPhone
* **Spatial Hash Grid (No Heavy Physics Engine):** To keep 80 invaders + 18 pack dinos moving smoothly at **60 FPS** on mobile Safari, avoid rigidbody physics. Instead, bucket units into a lightweight **Spatial Hash Grid** (`cellSize = 48px`) each tick and apply simple soft circle-separation vectors (`O(n)` complexity, `< 1ms` per frame).
* **Simple Flow-Field / Waypoint Steering:** Pre-compute a lightweight 2D navigation grid (or choke-point funnel waypoints) per valley so invaders naturally stream around canyon rocks and converge on Barricades or the Golden Egg Nest without getting stuck on corners.
* **Smart Camera Framing:**
  * **iPad (`4:3`):** Can show almost the entire valley at once with subtle gentle zoom toward the Alpha Hero.
  * **iPhone (`19.5:9`):** Smoothly follows the Alpha Hero with damped spring interpolation (`lerp`) while keeping cliff Danger Arrows pinned to the screen edges so off-screen threats are always visible.
* **iOS Safe Areas & Gestures:** Keep the **Battle Horn** and HUD counters padded with `env(safe-area-inset-*)`, lock `touch-action: none` and `height: 100dvh`, and auto-pause on `visibilitychange`.

---

## 9. Phased 3-Milestone Build Plan

| Milestone | Scope & Deliverable | "Done" Criteria |
| :--- | :--- | :--- |
| **M1: Hero, Coins & Step-to-Build** | Open valley arena, Floating Thumbstick + Tap-to-Run hero, bouncing collectible Amber Coins with magnet pull, glowing pads with coin-drain build animation, and 1 working Raptor Den + Ptero Watchtower. | Running around, scooping coins, and popping up a cave feels instantly satisfying in under 30 seconds. |
| **M2: Swarming Combat & Siege Loop** | Spatial-hash flock steering, Prep Phase with cliff Danger Arrows, Battle Horn wave trigger, sunset lighting shift, Barricades (invaders chew / friendly dinos leap), auto-rebuild & Victory Payday. | Full 8-wave Clover Valley run plays smoothly at 60 FPS with 50+ critters and 12+ pack dinos brawling at once. |
| **M3: Full Roster, Maps & iPad/iOS Polish** | All 3 Cave tiers (Raptor, Trike, Rex), all 5 Outpost types, Rally Whistle, Sunny Stampede vs. Volcano Siege modes, all 3 valleys, Magma Golem boss, iPhone camera follow & edge arrows. | Plays effortlessly on both iPad and iPhone Home Screens with zero unreadable clutter or frame drops. |
---

## 10. Approved Enhancements & Integration Standards (v3 Product Spec Addendum)

### Approved Enhancements (Juan Confirmed 2026-12-23)
1. **Shared Silly Hats + Alpha Hero Glow-Up:**
   - The player's currently equipped Silly Hat from the Trophy Cave renders on both the **Alpha Hero** and all rushing **Pack Dinos** in Pack Rush.
   - Upgrading the **Main Golden Egg Nest** (Lv.1 -> Lv.2 -> Lv.3) visually levels up the Alpha Hero (larger dino crest/aura/crown) alongside the +25% / +50% Hero DMG boost.
2. **One Big "Dino Dash" Button (`5s` cooldown):**
   - A single large, tactile bottom-right action button (alongside Rally Whistle when unlocked/available, or cleanly paired without clutter) triggers **Dino Dash**: a short high-speed burst in the movement/facing direction with a brief invulnerability window, coin pickup along the path, and a mini tail-slam knockback against nearby critters (great for clearing Ember Imps or rushing to a weak Barricade).
   - Clear radial/fill cooldown indicator (`5s` cooldown) and cheerful whoosh/stomp Web Audio cue.
3. **Smart Prep-Phase Pad Glow:**
   - During **Sunny Prep**, any affordable Build/Upgrade Pad sitting along the approach lane behind the *next* wave's red **Danger Arrows** pulses with a soft gold highlight ring so young players immediately spot high-value spots to fortify without reading text.
4. **Payday Coin Sweep:**
   - On **Victory Payday** (wave clear), temporarily double the Alpha Hero's coin magnet radius for `4s`.
   - When tapping the **Battle Horn** (or stepping onto the Rally Stone) to start the next wave, automatically vacuum any remaining uncollected coins on the valley floor directly to the hero so players never lose coins or waste time chasing strays.
5. **Clear Ground Runes on Empty Pads:**
   - Every empty Outpost/Cave/Barricade pad displays a crisp, unmistakable silhouette icon (cave arch for Dino Cave, feather/bow for Ptero Watchtower, boulder for Stego Rock-Slinger, wooden gate for Barricade, berry bush for Amber Patch) plus its exact Amber cost right on the ground pad so Step-to-Build never surprises the player.

### Integration, Persistence & Non-Functional Standards
- **Location:** Integrated directly inside `/workspace/code/dino-nest-defense/` as a companion game mode alongside Classic Defense & Endless Expedition.
- **Title Screen Entry:** Clean, kid-friendly mode switcher on the Title Screen (**Classic Defense** vs **Pack Rush**), preserving existing Campaign & Endless Expedition flows untouched.
- **Backward-Compatible Save (`dino-nest-defense:v1:save`):** Extend the existing `localStorage` save schema without breaking v1/v2 saves (e.g., `packRushBestStars`, `packRushCompletedMaps`, `packRushUnlockedMaps` or all 3 valleys playable with star tracking). Keep Sunny Stampede (Kid Mode) and Volcano Siege (Classic Challenge) clearly selectable.
- **Shared Visual & Audio Reuse:** Reuse existing vector dino art helpers, Silly Hat renderer, Web Audio synth engine, and particle/floating-text patterns while isolating Pack Rush simulation inside `src/game/packRush/`.
- **Strict Technical Constraints (Inherited from v1/v2):**
  - Zero new runtime npm dependencies (strictly `react` and `react-dom`).
  - Strict `<meta>` CSP (`script-src 'self'`, `object-src 'none'`, `form-action 'none'`, `no-referrer`), zero third-party scripts/fonts/CDNs.
  - Safari 13+ / iPadOS compatibility: `100%`/`100vh` fallbacks before every `dvh`, no `inset:` CSS shorthands, no `ctx.roundRect()` (use existing `drawRoundRect` helper), `es2019`/`safari13` Vite target.
  - Bump `public/sw.js` cache name from `dino-nest-defense-v3` to `dino-nest-defense-v4`.
  - All code clean, modular, clutter-free, with lean comments explaining key logic.

### Acceptance Criteria (Dual-Gate Release Checklist)
- [ ] Title screen cleanly switches between Classic Defense (Campaign + Endless Expedition) and **Pack Rush** (3 valleys: Clover Valley, Twin-Bridge Basin, Crater Fortress; Sunny Stampede & Volcano Siege difficulties).
- [ ] Dual touch controls work seamlessly on iPad/iPhone and desktop: floating left-thumb joystick + tap-to-run, plus **Dino Dash** (`5s` CD), **Rally Whistle** (`8s` CD), and **Battle Horn** button.
- [ ] Step-to-Build coin drain works smoothly at 12 coins/sec with flying coin arcs, woodblock audio ticks, ground runes, and zero popup menus.
- [ ] Dino Caves (Lv.1 Raptor Den, Lv.2 Triceratops Cave, Lv.3 Alpha Rex Lair) spawn rushing pack dinos that leap over friendly Barricades, respawn every `5s` mid-wave, and auto-heal/respawn between waves.
- [ ] Outposts (Ptero Watchtower, Stego Rock-Slinger, Log & Bone Barricade, Amber Berry Patch, Main Golden Egg Nest Lv.1–3) build, upgrade, attack/produce, and auto-rebuild for free after each wave.
- [ ] All 5 Swarm Invaders (Tar Blob, Ember Imp, Rock Beetle, Ash Bat, Magma Golem boss) behave per spec with spatial-hash `O(n)` separation and smooth waypoint/flow steering at 60 FPS (80+ units).
- [ ] All 5 approved enhancements (Silly Hats + Hero glow-up, Dino Dash, Smart Prep pad glow, Payday coin sweep, Clear pad ground runes) implemented and verified.
- [ ] Unit tests cover spatial hash / flock separation, step-to-build coin drain & upgrades, cave respawns & auto-rebuild, siege director wave transitions, and save backward compatibility; existing 30 v1/v2 tests remain 100% green.
- [ ] `npm run build` and `npm test` pass with zero errors, Safari/CSP/SW-v4 checks pass, and Dual Gate (QA + DevOps & Security) signs off before GitHub push & Pages deploy.
