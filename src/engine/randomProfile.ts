import type { Rng } from './rng.ts';
import type { Answers, Profile, Rubber, Shot, Side, Style, ZoneKey } from './types.ts';
import { DEPTHS, LANES, RECEIVES, SERVES, SHOTS, TEMPERS } from './types.ts';

/** Realistic random profiles for coverage sweeps and tests (deterministic given the rng). */

function pick<T>(rng: Rng, items: readonly T[], weights?: number[]): T {
  if (!weights) return items[Math.floor(rng() * items.length)];
  const total = weights.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r <= 0) return items[i];
  }
  return items[items.length - 1];
}

function sample<T>(rng: Rng, items: readonly T[], n: number): T[] {
  const pool = [...items];
  const out: T[] = [];
  while (out.length < n && pool.length) out.push(pool.splice(Math.floor(rng() * pool.length), 1)[0]);
  return out;
}

const STYLE_W: [Style, number][] = [
  ['looper', 30], ['fhAttacker', 15], ['blocker', 15], ['allround', 15], ['pusher', 10], ['chopper', 7], ['pipsHitter', 8],
];

const STRONG_BY_STYLE: Record<Style, Shot[]> = {
  looper: ['fhLoopBs', 'bhLoopBs', 'fhRally', 'bhRally', 'bhBanana'],
  fhAttacker: ['fhLoopBs', 'fhRally', 'smash', 'footwork', 'serve'],
  blocker: ['fhBlock', 'bhBlock', 'shortPush', 'longPush'],
  allround: ['fhRally', 'bhRally', 'serve', 'longPush', 'shortPush'],
  pusher: ['longPush', 'shortPush', 'bhBlock'],
  chopper: ['chop', 'longPush', 'shortPush', 'footwork'],
  pipsHitter: ['smash', 'bhBlock', 'fhFlick', 'bhRally'],
};

function rubbersFor(rng: Rng, style: Style): { fh: Rubber; bh: Rubber } {
  const r = rng();
  switch (style) {
    case 'chopper':
      return { fh: 'inv', bh: r < 0.5 ? 'lpSponge' : r < 0.7 ? 'lpOX' : r < 0.8 ? 'anti' : 'inv' };
    case 'blocker':
      return { fh: 'inv', bh: r < 0.25 ? 'lpSponge' : r < 0.35 ? 'lpOX' : r < 0.5 ? 'sp' : r < 0.6 ? 'anti' : 'inv' };
    case 'pipsHitter':
      return r < 0.6 ? { fh: 'inv', bh: 'sp' } : r < 0.85 ? { fh: 'sp', bh: 'inv' } : { fh: 'inv', bh: 'lpSponge' };
    case 'pusher':
      return { fh: 'inv', bh: r < 0.15 ? 'lpSponge' : r < 0.2 ? 'anti' : 'inv' };
    default:
      return { fh: 'inv', bh: r < 0.05 ? 'sp' : 'inv' };
  }
}

export function randomAnswers(rng: Rng, kind: Side, unknownRate = kind === 'opp' ? 0.3 : 0.05): Answers {
  const style = pick(rng, STYLE_W.map((x) => x[0]), STYLE_W.map((x) => x[1]));
  const grip = pick(rng, ['shake', 'pen', 'penRPB'] as const, [80, 8, 12]);
  const rub = rubbersFor(rng, style);
  const bhRubber: Answers['bhRubber'] = grip === 'pen' && rng() < 0.7 ? 'none' : rub.bh;
  const strengths = sample(rng, rng() < 0.8 ? STRONG_BY_STYLE[style] : SHOTS, 1 + Math.floor(rng() * 3));
  const weaknesses = sample(rng, SHOTS.filter((s) => !strengths.includes(s)), 1 + Math.floor(rng() * 3));
  const a: Answers = {
    hand: rng() < 0.15 ? 'L' : 'R',
    grip,
    fhRubber: rub.fh,
    bhRubber,
    twiddles: bhRubber !== 'none' && rub.fh !== bhRubber ? rng() < 0.3 : undefined,
    style,
    strengths,
    weaknesses,
    weakZones: rng() < 0.4
      ? sample(rng, DEPTHS.flatMap((d) => LANES.map((l) => `${d}.${l}` as ZoneKey)), 1 + Math.floor(rng() * 2))
      : [],
    serves: sample(rng, SERVES, 2 + Math.floor(rng() * 3)),
    shortReceive: sample(rng, RECEIVES, 1 + Math.floor(rng() * 2)),
    distance: style === 'chopper' ? 'far' : style === 'blocker' || style === 'pipsHitter' ? 'close' : pick(rng, ['close', 'mid'] as const),
    mobility: pick(rng, [1, 2, 3] as const, [25, 50, 25]),
    height: pick(rng, [1, 2, 3] as const, [20, 60, 20]),
    temperament: sample(rng, TEMPERS, Math.floor(rng() * 3)),
    level: kind === 'me' ? pick(rng, [0, 1, 2], [25, 55, 20]) : pick(rng, [-2, -1, 0, 1, 2], [10, 25, 30, 25, 10]),
  };
  // unknowns (opponent answers are often partially known)
  for (const k of Object.keys(a) as (keyof Answers)[]) {
    const rate = k === 'hand' ? unknownRate / 3 : unknownRate;
    if (rng() < rate) delete a[k];
  }
  return a;
}

export function randomProfile(rng: Rng, kind: Side, id: string, unknownRate?: number): Profile {
  return {
    id, kind, name: kind === 'me' ? 'Me' : `Opp ${id}`,
    answers: randomAnswers(rng, kind, unknownRate), createdAt: 0, updatedAt: 0,
  };
}
