import { useMemo, useState } from 'preact/hooks';
import { timeoutCard } from '../../engine/adjust.ts';
import type { Problem } from '../../engine/types.ts';
import { KNOWLEDGE, PROBLEMS } from '../../knowledge/index.ts';
import { addMatch } from '../../store/storage.ts';
import { AdjLines, Suggestions } from '../components/AdjLines.tsx';
import { Chip } from '../components/ui.tsx';
import { openMatch } from '../hooks.ts';
import { problemLabel, t } from '../i18n.ts';
import { go, href } from '../router.ts';
import { myProfile, profileById, update, useDb, useLearning } from '../store.ts';
import { Missing } from './Missing.tsx';

export function TimeoutScreen({ oppId }: { oppId: string }) {
  const db = useDb();
  const learning = useLearning(db);
  const me = myProfile(db);
  const opp = profileById(db, oppId);
  const match = openMatch(db, oppId);
  const [picked, setPicked] = useState<Problem[]>([]);

  const res = useMemo(() => {
    if (!me || !opp || !picked.length) return undefined;
    return timeoutCard(picked, {
      me, opp, kb: KNOWLEDGE, learning, matchId: `${match?.id ?? 'to'}:t`,
      current: match?.plan.plans.map((p) => p.patternId),
    });
  }, [me, opp, learning, picked, match?.id]);

  if (!me) return <Missing what={t('missingMe')} action={{ label: t('createProfile'), href: href('me') }} />;
  if (!opp) return <Missing what={t('notFound')} action={{ label: t('home'), href: href('') }} />;

  const toggle = (p: Problem) => setPicked((x) => (x.includes(p) ? x.filter((y) => y !== p) : [...x, p]));
  // the plan screen picks up the adjusted plans from the recorded timeout
  const done = () => {
    if (match && picked.length) {
      const before = match.plan.plans.map((p) => ({ patternId: p.patternId, slotValues: p.slotValues }));
      update((d) => addMatch(d, { ...match, timeouts: [...(match.timeouts ?? []), { at: Date.now(), problems: picked, before }] }));
    }
    go(`vs/${opp.id}`);
  };

  return (
    <div class="screen timeout narrow">
      <h1>{t('timeoutTitle')} <span class="muted">· {opp.name}</span></h1>
      <h2>{t('whatsWrong')}</h2>
      <div class="chips">
        {PROBLEMS.map((p) => <Chip key={p.id} on={picked.includes(p.id)} onClick={() => toggle(p.id)}>{problemLabel(p.id, p.label)}</Chip>)}
      </div>
      {res && (
        <section class="section" aria-live="polite">
          {res.lines.length ? <AdjLines lines={res.lines} /> : <p class="hint">{t('noFix')}</p>}
          <Suggestions items={res.suggestions} opp={opp} />
        </section>
      )}
      <button type="button" class="btn btn--big" onClick={done}>{t('backToPlan')}</button>
    </div>
  );
}
