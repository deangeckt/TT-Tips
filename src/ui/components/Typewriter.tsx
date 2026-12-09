import { useEffect, useState } from 'preact/hooks';

/** Reveals text letter by letter; click to finish. Instant when disabled. */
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
  return (
    <span class="typewriter" onClick={() => setN(text.length)} aria-label={text}>
      <span aria-hidden="true">{text.slice(0, n)}</span>
      {!done && <span class="typewriter-rest" aria-hidden="true">{text.slice(n)}</span>}
    </span>
  );
}
