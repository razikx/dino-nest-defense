import type { OutpostChoiceKind, OutpostPickerSnapshot } from '../game/packRush/types';
import { clampOutpostPicker } from '../game/packRush/outpostPickerLayout';

interface ChoiceDef {
  kind: OutpostChoiceKind;
  icon: string;
  name: string;
  cost: number;
  role: string;
}

const CHOICES: ChoiceDef[] = [
  { kind: 'ptero_tower', icon: '🦅', name: 'Ptero Watchtower', cost: 15, role: 'Anti-Air' },
  { kind: 'stego_slinger', icon: '🍈', name: 'Stego Slinger', cost: 25, role: 'Splash + Slow' },
  { kind: 'berry_patch', icon: '🫐', name: 'Amber Patch', cost: 15, role: '+Coins/Wave' },
];

interface PackRushOutpostPickerProps {
  picker: OutpostPickerSnapshot;
  onChoose: (padId: string, kind: OutpostChoiceKind) => void;
}

export function PackRushOutpostPicker({ picker, onChoose }: PackRushOutpostPickerProps) {
  const { left, top, width, height } = clampOutpostPicker(picker);

  return (
    <div
      className="pr-outpost-picker"
      style={{ left: `${left}px`, top: `${top}px`, width: `${width}px`, height: `${height}px` }}
      role="group"
      aria-label="Choose an Outpost tower"
    >
      {CHOICES.map((choice) => {
        const affordable = picker.amber >= choice.cost;
        const antiAir = choice.kind === 'ptero_tower' && picker.hasFlyingWarning;
        const cls = [
          'pr-outpost-choice',
          `pr-outpost-${choice.kind}`,
          affordable ? '' : 'unaffordable',
          antiAir ? 'anti-air-alert' : '',
        ]
          .filter(Boolean)
          .join(' ');
        return (
          <button
            key={choice.kind}
            type="button"
            className={cls}
            disabled={!affordable}
            onClick={() => onChoose(picker.padId, choice.kind)}
            aria-label={
              `${choice.name}, ${choice.cost} Amber, ${choice.role}${antiAir ? ', Ash Bats incoming' : ''}`
            }
          >
            {antiAir && (
              <span className="pr-outpost-wing-badge" aria-hidden="true">
                🦇
              </span>
            )}
            <span className="pr-outpost-icon" aria-hidden="true">
              {choice.icon}
            </span>
            <span className="pr-outpost-name">{choice.name}</span>
            <span className="pr-outpost-meta">
              <span className="pr-outpost-cost tabular-num">🔶 {choice.cost}</span>
              <span className="pr-outpost-role">{choice.role}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
