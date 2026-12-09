import { exprKeys } from './expr.ts';
import { isFeatureKey } from './features.ts';
import { BUILTIN_SLOTS, collectRefs, makeCtx, resolveSlots, resolveTree, walk } from './slots.ts';
import { buildFeatures } from './features.ts';
import type { Expr, KB, Pattern, Problem, Profile, Reason, Step, Term } from './types.ts';
import { SHOTS } from './types.ts';

export interface Report {
  errors: string[];
  warnings: string[];
}

const PROBLEMS: Problem[] = [
  'servesAttacked', 'cantReadServe', 'pushedIntoLoop', 'thirdBallMiss', 'attacksBlocked', 'outRallied',
  'pipsConfuse', 'theyAttackFirst', 'jammedElbow', 'nerves', 'theyChanged', 'needIdeas',
];
const REASONS: Reason[] = ['cantExecute', 'oppHandled', 'oppAdjusted', 'nerves'];
const SPINS = ['back', 'top', 'side', 'sideBack', 'sideTop', 'none', 'heavyBack', 'heavyTop', 'float'];

const fixture = (id: string, kind: 'me' | 'opp', a: Profile['answers']): Profile =>
  ({ id, kind, name: kind === 'me' ? 'Me' : 'Opp', answers: a, createdAt: 0, updatedAt: 0 });

export const FIXTURES = {
  me: fixture('me', 'me', {
    hand: 'R', grip: 'shake', fhRubber: 'inv', bhRubber: 'inv', style: 'looper', level: 1,
    strengths: ['fhLoopBs', 'serve'], weaknesses: ['bhBlock'], serves: ['shortBack', 'shortNo', 'longFastBH'],
  }),
  opps: [
    fixture('o1', 'opp', { hand: 'L', grip: 'shake', fhRubber: 'inv', bhRubber: 'lpSponge', style: 'blocker', level: 0, weaknesses: ['bhLoopBs'] }),
    fixture('o2', 'opp', { hand: 'R', grip: 'pen', fhRubber: 'sp', bhRubber: 'none', style: 'pipsHitter', level: 1 }),
    fixture('o3', 'opp', { hand: 'R', grip: 'shake', fhRubber: 'inv', bhRubber: 'anti', style: 'chopper', level: -1, temperament: ['impatient'] }),
    fixture('o4', 'opp', { hand: 'L', fhRubber: 'inv', bhRubber: 'lpOX', twiddles: true, style: 'pusher', shortReceive: ['pushLong'] }),
    fixture('o5', 'opp', {}),
  ],
};

export function validateKB(kb: KB): Report {
  const errors: string[] = [];
  const warnings: string[] = [];
  const srcIds = new Set(kb.sources.map((s) => s.id));
  const usedFeatures = new Set<string>();

  const checkExpr = (where: string, e: Expr | undefined) => {
    for (const k of exprKeys(e)) {
      usedFeatures.add(k);
      if (!isFeatureKey(k)) errors.push(`${where}: unknown feature "${k}"`);
    }
  };
  const checkSrc = (where: string, src: string[] | undefined, required: boolean) => {
    if (required && (!src || src.length === 0)) errors.push(`${where}: no source`);
    for (const s of src ?? []) if (!srcIds.has(s)) errors.push(`${where}: unknown source "${s}"`);
  };
  const checkTerms = (where: string, terms: Term[]) => {
    for (const t of terms) {
      checkExpr(where, t.when);
      checkSrc(where, t.src, false);
    }
  };

  // unique ids
  const ids = new Set<string>();
  for (const x of [...kb.patterns, ...kb.principles, ...kb.adjustments, ...kb.drills, ...kb.sources]) {
    if (ids.has(x.id)) errors.push(`duplicate id "${x.id}"`);
    ids.add(x.id);
  }

  for (const p of kb.patterns) {
    const W = `pattern ${p.id}`;
    checkExpr(W, p.requires);
    checkExpr(W, p.excludes);
    checkTerms(W, p.terms);
    checkSrc(W, p.src, true);
    for (const [name, def] of Object.entries(p.slots ?? {})) for (const r of def.rules) checkExpr(`${W} slot ${name}`, r.when);
    // weakness double counting
    for (const t of p.terms) {
      for (const k of exprKeys(t.when)) {
        const m = /^me\.weak\.(\w+)$/.exec(k);
        if (m && p.skills.includes(m[1] as never)) errors.push(`${W}: term on ${k} double-counts the execution channel`);
      }
    }
    // slots
    for (const ref of collectRefs(p.root)) {
      if (!BUILTIN_SLOTS.includes(ref) && !(p.slots && ref in p.slots)) errors.push(`${W}: unresolvable slot $${ref}`);
    }
    // tree shape
    const rootOk =
      (p.kind === 'serve' && p.root.actor === 'me' && p.root.stroke === 'serve') ||
      (p.kind === 'receive' && p.root.actor === 'opp' && p.root.stroke === 'serve') ||
      (p.kind === 'rally' && p.root.actor === 'me' && p.root.stroke !== 'serve');
    if (!rootOk) errors.push(`${W}: root step does not match kind ${p.kind}`);
    const ids2 = new Set<string>();
    const go = (s: Step, depth: number, parent?: Step) => {
      if (ids2.has(s.id)) errors.push(`${W}: duplicate step id ${s.id}`);
      ids2.add(s.id);
      if (depth > 5) errors.push(`${W}: tree deeper than 6`);
      if (parent && parent.actor === s.actor) errors.push(`${W}: step ${s.id} does not alternate actors`);
      const side = s.to.split('.')[0];
      if ((s.actor === 'me' && side !== 'opp') || (s.actor === 'opp' && side !== 'me')) {
        errors.push(`${W}: step ${s.id} by ${s.actor} must land on the other side (${s.to})`);
      }
      if (!s.spin.startsWith('$') && !SPINS.includes(s.spin)) errors.push(`${W}: step ${s.id} bad spin ${s.spin}`);
      if ((s.next?.length ?? 0) > 3) errors.push(`${W}: step ${s.id} has more than 3 branches`);
      if (s.actor === 'opp' && (s.next?.length ?? 0) > 1) errors.push(`${W}: opponent step ${s.id} must have at most 1 reply`);
      if (s.actor === 'opp' && !s.p) errors.push(`${W}: opponent step ${s.id} lacks likelihood`);
      for (const t of s.p?.terms ?? []) checkExpr(`${W} step ${s.id}`, t.when);
      for (const n of s.next ?? []) go(n, depth + 1, s);
    };
    go(p.root, 0);
  }

  for (const pr of kb.principles) {
    const W = `principle ${pr.id}`;
    checkExpr(W, pr.requires);
    checkExpr(W, pr.excludes);
    checkTerms(W, pr.terms);
    checkSrc(W, pr.src, true);
    const refs = [...(pr.highlight?.target ?? []), ...(pr.highlight?.avoid ?? []), ...(pr.forbid?.to ?? [])];
    for (const r of refs) {
      const [side, depth, lane] = r.split('.');
      const okLane = lane === '*' || ['FH', 'MID', 'BH'].includes(lane) || (lane?.startsWith('$') && BUILTIN_SLOTS.includes(lane.slice(1)));
      if ((side !== 'opp' && side !== 'me') || !['S', 'HL', 'L', '*'].includes(depth) || !okLane) errors.push(`${W}: bad zone ref "${r}"`);
    }
    if (!pr.universal && !pr.requires) warnings.push(`${W}: no gate and not universal`);
  }

  const patIds = new Set(kb.patterns.map((p) => p.id));
  const allTags = new Set(kb.patterns.flatMap((p) => p.tags));
  for (const a of kb.adjustments) {
    const W = `adjustment ${a.id}`;
    checkExpr(W, a.requires);
    checkTerms(W, a.terms);
    checkSrc(W, a.src, true);
    for (const pid of Object.keys(a.boost.patterns ?? {})) if (!patIds.has(pid)) errors.push(`${W}: unknown pattern ${pid}`);
    for (const tg of [...Object.keys(a.boost.tags ?? {}), ...(a.on.tags ?? [])]) {
      if (!allTags.has(tg)) warnings.push(`${W}: tag "${tg}" is not used by any pattern`);
    }
  }
  for (const pb of PROBLEMS) if (!kb.adjustments.some((a) => a.on.problem?.includes(pb))) errors.push(`problem ${pb} has no adjustment`);
  for (const r of REASONS) if (!kb.adjustments.some((a) => a.on.reason?.includes(r))) errors.push(`reason ${r} has no adjustment`);
  for (const d of kb.drills) checkSrc(`drill ${d.id}`, d.src, true);
  for (const s of SHOTS) if (!kb.drills.some((d) => d.shots.includes(s))) errors.push(`shot ${s} has no drill`);

  // render every pattern against fixtures: no leftover template syntax
  for (const opp of FIXTURES.opps) {
    const fm = buildFeatures(FIXTURES.me, opp);
    const ctx = makeCtx(FIXTURES.me, opp, fm);
    for (const p of kb.patterns) {
      const slots = resolveSlots(p, ctx);
      if (!slots) continue;
      try {
        const root = resolveTree(p, slots.values, ctx);
        walk(root, (s) => {
          for (const txt of [s.text, s.cue ?? '', s.fact ?? '']) {
            if (/[{}$]|undefined|NaN/.test(txt)) errors.push(`pattern ${p.id} step ${s.id} (vs ${opp.id}): bad text "${txt}"`);
          }
        });
      } catch (e) {
        errors.push(`pattern ${p.id} (vs ${opp.id}): ${(e as Error).message}`);
      }
    }
  }
  return { errors: [...new Set(errors)], warnings: [...new Set(warnings)] };
}

/** Used by tests: is a pattern reachable at all given gates? */
export function patternGatesFeatures(p: Pattern): string[] {
  return [...exprKeys(p.requires), ...exprKeys(p.excludes)];
}
