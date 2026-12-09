import '@fontsource/caveat/400.css';
import '@fontsource/caveat/700.css';
import '@fontsource/amatic-sc/700.css';
import './board.css';
import { poly, quad } from '../../court/camera.ts';
import { L } from '../../../engine/i18n.ts';
import type { Theme } from '../types.ts';

const CHALK = '#f3f1e7';

export const theme: Theme = {
  id: 'board',
  name: 'Coach\'s Board',
  blurb: 'Chalk on a tactics board, magnet players.',
  camera: { kind: 'ortho', pos: [0, 1.37, 20], target: [0, 1.37, 0], focal: 1 },
  typewriter: false,
  ballRadius: 4,
  labelScale: 1.3,
  Defs: () => (
    <defs>
      {/* chalkboard grain */}
      <filter id="board-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
        <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.95  0 0 0 0 0.95  0 0 0 0 0.9  0 0 0 0.09 0" />
      </filter>
      {/* chalk strokes: rough, broken edges */}
      <filter id="chalk" x="-5%" y="-5%" width="110%" height="110%">
        <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="3" result="t" />
        <feDisplacementMap in="SourceGraphic" in2="t" scale="4" xChannelSelector="R" yChannelSelector="G" result="d" />
        <feTurbulence type="fractalNoise" baseFrequency="1.6" numOctaves="1" seed="11" result="holes" />
        <feColorMatrix in="holes" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2.2 1.7" result="mask" />
        <feComposite in="d" in2="mask" operator="in" />
      </filter>
      <radialGradient id="board-mag-me" cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stop-color="#ffe08a" /><stop offset="1" stop-color="#c8901a" />
      </radialGradient>
      <radialGradient id="board-mag-opp" cx="0.35" cy="0.3" r="0.75">
        <stop offset="0" stop-color="#ff9a8a" /><stop offset="1" stop-color="#b3362b" />
      </radialGradient>
    </defs>
  ),
  Backdrop: ({ cam }) => {
    const vb = cam.viewBox;
    return (
      <g>
        <rect x={vb.x - 3000} y={vb.y - 3000} width={vb.w + 6000} height={vb.h + 6000} fill="#213a2c" />
        <rect x={vb.x - 3000} y={vb.y - 3000} width={vb.w + 6000} height={vb.h + 6000} filter="url(#board-grain)" />
        {/* faint smudges of old diagrams */}
        <ellipse cx={vb.x + vb.w * 0.2} cy={vb.y + vb.h * 0.15} rx={vb.w * 0.25} ry={vb.h * 0.05} fill="#f3f1e7" opacity="0.03" />
        <ellipse cx={vb.x + vb.w * 0.8} cy={vb.y + vb.h * 0.85} rx={vb.w * 0.2} ry={vb.h * 0.06} fill="#f3f1e7" opacity="0.035" />
      </g>
    );
  },
  Table: ({ cam }) => {
    const top = quad(cam, 0, 0, 1, 1);
    const c0 = cam.p({ x: 0.5, y: 0 });
    const c1 = cam.p({ x: 0.5, y: 1 });
    return (
      <g class="chalk-table">
        <polygon points={poly(top)} fill="rgb(243 241 231 / 0.04)" />
        <polygon class="chalk" points={poly(top)} fill="none" stroke={CHALK} stroke-width="7" stroke-linejoin="round" />
        <line class="chalk" x1={c0.x} y1={c0.y} x2={c1.x} y2={c1.y} stroke={CHALK} stroke-width="2.5" opacity="0.7" />
      </g>
    );
  },
  // a coach's chalk net: a cross-hatched band across the table with a post at each end
  Net: ({ cam }) => {
    const X0 = -0.08, X1 = 1.08, H = 0.022;
    const p = (x: number, y: number) => cam.p({ x, y: 0.5 + y });
    const band = [p(X0, -H), p(X1, -H), p(X1, H), p(X0, H)];
    const step = 0.035;
    const mesh: { a: { x: number; y: number }; b: { x: number; y: number } }[] = [];
    for (let x = X0; x < X1 - 1e-6; x += step) {
      const x2 = Math.min(x + step, X1);
      mesh.push({ a: p(x, -H), b: p(x2, H) }, { a: p(x, H), b: p(x2, -H) });
    }
    const post = (x: number) => {
      const a = p(x, -H * 1.9), b = p(x, H * 1.9);
      return <line class="chalk" x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={CHALK} stroke-width="9" stroke-linecap="round" />;
    };
    return (
      <g class="chalk-net">
        <polygon points={poly(band)} fill="#213a2c" opacity="0.85" />
        <g opacity="0.55">{mesh.map((m, i) => <line key={i} x1={m.a.x} y1={m.a.y} x2={m.b.x} y2={m.b.y} stroke={CHALK} stroke-width="1.6" />)}</g>
        <polygon class="chalk" points={poly(band)} fill="none" stroke={CHALK} stroke-width="3.5" stroke-linejoin="round" />
        {post(X0)}
        {post(X1)}
      </g>
    );
  },
  Player: ({ cam, pos, label, active }) => {
    const c = cam.p(pos, 0);
    const R = c.k * 0.26;
    const me = pos.side === 'me';
    const fs = R * 0.62;
    const towardLeft = c.x > cam.p({ x: 0.5, y: pos.y }, 0).x;
    return (
      <g>
        {active && <circle class="chalk" cx={c.x} cy={c.y} r={R * 1.35} fill="none" stroke={CHALK} stroke-width="3" stroke-dasharray="6 6" />}
        <circle cx={c.x + R * 0.12} cy={c.y + R * 0.16} r={R} fill="rgb(0 0 0 / 0.4)" />
        <circle cx={c.x} cy={c.y} r={R} fill={`url(#board-mag-${me ? 'me' : 'opp'})`} stroke="rgb(0 0 0 / 0.35)" stroke-width="2" />
        <text x={c.x} y={c.y + fs * 0.35} font-size={fs} text-anchor="middle" font-weight="700" fill="#213a2c">{me ? L('ME', 'אני') : L('OPP', 'יריב')}</text>
        {/* name beside the magnet, on the side facing the table centre, so it never leaves the board */}
        <text class="chalk" x={c.x + (towardLeft ? -1 : 1) * R * 1.45} y={c.y + fs * 0.45} font-size={fs * 1.3} text-anchor={towardLeft ? "end" : "start"} fill={CHALK}>{label}</text>
      </g>
    );
  },
  Ball: ({ r }) => <circle r={r * 1.4} fill="#fffdf4" stroke="#213a2c" stroke-width={r * 0.3} />,
};
