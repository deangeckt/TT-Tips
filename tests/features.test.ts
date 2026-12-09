import { describe, expect, it } from 'vitest';
import { buildFeatures, isFeatureKey, playerFeatures } from '../src/engine/features.ts';
import { evalExpr, passesGates, scoreGated } from '../src/engine/expr.ts';

describe('features', () => {
  it('unknown answers produce absent features', () => {
    const fm = playerFeatures('opp', {});
    expect(fm['opp.bh.lp']).toBeUndefined();
    expect(fm['opp.style.chopper']).toBeUndefined();
  });
  it('long pips OX also counts as long pips', () => {
    const fm = playerFeatures('opp', { bhRubber: 'lpOX', fhRubber: 'inv' });
    expect(fm['opp.bh.lpOX']).toBe(1);
    expect(fm['opp.bh.lp']).toBe(1);
    expect(fm['opp.lpAny']).toBe(1);
  });
  it('a twiddler is fuzzy (0.5) on both surfaces', () => {
    const fm = playerFeatures('opp', { bhRubber: 'lpSponge', fhRubber: 'inv', twiddles: true });
    expect(fm['opp.bh.lp']).toBe(0.5);
    expect(fm['opp.fh.lp']).toBe(0.5);
  });
  it('one-sided penhold copies the forehand rubber to the backhand', () => {
    const fm = playerFeatures('opp', { grip: 'pen', fhRubber: 'sp', bhRubber: 'none' });
    expect(fm['opp.bh.sp']).toBe(1);
    expect(fm['opp.bh.none']).toBe(1);
  });
  it('pair features need both hands', () => {
    expect(buildFeatures({ hand: 'R' }, {})['pair.oppHand']).toBeUndefined();
    expect(buildFeatures({ hand: 'R' }, { hand: 'L' })['pair.oppHand']).toBe(1);
    expect(buildFeatures({ hand: 'L' }, { hand: 'L' })['pair.sameHand']).toBe(1);
  });
  it('every emitted key is a declared feature', () => {
    const fm = buildFeatures(
      { hand: 'R', grip: 'shake', fhRubber: 'inv', bhRubber: 'inv', style: 'looper', strengths: ['serve'], weaknesses: ['chop'], level: 1, weakZones: ['S.FH'] },
      { hand: 'L', grip: 'penRPB', fhRubber: 'inv', bhRubber: 'anti', style: 'chopper', mobility: 1, height: 3, temperament: ['nervous'], level: 2, serves: ['tomahawk'], shortReceive: ['drop'] },
    );
    for (const k of Object.keys(fm)) expect(isFeatureKey(k), k).toBe(true);
  });
});

describe('expr', () => {
  const fm = { 'opp.bh.lp': 1, 'opp.style.blocker': 0, 'opp.bh.sp': 0.5 } as const;
  it('all = min, any = max, not', () => {
    expect(evalExpr({ all: ['opp.bh.lp', 'opp.bh.sp'] }, fm)).toBe(0.5);
    expect(evalExpr({ any: ['opp.style.blocker', 'opp.bh.sp'] }, fm)).toBe(0.5);
    expect(evalExpr({ not: 'opp.style.blocker' }, fm)).toBe(1);
  });
  it('unknown propagates, but known 0 / 1 short-circuit', () => {
    expect(evalExpr('opp.style.chopper', fm)).toBeUndefined();
    expect(evalExpr({ all: ['opp.style.chopper', 'opp.bh.lp'] }, fm)).toBeUndefined();
    expect(evalExpr({ all: ['opp.style.chopper', 'opp.style.blocker'] }, fm)).toBe(0);
    expect(evalExpr({ any: ['opp.style.chopper', 'opp.bh.lp'] }, fm)).toBe(1);
  });
  it('requires fails on unknown, excludes passes on unknown', () => {
    expect(passesGates({ requires: 'opp.style.chopper' }, fm)).toBe(false);
    expect(passesGates({ excludes: 'opp.style.chopper' }, fm)).toBe(true);
    expect(passesGates({ excludes: 'opp.bh.lp' }, fm)).toBe(false);
  });
  it('scores base + sum(w * v) and lists contributions', () => {
    const r = scoreGated({ base: 3, terms: [
      { when: 'opp.bh.lp', w: 1, why: 'pips' },
      { when: 'opp.bh.sp', w: 2, why: 'half' },
      { when: 'opp.style.chopper', w: 5, why: 'unknown' },
    ] }, fm);
    expect(r.s).toBe(5);
    expect(r.contributions.map((c) => c.text)).toEqual(['pips', 'half']);
    expect(r.unknown).toContain('opp.style.chopper');
  });
});
