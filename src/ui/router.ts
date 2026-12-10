import { useEffect, useState } from 'preact/hooks';

export type Route =
  | { name: 'home' }
  | { name: 'profile'; id: string | 'new'; kind: 'me' | 'opp' }
  | { name: 'match'; oppId: string }
  | { name: 'timeout'; oppId: string }
  | { name: 'debrief'; matchId: string }
  /** past matches against one opponent; with matchId + patternId, one plan from that match on the table */
  | { name: 'history'; oppId: string; matchId?: string; patternId?: string }
  | { name: 'practice' }
  | { name: 'playbook' }
  | { name: 'settings' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  switch (parts[0]) {
    case 'me': return { name: 'profile', id: parts[1] ?? 'new', kind: 'me' };
    case 'opp': return { name: 'profile', id: parts[1] ?? 'new', kind: 'opp' };
    case 'vs': return parts[2] === 'timeout' ? { name: 'timeout', oppId: parts[1] } : { name: 'match', oppId: parts[1] };
    case 'debrief': return { name: 'debrief', matchId: parts[1] };
    case 'h': return { name: 'history', oppId: parts[1], matchId: parts[2], patternId: parts[3] };
    case 'practice': return { name: 'practice' };
    case 'playbook': return { name: 'playbook' };
    case 'settings': return { name: 'settings' };
    default: return { name: 'home' };
  }
}

export const href = (path: string): string => `#/${path.replace(/^\//, '')}`;

export function go(path: string): void {
  location.hash = href(path);
}

// The previous screen, so an in-app "Back" can be a real step back (and the phone's back button then agrees).
let curHash = typeof location === 'undefined' ? '' : location.hash;
let prevHash: string | undefined;
if (typeof window !== 'undefined') {
  window.addEventListener('hashchange', () => { prevHash = curHash; curHash = location.hash; });
}

/** Change the address without a new history entry or a re-render (e.g. which match is open in a list). */
export function replacePath(path: string): void {
  history.replaceState(history.state, '', href(path));
  curHash = href(path);
}

/** Back to `path`: a real history step when that is where we came from, otherwise a jump that replaces this entry. */
export function back(path: string): void {
  if (prevHash === href(path)) history.back();
  else location.replace(href(path));
}

export function useRoute(): Route {
  const [r, setR] = useState(() => parseHash(location.hash));
  useEffect(() => {
    const on = () => {
      setR(parseHash(location.hash));
      window.scrollTo(0, 0);
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);
  return r;
}
