import { profileSummary } from '../../engine/questions.ts';
import type { Profile } from '../../engine/types.ts';
import { headToHead, needsBackup } from '../../store/storage.ts';
import { loadDemo } from '../demo.ts';
import { t } from '../i18n.ts';
import { href } from '../router.ts';
import { myProfile, useDb } from '../store.ts';

function OppCard({ p }: { p: Profile }) {
  const db = useDb();
  const h2h = headToHead(db, p.id);
  // keep cards short: hand, the unusual rubber, the style
  const summary = profileSummary(p.answers);
  return (
    <article class="opp-card" style={p.color ? { '--card-accent': p.color } : undefined}>
      <a class="opp-main" href={href(`vs/${p.id}`)}>
        <span class="opp-name">{p.name}</span>
        <span class="opp-sum">{summary.length ? summary.join(' · ') : t('notMuchKnown')}</span>
        {h2h.played > 0 && <span class="opp-h2h">{t('record', { w: h2h.won, l: h2h.lost })}</span>}
      </a>
      <a class="opp-edit icon-btn" href={href(`opp/${p.id}`)} aria-label={`${t('edit')}: ${p.name}`} title={t('edit')}>✎</a>
    </article>
  );
}

export function Home() {
  const db = useDb();
  const me = myProfile(db);
  const opps = db.profiles.filter((p) => p.kind === 'opp').sort((a, b) => b.updatedAt - a.updatedAt || a.name.localeCompare(b.name));

  if (!me) {
    return (
      <div class="screen home">
        <section class="hero">
          <h1>{t('heroTitle')}</h1>
          <p>{t('heroText')}</p>
          <a class="btn btn--big" href={href('me')}>{t('start')}</a>
          <button type="button" class="linkish" onClick={loadDemo}>{t('tryDemo')}</button>
        </section>
      </div>
    );
  }

  return (
    <div class="screen home">
      {needsBackup(db, Date.now()) && (
        <p class="banner" role="status">{t('backupBanner')} <a href={href('settings')}>{t('backupNow')}</a></p>
      )}
      <header class="section-head">
        <h1>{t('opponents')}</h1>
        <a class="btn btn--small" href={href('opp/new')}>{t('addOpp')}</a>
      </header>
      {opps.length === 0 ? (
        <div class="empty">
          <p>{t('emptyOpps')}</p>
          <button type="button" class="linkish" onClick={loadDemo}>{t('loadDemo')}</button>
        </div>
      ) : (
        <div class="opp-list">{opps.map((p) => <OppCard key={p.id} p={p} />)}</div>
      )}
      <nav class="home-links">
        <a href={href(`me/${me.id}`)}>{t('myProfile')}</a>
        <a href={href('playbook')}>{t('allPlays')}</a>
      </nav>
    </div>
  );
}
