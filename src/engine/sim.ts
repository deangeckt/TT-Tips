import { buildFeatures } from './features.ts';
import { buildLearning, emptyLearning } from './learning.ts';
import { evaluatePatterns } from './recommend.ts';
import { makeCtx } from './slots.ts';
import { sortDesc } from './rng.ts';
import type { Feedback, KB, LearningState, Profile } from './types.ts';

export interface SimRow {
  oppId: string;
  top: string;
  runnerUp: string;
  gap: number;
  baseMean: number;
  drop1: number;
  after: Record<number, { top: string; mean: number }>;
  pass1: boolean;
  pass3: boolean;
}

/** Means of all eligible candidates, best first (what plan #1 "Best bet" is picked from). */
export function rankedMeans(me: Profile, opp: Profile, kb: KB, learning: LearningState = emptyLearning()) {
  const ctx = makeCtx(me, opp, buildFeatures(me, opp));
  return sortDesc(evaluatePatterns(kb, ctx, learning), (c) => c.post.mean, (c) => c.p.id)
    .map((c) => ({ id: c.p.id, mean: c.post.mean }));
}

export function failures(oppId: string, patternId: string, k: number): Feedback[] {
  return Array.from({ length: k }, (_, i) => ({
    id: `f${i}`, matchId: `m${i}`, oppId, at: i + 1,
    items: [{ patternId, slotValues: {}, used: 1 as const, outcome: 'failed' as const, reason: 'oppHandled' as const }],
  }));
}

/**
 * Learning sanity: one "they handled it" failure must not flip a top plan that leads the
 * runner-up by >= 0.1; three consistent failures must flip it.
 */
export function learningSim(me: Profile, opps: Profile[], kb: KB): SimRow[] {
  return opps.map((opp) => {
    const base = rankedMeans(me, opp, kb);
    const top = base[0];
    const gap = top.mean - base[1].mean;
    const after: SimRow['after'] = {};
    for (const k of [1, 2, 3]) {
      const learning = buildLearning(failures(opp.id, top.id, k), [me, opp], kb.patterns);
      const r = rankedMeans(me, opp, kb, learning);
      after[k] = { top: r[0].id, mean: r.find((x) => x.id === top.id)!.mean };
    }
    return {
      oppId: opp.id, top: top.id, runnerUp: base[1].id, gap, after,
      baseMean: top.mean, drop1: top.mean - after[1].mean,
      // one failure costs < 0.1, so a lead of >= 0.1 survives it
      pass1: top.mean - after[1].mean < 0.1 && (gap < 0.1 || after[1].top === top.id),
      // three consistent failures overturn any lead up to 0.15 (the plan's worked example)
      pass3: gap > 0.15 || after[3].top !== top.id,
    };
  });
}
