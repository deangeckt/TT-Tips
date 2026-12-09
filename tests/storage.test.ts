import { describe, expect, it } from 'vitest';
import {
  STORAGE_KEY, addFeedback, addMatch, deleteProfile, emptyDb, exportJson, headToHead, importJson, ImportError,
  load, memoryKV, migrate, needsBackup, nextId, save, upsertProfile,
} from '../src/store/storage.ts';
import { recommend } from '../src/engine/recommend.ts';
import { buildLearning } from '../src/engine/learning.ts';
import { KNOWLEDGE } from '../src/knowledge/index.ts';
import { persona } from './helpers.ts';

const norm = <T>(x: T): T => JSON.parse(JSON.stringify(x));

function sampleDb() {
  const me = persona('me');
  const opp = persona('lp-blocker');
  let db = upsertProfile(upsertProfile(emptyDb(), me), opp);
  const plan = recommend({ me, opp, kb: KNOWLEDGE, matchId: 'm1' });
  db = addMatch(db, { id: 'm1', oppId: opp.id, at: 10, plan });
  db = addFeedback(db, {
    id: 'f1', matchId: 'm1', oppId: opp.id, at: 11, result: { won: true },
    items: [{ patternId: plan.plans[0].patternId, slotValues: plan.plans[0].slotValues, used: 1, outcome: 'worked' }],
  });
  return { db, me, opp };
}

describe('storage', () => {
  it('round-trips through the key-value store', () => {
    const kv = memoryKV();
    const { db } = sampleDb();
    save(kv, db);
    expect(load(kv)).toEqual(norm(db));
  });

  it('round-trips through export / import, and the learning state rebuilds identically', () => {
    const { db } = sampleDb();
    const back = importJson(exportJson(db));
    expect(back).toEqual(norm(db));
    expect(buildLearning(back.feedback, back.profiles, KNOWLEDGE.patterns))
      .toEqual(buildLearning(db.feedback, db.profiles, KNOWLEDGE.patterns));
  });

  it('migrates a version-0 blob', () => {
    const { db } = sampleDb();
    const v0 = { profiles: db.profiles, matches: db.matches, feedback: db.feedback };
    const m = migrate(v0);
    expect(m.version).toBe(1);
    expect(m.settings.theme).toBe('retro');
    expect(m.seq).toBeGreaterThanOrEqual(4);
  });

  it('rejects garbage and future versions with a readable error', () => {
    expect(() => importJson('not json')).toThrow(ImportError);
    expect(() => importJson('{"version": 99, "profiles": [], "matches": [], "feedback": []}')).toThrow(/newer/);
    expect(() => importJson('{"version": 1, "profiles": "x"}')).toThrow(ImportError);
  });

  it('keeps a corrupt blob aside instead of crashing', () => {
    const kv = memoryKV();
    kv.setItem(STORAGE_KEY, '{oops');
    expect(load(kv).profiles).toEqual([]);
    expect(kv.getItem(`${STORAGE_KEY}:corrupt`)).toBe('{oops');
  });

  it('deleting an opponent removes their matches and feedback', () => {
    const { db, opp } = sampleDb();
    const d = deleteProfile(db, opp.id);
    expect(d.matches).toEqual([]);
    expect(d.feedback).toEqual([]);
  });

  it('feedback for a match replaces the previous one (no double counting)', () => {
    const { db } = sampleDb();
    const again = addFeedback(db, { ...db.feedback[0], id: 'f2' });
    expect(again.feedback).toHaveLength(1);
  });

  it('head-to-head, ids and backup reminder', () => {
    const { db, opp } = sampleDb();
    expect(headToHead(db, opp.id)).toMatchObject({ played: 1, won: 1, lost: 0 });
    const [a, d1] = nextId(db, 'p', 5);
    const [b] = nextId(d1, 'p', 5);
    expect(a).not.toBe(b);
    expect(needsBackup(emptyDb(), 0)).toBe(false);
    expect(needsBackup(db, 1)).toBe(true);
    expect(needsBackup({ ...db, lastBackupAt: 1 }, 2)).toBe(false);
  });
});
