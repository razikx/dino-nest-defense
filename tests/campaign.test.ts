import { describe, expect, it } from 'vitest';
import {
  getClassicCampaignLevel,
  getPackRushCampaignLevel,
} from '../src/game/campaign/campaignGenerator';
import {
  CAMPAIGN_LEVEL_COUNT,
  CAMPAIGN_MILESTONE_HATS,
  CONTINENTS,
  DEFAULT_CONTINENT_ID,
  getCampaignLevelMeta,
  getRegionForLevel,
  PANGAEA_REGIONS,
} from '../src/game/campaign/continents';
import { HATS, HAT_ORDER } from '../src/game/data/hats';
import { SoundEngine } from '../src/game/audio';
import { PackRushEngine } from '../src/game/packRush/packRushEngine';
import { WORLD_H, WORLD_W } from '../src/game/packRush/constants';
import { bakePath } from '../src/game/path';
import { GameSimulation } from '../src/game/simulation';
import {
  createDefaultSave,
  getContinentClearedCount,
  getContinentProgress,
  getRegionStarCount,
  recordCampaignLevelClear,
  sanitizeSaveData,
} from '../src/game/storage';

describe('Continent 1: Pangaea Prime — 200-Level Campaign Generator', () => {
  it('registers Continent 1 (Pangaea Prime, 5 regions x 20 = 100 levels) and locked Continent 2 preview', () => {
    expect(CONTINENTS.length).toBeGreaterThanOrEqual(2);
    expect(CONTINENTS[0].id).toBe('pangaea-1');
    expect(CONTINENTS[0].totalLevels).toBe(100);
    expect(CONTINENTS[0].regions).toHaveLength(5);
    expect(CONTINENTS[1].comingSoon).toBe(true);

    let covered = 0;
    for (const region of PANGAEA_REGIONS) {
      covered += region.endLevel - region.startLevel + 1;
    }
    expect(covered).toBe(100);
  });

  it('generates all 100 Classic levels deterministically with valid geometry, scaling, bosses, twists, and caps', () => {
    const twistsSeen = new Set<string>();
    let prevHp = 0;
    let prevSpeed = 0;

    for (let lv = 1; lv <= CAMPAIGN_LEVEL_COUNT; lv++) {
      const a = getClassicCampaignLevel(DEFAULT_CONTINENT_ID, lv);
      const b = getClassicCampaignLevel(DEFAULT_CONTINENT_ID, lv);

      // Determinism
      expect(a.meta.seed).toBe(b.meta.seed);
      expect(a.mapDef.name).toBe(b.mapDef.name);
      expect(a.mapDef.paths).toEqual(b.mapDef.paths);
      expect(a.mapDef.pads).toEqual(b.mapDef.pads);
      expect(a.mapDef.waves).toEqual(b.mapDef.waves);

      // Region theme lock
      const region = getRegionForLevel(lv);
      expect(a.mapDef.theme).toBe(region.classicTheme);

      // Handcrafted anchors
      if (lv === 1) expect(a.meta.handcraftedMapId).toBe('jungle_river');
      if (lv === 21) expect(a.meta.handcraftedMapId).toBe('tar_pit_canyon');
      if (lv === 81) expect(a.meta.handcraftedMapId).toBe('volcano_peak');

      // Geometry invariants: valid baked paths & in-bounds non-overlapping pads
      expect(a.mapDef.paths.length).toBeGreaterThanOrEqual(1);
      for (const pts of a.mapDef.paths) {
        const baked = bakePath(pts, 4);
        expect(baked.totalLength).toBeGreaterThan(400);
      }
      expect(a.mapDef.pads.length).toBeGreaterThanOrEqual(8);
      for (let i = 0; i < a.mapDef.pads.length; i++) {
        const p1 = a.mapDef.pads[i];
        expect(p1.x).toBeGreaterThanOrEqual(40);
        expect(p1.x).toBeLessThanOrEqual(1240);
        expect(p1.y).toBeGreaterThanOrEqual(70);
        expect(p1.y).toBeLessThanOrEqual(680);
        for (let j = i + 1; j < a.mapDef.pads.length; j++) {
          const p2 = a.mapDef.pads[j];
          expect(Math.hypot(p1.x - p2.x, p1.y - p2.y)).toBeGreaterThanOrEqual(40);
        }
      }

      // Smooth monotonic difficulty ramp
      expect(a.hpMultiplier).toBeGreaterThanOrEqual(prevHp);
      expect(a.speedMultiplier).toBeGreaterThanOrEqual(prevSpeed);
      prevHp = a.hpMultiplier;
      prevSpeed = a.speedMultiplier;

      // Wave counts & <= 48 critters/wave cap
      expect(a.mapDef.waves).toHaveLength(a.meta.waveCount);
      for (const w of a.mapDef.waves) {
        const total = w.groups.reduce((s, g) => s + g.count, 0);
        expect(total).toBeGreaterThan(0);
        expect(total).toBeLessThanOrEqual(48);
      }

      // Boss milestones on every 10th level
      const finalWave = a.mapDef.waves[a.mapDef.waves.length - 1];
      const golemCount = finalWave.groups
        .filter((g) => g.enemyId === 'magma_golem')
        .reduce((s, g) => s + g.count, 0);
      if (lv === 100) {
        expect(a.meta.bossTier).toBe('finale');
        expect(a.meta.waveCount).toBe(12);
        expect(golemCount).toBe(3);
      } else if (lv % 20 === 0) {
        expect(a.meta.bossTier).toBe('region');
        expect(golemCount).toBeGreaterThanOrEqual(1);
      } else if (lv % 10 === 0) {
        expect(a.meta.bossTier).toBe('mini');
        expect(golemCount).toBe(1);
      } else {
        expect(a.meta.bossTier).toBe('none');
      }

      // Amber Rush multiplier
      if (a.meta.twist === 'amber_rush') {
        expect(a.amberBonusMultiplier).toBe(1.3);
      } else {
        expect(a.amberBonusMultiplier).toBe(1);
      }
      twistsSeen.add(a.meta.twist);
    }

    expect(twistsSeen.has('sky_raid')).toBe(true);
    expect(twistsSeen.has('beetle_march')).toBe(true);
    expect(twistsSeen.has('imp_stampede')).toBe(true);
    expect(twistsSeen.has('amber_rush')).toBe(true);
    expect(twistsSeen.has('boss_siege')).toBe(true);
  });

  it('generates all 100 Pack Rush levels deterministically with valid geometry, lanes, bosses, twists, and <=95 cap', () => {
    const twistsSeen = new Set<string>();
    let prevHp = 0;
    let prevSpeed = 0;

    for (let lv = 1; lv <= CAMPAIGN_LEVEL_COUNT; lv++) {
      const a = getPackRushCampaignLevel(DEFAULT_CONTINENT_ID, lv);
      const b = getPackRushCampaignLevel(DEFAULT_CONTINENT_ID, lv);

      // Determinism
      expect(a.meta.seed).toBe(b.meta.seed);
      expect(a.valleyDef.name).toBe(b.valleyDef.name);
      expect(a.valleyDef.lanes).toEqual(b.valleyDef.lanes);
      expect(a.valleyDef.pads).toEqual(b.valleyDef.pads);
      expect(a.valleyDef.waves).toEqual(b.valleyDef.waves);

      // Region biome & progressive pass count
      const region = getRegionForLevel(lv);
      expect(a.valleyDef.biome).toBe(region.biome);
      const laneCount = a.valleyDef.lanes.length;
      if (lv <= 20) expect(laneCount).toBe(2);
      else if (lv <= 60) expect(laneCount === 2 || laneCount === 3).toBe(true);
      else if (lv <= 80) expect(laneCount === 3 || laneCount === 4).toBe(true);
      else expect(laneCount).toBe(4);

      // Handcrafted anchors
      if (lv === 1) expect(a.meta.handcraftedMapId).toBe('clover_valley');
      if (lv === 21) expect(a.meta.handcraftedMapId).toBe('twin_bridge_basin');
      if (lv === 81) expect(a.meta.handcraftedMapId).toBe('crater_fortress');

      // Pad geometry invariants (in bounds & non-overlapping)
      expect(a.valleyDef.pads.some((p) => p.kind === 'nest')).toBe(true);
      expect(a.valleyDef.pads.some((p) => p.kind === 'cave')).toBe(true);
      for (let i = 0; i < a.valleyDef.pads.length; i++) {
        const p1 = a.valleyDef.pads[i];
        expect(p1.x).toBeGreaterThanOrEqual(40);
        expect(p1.x).toBeLessThanOrEqual(WORLD_W - 40);
        expect(p1.y).toBeGreaterThanOrEqual(40);
        expect(p1.y).toBeLessThanOrEqual(WORLD_H - 40);
        for (let j = i + 1; j < a.valleyDef.pads.length; j++) {
          const p2 = a.valleyDef.pads[j];
          expect(Math.hypot(p1.x - p2.x, p1.y - p2.y)).toBeGreaterThanOrEqual(52);
        }
      }

      // Smooth monotonic difficulty ramp
      expect(a.hpMultiplier).toBeGreaterThanOrEqual(prevHp);
      expect(a.speedMultiplier).toBeGreaterThanOrEqual(prevSpeed);
      prevHp = a.hpMultiplier;
      prevSpeed = a.speedMultiplier;

      // Wave counts & <= 95 invaders/wave cap
      expect(a.valleyDef.waves).toHaveLength(a.meta.waveCount);
      for (const w of a.valleyDef.waves) {
        const total = w.groups.reduce((s, g) => s + g.count, 0);
        expect(total).toBeGreaterThan(0);
        expect(total).toBeLessThanOrEqual(95);
      }

      // Boss milestones on every 10th level
      const finalWave = a.valleyDef.waves[a.valleyDef.waves.length - 1];
      const golemCount = finalWave.groups
        .filter((g) => g.invaderId === 'magma_golem')
        .reduce((s, g) => s + g.count, 0);
      if (lv === 100) {
        expect(golemCount).toBe(3);
      } else if (lv % 10 === 0) {
        expect(golemCount).toBeGreaterThanOrEqual(1);
      }

      if (a.meta.twist === 'amber_rush') {
        expect(a.amberBonusMultiplier).toBe(1.3);
      } else {
        expect(a.amberBonusMultiplier).toBe(1);
      }
      twistsSeen.add(a.meta.twist);
    }

    expect(twistsSeen.has('sky_raid')).toBe(true);
    expect(twistsSeen.has('beetle_march')).toBe(true);
    expect(twistsSeen.has('imp_stampede')).toBe(true);
    expect(twistsSeen.has('amber_rush')).toBe(true);
    expect(twistsSeen.has('boss_siege')).toBe(true);
  });
});

describe('Campaign Engine Integration (Classic & Pack Rush)', () => {
  it('wires startCampaignLevel into Classic GameSimulation with amber_rush 1.3x reward scaling', () => {
    let amberRushLv = 1;
    for (let lv = 1; lv <= 100; lv++) {
      if (getCampaignLevelMeta(DEFAULT_CONTINENT_ID, 'classic', lv).twist === 'amber_rush') {
        amberRushLv = lv;
        break;
      }
    }
    const sim = new GameSimulation();
    sim.startCampaignLevel(DEFAULT_CONTINENT_ID, amberRushLv, 'volcano');
    const snap = sim.getHudSnapshot();
    expect(snap.campaignLevel?.levelNumber).toBe(amberRushLv);
    expect(snap.campaignLevel?.twist).toBe('amber_rush');
    expect(sim.getWaveSpec(0).rewardMultiplier).toBe(1.3);
  });

  it('wires startCampaignLevel into PackRushEngine with campaign metadata and amber_rush scaling', () => {
    let amberRushLv = 1;
    for (let lv = 1; lv <= 100; lv++) {
      if (getCampaignLevelMeta(DEFAULT_CONTINENT_ID, 'packRush', lv).twist === 'amber_rush') {
        amberRushLv = lv;
        break;
      }
    }
    const engine = new PackRushEngine(new SoundEngine(), createDefaultSave());
    engine.startCampaignLevel(DEFAULT_CONTINENT_ID, amberRushLv, 'volcano');
    const snap = engine.getHudSnapshot();
    expect(snap.campaignLevel?.levelNumber).toBe(amberRushLv);
    expect(snap.campaignLevel?.twist).toBe('amber_rush');
    expect(snap.isEndless).toBe(false);
  });
});

describe('Campaign Progression, 6 Milestone Hats & Storage Migration', () => {
  it('includes all 11 hats (5 original + 6 campaign milestone hats) without premature star unlocks', () => {
    expect(HAT_ORDER).toHaveLength(11);
    const save = sanitizeSaveData({
      stars: { jungle_river: 3, tar_pit_canyon: 3, volcano_peak: 3 },
      sunnyCleared: ['jungle_river', 'tar_pit_canyon', 'volcano_peak'],
      campaignProgress: {
        classic: { 'pangaea-1': { highestUnlocked: 5, stars: { '1': 3 }, cleared: { '1': true } } },
        packRush: { 'pangaea-1': { highestUnlocked: 1, stars: {}, cleared: {} } },
      },
    });
    // 9 legacy stars unlocks the 5 original hats, but NOT the 6 campaign milestone hats yet
    expect(save.unlockedHats).toContain('golden_crown');
    for (const hatId of Object.values(CAMPAIGN_MILESTONE_HATS)) {
      expect(save.unlockedHats).not.toContain(hatId);
      expect(HATS[hatId].campaignMilestoneLevel).toBeGreaterThanOrEqual(10);
    }
  });

  it('unlocks Lv.N+1 on clear and awards all 6 milestone hats across either mode', () => {
    let save = createDefaultSave();

    const r1 = recordCampaignLevelClear(save, 'classic', DEFAULT_CONTINENT_ID, 1, 3);
    save = r1.save;
    const prog1 = getContinentProgress(save, 'classic', DEFAULT_CONTINENT_ID);
    expect(prog1.highestUnlocked).toBe(2);
    expect(prog1.stars['1']).toBe(3);
    expect(prog1.cleared['1']).toBe(true);
    expect(getRegionStarCount(prog1, 1, 20)).toBe(3);
    expect(getContinentClearedCount(prog1)).toBe(1);

    // Clear milestones alternating between Classic and Pack Rush
    const milestones: Array<{ lv: number; mode: 'classic' | 'packRush'; hat: string }> = [
      { lv: 10, mode: 'classic', hat: 'explorer_pith' },
      { lv: 20, mode: 'packRush', hat: 'jungle_leaf' },
      { lv: 40, mode: 'classic', hat: 'swamp_frog' },
      { lv: 60, mode: 'packRush', hat: 'glacier_beanie' },
      { lv: 80, mode: 'classic', hat: 'volcano_visor' },
      { lv: 100, mode: 'packRush', hat: 'pangaea_crown' },
    ];

    for (const m of milestones) {
      const res = recordCampaignLevelClear(save, m.mode, DEFAULT_CONTINENT_ID, m.lv, 2);
      save = res.save;
      expect(res.newlyUnlockedHats).toContain(m.hat);
      expect(save.unlockedHats).toContain(m.hat);
    }

    // Level 100 clamps highestUnlocked at 100
    expect(getContinentProgress(save, 'packRush', DEFAULT_CONTINENT_ID).highestUnlocked).toBe(100);
  });

  it('migrates legacy v1-v3.3 saves idempotently and strictly sanitizes invalid keys/continents', () => {
    const legacyRaw = {
      version: 1,
      stars: { jungle_river: 3, tar_pit_canyon: 2, volcano_peak: 1 },
      sunnyCleared: ['jungle_river'],
      packRushStars: { clover_valley: 2, twin_bridge_basin: 3, crater_fortress: 1 },
      packRushSunnyCleared: [],
      bestEndlessWave: { sunny: 12, volcano: 9 },
      packRushBestEndlessWave: 15,
    };

    const migrated1 = sanitizeSaveData(legacyRaw);
    const migrated2 = sanitizeSaveData(migrated1);
    expect(migrated2).toEqual(migrated1);

    const cProg = getContinentProgress(migrated1, 'classic', DEFAULT_CONTINENT_ID);
    expect(cProg.stars['1']).toBe(3);
    expect(cProg.stars['21']).toBe(2);
    expect(cProg.stars['81']).toBe(1);
    expect(cProg.highestUnlocked).toBe(5);

    const pProg = getContinentProgress(migrated1, 'packRush', DEFAULT_CONTINENT_ID);
    expect(pProg.stars['1']).toBe(2);
    expect(pProg.stars['21']).toBe(3);
    expect(pProg.stars['81']).toBe(1);
    expect(pProg.highestUnlocked).toBe(5);

    // Strictly whitelist continentId & sanitize bad level keys / out-of-range values
    const hostile = sanitizeSaveData({
      campaignProgress: {
        classic: {
          'pangaea-1': {
            highestUnlocked: 999,
            stars: { '0': 3, '1': 9, '50': -2, '101': 3, foo: 2 },
            cleared: { '0': true, '1': true, '2': false, '101': true, __proto__: true },
          },
          'evil-continent': { highestUnlocked: 50, stars: { '1': 3 }, cleared: { '1': true } },
        },
        packRush: {},
      },
    });

    expect(Object.keys(hostile.campaignProgress.classic)).toEqual(['pangaea-1']);
    const clean = hostile.campaignProgress.classic['pangaea-1'];
    expect(clean.highestUnlocked).toBe(100);
    expect(clean.stars).toEqual({ '1': 3 });
    expect(clean.cleared).toEqual({ '1': true });
  });
});
