# Dino Nest Defense — UI/UX & Visual Design Spec

**Target Platforms:** Web, iPad (`4:3`) & iPhone (`19.5:9`) Landscape-First Safari & Home Screen PWA  
**Audience:** Kids & families (zero-reading-required visual clarity, tactile toy ergonomics, 2-player co-op friendly)  
**Aesthetic Direction:** Vibrant prehistoric storybook toybox—chibi vector Hero Dinos with unmistakable silhouettes, goofy purple/obsidian Meteor Critters for instant friend-vs-foe contrast, and Retina-sharp 2D Canvas art.

> **Carried Lesson from Dino Drop:** Keep all `<canvas>` elements **transparent by default** (`background: transparent`). Never apply a global opaque fill or CSS background rule to `<canvas>`.

---

## 1. Characters: Hero Dinos, Silly Hats & Meteor Critters

### 1.1 The 6 Hero Dino Towers (3 Visual Evolution Tiers)
Every Hero Dino is drawn in a plump chibi silhouette centered on its stone build pad (`base radius r = 24px` in `1280×720` world units), with a consistent `2.5px` dark-tinted outline, top-left specular highlight, expressive eyes that track/flip toward the target, and recoil squash-and-stretch (`scaleX: 1.15, scaleY: 0.85 → 1.0` over `140ms`) on every shot.

| Hero Dino | Primary | Highlight / Belly | Outline / Shadow | Accent / Gear | Lv.1 Baby | Lv.2 Geared Up | Lv.3 Crowned Hero |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **Raptor Ranger** | `#FB923C` (Bright Orange) | `#FFEDD5` | `#9A3412` | `#22C55E` (Bandana) / `#FACC15` (Crown) | Plump orange hatchling with 2 dark stripes & tiny pebble cheek puff | Tied forest-green explorer bandana + dart pouch + sharper head crest | Golden 3-point crown + glowing twin-dart aura (`Double-Shot` twin pebbles) |
| **Dilopho Goo** | `#FACC15` (Sunny Yellow) | `#FEF9C3` | `#854D0E` | `#84CC16` (Neon Lime) | Round yellow dino with small scalloped lime ear-frills | Flared two-tone neon-lime frills + dripping lime goo cheeks + round goggles | Golden crown + bubbling lime halo ring (`Sticky Puddle` leaves glowing goo pools) |
| **Ankylo Crusher** | `#B45309` (Amber-Brown) | `#FDE68A` | `#451A03` | `#F59E0B` (Bronze) / `#FB923C` (Magma) | Rounded armored brown shell with 3 cream studs & stubby club tail | Spiked bronze armor rim + banded oversized club tail | Golden horned crown + glowing magma-cracked club (`Dizzy Slam` starburst on 3rd hit) |
| **Ptero Sniper** | `#38BDF8` (Sky Blue) | `#E0F2FE` | `#0369A1` | `#FDE047` (Beak) / `#D97706` (Goggles) | Perched sky-blue flier with tucked wings, head crest & bright yellow beak | Brass aviator goggles + swept open wings + cyan feather crest | Golden ace crown + shimmering cyan feather-pierce trail (`Feather Pierce`) |
| **Stego Mortar** | `#7C3AED` (Royal Purple) | `#DDD6FE` | `#3B0764` | `#F472B6` (Pink Plates) / `#10B981` (Melon) | Plump purple dino with 3 rounded pink back plates & mini melon lobber | 5 tall pink-tipped plates + bamboo-and-brass mortar harness | Golden crown + glowing triple-melon aura (`Cluster Melon` 3-way pop) |
| **Brachio Sun-Tree** | `#059669` (Deep Emerald) | `#A7F3D0` | `#064E3B` | `#F59E0B` (Amber Fruit) / `#4ADE80` (Aura) | Curled emerald long-neck with tiny two-leaf sprout on head | Lush leafy head-canopy with hanging glowing Amber fruit + soft green aura ring | Golden sun-crown + radiant emerald-gold harvest ring (`Golden Harvest`) |

**Upgrade Hop Celebration:** Upgrading (`Lv.1→2` or `Lv.2→3`) triggers a `280ms` upward hop (`-14px`), `1.0 → 1.24 → 1.0` jelly pop, and 12 golden star particles.

### 1.2 The 5 Silly Hats (Trophy Cave Cosmetics)
Anchored cleanly at `(0, -0.78r)` on every Hero Dino (scales proportionally; sits tilted playfully on Lv.3 crowns or replaces the base crown topper cleanly so silhouettes stay crisp).

| Silly Hat | Unlock Rule | Palette & Visual Cue |
| :--- | :--- | :--- |
| **Party Hat** | Sunny Valley Map 1 clear **OR** `1 ★` | Teal cone (`#14B8A6`) with coral diagonal stripes (`#FB7185`) & bright yellow pom-pom (`#FACC15`) |
| **Pixel Sunglasses** | Sunny Valley Map 2 clear **OR** `3 ★` | Chunky 8-bit matte-black frames (`#18181B`) across eyes with crisp white diagonal pixel shine (`#FFFFFF`) |
| **Viking Helmet** | `5 ★` | Brushed steel dome (`#94A3B8`), golden rim band (`#F59E0B`), and twin curved ivory horns (`#FEF3C7`) |
| **Pirate Bandana** | `7 ★` | Bold crimson wrap (`#DC2626`) with white dots, tied side tails, and a tiny gold dino-paw emblem |
| **Golden Crown** | `9 ★` (All 3 maps 3-starred) | Royal oversized 3-point gold crown (`#FACC15`) with ruby (`#EF4444`) & turquoise (`#38BDF8`) gems + subtle twinkle |

### 1.3 The 6 Meteor Critters (Invaders)
All invaders use cool-dark purple, charcoal-slate, and lava-orange tones so they pop sharply against lush jungle trails and bright Hero Dinos.

| Critter | Size (`r`) | Primary | Secondary / Glow | Outline | Silhouette & Readable Cues |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Tar Blob** | `16px` | `#6B21A8` (Deep Purple) | `#C084FC` (Glossy highlight) | `#3B0764` | Wobbly jelly teardrop with oversized mismatched googly eyes; squishes rhythmically while marching |
| **Ember Imp** | `12px` | `#FF6D00` (Lava Orange) | `#FEF08A` (White-hot core) | `#9A3412` | Tiny teardrop flame-gremlin with cheeky zig-zag grin; leans forward with trailing spark dots |
| **Rock Beetle** | `20px` | `#475569` (Charcoal Slate) | `#F97316` (Glowing lava cracks) | `#1E293B` | Wide, heavy domed stone carapace with metallic bevels (visually telegraphs **50% Armor**) |
| **Pebble Swarm** | `9px` ×5 | `#52525B` (Dark Stone) | `#A855F7` (Violet specks) | `#27272A` | Tight bouncing cluster of 5 mini rolling pebbles with tiny spinning eyes & dust puffs |
| **Ash Bat** | `16px` | `#312E81` (Smoky Indigo) | `#6366F1` (Wings) / `#FBBF24` (Eyes) | `#1E1B4B` | Flapping jagged bat wings rendered **`24px` above the trail** with a soft dark oval **ground shadow** directly on the path (unmistakably flying) |
| **Magma Golem (Boss)** | `34px` | `#1C1917` (Obsidian Rock) | `#EF4444` / `#FACC15` (Molten core) | `#0C0A09` | Towering horned volcanic giant with glowing magma chest ribs and heavy stomping fists; emits subtle crack dust on each step |

### 1.4 Combat Visual Clarity & VFX
* **Hit Flash:** Critters flash solid `#FFFFFF` for `60ms` on damage.
* **Health Bars:** Hidden at full HP; appear cleanly above damaged critters (`width = max(26, r * 2)px`, `height = 5px`, `#1C1917` backing, `#22C55E → #FACC15 → #EF4444` fill).
* **Status Effects:** Slowed critters get a `#84CC16` tint + falling lime goo droplets; Stunned critters show 3 orbiting golden `#FACC15` stars + floating `STUN!` pop.
* **Amber Gems:** Faceted glowing golden-orange hexagon (`#F59E0B` fill, `#FEF08A` inner shine, `#92400E` outline, `14px` visual radius, **`28px` generous tap/swipe pickup radius**). Bounces onto map, pulses softly at `4.5s`, and smoothly magnetizes to the top-left Amber bank at `6.0s`.
* **Projectiles:** Raptor = crisp brown/gold pebble darts; Dilopho = lime slime glob + translucent bubbling trail puddle; Ankylo = expanding amber-gold ground shockwave ring; Ptero = sleek cyan-white feather bolt; Stego = lobbed striped green/pink prehistoric melon with parabolic shadow + confetti-puff blast.

---

## 2. Map Palettes, Landmarks & Safe-Bleed Framing

### 2.1 Logical World & Responsive Bleed Geometry
* **Playable Safe World:** `1280 × 720` logical units (`x: [0..1280]`, `y: [0..720]`). Every trail, build pad, Volcano Cave, and Golden Egg Nest sits strictly inside `[64..1216] × [76..668]` so HUD bars never obscure gameplay.
* **Decorative Bleed Canvas:** `1600 × 960` logical units (`x: [-160..1440]`, `y: [-120..840]`), rendered around the centered `1280×720` safe world.
* **Viewport Scaling Rule:** Compute `scale = Math.min(vw / 1280, vh / 720)` so the entire `1280×720` safe world is always 100% visible, then draw the surrounding `1600×960` bleed to fill the full viewport edge-to-edge:
  * **iPad (`4:3`):** Naturally reveals extra lush treetops/volcano ridges at top and bottom.
  * **iPhone (`19.5:9`):** Naturally reveals extra jungle/canyon scenery at left and right.
* **Build Pads:** Circular carved stone medallions (`r = 28px`, `#94A3B8` face, `#475569` beveled rim, subtle dino-paw engraving).

### 2.2 The 3 Handcrafted Maps

| Map | Terrain Palette | Trail Palette | Signature Landmarks |
| :--- | :--- | :--- | :--- |
| **1. Jungle River** *(8 Waves, 10 Pads)* | Lush meadow `#4ADE80` → `#22C55E`, deep foliage `#15803D` | Sunlit sandy dirt `#E7C891`, bordered by `#B48A5A` pebbles | Winding S-curve trail; sparkling turquoise river (`#38BDF8` with `#E0F2FE` animated ripples) cutting diagonally; chunky wooden plank bridge (`#92400E` / `#D97706`) where trail crosses water; dark stone Volcano Cave on left, leafy Egg Nest on right. |
| **2. Tar Pit Canyon** *(10 Waves, 12 Pads)* | Warm ochre & terracotta mesa `#D97706` → `#B45309`, dusty tan `#FDE68A` ridges | Pale canyon clay `#E5C185`, dark rim `#92400E` | **Twin Volcano Caves** (top-left & bottom-left) feeding two trails that merge at a central canyon bottleneck; 3 bubbling glossy tar pools (`#1E1B4B` with `#7E22CE` sheen & popping purple bubbles) dotting the canyon floor. |
| **3. Volcano Peak** *(12 Waves, 11 Pads)* | Dark basalt plateau `#334155` → `#1E293B`, ash highlights `#475569` | Scorched gravel trail `#64748B`, glowing ember curb `#F97316` | Glowing magma fissures (`#EF4444` → `#FACC15` animated lava pulse) in the bleed & crevices; central **High Ground Pedestal** (elevated stone pad ringed with a glowing rotating golden rune `#FACC15` + subtle `+25%` range sparkle aura). |

---

## 3. Touch-First HUD & iOS Responsive Layout

### 3.1 Viewport, Safe Areas & Touch Standards
* **Root Lock:** `height: 100dvh; width: 100vw; overflow: hidden;` with `viewport-fit=cover`.
* **Safe-Area Padding:** All floating HUD clusters offset by `max(12px, env(safe-area-inset-*))` so iPhone Dynamic Island, notch, and Home Indicator never overlap controls.
* **Gesture Locks:** `touch-action: none; user-select: none; -webkit-user-select: none; -webkit-touch-callout: none; overscroll-behavior: none;` on root and `<canvas>`.
* **Hit Target Minimums:**
  * iPad (`min(vw, vh) >= 600px`): `56–64px` HUD buttons, `72–76px` Active Power buttons, `56px` Radial Wheel slots.
  * iPhone (`min(vw, vh) < 600px`): `44–48px` HUD buttons, `56px` Active Power buttons, `48px` Radial Wheel slots.
* **Typography:** `'Fredoka', ui-rounded, 'SF Pro Rounded', 'Nunito', system-ui, sans-serif` with `font-variant-numeric: tabular-nums` on all counters.

### 3.2 Gameplay HUD Layout (Landscape)
```text
+-------------------------------------------------------------------------+
| [🥚 5] [🔶 140]        [ Wave 3 / 8  👾🦇 ]        [1x/2x] [🔊] [⏸]    |
|                        [ ==== MAGMA GOLEM HP ==== ] (boss wave only)    |
|                                                                         |
|   (Volcano Cave)                                                        |
|   [Wave Banner Bubble: 🦇 +15🔶]                                        |
|                         PLAYABLE WORLD (1280x720)                       |
|                        + Decorative Bleed (1600x960)                    |
|                                                             (Egg Nest)  |
|                                                        [🦖Roar][🦅Berry]|
+-------------------------------------------------------------------------+
```

* **Top-Left Cluster:** Warm wood-trimmed parchment pills (`#FFFBEB` fill, `3px solid #78350F`, `border-radius: 999px`):
  * **Golden Eggs Pill:** Shimmering egg icon + bold count (`5` or `10`). Pulses red briefly if an egg is lost.
  * **Amber Bank Pill:** Faceted Amber icon + bold numeral. Bounces `1.0 → 1.18 → 1.0` on gem collection.
* **Top-Center — Wave Pill & Boss Health Bar:**
  * **Wave Progress Pill:** Dark stone pill (`rgba(28,25,23,0.82)`, `#FFFBEB` text) showing `Wave 3 / 8` + tiny icons of active wave critters.
  * **Boss Health Bar (Magma Golem Entrance):** Slides down smoothly (`260ms`) below the Wave Pill when the boss spawns (paired with a `1.0s` screen ground-shake `±6px` damped). Width `min(380px, 46vw)`, obsidian stone frame, fiery crimson-to-gold fill (`#DC2626 → #F59E0B`), Magma Golem face badge on left, and subtle notch ticks at `75%`, `50%`, and `25%` HP.
* **Top-Right Cluster:** Tactile 3D circular buttons (`border: 3px solid #78350F`, `box-shadow: 0 4px 0 #451A03`):
  * **`1x / 2x` Speed Toggle:** Amber-gold (`#F59E0B`) when `2x` active, parchment when `1x` (shown in Volcano Siege; optional in Sunny Valley).
  * **Mute / Sound Toggle:** Crisp speaker icon (`🔊` / `🔇` with red slash).
  * **Pause Button:** Opens clean overlay (`Resume`, `Restart`, `Trophy Cave`, `Map Select`).
* **Wave Banner Bubble (Near Volcano Cave):**
  * Floating speech-callout anchored near the spawn cave (auto-clamped inside safe bounds) between waves.
  * Displays incoming critter mini-icons, a circular `12s` radial auto-start countdown ring, and a bright green `+15` Amber early-call badge.
  * **Pulsing Flying-Wave Badge:** Whenever the upcoming wave includes **Ash Bats**, display a pulsing sky-blue winged badge (`#38BDF8` glow + flapping bat/wing silhouette) on the bubble edge so players prepare anti-air immediately.
* **Bottom-Right Active Power Buttons:**
  * **T-Rex Mega Roar (`45s`):** Crimson-orange (`#EF4444`, lip `#991B1B`), roaring T-Rex icon + radial SVG cooldown sweep + subtle golden ready pulse.
  * **Ptero Berry Shower (`60s`):** Sky-blue (`#0EA5E9`, lip `#0369A1`), swooping Ptero + Amber gem icon + radial SVG cooldown sweep.

### 3.3 Portrait Phone Rotate Overlay
* **Trigger:** Automatically shown when `viewportWidth < viewportHeight && Math.min(viewportWidth, viewportHeight) < 600` (iPhone held vertically; pauses simulation cleanly while visible).
* **Visuals:** Deep jungle backdrop (`rgba(15, 41, 34, 0.94)`), animated SVG phone rotating smoothly from vertical to horizontal (`0° → -90°` loop), cheerful waving Baby Raptor illustration, bold icon-led header **"Rotate Sideways to Play!"** (compact & friendly).

---

## 4. Radial Wheels, Visual Hints & Expressive Nest Eggs

### 4.1 Build Radial Wheel (Empty Pad Tap)
* **Layout:** 6 circular Hero Dino buttons arranged evenly (`60°` intervals starting at `-90°` top) around the wheel center:
  * **iPad:** `wheelRadius = 96px`, button diameter `58px`.
  * **iPhone:** `wheelRadius = 78px`, button diameter `48px`.
* **Button Content:** Chibi dino portrait + overlapping bottom Amber cost pill (`50`, `70`, `85`, `90`, `100`, `120`). Unaffordable towers render at `opacity: 0.48` with muted grey price pill.
* **Anti-Air Visual Hint (Sky-Blue Glow):** Whenever the upcoming wave (shown in Wave Banner) or current active wave contains **Ash Bats**, **Ptero Sniper** and **Raptor Ranger** buttons glow with a pulsing sky-blue ring (`0 0 0 3px #38BDF8, 0 0 14px rgba(56,189,248,0.85)`) and a tiny top-right sky-blue wing badge.

### 4.2 Upgrade & Sell Radial Wheel (Placed Dino Tap)
* **Range Preview:** Draws the dino's current range as a soft translucent fill (`rgba(255,255,255,0.16)`, `2px` white dashed stroke) plus a faint emerald outer dashed ring showing the upgraded range when Lv.1 or Lv.2.
* **Buttons:** Positioned cleanly above/below or left/right of the dino (`radius = 74px` iPad / `62px` iPhone):
  * **Upgrade Button (Top/Left):** Bright emerald (`#22C55E`, lip `#15803D`), upward arrow + Amber cost pill (dimmed if unaffordable; replaced by non-interactive golden `MAX ★` badge at Lv.3).
  * **Sell Button (Bottom/Right):** Warm coral-red (`#EF4444`, lip `#991B1B`), Amber refund icon + exact `+80%` refund amount.

### 4.3 Radial Wheel Edge-Clamping Geometry
To guarantee all 6 buttons stay 100% inside the safe area on edge pads across iPad (`4:3`) and iPhone (`19.5:9`):
```ts
const margin = wheelRadius + buttonRadius + 12;
const minX = safeInsetLeft + margin;
const maxX = viewportWidth - safeInsetRight - margin;
const minY = Math.max(safeInsetTop + 68, safeInsetTop) + margin; // clears top HUD
const maxY = viewportHeight - safeInsetBottom - margin;

const wheelX = Math.min(maxX, Math.max(minX, padScreenX));
const wheelY = Math.min(maxY, Math.max(minY, padScreenY));
```
* When `hypot(wheelX - padScreenX, wheelY - padScreenY) > 12`, draw a crisp dotted white connector line from the stone pad to the clamped wheel center so the player always sees which pad they're building on.
* **Tap Priority:** Pointer hit-testing checks **Amber Gems first** (`28px` pickup radius) before build pads so swiping over gems never accidentally pops open a wheel underneath.

### 4.4 World-Space Affordances & Expressive Golden Eggs
* **Upgrade-Ready Bounce Arrow:** Any placed Lv.1 or Lv.2 Hero Dino displays a bouncing emerald upward chevron (`#22C55E` fill, `2px` white outline, `6px` vertical bounce at `2.2Hz`) at `(x + 18, y - 22)` whenever `amber >= nextUpgradeCost`.
* **Empty Pad Shimmer:** Empty stone build pads pulse with a soft warm golden-cream inner glow (`rgba(254, 240, 138, 0.38)` sine breath over `2.4s`) whenever `amber >= 50` (cheapest tower affordable).
* **Expressive Golden Eggs (Nest):** Woven twig-and-fern nest at the trail end holding the remaining Golden Eggs (`#FACC15` golden shells with `#FEF9C3` shine & cute chibi faces):
  * **`calm`:** Blinking contented smiles.
  * **`nervous`:** Whenever any critter comes within **`220px`** of the nest, eggs look toward the threat with wide eyes, tiny shiver (`±1.5px`), and a bobbing sky-blue sweat drop (`#38BDF8`).
  * **`cheer`:** On wave clear, eggs hop playfully (`-8px` staggered bounce) with `^ ^` happy eyes and golden sparkles.

---

## 5. Screen Specs & PWA Icons

### 5.1 Title Screen
* **Backdrop:** Animated sunlit jungle & smoking cartoon volcano rendered on a transparent `<canvas>` over a CSS sky gradient (`#1E88E5 → #4FC3F7 → #FEF08A`).
* **Wordmark:** Chunky arched **DINO NEST DEFENSE** logo (`#FFFBEB` fill, `4px` `#78350F` stroke, `0 6px 0 #451A03` shadow) flanked by a smiling Golden Egg and Raptor Ranger.
* **Audio-Unlock Gate (First Load):** Giant pulsing emerald **PLAY** button (`220 × 84px`, `#22C55E`, lip `#15803D`) unlocks iOS Safari Web Audio on first tap, plays a bright marimba fanfare, and smoothly reveals the **Two Visual Mode Cards**:
  * **Sunny Valley Card:** Mint-sky card (`#ECFDF5 → #D1FAE5`, border `#10B981`), illustration of smiling Golden Eggs + sun + `∞` / Mama T-Rex badge.
  * **Volcano Siege Card:** Warm gold-coral card (`#FFFBEB → #FEF3C7`, border `#F59E0B`), illustration of crowned Hero Dino + `★★★` trophy badge.
* **Corner Buttons:** **Trophy Cave** (`64 × 64px` golden crown/hat icon with unlocked hat count badge `N/5`) and **Mute** (`56 × 56px`).

### 5.2 Map Select Island
* **Layout:** Illustrated prehistoric island surrounded by sparkling ocean water (`#0EA5E9`), with a winding dotted path linking **3 glowing landmark medallions**:
  1. **Jungle River** (bridge + river icon, `8 Waves`, `★★★` star slots)
  2. **Tar Pit Canyon** (twin caves + tar bubble icon, `10 Waves`, `★★★` star slots)
  3. **Volcano Peak** (glowing crater + golden pedestal icon, `12 Waves`, `★★★` star slots)
* **Top Bar:** Back button, active Mode toggle pill (**Sunny Valley** ↔ **Volcano Siege**), Total Stars badge (`★ X/9`), and **Trophy Cave** shortcut.

### 5.3 Trophy Cave (Silly Hat Selector & Progress)
* **Container:** Carved stone & warm parchment modal (`max-width: 820px`, `max-height: 88dvh`, `border: 5px solid #78350F`, `border-radius: 26px`).
* **Top Half — Live Hat Preview + Silly Hat Grid:**
  * Left: Chibi Raptor Ranger standing on a stone pedestal wearing the currently equipped hat (tapping makes it hop and chirp).
  * Right: **6 oversized tactile tiles** (`No Hat` + the 5 Silly Hats). Locked hats show dark silhouette + clear icon unlock requirement (`Sunny Map 1` or `★ 5`); unlocked hats show full color and a bright emerald checkmark ring when equipped.
* **Bottom Strip:** Compact 6-dino Hero Showcase showing unlocked/preview chibi portraits (tapping plays each dino's synth voice).

### 5.4 Victory, Defeat & Friendly Rescue Modals
* **Victory Modal:** Confetti burst, animated `1–3` giant golden stars (Volcano Siege) or radiant Sun Medal (Sunny Valley), conditional **"NEW HAT UNLOCKED!"** gleaming card if a Silly Hat was just earned, compact icon-only stat row (`👾 Popped`, `🥚 Saved`, `🔶 Amber`), and huge tactile buttons (`>= 68px` tall): **Next Map** (emerald primary), **Replay** (sky-blue), and **Maps / Home** (warm amber).
* **Friendly Rescue (Sunny Valley):** In-game spectacle—giant cartoon Mama T-Rex peeks from the right edge, lets out a goofy comic sneeze (`ACHOO!`) sweeping all critters off-screen in sparkles, and drops 3 fresh Golden Eggs into the nest with a brief cheerful banner (`Mama T-Rex Helped!`)—zero Game Over screen.
* **Defeat Modal (Volcano Siege):** Friendly, encouraging card ("The Critters Grabbed the Eggs!") with a goofy Tar Blob illustration and oversized **Try Again** (emerald) + **Maps** (amber) buttons.

### 5.5 Opaque PWA Home-Screen Icons & Manifest
All PNG icons in `public/` MUST be **100% opaque** (no transparent corners—iOS applies its own squircle mask):
* `public/apple-touch-icon.png` — `180 × 180`
* `public/icon-192.png` — `192 × 192`
* `public/icon-512.png` — `512 × 512`
* `public/icon-512-maskable.png` — `512 × 512` (key artwork centered inside inner `80%` safe circle)
* **Artwork Composition:** Sunlit jungle sky radial gradient (`#38BDF8 → #FEF08A`), subtle dark volcano + emerald palm leaves in lower corners, a plump smiling **Golden Egg** nestled in a twig nest on the lower-right, and a brave, joyful **Orange Raptor Ranger** (wearing a green explorer bandana) front-and-center with bold `#9A3412` outline and generous padding.
* **Manifest & Meta:**
  * `display: "standalone"`, `orientation: "landscape"`, `theme_color: "#1B4332"`, `background_color: "#0F2922"`
  * `<meta name="apple-mobile-web-app-capable" content="yes" />`
  * `<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />`
  * `<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />`
