import { getSleeperAnchor } from './engine';
import type { GameWorld, Mosquito, ShotgunState } from './types';

export function renderWorld(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  customFaceImage: HTMLCanvasElement | HTMLImageElement | null,
): void {
  const { width, height } = world;
  ctx.save();

  // Screen shake transform
  if (world.shakeTrauma > 0.01) {
    const mag = world.shakeTrauma * world.shakeTrauma * 14;
    const sx = (Math.random() - 0.5) * 2 * mag;
    const sy = (Math.random() - 0.5) * 2 * mag;
    ctx.translate(sx, sy);
  }

  drawBedroomBackdrop(ctx, world);
  if (world.mode === '2p' && world.phase === 'playing') {
    drawDuelDivider(ctx, width, height);
  }
  drawBedAndSleeper(ctx, world, customFaceImage);
  drawMosquitoes(ctx, world);
  drawParticles(ctx, world);
  drawShotguns(ctx, world);
  drawCallouts(ctx, world);

  ctx.restore();
}

let backdropCanvas: HTMLCanvasElement | null = null;
let backdropCacheKey = '';

function drawBedroomBackdrop(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  const { width, height, elapsedTime, level, mode, phase } = world;
  const cacheKey = `${width}x${height}-${mode}-${level}-${phase}`;
  const winX = 28;
  const winY = 218;
  const winW = 118;
  const winH = 132;

  if (!backdropCanvas || backdropCacheKey !== cacheKey) {
    if (typeof document !== 'undefined') {
      backdropCanvas = document.createElement('canvas');
      backdropCanvas.width = width;
      backdropCanvas.height = height;
      const bctx = backdropCanvas.getContext('2d');
      if (bctx) {
        renderStaticBackdrop(bctx, world, winX, winY, winW, winH);
      }
      backdropCacheKey = cacheKey;
    }
  }

  if (backdropCanvas) {
    ctx.drawImage(backdropCanvas, 0, 0);
  }

  // Twinkling stars inside moonlit window
  const stars = [
    [winX + 24, winY + 26, 2],
    [winX + 86, winY + 24, 2.3],
    [winX + 44, winY + 64, 1.7],
    [winX + 94, winY + 86, 2],
    [winX + 28, winY + 102, 1.5],
  ];
  for (let i = 0; i < stars.length; i++) {
    const [sx, sy, r] = stars[i];
    const twinkle = 0.45 + 0.55 * Math.sin(elapsedTime * 2.5 + i * 1.4);
    ctx.fillStyle = `rgba(254, 249, 195, ${twinkle})`;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function renderStaticBackdrop(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  winX: number,
  winY: number,
  winW: number,
  winH: number,
): void {
  const { width, height, level, mode, phase } = world;
  const anchor = getSleeperAnchor(width, height, mode, phase);

  // Level-tinted cozy bedroom wallpaper
  const wallGrad = ctx.createLinearGradient(0, 0, 0, height);
  if (mode === '1p' && level === 3) {
    wallGrad.addColorStop(0, '#131836');
    wallGrad.addColorStop(0.65, '#231e44');
    wallGrad.addColorStop(1, '#18142c');
  } else if (mode === '1p' && level === 2) {
    wallGrad.addColorStop(0, '#161b3a');
    wallGrad.addColorStop(0.65, '#2a2246');
    wallGrad.addColorStop(1, '#1a152e');
  } else {
    wallGrad.addColorStop(0, '#101733');
    wallGrad.addColorStop(0.65, '#1d244b');
    wallGrad.addColorStop(1, '#141933');
  }
  ctx.fillStyle = wallGrad;
  ctx.fillRect(0, 0, width, height);

  // Subtle vertical wallpaper stripes
  ctx.fillStyle = 'rgba(255, 255, 255, 0.025)';
  for (let x = 16; x < width; x += 36) {
    ctx.fillRect(x, 0, 10, height * 0.72);
  }

  // Night sky inside window
  const skyGrad = ctx.createLinearGradient(winX, winY, winX, winY + winH);
  skyGrad.addColorStop(0, '#070b1e');
  skyGrad.addColorStop(1, '#162552');
  ctx.fillStyle = skyGrad;
  roundRect(ctx, winX, winY, winW, winH, 10);
  ctx.fill();

  // Glowing crescent moon
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(winX + 78, winY + 48, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0d1430';
  ctx.beginPath();
  ctx.arc(winX + 85, winY + 42, 15, 0, Math.PI * 2);
  ctx.fill();

  // Window frame & panes
  ctx.strokeStyle = '#47332a';
  ctx.lineWidth = 6;
  roundRect(ctx, winX, winY, winW, winH, 10);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(winX + winW / 2, winY);
  ctx.lineTo(winX + winW / 2, winY + winH);
  ctx.moveTo(winX, winY + winH * 0.52);
  ctx.lineTo(winX + winW, winY + winH * 0.52);
  ctx.stroke();

  // Soft moonlight beam onto wall
  const moonCone = ctx.createLinearGradient(winX + 20, winY + 20, winX + 160, height * 0.65);
  moonCone.addColorStop(0, 'rgba(147, 197, 253, 0.11)');
  moonCone.addColorStop(1, 'rgba(147, 197, 253, 0)');
  ctx.fillStyle = moonCone;
  ctx.beginPath();
  ctx.moveTo(winX, winY + winH);
  ctx.lineTo(winX + winW, winY + winH);
  ctx.lineTo(winX + winW + 95, height * 0.72);
  ctx.lineTo(winX - 10, height * 0.72);
  ctx.closePath();
  ctx.fill();

  // Crooked little cartoon picture frame on right wall (moonlit hill doodle)
  ctx.save();
  ctx.translate(width - 78, 252);
  ctx.rotate(0.05);
  ctx.fillStyle = '#5c3a28';
  roundRect(ctx, -34, -26, 68, 52, 6);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  roundRect(ctx, -26, -18, 52, 36, 3);
  ctx.fill();
  ctx.fillStyle = '#334155';
  ctx.beginPath();
  ctx.moveTo(-26, 18);
  ctx.lineTo(-6, 0);
  ctx.lineTo(12, 12);
  ctx.lineTo(26, 2);
  ctx.lineTo(26, 18);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#fde047';
  ctx.beginPath();
  ctx.arc(12, -8, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Wooden wainscoting trim behind bed
  const wainscotY = Math.min(height * 0.66, anchor.headY - 40);
  ctx.fillStyle = '#2b1d28';
  ctx.fillRect(0, wainscotY, width, height - wainscotY);
  ctx.fillStyle = '#4a3136';
  ctx.fillRect(0, wainscotY, width, 6);

  // Warm Bedside Nightstand + Lamp (right side)
  const lampX = width - 48;
  const lampY = wainscotY - 26;

  // Warm ambient lamp glow cone
  const lampGlow = ctx.createRadialGradient(lampX, lampY - 26, 8, lampX - 40, lampY + 10, 210);
  lampGlow.addColorStop(0, 'rgba(251, 191, 36, 0.34)');
  lampGlow.addColorStop(0.45, 'rgba(245, 158, 11, 0.13)');
  lampGlow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = lampGlow;
  ctx.beginPath();
  ctx.arc(lampX - 20, lampY, 210, 0, Math.PI * 2);
  ctx.fill();

  // Nightstand table
  ctx.fillStyle = '#5c3424';
  roundRect(ctx, lampX - 36, lampY + 18, 72, 120, 6);
  ctx.fill();
  ctx.fillStyle = '#78442f';
  roundRect(ctx, lampX - 42, lampY + 14, 84, 12, 4);
  ctx.fill();

  // Lamp base & stem
  ctx.fillStyle = '#b45309';
  ctx.fillRect(lampX - 4, lampY - 12, 8, 28);
  ctx.beginPath();
  ctx.ellipse(lampX, lampY + 14, 16, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Lamp shade
  ctx.fillStyle = '#fde68a';
  ctx.strokeStyle = '#92400e';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(lampX - 18, lampY - 38);
  ctx.lineTo(lampX + 18, lampY - 38);
  ctx.lineTo(lampX + 27, lampY - 10);
  ctx.lineTo(lampX - 27, lampY - 10);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function drawDuelDivider(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const midX = width * 0.5;
  // Subtle red/blue zone tint at top corners
  const leftTint = ctx.createLinearGradient(0, 0, midX, 0);
  leftTint.addColorStop(0, 'rgba(239, 68, 68, 0.10)');
  leftTint.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = leftTint;
  ctx.fillRect(0, 0, midX, height);

  const rightTint = ctx.createLinearGradient(midX, 0, width, 0);
  rightTint.addColorStop(0, 'rgba(59, 130, 246, 0)');
  rightTint.addColorStop(1, 'rgba(59, 130, 246, 0.10)');
  ctx.fillStyle = rightTint;
  ctx.fillRect(midX, 0, midX, height);

  // Dashed center split line
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 10]);
  ctx.beginPath();
  ctx.moveTo(midX, 82);
  ctx.lineTo(midX, height - 92);
  ctx.stroke();
  ctx.restore();
}

function drawBedAndSleeper(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  customFaceImage: HTMLCanvasElement | HTMLImageElement | null,
): void {
  const { width, height, sleeper, mode, phase } = world;
  const anchor = getSleeperAnchor(width, height, mode, phase);
  const headX = anchor.headX;
  const headY = anchor.headY;

  // Snore breathing bounce (gentle blanket & hair wiggle), or startled jolt when woken by gunfire!
  const breath = Math.sin(sleeper.snoreCycle * Math.PI * 2);
  const wokenByShot = sleeper.wokenByShotTimer > 0;
  const wiggleY = sleeper.awake || wokenByShot ? 0 : breath * 4;
  const wokenJoltY = wokenByShot ? -Math.min(1, sleeper.wokenByShotTimer / 1.5) * 4 : 0;
  const twitchOffset =
    sleeper.twitchTimer > 0 ? Math.sin(sleeper.twitchTimer * 55) * 4 : 0;

  // Wooden Headboard
  const bedW = Math.min(width - 44, 340);
  const bedX = headX - bedW / 2;
  const boardY = headY - 92;

  ctx.fillStyle = '#5a3222';
  ctx.strokeStyle = '#2d160e';
  ctx.lineWidth = 3;
  roundRect(ctx, bedX, boardY, bedW, 140, 22);
  ctx.fill();
  ctx.stroke();

  // Headboard inner panel
  ctx.fillStyle = '#75422d';
  roundRect(ctx, bedX + 14, boardY + 12, bedW - 28, 100, 14);
  ctx.fill();

  // Fluffy Pillow centered behind full head & wavy hair
  ctx.save();
  ctx.translate(headX, headY - 22);
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 104, 60, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  // Pillow dent shadow
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.ellipse(0, 4, 68, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cozy Pajama Shoulders + Neck tucked behind the blanket cuff (connects face cleanly to bed!)
  const bodyY = headY + 22 + wiggleY * 0.55 + wokenJoltY * 0.4;
  ctx.save();
  ctx.translate(headX + twitchOffset * 0.5, bodyY);
  // Pajama top shoulders
  ctx.fillStyle = '#2563eb';
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.ellipse(0, 14, 54, 22, 0, Math.PI, Math.PI * 2);
  ctx.lineTo(54, 28);
  ctx.lineTo(-54, 28);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Collar lapels
  ctx.fillStyle = '#93c5fd';
  ctx.beginPath();
  ctx.moveTo(-22, 2);
  ctx.lineTo(0, 18);
  ctx.lineTo(22, 2);
  ctx.lineTo(14, -4);
  ctx.lineTo(0, 6);
  ctx.lineTo(-14, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Neck connecting chin smoothly to pajama collar
  ctx.fillStyle = customFaceImage ? '#a37256' : '#f5c29b';
  ctx.strokeStyle = '#3b2416';
  ctx.lineWidth = 2;
  roundRect(ctx, -16, -8, 32, 22, 10);
  ctx.fill();
  ctx.stroke();
  // Soft shadow under chin
  ctx.fillStyle = 'rgba(45, 22, 14, 0.28)';
  ctx.beginPath();
  ctx.ellipse(0, -1, 14, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Cozy Striped Blanket (wiggles gently with snoring!)
  const blanketTop = headY + 37 + wiggleY;
  ctx.save();
  ctx.beginPath();
  roundRect(ctx, bedX - 4, blanketTop, bedW + 8, height - blanketTop + 20, 28);
  ctx.clip();

  ctx.fillStyle = '#dc2626';
  ctx.fillRect(bedX - 4, blanketTop, bedW + 8, height - blanketTop + 20);

  // Blanket stripes
  ctx.fillStyle = '#fef3c7';
  for (let sy = blanketTop + 26; sy < height; sy += 46) {
    ctx.fillRect(bedX - 4, sy, bedW + 8, 12);
  }
  ctx.fillStyle = '#f59e0b';
  for (let sy = blanketTop + 42; sy < height; sy += 46) {
    ctx.fillRect(bedX - 4, sy, bedW + 8, 5);
  }
  ctx.restore();

  // Blanket folded top cuff
  ctx.fillStyle = '#fef3c7';
  ctx.strokeStyle = '#991b1b';
  ctx.lineWidth = 3;
  roundRect(ctx, bedX - 6, blanketTop - 6, bedW + 12, 24, 12);
  ctx.fill();
  ctx.stroke();

  // Sleeper Head
  ctx.save();
  ctx.translate(headX + twitchOffset, headY - 8 + wiggleY * 0.45 + wokenJoltY);

  const headRadiusX = 43;
  const headRadiusY = 47;

  if (customFaceImage) {
    // Draw leveled, feathered 240x290 head centered comfortably in the fluffy pillow
    const drawW = 94;
    const drawH = 114;
    const drawX = -drawW / 2;
    const drawY = -72;

    ctx.save();
    ctx.shadowColor = 'rgba(15, 23, 42, 0.34)';
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 5;
    ctx.drawImage(customFaceImage, drawX, drawY, drawW, drawH);
    ctx.restore();

    // Animated overlays on custom face (real open eyes, closed eyelids, or startled wide-awake eyes)
    drawSleeperExpressions(ctx, world, true, breath);
  } else {
    // Ears for fallback cartoon sleeper
    ctx.fillStyle = '#f5c29b';
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(-headRadiusX + 2, 4, 9, 13, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(headRadiusX - 2, 4, 9, 13, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Goofy default cartoon sleeper
    ctx.fillStyle = '#f8caa6';
    ctx.strokeStyle = '#3b2416';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.ellipse(0, 0, headRadiusX, headRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-24, 10, 10, 6, 0, 0, Math.PI * 2);
    ctx.ellipse(24, 10, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Messy brown hair tuft under nightcap
    ctx.fillStyle = '#451a03';
    ctx.beginPath();
    ctx.arc(-20, -34, 12, 0, Math.PI * 2);
    ctx.arc(0, -39, 13, 0, Math.PI * 2);
    ctx.arc(22, -33, 11, 0, Math.PI * 2);
    ctx.fill();

    drawSleeperExpressions(ctx, world, false, breath);
  }

  // Striped cozy nightcap with pom-pom (tucked playfully on top-left corner when photo head is present so wavy hair stays visible)
  ctx.save();
  if (customFaceImage) {
    ctx.translate(-22, -57);
    ctx.rotate(-0.46 + (wokenByShot ? -0.15 : breath * 0.08));
    ctx.scale(0.44, 0.44);
  } else {
    ctx.translate(0, -28);
    ctx.rotate(-0.18 + breath * 0.08);
  }
  ctx.fillStyle = '#3b82f6';
  ctx.strokeStyle = '#1e3a8a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-40, 4);
  ctx.quadraticCurveTo(-8, -44, 42, -20);
  ctx.quadraticCurveTo(32, -2, 38, 4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Nightcap white brim & pom-pom
  ctx.fillStyle = '#f8fafc';
  roundRect(ctx, -43, -3, 84, 13, 6);
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(44, -18, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Hilarious Snore Bubble inflating/deflating from nose (only while peacefully asleep!)
  if (!sleeper.awake && !wokenByShot && sleeper.biteReactTimer <= 0) {
    const bubbleR = customFaceImage
      ? 5 + sleeper.bubbleSize * 9.5
      : 8 + sleeper.bubbleSize * 20;
    const bx = customFaceImage ? 17 + bubbleR * 0.85 : 14 + bubbleR * 0.65;
    const by = customFaceImage ? 14 + bubbleR * 0.2 : 10 - bubbleR * 0.35;

    ctx.save();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.58)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(bx, by, bubbleR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Glossy bubble highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.ellipse(bx - bubbleR * 0.35, by - bubbleR * 0.35, bubbleR * 0.26, bubbleR * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawSleeperExpressions(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  isCustomPhoto: boolean,
  breath: number,
): void {
  const { sleeper } = world;
  const shocked =
    sleeper.awake ||
    sleeper.biteReactTimer > 0 ||
    sleeper.nearDanger ||
    sleeper.wokenByShotTimer > 0;
  const twitching = sleeper.twitchTimer > 0;
  // Exact leveled eye coordinates aligned to 94x114 crop drawn at (-47, -72) where eye midpoint is (120, 146) in (240, 290)
  const eyeY = isCustomPhoto ? -14.5 : -6;
  const eyeX = isCustomPhoto ? 14.25 : 15;

  if (shocked) {
    // Wide-awake shocked cartoon eyes when woken by gunshot, danger, or bite!
    const eyeR = isCustomPhoto ? 7.8 : 9;
    for (const ex of [-eyeX, eyeX]) {
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#181326';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(ex, eyeY, eyeR, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#181326';
      ctx.beginPath();
      ctx.arc(ex, eyeY, 2.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Shocked open "O" mouth
    ctx.fillStyle = '#7f1d1d';
    ctx.strokeStyle = '#181326';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, isCustomPhoto ? 22 : 24, 7.5, 9.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Comic startled sweat drop + shock lines when woken by gunfire!
    if (sleeper.wokenByShotTimer > 0 && !sleeper.awake) {
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(35, -34);
      ctx.quadraticCurveTo(42, -22, 35, -18);
      ctx.quadraticCurveTo(28, -22, 35, -34);
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-40, -34);
      ctx.lineTo(-50, -40);
      ctx.moveTo(-43, -24);
      ctx.lineTo(-54, -24);
      ctx.stroke();
    }
  } else if (twitching) {
    // Funny squinted "> <" eyelids
    ctx.strokeStyle = '#181326';
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-eyeX - 7, eyeY - 4);
    ctx.lineTo(-eyeX + 4, eyeY + 1);
    ctx.lineTo(-eyeX - 7, eyeY + 6);
    ctx.moveTo(eyeX + 7, eyeY - 4);
    ctx.lineTo(eyeX - 4, eyeY + 1);
    ctx.lineTo(eyeX + 7, eyeY + 6);
    ctx.stroke();
  } else {
    // Drowsy periodic blinking/peeking ("akbar chay, arekbar chokh bondo kore")
    const close = Math.max(0, Math.min(1, sleeper.eyeCloseAmount));
    if (isCustomPhoto) {
      if (close > 0.08) {
        // Soft skin-matched closed eyelid blend tightly fitted to the leveled eye sockets
        for (const ex of [-eyeX, eyeX]) {
          const lidGrad = ctx.createRadialGradient(ex, eyeY, 1, ex, eyeY, 10.5);
          lidGrad.addColorStop(0, `rgba(167, 124, 105, ${0.98 * close})`);
          lidGrad.addColorStop(0.65, `rgba(163, 118, 98, ${0.88 * close})`);
          lidGrad.addColorStop(1, 'rgba(163, 118, 98, 0)');
          ctx.fillStyle = lidGrad;
          ctx.beginPath();
          ctx.ellipse(ex, eyeY, 10.5, 4.2 + close * 2.2, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Sleek natural curved sleeping eyelashes
        ctx.save();
        ctx.globalAlpha = Math.min(1, close * 1.15);
        ctx.strokeStyle = '#24140c';
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        for (const ex of [-eyeX, eyeX]) {
          ctx.beginPath();
          ctx.moveTo(ex - 7.5, eyeY - 0.5);
          ctx.quadraticCurveTo(ex, eyeY + 3.8, ex + 7.5, eyeY - 0.5);
          ctx.stroke();
        }
        ctx.restore();
      }
      // When close <= 0.08, nothing covers his real eyes so his photo eyes peek open naturally!
    } else {
      ctx.strokeStyle = '#27170e';
      ctx.lineWidth = 3.2;
      ctx.lineCap = 'round';
      if (close > 0.2) {
        ctx.beginPath();
        ctx.arc(-eyeX, eyeY - 2, 9, 0.15, Math.PI - 0.15);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(eyeX, eyeY - 2, 9, 0.15, Math.PI - 0.15);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#181326';
        ctx.beginPath();
        ctx.arc(-eyeX, eyeY, 4, 0, Math.PI * 2);
        ctx.arc(eyeX, eyeY, 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Goofy cartoon nose + flapping snoring mouth
      ctx.fillStyle = '#ef8f6e';
      ctx.strokeStyle = '#3b2416';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(2, 6, 8, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      const mouthOpen = 4 + Math.max(0, breath) * 5;
      ctx.fillStyle = '#7f1d1d';
      ctx.beginPath();
      ctx.ellipse(0, 23, 8, mouthOpen, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
}

function drawMosquitoes(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  for (const m of world.mosquitoes) {
    drawSingleMosquito(ctx, m);
  }
}

function drawSingleMosquito(ctx: CanvasRenderingContext2D, m: Mosquito): void {
  ctx.save();
  ctx.translate(m.x, m.y);

  if (m.dead) {
    ctx.rotate(m.spinAngle);
    ctx.scale(1.18, 0.48); // Flattened cartoon splat spin!
  } else {
    // Tilt slightly toward velocity direction
    const tilt = Math.max(-0.35, Math.min(0.35, m.vx * 0.0025));
    ctx.rotate(tilt);
  }

  const isBoss = m.kind === 'boss';
  const isTank = m.kind === 'tank';
  const isZig = m.kind === 'zigzag';
  const scale = isBoss ? 1.85 : isTank ? 1.25 : 1;

  // Bite telegraph danger ring
  if (!m.dead && m.telegraphTimer > 0) {
    const pulse = 1 + Math.sin(m.telegraphTimer * 30) * 0.18;
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 28 * scale * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.save();
  ctx.scale(scale, scale);

  // Rapidly buzzing translucent wings
  const wingFlap = Math.sin(m.wingPhase) * 0.45;
  ctx.fillStyle = m.hitFlashTimer > 0 ? '#ffffff' : 'rgba(224, 242, 254, 0.78)';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.5;

  ctx.save();
  ctx.rotate(-0.6 + wingFlap);
  ctx.beginPath();
  ctx.ellipse(-10, -10, 14, 6, -0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.rotate(0.6 - wingFlap);
  ctx.beginPath();
  ctx.ellipse(10, -10, 14, 6, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Legs
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(-5, 6);
  ctx.lineTo(-14, 16);
  ctx.moveTo(5, 6);
  ctx.lineTo(14, 16);
  ctx.moveTo(-3, 9);
  ctx.lineTo(-9, 20);
  ctx.moveTo(3, 9);
  ctx.lineTo(9, 20);
  ctx.stroke();

  // Striped Abdomen
  const bodyColor =
    m.hitFlashTimer > 0
      ? '#ffffff'
      : isBoss
        ? '#7e22ce'
        : isTank
          ? '#166534'
          : isZig
            ? '#ea580c'
            : '#334155';
  ctx.fillStyle = bodyColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 6, 8, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Abdomen stripes
  if (m.hitFlashTimer <= 0) {
    ctx.fillStyle = isBoss ? '#a3e635' : isZig ? '#fde047' : '#94a3b8';
    ctx.fillRect(-6, 3, 12, 3);
    ctx.fillRect(-5, 9, 10, 3);
  }

  // Head
  ctx.fillStyle = m.hitFlashTimer > 0 ? '#ffffff' : isBoss ? '#581c87' : '#1e293b';
  ctx.beginPath();
  ctx.arc(0, -6, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Goofy giant red eyes
  ctx.fillStyle = m.dead ? '#94a3b8' : isBoss ? '#fde047' : '#ef4444';
  ctx.beginPath();
  ctx.arc(-4, -8, 3.6, 0, Math.PI * 2);
  ctx.arc(4, -8, 3.6, 0, Math.PI * 2);
  ctx.fill();
  if (!m.dead) {
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-4, -8, 1.3, 0, Math.PI * 2);
    ctx.arc(4, -8, 1.3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sharp Proboscis Needle
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 14);
  ctx.stroke();

  // Tank Army Helmet OR Swamp Boss Golden Crown
  if (isTank && !m.dead) {
    ctx.fillStyle = m.hp === 2 ? '#64748b' : '#94a3b8';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -9, 9.5, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (isBoss && !m.dead) {
    ctx.fillStyle = '#facc15';
    ctx.strokeStyle = '#854d0e';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(-9, -12);
    ctx.lineTo(-10, -22);
    ctx.lineTo(-3, -16);
    ctx.lineTo(0, -25);
    ctx.lineTo(3, -16);
    ctx.lineTo(10, -22);
    ctx.lineTo(9, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();

  // Overhead HP Bar for Tank / Boss
  if (!m.dead && m.maxHp > 1) {
    const barW = isBoss ? 56 : 30;
    const barH = 6;
    const bx = -barW / 2;
    const by = isBoss ? -50 : -28;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    roundRect(ctx, bx - 1, by - 1, barW + 2, barH + 2, 3);
    ctx.fill();
    ctx.fillStyle = isBoss ? '#a3e635' : '#60a5fa';
    const pct = Math.max(0, m.hp / m.maxHp);
    roundRect(ctx, bx, by, barW * pct, barH, 2);
    ctx.fill();
  }

  // Comic "!" alert when telegraphing bite
  if (!m.dead && m.telegraphTimer > 0) {
    ctx.font = 'bold 20px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#991b1b';
    ctx.lineWidth = 4;
    ctx.strokeText('!', 0, -26 * scale);
    ctx.fillText('!', 0, -26 * scale);
  }

  ctx.restore();
}

function drawShotguns(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  for (const gun of world.shotguns) {
    if (!gun.active) continue;
    drawSingleShotgun(ctx, world, gun);
  }
}

function drawSingleShotgun(
  ctx: CanvasRenderingContext2D,
  world: GameWorld,
  gun: ShotgunState,
): void {
  const { width, height, mode } = world;
  const originX =
    mode === '2p'
      ? gun.player === 1
        ? width * 0.24
        : width * 0.76
      : width * 0.56;
  const originY = height + 10;

  // Expanding blast smoke ring & crosshair at exact tap point
  if (gun.smokeAlpha > 0.02) {
    ctx.save();
    ctx.strokeStyle =
      mode === '2p'
        ? gun.player === 1
          ? `rgba(252, 165, 165, ${gun.smokeAlpha})`
          : `rgba(147, 197, 253, ${gun.smokeAlpha})`
        : `rgba(254, 240, 138, ${gun.smokeAlpha})`;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(gun.targetX, gun.targetY, gun.smokeRadius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Crosshair reticle at tap point
  const reticleColor =
    mode === '2p' ? (gun.player === 1 ? '#ef4444' : '#3b82f6') : '#facc15';
  ctx.save();
  ctx.translate(gun.targetX, gun.targetY);
  ctx.strokeStyle = reticleColor;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.moveTo(-22, 0);
  ctx.lineTo(-10, 0);
  ctx.moveTo(10, 0);
  ctx.lineTo(22, 0);
  ctx.moveTo(0, -22);
  ctx.lineTo(0, -10);
  ctx.moveTo(0, 10);
  ctx.lineTo(0, 22);
  ctx.stroke();
  ctx.restore();

  // 2.5D Cartoon M1887 Shotgun popping up from bottom, aiming at tap spot, and 360° spin-reloading!
  const popProgress = Math.min(1, gun.timer / (gun.duration * 0.25));
  const slideOut = Math.sin(popProgress * Math.PI * 0.5);
  const angle = Math.atan2(gun.targetY - originY, gun.targetX - originX);
  const recoilDist = gun.recoil * 22;

  ctx.save();
  ctx.translate(originX, originY - slideOut * 58);
  ctx.rotate(angle + Math.PI / 2);
  ctx.translate(0, recoilDist);

  // Perform signature 360-degree Terminator / Free Fire lever-spin around receiver/lever pivot
  if (gun.spinAngle > 0.01) {
    ctx.translate(0, -34);
    ctx.rotate(gun.spinAngle);
    ctx.translate(0, 34);
  }

  // Stock & body trim (Red for P1 in 2P, Blue for P2 in 2P, rich walnut wood in 1P)
  const trimColor =
    mode === '2p' ? (gun.player === 1 ? '#dc2626' : '#2563eb') : '#854d0e';
  const trimHighlight =
    mode === '2p' ? (gun.player === 1 ? '#f87171' : '#60a5fa') : '#b45309';

  // M1887 Twin Barrel + Receiver
  ctx.fillStyle = '#334155';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  // Long barrel
  roundRect(ctx, -7, -142, 14, 96, 4);
  ctx.fill();
  ctx.stroke();

  // Under-barrel magazine tube
  ctx.fillStyle = '#475569';
  roundRect(ctx, -4, -132, 8, 82, 3);
  ctx.fill();
  ctx.stroke();

  // Wood / Team-colored forend grip
  ctx.fillStyle = trimColor;
  roundRect(ctx, -9, -104, 18, 44, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = trimHighlight;
  roundRect(ctx, -5, -100, 6, 36, 3);
  ctx.fill();

  // Receiver body
  ctx.fillStyle = '#64748b';
  roundRect(ctx, -11, -54, 22, 42, 5);
  ctx.fill();
  ctx.stroke();

  // Signature M1887 Lever-Action Loop (swings during cocking!)
  const leverSwing = Math.sin(gun.cockPhase * Math.PI) * 0.55;
  ctx.save();
  ctx.translate(8, -28);
  ctx.rotate(leverSwing);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(6, 10, 6, 12, 0.2, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Wooden Grip / Stock base
  ctx.fillStyle = trimColor;
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 2.5;
  roundRect(ctx, -10, -14, 20, 48, 6);
  ctx.fill();
  ctx.stroke();

  // Huge Cartoon Muzzle Flash at barrel tip!
  if (gun.muzzleFlashTimer > 0) {
    ctx.save();
    ctx.translate(0, -152);
    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 3;
    ctx.beginPath();
    const spikes = 9;
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? 44 : 16;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const fx = Math.cos(a) * r;
      const fy = Math.sin(a) * r - 12;
      if (i === 0) ctx.moveTo(fx, fy);
      else ctx.lineTo(fx, fy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Bright white hot core
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(0, -12, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.restore();
}

function drawParticles(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  for (const p of world.particles) {
    if (!p.active) continue;
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rotation);

    if (p.kind === 'zzz' && p.text) {
      ctx.globalAlpha = Math.min(1, p.alpha * 1.9);
      ctx.font = `700 ${Math.round(p.size + (1 - p.alpha) * 10)}px Fredoka, sans-serif`;
      ctx.fillStyle = '#fef9c3';
      ctx.strokeStyle = '#1e1b4b';
      ctx.lineWidth = 3.5;
      ctx.strokeText(p.text, 0, 0);
      ctx.fillText(p.text, 0, 0);
    } else if (p.kind === 'shell') {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(-p.size, -3, p.size * 1.4, 6);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(p.size * 0.4, -3, p.size * 0.6, 6);
    } else if (p.kind === 'confetti') {
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, (p.size * 2) / 3);
    } else if (p.kind === 'feather') {
      ctx.fillStyle = p.color;
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.size, p.size * 0.42, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(0, 0, p.size, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawCallouts(ctx: CanvasRenderingContext2D, world: GameWorld): void {
  for (const c of world.callouts) {
    if (!c.active) continue;
    const alpha = Math.min(1, (c.life / c.maxLife) * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(c.x, c.y);
    ctx.scale(c.scale, c.scale);
    ctx.font = '700 18px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#181326';
    ctx.strokeText(c.text, 0, 0);
    ctx.fillStyle = c.color;
    ctx.fillText(c.text, 0, 0);
    ctx.restore();
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
  ctx.lineTo(x + rad, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
  ctx.lineTo(x, y + rad);
  ctx.quadraticCurveTo(x, y, x + rad, y);
  ctx.closePath();
}
