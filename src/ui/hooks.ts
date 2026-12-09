import { useEffect, useMemo, useState } from 'preact/hooks';
import { recommend } from '../engine/recommend.ts';
import { makeTile, parseZoneRef } from '../engine/zones.ts';
import type { SceneTile } from '../engine/scene.ts';
import type { LearningState, MatchRecord, Profile } from '../engine/types.ts';
import { KNOWLEDGE } from '../knowledge/index.ts';
import { addMatch, type Db, type Settings } from '../store/storage.ts';
import { newId, update } from './store.ts';
import type { PlanCtx } from './components/PlanViewer.tsx';
import { t } from './i18n.ts';

export function useReducedMotion(setting: Settings['reducedMotion']): boolean {
  const q = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : undefined;
  const [sys, setSys] = useState(!!q?.matches);
  useEffect(() => {
    if (!q) return;
    const on = () => setSys(q.matches);
    q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, []);
  return setting === 'on' ? true : setting === 'off' ? false : sys;
}

/** The match in progress against this opponent: the latest one without feedback. */
export function openMatch(db: Db, oppId: string): MatchRecord | undefined {
  const done = new Set(db.feedback.map((f) => f.matchId));
  return [...db.matches].filter((m) => m.oppId === oppId && !done.has(m.id)).sort((a, b) => b.at - a.at)[0];
}

export function startMatch(me: Profile, opp: Profile, learning: LearningState): string {
  const id = newId('m');
  const plan = recommend({ me, opp, kb: KNOWLEDGE, learning, matchId: id });
  update((d) => addMatch(d, { id, oppId: opp.id, at: Date.now(), plan, shown: [] }));
  return id;
}

export function planCtx(me: Profile, opp: Profile): PlanCtx {
  return {
    meHand: me.answers.hand ?? 'R',
    oppHand: opp.answers.hand ?? 'R',
    meDist: me.answers.distance,
    oppDist: opp.answers.distance,
    names: { me: t('you'), opp: opp.name },
  };
}

/** The opponent's known weak zones, drawn faintly on their half. */
export function useWeakMarks(opp: Profile | undefined): SceneTile[] {
  return useMemo(() => {
    if (!opp) return [];
    return (opp.answers.weakZones ?? []).flatMap((z) => {
      const r = parseZoneRef(`opp.${z}`);
      return r ? [{ tile: makeTile('opp', r.depth, r.lane, opp.answers.hand ?? 'R'), kind: 'weak' as const }] : [];
    });
  }, [opp]);
}
