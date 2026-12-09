// Mock data for `npm run mock`: you plus the example opponents from examples/profiles
// (the same personas the CLI and the golden tests use). Never loaded by `npm run dev`, `npm run new` or the build.
import type { Profile } from '../engine/types.ts';
import { emptyDb, upsertProfile, type Db } from '../store/storage.ts';
import { OPP_COLORS } from '../ui/colors.ts';

const files = import.meta.glob('../../examples/profiles/*.json', { eager: true, import: 'default' }) as Record<string, Omit<Profile, 'createdAt' | 'updatedAt'>>;

export function mockDb(now: number): Db {
  let db = emptyDb();
  let i = 0;
  for (const [, raw] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
    const color = raw.kind === 'opp' ? OPP_COLORS[i++ % OPP_COLORS.length] : undefined;
    db = upsertProfile(db, { ...raw, color, createdAt: now, updatedAt: now });
  }
  return db;
}
