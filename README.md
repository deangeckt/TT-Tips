# TT-Tips

A table tennis tactics coach that runs in the browser, on phone or PC, in Hebrew (the default) or English.

**Open it:** https://deangeckt.github.io/TT-Tips/ (works offline after the first visit; on a phone, "Add to Home screen" installs it).

You answer a few questions about yourself and about an opponent. TT-Tips then draws a short game plan on the table, step by step, with the opponent's likely replies. It also gives a handful of tips, one per card.

- **Plan:** a "best bet" on your own serve, always first, plus more ideas to try (a second best bet when another kind of plan scores higher). Each plan says who serves. If you know the opponent's favourite serve, the plans for receiving start with it. Each step shows who hits, where to and with what spin. The opponent's other likely replies sit one tap away, and a collapsed "Why?" explains each choice and cites its sources.
- **Timeout:** tap what's going wrong to get two or three quick fixes. Back on the plan screen, the plans are adjusted to match.
- **Match over:** rate every plan you saw with one tap. TT-Tips learns what works for you against this opponent and suggests what to start with next time: what worked stays ("keep doing"), on top of fresh ideas.
- **History:** after a first match, tapping an opponent shows your past matches against them (read-only): the result, your note, and how each plan went. Tap a plan to see it on the table again.
- **Training plan:** on the home page, drills for your weak shots and for the shots you couldn't execute in matches. It updates after every match.

All data stays on the device (localStorage), and the app works offline as a PWA. Back it up from Settings → More settings.

## Run it

```bash
npm install
npm run new        # http://localhost:5180: an empty app, exactly what a new user sees
npm run mock       # http://localhost:5181: you plus 11 example opponents and 2 past matches (src/mock/mock.ts)
npm run dev        # http://localhost:5173: your own data, kept between runs
npm test
npm run build      # static site in dist/ (never includes the mock data)
```

`new` and `mock` are test sandboxes. Each keeps its own storage, apart from your `dev` data, and starts over every time the server starts; reloading the page keeps your progress. A dashed **NEW** or **MOCK** tag in the top bar shows which one you are in. To run the new-user flow again, stop the server (Ctrl+C) and start it again.

A new user picks a look first, then answers the questions about themselves, then lands on the home page to add opponents.

## Try the engine from the command line

```bash
npm run tt -- plan --me examples/profiles/me.json --opp examples/profiles/lp-blocker.json
npm run tt -- plan --me examples/profiles/me.json --opp examples/profiles/chopper.json --lang he
npm run tt -- coverage --n 2000   # variety and contradiction checks over random matchups
npm run tt -- sim                 # how the learning reacts to feedback
```

The CLI prints the same plans as the app, with an ASCII table using the same tile numbers (1–9 per side).

## How it works

- `src/engine`: a deterministic rule engine. Profiles become features. Plays, tips and fixes are scored with explainable weighted terms. The scores are then tuned by light Bayesian learning, replayed from your match feedback: "can I execute it" × "does it beat them".
- `src/knowledge`: the tactics, all sourced from coaches, papers and forums (see [docs/SOURCES.md](docs/SOURCES.md)). [docs/KNOWLEDGE.md](docs/KNOWLEDGE.md) explains how to add a play or a tip.
- `src/i18n/he.json` holds the Hebrew for all knowledge-base text, and `src/ui/i18n.ts` the app's labels.
- `src/ui`: a Preact app with three looks: Retro handheld, Pro Arena and Coach's board.

## Deploy

`.github/workflows/deploy.yml` runs the tests and knowledge checks and builds the site. On a push to `main`, it then publishes to GitHub Pages; set the repository's Pages source to "GitHub Actions".
