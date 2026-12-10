// Core types for the TTtips engine. Pure data: no DOM, no Node APIs.

export type Side = 'me' | 'opp';
export type Lane = 'FH' | 'MID' | 'BH';
export type Depth = 'S' | 'HL' | 'L';
export type Hand = 'R' | 'L';
export type Grip = 'shake' | 'pen' | 'penRPB';
export type Rubber = 'inv' | 'sp' | 'lpSponge' | 'lpOX' | 'anti';
export type Style = 'looper' | 'fhAttacker' | 'blocker' | 'pipsHitter' | 'allround' | 'chopper' | 'pusher';
export type Shot =
  | 'fhLoopBs' | 'bhLoopBs' | 'fhRally' | 'bhRally' | 'fhBlock' | 'bhBlock'
  | 'shortPush' | 'longPush' | 'fhFlick' | 'bhBanana' | 'smash' | 'chop' | 'serve' | 'footwork'
  /** counter-hit / drive: a firm, flat forward stroke with little spin (Hebrew: קונטרה) */
  | 'fhCounter' | 'bhCounter';
export type ServeType =
  | 'shortBack' | 'shortNo' | 'shortSide' | 'revPendulum' | 'halfLong' | 'longFastBH' | 'longFastMID' | 'tomahawk';
export type ReceiveType = 'pushLong' | 'drop' | 'bhBanana' | 'fhFlick';
export type Temper = 'attacksFirst' | 'blocksBack' | 'impatient' | 'steady' | 'nervous' | 'adjuster';
export type Distance = 'close' | 'mid' | 'far';
export type ZoneKey = `${Depth}.${Lane}`;

export const LANES: readonly Lane[] = ['FH', 'MID', 'BH'];
export const DEPTHS: readonly Depth[] = ['S', 'HL', 'L'];
export const RUBBERS: readonly Rubber[] = ['inv', 'sp', 'lpSponge', 'lpOX', 'anti'];
export const STYLES: readonly Style[] = ['looper', 'fhAttacker', 'blocker', 'pipsHitter', 'allround', 'chopper', 'pusher'];
export const SHOTS: readonly Shot[] = [
  'fhLoopBs', 'bhLoopBs', 'fhRally', 'bhRally', 'fhBlock', 'bhBlock',
  'shortPush', 'longPush', 'fhFlick', 'bhBanana', 'smash', 'chop', 'serve', 'footwork', 'fhCounter', 'bhCounter',
];
export const SERVES: readonly ServeType[] = [
  'shortBack', 'shortNo', 'shortSide', 'revPendulum', 'halfLong', 'longFastBH', 'longFastMID', 'tomahawk',
];
export const RECEIVES: readonly ReceiveType[] = ['pushLong', 'drop', 'bhBanana', 'fhFlick'];
export const TEMPERS: readonly Temper[] = ['attacksFirst', 'blocksBack', 'impatient', 'steady', 'nervous', 'adjuster'];

/** Questionnaire answers. `undefined` = unknown ("Don't know"); `[]` = known "none". */
export interface Answers {
  hand?: Hand;
  grip?: Grip;
  fhRubber?: Rubber;
  bhRubber?: Rubber | 'none';
  twiddles?: boolean;
  style?: Style;
  strengths?: Shot[];
  weaknesses?: Shot[];
  /** RELATIVE to that player (FH/elbow/BH), never screen tiles. */
  weakZones?: ZoneKey[];
  serves?: ServeType[];
  /** opponents only: the serve they use most against me */
  favServe?: ServeType;
  shortReceive?: ReceiveType[];
  distance?: Distance;
  mobility?: 1 | 2 | 3;
  height?: 1 | 2 | 3;
  temperament?: Temper[];
  /** me: 0 beginner, 1 intermediate, 2 advanced. opp: -2..2 relative to me. */
  level?: number;
}

export interface Profile {
  id: string;
  kind: Side;
  name: string;
  answers: Answers;
  color?: string;
  notes?: string;
  createdAt: number;
  updatedAt: number;
}

// ---------- Features ----------
export type RubberClass = 'inv' | 'sp' | 'lp' | 'lpOX' | 'anti' | 'none';
export type PlayerFeat =
  | `hand.${Hand}`
  | `grip.${Grip}`
  | `fh.${RubberClass}` | `bh.${RubberClass}`
  | 'pipsAny' | 'lpAny' | 'antiAny' | 'spAny' | 'oddAny' | 'twiddles' | 'combo'
  | `style.${Style}`
  | `strong.${Shot}` | `weak.${Shot}`
  | 'weakBH' | 'weakFH' | 'strongBH' | 'strongFH'
  | `zoneWeak.${Lane}` | `zoneWeak.${Depth}`
  | `serve.${ServeType}` | 'serveShortAny' | 'serveLongAny'
  | `recv.${ReceiveType}` | 'recvAggressive' | 'recvPassive'
  | `dist.${Distance}`
  | 'mob.slow' | 'mob.fast' | 'height.tall' | 'height.short'
  | `temper.${Temper}`
  | 'lvl.beginner' | 'lvl.advanced' | 'lvl.stronger' | 'lvl.weaker' | 'lvl.muchStronger' | 'lvl.muchWeaker';
export type PairFeat = 'oppHand' | 'sameHand' | 'levelGap' | 'meRvsL' | 'meLvsR';
export type FeatureKey = `${Side}.${PlayerFeat}` | `pair.${PairFeat}`;
/** absent = unknown; booleans as 0/1; fuzzy 0.5 allowed; levelGap is a raw number. */
export type FeatureMap = Partial<Record<FeatureKey, number>>;

// ---------- Rule expressions ----------
export type Expr =
  | FeatureKey
  | boolean
  | { all: Expr[] }
  | { any: Expr[] }
  | { not: Expr }
  | { f: FeatureKey; gte?: number; lte?: number }
  | { unknown: FeatureKey };

export interface Term {
  when: Expr;
  w: number;
  /** Plain-language reason shown in "Why?". May contain {opp}/{me}. */
  why: string;
  src?: SourceId[];
}

export interface Gated {
  /** passes iff value >= .5 (unknown fails) */
  requires?: Expr;
  /** blocks iff value >= .5 (unknown passes) */
  excludes?: Expr;
  /** authoring scale: 1..4, 3 = neutral */
  base: number;
  terms: Term[];
}

// ---------- Knowledge base ----------
export type SourceId = string;
export type Kind = 'serve' | 'receive' | 'rally';
export type Spin = 'back' | 'top' | 'side' | 'sideBack' | 'sideTop' | 'none' | 'heavyBack' | 'heavyTop' | 'float';
export type Stroke =
  | 'serve' | 'push' | 'drop' | 'flick' | 'banana' | 'loop' | 'drive' | 'block' | 'counter' | 'chop' | 'smash' | 'lob' | 'return';
export type Speed = 'slow' | 'med' | 'fast';
export type Wing = 'FH' | 'BH';
/** `${side}.${depth}.${lane}` where depth/lane can be `$slot`. */
export type ZoneRef = string;
/** `${side}.${'close'|'mid'|'far'}.${'FH'|'C'|'BH'}` (lane may be a $slot). */
export type FloorRef = string;

export interface Step {
  id: string;
  actor: Side;
  stroke: Stroke | `$${string}`;
  spin: Spin | `$${string}`;
  speed: Speed;
  wing?: Wing | `$${string}`;
  to: ZoneRef;
  move?: FloorRef;
  /** For my steps: the instruction. For opp steps: the branch condition ("They push long to {to}"). */
  text: string;
  cue?: string;
  /** a supporting number or study result; shown under "Why?", never in the instruction itself */
  fact?: string;
  /** opp steps only: likelihood score (authoring scale like Gated.base) */
  p?: { base: number; terms?: Term[] };
  next?: Step[];
}

export interface SlotDef {
  rules: { when: Expr; value: string; why?: string }[];
  default: string;
}

export interface Pattern extends Gated {
  id: string;
  kind: Kind;
  title: string;
  summary: string;
  tags: string[];
  skills: Shot[];
  difficulty: 1 | 2 | 3;
  src: SourceId[];
  zhou?: { seq: string; rate: number };
  slots?: Record<string, SlotDef>;
  root: Step;
  aliases?: string[];
}

export interface StepMatch {
  actor?: Side;
  stroke?: Stroke[];
  spin?: Spin[];
  /** resolved semantic refs; '*' wildcards allowed per segment, e.g. 'opp.*.BH' */
  to?: ZoneRef[];
}

export interface Principle extends Gated {
  id: string;
  kind: 'do' | 'avoid';
  topic: string;
  text: string;
  universal?: boolean;
  highlight?: { target?: ZoneRef[]; avoid?: ZoneRef[] };
  forbid?: StepMatch;
  src: SourceId[];
}

export type Reason = 'cantExecute' | 'oppHandled' | 'oppAdjusted' | 'nerves' | 'forgot' | 'notApplicable';
export type Problem =
  | 'servesAttacked' | 'cantReadServe' | 'pushedIntoLoop' | 'thirdBallMiss' | 'attacksBlocked'
  | 'outRallied' | 'pipsConfuse' | 'theyAttackFirst' | 'jammedElbow' | 'nerves' | 'theyChanged' | 'needIdeas';

export interface Adjustment extends Gated {
  id: string;
  on: { reason?: Reason[]; problem?: Problem[]; tags?: string[] };
  boost: { patterns?: Record<string, number>; tags?: Record<string, number> };
  /** short actionable lines (Hodges format: serve / receive / rally) */
  lines: { kind: Kind | 'mind'; text: string }[];
  suggest?: { field: keyof Answers; add?: string; set?: unknown; text: string };
  src: SourceId[];
}

export interface Drill {
  id: string;
  shots: Shot[];
  title: string;
  steps: string[];
  minutes: number;
  src: SourceId[];
}

export interface Source {
  id: SourceId;
  title: string;
  author: string;
  url: string;
  kind: 'academic' | 'coach' | 'forum' | 'video' | 'app';
  note?: string;
}

export interface KB {
  version: string;
  patterns: Pattern[];
  principles: Principle[];
  adjustments: Adjustment[];
  drills: Drill[];
  sources: Source[];
}

// ---------- Outputs ----------
export interface Tile {
  half: 'top' | 'bottom';
  col: 0 | 1 | 2;
  row: Depth;
  /** 1..9, screen-fixed: 1-3 short row, left->right as seen from my end */
  n: number;
}

export interface FloorZone {
  half: 'top' | 'bottom';
  dist: Distance;
  col: 0 | 1 | 2;
}

export interface Why {
  text: string;
  w: number;
  src: SourceId[];
}

export interface RStep {
  id: string;
  actor: Side;
  stroke: Stroke;
  spin: Spin;
  speed: Speed;
  wing: Wing;
  /** resolved semantic ref, e.g. "opp.S.FH" */
  rel: string;
  tile: Tile;
  zoneName: string;
  move?: { rel: string; zone: FloorZone; name: string };
  text: string;
  cue?: string;
  fact?: string;
  /** opp replies: normalised probability among siblings */
  p?: number;
  next: RStep[];
}

export interface PlanOut {
  patternId: string;
  kind: Kind;
  title: string;
  summary: string;
  root: RStep;
  why: Why[];
  learned: string[];
  assumptions: string[];
  slotValues: Record<string, string>;
  mean: number;
  exec: number;
  eff: number;
  mode: 'best' | 'explore' | 'pinned';
  src: SourceId[];
}

export interface TipOut {
  id: string;
  kind: 'do' | 'avoid';
  topic: string;
  text: string;
  why: Why[];
  highlight: { tile: Tile; kind: 'target' | 'avoid' }[];
  src: SourceId[];
}

export interface MatchPlan {
  matchId: string;
  seed: string;
  reroll: number;
  kbVersion: string;
  meId: string;
  oppId: string;
  plans: PlanOut[];
  tips: TipOut[];
  askNext?: { field: keyof Answers; question: string; feature: FeatureKey };
  assumptions: string[];
}

// ---------- Feedback & store ----------
export type Outcome = 'worked' | 'mixed' | 'failed';
export interface FeedbackItem {
  patternId: string;
  slotValues: Record<string, string>;
  used: 0 | 0.5 | 1;
  outcome?: Outcome;
  reason?: Reason;
}
export interface Feedback {
  id: string;
  matchId: string;
  oppId: string;
  at: number;
  result?: { won: boolean; games?: [number, number] };
  items: FeedbackItem[];
  note?: string;
}

export interface MatchRecord {
  id: string;
  oppId: string;
  at: number;
  plan: MatchPlan;
  /** in-match timeouts; `before` = plans on screen when it was called (the debrief rates those too) */
  timeouts?: { at: number; problems: Problem[]; before?: { patternId: string; slotValues: Record<string, string> }[] }[];
  /** pattern ids already shown in this match ("Another idea" nudges away from them) */
  shown?: string[];
  /** every plan shown in this match, in order (the debrief rates all of them) */
  seen?: { patternId: string; slotValues: Record<string, string> }[];
}

export interface Counts {
  w: number;
  l: number;
}

export interface LearningState {
  /** execution channel, per pattern (user level, decayed) */
  exec: Record<string, Counts>;
  /** effectiveness per `${oppId}|${patternId}` */
  effOpp: Record<string, Counts>;
  /** effectiveness per bucket|pattern, split by opponent so the current opponent can be excluded */
  effBucket: Record<string, Record<string, Counts>>;
  shotFails: Partial<Record<Shot, number>>;
  adjusters: Record<string, number>;
  /** totals for "worked x/y" explanations per `${oppId}|${patternId}` */
  tally: Record<string, { worked: number; total: number; cant: number }>;
}
