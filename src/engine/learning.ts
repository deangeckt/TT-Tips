import { L } from './i18n.ts';
import type {
  Counts, Feedback, LearningState, Pattern, Profile, Shot,
} from './types.ts';
import { sampleBeta, type Rng } from './rng.ts';

/**
 * Light Bayesian learning, fully derived from the raw feedback log (never stored).
 *
 * P(plan works) = E * F
 *   E = "I can execute it"       ~ Beta(4*e0 + W, 4*(1-e0) + L)      user-level, decayed
 *   F = "it beats this opponent" ~ Beta(k*m_b + W_o, k*(1-m_b) + L_o)
 *       m0 from the rule score, m_b shrunk toward feedback from OTHER opponents in the same style bucket.
 */

const EXEC_DECAY = 0.9;
const EXEC_PRIOR_N = 4;

const z = (): Counts => ({ w: 0, l: 0 });

export function bucketOf(p: Profile | undefined): string {
  const a = p?.answers;
  if (!a) return '?|?';
  const bh = a.bhRubber;
  const cls = bh === undefined ? '?' : bh === 'lpSponge' || bh === 'lpOX' ? 'lp' : bh === 'none' ? 'pen' : bh;
  return `${a.style ?? '?'}|${cls}`;
}

export function emptyLearning(): LearningState {
  return { exec: {}, effOpp: {}, effBucket: {}, shotFails: {}, adjusters: {}, tally: {} };
}

export function buildLearning(
  feedback: Feedback[],
  profiles: Profile[],
  patterns: Pattern[],
): LearningState {
  const st = emptyLearning();
  const byId = new Map(profiles.map((p) => [p.id, p]));
  const pat = new Map(patterns.map((p) => [p.id, p]));
  const ordered = [...feedback].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  for (const fb of ordered) {
    // decay execution evidence: you improve over time
    for (const c of Object.values(st.exec)) { c.w *= EXEC_DECAY; c.l *= EXEC_DECAY; }
    for (const k of Object.keys(st.shotFails) as Shot[]) st.shotFails[k] = st.shotFails[k]! * EXEC_DECAY;
    const bucket = bucketOf(byId.get(fb.oppId));
    for (const it of fb.items) {
      const u = it.used;
      if (!u || !it.outcome) continue;
      const E = (st.exec[it.patternId] ??= z());
      const oKey = `${fb.oppId}|${it.patternId}`;
      const F = (st.effOpp[oKey] ??= z());
      const bKey = `${bucket}|${it.patternId}`;
      const B = ((st.effBucket[bKey] ??= {})[fb.oppId] ??= z());
      const T = (st.tally[oKey] ??= { worked: 0, total: 0, cant: 0 });
      T.total += 1;
      const both = (w: number, l: number) => { F.w += w; F.l += l; B.w += w; B.l += l; };
      if (it.outcome === 'worked') {
        T.worked += 1;
        E.w += u; both(u, 0);
      } else if (it.outcome === 'mixed') {
        T.worked += 0.5;
        E.w += u; both(u / 2, u / 2);
      } else {
        switch (it.reason) {
          case 'cantExecute': {
            T.cant += 1;
            E.l += u;
            for (const s of pat.get(it.patternId)?.skills ?? []) st.shotFails[s] = (st.shotFails[s] ?? 0) + u;
            break;
          }
          case 'oppAdjusted':
            E.w += u;
            F.l += u / 2; // opponent level only
            st.adjusters[fb.oppId] = (st.adjusters[fb.oppId] ?? 0) + 1;
            break;
          case 'nerves':
            E.l += u / 2;
            break;
          case 'forgot':
          case 'notApplicable':
            T.total -= 1;
            break;
          case 'oppHandled':
          default:
            E.w += u; both(0, u);
        }
      }
    }
  }
  return st;
}

export const sigmoid = (x: number): number => 1 / (1 + Math.exp(-x));
const clamp = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x));

/** Rule score -> prior mean of effectiveness. 3 = neutral -> .5; clamped so feedback can always move it. */
export const priorMean = (s: number): number => clamp(0.2 + 0.6 * sigmoid((s - 3) / 2), 0.2, 0.8);

export function execPrior(p: Pattern, me: Profile): number {
  const a = me.answers;
  const weak = p.skills.filter((s) => a.weaknesses?.includes(s)).length;
  const strong = p.skills.filter((s) => a.strengths?.includes(s)).length;
  const lvl = a.level ?? 1;
  const tooHard = p.difficulty > lvl + 1 ? 1 : 0;
  return clamp(0.8 - 0.15 * weak + 0.05 * strong - 0.1 * tooHard, 0.4, 0.95);
}

export interface Posterior {
  /** Beta params */
  eA: number; eB: number;
  fA: number; fB: number;
  exec: number;
  eff: number;
  mean: number;
  m0: number;
  kappa: number;
}

export function posterior(
  p: Pattern,
  s: number,
  knownFrac: number,
  me: Profile,
  opp: Profile,
  st: LearningState,
): Posterior {
  const e0 = execPrior(p, me);
  const E = st.exec[p.id] ?? z();
  const eA = EXEC_PRIOR_N * e0 + E.w;
  const eB = EXEC_PRIOR_N * (1 - e0) + E.l;

  const m0 = priorMean(s);
  const kappa = 4 + 4 * knownFrac;
  // other opponents in the same style bucket, halved
  let Wb = 0;
  let Lb = 0;
  const bucket = st.effBucket[`${bucketOf(opp)}|${p.id}`] ?? {};
  for (const [oid, c] of Object.entries(bucket)) {
    if (oid === opp.id) continue;
    Wb += c.w; Lb += c.l;
  }
  const mb = (kappa * m0 + 0.5 * Wb) / (kappa + 0.5 * (Wb + Lb));
  const F = st.effOpp[`${opp.id}|${p.id}`] ?? z();
  const fA = kappa * mb + F.w;
  const fB = kappa * (1 - mb) + F.l;
  const exec = eA / (eA + eB);
  const eff = fA / (fA + fB);
  return { eA, eB, fA, fB, exec, eff, mean: exec * eff, m0, kappa };
}

/** Thompson draw at temperature 0.5 (counts doubled -> sharper). */
export function samplePosterior(post: Posterior, rng: Rng): number {
  return sampleBeta(2 * post.eA, 2 * post.eB, rng) * sampleBeta(2 * post.fA, 2 * post.fB, rng);
}

/** Human-readable learned evidence for the Why? panel. */
export function learnedNotes(p: Pattern, opp: Profile, st: LearningState): string[] {
  const out: string[] = [];
  const t = st.tally[`${opp.id}|${p.id}`];
  if (t && t.total > 0) {
    const w = Math.round(t.worked * 10) / 10;
    out.push(L(`Your feedback: worked ${w} of ${t.total} time${t.total > 1 ? 's' : ''} vs ${opp.name}.`, `לפי המשוב שלך: עבד ${w} מתוך ${t.total} מול ${opp.name}.`));
  }
  if (t && t.cant > 0) out.push(L(`You reported you couldn't execute it ${t.cant}× vs ${opp.name}.`, `לא הצלחת לבצע ${t.cant}× מול ${opp.name}.`));
  const E = st.exec[p.id];
  if (E && E.l >= 1.5 && !(t && t.cant)) out.push(L('Execution has been hard for you lately (all opponents).', 'הביצוע היה קשה לאחרונה (מול כולם).'));
  let Wb = 0; let n = 0;
  for (const [oid, c] of Object.entries(st.effBucket[`${bucketOf(opp)}|${p.id}`] ?? {})) {
    if (oid === opp.id) continue;
    Wb += c.w; n += c.w + c.l;
  }
  if (n >= 1) out.push(L(`Vs similar opponents it worked ${Math.round(Wb * 10) / 10} of ${Math.round(n * 10) / 10}.`, `מול יריבים דומים עבד ${Math.round(Wb * 10) / 10} מתוך ${Math.round(n * 10) / 10}.`));
  return out;
}
