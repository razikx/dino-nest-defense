import { useCallback, useEffect, useRef, useState } from 'react';
import { BuildWheel } from './components/BuildWheel';
import { DinoGuideModal, type GuideTab } from './components/DinoGuideModal';
import { EndModal } from './components/EndModal';
import { GameHUD } from './components/GameHUD';
import { MapSelect } from './components/MapSelect';
import { PackRushBoostModal } from './components/PackRushBoostModal';
import { PackRushEndModal } from './components/PackRushEndModal';
import { PackRushHUD } from './components/PackRushHUD';
import { PackRushMapSelect } from './components/PackRushMapSelect';
import { RotateOverlay } from './components/RotateOverlay';
import { TitleScreen, type GamePillar } from './components/TitleScreen';
import { TrophyCave } from './components/TrophyCave';
import { observeResize } from './game/observeResize';
import { PackRushEngine } from './game/packRush/packRushEngine';
import { createRandomValleySeed, type ProceduralValleyOptions } from './game/packRush/proceduralValley';
import type { PackRushHudSnapshot } from './game/packRush/types';
import { createRandomSeed } from './game/proceduralMap';
import { GameSimulation } from './game/simulation';
import type {
  GameMode,
  HatId,
  HudSnapshot,
  MapTheme,
  SaveData,
  TowerId,
} from './game/types';

function checkPortraitPhone(): boolean {
  if (typeof window === 'undefined') return false;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return vw < vh && Math.min(vw, vh) < 600;
}

type PackRushScreen = 'NONE' | 'VALLEY_SELECT' | 'PLAYING';

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const packCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<GameSimulation | null>(null);
  const packRef = useRef<PackRushEngine | null>(null);
  const lastEndlessThemeRef = useRef<MapTheme | undefined>(undefined);
  const lastPrEndlessOptsRef = useRef<ProceduralValleyOptions | null>(null);

  if (!simRef.current) {
    simRef.current = new GameSimulation();
  }
  if (!packRef.current) {
    packRef.current = new PackRushEngine(simRef.current.audio, simRef.current.save);
  }

  const [hud, setHud] = useState<HudSnapshot>(() => simRef.current!.getHudSnapshot());
  const [prHud, setPrHud] = useState<PackRushHudSnapshot>(() => packRef.current!.getHudSnapshot());
  const [save, setSave] = useState<SaveData>(() => simRef.current!.save);
  const [prScreen, setPrScreen] = useState<PackRushScreen>('NONE');
  const [prMode, setPrMode] = useState<GameMode>('sunny');
  const [lastPillar, setLastPillar] = useState<GamePillar>('classic');
  const [trophyOpen, setTrophyOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [guideTab, setGuideTab] = useState<GuideTab>('classic');
  const guidePausedRef = useRef<'classic' | 'pack_rush' | null>(null);
  const [isPortraitPhone, setIsPortraitPhone] = useState<boolean>(checkPortraitPhone);

  const syncSaveFromSim = useCallback(() => {
    const sim = simRef.current;
    const pack = packRef.current;
    if (!sim || !pack) return;
    const next = { ...sim.save };
    pack.syncSave(next);
    setSave(next);
  }, []);

  // Classic Defense simulation lifecycle
  useEffect(() => {
    const sim = simRef.current!;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    sim.attachCanvas(canvas);
    sim.setHudListener((snap) => {
      setHud(snap);
      const next = { ...sim.save };
      packRef.current?.syncSave(next);
      setSave(next);
    });
    sim.resize(container.clientWidth, container.clientHeight);
    sim.startLoop();

    const stopObserving = observeResize(container, () => {
      sim.resize(container.clientWidth, container.clientHeight);
      packRef.current?.resize(container.clientWidth, container.clientHeight);
      const portrait = checkPortraitPhone();
      setIsPortraitPhone(portrait);
      if (portrait && sim.phase === 'PLAYING') {
        sim.togglePause();
      }
      if (portrait && packRef.current?.gamePhase === 'PLAYING') {
        packRef.current.togglePause();
      }
    });

    const onVisibility = () => {
      if (document.hidden) {
        sim.pauseForBackground();
        packRef.current?.pauseForBackground();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      stopObserving();
      document.removeEventListener('visibilitychange', onVisibility);
      sim.setHudListener(null);
      sim.stopLoop();
    };
  }, []);

  // Pack Rush engine lifecycle (runs only while actively in Pack Rush gameplay)
  useEffect(() => {
    if (prScreen !== 'PLAYING') return;
    const pack = packRef.current!;
    const canvas = packCanvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    pack.attachCanvas(canvas);
    pack.setHudListener((snap) => {
      setPrHud(snap);
      // Sync Pack Rush stars/clears back into shared save & Classic sim
      if (simRef.current) {
        simRef.current.save = { ...pack.save };
      }
      setSave({ ...pack.save });
    });
    pack.resize(container.clientWidth, container.clientHeight);
    pack.startLoop();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key.startsWith('Arrow')) e.preventDefault();
      pack.handleKeyDown(e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pack.handleKeyUp(e.key);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      pack.setHudListener(null);
      pack.stopLoop();
    };
  }, [prScreen]);

  const handleUnlockAudio = useCallback(() => {
    simRef.current?.audio.unlock();
    simRef.current?.audio.playFanfare();
  }, []);

  const handleSelectMode = useCallback((mode: GameMode, pillar: GamePillar) => {
    const sim = simRef.current!;
    sim.audio.unlock();
    setLastPillar(pillar);
    if (pillar === 'pack_rush') {
      setPrMode(mode);
      setPrScreen('VALLEY_SELECT');
    } else {
      setPrScreen('NONE');
      sim.mode = mode;
      sim.setPhase('MAP_SELECT');
    }
  }, []);

  const handleChangeMode = useCallback((mode: GameMode) => {
    const sim = simRef.current!;
    sim.mode = mode;
    sim.setPhase('MAP_SELECT');
  }, []);

  const handleStartClassicCampaign = useCallback(
    (continentId: string, levelNumber: number) => {
      const sim = simRef.current!;
      sim.audio.unlock();
      lastEndlessThemeRef.current = undefined;
      sim.startCampaignLevel(continentId, levelNumber, sim.mode);
    },
    [],
  );

  const handleStartEndless = useCallback(
    (seed: number, isDaily: boolean, themeOverride?: MapTheme) => {
      const sim = simRef.current!;
      sim.audio.unlock();
      lastEndlessThemeRef.current = themeOverride;
      sim.startEndless(sim.mode, seed, isDaily, themeOverride);
    },
    [],
  );

  const handleStartPackRushCampaign = useCallback(
    (continentId: string, levelNumber: number) => {
      const pack = packRef.current!;
      pack.audio.unlock();
      pack.syncSave(simRef.current!.save);
      lastPrEndlessOptsRef.current = null;
      pack.startCampaignLevel(continentId, levelNumber, prMode);
      setPrHud(pack.getHudSnapshot());
      setPrScreen('PLAYING');
    },
    [prMode],
  );

  const handleStartEndlessValley = useCallback(
    (opts: ProceduralValleyOptions) => {
      const pack = packRef.current!;
      pack.audio.unlock();
      pack.syncSave(simRef.current!.save);
      lastPrEndlessOptsRef.current = opts;
      pack.startEndlessValley(prMode, opts);
      setPrHud(pack.getHudSnapshot());
      setPrScreen('PLAYING');
    },
    [prMode],
  );

  const handleRestartPackRush = useCallback(() => {
    const pack = packRef.current!;
    if (pack.campaignLevel && !pack.isEndless) {
      pack.startCampaignLevel(
        pack.campaignLevel.continentId,
        pack.campaignLevel.levelNumber,
        pack.mode,
      );
      setPrHud(pack.getHudSnapshot());
      return;
    }
    if (pack.valley.id === 'endless_valley' && lastPrEndlessOptsRef.current) {
      pack.startEndlessValley(pack.mode, lastPrEndlessOptsRef.current);
    } else if (pack.valley.id !== 'endless_valley') {
      pack.startValley(pack.valley.id, pack.mode);
    } else {
      const fallbackOpts: ProceduralValleyOptions = {
        seed: pack.valleySeed ?? createRandomValleySeed(),
        biome: pack.valley.biome ?? 'random',
        laneCount: (pack.valley.lanes.length === 2 || pack.valley.lanes.length === 3 || pack.valley.lanes.length === 4
          ? pack.valley.lanes.length
          : 'random'),
        isDaily: pack.isDailyValley,
      };
      lastPrEndlessOptsRef.current = fallbackOpts;
      pack.startEndlessValley(pack.mode, fallbackOpts);
    }
    setPrHud(pack.getHudSnapshot());
  }, []);

  const handleNewEndlessValley = useCallback(() => {
    const pack = packRef.current!;
    const prev = lastPrEndlessOptsRef.current;
    const nextOpts: ProceduralValleyOptions = {
      seed: createRandomValleySeed(),
      biome: prev?.biome ?? 'random',
      laneCount: prev?.laneCount ?? 'random',
      isDaily: false,
    };
    lastPrEndlessOptsRef.current = nextOpts;
    pack.startEndlessValley(pack.mode, nextOpts);
    setPrHud(pack.getHudSnapshot());
  }, []);

  const handleRestart = useCallback(() => {
    const sim = simRef.current!;
    if (sim.campaignLevel && !sim.isEndless) {
      sim.startCampaignLevel(
        sim.campaignLevel.continentId,
        sim.campaignLevel.levelNumber,
        sim.mode,
      );
    } else if (sim.mapId === 'endless' && sim.expeditionSeed !== null) {
      sim.startEndless(sim.mode, sim.expeditionSeed, sim.isDailyExpedition, lastEndlessThemeRef.current);
    } else if (sim.mapId !== 'endless') {
      sim.startMap(sim.mapId, sim.mode);
    }
  }, []);

  const handleNewEndlessMap = useCallback(() => {
    const sim = simRef.current!;
    lastEndlessThemeRef.current = undefined;
    sim.startEndless(sim.mode, createRandomSeed(), false);
  }, []);

  const handleEquipHat = useCallback(
    (hatId: HatId | null) => {
      const sim = simRef.current!;
      sim.audio.unlock();
      sim.equipHat(hatId);
      sim.audio.playBuild();
      syncSaveFromSim();
      if (packRef.current) {
        setPrHud(packRef.current.getHudSnapshot());
      }
    },
    [syncSaveFromSim],
  );

  const handleToggleMute = useCallback(() => {
    const sim = simRef.current!;
    sim.audio.unlock();
    sim.toggleMute();
    syncSaveFromSim();
  }, [syncSaveFromSim]);

  const handlePreviewVoice = useCallback((towerId: TowerId) => {
    const sim = simRef.current!;
    sim.audio.unlock();
    sim.audio.playDinoVoice(towerId);
  }, []);

  const handleOpenGuide = useCallback((tab: GuideTab) => {
    const sim = simRef.current!;
    const pack = packRef.current!;
    sim.audio.unlock();
    guidePausedRef.current = null;

    if (prScreen === 'PLAYING') {
      if (pack.gamePhase === 'PLAYING') {
        pack.togglePause();
        guidePausedRef.current = 'pack_rush';
      }
    } else if (sim.phase === 'PLAYING') {
      sim.togglePause();
      guidePausedRef.current = 'classic';
    }

    setGuideTab(tab);
    setGuideOpen(true);
  }, [prScreen]);

  const handleCloseGuide = useCallback(() => {
    const sim = simRef.current!;
    const pack = packRef.current!;
    setGuideOpen(false);
    if (guidePausedRef.current === 'classic' && sim.phase === 'PAUSED') {
      sim.togglePause();
    } else if (guidePausedRef.current === 'pack_rush' && pack.gamePhase === 'PAUSED') {
      pack.togglePause();
    }
    guidePausedRef.current = null;
  }, []);

  const showClassicCanvas =
    prScreen === 'NONE' &&
    (hud.phase === 'PLAYING' ||
      hud.phase === 'PAUSED' ||
      hud.phase === 'VICTORY' ||
      hud.phase === 'DEFEAT');

  const showPackRushCanvas = prScreen === 'PLAYING';

  return (
    <div ref={containerRef} className="app-root">
      {/* Classic Defense Canvas */}
      <canvas
        ref={canvasRef}
        className={showClassicCanvas ? 'game-canvas' : 'game-canvas hidden-canvas'}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          simRef.current?.handlePointerDown(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          simRef.current?.handlePointerMove(e.clientX, e.clientY);
        }}
        onPointerUp={() => {
          simRef.current?.handlePointerUp();
        }}
        onPointerCancel={() => {
          simRef.current?.handlePointerUp();
        }}
      />

      {/* Pack Rush Canvas */}
      {showPackRushCanvas && (
        <canvas
          ref={packCanvasRef}
          className="game-canvas"
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            packRef.current?.handlePointerDown(e.clientX, e.clientY, e.pointerId);
          }}
          onPointerMove={(e) => {
            packRef.current?.handlePointerMove(e.clientX, e.clientY, e.pointerId);
          }}
          onPointerUp={(e) => {
            packRef.current?.handlePointerUp(e.clientX, e.clientY, e.pointerId);
          }}
          onPointerCancel={(e) => {
            packRef.current?.handlePointerUp(undefined, undefined, e.pointerId);
          }}
        />
      )}

      {prScreen === 'NONE' && hud.phase === 'TITLE' && (
        <TitleScreen
          save={save}
          initialPillar={lastPillar}
          onUnlockAudio={handleUnlockAudio}
          onSelectMode={handleSelectMode}
          onOpenTrophyCave={() => setTrophyOpen(true)}
          onOpenGuide={(pillar) => handleOpenGuide(pillar)}
          onToggleMute={handleToggleMute}
        />
      )}

      {prScreen === 'NONE' && hud.phase === 'MAP_SELECT' && (
        <MapSelect
          mode={hud.mode}
          save={save}
          onChangeMode={handleChangeMode}
          onStartCampaignLevel={handleStartClassicCampaign}
          onStartEndless={handleStartEndless}
          onBack={() => simRef.current?.setPhase('TITLE')}
          onOpenTrophyCave={() => setTrophyOpen(true)}
        />
      )}

      {prScreen === 'VALLEY_SELECT' && (
        <PackRushMapSelect
          mode={prMode}
          save={save}
          onChangeMode={setPrMode}
          onStartCampaignLevel={handleStartPackRushCampaign}
          onStartEndlessValley={handleStartEndlessValley}
          onBack={() => {
            setPrScreen('NONE');
            simRef.current?.setPhase('TITLE');
          }}
          onOpenTrophyCave={() => setTrophyOpen(true)}
        />
      )}

      {showClassicCanvas && (
        <GameHUD
          hud={hud}
          onOpenGuide={() => handleOpenGuide('classic')}
          onToggleSpeed={() => simRef.current?.toggleSpeed()}
          onToggleMute={handleToggleMute}
          onTogglePause={() => simRef.current?.togglePause()}
          onCallWaveEarly={() => simRef.current?.callWaveEarly()}
          onMegaRoar={() => simRef.current?.activateMegaRoar()}
          onBerryShower={() => simRef.current?.activateBerryShower()}
        />
      )}

      {showClassicCanvas && hud.phase === 'PLAYING' && hud.selectedPad && (
        <BuildWheel
          selectedPad={hud.selectedPad}
          amber={hud.amber}
          highlightAntiAir={hud.nextWaveHasAir || hud.activeWaveHasAir}
          equippedHat={save.equippedHat}
          onBuild={(padId, towerId) => simRef.current?.placeTower(padId, towerId)}
          onUpgrade={(padId) => simRef.current?.upgradeTower(padId)}
          onSell={(padId) => simRef.current?.sellTower(padId)}
          onDismiss={() => simRef.current?.dismissSelection()}
        />
      )}

      {showClassicCanvas &&
        !guideOpen &&
        (hud.phase === 'PAUSED' || hud.phase === 'VICTORY' || hud.phase === 'DEFEAT') && (
          <EndModal
            hud={hud}
            equippedHat={save.equippedHat}
            onResume={() => simRef.current?.togglePause()}
            onRestart={handleRestart}
            onNextMap={(nextId) => simRef.current?.startMap(nextId, hud.mode)}
            onNextCampaignLevel={(cid, lv) =>
              simRef.current?.startCampaignLevel(cid, lv, hud.mode)
            }
            onEquipHat={(hatId) => handleEquipHat(hatId)}
            onContinueEndless={() => simRef.current?.continueIntoEndless()}
            onNewEndlessMap={handleNewEndlessMap}
            onMapSelect={() => simRef.current?.setPhase('MAP_SELECT')}
            onOpenTrophyCave={() => setTrophyOpen(true)}
          />
        )}

      {showPackRushCanvas && (
        <PackRushHUD
          hud={prHud}
          onOpenGuide={() => handleOpenGuide('pack_rush')}
          onToggleSpeed={() => packRef.current?.toggleSpeed()}
          onToggleMute={handleToggleMute}
          onTogglePause={() => packRef.current?.togglePause()}
          onBattleHorn={() => packRef.current?.triggerBattleHorn()}
          onDinoDash={() => packRef.current?.activateDinoDash()}
          onRallyWhistle={() => packRef.current?.activateRallyWhistle()}
          onChooseOutpost={(padId, kind) => {
            packRef.current?.chooseOutpostKind(padId, kind);
          }}
        />
      )}

      {showPackRushCanvas &&
        !guideOpen &&
        prHud.gamePhase === 'PLAYING' &&
        prHud.pendingBoostChoices.length > 0 && (
          <PackRushBoostModal
            choices={prHud.pendingBoostChoices}
            boostStacks={prHud.boostStacks}
            onSelectBoost={(boostId) => {
              packRef.current?.selectBossBoost(boostId);
            }}
          />
        )}

      {showPackRushCanvas && !guideOpen && prHud.gamePhase !== 'PLAYING' && (
        <PackRushEndModal
          hud={prHud}
          onResume={() => packRef.current?.togglePause()}
          onRestart={handleRestartPackRush}
          onNextValley={(nextId) => {
            lastPrEndlessOptsRef.current = null;
            packRef.current?.startValley(nextId, prHud.mode);
          }}
          onNextCampaignLevel={(cid, lv) => {
            lastPrEndlessOptsRef.current = null;
            packRef.current?.startCampaignLevel(cid, lv, prHud.mode);
          }}
          onEquipHat={(hatId) => handleEquipHat(hatId)}
          onContinueEndless={() => {
            packRef.current?.continueIntoEndless();
          }}
          onNewEndlessValley={handleNewEndlessValley}
          onValleySelect={() => setPrScreen('VALLEY_SELECT')}
        />
      )}

      {guideOpen && (
        <DinoGuideModal
          initialTab={guideTab}
          equippedHat={save.equippedHat}
          onClose={handleCloseGuide}
        />
      )}

      {trophyOpen && (
        <TrophyCave
          save={save}
          onEquipHat={handleEquipHat}
          onPreviewVoice={handlePreviewVoice}
          onClose={() => setTrophyOpen(false)}
        />
      )}

      {isPortraitPhone && <RotateOverlay />}
    </div>
  );
}
