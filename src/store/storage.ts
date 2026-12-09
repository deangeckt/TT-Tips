import type { Lang } from '../engine/i18n.ts';
import type { Feedback, MatchRecord, Profile } from '../engine/types.ts';

/**
 * Local-only persistence. Only raw events are stored (profiles, matches with a plan snapshot,
 * feedback). Everything derived (learning state, head-to-head) is rebuilt from them on load.
 * Stored enum values are never renamed; schema changes go through MIGRATIONS.
 */

export type ThemeId = 'retro' | 'arena' | 'board';

export interface Settings {
  theme: ThemeId;
  tileNumbers: boolean;
  reducedMotion: 'system' | 'on' | 'off';
  quickWizard: boolean;
  /** UI + advice language; unset = follow the device */
  lang?: Lang;
}

export interface Db {
  version: number;
  profiles: Profile[];
  matches: MatchRecord[];
  feedback: Feedback[];
  settings: Settings;
  lastBackupAt?: number;
  /** monotonically increasing counter, used to build unique ids without randomness in the engine */
  seq: number;
}

export const STORAGE_KEY = 'tttips:v1';
export const DB_VERSION = 1;
export const BACKUP_EVERY_MS = 14 * 24 * 3600 * 1000;

export const DEFAULT_SETTINGS: Settings = { theme: 'retro', tileNumbers: true, reducedMotion: 'system', quickWizard: true };

export function emptyDb(): Db {
  return { version: DB_VERSION, profiles: [], matches: [], feedback: [], settings: { ...DEFAULT_SETTINGS }, seq: 0 };
}

/** version n -> n+1. Add entries here; never edit old ones. */
const MIGRATIONS: Record<number, (d: Record<string, unknown>) => Record<string, unknown>> = {
  // 0 = pre-release shape without settings/seq
  0: (d) => ({
    ...d,
    settings: { ...DEFAULT_SETTINGS, ...(d.settings as object | undefined) },
    seq: [d.profiles, d.matches, d.feedback].reduce<number>((n, x) => n + (Array.isArray(x) ? x.length : 0), 0),
    version: 1,
  }),
};

export class ImportError extends Error {}

export function migrate(raw: unknown): Db {
  if (!raw || typeof raw !== 'object') throw new ImportError('Not a TTtips backup.');
  let d = raw as Record<string, unknown>;
  let v = typeof d.version === 'number' ? d.version : 0;
  if (v > DB_VERSION) throw new ImportError(`This backup is from a newer app version (${v}). Update the app first.`);
  while (v < DB_VERSION) {
    const m = MIGRATIONS[v];
    if (!m) throw new ImportError(`No migration from version ${v}.`);
    d = m(d);
    v = d.version as number;
  }
  for (const k of ['profiles', 'matches', 'feedback'] as const) {
    if (!Array.isArray(d[k])) throw new ImportError(`Backup is missing "${k}".`);
  }
  const db = d as unknown as Db;
  for (const p of db.profiles) {
    if (typeof p.id !== 'string' || (p.kind !== 'me' && p.kind !== 'opp') || typeof p.answers !== 'object') {
      throw new ImportError('Backup has a malformed profile.');
    }
  }
  db.settings = { ...DEFAULT_SETTINGS, ...db.settings };
  if (typeof db.seq !== 'number') db.seq = 0;
  return db;
}

export interface KV {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function memoryKV(): KV {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

export function load(kv: KV, key = STORAGE_KEY): Db {
  const s = kv.getItem(key);
  if (!s) return emptyDb();
  try {
    return migrate(JSON.parse(s));
  } catch {
    // keep the unreadable blob so nothing is lost, and start fresh
    kv.setItem(`${key}:corrupt`, s);
    return emptyDb();
  }
}

export function save(kv: KV, db: Db, key = STORAGE_KEY): void {
  kv.setItem(key, JSON.stringify(db));
}

export function exportJson(db: Db): string {
  return JSON.stringify({ app: 'tttips', ...db }, null, 2);
}

export function importJson(text: string): Db {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new ImportError('That file is not valid JSON.');
  }
  const { app: _app, ...rest } = raw as Record<string, unknown>;
  return migrate(rest);
}

export function needsBackup(db: Db, now: number): boolean {
  // debriefs are what is worth protecting (plans can always be regenerated)
  if (db.feedback.length === 0) return false;
  return !db.lastBackupAt || now - db.lastBackupAt > BACKUP_EVERY_MS;
}

/** Ask the browser not to evict our data (Safari may otherwise drop it after 7 days unused). */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
      if (await navigator.storage.persisted()) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* not supported */
  }
  return false;
}

// ---------- pure updates (the UI store applies these and saves) ----------

export function nextId(db: Db, prefix: string, now: number): [string, Db] {
  const seq = db.seq + 1;
  return [`${prefix}-${now.toString(36)}-${seq.toString(36)}`, { ...db, seq }];
}

export function upsertProfile(db: Db, p: Profile): Db {
  const i = db.profiles.findIndex((x) => x.id === p.id);
  const profiles = i < 0 ? [...db.profiles, p] : db.profiles.map((x, j) => (j === i ? p : x));
  return { ...db, profiles };
}

export function deleteProfile(db: Db, id: string): Db {
  return {
    ...db,
    profiles: db.profiles.filter((p) => p.id !== id),
    matches: db.matches.filter((m) => m.oppId !== id),
    feedback: db.feedback.filter((f) => f.oppId !== id),
  };
}

export function addMatch(db: Db, m: MatchRecord): Db {
  const rest = db.matches.filter((x) => x.id !== m.id);
  return { ...db, matches: [...rest, m] };
}

export function addFeedback(db: Db, f: Feedback): Db {
  const rest = db.feedback.filter((x) => x.matchId !== f.matchId);
  return { ...db, feedback: [...rest, f] };
}

export interface HeadToHead {
  played: number;
  won: number;
  lost: number;
  lastAt?: number;
}

export function headToHead(db: Db, oppId: string): HeadToHead {
  const fs = db.feedback.filter((f) => f.oppId === oppId && f.result);
  const won = fs.filter((f) => f.result!.won).length;
  const lastAt = db.matches.filter((m) => m.oppId === oppId).reduce<number | undefined>((a, m) => Math.max(a ?? 0, m.at), undefined);
  return { played: fs.length, won, lost: fs.length - won, lastAt };
}
