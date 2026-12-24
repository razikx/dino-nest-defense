import { MAPS } from '../data/maps';
import { PACK_RUSH_VALLEYS } from '../packRush/maps';
import { generateProceduralValley } from '../packRush/proceduralValley';
import type { SwarmInvaderId, ValleyDef, ValleyWaveDef, ValleyWaveGroup } from '../packRush/types';
import { generateProceduralMap, mulberry32 } from '../proceduralMap';
import type {
  CampaignLevelMeta,
  CampaignMapId,
  EnemyId,
  MapDef,
  ValleyId,
  WaveDef,
  WaveGroup,
} from '../types';
import { getCampaignLevelMeta } from './continents';

export interface ClassicCampaignLevel {
  meta: CampaignLevelMeta;
  mapDef: MapDef;
  hpMultiplier: number;
  speedMultiplier: number;
  amberBonusMultiplier: number;
}

export interface PackRushCampaignLevel {
  meta: CampaignLevelMeta;
  valleyDef: ValleyDef;
  hpMultiplier: number;
  speedMultiplier: number;
  amberBonusMultiplier: number;
}

const CLASSIC_MAX_CRITTERS_PER_WAVE = 48;
const PACK_RUSH_MAX_INVADERS_PER_WAVE = 95;

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

function getClassicDifficultyMultipliers(level: number, twist: CampaignLevelMeta['twist']): {
  hpMultiplier: number;
  speedMultiplier: number;
  amberBonusMultiplier: number;
} {
  const t = (level - 1) / 99;
  const hpMultiplier = round2(0.85 + 2.95 * Math.pow(t, 1.25));
  const speedMultiplier = round2(0.95 + 0.23 * t);
  const amberBonusMultiplier = twist === 'amber_rush' ? 1.3 : 1.0;
  return { hpMultiplier, speedMultiplier, amberBonusMultiplier };
}

function getPackRushDifficultyMultipliers(level: number, twist: CampaignLevelMeta['twist']): {
  hpMultiplier: number;
  speedMultiplier: number;
  amberBonusMultiplier: number;
} {
  const t = (level - 1) / 99;
  const hpMultiplier = round2(0.85 + 2.55 * Math.pow(t, 1.22));
  const speedMultiplier = round2(0.95 + 0.21 * t);
  const amberBonusMultiplier = twist === 'amber_rush' ? 1.3 : 1.0;
  return { hpMultiplier, speedMultiplier, amberBonusMultiplier };
}

function capClassicWaveGroups(groups: WaveGroup[], maxTotal: number): WaveGroup[] {
  let remaining = maxTotal;
  const out: WaveGroup[] = [];
  // Reserve boss slots first so boss stages never lose their Magma Golems.
  let bossReserve = 0;
  for (const g of groups) {
    if (g.enemyId === 'magma_golem') bossReserve += g.count;
  }
  let nonBossBudget = Math.max(0, remaining - bossReserve);
  for (const g of groups) {
    if (g.enemyId === 'magma_golem') {
      const count = Math.min(g.count, remaining);
      if (count > 0) {
        out.push({ ...g, count });
        remaining -= count;
      }
      continue;
    }
    const count = Math.min(g.count, nonBossBudget);
    if (count > 0) {
      out.push({ ...g, count });
      nonBossBudget -= count;
      remaining -= count;
    }
  }
  return out;
}

function buildClassicCampaignWaves(meta: CampaignLevelMeta, pathCount: number): WaveDef[] {
  const rng = mulberry32(meta.seed ^ 0x51a7b3);
  const lv = meta.levelNumber;
  const waves: WaveDef[] = [];
  const totalWaves = meta.waveCount;

  const pickPath = (idx: number): number | undefined =>
    pathCount > 1 ? idx % pathCount : undefined;

  for (let w = 0; w < totalWaves; w++) {
    const waveNum = w + 1;
    const isFinal = waveNum === totalWaves;
    const progress = totalWaves > 1 ? w / (totalWaves - 1) : 1;
    const groups: WaveGroup[] = [];

    const baseScale = 1 + (lv - 1) * 0.018 + progress * 0.55;
    const intervalScale = Math.max(0.55, 1.08 - (lv - 1) * 0.004 - progress * 0.12);

    const blobCount = Math.max(4, Math.min(14, Math.round(5 * baseScale)));
    groups.push({
      enemyId: 'tar_blob',
      count: blobCount,
      interval: round2(1.05 * intervalScale),
      delay: 0,
      pathIndex: pickPath(w),
    });

    if (meta.twist === 'imp_stampede' || (lv >= 2 && waveNum >= 2)) {
      const impBase = meta.twist === 'imp_stampede' ? 7 : 3.5;
      const impCount = Math.max(3, Math.min(14, Math.round(impBase * baseScale)));
      groups.push({
        enemyId: 'ember_imp',
        count: impCount,
        interval: round2(0.7 * intervalScale),
        delay: 2.2,
        pathIndex: pickPath(w + 1),
      });
    }

    if (waveNum >= 3 && (lv >= 3 || meta.twist === 'amber_rush')) {
      const swarmCount = Math.max(6, Math.min(14, Math.round(6.5 * baseScale)));
      groups.push({
        enemyId: 'pebble_swarm',
        count: swarmCount,
        interval: round2(0.32 * intervalScale),
        delay: 3.4,
        pathIndex: pickPath(w),
      });
    }

    const wantsAir =
      meta.twist === 'sky_raid'
        ? waveNum >= 2
        : lv >= 4 && (waveNum >= 4 || (lv >= 21 && waveNum >= 3));
    if (wantsAir) {
      const batBase = meta.twist === 'sky_raid' ? 6.5 : 3.2;
      const batCount = Math.max(3, Math.min(14, Math.round(batBase * baseScale)));
      groups.push({
        enemyId: 'ash_bat',
        count: batCount,
        interval: round2(0.92 * intervalScale),
        delay: meta.twist === 'sky_raid' ? 1.4 : 4.0,
        pathIndex: pickPath(w + 1),
      });
    }

    const wantsBeetles =
      meta.twist === 'beetle_march'
        ? waveNum >= 2
        : lv >= 5 && (waveNum >= 4 || (lv >= 41 && waveNum >= 2));
    if (wantsBeetles) {
      const beetleBase = meta.twist === 'beetle_march' ? 4.5 : 2.2;
      const beetleCount = Math.max(2, Math.min(10, Math.round(beetleBase * baseScale)));
      groups.push({
        enemyId: 'rock_beetle',
        count: beetleCount,
        interval: round2(1.55 * intervalScale),
        delay: meta.twist === 'beetle_march' ? 1.6 : 4.6,
        pathIndex: pickPath(w),
      });
    }

    if (isFinal && meta.bossTier !== 'none') {
      const golemCount =
        meta.bossTier === 'finale'
          ? 3
          : meta.bossTier === 'region'
            ? lv >= 60
              ? 2
              : 1
            : 1;
      groups.push({
        enemyId: 'magma_golem',
        count: golemCount,
        interval: 4.5,
        delay: 3.0,
        pathIndex: pickPath(0),
      });
    } else if (isFinal && lv >= 45 && rng() < 0.35) {
      const escortId: EnemyId = rng() < 0.5 ? 'rock_beetle' : 'ash_bat';
      groups.push({
        enemyId: escortId,
        count: 4,
        interval: 1.1,
        delay: 5.5,
        pathIndex: pickPath(w + 1),
      });
    }

    waves.push({ groups: capClassicWaveGroups(groups, CLASSIC_MAX_CRITTERS_PER_WAVE) });
  }

  return waves;
}

export function getClassicCampaignLevel(
  continentId: string,
  levelNumber: number,
): ClassicCampaignLevel {
  const meta = getCampaignLevelMeta(continentId, 'classic', levelNumber);
  const { hpMultiplier, speedMultiplier, amberBonusMultiplier } =
    getClassicDifficultyMultipliers(meta.levelNumber, meta.twist);

  let baseMap: MapDef;
  if (meta.handcraftedMapId) {
    const src = MAPS[meta.handcraftedMapId as CampaignMapId];
    baseMap = {
      ...src,
      paths: src.paths.map((p) => p.map((pt) => ({ x: pt.x, y: pt.y }))),
      pads: src.pads.map((pad) => ({ ...pad })),
      cavePositions: src.cavePositions.map((c) => ({ x: c.x, y: c.y })),
      nestPos: { x: src.nestPos.x, y: src.nestPos.y },
      startingAmber: { ...src.startingAmber },
      waves: [],
    };
  } else {
    baseMap = generateProceduralMap(meta.seed, meta.classicTheme);
  }

  const bonusStart = Math.floor((meta.levelNumber - 1) / 20) * 15;
  const startingAmber = {
    sunny: Math.max(200, baseMap.startingAmber.sunny + bonusStart),
    volcano: Math.max(165, baseMap.startingAmber.volcano + bonusStart),
  };

  const waves = buildClassicCampaignWaves(meta, baseMap.paths.length);
  const mapDef: MapDef = {
    ...baseMap,
    name: 'Lv. ' + meta.levelNumber + ' — ' + meta.name,
    subtitle: meta.regionName + ' • ' + meta.waveCount + ' Waves',
    startingAmber,
    waves,
  };

  return {
    meta,
    mapDef,
    hpMultiplier,
    speedMultiplier,
    amberBonusMultiplier,
  };
}

function getPackRushLaneCount(level: number, seed: number): 2 | 3 | 4 {
  if (level <= 20) return 2;
  if (level <= 60) return (seed + level) % 2 === 0 ? 3 : 2;
  if (level <= 80) return (seed + level) % 2 === 0 ? 4 : 3;
  return 4;
}

function capPackRushWaveGroups(groups: ValleyWaveGroup[], maxTotal: number): ValleyWaveGroup[] {
  let remaining = maxTotal;
  let bossReserve = 0;
  for (const g of groups) {
    if (g.invaderId === 'magma_golem') bossReserve += g.count;
  }
  let nonBossBudget = Math.max(0, remaining - bossReserve);
  const out: ValleyWaveGroup[] = [];

  for (const g of groups) {
    if (g.invaderId === 'magma_golem') {
      const count = Math.min(g.count, remaining);
      if (count > 0) {
        out.push({ ...g, count });
        remaining -= count;
      }
      continue;
    }
    const count = Math.min(g.count, nonBossBudget);
    if (count > 0) {
      out.push({ ...g, count });
      nonBossBudget -= count;
      remaining -= count;
    }
  }
  return out;
}

function buildPackRushCampaignWaves(meta: CampaignLevelMeta, laneIds: number[]): ValleyWaveDef[] {
  const rng = mulberry32(meta.seed ^ 0x2c9e17);
  const lv = meta.levelNumber;
  const totalWaves = meta.waveCount;
  const safeLanes = laneIds.length > 0 ? laneIds : [0];
  const waves: ValleyWaveDef[] = [];

  for (let w = 0; w < totalWaves; w++) {
    const waveNum = w + 1;
    const isFinal = waveNum === totalWaves;
    const progress = totalWaves > 1 ? w / (totalWaves - 1) : 1;
    const groups: ValleyWaveGroup[] = [];

    const scale = 1 + (lv - 1) * 0.022 + progress * 0.65;
    const intervalScale = Math.max(0.45, 1.05 - (lv - 1) * 0.004 - progress * 0.14);

    const activeLanes = Math.min(safeLanes.length, waveNum === 1 && lv <= 10 ? 2 : safeLanes.length);
    for (let li = 0; li < activeLanes; li++) {
      const laneId = safeLanes[(w + li) % safeLanes.length];
      const count = Math.max(4, Math.min(18, Math.round((5.5 * scale) / Math.sqrt(activeLanes))));
      groups.push({
        invaderId: 'tar_blob',
        count,
        interval: round2(0.85 * intervalScale),
        delay: round2(li * 0.9),
        laneId,
      });
    }

    if (meta.twist === 'imp_stampede' || (lv >= 2 && waveNum >= 2)) {
      const impBase = meta.twist === 'imp_stampede' ? 9 : 4.5;
      const laneId = safeLanes[(w + 1) % safeLanes.length];
      groups.push({
        invaderId: 'ember_imp',
        count: Math.max(3, Math.min(20, Math.round(impBase * scale))),
        interval: round2(0.55 * intervalScale),
        delay: 2.0,
        laneId,
      });
    }

    const wantsAir =
      meta.twist === 'sky_raid'
        ? waveNum >= 2
        : lv >= 4 && (waveNum >= 3 || lv >= 25);
    if (wantsAir) {
      const batBase = meta.twist === 'sky_raid' ? 7 : 3.2;
      const laneId = safeLanes[(w + Math.floor(rng() * safeLanes.length)) % safeLanes.length];
      groups.push({
        invaderId: 'ash_bat',
        count: Math.max(2, Math.min(16, Math.round(batBase * scale))),
        interval: round2(0.85 * intervalScale),
        delay: meta.twist === 'sky_raid' ? 1.5 : 3.5,
        laneId,
      });
    }

    const wantsBeetles =
      meta.twist === 'beetle_march'
        ? waveNum >= 2
        : lv >= 5 && (waveNum >= 4 || lv >= 41);
    if (wantsBeetles) {
      const beetleBase = meta.twist === 'beetle_march' ? 5.5 : 2.5;
      const laneId = safeLanes[w % safeLanes.length];
      groups.push({
        invaderId: 'rock_beetle',
        count: Math.max(2, Math.min(14, Math.round(beetleBase * scale))),
        interval: round2(1.35 * intervalScale),
        delay: meta.twist === 'beetle_march' ? 1.6 : 4.2,
        laneId,
      });
    }

    if (isFinal && meta.bossTier !== 'none') {
      const golemCount =
        meta.bossTier === 'finale'
          ? 3
          : meta.bossTier === 'region'
            ? lv >= 60
              ? 2
              : 1
            : 1;
      for (let g = 0; g < golemCount; g++) {
        groups.push({
          invaderId: 'magma_golem',
          count: 1,
          interval: 4.0,
          delay: round2(2.6 + g * 2.8),
          laneId: safeLanes[g % safeLanes.length],
        });
      }
    } else if (isFinal && lv >= 35) {
      const extraKind: SwarmInvaderId = rng() < 0.5 ? 'rock_beetle' : 'ember_imp';
      groups.push({
        invaderId: extraKind,
        count: Math.max(3, Math.min(10, Math.round(3.5 * scale))),
        interval: 0.9,
        delay: 4.8,
        laneId: safeLanes[(w + 1) % safeLanes.length],
      });
    }

    waves.push({ groups: capPackRushWaveGroups(groups, PACK_RUSH_MAX_INVADERS_PER_WAVE) });
  }

  return waves;
}

export function getPackRushCampaignLevel(
  continentId: string,
  levelNumber: number,
): PackRushCampaignLevel {
  const meta = getCampaignLevelMeta(continentId, 'packRush', levelNumber);
  const { hpMultiplier, speedMultiplier, amberBonusMultiplier } =
    getPackRushDifficultyMultipliers(meta.levelNumber, meta.twist);

  let baseValley: ValleyDef;
  if (meta.handcraftedMapId) {
    const src = PACK_RUSH_VALLEYS[meta.handcraftedMapId as ValleyId];
    baseValley = {
      ...src,
      startingAmber: { ...src.startingAmber },
      nestPos: { ...src.nestPos },
      rallyStonePos: { ...src.rallyStonePos },
      obstacles: src.obstacles.map((o) => ({ ...o })),
      bridges: src.bridges.map((b) => ({ ...b })),
      lanes: src.lanes.map((l) => ({
        ...l,
        entryPos: { ...l.entryPos },
        dangerArrowPos: { ...l.dangerArrowPos },
        waypoints: l.waypoints.map((pt) => ({ ...pt })),
      })),
      pads: src.pads.map((p) => ({
        ...p,
        laneIds: [...p.laneIds],
        rallyPos: p.rallyPos ? { ...p.rallyPos } : undefined,
      })),
      waves: [],
    };
  } else {
    const laneCount = getPackRushLaneCount(meta.levelNumber, meta.seed);
    baseValley = generateProceduralValley({
      seed: meta.seed,
      biome: meta.biome,
      laneCount,
    });
  }

  const laneIds = baseValley.lanes.map((l) => l.id);
  const waves = buildPackRushCampaignWaves(meta, laneIds);
  const bonusStart = Math.floor((meta.levelNumber - 1) / 25) * 10;

  const valleyDef: ValleyDef = {
    ...baseValley,
    name: 'Lv. ' + meta.levelNumber + ' — ' + meta.name,
    subtitle: meta.regionName + ' • ' + laneIds.length + ' Passes • ' + meta.waveCount + ' Waves',
    biome: meta.biome,
    startingAmber: {
      sunny: Math.max(60, baseValley.startingAmber.sunny + bonusStart),
      volcano: Math.max(50, baseValley.startingAmber.volcano + bonusStart),
    },
    waves,
  };

  return {
    meta,
    valleyDef,
    hpMultiplier,
    speedMultiplier,
    amberBonusMultiplier,
  };
}
