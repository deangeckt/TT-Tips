import type { Expr, FeatureKey, FeatureMap, Gated, Term, Why } from './types.ts';

/**
 * Evaluate a rule expression against a feature map.
 * Returns a value in [0,1] (fuzzy) or undefined when it depends on unknown answers.
 * all = min (a known 0 short-circuits to 0), any = max (a known 1 short-circuits to 1).
 */
export function evalExpr(e: Expr, fm: FeatureMap): number | undefined {
  if (typeof e === 'boolean') return e ? 1 : 0;
  if (typeof e === 'string') return fm[e];
  if ('all' in e) {
    let min = 1;
    let unknown = false;
    for (const x of e.all) {
      const v = evalExpr(x, fm);
      if (v === undefined) unknown = true;
      else if (v === 0) return 0;
      else min = Math.min(min, v);
    }
    return unknown ? undefined : min;
  }
  if ('any' in e) {
    let max = 0;
    let unknown = false;
    for (const x of e.any) {
      const v = evalExpr(x, fm);
      if (v === undefined) unknown = true;
      else if (v === 1) return 1;
      else max = Math.max(max, v);
    }
    return unknown ? undefined : max;
  }
  if ('not' in e) {
    const v = evalExpr(e.not, fm);
    return v === undefined ? undefined : 1 - v;
  }
  if ('unknown' in e) return fm[e.unknown] === undefined ? 1 : 0;
  if ('f' in e) {
    const v = fm[e.f];
    if (v === undefined) return undefined;
    if (e.gte !== undefined && v < e.gte) return 0;
    if (e.lte !== undefined && v > e.lte) return 0;
    return 1;
  }
  return undefined;
}

/** All feature keys referenced by an expression. */
export function exprKeys(e: Expr | undefined, out: Set<FeatureKey> = new Set()): Set<FeatureKey> {
  if (e === undefined || typeof e === 'boolean') return out;
  if (typeof e === 'string') out.add(e);
  else if ('all' in e) e.all.forEach((x) => exprKeys(x, out));
  else if ('any' in e) e.any.forEach((x) => exprKeys(x, out));
  else if ('not' in e) exprKeys(e.not, out);
  else if ('unknown' in e) out.add(e.unknown);
  else if ('f' in e) out.add(e.f);
  return out;
}

export interface ScoreResult {
  eligible: boolean;
  s: number;
  contributions: Why[];
  /** referenced features that were unknown */
  unknown: FeatureKey[];
  /** fraction of referenced features that are known */
  knownFrac: number;
}

export function passesGates(g: Pick<Gated, 'requires' | 'excludes'>, fm: FeatureMap): boolean {
  if (g.requires !== undefined) {
    const v = evalExpr(g.requires, fm);
    if (v === undefined || v < 0.5) return false;
  }
  if (g.excludes !== undefined) {
    const v = evalExpr(g.excludes, fm);
    if (v !== undefined && v >= 0.5) return false;
  }
  return true;
}

export function scoreTerms(base: number, terms: Term[], fm: FeatureMap): { s: number; contributions: Why[] } {
  let s = base;
  const contributions: Why[] = [];
  for (const t of terms) {
    const v = evalExpr(t.when, fm);
    if (!v) continue;
    const c = t.w * v;
    s += c;
    contributions.push({ text: t.why, w: c, src: t.src ?? [] });
  }
  return { s, contributions };
}

export function scoreGated(g: Gated, fm: FeatureMap): ScoreResult {
  const keys = new Set<FeatureKey>();
  exprKeys(g.requires, keys);
  exprKeys(g.excludes, keys);
  for (const t of g.terms) exprKeys(t.when, keys);
  const unknown = [...keys].filter((k) => fm[k] === undefined);
  const knownFrac = keys.size === 0 ? 1 : (keys.size - unknown.length) / keys.size;
  const eligible = passesGates(g, fm);
  const { s, contributions } = scoreTerms(g.base, g.terms, fm);
  return { eligible, s, contributions, unknown, knownFrac };
}
