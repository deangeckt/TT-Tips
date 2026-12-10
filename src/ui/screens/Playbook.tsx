import { useMemo, useState } from 'preact/hooks';
import { buildFeatures } from '../../engine/features.ts';
import { fillNames } from '../../engine/recommend.ts';
import { makeCtx, resolveSlots, resolveTree } from '../../engine/slots.ts';
import { fillHands } from '../../engine/i18n.ts';
import type { Answers, Hand, Kind, Pattern, PlanOut, Profile } from '../../engine/types.ts';
import { KNOWLEDGE } from '../../knowledge/index.ts';
import { PlanViewer } from '../components/PlanViewer.tsx';
import { Chip, pct } from '../components/ui.tsx';
import { useReducedMotion } from '../hooks.ts';
import { kindLabel, t, tr } from '../i18n.ts';
import { myProfile, useDb, useLearning } from '../store.ts';
import { useTheme } from '../themes/index.ts';

// A neutral opponent for drawing each pattern; specialised patterns fall through to the first persona that fits.
const DEMO_OPPS: Answers[] = [
  { hand: 'R', style: 'allround', fhRubber: 'inv', bhRubber: 'inv' },
  { hand: 'R', style: 'blocker', fhRubber: 'inv', bhRubber: 'lpSponge', twiddles: false },
  { hand: 'R', style: 'chopper', fhRubber: 'inv', bhRubber: 'lpSponge', twiddles: false },
  { hand: 'L', style: 'looper', fhRubber: 'inv', bhRubber: 'inv' },
  { hand: 'R', style: 'pipsHitter', fhRubber: 'inv', bhRubber: 'sp', twiddles: false },
  { hand: 'R', style: 'blocker', fhRubber: 'inv', bhRubber: 'anti', twiddles: false },
  { hand: 'R', style: 'pusher', fhRubber: 'inv', bhRubber: 'inv' },
  { hand: 'R', grip: 'pen', fhRubber: 'inv', bhRubber: 'none' },
];

function demoPlan(p: Pattern, me: Profile, oppName: string): { plan: PlanOut; oppHand: Hand } | undefined {
  for (const a of DEMO_OPPS) {
    const opp: Profile = { id: 'demo', kind: 'opp', name: oppName, answers: a, createdAt: 0, updatedAt: 0 };
    const ctx = makeCtx(me, opp, buildFeatures(me, opp));
    const slots = resolveSlots(p, ctx);
    if (!slots) continue;
    const plan: PlanOut = {
      patternId: p.id, kind: p.kind, title: fillNames(tr(p.title), ctx), summary: fillNames(tr(p.summary), ctx), root: resolveTree(p, slots.values, ctx),
      why: [], learned: [], assumptions: [], slotValues: slots.values, mean: 0, exec: 0, eff: 0, mode: 'explore', src: p.src,
    };
    return { plan, oppHand: a.hand ?? 'R' };
  }
  return undefined;
}

export function Playbook() {
  const db = useDb();
  const learning = useLearning(db);
  const theme = useTheme(db.settings.theme);
  const reduced = useReducedMotion(db.settings.reducedMotion);
  const me: Profile = myProfile(db) ?? { id: 'me', kind: 'me', name: t('defaultMe'), answers: { hand: 'R' }, createdAt: 0, updatedAt: 0 };
  const [kind, setKind] = useState<Kind | 'all'>('all');
  const [open, setOpen] = useState<string>();

  const stats = useMemo(() => {
    const m = new Map<string, { worked: number; total: number }>();
    for (const [k, v] of Object.entries(learning.tally)) {
      const pid = k.split('|')[1];
      const s = m.get(pid) ?? { worked: 0, total: 0 };
      m.set(pid, { worked: s.worked + v.worked, total: s.total + v.total });
    }
    return m;
  }, [learning]);

  const oppName = t('defaultOpp', { n: '' }).trim();
  const pats = KNOWLEDGE.patterns.filter((p) => kind === 'all' || p.kind === kind);
  const openPat = KNOWLEDGE.patterns.find((p) => p.id === open);
  const demo = openPat ? demoPlan(openPat, me, oppName) : undefined;
  const meHand = me.answers.hand ?? 'R';

  return (
    <div class="screen playbook">
      <h1>{t('playsTitle')}</h1>
      <div class="chips">
        {(['all', 'serve', 'receive', 'rally'] as const).map((k) => (
          <Chip key={k} on={kind === k} onClick={() => setKind(k)}>{k === 'all' ? t('all') : kindLabel(k)}</Chip>
        ))}
      </div>
      {!open && <p class="hint">{t('playsHint')}</p>}
      <ul class="playbook-list">
        {pats.map((p) => {
          const s = stats.get(p.id);
          return (
            <li key={p.id} class={`pb-item${open === p.id ? ' pb-item--open' : ''}`}>
              <button type="button" class="pb-head" onClick={() => setOpen(open === p.id ? undefined : p.id)} aria-expanded={open === p.id}>
                <span class="pb-title">{fillHands(tr(p.title), meHand)}</span>
                {s && s.total > 0 && <span class="pb-stat">{pct(s.worked / s.total)}</span>}
              </button>
              {open === p.id && demo && theme && (
                <div class="pb-body">
                  <PlanViewer key={`${p.id}`} plans={[demo.plan]} theme={theme} reduced={reduced} tileNumbers={db.settings.tileNumbers}
                    ctx={{ meHand, oppHand: demo.oppHand, names: { me: t('you'), opp: oppName } }} />
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
