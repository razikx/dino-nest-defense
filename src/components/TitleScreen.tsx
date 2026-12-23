import { useState } from 'react';
import type { GameMode, SaveData } from '../game/types';
import { getTotalStars } from '../game/storage';
import { PortraitCanvas } from './PortraitCanvas';

interface TitleScreenProps {
  save: SaveData;
  onUnlockAudio: () => void;
  onSelectMode: (mode: GameMode) => void;
  onOpenTrophyCave: () => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  save,
  onUnlockAudio,
  onSelectMode,
  onOpenTrophyCave,
  onToggleMute,
}: TitleScreenProps) {
  const [playUnlocked, setPlayUnlocked] = useState(false);
  const totalStars = getTotalStars(save);

  const handlePlayTap = () => {
    onUnlockAudio();
    setPlayUnlocked(true);
  };

  return (
    <div className="screen-overlay title-screen">
      {/* Decorative sunlit jungle horizon */}
      <div className="title-volcano" aria-hidden="true" />
      <div className="title-hills" aria-hidden="true" />

      <div className="title-top-bar">
        <button
          type="button"
          className="wood-btn icon-btn trophy-corner-btn"
          onClick={() => {
            onUnlockAudio();
            onOpenTrophyCave();
          }}
          aria-label="Open Trophy Cave"
        >
          <PortraitCanvas kind="hat" id="golden_crown" size={38} />
          <span className="corner-badge">{save.unlockedHats.length}/5</span>
        </button>

        <button
          type="button"
          className="wood-btn icon-btn"
          onClick={() => {
            onUnlockAudio();
            onToggleMute();
          }}
          aria-label={save.muted ? 'Unmute Sound' : 'Mute Sound'}
        >
          <span className="btn-emoji">{save.muted ? '🔇' : '🔊'}</span>
        </button>
      </div>

      <div className="title-center">
        <div className="title-logo-row">
          <div className="title-flank">
            <PortraitCanvas kind="dino" id="raptor" level={2} hat={save.equippedHat} size={74} />
          </div>
          <div className="title-wordmark">
            <h1>DINO NEST</h1>
            <div className="title-sub">DEFENSE</div>
          </div>
          <div className="title-flank">
            <PortraitCanvas kind="egg" mood="cheer" size={68} />
          </div>
        </div>

        {!playUnlocked ? (
          <button type="button" className="play-gate-btn" onClick={handlePlayTap}>
            <span className="play-tri">▶</span> PLAY
          </button>
        ) : (
          <div className="mode-cards">
            <button
              type="button"
              className="mode-card sunny-card"
              onClick={() => onSelectMode('sunny')}
            >
              <div className="mode-card-art">
                <PortraitCanvas kind="egg" mood="cheer" size={56} />
                <span className="mode-badge sunny-badge">10 Eggs • Friendly Rescue</span>
              </div>
              <div className="mode-card-title">Sunny Valley</div>
              <div className="mode-card-desc">Relaxed &amp; Co-Op Ready</div>
            </button>

            <button
              type="button"
              className="mode-card volcano-card"
              onClick={() => onSelectMode('volcano')}
            >
              <div className="mode-card-art">
                <PortraitCanvas kind="dino" id="raptor" level={3} size={58} />
                <span className="mode-badge volcano-badge">★ {totalStars}/9 Stars</span>
              </div>
              <div className="mode-card-title">Volcano Siege</div>
              <div className="mode-card-desc">5 Eggs • Classic 3-Star</div>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
