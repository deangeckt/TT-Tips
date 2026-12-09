import { getLang, L } from './i18n.ts';
import type { Depth, Distance, FloorZone, Hand, Lane, Side, Tile } from './types.ts';

/**
 * Spatial encoding.
 * Screen frame: "me" at the bottom, opponent at the top. Columns 0..2 are left->right as seen
 * from my end. Rows S / HL / L are counted from the net outward on each half.
 * Semantic frame (how the knowledge base is written): relative to the player on that side:
 * lanes FH / MID (elbow) / BH, e.g. "opp.S.FH" = the opponent's short forehand.
 */

export type Half = 'top' | 'bottom';
export const sideHalf = (s: Side): Half => (s === 'me' ? 'bottom' : 'top');
const IDX: Record<Lane, 0 | 1 | 2> = { BH: 0, MID: 1, FH: 2 };
const ROW_IDX: Record<Depth, number> = { S: 0, HL: 1, L: 2 };

/** Right-hander at the bottom has BH on screen-left (col 0). Lefties and the top half mirror. */
export function laneToCol(lane: Lane, hand: Hand, half: Half): 0 | 1 | 2 {
  const mirrored = (hand === 'L') !== (half === 'top');
  return (mirrored ? 2 - IDX[lane] : IDX[lane]) as 0 | 1 | 2;
}

export function colToLane(col: 0 | 1 | 2, hand: Hand, half: Half): Lane {
  for (const l of ['FH', 'MID', 'BH'] as Lane[]) if (laneToCol(l, hand, half) === col) return l;
  return 'MID';
}

export const tileNumber = (row: Depth, col: number): number => 3 * ROW_IDX[row] + col + 1;

export function makeTile(side: Side, depth: Depth, lane: Lane, hand: Hand): Tile {
  const half = sideHalf(side);
  const col = laneToCol(lane, hand, half);
  return { half, col, row: depth, n: tileNumber(depth, col) };
}

export function tileFromNumber(half: Half, n: number): Tile {
  const i = n - 1;
  const row = (['S', 'HL', 'L'] as Depth[])[Math.floor(i / 3)];
  return { half, col: (i % 3) as 0 | 1 | 2, row, n };
}

export const tileKey = (t: Tile): string => `${t.half}:${t.n}`;

export interface ParsedRef {
  side: Side;
  depth: Depth;
  lane: Lane;
}

const isDepth = (x: string): x is Depth => x === 'S' || x === 'HL' || x === 'L';
const isLane = (x: string): x is Lane => x === 'FH' || x === 'MID' || x === 'BH';

export function parseZoneRef(ref: string): ParsedRef | undefined {
  const [side, depth, lane] = ref.split('.');
  if ((side !== 'me' && side !== 'opp') || !isDepth(depth) || !isLane(lane)) return undefined;
  return { side, depth, lane };
}

export interface ParsedFloor {
  side: Side;
  dist: Distance;
  lane: Lane | 'C';
}

export function parseFloorRef(ref: string): ParsedFloor | undefined {
  const [side, dist, lane] = ref.split('.');
  if (side !== 'me' && side !== 'opp') return undefined;
  if (dist !== 'close' && dist !== 'mid' && dist !== 'far') return undefined;
  if (lane !== 'C' && !isLane(lane)) return undefined;
  return { side, dist, lane: lane as Lane | 'C' };
}

export function makeFloor(p: ParsedFloor, hand: Hand): FloorZone {
  const half = sideHalf(p.side);
  const col = p.lane === 'C' ? 1 : laneToCol(p.lane, hand, half);
  return { half, dist: p.dist, col };
}

// ---------- Human names ----------
const DEPTH_NAME: Record<Depth, string> = { S: 'short', HL: 'half-long', L: 'long' };
const LANE_NAME: Record<Lane, string> = { FH: 'forehand', MID: 'elbow', BH: 'backhand' };
const LANE_SHORT: Record<Lane, string> = { FH: 'FH', MID: 'elbow', BH: 'BH' };
const HE_DEPTH: Record<Depth, string> = { S: 'הקצר', HL: 'החצי-ארוך', L: 'הארוך' };
const HE_LANE: Record<Lane, string> = { FH: 'פורהנד', MID: 'מרפק', BH: 'בקהנד' };

export function zoneName(
  p: ParsedRef,
  opts: { oppName?: string; withNumber?: Tile; short?: boolean; hand?: Hand } = {},
): string {
  if (getLang() === 'he') {
    const whose = p.side === 'me' ? 'שלך' : 'שלהם';
    let he: string;
    if (p.lane === 'MID' && p.depth === 'S') he = `האמצע הקצר ${whose}`;
    else if (p.lane === 'MID') {
      // players say "the right elbow", not "the long elbow"; the side follows the playing hand
      const elbow = opts.hand === 'R' ? 'המרפק הימני' : opts.hand === 'L' ? 'המרפק השמאלי' : 'המרפק';
      he = `${elbow} ${whose}${p.depth === 'HL' ? ', חצי-ארוך' : ''}`;
    }
    // "הבקהנד הארוך שלך (7)": every lane noun is masculine, so the adjective agrees
    else he = `ה${HE_LANE[p.lane]} ${HE_DEPTH[p.depth]} ${whose}`;
    return opts.withNumber ? `${he} (${opts.withNumber.n})` : he;
  }
  const who = p.side === 'me' ? 'your' : 'their';
  const lane = opts.short ? LANE_SHORT[p.lane] : LANE_NAME[p.lane];
  let s: string;
  if (p.lane === 'MID') s = `${who} ${DEPTH_NAME[p.depth]} middle (elbow)`;
  else s = `${who} ${DEPTH_NAME[p.depth]} ${lane}`;
  if (opts.withNumber) s += ` (${opts.withNumber.n})`;
  return s;
}

export function floorName(p: ParsedFloor): string {
  if (getLang() === 'he') {
    const dist = { close: 'צמוד לשולחן', mid: 'מרחק בינוני', far: 'רחוק מהשולחן' }[p.dist];
    const lane = p.lane === 'C' || p.lane === 'MID' ? 'מרכז' : p.lane === 'FH' ? 'צד פורהנד' : 'צד בקהנד';
    return `${dist}, ${lane}`;
  }
  const dist = { close: 'close to the table', mid: 'mid-distance', far: 'far back' }[p.dist];
  const lane = p.lane === 'C' ? 'centre' : p.lane === 'MID' ? 'middle' : `${p.lane} side`;
  return `${dist}, ${lane}`;
}

export const laneName = (l: Lane): string => L(LANE_NAME[l], HE_LANE[l]);
export const depthName = (d: Depth): string => DEPTH_NAME[d];

/** Tile codes in the Zhou & Zhang 2022 notation (SF, SM, SB, HLF ... LB), relative to that player. */
export function zhouCode(depth: Depth, lane: Lane): string {
  return `${depth}${lane === 'FH' ? 'F' : lane === 'MID' ? 'M' : 'B'}`;
}

// ---------- Normalised geometry (shared by all themes and the ASCII renderer) ----------
// x in [0,1] across the table (screen left->right), y in [0,1] along it (top->bottom), net at y = .5.
export interface Pt {
  x: number;
  y: number;
}

export function tileCenter(t: Tile): Pt {
  const r = ROW_IDX[t.row];
  const x = (t.col + 0.5) / 3;
  const y = t.half === 'bottom' ? 0.5 + (r + 0.5) / 6 : 0.5 - (r + 0.5) / 6;
  return { x, y };
}

export function tileRect(t: Tile): { x0: number; y0: number; x1: number; y1: number } {
  const r = ROW_IDX[t.row];
  const x0 = t.col / 3;
  const x1 = (t.col + 1) / 3;
  if (t.half === 'bottom') return { x0, x1, y0: 0.5 + r / 6, y1: 0.5 + (r + 1) / 6 };
  return { x0, x1, y0: 0.5 - (r + 1) / 6, y1: 0.5 - r / 6 };
}

const DIST_Y: Record<Distance, number> = { close: 0.1, mid: 0.27, far: 0.45 };
const FLOOR_X = [0.12, 0.5, 0.88];

export function floorCenter(z: FloorZone): Pt {
  const dy = DIST_Y[z.dist];
  return { x: FLOOR_X[z.col], y: z.half === 'bottom' ? 1 + dy : -dy };
}

export const FLOOR_BOUNDS = { yTop: -0.6, yBottom: 1.6, xLeft: -0.55, xRight: 1.55 };

export function allTiles(half: Half): Tile[] {
  const out: Tile[] = [];
  for (let n = 1; n <= 9; n++) out.push(tileFromNumber(half, n));
  return out;
}
