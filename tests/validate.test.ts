import { describe, expect, it } from 'vitest';
import { validateKB } from '../src/engine/validate.ts';
import { runCoverage } from '../src/engine/coverage.ts';
import { KNOWLEDGE } from '../src/knowledge/index.ts';
import { renderSourcesMd } from '../src/engine/sourcesMd.ts';

describe('knowledge base', () => {
  it('validates with no errors', () => {
    const r = validateKB(KNOWLEDGE);
    expect(r.errors).toEqual([]);
  });

  it('catches a broken feature key, slot and source', () => {
    const bad = structuredClone(KNOWLEDGE);
    bad.patterns[0].terms.push({ when: 'opp.style.bogus' as never, w: 1, why: 'x' });
    bad.patterns[1].src = ['nope'];
    bad.principles[0].src = [];
    const r = validateKB(bad);
    expect(r.errors.some((e) => e.includes('opp.style.bogus'))).toBe(true);
    expect(r.errors.some((e) => e.includes('"nope"'))).toBe(true);
    expect(r.errors.some((e) => e.includes('no source'))).toBe(true);
  });

  it('SOURCES.md lists every source with a link', () => {
    const md = renderSourcesMd(KNOWLEDGE);
    for (const s of KNOWLEDGE.sources) expect(md).toContain(s.url);
  });
});

describe('sweep (random profile pairs)', () => {
  const st = runCoverage(KNOWLEDGE, { n: 400, seed: 7 });
  it('never contradicts itself and always offers >= 2 plans of mixed kinds', () => {
    expect(st.contradictions).toBe(0);
    expect(st.minPlans).toBeGreaterThanOrEqual(2);
    expect(st.kindMixRate).toBeGreaterThan(0.95);
  });
  it('no single pattern dominates and the output is varied', () => {
    for (const [id, s] of Object.entries(st.patterns)) expect(s.shown / st.n, id).toBeLessThan(0.35);
    expect(st.distinctPlanSets).toBeGreaterThan(st.n * 0.3);
  });
});
