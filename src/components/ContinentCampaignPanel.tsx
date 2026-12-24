import { useMemo, useState } from 'react';
import {
  CAMPAIGN_MILESTONE_HATS,
  CONTINENTS,
  DEFAULT_CONTINENT_ID,
  getCampaignLevelMeta,
  getRegionForLevel,
  PANGAEA_REGIONS,
  STAGE_TWIST_META,
} from '../game/campaign/continents';
import { HATS } from '../game/data/hats';
import {
  getContinentClearedCount,
  getContinentProgress,
  getRegionStarCount,
} from '../game/storage';
import type { CampaignMode, GameMode, SaveData } from '../game/types';

interface ContinentCampaignPanelProps {
  campaignMode: CampaignMode;
  difficultyMode: GameMode;
  save: SaveData;
  onPlayLevel: (continentId: string, levelNumber: number) => void;
}

export function ContinentCampaignPanel({
  campaignMode,
  difficultyMode,
  save,
  onPlayLevel,
}: ContinentCampaignPanelProps) {
  const progress = getContinentProgress(save, campaignMode, DEFAULT_CONTINENT_ID);
  const highestUnlocked = progress.highestUnlocked;
  const clearedCount = getContinentClearedCount(progress);

  const [selectedRegionIdx, setSelectedRegionIdx] = useState<number>(
    () => getRegionForLevel(highestUnlocked).index,
  );
  const [selectedLevel, setSelectedLevel] = useState<number>(highestUnlocked);
  const [c2Wiggle, setC2Wiggle] = useState(false);

  const activeRegion = PANGAEA_REGIONS[selectedRegionIdx] ?? PANGAEA_REGIONS[0];

  const regionLevels = useMemo(() => {
    const out = [];
    for (let lv = activeRegion.startLevel; lv <= activeRegion.endLevel; lv++) {
      out.push(getCampaignLevelMeta(DEFAULT_CONTINENT_ID, campaignMode, lv));
    }
    return out;
  }, [activeRegion.startLevel, activeRegion.endLevel, campaignMode]);

  const selectedMeta = useMemo(
    () => getCampaignLevelMeta(DEFAULT_CONTINENT_ID, campaignMode, selectedLevel),
    [campaignMode, selectedLevel],
  );
  const selectedTwist = STAGE_TWIST_META[selectedMeta.twist];
  const selectedRegion = PANGAEA_REGIONS[selectedMeta.regionIndex] ?? PANGAEA_REGIONS[0];
  const selectedMilestoneHat = CAMPAIGN_MILESTONE_HATS[selectedMeta.levelNumber];
  const selectedLocked = selectedLevel > highestUnlocked;

  const handleSelectRegion = (idx: number) => {
    setSelectedRegionIdx(idx);
    const region = PANGAEA_REGIONS[idx];
    if (!region) return;
    if (highestUnlocked >= region.startLevel && highestUnlocked <= region.endLevel) {
      setSelectedLevel(highestUnlocked);
    } else if (highestUnlocked > region.endLevel) {
      setSelectedLevel(region.endLevel);
    } else {
      setSelectedLevel(region.startLevel);
    }
  };

  const handleTapContinent2 = () => {
    setC2Wiggle(false);
    window.setTimeout(() => setC2Wiggle(true), 0);
    window.setTimeout(() => setC2Wiggle(false), 380);
  };

  const continent1 = CONTINENTS[0];
  const continent2 = CONTINENTS[1];
  const pct = Math.min(100, Math.round((clearedCount / continent1.totalLevels) * 100));

  return (
    <div className="campaign-panel">
      {/* Continent Strip */}
      <div className="continent-strip" role="region" aria-label="Continents">
        <div className="continent-pill active">
          <div className="continent-pill-main">
            <span className="continent-icon" aria-hidden="true">
              {continent1.icon}
            </span>
            <span className="continent-title">
              Continent 1: {continent1.name}
            </span>
            <span className="continent-count tabular-num">
              {clearedCount} / {continent1.totalLevels}
            </span>
          </div>
          <div className="continent-progress-track" aria-hidden="true">
            <div className="continent-progress-fill" style={{ width: `${pct}%` }} />
          </div>
        </div>

        <button
          type="button"
          className={c2Wiggle ? 'continent-pill locked wiggle' : 'continent-pill locked'}
          onClick={handleTapContinent2}
          aria-label="Continent 2 Coming Soon"
        >
          <span className="continent-icon" aria-hidden="true">
            {continent2.icon}
          </span>
          <span className="continent-title">
            Continent 2: {continent2.name} (101–200)
          </span>
          <span className="continent-lock" aria-hidden="true">
            🔒
          </span>
        </button>
      </div>

      {/* 5 Region Tabs */}
      <div className="region-tabs-bar" role="tablist" aria-label="Pangaea Prime Regions">
        {PANGAEA_REGIONS.map((region) => {
          const isActive = region.index === selectedRegionIdx;
          const regionStars = getRegionStarCount(progress, region.startLevel, region.endLevel);
          const hasFrontier =
            highestUnlocked >= region.startLevel && highestUnlocked <= region.endLevel;
          return (
            <button
              key={region.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              className={[
                'region-tab',
                isActive ? 'active' : '',
                hasFrontier ? 'has-frontier' : '',
              ]
                .filter(Boolean)
                .join(' ')}
              style={
                isActive
                  ? {
                      background: region.bgTint,
                      borderColor: region.accentColor,
                    }
                  : undefined
              }
              onClick={() => handleSelectRegion(region.index)}
            >
              <div className="region-tab-top">
                <span aria-hidden="true">{region.icon}</span>
                <span className="region-tab-range tabular-num">
                  {region.startLevel}–{region.endLevel}
                </span>
                <span className="region-tab-name">{region.shortName}</span>
              </div>
              <span className="region-stars-pill tabular-num">★ {regionStars}/60</span>
            </button>
          );
        })}
      </div>

      {/* 20-Level Touch Grid */}
      <div className="level-grid-scroll">
        <div className="level-grid" role="grid" aria-label={`${activeRegion.name} Levels`}>
          {regionLevels.map((meta) => {
            const lv = meta.levelNumber;
            const key = String(lv);
            const isLocked = lv > highestUnlocked;
            const isFrontier = lv === highestUnlocked;
            const isSelected = lv === selectedLevel;
            const isCleared = progress.cleared[key] === true;
            const stars = progress.stars[key] ?? 0;
            const twistMeta = STAGE_TWIST_META[meta.twist];
            const milestoneHat = CAMPAIGN_MILESTONE_HATS[lv];
            const showHatPip = Boolean(milestoneHat) && !isCleared;
            const isFinale = lv === 100;

            const tileClasses = [
              'level-tile',
              isLocked ? 'locked' : 'unlocked',
              isCleared ? 'cleared' : '',
              isFrontier ? 'frontier' : '',
              isSelected ? 'selected' : '',
              meta.bossTier !== 'none' ? 'boss-tile' : '',
              isFinale ? 'finale-tile' : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <button
                key={lv}
                type="button"
                className={tileClasses}
                disabled={isLocked}
                onClick={() => setSelectedLevel(lv)}
                aria-label={`Level ${lv} ${meta.name}${isLocked ? ', locked' : ''}${stars > 0 ? `, ${stars} stars` : ''}`}
              >
                {showHatPip && (
                  <span className="tile-hat-pip" title={`Unlocks ${HATS[milestoneHat].name}`}>
                    🎩
                  </span>
                )}

                {meta.twist !== 'none' && (
                  <span
                    className={
                      meta.bossTier !== 'none'
                        ? 'tile-twist-badge boss'
                        : 'tile-twist-badge'
                    }
                    style={{
                      background: twistMeta.bgColor,
                      borderColor: twistMeta.accentColor,
                    }}
                    title={twistMeta.label}
                  >
                    {twistMeta.icon}
                  </span>
                )}

                {isFrontier && <span className="tile-next-tag">NEXT</span>}

                <span className="tile-level-num tabular-num">{lv}</span>

                {isLocked ? (
                  <span className="tile-lock-icon" aria-hidden="true">
                    🔒
                  </span>
                ) : (
                  <div className="tile-stars-row" aria-hidden="true">
                    {[1, 2, 3].map((n) => (
                      <span key={n} className={n <= stars ? 'tile-star earned' : 'tile-star'}>
                        ★
                      </span>
                    ))}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Sticky Selected-Level Preview & Quick-Play Footer */}
      <div className="campaign-play-bar">
        <div className="campaign-play-info">
          <div className="campaign-play-title">
            <span className="tabular-num">Lv. {selectedMeta.levelNumber}</span>
            <span> — {selectedMeta.name}</span>
          </div>
          <div className="campaign-play-chips">
            <span
              className="campaign-chip"
              style={{
                background: selectedRegion.bgTint,
                borderColor: selectedRegion.accentColor,
              }}
            >
              {selectedRegion.icon} {selectedRegion.shortName}
            </span>
            <span className="campaign-chip tabular-num">{selectedMeta.waveCount} Waves</span>
            {selectedMeta.twist !== 'none' && (
              <span
                className="campaign-chip"
                style={{
                  background: selectedTwist.bgColor,
                  borderColor: selectedTwist.accentColor,
                }}
              >
                {selectedTwist.icon} {selectedTwist.label}
              </span>
            )}
            {selectedMilestoneHat && (
              <span className="campaign-chip hat-chip">
                🎩 {HATS[selectedMilestoneHat].name}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          className="wood-btn campaign-play-cta"
          disabled={selectedLocked}
          onClick={() => onPlayLevel(DEFAULT_CONTINENT_ID, selectedMeta.levelNumber)}
        >
          <span>▶ PLAY LEVEL {selectedMeta.levelNumber}</span>
          <span className="campaign-cta-mode">
            {difficultyMode === 'sunny' ? '☀ Sunny' : '🌋 Volcano'}
          </span>
        </button>
      </div>
    </div>
  );
}
