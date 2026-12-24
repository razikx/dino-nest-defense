import { BOSS_BOOST_META } from '../game/packRush/boosts';
import type { BoostStacks, BossBoostId } from '../game/packRush/types';

interface PackRushBoostModalProps {
  choices: BossBoostId[];
  boostStacks: BoostStacks;
  onSelectBoost: (boostId: BossBoostId) => void;
}

export function PackRushBoostModal({
  choices,
  boostStacks,
  onSelectBoost,
}: PackRushBoostModalProps) {
  if (choices.length === 0) return null;

  return (
    <div className="pr-boost-backdrop" role="dialog" aria-modal="true" aria-label="Pick 1 Dino Boost">
      <div className="pr-boost-panel">
        <div className="pr-boost-ribbon">⚡ BOSS DEFEATED!</div>
        <h2 className="pr-boost-title">Pick 1 Dino Boost!</h2>
        <p className="pr-boost-sub">Stacks forever this run!</p>

        <div className="pr-boost-grid">
          {choices.map((boostId) => {
            const meta = BOSS_BOOST_META[boostId];
            const current = boostStacks[boostId] ?? 0;

            return (
              <button
                key={boostId}
                type="button"
                className="pr-boost-card"
                style={{
                  borderColor: meta.borderColor,
                  boxShadow: `0 6px 0 ${meta.lipColor}`,
                }}
                onClick={() => onSelectBoost(boostId)}
              >
                {current > 0 && (
                  <span className="pr-boost-stack-badge tabular-num">
                    ×{current} → ×{current + 1}
                  </span>
                )}
                <span
                  className="pr-boost-medallion"
                  style={{ background: meta.pillBg, borderColor: meta.borderColor }}
                  aria-hidden="true"
                >
                  {meta.icon}
                </span>
                <span className="pr-boost-card-title">{meta.title}</span>
                <span
                  className="pr-boost-stat-pill"
                  style={{ background: meta.pillBg, color: meta.pillText }}
                >
                  {meta.statPill}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
