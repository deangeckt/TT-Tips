import { hash32 } from './rng.ts';
import type { Distance, Hand, RStep, Side, Spin, Speed, Stroke, Tile, Wing } from './types.ts';
import { floorCenter, laneToCol, sideHalf, tileCenter, type Pt } from './zones.ts';

/** Pure scene description for one step of a plan. Themes and the ASCII renderer both draw this. */
export interface BallSeg {
  actor: Side;
  contact: Pt;
  bounces: Pt[];
  ghost?: Pt;
  spin: Spin;
  speed: Speed;
  stroke: Stroke;
  stepId: string;
}

export interface PlayerPos extends Pt {
  side: Side;
  hand: Hand;
  wing?: Wing;
  hitting: boolean;
  moveFrom?: Pt;
}

export interface SceneTile {
  tile: Tile;
  kind: 'target' | 'avoid' | 'weak' | 'landing';
  label?: string;
}

export interface Scene {
  stepId: string;
  /** all balls up to and including the current step (last one = current) */
  balls: BallSeg[];
  players: Record<Side, PlayerPos>;
  tiles: SceneTile[];
}

export interface SceneCtx {
  meHand: Hand;
  oppHand: Hand;
  meDist?: Distance;
  oppDist?: Distance;
  extraTiles?: SceneTile[];
}

const DIST_DY: Record<Distance, number> = { close: 0.1, mid: 0.24, far: 0.42 };
const sign = (side: Side) => (side === 'me' ? 1 : -1); // +1 = toward the bottom of the screen
const endY = (side: Side) => (side === 'me' ? 1 : 0);

/** +1 if this player's forehand is on screen-right. */
export function fhDir(side: Side, hand: Hand): 1 | -1 {
  return laneToCol('FH', hand, sideHalf(side)) === 2 ? 1 : -1;
}

function jitter(id: string, amt: number): number {
  return ((hash32(id) % 1000) / 1000 - 0.5) * 2 * amt;
}

export function readyPos(side: Side, hand: Hand, dist: Distance = 'close'): Pt {
  // players shade slightly toward their backhand corner
  return { x: 0.5 - fhDir(side, hand) * 0.08, y: endY(side) + sign(side) * DIST_DY[dist] };
}

function contactFor(step: RStep, prev: RStep | undefined, hand: Hand): Pt {
  const side = step.actor;
  if (!prev) {
    // serve from the backhand corner, just behind the end line
    return { x: 0.5 - fhDir(side, hand) * 0.32, y: endY(side) + sign(side) * 0.03 };
  }
  const c = tileCenter(prev.tile);
  const reach = prev.tile.row === 'S' ? 0.07 : prev.tile.row === 'HL' ? 0.17 : 0.17;
  const y = prev.tile.row === 'L' ? endY(side) + sign(side) * 0.08 : c.y + sign(side) * reach;
  return { x: c.x + jitter(step.id + 'c', 0.03), y };
}

export function ballFor(step: RStep, prev: RStep | undefined, hand: Hand): BallSeg {
  const contact = contactFor(step, prev, hand);
  const tgt = tileCenter(step.tile);
  const land = { x: tgt.x + jitter(step.id, 0.035), y: tgt.y + jitter(step.id + 'y', 0.025) };
  const bounces: Pt[] = [];
  if (step.stroke === 'serve') {
    // first bounce on the server's own half
    const long = step.tile.row === 'L';
    const y1 = 0.5 + sign(step.actor) * (long ? 0.4 : 0.2);
    const t = Math.abs(y1 - contact.y) / Math.abs(land.y - contact.y);
    bounces.push({ x: contact.x + (land.x - contact.x) * t, y: y1 });
  }
  bounces.push(land);
  let ghost: Pt | undefined;
  if (step.tile.row === 'S' && ['serve', 'drop', 'push'].includes(step.stroke)) {
    ghost = { x: land.x + (land.x - contact.x) * 0.12, y: land.y - sign(step.actor) * 0.11 };
  }
  return { actor: step.actor, contact, bounces, ghost, spin: step.spin, speed: step.speed, stroke: step.stroke, stepId: step.id };
}

/** Build the scene for the last step of `path` (root..current). */
export function buildScene(path: RStep[], ctx: SceneCtx): Scene {
  const handOf = (s: Side) => (s === 'me' ? ctx.meHand : ctx.oppHand);
  const distOf = (s: Side) => (s === 'me' ? ctx.meDist : ctx.oppDist) ?? 'close';
  const balls: BallSeg[] = [];
  const pos: Record<Side, PlayerPos> = {
    me: { ...readyPos('me', ctx.meHand, distOf('me')), side: 'me', hand: ctx.meHand, hitting: false },
    opp: { ...readyPos('opp', ctx.oppHand, distOf('opp')), side: 'opp', hand: ctx.oppHand, hitting: false },
  };
  path.forEach((step, i) => {
    const prev = path[i - 1];
    const hand = handOf(step.actor);
    const ball = ballFor(step, prev, hand);
    balls.push(ball);
    const last = i === path.length - 1;
    const side = step.actor;
    const other: Side = side === 'me' ? 'opp' : 'me';
    // hitter stands beside the contact point: FH strokes with the ball on the FH side of the body
    const d = fhDir(side, hand) * (step.wing === 'FH' ? -1 : 1);
    const body: Pt = {
      x: Math.max(-0.15, Math.min(1.15, ball.contact.x + d * 0.11)),
      y: side === 'me'
        ? Math.max(ball.contact.y + 0.09, 1.07)
        : Math.min(ball.contact.y - 0.09, -0.07),
    };
    let moveFrom: Pt | undefined;
    let at = body;
    if (step.move) {
      moveFrom = { x: pos[side].x, y: pos[side].y };
      const fc = floorCenter(step.move.zone);
      at = { x: (fc.x + body.x) / 2, y: fc.y };
    }
    pos[side] = { ...at, side, hand, wing: step.wing, hitting: last, moveFrom: last ? moveFrom : undefined };
    // receiver recovers toward ready position
    const r = readyPos(other, handOf(other), distOf(other));
    pos[other] = { ...pos[other], x: (pos[other].x + r.x) / 2, y: r.y, hitting: false, moveFrom: undefined };
  });
  const cur = path[path.length - 1];
  const tiles: SceneTile[] = [...(ctx.extraTiles ?? [])];
  path.forEach((s, i) => {
    if (s !== cur) tiles.push({ tile: s.tile, kind: 'landing', label: String(i + 1) });
  });
  if (cur) tiles.push({ tile: cur.tile, kind: 'target', label: String(path.length) });
  return { stepId: cur?.id ?? '', balls, players: pos, tiles };
}

/** Follow the most likely branch from the root (used for previews and the CLI court). */
export function mainLine(root: RStep): RStep[] {
  const out: RStep[] = [];
  let s: RStep | undefined = root;
  while (s) {
    out.push(s);
    s = s.next[0];
  }
  return out;
}

/** Path from root to the step with this id (depth-first). */
export function pathTo(root: RStep, id: string): RStep[] {
  const stack: RStep[] = [];
  const dfs = (s: RStep): boolean => {
    stack.push(s);
    if (s.id === id) return true;
    for (const n of s.next) if (dfs(n)) return true;
    stack.pop();
    return false;
  };
  return dfs(root) ? stack : [root];
}
