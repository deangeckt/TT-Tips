import type { BallSeg } from '../../engine/scene.ts';
import type { Pt } from '../../engine/zones.ts';
import { TABLE_H, type Camera, type Proj } from './camera.ts';

/** Sampled 3D ball flight for one stroke, projected to the screen. */
export interface Flight {
  pts: Proj[];
  /** shadow on the table / floor */
  shadow: Proj[];
  bounces: Proj[];
  ghost?: Proj;
  contact: Proj;
  end: Proj;
}

const ARC: Record<BallSeg['speed'], number> = { slow: 0.34, med: 0.22, fast: 0.13 };

function arcHeight(seg: BallSeg, i: number): number {
  if (seg.stroke === 'serve') return i === 0 ? 0.07 : 0.13;
  if (seg.stroke === 'push' || seg.stroke === 'drop') return 0.12;
  if (seg.stroke === 'chop') return 0.2;
  return ARC[seg.speed];
}

export function flight(cam: Camera, seg: BallSeg, samples = 14): Flight {
  const contactZ = TABLE_H + (seg.stroke === 'serve' ? 0.1 : 0.18);
  const legs: { a: Pt; b: Pt; za: number; zb: number; h: number }[] = [];
  let from = seg.contact;
  let z = contactZ;
  seg.bounces.forEach((b, i) => {
    legs.push({ a: from, b, za: z, zb: TABLE_H, h: arcHeight(seg, i) });
    from = b;
    z = TABLE_H;
  });
  // short tail after the last bounce, rising toward the receiver
  const last = seg.bounces[seg.bounces.length - 1];
  const prev = seg.bounces.length > 1 ? seg.bounces[seg.bounces.length - 2] : seg.contact;
  const dir = { x: last.x - prev.x, y: last.y - prev.y };
  const len = Math.hypot(dir.x, dir.y) || 1;
  const tailLen = seg.ghost ? 0 : 0.13;
  if (tailLen) {
    const end = { x: last.x + (dir.x / len) * tailLen, y: last.y + (dir.y / len) * tailLen };
    legs.push({ a: last, b: end, za: TABLE_H, zb: TABLE_H + 0.14, h: 0.06 });
  }
  const pts: Proj[] = [];
  const shadow: Proj[] = [];
  legs.forEach((g, li) => {
    for (let s = li === 0 ? 0 : 1; s <= samples; s++) {
      const t = s / samples;
      const pt = { x: g.a.x + (g.b.x - g.a.x) * t, y: g.a.y + (g.b.y - g.a.y) * t };
      const zz = g.za + (g.zb - g.za) * t + 4 * g.h * t * (1 - t);
      pts.push(cam.p(pt, zz));
      const onTable = pt.y >= 0 && pt.y <= 1 && pt.x >= 0 && pt.x <= 1;
      shadow.push(cam.p(pt, onTable ? TABLE_H : 0));
    }
  });
  return {
    pts, shadow,
    bounces: seg.bounces.map((b) => cam.p(b)),
    ghost: seg.ghost ? cam.p(seg.ghost) : undefined,
    contact: pts[0],
    end: pts[pts.length - 1],
  };
}

/** Smooth SVG path through points (Catmull-Rom to cubic Bezier). */
export function smoothPath(pts: Proj[]): string {
  if (pts.length < 2) return '';
  let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] ?? p2;
    const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 };
    const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 };
    d += ` C${c1.x.toFixed(1)},${c1.y.toFixed(1)} ${c2.x.toFixed(1)},${c2.y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Line caps (round, or square in retro) stick out half the stroke width past each end of every dash, so each
 * gap shrinks by one full stroke width. The thickest line is the current ball in retro: 6 × 1.4 = 8.4.
 * Every gap below is CAP + the gap you actually see, or the dashes merge into a solid (= topspin) line.
 */
const CAP = 9;

/** Line style per spin family: shared by all themes so the legend means the same everywhere. */
export function spinDash(spin: string): string | undefined {
  if (spin === 'back' || spin === 'heavyBack' || spin === 'sideBack') return `8 ${CAP + 8}`;
  if (spin === 'none' || spin === 'float') return `0.1 ${CAP + 6}`; // the caps draw the dots
  if (spin === 'side') return `14 ${CAP + 6} 0.1 ${CAP + 6}`;
  return undefined;
}
