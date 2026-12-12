export type GameMode = '1p' | '2p';
export type GamePhase = 'title' | 'playing' | 'paused' | 'gameover';

export type MosquitoKind = 'swooper' | 'zigzag' | 'tank' | 'boss';

export interface Mosquito {
  id: number;
  kind: MosquitoKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  speed: number;
  phaseOffset: number;
  age: number;
  wingPhase: number;
  hitFlashTimer: number;
  // Bite telegraph state (1P)
  telegraphTimer: number; // > 0 when winding up a bite near sleeper
  hasAttackToken: boolean;
  // KO spinning-away state
  dead: boolean;
  deadTimer: number;
  spinAngle: number;
  spinVel: number;
  // 2P Duel patrol target
  targetX: number;
  targetY: number;
}

export interface ShotgunState {
  active: boolean;
  player: 1 | 2;
  timer: number;
  duration: number;
  targetX: number;
  targetY: number;
  recoil: number;
  muzzleFlashTimer: number;
  smokeRadius: number;
  smokeAlpha: number;
  cockPhase: number; // 0..1 for 360-degree lever-spin reload animation
  spinDelayTimer: number; // delays 360 spin slightly so rapid double-taps chain cleanly
  spinAngle: number; // 0..2PI during reload spin
  reloadTriggered: boolean; // ensures reload SFX fires once right as spin reload starts
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
  maxLife: number;
  gravity: number;
  kind: 'splat' | 'smoke' | 'spark' | 'confetti' | 'shell' | 'zzz' | 'feather';
  rotation: number;
  rotSpeed: number;
  text?: string;
}

export interface FloatingCallout {
  active: boolean;
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  scale: number;
  life: number;
  maxLife: number;
}

export interface SleeperState {
  snoreCycle: number; // 0..1 continuous cycle
  snorePhase: 'inhale' | 'exhale';
  bubbleSize: number; // 0..1
  eyeCloseAmount: number; // 0 = real eyes open ("chay"), 1 = eyes closed ("chokh bondo")
  wokenByShotTimer: number; // > 0 when shotgun blast wakes the sleeper up!
  twitchTimer: number; // near-ear / gunshot jolt
  biteReactTimer: number; // bitten flinch
  nearDanger: boolean; // wide-eyed shocked warning when mosquito gets too close
  awake: boolean; // defeated/woken up
  zzzSpawnTimer: number;
}

export interface HudSnapshot {
  phase: GamePhase;
  mode: GameMode;
  level: 1 | 2 | 3;
  levelName: string;
  comfort: number; // 0..100
  score: number;
  bestScore: number;
  combo: number;
  maxCombo: number;
  kills: number;
  shotsFired: number;
  shotsHit: number;
  levelProgress: number; // kills in current level
  levelTarget: number;
  bossHp: number;
  bossMaxHp: number;
  bossActive: boolean;
  // 2P Duel
  duelTimeRemaining: number;
  p1Score: number;
  p2Score: number;
  p1Kills: number;
  p2Kills: number;
  victory: boolean;
  levelBannerTimer: number;
  levelBannerText: string;
}

export interface GameWorld {
  width: number;
  height: number;
  phase: GamePhase;
  mode: GameMode;
  level: 1 | 2 | 3;
  comfort: number;
  score: number;
  bestScore: number;
  combo: number;
  maxCombo: number;
  comboResetTimer: number;
  kills: number;
  levelKills: number;
  shotsFired: number;
  shotsHit: number;
  bossSpawnedInLevel3: boolean;
  bossDefeated: boolean;
  victory: boolean;
  duelTimeRemaining: number;
  p1Score: number;
  p2Score: number;
  p1Kills: number;
  p2Kills: number;
  p1Combo: number;
  p2Combo: number;
  spawnTimer: number;
  nextMosquitoId: number;
  mosquitoes: Mosquito[];
  shotguns: [ShotgunState, ShotgunState];
  particles: Particle[];
  callouts: FloatingCallout[];
  sleeper: SleeperState;
  hitstopTimer: number;
  shakeTrauma: number;
  levelBannerTimer: number;
  levelBannerText: string;
  elapsedTime: number;
  // Audio triggers emitted per step so App/Audio can play SFX cleanly
  pendingEvents: GameAudioEvent[];
}

export type GameAudioEvent =
  | { type: 'snore_inhale' }
  | { type: 'snore_exhale' }
  | { type: 'shotgun'; player: 1 | 2; nearEar: boolean }
  | { type: 'shotgun_reload'; player: 1 | 2 }
  | { type: 'splat'; combo: number; isBoss: boolean }
  | { type: 'armor_clang' }
  | { type: 'bite'; comfortAfter: number }
  | { type: 'level_up'; level: number }
  | { type: 'victory' }
  | { type: 'gameover' };
