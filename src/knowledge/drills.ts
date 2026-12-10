import type { Drill } from '../engine/types.ts';

export const DRILLS: Drill[] = [
  {
    id: 'drill-loop-bs-fh', shots: ['fhLoopBs'], title: 'Forehand loop vs backspin (fixed → random)', minutes: 15,
    steps: [
      'You serve short backspin; partner pushes long to a fixed spot (your FH).',
      'Loop, then play the point out.',
      'Progress to 2 spots, then random placement. Add multiball backspin feeds for volume.',
    ],
    src: ['hodges-loop-drills'],
  },
  {
    id: 'drill-loop-bs-bh', shots: ['bhLoopBs'], title: 'Backhand loop vs the deep push (4th ball)', minutes: 12,
    steps: [
      'Partner serves short; you receive short.',
      'Partner pushes deep to your backhand; backhand-loop it to their elbow.',
      'Progress: partner varies the push between your BH and the elbow.',
    ],
    src: ['hodges-loop-drills'],
  },
  {
    id: 'drill-block', shots: ['fhBlock', 'bhBlock'], title: 'Blocking footwork', minutes: 10,
    steps: [
      'Partner loops to varied spots on your backhand half; step and block with one basic stroke.',
      'Semi-random: every 4th ball goes wide to your forehand.',
    ],
    src: ['hodges-block-footwork'],
  },
  {
    id: 'drill-falkenberg', shots: ['footwork', 'fhRally'], title: '3-point footwork (the "Falkenberg")', minutes: 10,
    steps: ['Backhand from the BH corner → step-around forehand from the BH corner → forehand from the wide FH. Repeat.'],
    src: ['hodges-step-around'],
  },
  {
    id: 'drill-counter', shots: ['fhCounter', 'bhCounter'], title: 'Counter-hitting (contra), then topspin', minutes: 10,
    steps: [
      'FH–FH counter-hit crosscourt: flat, firm drives with little spin, close to the table.',
      'Then BH–BH counter-hit, then one player switches to the elbow every 4th ball.',
      'Finish with topspin: one counter-hit, then topspin, keeping the same rhythm.',
    ],
    src: ['hodges-elbow-drill'],
  },
  {
    id: 'drill-elbow', shots: ['footwork', 'bhRally', 'fhRally'], title: 'The elbow drill', minutes: 10,
    steps: [
      'Partner plays everything to your backhand.',
      'You rotate your targets: their two corners and their elbow.',
      'Switch roles. Being jammed teaches the elbow from both sides.',
    ],
    src: ['hodges-elbow-drill'],
  },
  {
    id: 'drill-push-short', shots: ['shortPush'], title: 'Short-push accuracy (3×3 targets)', minutes: 10,
    steps: [
      'Multiball short backspin feeds.',
      'Drop each ball into a called target on the short row of the 3×3 grid; it should bounce twice.',
      'Then play serve → short push → both push long, and play it out.',
    ],
    src: ['hodges-push-short'],
  },
  {
    id: 'drill-push-long', shots: ['longPush'], title: 'Quick, heavy, deep push to the corners', minutes: 10,
    steps: [
      'Push rally where every ball must land in the last third of the table.',
      'Change direction late: wide BH, then wide FH.',
      'Partner loops any ball that lands short; you counter-topspin it.',
    ],
    src: ['hodges-vary-receive'],
  },
  {
    id: 'drill-flick', shots: ['fhFlick', 'bhBanana'], title: 'Flick vs short heavy backspin', minutes: 10,
    steps: [
      'Partner serves low, short, heavy backspin from a box of balls.',
      'Open the racket a LOT and contact at the top of the bounce.',
      'Mix in no-spin serves to practise choosing between flick and push.',
    ],
    src: ['hodges-flick'],
  },
  {
    id: 'drill-serve-pairs', shots: ['serve'], title: 'Serve pairs to target tiles', minutes: 15,
    steps: [
      '20 serves alternating heavy backspin and no-spin with the SAME motion.',
      'Aim at tiles 1–3 (short) with the 2nd bounce on the table.',
      'Then 10 fast long serves to the elbow and the BH corner.',
    ],
    src: ['hodges-serve-mistakes', 'lodziak-serve-combos'],
  },
  {
    id: 'drill-3rd-ball', shots: ['serve', 'fhLoopBs'], title: 'Serve + 3rd ball patterns', minutes: 15,
    steps: [
      'Pick one plan from the app.',
      'Serve as it says; the partner returns the most likely reply; execute the 3rd ball.',
      'Then partner chooses freely among the plan\'s branches.',
    ],
    src: ['mcafee-5ball', 'hodges-5ball'],
  },
  {
    id: 'drill-smash', shots: ['smash'], title: 'Kill the high ball', minutes: 8,
    steps: ['Multiball high balls and floats (like a pips float).', 'Kill to called corners. Short backswing, full follow-through.'],
    src: ['ett-tactical'],
  },
  {
    id: 'drill-chop', shots: ['chop'], title: 'Chop vs slow loops', minutes: 10,
    steps: ['Partner slow-loops to both corners; chop back deep.', 'Vary chop spin: heavy, then light.'],
    src: ['hodges-choppers'],
  },
  {
    id: 'drill-fh-rally', shots: ['fhRally'], title: 'Forehand counter-loop crosscourt → line', minutes: 10,
    steps: ['FH–FH topspin crosscourt.', 'On a call, switch down the line off a ball you can attack firmly.'],
    src: ['hodges-down-line', 'ps-direction'],
  },
  {
    id: 'drill-bh-rally', shots: ['bhRally'], title: 'Backhand topspin rally with a switch', minutes: 10,
    steps: ['BH–BH topspin.', 'Every 4th ball, switch down the line or to the elbow.'],
    src: ['zhou2022', 'hodges-elbow-drill'],
  },
  {
    id: 'drill-receive-vary', shots: ['shortPush', 'longPush', 'bhBanana'], title: 'Receive variation game', minutes: 12,
    steps: [
      'Partner serves short.',
      'You must use a different receive each time: drop, long push, flick.',
      'The partner scores a point every time they predicted your receive.',
    ],
    src: ['hodges-receive-mistakes', 'hodges-vary-receive'],
  },
  {
    id: 'drill-pressure', shots: ['serve'], title: 'Pressure: one-game "top table" ladder', minutes: 20,
    steps: ['Play single games to 11 for a ladder position; start each game at 7–7 or 9–9 to practise deciding points.'],
    src: ['lodziak-deciding'],
  },
];
