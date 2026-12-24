export type GameMode = 'sunny' | 'volcano';
export type GamePhase = 'TITLE' | 'MAP_SELECT' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';
export type CampaignMapId = 'jungle_river' | 'tar_pit_canyon' | 'volcano_peak';
export type ValleyId = 'clover_valley' | 'twin_bridge_basin' | 'crater_fortress';
export type PackRushValleyId = ValleyId | 'endless_valley';
export type MapId = CampaignMapId | 'endless';
export type MapTheme = 'jungle' | 'canyon' | 'volcano' | 'ice_age' | 'dino_swamp';
export type TowerId = 'raptor' | 'dilopho' | 'ankylo' | 'ptero' | 'stego' | 'brachio';
export type EnemyId = 'tar_blob' | 'ember_imp' | 'rock_beetle' | 'pebble_swarm' | 'ash_bat' | 'magma_golem';
export type HatId =
  | 'party_hat'
  | 'pixel_shades'
  | 'viking_helmet'
  | 'pirate_bandana'
  | 'golden_crown'
  | 'explorer_pith'
  | 'jungle_leaf'
  | 'swamp_frog'
  | 'glacier_beanie'
  | 'volcano_visor'
  | 'pangaea_crown';
export type CampaignMode = 'classic' | 'packRush';
export type RegionBiome = 'sunny' | 'jungle' | 'swamp' | 'glacier' | 'volcano';
export type StageTwistId =
  | 'none'
  | 'sky_raid'
  | 'beetle_march'
  | 'imp_stampede'
  | 'amber_rush'
  | 'boss_siege';
export type BossTier = 'none' | 'mini' | 'region' | 'finale';

export interface CampaignLevelMeta {
  continentId: string;
  mode: CampaignMode;
  levelNumber: number;
  name: string;
  regionIndex: 0 | 1 | 2 | 3 | 4;
  regionName: string;
  biome: RegionBiome;
  classicTheme: MapTheme;
  twist: StageTwistId;
  bossTier: BossTier;
  waveCount: number;
  handcraftedMapId?: CampaignMapId | ValleyId;
  seed: number;
}

export interface ContinentProgress {
  highestUnlocked: number;
  stars: Record<string, number>;
  cleared: Record<string, boolean>;
}

export interface CampaignProgressMap {
  classic: Record<string, ContinentProgress>;
  packRush: Record<string, ContinentProgress>;
}
export type TowerLevel = 1 | 2 | 3;

export interface Vec2 {
  x: number;
  y: number;
}

export interface TowerLevelStats {
  cost: number;
  damage: number;
  fireRate: number;
  range: number;
  splashRadius?: number;
  slowPercent?: number;
  slowDuration?: number;
  airBonus?: number;
  amberAmount?: number;
  amberInterval?: number;
  auraSpeedBonus?: number;
  auraRadius?: number;
}

export interface TowerDef {
  id: TowerId;
  name: string;
  role: string;
  color: string;
  highlightColor: string;
  outlineColor: string;
  accentColor: string;
  canTargetAir: boolean;
  canTargetGround: boolean;
  armorRule: 'reduced' | 'full';
  levels: [TowerLevelStats, TowerLevelStats, TowerLevelStats];
  lv3Perk: 'double_shot' | 'sticky_puddle' | 'dizzy_slam' | 'feather_pierce' | 'cluster_melon' | 'golden_harvest';
}

export interface EnemyDef {
  id: EnemyId;
  name: string;
  baseHp: number;
  speed: number;
  armor: boolean;
  flying: boolean;
  boss: boolean;
  amberReward: number;
  eggCost: number;
  radius: number;
  primaryColor: string;
  secondaryColor: string;
  outlineColor: string;
}

export interface HatDef {
  id: HatId;
  name: string;
  sunnyMapUnlock?: CampaignMapId;
  starThreshold?: number;
  campaignMilestoneLevel?: number;
  unlockHint: string;
}

export interface BuildPadDef {
  id: string;
  x: number;
  y: number;
  highGround?: boolean;
}

export interface WaveGroup {
  enemyId: EnemyId;
  count: number;
  interval: number;
  delay: number;
  pathIndex?: number;
}

export interface WaveDef {
  groups: WaveGroup[];
}

export interface MapDef {
  id: MapId;
  name: string;
  subtitle: string;
  theme: MapTheme;
  startingAmber: { sunny: number; volcano: number };
  paths: Vec2[][];
  pads: BuildPadDef[];
  waves: WaveDef[];
  nestPos: Vec2;
  cavePositions: Vec2[];
}

export interface PathSample {
  x: number;
  y: number;
  angle: number;
}

export interface BakedPath {
  samples: PathSample[];
  stepPx: number;
  totalLength: number;
}

export interface TowerEntity {
  uid: number;
  padId: string;
  id: TowerId;
  level: TowerLevel;
  x: number;
  y: number;
  highGround: boolean;
  totalInvested: number;
  cooldown: number;
  aimAngle: number;
  facingLeft: boolean;
  recoilTimer: number;
  hopTimer: number;
  shotCounter: number;
  amberTimer: number;
  doubleShotPending: number;
  doubleShotTargetUid: number;
}

export interface EnemyEntity {
  uid: number;
  id: EnemyId;
  pathIndex: number;
  distance: number;
  remainingDistance: number;
  x: number;
  y: number;
  angle: number;
  hp: number;
  maxHp: number;
  incomingDamage: number;
  speed: number;
  radius: number;
  armor: boolean;
  flying: boolean;
  boss: boolean;
  amberReward: number;
  eggCost: number;
  slowFactor: number;
  slowTimer: number;
  stunTimer: number;
  hitFlashTimer: number;
  wobblePhase: number;
  splitMask: number;
  alive: boolean;
}

export interface ProjectileEntity {
  active: boolean;
  kind: 'dart' | 'goo' | 'feather' | 'melon' | 'cluster';
  towerId: TowerId;
  towerLevel: TowerLevel;
  x: number;
  y: number;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  speed: number;
  damage: number;
  reservedDamage: number;
  targetUid: number;
  armorRule: 'reduced' | 'full';
  airBonus: number;
  splashRadius: number;
  slowPercent: number;
  slowDuration: number;
  pierceRemaining: number;
  piercedUid: number;
  flightProgress: number;
  flightDuration: number;
  maxTravelDist: number;
  traveledDist: number;
  spawnPuddle: boolean;
  clusterOnImpact: boolean;
}

export interface ParticleEntity {
  active: boolean;
  kind: 'dot' | 'ring' | 'star' | 'goo' | 'smoke';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface FloatingTextEntity {
  active: boolean;
  text: string;
  x: number;
  y: number;
  vy: number;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface PuddleEntity {
  active: boolean;
  x: number;
  y: number;
  radius: number;
  slowPercent: number;
  life: number;
  maxLife: number;
}

export interface AmberGemEntity {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  groundY: number;
  value: number;
  age: number;
  magnetizing: boolean;
  bouncePhase: number;
}

export interface SelectedPadInfo {
  padId: string;
  screenX: number;
  screenY: number;
  highGround: boolean;
  tower: {
    id: TowerId;
    level: TowerLevel;
    upgradeCost: number | null;
    sellRefund: number;
    effectiveRange: number;
    nextRange: number | null;
  } | null;
}

export interface WaveBannerInfo {
  visible: boolean;
  screenX: number;
  screenY: number;
  countdown: number;
  preview: EnemyId[];
  hasAir: boolean;
  waveNumber: number;
}

export interface HudSnapshot {
  mode: GameMode;
  mapId: MapId;
  phase: GamePhase;
  amber: number;
  eggs: number;
  maxEggs: number;
  waveIndex: number;
  totalWaves: number;
  waveState: 'PREP' | 'ACTIVE' | 'CLEARING';
  nextWaveCountdown: number;
  nextWavePreview: EnemyId[];
  nextWaveHasAir: boolean;
  activeWaveHasAir: boolean;
  speed: 1 | 2;
  muted: boolean;
  roarCooldown: number;
  showerCooldown: number;
  bossBar: { hp: number; maxHp: number } | null;
  selectedPad: SelectedPadInfo | null;
  waveBanner: WaveBannerInfo;
  rescueBannerTimer: number;
  eggLossPulse: number;
  amberBounce: number;
  campaignLevel: CampaignLevelMeta | null;
  isEndless: boolean;
  isDailyExpedition: boolean;
  expeditionSeed: number | null;
  bestEndlessWave: number;
  beatBestWave: boolean;
  starsEarned: number;
  newlyUnlockedHats: HatId[];
  stats: {
    crittersPopped: number;
    maxGemCombo: number;
    eggsSaved: number;
    amberCollected: number;
  };
}

export interface SaveData {
  version: 1;
  stars: Record<CampaignMapId, number>;
  sunnyCleared: CampaignMapId[];
  unlockedHats: HatId[];
  equippedHat: HatId | null;
  muted: boolean;
  bestEndlessWave: { sunny: number; volcano: number };
  dailyBestWave: { date: string; sunny: number; volcano: number };
  packRushStars: Record<ValleyId, number>;
  packRushSunnyCleared: ValleyId[];
  packRushBestEndlessWave: number;
  packRushDailyBest: { date: string; wave: number } | null;
  campaignProgress: CampaignProgressMap;
}
