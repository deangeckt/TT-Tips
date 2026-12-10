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

/**
 * Handedness words for opposite-handed advice, from the two players' hands:
 * {oppHand}/{OppHand} → "a left-hander" / "שחקן שמאלי"; {hands} → "Right-hander vs left-hander" / "ימני מול שמאלי".
 * This advice only applies when the hands differ, so a missing hand is the other one's opposite.
 */
export function fillHands(t: string, me?: 'R' | 'L', opp?: 'R' | 'L'): string {
  if (!/\{(oppHand|OppHand|hands)\}/.test(t)) return t;
  const other = (h?: 'R' | 'L') => (h === 'R' ? 'L' : h === 'L' ? 'R' : undefined);
  const o = opp ?? other(me);
  const m = me ?? other(o);
  const oh = o === 'L' ? L('a left-hander', 'שחקן שמאלי') : o === 'R' ? L('a right-hander', 'שחקן ימני') : L('an opposite-hander', 'שחקן ביד הפוכה');
  const hands = m && o && m !== o
    ? (m === 'R' ? L('Right-hander vs left-hander', 'ימני מול שמאלי') : L('Left-hander vs right-hander', 'שמאלי מול ימני'))
    : L('Opposite-handed', 'ידיים הפוכות');
  return t
    .replace(/\{oppHand\}/g, oh)
    .replace(/\{OppHand\}/g, oh.charAt(0).toUpperCase() + oh.slice(1))
    .replace(/\{hands\}/g, hands);
}

/** Hebrew "to X" for a phrase that starts with the article ה: "הבקהנד" → "לבקהנד". */
export const heTo = (phrase: string): string => (phrase.startsWith('ה') ? `ל${phrase.slice(1)}` : `ל${phrase}`);
