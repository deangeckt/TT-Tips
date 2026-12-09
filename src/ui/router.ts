import { useEffect, useState } from 'preact/hooks';

export type Route =
  | { name: 'home' }
  | { name: 'profile'; id: string | 'new'; kind: 'me' | 'opp' }
  | { name: 'match'; oppId: string }
  | { name: 'timeout'; oppId: string }
  | { name: 'debrief'; matchId: string }
  | { name: 'playbook' }
  | { name: 'settings' };

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  switch (parts[0]) {
    case 'me': return { name: 'profile', id: parts[1] ?? 'new', kind: 'me' };
    case 'opp': return { name: 'profile', id: parts[1] ?? 'new', kind: 'opp' };
    case 'vs': return parts[2] === 'timeout' ? { name: 'timeout', oppId: parts[1] } : { name: 'match', oppId: parts[1] };
    case 'debrief': return { name: 'debrief', matchId: parts[1] };
    case 'playbook': return { name: 'playbook' };
    case 'settings': return { name: 'settings' };
    default: return { name: 'home' };
  }
}

export const href = (path: string): string => `#/${path.replace(/^\//, '')}`;

export function go(path: string): void {
  location.hash = href(path);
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
