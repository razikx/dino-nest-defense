import { BOSS_BOOST_META, BOSS_BOOST_ORDER } from '../game/packRush/boosts';
import { PACK_RUSH_VALLEY_ORDER } from '../game/packRush/maps';
import type { PackRushHudSnapshot } from '../game/packRush/types';
import type { ValleyId } from '../game/types';

interface PackRushEndModalProps {
  hud: PackRushHudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onNextValley: (valleyId: ValleyId) => void;
  onContinueEndless: () => void;
  onNewEndlessValley: () => void;
  onValleySelect: () => void;
}

export function PackRushEndModal({
  hud,
  onResume,
  onRestart,
  onNextValley,
  onContinueEndless,
  onNewEndlessValley,
  onValleySelect,
}: PackRushEndModalProps) {
  const currentIdx =
    hud.valleyId === 'endless_valley'
      ? -1
      : PACK_RUSH_VALLEY_ORDER.indexOf(hud.valleyId);
  const nextValleyId =
    currentIdx >= 0 && currentIdx < PACK_RUSH_VALLEY_ORDER.length - 1
      ? PACK_RUSH_VALLEY_ORDER[currentIdx + 1]
      : null;

  if (hud.gamePhase === 'PAUSED') {
    const waveSubtitle = hud.isEndless
      ? `${hud.valleyName} • Wave ${hud.waveIndex} ∞`
      : `${hud.valleyName} • Wave ${hud.waveIndex}/${hud.totalWaves}`;
    return (
      <div className="modal-backdrop">
        <div className="end-modal">
          <h2>⏸ PAUSED</h2>
          <p className="end-subtitle">{waveSubtitle}</p>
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

  // Upbeat Endless / Daily / Keep Going summary card on Defeat
  if (hud.isEndless) {
    const activeBoosts = BOSS_BOOST_ORDER.filter((id) => (hud.boostStacks[id] ?? 0) > 0);
    return (
      <div className="modal-backdrop">
        <div className="end-modal pr-endless-summary-modal">
          <h2>🏆 EXPEDITION COMPLETE!</h2>
          <div className="pr-endless-wave-badge tabular-num">Wave {hud.waveIndex} ∞</div>

          <div className="pr-endless-record-row">
            <span className="pr-endless-record-pill tabular-num">
              🏆 {hud.isDailyValley ? 'Today' : 'Best'}: Wave {hud.bestEndlessWave}
            </span>
            {hud.beatBestWave && <span className="new-record-ribbon">NEW RECORD!</span>}
          </div>

          {activeBoosts.length > 0 && (
            <div className="pr-endless-boosts-row" aria-label="Collected Dino Boosts">
              {activeBoosts.map((boostId) => {
                const meta = BOSS_BOOST_META[boostId];
                return (
                  <span key={boostId} className="pr-endless-boost-chip tabular-num">
                    {meta.icon}×{hud.boostStacks[boostId]}
                  </span>
                );
              })}
            </div>
          )}

          <div className="end-stats-row">
            <div className="stat-chip">👾 {hud.stats.crittersPopped} Popped</div>
            <div className="stat-chip">🔶 {hud.stats.coinsCollected} Coins</div>
          </div>

          <div className="end-actions">
            <button type="button" className="wood-btn primary-green-btn" onClick={onRestart}>
              ↻ Same Valley
            </button>
            {!hud.isDailyValley && (
              <button type="button" className="wood-btn sky-action-btn" onClick={onNewEndlessValley}>
                🎲 New Valley
              </button>
            )}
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
          {isVictory && (
            <button
              type="button"
              className="wood-btn keep-going-btn"
              onClick={onContinueEndless}
            >
              ∞ Keep Going!
            </button>
          )}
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
