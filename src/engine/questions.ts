import { L, tr } from './i18n.ts';
import type { Answers, Side } from './types.ts';

export interface Option {
  value: string | number | boolean;
  label: string;
  hint?: string;
}

export interface Question {
  id: keyof Answers;
  label: { me: string; opp: string };
  help?: string;
  type: 'single' | 'multi' | 'tiles';
  options?: Option[] | ((kind: Side) => Option[]);
  max?: number;
  quick: boolean;
  showIf?: (a: Answers, kind: Side) => boolean;
}

export const SHOT_OPTIONS: Option[] = [
  { value: 'fhLoopBs', label: 'FH loop vs backspin' },
  { value: 'bhLoopBs', label: 'BH loop vs backspin' },
  { value: 'fhRally', label: 'FH topspin rally' },
  { value: 'bhRally', label: 'BH topspin rally' },
  { value: 'fhCounter', label: 'FH counter-hit / drive (contra)' },
  { value: 'bhCounter', label: 'BH counter-hit / drive (contra)' },
  { value: 'fhBlock', label: 'FH block' },
  { value: 'bhBlock', label: 'BH block' },
  { value: 'shortPush', label: 'Short push / drop' },
  { value: 'longPush', label: 'Long push' },
  { value: 'fhFlick', label: 'FH flick' },
  { value: 'bhBanana', label: 'BH flick (banana)' },
  { value: 'smash', label: 'Smash / kill' },
  { value: 'chop', label: 'Chop (defence)' },
  { value: 'serve', label: 'Serve' },
  { value: 'footwork', label: 'Footwork / movement' },
];

export const SERVE_OPTIONS: Option[] = [
  { value: 'shortBack', label: 'Short backspin' },
  { value: 'shortNo', label: 'Short no-spin' },
  { value: 'shortSide', label: 'Short pendulum sidespin' },
  { value: 'revPendulum', label: 'Reverse pendulum' },
  { value: 'halfLong', label: 'Half-long' },
  { value: 'longFastBH', label: 'Long fast to the backhand' },
  { value: 'longFastMID', label: 'Long fast to the elbow' },
  { value: 'tomahawk', label: 'Tomahawk / backhand serve' },
];

const RUBBER_OPTIONS: Option[] = [
  { value: 'inv', label: 'Inverted (normal)', hint: 'smooth, grippy rubber' },
  { value: 'sp', label: 'Short pips', hint: 'flat hitting, less spin' },
  { value: 'lpSponge', label: 'Long pips (with sponge)' },
  { value: 'lpOX', label: 'Long pips OX (no sponge)' },
  { value: 'anti', label: 'Anti-spin', hint: 'slick, dead surface' },
];

export const QUESTIONS: Question[] = [
  {
    id: 'hand', quick: true, type: 'single',
    label: { me: 'Which hand do you play with?', opp: 'Which hand do they play with?' },
    options: [{ value: 'R', label: 'Right' }, { value: 'L', label: 'Left' }],
  },
  {
    id: 'grip', quick: true, type: 'single',
    label: { me: 'Your grip?', opp: 'Their grip?' },
    options: [
      { value: 'shake', label: 'Shakehand' },
      { value: 'pen', label: 'Penhold (one side)', hint: 'traditional penhold' },
      { value: 'penRPB', label: 'Penhold + reverse backhand' },
    ],
  },
  {
    id: 'fhRubber', quick: true, type: 'single',
    label: { me: 'Your forehand rubber?', opp: 'Their forehand rubber?' },
    options: RUBBER_OPTIONS,
  },
  {
    id: 'bhRubber', quick: true, type: 'single',
    label: { me: 'Your backhand rubber?', opp: 'Their backhand rubber?' },
    help: 'Look at the bat before the match: pips are easy to spot.',
    options: RUBBER_OPTIONS,
    showIf: (a) => a.grip !== 'pen',
  },
  {
    id: 'twiddles', quick: false, type: 'single',
    label: { me: 'Do you twiddle (flip the bat)?', opp: 'Do they twiddle (flip the bat)?' },
    options: [{ value: true, label: 'Yes' }, { value: false, label: 'No' }],
    showIf: (a) => a.fhRubber !== undefined && a.bhRubber !== undefined && a.fhRubber !== a.bhRubber && a.bhRubber !== 'none',
  },
  {
    id: 'style', quick: true, type: 'single',
    label: { me: 'Your playing style?', opp: 'Their playing style?' },
    options: [
      { value: 'looper', label: 'Two-wing looper', hint: 'topspin from both sides' },
      { value: 'fhAttacker', label: 'Forehand-dominant attacker' },
      { value: 'blocker', label: 'Close blocker / counter-hitter' },
      { value: 'pipsHitter', label: 'Pips hitter', hint: 'flat hits with short pips' },
      { value: 'allround', label: 'All-rounder' },
      { value: 'chopper', label: 'Chopper / defender' },
      { value: 'pusher', label: 'Pusher (steady, passive)' },
    ],
  },
  {
    id: 'strengths', quick: true, type: 'multi', max: 3,
    label: { me: 'Your strongest shots (up to 3)?', opp: 'Their strongest shots (up to 3)?' },
    options: SHOT_OPTIONS,
  },
  {
    id: 'weaknesses', quick: true, type: 'multi', max: 3,
    label: { me: 'Your weakest shots (up to 3)?', opp: 'Their weakest shots (up to 3)?' },
    options: SHOT_OPTIONS,
  },
  {
    // what players remember best about an opponent: their receive plans start with this serve
    id: 'favServe', quick: true, type: 'single',
    label: { me: 'Your favourite serve?', opp: 'Their favourite serve against you?' },
    help: 'The serve you remember them using most.',
    options: SERVE_OPTIONS,
    showIf: (_a, kind) => kind === 'opp',
  },
  {
    id: 'weakZones', quick: false, type: 'tiles',
    label: { me: 'Where on YOUR side do you struggle?', opp: 'Where on THEIR side do they struggle?' },
    help: 'Tap tiles on the mini table (FH / elbow / BH × short / half-long / long).',
  },
  {
    id: 'serves', quick: false, type: 'multi',
    label: { me: 'Which serves do you use well?', opp: 'Which serves do they use?' },
    options: SERVE_OPTIONS,
  },
  {
    id: 'shortReceive', quick: false, type: 'multi',
    label: { me: 'How do you usually return short serves?', opp: 'How do they usually return short serves?' },
    options: [
      { value: 'pushLong', label: 'Push long' },
      { value: 'drop', label: 'Drop short' },
      { value: 'bhBanana', label: 'BH flick (banana)' },
      { value: 'fhFlick', label: 'FH flick' },
    ],
  },
  {
    id: 'distance', quick: false, type: 'single',
    label: { me: 'Where do you like to stand?', opp: 'Where do they like to stand?' },
    options: [
      { value: 'close', label: 'Close to the table' },
      { value: 'mid', label: 'Mid-distance' },
      { value: 'far', label: 'Far back' },
    ],
  },
  {
    id: 'mobility', quick: false, type: 'single',
    label: { me: 'Your footwork / mobility?', opp: 'Their footwork / mobility?' },
    options: [{ value: 1, label: 'Slow' }, { value: 2, label: 'Average' }, { value: 3, label: 'Fast' }],
  },
  {
    id: 'height', quick: false, type: 'single',
    label: { me: 'Your height?', opp: 'Their height?' },
    options: [{ value: 1, label: 'Short' }, { value: 2, label: 'Average height' }, { value: 3, label: 'Tall' }],
  },
  {
    id: 'temperament', quick: false, type: 'multi',
    label: { me: 'How do you tend to play?', opp: 'How do they tend to play?' },
    options: [
      { value: 'attacksFirst', label: 'Attacks first at every chance' },
      { value: 'blocksBack', label: 'Blocks and waits for mistakes' },
      { value: 'impatient', label: 'Impatient / goes for winners' },
      { value: 'steady', label: 'Steady / patient' },
      { value: 'nervous', label: 'Nervous on big points' },
      { value: 'adjuster', label: 'Adjusts quickly to tactics' },
    ],
  },
  {
    id: 'level', quick: true, type: 'single',
    label: { me: 'Your level?', opp: 'Their level compared to you?' },
    options: (kind) =>
      kind === 'me'
        ? [
            { value: 0, label: 'Beginner' },
            { value: 1, label: 'Intermediate (club/league)' },
            { value: 2, label: 'Advanced (strong league / tournaments)' },
          ]
        : [
            { value: -2, label: 'Much weaker' },
            { value: -1, label: 'A bit weaker' },
            { value: 0, label: 'About the same' },
            { value: 1, label: 'A bit stronger' },
            { value: 2, label: 'Much stronger' },
          ],
  },
];

export function questionLabel(id: keyof Answers, kind: Side): string {
  const l = QUESTIONS.find((q) => q.id === id)?.label[kind];
  return l ? tr(l) : String(id);
}

export function optionsFor(q: Question, kind: Side): Option[] {
  if (!q.options) return [];
  return typeof q.options === 'function' ? q.options(kind) : q.options;
}

export function visibleQuestions(a: Answers, kind: Side, quick: boolean): Question[] {
  return QUESTIONS.filter((q) => (!quick || q.quick) && (!q.showIf || q.showIf(a, kind)));
}

/** Short human summary of a profile for cards. */
export function profileSummary(a: Answers): string[] {
  const out: string[] = [];
  if (a.hand) out.push(a.hand === 'R' ? L('Right-handed', 'ימני') : L('Left-handed', 'שמאלי'));
  if (a.grip && a.grip !== 'shake') out.push(L({ shake: 'Shakehand', pen: 'Penhold', penRPB: 'Penhold RPB' }, { shake: 'אחיזה רגילה', pen: 'אחיזה סינית/יפנית', penRPB: 'סינית/יפנית + בקהנד הפוך' })[a.grip]);
  const rub = (r?: string) =>
    L<Record<string, string>>(
      { inv: 'inverted', sp: 'short pips', lpSponge: 'long pips', lpOX: 'long pips OX', anti: 'anti' },
      { inv: 'גומי רגיל', sp: 'קוצים קצרים', lpSponge: 'קוצים ארוכים', lpOX: 'קוצים ארוכים OX', anti: 'אנטי' },
    )[r ?? ''];
  // one-sided penhold has no BH rubber: "Penhold" already says so
  if (a.bhRubber && a.bhRubber !== 'inv' && a.bhRubber !== 'none') out.push(`${L('BH', 'בקהנד')} ${rub(a.bhRubber)}`);
  if (a.fhRubber && a.fhRubber !== 'inv') out.push(`${L('FH', 'פורהנד')} ${rub(a.fhRubber)}`);
  if (a.style) {
    const s = QUESTIONS.find((q) => q.id === 'style')!;
    const o = (s.options as Option[]).find((x) => x.value === a.style);
    if (o) out.push(tr(o.label));
  }
  return out;
}
