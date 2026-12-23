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
  const wheelRadius = isUpgradeWheel ? (isCompact ? 62 : 74) : isCompact ? 78 : 96;
  const btnSize = isCompact ? 48 : 58;
  const btnRadius = btnSize / 2;

  // Clamp wheel center strictly inside safe viewport area (clears top HUD bar and iOS edges).
  const margin = wheelRadius + btnRadius + 16;
  const minX = margin;
  const maxX = Math.max(minX, vw - margin);
  const minY = Math.max(72 + btnRadius + 12, margin);
  const maxY = Math.max(minY, vh - margin);

  const wheelX = Math.min(maxX, Math.max(minX, selectedPad.screenX));
  const wheelY = Math.min(maxY, Math.max(minY, selectedPad.screenY));
  const clampedDist = Math.hypot(wheelX - selectedPad.screenX, wheelY - selectedPad.screenY);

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
                aria-label={`Build ${def.name} for ${cost} Amber`}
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
              </button>
            );
          })
        ) : (
          <>
            {selectedPad.tower && selectedPad.tower.upgradeCost !== null ? (
              <button
                type="button"
                disabled={amber < selectedPad.tower.upgradeCost}
                className={
                  amber >= selectedPad.tower.upgradeCost
                    ? 'wheel-action-btn upgrade-btn'
                    : 'wheel-action-btn upgrade-btn dimmed'
                }
                style={{
                  transform: `translate(-34px, ${-wheelRadius - 30}px)`,
                }}
                onClick={() => onUpgrade(selectedPad.padId)}
                aria-label={`Upgrade for ${selectedPad.tower.upgradeCost} Amber`}
              >
                <span className="action-arrow">⬆</span>
                <span className="action-cost tabular-num">{selectedPad.tower.upgradeCost}</span>
              </button>
            ) : (
              <div
                className="wheel-action-btn max-badge"
                style={{ transform: `translate(-34px, ${-wheelRadius - 30}px)` }}
              >
                MAX ★
              </div>
            )}

            {selectedPad.tower && (
              <button
                type="button"
                className="wheel-action-btn sell-btn"
                style={{
                  transform: `translate(-34px, ${wheelRadius - 26}px)`,
                }}
                onClick={() => onSell(selectedPad.padId)}
                aria-label={`Sell for +${selectedPad.tower.sellRefund} Amber`}
              >
                <span className="action-arrow">🔶</span>
                <span className="action-cost tabular-num">+{selectedPad.tower.sellRefund}</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
