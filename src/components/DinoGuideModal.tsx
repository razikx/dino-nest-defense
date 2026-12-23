import { useState } from 'react';
import type { EnemyId, HatId, TowerId } from '../game/types';
import { PortraitCanvas } from './PortraitCanvas';

export type GuideTab = 'classic' | 'pack_rush';

interface DinoGuideModalProps {
  initialTab: GuideTab;
  equippedHat: HatId | null;
  onClose: () => void;
}

interface RoleBadge {
  label: string;
  tone: 'air' | 'splash' | 'slow' | 'blocks' | 'pop' | 'amber' | 'flying' | 'armor' | 'boss' | 'fast';
}

interface ClassicDinoCard {
  id: TowerId;
  name: string;
  badges: RoleBadge[];
  desc: string;
  tint: string;
}

interface CritterCard {
  id: EnemyId;
  name: string;
  badges: RoleBadge[];
  desc: string;
  tint: string;
}

type PackIconKind = 'nest' | 'raptor_den' | 'trike_cave' | 'rex_lair' | 'barricade' | 'ptero_tower' | 'stego_slinger' | 'berry_patch';

interface PackBuildingCard {
  icon: PackIconKind;
  name: string;
  badges: RoleBadge[];
  desc: string;
  tint: string;
}

const CLASSIC_DINOS: ClassicDinoCard[] = [
  {
    id: 'raptor',
    name: 'Raptor Ranger',
    badges: [
      { label: 'FAST', tone: 'fast' },
      { label: 'HITS FLYERS', tone: 'air' },
    ],
    desc: 'Fires speedy darts at both ground critters and flying Ash Bats.',
    tint: '#FFEDD5',
  },
  {
    id: 'dilopho',
    name: 'Dilopho Goo',
    badges: [{ label: 'SLOWS', tone: 'slow' }],
    desc: 'Spits sticky goo that slows ground critters down on the trail.',
    tint: '#ECFCCB',
  },
  {
    id: 'ankylo',
    name: 'Ankylo Crusher',
    badges: [{ label: 'SPLASH', tone: 'splash' }],
    desc: 'Smashes ground packs with heavy tail slams that crack armor.',
    tint: '#FEF3C7',
  },
  {
    id: 'ptero',
    name: 'Ptero Sniper',
    badges: [{ label: 'HITS FLYERS', tone: 'air' }],
    desc: 'Long-range sky hunter that deals bonus damage to flying Ash Bats.',
    tint: '#E0F2FE',
  },
  {
    id: 'stego',
    name: 'Stego Mortar',
    badges: [{ label: 'ARMOR SPLASH', tone: 'splash' }],
    desc: 'Lobs giant exploding melon boulders that blast armored groups.',
    tint: '#F3E8FF',
  },
  {
    id: 'brachio',
    name: 'Brachio Sun-Tree',
    badges: [{ label: '+AMBER', tone: 'amber' }],
    desc: 'Drops bonus Amber Gems onto the map—tap or swipe to collect!',
    tint: '#FEF9C3',
  },
];

const CLASSIC_CRITTERS: CritterCard[] = [
  {
    id: 'tar_blob',
    name: 'Tar Blob',
    badges: [],
    desc: 'Bouncy purple ooze critter that marches steadily toward the nest.',
    tint: '#F3E8FF',
  },
  {
    id: 'ember_imp',
    name: 'Ember Imp',
    badges: [{ label: 'FAST', tone: 'fast' }],
    desc: 'Zippy fiery sprinter—use Raptor or Dilopho Goo to stop it.',
    tint: '#FFEDD5',
  },
  {
    id: 'pebble_swarm',
    name: 'Pebble Swarm',
    badges: [{ label: 'SWARM', tone: 'fast' }],
    desc: 'Tiny rock critters that rush in big packs—splash dinos love them!',
    tint: '#F1F5F9',
  },
  {
    id: 'rock_beetle',
    name: 'Rock Beetle',
    badges: [{ label: 'ARMORED', tone: 'armor' }],
    desc: 'Tough shell cuts normal darts—use Ankylo or Stego to crack it.',
    tint: '#E2E8F0',
  },
  {
    id: 'ash_bat',
    name: 'Ash Bat',
    badges: [{ label: 'FLYING', tone: 'flying' }],
    desc: 'Flies right over ground towers—needs Raptor or Ptero Sniper!',
    tint: '#DBEAFE',
  },
  {
    id: 'magma_golem',
    name: 'Magma Golem',
    badges: [{ label: 'BOSS', tone: 'boss' }],
    desc: 'Giant lava boss that splits out Tar Blobs as its health drops.',
    tint: '#FEE2E2',
  },
];

const PACK_SPAWNERS: PackBuildingCard[] = [
  {
    icon: 'nest',
    name: 'Golden Egg Nest',
    badges: [{ label: 'POPS ON CONTACT', tone: 'pop' }],
    desc: 'Streams basic Dino Soldiers automatically; Lv.2/3 spawn more & faster!',
    tint: '#FEF3C7',
  },
  {
    icon: 'raptor_den',
    name: 'Raptor Den (Lv.1)',
    badges: [{ label: 'POPS ON CONTACT', tone: 'pop' }],
    desc: 'Launches pairs of fast Raptors that pop 1-for-1 into Tar Blobs & Imps.',
    tint: '#FFEDD5',
  },
  {
    icon: 'trike_cave',
    name: 'Triceratops Cave (Lv.2)',
    badges: [
      { label: 'POPS ON CONTACT', tone: 'pop' },
      { label: 'SPLASH', tone: 'splash' },
    ],
    desc: 'Charges Armored Trikes that blast & knock back clustered critters.',
    tint: '#E0F2FE',
  },
  {
    icon: 'rex_lair',
    name: 'Alpha Rex Lair (Lv.3)',
    badges: [
      { label: 'POPS ON CONTACT', tone: 'pop' },
      { label: 'ARMOR SPLASH', tone: 'splash' },
    ],
    desc: 'Sends giant Alpha Rexes that unleash armor-cracking mega-stomps!',
    tint: '#FEE2E2',
  },
];

const PACK_STRUCTURES: PackBuildingCard[] = [
  {
    icon: 'barricade',
    name: 'Log & Bone Barricade',
    badges: [{ label: 'BLOCKS', tone: 'blocks' }],
    desc: 'Stalls the horde at choke points while friendly dinos leap right over!',
    tint: '#FEF3C7',
  },
  {
    icon: 'ptero_tower',
    name: 'Ptero Watchtower',
    badges: [{ label: 'HITS FLYERS', tone: 'air' }],
    desc: 'Snipes flying Ash Bats and fast Ember Imps from high perches.',
    tint: '#E0F2FE',
  },
  {
    icon: 'stego_slinger',
    name: 'Stego Rock-Slinger',
    badges: [
      { label: 'ARMOR SPLASH', tone: 'splash' },
      { label: 'SLOWS', tone: 'slow' },
    ],
    desc: 'Cracks beetle armor with splash boulders and slows the horde 20%.',
    tint: '#F3E8FF',
  },
  {
    icon: 'berry_patch',
    name: 'Amber Berry Patch',
    badges: [{ label: '+COINS', tone: 'amber' }],
    desc: 'Showers extra Amber coins onto the field after every cleared wave.',
    tint: '#FEF9C3',
  },
];

const PACK_INVADERS: CritterCard[] = [
  {
    id: 'tar_blob',
    name: 'Tar Blob',
    badges: [],
    desc: 'Squishy ground invader—1 rushing Nest Soldier pops it cleanly!',
    tint: '#F3E8FF',
  },
  {
    id: 'ember_imp',
    name: 'Ember Imp',
    badges: [{ label: 'FAST', tone: 'fast' }],
    desc: 'Fast runner that tries to slip toward your Nest.',
    tint: '#FFEDD5',
  },
  {
    id: 'rock_beetle',
    name: 'Rock Beetle',
    badges: [{ label: '2X WALL DMG', tone: 'armor' }],
    desc: 'Armored wall-breaker—blast it with Trikes, Rexes, or Stego Slinger.',
    tint: '#E2E8F0',
  },
  {
    id: 'ash_bat',
    name: 'Ash Bat',
    badges: [{ label: 'FLYING', tone: 'flying' }],
    desc: 'Flies right over walls & soldiers—needs Ptero Watchtower or Hero!',
    tint: '#DBEAFE',
  },
  {
    id: 'magma_golem',
    name: 'Magma Golem',
    badges: [{ label: 'BOSS', tone: 'boss' }],
    desc: 'Armored boss that splits Tar Blobs—hit Rally Whistle for a Bonus Rush!',
    tint: '#FEE2E2',
  },
];

function PackBuildingIcon({ kind }: { kind: PackIconKind }) {
  return (
    <svg width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
      {kind === 'nest' && (
        <>
          <circle cx="21" cy="23" r="15" fill="#92400E" stroke="#451A03" strokeWidth="2.5" />
          <circle cx="21" cy="23" r="11" fill="#D97706" />
          <ellipse cx="16" cy="22" rx="4" ry="5.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.5" />
          <ellipse cx="26" cy="22" rx="4" ry="5.5" fill="#FDE047" stroke="#92400E" strokeWidth="1.5" />
          <ellipse cx="21" cy="18" rx="4.2" ry="6" fill="#FEF08A" stroke="#92400E" strokeWidth="1.5" />
        </>
      )}
      {kind === 'raptor_den' && (
        <>
          <path d="M6 32 A15 15 0 0 1 36 32 Z" fill="#78716C" stroke="#44403C" strokeWidth="2.5" />
          <path d="M13 32 A8 9 0 0 1 29 32 Z" fill="#292524" />
          <circle cx="18" cy="26" r="2" fill="#FB923C" />
          <circle cx="24" cy="26" r="2" fill="#FB923C" />
        </>
      )}
      {kind === 'trike_cave' && (
        <>
          <path d="M5 33 A16 16 0 0 1 37 33 Z" fill="#1E3A8A" stroke="#1E1B4B" strokeWidth="2.5" />
          <path d="M12 33 A9 10 0 0 1 30 33 Z" fill="#0F172A" />
          <polygon points="10,18 15,10 17,19" fill="#FEF08A" stroke="#78350F" strokeWidth="1.4" />
          <polygon points="32,18 27,10 25,19" fill="#FEF08A" stroke="#78350F" strokeWidth="1.4" />
          <circle cx="18" cy="26" r="2.1" fill="#38BDF8" />
          <circle cx="24" cy="26" r="2.1" fill="#38BDF8" />
        </>
      )}
      {kind === 'rex_lair' && (
        <>
          <path d="M5 33 A16 16 0 0 1 37 33 Z" fill="#991B1B" stroke="#450A0A" strokeWidth="2.5" />
          <path d="M12 33 A9 10 0 0 1 30 33 Z" fill="#1C1917" />
          <polygon points="15,13 21,6 27,13" fill="#FACC15" stroke="#78350F" strokeWidth="1.4" />
          <circle cx="18" cy="26" r="2.2" fill="#EF4444" />
          <circle cx="24" cy="26" r="2.2" fill="#EF4444" />
        </>
      )}
      {kind === 'barricade' && (
        <>
          <rect x="8" y="10" width="6" height="23" rx="2" fill="#92400E" stroke="#451A03" strokeWidth="1.8" />
          <rect x="18" y="8" width="6" height="25" rx="2" fill="#B45309" stroke="#451A03" strokeWidth="1.8" />
          <rect x="28" y="10" width="6" height="23" rx="2" fill="#92400E" stroke="#451A03" strokeWidth="1.8" />
          <rect x="5" y="18" width="32" height="6" rx="2" fill="#D97706" stroke="#451A03" strokeWidth="1.8" />
        </>
      )}
      {kind === 'ptero_tower' && (
        <>
          <rect x="16" y="18" width="10" height="17" rx="2" fill="#B45309" stroke="#451A03" strokeWidth="2" />
          <rect x="9" y="14" width="24" height="6" rx="2" fill="#D97706" stroke="#451A03" strokeWidth="2" />
          <path d="M10 13 L21 6 L32 13 L21 11 Z" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.8" />
        </>
      )}
      {kind === 'stego_slinger' && (
        <>
          <path d="M9 28 Q21 38 33 28" fill="none" stroke="#78350F" strokeWidth="4" strokeLinecap="round" />
          <circle cx="21" cy="19" r="10" fill="#22C55E" stroke="#14532D" strokeWidth="2.2" />
          <path d="M15 15 Q21 19 15 24 M27 15 Q21 19 27 24" fill="none" stroke="#86EFAC" strokeWidth="1.8" />
        </>
      )}
      {kind === 'berry_patch' && (
        <>
          <circle cx="14" cy="24" r="9" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          <circle cx="28" cy="24" r="9" fill="#16A34A" stroke="#14532D" strokeWidth="2" />
          <circle cx="21" cy="16" r="10" fill="#22C55E" stroke="#14532D" strokeWidth="2" />
          <circle cx="15" cy="22" r="3.5" fill="#FACC15" stroke="#92400E" strokeWidth="1.4" />
          <circle cx="26" cy="23" r="3.5" fill="#FACC15" stroke="#92400E" strokeWidth="1.4" />
          <circle cx="21" cy="14" r="3.5" fill="#FACC15" stroke="#92400E" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}

export function DinoGuideModal({ initialTab, equippedHat, onClose }: DinoGuideModalProps) {
  const [tab, setTab] = useState<GuideTab>(initialTab);

  return (
    <div className="modal-backdrop guide-backdrop" onPointerDown={onClose}>
      <div
        className="guide-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Dino Guide"
        onPointerDown={(e) => e.stopPropagation()}
      >
        <div className="guide-header">
          <div className="guide-title">📖 Dino Guide</div>

          <div className="guide-tabs" role="tablist" aria-label="Guide Mode Tabs">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'classic'}
              className={tab === 'classic' ? 'guide-tab classic-active' : 'guide-tab'}
              onClick={() => setTab('classic')}
            >
              🏰 Classic Defense
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'pack_rush'}
              className={tab === 'pack_rush' ? 'guide-tab packrush-active' : 'guide-tab'}
              onClick={() => setTab('pack_rush')}
            >
              🐾 Pack Rush
            </button>
          </div>

          <button
            type="button"
            className="guide-close-btn"
            onClick={onClose}
            aria-label="Close Dino Guide"
          >
            ✕
          </button>
        </div>

        <div className="guide-scroll">
          {tab === 'classic' ? (
            <>
              <div className="guide-steps">
                <div className="guide-step">
                  <span className="guide-step-num">1</span>
                  <span>Tap a glowing pad to place a dino.</span>
                </div>
                <div className="guide-step">
                  <span className="guide-step-num">2</span>
                  <span>Tap a placed dino to upgrade it.</span>
                </div>
                <div className="guide-step">
                  <span className="guide-step-num">3</span>
                  <span>Tap or swipe Amber Gems to collect!</span>
                </div>
              </div>

              <h3 className="guide-section-title">Your Hero Dinos</h3>
              <div className="guide-grid">
                {CLASSIC_DINOS.map((card) => (
                  <div key={card.id} className="guide-card">
                    <div className="guide-swatch" style={{ background: card.tint }}>
                      <PortraitCanvas kind="dino" id={card.id} level={1} hat={equippedHat} size={46} />
                    </div>
                    <div className="guide-card-body">
                      <div className="guide-card-head">
                        <span className="guide-card-name">{card.name}</span>
                        <div className="guide-badges">
                          {card.badges.map((b) => (
                            <span key={b.label} className={`guide-badge tone-${b.tone}`}>
                              {b.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="guide-card-desc">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <h3 className="guide-section-title">Meteor Critters</h3>
              <div className="guide-grid">
                {CLASSIC_CRITTERS.map((card) => (
                  <div key={card.id} className="guide-card">
                    <div className="guide-swatch" style={{ background: card.tint }}>
                      <PortraitCanvas kind="critter" id={card.id} size={44} />
                    </div>
                    <div className="guide-card-body">
                      <div className="guide-card-head">
                        <span className="guide-card-name">{card.name}</span>
                        <div className="guide-badges">
                          {card.badges.map((b) => (
                            <span key={b.label} className={`guide-badge tone-${b.tone}`}>
                              {b.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="guide-card-desc">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="guide-steps">
                <div className="guide-step">
                  <span className="guide-step-num">1</span>
                  <span>Drag or tap to run &amp; vacuum Amber coins.</span>
                </div>
                <div className="guide-step">
                  <span className="guide-step-num">2</span>
                  <span>Stand on glowing pads to build &amp; upgrade.</span>
                </div>
                <div className="guide-step">
                  <span className="guide-step-num">3</span>
                  <span>Soldiers rush automatically — use Dash, Whistle &amp; Horn!</span>
                </div>
              </div>

              <h3 className="guide-section-title">Rushing Soldiers &amp; Spawners</h3>
              <div className="guide-grid">
                {PACK_SPAWNERS.map((card) => (
                  <div key={card.name} className="guide-card">
                    <div className="guide-swatch" style={{ background: card.tint }}>
                      <PackBuildingIcon kind={card.icon} />
                    </div>
                    <div className="guide-card-body">
                      <div className="guide-card-head">
                        <span className="guide-card-name">{card.name}</span>
                        <div className="guide-badges">
                          {card.badges.map((b) => (
                            <span key={b.label} className={`guide-badge tone-${b.tone}`}>
                              {b.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="guide-card-desc">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <h3 className="guide-section-title">Towers, Walls &amp; Farms</h3>
              <div className="guide-grid">
                {PACK_STRUCTURES.map((card) => (
                  <div key={card.name} className="guide-card">
                    <div className="guide-swatch" style={{ background: card.tint }}>
                      <PackBuildingIcon kind={card.icon} />
                    </div>
                    <div className="guide-card-body">
                      <div className="guide-card-head">
                        <span className="guide-card-name">{card.name}</span>
                        <div className="guide-badges">
                          {card.badges.map((b) => (
                            <span key={b.label} className={`guide-badge tone-${b.tone}`}>
                              {b.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="guide-card-desc">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              <h3 className="guide-section-title">Swarm Invaders</h3>
              <div className="guide-grid">
                {PACK_INVADERS.map((card) => (
                  <div key={card.id} className="guide-card">
                    <div className="guide-swatch" style={{ background: card.tint }}>
                      <PortraitCanvas kind="critter" id={card.id} size={44} />
                    </div>
                    <div className="guide-card-body">
                      <div className="guide-card-head">
                        <span className="guide-card-name">{card.name}</span>
                        <div className="guide-badges">
                          {card.badges.map((b) => (
                            <span key={b.label} className={`guide-badge tone-${b.tone}`}>
                              {b.label}
                            </span>
                          ))}
                        </div>
                      </div>
                      <p className="guide-card-desc">{card.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
