import type { ComponentChildren } from 'preact';
import type { TipOut } from '../../engine/types.ts';
import { SOURCES } from '../../knowledge/sources.ts';
import { t } from '../i18n.ts';
import { Chev, TileText } from './ui.tsx';

const srcById = new Map(SOURCES.map((s) => [s.id, s]));

/** One tip per card. `extra` (e.g. a quick question) is the last card. */
export function TipDeck({ tips, idx, onIdx, extra }: { tips: TipOut[]; idx: number; onIdx: (i: number) => void; extra?: ComponentChildren }) {
  const n = tips.length + (extra ? 1 : 0);
  const i = Math.min(idx, n - 1);
  const tip = tips[i];
  const srcs = tip ? tip.src.map((id) => srcById.get(id)).filter(Boolean) : [];
  return (
    <div class="dialog tipdeck">
      <div class="pager">
        <button type="button" class="icon-btn" onClick={() => onIdx(i - 1)} disabled={i === 0} aria-label={t('prevTip')}><Chev dir="prev" /></button>
        <div class="pager-mid"><span class="pager-n">{tip ? t('tipOf', { n: i + 1, m: tips.length }) : t('quickQuestion')}</span></div>
        <button type="button" class="icon-btn icon-btn--main" onClick={() => onIdx(i + 1)} disabled={i >= n - 1} aria-label={t('nextTip')}><Chev dir="next" /></button>
      </div>
      {tip ? (
        <div class={`tip tip--${tip.kind}`} aria-live="polite">
          <span class="tip-tag">{tip.kind === 'avoid' ? `✕ ${t('tipAvoid')}` : `✓ ${t('tipDo')}`}</span>
          <p class="tip-text"><TileText text={tip.text} /></p>
          {(tip.why.length > 0 || srcs.length > 0) && (
            <details class="why">
              <summary>{t('why')}</summary>
              <ul>{tip.why.slice(0, 2).map((w, k) => <li key={k}>{w.text}</li>)}</ul>
              {srcs.length > 0 && (
                <p class="why-small">{t('sources')}: {srcs.map((s, k) => <span key={s!.id}>{k > 0 && ', '}<a href={s!.url} target="_blank" rel="noopener noreferrer">{s!.author}</a></span>)}</p>
              )}
            </details>
          )}
        </div>
      ) : extra}
    </div>
  );
}
