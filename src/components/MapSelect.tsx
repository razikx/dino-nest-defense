import { MAPS, MAP_ORDER } from '../game/data/maps';
import { getTotalStars } from '../game/storage';
import type { GameMode, MapId, SaveData } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface MapSelectProps {
  mode: GameMode;
  save: SaveData;
  onChangeMode: (mode: GameMode) => void;
  onSelectMap: (mapId: MapId) => void;
  onBack: () => void;
  onOpenTrophyCave: () => void;
}

export function MapSelect({
  mode,
  save,
  onChangeMode,
  onSelectMap,
  onBack,
  onOpenTrophyCave,
}: MapSelectProps) {
  const totalStars = getTotalStars(save);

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
      </div>
    </div>
  );
}
