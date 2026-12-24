import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BIOME_META,
  BIOME_ORDER,
  createRandomSeed,
  drawMiniMapPreview,
  generateProceduralMap,
  getDailySeed,
  getLocalDateKey,
} from '../game/proceduralMap';
import { getTotalStars } from '../game/storage';
import type { GameMode, MapTheme, SaveData } from '../game/types';
import { ContinentCampaignPanel } from './ContinentCampaignPanel';

interface MapSelectProps {
  mode: GameMode;
  save: SaveData;
  onChangeMode: (mode: GameMode) => void;
  onStartCampaignLevel: (continentId: string, levelNumber: number) => void;
  onStartEndless: (seed: number, isDaily: boolean, themeOverride?: MapTheme) => void;
  onBack: () => void;
  onOpenTrophyCave: () => void;
}

function formatShortLocalDate(): string {
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return months[d.getMonth()] + ' ' + d.getDate();
}

export function MapSelect({
  mode,
  save,
  onChangeMode,
  onStartCampaignLevel,
  onStartEndless,
  onBack,
  onOpenTrophyCave,
}: MapSelectProps) {
  const totalStars = getTotalStars(save);
  const [activeTab, setActiveTab] = useState<'campaign' | 'endless'>('campaign');
  const [expeditionType, setExpeditionType] = useState<'random' | 'daily'>('random');
  const [randomSeed, setRandomSeed] = useState<number>(() => createRandomSeed());
  const [themeOverride, setThemeOverride] = useState<MapTheme | undefined>(undefined);
  const [popping, setPopping] = useState(false);
  const previewRef = useRef<HTMLCanvasElement | null>(null);

  const todayKey = useMemo(() => getLocalDateKey(), []);
  const dailySeed = useMemo(() => getDailySeed(todayKey), [todayKey]);
  const shortDate = useMemo(() => formatShortLocalDate(), []);

  const isDaily = expeditionType === 'daily';
  const activeSeed = isDaily ? dailySeed : randomSeed;
  const activeThemeOverride = isDaily ? undefined : themeOverride;

  const previewMap = useMemo(
    () => generateProceduralMap(activeSeed, activeThemeOverride),
    [activeSeed, activeThemeOverride],
  );
  const biomeMeta = BIOME_META[previewMap.theme];

  const bestWave = isDaily
    ? save.dailyBestWave.date === todayKey
      ? save.dailyBestWave[mode]
      : 0
    : save.bestEndlessWave[mode];

  useEffect(() => {
    if (activeTab !== 'endless') return;
    const canvas = previewRef.current;
    if (!canvas) return;
    const w = 160;
    const h = 96;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawMiniMapPreview(ctx, previewMap, w, h);
  }, [previewMap, activeTab]);

  const triggerPreviewPop = () => {
    setPopping(false);
    window.setTimeout(() => setPopping(true), 0);
    window.setTimeout(() => setPopping(false), 200);
  };

  const handleShuffle = () => {
    setRandomSeed(createRandomSeed());
    triggerPreviewPop();
  };

  const handleCycleTheme = () => {
    if (isDaily) return;
    if (!themeOverride) {
      setThemeOverride(BIOME_ORDER[0]);
    } else {
      const idx = BIOME_ORDER.indexOf(themeOverride);
      setThemeOverride(idx + 1 < BIOME_ORDER.length ? BIOME_ORDER[idx + 1] : undefined);
    }
    triggerPreviewPop();
  };

  const handleLaunchEndless = () => {
    onStartEndless(activeSeed, isDaily, activeThemeOverride);
  };

  return (
    <div className="screen-overlay map-select-screen">
      <div className="map-top-bar">
        <button type="button" className="wood-btn pill-btn" onClick={onBack}>
          ◀ Back
        </button>

        <div className="mode-switch-pill" role="group" aria-label="Difficulty Mode">
          <button
            type="button"
            className={mode === 'sunny' ? 'mode-tab active sunny' : 'mode-tab'}
            onClick={() => onChangeMode('sunny')}
          >
            ☀ Sunny Valley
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
      <div className="campaign-sub-switcher" role="tablist" aria-label="Classic Defense Views">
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
          campaignMode="classic"
          difficultyMode={mode}
          save={save}
          onPlayLevel={onStartCampaignLevel}
        />
      ) : (
        <div className="map-select-scroll">
          <section className="expedition-card" aria-label="Endless Expedition">
            <div className={popping ? 'expedition-preview-wrap popping' : 'expedition-preview-wrap'}>
              <canvas
                ref={previewRef}
                width={160}
                height={96}
                className="expedition-preview-canvas"
                aria-label="Procedural Expedition Map Preview"
              />
              <span className="biome-badge">
                {biomeMeta.icon} {biomeMeta.name}
              </span>
            </div>

            <div className="expedition-body">
              <div className="expedition-header-row">
                <div>
                  <h2 className="expedition-title">∞ Endless Expedition</h2>
                  <p className="expedition-sub">
                    {isDaily
                      ? 'Today’s shared map (' + shortDate + ') — same trail for everyone!'
                      : 'Fresh procedural trail every tap • Boss every 5 waves!'}
                  </p>
                </div>
                <div className="expedition-best-pill tabular-num">
                  🏆 {isDaily ? 'Today' : 'Best'}: Wave {bestWave}
                </div>
              </div>

              <div className="expedition-controls">
                <div className="expedition-type-toggle" role="group" aria-label="Expedition Type">
                  <button
                    type="button"
                    className={!isDaily ? 'exp-tab active' : 'exp-tab'}
                    onClick={() => {
                      setExpeditionType('random');
                      triggerPreviewPop();
                    }}
                  >
                    🎲 Random
                  </button>
                  <button
                    type="button"
                    className={isDaily ? 'exp-tab active daily' : 'exp-tab'}
                    onClick={() => {
                      setExpeditionType('daily');
                      triggerPreviewPop();
                    }}
                  >
                    📅 Daily ({shortDate})
                  </button>
                </div>

                {!isDaily && (
                  <div className="expedition-shuffle-group">
                    <button
                      type="button"
                      className="wood-btn exp-small-btn"
                      onClick={handleShuffle}
                    >
                      🎲 New Map
                    </button>
                    <button
                      type="button"
                      className="wood-btn exp-small-btn"
                      onClick={handleCycleTheme}
                      title="Pick or randomize biome"
                    >
                      {themeOverride ? BIOME_META[themeOverride].icon : '🌈'}{' '}
                      {themeOverride ? BIOME_META[themeOverride].name.split(' ')[0] : 'Any Biome'}
                    </button>
                  </div>
                )}

                <button
                  type="button"
                  className="wood-btn exp-launch-btn"
                  onClick={handleLaunchEndless}
                >
                  ▶ Play Endless
                </button>
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
