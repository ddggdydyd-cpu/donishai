import fs from 'node:fs';
import zlib from 'node:zlib';

fs.mkdirSync('public', { recursive: true });

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const t = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.concat([t, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcBuf), 0);
  return Buffer.concat([len, t, data, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function lerp(a, b, t) {
  return a + (b - a) * Math.max(0, Math.min(1, t));
}

function mixColor(c1, c2, t) {
  return [lerp(c1[0], c2[0], t), lerp(c1[1], c2[1], t), lerp(c1[2], c2[2], t)];
}

function blendPixel(buf, idx, r, g, b, a) {
  if (a <= 0) return;
  const sa = a / 255;
  const da = buf[idx + 3] / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  buf[idx] = Math.round((r * sa + buf[idx] * da * (1 - sa)) / outA);
  buf[idx + 1] = Math.round((g * sa + buf[idx + 1] * da * (1 - sa)) / outA);
  buf[idx + 2] = Math.round((b * sa + buf[idx + 2] * da * (1 - sa)) / outA);
  buf[idx + 3] = Math.round(outA * 255);
}

function sdRoundBox(px, py, bx, by, r) {
  const dx = Math.abs(px) - bx + r;
  const dy = Math.abs(py) - by + r;
  return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r;
}

function sdDiamond(px, py, rx, ry) {
  const ax = Math.abs(px) / rx;
  const ay = Math.abs(py) / ry;
  const norm = Math.hypot(1 / rx, 1 / ry);
  return (ax + ay - 1) / norm;
}

function renderIcon(size, { maskable = false, rounded = true } = {}) {
  const buf = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.68 : 0.86;
  const cBlue = [96, 165, 250];
  const cIndigo = [99, 102, 241];
  const cViolet = [168, 85, 247];
  const cLightBlue = [147, 197, 253];
  const cLightViolet = [192, 132, 252];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const nx = (x + 0.5) / size - 0.5;
      const ny = (y + 0.5) / size - 0.5;
      const gradT = (x + y) / (2 * size);

      const bgR = lerp(8, 20, gradT);
      const bgG = lerp(12, 29, gradT);
      const bgB = lerp(24, 62, gradT);

      let bgAlpha = 255;
      if (rounded && !maskable) {
        const boxDist = sdRoundBox(nx, ny, 0.5, 0.5, 0.22) * size;
        bgAlpha = Math.max(0, Math.min(1, 0.5 - boxDist)) * 255;
      }

      buf[idx] = Math.round(bgR);
      buf[idx + 1] = Math.round(bgG);
      buf[idx + 2] = Math.round(bgB);
      buf[idx + 3] = Math.round(bgAlpha);

      if (bgAlpha <= 0) continue;

      const distCenter = Math.hypot(nx, ny);
      if (distCenter < 0.45) {
        const glowA = Math.pow(1 - distCenter / 0.45, 2) * 58;
        const [gr, gg, gb] = mixColor(cBlue, cViolet, gradT);
        blendPixel(buf, idx, gr, gg, gb, glowA);
      }

      if (!maskable && rounded) {
        const borderDist = Math.abs(sdRoundBox(nx, ny, 0.455, 0.455, 0.19) * size);
        const strokeW = Math.max(1.2, size * 0.014);
        const borderA = Math.max(0, Math.min(1, strokeW * 0.5 + 0.5 - borderDist)) * 110;
        const [br, bg, bb] = mixColor(cBlue, cViolet, gradT);
        blendPixel(buf, idx, br, bg, bb, borderA);
      }

      const outerRx = (0.28 * scale) / 0.86;
      const outerRy = (0.34 * scale) / 0.86;
      const dOuter = Math.abs(sdDiamond(nx, ny, outerRx, outerRy) * size);
      const outerStroke = Math.max(2, size * 0.052 * (scale / 0.86));
      const outerA = Math.max(0, Math.min(1, outerStroke * 0.5 + 0.5 - dOuter)) * 255;
      if (outerA > 0) {
        const pt = Math.max(0, Math.min(1, (nx + ny + 0.4) / 0.8));
        const col =
          pt < 0.5
            ? mixColor(cBlue, cIndigo, pt * 2)
            : mixColor(cIndigo, cViolet, (pt - 0.5) * 2);
        blendPixel(buf, idx, col[0], col[1], col[2], outerA);
      }

      const innerRx = (0.145 * scale) / 0.86;
      const innerRy = (0.18 * scale) / 0.86;
      const dInner = sdDiamond(nx, ny, innerRx, innerRy) * size;
      const innerA = Math.max(0, Math.min(1, 0.5 - dInner)) * 240;
      if (innerA > 0) {
        const pt = Math.max(0, Math.min(1, (nx + ny + 0.25) / 0.5));
        const col = mixColor(cLightBlue, cLightViolet, pt);
        blendPixel(buf, idx, col[0], col[1], col[2], innerA);
      }
    }
  }
  return encodePng(size, size, buf);
}

fs.writeFileSync('public/pwa-192x192.png', renderIcon(192, { maskable: false, rounded: true }));
fs.writeFileSync('public/pwa-512x512.png', renderIcon(512, { maskable: false, rounded: true }));
fs.writeFileSync(
  'public/pwa-maskable-512x512.png',
  renderIcon(512, { maskable: true, rounded: false }),
);
fs.writeFileSync('public/apple-touch-icon.png', renderIcon(180, { maskable: false, rounded: false }));
