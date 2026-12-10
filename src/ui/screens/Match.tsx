import { useEffect, useMemo, useState } from 'preact/hooks';
import { recommend } from '../../engine/recommend.ts';
import { debriefNext, timeoutCard } from '../../engine/adjust.ts';
import { optionsFor, QUESTIONS } from '../../engine/questions.ts';
import { buildScene } from '../../engine/scene.ts';
import type { Answers, Profile } from '../../engine/types.ts';
import { KNOWLEDGE } from '../../knowledge/index.ts';
import { addMatch, upsertProfile } from '../../store/storage.ts';
import { Court, courtReach } from '../court/Court.tsx';
import { PlanViewer, Stage } from '../components/PlanViewer.tsx';
import { TipDeck } from '../components/TipList.tsx';
import { Chip } from '../components/ui.tsx';
import { openMatch, planCtx, startMatch, useReducedMotion, useWeakMarks } from '../hooks.ts';
import { t, tr } from '../i18n.ts';
import { href } from '../router.ts';
import { myProfile, profileById, update, useDb, useLearning } from '../store.ts';
import { useTheme } from '../themes/index.ts';
import { Missing } from './Missing.tsx';

/** The one unknown answer that would change the plan most: a tip-deck card with one-tap answers. */
function QuickQuestion({ opp, field }: { opp: Profile; field: keyof Answers }) {
  const q = QUESTIONS.find((x) => x.id === field);
  if (!q) return null;
  if (q.type === 'tiles') return <p class="tip-text"><a href={href(`opp/${opp.id}`)}>{tr(q.label.opp)}</a></p>;
  const set = (v: unknown) => {
    const cur = opp.answers[field];
    const val = q.type === 'multi' ? [...new Set([...((cur as unknown[] | undefined) ?? []), v])] : v;
    update((d) => upsertProfile(d, { ...opp, answers: { ...opp.answers, [field]: val }, updatedAt: Date.now() }));
  };
  return (
    <div class="quickq">
      <p class="tip-text">{tr(q.label.opp)}</p>
      <div class="chips">
        {optionsFor(q, 'opp').map((o) => <Chip key={String(o.value)} onClick={() => set(o.value)}>{tr(o.label)}</Chip>)}
      </div>
    </div>
  );
}

export function MatchScreen({ oppId }: { oppId: string }) {
  const db = useDb();
  const learning = useLearning(db);
  const me = myProfile(db);
  const opp = profileById(db, oppId);
  const theme = useTheme(db.settings.theme);
  const reduced = useReducedMotion(db.settings.reducedMotion);
  const match = openMatch(db, oppId);
  const [mode, setMode] = useState<'plan' | 'tips'>('plan');
  const [tipIdx, setTipIdx] = useState(0);
  const [startAt, setStartAt] = useState(0);
  const weak = useWeakMarks(opp);
  const lastFb = useMemo(() => db.feedback.filter((f) => f.oppId === oppId).sort((a, b) => b.at - a.at)[0], [db.feedback, oppId]);

  useEffect(() => {
    if (me && opp && !match) startMatch(me, opp, learning);
  }, [me, opp, match]);

  const plan = useMemo(() => {
    if (!me || !opp || !match) return undefined;
    const base = { me, opp, kb: KNOWLEDGE, learning, matchId: match.id, reroll: match.plan.reroll, shown: match.shown };
    // after a timeout: the plans adjusted for the problems picked there
    const lastTo = match.timeouts?.[match.timeouts.length - 1];
    if (lastTo) return timeoutCard(lastTo.problems, { ...base, current: lastTo.before?.map((b) => b.patternId) }).plan;
    // after a debrief, the next match continues from it: keep what worked, replace what failed
    return lastFb ? debriefNext(lastFb, base).next : recommend(base);
  }, [me, opp, learning, lastFb, match?.id, match?.plan.reroll, match?.shown, match?.timeouts?.length]);

  // keep the stored snapshot in step with what is shown, and remember every plan shown (the debrief rates all of them)
  useEffect(() => {
    if (!match || !plan) return;
    const seen = [...(match.seen ?? [])];
    for (const p of plan.plans) {
      if (!seen.some((s) => s.patternId === p.patternId)) seen.push({ patternId: p.patternId, slotValues: p.slotValues });
    }
    if (JSON.stringify(plan) !== JSON.stringify(match.plan) || seen.length !== (match.seen ?? []).length) {
      update((d) => addMatch(d, { ...match, plan, seen }));
    }
  }, [plan]);

  const ctx = me && opp ? planCtx(me, opp) : undefined;
  const emptyScene = useMemo(
    () => (ctx ? buildScene([], { meHand: ctx.meHand, oppHand: ctx.oppHand, meDist: ctx.meDist, oppDist: ctx.oppDist }) : undefined),
    [ctx?.meHand, ctx?.oppHand, ctx?.meDist, ctx?.oppDist],
  );

  if (!me) return <Missing what={t('missingMe')} action={{ label: t('createProfile'), href: href('me') }} />;
  if (!opp) return <Missing what={t('notFound')} action={{ label: t('home'), href: href('') }} />;
  if (!plan || !match || !theme || !ctx || !emptyScene) return <div class="loading">{t('preparing')}</div>;

  const another = () => {
    update((d) => addMatch(d, {
      ...match,
      plan: { ...match.plan, reroll: match.plan.reroll + 1 },
      shown: [...new Set([...(match.shown ?? []), ...plan.plans.map((p) => p.patternId)])],
    }));
    setStartAt(1);
  };
  const tip = plan.tips[tipIdx];

  return (
    <div class="screen match">
      <header class="m-head">
        <h1 class="m-title" style={opp.color ? { '--opp-color': opp.color } : undefined}>{opp.name}</h1>
        <div class="m-actions">
          <a class="btn btn--small btn--warn" href={href(`vs/${opp.id}/timeout`)}>{t('timeout')}</a>
          <a class="btn btn--small btn--ghost" href={href(`debrief/${match.id}`)}>{t('matchOver')}</a>
        </div>
      </header>

      <div class="seg" role="tablist">
        <button type="button" role="tab" aria-selected={mode === 'plan'} class={mode === 'plan' ? 'on' : ''} onClick={() => setMode('plan')}>{t('tabPlan')}</button>
        <button type="button" role="tab" aria-selected={mode === 'tips'} class={mode === 'tips' ? 'on' : ''} onClick={() => setMode('tips')}>
          {t('tabTips')} <span class="seg-n">{plan.tips.length}</span>
        </button>
      </div>

      {mode === 'plan' ? (
        <PlanViewer key={`${plan.reroll}`} plans={plan.plans} start={startAt} onMore={another} ctx={ctx} theme={theme}
          tileNumbers={db.settings.tileNumbers} reduced={reduced} marks={weak} />
      ) : (
        <Stage
          court={<Court theme={theme} scene={emptyScene} names={ctx.names} tileNumbers={db.settings.tileNumbers} reduced={reduced}
            marks={[...weak, ...(tip?.highlight ?? [])]} reach={courtReach(ctx.meDist, ctx.oppDist)} label={tip?.text ?? t('tabTips')} />}
          card={<TipDeck tips={plan.tips} idx={tipIdx} onIdx={setTipIdx}
            extra={plan.askNext ? <QuickQuestion opp={opp} field={plan.askNext.field} /> : undefined} />}
        />
      )}
    </div>
  );
}
