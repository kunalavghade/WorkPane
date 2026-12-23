/**
 * Generates the extension icon set with zero dependencies.
 *
 * A hand-rolled PNG encoder is used deliberately: icons are the only binary
 * assets in the repo, and pulling a native image library in just to draw four
 * rounded squares would bloat install time and the lockfile.
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'icons');
const SIZES = [16, 32, 48, 128];
const SS = 4; // supersampling factor for anti-aliasing

const GRADIENT_FROM = [99, 102, 241]; // indigo-500
const GRADIENT_TO = [139, 92, 246]; // violet-500
const MARK = [255, 255, 255];

// ---------------------------------------------------------------------------
// Tiny PNG encoder (RGBA, 8-bit, no interlacing)
// ---------------------------------------------------------------------------
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const body = Buffer.concat([typeBuf, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([length, body, crc]);
}

function encodePng(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type: RGBA
  ihdr[10] = 0; // deflate
  ihdr[11] = 0; // adaptive filtering
  ihdr[12] = 0; // no interlace

  // One filter byte (0 = none) per scanline.
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------
// Shape maths (all in unit space 0..1, supersampled)
// ---------------------------------------------------------------------------
const roundedRect = (x, y, rect, radius) => {
  const { x0, y0, x1, y1 } = rect;
  const dx = Math.max(x0 + radius - x, 0, x - (x1 - radius));
  const dy = Math.max(y0 + radius - y, 0, y - (y1 - radius));
  if (x < x0 || x > x1 || y < y0 || y > y1) return false;
  if (dx === 0 || dy === 0) return true;
  return dx * dx + dy * dy <= radius * radius;
};

const mix = (a, b, t) => [
  Math.round(a[0] + (b[0] - a[0]) * t),
  Math.round(a[1] + (b[1] - a[1]) * t),
  Math.round(a[2] + (b[2] - a[2]) * t),
];

function renderIcon(size) {
  const dim = size * SS;
  const acc = new Float32Array(dim * dim * 4);

  const pad = size <= 20 ? 0.02 : 0.03;
  const plate = { x0: pad, y0: pad, x1: 1 - pad, y1: 1 - pad };
  const plateRadius = 0.23;

  // Two panes: a tall one on the left, a shorter one on the right, which reads
  // as "split view" even at 16px.
  const inset = size <= 20 ? 0.2 : 0.21;
  const gap = size <= 20 ? 0.1 : 0.085;
  const paneW = (1 - inset * 2 - gap) / 2;
  const paneTop = inset + (size <= 20 ? 0 : 0.015);
  const paneBottom = 1 - inset;
  const paneRadius = size <= 20 ? 0.02 : 0.055;

  const left = { x0: inset, y0: paneTop, x1: inset + paneW, y1: paneBottom };
  const right = { x0: inset + paneW + gap, y0: paneTop + (size <= 20 ? 0 : 0.09), x1: 1 - inset, y1: paneBottom };

  for (let py = 0; py < dim; py += 1) {
    for (let px = 0; px < dim; px += 1) {
      const x = (px + 0.5) / dim;
      const y = (py + 0.5) / dim;
      const idx = (py * dim + px) * 4;

      if (!roundedRect(x, y, plate, plateRadius)) continue;

      const t = Math.min(1, Math.max(0, (x * 0.45 + y * 0.55)));
      let [r, g, b] = mix(GRADIENT_FROM, GRADIENT_TO, t);

      // Subtle top-light sheen so the plate does not look flat on light chrome.
      const sheen = Math.max(0, 1 - y * 2.2) * 0.16;
      r = Math.min(255, Math.round(r + (255 - r) * sheen));
      g = Math.min(255, Math.round(g + (255 - g) * sheen));
      b = Math.min(255, Math.round(b + (255 - b) * sheen));

      if (roundedRect(x, y, left, paneRadius) || roundedRect(x, y, right, paneRadius)) {
        [r, g, b] = MARK;
      }

      acc[idx] = r;
      acc[idx + 1] = g;
      acc[idx + 2] = b;
      acc[idx + 3] = 255;
    }
  }

  // Box-filter downsample from the supersampled buffer.
  const out = Buffer.alloc(size * size * 4);
  const samples = SS * SS;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let sy = 0; sy < SS; sy += 1) {
        for (let sx = 0; sx < SS; sx += 1) {
          const i = ((y * SS + sy) * dim + (x * SS + sx)) * 4;
          const alpha = acc[i + 3] / 255;
          r += acc[i] * alpha;
          g += acc[i + 1] * alpha;
          b += acc[i + 2] * alpha;
          a += alpha;
        }
      }
      const o = (y * size + x) * 4;
      if (a > 0) {
        out[o] = Math.round(r / a);
        out[o + 1] = Math.round(g / a);
        out[o + 2] = Math.round(b / a);
      }
      out[o + 3] = Math.round((a / samples) * 255);
    }
  }

  return encodePng(size, size, out);
}

mkdirSync(OUT_DIR, { recursive: true });
for (const size of SIZES) {
  const png = renderIcon(size);
  writeFileSync(resolve(OUT_DIR, `icon${size}.png`), png);
  console.log(`icons/icon${size}.png  ${(png.length / 1024).toFixed(1)} kB`);
}
