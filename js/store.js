// Datenspeicher: alles bleibt lokal auf dem Gerät (localStorage).
const KEY = 'lernbox-v1';

function defaults() {
  return {
    version: 1,
    decks: [],
    exams: [],
    customSubjects: [],
    mathLog: {},
    planDone: {},
    mathStats: {},
    deleted: {},
    history: {},
    todos: [],
    grades: [],
    tests: [],
    timetable: null,
    challengesDone: {},
    customVerbs: [],
    petBuys: [],
    petFeeds: [],
    goals: {},
    focus: null,
    focusLog: [],
    chests: [],
    journal: [],
    freezeUsed: [],
    eveningDone: {},
    advent: [],
    games: [],
    examReviews: [],
    labelBest: {},
    cards: [],
    stats: {
      xp: 0, streak: 0, bestStreak: 0, lastGoalDay: null, days: {}, subjects: {},
      totalAnswers: 0, totalCorrect: 0, mathCorrect: 0, mathHelped: 0, mathAnswers: 0, quizPerfect: 0, photoImports: 0,
    },
    badges: {},
    settings: { name: '', goal: 20, hideInstallHint: false, lastBackup: null },
  };
}

function merge(base, loaded) {
  const out = { ...base, ...loaded };
  for (const k of ['stats', 'settings', 'badges', 'mathLog', 'planDone', 'mathStats', 'deleted', 'history', 'challengesDone', 'goals', 'eveningDone', 'labelBest']) out[k] = { ...base[k], ...(loaded[k] || {}) };
  out.decks = Array.isArray(loaded.decks) ? loaded.decks : [];
  out.cards = Array.isArray(loaded.cards) ? loaded.cards : [];
  out.exams = Array.isArray(loaded.exams) ? loaded.exams : [];
  out.customSubjects = Array.isArray(loaded.customSubjects) ? loaded.customSubjects : [];
  for (const k of ['todos', 'grades', 'tests', 'customVerbs', 'petBuys', 'petFeeds', 'focusLog', 'chests', 'journal', 'freezeUsed', 'advent', 'games', 'examReviews']) out[k] = Array.isArray(loaded[k]) ? loaded[k] : [];
  return out;
}

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return merge(defaults(), JSON.parse(raw));
  } catch (e) { console.warn('Daten konnten nicht geladen werden', e); }
  return defaults();
}

export const data = load();

let saveHook = null;
export const setSaveHook = f => { saveHook = f; };
export function save() {
  try { localStorage.setItem(KEY, JSON.stringify(data)); }
  catch (e) { alert('Speichern fehlgeschlagen – ist der Speicher voll?'); }
  saveHook?.();
}
// Für den Konto-Abgleich: fehlende Teile ergänzen bzw. den ganzen Stand ersetzen (ohne neuen Abgleich auszulösen)
export const normalize = o => merge(defaults(), o || {});
export function replaceData(obj) {
  const n = normalize(obj);
  for (const k of Object.keys(data)) delete data[k];
  Object.assign(data, n);
  try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { alert('Speichern fehlgeschlagen – ist der Speicher voll?'); }
}

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

const pad = n => String(n).padStart(2, '0');
export const dateStr = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayStr = () => dateStr(new Date());
export function addDays(str, n) {
  const [y, m, d] = str.split('-').map(Number);
  return dateStr(new Date(y, m - 1, d + n));
}

// Level: Level L braucht 100·L·(L−1)/2 XP  (L2 = 100, L3 = 300, L4 = 600 …)
export function levelInfo(xp) {
  let level = 1;
  while (xp >= 50 * (level + 1) * level) level++;
  const from = 50 * level * (level - 1), to = 50 * (level + 1) * level;
  return { level, from, to, progress: (xp - from) / (to - from) };
}

// Streak-Schutz („Freeze“): im Haustier-Shop gekauft, rettet einen ausgelassenen Tag – höchstens einmal pro Woche
export const freezesOwned = () => (data.petBuys || []).filter(b => b.item === 'freeze').length;
export const freezesLeft = () => Math.max(0, freezesOwned() - (data.freezeUsed || []).length);
export const freezeAvailable = t => freezesLeft() > 0 && !(data.freezeUsed || []).some(f => f.date > addDays(t, -7));

export function currentStreak() {
  const s = data.stats, t = todayStr();
  if (s.lastGoalDay === t || s.lastGoalDay === addDays(t, -1)) return s.streak;
  if (s.lastGoalDay === addDays(t, -2) && freezeAvailable(t)) return s.streak; // wird beim nächsten Tagesziel gerettet
  return 0;
}

// Bonus-XP aus geschafften Wochen-Challenges (je 100 XP) – wird zu den Lern-XP addiert
// Tagesziel eines Tages (wird automatisch festgelegt, siehe ensureTodayGoal in app.js)
export const goalFor = d => data.goals?.[d] || data.settings.goal || 20;
export const bonusXP = () => Object.values(data.challengesDone || {}).reduce((n, list) => n + list.length * 100, 0) + (data.chests || []).reduce((n, c) => n + (c.xp || 0), 0) + (data.advent || []).reduce((n, a) => n + (a.xp || 0), 0);
export const totalXP = () => (data.stats.xp || 0) + bonusXP();

export const BADGES = [
  { id: 'start', icon: '🌱', name: 'Erster Schritt', desc: 'Die erste Frage beantwortet', test: s => s.totalAnswers >= 1 },
  { id: 'streak3', icon: '🔥', name: 'Am Ball', desc: '3 Tage Tagesziel in Folge', test: s => s.bestStreak >= 3 },
  { id: 'streak7', icon: '🚀', name: 'Volle Woche', desc: '7 Tage Tagesziel in Folge', test: s => s.bestStreak >= 7 },
  { id: 'streak30', icon: '👑', name: 'Unaufhaltsam', desc: '30 Tage Tagesziel in Folge', test: s => s.bestStreak >= 30 },
  { id: 'r100', icon: '💪', name: 'Hundert!', desc: '100 richtige Antworten', test: s => s.totalCorrect >= 100 },
  { id: 'r1000', icon: '🏔️', name: 'Gipfelsturm', desc: '1000 richtige Antworten', test: s => s.totalCorrect >= 1000 },
  { id: 'm25', icon: '🧮', name: 'Rechenprofi', desc: '25 Mathe-Aufgaben richtig', test: s => s.mathCorrect >= 25 },
  { id: 'm100', icon: '📐', name: 'Mathe-Ass', desc: '100 Mathe-Aufgaben richtig', test: s => s.mathCorrect >= 100 },
  { id: 'quiz', icon: '🎯', name: 'Volltreffer', desc: 'Ein Quiz ohne Fehler', test: s => s.quizPerfect >= 1 },
  { id: 'foto', icon: '📸', name: 'Schnappschuss', desc: 'Karten aus einem Foto erstellt', test: s => s.photoImports >= 1 },
  { id: 'meister', icon: '🧠', name: 'Gedächtnis-Profi', desc: '50 Karten ganz sicher gelernt', test: (s, d) => d.cards.filter(c => c.box >= 5).length >= 50 },
  { id: 'alle', icon: '🌈', name: 'Allrounder', desc: 'In 5 verschiedenen Fächern gelernt', test: s => Object.values(s.subjects).filter(n => n > 0).length >= 5 },
  { id: 'lvl5', icon: '⭐', name: 'Level 5', desc: 'Level 5 erreicht', test: () => levelInfo(totalXP()).level >= 5 },
  { id: 'lvl10', icon: '🌟', name: 'Level 10', desc: 'Level 10 erreicht', test: () => levelInfo(totalXP()).level >= 10 },
];

export function checkBadges() {
  const fresh = [];
  for (const b of BADGES) {
    if (!data.badges[b.id] && b.test(data.stats, data)) { data.badges[b.id] = todayStr(); fresh.push(b); }
  }
  return fresh;
}

// Jede beantwortete Frage geht hier durch: XP, Tagesziel, Streak, Abzeichen.
let lastAnswerAt = 0;
export function recordAnswer(ok, subject, kind = 'card', { helped = false, topic = null } = {}) {
  const st = data.stats, t = todayStr();
  const before = levelInfo(totalXP()).level;
  // Mathe: selbstständig 15 XP, mit Erklärung 10 XP
  const xp = ok ? (kind === 'math' || kind === 'ueb' ? (helped ? 10 : 15) : 10) : 2;
  if (kind === 'math') { st.mathAnswers++; if (ok && helped) st.mathHelped++; }
  if (kind === 'math' || kind === 'ueb') {
    if (topic) {
      const m = data.mathStats[topic] = data.mathStats[topic] || { solo: 0, help: 0, wrong: 0 };
      if (!ok) m.wrong++; else if (helped) m.help++; else m.solo++;
    }
  }
  st.xp += xp;
  st.totalAnswers++;
  if (ok) { st.totalCorrect++; if (kind === 'math') st.mathCorrect++; }
  // Tagesziel: nur richtige Antworten zählen
  if (ok) st.days[t] = (st.days[t] || 0) + 1;
  // Verlauf pro Tag und Fach: Antworten (a), richtig (c), Lernzeit in Sekunden (t)
  // Lernzeit = Abstand zur letzten Antwort, höchstens 90 s (längere Pausen zählen nicht)
  const now = Date.now(), secs = Math.round(lastAnswerAt ? Math.min(90, Math.max(2, (now - lastAnswerAt) / 1000)) : 20);
  lastAnswerAt = now;
  const h = data.history[t] = data.history[t] || { a: 0, c: 0, t: 0, s: {} };
  h.a++; if (ok) h.c++; h.t += secs;
  const hs = h.s[subject || 'sonstiges'] = h.s[subject || 'sonstiges'] || { a: 0, c: 0, t: 0 };
  hs.a++; if (ok) hs.c++; hs.t += secs;
  // Zähler für Wochen-Challenges
  if (ok) {
    const key = kind === 'math' ? (helped ? null : 'ms') : ({ hear: 'hear', conj: 'conj', time: 'time' })[kind];
    if (key) h[key] = (h[key] || 0) + 1;
    if (data.focus && Date.now() < data.focus.endAt) h.fc = (h.fc || 0) + 1; // Fokuszeit: doppelte Münzen
  }
  if (subject) st.subjects[subject] = (st.subjects[subject] || 0) + 1;
  let goalReached = false, freezeUsedNow = false;
  if (st.days[t] >= goalFor(t) && st.lastGoalDay !== t) {
    if (st.lastGoalDay === addDays(t, -1)) st.streak++;
    else if (st.lastGoalDay === addDays(t, -2) && freezeAvailable(t)) {
      st.streak++; freezeUsedNow = true;
      data.freezeUsed = data.freezeUsed || [];
      data.freezeUsed.push({ id: 'freeze-' + addDays(t, -1), date: addDays(t, -1), upd: Date.now() });
    } else st.streak = 1;
    st.bestStreak = Math.max(st.bestStreak, st.streak);
    st.lastGoalDay = t;
    goalReached = true;
  }
  const after = levelInfo(totalXP()).level;
  const badges = checkBadges();
  save();
  return { ok, xp, goalReached, levelUp: after > before ? after : 0, badges, freezeUsed: freezeUsedNow, level: after };
}

export function exportJSON() {
  return JSON.stringify({ app: 'lernbox', exported: new Date().toISOString(), ...data }, null, 1);
}

export function importJSON(text) {
  const parsed = JSON.parse(text);
  if (!parsed || !Array.isArray(parsed.cards) || !Array.isArray(parsed.decks)) throw new Error('Das ist keine Lernbox-Sicherung.');
  const merged = merge(defaults(), parsed);
  delete merged.app; delete merged.exported;
  for (const k of Object.keys(data)) delete data[k];
  Object.assign(data, merged);
  save();
}

export function resetAll() {
  const fresh = defaults();
  for (const k of Object.keys(data)) delete data[k];
  Object.assign(data, fresh);
  save();
}
