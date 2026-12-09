import { afterAll, describe, expect, it } from 'vitest';
import { describeMatch } from '../src/engine/describe.ts';
import { setLang } from '../src/engine/i18n.ts';
import { collectStrings, placeholders } from '../src/engine/i18nStrings.ts';
import { recommend } from '../src/engine/recommend.ts';
import { timeoutCard } from '../src/engine/adjust.ts';
import HE from '../src/i18n/he.json';
import { KNOWLEDGE, PROBLEMS } from '../src/knowledge/index.ts';
import { OPP_PERSONAS, persona } from './helpers.ts';

const he = HE as Record<string, string>;

describe('Hebrew translation', () => {
  afterAll(() => setLang('en'));

  it('covers every knowledge-base and questionnaire string, keeping placeholders', () => {
    const missing: string[] = [];
    const broken: string[] = [];
    for (const s of collectStrings(KNOWLEDGE)) {
      const h = he[s.en];
      if (!h) { missing.push(`${s.where}: ${s.en}`); continue; }
      if (placeholders(h).join() !== placeholders(s.en).join()) broken.push(`${s.where}: ${h}`);
    }
    expect(missing, 'run: npm run tt -- i18n').toEqual([]);
    expect(broken).toEqual([]);
  });

  it('renders full Hebrew plans with no leftover template tokens or English zone names', () => {
    setLang('he', he);
    const me = persona('me');
    for (const name of OPP_PERSONAS) {
      const mp = recommend({ me, opp: persona(name), kb: KNOWLEDGE, matchId: 'he' });
      const txt = describeMatch(mp, { why: true });
      expect(txt, name).not.toMatch(/undefined|NaN|\{|\}|\$/);
      expect(txt, name).not.toMatch(/\b(your|their) (short|long|half-long)\b/);
      expect(mp.plans[0].title, name).toMatch(/[֐-׿]/);
      const tc = timeoutCard([PROBLEMS[0].id], { me, opp: persona(name), kb: KNOWLEDGE, matchId: 'he-t' });
      for (const l of tc.lines) expect(l.text, name).toMatch(/[֐-׿]/);
    }
    setLang('en');
  });

  it('switching back to English gives the same output as before', () => {
    const run = () => recommend({ me: persona('me'), opp: persona('lp-blocker'), kb: KNOWLEDGE, matchId: 'x' });
    const a = run();
    setLang('he', he);
    run();
    setLang('en');
    expect(run()).toEqual(a);
  });
});
