export const EMBEDDED_SLEEPER_FACE_PATH = '/assets/aistudio/image_d1c155f5.png';

// Eye midpoint in 689x919 photo: left eye (291, 511), right eye (327, 506) => tilt -0.138 rad
const EYE_MID_X = 309;
const EYE_MID_Y = 508.5;
const LEVEL_ROTATION_RAD = 0.138;

export function loadEmbeddedSleeperFace(
  onReady: (faceCanvas: HTMLCanvasElement) => void,
): () => void {
  let cancelled = false;
  const img = new Image();
  img.onload = () => {
    if (cancelled) return;
    const outW = 240;
    const outH = 290;
    const scale = 2.0;

    // 1. Render leveled head onto canvas
    const faceCanvas = document.createElement('canvas');
    faceCanvas.width = outW;
    faceCanvas.height = outH;
    const ctx = faceCanvas.getContext('2d');
    if (!ctx) return;

    ctx.save();
    // Place leveled eye midpoint at (120, 146) in 240x290 output space
    ctx.translate(120, 146);
    ctx.rotate(LEVEL_ROTATION_RAD);
    ctx.scale(scale, scale);
    ctx.drawImage(img, -EYE_MID_X, -EYE_MID_Y);
    ctx.restore();

    // Subtle warm indoor-lamp tint so daylight photo harmonizes with moonlit bedroom
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(255, 220, 185, 0.10)';
    ctx.fillRect(0, 0, outW, outH);
    ctx.restore();

    // 2. Build a feathered organic hair + face silhouette mask (eliminates harsh cutout & background slivers)
    const maskCanvas = document.createElement('canvas');
    maskCanvas.width = outW;
    maskCanvas.height = outH;
    const mctx = maskCanvas.getContext('2d');
    if (mctx) {
      mctx.save();
      mctx.filter = 'blur(3px)';
      mctx.fillStyle = '#ffffff';
      mctx.beginPath();
      // Hair dome top
      mctx.moveTo(120, 20);
      // Right wavy hair down to temple
      mctx.bezierCurveTo(186, 18, 220, 56, 212, 122);
      // Right cheek & jaw tapering cleanly to chin
      mctx.bezierCurveTo(204, 166, 184, 232, 150, 276);
      // Chin
      mctx.quadraticCurveTo(120, 290, 90, 276);
      // Left jaw & cheek up to left temple
      mctx.bezierCurveTo(56, 232, 36, 166, 28, 122);
      // Left wavy hair dome back to top-center
      mctx.bezierCurveTo(20, 56, 54, 18, 120, 20);
      mctx.closePath();
      mctx.fill();
      mctx.restore();

      ctx.save();
      ctx.globalCompositeOperation = 'destination-in';
      ctx.drawImage(maskCanvas, 0, 0);
      ctx.restore();
    }

    onReady(faceCanvas);
  };
  img.src = EMBEDDED_SLEEPER_FACE_PATH;

  return () => {
    cancelled = true;
  };
}
