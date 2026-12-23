import { useCallback, useEffect, useRef, useState } from 'react';
import { BuildWheel } from './components/BuildWheel';
import { EndModal } from './components/EndModal';
import { GameHUD } from './components/GameHUD';
import { MapSelect } from './components/MapSelect';
import { RotateOverlay } from './components/RotateOverlay';
import { TitleScreen } from './components/TitleScreen';
import { TrophyCave } from './components/TrophyCave';
import { GameSimulation } from './game/simulation';
import type { GameMode, HatId, HudSnapshot, MapId, SaveData, TowerId } from './game/types';

function checkPortraitPhone(): boolean {
  if (typeof window === 'undefined') return false;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return vw < vh && Math.min(vw, vh) < 600;
}

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const simRef = useRef<GameSimulation | null>(null);

  if (!simRef.current) {
    simRef.current = new GameSimulation();
  }

  const [hud, setHud] = useState<HudSnapshot>(() => simRef.current!.getHudSnapshot());
  const [save, setSave] = useState<SaveData>(() => simRef.current!.save);
  const [trophyOpen, setTrophyOpen] = useState(false);
  const [isPortraitPhone, setIsPortraitPhone] = useState<boolean>(checkPortraitPhone);

  const syncSave = useCallback(() => {
    if (simRef.current) {
      setSave({ ...simRef.current.save });
    }
  }, []);

  useEffect(() => {
    const sim = simRef.current!;
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    sim.attachCanvas(canvas);
    sim.setHudListener((snap) => {
      setHud(snap);
      setSave({ ...sim.save });
    });
    sim.resize(container.clientWidth, container.clientHeight);
    sim.startLoop();

    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      sim.resize(entry.contentRect.width, entry.contentRect.height);
      const portrait = checkPortraitPhone();
      setIsPortraitPhone(portrait);
      if (portrait && sim.phase === 'PLAYING') {
        sim.togglePause();
      }
    });
    ro.observe(container);

    const onVisibility = () => {
      if (document.hidden) {
        sim.pauseForBackground();
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisibility);
      sim.setHudListener(null);
      sim.stopLoop();
    };
  }, []);

  const handleUnlockAudio = useCallback(() => {
    simRef.current?.audio.unlock();
    simRef.current?.audio.playFanfare();
  }, []);

  const handleSelectMode = useCallback((mode: GameMode) => {
    const sim = simRef.current!;
    sim.audio.unlock();
    sim.mode = mode;
    sim.setPhase('MAP_SELECT');
  }, []);

  const handleChangeMode = useCallback((mode: GameMode) => {
    const sim = simRef.current!;
    sim.mode = mode;
    sim.setPhase('MAP_SELECT');
  }, []);

  const handleSelectMap = useCallback((mapId: MapId) => {
    const sim = simRef.current!;
    sim.audio.unlock();
    sim.startMap(mapId, sim.mode);
  }, []);

  const handleEquipHat = useCallback(
    (hatId: HatId | null) => {
      const sim = simRef.current!;
      sim.audio.unlock();
      sim.equipHat(hatId);
      sim.audio.playBuild();
      syncSave();
    },
    [syncSave],
  );

  const handleToggleMute = useCallback(() => {
    const sim = simRef.current!;
    sim.audio.unlock();
    sim.toggleMute();
    syncSave();
  }, [syncSave]);

  const handlePreviewVoice = useCallback((towerId: TowerId) => {
    const sim = simRef.current!;
    sim.audio.unlock();
    sim.audio.playDinoVoice(towerId);
  }, []);

  const showGameplayCanvas =
    hud.phase === 'PLAYING' ||
    hud.phase === 'PAUSED' ||
    hud.phase === 'VICTORY' ||
    hud.phase === 'DEFEAT';

  return (
    <div ref={containerRef} className="app-root">
      <canvas
        ref={canvasRef}
        className={showGameplayCanvas ? 'game-canvas' : 'game-canvas hidden-canvas'}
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

      {hud.phase === 'TITLE' && (
        <TitleScreen
          save={save}
          onUnlockAudio={handleUnlockAudio}
          onSelectMode={handleSelectMode}
          onOpenTrophyCave={() => setTrophyOpen(true)}
          onToggleMute={handleToggleMute}
        />
      )}

      {hud.phase === 'MAP_SELECT' && (
        <MapSelect
          mode={hud.mode}
          save={save}
          onChangeMode={handleChangeMode}
          onSelectMap={handleSelectMap}
          onBack={() => simRef.current?.setPhase('TITLE')}
          onOpenTrophyCave={() => setTrophyOpen(true)}
        />
      )}

      {showGameplayCanvas && (
        <GameHUD
          hud={hud}
          onToggleSpeed={() => simRef.current?.toggleSpeed()}
          onToggleMute={handleToggleMute}
          onTogglePause={() => simRef.current?.togglePause()}
          onCallWaveEarly={() => simRef.current?.callWaveEarly()}
          onMegaRoar={() => simRef.current?.activateMegaRoar()}
          onBerryShower={() => simRef.current?.activateBerryShower()}
        />
      )}

      {hud.phase === 'PLAYING' && hud.selectedPad && (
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

      {(hud.phase === 'PAUSED' || hud.phase === 'VICTORY' || hud.phase === 'DEFEAT') && (
        <EndModal
          hud={hud}
          onResume={() => simRef.current?.togglePause()}
          onRestart={() => simRef.current?.startMap(hud.mapId, hud.mode)}
          onNextMap={(nextId) => simRef.current?.startMap(nextId, hud.mode)}
          onMapSelect={() => simRef.current?.setPhase('MAP_SELECT')}
          onOpenTrophyCave={() => setTrophyOpen(true)}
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
