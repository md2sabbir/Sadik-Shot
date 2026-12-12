import React from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  onToggleMute: () => void;
  onPause: () => void;
}

export const GameHud: React.FC<GameHudProps> = ({ hud, muted, onToggleMute, onPause }) => {
  const comfortLow = hud.comfort <= 30;

  return (
    <div className="pointer-events-none absolute inset-0 flex flex-col justify-between p-3">
      {/* Top HUD Cluster */}
      <div className="flex flex-col gap-2">
        {hud.mode === '1p' ? (
          <div className="flex items-start justify-between gap-2">
            {/* Comfort Meter & Level */}
            <div className="flex flex-col gap-1 min-w-0 flex-1 max-w-[205px] rounded-2xl bg-[#121735]/90 border-2 border-indigo-400/25 px-3 py-2 shadow-md">
              <div className="flex items-center justify-between text-[11px] font-extrabold tracking-wide">
                <span className="text-amber-200 uppercase">Sleep Comfort</span>
                <span
                  className={`tabular-nums ${
                    comfortLow ? 'text-rose-400' : 'text-emerald-300'
                  }`}
                >
                  {hud.comfort}%
                </span>
              </div>
              <div className="h-3 w-full overflow-hidden rounded-full bg-slate-950/90 border border-slate-700">
                <div
                  className={`h-full transition-all duration-150 ${
                    comfortLow
                      ? 'bg-rose-500'
                      : hud.comfort <= 60
                        ? 'bg-amber-400'
                        : 'bg-emerald-400'
                  }`}
                  style={{ width: `${Math.max(0, Math.min(100, hud.comfort))}%` }}
                />
              </div>
              <div className="text-[11px] font-semibold text-indigo-200 truncate">
                Lv {hud.level} · {hud.levelName} ({hud.levelProgress}/{hud.levelTarget})
              </div>
            </div>

            {/* Score & Controls */}
            <div className="flex items-start gap-1.5 shrink-0">
              <div className="flex flex-col items-end rounded-2xl bg-[#121735]/90 border-2 border-indigo-400/25 px-3 py-1.5 shadow-md">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                  Score
                </span>
                <span
                  aria-label={`Score ${hud.score}`}
                  className="font-display text-xl leading-none font-bold text-amber-300 tabular-nums"
                >
                  {hud.score.toLocaleString()}
                </span>
                {hud.combo >= 2 && (
                  <span className="text-[11px] font-extrabold text-orange-400 tabular-nums">
                    {hud.combo}x COMBO
                  </span>
                )}
              </div>

              <div className="pointer-events-auto flex flex-col gap-1.5">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPause();
                  }}
                  aria-label="Pause game"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#121735]/95 border-2 border-indigo-400/30 text-amber-100 hover:text-white shadow cursor-pointer"
                >
                  <Pause className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#121735]/95 border-2 border-indigo-400/30 text-amber-100 hover:text-white shadow cursor-pointer"
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        ) : (
          /* 2P DUEL SCOREBOARD */
          <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#121735]/95 border-2 border-indigo-400/30 px-3 py-2 shadow-lg">
            {/* Player 1 Red */}
            <div className="flex flex-col items-start min-w-[82px]">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-rose-400">
                P1 Red
              </span>
              <span
                aria-label={`Player 1 score ${hud.p1Score}`}
                className="font-display text-xl leading-tight font-bold text-white tabular-nums"
              >
                {hud.p1Score.toLocaleString()}
              </span>
              <span className="text-[10px] font-semibold text-rose-200/80 tabular-nums">
                {hud.p1Kills} hits
              </span>
            </div>

            {/* Timer Center */}
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                Duel Time
              </span>
              <span
                aria-label={`Time remaining ${hud.duelTimeRemaining} seconds`}
                className={`font-display text-2xl leading-none font-bold tabular-nums ${
                  hud.duelTimeRemaining <= 10 ? 'text-amber-300' : 'text-white'
                }`}
              >
                {hud.duelTimeRemaining}s
              </span>
            </div>

            {/* Player 2 Blue + Utility */}
            <div className="flex items-center gap-2">
              <div className="flex flex-col items-end min-w-[72px]">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-sky-400">
                  P2 Blue
                </span>
                <span
                  aria-label={`Player 2 score ${hud.p2Score}`}
                  className="font-display text-xl leading-tight font-bold text-white tabular-nums"
                >
                  {hud.p2Score.toLocaleString()}
                </span>
                <span className="text-[10px] font-semibold text-sky-200/80 tabular-nums">
                  {hud.p2Kills} hits
                </span>
              </div>

              <div className="pointer-events-auto flex flex-col gap-1">
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onPause();
                  }}
                  aria-label="Pause game"
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900/90 border border-indigo-400/30 text-amber-100 hover:text-white cursor-pointer"
                >
                  <Pause className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    onToggleMute();
                  }}
                  aria-label={muted ? 'Unmute sound' : 'Mute sound'}
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900/90 border border-indigo-400/30 text-amber-100 hover:text-white cursor-pointer"
                >
                  {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Swamp Boss Overhead Bar */}
        {hud.mode === '1p' && hud.bossActive && (
          <div className="mx-auto w-full max-w-[260px] rounded-xl bg-[#1b1236]/95 border-2 border-lime-400/50 px-3 py-1.5 shadow-md">
            <div className="flex items-center justify-between text-[11px] font-extrabold text-lime-300">
              <span>SWAMP BOSS</span>
              <span className="tabular-nums">
                {hud.bossHp}/{hud.bossMaxHp}
              </span>
            </div>
            <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-950">
              <div
                className="h-full bg-lime-400 transition-all duration-100"
                style={{ width: `${(hud.bossHp / Math.max(1, hud.bossMaxHp)) * 100}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Transient Level Banner */}
      {hud.levelBannerTimer > 0 && (
        <div className="mx-auto rounded-2xl bg-[#141a38]/95 border-2 border-amber-400 px-5 py-2.5 text-center shadow-xl">
          <p className="font-display text-lg font-bold tracking-wide text-amber-300">
            {hud.levelBannerText}
          </p>
        </div>
      )}

      {/* Subtle 2P Zone Hint at bottom corners */}
      {hud.mode === '2p' ? (
        <div className="flex items-center justify-between px-1 pb-1 text-[11px] font-extrabold tracking-wider opacity-85">
          <span className="text-rose-300 drop-shadow">P1 RED SHOTGUN</span>
          <span className="text-sky-300 drop-shadow">P2 BLUE SHOTGUN</span>
        </div>
      ) : (
        <div />
      )}
    </div>
  );
};
