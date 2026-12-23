import type { PackRushHudSnapshot } from '../game/packRush/types';

interface PackRushHUDProps {
  hud: PackRushHudSnapshot;
  onToggleSpeed: () => void;
  onOpenGuide: () => void;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onBattleHorn: () => void;
  onDinoDash: () => void;
  onRallyWhistle: () => void;
}

export function PackRushHUD({
  hud,
  onToggleSpeed,
  onOpenGuide,
  onToggleMute,
  onTogglePause,
  onBattleHorn,
  onDinoDash,
  onRallyWhistle,
}: PackRushHUDProps) {
  const nestRatio = hud.nestMaxHp > 0 ? Math.max(0, Math.min(1, hud.nestHp / hud.nestMaxHp)) : 0;
  const nestBarColor = nestRatio > 0.5 ? '#22C55E' : nestRatio > 0.25 ? '#FACC15' : '#EF4444';
  const heroRatio = hud.heroMaxHp > 0 ? Math.max(0, Math.min(1, hud.heroHp / hud.heroMaxHp)) : 0;

  const dashReady = hud.dashCooldown <= 0.05 && hud.heroRespawnTimer <= 0;
  const dashPct = Math.min(1, Math.max(0, hud.dashCooldown / Math.max(0.1, hud.dashMaxCooldown)));
  const rallyReady = hud.rallyCooldown <= 0.05 && hud.heroRespawnTimer <= 0;
  const rallyPct = Math.min(1, Math.max(0, hud.rallyCooldown / Math.max(0.1, hud.rallyMaxCooldown)));

  const showBattleHorn = hud.gamePhase === 'PLAYING' && hud.siegePhase !== 'SIEGE';

  return (
    <div className="pr-hud-layer" aria-live="polite">
      {/* Top Bar */}
      <div className="pr-hud-top">
        {/* Top-Left: Amber Coins + Hero HP */}
        <div className="pr-hud-left">
          <div className={hud.amberBounce > 0.1 ? 'hud-pill amber-pill bounce' : 'hud-pill amber-pill'}>
            <span className="pill-icon" aria-hidden="true">
              🔶
            </span>
            <span className="tabular-num">{hud.amber}</span>
          </div>

          {hud.mode === 'volcano' ? (
            <div className="pr-hero-hp-pill" aria-label={`Hero HP ${hud.heroHp}`}>
              <span aria-hidden="true">❤</span>
              {hud.heroRespawnTimer > 0 ? (
                <span className="tabular-num pr-respawn-txt">
                  {Math.ceil(hud.heroRespawnTimer)}s
                </span>
              ) : (
                <div className="pr-mini-bar">
                  <div className="pr-mini-bar-fill" style={{ width: `${heroRatio * 100}%` }} />
                </div>
              )}
            </div>
          ) : (
            <div className="pr-sunny-chip" title="Sunny Stampede Kid Mode">
              ☀ Lv.{hud.nestLevel}
            </div>
          )}
        </div>

        {/* Top-Center: Phase/Wave Pill + Golden Egg Nest HP + Boss HP */}
        <div className="pr-hud-center">
          <div
            className={
              hud.siegePhase === 'SIEGE' ? 'pr-wave-pill pr-wave-siege' : 'pr-wave-pill pr-wave-prep'
            }
          >
            {hud.siegePhase === 'SIEGE'
              ? `🌋 Siege • Wave ${hud.waveIndex}/${hud.totalWaves}`
              : hud.siegePhase === 'PAYDAY'
                ? `✨ Payday! • Wave ${hud.waveIndex}/${hud.totalWaves}`
                : `☀ Prep • Wave ${hud.waveIndex}/${hud.totalWaves}`}
          </div>

          <div
            className={hud.nestHitFlash > 0 ? 'pr-nest-bar-wrap nest-hit' : 'pr-nest-bar-wrap'}
            aria-label={`Golden Egg Nest ${hud.nestHp} of ${hud.nestMaxHp}`}
          >
            <span className="pr-nest-icon" aria-hidden="true">
              🥚
            </span>
            <div className="pr-nest-track">
              <div
                className="pr-nest-fill"
                style={{ width: `${nestRatio * 100}%`, background: nestBarColor }}
              />
            </div>
            <span className="pr-nest-num tabular-num">{hud.nestHp}</span>
          </div>

          {hud.bossBar && (
            <div className="pr-boss-bar-wrap" aria-label="Magma Golem Boss HP">
              <span className="pr-boss-label">
                🌋 {hud.bossBar.count > 1 ? 'TWIN MAGMA GOLEMS' : 'MAGMA GOLEM'}
              </span>
              <div className="pr-boss-track">
                <div
                  className="pr-boss-fill"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.bossBar.hp / Math.max(1, hud.bossBar.maxHp)) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Speed, Mute, Pause */}
        <div className="pr-hud-right">
          <button
            type="button"
            className={hud.speed === 2 ? 'wood-btn hud-icon-btn speed-active' : 'wood-btn hud-icon-btn'}
            onClick={onToggleSpeed}
            aria-label={`Game Speed ${hud.speed}x`}
          >
            {hud.speed}x
          </button>
          <button
            type="button"
            className="wood-btn hud-icon-btn guide-q-btn"
            onClick={onOpenGuide}
            aria-label="Open Dino Guide"
          >
            ?
          </button>
          <button
            type="button"
            className="wood-btn hud-icon-btn"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Unmute' : 'Mute'}
          >
            {hud.muted ? '🔇' : '🔊'}
          </button>
          <button
            type="button"
            className="wood-btn hud-icon-btn"
            onClick={onTogglePause}
            aria-label="Pause"
          >
            ⏸
          </button>
        </div>
      </div>

      {/* Sunny Stampede Mama T-Rex Rescue Banner */}
      {hud.rescueBannerTimer > 0 && (
        <div className="pr-rescue-toast">🦖 Mama T-Rex Saved the Nest!</div>
      )}

      {/* Bottom-Right Tactile Action Cluster */}
      <div className="pr-action-cluster">
        {showBattleHorn && (
          <button
            type="button"
            className="pr-action-btn pr-horn-btn"
            onClick={onBattleHorn}
            aria-label="Sound Battle Horn to Start Wave"
          >
            <span className="pr-action-emoji" aria-hidden="true">
              📯
            </span>
            <span className="pr-action-label">GO!</span>
          </button>
        )}

        <div className="pr-action-row">
          <button
            type="button"
            className={rallyReady ? 'pr-action-btn pr-rally-btn ready' : 'pr-action-btn pr-rally-btn cooling'}
            onClick={onRallyWhistle}
            disabled={!rallyReady}
            aria-label="Rally Whistle"
          >
            <span className="pr-action-emoji" aria-hidden="true">
              📣
            </span>
            <span className="pr-action-label">RALLY</span>
            {!rallyReady && hud.rallyCooldown > 0.05 && (
              <span className="pr-cd-overlay" style={{ height: `${rallyPct * 100}%` }}>
                <span className="tabular-num">{Math.ceil(hud.rallyCooldown)}</span>
              </span>
            )}
          </button>

          <button
            type="button"
            className={dashReady ? 'pr-action-btn pr-dash-btn ready' : 'pr-action-btn pr-dash-btn cooling'}
            onClick={onDinoDash}
            disabled={!dashReady}
            aria-label="Dino Dash"
          >
            <span className="pr-action-emoji" aria-hidden="true">
              💨
            </span>
            <span className="pr-action-label">DASH</span>
            {!dashReady && hud.dashCooldown > 0.05 && (
              <span className="pr-cd-overlay" style={{ height: `${dashPct * 100}%` }}>
                <span className="tabular-num">{Math.ceil(hud.dashCooldown)}</span>
              </span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
