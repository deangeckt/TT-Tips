import type { KB } from '../engine/types.ts';
import { ADJUSTMENTS } from './adjustments.ts';
import { DRILLS } from './drills.ts';
import { RALLY_PATTERNS } from './patterns/rally.ts';
import { RECEIVE_PATTERNS } from './patterns/receive.ts';
import { SERVE_PATTERNS } from './patterns/serve.ts';
import { PRINCIPLES } from './principles.ts';
import { SOURCES } from './sources.ts';

export const KB_VERSION = '1.0.0';

export const KNOWLEDGE: KB = {
  version: KB_VERSION,
  patterns: [...SERVE_PATTERNS, ...RECEIVE_PATTERNS, ...RALLY_PATTERNS],
  principles: PRINCIPLES,
  adjustments: ADJUSTMENTS,
  drills: DRILLS,
  sources: SOURCES,
};

export { PROBLEMS } from './adjustments.ts';
