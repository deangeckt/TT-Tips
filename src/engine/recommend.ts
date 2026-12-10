import { buildFeatures, featureQuestion } from './features.ts';
import { exprKeys, scoreGated, type ScoreResult } from './expr.ts';
import { learnedNotes, posterior, samplePosterior, type Posterior } from './learning.ts';
import { rngFor, sortDesc } from './rng.ts';
import { builtinSlots, makeCtx, resolveSlots, resolveTree, walk, type Ctx } from './slots.ts';
import { questionLabel, SERVE_OPTIONS } from './questions.ts';
import type {
  Depth, FeatureKey, FeatureMap, KB, ServeType, Spin, LearningState, MatchPlan, Pattern, PlanOut, Principle, Profile, RStep,
  StepMatch, Tile, TipOut, Why,
} from './types.ts';
import { DEPTHS } from './types.ts';
import { makeTile, parseZoneRef } from './zones.ts';
import { emptyLearning } from './learning.ts';
import { fillHands, heTo, L, tr } from './i18n.ts';

export interface Boosts {
  patterns?: Record<string, number>;
  tags?: Record<string, number>;
}

export interface RecommendInput {
  me: Profile;
  opp: Profile;
  kb: KB;
  learning?: LearningState;
  matchId: string;
  reroll?: number;
  /** patterns already shown in earlier rerolls of this match */
  shown?: string[];
  /** also replace the deterministic best bet */
  replaceAll?: boolean;
  boosts?: Boosts;
  pinned?: string[];
  exclude?: string[];
  nPlans?: number;
  nTips?: number;
  /** rank by posterior mean only (timeout card / debrief) */
  exploit?: boolean;
}

export interface Candidate {
  p: Pattern;
  sc: ScoreResult;
  s: number;
  values: Record<string, string>;
  slotWhy: string[];
  root: RStep;
  post: Posterior;
}

const TIP_THRESHOLD = 3.4;
/** max score jitter used to rotate tips on "Another idea" */
const TIP_JITTER = 1.0;

export function boostFor(p: Pattern, boosts?: Boosts): { b: number; why?: string } {
  if (!boosts) return { b: 0 };
  let b = boosts.patterns?.[p.id] ?? 0;
  for (const t of p.tags) b += boosts.tags?.[t] ?? 0;
  return { b, why: b > 0 ? L('Suggested adjustment after your feedback', 'שינוי מומלץ לפי המשוב שלך') : undefined };
}

// ---------- the opponent's favourite serve ----------
const SERVE_DEPTH: Record<ServeType, Depth> = {
  shortBack: 'S', shortNo: 'S', shortSide: 'S', revPendulum: 'S', tomahawk: 'S', halfLong: 'HL', longFastBH: 'L', longFastMID: 'L',
};
const SERVE_SPIN: Record<ServeType, Spin> = {
  shortBack: 'back', shortNo: 'none', shortSide: 'sideBack', revPendulum: 'side', tomahawk: 'side', halfLong: 'back',
  longFastBH: 'sideTop', longFastMID: 'top',
};
const FAV_W = 0.8;

export const serveName = (s: ServeType): string => tr(SERVE_OPTIONS.find((o) => o.value === s)?.label ?? s);

/**
 * A receive plan starts with their serve. When I know their favourite serve, plans for a serve of that
 * length rank higher and open with it; plans for the other length (short vs long) rank lower.
 */
function favServeFit(p: Pattern, root: RStep, ctx: Ctx): { w: number; why?: string; root: RStep } {
  const fav = ctx.opp.answers.favServe;
  if (!fav || p.kind !== 'receive' || root.actor !== 'opp' || root.stroke !== 'serve') return { w: 0, root };
  const pr = parseZoneRef(root.rel);
  if (!pr) return { w: 0, root };
  const name = serveName(fav);
  const depth = SERVE_DEPTH[fav];
  if (depth === pr.depth) {
    const to = L(`to ${root.zoneName}`, pr.lane === 'MID' && pr.depth !== 'S' ? `לכיוון ${root.zoneName}` : heTo(root.zoneName));
    const text = L(`Their favourite serve: ${name.toLowerCase()}, ${to}.`, `ההגשה האהובה עליהם: ${name}, ${to}.`);
    return {
      w: FAV_W,
      why: L(`Starts with ${ctx.opp.name}'s favourite serve (${name.toLowerCase()}).`, `מתחילה בהגשה האהובה של ${ctx.opp.name} (${name}).`),
      root: { ...root, spin: SERVE_SPIN[fav], text },
    };
  }
  if (Math.abs(DEPTHS.indexOf(depth) - DEPTHS.indexOf(pr.depth)) === 2) {
    return {
      w: -FAV_W,
      why: L(`${ctx.opp.name}'s favourite serve is ${name.toLowerCase()}; this plan is for another serve.`, `ההגשה האהובה של ${ctx.opp.name} היא ${name}; התוכנית הזו מתאימה להגשה אחרת.`),
      root,
    };
  }
  return { w: 0, root };
}

export function evaluatePatterns(
  kb: KB, ctx: Ctx, learning: LearningState, boosts?: Boosts,
): Candidate[] {
  const out: Candidate[] = [];
  for (const p of kb.patterns) {
    let sc = scoreGated(p, ctx.fm);
    if (!sc.eligible) continue;
    const slots = resolveSlots(p, ctx);
    if (!slots) continue;
    const { b } = boostFor(p, boosts);
    const fav = favServeFit(p, resolveTree(p, slots.values, ctx), ctx);
    if (fav.why) sc = { ...sc, contributions: [...sc.contributions, { text: fav.why, w: fav.w, src: [] }] };
    const s = sc.s + b + fav.w;
    const post = posterior(p, s, sc.knownFrac, ctx.me, ctx.opp, learning);
    out.push({ p, sc, s, values: slots.values, slotWhy: slots.why, root: fav.root, post });
  }
  return out;
}

// ---------- tips ----------
function matchRef(pattern: string, rel: string): boolean {
  const a = pattern.split('.');
  const b = rel.split('.');
  return a.length === b.length && a.every((x, i) => x === '*' || x === b[i]);
}

export function stepViolates(root: RStep, m: StepMatch): boolean {
  let bad = false;
  walk(root, (s) => {
    if (bad) return;
    if ((m.actor ?? 'me') !== s.actor) return;
    if (m.stroke && !m.stroke.includes(s.stroke)) return;
    if (m.spin && !m.spin.includes(s.spin)) return;
    if (m.to && !m.to.some((t) => matchRef(t, s.rel))) return;
    bad = true;
  });
  return bad;
}

function expandRef(ref: string, ctx: Ctx, values: Record<string, string>): Tile[] {
  const r = ref.replace(/\$([A-Za-z]+)/g, (_, k: string) => values[k] ?? '?');
  const [side, depth, lane] = r.split('.');
  const depths = depth === '*' ? ['S', 'HL', 'L'] : [depth];
  const lanes = lane === '*' ? ['FH', 'MID', 'BH'] : [lane];
  const out: Tile[] = [];
  for (const d of depths) for (const l of lanes) {
    const pr = parseZoneRef(`${side}.${d}.${l}`);
    if (pr) out.push(makeTile(pr.side, pr.depth, pr.lane, pr.side === 'me' ? ctx.meHand : ctx.oppHand));
  }
  return out;
}

const topWhy = (c: Why[], n = 3): Why[] => {
  const pos = sortDesc(c.filter((x) => x.w > 0), (x) => x.w, (x) => x.text).slice(0, n);
  const neg = sortDesc(c.filter((x) => x.w < 0), (x) => -x.w, (x) => x.text)[0];
  const out = pos.map((x) => ({ ...x, text: tr(x.text) }));
  return neg ? [...out, { ...neg, text: `${L('Despite', 'אבל')}: ${tr(neg.text)}` }] : out;
};

export function builtinValues(ctx: Ctx): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [k, v] of Object.entries(builtinSlots(ctx))) if (v) values[k] = v.value;
  return values;
}

export function selectTips(
  kb: KB, ctx: Ctx, n = 5, rotate?: { matchId: string; reroll: number },
): { tips: TipOut[]; scored: { pr: Principle; sc: ScoreResult }[] } {
  const values = builtinValues(ctx);
  const scored = kb.principles
    .map((pr) => ({ pr, sc: scoreGated(pr, ctx.fm) }))
    .filter((x) => x.sc.eligible && (x.sc.s >= TIP_THRESHOLD || x.pr.universal));
  // "Another idea" also rotates the tips: a seeded jitter lets close runners-up
  // (the 4th long-pips tip, say) take a turn. The first view stays deterministic.
  const jitter = (id: string) => (rotate && rotate.reroll > 0 ? rngFor(rotate.matchId, rotate.reroll, `tip:${id}`)() * TIP_JITTER : 0);
  const ranked = sortDesc(scored, (x) => x.sc.s - (x.pr.universal ? 0.6 : 0) + jitter(x.pr.id), (x) => x.pr.id);
  const byTopic = new Set<string>();
  const family = (topic: string) => topic.split('-')[0];
  const picked: typeof ranked = [];
  for (const x of ranked) {
    if (picked.length >= n) break;
    if (byTopic.has(x.pr.topic)) continue;
    // at most 3 tips from one family (e.g. "lp-*") so other relevant advice gets room
    if (picked.filter((y) => family(y.pr.topic) === family(x.pr.topic)).length >= 3) continue;
    // keep universal filler for when nothing specific fires
    if (x.pr.universal && picked.filter((y) => y.pr.universal).length >= (picked.length >= 3 ? 0 : 2)) continue;
    byTopic.add(x.pr.topic);
    picked.push(x);
  }
  // make sure an "avoid" tip is present when one qualifies
  if (!picked.some((x) => x.pr.kind === 'avoid')) {
    const av = ranked.find((x) => x.pr.kind === 'avoid' && !x.pr.universal && !byTopic.has(x.pr.topic));
    if (av) {
      if (picked.length >= n) picked.pop();
      picked.push(av);
    }
  }
  const tips: TipOut[] = picked.map(({ pr, sc }) => {
    const highlight: TipOut['highlight'] = [];
    for (const r of pr.highlight?.target ?? []) for (const t of expandRef(r, ctx, values)) highlight.push({ tile: t, kind: 'target' });
    for (const r of pr.highlight?.avoid ?? []) for (const t of expandRef(r, ctx, values)) highlight.push({ tile: t, kind: 'avoid' });
    return {
      id: pr.id, kind: pr.kind, topic: pr.topic, text: fillNames(tr(pr.text), ctx), src: pr.src,
      why: topWhy(sc.contributions).map((w) => ({ ...w, text: fillNames(w.text, ctx) })), highlight,
    };
  });
  return { tips, scored: picked };
}

export const fillNames = (t: string, ctx: Ctx): string =>
  fillHands(t, ctx.me.answers.hand, ctx.opp.answers.hand).replace(/\{opp\}/g, ctx.opp.name).replace(/\{me\}/g, ctx.me.name);

// ---------- plans ----------
const jaccard = (a: string[], b: string[]): number => {
  const A = new Set(a);
  const inter = b.filter((x) => A.has(x)).length;
  const uni = new Set([...a, ...b]).size;
  return uni ? inter / uni : 0;
};

function planOut(c: Candidate, ctx: Ctx, learning: LearningState, mode: PlanOut['mode'], boosts?: Boosts): PlanOut {
  const why = topWhy(c.sc.contributions).map((w) => ({ ...w, text: fillNames(w.text, ctx) }));
  for (const sw of c.slotWhy.slice(0, 2)) why.push({ text: `${sw.charAt(0).toUpperCase()}${sw.slice(1)}.`, w: 0, src: [] });
  const bw = boostFor(c.p, boosts);
  if (bw.why) why.unshift({ text: bw.why, w: bw.b, src: [] });
  const assumptions: string[] = [];
  const qs = new Set<string>();
  for (const k of c.sc.unknown) {
    const q = featureQuestion(k);
    if (q && k.startsWith('opp.')) qs.add(questionLabel(q, 'opp'));
  }
  if ([...qs].length) assumptions.push(`${L('Unknown', 'לא ידוע')}: ${[...qs].slice(0, 3).join('; ')}`);
  return {
    patternId: c.p.id, kind: c.p.kind, title: fillNames(tr(c.p.title), ctx), summary: fillNames(tr(c.p.summary), ctx), root: c.root,
    why: why.slice(0, 5), learned: learnedNotes(c.p, ctx.opp, learning), assumptions, slotValues: c.values,
    mean: c.post.mean, exec: c.post.exec, eff: c.post.eff, mode, src: c.p.src,
  };
}

/** Plans that worked last time ("keep doing") are shown on top of the fresh ones, up to this many plans in all. */
export const MAX_PLANS = 5;

/**
 * Pick the plans to show. One of the best bets is always a plan on my own serve, and it comes first:
 * that is where a player starts thinking about the match. If another kind scores higher, it is a
 * second best bet. Plans that worked last time stay ("keep doing") and do not take a fresh plan's place.
 */
export function selectPlans(
  cands: Candidate[], input: RecommendInput, nPlans = 3,
): { picked: Candidate[]; modes: PlanOut['mode'][] } {
  const reroll = input.reroll ?? 0;
  const shown = new Set(input.shown ?? []);
  const exclude = new Set(input.exclude ?? []);
  const pool0 = cands.filter((c) => !exclude.has(c.p.id));
  const isServe = (c: Candidate) => c.p.kind === 'serve';
  const anyServe = pool0.some(isServe);
  const picked: Candidate[] = [];
  const modes: PlanOut['mode'][] = [];
  const add = (c: Candidate, m: PlanOut['mode']) => { picked.push(c); modes.push(m); };

  for (const pid of input.pinned ?? []) {
    const c = pool0.find((x) => x.p.id === pid);
    if (!c || picked.includes(c) || picked.length >= MAX_PLANS - 1) continue;
    // keep a place for a serve plan
    if (anyServe && !picked.some(isServe) && !isServe(c) && picked.length >= MAX_PLANS - 2) continue;
    add(c, 'pinned');
  }
  let total = Math.min(MAX_PLANS, picked.length + nPlans);

  const rest = pool0.filter((c) => !picked.includes(c));
  if (rest.length) {
    const byMean = sortDesc(rest, (c) => c.post.mean, (c) => c.p.id);
    let best = byMean[0];
    if (input.replaceAll && reroll > 0) {
      const alt = byMean.find((c) => !shown.has(c.p.id));
      if (alt) best = alt;
    }
    const bestServe = picked.some(isServe) ? undefined : byMean.find(isServe);
    if (bestServe) add(bestServe, 'best');
    // the overall best, when it is not a serve, is a second best bet; "New ideas" swaps it for fresh plans
    if (best !== bestServe && (!bestServe || reroll === 0 || input.replaceAll)) {
      // a second best bet comes on top of the usual number, so there is still room for new ideas
      if (bestServe) total = Math.min(MAX_PLANS, total + 1);
      if (picked.length < total) add(best, 'best');
    }

    const top = byMean[0].post.mean;
    let pool = byMean.filter((c) => !picked.includes(c) && c.post.mean >= top - 0.2);
    if (pool.length < total - picked.length) pool = byMean.filter((c) => !picked.includes(c)).slice(0, 8);
    const draws = new Map<string, number>();
    for (const c of pool) {
      const rng = rngFor(input.matchId, reroll, c.p.id);
      const v = input.exploit ? c.post.mean : samplePosterior(c.post, rng);
      draws.set(c.p.id, v - (shown.has(c.p.id) && reroll > 0 ? 0.1 : 0));
    }
    const hasKind = (k: string) => cands.some((c) => c.p.kind === k);
    // at most 2 plans of one kind out of 3 (3 out of 5)
    const perKind = Math.ceil(total / 2);
    while (picked.length < total && pool.length) {
      const kinds = picked.map((c) => c.p.kind);
      const missing = (['serve', 'receive'] as const).filter((k) => hasKind(k) && !kinds.includes(k));
      let bestC: Candidate | undefined;
      let bestV = -Infinity;
      for (const c of pool) {
        if (kinds.filter((k) => k === c.p.kind).length >= perKind) continue;
        const sim = Math.max(0, ...picked.map((p) => jaccard(p.p.tags, c.p.tags)));
        const v = draws.get(c.p.id)! - 0.15 * sim + (missing.includes(c.p.kind as 'serve') ? 0.15 : 0)
          - (kinds.includes(c.p.kind) ? 0.05 : 0);
        if (v > bestV || (v === bestV && bestC && c.p.id < bestC.p.id)) { bestV = v; bestC = c; }
      }
      if (!bestC) break;
      add(bestC, 'explore');
      pool = pool.filter((c) => c !== bestC);
    }
  }

  // their favourite serve is known: one plan starts with it
  if (input.opp.answers.favServe && !picked.some((c) => c.p.kind === 'receive')) {
    const rcv = sortDesc(pool0.filter((c) => c.p.kind === 'receive'), (c) => c.post.mean, (c) => c.p.id)[0];
    const j = modes.lastIndexOf('explore');
    if (rcv && j >= 0) { picked[j] = rcv; modes[j] = 'explore'; } else if (rcv && picked.length < MAX_PLANS) add(rcv, 'explore');
  }

  // my serve first
  const i = picked.findIndex(isServe);
  if (i > 0) {
    picked.unshift(...picked.splice(i, 1));
    modes.unshift(...modes.splice(i, 1));
  }
  return { picked, modes };
}

// ---------- askNext: value of information ----------
export function askNext(cands: Candidate[], kb: KB, ctx: Ctx, learning: LearningState): MatchPlan['askNext'] {
  const topIds = (fm: FeatureMap): string[] => {
    // light ranking: gates + score + posterior mean only (no tree resolution)
    const c2 = makeCtx(ctx.me, ctx.opp, fm);
    const ranked: { id: string; mean: number }[] = [];
    for (const p of kb.patterns) {
      const sc = scoreGated(p, fm);
      if (!sc.eligible || !resolveSlots(p, c2)) continue;
      ranked.push({ id: p.id, mean: posterior(p, sc.s, sc.knownFrac, ctx.me, ctx.opp, learning).mean });
    }
    return sortDesc(ranked, (r) => r.mean, (r) => r.id).slice(0, 3).map((r) => r.id);
  };
  const unknown = new Map<FeatureKey, number>();
  for (const c of cands) for (const k of c.sc.unknown) if (k.startsWith('opp.')) unknown.set(k, (unknown.get(k) ?? 0) + 1);
  for (const p of kb.patterns) {
    const keys = exprKeys(p.requires);
    for (const k of keys) if (ctx.fm[k] === undefined && k.startsWith('opp.')) unknown.set(k, (unknown.get(k) ?? 0) + 1);
  }
  if (!unknown.size) return undefined;
  const base = topIds(ctx.fm).join();
  const tried = sortDesc([...unknown.entries()], (e) => e[1], (e) => e[0]).slice(0, 20);
  let best: { k: FeatureKey; d: number } | undefined;
  const seenQ = new Set<string>();
  for (const [k] of tried) {
    const q = featureQuestion(k);
    if (!q || seenQ.has(`${q}:${k}`)) continue;
    seenQ.add(`${q}:${k}`);
    let d = 0;
    for (const v of [0, 1]) {
      const alt = topIds({ ...ctx.fm, [k]: v });
      if (alt.join() !== base) d += 1;
    }
    if (d > 0 && (!best || d > best.d)) best = { k, d };
  }
  if (!best) return undefined;
  const field = featureQuestion(best.k)!;
  return {
    field, feature: best.k,
    question: L(
      `Answering \u201c${questionLabel(field, 'opp')}\u201d would change this plan.`,
      `תשובה ל\u201e${questionLabel(field, 'opp')}\u201d תשנה את התוכנית.`,
    ),
  };
}

/** Redraw a plan from an earlier match, from its pattern and slot values (in the current language). */
export function replayPlan(
  kb: KB, me: Profile, opp: Profile, patternId: string, slotValues: Record<string, string>,
): PlanOut | undefined {
  const p = kb.patterns.find((x) => x.id === patternId);
  if (!p) return undefined;
  const ctx = makeCtx(me, opp, buildFeatures(me, opp));
  try {
    const root = resolveTree(p, { ...builtinValues(ctx), ...slotValues }, ctx);
    return {
      patternId, kind: p.kind, title: fillNames(tr(p.title), ctx), summary: fillNames(tr(p.summary), ctx), root, why: [], learned: [],
      assumptions: [], slotValues, mean: 0, exec: 0, eff: 0, mode: 'explore', src: p.src,
    };
  } catch {
    // the knowledge base changed since that match and the old slot values no longer fit
    return undefined;
  }
}

// ---------- main ----------
export function recommend(input: RecommendInput): MatchPlan {
  const { me, opp, kb } = input;
  const learning = input.learning ?? emptyLearning();
  const fm = buildFeatures(me, opp);
  const ctx = makeCtx(me, opp, fm);
  const nTips = input.nTips ?? 5;
  const base = selectTips(kb, ctx, nTips);
  const { tips, scored } = (input.reroll ?? 0) > 0 ? selectTips(kb, ctx, nTips, { matchId: input.matchId, reroll: input.reroll ?? 0 }) : base;
  let cands = evaluatePatterns(kb, ctx, learning, input.boosts);
  // contradiction guard: drop plans that break an "avoid" tip, both the ones shown now
  // and the first-view ones (a rotated-out avoid tip is still true)
  const values = builtinValues(ctx);
  const forbids = [...base.scored, ...scored]
    .filter((x) => x.pr.kind === 'avoid' && x.pr.forbid)
    .map((x) => ({
      ...x.pr.forbid!,
      to: x.pr.forbid!.to?.map((r) => r.replace(/\$([A-Za-z]+)/g, (_, k: string) => values[k] ?? '?')),
    }));
  if (forbids.length) {
    const ok = cands.filter((c) => !forbids.some((f) => stepViolates(c.root, f)));
    if (ok.length >= 2) cands = ok;
  }
  const { picked, modes } = selectPlans(cands, input, input.nPlans ?? 3);
  const plans = picked.map((c, i) => planOut(c, ctx, learning, modes[i], input.boosts));
  const assumptions: string[] = [];
  if (!ctx.oppHandKnown) assumptions.push(`${opp.name}'s hand is unknown: drawn as right-handed.`);
  if (!me.answers.hand) assumptions.push('Your hand is unknown: drawn as right-handed.');
  return {
    matchId: input.matchId, seed: input.matchId, reroll: input.reroll ?? 0, kbVersion: kb.version,
    meId: me.id, oppId: opp.id, plans, tips, askNext: askNext(cands, kb, ctx, learning), assumptions,
  };
}
