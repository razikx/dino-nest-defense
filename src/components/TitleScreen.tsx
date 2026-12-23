import { useState } from 'react';
import type { GameMode, SaveData } from '../game/types';
import { getPackRushTotalStars, getTotalStars } from '../game/storage';
import { PortraitCanvas } from './PortraitCanvas';

export type GamePillar = 'classic' | 'pack_rush';

interface TitleScreenProps {
  save: SaveData;
  initialPillar?: GamePillar;
  onUnlockAudio: () => void;
  onSelectMode: (mode: GameMode, pillar: GamePillar) => void;
  onOpenTrophyCave: () => void;
  onOpenGuide: (pillar: GamePillar) => void;
  onToggleMute: () => void;
}

export function TitleScreen({
  save,
  initialPillar = 'classic',
  onUnlockAudio,
  onSelectMode,
  onOpenTrophyCave,
  onOpenGuide,
  onToggleMute,
}: TitleScreenProps) {
  const [playUnlocked, setPlayUnlocked] = useState(false);
  const [pillar, setPillar] = useState<GamePillar>(initialPillar);
  const totalStars = getTotalStars(save);
  const packRushStars = getPackRushTotalStars(save);

  const handlePlayTap = () => {
    onUnlockAudio();
    setPlayUnlocked(true);
  };

  return (
    <div className="screen-overlay title-screen">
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

        <div className="title-top-right">
          <button
            type="button"
            className="wood-btn icon-btn guide-q-btn"
            onClick={() => {
              onUnlockAudio();
              onOpenGuide(pillar);
            }}
            aria-label="Open Dino Guide"
          >
            <span className="btn-emoji">?</span>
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
          <div className="title-pillar-wrap">
            <div className="pillar-switcher" role="tablist" aria-label="Game Mode">
              <button
                type="button"
                role="tab"
                aria-selected={pillar === 'classic'}
                className={pillar === 'classic' ? 'pillar-tab classic-active' : 'pillar-tab'}
                onClick={() => setPillar('classic')}
              >
                🏰 Classic Defense
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={pillar === 'pack_rush'}
                className={pillar === 'pack_rush' ? 'pillar-tab packrush-active' : 'pillar-tab'}
                onClick={() => setPillar('pack_rush')}
              >
                🐾 Pack Rush
                <span className="pillar-new-badge">NEW!</span>
              </button>
            </div>

            {pillar === 'classic' ? (
              <div className="mode-cards">
                <button
                  type="button"
                  className="mode-card sunny-card"
                  onClick={() => onSelectMode('sunny', 'classic')}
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
                  onClick={() => onSelectMode('volcano', 'classic')}
                >
                  <div className="mode-card-art">
                    <PortraitCanvas kind="dino" id="raptor" level={3} size={58} />
                    <span className="mode-badge volcano-badge">★ {totalStars}/9 Stars</span>
                  </div>
                  <div className="mode-card-title">Volcano Siege</div>
                  <div className="mode-card-desc">5 Eggs • Classic 3-Star</div>
                </button>
              </div>
            ) : (
              <div className="mode-cards">
                <button
                  type="button"
                  className="mode-card sunny-card"
                  onClick={() => onSelectMode('sunny', 'pack_rush')}
                >
                  <div className="mode-card-art">
                    <PortraitCanvas kind="dino" id="raptor" level={2} hat={save.equippedHat} size={58} />
                    <span className="mode-badge sunny-badge">Mega Magnet • +1 Pack Dino • Mama T-Rex</span>
                  </div>
                  <div className="mode-card-title">Sunny Stampede</div>
                  <div className="mode-card-desc">Kid Mode • Action Pack Rush</div>
                </button>

                <button
                  type="button"
                  className="mode-card volcano-card"
                  onClick={() => onSelectMode('volcano', 'pack_rush')}
                >
                  <div className="mode-card-art">
                    <PortraitCanvas kind="dino" id="raptor" level={3} hat={save.equippedHat} size={58} />
                    <span className="mode-badge volcano-badge">★ {packRushStars}/9 Valley Stars</span>
                  </div>
                  <div className="mode-card-title">Volcano Siege</div>
                  <div className="mode-card-desc">3 Valleys • Swarm Challenge</div>
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
