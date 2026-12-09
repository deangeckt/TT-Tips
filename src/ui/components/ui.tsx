import type { ComponentChildren, JSX } from 'preact';

export const stripNumbers = (s: string, show: boolean): string => (show ? s : s.replace(/ \(\d\)/g, ''));

export function Chip(props: { on?: boolean; onClick?: () => void; children: ComponentChildren; title?: string; kind?: string }) {
  return (
    <button type="button" class={`chip${props.on ? ' chip--on' : ''}${props.kind ? ` chip--${props.kind}` : ''}`} aria-pressed={props.on} onClick={props.onClick} title={props.title}>
      {props.children}
    </button>
  );
}

export function Section({ title, children, right }: { title: string; children: ComponentChildren; right?: ComponentChildren }) {
  return (
    <section class="section">
      <header class="section-head"><h2>{title}</h2>{right}</header>
      {children}
    </section>
  );
}

/** Direction-aware chevron: "prev" points to the start side (left in LTR, right in RTL). */
export function Chev({ dir }: { dir: 'prev' | 'next' }) {
  return (
    <svg class="chev" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d={dir === 'prev' ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'} fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  );
}

export const pct = (x: number): string => `${Math.round(100 * x)}%`;

/** Text where tile references like "(7)" are drawn as little table tiles, matching the numbers on the court. */
export function TileText({ text }: { text: string }) {
  const parts = text.split(/\((\d)\)/);
  const out: (string | JSX.Element)[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i % 2 === 0) { out.push(parts[i]); continue; }
    // keep "(7)." together, so the full stop never wraps onto a line of its own
    const punct = /^[.,:;!?)]+/.exec(parts[i + 1] ?? '')?.[0] ?? '';
    if (punct) parts[i + 1] = parts[i + 1].slice(punct.length);
    out.push(<span key={i} class="nowrap"><span class="tile-ref">{parts[i]}</span>{punct}</span>);
  }
  return <>{out}</>;
}
