import { useEffect, useMemo, useRef, useState } from 'react';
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
import type { GameMode, SaveData } from '../game/types';
import { ContinentCampaignPanel } from './ContinentCampaignPanel';

interface PackRushMapSelectProps {
  mode: GameMode;
  save: SaveData;
  onChangeMode: (mode: GameMode) => void;
  onStartCampaignLevel: (continentId: string, levelNumber: number) => void;
  onStartEndlessValley: (opts: ProceduralValleyOptions) => void;
  onBack: () => void;
  onOpenTrophyCave: () => void;
}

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
      style={{ width: width + 'px', height: height + 'px' }}
      aria-label={valley.name + ' map preview'}
    />
  );
}

function formatShortDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  const day = parseInt(parts[2], 10);
  return months[mIdx] + ' ' + day;
}

export function PackRushMapSelect({
  mode,
  save,
  onChangeMode,
  onStartCampaignLevel,
  onStartEndlessValley,
  onBack,
  onOpenTrophyCave,
}: PackRushMapSelectProps) {
  const totalStars = getPackRushTotalStars(save);
  const [activeTab, setActiveTab] = useState<'campaign' | 'endless'>('campaign');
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

  const dailyBestWave =
    save.packRushDailyBest && save.packRushDailyBest.date === todayKey
      ? save.packRushDailyBest.wave
      : 0;

  const handleReroll = () => {
    setBuilderSeed(createRandomValleySeed());
    setPopKey((k) => k + 1);
  };

  return (
    <div className="screen-overlay map-select-screen pr-valley-select">
      <div className="map-top-bar">
        <button type="button" className="wood-btn pill-btn" onClick={onBack}>
          ◀ Back
        </button>

        <div className="mode-switch-pill" role="group" aria-label="Pack Rush Difficulty">
          <button
            type="button"
            className={mode === 'sunny' ? 'mode-tab active sunny' : 'mode-tab'}
            onClick={() => onChangeMode('sunny')}
          >
            ☀ Sunny Stampede
          </button>
          <button
            type="button"
            className={mode === 'volcano' ? 'mode-tab active volcano' : 'mode-tab'}
            onClick={() => onChangeMode('volcano')}
          >
            🌋 Volcano
          </button>
        </div>

        <button type="button" className="wood-btn pill-btn trophy-pill" onClick={onOpenTrophyCave}>
          🏆 <span className="tabular-num">{totalStars}★</span>
        </button>
      </div>

      {/* Zero-clutter 2-tab sub-switcher */}
      <div className="campaign-sub-switcher" role="tablist" aria-label="Pack Rush Views">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'campaign'}
          className={activeTab === 'campaign' ? 'sub-switch-tab active' : 'sub-switch-tab'}
          onClick={() => setActiveTab('campaign')}
        >
          🗺️ Campaign (1–100)
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'endless'}
          className={activeTab === 'endless' ? 'sub-switch-tab active' : 'sub-switch-tab'}
          onClick={() => setActiveTab('endless')}
        >
          ∞ Endless &amp; Daily
        </button>
      </div>

      {activeTab === 'campaign' ? (
        <ContinentCampaignPanel
          campaignMode="packRush"
          difficultyMode={mode}
          save={save}
          onPlayLevel={onStartCampaignLevel}
        />
      ) : (
        <div className="map-select-scroll">
          <div className="pr-endless-section">
            <div className="pr-builder-card">
              <div className="pr-builder-header">
                <div>
                  <h2 className="pr-builder-title">∞ Endless Valley Builder</h2>
                  <p className="pr-builder-sub">
                    Infinite waves • Boss Boost every 5th wave • Unique layout every roll!
                  </p>
                </div>
                <span className="pr-best-wave-pill tabular-num">
                  🏆 Best: Wave {save.packRushBestEndlessWave}
                </span>
              </div>

              <div className="pr-builder-body">
                <div className="pr-builder-preview-col">
                  <MiniValleyCanvas valley={builderValley} width={168} height={106} popKey={popKey} />
                  <div className="pr-preview-caption">
                    <span>{builderValley.icon}</span>
                    <span>
                      {PACK_RUSH_BIOME_META[builderValley.biome ?? 'sunny'].name} •{' '}
                      {builderValley.lanes.length} Passes
                    </span>
                  </div>
                </div>

                <div className="pr-builder-controls">
                  <div className="pr-chip-row" role="group" aria-label="Select Biome">
                    <button
                      type="button"
                      className={selectedBiome === 'random' ? 'pr-filter-chip active' : 'pr-filter-chip'}
                      onClick={() => {
                        setSelectedBiome('random');
                        setPopKey((k) => k + 1);
                      }}
                    >
                      🌈 Random
                    </button>
                    {PACK_RUSH_BIOME_ORDER.map((b) => {
                      const meta = PACK_RUSH_BIOME_META[b];
                      return (
                        <button
                          key={b}
                          type="button"
                          className={selectedBiome === b ? 'pr-filter-chip active' : 'pr-filter-chip'}
                          onClick={() => {
                            setSelectedBiome(b);
                            setPopKey((k) => k + 1);
                          }}
                        >
                          {meta.icon} {meta.name.split(' ')[0]}
                        </button>
                      );
                    })}
                  </div>

                  <div className="pr-chip-row" role="group" aria-label="Select Approach Passes">
                    {(['random', 2, 3, 4] as const).map((lanes) => (
                      <button
                        key={String(lanes)}
                        type="button"
                        className={selectedLanes === lanes ? 'pr-filter-chip active' : 'pr-filter-chip'}
                        onClick={() => {
                          setSelectedLanes(lanes);
                          setPopKey((k) => k + 1);
                        }}
                      >
                        {lanes === 'random' ? '🔀 Any Passes' : lanes + ' Passes'}
                      </button>
                    ))}
                  </div>

                  <div className="pr-builder-actions">
                    <button type="button" className="wood-btn pr-reroll-btn" onClick={handleReroll}>
                      🎲 New Valley
                    </button>
                    <button
                      type="button"
                      className="wood-btn primary-green-btn pr-launch-endless-btn"
                      onClick={() =>
                        onStartEndlessValley({
                          seed: builderSeed,
                          biome: selectedBiome,
                          laneCount: selectedLanes,
                          isDaily: false,
                        })
                      }
                    >
                      ▶ PLAY ENDLESS
                    </button>
                  </div>
                </div>
              </div>
            </div>

            <div className="pr-daily-card">
              <div className="pr-daily-top">
                <span className="pr-daily-badge">📅 DAILY VALLEY • {formatShortDate(todayKey)}</span>
                <span className="pr-daily-best tabular-num">Today: Wave {dailyBestWave}</span>
              </div>
              <MiniValleyCanvas valley={dailyValley} width={156} height={96} popKey={0} />
              <div className="pr-daily-info">
                <strong>
                  {dailyValley.icon} {PACK_RUSH_BIOME_META[dailyValley.biome ?? 'sunny'].name}
                </strong>
                <span>{dailyValley.lanes.length} Passes • Shared Seed</span>
              </div>
              <button
                type="button"
                className="wood-btn pr-daily-play-btn"
                onClick={() =>
                  onStartEndlessValley({
                    seed: dailySeed,
                    biome: 'random',
                    laneCount: 'random',
                    isDaily: true,
                  })
                }
              >
                ▶ Play Daily
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
