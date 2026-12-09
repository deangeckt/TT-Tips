import '@fontsource/press-start-2p/400.css';
import './retro.css';
import { fhDir } from '../../../engine/scene.ts';
import { poly, quad, TABLE_H } from '../../court/camera.ts';
import type { Theme } from '../types.ts';
import { BACK_VIEW, FRONT_VIEW, SPRITE_H, SPRITE_W } from './sprites.ts';

const SHADE: Record<string, string> = { k: '#0f380f', d: '#306230', l: '#8bac0f', w: '#e3edc0' };

/** Pixel sprite as crisp rects; mirrored so the paddle is on the player's forehand side. */
function Sprite({ rows, x, y, px, mirror }: { rows: string[]; x: number; y: number; px: number; mirror: boolean }) {
  const rects = [];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < rows[r].length; c++) {
      const ch = rows[r][c];
      if (ch === '.') continue;
      const cc = mirror ? SPRITE_W - 1 - c : c;
      rects.push(<rect key={`${r}-${c}`} x={x + cc * px} y={y + r * px} width={px + 0.5} height={px + 0.5} fill={SHADE[ch]} />);
    }
  }
  return <g shape-rendering="crispEdges">{rects}</g>;
}

export const theme: Theme = {
  id: 'retro',
  name: 'Retro Handheld',
  blurb: '4-shade green pixel world, typewriter dialog.',
  camera: { kind: 'persp', pos: [0, 11, 13], target: [0, 1.5, 0], focal: 1 },
  typewriter: true,
  ballRadius: 5,
  Defs: () => (
    <defs>
      <pattern id="retro-floor" width="24" height="24" patternUnits="userSpaceOnUse">
        <rect width="24" height="24" fill="#9bbc0f" />
        <rect width="12" height="12" fill="#8bac0f" opacity="0.55" />
        <rect x="12" y="12" width="12" height="12" fill="#8bac0f" opacity="0.55" />
      </pattern>
    </defs>
  ),
  Backdrop: ({ cam }) => (
    <g>
      <rect x={cam.viewBox.x - 3000} y={cam.viewBox.y - 3000} width={cam.viewBox.w + 6000} height={cam.viewBox.h + 6000} fill="url(#retro-floor)" />
      <polygon points={poly(quad(cam, -0.62, -0.62, 1.62, 1.62, 0))} fill="none" stroke="#0f380f" stroke-width="6" />
    </g>
  ),
  Table: ({ cam }) => {
    const top = quad(cam, 0, 0, 1, 1);
    const front = [cam.p({ x: 0, y: 1 }), cam.p({ x: 1, y: 1 }), cam.p({ x: 1, y: 1 }, TABLE_H - 0.06), cam.p({ x: 0, y: 1 }, TABLE_H - 0.06)];
    const legs = [[0.08, 0.1], [0.92, 0.1], [0.08, 0.9], [0.92, 0.9]].map(([x, y], i) => {
      const a = cam.p({ x, y }, TABLE_H - 0.06);
      const b = cam.p({ x, y }, 0);
      return <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#0f380f" stroke-width="8" />;
    });
    const c0 = cam.p({ x: 0.5, y: 0 });
    const c1 = cam.p({ x: 0.5, y: 1 });
    return (
      <g shape-rendering="crispEdges">
        {legs}
        <polygon points={poly(front)} fill="#0f380f" />
        <polygon points={poly(top)} fill="#306230" stroke="#0f380f" stroke-width="6" />
        <polygon points={poly(quad(cam, 0.012, 0.008, 0.988, 0.992))} fill="none" stroke="#9bbc0f" stroke-width="4" />
        <line x1={c0.x} y1={c0.y} x2={c1.x} y2={c1.y} stroke="#9bbc0f" stroke-width="2" opacity="0.7" />
      </g>
    );
  },
  Net: ({ cam }) => {
    const l0 = cam.p({ x: -0.06, y: 0.5 });
    const r0 = cam.p({ x: 1.06, y: 0.5 });
    const l1 = cam.p({ x: -0.06, y: 0.5 }, TABLE_H + 0.1525);
    const r1 = cam.p({ x: 1.06, y: 0.5 }, TABLE_H + 0.1525);
    return (
      <g shape-rendering="crispEdges">
        <polygon points={poly([l0, r0, r1, l1])} fill="#0f380f" opacity="0.55" />
        <line x1={l1.x} y1={l1.y} x2={r1.x} y2={r1.y} stroke="#e3edc0" stroke-width="5" />
        <line x1={l0.x} y1={l0.y} x2={l1.x} y2={l1.y} stroke="#0f380f" stroke-width="7" />
        <line x1={r0.x} y1={r0.y} x2={r1.x} y2={r1.y} stroke="#0f380f" stroke-width="7" />
      </g>
    );
  },
  Player: ({ cam, pos, label, active }) => {
    const feet = cam.p(pos, 0);
    // billboard sized by the projected height of a 1.75 m player (foreshortened like the table)
    const px = (feet.y - cam.p(pos, 1.75).y) / SPRITE_H;
    const w = SPRITE_W * px;
    const h = SPRITE_H * px;
    const x = feet.x - w / 2;
    const y = feet.y - h;
    const mirror = fhDir(pos.side, pos.hand) === -1;
    const fs = Math.max(13, px * 1.5);
    const tagW = Math.max(label.length * fs * 1.05 + fs, fs * 4);
    return (
      <g class={`retro-player${active ? ' retro-player--active' : ''}`}>
        <ellipse cx={feet.x} cy={feet.y} rx={w * 0.45} ry={px * 1.2} fill="#0f380f" opacity="0.35" />
        <Sprite rows={pos.side === 'me' ? BACK_VIEW : FRONT_VIEW} x={x} y={y} px={px} mirror={mirror} />
        {active && (
          <g fill="#0f380f" shape-rendering="crispEdges">
            <rect x={mirror ? x - px * 2.2 : x + w + px * 0.6} y={y + px * 6} width={px} height={px} />
            <rect x={mirror ? x - px * 3.6 : x + w + px * 2} y={y + px * 4.5} width={px} height={px} />
          </g>
        )}
        {/* the near player's tag goes below the feet, so it never sits on the table */}
        <g transform={`translate(${feet.x - tagW / 2} ${pos.side === 'me' ? feet.y + px * 1.6 : y - fs * 2.1})`}>
          <rect width={tagW} height={fs * 1.7} fill="#e3edc0" stroke="#0f380f" stroke-width="3" />
          <text x={tagW / 2} y={fs * 1.2} font-size={fs} text-anchor="middle" fill="#0f380f">{label.toUpperCase()}</text>
        </g>
      </g>
    );
  },
  Ball: ({ r }) => (
    <g shape-rendering="crispEdges">
      <rect x={-r} y={-r} width={r * 2} height={r * 2} fill="#e3edc0" stroke="#0f380f" stroke-width={r * 0.5} />
    </g>
  ),
};
