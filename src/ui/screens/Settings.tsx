import { useEffect, useState } from 'preact/hooks';
import { KB_VERSION, KNOWLEDGE } from '../../knowledge/index.ts';
import {
  emptyDb, exportJson, importJson, ImportError, requestPersistence, type Db, type Settings as S,
} from '../../store/storage.ts';
import { Chip, Section } from '../components/ui.tsx';
import { detectLang, sourceKindTitle, t, themeText } from '../i18n.ts';
import { update, useDb } from '../store.ts';
import { THEME_META } from '../themes/types.ts';

function download(db: Db) {
  const blob = new Blob([exportJson(db)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `tttips-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  update((d) => ({ ...d, lastBackupAt: Date.now() }));
}

export function SettingsScreen() {
  const db = useDb();
  const set = (patch: Partial<S>) => update((d) => ({ ...d, settings: { ...d.settings, ...patch } }));
  const [persisted, setPersisted] = useState<boolean>();
  const [pending, setPending] = useState<Db>();
  const [msg, setMsg] = useState<string>();
  const [confirmReset, setConfirmReset] = useState(false);
  useEffect(() => { requestPersistence().then(setPersisted); }, []);

  const onFile = async (e: Event) => {
    const f = (e.target as HTMLInputElement).files?.[0];
    (e.target as HTMLInputElement).value = '';
    if (!f) return;
    try {
      const d = importJson(await f.text());
      setPending(d);
      setMsg(t('backupHas', { p: d.profiles.length, m: d.matches.length, f: d.feedback.length }));
    } catch (err) {
      setMsg(err instanceof ImportError && lang === 'en' ? err.message : t('badFile'));
    }
  };
  const s = db.settings;
  const lang = s.lang ?? detectLang();

  return (
    <div class="screen settings narrow">
      <h1>{t('settings')}</h1>
      <Section title={t('language')}>
        <div class="chips chips--big">
          <Chip on={lang === 'he'} onClick={() => set({ lang: 'he' })}><span lang="he">עברית</span></Chip>
          <Chip on={lang === 'en'} onClick={() => set({ lang: 'en' })}><span lang="en">English</span></Chip>
        </div>
      </Section>

      <Section title={t('look')}>
        <div class="theme-picks">
          {THEME_META.map((m) => {
            const tt = themeText(m.id, m.name, m.blurb);
            return (
              <button type="button" key={m.id} class={`theme-pick theme-pick--${m.id}${s.theme === m.id ? ' theme-pick--on' : ''}`} aria-pressed={s.theme === m.id} onClick={() => set({ theme: m.id })}>
                <span class="theme-swatch" aria-hidden="true"><i /><i /><i /><i /></span>
                <b>{tt.name}</b>
                <small>{tt.blurb}</small>
              </button>
            );
          })}
        </div>
      </Section>

      <details class="more">
        <summary>{t('moreSettings')}</summary>
        <label class="toggle"><input type="checkbox" checked={s.tileNumbers} onChange={(e) => set({ tileNumbers: (e.target as HTMLInputElement).checked })} /> {t('tileNumbers')}</label>
        <div class="chips">
          <span class="hint">{t('animations')}:</span>
          {(['system', 'on', 'off'] as const).map((v) => (
            <Chip key={v} on={s.reducedMotion === v} onClick={() => set({ reducedMotion: v })}>
              {v === 'system' ? t('motionSystem') : v === 'on' ? t('motionOn') : t('motionOff')}
            </Chip>
          ))}
        </div>
        <label class="toggle"><input type="checkbox" checked={s.quickWizard} onChange={(e) => set({ quickWizard: (e.target as HTMLInputElement).checked })} /> {t('quickWizard')}</label>

        <Section title={t('yourData')}>
          <p>
            {t('dataLine', { p: db.profiles.length, m: db.matches.length, f: db.feedback.length })}
            {' '}{persisted === true ? t('persisted') : persisted === false ? t('notPersisted') : ''}
          </p>
          <p class="hint">{t('lastBackup', { d: db.lastBackupAt ? new Date(db.lastBackupAt).toLocaleDateString(lang === 'he' ? 'he-IL' : undefined) : t('never') })}</p>
          <div class="card-actions">
            <button type="button" class="btn" onClick={() => download(db)}>⬇ {t('exportBackup')}</button>
            <label class="btn btn--ghost">⬆ {t('importBackup')}<input type="file" accept="application/json,.json" hidden onChange={onFile} /></label>
            {confirmReset
              ? <button type="button" class="btn btn--danger" onClick={() => { update(() => ({ ...emptyDb(), settings: db.settings })); setConfirmReset(false); setMsg(t('deletedAll')); }}>{t('reallyDeleteAll')}</button>
              : <button type="button" class="btn btn--ghost" onClick={() => setConfirmReset(true)}>{t('deleteAll')}</button>}
          </div>
          {msg && <p class="banner" role="status">{msg}</p>}
          {pending && (
            <div class="card-actions">
              <button type="button" class="btn btn--danger" onClick={() => { update(() => pending); setPending(undefined); setMsg(t('restored')); }}>{t('replaceData')}</button>
              <button type="button" class="btn btn--ghost" onClick={() => { setPending(undefined); setMsg(undefined); }}>{t('cancel')}</button>
            </div>
          )}
        </Section>

        <Section title={t('sourcesTitle')}>
          <p>{t('sourcesText', { p: KNOWLEDGE.patterns.length, t: KNOWLEDGE.principles.length, a: KNOWLEDGE.adjustments.length, d: KNOWLEDGE.drills.length })} <span class="hint">v{KB_VERSION}</span></p>
          {(['coach', 'academic', 'forum', 'video', 'app'] as const).map((k) => {
            const ss = KNOWLEDGE.sources.filter((x) => x.kind === k);
            if (!ss.length) return null;
            return (
              <details key={k} class="sources">
                <summary>{sourceKindTitle(k)} ({ss.length})</summary>
                <ul>{ss.map((x) => <li key={x.id} dir="ltr"><a href={x.url} target="_blank" rel="noopener noreferrer">{x.title}</a> <span class="hint">{x.author}</span></li>)}</ul>
              </details>
            );
          })}
        </Section>
      </details>
    </div>
  );
}
