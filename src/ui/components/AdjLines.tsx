import { applySuggestion, type AdjLine, type ProfileSuggestion } from '../../engine/adjust.ts';
import type { Profile } from '../../engine/types.ts';
import { upsertProfile } from '../../store/storage.ts';
import { kindLabel, t } from '../i18n.ts';
import { TileText } from './ui.tsx';
import { update } from '../store.ts';

const KIND_ICON: Record<string, string> = { serve: '🏓', receive: '↩', rally: '⇄', mind: '🧠' };

/** One short card per change, in the coach's between-games format (serve / receive / rally / mind). */
export function AdjLines({ lines }: { lines: AdjLine[] }) {
  if (!lines.length) return null;
  return (
    <ul class="adj-lines">
      {lines.map((l, i) => (
        <li key={i} class={`adj adj--${l.kind}`}>
          <span class="adj-kind"><span aria-hidden="true">{KIND_ICON[l.kind] ?? '•'}</span> {kindLabel(l.kind)}</span>
          <span class="adj-text"><TileText text={l.text} /></span>
        </li>
      ))}
    </ul>
  );
}

export function Suggestions({ items, opp }: { items: ProfileSuggestion[]; opp: Profile }) {
  if (!items.length) return null;
  return (
    <div class="suggestions">
      {items.map((s) => (
        <div class="suggestion" key={s.adjId}>
          <span>{s.text}</span>
          <button type="button" class="btn btn--small btn--ghost" onClick={() => update((d) => upsertProfile(d, { ...opp, answers: applySuggestion(opp.answers, s), updatedAt: Date.now() }))}>
            {t('updateProfile')}
          </button>
        </div>
      ))}
    </div>
  );
}
