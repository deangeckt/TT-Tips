import type { Pt } from '../../engine/zones.ts';

/**
 * 3D camera for the court. Engine coordinates are normalised (x 0..1 across the table, y 0..1 along it,
 * me at y = 1). World units are metres: X across, Y toward the viewer, Z up (floor 0, table 0.76).
 */
export interface CameraSpec {
  kind: 'persp' | 'ortho';
  pos: [number, number, number];
  target: [number, number, number];
  /** perspective: focal length; ortho: pixels per metre */
  focal: number;
}

export const TABLE_W = 1.525;
export const TABLE_L = 2.74;
export const TABLE_H = 0.76;

export interface Proj {
  x: number;
  y: number;
  /** screen pixels per metre at this depth (for sizing sprites) */
  k: number;
}

export interface Camera {
  spec: CameraSpec;
  /** project a normalised table point at height z (metres above the floor) */
  p(pt: Pt, z?: number): Proj;
  viewBox: { x: number; y: number; w: number; h: number };
}

const sub = (a: number[], b: number[]) => a.map((v, i) => v - b[i]);
const dot = (a: number[], b: number[]) => a.reduce((s, v, i) => s + v * b[i], 0);
const norm = (a: number[]) => {
  const l = Math.hypot(...a);
  return a.map((v) => v / l);
};

export const toWorld = (pt: Pt, z: number): [number, number, number] => [(pt.x - 0.5) * TABLE_W, pt.y * TABLE_L, z];

/** `reach`: how far behind each end of the table (in table lengths) the frame must show. */
export function makeCamera(spec: CameraSpec, reach: { top: number; bottom: number } = { top: 0.52, bottom: 0.52 }): Camera {
  const f = norm(sub(spec.target, spec.pos));
  const r = [1, 0, 0];
  const u = [0, f[2], -f[1]];
  const project = (pt: Pt, z = TABLE_H): Proj => {
    const d = sub(toWorld(pt, z), spec.pos);
    const xc = dot(d, r);
    const yc = dot(d, u);
    if (spec.kind === 'ortho') return { x: xc * spec.focal, y: -yc * spec.focal, k: spec.focal };
    const zc = Math.max(0.3, dot(d, f));
    return { x: (spec.focal * xc) / zc, y: (-spec.focal * yc) / zc, k: spec.focal / zc };
  };
  // view box: where players can stand (plus head height) at both ends, normalised to 1000 units wide
  const raw: Proj[] = [];
  for (const x of [-0.24, 1.24]) for (const y of [-reach.top, 1 + reach.bottom]) for (const z of [0, 1.8]) raw.push(project({ x, y }, z));
  const rw = Math.max(...raw.map((p) => p.x)) - Math.min(...raw.map((p) => p.x));
  const s = 1000 / rw;
  const scaled = (pt: Pt, z = TABLE_H): Proj => {
    const q = project(pt, z);
    return { x: q.x * s, y: q.y * s, k: q.k * s };
  };
  const pts = raw.map((p) => ({ x: p.x * s, y: p.y * s, k: p.k * s }));
  const xs = pts.map((p) => p.x);
  const ys = pts.map((p) => p.y);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const w = Math.max(...xs) - x0;
  const h = Math.max(...ys) - y0;
  const pad = 0.02 * Math.max(w, h);
  return { spec, p: scaled, viewBox: { x: x0 - pad, y: y0 - pad, w: w + 2 * pad, h: h + 2 * pad } };
}

export const poly = (pts: Proj[]): string => pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/** Quad for a normalised rectangle at height z. */
export function quad(cam: Camera, x0: number, y0: number, x1: number, y1: number, z = TABLE_H): Proj[] {
  return [cam.p({ x: x0, y: y0 }, z), cam.p({ x: x1, y: y0 }, z), cam.p({ x: x1, y: y1 }, z), cam.p({ x: x0, y: y1 }, z)];
}
