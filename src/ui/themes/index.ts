import { useEffect, useState } from 'preact/hooks';
import type { ThemeId } from '../../store/storage.ts';
import type { Theme } from './types.ts';

const LOADERS: Record<ThemeId, () => Promise<{ theme: Theme }>> = {
  retro: () => import('./retro/index.tsx'),
  arena: () => import('./arena/index.tsx'),
  board: () => import('./board/index.tsx'),
};

const cache = new Map<ThemeId, Theme>();

export function useTheme(id: ThemeId): Theme | undefined {
  const [t, setT] = useState<Theme | undefined>(() => cache.get(id));
  useEffect(() => {
    let alive = true;
    const hit = cache.get(id);
    if (hit) { setT(hit); return; }
    LOADERS[id]().then((m) => {
      cache.set(id, m.theme);
      if (alive) setT(m.theme);
    });
    return () => { alive = false; };
  }, [id]);
  return t?.id === id ? t : cache.get(id) ?? t;
}
