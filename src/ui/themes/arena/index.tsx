import './arena.css';
import { fhDir } from '../../../engine/scene.ts';
import { poly, quad, TABLE_H, type Camera } from '../../court/camera.ts';
import type { Theme } from '../types.ts';

/** Vertical panel (barrier) between two floor points. */
function Panel({ cam, x0, y0, x1, y1, h, fill }: { cam: Camera; x0: number; y0: number; x1: number; y1: number; h: number; fill: string }) {
  const pts = [cam.p({ x: x0, y: y0 }, 0), cam.p({ x: x1, y: y1 }, 0), cam.p({ x: x1, y: y1 }, h), cam.p({ x: x0, y: y0 }, h)];
  return <polygon points={poly(pts)} fill={fill} stroke="#0a0c11" stroke-width="2" />;
}

export const theme: Theme = {
  id: 'arena',
  name: 'Pro Arena',
  blurb: 'Blue table, red court, TV-style camera.',
  camera: { kind: 'persp', pos: [0, 10.5, 8], target: [0, 1.37, 0.3], focal: 1 },
  typewriter: false,
  ballRadius: 4.5,
  Defs: () => (
    <defs>
      <linearGradient id="arena-table" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#1a4a84" />
        <stop offset="1" stop-color="#2160a8" />
      </linearGradient>
      <linearGradient id="arena-floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#5e1420" />
        <stop offset="1" stop-color="#9a2434" />
      </linearGradient>
      <linearGradient id="arena-barrier" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#22314f" />
        <stop offset="1" stop-color="#121a2c" />
      </linearGradient>
      <radialGradient id="arena-light" cx="0.5" cy="0.45" r="0.6">
        <stop offset="0" stop-color="#fff" stop-opacity="0.14" />
        <stop offset="1" stop-color="#fff" stop-opacity="0" />
      </radialGradient>
      <radialGradient id="arena-ball" cx="0.35" cy="0.35" r="0.7">
        <stop offset="0" stop-color="#fff" />
        <stop offset="1" stop-color="#ffd7a8" />
      </radialGradient>
    </defs>
  ),
  Backdrop: ({ cam }) => {
    const vb = cam.viewBox;
    const floor = quad(cam, -0.75, -0.75, 1.75, 1.75, 0);
    return (
      <g>
        <rect x={vb.x - 3000} y={vb.y - 3000} width={vb.w + 6000} height={vb.h + 6000} fill="#0b0d12" />
        <polygon points={poly(floor)} fill="url(#arena-floor)" />
        <polygon points={poly(quad(cam, -0.6, -0.6, 1.6, 1.6, 0))} fill="none" stroke="rgb(255 255 255 / 0.25)" stroke-width="3" />
        <Panel cam={cam} x0={-0.75} y0={-0.75} x1={1.75} y1={-0.75} h={0.75} fill="url(#arena-barrier)" />
        <Panel cam={cam} x0={-0.75} y0={-0.75} x1={-0.75} y1={1.2} h={0.75} fill="url(#arena-barrier)" />
        <Panel cam={cam} x0={1.75} y0={-0.75} x1={1.75} y1={1.2} h={0.75} fill="url(#arena-barrier)" />
        <polygon points={poly(floor)} fill="url(#arena-light)" />
      </g>
    );
  },
  Table: ({ cam }) => {
    const top = quad(cam, 0, 0, 1, 1);
    const t2 = TABLE_H - 0.03;
    const front = [cam.p({ x: 0, y: 1 }), cam.p({ x: 1, y: 1 }), cam.p({ x: 1, y: 1 }, t2), cam.p({ x: 0, y: 1 }, t2)];
    const legs = [[0.1, 0.12], [0.9, 0.12], [0.1, 0.88], [0.9, 0.88]].map(([x, y], i) => {
      const a = cam.p({ x, y }, t2);
      const b = cam.p({ x, y }, 0);
      return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#1b1f27" stroke-width={a.k * 0.05} />;
    });
    const shadow = quad(cam, -0.03, -0.02, 1.03, 1.02, 0);
    const c0 = cam.p({ x: 0.5, y: 0 });
    const c1 = cam.p({ x: 0.5, y: 1 });
    const edge = quad(cam, 0.013, 0.007, 0.987, 0.993);
    return (
      <g>
        <polygon points={poly(shadow)} fill="rgb(0 0 0 / 0.35)" />
        {legs}
        <polygon points={poly(front)} fill="#0f2c50" />
        <polygon points={poly(top)} fill="url(#arena-table)" />
        <polygon points={poly(edge)} fill="none" stroke="#f5f7fa" stroke-width={c1.k * 0.02} />
        <line x1={c0.x} y1={c0.y} x2={c1.x} y2={c1.y} stroke="#f5f7fa" stroke-width={c1.k * 0.005} opacity="0.9" />
      </g>
    );
  },
  Net: ({ cam }) => {
    const h = TABLE_H + 0.1525;
    const l0 = cam.p({ x: -0.1, y: 0.5 });
    const r0 = cam.p({ x: 1.1, y: 0.5 });
    const l1 = cam.p({ x: -0.1, y: 0.5 }, h);
    const r1 = cam.p({ x: 1.1, y: 0.5 }, h);
    const k = l1.k;
    return (
      <g>
        <polygon points={poly([l0, r0, r1, l1])} fill="rgb(20 24 32 / 0.55)" stroke="rgb(255 255 255 / 0.15)" />
        <line x1={l1.x} y1={l1.y} x2={r1.x} y2={r1.y} stroke="#f5f7fa" stroke-width={k * 0.02} />
        <line x1={l0.x} y1={l0.y} x2={l1.x} y2={l1.y} stroke="#2a2f3a" stroke-width={k * 0.03} />
        <line x1={r0.x} y1={r0.y} x2={r1.x} y2={r1.y} stroke="#2a2f3a" stroke-width={k * 0.03} />
      </g>
    );
  },
  Player: ({ cam, pos, label, active }) => {
    const feet = cam.p(pos, 0);
    const k = feet.k;
    const d = fhDir(pos.side, pos.hand); // forehand side on screen
    const shirt = pos.side === 'me' ? '#ffc800' : '#7fd4ff';
    const H = feet.y - cam.p(pos, 1.75).y;
    const hip = { x: feet.x, y: feet.y - H * 0.47 };
    const sh = { x: feet.x, y: feet.y - H * 0.8 };
    const head = { x: feet.x, y: feet.y - H * 0.9 };
    const reach = active ? 0.42 : 0.3;
    const hand = { x: sh.x + d * k * reach, y: sh.y + H * (active ? 0.1 : 0.2) };
    const fs = Math.max(16, k * 0.16);
    return (
      <g>
        <ellipse cx={feet.x} cy={feet.y} rx={k * 0.32} ry={k * 0.1} fill="rgb(0 0 0 / 0.45)" />
        <path d={`M${feet.x - k * 0.14},${feet.y} L${hip.x - k * 0.06},${hip.y} M${feet.x + k * 0.14},${feet.y} L${hip.x + k * 0.06},${hip.y}`} stroke="#1d2230" stroke-width={k * 0.09} stroke-linecap="round" />
        <path d={`M${hip.x - k * 0.15},${hip.y} L${sh.x - k * 0.19},${sh.y} L${sh.x + k * 0.19},${sh.y} L${hip.x + k * 0.15},${hip.y} Z`} fill={shirt} stroke="#0b0d12" stroke-width="1.5" />
        <path d={`M${sh.x + d * k * 0.17},${sh.y + 2} L${hand.x},${hand.y}`} stroke="#e8b48a" stroke-width={k * 0.06} stroke-linecap="round" />
        <path d={`M${sh.x - d * k * 0.17},${sh.y + 2} L${sh.x - d * k * 0.26},${sh.y + H * 0.22}`} stroke="#e8b48a" stroke-width={k * 0.06} stroke-linecap="round" />
        <ellipse cx={hand.x + d * k * 0.05} cy={hand.y - k * 0.06} rx={k * 0.085} ry={k * 0.1} fill="#d62d3a" stroke="#111" stroke-width="1.5" />
        <circle cx={head.x} cy={head.y - k * 0.04} r={k * 0.11} fill="#e8b48a" stroke="#0b0d12" stroke-width="1.5" />
        <path d={`M${head.x - k * 0.11},${head.y - k * 0.06} a${k * 0.11},${k * 0.11} 0 0 1 ${k * 0.22},0`} fill="#2b1d14" />
        {/* the near player's name goes on the floor below the feet, not over the table */}
        <text x={feet.x} y={pos.side === 'me' ? feet.y + k * 0.1 + fs : head.y - k * 0.22} font-size={fs} text-anchor="middle" fill="#fff" font-weight="700" style={{ paintOrder: 'stroke', stroke: '#0b0d12', strokeWidth: fs * 0.25 }}>{label}</text>
      </g>
    );
  },
  Ball: ({ r }) => <circle r={r} fill="url(#arena-ball)" stroke="#c96f12" stroke-width={r * 0.12} />,
};
