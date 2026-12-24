import { useEffect, useMemo, useRef, useState } from 'react';
import { PACK_RUSH_VALLEYS, PACK_RUSH_VALLEY_ORDER } from '../game/packRush/maps';
import {
  createRandomValleySeed,
  drawMiniValleyPreview,
  generateProceduralValley,
  getDailyValleySeed,
  getLocalDateKey,
  PACK_RUSH_BIOME_META,
  PACK_RUSH_BIOME_ORDER,
  type ProceduralValleyOptions,
} from '../game/packRush/proceduralValley';
import type { PackRushBiome, ValleyDef } from '../game/packRush/types';
import { getPackRushTotalStars } from '../game/storage';
import type { GameMode, SaveData, ValleyId } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface PackRushMapSelectProps {
  mode: GameMode;
  save: SaveData;
  onChangeMode: (mode: GameMode) => void;
  onSelectValley: (valleyId: ValleyId) => void;
  onStartEndlessValley: (opts: ProceduralValleyOptions) => void;
  onBack: () => void;
  onOpenTrophyCave: () => void;
}

const VALLEY_META: Record<ValleyId, { badge: string; cardClass: string; details: string }> = {
  clover_valley: {
    badge: 'Beginner',
    cardClass: 'valley-card valley-clover',
    details: '2 Caves • 2 Barricades • 6 Outposts',
  },
  twin_bridge_basin: {
    badge: 'Intermediate',
    cardClass: 'valley-card valley-basin',
    details: '3 Caves • 3 Bridges • 8 Outposts',
  },
  crater_fortress: {
    badge: 'Challenge',
    cardClass: 'valley-card valley-crater',
    details: '4 Caves • 4 Gates • Twin Bosses',
  },
};

function MiniValleyCanvas({
  valley,
  width,
  height,
  popKey,
}: {
  valley: ValleyDef;
  width: number;
  height: number;
  popKey: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMiniValleyPreview(ctx, valley, width, height);
  }, [valley, width, height]);

  return (
    <canvas
      key={popKey}
      ref={canvasRef}
      className="pr-mini-preview-canvas"
      style={{ width: `${width}px`, height: `${height}px` }}
      aria-label={`${valley.name} map preview`}
    />
  );
}

function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  const day = parseInt(parts[2], 10);
  return `${months[mIdx]} ${day}`;
}

export function PackRushMapSelect({
  mode,
  save,
  onChangeMode,
  onSelectValley,
  onStartEndlessValley,
  onBack,
  onOpenTrophyCave,
}: PackRushMapSelectProps) {
  const totalStars = getPackRushTotalStars(save);
  const todayKey = useMemo(() => getLocalDateKey(), []);
  const dailySeed = useMemo(() => getDailyValleySeed(todayKey), [todayKey]);

  const [builderSeed, setBuilderSeed] = useState<number>(() => createRandomValleySeed());
  const [selectedBiome, setSelectedBiome] = useState<PackRushBiome | 'random'>('random');
  const [selectedLanes, setSelectedLanes] = useState<2 | 3 | 4 | 'random'>('random');
  const [popKey, setPopKey] = useState<number>(1);

  const builderValley = useMemo(
    () =>
      generateProceduralValley({
        seed: builderSeed,
        biome: selectedBiome,
        laneCount: selectedLanes,
        isDaily: false,
      }),
    [builderSeed, selectedBiome, selectedLanes],
  );

  const dailyValley = useMemo(
    () =>
      generateProceduralValley({
        seed: dailySeed,
        biome: 'random',
        laneCount: 'random',
        isDaily: true,
      }),
    [dailySeed],
  );

  const dailyBiomeMeta = PACK_RUSH_BIOME_META[dailyValley.biome ?? 'sunny'];
  const dailyBestWave =
    save.packRushDailyBest && save.packRushDailyBest.date === todayKey
      ? save.packRushDailyBest.wave
      : 0;

  const handleReroll = () => {
    setBuilderSeed(createRandomValleySeed());
    setPopKey((k) => k + 1);
  };

  const handleSelectBiome = (b: PackRushBiome | 'random') => {
    setSelectedBiome(b);
    setPopKey((k) => k + 1);
  };

  const handleSelectLanes = (l: 2 | 3 | 4 | 'random') => {
    setSelectedLanes(l);
    setPopKey((k) => k + 1);
  };

  return (
    <div className="screen-overlay map-select-screen packrush-select-screen">
      <div className="map-top-bar">
        <button type="button" className="wood-btn back-btn" onClick={onBack}>
          ◀ Back
        </button>

        <div className="mode-pill-switch" role="group" aria-label="Pack Rush Difficulty">
          <button
            type="button"
            className={mode === 'sunny' ? 'pill-opt active-sunny' : 'pill-opt'}
            onClick={() => onChangeMode('sunny')}
          >
            ☀ Sunny Stampede
          </button>
          <button
            type="button"
            className={mode === 'volcano' ? 'pill-opt active-volcano' : 'pill-opt'}
            onClick={() => onChangeMode('volcano')}
          >
            🌋 Volcano Siege
          </button>
        </div>

        <div className="map-top-right">
          <div className="star-counter-pill" aria-label={`${totalStars} of 9 Pack Rush Stars`}>
            ★ {totalStars}/9
          </div>
          <button
            type="button"
            className="wood-btn icon-btn small-icon-btn"
            onClick={onOpenTrophyCave}
            aria-label="Open Trophy Cave"
          >
            <PortraitCanvas kind="hat" id="golden_crown" size={30} />
          </button>
        </div>
      </div>

      <div className="packrush-select-scroll">
        <div className="valley-header">
          <h2>🐾 DINO PACK RUSH</h2>
          <p>Run onto glowing pads to build Dino Caves &amp; Outposts!</p>
        </div>

        <div className="valley-cards-row">
          {PACK_RUSH_VALLEY_ORDER.map((valleyId) => {
            const valley = PACK_RUSH_VALLEYS[valleyId];
            const meta = VALLEY_META[valleyId];
            const stars = save.packRushStars[valleyId] ?? 0;
            const sunnyCleared = save.packRushSunnyCleared.includes(valleyId);

            return (
              <button
                key={valleyId}
                type="button"
                className={meta.cardClass}
                onClick={() => onSelectValley(valleyId)}
              >
                <div className="valley-card-top">
                  <span className="valley-icon" aria-hidden="true">
                    {valley.icon}
                  </span>
                  <span className="valley-diff-chip">{meta.badge}</span>
                </div>
                <div className="valley-name">{valley.name}</div>
                <div className="valley-sub">{valley.subtitle}</div>
                <div className="valley-details">{meta.details}</div>
                <div className="valley-stars-row">
                  {mode === 'volcano' ? (
                    [1, 2, 3].map((s) => (
                      <span key={s} className={s <= stars ? 'star-filled' : 'star-empty'}>
                        ★
                      </span>
                    ))
                  ) : (
                    <span className="sunny-clear-pill">
                      {sunnyCleared ? '☀ Cleared!' : '☀ Kid Mode'}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>

        {/* 2-Card Endless Row: Card A Valley Builder + Card B Daily Valley */}
        <div className="pr-endless-row">
          {/* Card A — Endless Valley Builder */}
          <div className="pr-endless-builder-card">
            <div className="pr-builder-preview-col">
              <button
                type="button"
                className="pr-preview-tap-btn"
                onClick={handleReroll}
                aria-label="Reroll Procedural Valley Preview"
              >
                <MiniValleyCanvas valley={builderValley} width={160} height={104} popKey={popKey} />
              </button>
              <span className="pr-preview-caption">
                {builderValley.icon} {builderValley.lanes.length} Passes
              </span>
            </div>

            <div className="pr-builder-controls-col">
              <div className="pr-builder-header">
                <span className="pr-builder-title">∞ Valley Builder</span>
                <span className="pr-best-badge tabular-num">
                  🏆 Best: {save.packRushBestEndlessWave > 0 ? `W${save.packRushBestEndlessWave}` : '—'}
                </span>
              </div>

              <div className="pr-biome-pills" role="group" aria-label="Select Valley Biome">
                <button
                  type="button"
                  className={selectedBiome === 'random' ? 'pr-biome-pill active' : 'pr-biome-pill'}
                  onClick={() => handleSelectBiome('random')}
                  title="Random Biome"
                >
                  🎲
                </button>
                {PACK_RUSH_BIOME_ORDER.map((b) => (
                  <button
                    key={b}
                    type="button"
                    className={selectedBiome === b ? 'pr-biome-pill active' : 'pr-biome-pill'}
                    onClick={() => handleSelectBiome(b)}
                    title={PACK_RUSH_BIOME_META[b].name}
                  >
                    {PACK_RUSH_BIOME_META[b].icon}
                  </button>
                ))}
              </div>

              <div className="pr-passes-row" role="group" aria-label="Select Approach Passes">
                <span className="pr-passes-label" aria-hidden="true">
                  ⚔
                </span>
                {(['random', 2, 3, 4] as const).map((laneOpt) => (
                  <button
                    key={String(laneOpt)}
                    type="button"
                    className={selectedLanes === laneOpt ? 'pr-pass-pill active' : 'pr-pass-pill'}
                    onClick={() => handleSelectLanes(laneOpt)}
                  >
                    {laneOpt === 'random' ? '🎲' : laneOpt}
                  </button>
                ))}
              </div>

              <div className="pr-builder-actions">
                <button
                  type="button"
                  className="wood-btn sky-action-btn pr-reroll-btn"
                  onClick={handleReroll}
                >
                  🎲 New Valley
                </button>
                <button
                  type="button"
                  className="wood-btn primary-green-btn pr-play-btn"
                  onClick={() =>
                    onStartEndlessValley({
                      seed: builderSeed,
                      biome: selectedBiome,
                      laneCount: selectedLanes,
                      isDaily: false,
                    })
                  }
                >
                  ▶ PLAY!
                </button>
              </div>
            </div>
          </div>

          {/* Card B — Daily Valley */}
          <div className="pr-daily-valley-card">
            <div className="pr-daily-header">
              <span className="pr-builder-title">📅 Daily Valley</span>
              <span className="pr-date-pill">{formatShortDate(todayKey)}</span>
            </div>

            <div className="pr-daily-preview-wrap">
              <MiniValleyCanvas valley={dailyValley} width={180} height={70} popKey={0} />
              <span className="pr-daily-preset-chip">
                {dailyBiomeMeta.icon} {dailyBiomeMeta.name} • {dailyValley.lanes.length} Passes
              </span>
            </div>

            <div className="pr-daily-footer">
              <span className="pr-best-badge tabular-num">
                🏆 Today: {dailyBestWave > 0 ? `W${dailyBestWave}` : '—'}
              </span>
              <button
                type="button"
                className="wood-btn primary-green-btn pr-daily-play-btn"
                onClick={() =>
                  onStartEndlessValley({
                    seed: dailySeed,
                    biome: 'random',
                    laneCount: 'random',
                    isDaily: true,
                  })
                }
              >
                ▶ PLAY!
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
