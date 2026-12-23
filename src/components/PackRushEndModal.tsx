import { PACK_RUSH_VALLEY_ORDER } from '../game/packRush/maps';
import type { PackRushHudSnapshot } from '../game/packRush/types';
import type { ValleyId } from '../game/types';

interface PackRushEndModalProps {
  hud: PackRushHudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextValley: (valleyId: ValleyId) => void;
  onValleySelect: () => void;
}

export function PackRushEndModal({
  hud,
  onResume,
  onRestart,
  onNextValley,
  onValleySelect,
}: PackRushEndModalProps) {
  const currentIdx = PACK_RUSH_VALLEY_ORDER.indexOf(hud.valleyId);
  const nextValleyId =
    currentIdx >= 0 && currentIdx < PACK_RUSH_VALLEY_ORDER.length - 1
      ? PACK_RUSH_VALLEY_ORDER[currentIdx + 1]
      : null;

  if (hud.gamePhase === 'PAUSED') {
    return (
      <div className="modal-backdrop">
        <div className="end-modal">
          <h2>⏸ PAUSED</h2>
          <p className="end-subtitle">
            {hud.valleyName} • Wave {hud.waveIndex}/{hud.totalWaves}
          </p>
          <div className="end-actions">
            <button type="button" className="wood-btn primary-green-btn" onClick={onResume}>
              ▶ Resume
            </button>
            <button type="button" className="wood-btn" onClick={onRestart}>
              ↻ Restart
            </button>
            <button type="button" className="wood-btn" onClick={onValleySelect}>
              🗺 Valleys
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isVictory = hud.gamePhase === 'VICTORY';

  return (
    <div className="modal-backdrop">
      <div className="end-modal">
        <h2>{isVictory ? '🏆 VALLEY DEFENDED!' : '🌋 NEST CRACKED!'}</h2>
        <p className="end-subtitle">
          {isVictory
            ? hud.mode === 'sunny'
              ? '☀ Stampede Champion!'
              : `${hud.valleyName} Cleared!`
            : 'Your pack is ready for another rush!'}
        </p>

        {isVictory && hud.mode === 'volcano' && (
          <div className="end-stars-row" aria-label={`${hud.starsEarned} of 3 stars`}>
            {[1, 2, 3].map((s) => (
              <span key={s} className={s <= hud.starsEarned ? 'end-star filled' : 'end-star'}>
                ★
              </span>
            ))}
          </div>
        )}

        <div className="end-stats-row">
          <div className="stat-chip">👾 {hud.stats.crittersPopped} Popped</div>
          <div className="stat-chip">🥚 {hud.stats.nestHpPercent}% Nest</div>
          <div className="stat-chip">🔶 {hud.stats.coinsCollected} Coins</div>
        </div>

        <div className="end-actions">
          {isVictory && nextValleyId && (
            <button
              type="button"
              className="wood-btn primary-green-btn"
              onClick={() => onNextValley(nextValleyId)}
            >
              Next Valley ▶
            </button>
          )}
          <button
            type="button"
            className={isVictory && nextValleyId ? 'wood-btn' : 'wood-btn primary-green-btn'}
            onClick={onRestart}
          >
            ↻ Replay
          </button>
          <button type="button" className="wood-btn" onClick={onValleySelect}>
            🗺 Valleys
          </button>
        </div>
      </div>
    </div>
  );
}
