import { useState } from 'react';
import { HATS, HAT_ORDER } from '../game/data/hats';
import { TOWER_ORDER, TOWERS } from '../game/data/towers';
import type { HatId, SaveData, TowerId } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

interface TrophyCaveProps {
  save: SaveData;
  onEquipHat: (hatId: HatId | null) => void;
  onPreviewVoice: (towerId: TowerId) => void;
  onClose: () => void;
}

export function TrophyCave({ save, onEquipHat, onPreviewVoice, onClose }: TrophyCaveProps) {
  const [hopping, setHopping] = useState(false);

  const triggerHop = () => {
    setHopping(true);
    onPreviewVoice('raptor');
    window.setTimeout(() => setHopping(false), 280);
  };

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Trophy Cave">
      <div className="trophy-modal">
        <div className="trophy-header">
          <h2>🏆 Trophy Cave</h2>
          <button type="button" className="wood-btn pill-btn" onClick={onClose}>
            Done
          </button>
        </div>

        <div className="trophy-top">
          <button
            type="button"
            className={hopping ? 'hat-preview-stage hopping' : 'hat-preview-stage'}
            onClick={triggerHop}
            aria-label="Tap Raptor to hop"
          >
            <PortraitCanvas kind="dino" id="raptor" level={2} hat={save.equippedHat} size={116} />
            <div className="pedestal-stone" />
            <span className="preview-label">
              {save.equippedHat ? HATS[save.equippedHat].name : 'No Hat'}
            </span>
          </button>

          <div className="hat-grid">
            <button
              type="button"
              className={save.equippedHat === null ? 'hat-tile equipped' : 'hat-tile'}
              onClick={() => onEquipHat(null)}
            >
              <span className="no-hat-icon">🚫</span>
              <span className="hat-tile-name">No Hat</span>
            </button>

            {HAT_ORDER.map((hatId) => {
              const def = HATS[hatId];
              const unlocked = save.unlockedHats.includes(hatId);
              const equipped = save.equippedHat === hatId;
              return (
                <button
                  key={hatId}
                  type="button"
                  disabled={!unlocked}
                  className={
                    equipped
                      ? 'hat-tile equipped'
                      : unlocked
                        ? 'hat-tile'
                        : 'hat-tile locked'
                  }
                  onClick={() => onEquipHat(hatId)}
                >
                  <div className={unlocked ? 'hat-art' : 'hat-art silhouette'}>
                    <PortraitCanvas kind="hat" id={hatId} size={52} />
                  </div>
                  <span className="hat-tile-name">{def.name}</span>
                  {!unlocked && <span className="hat-lock-hint">{def.unlockHint}</span>}
                  {equipped && <span className="hat-check">✓</span>}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hero-showcase">
          {TOWER_ORDER.map((towerId) => (
            <button
              key={towerId}
              type="button"
              className="hero-showcase-chip"
              onClick={() => onPreviewVoice(towerId)}
              title={TOWERS[towerId].name}
            >
              <PortraitCanvas kind="dino" id={towerId} level={2} hat={save.equippedHat} size={46} />
              <span>{TOWERS[towerId].name.split(' ')[0]}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
