import { describe, expect, it } from 'vitest';
import { colToLane, laneToCol, makeTile, parseZoneRef, tileFromNumber, zoneName } from '../src/engine/zones.ts';
import { LANES, type Hand } from '../src/engine/types.ts';

describe('zones: tile mapping', () => {
  it('right-hander at the bottom has the backhand on screen-left', () => {
    expect(makeTile('me', 'S', 'BH', 'R')).toMatchObject({ half: 'bottom', col: 0, n: 1 });
    expect(makeTile('me', 'L', 'FH', 'R')).toMatchObject({ col: 2, n: 9 });
  });
  it('right-hander at the top faces me, so their forehand is on screen-left', () => {
    expect(makeTile('opp', 'S', 'FH', 'R')).toMatchObject({ half: 'top', col: 0, n: 1 });
    expect(makeTile('opp', 'L', 'BH', 'R')).toMatchObject({ col: 2, n: 9 });
  });
  it('left-handers mirror both halves', () => {
    expect(makeTile('me', 'S', 'BH', 'L').col).toBe(2);
    expect(makeTile('opp', 'S', 'BH', 'L').col).toBe(0);
  });
  it('the elbow is always the middle column', () => {
    for (const h of ['R', 'L'] as Hand[]) for (const s of ['me', 'opp'] as const) expect(makeTile(s, 'HL', 'MID', h).col).toBe(1);
  });
  it('a crosscourt ball between two right-handers goes FH corner to FH corner (diagonal)', () => {
    // my FH (screen-right, bottom) to their FH (screen-left, top) is a diagonal = crosscourt
    expect(makeTile('me', 'L', 'FH', 'R').col).toBe(2);
    expect(makeTile('opp', 'L', 'FH', 'R').col).toBe(0);
  });
  it('a righty FH-to-FH ball against a lefty is a straight line (down the line)', () => {
    expect(makeTile('me', 'L', 'FH', 'R').col).toBe(makeTile('opp', 'L', 'FH', 'L').col);
  });

  for (const hand of ['R', 'L'] as Hand[]) {
    for (const half of ['top', 'bottom'] as const) {
      it(`lane <-> column round-trips (${hand}, ${half})`, () => {
        for (const l of LANES) expect(colToLane(laneToCol(l, hand, half), hand, half)).toBe(l);
      });
    }
  }

  it('all 4 hand combinations give each half a permutation of the 3 columns', () => {
    for (const me of ['R', 'L'] as Hand[]) for (const opp of ['R', 'L'] as Hand[]) {
      const cols = LANES.map((l) => makeTile('me', 'S', l, me).col).sort();
      const ocols = LANES.map((l) => makeTile('opp', 'S', l, opp).col).sort();
      expect(cols).toEqual([0, 1, 2]);
      expect(ocols).toEqual([0, 1, 2]);
    }
  });

  it('tile numbers are screen-fixed and round-trip', () => {
    for (let n = 1; n <= 9; n++) expect(tileFromNumber('top', n).n).toBe(n);
    expect(tileFromNumber('bottom', 5)).toMatchObject({ row: 'HL', col: 1 });
  });

  it('parses and names refs', () => {
    expect(parseZoneRef('opp.S.FH')).toEqual({ side: 'opp', depth: 'S', lane: 'FH' });
    expect(parseZoneRef('opp.X.FH')).toBeUndefined();
    const name = zoneName({ side: 'opp', depth: 'S', lane: 'FH' }, { withNumber: makeTile('opp', 'S', 'FH', 'R') });
    expect(name).toBe('their short forehand (1)');
    expect(zoneName({ side: 'me', depth: 'L', lane: 'MID' })).toBe('your long middle (elbow)');
  });
});
