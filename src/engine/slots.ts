import { evalExpr, scoreTerms } from './expr.ts';
import { fillHands, heTo, L, tr } from './i18n.ts';
import type {
  Answers, FeatureMap, Hand, Lane, Pattern, Profile, RStep, Side, Spin, Step, Stroke, Wing,
} from './types.ts';
import {
  floorName, laneName, makeFloor, makeTile, parseFloorRef, parseZoneRef, zoneName,
} from './zones.ts';

export interface Ctx {
  me: Profile;
  opp: Profile;
  fm: FeatureMap;
  meHand: Hand;
  oppHand: Hand;
  oppHandKnown: boolean;
}

export function makeCtx(me: Profile, opp: Profile, fm: FeatureMap): Ctx {
  return {
    me, opp, fm,
    meHand: me.answers.hand ?? 'R',
    oppHand: opp.answers.hand ?? 'R',
    oppHandKnown: opp.answers.hand !== undefined,
  };
}

export interface SlotValue {
  value: string;
  why?: string;
}

const BH_SHOTS = ['bhLoopBs', 'bhRally', 'bhCounter', 'bhBlock', 'bhBanana'];
const FH_SHOTS = ['fhLoopBs', 'fhRally', 'fhCounter', 'fhBlock', 'fhFlick'];

function weakLane(a: Answers): SlotValue {
  if (a.weakZones && a.weakZones.length) {
    const count: Record<Lane, number> = { FH: 0, MID: 0, BH: 0 };
    for (const z of a.weakZones) count[z.split('.')[1] as Lane]++;
    const best = (['MID', 'BH', 'FH'] as Lane[]).reduce((p, q) => (count[q] > count[p] ? q : p), 'MID');
    return { value: best, why: L(`you marked their ${laneName(best)} as a weak zone`, `סימנת את ה${laneName(best)} שלהם כאזור חלש`) };
  }
  const wb = a.weaknesses?.some((s) => BH_SHOTS.includes(s));
  const wf = a.weaknesses?.some((s) => FH_SHOTS.includes(s));
  if (wb && !wf) return { value: 'BH', why: L('their backhand is the weaker wing', 'הבקהנד שלהם חלש יותר') };
  if (wf && !wb) return { value: 'FH', why: L('their forehand is the weaker wing', 'הפורהנד שלהם חלש יותר') };
  if (a.grip === 'pen' && a.bhRubber === 'none') return { value: 'BH', why: L('traditional penholders are usually weaker on the wide backhand', 'באחיזה סינית/יפנית קלאסית הבקהנד הרחב חלש') };
  if (a.mobility === 1 || a.height === 3) return { value: 'MID', why: L('the elbow is hardest for slow or tall players', 'המרפק הכי קשה לשחקנים איטיים או גבוהים') };
  return { value: 'MID', why: L('the elbow (crossover point) is the default weak spot for most players', 'המרפק הוא הנקודה החלשה של רוב השחקנים') };
}

function openLane(a: Answers, weak: string): SlotValue {
  if (weak === 'BH') return { value: 'FH', why: L('switch to the wide forehand they left open', 'החלף לפורהנד הרחב שנשאר פתוח') };
  if (weak === 'FH') return { value: 'BH', why: L('switch to the wide backhand they left open', 'החלף לבקהנד הרחב שנשאר פתוח') };
  const wf = a.weaknesses?.some((s) => FH_SHOTS.includes(s));
  return wf
    ? { value: 'FH', why: L('after the ball to the elbow, finish to their forehand, the weaker wing', 'אחרי הכדור לכיוון המרפק, סיים בכדור לפורהנד שלהם, הצד החלש יותר') }
    : { value: 'BH', why: L('elbow then wide backhand was the best 3-ball sequence in elite data', 'קודם לכיוון המרפק ואז לבקהנד הרחב: הרצף הטוב ביותר בנתוני שחקני עילית') };
}

function strongLane(a: Answers): SlotValue {
  const sb = a.strengths?.some((s) => BH_SHOTS.includes(s));
  const sf = a.strengths?.some((s) => FH_SHOTS.includes(s));
  if (sb && !sf) return { value: 'BH', why: L('their backhand is the stronger wing', 'הבקהנד שלהם חזק יותר') };
  return { value: 'FH', why: sf ? L('their forehand is the stronger wing', 'הפורהנד שלהם חזק יותר') : L('most players attack best with the forehand', 'רוב השחקנים תוקפים הכי טוב בפורהנד') };
}

function pipsLane(a: Answers): SlotValue | undefined {
  const odd = (r?: string) => r === 'sp' || r === 'lpSponge' || r === 'lpOX' || r === 'anti';
  if (odd(a.bhRubber)) return { value: 'BH', why: L('their pips/anti is on the backhand', 'הקוצים/אנטי שלהם בבקהנד') };
  if (odd(a.fhRubber)) return { value: 'FH', why: L('their pips/anti is on the forehand', 'הקוצים/אנטי שלהם בפורהנד') };
  return undefined;
}

function myWing(a: Answers): SlotValue {
  const sb = a.strengths?.some((s) => BH_SHOTS.includes(s));
  const sf = a.strengths?.some((s) => FH_SHOTS.includes(s));
  if (sb && !sf) return { value: 'BH', why: L('your backhand is your stronger attacking wing', 'הבקהנד: צד ההתקפה החזק שלך') };
  return { value: 'FH', why: L('your forehand is your main attacking wing', 'הפורהנד: צד ההתקפה העיקרי שלך') };
}

/** Built-in slots available to every pattern. */
export function builtinSlots(ctx: Ctx): Record<string, SlotValue | undefined> {
  const oa = ctx.opp.answers;
  const wl = weakLane(oa);
  const pl = pipsLane(oa);
  return {
    weakLane: wl,
    openLane: openLane(oa, wl.value),
    strongLane: strongLane(oa),
    pipsLane: pl,
    invLane: pl ? { value: pl.value === 'BH' ? 'FH' : 'BH', why: L('the inverted (normal) side of a combination bat', 'הצד עם הגומי הרגיל') } : undefined,
    myWing: myWing(ctx.me.answers),
  };
}

export const BUILTIN_SLOTS = ['weakLane', 'openLane', 'strongLane', 'pipsLane', 'invLane', 'myWing'];

/** Resolve all slots for a pattern; null if a referenced slot can't be resolved. */
export function resolveSlots(p: Pattern, ctx: Ctx): { values: Record<string, string>; why: string[] } | null {
  const built = builtinSlots(ctx);
  const values: Record<string, string> = {};
  const why: string[] = [];
  for (const [k, v] of Object.entries(built)) if (v) values[k] = v.value;
  for (const [name, def] of Object.entries(p.slots ?? {})) {
    let chosen = def.default;
    for (const r of def.rules) {
      const v = evalExpr(r.when, ctx.fm);
      if (v !== undefined && v >= 0.5) {
        chosen = r.value;
        if (r.why) why.push(tr(r.why));
        break;
      }
    }
    values[name] = chosen;
  }
  // every $ref used must be resolvable
  for (const ref of collectRefs(p.root)) {
    if (values[ref] === undefined) return null;
    const b = built[ref];
    const tw = L(`Target: ${b?.why}`, `מטרה: ${b?.why}`);
    if (b?.why && !why.includes(tw)) why.push(tw);
  }
  return { values, why };
}

export function collectRefs(step: Step, out: Set<string> = new Set()): Set<string> {
  const scan = (s: string | undefined) => {
    if (!s) return;
    for (const m of s.matchAll(/\$([A-Za-z]+)/g)) out.add(m[1]);
  };
  scan(step.to);
  scan(step.move);
  scan(step.stroke);
  scan(step.spin);
  scan(step.wing);
  scan(step.text);
  scan(step.cue);
  scan(step.fact);
  for (const n of step.next ?? []) collectRefs(n, out);
  return out;
}

const sub = (s: string, values: Record<string, string>): string =>
  s.replace(/\$([A-Za-z]+)/g, (_, k: string) => values[k] ?? `$${k}`);

export const SPIN_NAME: Record<Spin, string> = {
  back: 'backspin', heavyBack: 'heavy backspin', top: 'topspin', heavyTop: 'heavy topspin', side: 'sidespin',
  sideBack: 'side-backspin', sideTop: 'side-topspin', none: 'no-spin', float: 'floating no-spin',
};
export const STROKE_NAME: Record<Stroke, string> = {
  serve: 'serve', push: 'push', drop: 'short drop', flick: 'flick', banana: 'banana flick', loop: 'loop',
  drive: 'drive', block: 'block', counter: 'counter-loop', chop: 'chop', smash: 'smash', lob: 'lob', return: 'return',
};

const HE_SPIN: Record<Spin, string> = {
  back: 'עם בקספין', heavyBack: 'עם בקספין כבד', top: 'עם טופספין', heavyTop: 'עם טופספין כבד', side: 'עם ספין צדדי',
  sideBack: 'עם ספין צדדי-אחורי', sideTop: 'עם ספין צדדי-עליון', none: 'בלי ספין', float: 'בלי ספין (כדור מת)',
};
const HE_STROKE: Record<Stroke, string> = {
  serve: 'הגשה', push: 'פוש', drop: 'פוש קצר', flick: 'פליק', banana: 'פליק בננה', loop: 'טופספין',
  drive: 'קונטרה', block: 'בלוק', counter: 'קאונטר טופספין', chop: 'צ\'ופ', smash: 'סמאש', lob: 'לוב', return: 'החזרה',
};
const spinName = (s: Spin): string => L(SPIN_NAME[s], HE_SPIN[s]) ?? s;
const strokeName = (s: Stroke): string => L(STROKE_NAME[s], HE_STROKE[s]) ?? s;

function slotText(v: string): string {
  if (v === 'FH' || v === 'MID' || v === 'BH') return laneName(v as Lane);
  if (v in SPIN_NAME) return spinName(v as Spin);
  if (v in STROKE_NAME) return strokeName(v as Stroke);
  return v;
}

function direction(fromCol: number | undefined, toCol: number): string {
  if (fromCol === undefined) return '';
  if (toCol === 1) return L('into the middle', 'לאמצע');
  if (fromCol === 1) return L('wide', 'לרוחב');
  if (Math.abs(fromCol - toCol) === 2) return L('crosscourt', 'באלכסון');
  return L('down the line', 'בקו ישר');
}

const handOf = (side: Side, ctx: Ctx): Hand => (side === 'me' ? ctx.meHand : ctx.oppHand);

/** Resolve a pattern's step tree into concrete, screen-anchored steps. */
export function resolveTree(p: Pattern, values: Record<string, string>, ctx: Ctx): RStep {
  const go = (s: Step, prev: RStep | undefined): RStep => {
    const to = sub(s.to, values);
    const pr = parseZoneRef(to);
    if (!pr) throw new Error(`Pattern ${p.id} step ${s.id}: bad zone ref "${to}"`);
    const hand = handOf(pr.side, ctx);
    const tile = makeTile(pr.side, pr.depth, pr.lane, hand);
    const showNum = pr.side === 'me' || ctx.oppHandKnown;
    const handKnown = pr.side === 'me' ? ctx.me.answers.hand !== undefined : ctx.oppHandKnown;
    const name = zoneName(pr, { withNumber: showNum ? tile : undefined, hand: handKnown ? hand : undefined });
    // Hebrew: "לכיוון המרפק הימני שלך" reads better than "למרפק…"
    const heName = pr.lane === 'MID' && pr.depth !== 'S' ? `לכיוון ${name}` : heTo(name);
    // wing of the hitter: explicit, or the lane where the ball arrived on their side
    let wing = s.wing ? (sub(s.wing, values) as Wing) : undefined;
    if (!wing) {
      if (!prev) wing = 'FH';
      else {
        const pv = parseZoneRef(prev.rel)!;
        wing = pv.lane === 'BH' ? 'BH' : 'FH';
      }
    }
    let move: RStep['move'];
    if (s.move) {
      const mf = parseFloorRef(sub(s.move, values));
      if (!mf) throw new Error(`Pattern ${p.id} step ${s.id}: bad floor ref "${s.move}"`);
      move = { rel: sub(s.move, values), zone: makeFloor(mf, handOf(mf.side, ctx)), name: floorName(mf) };
    }
    const fromCol = prev ? prev.tile.col : undefined;
    const spin = sub(s.spin, values) as Spin;
    const stroke = sub(s.stroke, values) as Stroke;
    const fill = (t: string) =>
      fillHands(sub(tr(t), values), ctx.me.answers.hand, ctx.opp.answers.hand)
        .replace(/\{lto\}/g, L(`to ${name}`, heName))
        .replace(/\{to\}/g, name)
        .replace(/\{opp\}/g, ctx.opp.name)
        .replace(/\{me\}/g, ctx.me.name)
        .replace(/\{dir\}/g, direction(fromCol, tile.col))
        .replace(/\{spin\}/g, spinName(spin))
        .replace(/\{stroke\}/g, strokeName(stroke))
        .replace(/\{move\}/g, move?.name ?? '')
        .replace(/\{slot:([A-Za-z]+)\}/g, (_, k: string) => slotText(values[k] ?? k))
        .replace(/\s+/g, ' ')
        .replace(/\s([.,;:])/g, '$1')
        .trim();
    const r: RStep = {
      id: s.id, actor: s.actor, stroke, spin, speed: s.speed, wing,
      rel: to, tile, zoneName: name, move, text: fill(s.text), cue: s.cue ? fill(s.cue) : undefined, fact: s.fact ? fill(s.fact) : undefined, next: [],
    };
    const kids = (s.next ?? []).map((n) => {
      const child = go(n, r);
      const sc = n.p ? scoreTerms(n.p.base, n.p.terms ?? [], ctx.fm).s : 3;
      return { child, sc };
    });
    if (kids.length) {
      const z = kids.reduce((acc, k) => acc + Math.exp(k.sc / 1.5), 0);
      for (const k of kids) if (k.child.actor === 'opp') k.child.p = Math.exp(k.sc / 1.5) / z;
      kids.sort((a, b) => (b.child.p ?? 0) - (a.child.p ?? 0) || (a.child.id < b.child.id ? -1 : 1));
      r.next = kids.map((k) => k.child);
    }
    return r;
  };
  return go(p.root, undefined);
}

/** Walk resolved steps depth-first. */
export function walk(r: RStep, f: (s: RStep, depth: number) => void, depth = 0): void {
  f(r, depth);
  for (const n of r.next) walk(n, f, depth + 1);
}
