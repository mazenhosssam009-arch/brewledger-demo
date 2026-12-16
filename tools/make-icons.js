// Draws the app icon (a white cup on the accent colour) as PNG files, with no
// dependencies. Run: node tools/make-icons.js   (from demo-pwa/)
// Replace these PNGs with the client's logo when their branding is chosen.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

// Diagonal gradient from espresso (top-left) to caramel (bottom-right).
const BG_A = [43, 26, 17];   // #2b1a11
const BG_B = [194, 97, 42];  // #c2612a
const FG = [255, 244, 232];
const bgAt = (x, y) => { const t = Math.min(1, Math.max(0, (x + y) / 2 * 1.15 - 0.1)); return BG_A.map((a, i) => a + (BG_B[i] - a) * t * t); };

const CRC = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
const crc32 = buf => { let c = -1; for (const b of buf) c = CRC[(c ^ b) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, px) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 2; // 8-bit RGB
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y++) { raw[y * (size * 3 + 1)] = 0; px.copy(raw, y * (size * 3 + 1) + 1, y * size * 3, (y + 1) * size * 3); }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

// Signed-distance shapes in a 0..1 square; `s` scales the cup about the centre.
const box = (x, y, cx, cy, hw, hh, r) => { const qx = Math.abs(x - cx) - hw + r, qy = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r; };
const seg = (x, y, ax, ay, bx, by, r) => { const px = x - ax, py = y - ay, dx = bx - ax, dy = by - ay; const h = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy))); return Math.hypot(px - dx * h, py - dy * h) - r; };
function cup(x, y, s) {
  x = 0.5 + (x - 0.5) / s; y = 0.5 + (y - 0.5) / s;
  const body = Math.max(box(x, y, 0.45, 0.50, 0.19, 0.20, 0.09), 0.38 - y); // flat top, round bottom
  const ring = Math.abs(Math.hypot(x - 0.645, y - 0.52) - 0.07) - 0.028;
  const handle = Math.max(ring, 0.6 - x);
  const saucer = seg(x, y, 0.22, 0.77, 0.68, 0.77, 0.022);
  const steam1 = seg(x, y, 0.38, 0.24, 0.38, 0.33, 0.022);
  const steam2 = seg(x, y, 0.50, 0.21, 0.50, 0.33, 0.022);
  return Math.min(body, handle, saucer, steam1, steam2);
}
function draw(size, scale) {
  const px = Buffer.alloc(size * size * 3), SS = 4;
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let cover = 0;
    for (let j = 0; j < SS; j++) for (let i = 0; i < SS; i++) if (cup((x + (i + 0.5) / SS) / size, (y + (j + 0.5) / SS) / size, scale) <= 0) cover++;
    const a = cover / (SS * SS), o = (y * size + x) * 3;
    const BG = bgAt(x / size, y / size);
    for (let c = 0; c < 3; c++) px[o + c] = Math.round(BG[c] * (1 - a) + FG[c] * a);
  }
  return png(size, px);
}

const out = path.join(__dirname, '..', 'icons');
fs.mkdirSync(out, { recursive: true });
const files = [['icon-64.png', 64, 1], ['icon-192.png', 192, 1], ['icon-512.png', 512, 1], ['apple-touch-icon.png', 180, 0.95], ['icon-maskable-512.png', 512, 0.78]];
for (const [name, size, scale] of files) { fs.writeFileSync(path.join(out, name), draw(size, scale)); console.log('wrote', name); }
