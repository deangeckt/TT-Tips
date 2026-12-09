// UI strings in English and Hebrew. Knowledge-base text is translated by the engine (src/engine/i18n.ts)
// through src/i18n/he.json; this file only holds the app's own labels.
import { getLang, setLang, type Lang } from '../engine/i18n.ts';
import HE_KB from '../i18n/he.json';

const EN = {
  home: 'Home',
  settings: 'Settings',
  switchLang: 'עברית',
  switchLangLabel: 'Switch to Hebrew',
  you: 'You',
  loading: 'Loading…',
  cancel: 'Cancel',
  save: 'Save',
  next: 'Next',
  back: 'Back',
  edit: 'Edit',
  delete: 'Delete',
  none: 'None',

  heroTitle: 'Your table tennis tactics coach',
  welcomeText: 'First, a few quick questions about you. Then add the players you face.',
  pickLook: 'Pick a look',
  pickLookHint: 'You can change it any time in Settings.',
  opponents: 'Opponents',
  addOpp: '+ Opponent',
  emptyOpps: 'Who do you play next? Add them, answer what you know, and get a plan.',
  myProfile: 'My profile',
  allPlays: 'All plays',
  backupBanner: 'Your data is only on this device.',
  backupNow: 'Back it up',
  record: 'W {w} · L {l}',
  notMuchKnown: 'Not much known yet',

  tabPlan: 'Plan',
  tabTips: 'Tips',
  timeout: 'Timeout',
  matchOver: 'Match over',
  planOf: 'Plan {n}/{m}',
  prevPlan: 'Previous plan',
  nextPlan: 'Next plan',
  anotherIdea: 'New ideas',
  stepOf: 'Step {n}/{m}',
  prevStep: 'Previous step',
  nextStep: 'Next step',
  restart: 'Start over',
  or: 'Or:',
  footwork: 'Move:',
  likely: '{p}',
  why: 'Why?',
  chance: 'Chance it works ≈ {p}',
  sources: 'Sources',
  legend: 'Boxed numbers = table tiles. Lines: solid = topspin · dashed = backspin · dotted = no-spin. Dashed circle = 2nd bounce.',
  tipOf: 'Tip {n}/{m}',
  prevTip: 'Previous tip',
  nextTip: 'Next tip',
  tipDo: 'Do',
  tipAvoid: 'Avoid',
  quickQuestion: 'Quick question',
  preparing: 'Preparing your plan…',
  fast: 'fast',
  slow: 'slow',

  timeoutTitle: 'Timeout',
  whatsWrong: "What's going wrong?",
  backToPlan: 'Back to the plan',
  noFix: 'No specific fix for that. Try the next plan.',
  updateProfile: 'Update profile',

  debriefTitle: 'How did it go?',
  won: 'I won',
  lost: 'I lost',
  ratePlans: 'How did each plan work?',
  notUsed: 'Not used',
  worked: 'Worked',
  mixed: 'So-so',
  failed: "Didn't work",
  because: 'Mainly because…',
  rCant: "I couldn't do it",
  rHandled: 'They handled it',
  rAdjusted: 'Worked, then they adjusted',
  rNerves: 'Nerves',
  addNote: '+ Note',
  notePh: 'Anything to remember about them?',
  recordVs: 'You vs {name}: W {w} · L {l}',
  nextTime: 'Next time, start with',
  nextMatch: 'Next match',
  practice: 'Practice',
  minutes: '{n} min',
  whatToChange: 'What to change',

  newOpp: 'New opponent',
  editName: 'Edit {name}',
  yourProfile: 'Your profile',
  nameQMe: 'What should we call you?',
  nameQOpp: 'Who are you playing?',
  namePhMe: 'Your name',
  namePhOpp: 'Name or nickname',
  nameHint: 'Answer what you know. "Don\'t know" is fine.',
  dontKnow: "Don't know",
  skip: 'Skip',
  moreDetails: 'More details (optional)',
  changeAnswer: 'Change an answer',
  saveAndPlan: 'Save & see the plan',
  reallyDelete: 'Delete {name} and their history?',
  nothingYet: 'Nothing filled in yet.',
  defaultMe: 'Me',
  defaultOpp: 'Opponent {n}',
  tShort: 'Short',
  tHalfLong: 'Half-long',
  tLong: 'Long',
  tFH: 'FH',
  tElbow: 'Elbow',
  tBH: 'BH',
  net: 'net',

  language: 'Language',
  look: 'Look',
  themeNote: 'Themes only change the look.',
  moreSettings: 'More settings',
  tileNumbers: 'Tile numbers on the table',
  animations: 'Animations',
  motionSystem: 'Like the device',
  motionOn: 'Less',
  motionOff: 'Full',
  quickWizard: 'Short questionnaire for new profiles',
  yourData: 'Your data',
  dataLine: '{p} profiles · {m} matches · {f} debriefs, only on this device.',
  persisted: 'Storage is marked persistent.',
  notPersisted: 'The browser may clear it if unused for a while, so export backups.',
  lastBackup: 'Last backup: {d}',
  never: 'never',
  exportBackup: 'Export backup',
  importBackup: 'Import backup',
  deleteAll: 'Delete all data',
  reallyDeleteAll: 'Really delete everything?',
  deletedAll: 'All data deleted.',
  backupHas: 'Backup: {p} profiles, {m} matches, {f} debriefs.',
  replaceData: 'Replace my data with this backup',
  restored: 'Backup restored.',
  badFile: 'Could not read that file.',
  sourcesTitle: 'Where the advice comes from',
  sourcesText: '{p} plays, {t} tips, {a} fixes and {d} drills, all from these sources.',

  playsTitle: 'All plays',
  all: 'All',
  playsHint: 'Press a play to see it on the table.',

  missingMe: 'First, a few questions about you.',
  createProfile: 'Create my profile',
  notFound: 'Not found.',
} as const;

export type Key = keyof typeof EN;

const HE: Record<Key, string> = {
  home: 'דף הבית',
  settings: 'הגדרות',
  switchLang: 'English',
  switchLangLabel: 'מעבר לאנגלית',
  you: 'אני',
  loading: 'טוען…',
  cancel: 'ביטול',
  save: 'שמירה',
  next: 'הבא',
  back: 'חזרה',
  edit: 'עריכה',
  delete: 'מחיקה',
  none: 'אין',

  heroTitle: 'מאמן הטקטיקה שלך לטניס שולחן',
  welcomeText: 'קודם כמה שאלות קצרות עליך, ואז מוסיפים את היריבים.',
  pickLook: 'איזה סגנון מתאים לך?',
  pickLookHint: 'אפשר לשנות בכל רגע בהגדרות.',
  opponents: 'יריבים',
  addOpp: '+ יריב',
  emptyOpps: 'מול מי המשחק הבא? מוסיפים יריב, עונים על מה שידוע ומקבלים תוכנית.',
  myProfile: 'הפרופיל שלי',
  allPlays: 'כל המהלכים',
  backupBanner: 'הנתונים נשמרים רק במכשיר הזה.',
  backupNow: 'לגבות',
  record: '{w} נצ׳ · {l} הפ׳',
  notMuchKnown: 'עוד לא ידוע הרבה',

  tabPlan: 'תוכנית',
  tabTips: 'טיפים',
  timeout: 'פסק זמן',
  matchOver: 'סוף משחק',
  planOf: 'תוכנית {n}/{m}',
  prevPlan: 'תוכנית קודמת',
  nextPlan: 'תוכנית הבאה',
  anotherIdea: 'רעיונות חדשים',
  stepOf: 'שלב {n}/{m}',
  prevStep: 'שלב קודם',
  nextStep: 'שלב הבא',
  restart: 'מההתחלה',
  or: 'או:',
  footwork: 'תנועה:',
  likely: '{p}',
  why: 'למה?',
  chance: 'סיכוי הצלחה ≈ {p}',
  sources: 'מקורות',
  legend: 'מספר במסגרת = משבצת בשולחן. קווים: רציף = טופספין · מקווקו = בקספין · נקודות = בלי ספין. עיגול מקווקו = קפיצה שנייה.',
  tipOf: 'טיפ {n}/{m}',
  prevTip: 'טיפ קודם',
  nextTip: 'טיפ הבא',
  tipDo: 'כדאי',
  tipAvoid: 'להימנע',
  quickQuestion: 'שאלה קצרה',
  preparing: 'מכינים תוכנית…',
  fast: 'מהיר',
  slow: 'איטי',

  timeoutTitle: 'פסק זמן',
  whatsWrong: 'מה לא עובד?',
  backToPlan: 'חזרה לתוכנית',
  noFix: 'אין תיקון ספציפי. לנסות את התוכנית הבאה.',
  updateProfile: 'לעדכן פרופיל',

  debriefTitle: 'איך היה?',
  won: 'ניצחתי',
  lost: 'הפסדתי',
  ratePlans: 'איך עבדה כל תוכנית?',
  notUsed: 'לא השתמשתי',
  worked: 'עבד',
  mixed: 'חלקית',
  failed: 'לא עבד',
  because: 'בעיקר כי…',
  rCant: 'לא הצלחתי לבצע',
  rHandled: 'הם הסתדרו עם זה',
  rAdjusted: 'עבד, ואז הם הסתגלו',
  rNerves: 'לחץ',
  addNote: '+ הערה',
  notePh: 'משהו לזכור עליהם?',
  recordVs: 'מאזן מול {name}: {w} נצ׳ · {l} הפ׳',
  nextTime: 'בפעם הבאה, להתחיל עם',
  nextMatch: 'למשחק הבא',
  practice: 'אימון',
  minutes: '{n} דק׳',
  whatToChange: 'מה לשנות',

  newOpp: 'יריב חדש',
  editName: 'עריכת {name}',
  yourProfile: 'הפרופיל שלך',
  nameQMe: 'איך לקרוא לך?',
  nameQOpp: 'מול מי המשחק?',
  namePhMe: 'שם',
  namePhOpp: 'שם או כינוי',
  nameHint: 'לענות על מה שידוע. "לא ידוע" זה בסדר.',
  dontKnow: 'לא ידוע',
  skip: 'דילוג',
  moreDetails: 'עוד פרטים (רשות)',
  changeAnswer: 'לשנות תשובה',
  saveAndPlan: 'שמירה ולתוכנית',
  reallyDelete: 'למחוק את {name} ואת ההיסטוריה?',
  nothingYet: 'עוד לא מולא כלום.',
  defaultMe: 'אני',
  defaultOpp: 'יריב {n}',
  tShort: 'קצר',
  tHalfLong: 'חצי-ארוך',
  tLong: 'ארוך',
  tFH: 'פורהנד',
  tElbow: 'מרפק',
  tBH: 'בקהנד',
  net: 'רשת',

  language: 'שפה',
  look: 'מראה',
  themeNote: 'ערכות נושא משנות רק את המראה.',
  moreSettings: 'עוד הגדרות',
  tileNumbers: 'מספרי משבצות על השולחן',
  animations: 'אנימציות',
  motionSystem: 'לפי המכשיר',
  motionOn: 'פחות',
  motionOff: 'מלא',
  quickWizard: 'שאלון קצר לפרופילים חדשים',
  yourData: 'הנתונים שלך',
  dataLine: '{p} פרופילים · {m} משחקים · {f} סיכומים, רק במכשיר הזה.',
  persisted: 'האחסון מסומן כקבוע.',
  notPersisted: 'הדפדפן עלול למחוק אחרי זמן בלי שימוש, לכן כדאי לגבות.',
  lastBackup: 'גיבוי אחרון: {d}',
  never: 'אף פעם',
  exportBackup: 'ייצוא גיבוי',
  importBackup: 'ייבוא גיבוי',
  deleteAll: 'מחיקת כל הנתונים',
  reallyDeleteAll: 'בטוח למחוק הכול?',
  deletedAll: 'כל הנתונים נמחקו.',
  backupHas: 'בגיבוי: {p} פרופילים, {m} משחקים, {f} סיכומים.',
  replaceData: 'להחליף את הנתונים שלי בגיבוי',
  restored: 'הגיבוי שוחזר.',
  badFile: 'לא ניתן לקרוא את הקובץ.',
  sourcesTitle: 'מאיפה העצות',
  sourcesText: '{p} מהלכים, {t} טיפים, {a} תיקונים ו-{d} תרגילים, הכול מהמקורות האלה.',

  playsTitle: 'כל המהלכים',
  all: 'הכול',
  playsHint: 'ללחוץ על מהלך כדי לראות אותו על השולחן.',

  missingMe: 'קודם, כמה שאלות עליך.',
  createProfile: 'יצירת פרופיל',
  notFound: 'לא נמצא.',
};

/** Translate a UI label, filling {vars}. */
export function t(k: Key, vars?: Record<string, string | number>): string {
  let s: string = getLang() === 'he' ? HE[k] : EN[k];
  if (vars) for (const [a, b] of Object.entries(vars)) s = s.split(`{${a}}`).join(String(b));
  return s;
}

/** Hebrew unless the user picks English (top bar or Settings). */
export const DEFAULT_LANG: Lang = 'he';

/** Make `lang` current for the engine and the UI (call during render, before any text is built). */
export function applyLang(lang: Lang): void {
  if (getLang() !== lang) setLang(lang, HE_KB as Record<string, string>);
}

export { getLang, type Lang };
export { tr } from '../engine/i18n.ts';

// Labels for enums used across screens.
export const modeLabel = (m: 'best' | 'explore' | 'pinned'): string =>
  getLang() === 'he' ? { best: 'הכי מומלץ', explore: 'שווה לנסות', pinned: 'להמשיך' }[m] : { best: 'Best bet', explore: 'Worth a try', pinned: 'Keep doing' }[m];
export const kindLabel = (k: string): string =>
  (getLang() === 'he'
    ? { serve: 'הגשה', receive: 'החזרה', rally: 'ראלי', mind: 'ראש' }
    : { serve: 'Serve', receive: 'Receive', rally: 'Rally', mind: 'Mind' } as Record<string, string>)[k] ?? k;
export const spinLabel = (s: string): string =>
  (getLang() === 'he'
    ? { back: 'בקספין', heavyBack: 'בקספין כבד', top: 'טופספין', heavyTop: 'טופספין כבד', side: 'ספין צדדי', sideBack: 'צדדי-אחורי', sideTop: 'צדדי-עליון', none: 'בלי ספין', float: 'כדור מת' }
    : { back: 'backspin', heavyBack: 'heavy backspin', top: 'topspin', heavyTop: 'heavy topspin', side: 'sidespin', sideBack: 'side-backspin', sideTop: 'side-topspin', none: 'no-spin', float: 'float' } as Record<string, string>)[s] ?? s;

const PROBLEM_HE: Record<string, string> = {
  servesAttacked: 'תוקפים לי את ההגשות',
  cantReadServe: 'קשה לי לקרוא את ההגשה שלהם',
  pushedIntoLoop: 'הפוש הארוך שלי נגמר בלופ שלהם',
  thirdBallMiss: 'הכדור השלישי שלי לא נכנס',
  attacksBlocked: 'ההתקפות שלי חוזרות בבלוק',
  outRallied: 'הם מנצחים בראלי טופספין',
  pipsConfuse: 'הקוצים/אנטי מבלבלים אותי',
  theyAttackFirst: 'הם תמיד תוקפים ראשונים',
  jammedElbow: 'קשה לי עם כדורים למרפק',
  nerves: 'לחץ',
  theyChanged: 'הם שינו טקטיקה',
  needIdeas: 'שום דבר לא עובד',
};
export const problemLabel = (id: string, en: string): string => (getLang() === 'he' ? PROBLEM_HE[id] ?? en : en);

export const themeText = (id: string, name: string, blurb: string): { name: string; blurb: string } =>
  getLang() === 'he'
    ? ({
      retro: { name: 'רטרו', blurb: 'עולם פיקסלים ירוק.' },
      arena: { name: 'זירה', blurb: 'שולחן כחול, מצלמת טלוויזיה.' },
      board: { name: 'לוח מאמן', blurb: 'גיר על לוח טקטיקה.' },
    } as Record<string, { name: string; blurb: string }>)[id] ?? { name, blurb }
    : { name, blurb };

export const sourceKindTitle = (k: string): string =>
  (getLang() === 'he'
    ? { academic: 'מחקרים', coach: 'מאמנים', forum: 'פורומים', video: 'וידאו', app: 'אפליקציות' }
    : { academic: 'Research papers', coach: 'Coaches', forum: 'Forums', video: 'Video', app: 'Apps reviewed' } as Record<string, string>)[k] ?? k;
