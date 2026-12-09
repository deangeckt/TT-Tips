import { useEffect, useState } from 'preact/hooks';
import { TileText } from './ui.tsx';

/** Reveals text letter by letter; click to finish. Instant when disabled. Tile references "(7)" show as tiles. */
export function Typewriter({ text, enabled, cps = 55 }: { text: string; enabled: boolean; cps?: number }) {
  const [n, setN] = useState(enabled ? 0 : text.length);
  useEffect(() => {
    if (!enabled) { setN(text.length); return; }
    setN(0);
    const id = setInterval(() => setN((x) => {
      if (x >= text.length) { clearInterval(id); return x; }
      return x + 2;
    }), 2000 / cps);
    return () => clearInterval(id);
  }, [text, enabled, cps]);
  const done = n >= text.length;
  // never show half a tile reference such as "(7"
  const shown = done ? text : text.slice(0, n).replace(/\(\d?$/, '');
  return (
    <span class="typewriter" onClick={() => setN(text.length)} aria-label={text}>
      <span aria-hidden="true"><TileText text={shown} /></span>
      {!done && <span class="typewriter-rest" aria-hidden="true">{text.slice(shown.length)}</span>}
    </span>
  );
}
