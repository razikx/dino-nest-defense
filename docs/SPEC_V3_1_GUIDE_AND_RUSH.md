# Dino Nest Defense v3.1 — In-Game Dino Guide & Kingshot Pop-on-Contact Rush

## 1. Goals
1. **In-Game Dino Guide & Clear Identity (Classic Defense + Dino Pack Rush):** Give Juan and Leo instant, kid-friendly visibility into which dino is which, what every dino/building/invader does, and how to play both modes.
2. **Kingshot-Style Pop-on-Contact Soldier Rush (Dino Pack Rush):** Transform Pack Rush's soldier loop into a continuous, punchy stampede where basic Dino Soldiers automatically rush out of the **Main Golden Egg Nest** every few seconds and **pop on contact** with invaders in 1v1 clashes—while Caves, Nest upgrades, Barricades, and Towers clearly speed up spawns or slow/soften the horde.

---

## 2. Pillar A: In-Game Dino Guide & In-Match Labels

### 2.1 Dino Guide Modal (`DinoGuideModal`)
- **Entry Points:**
  - Clean `?` / **Guide** button on the **Title Screen** (opens on the currently selected mode tab: Classic Defense or Pack Rush).
  - Clean `?` button in both **Classic Defense HUD** and **Pack Rush HUD** (auto-pauses the active game while open and resumes cleanly on close).
- **2 Tabs:** `Classic Defense` and `Pack Rush` (auto-selects the active mode when opened mid-match).
- **Kid-Friendly Visual Cards (Zero walls of text):**
  - Each card renders a crisp visual swatch/mini-icon matching the actual in-game dino/building/critter colors & silhouette, its **Name**, **1–2 colored Role Badges** (e.g., `HITS FLYERS`, `ARMOR SPLASH`, `SLOWS`, `BLOCKS`, `POPS ON CONTACT`), and a **short 1-line description**.
  - **Classic Defense Tab:**
    - **How to Play (3 steps):** 1. Tap a glowing pad to place a dino. 2. Tap a placed dino to upgrade it. 3. Tap or swipe Amber Gems to collect them.
    - **Your Dinos:** Raptor Ranger (fast shots, hits flyers), Trike Tank (chomps & slows ground foes), Stego Splasher (big splash, cracks beetle armor), Ptero Sniper (long-range flyer hunter).
    - **Invaders:** Tar Blob, Ember Imp, Rock Beetle (armored), Ash Bat (flying — needs Raptor or Ptero), Magma Golem (boss).
  - **Pack Rush Tab:**
    - **How to Play (3 steps):** 1. Drag anywhere (or tap) to run & vacuum Amber coins. 2. Stand on glowing pads to build & upgrade. 3. Soldiers rush out of your Nest automatically—use Dash, Whistle & Battle Horn!
    - **Rushing Soldiers & Spawners:** Golden Egg Nest (streams basic Dino Soldiers; upgrades spawn more & faster), Raptor Den (fast 1v1 poppers), Triceratops Cave (heavy splash chargers), Alpha Rex Lair (mega stomp shockwave chargers).
    - **Towers, Walls & Farms:** Log & Bone Barricade (stalls horde; friendly dinos leap over!), Ptero Watchtower (snipes flyers & small foes), Stego Rock-Slinger (armor splash + slows horde), Amber Berry Patch (extra coins every wave).
    - **Invaders:** Tar Blob, Ember Imp, Rock Beetle (2x wall breaker), Ash Bat (flying — needs Watchtower/Hero), Magma Golem (boss).

### 2.2 In-Match Quick Identity Labels
- **Classic Defense (`BuildWheel` / `UpgradePopover`):** Show each dino's **short name + 2-word role cue** (e.g. `Raptor • Fast/Air`, `Trike • Slows`, `Stego • Splash`, `Ptero • Anti-Air`) clearly on/under the option so players never have to guess which dino is which.
- **Pack Rush (Canvas / HUD Pad Callout):** When the Hero stands on or near (`< 85px`) any Build/Upgrade Pad during Prep or Siege, render a compact, readable **floating pill label** above the pad naming it and its effect (e.g., `Raptor Cave • Faster Rush`, `Barricade • Slows Horde`, `Ptero Tower • Hits Flyers`, `Stego Slinger • Splash + Slow`, `Berry Patch • +Coins`, `Nest Lv.2 • Faster Soldiers`).

---

## 3. Pillar B: Kingshot-Style Pop-on-Contact Rush (Dino Pack Rush)

### 3.1 Main Golden Egg Nest Continuous Soldier Spawner
- Right from Wave 1 (even with 0 Caves built), the **Main Golden Egg Nest** continuously spawns rushing **Basic Dino Soldiers** (wearing the player's equipped Silly Hat) during every **Siege** wave!
- A visible **circular spawn-progress ring** fills on the Nest (and on every built Dino Cave) so players see the exact cadence and feel the speed boost immediately after upgrading.
- **Nest Spawn Cadence (Volcano Siege / Sunny Stampede):**
  - **Lv.1 Nest:** `1` Dino Soldier every `1.8s` (Sunny: `1.4s`), `40 DMG` pop-on-contact.
  - **Lv.2 Nest:** `2` Dino Soldiers every `1.35s` (Sunny: `1.05s`), `50 DMG` pop-on-contact.
  - **Lv.3 Nest:** `3` Dino Soldiers every `1.0s` (Sunny: `0.8s`), `60 DMG` pop-on-contact.

### 3.2 Pop-on-Contact 1v1 Impact ("Kingshot Ad" Feel)
- Rushing Dino Soldiers sprint straight down active lanes toward the nearest ground invader, **leaping right over friendly Barricades**.
- **On contact with a ground invader:**
  - The soldier **immediately pops** in a crisp cartoon star-burst + dust puff + knockback flash + playful pop SFX!
  - **Basic Nest Soldier / Lv.1 Raptor:** `40 DMG` single-target pop (instantly 1-for-1 pops **Tar Blobs** `35 HP` and **Ember Imps** `20 HP`; takes solid chunks out of Rock Beetles & Magma Golems).
  - **Lv.2 Armored Trike:** `85 DMG` + `42px` knockback shockwave pop (cracks **Rock Beetle** armor and blasts clustered small critters).
  - **Lv.3 Alpha Rex:** `140 DMG` + `65px` mega-stomp AOE pop (armor-cracking explosion that hammers **Magma Golems** and clears swarms).
- **Performance Cap:** Keep a clean pooled cap of **48 active rushing pack dinos** simultaneously so iPad/iPhone Safari stays locked at **60 FPS** even on Crater Fortress Wave 12.

### 3.3 Dino Caves = More Soldiers + Faster Spawn Recovery
- Upgrading a Cave both **speeds up its spawn timer** and adds **stronger pop-on-contact chargers**:
  - **Lv.1 Raptor Den (`20 Amber`):** Spawns `2` rushing Raptors every `2.6s` (Sunny: `2.1s`).
  - **Lv.2 Triceratops Cave (`35 Amber`):** Spawns `1` Armored Trike + `2` Raptors every `2.0s` (Sunny: `1.6s`).
  - **Lv.3 Alpha Rex Lair (`55 Amber`):** Spawns `1` Alpha Rex + `2` Raptors every `1.55s` (Sunny: `1.25s`).
- Between waves (Sunny Prep), any remaining soldiers cheer and dash back into the Nest/Caves cleanly so the next Siege starts fresh.

### 3.4 Barricade, Tower & Rally Whistle Synergy
- **Barricades** hold and bunch up incoming invaders at choke points while your continuous stream of Nest & Cave soldiers leaps over the wall and pops into the stalled horde.
- **Stego Rock-Slingers** apply a **`20%` slow for `1.2s`** on boulder splash hits (in addition to armor-ignoring splash), reinforcing their role in slowing down the horde for your rushing soldiers.
- **Ptero Watchtowers** remain essential for flying **Ash Bats** (which fly over Barricades and ground soldiers) and picking off fast Ember Imps.
- **Rally Whistle (`8s` CD):** Triggers an immediate **Bonus Stampede Burst** (spawns an instant bonus soldier wave from the Nest + every built Cave!) and steers rushing soldiers toward the Hero's side of the valley for `5s`.

---

## 4. Technical & Release Standards
- Zero new runtime dependencies (`react` & `react-dom` only), strict `<meta>` CSP, `no-referrer`, Safari 13+ / `es2019` target, zero `ctx.roundRect()`, zero CSS `inset:`, `100%`/`100vh`/`100dvh` fallbacks, backward-compatible `dino-nest-defense:v1:save`.
- Bump `public/sw.js` `CACHE_NAME` from `dino-nest-defense-v4` → `dino-nest-defense-v5`.
- Update/add unit tests in `tests/packRush.test.ts` covering:
  - Continuous Main Nest soldier spawning at Lv.1/Lv.2/Lv.3 (faster cadence & higher count per level).
  - Pop-on-contact 1v1 takedown on Tar Blob/Ember Imp, Trike splash/knockback pop, Alpha Rex mega-stomp pop.
  - Cave continuous spawn timer acceleration across Lv.1 → Lv.2 → Lv.3 and 48-unit pool cap.
  - Stego Rock-Slinger `20%` slow application & Rally Whistle bonus stampede burst.
  - All existing Classic/Endless/Storage tests remain 100% green.
