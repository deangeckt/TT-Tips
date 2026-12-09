// Tiny authoring helpers for the knowledge base. They only build plain data.
import type { Expr, Speed, Spin, Step, Stroke, Term, Wing } from '../engine/types.ts';

type S<T extends string> = T | `$${string}`;

interface MeOpts {
  wing?: S<Wing>;
  move?: string;
  cue?: string;
  fact?: string;
  next?: Step[];
}

/** My step (ball goes to the opponent's side). */
export function me(
  id: string, stroke: S<Stroke>, spin: S<Spin>, speed: Speed, to: string, text: string, opts: MeOpts = {},
): Step {
  return { id, actor: 'me', stroke, spin, speed, to, text, ...opts };
}

interface OppOpts {
  /** likelihood base on the 1..4 scale (3 = neutral) */
  p?: number;
  pt?: Term[];
  wing?: S<Wing>;
  next?: Step[];
}

/** Opponent reply (a branch). */
export function opp(
  id: string, stroke: S<Stroke>, spin: S<Spin>, speed: Speed, to: string, text: string, opts: OppOpts = {},
): Step {
  const { p, pt, next, wing } = opts;
  return { id, actor: 'opp', stroke, spin, speed, to, text, wing, p: { base: p ?? 3, terms: pt ?? [] }, next };
}

/** Term shorthand. */
export const t = (when: Expr, w: number, why: string, ...src: string[]): Term => ({ when, w, why, src });
