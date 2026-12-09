import { useEffect, useId, useMemo, useRef } from 'preact/hooks';
import type { Scene, SceneTile } from '../../engine/scene.ts';
import type { Distance, FloorZone, RStep } from '../../engine/types.ts';
import { allTiles, tileCenter, tileRect } from '../../engine/zones.ts';
import type { Theme } from '../themes/types.ts';
import { flight, smoothPath, spinDash } from './ball.ts';
import { makeCamera, poly, quad, type Camera, type Proj } from './camera.ts';

export interface CourtProps {
  theme: Theme;
  scene: Scene;
  names: { me: string; opp: string };
  tileNumbers: boolean;
  reduced: boolean;
  /** extra tile marks (tips, weak zones) */
  marks?: SceneTile[];
  moveZone?: FloorZone;
  /** tile picker mode: click a tile */
  onTile?: (half: 'top' | 'bottom', n: number) => void;
  selected?: { half: 'top' | 'bottom'; n: number }[];
  hidePlayers?: boolean;
  label?: string;
  /** frame depth behind each end (see courtReach); default shows the whole floor */
  reach?: { top: number; bottom: number };
}

const DEPTH: Record<Distance, number> = { close: 0.1, mid: 0.27, far: 0.45 };

/** Frame only as much floor as this plan uses, so phones get a bigger table. */
export function courtReach(meDist?: Distance, oppDist?: Distance, root?: RStep): { top: number; bottom: number } {
  let me = DEPTH[meDist ?? 'close'];
  let opp = DEPTH[oppDist ?? 'close'];
  const walk = (s: RStep) => {
    if (s.move) {
      const d = DEPTH[s.move.zone.dist];
      if (s.move.zone.half === 'bottom') me = Math.max(me, d);
      else opp = Math.max(opp, d);
    }
    s.next.forEach(walk);
  };
  if (root) walk(root);
  // room for the player token and name
  return { top: opp + 0.17, bottom: me + 0.17 };
}

const FLOOR_XS = [-0.55, 0.3, 0.7, 1.55];
const FLOOR_DY = [0, 0.18, 0.36, 0.6];

function floorQuad(cam: Camera, z: FloorZone): Proj[] {
  const x0 = FLOOR_XS[z.col];
  const x1 = FLOOR_XS[z.col + 1];
  const i = ['close', 'mid', 'far'].indexOf(z.dist);
  const [d0, d1] = [FLOOR_DY[i], FLOOR_DY[i + 1]];
  return z.half === 'bottom' ? quad(cam, x0, 1 + d0, x1, 1 + d1, 0) : quad(cam, x0, -d1, x1, -d0, 0);
}

const sameZone = (a?: FloorZone, b?: FloorZone) => !!a && !!b && a.half === b.half && a.col === b.col && a.dist === b.dist;

export function Court(props: CourtProps) {
  const { theme, scene, tileNumbers, reduced } = props;
  const cam = useMemo(() => makeCamera(theme.camera, props.reach), [theme, props.reach?.top, props.reach?.bottom]);
  const vb = cam.viewBox;
  const flights = useMemo(() => scene.balls.map((b) => flight(cam, b)), [cam, scene]);
  const cur = flights[flights.length - 1];
  const ballRef = useRef<SVGGElement>(null);

  useEffect(() => {
    const el = ballRef.current;
    if (!el || !cur) return;
    if (reduced || typeof el.animate !== 'function') return;
    const n = cur.pts.length;
    const frames: Keyframe[] = cur.pts.map((p, i) => ({
      transform: `translate(${p.x}px, ${p.y}px) scale(${p.k / 100})`,
      offset: (i / (n - 1)) * 0.72,
    }));
    frames.push({ transform: frames[frames.length - 1].transform, offset: 1 });
    const anim = el.animate(frames, { duration: 650 + n * 40, iterations: Infinity, easing: 'linear' });
    return () => anim.cancel();
  }, [cur, reduced]);

  const marks = new Map<string, SceneTile[]>();
  for (const m of [...(props.marks ?? []), ...scene.tiles]) {
    const k = `${m.tile.half}:${m.tile.n}`;
    marks.set(k, [...(marks.get(k) ?? []), m]);
  }
  const sel = new Set((props.selected ?? []).map((s) => `${s.half}:${s.n}`));
  const floors: FloorZone[] = [];
  for (const half of ['top', 'bottom'] as const) for (const dist of ['close', 'mid', 'far'] as const) for (const col of [0, 1, 2] as const) floors.push({ half, dist, col });

  const tilesFor = (half: 'top' | 'bottom') => allTiles(half).map((t) => {
    const r = tileRect(t);
    const q = quad(cam, r.x0, r.y0, r.x1, r.y1);
    const ms = marks.get(`${t.half}:${t.n}`) ?? [];
    const kinds = new Set(ms.map((m) => m.kind));
    const cls = ['tile', ...[...kinds].map((k) => `tile--${k}`), sel.has(`${t.half}:${t.n}`) ? 'tile--selected' : '', props.onTile ? 'tile--pick' : ''].join(' ');
    return (
      <g key={`${t.half}${t.n}`} class={cls} onClick={props.onTile ? () => props.onTile!(t.half, t.n) : undefined}>
        <polygon points={poly(q)} class="tile-face" />
      </g>
    );
  });

  // Outlines of the key tiles, numbers and step badges go in a layer above the players,
  // so a sprite or racket in front of the table never hides "your long backhand (7)".
  const labelsFor = (half: 'top' | 'bottom') => allTiles(half).map((t) => {
    const r = tileRect(t);
    const q = quad(cam, r.x0, r.y0, r.x1, r.y1);
    const c = cam.p(tileCenter(t));
    const ms = marks.get(`${t.half}:${t.n}`) ?? [];
    const kinds = new Set(ms.map((m) => m.kind));
    const label = ms.find((m) => m.label)?.label;
    const fs = c.k * 0.17 * (theme.labelScale ?? 1);
    // tile size on screen; the step badge sits beside the number, inside the tile
    const w = (Math.abs(q[1].x - q[0].x) + Math.abs(q[2].x - q[3].x)) / 2;
    const h = Math.abs((q[0].y + q[1].y) / 2 - (q[2].y + q[3].y) / 2);
    const br = Math.min(fs * 0.6, h * 0.34, w * 0.19);
    const numX = label && tileNumbers ? c.x - w * 0.2 : c.x;
    const badgeX = tileNumbers ? c.x + w * 0.22 : c.x;
    return (
      <g key={`${t.half}${t.n}`}>
        {kinds.has('target') && <polygon points={poly(q)} class="tile-hi tile-hi--target" />}
        {kinds.has('avoid') && (
          <g class="tile-x">
            <polygon points={poly(q)} class="tile-hi tile-hi--avoid" />
            <line x1={q[0].x} y1={q[0].y} x2={q[2].x} y2={q[2].y} />
            <line x1={q[1].x} y1={q[1].y} x2={q[3].x} y2={q[3].y} />
          </g>
        )}
        {tileNumbers && <text x={numX} y={c.y + fs * 0.35} font-size={fs} stroke-width={fs * 0.14} class="tile-num">{t.n}</text>}
        {label && (
          <g class="tile-step">
            <circle cx={badgeX} cy={c.y} r={br} />
            <text x={badgeX} y={c.y + br * 0.4} font-size={br * 1.15}>{label}</text>
          </g>
        )}
      </g>
    );
  });

  const players = scene.players;
  const me = players.me;
  const opp = players.opp;
  const lastBall = scene.balls[scene.balls.length - 1];
  const moveArrow = (side: 'me' | 'opp') => {
    const p = players[side];
    if (!p.moveFrom) return null;
    const a = cam.p(p.moveFrom, 0);
    const b = cam.p(p, 0);
    return <line class="move-arrow" x1={a.x} y1={a.y} x2={b.x} y2={b.y} marker-end="url(#tt-arrow)" />;
  };

  const meMask = `tt-me-${useId()}`;
  const tableQ = quad(cam, 0, 0, 1, 1);
  return (
    <svg
      class="court"
      viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label={props.label}
      dir="ltr"
    >
      <defs>
        {/* where the near player stands in front of the table, draw them see-through so the tiles stay visible */}
        <mask id={meMask} maskUnits="userSpaceOnUse" x={vb.x} y={vb.y} width={vb.w} height={vb.h} style={{ maskType: 'alpha' }}>
          <path d={`M${vb.x},${vb.y}h${vb.w}v${vb.h}h${-vb.w}Z M${poly(tableQ).replace(/ /g, ' L')}Z`} fill-rule="evenodd" fill="#fff" />
          <polygon points={poly(tableQ)} fill="#fff" fill-opacity="0.4" />
        </mask>
        <marker id="tt-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" class="arrow-head" />
        </marker>
      </defs>
      <theme.Defs />
      <theme.Backdrop cam={cam} />
      <g class="floorzones">
        {floors.map((z) => (
          <polygon key={`${z.half}${z.dist}${z.col}`} points={poly(floorQuad(cam, z))} class={`floorzone${sameZone(z, props.moveZone) ? ' floorzone--move' : ''}`} />
        ))}
      </g>
      {!props.hidePlayers && <g class="player-opp">{moveArrow('opp')}<theme.Player cam={cam} pos={opp} label={props.names.opp} active={lastBall?.actor === 'opp'} /></g>}
      <theme.Table cam={cam} />
      <g class="tiles">{tilesFor('top')}{tilesFor('bottom')}</g>
      <theme.Net cam={cam} />
      <g class="paths">
        {flights.map((f, i) => {
          const b = scene.balls[i];
          const current = i === flights.length - 1;
          return (
            <g key={b.stepId} class={`path path--${b.actor}${current ? ' path--current' : ''}`}>
              <path d={smoothPath(f.shadow)} class="path-shadow" />
              <path d={smoothPath(f.pts)} class="path-line" stroke-dasharray={spinDash(b.spin)} />
              {f.bounces.map((p, j) => <circle key={j} cx={p.x} cy={p.y} r={p.k * 0.035} class="bounce" />)}
              {f.ghost && <circle cx={f.ghost.x} cy={f.ghost.y} r={f.ghost.k * 0.04} class="ghost" />}
            </g>
          );
        })}
      </g>
      {cur && (
        <g ref={ballRef} class="ball" transform={reduced ? `translate(${cur.bounces[cur.bounces.length - 1].x} ${cur.bounces[cur.bounces.length - 1].y - cur.end.k * 0.05}) scale(${cur.end.k / 100})` : `translate(${cur.contact.x} ${cur.contact.y}) scale(${cur.contact.k / 100})`}>
          <theme.Ball r={theme.ballRadius} />
        </g>
      )}
      {!props.hidePlayers && <g class="player-me" mask={`url(#${meMask})`}>{moveArrow('me')}<theme.Player cam={cam} pos={me} label={props.names.me} active={lastBall?.actor === 'me'} /></g>}
      <g class="tile-labels" pointer-events="none">{labelsFor('top')}{labelsFor('bottom')}</g>
    </svg>
  );
}
