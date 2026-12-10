import { useEffect } from 'preact/hooks';
import { href, useRoute } from './router.ts';
import { SANDBOX, update, useDb } from './store.ts';
import { useTheme } from './themes/index.ts';
import { applyLang, DEFAULT_LANG, t } from './i18n.ts';
import { DebriefScreen } from './screens/Debrief.tsx';
import { HistoryScreen } from './screens/History.tsx';
import { Home } from './screens/Home.tsx';
import { PracticeScreen } from './screens/Practice.tsx';
import { MatchScreen } from './screens/Match.tsx';
import { Playbook } from './screens/Playbook.tsx';
import { SettingsScreen } from './screens/Settings.tsx';
import { TimeoutScreen } from './screens/Timeout.tsx';
import { Wizard } from './screens/Wizard.tsx';

export function App() {
  const route = useRoute();
  const db = useDb();
  const lang = db.settings.lang ?? DEFAULT_LANG;
  // set the language before any screen builds text (plans are computed during render)
  applyLang(lang);
  // load the active theme everywhere: its CSS styles the whole app, not just the court
  useTheme(db.settings.theme);
  useEffect(() => {
    const el = document.documentElement;
    el.dataset.theme = db.settings.theme;
    el.lang = lang;
    el.dir = lang === 'he' ? 'rtl' : 'ltr';
  }, [db.settings.theme, lang]);

  let screen;
  switch (route.name) {
    case 'profile': screen = <Wizard key={`${route.kind}:${route.id}`} id={route.id} kind={route.kind} />; break;
    case 'match': screen = <MatchScreen key={`${route.oppId}:${lang}`} oppId={route.oppId} />; break;
    case 'timeout': screen = <TimeoutScreen key={`${route.oppId}:${lang}`} oppId={route.oppId} />; break;
    case 'debrief': screen = <DebriefScreen key={`${route.matchId}:${lang}`} matchId={route.matchId} />; break;
    case 'history': screen = <HistoryScreen key={`${route.oppId}:${route.matchId}:${route.patternId}:${lang}`} {...route} />; break;
    case 'practice': screen = <PracticeScreen key={lang} />; break;
    case 'playbook': screen = <Playbook key={lang} />; break;
    case 'settings': screen = <SettingsScreen />; break;
    default: screen = <Home />;
  }
  const toggleLang = () => update((d) => ({ ...d, settings: { ...d.settings, lang: lang === 'he' ? 'en' : 'he' } }));

  return (
    <div class="app">
      <header class="topbar">
        <a class="brand" href={href('')} aria-label={t('home')}>
          <svg viewBox="0 0 32 32" width="26" height="26" aria-hidden="true" class="brand-logo">
            <circle cx="13" cy="13" r="10" class="logo-blade" />
            <rect x="19" y="19" width="5" height="11" rx="2" transform="rotate(-45 21.5 24.5)" class="logo-handle" />
            <circle cx="26" cy="7" r="3.2" class="logo-ball" />
          </svg>
          <span>TT-Tips</span>
        </a>
        {SANDBOX && <span class="sandbox-tag" title="npm run new / npm run mock: test data, reset on every server start">{SANDBOX}</span>}
        <nav class="topnav">
          <button type="button" class="topnav-btn" onClick={toggleLang} aria-label={t('switchLangLabel')} lang={lang === 'he' ? 'en' : 'he'}>{t('switchLang')}</button>
          <a class="topnav-btn topnav-icon" href={href('settings')} aria-label={t('settings')} title={t('settings')} aria-current={route.name === 'settings' ? 'page' : undefined}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.5 7.5 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.6 7.6 0 0 0-1.7-1l-.4-2.6h-4l-.4 2.6a7.6 7.6 0 0 0-1.7 1l-2.5-1-2 3.5L4.6 11a7.5 7.5 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.6 7.6 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.6 7.6 0 0 0 1.7-1l2.5 1 2-3.5L19.4 13ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z" /></svg>
          </a>
        </nav>
      </header>
      <main class="main">{screen}</main>
    </div>
  );
}
