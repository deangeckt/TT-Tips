import { describe, expect, it } from 'vitest';
import { fillHands, setLang } from '../src/engine/i18n.ts';

describe('handedness words', () => {
  it('names the opponent hand and the matchup from both hands', () => {
    setLang('he');
    expect(fillHands('מול {oppHand}, אל תעשה פוש ארוך', 'R', 'L')).toBe('מול שחקן שמאלי, אל תעשה פוש ארוך');
    expect(fillHands('מול {oppHand}', 'L', 'R')).toBe('מול שחקן ימני');
    expect(fillHands('{hands}.', 'L', 'R')).toBe('שמאלי מול ימני.');
    expect(fillHands('{hands}.', 'R', 'L')).toBe('ימני מול שמאלי.');
    // only my hand known (e.g. the playbook): the opponent is the other hand
    expect(fillHands('מול {oppHand}', 'L')).toBe('מול שחקן ימני');
    setLang('en');
    expect(fillHands('{OppHand} expects it.', 'R', 'L')).toBe('A left-hander expects it.');
    expect(fillHands('Against {oppHand}.')).toBe('Against an opposite-hander.');
  });
});
