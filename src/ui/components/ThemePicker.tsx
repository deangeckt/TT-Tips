import { useMemo } from 'preact/hooks';
import { buildScene } from '../../engine/scene.ts';
import type { ThemeId } from '../../store/storage.ts';
import { Court, courtReach } from '../court/Court.tsx';
import { t, themeText } from '../i18n.ts';
import { useTheme } from '../themes/index.ts';
import { THEME_META } from '../themes/types.ts';

/** A small live table in the given look (the theme CSS is scoped by [data-theme], so it applies to this subtree only). */
function ThemePreview({ id, label }: { id: ThemeId; label: string }) {
  const theme = useTheme(id);
  const scene = useMemo(() => buildScene([], { meHand: 'R', oppHand: 'R' }), []);
  return (
    <span class="theme-preview" data-theme={id} aria-hidden="true">
      {theme && <Court theme={theme} scene={scene} names={{ me: t('you'), opp: t('defaultOpp', { n: '' }).trim() }}
        tileNumbers={false} reduced reach={courtReach()} label={label} />}
    </span>
  );
}

export function ThemePicker({ value, onPick }: { value: ThemeId; onPick: (id: ThemeId) => void }) {
  return (
    <div class="theme-picks" role="radiogroup">
      {THEME_META.map((m) => {
        const tt = themeText(m.id, m.name, m.blurb);
        const on = value === m.id;
        return (
          <button type="button" key={m.id} role="radio" aria-checked={on} class={`theme-pick${on ? ' theme-pick--on' : ''}`} onClick={() => onPick(m.id)}>
            <ThemePreview id={m.id} label={tt.name} />
            <b>{tt.name}</b>
            <small>{tt.blurb}</small>
          </button>
        );
      })}
    </div>
  );
}
