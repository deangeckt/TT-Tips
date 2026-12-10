// Mock data for `npm run mock`: you plus the example opponents from examples/profiles
// (the same personas the CLI and the golden tests use), and some past matches, so the history and
// training-plan screens have something to show. Pips Pete has a season's worth (5 matches).
// Each match's plans come from the previous debrief, the way the app builds them.
// Never loaded by `npm run dev`, `npm run new` or the build.
import { debriefNext } from '../engine/adjust.ts';
import { buildLearning } from '../engine/learning.ts';
import { recommend } from '../engine/recommend.ts';
import type { Feedback, Outcome, Profile, Reason } from '../engine/types.ts';
import { KNOWLEDGE } from '../knowledge/index.ts';
import { addFeedback, addMatch, emptyDb, upsertProfile, type Db } from '../store/storage.ts';
import { OPP_COLORS } from '../ui/colors.ts';

const files = import.meta.glob('../../examples/profiles/*.json', { eager: true, import: 'default' }) as Record<string, Omit<Profile, 'createdAt' | 'updatedAt'>>;

const DAY = 24 * 3600 * 1000;
/** one rating per plan, in the order shown; null = not used */
type Rate = [Outcome, Reason?] | null;
const PAST: { oppId: string; daysAgo: number; won: boolean; rates: Rate[]; note?: string }[] = [
  { oppId: 'lp-blocker', daysAgo: 40, won: false, rates: [['failed', 'cantExecute'], ['failed', 'oppHandled'], ['mixed', 'oppHandled']], note: 'Long pips on the BH. Serves short backspin to my elbow most of the time.' },
  { oppId: 'lp-blocker', daysAgo: 30, won: false, rates: [['mixed', 'nerves'], ['worked'], null, ['failed', 'oppHandled']] },
  { oppId: 'lp-blocker', daysAgo: 19, won: true, rates: [['worked'], ['worked'], ['failed', 'cantExecute'], null], note: 'Deep no-spin to the pips worked. He gets impatient after 3-4 balls.' },
  { oppId: 'lp-blocker', daysAgo: 9, won: true, rates: [['worked'], ['mixed', 'oppAdjusted'], ['worked'], null, ['failed', 'oppHandled']] },
  { oppId: 'lp-blocker', daysAgo: 3, won: false, rates: [['failed', 'oppAdjusted'], ['worked'], ['mixed', 'oppHandled'], ['failed', 'cantExecute']], note: 'He changed: now blocks my long serves to the FH. Next time start short.' },
  { oppId: 'chopper', daysAgo: 2, won: false, rates: [['failed', 'oppHandled'], ['worked'], ['failed', 'cantExecute']], note: 'Very patient. Loses points when pulled in short.' },
];

export function mockDb(now: number): Db {
  let db = emptyDb();
  let i = 0;
  for (const [, raw] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const color = raw.kind === 'opp' ? OPP_COLORS[i++ % OPP_COLORS.length] : undefined;
    db = upsertProfile(db, { ...raw, color, createdAt: now, updatedAt: now });
  }
  const me = db.profiles.find((p) => p.kind === 'me');
  for (const [k, m] of [...PAST.entries()].sort(([, a], [, b]) => b.daysAgo - a.daysAgo)) {
    const opp = db.profiles.find((p) => p.id === m.oppId);
    if (!me || !opp) continue;
    const at = now - m.daysAgo * DAY;
    const matchId = `m-mock-${k}`;
    const learning = buildLearning(db.feedback, db.profiles, KNOWLEDGE.patterns);
    const base = { me, opp, kb: KNOWLEDGE, learning, matchId };
    const prev = db.feedback.filter((f) => f.oppId === opp.id).sort((a, b) => b.at - a.at)[0];
    const plan = prev ? debriefNext(prev, base).next : recommend(base);
    db = addMatch(db, { id: matchId, oppId: opp.id, at, plan, seen: plan.plans.map((p) => ({ patternId: p.patternId, slotValues: p.slotValues })) });
    const fb: Feedback = {
      id: `f-mock-${k}`, matchId, oppId: opp.id, at: at + 3600 * 1000, result: { won: m.won }, note: m.note,
      items: plan.plans.map((p, j) => {
        const r = m.rates[j];
        return { patternId: p.patternId, slotValues: p.slotValues, used: r ? 1 : 0, outcome: r?.[0], reason: r?.[1] };
      }),
    };
    db = addFeedback(db, fb);
  }
  return db;
}
