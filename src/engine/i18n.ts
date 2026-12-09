// Language for engine-made text. English is the source; other languages translate
// knowledge-base strings through a dictionary keyed by the exact English text
// (falls back to English), and code-built phrases through L(en, he).
// A module-level setting keeps the engine API unchanged; it is not random state,
// so outputs stay deterministic for a given language.

export type Lang = 'en' | 'he';

let current: Lang = 'en';
let dict: Record<string, string> = {};

export function setLang(lang: Lang, dictionary: Record<string, string> = {}): void {
  current = lang;
  dict = lang === 'en' ? {} : dictionary;
}

export const getLang = (): Lang => current;

/** Translate an English knowledge-base string or template. */
export const tr = (en: string): string => (current === 'en' ? en : dict[en] ?? en);

/** Pick a code-built phrase per language. */
export const L = <T>(en: T, he: T): T => (current === 'he' ? he : en);

/** Hebrew "to X" for a phrase that starts with the article ה: "הבקהנד" → "לבקהנד". */
export const heTo = (phrase: string): string => (phrase.startsWith('ה') ? `ל${phrase.slice(1)}` : `ל${phrase}`);
