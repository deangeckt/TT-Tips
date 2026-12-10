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

  it('a plan on my serve always comes first, as a best bet, even when another kind scores higher', () => {
    for (const name of OPP_PERSONAS) {
      // push every receive plan far above the rest
      const boosts = { patterns: Object.fromEntries(KNOWLEDGE.patterns.filter((p) => p.kind === 'receive').map((p) => [p.id, 6])) };
      for (const reroll of [0, 1]) {
        const mp = run(persona(name), { boosts, reroll });
        expect(mp.plans[0].kind, name).toBe('serve');
        expect(mp.plans[0].mode, name).toBe('best');
        // first view: the receive plan that scored highest is a second best bet
        if (reroll === 0) expect(mp.plans[1], name).toMatchObject({ kind: 'receive', mode: 'best' });
      }
    }
  });

  it('plans that worked stay on top of 3 fresh ones (5 at most), with my serve still first', () => {
    const opp = persona('lp-blocker');
    const keep = KNOWLEDGE.patterns.filter((p) => p.kind !== 'serve').slice(0, 1).map((p) => p.id);
    const mp = run(opp, { pinned: keep });
    expect(mp.plans.length).toBe(4);
    expect(mp.plans[0].kind).toBe('serve');
    expect(mp.plans.filter((p) => p.mode === 'pinned').map((p) => p.patternId)).toEqual(keep);
    const many = run(opp, { pinned: KNOWLEDGE.patterns.filter((p) => p.kind !== 'serve').map((p) => p.id) });
    expect(many.plans.length).toBe(5);
    expect(many.plans[0].kind).toBe('serve');
  });

  it("their favourite serve: a receive plan opens with it, and plans for that serve length rank higher", () => {
    for (const name of OPP_PERSONAS) for (const fav of ['shortBack', 'longFastBH'] as const) {
      const base = persona(name);
      const mp = run({ ...base, answers: { ...base.answers, favServe: fav } });
      const rcv = mp.plans.find((p) => p.kind === 'receive');
      expect(rcv, `${name} ${fav}`).toBeDefined();
      expect(mp.plans[0].kind, name).toBe('serve');
      if (rcv!.root.text.startsWith('Their favourite serve')) {
        expect(rcv!.root.tile.row, `${name} ${fav}`).toBe(fav === 'shortBack' ? 'S' : 'L');
        expect(rcv!.why.some((w) => /favourite serve/.test(w.text)), name).toBe(true);
      }
    }
    // a long-serve receive plan exists, so a long favourite serve must bring it in
    const mp = run({ ...persona('fast-looper'), answers: { ...persona('fast-looper').answers, favServe: 'longFastBH' } });
    expect(mp.plans.find((p) => p.kind === 'receive')!.root.text).toMatch(/^Their favourite serve: long fast to the backhand/);
  });

  it('the engine does not use Math.random or Date.now', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    for (const f of readdirSync('src/engine')) {
      const src = readFileSync(`src/engine/${f}`, 'utf8').replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '');
      expect(src, f).not.toMatch(/Math\.random|Date\.now/);
    }
  });
});
