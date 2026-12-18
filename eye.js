// The V2 portrait uses coordinates on a 1254 px print. Only this recess is repainted.
const LEFT = 738, TOP = 496, WIDTH = 146, HEIGHT = 238;
const PEEK = 1.875;
const clamp = x => Math.min(1, Math.max(0, x));
function smooth(a, b, x) {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
}
function bell(x, centre, width) {
  const d = (x - centre) / width;
  return Math.abs(d) > 3.5 ? 0 : Math.exp(-d * d);
}

// Compute the inverse mapping once. Keep the painted yellow paper and the rim in front.
function makeWindow() {
  const n = WIDTH * HEIGHT;
  const pixel = new Uint32Array(n);
  const u = new Float32Array(n), sx = new Float32Array(n), sy = new Float32Array(n);
  const matte = new Float32Array(n), light = new Float32Array(n);
  let count = 0;
  for (let i = 0; i < n; ++i) {
    const x = LEFT + i % WIDTH + 0.5, y = TOP + Math.floor(i / WIDTH) + 0.5;
    const s = (x - 739 - (y - 524) * 0.092) / (142 - (y - 524) * 0.086);
    const t = (y - 524 + 25 * s) / (183 + 48 * s);
    const du = Math.min(s, 1 - s), dv = Math.min(t, 1 - t);
    if (du <= 0 || dv <= 0) continue;
    const paper = smooth(749.6, 751, x - (y - 628) * 0.088)
      * smooth(792, 788.6, x - (y - 626) * 0.035)
      * smooth(625, 629, y + (x - 749) * 0.086)
      * smooth(690, 686, y + (x - 751) * 0.078);
    const alpha = smooth(0, 0.022, du) * smooth(0, 0.016, dv) * (1 - paper);
    if (alpha < 0.001) continue;
    pixel[count] = i * 4;
    u[count] = s;
    sx[count] = 14 + 75.7 * s + (6.9 - 5.3 * s) * t;
    sy[count] = 26.4 - 13.1 * s + (84.5 + 21.7 * s) * t + 37.6 * t * (1 - t);
    matte[count] = 255 * alpha;
    light[count] = 0.55 + 0.45 * smooth(0.01, 0.18, du) * smooth(0, 0.19, dv);
    ++count;
  }
  return { count, pixel, u, sx, sy, matte, light };
}

// Bilinear sampling of the 128 × 132 crop from the desktop concept.
function channel(src, i, dx, dy) {
  const a = src[i] + (src[i + 4] - src[i]) * dx;
  const b = src[i + 512] + (src[i + 516] - src[i + 512]) * dx;
  return a + (b - a) * dy;
}

export function createEye(plate) {
  const patch = document.createElement('canvas');
  patch.width = WIDTH;
  patch.height = HEIGHT;
  const pen = patch.getContext('2d', { willReadFrequently: true });
  pen.drawImage(plate, 0, 0, 128, 132);
  const src = pen.getImageData(0, 0, 128, 132).data;
  const frame = pen.createImageData(WIDTH, HEIGHT);
  const out = frame.data;
  const { count, pixel, u, sx, sy, matte, light } = makeWindow();

  return function drawEye(ctx, time, lookX = 0, lookY = 0, blink = 0, mobile = false) {
    const a = time - PEEK;
    if (a <= 0) return;
    const approach = 1 - smooth(0, 0.624, a);
    const dx = -29 * approach + 0.8 * bell(a, 0.644, 0.109) - 0.36 * Math.sin(4 * a);
    const dy = -4.8 * approach - 0.36 * Math.sin(4.4 * a);
    const opacity = smooth(0, 0.209, a);
    const shine = 1 + 0.055 * bell(a, 0.87, 0.30);
    const glint = 0.37 * smooth(0.31, 0.58, a) * (1 + 0.6 * bell(a, 0.727, 0.081));
    const lid = smooth(0.214, 0.505, a) * (1 - clamp(blink))
      * (1 - 0.105 * bell(a, 0.603, 0.1) - 0.032 * bell(a, 1.78, 0.2));
    const gaze = 1 - smooth(0.578, 0.709, a);
    const fix = 0.59 * bell(a, 0.725, 0.048) - 0.69 * smooth(1.65, 1.724, a)
      + 0.65 * smooth(1.994, 2.086, a)
      + (mobile ? 1.1 : 2.5) * (smooth(1.36, 1.47, a) - smooth(2.48, 2.61, a));
    const glanceDown = mobile ? 1.1 * (smooth(1.44, 1.54, a) - smooth(2.56, 2.69, a)) : 0;
    // Ease out of the directed glance before accepting the visitor's gaze.
    const follow = smooth(2.55, 2.95, a);
    const gazeX = 5.5 * gaze + fix - 6.4 * follow * lookX;
    const gazeY = 1.4 * gaze + 0.14 * Math.sin(6 * a) + glanceDown;
    const trackY = 1.8 * follow * lookY;

    for (let i = 0; i < count; ++i) {
      const y = Math.max(sy[i] + dy, 28.9 - 14.25 * u[i]);
      const left = 15 + (y - 24) * 0.088;
      const behind = smooth(-14, 13, sx[i] + dx - left);
      const x = Math.max(sx[i] + dx, left + 1.5);
      let xp = x, yp = y, shadow = 1, catchlight = 0;
      const h = (x - 29.1) / 53.5;
      if (h > 0 && h < 1 && y > 35 && y < 99) {
        const crown = 4 * h * (1 - h);
        const edge = 76.4 - 2.9 * h;
        const high = edge - 12.25 * crown, low = edge + 4.85 * crown;
        const seam = high + (low - high) * (1 - lid) * 0.867;
        const under = low - (low - high) * (1 - lid) * 0.165;
        if (y < seam) {
          const rel = clamp((y - 36) / (seam - 36));
          yp -= (seam - high) * rel * rel * (1.36 - 0.36 * rel);
        } else if (y > under) {
          yp += (low - under) * smooth(98, under, y);
        } else {
          const iris = smooth(0, 0.205, h) * smooth(1, 0.75, h);
          xp += iris * gazeX;
          // Keep the eyelid edges stationary when looking up or down.
          const steer = smooth(0, 3, y - high) * smooth(0, 3.8, low - y);
          yp -= iris * (gazeY + trackY * steer);
        }
        const line = bell(y, seam, 1.08) * smooth(0, 0.25, crown);
        shadow = (1 - line * (0.42 + 0.38 * (1 - lid)))
          * (1 - 0.25 * bell(y, seam + 1.3, 2) * crown);
        catchlight = glint * bell(xp, 51, 1.04) * bell(yp, 68.7, 0.96);
      }
      const start = 4 * ((yp | 0) * 128 + (xp | 0));
      const fx = xp - (xp | 0), fy = yp - (yp | 0);
      let r = channel(src, start, fx, fy);
      let g = channel(src, start + 1, fx, fy);
      let b = channel(src, start + 2, fx, fy);
      // Reconstruct skin behind the foreground block when the portrait leans in.
      if (xp < 49 && yp >= 82) {
        const weight = smooth(82, 91, yp) * smooth(49, 40, xp);
        const cx = 41 + 0.19 * Math.abs(41 - xp), cy = Math.min(yp, 110);
        const k = 4 * ((cy | 0) * 128 + (cx | 0));
        const factor = 0.57 + 0.43 * smooth(14, 40, xp);
        const fracX = cx - (cx | 0), fracY = cy - (cy | 0);
        r += (channel(src, k, fracX, fracY) * factor - r) * weight;
        g += (channel(src, k + 1, fracX, fracY) * factor - g) * weight;
        b += (channel(src, k + 2, fracX, fracY) * factor - b) * weight;
      }
      const enter = smooth(0.02, 0.49, a + 0.089 * (u[i] - 0.5));
      const lum = enter * (0.28 + 0.72 * behind) * light[i] * shine;
      const p = pixel[i];
      out[p] = (r * shadow + 255 * catchlight) * lum;
      out[p + 1] = (g * shadow + 202 * catchlight) * lum;
      out[p + 2] = (b * shadow + 106 * catchlight) * lum;
      out[p + 3] = matte[i] * opacity;
    }
    pen.putImageData(frame, 0, 0);
    ctx.drawImage(patch, LEFT, TOP);
  };
}
