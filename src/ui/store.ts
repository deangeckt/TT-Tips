import { useEffect, useMemo, useState } from 'preact/hooks';
import { buildLearning } from '../engine/learning.ts';
import type { LearningState, Profile } from '../engine/types.ts';
import { KNOWLEDGE } from '../knowledge/index.ts';
import { load, nextId, save, type Db, type KV } from '../store/storage.ts';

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

let db: Db = load(kv);
const listeners = new Set<() => void>();

export const getDb = (): Db => db;

export function update(f: (d: Db) => Db): void {
  db = f(db);
  save(kv, db);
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
