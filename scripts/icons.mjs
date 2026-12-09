// Generates the PWA PNG icons without dependencies (no image tools needed): node scripts/icons.mjs
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const CRC = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type, data) => {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
};
function png(size, draw) {
  const px = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    // 4x4 supersampling for smooth edges
    let r = 0, g = 0, b = 0, a = 0;
    for (let sy = 0; sy < 4; sy++) for (let sx = 0; sx < 4; sx++) {
      const c = draw((x + (sx + 0.5) / 4) / size, (y + (sy + 0.5) / 4) / size);
      r += c[0] * c[3]; g += c[1] * c[3]; b += c[2] * c[3]; a += c[3];
    }
    const i = (y * size + x) * 4;
    px[i] = a ? r / a : 0; px[i + 1] = a ? g / a : 0; px[i + 2] = a ? b / a : 0; px[i + 3] = (a / 16) * 255;
  }
  const raw = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) px.copy(raw, y * (size * 4 + 1) + 1, y * size * 4, (y + 1) * size * 4);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16), 1];
const BG = hex('#0f380f'), BLADE = hex('#9bbc0f'), HANDLE = hex('#8bac0f'), BALL = hex('#e8f5c8'), NONE = [0, 0, 0, 0];

function logo(inset, rounded) {
  const s = 1 - 2 * inset;
  return (u, v) => {
    const x = (u - inset) / s * 32, y = (v - inset) / s * 32;
    if (rounded) {
      const r = 6, cx = Math.min(Math.max(u * 32, r), 32 - r), cy = Math.min(Math.max(v * 32, r), 32 - r);
      if (Math.hypot(u * 32 - cx, v * 32 - cy) > r) return NONE;
    }
    if (Math.hypot(x - 25.5, y - 7) < 3) return BALL;
    if (Math.hypot(x - 13, y - 13) < 9) return BLADE;
    // handle: 5x10 rect rotated -45deg around (20, 23.5)
    const a = Math.PI / 4, dx = x - 20, dy = y - 23.5;
    const rx = dx * Math.cos(a) - dy * Math.sin(a), ry = dx * Math.sin(a) + dy * Math.cos(a);
    if (Math.abs(rx) < 2.5 && Math.abs(ry) < 5) return HANDLE;
    return BG;
  };
}

writeFileSync('public/icons/icon-192.png', png(192, logo(0, true)));
writeFileSync('public/icons/icon-512.png', png(512, logo(0, true)));
writeFileSync('public/icons/icon-512-maskable.png', png(512, logo(0.12, false)));
writeFileSync('public/icons/apple-touch-icon.png', png(180, logo(0.06, false)));
console.log('icons written');
