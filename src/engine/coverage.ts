import { buildFeatures } from './features.ts';
import { evalExpr, exprKeys } from './expr.ts';
import { randomProfile } from './randomProfile.ts';
import { recommend, stepViolates } from './recommend.ts';
import { mulberry32 } from './rng.ts';
import type { KB, MatchPlan } from './types.ts';

export interface CoverageStats {
  n: number;
  patterns: Record<string, { eligible: number; shown: number; rank1: number }>;
  principles: Record<string, { shown: number; universal: boolean; shownAfterReroll: number }>;
  features: Record<string, number>;
  distinctPlanSets: number;
  entropyBits: number;
  kindMixRate: number;
  contradictions: number;
  maxWhyLines: number;
  maxWhyChars: number;
  avgTips: number;
  minPlans: number;
  flags: string[];
}

export interface CoverageOpts {
  n: number;
  seed: number;
  limits?: { deadShown: number; deadRank1: number; dominant: number; tipDominant: number; mix: number };
}

/** deadShown / deadRank1 are conditional on eligibility; dominant / tipDominant are absolute shares. */
const DEFAULT_LIMITS = { deadShown: 0.08, deadRank1: 0.004, dominant: 0.35, tipDominant: 0.5, mix: 0.95 };

export function runCoverage(kb: KB, opts: CoverageOpts): CoverageStats {
  const L = { ...DEFAULT_LIMITS, ...opts.limits };
  const rng = mulberry32(opts.seed);
  const st: CoverageStats = {
    n: opts.n, patterns: {}, principles: {}, features: {}, distinctPlanSets: 0, entropyBits: 0, kindMixRate: 0,
    contradictions: 0, maxWhyLines: 0, maxWhyChars: 0, avgTips: 0, minPlans: Infinity, flags: [],
  };
  for (const p of kb.patterns) st.patterns[p.id] = { eligible: 0, shown: 0, rank1: 0 };
  for (const p of kb.principles) st.principles[p.id] = { shown: 0, universal: !!p.universal, shownAfterReroll: 0 };
  const sets = new Map<string, number>();
  let mix = 0;
  let tipsTotal = 0;
  const patById = new Map(kb.patterns.map((p) => [p.id, p]));
  const prById = new Map(kb.principles.map((p) => [p.id, p]));

  for (let i = 0; i < opts.n; i++) {
    const me = randomProfile(rng, 'me', `me${i}`);
    const opp = randomProfile(rng, 'opp', `o${i}`);
    const mp: MatchPlan = recommend({ me, opp, kb, matchId: `cov-${opts.seed}-${i}` });
    // one "Another idea" press per sample: counts which tips the rotation brings in
    for (const tip of recommend({ me, opp, kb, matchId: `cov-${opts.seed}-${i}`, reroll: 1 + (i % 3) }).tips) st.principles[tip.id].shownAfterReroll++;
    const fm = buildFeatures(me, opp);
    // eligibility (approximate: gates only)
    for (const p of kb.patterns) {
      const r = p.requires === undefined ? 1 : evalExpr(p.requires, fm);
      const x = p.excludes === undefined ? 0 : evalExpr(p.excludes, fm);
      if ((r ?? 0) >= 0.5 && !((x ?? 0) >= 0.5)) st.patterns[p.id].eligible++;
    }
    mp.plans.forEach((pl) => {
      st.patterns[pl.patternId].shown++;
      // a best bet: the top serve plan, or the overall top plan when that is another kind
      if (pl.mode === 'best') st.patterns[pl.patternId].rank1++;
      st.maxWhyLines = Math.max(st.maxWhyLines, pl.why.length);
      for (const w of pl.why) st.maxWhyChars = Math.max(st.maxWhyChars, w.text.length);
      const pat = patById.get(pl.patternId)!;
      for (const t of pat.terms) if (evalExpr(t.when, fm)) for (const k of exprKeys(t.when)) st.features[k] = (st.features[k] ?? 0) + 1;
    });
    for (const tip of mp.tips) {
      st.principles[tip.id].shown++;
      const pr = prById.get(tip.id)!;
      for (const k of exprKeys(pr.requires)) st.features[k] = (st.features[k] ?? 0) + 1;
      if (pr.kind === 'avoid' && pr.forbid) {
        for (const pl of mp.plans) {
          const values = pl.slotValues;
          const f = { ...pr.forbid, to: pr.forbid.to?.map((r) => r.replace(/\$([A-Za-z]+)/g, (_, k: string) => values[k] ?? '?')) };
          if (stepViolates(pl.root, f)) st.contradictions++;
        }
      }
    }
    const topics = new Map<string, string>();
    for (const tip of mp.tips) {
      const prev = topics.get(tip.topic);
      if (prev && prev !== tip.kind) st.contradictions++;
      topics.set(tip.topic, tip.kind);
    }
    tipsTotal += mp.tips.length;
    st.minPlans = Math.min(st.minPlans, mp.plans.length);
    if (new Set(mp.plans.map((p) => p.kind)).size >= 2) mix++;
    const key = mp.plans.map((p) => p.patternId).sort().join('|');
    sets.set(key, (sets.get(key) ?? 0) + 1);
  }
  st.kindMixRate = mix / opts.n;
  st.avgTips = tipsTotal / opts.n;
  st.distinctPlanSets = sets.size;
  st.entropyBits = -[...sets.values()].reduce((a, c) => a + (c / opts.n) * Math.log2(c / opts.n), 0);
  for (const k of Object.keys(st.features)) st.features[k] /= opts.n;

  // Niche patterns (choppers, anti...) are judged relative to how often they are eligible.
  for (const [id, s] of Object.entries(st.patterns)) {
    const shownGivenElig = s.eligible ? s.shown / s.eligible : 0;
    const rank1GivenElig = s.eligible ? s.rank1 / s.eligible : 0;
    if (s.eligible === 0 || (shownGivenElig < L.deadShown && s.shown / opts.n < 0.02)) {
      st.flags.push(`DEAD pattern ${id} (shown in ${(100 * shownGivenElig).toFixed(1)}% of eligible matchups)`);
    } else if (s.rank1 + 2 * Math.sqrt(s.rank1) + 1 < L.deadRank1 * s.eligible) {
      // flag only when the count is clearly below the limit: a pattern eligible 77 times is expected to be
      // the best bet 0.3 times at the limit, so 0 says nothing (an upper bound of about 2 standard errors, +1 for 0)
      st.flags.push(`NEVER-RANK1 pattern ${id} (best bet in ${(100 * rank1GivenElig).toFixed(2)}% of eligible matchups)`);
    }
    if (s.shown / opts.n > L.dominant) st.flags.push(`DOMINANT pattern ${id} (shown ${(100 * s.shown / opts.n).toFixed(1)}%)`);
  }
  for (const [id, s] of Object.entries(st.principles)) {
    if (!s.universal && s.shown / opts.n > L.tipDominant) st.flags.push(`DOMINANT tip ${id} (${(100 * s.shown / opts.n).toFixed(1)}%)`);
  }
  if (st.kindMixRate < L.mix) st.flags.push(`MIX only ${(100 * st.kindMixRate).toFixed(1)}% of outputs mix plan kinds`);
  if (st.contradictions > 0) st.flags.push(`CONTRADICTIONS ${st.contradictions}`);
  if (st.minPlans < 2) st.flags.push(`Some outputs have fewer than 2 plans (${st.minPlans})`);
  if (st.maxWhyChars > 160) st.flags.push(`Why line too long (${st.maxWhyChars} chars)`);
  return st;
}
