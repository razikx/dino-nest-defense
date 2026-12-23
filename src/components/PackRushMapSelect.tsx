import { PACK_RUSH_VALLEYS, PACK_RUSH_VALLEY_ORDER } from '../game/packRush/maps';
import { getPackRushTotalStars } from '../game/storage';
import type { GameMode, SaveData, ValleyId } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface PackRushMapSelectProps {
  mode: GameMode;
  save: SaveData;
  onChangeMode: (mode: GameMode) => void;
  onSelectValley: (valleyId: ValleyId) => void;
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

export function PackRushMapSelect({
  mode,
  save,
  onChangeMode,
  onSelectValley,
  onBack,
  onOpenTrophyCave,
}: PackRushMapSelectProps) {
  const totalStars = getPackRushTotalStars(save);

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

              <div className="valley-card-title">{valley.name}</div>
              <div className="valley-card-sub">{valley.subtitle}</div>
              <div className="valley-card-details">{meta.details}</div>

              <div className="valley-card-footer">
                <div className="valley-stars" aria-label={`${stars} of 3 stars`}>
                  {[1, 2, 3].map((s) => (
                    <span key={s} className={s <= stars ? 'star-slot filled' : 'star-slot'}>
                      ★
                    </span>
                  ))}
                </div>
                {sunnyCleared && <span className="stampede-clear-chip">☀ Stampede Clear</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
