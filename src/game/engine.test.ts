import test from 'node:test';
import assert from 'node:assert/strict';
import {
  attributeDuelPlayer,
  createInitialWorld,
  fireShotgunAt,
  getSleeperAnchor,
  LEVEL_CONFIGS,
  spawnMosquito,
  startNewMatch,
  stepWorld,
} from './engine';

test('1P match starts safely and survives initial seconds without input', () => {
  const world = createInitialWorld(430, 760, '1p', 0, 'title');
  startNewMatch(world, '1p');

  assert.equal(world.phase, 'playing');
  assert.equal(world.comfort, 100);

  // Simulate 2.5 seconds with zero player input
  for (let i = 0; i < 50; i++) {
    stepWorld(world, 0.05);
  }
  assert.equal(world.phase, 'playing');
  assert.equal(world.comfort, 100);
});

test('Safe Shot Rule: shooting near sleeper ear causes twitch without hurting comfort', () => {
  const world = createInitialWorld(430, 760, '1p', 0, 'playing');
  const anchor = getSleeperAnchor(world.width, world.height, '1p');

  const res = fireShotgunAt(world, anchor.earX - 10, anchor.earY);
  assert.equal(res.nearEar, true);
  assert.equal(world.comfort, 100);
  assert.ok(world.sleeper.twitchTimer > 0);
  assert.equal(world.sleeper.awake, false);
});

test('Shotgun blasts mosquito, increments combo & score, and triggers level progression', () => {
  const world = createInitialWorld(430, 760, '1p', 0, 'playing');
  const targetKills = LEVEL_CONFIGS[1].targetKills;

  for (let i = 0; i < targetKills; i++) {
    const m = spawnMosquito(world, 'swooper', 0.5);
    m.x = 200;
    m.y = 260;
    const res = fireShotgunAt(world, 200, 260);
    assert.equal(res.kills, 1);
  }

  assert.equal(world.level, 2);
  assert.ok(world.score >= 1200);
  assert.equal(world.maxCombo, targetKills);
});

test('Armored tank requires 2 blasts while Swamp Boss requires 6 blasts', () => {
  const world = createInitialWorld(430, 760, '1p', 0, 'playing');
  const tank = spawnMosquito(world, 'tank', 0.5);
  tank.x = 180;
  tank.y = 240;

  fireShotgunAt(world, 180, 240);
  assert.equal(tank.dead, false);
  assert.equal(tank.hp, 1);

  // Move back to tap spot after knockback
  fireShotgunAt(world, tank.x, tank.y);
  assert.equal(tank.dead, true);

  const boss = spawnMosquito(world, 'boss', 0.5);
  boss.x = 215;
  boss.y = 220;
  for (let i = 0; i < 5; i++) {
    fireShotgunAt(world, boss.x, boss.y);
    assert.equal(boss.dead, false);
  }
  fireShotgunAt(world, boss.x, boss.y);
  assert.equal(boss.dead, true);
  assert.equal(world.bossDefeated, true);
});

test('2P Duel attributes left taps to Player 1 and right taps to Player 2 and ends at 45s', () => {
  const world = createInitialWorld(430, 760, '2p', 0, 'title');
  startNewMatch(world, '2p');

  assert.equal(attributeDuelPlayer(100, 430), 1);
  assert.equal(attributeDuelPlayer(330, 430), 2);

  const m1 = spawnMosquito(world, 'swooper', 0.25);
  m1.x = 110;
  m1.y = 300;
  fireShotgunAt(world, 110, 300);
  assert.equal(world.p1Kills, 1);
  assert.ok(world.p1Score > 0);
  assert.equal(world.p2Kills, 0);

  const m2 = spawnMosquito(world, 'swooper', 0.75);
  m2.x = 320;
  m2.y = 300;
  fireShotgunAt(world, 320, 300);
  assert.equal(world.p2Kills, 1);
  assert.ok(world.p2Score > 0);

  // Fast-forward duel timer to end
  for (let i = 0; i < 950; i++) {
    stepWorld(world, 0.05);
    if (world.phase === 'gameover') break;
  }
  assert.equal(world.phase, 'gameover');
  assert.equal(world.duelTimeRemaining, 0);
  assert.equal(world.victory, true);
});

test('1P defeat triggers when sleeper comfort drops to 0 from mosquito bites', () => {
  const world = createInitialWorld(430, 760, '1p', 0, 'playing');
  world.comfort = 10;
  const anchor = getSleeperAnchor(world.width, world.height, '1p');
  const m = spawnMosquito(world, 'swooper', 0.5);
  m.x = anchor.earX;
  m.y = anchor.earY;
  m.telegraphTimer = 0.02;
  m.hasAttackToken = true;

  stepWorld(world, 0.05);
  assert.equal(world.comfort, 0);
  assert.equal(world.phase, 'gameover');
  assert.equal(world.sleeper.awake, true);
  assert.equal(world.victory, false);
});

test('M1887 double-tap resets spin delay and completes 360-degree spin reload, and nearDanger activates near ear', () => {
  const world = createInitialWorld(430, 760, '1p', 0, 'playing');
  fireShotgunAt(world, 200, 260);
  assert.equal(world.shotguns[0].active, true);
  assert.equal(world.shotguns[0].spinAngle, 0);

  // Advance 0.15s (rapid double-tap before spin starts)
  for (let i = 0; i < 3; i++) stepWorld(world, 0.05);
  assert.equal(world.shotguns[0].spinAngle, 0);

  fireShotgunAt(world, 220, 260);
  assert.ok(world.shotguns[0].spinDelayTimer > 0.18);

  // Advance past spinDelayTimer (0.22s) into spin reload
  for (let i = 0; i < 8; i++) stepWorld(world, 0.05);
  assert.ok(world.shotguns[0].spinAngle > 1);

  // Near-danger expression triggers when mosquito is close to sleeper's ear
  const anchor = getSleeperAnchor(world.width, world.height, '1p');
  const m = spawnMosquito(world, 'swooper', 0.5);
  m.x = anchor.earX - 30;
  m.y = anchor.earY - 30;
  stepWorld(world, 0.03);
  assert.equal(world.sleeper.nearDanger, true);
});

test('Sleeper eyes periodically open and close during sleep cycle', () => {
  const world = createInitialWorld(430, 760, '1p', 0, 'title');

  // At t = 0.5s eyes are closed
  for (let i = 0; i < 10; i++) stepWorld(world, 0.05);
  assert.equal(world.sleeper.eyeCloseAmount, 1);

  // Advance to t = 2.6s (eyes open peek window: 2.35s..3.25s)
  for (let i = 0; i < 42; i++) stepWorld(world, 0.05);
  assert.equal(world.sleeper.eyeCloseAmount, 0);

  // Advance to t = 3.6s (back to closed)
  for (let i = 0; i < 20; i++) stepWorld(world, 0.05);
  assert.equal(world.sleeper.eyeCloseAmount, 1);
});

test('Any shotgun blast wakes sleeper up and emits shotgun_reload when 360-degree spin begins', () => {
  const world = createInitialWorld(430, 760, '1p', 0, 'playing');
  world.sleeper.bubbleSize = 0.8;
  world.sleeper.eyeCloseAmount = 1;
  world.pendingEvents.length = 0;

  // Fire far from ear -> sleeper still wakes up immediately!
  fireShotgunAt(world, 120, 160);
  assert.ok(world.sleeper.wokenByShotTimer > 1.5);
  assert.equal(world.sleeper.eyeCloseAmount, 0);
  assert.equal(world.sleeper.bubbleSize, 0);
  assert.ok(world.pendingEvents.some((e) => e.type === 'shotgun'));
  assert.equal(
    world.pendingEvents.some((e) => e.type === 'shotgun_reload'),
    false,
  );

  // Advance past spinDelayTimer (0.22s) -> shotgun_reload triggers right as spin starts
  world.pendingEvents.length = 0;
  for (let i = 0; i < 6; i++) stepWorld(world, 0.05);
  assert.ok(world.pendingEvents.some((e) => e.type === 'shotgun_reload'));
  // While still woken by shot, snoring stays paused
  assert.equal(
    world.pendingEvents.some((e) => e.type === 'snore_inhale' || e.type === 'snore_exhale'),
    false,
  );

  // Fast-forward ~2 seconds -> sleeper drifts back to sleep
  for (let i = 0; i < 42; i++) stepWorld(world, 0.05);
  assert.equal(world.sleeper.wokenByShotTimer, 0);
});


