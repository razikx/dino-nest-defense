import { STAGE_TWIST_META } from '../game/campaign/continents';
import type { HudSnapshot } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface GameHUDProps {
  hud: HudSnapshot;
  onToggleSpeed: () => void;
  onOpenGuide: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onCallWaveEarly: () => void;
  onMegaRoar: () => void;
  onBerryShower: () => void;
}

const ROAR_MAX = 45;
const SHOWER_MAX = 60;

export function GameHUD({
  hud,
  onToggleSpeed,
  onOpenGuide,
  onToggleMute,
  onTogglePause,
  onCallWaveEarly,
  onMegaRoar,
  onBerryShower,
}: GameHUDProps) {
  const waveNumber = hud.isEndless ? hud.waveIndex + 1 : Math.min(hud.totalWaves, hud.waveIndex + 1);
  const roarReady = hud.roarCooldown <= 0;
  const showerReady = hud.showerCooldown <= 0;
  const roarRatio = Math.min(1, hud.roarCooldown / ROAR_MAX);
  const showerRatio = Math.min(1, hud.showerCooldown / SHOWER_MAX);

  // Clamp wave banner bubble cleanly inside safe viewport bounds
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const bannerX = Math.max(92, Math.min(vw - 92, hud.waveBanner.screenX));
  const bannerY = Math.max(108, Math.min(vh - 96, hud.waveBanner.screenY));

  const bossPct = hud.bossBar
    ? Math.max(0, Math.min(100, (hud.bossBar.hp / hud.bossBar.maxHp) * 100))
    : 0;

  const isNextBossWave = hud.isEndless && hud.waveBanner.waveNumber % 5 === 0;
  const bannerClasses = [
    'wave-banner-btn',
    hud.waveBanner.hasAir ? 'has-air' : '',
    isNextBossWave ? 'is-boss' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div className="hud-layer" aria-live="polite">
      {/* Top Bar */}
      <div className="hud-top">
        <div className="hud-cluster hud-top-left">
          <div className={hud.eggLossPulse ? 'parchment-pill egg-pill pulse-loss' : 'parchment-pill egg-pill'}>
            <PortraitCanvas kind="egg" mood={hud.eggLossPulse ? 'nervous' : 'calm'} size={28} />
            <span className="tabular-num">{hud.eggs}</span>
          </div>

          <div className={hud.amberBounce ? 'parchment-pill amber-pill bounce' : 'parchment-pill amber-pill'}>
            <PortraitCanvas kind="gem" size={26} />
            <span className="tabular-num">{hud.amber}</span>
          </div>
        </div>

        <div className="hud-center-stack">
          {hud.campaignLevel && !hud.isEndless && (
            <div
              className={
                hud.campaignLevel.levelNumber === 100
                  ? 'campaign-hud-pill finale'
                  : 'campaign-hud-pill'
              }
              style={{
                borderColor:
                  hud.campaignLevel.twist !== 'none'
                    ? STAGE_TWIST_META[hud.campaignLevel.twist].accentColor
                    : '#D97706',
              }}
            >
              <span className="tabular-num">Lv. {hud.campaignLevel.levelNumber}</span>
              {hud.campaignLevel.levelNumber === 100 ? (
                <span>• 👑 Finale</span>
              ) : hud.campaignLevel.twist !== 'none' ? (
                <span>
                  • {STAGE_TWIST_META[hud.campaignLevel.twist].icon}{' '}
                  {STAGE_TWIST_META[hud.campaignLevel.twist].shortLabel}
                </span>
              ) : null}
            </div>
          )}
          <div className="hud-wave-row">
            <div className={hud.isEndless ? 'wave-pill endless' : 'wave-pill'}>
              <span className="tabular-num">
                {hud.isEndless ? (
                  <>
                    Wave {waveNumber} <span className="infinity-sym">∞</span>
                  </>
                ) : (
                  <>
                    Wave {waveNumber} / {hud.totalWaves}
                  </>
                )}
              </span>
              <div className="wave-mini-icons">
                {hud.nextWavePreview.slice(0, 3).map((eid) => (
                  <PortraitCanvas key={eid} kind="critter" id={eid} size={22} />
                ))}
              </div>
            </div>

            {hud.isEndless && hud.beatBestWave && (
              <div className="record-badge" key={waveNumber}>
                🏆 <span className="record-full">NEW BEST!</span>
                <span className="record-short">BEST</span>
              </div>
            )}
          </div>

          {hud.bossBar && (
            <div className="boss-bar-wrap" aria-label="Magma Golem Health">
              <PortraitCanvas kind="critter" id="magma_golem" size={30} />
              <div className="boss-bar-track">
                <div className="boss-bar-fill" style={{ width: `${bossPct}%` }} />
                <span className="boss-tick" style={{ left: '25%' }} />
                <span className="boss-tick" style={{ left: '50%' }} />
                <span className="boss-tick" style={{ left: '75%' }} />
              </div>
              <span className="boss-hp-num tabular-num">{hud.bossBar.hp}</span>
            </div>
          )}
        </div>

        <div className="hud-cluster hud-top-right">
          <button
            type="button"
            className={hud.speed === 2 ? 'wood-btn icon-btn speed-2x' : 'wood-btn icon-btn'}
            onClick={onToggleSpeed}
            aria-label={`Game speed ${hud.speed}x`}
          >
            <span className="speed-label tabular-num">{hud.speed}x</span>
          </button>

          <button
            type="button"
            className="wood-btn icon-btn guide-q-btn"
            onClick={onOpenGuide}
            aria-label="Open Dino Guide"
          >
            <span className="btn-emoji">?</span>
          </button>

          <button
            type="button"
            className="wood-btn icon-btn"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Unmute Sound' : 'Mute Sound'}
          >
            <span className="btn-emoji">{hud.muted ? '🔇' : '🔊'}</span>
          </button>

          <button
            type="button"
            className="wood-btn icon-btn"
            onClick={onTogglePause}
            aria-label="Pause Game"
          >
            <span className="btn-emoji">⏸</span>
          </button>
        </div>
      </div>

      {/* Sunny Valley Friendly Rescue Banner */}
      {hud.rescueBannerTimer > 0 && (
        <div className="rescue-toast">🦖 Mama T-Rex Helped! +3 Golden Eggs!</div>
      )}

      {/* Floating Wave Banner Bubble */}
      {hud.waveBanner.visible && (
        <button
          type="button"
          className={bannerClasses}
          style={{ left: bannerX, top: bannerY }}
          onClick={onCallWaveEarly}
          aria-label="Start wave early for +15 Amber"
        >
          {hud.waveBanner.hasAir && (
            <span className="air-wing-badge" title="Flying Ash Bats incoming!">
              🪽
            </span>
          )}
          <div className="wave-banner-icons">
            {hud.waveBanner.preview.slice(0, 3).map((eid) => (
              <PortraitCanvas key={eid} kind="critter" id={eid} size={24} />
            ))}
          </div>
          <div className="wave-banner-cta">
            <span className="early-bonus-chip">+15 🔶</span>
            <span className="countdown-chip tabular-num">{hud.waveBanner.countdown}s</span>
          </div>
        </button>
      )}

      {/* Bottom-Right Active Dino Powers */}
      <div className="hud-powers">
        <button
          type="button"
          className={roarReady ? 'power-btn roar-btn ready' : 'power-btn roar-btn'}
          disabled={!roarReady}
          onClick={onMegaRoar}
          aria-label="T-Rex Mega Roar"
        >
          <span className="power-emoji">🦖</span>
          <span className="power-name">Roar</span>
          {!roarReady && (
            <>
              <svg className="cooldown-ring" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="rgba(15,23,42,0.72)"
                  strokeWidth="6"
                  strokeDasharray={`${roarRatio * 176} 176`}
                  transform="rotate(-90 32 32)"
                />
              </svg>
              <span className="power-cd tabular-num">{Math.ceil(hud.roarCooldown)}</span>
            </>
          )}
        </button>

        <button
          type="button"
          className={showerReady ? 'power-btn shower-btn ready' : 'power-btn shower-btn'}
          disabled={!showerReady}
          onClick={onBerryShower}
          aria-label="Ptero Berry Shower"
        >
          <span className="power-emoji">🦅</span>
          <span className="power-name">Amber</span>
          {!showerReady && (
            <>
              <svg className="cooldown-ring" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r="28"
                  fill="none"
                  stroke="rgba(15,23,42,0.72)"
                  strokeWidth="6"
                  strokeDasharray={`${showerRatio * 176} 176`}
                  transform="rotate(-90 32 32)"
                />
              </svg>
              <span className="power-cd tabular-num">{Math.ceil(hud.showerCooldown)}</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}
