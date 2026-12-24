import { describe, expect, it } from 'vitest';
import {
  countAlivePackUnits,
  getCaveSpawnInterval,
  getNestPad,
  getNestSpawnInterval,
  getRemainingPadCost,
  runWaveClearRebuildAndPayday,
  spawnRushingSoldier,
  spawnSpawnerBurst,
  updateContinuousSpawners,
} from '../src/game/packRush/buildPads';
import {
  DINO_DASH_COOLDOWN,
  FIXED_DT,
  HERO_MAGNET_SUNNY,
  HERO_MAGNET_VOLCANO,
  MAX_ACTIVE_PACK_UNITS,
  PAYDAY_MAGNET_DURATION,
  RALLY_COOLDOWN,
  RALLY_DURATION,
  STEGO_SLOW_DURATION,
  HERO_ATTACK_RANGE,
  PAD_COSTS,
  STEGO_SLOW_FACTOR,
  WORLD_H,
  WORLD_W,
} from '../src/game/packRush/constants';
import {
  applyFlockSeparation,
  checkFriendlyBarricadeLeap,
  SpatialHashGrid,
} from '../src/game/packRush/flock';
import { getHeroMagnetRadius } from '../src/game/packRush/hero';
import { PACK_RUSH_VALLEYS } from '../src/game/packRush/maps';
import { PackRushEngine } from '../src/game/packRush/packRushEngine';
import { recordPackRushResult, sanitizeSaveData } from '../src/game/storage';
import { clampOutpostPicker } from '../src/game/packRush/outpostPickerLayout';

describe('Dino Pack Rush v3.1 — Spatial Hash, Flock & Barricade Leap', () => {
  it('separates 85+ invaders and 20+ rushing pack dinos cleanly with zero NaNs or out-of-bounds leaks', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');

    for (let i = 0; i < 85; i++) {
      const id = i % 7 === 0 ? 'ash_bat' : 'tar_blob';
      engine.spawnInvader(id, i % 2, 700 + (i % 5) * 2, 340 + Math.floor(i / 5) * 2);
    }

    const caves = engine.pads.filter((p) => p.kind === 'cave');
    let uid = 200;
    for (const c of caves) {
      c.status = 'BUILT';
      c.level = 3;
      for (let b = 0; b < 4; b++) {
        spawnSpawnerBurst(c, engine.packUnits, 'sunny', () => uid++, 0);
      }
    }
    expect(engine.packUnits.length).toBeGreaterThanOrEqual(20);

    const grid = new SpatialHashGrid();
    for (let step = 0; step < 30; step++) {
      applyFlockSeparation(grid, engine.invaders, engine.packUnits, engine.hero, engine.valley);
    }

    for (const inv of engine.invaders) {
      expect(Number.isFinite(inv.x)).toBe(true);
      expect(Number.isFinite(inv.y)).toBe(true);
      expect(inv.x).toBeGreaterThanOrEqual(20);
      expect(inv.x).toBeLessThanOrEqual(WORLD_W - 20);
      expect(inv.y).toBeGreaterThanOrEqual(20);
      expect(inv.y).toBeLessThanOrEqual(WORLD_H - 20);
    }
    for (const u of engine.packUnits) {
      expect(Number.isFinite(u.x)).toBe(true);
      expect(Number.isFinite(u.y)).toBe(true);
    }
  });

  it('triggers friendly Barricade leap arc without blocking Hero or rushing soldiers', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'sunny');
    const bar = engine.pads.find((p) => p.kind === 'barricade')!;
    bar.status = 'BUILT';
    bar.level = 1;

    engine.hero.x = bar.x;
    engine.hero.y = bar.y;
    engine.hero.leapTimer = 0;
    checkFriendlyBarricadeLeap(engine.hero, engine.pads);
    expect(engine.hero.leapTimer).toBeGreaterThan(0);

    const nest = getNestPad(engine.pads);
    const soldier = spawnRushingSoldier(nest, 'raptor', 40, engine.packUnits, () => 999)!;
    soldier.x = bar.x;
    soldier.y = bar.y;
    checkFriendlyBarricadeLeap(soldier, engine.pads);
    expect(soldier.leapTimer).toBeGreaterThan(0);
  });
});

describe('Dino Pack Rush v3.1 — Step-to-Build, Nest Gating & Continuous Spawners', () => {
  it('drains 12 coins/sec, banks partial paidCoins on leave, and pops building on completion', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    engine.amber = 50;

    const pteroPad = engine.pads.find((p) => p.kind === 'ptero_tower')!;
    expect(pteroPad.status).toBe('EMPTY');
    expect(getRemainingPadCost(pteroPad)).toBe(15);

    engine.hero.x = pteroPad.x;
    engine.hero.y = pteroPad.y;
    for (let i = 0; i < 14; i++) engine.step(FIXED_DT);
    expect(engine.chooseOutpostKind(pteroPad.id, 'ptero_tower')).toBe(true);
    for (let i = 0; i < 30; i++) engine.step(FIXED_DT);
    expect(pteroPad.paidCoins).toBeGreaterThanOrEqual(5);
    expect(pteroPad.paidCoins).toBeLessThanOrEqual(7);
    expect(pteroPad.status).toBe('EMPTY');

    const banked = pteroPad.paidCoins;
    engine.hero.x = pteroPad.x + 200;
    engine.step(FIXED_DT);
    expect(pteroPad.paidCoins).toBe(banked);

    engine.hero.x = pteroPad.x;
    for (let i = 0; i < 75; i++) engine.step(FIXED_DT);
    expect(pteroPad.status).toBe('BUILT');
    expect(pteroPad.level).toBe(1);
    expect(pteroPad.paidCoins).toBe(0);
    expect(engine.amber).toBe(35);
  });

  it('unlocks Lv.2 and Lv.3 outer pads and scales Hero radius when upgrading Golden Egg Nest', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const nest = getNestPad(engine.pads);
    const lv2Pad = engine.pads.find((p) => p.unlockNestLevel === 2)!;
    const lv3Pad = engine.pads.find((p) => p.unlockNestLevel === 3)!;
    expect(lv2Pad.status).toBe('LOCKED');
    expect(lv3Pad.status).toBe('LOCKED');
    expect(engine.hero.radius).toBe(24);

    engine.amber = 150;
    engine.hero.x = nest.x;
    engine.hero.y = nest.y;
    for (let i = 0; i < 240; i++) engine.step(FIXED_DT);
    expect(nest.level).toBe(2);
    expect(lv2Pad.status).toBe('EMPTY');
    expect(lv3Pad.status).toBe('LOCKED');
    expect(engine.hero.radius).toBe(27);

    for (let i = 0; i < 400; i++) engine.step(FIXED_DT);
    expect(nest.level).toBe(3);
    expect(lv3Pad.status).toBe('EMPTY');
    expect(engine.hero.radius).toBe(30);
  });

  it('continuously spawns Basic Dino Soldiers from Main Nest at Lv.1/Lv.2/Lv.3 cadences even with 0 Caves built', () => {
    expect(getNestSpawnInterval(1, 'volcano')).toBe(1.8);
    expect(getNestSpawnInterval(1, 'sunny')).toBe(1.4);
    expect(getNestSpawnInterval(2, 'volcano')).toBe(1.35);
    expect(getNestSpawnInterval(2, 'sunny')).toBe(1.05);
    expect(getNestSpawnInterval(3, 'volcano')).toBe(1.0);
    expect(getNestSpawnInterval(3, 'sunny')).toBe(0.8);

    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const nest = getNestPad(engine.pads);
    expect(engine.pads.filter((p) => p.kind === 'cave' && p.status === 'BUILT').length).toBe(0);

    // Does NOT spawn during PREP
    let uid = 100;
    updateContinuousSpawners(engine.pads, engine.packUnits, 'volcano', 'PREP', 2.5, () => uid++);
    expect(engine.packUnits.length).toBe(0);

    // Lv.1 Nest during SIEGE: 1 soldier (40 DMG) after 1.8s
    updateContinuousSpawners(engine.pads, engine.packUnits, 'volcano', 'SIEGE', 1.81, () => uid++);
    expect(engine.packUnits.length).toBe(1);
    expect(engine.packUnits[0].damage).toBe(40);

    // Lv.2 Nest during SIEGE: 2 soldiers (50 DMG) after 1.35s
    engine.packUnits = [];
    nest.level = 2;
    nest.spawnTimer = 0;
    updateContinuousSpawners(engine.pads, engine.packUnits, 'volcano', 'SIEGE', 1.36, () => uid++);
    expect(engine.packUnits.length).toBe(2);
    expect(engine.packUnits.every((u) => u.damage === 50)).toBe(true);

    // Lv.3 Nest during SIEGE: 3 soldiers (60 DMG) after 1.0s
    engine.packUnits = [];
    nest.level = 3;
    nest.spawnTimer = 0;
    updateContinuousSpawners(engine.pads, engine.packUnits, 'volcano', 'SIEGE', 1.01, () => uid++);
    expect(engine.packUnits.length).toBe(3);
    expect(engine.packUnits.every((u) => u.damage === 60)).toBe(true);
  });

  it('accelerates Cave spawn cadence across Lv.1 -> Lv.2 -> Lv.3, enforces 48-unit pool cap, and recalls on wave clear', () => {
    expect(getCaveSpawnInterval(1, 'volcano')).toBe(2.6);
    expect(getCaveSpawnInterval(1, 'sunny')).toBe(2.1);
    expect(getCaveSpawnInterval(2, 'volcano')).toBe(2.0);
    expect(getCaveSpawnInterval(2, 'sunny')).toBe(1.6);
    expect(getCaveSpawnInterval(3, 'volcano')).toBe(1.55);
    expect(getCaveSpawnInterval(3, 'sunny')).toBe(1.25);

    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const cave = engine.pads.find((p) => p.kind === 'cave')!;
    const bar = engine.pads.find((p) => p.kind === 'barricade')!;
    const berry = engine.pads.find((p) => p.kind === 'berry_patch')!;
    let uid = 500;

    // Lv.1 Raptor Den -> 2 Raptors
    cave.status = 'BUILT';
    cave.level = 1;
    spawnSpawnerBurst(cave, engine.packUnits, 'volcano', () => uid++, 0);
    expect(engine.packUnits.map((u) => u.kind)).toEqual(['raptor', 'raptor']);

    // Lv.2 Triceratops Cave -> 1 Trike + 2 Raptors
    engine.packUnits = [];
    cave.level = 2;
    spawnSpawnerBurst(cave, engine.packUnits, 'volcano', () => uid++, 0);
    expect(engine.packUnits.map((u) => u.kind)).toEqual(['trike', 'raptor', 'raptor']);

    // Lv.3 Alpha Rex Lair -> 1 Rex + 2 Raptors
    engine.packUnits = [];
    cave.level = 3;
    spawnSpawnerBurst(cave, engine.packUnits, 'volcano', () => uid++, 0);
    expect(engine.packUnits.map((u) => u.kind)).toEqual(['rex', 'raptor', 'raptor']);

    // Strict 48-unit active pool cap
    for (let i = 0; i < 30; i++) {
      spawnSpawnerBurst(cave, engine.packUnits, 'volcano', () => uid++, 0);
    }
    expect(countAlivePackUnits(engine.packUnits)).toBe(MAX_ACTIVE_PACK_UNITS);

    // Wave-clear auto-rebuilds destroyed barricade, pays berry bonus, and marks soldiers recalling
    bar.status = 'DESTROYED';
    bar.level = 1;
    bar.maxHp = 220;
    bar.hp = 0;
    berry.status = 'BUILT';
    berry.level = 1;

    let berryBonus = 0;
    runWaveClearRebuildAndPayday(engine.pads, engine.packUnits, (_p, bonus) => {
      berryBonus += bonus;
    });
    expect(bar.status).toBe('BUILT');
    expect(bar.hp).toBe(220);
    expect(berryBonus).toBe(8);
    expect(engine.packUnits.every((u) => u.recalling)).toBe(true);

    // Stepping simulation recalls soldiers cleanly back into Cave/Nest
    for (let i = 0; i < 120; i++) engine.step(FIXED_DT);
    expect(countAlivePackUnits(engine.packUnits)).toBe(0);
  });
});

describe('Dino Pack Rush v3.1 — Pop-on-Contact Combat, Stego Slow & Rally Bonus Burst', () => {
  it('1-for-1 pops Tar Blob & Ember Imp with Basic Nest Soldier / Raptor on contact', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const nest = getNestPad(engine.pads);

    const blob = engine.spawnInvader('tar_blob', 0, 500, 400)!;
    const soldier = spawnRushingSoldier(nest, 'raptor', 40, engine.packUnits, () => 701)!;
    soldier.x = blob.x + 8;
    soldier.y = blob.y;

    engine.step(FIXED_DT);
    expect(blob.alive).toBe(false);
    expect(soldier.alive).toBe(false);

    const imp = engine.spawnInvader('ember_imp', 0, 540, 400)!;
    const soldier2 = spawnRushingSoldier(nest, 'raptor', 40, engine.packUnits, () => 702)!;
    soldier2.x = imp.x + 6;
    soldier2.y = imp.y;

    engine.step(FIXED_DT);
    expect(imp.alive).toBe(false);
    expect(soldier2.alive).toBe(false);
  });

  it('pops Lv.2 Armored Trike with 85 DMG + 42px knockback shockwave and Lv.3 Alpha Rex with 140 DMG + 65px AOE + shake', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const nest = getNestPad(engine.pads);

    // Lv.2 Trike cracks Rock Beetle armor (110 -> 25 HP) and splashes nearby Tar Blob (35 -> dead)
    const beetle = engine.spawnInvader('rock_beetle', 0, 600, 400)!;
    const nearbyBlob = engine.spawnInvader('tar_blob', 0, 630, 400)!;
    const trike = spawnRushingSoldier(nest, 'trike', null, engine.packUnits, () => 801)!;
    trike.x = beetle.x - 10;
    trike.y = beetle.y;

    engine.step(FIXED_DT);
    expect(trike.alive).toBe(false);
    expect(nearbyBlob.alive).toBe(false);
    expect(beetle.hp).toBe(110 - 85);
    expect(Math.hypot(beetle.knockbackVx, beetle.knockbackVy)).toBeGreaterThan(0);

    // Lv.3 Alpha Rex mega-stomp deals 140 armor-ignoring DMG across 65px and triggers micro screen-shake
    const beetle2 = engine.spawnInvader('rock_beetle', 0, 800, 400)!;
    const boss = engine.spawnInvader('magma_golem', 0, 845, 400)!;
    const bossHpBefore = boss.hp;
    const rex = spawnRushingSoldier(nest, 'rex', null, engine.packUnits, () => 802)!;
    rex.x = beetle2.x - 12;
    rex.y = beetle2.y;

    engine.step(FIXED_DT);
    expect(rex.alive).toBe(false);
    expect(beetle2.alive).toBe(false);
    expect(boss.hp).toBe(bossHpBefore - 140);
    expect(engine.shakeTimer).toBeGreaterThan(0);
  });

  it('applies 20% slow for 1.2s when Stego Rock-Slinger boulder splash hits ground invaders', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const stego = engine.pads.find((p) => p.kind === 'stego_slinger')!;
    stego.status = 'BUILT';
    stego.level = 1;
    stego.fireCooldown = 0;

    const beetle = engine.spawnInvader('rock_beetle', 0, stego.x + 80, stego.y)!;
    expect(beetle.slowTimer).toBe(0);
    expect(beetle.slowFactor).toBe(1);

    // Step ~1s so Stego fires and boulder arcs & detonates on beetle
    for (let i = 0; i < 65; i++) {
      engine.step(FIXED_DT);
      if (beetle.slowTimer > 0) break;
    }

    expect(beetle.slowTimer).toBeGreaterThan(0);
    expect(beetle.slowTimer).toBeLessThanOrEqual(STEGO_SLOW_DURATION);
    expect(beetle.slowFactor).toBe(STEGO_SLOW_FACTOR);
  });

  it('triggers Bonus Stampede Burst from Nest + every built Cave on Rally Whistle and steers soldiers for 5s', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const cave = engine.pads.find((p) => p.kind === 'cave')!;
    cave.status = 'BUILT';
    cave.level = 2; // 1 Trike + 2 Raptors

    // Main Nest Lv.1 (1 Raptor) + Cave Lv.2 (1 Trike + 2 Raptors) = 4 instant bonus soldiers
    const steered = engine.activateRallyWhistle();
    expect(steered).toBe(4);
    expect(engine.packUnits.length).toBe(4);
    expect(engine.hero.rallyCooldown).toBe(RALLY_COOLDOWN);
    expect(engine.packUnits.every((u) => u.rallyFollowTimer === RALLY_DURATION)).toBe(true);
    // Cannot fire again while on 8s cooldown
    expect(engine.activateRallyWhistle()).toBe(0);
  });
});

describe('Dino Pack Rush v3.1 — Siege Director, Enhancements, Rescue & Storage', () => {
  it('transitions PREP -> SIEGE -> PAYDAY -> PREP, vacuums coins on Battle Horn, and doubles magnet during Payday', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    expect(engine.director.phase).toBe('PREP');
    expect(engine.director.getNextWaveLaneIds(engine.valley)).toEqual([0]);

    engine.spawnCoinShower(200, 200, 6);
    expect(engine.triggerBattleHorn()).toBe(true);
    expect(engine.director.phase).toBe('SIEGE');
    const activeCoins = engine.coins.items.filter((c) => c.active);
    expect(activeCoins.length).toBeGreaterThan(0);
    expect(activeCoins.every((c) => c.vacuuming)).toBe(true);

    for (const q of engine.director.spawnQueues) q.spawned = q.group.count;
    engine.invaders = [];
    engine.step(FIXED_DT);
    expect(engine.director.phase).toBe('PAYDAY');
    expect(engine.hero.paydayMagnetTimer).toBeCloseTo(PAYDAY_MAGNET_DURATION, 1);
    expect(getHeroMagnetRadius(engine.hero, 'volcano')).toBe(HERO_MAGNET_VOLCANO * 2);
    expect(getHeroMagnetRadius(engine.hero, 'sunny')).toBe(HERO_MAGNET_SUNNY * 2);

    for (let i = 0; i < 250; i++) engine.step(FIXED_DT);
    expect(engine.director.phase).toBe('PREP');
    expect(engine.director.waveIndex).toBe(1);
  });

  it('activates Dino Dash (5s CD + knockback + damage)', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const inv = engine.spawnInvader('tar_blob', 0, engine.hero.x + 40, engine.hero.y)!;
    const hpBefore = inv.hp;

    expect(engine.activateDinoDash()).toBe(true);
    expect(engine.hero.dashCooldown).toBe(DINO_DASH_COOLDOWN);
    expect(inv.hp).toBeLessThan(hpBefore);
    expect(Math.hypot(inv.knockbackVx, inv.knockbackVy)).toBeGreaterThan(0);
    expect(engine.activateDinoDash()).toBe(false);
  });

  it('splits Magma Golem boss at 75%/50%/25% HP and triggers Sunny Stampede Mama T-Rex rescue without crashing', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'sunny');
    const boss = engine.spawnInvader('magma_golem', 0, 700, 500)!;
    const countBefore = engine.invaders.length;

    engine.damageInvader(boss, Math.ceil(boss.maxHp * 0.3), true);
    expect(engine.invaders.length).toBe(countBefore + 3);

    const nest = getNestPad(engine.pads);
    nest.hp = 5;
    for (const inv of engine.invaders) {
      inv.x = nest.x;
      inv.y = nest.y;
      inv.attackCooldown = 0;
    }
    expect(() => engine.step(FIXED_DT)).not.toThrow();
    expect(engine.gamePhase).toBe('PLAYING');
    expect(engine.invaders.length).toBe(0);
    expect(nest.hp).toBe(Math.round(nest.maxHp * 0.5));
    expect(engine.rescueBannerTimer).toBeGreaterThan(0);
  });

  it('preserves v1/v2 saves and sanitizes v3 Pack Rush valley stars and Sunny clears', () => {
    const legacyV2 = {
      version: 1,
      stars: { jungle_river: 3, tar_pit_canyon: 2, volcano_peak: 1 },
      sunnyCleared: ['jungle_river'],
      unlockedHats: ['party_hat'],
      equippedHat: 'party_hat',
      muted: true,
      bestEndlessWave: { sunny: 12, volcano: 9 },
      dailyBestWave: { date: '2026-12-23', sunny: 8, volcano: 5 },
    };

    const migrated = sanitizeSaveData(legacyV2);
    expect(migrated.stars.jungle_river).toBe(3);
    expect(migrated.bestEndlessWave.sunny).toBe(12);
    expect(migrated.packRushStars).toEqual({
      clover_valley: 0,
      twin_bridge_basin: 0,
      crater_fortress: 0,
    });
    expect(migrated.packRushSunnyCleared).toEqual([]);

    const dirty = sanitizeSaveData({
      ...legacyV2,
      packRushStars: { clover_valley: 99, twin_bridge_basin: -4, bogus_valley: 3 },
      packRushSunnyCleared: ['crater_fortress', 'crater_fortress', 'invalid_id'],
    });
    expect(dirty.packRushStars.clover_valley).toBe(3);
    expect(dirty.packRushStars.twin_bridge_basin).toBe(0);
    expect(dirty.packRushSunnyCleared).toEqual(['crater_fortress']);

    const afterWin = recordPackRushResult(migrated, 'clover_valley', 'volcano', 2);
    const afterLowerWin = recordPackRushResult(afterWin, 'clover_valley', 'volcano', 1);
    expect(afterLowerWin.packRushStars.clover_valley).toBe(2);
    const afterSunny = recordPackRushResult(afterLowerWin, 'clover_valley', 'sunny', 3);
    expect(afterSunny.packRushSunnyCleared).toEqual(['clover_valley']);
    expect(afterSunny.stars.jungle_river).toBe(3);
  });

  it('defines all 3 handcrafted valleys with valid waves and pads', () => {
    expect(PACK_RUSH_VALLEYS.clover_valley.waves.length).toBe(8);
    expect(PACK_RUSH_VALLEYS.twin_bridge_basin.waves.length).toBe(10);
    expect(PACK_RUSH_VALLEYS.crater_fortress.waves.length).toBe(12);
    const finale = PACK_RUSH_VALLEYS.crater_fortress.waves[11];
    const bossCount = finale.groups
      .filter((g) => g.invaderId === 'magma_golem')
      .reduce((sum, g) => sum + g.count, 0);
    expect(bossCount).toBe(2);
  });
});

describe('Pack Rush polish — Pad Dwell Gate (no accidental coin drain)', () => {
  function setupPad() {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    engine.amber = 50;
    const pad = engine.pads.find((p) => p.kind === 'ptero_tower' && p.status === 'EMPTY')!;
    return { engine, pad };
  }

  it('drains 0 coins when sprinting straight across a pad at 210 px/s (~0.50s pass-through)', () => {
    const { engine, pad } = setupPad();
    const triggerR = pad.radius + 22;
    const startX = pad.x - triggerR - 30;
    engine.hero.x = startX;
    engine.hero.y = pad.y;
    engine.hero.vx = 0;
    engine.hero.vy = 0;
    engine.handleKeyDown('d');

    let insideTicks = 0;
    for (let i = 0; i < 90 && engine.hero.x < pad.x + triggerR + 30; i++) {
      engine.step(FIXED_DT);
      const d = Math.hypot(engine.hero.x - pad.x, engine.hero.y - pad.y);
      if (d <= triggerR) insideTicks++;
    }
    engine.handleKeyUp('d');

    // ~96px dead-center crossing at 210 px/s ≈ 0.46s inside the trigger zone.
    expect(insideTicks).toBeGreaterThan(20);
    expect(insideTicks * FIXED_DT).toBeLessThan(0.55);
    expect(engine.hero.x).toBeGreaterThan(pad.x + triggerR);
    expect(pad.paidCoins).toBe(0);
    expect(engine.amber).toBe(50);
    expect(pad.status).toBe('EMPTY');
    expect(pad.dwellTimer).toBe(0);
  });

  it('drains 0 coins while Dino Dashing across a pad', () => {
    const { engine, pad } = setupPad();
    engine.hero.x = pad.x - 40;
    engine.hero.y = pad.y;
    engine.handleKeyDown('d');
    expect(engine.activateDinoDash()).toBe(true);

    let dashTicksOnPad = 0;
    while (engine.hero.dashTimer > 0) {
      engine.step(FIXED_DT);
      if (engine.hero.dashTimer > 0 && Math.hypot(engine.hero.x - pad.x, engine.hero.y - pad.y) <= pad.radius + 22) {
        dashTicksOnPad++;
        expect(pad.dwellTimer).toBe(0);
      }
      if (dashTicksOnPad > 60) break;
    }
    engine.handleKeyUp('d');

    expect(dashTicksOnPad).toBeGreaterThan(0);
    expect(pad.paidCoins).toBe(0);
    expect(engine.amber).toBe(50);
  });

  it('locks in after 0.20s when stopping on a pad, then drains smoothly to complete the build', () => {
    const { engine, pad } = setupPad();
    engine.hero.x = pad.x;
    engine.hero.y = pad.y;

    // Before 0.20s stopped dwell: no drain yet, lock-in ring in progress.
    for (let i = 0; i < 9; i++) engine.step(FIXED_DT);
    expect(pad.paidCoins).toBe(0);
    expect(pad.dwellLocked).toBe(false);
    expect(pad.dwellTimer).toBeGreaterThan(0);

    for (let i = 0; i < 4; i++) engine.step(FIXED_DT);
    expect(pad.dwellLocked).toBe(true);
    expect(engine.chooseOutpostKind(pad.id, 'ptero_tower')).toBe(true);

    // Smooth 12 coins/sec drain after lock-in.
    for (let i = 0; i < 30; i++) engine.step(FIXED_DT);
    expect(pad.paidCoins).toBeGreaterThanOrEqual(5);
    expect(pad.paidCoins).toBeLessThanOrEqual(7);

    for (let i = 0; i < 60; i++) engine.step(FIXED_DT);
    expect(pad.status).toBe('BUILT');
    expect(pad.level).toBe(1);
    expect(engine.amber).toBe(35);
  });
});

describe('Dino Pack Rush v3.3 — Flexible Outpost Picker', () => {
  function setupOutpost(valley: 'clover_valley' | 'twin_bridge_basin' | 'crater_fortress' = 'clover_valley') {
    const engine = new PackRushEngine();
    engine.startValley(valley, 'volcano');
    engine.amber = 60;
    const pad = engine.pads.find((p) => p.isFlexibleOutpost && p.status === 'EMPTY')!;
    engine.hero.x = pad.x;
    engine.hero.y = pad.y;
    return { engine, pad };
  }

  it('starts every small Outpost pad unchosen in handcrafted and procedural valleys, keeping nest/cave/barricade dedicated', () => {
    for (const valley of ['clover_valley', 'twin_bridge_basin', 'crater_fortress'] as const) {
      const engine = new PackRushEngine();
      engine.startValley(valley, 'sunny');
      const outposts = engine.pads.filter((p) => p.isFlexibleOutpost);
      expect(outposts.length).toBeGreaterThan(0);
      expect(outposts.every((p) => !p.outpostChosen)).toBe(true);
      for (const p of engine.pads) {
        if (p.kind === 'nest' || p.kind === 'cave' || p.kind === 'barricade') {
          expect(p.isFlexibleOutpost).toBe(false);
          expect(p.outpostChosen).toBe(true);
        }
      }
    }
    const endless = new PackRushEngine();
    endless.startEndlessValley('volcano', { seed: 4242, biome: 'glacier', laneCount: 3 });
    const proceduralOutposts = endless.pads.filter((p) => p.isFlexibleOutpost);
    expect(proceduralOutposts.length).toBeGreaterThanOrEqual(6);
    expect(proceduralOutposts.every((p) => !p.outpostChosen && p.level === 0)).toBe(true);
  });

  it('opens the pending picker after dwell without draining coins, and auto-closes when the Hero walks off', () => {
    const { engine, pad } = setupOutpost();
    expect(engine.getHudSnapshot().outpostPicker).toBeNull();

    for (let i = 0; i < 8; i++) engine.step(FIXED_DT);
    expect(engine.getHudSnapshot().outpostPicker).toBeNull();

    for (let i = 0; i < 8; i++) engine.step(FIXED_DT);
    const picker = engine.getHudSnapshot().outpostPicker;
    expect(picker).not.toBeNull();
    expect(picker!.padId).toBe(pad.id);
    expect(Number.isFinite(picker!.screenX)).toBe(true);
    expect(Number.isFinite(picker!.screenY)).toBe(true);
    expect(picker!.amber).toBe(60);

    for (let i = 0; i < 60; i++) engine.step(FIXED_DT);
    expect(pad.paidCoins).toBe(0);
    expect(engine.amber).toBe(60);
    expect(pad.outpostChosen).toBe(false);

    engine.hero.x = pad.x + 300;
    engine.step(FIXED_DT);
    expect(engine.getHudSnapshot().outpostPicker).toBeNull();
  });

  it('auto-closes the picker when the Hero starts Dino Dashing or the game pauses', () => {
    const { engine } = setupOutpost();
    for (let i = 0; i < 16; i++) engine.step(FIXED_DT);
    expect(engine.getHudSnapshot().outpostPicker).not.toBeNull();
    engine.togglePause();
    expect(engine.getHudSnapshot().outpostPicker).toBeNull();
    engine.togglePause();
    engine.step(FIXED_DT);
    expect(engine.getHudSnapshot().outpostPicker).not.toBeNull();

    expect(engine.activateDinoDash()).toBe(true);
    engine.step(FIXED_DT);
    expect(engine.getHudSnapshot().outpostPicker).toBeNull();
  });

  for (const kind of ['ptero_tower', 'stego_slinger', 'berry_patch'] as const) {
    it('choosing ' + kind + ' assigns the type, locks dwell, and drains coins to Lv.1; upgrades stay Step-to-Build', () => {
      const { engine, pad } = setupOutpost();
      for (let i = 0; i < 16; i++) engine.step(FIXED_DT);
      expect(engine.getHudSnapshot().outpostPicker?.padId).toBe(pad.id);

      const amberBefore = engine.amber;
      expect(engine.chooseOutpostKind(pad.id, kind)).toBe(true);
      expect(pad.kind).toBe(kind);
      expect(pad.outpostChosen).toBe(true);
      expect(pad.dwellLocked).toBe(true);
      expect(engine.getHudSnapshot().outpostPicker).toBeNull();

      let ticksToLv1 = 0;
      while (pad.level < 1 && ticksToLv1 < 180) {
        engine.step(FIXED_DT);
        ticksToLv1++;
      }
      expect(pad.status).toBe('BUILT');
      expect(pad.level).toBe(1);
      expect(engine.amber).toBe(amberBefore - PAD_COSTS[kind][0]);

      // Lv.2 upgrade: pure Step-to-Build, picker never reopens.
      for (let i = 0; i < 420; i++) {
        engine.step(FIXED_DT);
        expect(engine.getHudSnapshot().outpostPicker).toBeNull();
      }
      expect(pad.level).toBeGreaterThanOrEqual(2);
      expect(pad.kind).toBe(kind);
      expect(engine.chooseOutpostKind(pad.id, 'berry_patch')).toBe(false);
    });
  }

  it('rejects unaffordable choices and keeps the picker open', () => {
    const { engine, pad } = setupOutpost();
    engine.amber = 20;
    for (let i = 0; i < 16; i++) engine.step(FIXED_DT);
    expect(engine.chooseOutpostKind(pad.id, 'stego_slinger')).toBe(false);
    expect(pad.outpostChosen).toBe(false);
    expect(engine.getHudSnapshot().outpostPicker?.padId).toBe(pad.id);
    expect(engine.chooseOutpostKind(pad.id, 'berry_patch')).toBe(true);
  });

  it('flags hasFlyingWarning when the current or upcoming wave includes Ash Bats', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const waves = engine.valley.waves;
    const firstBatWave = waves.findIndex((w) => w.groups.some((g) => g.invaderId === 'ash_bat'));
    expect(firstBatWave).toBeGreaterThanOrEqual(0);
    engine.director.waveIndex = firstBatWave;
    expect(engine.hasFlyingInCurrentOrNextWave()).toBe(true);
    const noBat = waves.findIndex((w) => !w.groups.some((g) => g.invaderId === 'ash_bat'));
    engine.director.waveIndex = noBat;
    expect(engine.hasFlyingInCurrentOrNextWave()).toBe(false);
  });

  it('clamps the picker below the top HUD bar and inside the viewport on iPad and iPhone', () => {
    const viewports = [
      { w: 1024, h: 768 },
      { w: 844, h: 390 },
    ];
    const anchors = [
      { x: 0, y: 0 },
      { x: 512, y: 80 },
      { x: 1024, y: 384 },
      { x: 844, y: 390 },
      { x: -50, y: 900 },
      { x: 420, y: 200 },
    ];
    for (const vp of viewports) {
      for (const a of anchors) {
        const box = clampOutpostPicker({
          screenX: a.x,
          screenY: a.y,
          padScreenRadius: 20,
          viewportW: vp.w,
          viewportH: vp.h,
        });
        expect(box.top).toBeGreaterThanOrEqual(76);
        expect(box.left).toBeGreaterThanOrEqual(12);
        expect(box.left + box.width).toBeLessThanOrEqual(vp.w - 12);
        expect(box.top + box.height).toBeLessThanOrEqual(vp.h - 12);
      }
    }
  });
});

describe('Dino Pack Rush v3.3 — 1.5x Alpha Hero Attack Range', () => {
  function heroHit(invaderId: 'tar_blob' | 'ash_bat', dist: number): boolean {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    engine.hero.x = 700;
    engine.hero.y = 450;
    const inv = engine.spawnInvader(invaderId, 0, 700 + dist, 450)!;
    inv.moveSpeed = 0;
    const hpBefore = inv.hp;
    for (let i = 0; i < 40; i++) {
      inv.x = 700 + dist;
      inv.y = 450;
      inv.moveSpeed = 0;
      engine.hero.x = 700;
      engine.hero.y = 450;
      engine.step(FIXED_DT);
      if (inv.hp < hpBefore || !inv.alive) return true;
    }
    return false;
  }

  it('sets HERO_ATTACK_RANGE to 145', () => {
    expect(HERO_ATTACK_RANGE).toBe(145);
  });

  it('hits both ground invaders and flying Ash Bats at 140px but not at 160px', () => {
    expect(heroHit('tar_blob', 140)).toBe(true);
    expect(heroHit('ash_bat', 140)).toBe(true);
    expect(heroHit('tar_blob', 160)).toBe(false);
    expect(heroHit('ash_bat', 160)).toBe(false);
  });
});
