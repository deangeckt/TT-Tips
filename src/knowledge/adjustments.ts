import type { Adjustment, Problem } from '../engine/types.ts';

export const PROBLEMS: { id: Problem; label: string }[] = [
  { id: 'servesAttacked', label: 'They attack my serves' },
  { id: 'cantReadServe', label: 'I can\'t read / return their serve' },
  { id: 'pushedIntoLoop', label: 'I push long and they loop it' },
  { id: 'thirdBallMiss', label: 'I miss my 3rd-ball attack' },
  { id: 'attacksBlocked', label: 'My attacks get blocked back' },
  { id: 'outRallied', label: 'They win the topspin rallies' },
  { id: 'pipsConfuse', label: 'Their pips / anti confuse me' },
  { id: 'theyAttackFirst', label: 'They always attack first' },
  { id: 'jammedElbow', label: 'I\'m jammed / out of position' },
  { id: 'nerves', label: 'I\'m tight / nervous' },
  { id: 'theyChanged', label: 'They changed tactics' },
  { id: 'needIdeas', label: 'Nothing works: fresh ideas' },
];

const A = (a: Omit<Adjustment, 'base' | 'terms'> & Partial<Pick<Adjustment, 'base' | 'terms'>>): Adjustment => ({
  base: 3, terms: [], ...a,
});

export const ADJUSTMENTS: Adjustment[] = [
  // ---------- timeout problems ----------
  A({
    id: 'adj-serves-attacked', on: { problem: ['servesAttacked'], reason: ['oppHandled'], tags: ['shortServe'] },
    boost: { tags: { longServe: 1.5, halfLongServe: 1, noSpin: 0.8 } },
    lines: [
      { kind: 'serve', text: 'Serve long to the middle and backhand a few times. When they back off, go short again.' },
      { kind: 'serve', text: 'Try a short NO-spin serve, or serve from the middle angled short to their forehand.' },
    ],
    suggest: { field: 'shortReceive', add: 'bhBanana', text: 'They attack short serves. Add "BH flick" to their receive profile?' },
    src: ['hodges-tournament', 'hodges-problem-serves'],
  }),
  A({
    id: 'adj-flick-backspin', on: { problem: ['servesAttacked'] }, requires: 'opp.recvAggressive', base: 3.3,
    boost: { patterns: { 'srv-short-fh-touch': 1.5 }, tags: { noSpin: 1 } },
    lines: [{ kind: 'serve', text: 'They flick your heavy backspin: switch to short no-spin, or short to their forehand.' }],
    src: ['hodges-tournament'],
  }),
  A({
    id: 'adj-long-serve-looped', on: { reason: ['oppHandled'], tags: ['longServe'] },
    boost: { tags: { shortServe: 1.5, halfLongServe: 1 } },
    lines: [{ kind: 'serve', text: 'They loop your long serves. Keep serves short or half-long and low, with long ones only as a surprise.' }],
    suggest: { field: 'style', set: 'looper', text: 'They handled long serves well. Mark them as a looper?' },
    src: ['hodges-serve-mistakes'],
  }),
  A({
    id: 'adj-cant-read', on: { problem: ['cantReadServe'] },
    boost: { tags: { safe: 1.2, deep: 1 } },
    lines: [
      { kind: 'receive', text: 'Return the problem serve safely, deep to the middle. Breaking even on it is fine.' },
      { kind: 'receive', text: 'Watch the contact, not the arm. Attack it hard once to scare them off it.' },
    ],
    src: ['hodges-problem-serves'],
  }),
  A({
    id: 'adj-pushed-into-loop', on: { problem: ['pushedIntoLoop'], reason: ['oppHandled'], tags: ['longPush'] },
    boost: { tags: { drop: 1.5, flick: 1, wideFH: 0.8, longPush: -1 } },
    lines: [
      { kind: 'receive', text: 'Change the receive: drop it short, flick it, or push wide to their forehand instead of the backhand.' },
      { kind: 'rally', text: 'If you do push long, plan to counter-topspin the loop. A passive block there loses.' },
    ],
    src: ['hodges-receive-mistakes', 'zhou2022'],
  }),
  A({
    id: 'adj-third-ball-miss', on: { problem: ['thirdBallMiss'], reason: ['cantExecute'], tags: ['3rdBall'] },
    boost: { tags: { consistency: 1, topspin: 0.6, safe: 0.5 } },
    lines: [
      { kind: 'serve', text: 'Open with a slower, spinnier loop. A safe 3rd ball, then finish on the 5th.' },
      { kind: 'serve', text: 'Serve so their return comes to your stronger wing, and stand ready in that corner.' },
    ],
    src: ['hodges-5ball', 'mcafee-5ball'],
  }),
  A({
    id: 'adj-attacks-blocked', on: { problem: ['attacksBlocked'] },
    boost: { tags: { pace: 1.5, elbow: 1, depth: 1 } },
    lines: [
      { kind: 'rally', text: 'Attack only the good balls. Go slow-slow-fast and change the depth.' },
      { kind: 'rally', text: 'Aim at the elbow, so their block can\'t use your pace to find an angle.' },
    ],
    src: ['letts-blocker', 'hodges-5placements'],
  }),
  A({
    id: 'adj-out-rallied', on: { problem: ['outRallied'] },
    boost: { tags: { elbow: 1, switch: 1, '3rdBall': 0.8, crosscourt: -1 } },
    lines: [
      { kind: 'rally', text: 'Avoid long backhand-to-backhand crosscourt exchanges; they lost 62% at elite level. Switch to the elbow.' },
      { kind: 'serve', text: 'Take the initiative earlier: serve and attack the 3rd ball before the rally settles.' },
    ],
    src: ['zhou2022'],
  }),
  A({
    id: 'adj-pips', on: { problem: ['pipsConfuse'], reason: ['oppHandled'], tags: ['pips'] }, requires: 'opp.pipsAny',
    boost: { tags: { pips: 1.5, noSpin: 1, loopPush: 1 } },
    lines: [
      { kind: 'serve', text: 'Simplify: long serves with no spin or light spin to the pips. Then attack the float.' },
      { kind: 'rally', text: 'Alternate loop and push, change pace suddenly, and check which side made contact.' },
    ],
    src: ['horscroft-lp', 'lodziak-lp-anti', 'ps-twiddler'],
  }),
  A({
    id: 'adj-they-attack-first', on: { problem: ['theyAttackFirst'] },
    boost: { tags: { drop: 1.2, shortGame: 1, shortServe: 0.8 } },
    lines: [
      { kind: 'serve', text: 'Serve shorter and lower, so they can\'t open on the 2nd ball.' },
      { kind: 'receive', text: 'Receive short (drop) to deny their 3rd-ball loop, or push heavier and deeper.' },
    ],
    src: ['hodges-receive-mistakes', 'zhou2022'],
  }),
  A({
    id: 'adj-jammed', on: { problem: ['jammedElbow'] },
    boost: { tags: { angle: 0.8, wideFH: 0.6 } },
    lines: [
      { kind: 'mind', text: 'Decide forehand or backhand early on middle balls, and recover after every shot.' },
      { kind: 'rally', text: 'Give them fewer middle balls of their own: play wider and deeper so their angles shrink.' },
    ],
    src: ['hodges-positioning', 'hodges-elbow-drill'],
  }),
  A({
    id: 'adj-nerves', on: { problem: ['nerves'], reason: ['nerves'] },
    boost: { tags: { consistency: 0.8, safe: 0.5 } },
    lines: [
      { kind: 'mind', text: 'Say the plan out loud: one serve, one receive, one rally idea. You can\'t think about two things at once.' },
      { kind: 'mind', text: 'Breathe out before each serve, use your best serve, and imagine it\'s a club practice match.' },
    ],
    src: ['lodziak-deciding', 'hodges-break'],
  }),
  A({
    id: 'adj-changed', on: { problem: ['theyChanged'], reason: ['oppAdjusted'] },
    boost: { tags: { deception: 1, surprise: 1, switch: 0.6 } },
    lines: [
      { kind: 'mind', text: 'Name exactly what they changed, then go back to the pattern that won points earlier.' },
      { kind: 'serve', text: 'Re-test them with one of each serve type: short, long and no-spin.' },
    ],
    suggest: { field: 'temperament', add: 'adjuster', text: 'They adjusted to your tactic. Mark them as "adjusts quickly"?' },
    src: ['hodges-first-game', 'hodges-no-change'],
  }),
  A({
    id: 'adj-fresh', on: { problem: ['needIdeas'] },
    boost: {},
    lines: [{ kind: 'mind', text: 'Fresh plans below. Keep any serve that still wins points, and drop only what is clearly failing.' }],
    src: ['hodges-no-change', 'hodges-between-games'],
  }),
  // ---------- debrief reasons ----------
  A({
    id: 'adj-cant-execute', on: { reason: ['cantExecute'] },
    boost: { tags: { consistency: 0.8, safe: 0.8 } },
    lines: [{ kind: 'mind', text: 'Swap to a simpler pattern you can execute now, and put the shot on your practice plan.' }],
    src: ['lodziak-choose'],
  }),
  A({
    id: 'adj-elbow-handled', on: { reason: ['oppHandled'], tags: ['elbow'] },
    boost: { tags: { wideFH: 1, switch: 1, angle: 0.6 } },
    lines: [{ kind: 'rally', text: 'They covered the elbow. Go wide to the corners first, then come back to the middle.' }],
    suggest: { field: 'mobility', set: 3, text: 'They covered the elbow well. Mark their footwork as fast?' },
    src: ['hodges-5placements'],
  }),
  A({
    id: 'adj-flick-handled', on: { reason: ['oppHandled'], tags: ['flick'] },
    boost: { tags: { drop: 1, longPush: 0.6 } },
    lines: [{ kind: 'receive', text: 'Your flicks got countered. Mix in short drops and heavy long pushes so the flick stays a surprise.' }],
    src: ['hodges-vary-receive'],
  }),
  A({
    id: 'adj-drop-handled', on: { reason: ['oppHandled'], tags: ['drop'] },
    boost: { tags: { flick: 1, longPush: 0.8 } },
    lines: [{ kind: 'receive', text: 'They handled your short drops. Flick or push long and fast to the corners instead.' }],
    src: ['hodges-vary-receive'],
  }),
  A({
    id: 'adj-chopper-handled', on: { reason: ['oppHandled'], tags: ['chopper'] },
    boost: { tags: { dummy: 1, pick: 1, pullIn: 0.8 } },
    lines: [{ kind: 'rally', text: 'Be more patient: push several balls, attack one, and mix in dummy loops.' }],
    src: ['hodges-choppers', 'hodges-dummy'],
  }),
  A({
    id: 'adj-pusher-handled', on: { reason: ['oppHandled'], tags: ['pusher'] },
    boost: { tags: { topspin: 1, consistency: 1, deception: 0.6 } },
    lines: [{ kind: 'rally', text: 'Open with a slower, safer loop and keep the topspin coming. Use the "hokey-pokey" fake.' }],
    src: ['hodges-pusher', 'lodziak-top10'],
  }),
];
