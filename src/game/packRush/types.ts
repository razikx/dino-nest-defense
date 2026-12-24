import type { CampaignLevelMeta, GameMode, HatId, PackRushValleyId, Vec2 } from '../types';

export type PadKind = 'nest' | 'cave' | 'ptero_tower' | 'stego_slinger' | 'barricade' | 'berry_patch';
/** The 3 tower choices offered by a flexible Outpost Pad. */
export type OutpostChoiceKind = 'ptero_tower' | 'stego_slinger' | 'berry_patch';
export type PadStatus = 'LOCKED' | 'EMPTY' | 'BUILT' | 'DESTROYED';
export type SiegePhase = 'PREP' | 'SIEGE' | 'PAYDAY';
export type PackRushGamePhase = 'PLAYING' | 'PAUSED' | 'VICTORY' | 'DEFEAT';
export type PackDinoKind = 'raptor' | 'trike' | 'rex';
export type SwarmInvaderId = 'tar_blob' | 'ember_imp' | 'rock_beetle' | 'ash_bat' | 'magma_golem';
export type PackRushBiome = 'sunny' | 'jungle' | 'volcano' | 'glacier' | 'swamp';
export type ValleyPalette = 'clover' | 'basin' | 'crater' | 'glacier' | 'swamp';
export type BossBoostId =
  | 'turbo_spawns'
  | 'mega_pop'
  | 'iron_barricades'
  | 'hyper_dash'
  | 'super_towers'
  | 'amber_fever';
export type BoostStacks = Record<BossBoostId, number>;

export interface ValleyObstacle {
  kind: 'circle' | 'rect';
  x: number;
  y: number;
  r?: number;
  w?: number;
  h?: number;
  visual: 'rock' | 'river' | 'vent' | 'crater_wall';
}

export interface ValleyBridge {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface ValleyLane {
  id: number;
  entryPos: Vec2;
  dangerArrowPos: Vec2;
  waypoints: Vec2[];
}

export interface ValleyPadDef {
  id: string;
  kind: PadKind;
  x: number;
  y: number;
  unlockNestLevel: 1 | 2 | 3;
  laneIds: number[];
  rallyPos?: Vec2;
  /** Barricade orientation angle in radians for visual alignment. */
  angle?: number;
}

export interface ValleyWaveGroup {
  invaderId: SwarmInvaderId;
  count: number;
  interval: number;
  delay: number;
  laneId: number;
}

export interface ValleyWaveDef {
  groups: ValleyWaveGroup[];
}

export interface ValleyDef {
  id: PackRushValleyId;
  name: string;
  subtitle: string;
  icon: string;
  palette: ValleyPalette;
  biome?: PackRushBiome;
  seed?: number;
  isDaily?: boolean;
  startingAmber: { sunny: number; volcano: number };
  nestPos: Vec2;
  rallyStonePos: Vec2;
  obstacles: ValleyObstacle[];
  bridges: ValleyBridge[];
  lanes: ValleyLane[];
  pads: ValleyPadDef[];
  waves: ValleyWaveDef[];
}

export interface HeroState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingX: number;
  facingY: number;
  radius: number;
  hp: number;
  maxHp: number;
  outOfCombatTimer: number;
  dizzyTimer: number;
  respawnTimer: number;
  attackCooldown: number;
  attackFlashTimer: number;
  dashCooldown: number;
  dashTimer: number;
  dashDirX: number;
  dashDirY: number;
  rallyCooldown: number;
  rallyRingTimer: number;
  paydayMagnetTimer: number;
  leapTimer: number;
  walkPhase: number;
  hitFlashTimer: number;
  tapTarget: Vec2 | null;
  tapRingTimer: number;
  holdOnHeroTimer: number;
}

export interface PackUnit {
  uid: number;
  cavePadId: string;
  kind: PackDinoKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facingLeft: boolean;
  hp: number;
  maxHp: number;
  damage: number;
  attackRate: number;
  attackCooldown: number;
  moveSpeed: number;
  radius: number;
  rallyX: number;
  rallyY: number;
  rallyFollowTimer: number;
  chargeReady: boolean;
  leapTimer: number;
  hitFlashTimer: number;
  walkPhase: number;
  splashRadius: number;
  knockback: number;
  ignoreArmor: boolean;
  recalling: boolean;
  alive: boolean;
}

export interface SwarmInvader {
  uid: number;
  id: SwarmInvaderId;
  laneId: number;
  waypointIndex: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  damage: number;
  attackRate: number;
  attackCooldown: number;
  moveSpeed: number;
  radius: number;
  flying: boolean;
  armor: boolean;
  boss: boolean;
  coinDrop: number;
  knockbackVx: number;
  knockbackVy: number;
  slowTimer: number;
  slowFactor: number;
  hitFlashTimer: number;
  wobblePhase: number;
  splitMask: number;
  alive: boolean;
}

export interface BuildPadState {
  id: string;
  kind: PadKind;
  x: number;
  y: number;
  radius: number;
  unlockNestLevel: 1 | 2 | 3;
  laneIds: number[];
  rallyPos: Vec2;
  angle: number;
  status: PadStatus;
  level: 0 | 1 | 2 | 3;
  paidCoins: number;
  drainAccumulator: number;
  drainTickCount: number;
  hp: number;
  maxHp: number;
  fireCooldown: number;
  fireCooldown2: number;
  popTimer: number;
  hitFlashTimer: number;
  spawnTimer: number;
  spawnInterval: number;
  spawnFlashTimer: number;
  respawnTimers: number[];
  dwellTimer: number;
  dwellLocked: boolean;
  /** Small Outpost plot that lets the player pick Ptero / Stego / Berry on first build. */
  isFlexibleOutpost: boolean;
  /** False while a flexible Outpost plot is still unchosen (shows generic builder rune). */
  outpostChosen: boolean;
}

export interface CoinEntity {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  z: number;
  vz: number;
  value: number;
  age: number;
  vacuuming: boolean;
}

export interface CoinArcEntity {
  active: boolean;
  startX: number;
  startY: number;
  targetX: number;
  targetY: number;
  progress: number;
  duration: number;
}

export interface PackProjectile {
  active: boolean;
  kind: 'feather' | 'melon' | 'cluster' | 'pebble';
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
  splashRadius: number;
  ignoreArmor: boolean;
  pierceRemaining: number;
  piercedUid: number;
  flightProgress: number;
  flightDuration: number;
  traveled: number;
  maxTravel: number;
  clusterOnImpact: boolean;
}

export interface PackParticle {
  active: boolean;
  kind: 'dot' | 'ring' | 'star' | 'dust';
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  maxRadius: number;
  color: string;
  strokeColor?: string;
  points?: number;
  alpha: number;
  life: number;
  maxLife: number;
}

export interface PackFloatingText {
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

export interface JoystickVisual {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
  fadeAlpha: number;
}

export interface DangerLaneSummary {
  laneId: number;
  x: number;
  y: number;
  count: number;
  primaryInvader: SwarmInvaderId;
  hasAir: boolean;
  hasBoss: boolean;
}

export interface PackRushHudSnapshot {
  valleyId: PackRushValleyId;
  valleyName: string;
  mode: GameMode;
  gamePhase: PackRushGamePhase;
  siegePhase: SiegePhase;
  amber: number;
  amberBounce: number;
  waveIndex: number;
  totalWaves: number;
  nestHp: number;
  nestMaxHp: number;
  nestLevel: 1 | 2 | 3;
  nestHitFlash: number;
  heroHp: number;
  heroMaxHp: number;
  heroRespawnTimer: number;
  heroDizzyTimer: number;
  dashCooldown: number;
  dashMaxCooldown: number;
  rallyCooldown: number;
  rallyMaxCooldown: number;
  bossBar: { hp: number; maxHp: number; count: number } | null;
  speed: 1 | 2;
  muted: boolean;
  rescueBannerTimer: number;
  paydayTimer: number;
  starsEarned: number;
  equippedHat: HatId | null;
  campaignLevel: CampaignLevelMeta | null;
  newlyUnlockedHats: HatId[];
  isEndless: boolean;
  isDailyValley: boolean;
  valleySeed: number | null;
  bestEndlessWave: number;
  beatBestWave: boolean;
  pendingBoostChoices: BossBoostId[];
  boostStacks: BoostStacks;
  outpostPicker: OutpostPickerSnapshot | null;
  stats: {
    crittersPopped: number;
    coinsCollected: number;
    buildingsBuilt: number;
    nestHpPercent: number;
  };
}

export interface OutpostPickerSnapshot {
  padId: string;
  /** Pad center in canvas CSS pixels (camera offset + scale applied). */
  screenX: number;
  screenY: number;
  padScreenRadius: number;
  viewportW: number;
  viewportH: number;
  amber: number;
  hasFlyingWarning: boolean;
}
