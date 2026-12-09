import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { Profile } from '../src/engine/types.ts';

const DIR = resolve(__dirname, '../examples/profiles');

export function persona(name: string): Profile {
  const j = JSON.parse(readFileSync(resolve(DIR, `${name}.json`), 'utf8'));
  return { createdAt: 0, updatedAt: 0, ...j };
}

export const OPP_PERSONAS = readdirSync(DIR).filter((f) => f.endsWith('.json') && f !== 'me.json').map((f) => f.replace(/\.json$/, '')).sort();
