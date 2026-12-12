import React from 'react';
import { Shield, Swords, Volume2, VolumeX } from 'lucide-react';
import type { GameMode } from '../game/types';

interface TitleOverlayProps {
  mode: GameMode;
  bestScore: number;
  muted: boolean;
  onSelectMode: (mode: GameMode) => void;
  onStart: () => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  mode,
  bestScore,
  muted,
  onSelectMode,
  onStart,
  onToggleMute,
}) => {
  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between px-4 pt-4 pb-5">
      {/* Top Row: Sleek Mode Toggle + Mute */}
      <div className="pointer-events-auto flex items-center justify-between gap-2">
        <div
          role="group"
          aria-label="Game Mode"
          className="flex items-center rounded-full bg-[#131936]/95 p-1 border-2 border-indigo-400/30 shadow-lg"
        >
          <button
            type="button"
            onClick={() => onSelectMode('1p')}
            aria-pressed={mode === '1p'}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
              mode === '1p'
                ? 'bg-amber-400 text-slate-950 shadow-sm'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            <Shield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>1P GUARD</span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('2p')}
            aria-pressed={mode === '2p'}
            className={`flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold tracking-wide whitespace-nowrap transition-colors cursor-pointer ${
              mode === '2p'
                ? 'bg-sky-400 text-slate-950 shadow-sm'
                : 'text-indigo-200 hover:text-white'
            }`}
          >
            <Swords className="w-3.5 h-3.5" aria-hidden="true" />
            <span>2P DUEL</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Unmute sound' : 'Mute sound'}
          className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#131936]/95 border-2 border-indigo-400/30 text-amber-200 hover:text-white shadow-lg cursor-pointer"
        >
          {muted ? <VolumeX className="w-5 h-5" /> : <Volume2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Upper Title Emblem Lockup */}
      <div className="flex flex-col items-center text-center mt-2">
        <div className="relative inline-flex flex-col items-center">
          <svg
            viewBox="0 0 320 112"
            className="w-[295px] h-auto drop-shadow-[0_6px_0_rgba(15,23,42,0.9)]"
            aria-hidden="true"
          >
            <rect
              x="16"
              y="62"
              width="288"
              height="40"
              rx="14"
              fill="#92400e"
              stroke="#1e1b4b"
              strokeWidth="4"
            />
            <rect x="24" y="67" width="272" height="10" rx="5" fill="#b45309" opacity="0.65" />
            <text
              x="160"
              y="40"
              textAnchor="middle"
              fill="#fde047"
              stroke="#181326"
              strokeWidth="8"
              paintOrder="stroke fill"
              style={{
                fontFamily: 'Fredoka, sans-serif',
                fontWeight: 700,
                fontSize: '33px',
                letterSpacing: '0.5px',
              }}
            >
              MOSQUITO HUNTER
            </text>
            <text
              x="160"
              y="89"
              textAnchor="middle"
              fill="#fef3c7"
              stroke="#181326"
              strokeWidth="4"
              paintOrder="stroke fill"
              style={{
                fontFamily: 'Fredoka, sans-serif',
                fontWeight: 700,
                fontSize: '20px',
                letterSpacing: '1.2px',
              }}
            >
              M1887 SLEEP GUARD
            </text>
          </svg>
          <h1 className="sr-only">Mosquito Hunter: M1887 Sleep Guard</h1>
        </div>

        <p className="mt-1.5 text-xs font-semibold text-amber-100/90 drop-shadow">
          {mode === '1p'
            ? '3 Levels · Guard the sleeper with your M1887'
            : '45s Same-Screen Hunt · Red P1 vs Blue P2'}
          {bestScore > 0 ? ` · Best ${bestScore.toLocaleString()}` : ''}
        </p>
      </div>

      {/* Spacer leaving the sleeping character, pillow & snore bubble clearly framed */}
      <div className="flex-1" />

      {/* Bottom Action Cluster */}
      <div className="pointer-events-auto -mx-4 -mb-5 flex flex-col items-center gap-2.5 bg-gradient-to-t from-[#090d1f] via-[#090d1f]/90 to-transparent px-4 pt-8 pb-5">
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="btn-3d-amber w-full max-w-[280px] rounded-2xl bg-amber-400 hover:bg-amber-300 border-[3px] border-[#181326] py-3.5 font-display text-2xl font-bold tracking-wider text-[#181326] uppercase cursor-pointer"
        >
          PLAY
        </button>

        <p className="text-[11px] font-semibold text-indigo-100 text-center">
          {mode === '1p'
            ? 'Tap mosquitoes to blast · Double-tap M1887 combo'
            : 'Left side = P1 Red M1887 · Right side = P2 Blue M1887'}
        </p>
      </div>
    </div>
  );
};
