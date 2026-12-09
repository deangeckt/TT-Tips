import type { ComponentChildren } from 'preact';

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
