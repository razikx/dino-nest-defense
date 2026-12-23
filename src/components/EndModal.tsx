import { HATS } from '../game/data/hats';
import { MAP_ORDER } from '../game/data/maps';
import type { HudSnapshot, MapId } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface EndModalProps {
  hud: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextMap: (mapId: MapId) => void;
  onMapSelect: () => void;
  onOpenTrophyCave: () => void;
}

export function EndModal({
  hud,
  onResume,
  onRestart,
  onNextMap,
  onMapSelect,
  onOpenTrophyCave,
}: EndModalProps) {
  if (hud.phase === 'PAUSED') {
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Game Paused">
        <div className="end-modal">
          <h2>Paused</h2>
          <div className="modal-actions-col">
            <button type="button" className="big-cta green" onClick={onResume}>
              ▶ Resume
            </button>
            <button type="button" className="big-cta blue" onClick={onRestart}>
              ↻ Restart Map
            </button>
            <button type="button" className="big-cta gold" onClick={onOpenTrophyCave}>
              🏆 Trophy Cave
            </button>
            <button type="button" className="big-cta amber" onClick={onMapSelect}>
              🗺 Map Select
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'DEFEAT') {
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Try Again">
        <div className="end-modal">
          <div className="modal-art">
            <PortraitCanvas kind="critter" id="tar_blob" size={76} />
          </div>
          <h2>The Critters Grabbed the Eggs!</h2>
          <p className="modal-sub">Try placing Dilopho Goo or Ptero Sniper near the turns.</p>
          <div className="modal-actions-row">
            <button type="button" className="big-cta green" onClick={onRestart}>
              ↻ Try Again
            </button>
            <button type="button" className="big-cta amber" onClick={onMapSelect}>
              🗺 Maps
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'VICTORY') {
    const idx = MAP_ORDER.indexOf(hud.mapId);
    const nextMap = idx >= 0 && idx < MAP_ORDER.length - 1 ? MAP_ORDER[idx + 1] : null;

    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Victory">
        <div className="end-modal victory-modal">
          <div className="victory-award">
            {hud.mode === 'volcano' ? (
              <div className="victory-stars" aria-label={`${hud.starsEarned} of 3 stars`}>
                {[1, 2, 3].map((n) => (
                  <span
                    key={n}
                    className={n <= hud.starsEarned ? 'big-star earned' : 'big-star'}
                  >
                    ★
                  </span>
                ))}
              </div>
            ) : (
              <div className="sun-medal">☀ Sunny Champion!</div>
            )}
          </div>

          <h2>Nest Saved!</h2>

          {hud.newlyUnlockedHats.length > 0 && (
            <div className="new-hat-banner">
              <PortraitCanvas kind="hat" id={hud.newlyUnlockedHats[0]} size={46} />
              <div>
                <div className="new-hat-kicker">NEW HAT UNLOCKED!</div>
                <div className="new-hat-title">
                  {hud.newlyUnlockedHats.map((h) => HATS[h].name).join(', ')}
                </div>
              </div>
            </div>
          )}

          <div className="stat-row">
            <div className="stat-chip">
              <span>👾</span>
              <strong className="tabular-num">{hud.stats.crittersPopped}</strong>
            </div>
            <div className="stat-chip">
              <span>🥚</span>
              <strong className="tabular-num">{hud.stats.eggsSaved}</strong>
            </div>
            <div className="stat-chip">
              <span>🔶</span>
              <strong className="tabular-num">{hud.stats.amberCollected}</strong>
            </div>
          </div>

          <div className="modal-actions-row">
            {nextMap && (
              <button
                type="button"
                className="big-cta green"
                onClick={() => onNextMap(nextMap)}
              >
                Next Map ▶
              </button>
            )}
            <button type="button" className="big-cta blue" onClick={onRestart}>
              ↻ Replay
            </button>
            <button type="button" className="big-cta amber" onClick={onMapSelect}>
              🗺 Maps
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
