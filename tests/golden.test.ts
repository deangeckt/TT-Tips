import { describe, expect, it } from 'vitest';
import { recommend } from '../src/engine/recommend.ts';
import { describeMatch } from '../src/engine/describe.ts';
import { KNOWLEDGE } from '../src/knowledge/index.ts';
import { OPP_PERSONAS, persona } from './helpers.ts';

// Golden text: any change to the KB or engine that changes advice shows up as a snapshot diff to review.
describe('golden plans', () => {
  const me = persona('me');
  for (const name of OPP_PERSONAS) {
    it(name, () => {
      const opp = persona(name);
      const mp = recommend({ me, opp, kb: KNOWLEDGE, matchId: 'golden' });
      const txt = describeMatch(mp, { why: true, court: true, meHand: me.answers.hand ?? 'R', oppHand: opp.answers.hand ?? 'R' });
      expect(txt).not.toMatch(/undefined|NaN|\{|\$/);
      expect(txt).toMatchSnapshot();
    });
  }
});
