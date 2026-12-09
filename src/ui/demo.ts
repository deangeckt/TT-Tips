import type { Profile } from '../engine/types.ts';
import { upsertProfile } from '../store/storage.ts';
import { getDb, update } from './store.ts';

// Example personas shipped with the repo (also used by the CLI and the golden tests).
const files = import.meta.glob('../../examples/profiles/*.json', { eager: true, import: 'default' }) as Record<string, Omit<Profile, 'createdAt' | 'updatedAt'>>;

export const OPP_COLORS = ['#e4572e', '#29a3a3', '#f3a712', '#7b5ea7', '#4f9d69', '#d1495b', '#3d7dd8', '#b5651d', '#8a9a5b', '#c2549b', '#00a6a6', '#6c757d'];

export function loadDemo(): number {
  const now = Date.now();
  const have = new Set(getDb().profiles.map((p) => p.id));
  let n = 0;
  let i = getDb().profiles.filter((p) => p.kind === 'opp').length;
  update((d) => {
    let db = d;
    for (const [path, raw] of Object.entries(files).sort()) {
      if (raw.kind === 'me' && db.profiles.some((p) => p.kind === 'me')) continue;
      if (have.has(raw.id)) continue;
      const p: Profile = { ...raw, createdAt: now, updatedAt: now, notes: 'Example opponent', color: raw.kind === 'opp' ? OPP_COLORS[i++ % OPP_COLORS.length] : undefined };
      if (raw.kind === 'me') p.notes = undefined;
      db = upsertProfile(db, p);
      n++;
      void path;
    }
    return db;
  });
  return n;
}
