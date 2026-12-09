import { useEffect, useMemo, useState } from 'preact/hooks';
import { buildLearning } from '../engine/learning.ts';
import type { LearningState, Profile } from '../engine/types.ts';
import { KNOWLEDGE } from '../knowledge/index.ts';
import { mockDb } from '../mock/mock.ts';
import { emptyDb, load, nextId, save, STORAGE_KEY, type Db, type KV } from '../store/storage.ts';

/** Tiny global store: one Db value, saved to localStorage on every change. */

const kv: KV = (() => {
  try {
    const k = '__tttips_probe';
    localStorage.setItem(k, '1');
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    // private mode / disabled storage: keep working in memory
    const m = new Map<string, string>();
    return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
  }
})();

/**
 * `npm run new` and `npm run mock` are test sandboxes: each keeps its own storage, apart from your real data,
 * and starts over every time the server starts (reloading the page keeps your progress).
 */
export const SANDBOX: 'new' | 'mock' | undefined =
  import.meta.env.MODE === 'new' || import.meta.env.MODE === 'mock' ? import.meta.env.MODE : undefined;
const KEY = SANDBOX ? `${STORAGE_KEY}:${SANDBOX}` : STORAGE_KEY;

function start(): Db {
  if (!SANDBOX) return load(kv);
  const session = typeof __TT_SESSION__ === 'string' ? __TT_SESSION__ : '';
  if (kv.getItem(`${KEY}:session`) === session) return load(kv, KEY);
  const fresh = SANDBOX === 'mock' ? mockDb(Date.now()) : emptyDb();
  kv.setItem(`${KEY}:session`, session);
  save(kv, fresh, KEY);
  return fresh;
}

let db: Db = start();
const listeners = new Set<() => void>();

export const getDb = (): Db => db;

export function update(f: (d: Db) => Db): void {
  db = f(db);
  save(kv, db, KEY);
  for (const l of listeners) l();
}

export function newId(prefix: string): string {
  let id = '';
  update((d) => {
    const [x, d2] = nextId(d, prefix, Date.now());
    id = x;
    return d2;
  });
  return id;
}

export function useDb(): Db {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((x) => x + 1);
    listeners.add(l);
    return () => void listeners.delete(l);
  }, []);
  return db;
}

export function useLearning(d: Db): LearningState {
  return useMemo(() => buildLearning(d.feedback, d.profiles, KNOWLEDGE.patterns), [d.feedback, d.profiles]);
}

export const myProfile = (d: Db): Profile | undefined => d.profiles.find((p) => p.kind === 'me');
export const profileById = (d: Db, id: string): Profile | undefined => d.profiles.find((p) => p.id === id);
