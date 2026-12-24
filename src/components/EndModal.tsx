import { HATS } from '../game/data/hats';
import { MAP_ORDER } from '../game/data/maps';
import type { CampaignMapId, HatId, HudSnapshot } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface EndModalProps {
  hud: HudSnapshot;
  equippedHat: HatId | null;
  onResume: () => void;
  onRestart: () => void;
  onNextMap: (mapId: CampaignMapId) => void;
  onNextCampaignLevel: (continentId: string, levelNumber: number) => void;
  onEquipHat: (hatId: HatId) => void;
  onContinueEndless: () => void;
  onNewEndlessMap: () => void;
  onMapSelect: () => void;
  onOpenTrophyCave: () => void;
}

export function EndModal({
  hud,
  equippedHat,
  onResume,
  onRestart,
  onNextMap,
  onNextCampaignLevel,
  onEquipHat,
  onContinueEndless,
  onNewEndlessMap,
  onMapSelect,
  onOpenTrophyCave,
}: EndModalProps) {
  if (hud.phase === 'PAUSED') {
    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Game Paused">
        <div className="end-modal">
          <h2>Paused</h2>
          {hud.campaignLevel && !hud.isEndless && (
            <p className="modal-sub">
              Lv. {hud.campaignLevel.levelNumber} — {hud.campaignLevel.name}
            </p>
          )}
          <div className="modal-actions-col">
            <button type="button" className="big-cta green" onClick={onResume}>
              ▶ Resume
            </button>
            <button type="button" className="big-cta blue" onClick={onRestart}>
              ↻ Restart
            </button>
            <button type="button" className="big-cta gold" onClick={onOpenTrophyCave}>
              🏆 Trophy Cave
            </button>
            <button type="button" className="big-cta amber" onClick={onMapSelect}>
              🗺️ Campaign
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'DEFEAT') {
    if (hud.isEndless) {
      const waveReached = hud.waveIndex + 1;
      return (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Expedition Complete">
          <div className="end-modal endless-complete-modal">
            <div className="modal-art">
              <PortraitCanvas kind="dino" id="raptor" level={3} hat="golden_crown" size={82} />
            </div>

            <h2>Expedition Complete!</h2>

            <div className="endless-summary-badge tabular-num">
              Wave {waveReached} <span className="infinity-sym">∞</span>
            </div>

            <div className="endless-best-wrap">
              <div className="endless-best-pill tabular-num">
                🏆 Best: Wave {Math.max(hud.bestEndlessWave, hud.waveIndex)}
              </div>
              {hud.beatBestWave && <span className="new-record-ribbon">NEW RECORD!</span>}
            </div>

            <div className="stat-row">
              <div className="stat-chip">
                <span>👾</span>
                <strong className="tabular-num">{hud.stats.crittersPopped}</strong>
              </div>
              <div className="stat-chip">
                <span>🔶</span>
                <strong className="tabular-num">{hud.stats.amberCollected}</strong>
              </div>
            </div>

            <div className="modal-actions-row">
              <button type="button" className="big-cta green" onClick={onRestart}>
                ↻ Same Map
              </button>
              {!hud.isDailyExpedition && (
                <button type="button" className="big-cta purple" onClick={onNewEndlessMap}>
                  🎲 New Map
                </button>
              )}
              <button type="button" className="big-cta amber" onClick={onMapSelect}>
                🗺️ Campaign
              </button>
            </div>
          </div>
        </div>
      );
    }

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
              🗺️ Campaign
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (hud.phase === 'VICTORY') {
    const campaignLv = hud.campaignLevel;
    const hasNextCampaign = Boolean(campaignLv && campaignLv.levelNumber < 100);
    const isFinale = Boolean(campaignLv && campaignLv.levelNumber === 100);
    const idx = hud.mapId === 'endless' ? -1 : MAP_ORDER.indexOf(hud.mapId);
    const nextLegacyMap = !campaignLv && idx >= 0 && idx < MAP_ORDER.length - 1 ? MAP_ORDER[idx + 1] : null;
    const unlockedHatId = hud.newlyUnlockedHats[0] ?? null;

    return (
      <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Victory">
        <div className="end-modal victory-modal">
          {isFinale && (
            <div className="finale-conquered-banner">🌍 PANGAEA PRIME CONQUERED!</div>
          )}

          <div className="victory-award">
            {hud.mode === 'volcano' ? (
              <div className="victory-stars" aria-label={hud.starsEarned + ' of 3 stars'}>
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

          <h2>{campaignLv ? 'Level ' + campaignLv.levelNumber + ' Cleared!' : 'Nest Saved!'}</h2>

          {unlockedHatId && (
            <div className="new-hat-banner milestone-hat-banner">
              <PortraitCanvas kind="hat" id={unlockedHatId} size={52} />
              <div className="milestone-hat-copy">
                <div className="new-hat-kicker">🎩 MILESTONE HAT UNLOCKED!</div>
                <div className="new-hat-title">
                  {hud.newlyUnlockedHats.map((h) => HATS[h].name).join(', ')}
                </div>
              </div>
              <button
                type="button"
                className={
                  equippedHat === unlockedHatId
                    ? 'wood-btn hat-equip-btn equipped'
                    : 'wood-btn hat-equip-btn'
                }
                onClick={() => onEquipHat(unlockedHatId)}
              >
                {equippedHat === unlockedHatId ? '✓ Equipped' : 'Equip'}
              </button>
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
            {hasNextCampaign && campaignLv && (
              <button
                type="button"
                className="big-cta green"
                onClick={() =>
                  onNextCampaignLevel(campaignLv.continentId, campaignLv.levelNumber + 1)
                }
              >
                Next Level (Lv. {campaignLv.levelNumber + 1}) →
              </button>
            )}
            {nextLegacyMap && (
              <button
                type="button"
                className="big-cta green"
                onClick={() => onNextMap(nextLegacyMap)}
              >
                Next Map ▶
              </button>
            )}
            <button type="button" className="big-cta purple" onClick={onContinueEndless}>
              ∞ Keep Going!
            </button>
          </div>

          <div className="modal-actions-row">
            <button type="button" className="big-cta blue" onClick={onRestart}>
              ↻ Replay
            </button>
            <button type="button" className="big-cta amber" onClick={onMapSelect}>
              🗺️ Campaign
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
