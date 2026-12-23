import { TOWER_ORDER, TOWERS } from '../game/data/towers';
import type { HatId, SelectedPadInfo, TowerId } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface BuildWheelProps {
  selectedPad: SelectedPadInfo;
  amber: number;
  highlightAntiAir: boolean;
  equippedHat: HatId | null;
  onBuild: (padId: string, towerId: TowerId) => void;
  onUpgrade: (padId: string) => void;
  onSell: (padId: string) => void;
  onDismiss: () => void;
}

const TOWER_QUICK_LABELS: Record<TowerId, { short: string; cue: string }> = {
  raptor: { short: 'Raptor', cue: 'Fast/Air' },
  dilopho: { short: 'Dilopho', cue: 'Slows' },
  ankylo: { short: 'Ankylo', cue: 'Splash' },
  ptero: { short: 'Ptero', cue: 'Anti-Air' },
  stego: { short: 'Stego', cue: 'Armor Boom' },
  brachio: { short: 'Brachio', cue: '+Amber' },
};

export function BuildWheel({
  selectedPad,
  amber,
  highlightAntiAir,
  equippedHat,
  onBuild,
  onUpgrade,
  onSell,
  onDismiss,
}: BuildWheelProps) {
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
  const isCompact = Math.min(vw, vh) < 600;

  const isUpgradeWheel = selectedPad.tower !== null;
  const wheelRadius = isUpgradeWheel ? (isCompact ? 62 : 74) : isCompact ? 80 : 98;
  const btnSize = isCompact ? 48 : 58;
  const btnRadius = btnSize / 2;

  // Clamp wheel center strictly inside safe viewport area (+14px buffer for role pills).
  const margin = wheelRadius + btnRadius + 30;
  const minX = margin;
  const maxX = Math.max(minX, vw - margin);

  // Upgrade wheel: identity pill sits above the Upgrade button; keep its top edge below the top HUD bar.
  const pillOffsetY = wheelRadius + 66;
  const hudSafeTop = 76;
  const buildMinY = Math.max(72 + btnRadius + 24, margin);
  const upgradeMinY = Math.max(buildMinY, pillOffsetY + hudSafeTop);
  const maxY = Math.max(margin, vh - margin);
  const minY = Math.min(isUpgradeWheel ? upgradeMinY : buildMinY, maxY);

  const wheelX = Math.min(maxX, Math.max(minX, selectedPad.screenX));
  const wheelY = Math.min(maxY, Math.max(minY, selectedPad.screenY));
  const clampedDist = Math.hypot(wheelX - selectedPad.screenX, wheelY - selectedPad.screenY);

  const placedTower = selectedPad.tower;
  const placedDef = placedTower ? TOWERS[placedTower.id] : null;
  const placedCue = placedTower ? TOWER_QUICK_LABELS[placedTower.id].cue : '';

  return (
    <div className="wheel-overlay" onPointerDown={onDismiss}>
      {clampedDist > 12 && (
        <svg className="wheel-connector-svg" aria-hidden="true">
          <line
            x1={selectedPad.screenX}
            y1={selectedPad.screenY}
            x2={wheelX}
            y2={wheelY}
            stroke="#FFFFFF"
            strokeWidth="3"
            strokeDasharray="6 6"
            strokeLinecap="round"
          />
          <circle cx={selectedPad.screenX} cy={selectedPad.screenY} r="5" fill="#FFFFFF" />
        </svg>
      )}

      <div
        className="wheel-anchor"
        style={{ left: wheelX, top: wheelY }}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div
          className="wheel-ring"
          style={{
            width: wheelRadius * 2,
            height: wheelRadius * 2,
            marginLeft: -wheelRadius,
            marginTop: -wheelRadius,
          }}
        />

        {!isUpgradeWheel ? (
          TOWER_ORDER.map((towerId, idx) => {
            const def = TOWERS[towerId];
            const quick = TOWER_QUICK_LABELS[towerId];
            const cost = def.levels[0].cost;
            const affordable = amber >= cost;
            const antiAirHint = highlightAntiAir && (towerId === 'ptero' || towerId === 'raptor');
            const angle = -Math.PI / 2 + (idx * Math.PI * 2) / TOWER_ORDER.length;
            const bx = Math.cos(angle) * wheelRadius;
            const by = Math.sin(angle) * wheelRadius;

            return (
              <button
                key={towerId}
                type="button"
                disabled={!affordable}
                className={[
                  'wheel-slot',
                  affordable ? '' : 'dimmed',
                  antiAirHint ? 'anti-air-glow' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                style={{
                  width: btnSize,
                  height: btnSize,
                  transform: `translate(${bx - btnRadius}px, ${by - btnRadius}px)`,
                }}
                onClick={() => onBuild(selectedPad.padId, towerId)}
                aria-label={`Build ${def.name} (${quick.cue}) for ${cost} Amber`}
              >
                {antiAirHint && <span className="slot-wing-badge">🪽</span>}
                <PortraitCanvas
                  kind="dino"
                  id={towerId}
                  level={1}
                  hat={equippedHat}
                  size={btnSize - 10}
                />
                <span className={affordable ? 'slot-cost' : 'slot-cost unaffordable'}>
                  {cost}
                </span>
                <span className="slot-role-tag" aria-hidden="true">
                  <strong>{quick.short}</strong> • {quick.cue}
                </span>
              </button>
            );
          })
        ) : (
          <>
            {placedTower && placedDef && (
              <div
                className="wheel-identity-pill"
                style={{ transform: `translate(-50%, ${-pillOffsetY}px)` }}
              >
                {placedDef.name} Lv.{placedTower.level} • {placedCue}
              </div>
            )}

            {placedTower && placedTower.upgradeCost !== null ? (
              <button
                type="button"
                disabled={amber < placedTower.upgradeCost}
                className={
                  amber >= placedTower.upgradeCost
                    ? 'wheel-action-btn upgrade-btn'
                    : 'wheel-action-btn upgrade-btn dimmed'
                }
                style={{
                  transform: `translate(-34px, ${-wheelRadius - 30}px)`,
                }}
                onClick={() => onUpgrade(selectedPad.padId)}
                aria-label={`Upgrade for ${placedTower.upgradeCost} Amber`}
              >
                <span className="action-arrow">⬆</span>
                <span className="action-cost tabular-num">{placedTower.upgradeCost}</span>
              </button>
            ) : (
              <div
                className="wheel-action-btn max-badge"
                style={{ transform: `translate(-34px, ${-wheelRadius - 30}px)` }}
              >
                MAX ★
              </div>
            )}

            {placedTower && (
              <button
                type="button"
                className="wheel-action-btn sell-btn"
                style={{
                  transform: `translate(-34px, ${wheelRadius - 26}px)`,
                }}
                onClick={() => onSell(selectedPad.padId)}
                aria-label={`Sell for +${placedTower.sellRefund} Amber`}
              >
                <span className="action-arrow">🔶</span>
                <span className="action-cost tabular-num">+{placedTower.sellRefund}</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
