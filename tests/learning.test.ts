import { describe, expect, it } from 'vitest';
import { buildLearning, emptyLearning, posterior, priorMean } from '../src/engine/learning.ts';
import { learningSim } from '../src/engine/sim.ts';
import { KNOWLEDGE } from '../src/knowledge/index.ts';
import type { Feedback, Pattern, Profile } from '../src/engine/types.ts';
import { persona } from './helpers.ts';

const pat = { id: 'p', kind: 'serve', skills: ['serve'], difficulty: 1 } as unknown as Pattern;
const me: Profile = { id: 'me', kind: 'me', name: 'Me', answers: { level: 1 }, createdAt: 0, updatedAt: 0 };
const oppA: Profile = { id: 'a', kind: 'opp', name: 'A', answers: { style: 'blocker', bhRubber: 'lpSponge' }, createdAt: 0, updatedAt: 0 };
const oppB: Profile = { id: 'b', kind: 'opp', name: 'B', answers: { style: 'blocker', bhRubber: 'lpOX' }, createdAt: 0, updatedAt: 0 };
const fb = (id: string, oppId: string, at: number, outcome: 'worked' | 'failed', reason?: 'oppHandled' | 'cantExecute'): Feedback =>
  ({ id, matchId: id, oppId, at, items: [{ patternId: 'p', slotValues: {}, used: 1, outcome, reason }] });

describe('learning: P = E * F', () => {
  it('neutral rule score gives a .5 effectiveness prior, clamped to [.2, .8]', () => {
    expect(priorMean(3)).toBeCloseTo(0.5);
    expect(priorMean(100)).toBe(0.8);
    expect(priorMean(-100)).toBe(0.2);
  });

  it('no feedback: E = e0 and F = m0', () => {
    const post = posterior(pat, 3, 1, me, oppA, emptyLearning());
    expect(post.exec).toBeCloseTo(0.8);
    expect(post.eff).toBeCloseTo(0.5);
    expect(post.kappa).toBe(8);
    expect(post.mean).toBeCloseTo(0.4);
  });

  it('"they handled it" lowers F for that opponent, not E', () => {
    const st = buildLearning([fb('1', 'a', 1, 'failed', 'oppHandled')], [me, oppA], [pat]);
    const post = posterior(pat, 3, 1, me, oppA, st);
    expect(post.eff).toBeCloseTo(4 / 9); // Beta(4, 4+1)
    expect(post.exec).toBeCloseTo(4.2 / 5); // execution counted as a success
  });

  it('"couldn\'t execute" lowers E and records shot failures', () => {
    const st = buildLearning([fb('1', 'a', 1, 'failed', 'cantExecute')], [me, oppA], [pat]);
    const post = posterior(pat, 3, 1, me, oppA, st);
    expect(post.exec).toBeCloseTo(3.2 / 5);
    expect(post.eff).toBeCloseTo(0.5);
    expect(st.shotFails.serve).toBe(1);
  });

  it('feedback vs other opponents in the same style bucket counts half', () => {
    const st = buildLearning([fb('1', 'b', 1, 'failed', 'oppHandled')], [me, oppA, oppB], [pat]);
    const post = posterior(pat, 3, 1, me, oppA, st);
    expect(post.eff).toBeCloseTo((8 * 0.5) / (8 + 0.5));
  });

  it('execution evidence decays x0.9 per newer match', () => {
    const st = buildLearning([fb('1', 'a', 1, 'worked'), fb('2', 'a', 2, 'worked')], [me, oppA], [pat]);
    expect(st.exec.p.w).toBeCloseTo(1.9);
    expect(st.effOpp['a|p'].w).toBe(2);
  });

  it('the state is a pure replay: order of the log array does not matter', () => {
    const log = [fb('2', 'a', 2, 'failed', 'oppHandled'), fb('1', 'a', 1, 'worked')];
    expect(buildLearning(log, [me, oppA], [pat])).toEqual(buildLearning([...log].reverse(), [me, oppA], [pat]));
  });

  it('sim: one failure keeps a >= .1 lead; three consistent failures flip it', () => {
    const opps = ['lp-blocker', 'chopper', 'pusher', 'lefty-attacker', 'trad-penholder', 'sp-hitter', 'anti', 'fast-looper'].map(persona);
    for (const r of learningSim(persona('me'), opps, KNOWLEDGE)) {
      expect(r.drop1, r.oppId).toBeLessThan(0.1);
      expect(r.pass1, r.oppId).toBe(true);
      expect(r.pass3, r.oppId).toBe(true);
    }
  });
});
