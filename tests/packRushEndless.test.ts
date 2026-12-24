import { describe, expect, it } from 'vitest';
import {
  BOSS_BOOST_ORDER,
  getAmberFeverMultiplier,
  getBarricadeHpMultiplier,
  getBoostedSpawnInterval,
  getHyperDashCooldown,
  getHyperDashDamageMultiplier,
  getMegaPopMultiplier,
  getSuperTowersRateMultiplier,
  rollBossBoostChoices,
} from '../src/game/packRush/boosts';
import { getNestPad } from '../src/game/packRush/buildPads';
import { PAD_MAX_HP } from '../src/game/packRush/constants';
import { getEndlessSiegeWave, MAX_ENDLESS_WAVE_INVADERS } from '../src/game/packRush/endlessSiege';
import { PackRushEngine } from '../src/game/packRush/packRushEngine';
import {
  generateProceduralValley,
  getDailyValleySeed,
  PACK_RUSH_BIOME_ORDER,
  validateValleyGeometry,
} from '../src/game/packRush/proceduralValley';
import { getDailySeed as getClassicDailySeed } from '../src/game/proceduralMap';
import {
  createDefaultSave,
  recordPackRushEndlessWave,
  sanitizeSaveData,
} from '../src/game/storage';

function makeSilentEngine(): PackRushEngine {
  const save = createDefaultSave();
  save.muted = true;
  return new PackRushEngine(undefined, save);
}

describe('v3.2 Procedural Valley Builder (Determinism, 50-Seed Diversity & Invariants)', () => {
  it('generates identical valleys for the same seed and options', () => {
    const a = generateProceduralValley({ seed: 424242, biome: 'glacier', laneCount: 3 });
    const b = generateProceduralValley({ seed: 424242, biome: 'glacier', laneCount: 3 });
    expect(a).toEqual(b);
    expect(validateValleyGeometry(a)).toBe(true);
  });

  it('produces 50/50 distinct valid procedural valleys with zero fallback collapse across 50 seeds', () => {
    const signatures = new Set<string>();
    let fallbackCount = 0;

    for (let i = 1; i <= 50; i++) {
      const seed = i * 7919 + 104729;
      const valley = generateProceduralValley({ seed, biome: 'random', laneCount: 'random' });
      expect(validateValleyGeometry(valley)).toBe(true);

      if (valley.pads.some((p) => p.id.startsWith('fb_'))) {
        fallbackCount++;
      }

      const sig = JSON.stringify({
        biome: valley.biome,
        nest: valley.nestPos,
        entries: valley.lanes.map((l) => l.entryPos),
        pads: valley.pads.map((p) => [p.kind, p.x, p.y, p.unlockNestLevel]),
      });
      signatures.add(sig);
    }

    expect(fallbackCount).toBe(0);
    expect(signatures.size).toBe(50);
  });

  it('supports all 5 biomes and 2, 3, and 4 approach passes with balanced pads and rings 1..3', () => {
    const expectedPalettes = {
      sunny: 'clover',
      jungle: 'basin',
      volcano: 'crater',
      glacier: 'glacier',
      swamp: 'swamp',
    } as const;

    for (const biome of PACK_RUSH_BIOME_ORDER) {
      for (const laneCount of [2, 3, 4] as const) {
        const valley = generateProceduralValley({
          seed: 9001 + laneCount * 37 + PACK_RUSH_BIOME_ORDER.indexOf(biome) * 101,
          biome,
          laneCount,
        });
        expect(valley.biome).toBe(biome);
        expect(valley.palette).toBe(expectedPalettes[biome]);
        expect(valley.lanes.length).toBe(laneCount);
        expect(validateValleyGeometry(valley)).toBe(true);

        const barricades = valley.pads.filter((p) => p.kind === 'barricade');
        const caves = valley.pads.filter((p) => p.kind === 'cave');
        const outposts = valley.pads.filter(
          (p) => p.kind === 'ptero_tower' || p.kind === 'stego_slinger' || p.kind === 'berry_patch',
        );
        expect(barricades.length).toBe(laneCount);
        expect(caves.length).toBeGreaterThanOrEqual(laneCount);
        expect(outposts.length).toBeGreaterThanOrEqual(laneCount === 2 ? 6 : laneCount === 3 ? 8 : 9);

        const rings = new Set(valley.pads.map((p) => p.unlockNestLevel));
        expect(rings.has(1)).toBe(true);
        expect(rings.has(2)).toBe(true);
        expect(rings.has(3)).toBe(true);
      }
    }
  });

  it('derives deterministic Daily Valley seeds distinct across dates and distinct from Classic Daily', () => {
    const d1 = getDailyValleySeed('2026-12-23');
    const d1Again = getDailyValleySeed('2026-12-23');
    const d2 = getDailyValleySeed('2026-12-24');
    const classicD1 = getClassicDailySeed('2026-12-23');

    expect(d1).toBe(d1Again);
    expect(d1).not.toBe(d2);
    expect(d1).not.toBe(classicD1);
  });
});

describe('v3.2 Infinite Scaling Siege Waves', () => {
  it('scales HP, speed, Amber, enemy roster, and 5th-wave Magma Golem bosses with <= 95 invader cap', () => {
    const lanes = [0, 1, 2, 3];
    const w1 = getEndlessSiegeWave(1, lanes, 'volcano', 555);
    const w2 = getEndlessSiegeWave(2, lanes, 'volcano', 555);
    const w3 = getEndlessSiegeWave(3, lanes, 'volcano', 555);
    const w5 = getEndlessSiegeWave(5, lanes, 'volcano', 555);
    const w15 = getEndlessSiegeWave(15, lanes, 'volcano', 555);
    const w35 = getEndlessSiegeWave(35, lanes, 'volcano', 555);
    const w60 = getEndlessSiegeWave(60, lanes, 'volcano', 555);

    expect(w2.wave.groups.some((g) => g.invaderId === 'rock_beetle')).toBe(true);
    expect(w3.wave.groups.some((g) => g.invaderId === 'ash_bat')).toBe(true);

    expect(w1.isBossWave).toBe(false);
    expect(w5.isBossWave).toBe(true);
    expect(w5.wave.groups.filter((g) => g.invaderId === 'magma_golem').length).toBe(1);
    expect(w15.wave.groups.filter((g) => g.invaderId === 'magma_golem').length).toBe(2);
    expect(w35.wave.groups.filter((g) => g.invaderId === 'magma_golem').length).toBe(4);

    expect(w15.hpMultiplier).toBeGreaterThan(w5.hpMultiplier);
    expect(w35.hpMultiplier).toBeGreaterThan(w15.hpMultiplier);
    expect(w60.speedMultiplier).toBeLessThanOrEqual(1.2);
    expect(w60.amberMultiplier).toBeGreaterThan(w5.amberMultiplier);

    for (let waveNum = 1; waveNum <= 60; waveNum++) {
      const spec = getEndlessSiegeWave(waveNum, lanes, 'volcano', 777);
      const total = spec.wave.groups.reduce((s, g) => s + g.count, 0);
      expect(total).toBeLessThanOrEqual(MAX_ENDLESS_WAVE_INVADERS);
      for (const g of spec.wave.groups) {
        expect(g.interval).toBeGreaterThanOrEqual(0.25);
      }
    }
  });
});

describe('v3.2 Boss-Clear Dino Boosts & Engine Wiring', () => {
  it('enforces all 6 boost formulas and safety floors', () => {
    expect(BOSS_BOOST_ORDER.length).toBe(6);

    // Turbo Spawns floors at 0.35s
    expect(getBoostedSpawnInterval(1.8, 1)).toBeCloseTo(1.476, 3);
    expect(getBoostedSpawnInterval(1.0, 20)).toBe(0.35);

    // Mega Pop (+25% per stack)
    expect(getMegaPopMultiplier(0)).toBe(1);
    expect(getMegaPopMultiplier(3)).toBe(1.75);

    // Iron Barricades (+35% per stack)
    expect(getBarricadeHpMultiplier(2)).toBe(1.7);

    // Hyper Dash (-1.2s per stack, floored at 1.8s; +35% slam dmg per stack)
    expect(getHyperDashCooldown(0)).toBe(5);
    expect(getHyperDashCooldown(1)).toBe(3.8);
    expect(getHyperDashCooldown(10)).toBe(1.8);
    expect(getHyperDashDamageMultiplier(2)).toBe(1.7);

    // Super Towers (+25% rate per stack) & Amber Fever (+30% per stack)
    expect(getSuperTowersRateMultiplier(2)).toBe(1.5);
    expect(getAmberFeverMultiplier(2)).toBe(1.6);

    // Deterministic 3 distinct boost roll
    const choices = rollBossBoostChoices(5, 12345);
    expect(choices.length).toBe(3);
    expect(new Set(choices).size).toBe(3);
  });

  it('pauses on Wave 5 clear in Endless Pack Rush, applies Iron Barricades instant repair, and resumes on pick', () => {
    const engine = makeSilentEngine();
    engine.startEndlessValley('volcano', { seed: 7777, biome: 'glacier', laneCount: 2 });

    // Build a Lv.1 barricade to verify Iron Barricades boost + instant full repair on pick
    const barPad = engine.pads.find((p) => p.kind === 'barricade')!;
    barPad.status = 'BUILT';
    barPad.level = 1;
    barPad.maxHp = PAD_MAX_HP.barricade[0];
    barPad.hp = PAD_MAX_HP.barricade[0];

    // Advance directly to Wave 5 clear
    engine.director.waveIndex = 4; // 0-based Wave 5
    expect(engine.triggerBattleHorn()).toBe(true);
    // Drain all spawn queues & clear invaders so Wave 5 completes on next step
    for (const q of engine.director.spawnQueues) q.spawned = q.group.count;
    engine.invaders = [];
    engine.step(1 / 60);

    const pausedHud = engine.getHudSnapshot();
    expect(pausedHud.pendingBoostChoices.length).toBe(3);
    expect(new Set(pausedHud.pendingBoostChoices).size).toBe(3);
    expect(pausedHud.bestEndlessWave).toBe(5);
    expect(pausedHud.beatBestWave).toBe(true);

    // Simulation time must stay frozen while Boss Boost modal is pending
    const frozenTime = engine.time;
    engine.step(0.5);
    expect(engine.time).toBe(frozenTime);

    // Damage barricade to DESTROYED right before picking to verify Iron Barricades instant repair
    barPad.status = 'DESTROYED';
    barPad.hp = 0;
    engine.pendingBoostChoices = ['iron_barricades', 'turbo_spawns', 'hyper_dash'];
    expect(engine.selectBossBoost('iron_barricades')).toBe(true);
    expect(engine.pendingBoostChoices.length).toBe(0);
    expect(engine.boostStacks.iron_barricades).toBe(1);
    expect(barPad.status).toBe('BUILT');
    expect(barPad.maxHp).toBe(Math.round(PAD_MAX_HP.barricade[0] * 1.35));
    expect(barPad.hp).toBe(barPad.maxHp);

    // Simulation resumes cleanly after picking
    engine.step(0.1);
    expect(engine.time).toBeGreaterThan(frozenTime);
  });

  it('transitions handcrafted valley Victory cleanly into ∞ Keep Going! preserving built pads & Nest level', () => {
    const engine = makeSilentEngine();
    engine.startValley('clover_valley', 'volcano');

    // Upgrade Nest to Lv.2 and build a Cave & Barricade
    const nestPad = getNestPad(engine.pads);
    nestPad.level = 2;
    nestPad.maxHp = 520;
    nestPad.hp = 480;

    const cavePad = engine.pads.find((p) => p.kind === 'cave')!;
    cavePad.status = 'BUILT';
    cavePad.level = 2;

    engine.amber = 123;

    // Clear the final wave (Wave 8) of Clover Valley -> VICTORY
    engine.director.waveIndex = engine.valley.waves.length - 1;
    expect(engine.triggerBattleHorn()).toBe(true);
    for (const q of engine.director.spawnQueues) q.spawned = q.group.count;
    engine.invaders = [];
    engine.step(1 / 60);
    expect(engine.gamePhase).toBe('VICTORY');

    // Tap ∞ Keep Going!
    expect(engine.continueIntoEndless()).toBe(true);
    const hud = engine.getHudSnapshot();
    expect(hud.isEndless).toBe(true);
    expect(hud.gamePhase).toBe('PLAYING');
    expect(hud.siegePhase).toBe('PREP');
    expect(hud.waveIndex).toBe(9);
    expect(hud.nestLevel).toBe(2);
    expect(hud.amber).toBe(123);
    expect(cavePad.status).toBe('BUILT');
    expect(cavePad.level).toBe(2);

    // Verify Wave 9 -> Wave 10 Boss Boost triggers in Keep Going mode
    engine.director.waveIndex = 9; // 0-based Wave 10
    expect(engine.triggerBattleHorn()).toBe(true);
    for (const q of engine.director.spawnQueues) q.spawned = q.group.count;
    engine.invaders = [];
    engine.step(1 / 60);
    expect(engine.pendingBoostChoices.length).toBe(3);
  });
});

describe('v3.2 Backward-Compatible Storage Migration & Daily Rollover', () => {
  it('migrates legacy v1-v3.1 saves cleanly and sanitizes malformed v3.2 fields', () => {
    const legacyRaw = {
      version: 1,
      stars: { jungle_river: 3, tar_pit_canyon: 2, volcano_peak: 1 },
      sunnyCleared: ['jungle_river'],
      unlockedHats: ['party_hat'],
      equippedHat: 'party_hat',
      muted: true,
      packRushStars: { clover_valley: 3, twin_bridge_basin: 1, crater_fortress: 0 },
      packRushSunnyCleared: ['clover_valley'],
    };

    const migrated = sanitizeSaveData(legacyRaw);
    expect(migrated.stars.jungle_river).toBe(3);
    expect(migrated.packRushStars.clover_valley).toBe(3);
    expect(migrated.packRushBestEndlessWave).toBe(0);
    expect(migrated.packRushDailyBest).toBeNull();

    const malformed = sanitizeSaveData({
      packRushBestEndlessWave: -12,
      packRushDailyBest: { date: 'not-a-date', wave: 99 },
    });
    expect(malformed.packRushBestEndlessWave).toBe(0);
    expect(malformed.packRushDailyBest).toBeNull();
  });

  it('tracks Pack Rush best endless wave and rolls over Daily Valley best across dates', () => {
    let save = createDefaultSave();
    save = recordPackRushEndlessWave(save, 7, false, '2026-12-23');
    expect(save.packRushBestEndlessWave).toBe(7);
    expect(save.packRushDailyBest).toBeNull();

    // Daily run beats daily record but not overall record
    save = recordPackRushEndlessWave(save, 5, true, '2026-12-23');
    expect(save.packRushBestEndlessWave).toBe(7);
    expect(save.packRushDailyBest).toEqual({ date: '2026-12-23', wave: 5 });

    // Better daily run same day updates both
    save = recordPackRushEndlessWave(save, 12, true, '2026-12-23');
    expect(save.packRushBestEndlessWave).toBe(12);
    expect(save.packRushDailyBest).toEqual({ date: '2026-12-23', wave: 12 });

    // Next day rolls over Daily Valley best cleanly while keeping overall best
    save = recordPackRushEndlessWave(save, 4, true, '2026-12-24');
    expect(save.packRushBestEndlessWave).toBe(12);
    expect(save.packRushDailyBest).toEqual({ date: '2026-12-24', wave: 4 });
  });
});
