# How the knowledge base works (and how to add to it)

The app's tactical knowledge lives in `src/knowledge/` as typed TypeScript data. There is no model file and no server: the engine in `src/engine/` scores this data against two profiles, me and the opponent.

| File | What it holds |
|---|---|
| `patterns/serve.ts`, `receive.ts`, `rally.ts` | **Plays**: branching, step-by-step plans drawn on the table |
| `principles.ts` | **Tips**: "do" and "avoid" advice, shown under the plans |
| `adjustments.ts` | **Fixes** for the timeout card and the debrief ("they attack my serve" → …) |
| `drills.ts` | **Practice drills**, at least one per shot |
| `sources.ts` | Every source cited; `npm run sources` turns it into `docs/SOURCES.md` |
| `dsl.ts` | Small helpers (`me()`, `opp()`, `t()`) that build plain data |

The raw research notes these were written from are in `docs/research/`.

## 1. Features: what the engine knows about a matchup

`buildFeatures(me, opp)` turns the two questionnaires into a flat map of numbers in [0, 1]. Keys are typed (`FeatureKey` in `src/engine/types.ts`), so a typo fails `tsc`.

- **Per player** (`me.` or `opp.`):
  - `hand.R|L`, `grip.shake|pen|penRPB`
  - `fh.inv|sp|lp|lpOX|anti|none`, `bh.…`
  - `pipsAny`, `lpAny`, `antiAny`, `spAny`, `oddAny`, `twiddles`, `combo`
  - `style.looper|fhAttacker|blocker|pipsHitter|allround|chopper|pusher`
  - `strong.<shot>`, `weak.<shot>`, `weakBH`, `weakFH`, `strongBH`, `strongFH`
  - `zoneWeak.FH|MID|BH|S|HL|L`
  - `serve.<type>`, `serveShortAny`, `serveLongAny`
  - `recv.pushLong|drop|bhBanana|fhFlick`, `recvAggressive`, `recvPassive`
  - `dist.close|mid|far`, `mob.slow|fast`, `height.tall|short`
  - `temper.impatient|steady|nervous|adjuster`
  - `lvl.*`
- **Pair:** `pair.oppHand` (opposite hands), `pair.sameHand`, `pair.levelGap`, `pair.meRvsL`, `pair.meLvsR`.

**An unanswered question means the feature is absent, not 0.** A twiddler's pips features are fuzzy 0.5 on both wings.

## 2. Expressions and gates

```ts
type Expr = FeatureKey | boolean | { all: Expr[] } | { any: Expr[] } | { not: Expr }
          | { f: FeatureKey; gte?: number; lte?: number } | { unknown: FeatureKey };
```

- **Combining:** `all` takes the min and `any` takes the max. Unknown values propagate.
- **`requires`:** the item is eligible only if the value is ≥ 0.5. Unknown **fails**, so the item is not used on a guess.
- **`excludes`:** the item is blocked if the value is ≥ 0.5. Unknown **passes**.

## 3. Scoring scale

Every pattern, tip and opponent branch has `base` plus `terms`:

```
s = base + Σ w · value(when)      for each term whose `when` fires
```

- **Scale:** 1–4, where **3 is neutral**.
- **Term weights:** usually ±0.3 to ±1.5. Keep the total positive weight a single item can collect at or below about 6.
- **Explanation:** each term's `why` is the text of the collapsed "Why?" panel, so write it as a plain reason (e.g. `'{opp} is weak in BH topspin rallies.'`). `{opp}` and `{me}` are replaced with names.
- **Rule-score to prior:** `m0 = 0.2 + 0.6·σ((s−3)/2)`. Feedback then moves it (see `src/engine/learning.ts`).
- **Execution channel:** don't add a `me.weak.X` term to a pattern whose `skills` include X. My weaknesses are already handled there, and the validator rejects the double count.

## 4. Adding a play (pattern)

```ts
{
  id: 'ral-open-topspin', kind: 'rally', title: 'Three steady topspins',
  summary: 'Don\'t out-push a pusher. Open with a safe loop and keep the topspin coming.',
  tags: ['rally', 'topspin', 'consistency'],           // used for diversity and adjustments
  skills: ['fhLoopBs', 'fhRally'],                      // shots I need: drive E (can I execute it?) and drills
  difficulty: 1, base: 2.6, src: ['lodziak-top10'],
  requires: { any: ['opp.style.pusher', 'opp.weak.fhRally'] },
  excludes: 'opp.style.chopper',
  terms: [ t('opp.style.pusher', 1.5, 'Most pushers handle topspin rallies poorly.', 'lodziak-top10') ],
  root: me('m1', 'loop', 'top', 'slow', 'opp.L.MID', 'Open with a steady, safe loop to {to}.', {
    next: [opp('o1', 'block', 'top', 'slow', 'me.L.BH', 'They block it to {to}.', {
      next: [me('m2', 'loop', 'top', 'med', 'opp.L.$weakLane', 'Second topspin to {to}.')],
    })],
  }),
}
```

**Zone refs** are relative to the player on that side: `side.depth.lane`.

| Part | Values |
|---|---|
| `side` | `me` / `opp` |
| `depth` | `S` short, `HL` half-long, `L` long |
| `lane` | `FH` / `MID` (the elbow) / `BH` |

- Write lanes, never "crosscourt" or "down the line". The renderer works out direction and tile numbers for every hand combination, so a plan stays correct against a lefty.
- `{to}` in the text becomes e.g. "their short middle (elbow) (2)".

**Slots** fill in a value from the opponent's profile:

| Slot | Picks |
|---|---|
| `$weakLane` | their weaker wing |
| `$openLane` | the other side |
| `$strongLane` | their strong wing |
| `$pipsLane` / `$invLane` | for combination bats |
| `$myWing` | my better wing |

A pattern can define its own slots, e.g. `$spin`, with `slots: { spin: { rules: [{ when, value, why }], default } }`. A slot's `why` appears in the explanation as "Target: …".

**Tree rules** (enforced by `npm run lint:kb`):
- Actors alternate, starting with me.
- Each of my steps has at most 3 opponent replies, and each reply has at most 1 follow-up from me.
- My steps land on `opp.*`; their replies land on `me.*`.
- Opponent replies use `p` (likelihood, same 1–4 scale, plus optional terms). The UI shows these as "likely 53%" and orders the branches.
- `move: 'me.close.BH'` draws a footwork arrow to a floor zone (`close|mid|far` × `FH|C|BH`).

## 5. Adding a tip (principle)

```ts
P({ id: 'avoid-strong-fh', kind: 'avoid', topic: 'strong-wing', base: 3.6,
    when: { all: ['opp.strongFH', { not: 'opp.strongBH' }] },
    text: 'Don\'t feed their forehand: it\'s their weapon.', because: '{opp}\'s forehand is the big threat.',
    avoid: ['opp.L.FH'],                                   // ✕ tiles on the table (target: [...] for ✓ tiles)
    forbid: { stroke: ['push', 'block', 'serve'], to: ['opp.L.FH', 'opp.HL.FH'] },
    src: ['hodges-threat'] })
```

- **Threshold:** a tip is shown when its score is ≥ 3.4.
- **Topics:** only one tip per `topic`, and at most 3 per topic family (the part before the first `-`, e.g. `lp-*`).
- **Rotation:** "Another idea" rotates close runners-up into view.
- **`forbid`:** guards against contradictions. Any plan with a step matching it is dropped, so the app never says "don't push to their forehand" next to a plan that does exactly that.
- **`universal: true`:** marks generic filler that is only used when nothing specific fires.

## 6. Adding a fix (adjustment) or a drill

- **Adjustments** fire on a timeout problem (`on.problem`), on a debrief reason (`on.reason`, e.g. `oppHandled`), or on the failed plan's tags.
  - They give 2–3 short `lines` in the coach's between-games format (serve / receive / rally / mind).
  - They can `boost` patterns or tags for the "next time, try" plans.
  - They can `suggest` a profile edit.
- **Drills** list the `shots` they train. Every shot in the catalogue must have at least one drill.

## 7. Sources

Add the source to `src/knowledge/sources.ts` first (`id`, `kind`, `author`, `title`, `url`, optional `note`), then cite its id in `src`. Run `npm run sources` to regenerate `docs/SOURCES.md`. A test checks the file is up to date.

## 8. Hebrew

All knowledge-base text is written in English and translated through `src/i18n/he.json`, a dictionary keyed by the exact English string. App labels (buttons, screens) live in `src/ui/i18n.ts`.

- After adding or changing any text, run `npm run tt -- i18n`. It lists every string with no Hebrew entry. `npm test` fails until each one is translated, with the same `{placeholders}`.
- Write Hebrew gender-neutral: infinitives for instructions ("להגיש קצר…"), plural or noun phrases for the opponent ("הם", "שלהם").
- Use the words players say at the club: קוצים (pips, never פיפסים), אחיזה סינית/יפנית (penhold, never אחיזת עט), פנדולום (masculine), פורהנד מפינת הבקהנד (step around, never לעקוף/עקיפה), שחקני עילית (elite players). Where players use the English term, add it in brackets: "פנדולום קצר (pendulum)", "אחיזה רגילה (shakehand)".
- No bare clauses after an instruction ("Counter-loop to {to}: their ball has little pace."). Say what it is: a reason with "because"/"so", or a purpose with "to" ("Their loop is slow, so you have time to hit it hard."). The same in Hebrew: "כי", "אז", "כדי".
- Keep numbers and study results out of instructions. Put them in the step's `fact` ("Elbow then corner won 68% of points at elite level."), which the app shows under "Why?", or in a tip's `because`.
- The elbow is named by the player's side in Hebrew: "לכיוון המרפק הימני שלך (8)" for a right-hander, "השמאלי" for a left-hander, plain "המרפק" when the hand is unknown.
- Zone names come from the engine. `{to}` gives "הבקהנד הארוך שלהם (9)" and `{lto}` gives "לבקהנד הארוך שלהם (9)". In English both read "their long BH (9)" / "to their long BH (9)".
- Try it: `npm run tt -- plan --me examples/profiles/me.json --opp examples/profiles/lp-blocker.json --lang he`.

## 9. Checks to run after any change

```bash
npm run lint:kb        # references, tree shapes, templates render with no {, $, undefined or NaN
npm run coverage:kb    # 2000 random matchups: no dead or dominant plays, kind mix, zero contradictions
npm run tt -- sim      # learning sanity: one bad match doesn't flip a clear favourite, three do
npm run tt -- i18n     # every string has a Hebrew translation
npm test               # unit + golden snapshots (update with `npx vitest run -u` after reviewing the diff)
npm run tt -- plan --me examples/profiles/me.json --opp examples/profiles/lp-blocker.json
```

`coverage` flags a play as **dead** if it is rarely shown even when eligible, and as **dominant** if it appears in more than 35% of all outputs. Fix a flag by adjusting `base`, gates or terms, not by loosening the limits.
