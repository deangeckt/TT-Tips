import type { ComponentChildren } from 'preact';
import { useMemo, useState } from 'preact/hooks';
import { buildScene, type SceneTile } from '../../engine/scene.ts';
import type { Distance, Hand, PlanOut, RStep } from '../../engine/types.ts';
import { SOURCES } from '../../knowledge/sources.ts';
import { Court, courtReach } from '../court/Court.tsx';
import { modeLabel, serverLabel, spinLabel, t } from '../i18n.ts';
import type { Theme } from '../themes/types.ts';
import { Typewriter } from './Typewriter.tsx';
import { Chev, pct, stripNumbers, TileText } from './ui.tsx';

export interface PlanCtx {
  meHand: Hand;
  oppHand: Hand;
  meDist?: Distance;
  oppDist?: Distance;
  names: { me: string; opp: string };
}

interface Props {
  plans: PlanOut[];
  ctx: PlanCtx;
  theme: Theme;
  tileNumbers: boolean;
  reduced: boolean;
  marks?: SceneTile[];
  /** "New ideas": offered after the last plan */
  onMore?: () => void;
  /** first plan to show */
  start?: number;
}

function stepsFor(root: RStep, ids: string[]): RStep[] {
  const out: RStep[] = [root];
  let cur = root;
  for (const id of ids.slice(1)) {
    const n = cur.next.find((x) => x.id === id);
    if (!n) break;
    out.push(n);
    cur = n;
  }
  return out;
}

const srcById = new Map(SOURCES.map((s) => [s.id, s]));

/** Court + card: court on the left, card bottom-right on wide screens; card as a bottom sheet on phones. */
export function Stage({ court, card }: { court: ComponentChildren; card: ComponentChildren }) {
  return (
    <div class="stage">
      <div class="stage-court">{court}</div>
      <div class="stage-card">{card}</div>
    </div>
  );
}

function WhyPanel({ plan, cue, fact }: { plan: PlanOut; cue?: string; fact?: string }) {
  const srcs = plan.src.map((id) => srcById.get(id)).filter(Boolean);
  return (
    <div class="why" id="why-panel">
      <p class="why-summary">{plan.summary}</p>
      {cue && <p class="why-cue">💡 <TileText text={cue} /></p>}
      {fact && <p class="why-cue">📊 <TileText text={fact} /></p>}
      <ul>
        {plan.why.map((w, i) => (
          <li key={i} class={w.w > 0 ? 'why-plus' : w.w < 0 ? 'why-minus' : 'why-dot'}>
            <span class="why-sign" aria-hidden="true">{w.w > 0 ? '+' : w.w < 0 ? '−' : '·'}</span>{w.text}
          </li>
        ))}
        {plan.learned.map((l, i) => <li key={`l${i}`} class="why-learned"><span class="why-sign" aria-hidden="true">★</span>{l}</li>)}
        {plan.assumptions.map((a, i) => <li key={`a${i}`} class="why-assume"><span class="why-sign" aria-hidden="true">?</span>{a}</li>)}
      </ul>
      {/* no chance without an opponent ("All plays" shows a play on its own) */}
      <p class="why-small">{plan.mean > 0 ? `${t('chance', { p: pct(plan.mean) })} · ` : ''}{serverLabel(plan.kind)}</p>
      <p class="why-small">{t('legend')}</p>
      {srcs.length > 0 && (
        <p class="why-small">
          {t('sources')}: {srcs.map((s, i) => (
            <span key={s!.id}>{i > 0 && ', '}<a href={s!.url} target="_blank" rel="noopener noreferrer">{s!.author}</a></span>
          ))}
        </p>
      )}
    </div>
  );
}

export function PlanViewer({ plans, ctx, theme, tileNumbers, reduced, marks, onMore, start = 0 }: Props) {
  const [pi, setPi] = useState(Math.min(start, plans.length - 1));
  const plan = plans[Math.min(pi, plans.length - 1)];
  const [ids, setIds] = useState<string[]>([plan.root.id]);
  const [whyOpen, setWhyOpen] = useState(false);
  const steps = useMemo(() => stepsFor(plan.root, ids), [plan, ids]);
  const cur = steps[steps.length - 1];
  const parent = steps[steps.length - 2];
  const scene = useMemo(
    () => buildScene(steps, { meHand: ctx.meHand, oppHand: ctx.oppHand, meDist: ctx.meDist, oppDist: ctx.oppDist }),
    [steps, ctx.meHand, ctx.oppHand, ctx.meDist, ctx.oppDist],
  );
  const reach = useMemo(() => courtReach(ctx.meDist, ctx.oppDist, plan.root), [plan, ctx.meDist, ctx.oppDist]);
  const showPlan = (i: number) => { setPi(i); setIds([plans[i].root.id]); };
  const goTo = (id: string) => setIds([...ids, id]);
  const back = () => setIds(ids.length > 1 ? ids.slice(0, -1) : ids);
  const swap = (id: string) => setIds([...ids.slice(0, -1), id]);
  const restart = () => setIds([plan.root.id]);

  const siblings = cur.actor === 'opp' && parent && parent.next.length > 1 ? parent.next.filter((s) => s.id !== cur.id) : [];
  const nextStep = cur.next[0];
  const who = cur.actor === 'me' ? ctx.names.me : ctx.names.opp;
  const text = stripNumbers(cur.text, tileNumbers);
  const totalDepth = (() => { let d = steps.length; let s = cur; while (s.next.length) { s = s.next[0]; d++; } return d; })();
  const last = pi === plans.length - 1;
  const multi = plans.length > 1 || !!onMore;

  const card = (
    <div class="dialog" role="region" aria-label={plan.title}>
      <div class="pager">
        {multi && (
          <button type="button" class="icon-btn" onClick={() => showPlan(pi - 1)} disabled={pi === 0} aria-label={t('prevPlan')}><Chev dir="prev" /></button>
        )}
        <div class="pager-mid">
          {multi && <span class="pager-n">{t('planOf', { n: pi + 1, m: plans.length })} · {modeLabel(plan.mode)} · {serverLabel(plan.kind)}</span>}
          <b class="pager-title">{plan.title}</b>
        </div>
        {multi && (last && onMore
          ? <button type="button" class="icon-btn icon-btn--more" onClick={() => { onMore(); showPlan(Math.min(1, plans.length - 1)); }} aria-label={t('anotherIdea')} title={t('anotherIdea')}>↻</button>
          : <button type="button" class="icon-btn" onClick={() => showPlan(pi + 1)} disabled={last} aria-label={t('nextPlan')}><Chev dir="next" /></button>)}
      </div>

      <div class={`step step--${cur.actor}`} aria-live="polite">
        <div class="step-who">
          <span>{who}</span>
          <span class="step-meta">
            {cur.actor === 'opp' && cur.p !== undefined && cur.p < 1 && <span class="step-prob">{pct(cur.p)}</span>}
            <span>{spinLabel(cur.spin)}{cur.speed === 'fast' ? ` · ${t('fast')}` : cur.speed === 'slow' ? ` · ${t('slow')}` : ''}</span>
          </span>
        </div>
        <p class="step-text"><Typewriter key={`${plan.patternId}:${cur.id}:${ids.length}`} text={text} enabled={theme.typewriter && !reduced} /></p>
        {cur.move && <p class="step-move">👣 {cur.move.name}</p>}
        {siblings.length > 0 && (
          <div class="alts" role="group" aria-label={t('or')}>
            <span class="alts-label">{t('or')}</span>
            {siblings.map((s) => (
              <button type="button" key={s.id} class="alt" onClick={() => swap(s.id)}>
                <b>{pct(s.p ?? 0)}</b> <TileText text={stripNumbers(s.text, tileNumbers)} />
              </button>
            ))}
          </div>
        )}
      </div>

      <div class="step-nav">
        <button type="button" class="icon-btn" onClick={back} disabled={ids.length <= 1} aria-label={t('prevStep')}><Chev dir="prev" /></button>
        <span class="step-mid">
          <span class="step-count">{steps.length}/{totalDepth}</span>
          <button type="button" class="why-btn" aria-expanded={whyOpen} aria-controls="why-panel" onClick={() => setWhyOpen(!whyOpen)}>{t('why')}</button>
        </span>
        {nextStep
          ? <button type="button" class="icon-btn icon-btn--main" onClick={() => goTo(nextStep.id)} aria-label={t('nextStep')}><Chev dir="next" /></button>
          : <button type="button" class="icon-btn" onClick={restart} aria-label={t('restart')} title={t('restart')}>↺</button>}
      </div>

      {whyOpen && <WhyPanel plan={plan} cue={cur.cue ? stripNumbers(cur.cue, tileNumbers) : undefined} fact={cur.fact ? stripNumbers(cur.fact, tileNumbers) : undefined} />}
    </div>
  );

  return (
    <Stage
      court={<Court theme={theme} scene={scene} names={ctx.names} tileNumbers={tileNumbers} reduced={reduced} marks={marks} moveZone={cur.move?.zone} reach={reach} label={`${t('stepOf', { n: steps.length, m: totalDepth })}: ${text}`} />}
      card={card}
    />
  );
}
