import { useMemo, useState } from 'preact/hooks';
import { debriefNext, practicePlan } from '../../engine/adjust.ts';
import { fillHands } from '../../engine/i18n.ts';
import type { Feedback, FeedbackItem, Outcome, Profile, Reason } from '../../engine/types.ts';
import { KNOWLEDGE } from '../../knowledge/index.ts';
import { addFeedback, headToHead } from '../../store/storage.ts';
import { AdjLines, Suggestions } from '../components/AdjLines.tsx';
import { Chip, Section } from '../components/ui.tsx';
import { modeLabel, serverLabel, t, tr, type Key } from '../i18n.ts';
import { href } from '../router.ts';
import { getDb, myProfile, newId, profileById, update, useDb, useLearning } from '../store.ts';
import { Missing } from './Missing.tsx';

const OUTCOMES: { v: Outcome; icon: string; label: Key; kind: string }[] = [
  { v: 'worked', icon: '👍', label: 'worked', kind: 'good' },
  { v: 'mixed', icon: '🤷', label: 'mixed', kind: 'mid' },
  { v: 'failed', icon: '👎', label: 'failed', kind: 'bad' },
];
const REASONS: { v: Reason; label: Key }[] = [
  { v: 'cantExecute', label: 'rCant' },
  { v: 'oppHandled', label: 'rHandled' },
  { v: 'oppAdjusted', label: 'rAdjusted' },
  { v: 'nerves', label: 'rNerves' },
];
const patById = new Map(KNOWLEDGE.patterns.map((p) => [p.id, p]));
const titleOf = (id: string, me?: Profile, opp?: Profile) =>
  patById.get(id) ? fillHands(tr(patById.get(id)!.title), me?.answers.hand, opp?.answers.hand) : id;
const kindOf = (id: string) => patById.get(id)?.kind ?? 'rally';

export function DebriefScreen({ matchId }: { matchId: string }) {
  const db = useDb();
  const learning = useLearning(db);
  const match = db.matches.find((m) => m.id === matchId);
  const me = myProfile(db);
  const opp = match ? profileById(db, match.oppId) : undefined;
  const saved = db.feedback.find((f) => f.matchId === matchId);
  const [editing, setEditing] = useState(!saved);
  // rate every plan that was on screen: before each timeout, and the current ones
  const [items, setItems] = useState<FeedbackItem[]>(() => {
    if (saved) return saved.items;
    const seen = new Map<string, FeedbackItem>();
    const add = (patternId: string, slotValues: Record<string, string>) => {
      if (!seen.has(patternId)) seen.set(patternId, { patternId, slotValues, used: 0 });
    };
    for (const s of match?.seen ?? []) add(s.patternId, s.slotValues);
    for (const to of match?.timeouts ?? []) for (const b of to.before ?? []) add(b.patternId, b.slotValues);
    for (const p of match?.plan.plans ?? []) add(p.patternId, p.slotValues);
    return [...seen.values()];
  });
  const [won, setWon] = useState<boolean | undefined>(saved?.result?.won);
  const [note, setNote] = useState(saved?.note ?? '');
  const [showNote, setShowNote] = useState(!!saved?.note);

  const result = useMemo(() => {
    if (!saved || !me || !opp) return undefined;
    const base = { me, opp, kb: KNOWLEDGE, learning, matchId: `${matchId}:next` };
    return { next: debriefNext(saved, base), practice: practicePlan(me, learning, KNOWLEDGE) };
  }, [saved, me, opp, learning]);

  if (!match || !opp) return <Missing what={t('notFound')} action={{ label: t('home'), href: href('') }} />;
  if (!me) return <Missing what={t('missingMe')} action={{ label: t('createProfile'), href: href('me') }} />;

  const setItem = (i: number, patch: Partial<FeedbackItem>) => setItems((xs) => xs.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const rate = (i: number, o: Outcome) => {
    const it = items[i];
    // tapping the chosen outcome again clears it ("not used")
    if (it.outcome === o) setItem(i, { used: 0, outcome: undefined, reason: undefined });
    else setItem(i, { used: 1, outcome: o, reason: o === 'worked' ? undefined : it.reason });
  };
  const submit = () => {
    const fb: Feedback = {
      id: saved?.id ?? newId('f'),
      matchId, oppId: opp.id, at: saved?.at ?? Date.now(),
      result: won === undefined ? undefined : { won },
      items,
      note: note.trim() || undefined,
    };
    update((d) => addFeedback(d, fb));
    setEditing(false);
    window.scrollTo(0, 0);
  };
  const h2h = headToHead(getDb(), opp.id);

  return (
    <div class="screen debrief narrow">
      <header class="section-head">
        <h1>{t('debriefTitle')} <span class="muted">· {opp.name}</span></h1>
        {!editing && <button type="button" class="btn btn--small btn--ghost" onClick={() => setEditing(true)}>{t('edit')}</button>}
      </header>

      {editing && (
        <form class="debrief-form" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div class="chips chips--big">
            <Chip on={won === true} onClick={() => setWon(won === true ? undefined : true)} kind="good">🏆 {t('won')}</Chip>
            <Chip on={won === false} onClick={() => setWon(won === false ? undefined : false)} kind="bad">{t('lost')}</Chip>
          </div>
          <h2>{t('ratePlans')}</h2>
          {items.map((it, i) => (
            <div class="fb-item" key={it.patternId}>
              <p class="fb-title">
                <span class={`fb-kind fb-kind--${kindOf(it.patternId)}`}>{serverLabel(kindOf(it.patternId))}</span>
                {titleOf(it.patternId, me, opp)}
              </p>
              <div class="rate" role="group" aria-label={titleOf(it.patternId, me, opp)}>
                {OUTCOMES.map((o) => (
                  <button type="button" key={o.v} class={`rate-btn rate-btn--${o.kind}${it.outcome === o.v ? ' on' : ''}`} aria-pressed={it.outcome === o.v}
                    onClick={() => rate(i, o.v)} title={t(o.label)}>
                    <span aria-hidden="true">{o.icon}</span><small>{t(o.label)}</small>
                  </button>
                ))}
              </div>
              {it.outcome && it.outcome !== 'worked' && (
                <div class="chips chips--reasons">
                  <span class="hint">{t('because')}</span>
                  {REASONS.map((r) => <Chip key={r.v} on={it.reason === r.v} onClick={() => setItem(i, { reason: it.reason === r.v ? undefined : r.v })}>{t(r.label)}</Chip>)}
                </div>
              )}
            </div>
          ))}
          {showNote
            ? <textarea class="input" rows={2} value={note} onInput={(e) => setNote((e.target as HTMLTextAreaElement).value)} placeholder={t('notePh')} />
            : <button type="button" class="linkish" onClick={() => setShowNote(true)}>{t('addNote')}</button>}
          <button type="submit" class="btn btn--big">{t('save')}</button>
        </form>
      )}

      {!editing && result && (
        <>
          <p class="h2h-line">{t('recordVs', { name: opp.name, w: h2h.won, l: h2h.lost })}</p>
          {(result.next.lines.length > 0 || result.next.suggestions.length > 0) && (
            <Section title={t('whatToChange')}>
              <AdjLines lines={result.next.lines} />
              <Suggestions items={result.next.suggestions} opp={opp} />
            </Section>
          )}
          <Section title={t('nextTime')}>
            <ol class="next-list">
              {result.next.next.plans.map((p) => (
                <li key={p.patternId}><b>{p.title}</b> <span class="muted">· {serverLabel(p.kind)} · {modeLabel(p.mode)}</span></li>
              ))}
            </ol>
            <a class="btn btn--big" href={href(`vs/${opp.id}`)}>{t('nextMatch')}</a>
            <a class="linkish" href={href(`h/${opp.id}`)}>{t('allMatchesVs', { name: opp.name })}</a>
          </Section>
          {result.practice.length > 0 && (
            <details class="drills">
              <summary>{t('practiceMine')} ({result.practice.length})</summary>
              <ul>
                {result.practice.map((p) => (
                  <li key={p.drill.id} class="drill">
                    <b>{tr(p.drill.title)}</b> <span class="muted">· {t('minutes', { n: p.drill.minutes })}</span>
                    <span class="hint drill-why">{p.reason}</span>
                    <ol>{p.drill.steps.map((s, i) => <li key={i}>{tr(s)}</li>)}</ol>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </>
      )}
    </div>
  );
}
