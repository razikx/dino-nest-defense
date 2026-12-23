import { useEffect, useMemo, useRef, useState } from 'react';
import { MAPS, MAP_ORDER } from '../game/data/maps';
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
import type { CampaignMapId, GameMode, MapTheme, SaveData } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface MapSelectProps {
  mode: GameMode;
  save: SaveData;
  onChangeMode: (mode: GameMode) => void;
  onSelectMap: (mapId: CampaignMapId) => void;
  onStartEndless: (seed: number, isDaily: boolean, themeOverride?: MapTheme) => void;
  onBack: () => void;
  onOpenTrophyCave: () => void;
}

function formatShortLocalDate(): string {
  const d = new Date();
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

export function MapSelect({
  mode,
  save,
  onChangeMode,
  onSelectMap,
  onStartEndless,
  onBack,
  onOpenTrophyCave,
}: MapSelectProps) {
  const totalStars = getTotalStars(save);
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
  }, [previewMap]);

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
            🌋 Volcano Siege
          </button>
        </div>

        <div className="map-top-right">
          <div className="parchment-pill star-total-pill">★ {totalStars}/9</div>
          <button
            type="button"
            className="wood-btn icon-btn"
            onClick={onOpenTrophyCave}
            aria-label="Open Trophy Cave"
          >
            <PortraitCanvas kind="hat" id="golden_crown" size={34} />
          </button>
        </div>
      </div>

      <div className="island-stage">
        <svg className="island-trail-svg" viewBox="0 0 900 220" aria-hidden="true">
          <path
            d="M 150 120 Q 300 40 450 115 T 750 115"
            fill="none"
            stroke="#FEF3C7"
            strokeWidth="10"
            strokeDasharray="16 14"
            strokeLinecap="round"
          />
        </svg>

        <div className="landmark-grid">
          {MAP_ORDER.map((mapId, idx) => {
            const def = MAPS[mapId];
            const stars = save.stars[mapId] ?? 0;
            const sunnyDone = save.sunnyCleared.includes(mapId);

            return (
              <button
                key={mapId}
                type="button"
                className={`landmark-card theme-${def.theme}`}
                onClick={() => onSelectMap(mapId)}
              >
                <div className="landmark-num">{idx + 1}</div>
                <div className="landmark-icon">
                  {def.theme === 'jungle' ? '🌉' : def.theme === 'canyon' ? '🫧' : '🌋'}
                </div>
                <div className="landmark-name">{def.name}</div>
                <div className="landmark-sub">{def.subtitle}</div>

                <div className="landmark-stars" aria-label={`${stars} of 3 stars`}>
                  {[1, 2, 3].map((n) => (
                    <span key={n} className={n <= stars ? 'star filled' : 'star'}>
                      ★
                    </span>
                  ))}
                </div>
                {sunnyDone && <div className="sunny-clear-chip">☀ Sunny Clear</div>}
              </button>
            );
          })}
        </div>

        <div className="endless-expedition-card" aria-label="Endless Expedition">
          <button
            type="button"
            className={popping ? 'expedition-preview-btn pop' : 'expedition-preview-btn'}
            onClick={handleLaunchEndless}
            aria-label={`Start ${biomeMeta.name} Endless Expedition`}
          >
            <canvas
              ref={previewRef}
              className="expedition-preview-canvas"
              width={160}
              height={96}
              aria-hidden="true"
            />
            <span
              className="expedition-biome-badge"
              style={{ background: biomeMeta.chipFill, borderColor: biomeMeta.chipBorder }}
              title={biomeMeta.name}
            >
              {biomeMeta.icon}
            </span>
          </button>

          <div className="expedition-controls">
            <div className="expedition-title-row">
              <span className="expedition-heading">∞ Endless Expedition</span>
              <span className="expedition-biome-name">{biomeMeta.name}</span>
            </div>

            <div className="expedition-tools-row">
              <div className="expedition-seg" role="group" aria-label="Expedition Seed Mode">
                <button
                  type="button"
                  className={!isDaily ? 'seg-btn active' : 'seg-btn'}
                  onClick={() => setExpeditionType('random')}
                >
                  🎲 <span className="seg-label">Random</span>
                </button>
                <button
                  type="button"
                  className={isDaily ? 'seg-btn active' : 'seg-btn'}
                  onClick={() => setExpeditionType('daily')}
                >
                  📅 <span className="seg-label">Daily</span>
                </button>
              </div>

              {!isDaily ? (
                <>
                  <button
                    type="button"
                    className="shuffle-btn"
                    onClick={handleShuffle}
                    aria-label="Shuffle Random Map"
                    title="Shuffle Map"
                  >
                    🔀
                  </button>
                  <button
                    type="button"
                    className="theme-cycle-btn"
                    onClick={handleCycleTheme}
                    aria-label="Change Biome Theme"
                    title={themeOverride ? `Biome: ${biomeMeta.name}` : 'Biome: Auto'}
                  >
                    {themeOverride ? biomeMeta.icon : '🌍'}
                  </button>
                </>
              ) : (
                <span className="daily-date-chip">{shortDate}</span>
              )}

              <div className="best-wave-pill tabular-num" aria-label={`Best Endless Wave ${bestWave}`}>
                🏆 {bestWave > 0 ? `W${bestWave}` : '—'}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="expedition-go-btn"
            onClick={handleLaunchEndless}
          >
            ▶ GO!
          </button>
        </div>
      </div>
    </div>
  );
}
