import React, { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { GameOverModal, PauseModal } from './components/GameModals';
import { TitleOverlay } from './components/TitleOverlay';
import { SoundEngine } from './game/audio';
import {
  createInitialWorld,
  fireShotgunAt,
  getClosestMosquitoDistanceToEar,
  getHudSnapshot,
  startNewMatch,
  stepWorld,
} from './game/engine';
import { renderWorld } from './game/renderer';
import { loadEmbeddedSleeperFace } from './game/sleeperFace';
import type { GameMode, GamePhase, GameWorld, HudSnapshot } from './game/types';

const BEST_SCORE_KEY = 'mosquito_hunter_best_score_v1';

function loadBestScore(): number {
  try {
    const raw = localStorage.getItem(BEST_SCORE_KEY);
    const parsed = raw ? Number.parseInt(raw, 10) : 0;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch {
    return 0;
  }
}

function saveBestScore(score: number): void {
  try {
    localStorage.setItem(BEST_SCORE_KEY, String(Math.round(score)));
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const frameRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef<SoundEngine | null>(null);
  const customFaceImgRef = useRef<HTMLCanvasElement | HTMLImageElement | null>(null);

  const initialBest = loadBestScore();
  const worldRef = useRef<GameWorld>(createInitialWorld(430, 760, '1p', initialBest, 'title'));

  const [mode, setMode] = useState<GameMode>('1p');
  const [phase, setPhase] = useState<GamePhase>('title');
  const [muted, setMuted] = useState(false);
  const [hud, setHud] = useState<HudSnapshot>(() => getHudSnapshot(worldRef.current));

  useEffect(() => {
    return loadEmbeddedSleeperFace((faceCanvas) => {
      customFaceImgRef.current = faceCanvas;
    });
  }, []);

  const syncHudFromWorld = useCallback(() => {
    const next = getHudSnapshot(worldRef.current);
    setHud((prev) => {
      if (
        prev.phase === next.phase &&
        prev.mode === next.mode &&
        prev.level === next.level &&
        prev.comfort === next.comfort &&
        prev.score === next.score &&
        prev.bestScore === next.bestScore &&
        prev.combo === next.combo &&
        prev.levelProgress === next.levelProgress &&
        prev.bossHp === next.bossHp &&
        prev.bossActive === next.bossActive &&
        prev.duelTimeRemaining === next.duelTimeRemaining &&
        prev.p1Score === next.p1Score &&
        prev.p2Score === next.p2Score &&
        prev.p1Kills === next.p1Kills &&
        prev.p2Kills === next.p2Kills &&
        prev.victory === next.victory &&
        Math.ceil(prev.levelBannerTimer) === Math.ceil(next.levelBannerTimer)
      ) {
        return prev;
      }
      return next;
    });
    setPhase((prevPhase) => (prevPhase === next.phase ? prevPhase : next.phase));
  }, []);

  // Sync document.body.dataset.state for testability & state clarity
  useEffect(() => {
    document.body.dataset.state = phase;
  }, [phase]);

  const handleStart = useCallback(() => {
    soundRef.current?.unlock();
    const activeButton = document.activeElement as HTMLElement | null;
    activeButton?.blur?.();

    const world = worldRef.current;
    startNewMatch(world, mode);
    setPhase('playing');
    setHud(getHudSnapshot(world));
    canvasRef.current?.focus();
  }, [mode]);

  const handleSelectMode = useCallback((nextMode: GameMode) => {
    soundRef.current?.unlock();
    setMode(nextMode);
    worldRef.current.mode = nextMode;
    setHud(getHudSnapshot(worldRef.current));
  }, []);

  const handlePause = useCallback(() => {
    const world = worldRef.current;
    if (world.phase === 'playing') {
      world.phase = 'paused';
      soundRef.current?.updateMosquitoBuzz(false, Infinity);
      setPhase('paused');
      setHud(getHudSnapshot(world));
    }
  }, []);

  const handleResume = useCallback(() => {
    soundRef.current?.unlock();
    const world = worldRef.current;
    if (world.phase === 'paused') {
      world.phase = 'playing';
      setPhase('playing');
      setHud(getHudSnapshot(world));
      canvasRef.current?.focus();
    }
  }, []);

  const handleQuitToTitle = useCallback(() => {
    const world = worldRef.current;
    const fresh = createInitialWorld(
      world.width,
      world.height,
      mode,
      Math.max(world.bestScore, loadBestScore()),
      'title',
    );
    Object.assign(world, fresh);
    soundRef.current?.updateMosquitoBuzz(false, Infinity);
    setPhase('title');
    setHud(getHudSnapshot(world));
  }, [mode]);

  const handleToggleMute = useCallback(() => {
    soundRef.current?.unlock();
    setMuted((prev) => {
      const next = !prev;
      soundRef.current?.setMuted(next);
      return next;
    });
  }, []);

  // Support ?autostart=1 (& optional ?mode=2p)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const paramMode = params.get('mode') === '2p' ? '2p' : '1p';
    if (paramMode === '2p') {
      setMode('2p');
      worldRef.current.mode = '2p';
    }
    if (params.get('autostart') === '1') {
      startNewMatch(worldRef.current, paramMode);
      setPhase('playing');
      setHud(getHudSnapshot(worldRef.current));
    }
  }, []);

  // Keyboard shortcuts (Enter/Space on Title, Esc/P for Pause, M for Mute)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const currentPhase = worldRef.current.phase;
      if (currentPhase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
        // Only trigger if not focused on another control button
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag !== 'BUTTON' && tag !== 'INPUT') {
          e.preventDefault();
          handleStart();
        }
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (currentPhase === 'playing') {
          e.preventDefault();
          handlePause();
        } else if (currentPhase === 'paused') {
          e.preventDefault();
          handleResume();
        }
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        handleToggleMute();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handlePause, handleResume, handleStart, handleToggleMute]);

  // Mount Canvas, ResizeObserver, SoundEngine & 60Hz animation loop once
  useEffect(() => {
    const sound = new SoundEngine();
    soundRef.current = sound;

    const frameEl = frameRef.current;
    const canvas = canvasRef.current;
    if (!frameEl || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const updateCanvasSize = () => {
      const rect = frameEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const logicalW = 430;
      const logicalH = Math.max(620, Math.min(920, Math.round(430 * (rect.height / rect.width))));

      canvas.width = Math.round(logicalW * dpr);
      canvas.height = Math.round(logicalH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      worldRef.current.width = logicalW;
      worldRef.current.height = logicalH;
    };

    updateCanvasSize();
    const ro = new ResizeObserver(updateCanvasSize);
    ro.observe(frameEl);

    let rafId = 0;
    let lastTime = performance.now();
    let lastBestSaved = worldRef.current.bestScore;

    const tick = (now: number) => {
      const dt = (now - lastTime) / 1000;
      lastTime = now;

      const world = worldRef.current;
      stepWorld(world, dt);

      if (world.bestScore > lastBestSaved) {
        lastBestSaved = world.bestScore;
        saveBestScore(lastBestSaved);
      }

      // Process Web Audio events & dynamic mosquito buzz
      sound.processEvents(world.pendingEvents);
      const anyAliveMosquito = world.mosquitoes.some((m) => !m.dead);
      const buzzActive = world.phase === 'playing' && anyAliveMosquito;
      const closestDist = buzzActive ? getClosestMosquitoDistanceToEar(world) : Infinity;
      sound.updateMosquitoBuzz(buzzActive, closestDist);

      renderWorld(ctx, world, customFaceImgRef.current);
      syncHudFromWorld();

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      sound.dispose();
    };
  }, [syncHudFromWorld]);

  // Unified pointer-to-world tap handler for M1887 Shotgun blast
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const world = worldRef.current;
    if (world.phase !== 'playing') return;

    soundRef.current?.unlock();

    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const worldX = ((e.clientX - rect.left) / rect.width) * world.width;
    const worldY = ((e.clientY - rect.top) / rect.height) * world.height;

    fireShotgunAt(world, worldX, worldY);
    syncHudFromWorld();
  };

  return (
    <main className="flex h-[100dvh] w-full items-center justify-center bg-[#070a17] select-none">
      {/* Mobile Portrait Arcade Frame (max-width: 430px, 100dvh) */}
      <div
        ref={frameRef}
        data-testid="game-frame"
        className="relative h-[100dvh] w-full max-w-[430px] overflow-hidden bg-[#101733] shadow-[0_0_60px_rgba(0,0,0,0.85)] sm:border-x-2 sm:border-indigo-950"
      >
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          tabIndex={0}
          onPointerDown={handleCanvasPointerDown}
          className="block h-full w-full cursor-crosshair outline-none touch-none"
        />

        {phase === 'title' && (
          <TitleOverlay
            mode={mode}
            bestScore={hud.bestScore}
            muted={muted}
            onSelectMode={handleSelectMode}
            onStart={handleStart}
            onToggleMute={handleToggleMute}
          />
        )}

        {(phase === 'playing' || phase === 'paused') && (
          <GameHud
            hud={hud}
            muted={muted}
            onToggleMute={handleToggleMute}
            onPause={handlePause}
          />
        )}

        {phase === 'paused' && (
          <PauseModal
            onResume={handleResume}
            onRestart={handleStart}
            onQuitToTitle={handleQuitToTitle}
          />
        )}

        {phase === 'gameover' && (
          <GameOverModal
            hud={hud}
            onPlayAgain={handleStart}
            onQuitToTitle={handleQuitToTitle}
          />
        )}
      </div>
    </main>
  );
}
