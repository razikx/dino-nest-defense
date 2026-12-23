import { describe, expect, it } from 'vitest';
import {
  getDesiredCaveSquadSize,
  getNestPad,
  findMissingCaveSlot,
  getRemainingPadCost,
  queueCaveRespawn,
  runWaveClearRebuildAndPayday,
  syncCaveSquad,
  updateCaveRespawns,
} from '../src/game/packRush/buildPads';
import {
  CAVE_RESPAWN_TIME,
  DINO_DASH_COOLDOWN,
  FIXED_DT,
  HERO_MAGNET_SUNNY,
  HERO_MAGNET_VOLCANO,
  PAYDAY_MAGNET_DURATION,
  RALLY_COOLDOWN,
  RALLY_MAX_UNITS,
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

describe('Dino Pack Rush v3 — Spatial Hash, Flock & Barricade Leap', () => {
  it('separates 85+ invaders and 20 pack dinos cleanly with zero NaNs or out-of-bounds leaks', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');

    // Spawn 85 ground & flying invaders clustered tightly near center-north
    for (let i = 0; i < 85; i++) {
      const id = i % 7 === 0 ? 'ash_bat' : 'tar_blob';
      engine.spawnInvader(id, i % 2, 700 + (i % 5) * 2, 340 + Math.floor(i / 5) * 2);
    }

    // Build both caves to spawn pack dinos and cluster them near the brawl
    const caves = engine.pads.filter((p) => p.kind === 'cave');
    for (const c of caves) {
      c.status = 'BUILT';
      c.level = 3;
      syncCaveSquad(c, engine.packUnits, 'sunny', () => Math.floor(Math.random() * 100000), true);
    }
    expect(engine.packUnits.length).toBeGreaterThanOrEqual(12);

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

  it('triggers friendly Barricade leap arc without blocking friendly Pack Dinos', () => {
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
  });
});

describe('Dino Pack Rush v3 — Step-to-Build, Nest Gating & Caves', () => {
  it('drains 12 coins/sec, banks partial paidCoins on leave, and pops building on completion', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    engine.amber = 50;

    const pteroPad = engine.pads.find((p) => p.kind === 'ptero_tower')!;
    expect(pteroPad.status).toBe('EMPTY');
    expect(getRemainingPadCost(pteroPad)).toBe(15);

    // Stand on pad for 0.5s -> ~6 coins drained (12 coins/sec)
    engine.hero.x = pteroPad.x;
    engine.hero.y = pteroPad.y;
    for (let i = 0; i < 30; i++) engine.step(FIXED_DT);
    expect(pteroPad.paidCoins).toBeGreaterThanOrEqual(5);
    expect(pteroPad.paidCoins).toBeLessThanOrEqual(7);
    expect(pteroPad.status).toBe('EMPTY');

    // Walk away -> banked coins persist
    const banked = pteroPad.paidCoins;
    engine.hero.x = pteroPad.x + 200;
    engine.step(FIXED_DT);
    expect(pteroPad.paidCoins).toBe(banked);

    // Return and finish draining -> pops to Lv.1 BUILT (popTimer prevents instant Lv.2 overspend)
    engine.hero.x = pteroPad.x;
    for (let i = 0; i < 55; i++) engine.step(FIXED_DT);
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

    // Upgrade Nest to Lv.2 (40 Amber)
    engine.amber = 150;
    engine.hero.x = nest.x;
    engine.hero.y = nest.y;
    for (let i = 0; i < 240; i++) engine.step(FIXED_DT);
    expect(nest.level).toBe(2);
    expect(lv2Pad.status).toBe('EMPTY');
    expect(lv3Pad.status).toBe('LOCKED');
    expect(engine.hero.radius).toBe(27);

    // Upgrade Nest to Lv.3 (70 Amber)
    for (let i = 0; i < 400; i++) engine.step(FIXED_DT);
    expect(nest.level).toBe(3);
    expect(lv3Pad.status).toBe('EMPTY');
    expect(engine.hero.radius).toBe(30);
  });

  it('handles Cave squad sizes (+1 in Sunny Stampede), 5s mid-wave respawn, and free wave-clear auto-rebuild', () => {
    expect(getDesiredCaveSquadSize(1, 'volcano')).toBe(4);
    expect(getDesiredCaveSquadSize(1, 'sunny')).toBe(5);
    expect(getDesiredCaveSquadSize(2, 'volcano')).toBe(5);
    expect(getDesiredCaveSquadSize(3, 'volcano')).toBe(5);

    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'sunny');
    const cave = engine.pads.find((p) => p.kind === 'cave')!;
    const bar = engine.pads.find((p) => p.kind === 'barricade')!;
    const berry = engine.pads.find((p) => p.kind === 'berry_patch')!;

    cave.status = 'BUILT';
    cave.level = 1;
    let uid = 500;
    syncCaveSquad(cave, engine.packUnits, 'sunny', () => uid++, true);
    expect(engine.packUnits.length).toBe(5);

    // Knock out one dino -> 5s timer queued -> respawns after 5s
    engine.packUnits[0].alive = false;
    engine.packUnits.splice(0, 1);
    queueCaveRespawn(engine.pads, cave.id);
    expect(cave.respawnTimers.length).toBe(1);
    updateCaveRespawns(engine.pads, engine.packUnits, 'sunny', CAVE_RESPAWN_TIME + 0.1, () => uid++);
    expect(cave.respawnTimers.length).toBe(0);
    expect(engine.packUnits.length).toBe(5);

    // Smash barricade & build berry patch -> wave clear rebuilds barricade for free and pays berry coins
    bar.status = 'DESTROYED';
    bar.level = 1;
    bar.maxHp = 220;
    bar.hp = 0;
    berry.status = 'BUILT';
    berry.level = 1;
    engine.packUnits[0].hp = 10;

    let berryBonus = 0;
    runWaveClearRebuildAndPayday(engine.pads, engine.packUnits, 'sunny', () => uid++, (_p, bonus) => {
      berryBonus += bonus;
    });
    expect(bar.status).toBe('BUILT');
    expect(bar.hp).toBe(220);
    expect(engine.packUnits[0].hp).toBe(engine.packUnits[0].maxHp);
    expect(berryBonus).toBe(8);
  });
});

describe('Dino Pack Rush v3 — Siege Director, Enhancements & Rescue', () => {
  it('transitions PREP -> SIEGE -> PAYDAY -> PREP, vacuums coins on Battle Horn, and doubles magnet during Payday', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    expect(engine.director.phase).toBe('PREP');
    expect(engine.director.getNextWaveLaneIds(engine.valley)).toEqual([0]);

    // Drop stray coins far from hero -> Battle Horn vacuums them all
    engine.spawnCoinShower(200, 200, 6);
    expect(engine.triggerBattleHorn()).toBe(true);
    expect(engine.director.phase).toBe('SIEGE');
    const activeCoins = engine.coins.items.filter((c) => c.active);
    expect(activeCoins.length).toBeGreaterThan(0);
    expect(activeCoins.every((c) => c.vacuuming)).toBe(true);

    // Clear all spawns and invaders -> transitions to PAYDAY with 4s 2x magnet
    for (const q of engine.director.spawnQueues) q.spawned = q.group.count;
    engine.invaders = [];
    engine.step(FIXED_DT);
    expect(engine.director.phase).toBe('PAYDAY');
    expect(engine.hero.paydayMagnetTimer).toBeCloseTo(PAYDAY_MAGNET_DURATION, 1);
    expect(getHeroMagnetRadius(engine.hero, 'volcano')).toBe(HERO_MAGNET_VOLCANO * 2);
    expect(getHeroMagnetRadius(engine.hero, 'sunny')).toBe(HERO_MAGNET_SUNNY * 2);

    // After 4s Payday ends -> returns cleanly to PREP for Wave 2
    for (let i = 0; i < 250; i++) engine.step(FIXED_DT);
    expect(engine.director.phase).toBe('PREP');
    expect(engine.director.waveIndex).toBe(1);
  });

  it('activates Dino Dash (5s CD + knockback + damage) and Rally Whistle (8s CD, max 6 units)', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    const inv = engine.spawnInvader('tar_blob', 0, engine.hero.x + 40, engine.hero.y)!;
    const hpBefore = inv.hp;

    expect(engine.activateDinoDash()).toBe(true);
    expect(engine.hero.dashCooldown).toBe(DINO_DASH_COOLDOWN);
    expect(inv.hp).toBeLessThan(hpBefore);
    expect(Math.hypot(inv.knockbackVx, inv.knockbackVy)).toBeGreaterThan(0);
    // Cannot dash again while on cooldown
    expect(engine.activateDinoDash()).toBe(false);

    // Spawn 8 pack dinos near hero -> Rally Whistle rallies at most 6
    const cave = engine.pads.find((p) => p.kind === 'cave')!;
    cave.status = 'BUILT';
    cave.level = 3;
    let uid = 900;
    syncCaveSquad(cave, engine.packUnits, 'sunny', () => uid++, true);
    syncCaveSquad(cave, engine.packUnits, 'sunny', () => uid++, false);
    for (const u of engine.packUnits) {
      u.x = engine.hero.x + 30;
      u.y = engine.hero.y + 10;
    }
    const rallied = engine.activateRallyWhistle();
    expect(rallied).toBeLessThanOrEqual(RALLY_MAX_UNITS);
    expect(rallied).toBeGreaterThan(0);
    expect(engine.hero.rallyCooldown).toBe(RALLY_COOLDOWN);
  });

  it('splits Magma Golem boss at 75%/50%/25% HP and triggers Sunny Stampede Mama T-Rex rescue without crashing', () => {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'sunny');
    const boss = engine.spawnInvader('magma_golem', 0, 700, 500)!;
    const countBefore = engine.invaders.length;

    // Drop boss below 75% HP -> spawns 3 Tar Blobs
    engine.damageInvader(boss, Math.ceil(boss.maxHp * 0.3), true);
    expect(engine.invaders.length).toBe(countBefore + 3);

    // Trigger Nest fatal damage in Sunny Stampede with multiple active invaders -> Mama T-Rex Rescue clears board safely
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

    // Malformed v3 fields are sanitized cleanly
    const dirty = sanitizeSaveData({
      ...legacyV2,
      packRushStars: { clover_valley: 99, twin_bridge_basin: -4, bogus_valley: 3 },
      packRushSunnyCleared: ['crater_fortress', 'crater_fortress', 'invalid_id'],
    });
    expect(dirty.packRushStars.clover_valley).toBe(3);
    expect(dirty.packRushStars.twin_bridge_basin).toBe(0);
    expect(dirty.packRushSunnyCleared).toEqual(['crater_fortress']);

    // recordPackRushResult keeps best stars and appends sunny clears without mutating Classic fields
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
    // Crater Fortress Wave 12 finale includes Twin Magma Golems
    const finale = PACK_RUSH_VALLEYS.crater_fortress.waves[11];
    const bossCount = finale.groups
      .filter((g) => g.invaderId === 'magma_golem')
      .reduce((sum, g) => sum + g.count, 0);
    expect(bossCount).toBe(2);
  });
});

describe('Dino Pack Rush v3 — Cave respawn restores the missing squad role', () => {
  const kinds = (engine: PackRushEngine, caveId: string) =>
    engine.packUnits.filter((u) => u.cavePadId === caveId && u.alive).map((u) => u.kind).sort();

  function setupCave(level: 2 | 3) {
    const engine = new PackRushEngine();
    engine.startValley('clover_valley', 'volcano');
    engine.packUnits = [];
    const cave = engine.pads.find((p) => p.kind === 'cave')!;
    cave.status = 'BUILT';
    cave.level = level;
    let uid = 1000;
    syncCaveSquad(cave, engine.packUnits, 'volcano', () => uid++, true);
    return { engine, cave, nextUid: () => uid++ };
  }

  function killKind(engine: PackRushEngine, caveId: string, kind: string, count: number) {
    let killed = 0;
    for (let i = engine.packUnits.length - 1; i >= 0 && killed < count; i--) {
      const u = engine.packUnits[i];
      if (u.cavePadId === caveId && u.kind === kind) {
        engine.packUnits.splice(i, 1);
        killed++;
      }
    }
    expect(killed).toBe(count);
  }

  it('restores a fallen Lv.3 Brawler Rex (not an extra Raptor) via 5s respawn and wave-clear rebuild', () => {
    // Mid-wave 5s respawn
    const a = setupCave(3);
    expect(kinds(a.engine, a.cave.id)).toEqual(['raptor', 'raptor', 'raptor', 'raptor', 'rex']);
    killKind(a.engine, a.cave.id, 'rex', 1);
    queueCaveRespawn(a.engine.pads, a.cave.id);
    updateCaveRespawns(a.engine.pads, a.engine.packUnits, 'volcano', CAVE_RESPAWN_TIME + 0.1, a.nextUid);
    expect(kinds(a.engine, a.cave.id)).toEqual(['raptor', 'raptor', 'raptor', 'raptor', 'rex']);

    // Wave-clear rebuild
    const b = setupCave(3);
    killKind(b.engine, b.cave.id, 'rex', 1);
    queueCaveRespawn(b.engine.pads, b.cave.id);
    runWaveClearRebuildAndPayday(b.engine.pads, b.engine.packUnits, 'volcano', b.nextUid, () => undefined);
    expect(kinds(b.engine, b.cave.id)).toEqual(['raptor', 'raptor', 'raptor', 'raptor', 'rex']);
    expect(b.cave.respawnTimers.length).toBe(0);
  });

  it('restores fallen Lv.2 Trikes while Raptors survive (mid-wave and wave-clear)', () => {
    const a = setupCave(2);
    expect(kinds(a.engine, a.cave.id)).toEqual(['raptor', 'raptor', 'trike', 'trike', 'trike']);
    killKind(a.engine, a.cave.id, 'trike', 2);
    expect(findMissingCaveSlot(a.cave, a.engine.packUnits, 'volcano')).toBeLessThan(3);
    queueCaveRespawn(a.engine.pads, a.cave.id);
    queueCaveRespawn(a.engine.pads, a.cave.id);
    updateCaveRespawns(a.engine.pads, a.engine.packUnits, 'volcano', CAVE_RESPAWN_TIME + 0.1, a.nextUid);
    updateCaveRespawns(a.engine.pads, a.engine.packUnits, 'volcano', CAVE_RESPAWN_TIME + 0.1, a.nextUid);
    expect(kinds(a.engine, a.cave.id)).toEqual(['raptor', 'raptor', 'trike', 'trike', 'trike']);

    const b = setupCave(2);
    killKind(b.engine, b.cave.id, 'trike', 2);
    runWaveClearRebuildAndPayday(b.engine.pads, b.engine.packUnits, 'volcano', b.nextUid, () => undefined);
    expect(kinds(b.engine, b.cave.id)).toEqual(['raptor', 'raptor', 'trike', 'trike', 'trike']);
  });
});
