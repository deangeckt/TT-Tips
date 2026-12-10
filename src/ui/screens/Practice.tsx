import { useMemo } from 'preact/hooks';
import { practicePlan } from '../../engine/adjust.ts';
import { KNOWLEDGE } from '../../knowledge/index.ts';
import { t, tr } from '../i18n.ts';
import { href } from '../router.ts';
import { myProfile, useDb, useLearning } from '../store.ts';
import { Missing } from './Missing.tsx';

/** My training plan: drills for my weak shots and for what I couldn't execute, rebuilt after every match. */
export function PracticeScreen() {
  const db = useDb();
  const learning = useLearning(db);
  const me = myProfile(db);
  const items = useMemo(() => (me ? practicePlan(me, learning, KNOWLEDGE) : []), [me, learning]);
  if (!me) return <Missing what={t('missingMe')} action={{ label: t('createProfile'), href: href('me') }} />;

  return (
    <div class="screen practice narrow">
      <h1>{t('trainTitle')}</h1>
      <p class="hint">{t('trainHint')}</p>
      <ol class="train-list">
        {items.map((p, i) => (
          <li key={p.drill.id}>
            <details class="drills" open={i === 0}>
              <summary>{tr(p.drill.title)} <span class="muted">· {t('minutes', { n: p.drill.minutes })}</span></summary>
              <p class="hint">{p.reason}</p>
              <ol class="drill-steps">{p.drill.steps.map((s, j) => <li key={j}>{tr(s)}</li>)}</ol>
            </details>
          </li>
        ))}
      </ol>
    </div>
  );
}
