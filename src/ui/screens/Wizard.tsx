import { useState } from 'preact/hooks';
import { optionsFor, profileSummary, visibleQuestions, type Question } from '../../engine/questions.ts';
import type { Answers, Depth, Lane, Profile, Side, ZoneKey } from '../../engine/types.ts';
import { deleteProfile, upsertProfile } from '../../store/storage.ts';
import { ThemePicker } from '../components/ThemePicker.tsx';
import { TilePicker } from '../components/TilePicker.tsx';
import { OPP_COLORS } from '../colors.ts';
import { t, tr, type Key } from '../i18n.ts';
import { go, href } from '../router.ts';
import { getDb, myProfile, newId, profileById, update, useDb } from '../store.ts';

type Val = Answers[keyof Answers];

const DEPTH_KEY: Record<Depth, Key> = { S: 'tShort', HL: 'tHalfLong', L: 'tLong' };
const LANE_KEY: Record<Lane, Key> = { FH: 'tFH', MID: 'tElbow', BH: 'tBH' };

function answerText(q: Question, kind: Side, v: Val): string {
  if (v === undefined) return kind === 'opp' ? t('dontKnow') : t('skip');
  if (q.type === 'tiles') {
    const zs = v as ZoneKey[];
    return zs.length ? zs.map((z) => { const [d, l] = z.split('.') as [Depth, Lane]; return `${t(DEPTH_KEY[d])} ${t(LANE_KEY[l])}`; }).join(', ') : t('none');
  }
  const opts = optionsFor(q, kind);
  const label = (x: unknown) => { const o = opts.find((oo) => oo.value === x); return o ? tr(o.label) : String(x); };
  return Array.isArray(v) ? (v.length ? v.map(label).join(', ') : t('none')) : label(v);
}

export function Wizard({ id, kind }: { id: string; kind: Side }) {
  const db = useDb();
  const existing = id === 'new' ? (kind === 'me' ? myProfile(db) : undefined) : profileById(db, id);
  // a brand-new user starts here, before anything else exists
  const firstRun = kind === 'me' && !myProfile(db);
  const [name, setName] = useState(existing?.name ?? '');
  const [answers, setAnswers] = useState<Answers>(existing?.answers ?? {});
  const [quick, setQuick] = useState(existing ? false : db.settings.quickWizard);
  // -3 = pick a look (first visit only), -1 = name, -2 = review, 0.. = question index
  const [step, setStep] = useState(existing ? -2 : firstRun ? -3 : -1);
  const [confirmDelete, setConfirmDelete] = useState(false);
  // editing one answer from the review screen returns there afterwards
  const [fromReview, setFromReview] = useState(false);

  // "More details" walks only the optional questions still unanswered, never repeating the quick ones
  const [extraIds, setExtraIds] = useState<string[]>();
  const qs = extraIds
    ? visibleQuestions(answers, kind, false).filter((qq) => extraIds.includes(qq.id))
    : visibleQuestions(answers, kind, quick);
  const q = step >= 0 ? qs[step] : undefined;

  const setAnswer = (k: keyof Answers, v: Val) => {
    setAnswers((a) => {
      const n: Answers = { ...a };
      if (v === undefined || (Array.isArray(v) && v.length === 0)) delete n[k];
      else (n as Record<string, unknown>)[k] = v;
      // one-sided penhold has no backhand rubber
      if (k === 'grip') {
        if (v === 'pen') n.bhRubber = 'none';
        else if (n.bhRubber === 'none') delete n.bhRubber;
      }
      if (n.twiddles !== undefined && (n.fhRubber === n.bhRubber || n.bhRubber === 'none')) delete n.twiddles;
      return n;
    });
  };
  const next = () => {
    if (fromReview) { setFromReview(false); setStep(-2); return; }
    setStep((s) => (s + 1 >= qs.length ? -2 : s + 1));
  };
  const prev = () => {
    if (fromReview) { setFromReview(false); setStep(-2); return; }
    setStep((s) => (s <= 0 ? -1 : s - 1));
  };
  const editOne = (qq: Question) => {
    setQuick(false);
    setExtraIds(undefined);
    setFromReview(true);
    setStep(visibleQuestions(answers, kind, false).indexOf(qq));
  };
  // the optional questions that quick mode skipped
  const all = visibleQuestions(answers, kind, false);
  const extra = all.filter((qq) => !qq.quick && answers[qq.id] === undefined);
  const [didExtra, setDidExtra] = useState(false);
  const moreDetails = () => {
    setExtraIds(extra.map((qq) => qq.id));
    setDidExtra(true);
    setStep(0);
  };

  const save = () => {
    const now = Date.now();
    const pid = existing?.id ?? newId(kind === 'me' ? 'me' : 'p');
    const nOpp = getDb().profiles.filter((p) => p.kind === 'opp').length;
    const p: Profile = {
      id: pid, kind, name: name.trim() || (kind === 'me' ? t('defaultMe') : t('defaultOpp', { n: nOpp + 1 })), answers,
      color: existing?.color ?? (kind === 'opp' ? OPP_COLORS[nOpp % OPP_COLORS.length] : undefined),
      notes: existing?.notes, createdAt: existing?.createdAt ?? now, updatedAt: now,
    };
    update((d) => upsertProfile(d, p));
    go(kind === 'opp' && !existing ? `vs/${pid}` : '');
  };

  const progress = step < 0 ? (step === -2 ? 1 : 0) : (step + 1) / (qs.length + 1);
  const title = existing ? t('editName', { name: existing.name }) : kind === 'me' ? t('yourProfile') : t('newOpp');

  return (
    <div class="screen wizard narrow">
      {firstRun && step === -3
        ? <header class="welcome"><h1>{t('heroTitle')}</h1><p>{t('welcomeText')}</p></header>
        : <h1 class="wizard-title">{title}</h1>}
      <div class="progress" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}>
        <i style={{ width: `${progress * 100}%` }} />
      </div>

      {step === -3 && (
        <div class="question">
          <h2>{t('pickLook')}</h2>
          <ThemePicker value={db.settings.theme} onPick={(theme) => update((d) => ({ ...d, settings: { ...d.settings, theme } }))} />
          <p class="hint">{t('pickLookHint')}</p>
          <div class="question-nav">
            <button type="button" class="btn" onClick={() => setStep(-1)}>{t('next')}</button>
          </div>
        </div>
      )}

      {step === -1 && (
        <div class="question">
          <h2>{kind === 'me' ? t('nameQMe') : t('nameQOpp')}</h2>
          <input class="input" value={name} placeholder={kind === 'me' ? t('namePhMe') : t('namePhOpp')} autoFocus
            onInput={(e) => setName((e.target as HTMLInputElement).value)}
            onKeyDown={(e) => { if (e.key === 'Enter') (fromReview ? next() : setStep(0)); }} />
          {kind === 'opp' && <p class="hint">{t('nameHint')}</p>}
          <div class="question-nav">
            {firstRun
              ? <button type="button" class="btn btn--ghost" onClick={() => setStep(-3)}>{t('back')}</button>
              : <a class="btn btn--ghost" href={href('')}>{t('cancel')}</a>}
            <button type="button" class="btn" onClick={() => (fromReview ? next() : setStep(0))}>{t('next')}</button>
          </div>
        </div>
      )}

      {q && (
        <div class="question" key={q.id}>
          <p class="question-count"><span dir="ltr">{step + 1} / {qs.length}</span></p>
          <h2>{tr(q.label[kind])}</h2>
          {q.help && <p class="hint">{tr(q.help)}</p>}
          {q.type === 'single' && (
            <div class="options">
              {optionsFor(q, kind).map((o) => (
                <button type="button" key={String(o.value)} class={`option${answers[q.id] === o.value ? ' option--on' : ''}`} aria-pressed={answers[q.id] === o.value}
                  onClick={() => { setAnswer(q.id, o.value as Val); next(); }}>
                  {tr(o.label)}{o.hint && <small>{tr(o.hint)}</small>}
                </button>
              ))}
            </div>
          )}
          {q.type === 'multi' && (
            <div class="options options--multi">
              {optionsFor(q, kind).map((o) => {
                const cur = (answers[q.id] as unknown[] | undefined) ?? [];
                const on = cur.includes(o.value);
                const full = !on && q.max !== undefined && cur.length >= q.max;
                return (
                  <button type="button" key={String(o.value)} disabled={full} class={`option${on ? ' option--on' : ''}`} aria-pressed={on}
                    onClick={() => setAnswer(q.id, (on ? cur.filter((x) => x !== o.value) : [...cur, o.value]) as Val)}>
                    <span class="check" aria-hidden="true">{on ? '☑' : '☐'}</span> {tr(o.label)}
                  </button>
                );
              })}
            </div>
          )}
          {q.type === 'tiles' && (
            <TilePicker side={kind} hand={answers.hand ?? 'R'} value={(answers.weakZones ?? []) as ZoneKey[]} onChange={(v) => setAnswer('weakZones', v as Val)} />
          )}
          <div class="question-nav">
            <button type="button" class="btn btn--ghost" onClick={prev}>{t('back')}</button>
            <button type="button" class="btn btn--ghost" onClick={() => { setAnswer(q.id, undefined); next(); }}>{kind === 'opp' ? t('dontKnow') : t('skip')}</button>
            {q.type !== 'single' && <button type="button" class="btn" onClick={next}>{t('next')}</button>}
          </div>
        </div>
      )}

      {step === -2 && (
        <div class="review">
          <h2>{name || t('defaultOpp', { n: '' })}</h2>
          <p class="review-sum">{profileSummary(answers).join(' · ') || t('nothingYet')}</p>
          <button type="button" class="btn btn--big" onClick={save}>{kind === 'opp' && !existing ? t('saveAndPlan') : t('save')}</button>
          {extra.length > 0 && !didExtra && <button type="button" class="btn btn--ghost" onClick={moreDetails}>{t('moreDetails')}</button>}
          <details class="review-edit">
            <summary>{t('changeAnswer')}</summary>
            <dl class="review-list">
              <div><dt>{kind === 'me' ? t('nameQMe') : t('nameQOpp')}</dt><dd><button type="button" class="linkish" onClick={() => { setFromReview(true); setStep(-1); }}>{name || '…'}</button></dd></div>
              {all.map((qq) => (
                <div key={qq.id}>
                  <dt>{tr(qq.label[kind])}</dt>
                  <dd><button type="button" class="linkish" onClick={() => editOne(qq)}>{answerText(qq, kind, answers[qq.id])}</button></dd>
                </div>
              ))}
            </dl>
          </details>
          <div class="question-nav">
            {existing && kind === 'opp' && (
              confirmDelete
                ? <button type="button" class="btn btn--danger" onClick={() => { update((d) => deleteProfile(d, existing.id)); go(''); }}>{t('reallyDelete', { name: existing.name })}</button>
                : <button type="button" class="btn btn--ghost" onClick={() => setConfirmDelete(true)}>{t('delete')}</button>
            )}
            {!firstRun && <a class="btn btn--ghost" href={href('')}>{t('cancel')}</a>}
          </div>
        </div>
      )}
    </div>
  );
}
