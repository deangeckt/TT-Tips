// Every user-facing English string that lives in data (knowledge base + questionnaire).
// Used by the i18n test (every string must have a translation with the same placeholders)
// and by `npm run tt -- i18n` (lists what is missing).
import { optionsFor, QUESTIONS } from './questions.ts';
import type { KB, Step } from './types.ts';

export interface SrcString {
  en: string;
  where: string;
}

export function collectStrings(kb: KB): SrcString[] {
  const seen = new Map<string, SrcString>();
  const add = (en: string | undefined, where: string) => {
    if (en && en.trim() && !seen.has(en)) seen.set(en, { en, where });
  };
  const walk = (s: Step, pid: string) => {
    add(s.text, `pattern ${pid} step ${s.id} (${s.actor === 'me' ? 'my instruction' : 'their reply'})`);
    add(s.cue, `pattern ${pid} step ${s.id} cue`);
    add(s.fact, `pattern ${pid} step ${s.id} fact`);
    for (const t of s.p?.terms ?? []) add(t.why, `pattern ${pid} step ${s.id} likelihood reason`);
    for (const n of s.next ?? []) walk(n, pid);
  };
  for (const p of kb.patterns) {
    add(p.title, `pattern ${p.id} title`);
    add(p.summary, `pattern ${p.id} summary`);
    for (const t of p.terms) add(t.why, `pattern ${p.id} reason ("Why?")`);
    for (const [k, s] of Object.entries(p.slots ?? {})) for (const r of s.rules) add(r.why, `pattern ${p.id} slot ${k} reason`);
    walk(p.root, p.id);
  }
  for (const p of kb.principles) {
    add(p.text, `tip ${p.id} (${p.kind})`);
    for (const t of p.terms) add(t.why, `tip ${p.id} reason ("Why?")`);
  }
  for (const a of kb.adjustments) {
    for (const l of a.lines) add(l.text, `fix ${a.id} (${l.kind})`);
    add(a.suggest?.text, `fix ${a.id} profile suggestion`);
    for (const t of a.terms) add(t.why, `fix ${a.id} reason`);
  }
  for (const d of kb.drills) {
    add(d.title, `drill ${d.id} title`);
    d.steps.forEach((s, i) => add(s, `drill ${d.id} step ${i + 1}`));
  }
  for (const q of QUESTIONS) {
    add(q.label.me, `question ${q.id} (asked about me)`);
    add(q.label.opp, `question ${q.id} (asked about the opponent)`);
    add(q.help, `question ${q.id} help`);
    for (const kind of ['me', 'opp'] as const) for (const o of optionsFor(q, kind)) {
      add(o.label, `question ${q.id} option`);
      add(o.hint, `question ${q.id} option hint`);
    }
  }
  return [...seen.values()];
}

/** Placeholders that must survive translation unchanged ({to} may become {lto} in Hebrew). */
export function placeholders(s: string): string[] {
  return (s.match(/\{[a-z]+(?::[A-Za-z]+)?\}|\$[A-Za-z]+/g) ?? [])
    .map((p) => (p === '{lto}' ? '{to}' : p))
    .sort();
}
