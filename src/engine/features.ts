import type {
  Answers, FeatureKey, FeatureMap, PlayerFeat, Profile, RubberClass, Side, Shot,
} from './types.ts';
import { DEPTHS, LANES, RECEIVES, SERVES, SHOTS, STYLES, TEMPERS } from './types.ts';

const RUBBER_CLASSES: RubberClass[] = ['inv', 'sp', 'lp', 'lpOX', 'anti', 'none'];

/** Every player-level feature suffix, for validation and tooling. */
export const PLAYER_FEATS: PlayerFeat[] = [
  'hand.R', 'hand.L', 'grip.shake', 'grip.pen', 'grip.penRPB',
  ...RUBBER_CLASSES.map((r) => `fh.${r}` as PlayerFeat),
  ...RUBBER_CLASSES.map((r) => `bh.${r}` as PlayerFeat),
  'pipsAny', 'lpAny', 'antiAny', 'spAny', 'oddAny', 'twiddles', 'combo',
  ...STYLES.map((s) => `style.${s}` as PlayerFeat),
  ...SHOTS.map((s) => `strong.${s}` as PlayerFeat),
  ...SHOTS.map((s) => `weak.${s}` as PlayerFeat),
  'weakBH', 'weakFH', 'strongBH', 'strongFH',
  ...LANES.map((l) => `zoneWeak.${l}` as PlayerFeat),
  ...DEPTHS.map((d) => `zoneWeak.${d}` as PlayerFeat),
  ...SERVES.map((s) => `serve.${s}` as PlayerFeat),
  'serveShortAny', 'serveLongAny',
  ...RECEIVES.map((r) => `recv.${r}` as PlayerFeat),
  'recvAggressive', 'recvPassive',
  'dist.close', 'dist.mid', 'dist.far',
  'mob.slow', 'mob.fast', 'height.tall', 'height.short',
  ...TEMPERS.map((t) => `temper.${t}` as PlayerFeat),
  'lvl.beginner', 'lvl.advanced', 'lvl.stronger', 'lvl.weaker', 'lvl.muchStronger', 'lvl.muchWeaker',
];

export const ALL_FEATURE_KEYS: FeatureKey[] = [
  ...PLAYER_FEATS.map((f) => `me.${f}` as FeatureKey),
  ...PLAYER_FEATS.map((f) => `opp.${f}` as FeatureKey),
  'pair.oppHand', 'pair.sameHand', 'pair.levelGap', 'pair.meRvsL', 'pair.meLvsR',
];
const KEYSET = new Set<string>(ALL_FEATURE_KEYS);
export const isFeatureKey = (k: string): k is FeatureKey => KEYSET.has(k);

/** Which question a feature comes from (for askNext prompts). */
export function featureQuestion(key: FeatureKey): keyof Answers | undefined {
  const f = key.split('.').slice(1).join('.');
  if (key.startsWith('pair.')) return key === 'pair.levelGap' ? 'level' : 'hand';
  const head = f.split('.')[0];
  const map: Record<string, keyof Answers> = {
    hand: 'hand', grip: 'grip', fh: 'fhRubber', bh: 'bhRubber', pipsAny: 'bhRubber', lpAny: 'bhRubber',
    antiAny: 'bhRubber', spAny: 'bhRubber', oddAny: 'bhRubber', twiddles: 'twiddles', combo: 'bhRubber',
    style: 'style', strong: 'strengths', weak: 'weaknesses', weakBH: 'weaknesses', weakFH: 'weaknesses',
    strongBH: 'strengths', strongFH: 'strengths', zoneWeak: 'weakZones', serve: 'serves',
    serveShortAny: 'serves', serveLongAny: 'serves', recv: 'shortReceive', recvAggressive: 'shortReceive',
    recvPassive: 'shortReceive', dist: 'distance', mob: 'mobility', height: 'height', temper: 'temperament',
    lvl: 'level',
  };
  return map[head];
}

const BH_SHOTS: Shot[] = ['bhLoopBs', 'bhRally', 'bhCounter', 'bhBlock', 'bhBanana'];
const FH_SHOTS: Shot[] = ['fhLoopBs', 'fhRally', 'fhCounter', 'fhBlock', 'fhFlick'];

function rubberClass(r: Answers['fhRubber'] | 'none'): RubberClass {
  if (r === 'lpSponge') return 'lp';
  if (r === 'lpOX') return 'lpOX';
  return r as RubberClass;
}

/** Features for one player, prefixed by side. */
export function playerFeatures(side: Side, a: Answers): FeatureMap {
  const fm: Record<string, number> = {};
  const set = (k: PlayerFeat, v: number) => { fm[`${side}.${k}`] = v; };

  if (a.hand) { set('hand.R', a.hand === 'R' ? 1 : 0); set('hand.L', a.hand === 'L' ? 1 : 0); }
  if (a.grip) for (const g of ['shake', 'pen', 'penRPB'] as const) set(`grip.${g}`, a.grip === g ? 1 : 0);

  // Rubbers. Long pips OX also counts as long pips (lp) with the extra lpOX flag.
  const fhC = a.fhRubber ? rubberClass(a.fhRubber) : undefined;
  let bhC: RubberClass | undefined = a.bhRubber ? rubberClass(a.bhRubber) : undefined;
  const oneSidedPen = a.bhRubber === 'none' || (a.grip === 'pen' && a.bhRubber === undefined && a.fhRubber !== undefined);
  const surf = (c: RubberClass | undefined, wing: 'fh' | 'bh') => {
    if (c === undefined) return;
    for (const r of RUBBER_CLASSES) fm[`${side}.${wing}.${r}`] = 0;
    fm[`${side}.${wing}.${c}`] = 1;
    if (c === 'lpOX') fm[`${side}.${wing}.lp`] = 1;
  };
  surf(fhC, 'fh');
  if (oneSidedPen && fhC) {
    // traditional penhold: BH is played with the same face as the FH
    surf(fhC, 'bh');
    fm[`${side}.bh.none`] = 1;
    bhC = fhC;
  } else {
    surf(bhC, 'bh');
  }
  const twiddles = a.twiddles === true && fhC !== undefined && bhC !== undefined && fhC !== bhC;
  if (a.twiddles !== undefined || (fhC && bhC)) set('twiddles', twiddles ? 1 : 0);
  if (twiddles) {
    // A twiddler can present either surface on either wing: fuzzy 0.5 for both classes.
    for (const wing of ['fh', 'bh'] as const) {
      for (const r of RUBBER_CLASSES) if (r !== 'none') fm[`${side}.${wing}.${r}`] = 0;
      for (const c of [fhC!, bhC!]) {
        fm[`${side}.${wing}.${c}`] = 0.5;
        if (c === 'lpOX') fm[`${side}.${wing}.lp`] = 0.5;
      }
    }
  }
  if (fhC !== undefined && bhC !== undefined) {
    const classes = [fhC, bhC];
    const has = (...cs: RubberClass[]) => (classes.some((c) => cs.includes(c)) ? 1 : 0);
    set('pipsAny', has('sp', 'lp', 'lpOX', 'anti'));
    set('lpAny', has('lp', 'lpOX'));
    set('antiAny', has('anti'));
    set('spAny', has('sp'));
    set('oddAny', has('lp', 'lpOX', 'anti'));
    set('combo', fhC !== bhC && !oneSidedPen ? 1 : 0);
  } else if (fhC !== undefined || bhC !== undefined) {
    // Partial knowledge: only positive evidence is known.
    const c = (fhC ?? bhC)!;
    if (['sp', 'lp', 'lpOX', 'anti'].includes(c)) set('pipsAny', 1);
    if (['lp', 'lpOX'].includes(c)) { set('lpAny', 1); set('oddAny', 1); }
    if (c === 'anti') { set('antiAny', 1); set('oddAny', 1); }
    if (c === 'sp') set('spAny', 1);
  }

  if (a.style) for (const s of STYLES) set(`style.${s}`, a.style === s ? 1 : 0);

  if (a.strengths) {
    for (const s of SHOTS) set(`strong.${s}`, a.strengths.includes(s) ? 1 : 0);
    set('strongBH', a.strengths.some((s) => BH_SHOTS.includes(s)) ? 1 : 0);
    set('strongFH', a.strengths.some((s) => FH_SHOTS.includes(s)) ? 1 : 0);
  }
  if (a.weaknesses) {
    for (const s of SHOTS) set(`weak.${s}`, a.weaknesses.includes(s) ? 1 : 0);
    set('weakBH', a.weaknesses.some((s) => BH_SHOTS.includes(s)) ? 1 : 0);
    set('weakFH', a.weaknesses.some((s) => FH_SHOTS.includes(s)) ? 1 : 0);
  }
  if (a.weakZones) {
    for (const l of LANES) set(`zoneWeak.${l}`, a.weakZones.some((z) => z.endsWith(`.${l}`)) ? 1 : 0);
    for (const d of DEPTHS) set(`zoneWeak.${d}`, a.weakZones.some((z) => z.startsWith(`${d}.`)) ? 1 : 0);
  }
  const serves = a.serves || a.favServe ? [...new Set([...(a.serves ?? []), ...(a.favServe ? [a.favServe] : [])])] : undefined;
  if (serves) {
    // a favourite serve alone says which serve they use, not which ones they don't
    const known = a.serves !== undefined;
    for (const s of SERVES) if (known || serves.includes(s)) set(`serve.${s}`, serves.includes(s) ? 1 : 0);
    const short = serves.some((s) => ['shortBack', 'shortNo', 'shortSide', 'revPendulum', 'tomahawk'].includes(s));
    const long = serves.some((s) => ['longFastBH', 'longFastMID'].includes(s));
    if (known || short) set('serveShortAny', short ? 1 : 0);
    if (known || long) set('serveLongAny', long ? 1 : 0);
  }
  if (a.shortReceive) {
    for (const r of RECEIVES) set(`recv.${r}`, a.shortReceive.includes(r) ? 1 : 0);
    const aggressive = a.shortReceive.some((r) => r === 'bhBanana' || r === 'fhFlick');
    set('recvAggressive', aggressive ? 1 : 0);
    set('recvPassive', !aggressive && a.shortReceive.length > 0 ? 1 : 0);
  }
  if (a.distance) for (const d of ['close', 'mid', 'far'] as const) set(`dist.${d}`, a.distance === d ? 1 : 0);
  if (a.mobility) { set('mob.slow', a.mobility === 1 ? 1 : 0); set('mob.fast', a.mobility === 3 ? 1 : 0); }
  if (a.height) { set('height.short', a.height === 1 ? 1 : 0); set('height.tall', a.height === 3 ? 1 : 0); }
  if (a.temperament) for (const t of TEMPERS) set(`temper.${t}`, a.temperament.includes(t) ? 1 : 0);

  if (a.level !== undefined) {
    if (side === 'me') {
      set('lvl.beginner', a.level <= 0 ? 1 : 0);
      set('lvl.advanced', a.level >= 2 ? 1 : 0);
    } else {
      set('lvl.stronger', a.level >= 1 ? 1 : 0);
      set('lvl.muchStronger', a.level >= 2 ? 1 : 0);
      set('lvl.weaker', a.level <= -1 ? 1 : 0);
      set('lvl.muchWeaker', a.level <= -2 ? 1 : 0);
    }
  }
  return fm as FeatureMap;
}

export function buildFeatures(me: Profile | Answers, opp: Profile | Answers): FeatureMap {
  const ma = 'answers' in me ? me.answers : me;
  const oa = 'answers' in opp ? opp.answers : opp;
  const fm: FeatureMap = { ...playerFeatures('me', ma), ...playerFeatures('opp', oa) };
  if (ma.hand && oa.hand) {
    fm['pair.oppHand'] = ma.hand !== oa.hand ? 1 : 0;
    fm['pair.sameHand'] = ma.hand === oa.hand ? 1 : 0;
    fm['pair.meRvsL'] = ma.hand === 'R' && oa.hand === 'L' ? 1 : 0;
    fm['pair.meLvsR'] = ma.hand === 'L' && oa.hand === 'R' ? 1 : 0;
  }
  if (oa.level !== undefined) fm['pair.levelGap'] = oa.level;
  return fm;
}
