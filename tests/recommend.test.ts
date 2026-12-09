import { describe, expect, it } from 'vitest';
import { recommend, stepViolates } from '../src/engine/recommend.ts';
import { walk } from '../src/engine/slots.ts';
import { KNOWLEDGE } from '../src/knowledge/index.ts';
import type { Hand, MatchPlan, Profile } from '../src/engine/types.ts';
import { OPP_PERSONAS, persona } from './helpers.ts';

const me = persona('me');
const run = (opp: Profile, extra: Partial<Parameters<typeof recommend>[0]> = {}) =>
  recommend({ me, opp, kb: KNOWLEDGE, matchId: 'test', ...extra });

const withHand = (p: Profile, hand: Hand): Profile => ({ ...p, answers: { ...p.answers, hand } });
const stripNumbers = (s: string) => s.replace(/ \(\d\)/g, '');

describe('recommend', () => {
  it('is deterministic for the same seed', () => {
    const opp = persona('lp-blocker');
    expect(run(opp)).toEqual(run(opp));
  });

  it('plan #1 is the best posterior mean; reroll can change the "worth a try" plans', () => {
    const opp = persona('pusher');
    const a = run(opp);
    expect(a.plans[0].mode).toBe('best');
    const others = new Set<string>();
    for (let r = 0; r < 8; r++) {
      const b = run(opp, { reroll: r });
      expect(b.plans[0].patternId).toBe(a.plans[0].patternId);
      b.plans.slice(1).forEach((p) => others.add(p.patternId));
    }
    expect(others.size).toBeGreaterThan(2);
  });

  it('every persona gets 3 plans with at least 2 kinds, and up to 5 tips', () => {
    for (const name of OPP_PERSONAS) {
      const mp = run(persona(name));
      expect(mp.plans.length, name).toBe(3);
      expect(new Set(mp.plans.map((p) => p.kind)).size, name).toBeGreaterThanOrEqual(2);
      expect(mp.tips.length, name).toBeGreaterThan(0);
      expect(mp.tips.length, name).toBeLessThanOrEqual(5);
    }
  });

  it('no plan contradicts an emitted "avoid" tip, also after rerolls', () => {
    for (const name of OPP_PERSONAS) for (const reroll of [0, 1, 2, 3]) {
      const mp = run(persona(name), { reroll });
      for (const tip of mp.tips) {
        const pr = KNOWLEDGE.principles.find((x) => x.id === tip.id)!;
        if (!pr.forbid) continue;
        for (const p of mp.plans) {
          const to = pr.forbid.to?.map((r) => r.replace(/\$([A-Za-z]+)/g, (_, k: string) => p.slotValues[k] ?? '?'));
          expect(stepViolates(p.root, { ...pr.forbid, to }), `${name}: ${p.patternId} vs ${tip.id}`).toBe(false);
        }
      }
    }
  });

  it('"Another idea" rotates tips but the first view stays fixed', () => {
    const opp = persona('lp-blocker');
    const first = run(opp).tips.map((t) => t.id);
    expect(run(opp, { reroll: 0 }).tips.map((t) => t.id)).toEqual(first);
    const seen = new Set(first);
    for (let r = 1; r <= 6; r++) {
      const tips = run(opp, { reroll: r }).tips;
      expect(tips.length).toBeGreaterThan(0);
      expect(tips.length).toBeLessThanOrEqual(5);
      tips.forEach((t) => seen.add(t.id));
    }
    expect(seen.size).toBeGreaterThan(first.length);
  });

  it('opponent reply probabilities sum to 1 under each of my steps', () => {
    const mp = run(persona('chopper'));
    for (const p of mp.plans) walk(p.root, (s) => {
      if (s.actor === 'me' && s.next.length) expect(s.next.reduce((a, n) => a + (n.p ?? 0), 0)).toBeCloseTo(1);
    });
  });

  it('mirror invariance: flipping both hands mirrors the columns and keeps the plans', () => {
    for (const name of ['lp-blocker', 'chopper', 'fast-looper', 'tall-blocker']) {
      const opp = persona(name);
      const rr: MatchPlan = recommend({ me: withHand(me, 'R'), opp: withHand(opp, 'R'), kb: KNOWLEDGE, matchId: 'm' });
      const ll: MatchPlan = recommend({ me: withHand(me, 'L'), opp: withHand(opp, 'L'), kb: KNOWLEDGE, matchId: 'm' });
      expect(ll.plans.map((p) => p.patternId), name).toEqual(rr.plans.map((p) => p.patternId));
      expect(ll.tips.map((t) => t.id), name).toEqual(rr.tips.map((t) => t.id));
      rr.plans.forEach((p, i) => {
        const a: { col: number; text: string }[] = [];
        const b: { col: number; text: string }[] = [];
        walk(p.root, (s) => a.push({ col: s.tile.col, text: stripNumbers(s.text) }));
        walk(ll.plans[i].root, (s) => b.push({ col: 2 - s.tile.col, text: stripNumbers(s.text) }));
        expect(b).toEqual(a);
      });
    }
  });

  it('an unknown hand is drawn as right-handed and says so', () => {
    const mp = run(persona('unknown'));
    expect(mp.assumptions.join(' ')).toMatch(/right-handed/);
  });

  it('pinned plans stay and excluded plans go', () => {
    const opp = persona('lp-blocker');
    const base = run(opp);
    const pinned = base.plans[2].patternId;
    const excluded = base.plans[0].patternId;
    const mp = run(opp, { pinned: [pinned], exclude: [excluded] });
    expect(mp.plans.map((p) => p.patternId)).toContain(pinned);
    expect(mp.plans.map((p) => p.patternId)).not.toContain(excluded);
  });

  it('the engine does not use Math.random or Date.now', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    for (const f of readdirSync('src/engine')) {
      const src = readFileSync(`src/engine/${f}`, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(src, f).not.toMatch(/Math\.random|Date\.now/);
    }
  });
});
