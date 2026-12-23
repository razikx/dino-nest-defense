import { describe, expect, it } from 'vitest';
import {
  FIXED_DT,
  GameSimulation,
  computeExpectedDamage,
  computeVolcanoStars,
} from '../src/game/simulation';

describe('Fixed-timestep 1x/2x loop & economy', () => {
  it('executes 1 fixed tick at 1x and 2 fixed ticks at 2x per 60Hz frame', () => {
    const sim1x = new GameSimulation();
    sim1x.startMap('jungle_river', 'volcano');
    const e1 = sim1x.spawnEnemy('ember_imp', 0, 0);
    const steps1 = sim1x.advanceFrame(FIXED_DT);
    expect(steps1).toBe(1);

    const sim2x = new GameSimulation();
    sim2x.startMap('jungle_river', 'volcano');
    sim2x.toggleSpeed();
    expect(sim2x.speed).toBe(2);
    const e2 = sim2x.spawnEnemy('ember_imp', 0, 0);
    const steps2 = sim2x.advanceFrame(FIXED_DT);
    expect(steps2).toBe(2);

    expect(e2.distance).toBeCloseTo(e1.distance * 2, 3);
  });

  it('handles build, upgrade, 80% sell refund, and Map 3 High Ground +25% range', () => {
    const sim = new GameSimulation();
    sim.startMap('volcano_peak', 'volcano');
    sim.amber = 500;

    expect(sim.placeTower('vp_high', 'raptor')).toBe(true);
    expect(sim.amber).toBe(450);

    const tower = sim.towers[0];
    // Raptor Lv.1 base range 150 * 1.25 high ground = 188
    expect(sim.getEffectiveRange(tower)).toBe(Math.round(150 * 1.25));

    expect(sim.upgradeTower('vp_high')).toBe(true);
    expect(sim.amber).toBe(405);
    expect(tower.level).toBe(2);

    const refund = sim.sellTower('vp_high');
    // Total invested: 50 + 45 = 95 -> floor(95 * 0.8) = 76
    expect(refund).toBe(76);
    expect(sim.amber).toBe(481);
    expect(sim.towers.length).toBe(0);
  });
});

describe('Targeting, anti-overkill, armor, flying & boss splits', () => {
  it('prevents overkill by skipping critters whose incomingDamage already exceeds HP', () => {
    const sim = new GameSimulation();
    sim.startMap('jungle_river', 'volcano');
    sim.amber = 500;
    sim.placeTower('jr_1', 'raptor');
    const tower = sim.towers[0];

    const eA = sim.spawnEnemy('tar_blob', 0, 180);
    const eB = sim.spawnEnemy('tar_blob', 0, 140);
    eA.hp = 10;
    eA.incomingDamage = 12; // Already doomed

    const picked = sim.pickTarget(tower);
    expect(picked?.uid).toBe(eB.uid);

    eB.hp = 10;
    eB.incomingDamage = 12;
    expect(sim.pickTarget(tower)).toBeNull();
  });

  it('applies 50% armor reduction vs reduced towers and ignores armor for full towers', () => {
    expect(computeExpectedDamage(12, 'reduced', 0, true, false)).toBe(6);
    expect(computeExpectedDamage(45, 'full', 0, true, false)).toBe(45);
    expect(computeExpectedDamage(30, 'reduced', 0.5, false, true)).toBe(45);
    expect(computeExpectedDamage(72, 'reduced', 0.75, false, true)).toBe(126);
  });

  it('respects flying immunity for ground-only towers and lets Ptero Sniper target Ash Bats', () => {
    const sim = new GameSimulation();
    sim.startMap('jungle_river', 'volcano');
    sim.amber = 500;
    sim.placeTower('jr_1', 'ankylo');
    sim.placeTower('jr_2', 'ptero');

    const bat = sim.spawnEnemy('ash_bat', 0, 175);
    const ankylo = sim.towers.find((t) => t.id === 'ankylo')!;
    const ptero = sim.towers.find((t) => t.id === 'ptero')!;

    expect(sim.pickTarget(ankylo)).toBeNull();
    expect(sim.pickTarget(ptero)?.uid).toBe(bat.uid);
  });

  it('splits Magma Golem into 2 Tar Blobs at 75%, 50%, and 25% HP and caps slow at 50%', () => {
    const sim = new GameSimulation();
    sim.startMap('jungle_river', 'volcano');
    const boss = sim.spawnEnemy('magma_golem', 0, 200);
    expect(sim.shakeTimer).toBe(1.0);

    sim.applySlow(boss, 0.8, 3.0);
    expect(boss.slowFactor).toBe(0.5);

    // Drop to 70% HP -> 2 Tar Blobs
    sim.damageEnemy(boss, Math.ceil(boss.maxHp * 0.3));
    expect(sim.enemies.filter((e) => e.id === 'tar_blob').length).toBe(2);

    // Drop to 45% HP -> +2 Tar Blobs (total 4)
    sim.damageEnemy(boss, Math.ceil(boss.maxHp * 0.25));
    expect(sim.enemies.filter((e) => e.id === 'tar_blob').length).toBe(4);

    // Drop to 20% HP -> +2 Tar Blobs (total 6)
    sim.damageEnemy(boss, Math.ceil(boss.maxHp * 0.25));
    expect(sim.enemies.filter((e) => e.id === 'tar_blob').length).toBe(6);
  });
});

describe('Sunny Valley rescue vs Volcano Siege 3-star scoring & powers', () => {
  it('triggers Mama T-Rex Rescue in Sunny Valley instead of Defeat', () => {
    const sim = new GameSimulation();
    sim.startMap('jungle_river', 'sunny');
    sim.eggs = 1;
    const bp = sim.bakedPaths[0];
    sim.spawnEnemy('tar_blob', 0, bp.totalLength - 2);
    sim.spawnEnemy('tar_blob', 0, 50);

    sim.stepSimulation(0.1);
    expect(sim.phase).toBe('PLAYING');
    expect(sim.eggs).toBe(3);
    expect(sim.enemies.length).toBe(0);
    expect(sim.rescueAnimTimer).toBeGreaterThan(0);
  });

  it('rescues without crashing when a later-index enemy reaches the nest on the final egg', () => {
    const sim = new GameSimulation();
    sim.startMap('jungle_river', 'sunny');
    sim.eggs = 1;
    const bp = sim.bakedPaths[0];
    // Spawn order puts the nest-reaching enemy at index 1, so the reverse loop keeps going after rescue.
    sim.spawnEnemy('tar_blob', 0, 50);
    sim.spawnEnemy('ember_imp', 0, 120);
    sim.spawnEnemy('tar_blob', 0, bp.totalLength - 1);

    expect(() => sim.stepSimulation(0.1)).not.toThrow();
    expect(sim.phase).toBe('PLAYING');
    expect(sim.eggs).toBe(3);
    expect(sim.enemies.length).toBe(0);
    expect(sim.rescueAnimTimer).toBeGreaterThan(0);
    expect(() => sim.stepSimulation(0.1)).not.toThrow();
  });

  it('scores 1-3 stars in Volcano Siege and enters DEFEAT at 0 eggs', () => {
    expect(computeVolcanoStars(5, 5)).toBe(3);
    expect(computeVolcanoStars(4, 5)).toBe(2);
    expect(computeVolcanoStars(3, 5)).toBe(2);
    expect(computeVolcanoStars(2, 5)).toBe(1);
    expect(computeVolcanoStars(1, 5)).toBe(1);

    const sim = new GameSimulation();
    sim.startMap('jungle_river', 'volcano');
    sim.eggs = 1;
    const bp = sim.bakedPaths[0];
    sim.spawnEnemy('tar_blob', 0, bp.totalLength - 2);

    sim.stepSimulation(0.1);
    expect(sim.phase).toBe('DEFEAT');
    expect(sim.eggs).toBe(0);
  });

  it('awards +15 Amber on early wave call and activates Roar & Berry Shower', () => {
    const sim = new GameSimulation();
    sim.startMap('jungle_river', 'volcano');
    const startAmber = sim.amber;

    expect(sim.callWaveEarly()).toBe(true);
    expect(sim.amber).toBe(startAmber + 15);
    expect(sim.waveState).toBe('ACTIVE');

    const imp = sim.spawnEnemy('ember_imp', 0, 150);
    expect(sim.activateMegaRoar()).toBe(true);
    expect(imp.distance).toBeLessThan(100);
    expect(imp.stunTimer).toBe(2.0);
    expect(sim.roarCooldown).toBe(45);

    expect(sim.activateBerryShower()).toBe(true);
    expect(sim.amberGems.items.filter((g) => g.active).length).toBe(6);
    expect(sim.showerCooldown).toBe(60);
  });
});
