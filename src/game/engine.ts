import type {
  FloatingCallout,
  GameMode,
  GamePhase,
  GameWorld,
  HudSnapshot,
  Mosquito,
  MosquitoKind,
  Particle,
  ShotgunState,
} from './types';

export const DUEL_DURATION_SECONDS = 45;
export const SHOTGUN_SPREAD_RADIUS = 50;
export const NEAR_EAR_RADIUS = 115;
export const MAX_PARTICLES = 180;
export const MAX_CALLOUTS = 24;
export const BITE_TELEGRAPH_DURATION = 0.45;
export const MAX_ATTACK_TOKENS = 3;

export interface LevelConfig {
  level: 1 | 2 | 3;
  name: string;
  targetKills: number;
  spawnInterval: number;
  maxActive: number;
  baseSpeed: number;
  weights: Record<Exclude<MosquitoKind, 'boss'>, number>;
}

export const LEVEL_CONFIGS: Record<1 | 2 | 3, LevelConfig> = {
  1: {
    level: 1,
    name: 'Peaceful Night',
    targetKills: 12,
    spawnInterval: 1.25,
    maxActive: 4,
    baseSpeed: 62,
    weights: { swooper: 0.72, zigzag: 0.28, tank: 0 },
  },
  2: {
    level: 2,
    name: 'Summer Heat',
    targetKills: 18,
    spawnInterval: 0.85,
    maxActive: 7,
    baseSpeed: 98,
    weights: { swooper: 0.42, zigzag: 0.36, tank: 0.22 },
  },
  3: {
    level: 3,
    name: 'Swamp Boss Invasion',
    targetKills: 22,
    spawnInterval: 0.72,
    maxActive: 8,
    baseSpeed: 112,
    weights: { swooper: 0.32, zigzag: 0.38, tank: 0.3 },
  },
};

export function getSleeperAnchor(
  width: number,
  height: number,
  mode: GameMode,
  phase: GamePhase = 'playing',
) {
  const headY =
    phase === 'title' ? height * 0.57 : mode === '1p' ? height * 0.73 : height * 0.80;
  return {
    headX: width * 0.5,
    headY,
    earX: width * 0.5 + 32,
    earY: headY - 4,
    biteRadius: 42,
  };
}

function createShotgun(player: 1 | 2): ShotgunState {
  return {
    active: false,
    player,
    timer: 0,
    duration: 0.68,
    targetX: 215,
    targetY: 320,
    recoil: 0,
    muzzleFlashTimer: 0,
    smokeRadius: 0,
    smokeAlpha: 0,
    cockPhase: 0,
    spinDelayTimer: 0,
    spinAngle: 0,
    reloadTriggered: false,
  };
}

function createParticlePool(): Particle[] {
  return Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4,
    color: '#ffffff',
    alpha: 0,
    life: 0,
    maxLife: 1,
    gravity: 0,
    kind: 'splat',
    rotation: 0,
    rotSpeed: 0,
  }));
}

function createCalloutPool(): FloatingCallout[] {
  return Array.from({ length: MAX_CALLOUTS }, () => ({
    active: false,
    x: 0,
    y: 0,
    vy: -40,
    text: '',
    color: '#ffffff',
    scale: 1,
    life: 0,
    maxLife: 0.7,
  }));
}

export function createInitialWorld(
  width = 430,
  height = 760,
  mode: GameMode = '1p',
  bestScore = 0,
  phase: GamePhase = 'title',
): GameWorld {
  return {
    width,
    height,
    phase,
    mode,
    level: 1,
    comfort: 100,
    score: 0,
    bestScore,
    combo: 0,
    maxCombo: 0,
    comboResetTimer: 0,
    kills: 0,
    levelKills: 0,
    shotsFired: 0,
    shotsHit: 0,
    bossSpawnedInLevel3: false,
    bossDefeated: false,
    victory: false,
    duelTimeRemaining: DUEL_DURATION_SECONDS,
    p1Score: 0,
    p2Score: 0,
    p1Kills: 0,
    p2Kills: 0,
    p1Combo: 0,
    p2Combo: 0,
    spawnTimer: 0.6,
    nextMosquitoId: 1,
    mosquitoes: [],
    shotguns: [createShotgun(1), createShotgun(2)],
    particles: createParticlePool(),
    callouts: createCalloutPool(),
    sleeper: {
      snoreCycle: 0,
      snorePhase: 'inhale',
      bubbleSize: 0.15,
      eyeCloseAmount: 1,
      wokenByShotTimer: 0,
      twitchTimer: 0,
      biteReactTimer: 0,
      nearDanger: false,
      awake: false,
      zzzSpawnTimer: 0.8,
    },
    hitstopTimer: 0,
    shakeTrauma: 0,
    levelBannerTimer: phase === 'playing' && mode === '1p' ? 2.1 : 0,
    levelBannerText: mode === '1p' ? 'LEVEL 1 · PEACEFUL NIGHT' : '2P DUEL · 45s HUNT!',
    elapsedTime: 0,
    pendingEvents: [],
  };
}

export function startNewMatch(world: GameWorld, mode: GameMode): void {
  const best = world.bestScore;
  const w = world.width;
  const h = world.height;
  const fresh = createInitialWorld(w, h, mode, best, 'playing');
  Object.assign(world, fresh);
  // Spawn 2 initial mosquitoes gracefully at top corners so gameplay feels alive right away
  // while guaranteeing the sleeper survives the first few seconds without input.
  spawnMosquito(world, 'swooper', 0.22);
  spawnMosquito(world, mode === '2p' ? 'zigzag' : 'swooper', 0.78);
}

export function spawnParticle(
  world: GameWorld,
  config: Omit<Particle, 'active' | 'life'>,
): void {
  for (let i = 0; i < world.particles.length; i++) {
    const p = world.particles[i];
    if (!p.active) {
      Object.assign(p, config, { active: true, life: config.maxLife });
      return;
    }
  }
  // Overwrite oldest slot if pool saturated
  const p = world.particles[Math.floor(Math.random() * world.particles.length)];
  Object.assign(p, config, { active: true, life: config.maxLife });
}

export function spawnCallout(
  world: GameWorld,
  x: number,
  y: number,
  text: string,
  color: string,
  scale = 1,
): void {
  for (let i = 0; i < world.callouts.length; i++) {
    const c = world.callouts[i];
    if (!c.active) {
      c.active = true;
      c.x = Math.max(54, Math.min(world.width - 54, x));
      c.y = Math.max(96, y);
      c.vy = -52;
      c.text = text;
      c.color = color;
      c.scale = scale;
      c.life = 0.72;
      c.maxLife = 0.72;
      return;
    }
  }
}

export function pickMosquitoKind(level: 1 | 2 | 3, rand = Math.random()): MosquitoKind {
  const cfg = LEVEL_CONFIGS[level];
  const { swooper, zigzag, tank } = cfg.weights;
  if (rand < swooper) return 'swooper';
  if (tank <= 0 || rand < swooper + zigzag) return 'zigzag';
  return 'tank';
}

export function spawnMosquito(
  world: GameWorld,
  kind: MosquitoKind,
  horizontalRatio = 0.1 + Math.random() * 0.8,
): Mosquito {
  const cfg = LEVEL_CONFIGS[world.level];
  const x = Math.max(32, Math.min(world.width - 32, horizontalRatio * world.width));
  const y = kind === 'boss' ? -45 : 70 + Math.random() * 55;
  const speedScale = world.mode === '2p' ? 1.15 : 1;

  let hp = 1;
  let radius = 22;
  let speed = cfg.baseSpeed * speedScale;

  if (kind === 'zigzag') {
    radius = 20;
    speed = cfg.baseSpeed * 1.25 * speedScale;
  } else if (kind === 'tank') {
    hp = 2;
    radius = 27;
    speed = cfg.baseSpeed * 0.72 * speedScale;
  } else if (kind === 'boss') {
    hp = 6;
    radius = 44;
    speed = 76;
  }

  const m: Mosquito = {
    id: world.nextMosquitoId++,
    kind,
    x,
    y: y < 70 ? 78 : y,
    vx: (Math.random() - 0.5) * 40,
    vy: 20,
    radius,
    hp,
    maxHp: hp,
    speed,
    phaseOffset: Math.random() * Math.PI * 2,
    age: 0,
    wingPhase: Math.random() * Math.PI * 2,
    hitFlashTimer: 0,
    telegraphTimer: 0,
    hasAttackToken: false,
    dead: false,
    deadTimer: 0,
    spinAngle: 0,
    spinVel: 0,
    targetX: 48 + Math.random() * (world.width - 96),
    targetY: 120 + Math.random() * (world.height * 0.45),
  };
  world.mosquitoes.push(m);
  return m;
}

export function attributeDuelPlayer(x: number, width: number): 1 | 2 {
  return x < width * 0.5 ? 1 : 2;
}

export function isShotNearSleeperEar(
  x: number,
  y: number,
  world: Pick<GameWorld, 'width' | 'height' | 'mode'>,
): boolean {
  const { earX, earY, headX, headY } = getSleeperAnchor(world.width, world.height, world.mode);
  const dEar = Math.hypot(x - earX, y - earY);
  const dHead = Math.hypot(x - headX, y - headY);
  return Math.min(dEar, dHead) <= NEAR_EAR_RADIUS;
}

export function fireShotgunAt(
  world: GameWorld,
  tapX: number,
  tapY: number,
): { player: 1 | 2; hits: number; kills: number; nearEar: boolean } {
  if (world.phase !== 'playing') {
    return { player: 1, hits: 0, kills: 0, nearEar: false };
  }

  const player: 1 | 2 = world.mode === '2p' ? attributeDuelPlayer(tapX, world.width) : 1;
  const gun = world.shotguns[player === 1 ? 0 : 1];

  gun.active = true;
  gun.player = player;
  gun.timer = gun.duration;
  gun.targetX = tapX;
  gun.targetY = tapY;
  gun.recoil = 1;
  gun.muzzleFlashTimer = 0.14;
  gun.smokeRadius = 10;
  gun.smokeAlpha = 0.92;
  gun.cockPhase = 0;
  gun.spinDelayTimer = 0.22;
  gun.spinAngle = 0;
  gun.reloadTriggered = false;

  world.shotsFired += 1;
  world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.45);

  const nearEar = isShotNearSleeperEar(tapX, tapY, world);
  const wasSleeping = world.sleeper.wokenByShotTimer <= 0.2;
  if (!world.sleeper.awake) {
    // Any shotgun blast immediately wakes the sleeper up from his sleep!
    world.sleeper.wokenByShotTimer = 1.95;
    world.sleeper.bubbleSize = 0;
    world.sleeper.eyeCloseAmount = 0;
    world.sleeper.twitchTimer = nearEar ? 0.45 : 0.28;

    if (wasSleeping) {
      const anchor = getSleeperAnchor(world.width, world.height, world.mode, world.phase);
      const wakeLines = ['MY SLEEP?!', 'WHO SHOT?!', 'AARGH?!'];
      const msg = wakeLines[world.shotsFired % wakeLines.length];
      spawnCallout(world, anchor.headX, anchor.headY - 78, msg, '#fef08a', 0.98);
    }
  }

  world.pendingEvents.push({ type: 'shotgun', player, nearEar });

  // Eject brass shell casing from gun origin
  const gunOriginX =
    world.mode === '2p'
      ? player === 1
        ? world.width * 0.25
        : world.width * 0.75
      : world.width * 0.56;
  const gunOriginY = world.height - 46;

  spawnParticle(world, {
    x: gunOriginX + (player === 1 ? 18 : -18),
    y: gunOriginY - 22,
    vx: (player === 1 ? 1 : -1) * (85 + Math.random() * 55),
    vy: -190 - Math.random() * 60,
    size: 6,
    color: '#fbbf24',
    alpha: 1,
    maxLife: 0.7,
    gravity: 540,
    kind: 'shell',
    rotation: 0,
    rotSpeed: (player === 1 ? 1 : -1) * 14,
  });

  // Muzzle smoke + pellet sparks at tap site
  for (let i = 0; i < 8; i++) {
    const angle = (Math.PI * 2 * i) / 8 + Math.random() * 0.4;
    const spd = 40 + Math.random() * 110;
    spawnParticle(world, {
      x: tapX,
      y: tapY,
      vx: Math.cos(angle) * spd,
      vy: Math.sin(angle) * spd,
      size: 5 + Math.random() * 6,
      color: i % 2 === 0 ? '#fde68a' : '#e2e8f0',
      alpha: 0.9,
      maxLife: 0.28 + Math.random() * 0.14,
      gravity: -20,
      kind: i % 2 === 0 ? 'spark' : 'smoke',
      rotation: Math.random() * 6,
      rotSpeed: 2,
    });
  }

  let hits = 0;
  let kills = 0;

  for (const m of world.mosquitoes) {
    if (m.dead) continue;
    const dist = Math.hypot(m.x - tapX, m.y - tapY);
    if (dist <= m.radius + SHOTGUN_SPREAD_RADIUS) {
      hits += 1;
      m.hp -= 1;
      m.hitFlashTimer = 0.09;
      m.telegraphTimer = 0;
      m.hasAttackToken = false;

      if (m.hp <= 0) {
        kills += 1;
        m.dead = true;
        m.deadTimer = 0.45;
        m.vx = (m.x - tapX) * 4 + (Math.random() - 0.5) * 160;
        m.vy = -220 - Math.random() * 120;
        m.spinVel = (Math.random() > 0.5 ? 1 : -1) * 18;

        if (m.kind === 'boss') {
          world.bossDefeated = true;
        }

        const isHeadshot = dist <= m.radius * 0.9;
        handleMosquitoKill(world, m, player, isHeadshot);
      } else {
        // Knockback armored tank or boss
        const pushAngle = Math.atan2(m.y - tapY, m.x - tapX);
        m.x += Math.cos(pushAngle) * 26;
        m.y += Math.sin(pushAngle) * 26 - 18;
        world.pendingEvents.push({ type: 'armor_clang' });
        spawnCallout(world, m.x, m.y - 24, `CLANG! (${m.hp})`, '#93c5fd', 0.92);
      }
    }
  }

  if (hits > 0) {
    world.shotsHit += 1;
    world.hitstopTimer = Math.max(world.hitstopTimer, kills > 0 ? 0.042 : 0.02);
  } else {
    // Missed shot resets combo gently
    if (world.mode === '1p') {
      world.combo = 0;
    } else if (player === 1) {
      world.p1Combo = 0;
    } else {
      world.p2Combo = 0;
    }
  }

  return { player, hits, kills, nearEar };
}

function handleMosquitoKill(
  world: GameWorld,
  m: Mosquito,
  player: 1 | 2,
  isHeadshot = false,
): void {
  const basePoints = m.kind === 'boss' ? 800 : m.kind === 'tank' ? 200 : m.kind === 'zigzag' ? 130 : 100;

  if (world.mode === '1p') {
    world.combo += 1;
    world.maxCombo = Math.max(world.maxCombo, world.combo);
    world.comboResetTimer = 2.6;
    const multiplier = Math.min(5, 1 + Math.floor((world.combo - 1) / 2));
    const bonus = isHeadshot ? 50 : 0;
    const pts = basePoints * multiplier + bonus;
    world.score += pts;
    world.bestScore = Math.max(world.bestScore, world.score);
    world.kills += 1;
    world.levelKills += 1;

    const label =
      m.kind === 'boss'
        ? `SWAMP BOSS SPLAT! +${pts}`
        : isHeadshot
          ? world.combo >= 2
            ? `HEADSHOT ${world.combo}x! +${pts}`
            : `HEADSHOT! +${pts}`
          : world.combo >= 2
            ? `${world.combo}x COMBO! +${pts}`
            : `SPLAT! +${pts}`;
    spawnCallout(
      world,
      m.x,
      m.y - 16,
      label,
      m.kind === 'boss' || isHeadshot ? '#fde047' : world.combo >= 3 ? '#fb923c' : '#86efac',
      m.kind === 'boss' ? 1.3 : isHeadshot || world.combo >= 3 ? 1.15 : 1,
    );
    world.pendingEvents.push({ type: 'splat', combo: world.combo, isBoss: m.kind === 'boss' });
  } else {
    if (player === 1) {
      world.p1Combo += 1;
      const pts = basePoints + (world.p1Combo - 1) * 25 + (isHeadshot ? 30 : 0);
      world.p1Score += pts;
      world.p1Kills += 1;
      spawnCallout(
        world,
        m.x,
        m.y - 14,
        isHeadshot
          ? `P1 HEADSHOT! +${pts}`
          : world.p1Combo >= 2
            ? `P1 ${world.p1Combo}x! +${pts}`
            : `P1 SPLAT! +${pts}`,
        '#fca5a5',
        1.05,
      );
      world.pendingEvents.push({ type: 'splat', combo: world.p1Combo, isBoss: false });
    } else {
      world.p2Combo += 1;
      const pts = basePoints + (world.p2Combo - 1) * 25 + (isHeadshot ? 30 : 0);
      world.p2Score += pts;
      world.p2Kills += 1;
      spawnCallout(
        world,
        m.x,
        m.y - 14,
        isHeadshot
          ? `P2 HEADSHOT! +${pts}`
          : world.p2Combo >= 2
            ? `P2 ${world.p2Combo}x! +${pts}`
            : `P2 SPLAT! +${pts}`,
        '#93c5fd',
        1.05,
      );
      world.pendingEvents.push({ type: 'splat', combo: world.p2Combo, isBoss: false });
    }
    world.kills += 1;
  }

  // Juicy splat particle burst + cartoon smoke & pillow feathers
  const burstCount = m.kind === 'boss' ? 28 : 14;
  for (let i = 0; i < burstCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 70 + Math.random() * (m.kind === 'boss' ? 240 : 160);
    spawnParticle(world, {
      x: m.x,
      y: m.y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd - 40,
      size: m.kind === 'boss' ? 6 + Math.random() * 6 : 3 + Math.random() * 4,
      color:
        m.kind === 'boss'
          ? i % 2 === 0
            ? '#a3e635'
            : '#c084fc'
          : i % 3 === 0
            ? '#ef4444'
            : '#4ade80',
      alpha: 1,
      maxLife: 0.38 + Math.random() * 0.25,
      gravity: 280,
      kind: 'splat',
      rotation: Math.random() * 6,
      rotSpeed: 6,
    });
  }

  for (let i = 0; i < 4; i++) {
    spawnParticle(world, {
      x: m.x + (Math.random() - 0.5) * 18,
      y: m.y + (Math.random() - 0.5) * 18,
      vx: (Math.random() - 0.5) * 95,
      vy: -45 - Math.random() * 65,
      size: 6 + Math.random() * 4,
      color: '#f8fafc',
      alpha: 0.95,
      maxLife: 0.65 + Math.random() * 0.35,
      gravity: 48,
      kind: 'feather',
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 8,
    });
  }

  checkLevelProgression(world);
}

function checkLevelProgression(world: GameWorld): void {
  if (world.mode !== '1p' || world.phase !== 'playing') return;
  const cfg = LEVEL_CONFIGS[world.level];

  if (world.level === 1 && world.levelKills >= cfg.targetKills) {
    world.level = 2;
    world.levelKills = 0;
    world.comfort = Math.min(100, world.comfort + 18);
    world.levelBannerTimer = 2.4;
    world.levelBannerText = 'LEVEL 2 · SUMMER HEAT!';
    world.pendingEvents.push({ type: 'level_up', level: 2 });
  } else if (world.level === 2 && world.levelKills >= cfg.targetKills) {
    world.level = 3;
    world.levelKills = 0;
    world.comfort = Math.min(100, world.comfort + 20);
    world.levelBannerTimer = 2.6;
    world.levelBannerText = 'LEVEL 3 · SWAMP BOSS INVASION!';
    world.pendingEvents.push({ type: 'level_up', level: 3 });
  } else if (world.level === 3) {
    if (!world.bossSpawnedInLevel3 && world.levelKills >= 10) {
      world.bossSpawnedInLevel3 = true;
      world.levelBannerTimer = 2.4;
      world.levelBannerText = 'WARNING: SWAMP BOSS INCOMING!';
      spawnMosquito(world, 'boss', 0.5);
    }
    if (world.bossDefeated && world.levelKills >= cfg.targetKills) {
      triggerVictory(world);
    }
  }
}

function triggerVictory(world: GameWorld): void {
  world.victory = true;
  world.phase = 'gameover';
  world.bestScore = Math.max(world.bestScore, world.score);
  world.pendingEvents.push({ type: 'victory' });
  spawnConfettiBurst(world, 60);
}

export function spawnConfettiBurst(world: GameWorld, count = 48): void {
  const colors = ['#facc15', '#f87171', '#60a5fa', '#4ade80', '#c084fc', '#fb923c'];
  for (let i = 0; i < count; i++) {
    spawnParticle(world, {
      x: world.width * (0.15 + Math.random() * 0.7),
      y: world.height * (0.15 + Math.random() * 0.25),
      vx: (Math.random() - 0.5) * 260,
      vy: -160 - Math.random() * 140,
      size: 6 + Math.random() * 5,
      color: colors[i % colors.length],
      alpha: 1,
      maxLife: 1.6 + Math.random() * 0.9,
      gravity: 220,
      kind: 'confetti',
      rotation: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 12,
    });
  }
}

export function stepWorld(world: GameWorld, rawDt: number): void {
  const dt = Math.min(Math.max(rawDt, 0), 0.05);
  world.elapsedTime += dt;

  // Decay screen shake & shotgun animations even during hitstop/title
  world.shakeTrauma = Math.max(0, world.shakeTrauma - dt * 2.2);

  for (const gun of world.shotguns) {
    if (!gun.active) continue;
    gun.timer -= dt;
    gun.muzzleFlashTimer = Math.max(0, gun.muzzleFlashTimer - dt);
    gun.recoil = Math.max(0, gun.recoil - dt * 6.5);
    gun.smokeRadius += dt * 130;
    gun.smokeAlpha = Math.max(0, gun.smokeAlpha - dt * 2.4);

    if (gun.spinDelayTimer > 0) {
      gun.spinDelayTimer = Math.max(0, gun.spinDelayTimer - dt);
      gun.cockPhase = 0;
      gun.spinAngle = 0;
    } else {
      if (!gun.reloadTriggered) {
        gun.reloadTriggered = true;
        world.pendingEvents.push({ type: 'shotgun_reload', player: gun.player });
      }
      const spinWindow = Math.max(0.01, gun.duration - 0.22);
      const progress = Math.min(1, Math.max(0, 1 - gun.timer / spinWindow));
      gun.cockPhase = progress;
      // Iconic 360-degree Terminator/Free Fire lever-spin reload!
      gun.spinAngle = progress * Math.PI * 2;
    }

    if (gun.timer <= 0) {
      gun.active = false;
    }
  }

  if (world.sleeper.wokenByShotTimer > 0) {
    world.sleeper.wokenByShotTimer = Math.max(0, world.sleeper.wokenByShotTimer - dt);
  }

  // Update sleeper snoring cycle continuously in title & playing (paused while startled awake by gunshot!)
  if (world.phase === 'title' || (world.phase === 'playing' && !world.sleeper.awake)) {
    if (world.sleeper.wokenByShotTimer > 0) {
      // Sleeper is wide awake startled from the gunshot sound
      world.sleeper.bubbleSize = 0;
      world.sleeper.eyeCloseAmount = 0;
    } else {
      const prevCycle = world.sleeper.snoreCycle;
      world.sleeper.snoreCycle = (world.sleeper.snoreCycle + dt * 0.42) % 1;
      const isInhale = world.sleeper.snoreCycle < 0.55;
      const prevInhale = prevCycle < 0.55;
      world.sleeper.snorePhase = isInhale ? 'inhale' : 'exhale';

      if (world.phase === 'playing' || world.phase === 'title') {
        if (isInhale && !prevInhale) {
          world.pendingEvents.push({ type: 'snore_inhale' });
        } else if (!isInhale && prevInhale) {
          world.pendingEvents.push({ type: 'snore_exhale' });
        }
      }

      // Bubble inflates during exhale, shrinks during inhale
      if (isInhale) {
        const t = world.sleeper.snoreCycle / 0.55;
        world.sleeper.bubbleSize = 0.85 - t * 0.7;
      } else {
        const t = (world.sleeper.snoreCycle - 0.55) / 0.45;
        world.sleeper.bubbleSize = 0.15 + Math.sin(t * Math.PI * 0.5) * 0.78;
      }

      // Drowsy open/close eye cycle ("akbar chay, arekbar chokh bondo kore"):
      // 0..2.1s closed (1.0), 2.1..2.35s opens smoothly (1 -> 0), 2.35..3.25s open peek (0.0), 3.25..3.5s closes smoothly (0 -> 1)
      const blinkT = world.elapsedTime % 3.5;
      if (blinkT < 2.1) {
        world.sleeper.eyeCloseAmount = 1;
      } else if (blinkT < 2.35) {
        world.sleeper.eyeCloseAmount = 1 - (blinkT - 2.1) / 0.25;
      } else if (blinkT < 3.25) {
        world.sleeper.eyeCloseAmount = 0;
      } else {
        world.sleeper.eyeCloseAmount = (blinkT - 3.25) / 0.25;
      }

      world.sleeper.zzzSpawnTimer -= dt;
      if (world.sleeper.zzzSpawnTimer <= 0) {
        world.sleeper.zzzSpawnTimer = 1.15;
        const anchor = getSleeperAnchor(world.width, world.height, world.mode, world.phase);
        spawnParticle(world, {
          x: anchor.headX + 26,
          y: anchor.headY - 36,
          vx: 14 + Math.random() * 14,
          vy: -36 - Math.random() * 14,
          size: 18,
          color: '#fef08a',
          alpha: 1,
          maxLife: 1.9,
          gravity: -6,
          kind: 'zzz',
          rotation: -0.15,
          rotSpeed: 0.25,
          text: 'Z',
        });
      }
    }
  }

  world.sleeper.twitchTimer = Math.max(0, world.sleeper.twitchTimer - dt);
  world.sleeper.biteReactTimer = Math.max(0, world.sleeper.biteReactTimer - dt);

  // Update particles & callouts
  for (const p of world.particles) {
    if (!p.active) continue;
    p.life -= dt;
    if (p.life <= 0) {
      p.active = false;
      continue;
    }
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.rotation += p.rotSpeed * dt;
    p.alpha = Math.max(0, Math.min(1, p.life / p.maxLife));
  }

  for (const c of world.callouts) {
    if (!c.active) continue;
    c.life -= dt;
    if (c.life <= 0) {
      c.active = false;
      continue;
    }
    c.y += c.vy * dt;
    c.vy *= 0.95;
  }

  if (world.phase !== 'playing') return;

  // Hitstop pauses simulation entities for brief crunchy impact
  if (world.hitstopTimer > 0) {
    world.hitstopTimer = Math.max(0, world.hitstopTimer - dt);
    return;
  }

  world.levelBannerTimer = Math.max(0, world.levelBannerTimer - dt);

  if (world.mode === '1p' && world.combo > 0) {
    world.comboResetTimer -= dt;
    if (world.comboResetTimer <= 0) {
      world.combo = 0;
    }
  }

  // 2P Duel timer
  if (world.mode === '2p') {
    world.duelTimeRemaining = Math.max(0, world.duelTimeRemaining - dt);
    if (world.duelTimeRemaining <= 0) {
      world.phase = 'gameover';
      world.victory = true;
      world.pendingEvents.push({ type: 'victory' });
      spawnConfettiBurst(world, 64);
      return;
    }
  }

  // Spawn mosquitoes
  const cfg = LEVEL_CONFIGS[world.level];
  const activeCount = world.mosquitoes.filter((m) => !m.dead).length;
  const maxActive = world.mode === '2p' ? 9 : cfg.maxActive;
  const interval = world.mode === '2p' ? 0.58 : cfg.spawnInterval;

  world.spawnTimer -= dt;
  if (world.spawnTimer <= 0 && activeCount < maxActive) {
    world.spawnTimer = interval * (0.8 + Math.random() * 0.4);
    const kind = pickMosquitoKind(world.level);
    spawnMosquito(world, kind);
  }

  // Update mosquitoes & close-range danger shock expression
  const sleeperAnchor = getSleeperAnchor(world.width, world.height, world.mode);
  let activeTokens = world.mosquitoes.filter((m) => !m.dead && m.hasAttackToken).length;
  world.sleeper.nearDanger =
    world.mode === '1p' &&
    world.mosquitoes.some(
      (m) =>
        !m.dead &&
        (m.telegraphTimer > 0 ||
          Math.hypot(m.x - sleeperAnchor.earX, m.y - sleeperAnchor.earY) <= 95),
    );

  for (let i = world.mosquitoes.length - 1; i >= 0; i--) {
    const m = world.mosquitoes[i];
    m.wingPhase += dt * 38;
    m.hitFlashTimer = Math.max(0, m.hitFlashTimer - dt);

    if (m.dead) {
      m.deadTimer -= dt;
      m.vy += 650 * dt;
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      m.spinAngle += m.spinVel * dt;
      if (m.deadTimer <= 0 || m.y > world.height + 80) {
        world.mosquitoes.splice(i, 1);
      }
      continue;
    }

    m.age += dt;

    if (world.mode === '2p') {
      // 2P Duel: mosquitoes roam energetically across both sides of the bedroom
      const dx = m.targetX - m.x;
      const dy = m.targetY - m.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 28) {
        m.targetX = 36 + Math.random() * (world.width - 72);
        m.targetY = 105 + Math.random() * (world.height * 0.58);
      } else {
        const wobble = Math.sin(m.age * 7 + m.phaseOffset) * 55;
        m.vx = (dx / dist) * m.speed + wobble;
        m.vy = (dy / dist) * m.speed + Math.cos(m.age * 5 + m.phaseOffset) * 30;
        m.x += m.vx * dt;
        m.y += m.vy * dt;
      }
      continue;
    }

    // 1P Guard Mode: 3+ distinct movement policies + telegraphed bites
    const dx = sleeperAnchor.earX - m.x;
    const dy = sleeperAnchor.earY - m.y;
    const distToEar = Math.hypot(dx, dy);

    if (m.telegraphTimer > 0) {
      // Hover menacingly while telegraphing bite
      m.telegraphTimer -= dt;
      m.x += Math.sin(m.age * 28) * 35 * dt;
      m.y += Math.cos(m.age * 28) * 20 * dt;

      if (m.telegraphTimer <= 0) {
        if (world.sleeper.biteReactTimer > 0.15) {
          // Wait briefly if sleeper just got bitten so mosquitoes don't stack-bite on same frame
          m.telegraphTimer = 0.25;
          continue;
        }
        // Execute bite!
        const damage = m.kind === 'boss' ? 28 : m.kind === 'tank' ? 18 : 12;
        world.comfort = Math.max(0, world.comfort - damage);
        world.sleeper.biteReactTimer = 0.75;
        world.shakeTrauma = Math.min(1, world.shakeTrauma + 0.6);
        world.combo = 0;
        spawnCallout(world, sleeperAnchor.headX, sleeperAnchor.headY - 58, `BITTEN! -${damage}%`, '#f87171', 1.12);
        world.pendingEvents.push({ type: 'bite', comfortAfter: world.comfort });

        // Push mosquito back out to swoop again
        if (m.kind === 'boss') {
          m.hasAttackToken = false;
          m.y -= 180;
          m.x = world.width * 0.5 + (Math.random() > 0.5 ? 110 : -110);
        } else {
          m.hasAttackToken = false;
          m.y = 76;
          m.x = 40 + Math.random() * (world.width - 80);
        }

        if (world.comfort <= 0) {
          world.sleeper.awake = true;
          world.phase = 'gameover';
          world.victory = false;
          world.pendingEvents.push({ type: 'gameover' });
          return;
        }
      }
      continue;
    }

    // Acquire attack token if close to sleeper's ear
    if (distToEar <= sleeperAnchor.biteRadius + m.radius * 0.4) {
      if (activeTokens < MAX_ATTACK_TOKENS) {
        m.hasAttackToken = true;
        m.telegraphTimer = BITE_TELEGRAPH_DURATION;
        activeTokens += 1;
        continue;
      } else {
        // Orbit patiently waiting for token
        m.x += Math.cos(m.age * 3 + m.phaseOffset) * 80 * dt;
        m.y -= 45 * dt;
        continue;
      }
    }

    // Distinct movement policies by archetype
    const nx = dx / Math.max(1, distToEar);
    const ny = dy / Math.max(1, distToEar);

    if (m.kind === 'swooper') {
      // Smooth curved arc toward ear
      const perpX = -ny;
      const perpY = nx;
      const sway = Math.sin(m.age * 3.4 + m.phaseOffset) * 0.65;
      m.vx = (nx + perpX * sway) * m.speed;
      m.vy = (ny + perpY * sway) * m.speed;
    } else if (m.kind === 'zigzag') {
      // Sharp high-frequency darting weave
      const zig = Math.sign(Math.sin(m.age * 6.5 + m.phaseOffset)) * 1.15;
      m.vx = nx * m.speed * 0.85 + -ny * m.speed * zig;
      m.vy = ny * m.speed * 0.85 + nx * m.speed * zig * 0.4;
    } else if (m.kind === 'tank') {
      // Steady heavy lumbering march directly in
      m.vx = nx * m.speed + Math.sin(m.age * 2) * 14;
      m.vy = ny * m.speed;
    } else {
      // Swamp Boss: hovers across upper mid-screen, then swoops toward ear
      const hoverY = world.height * 0.34;
      if (m.y < hoverY) {
        m.vx = Math.sin(m.age * 2.2) * 95;
        m.vy = m.speed;
      } else {
        m.vx = nx * m.speed * 0.9 + Math.sin(m.age * 4) * 85;
        m.vy = ny * m.speed * 0.72;
      }
    }

    m.x = Math.max(24, Math.min(world.width - 24, m.x + m.vx * dt));
    m.y = Math.max(64, Math.min(world.height - 60, m.y + m.vy * dt));
  }
}

export function getClosestMosquitoDistanceToEar(world: GameWorld): number {
  const anchor = getSleeperAnchor(world.width, world.height, world.mode);
  let minDist = Infinity;
  for (const m of world.mosquitoes) {
    if (m.dead) continue;
    const d = Math.hypot(m.x - anchor.earX, m.y - anchor.earY);
    if (d < minDist) minDist = d;
  }
  return minDist;
}

export function getHudSnapshot(world: GameWorld): HudSnapshot {
  const cfg = LEVEL_CONFIGS[world.level];
  const boss = world.mosquitoes.find((m) => !m.dead && m.kind === 'boss');
  return {
    phase: world.phase,
    mode: world.mode,
    level: world.level,
    levelName: cfg.name,
    comfort: Math.round(world.comfort),
    score: Math.round(world.score),
    bestScore: Math.round(world.bestScore),
    combo: world.combo,
    maxCombo: world.maxCombo,
    kills: world.kills,
    shotsFired: world.shotsFired,
    shotsHit: world.shotsHit,
    levelProgress: world.levelKills,
    levelTarget: cfg.targetKills,
    bossHp: boss ? boss.hp : 0,
    bossMaxHp: boss ? boss.maxHp : 6,
    bossActive: Boolean(boss),
    duelTimeRemaining: Math.ceil(world.duelTimeRemaining),
    p1Score: Math.round(world.p1Score),
    p2Score: Math.round(world.p2Score),
    p1Kills: world.p1Kills,
    p2Kills: world.p2Kills,
    victory: world.victory,
    levelBannerTimer: world.levelBannerTimer,
    levelBannerText: world.levelBannerText,
  };
}
