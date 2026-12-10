import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { replayPlan } from '../../engine/recommend.ts';
import { fillHands } from '../../engine/i18n.ts';
import type { Feedback, FeedbackItem, Hand, Outcome } from '../../engine/types.ts';
import { KNOWLEDGE } from '../../knowledge/index.ts';
import { headToHead } from '../../store/storage.ts';
import { PlanViewer } from '../components/PlanViewer.tsx';
import { openMatch, planCtx, useReducedMotion, useWeakMarks } from '../hooks.ts';
import { getLang, serverLabel, t, tr, type Key } from '../i18n.ts';
import { back, href, replacePath } from '../router.ts';
import { myProfile, profileById, useDb } from '../store.ts';
import { useTheme } from '../themes/index.ts';
import { Missing } from './Missing.tsx';

const patById = new Map(KNOWLEDGE.patterns.map((p) => [p.id, p]));
// plain coloured marks: emoji thumbs look alike in some looks
const OUTCOME: Record<Outcome, { mark: string; label: Key }> = {
  worked: { mark: '✓', label: 'worked' },
  mixed: { mark: '~', label: 'mixed' },
  failed: { mark: '✗', label: 'failed' },
};
const REASON: Record<string, Key> = { cantExecute: 'rCant', oppHandled: 'rHandled', oppAdjusted: 'rAdjusted', nerves: 'rNerves' };

const dateOf = (at: number): string =>
  new Date(at).toLocaleDateString(getLang() === 'he' ? 'he-IL' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Mark({ o }: { o?: Outcome }) {
  return <span class={`hist-mark hist-mark--${o ?? 'none'}`} aria-hidden="true">{o ? OUTCOME[o].mark : '–'}</span>;
}

type Hands = [me?: Hand, opp?: Hand];

function PlanRow({ it, oppId, matchId, hands }: { it: FeedbackItem; oppId: string; matchId: string; hands: Hands }) {
  const p = patById.get(it.patternId);
  return (
    <li>
      <a class="hist-plan" href={href(`h/${oppId}/${matchId}/${it.patternId}`)}>
        <Mark o={it.outcome} />
        <span class="hist-plan-main">
          <b>{p ? fillHands(tr(p.title), ...hands) : it.patternId}</b>
          <span class="muted">
            {p ? serverLabel(p.kind) : ''} · {it.outcome ? t(OUTCOME[it.outcome].label) : t('notUsed')}{it.reason && REASON[it.reason] ? ` · ${t(REASON[it.reason])}` : ''}
          </span>
        </span>
      </a>
    </li>
  );
}

/** "✓2 ~1 ✗1" for a closed match */
function Tally({ f }: { f: Feedback }) {
  const n = (o: Outcome) => f.items.filter((i) => i.outcome === o).length;
  return (
    <span class="hist-tally">
      {(['worked', 'mixed', 'failed'] as const).filter((o) => n(o) > 0).map((o) => (
        <span key={o} dir="ltr" class={`hist-mark hist-mark--${o}`} title={t(OUTCOME[o].label)}>{OUTCOME[o].mark}{n(o)}</span>
      ))}
    </span>
  );
}

function MatchEntry({ f, oppId, open, onToggle, hands }: { f: Feedback; oppId: string; open: boolean; onToggle: () => void; hands: Hands }) {
  const ref = useRef<HTMLLIElement>(null);
  return (
    <li class={`hist-match${open ? ' hist-match--open' : ''}`} ref={ref} data-match={f.matchId}>
      <button type="button" class="hist-head" aria-expanded={open} onClick={onToggle}>
        <span class="hist-date">{dateOf(f.at)}</span>
        {f.result && <span class={`hist-result hist-result--${f.result.won ? 'won' : 'lost'}`}>{f.result.won ? `🏆 ${t('won')}` : t('lost')}</span>}
        {!open && <Tally f={f} />}
      </button>
      {open && <ul class="hist-plans">{f.items.map((it) => <PlanRow key={it.patternId} it={it} oppId={oppId} matchId={f.matchId} hands={hands} />)}</ul>}
    </li>
  );
}

/**
 * Read-only: past matches against one opponent, what was marked for each plan, and each plan on the table.
 * Routes: h/<opp> (newest match open) · h/<opp>/<match> (that match open) · h/<opp>/<match>/<pattern> (one plan).
 * The open match lives in the address (replaced, not pushed), so Back from a plan lands on the same list.
 */
export function HistoryScreen({ oppId, matchId, patternId }: { oppId: string; matchId?: string; patternId?: string }) {
  const db = useDb();
  const me = myProfile(db);
  const opp = profileById(db, oppId);
  const theme = useTheme(db.settings.theme);
  const reduced = useReducedMotion(db.settings.reducedMotion);
  const weak = useWeakMarks(opp);
  const fbs = useMemo(() => db.feedback.filter((f) => f.oppId === oppId).sort((a, b) => b.at - a.at), [db.feedback, oppId]);
  const fb = matchId ? fbs.find((f) => f.matchId === matchId) : undefined;
  const item = fb?.items.find((i) => i.patternId === patternId);
  const plan = useMemo(
    () => (me && opp && item ? replayPlan(KNOWLEDGE, me, opp, item.patternId, item.slotValues) : undefined),
    [me, opp, item],
  );
  // one match open at a time ('' = all closed)
  const [openId, setOpenId] = useState<string>(matchId ?? fbs[0]?.matchId ?? '');
  const listRef = useRef<HTMLOListElement>(null);
  // coming back to a match further down: bring it into view
  useEffect(() => {
    if (!matchId || patternId) return;
    listRef.current?.querySelector(`[data-match="${CSS.escape(matchId)}"]`)?.scrollIntoView({ block: 'start' });
  }, []);

  if (!me) return <Missing what={t('missingMe')} action={{ label: t('createProfile'), href: href('me') }} />;
  if (!opp) return <Missing what={t('notFound')} action={{ label: t('home'), href: href('') }} />;

  // one plan from a past match, on the table
  if (matchId && patternId) {
    const o = item?.outcome;
    return (
      <div class="screen history-plan">
        <header class="m-head">
          <h1 class="m-title" style={opp.color ? { '--opp-color': opp.color } : undefined}>{opp.name}</h1>
          <button type="button" class="btn btn--small btn--ghost" onClick={() => back(`h/${opp.id}/${matchId}`)}>{t('back')}</button>
        </header>
        {fb && (
          <p class="hint">
            {dateOf(fb.at)} · {plan ? `${serverLabel(plan.kind)} · ` : ''}<Mark o={o} /> {o ? t(OUTCOME[o].label) : t('notUsed')}
          </p>
        )}
        {plan && theme
          ? <PlanViewer plans={[plan]} ctx={planCtx(me, opp)} theme={theme} tileNumbers={db.settings.tileNumbers} reduced={reduced} marks={weak} />
          : <p class="hint">{t('planGone')}</p>}
      </div>
    );
  }

  const toggle = (id: string) => {
    const next = openId === id ? '' : id;
    setOpenId(next);
    replacePath(next ? `h/${opp.id}/${next}` : `h/${opp.id}`);
  };
  const notes = fbs.filter((f) => f.note);
  const h2h = headToHead(db, opp.id);
  const inProgress = openMatch(db, opp.id);
  return (
    <div class="screen history narrow">
      <header class="m-head">
        <h1 class="m-title" style={opp.color ? { '--opp-color': opp.color } : undefined}>{opp.name}</h1>
        <a class="icon-btn opp-edit" href={href(`opp/${opp.id}`)} aria-label={`${t('edit')}: ${opp.name}`} title={t('edit')}>✎</a>
      </header>
      {h2h.played > 0 && <p class="h2h-line">{t('record', { w: h2h.won, l: h2h.lost })}</p>}
      <a class="btn btn--big" href={href(`vs/${opp.id}`)}>{inProgress ? t('continueMatch') : t('toPlan')}</a>
      {notes.length > 0 && (
        <section class="hist-notes" aria-label={t('toRemember')}>
          <h2>{t('toRemember')}</h2>
          <ul>{notes.map((f) => <li key={f.id}><span class="muted">{dateOf(f.at)}:</span> {f.note}</li>)}</ul>
        </section>
      )}
      {fbs.length > 0 && (
        <section class="section">
          <header class="section-head"><h2>{t('pastMatches')}</h2></header>
          <p class="hint">{t('historyHint')}</p>
          <ol class="hist-list" ref={listRef}>
            {fbs.map((f) => <MatchEntry key={f.id} f={f} oppId={opp.id} open={openId === f.matchId} onToggle={() => toggle(f.matchId)} hands={[me.answers.hand, opp.answers.hand]} />)}
          </ol>
        </section>
      )}
    </div>
  );
}
