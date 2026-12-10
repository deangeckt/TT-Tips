import { L, tr } from './i18n.ts';
import { SHOT_OPTIONS } from './questions.ts';
import { buildFeatures } from './features.ts';
import { passesGates, scoreGated } from './expr.ts';
import { recommend, type Boosts, type RecommendInput } from './recommend.ts';
import { sortDesc } from './rng.ts';
import type {
  Adjustment, Answers, Drill, Feedback, KB, LearningState, MatchPlan, Pattern, Problem, Profile, Shot,
} from './types.ts';

export interface AdjLine {
  kind: Adjustment['lines'][number]['kind'];
  text: string;
  src: string[];
}

export interface ProfileSuggestion {
  adjId: string;
  field: keyof Answers;
  add?: string;
  set?: unknown;
  text: string;
}

function mergeBoosts(adjs: Adjustment[]): Boosts {
  const b: Required<Boosts> = { patterns: {}, tags: {} };
  for (const a of adjs) {
    for (const [k, v] of Object.entries(a.boost.patterns ?? {})) b.patterns[k] = (b.patterns[k] ?? 0) + v;
    for (const [k, v] of Object.entries(a.boost.tags ?? {})) b.tags[k] = (b.tags[k] ?? 0) + v;
  }
  return b;
}

function suggestionsFrom(adjs: Adjustment[], opp: Profile): ProfileSuggestion[] {
  const out: ProfileSuggestion[] = [];
  for (const a of adjs) {
    const s = a.suggest;
    if (!s) continue;
    const cur = opp.answers[s.field];
    if (s.add !== undefined && Array.isArray(cur) && (cur as string[]).includes(s.add)) continue;
    if (s.set !== undefined && cur === s.set) continue;
    if (out.some((o) => o.field === s.field)) continue;
    out.push({ adjId: a.id, field: s.field, add: s.add, set: s.set, text: tr(s.text).replace(/\{opp\}/g, opp.name) });
  }
  return out;
}

/** Apply a suggestion to answers (pure). */
export function applySuggestion(a: Answers, s: ProfileSuggestion): Answers {
  const next: Answers = { ...a };
  if (s.add !== undefined) {
    const arr = ((next[s.field] as string[] | undefined) ?? []).filter((x) => x !== s.add);
    (next as Record<string, unknown>)[s.field] = [...arr, s.add];
  } else if (s.set !== undefined) {
    (next as Record<string, unknown>)[s.field] = s.set;
  }
  return next;
}

function linesFrom(adjs: Adjustment[]): AdjLine[] {
  const caps: Record<string, number> = { serve: 3, receive: 2, rally: 2, mind: 2 };
  const used: Record<string, number> = {};
  const out: AdjLine[] = [];
  const seen = new Set<string>();
  for (const a of adjs) {
    for (const l of a.lines) {
      if (seen.has(l.text)) continue;
      if ((used[l.kind] ?? 0) >= (caps[l.kind] ?? 2)) continue;
      used[l.kind] = (used[l.kind] ?? 0) + 1;
      seen.add(l.text);
      out.push({ kind: l.kind, text: tr(l.text), src: a.src });
    }
  }
  const order = ['serve', 'receive', 'rally', 'mind'];
  return out.sort((x, y) => order.indexOf(x.kind) - order.indexOf(y.kind));
}

export interface TimeoutResult {
  lines: AdjLine[];
  plan: MatchPlan;
  suggestions: ProfileSuggestion[];
}

/** In-match timeout card: problems -> 2-3 instant adjustments + re-ranked plans (posterior means, no sampling). */
export function timeoutCard(
  problems: Problem[],
  base: Omit<RecommendInput, 'boosts' | 'pinned' | 'exclude'> & { current?: string[] },
): TimeoutResult {
  const fm = buildFeatures(base.me, base.opp);
  const matched = base.kb.adjustments.filter(
    (a) => a.on.problem?.some((p) => problems.includes(p)) && passesGates(a, fm),
  );
  const ranked = sortDesc(matched, (a) => scoreGated(a, fm).s, (a) => a.id);
  const fresh = problems.includes('needIdeas');
  const plan = recommend({
    ...base,
    boosts: mergeBoosts(ranked),
    exploit: true,
    exclude: fresh ? base.current : undefined,
    nPlans: 2,
    nTips: 3,
  });
  return { lines: linesFrom(ranked), plan, suggestions: suggestionsFrom(ranked, base.opp) };
}

export interface DebriefResult {
  boosts: Boosts;
  pinned: string[];
  exclude: string[];
  lines: AdjLine[];
  suggestions: ProfileSuggestion[];
  next: MatchPlan;
}

/** After the match: keep what worked, replace what failed via the adjustments table. */
export function debriefNext(
  fb: Feedback,
  base: Omit<RecommendInput, 'boosts' | 'pinned' | 'exclude'>,
): DebriefResult {
  const fm = buildFeatures(base.me, base.opp);
  const pat = new Map<string, Pattern>(base.kb.patterns.map((p) => [p.id, p]));
  const pinned: string[] = [];
  const exclude: string[] = [];
  const matched: Adjustment[] = [];
  for (const it of fb.items) {
    if (!it.used || !it.outcome) continue;
    if (it.outcome === 'worked') { pinned.push(it.patternId); continue; }
    if (it.outcome === 'failed' && (it.reason === 'oppHandled' || it.reason === 'cantExecute')) exclude.push(it.patternId);
    const p = pat.get(it.patternId);
    for (const a of base.kb.adjustments) {
      if (!it.reason || !a.on.reason?.includes(it.reason)) continue;
      if (a.on.tags && !(p && a.on.tags.some((tg) => p.tags.includes(tg)))) continue;
      if (!passesGates(a, fm)) continue;
      if (!matched.includes(a)) matched.push(a);
    }
  }
  const boosts = mergeBoosts(matched);
  const next = recommend({ ...base, boosts, pinned, exclude });
  return { boosts, pinned, exclude, lines: linesFrom(matched), suggestions: suggestionsFrom(matched, base.opp), next };
}

export interface PracticeItem {
  drill: Drill;
  reason: string;
  weight: number;
}

const shotName = (s: Shot): string => tr(SHOT_OPTIONS.find((o) => o.value === s)?.label ?? s);

/**
 * My training plan: drills for MY weak shots (from my profile) and for the shots behind plans I
 * couldn't execute in matches. It is rebuilt from the feedback log, so it changes after every debrief.
 */
export function practicePlan(me: Profile, learning: LearningState, kb: KB, n = 4): PracticeItem[] {
  const weight = new Map<Shot, { w: number; why: string }>();
  for (const s of me.answers.weaknesses ?? []) {
    weight.set(s, { w: 1, why: L(`${shotName(s)}: you marked it as your weak shot`, `${shotName(s)}: סימנת את זה כחולשה שלך`) });
  }
  for (const [s, f] of Object.entries(learning.shotFails) as [Shot, number][]) {
    if (f < 0.4) continue;
    const prev = weight.get(s);
    weight.set(s, {
      w: (prev?.w ?? 0) + f,
      why: prev
        ? L(`${prev.why}, and you couldn't execute it in recent matches`, `${prev.why}, וגם לא הצלחת לבצע את זה במשחקים האחרונים`)
        : L(`${shotName(s)}: you couldn't execute it in recent matches`, `${shotName(s)}: לא הצלחת לבצע את זה במשחקים האחרונים`),
    });
  }
  const items: PracticeItem[] = [];
  for (const d of kb.drills) {
    let best: { w: number; why: string; shot: Shot } | undefined;
    for (const s of d.shots) {
      const x = weight.get(s);
      if (x && (!best || x.w > best.w)) best = { ...x, shot: s };
    }
    if (best) items.push({ drill: d, reason: `${best.why}`, weight: best.w });
  }
  const ranked = sortDesc(items, (i) => i.weight, (i) => i.drill.id);
  if (ranked.length < 2) {
    for (const id of ['drill-serve-pairs', 'drill-3rd-ball', 'drill-receive-vary']) {
      const d = kb.drills.find((x) => x.id === id);
      if (d && !ranked.some((r) => r.drill.id === id)) ranked.push({ drill: d, reason: L('a core routine for every club player', 'תרגיל בסיס לכל שחקן במועדון'), weight: 0 });
    }
  }
  return ranked.slice(0, n);
}
