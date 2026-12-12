import React from 'react';
import { Home, Play, RotateCcw, Trophy } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface PauseModalProps {
  onResume: () => void;
  onRestart: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  onResume,
  onRestart,
  onQuitToTitle,
}) => {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-title"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#090d1f]/80 p-5"
    >
      <div className="w-full max-w-[320px] rounded-3xl bg-[#181f44] border-[3px] border-amber-300/60 p-6 text-center shadow-2xl">
        <h2
          id="pause-title"
          className="font-display text-3xl font-bold text-amber-300 tracking-wide"
        >
          PAUSED
        </h2>
        <p className="mt-1 text-xs font-medium text-indigo-200">
          Mosquitoes are frozen mid-buzz.
        </p>

        <div className="mt-5 flex flex-col gap-3">
          <button
            type="button"
            onClick={onResume}
            className="btn-3d-emerald flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 border-2 border-[#181326] py-3 font-display text-lg font-bold text-[#181326] cursor-pointer"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>RESUME</span>
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="btn-3d-indigo flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 hover:bg-indigo-500 border-2 border-indigo-300/50 py-2.5 font-display text-base font-bold text-white cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
            <span>RESTART</span>
          </button>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-bold text-indigo-200 hover:text-white cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    </div>
  );
};

interface GameOverModalProps {
  hud: HudSnapshot;
  onPlayAgain: () => void;
  onQuitToTitle: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  hud,
  onPlayAgain,
  onQuitToTitle,
}) => {
  const accuracy =
    hud.shotsFired > 0 ? Math.round((hud.shotsHit / hud.shotsFired) * 100) : 0;

  let heading = 'WOKE UP!';
  let subtitle = `Bitten awake on Level ${hud.level} (${hud.levelName})`;
  let accentClass = 'text-rose-400';

  if (hud.mode === '2p') {
    if (hud.p1Score > hud.p2Score) {
      heading = 'P1 RED WINS!';
      subtitle = 'Ultimate Mosquito Hunter';
      accentClass = 'text-rose-400';
    } else if (hud.p2Score > hud.p1Score) {
      heading = 'P2 BLUE WINS!';
      subtitle = 'Ultimate Mosquito Hunter';
      accentClass = 'text-sky-400';
    } else {
      heading = 'TIE HUNT!';
      subtitle = 'Both hunters matched shot for shot';
      accentClass = 'text-amber-300';
    }
  } else if (hud.victory) {
    heading = 'SLEEP SAVED!';
    subtitle = 'Swamp Boss defeated · Peaceful dreams';
    accentClass = 'text-emerald-300';
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="gameover-title"
      className="absolute inset-0 z-20 flex items-center justify-center bg-[#090d1f]/80 p-5"
    >
      <div className="w-full max-w-[340px] rounded-3xl bg-[#181f44] border-[3px] border-amber-300/70 p-6 text-center shadow-2xl">
        {hud.victory && (
          <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 border-2 border-amber-300/50 text-amber-300">
            <Trophy className="w-6 h-6" aria-hidden="true" />
          </div>
        )}

        <h2
          id="gameover-title"
          className={`font-display text-3xl font-bold tracking-wide ${accentClass}`}
        >
          {heading}
        </h2>
        <p className="mt-1 text-xs font-semibold text-indigo-200">{subtitle}</p>

        {hud.mode === '1p' ? (
          <div className="mt-4 grid grid-cols-2 gap-2.5 text-left">
            <div className="rounded-2xl bg-[#111633] border border-indigo-400/25 p-3">
              <div className="text-[10px] font-bold uppercase text-indigo-300">Score</div>
              <div className="font-display text-xl font-bold text-amber-300 tabular-nums">
                {hud.score.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl bg-[#111633] border border-indigo-400/25 p-3">
              <div className="text-[10px] font-bold uppercase text-indigo-300">Best</div>
              <div className="font-display text-xl font-bold text-white tabular-nums">
                {hud.bestScore.toLocaleString()}
              </div>
            </div>
            <div className="rounded-2xl bg-[#111633] border border-indigo-400/25 p-3">
              <div className="text-[10px] font-bold uppercase text-indigo-300">Max Combo</div>
              <div className="font-display text-lg font-bold text-orange-300 tabular-nums">
                {hud.maxCombo}x
              </div>
            </div>
            <div className="rounded-2xl bg-[#111633] border border-indigo-400/25 p-3">
              <div className="text-[10px] font-bold uppercase text-indigo-300">Accuracy</div>
              <div className="font-display text-lg font-bold text-emerald-300 tabular-nums">
                {accuracy}%
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-2 gap-2.5 text-left">
            <div className="rounded-2xl bg-[#111633] border-2 border-rose-400/40 p-3">
              <div className="text-[10px] font-extrabold uppercase text-rose-300">
                P1 Red M1887
              </div>
              <div className="font-display text-2xl font-bold text-white tabular-nums">
                {hud.p1Score.toLocaleString()}
              </div>
              <div className="text-xs font-semibold text-rose-200/80 tabular-nums">
                {hud.p1Kills} splats
              </div>
            </div>
            <div className="rounded-2xl bg-[#111633] border-2 border-sky-400/40 p-3">
              <div className="text-[10px] font-extrabold uppercase text-sky-300">
                P2 Blue M1887
              </div>
              <div className="font-display text-2xl font-bold text-white tabular-nums">
                {hud.p2Score.toLocaleString()}
              </div>
              <div className="text-xs font-semibold text-sky-200/80 tabular-nums">
                {hud.p2Kills} splats
              </div>
            </div>
          </div>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="btn-3d-amber flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 border-[3px] border-[#181326] py-3 font-display text-xl font-bold text-[#181326] uppercase cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            <span>PLAY AGAIN</span>
          </button>

          <button
            type="button"
            onClick={onQuitToTitle}
            className="flex items-center justify-center gap-2 rounded-xl py-2 text-sm font-bold text-indigo-200 hover:text-white cursor-pointer"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Home Screen</span>
          </button>
        </div>
      </div>
    </div>
  );
};
