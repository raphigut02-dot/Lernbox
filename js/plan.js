// Lernplan bis zur Schularbeit: verteilt neue Karten und Mathe-Übungen gleichmäßig
// auf die verbleibenden Tage. Wird bei jedem Öffnen neu berechnet – wer einen Tag
// auslässt, bekommt den Rest automatisch auf die übrigen Tage verteilt.
import { data, todayStr, addDays } from './store.js';
import { isDue } from './srs.js';

export const EXAM_TYPES = { sa: 'Schularbeit', test: 'Test', pruefung: 'Prüfung' };
export const MATH_PASSES = 2; // jedes Mathe-Thema: einmal erarbeiten, einmal wiederholen
export const LEARNED_BOX = 2; // ab Fach 2 gilt eine Karte als „gut gelernt“

export const daysBetween = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
const weekday = s => new Date(s + 'T12:00').getDay();
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export const fmtDay = s => { const d = new Date(s + 'T12:00'); return `${WD[d.getDay()]}, ${d.getDate()}.${d.getMonth() + 1}.`; };

export const examById = id => data.exams.find(e => e.id === id);
export const upcomingExams = () => data.exams.filter(e => e.date >= todayStr()).sort((a, b) => a.date.localeCompare(b.date));
export const pastExams = () => data.exams.filter(e => e.date < todayStr()).sort((a, b) => b.date.localeCompare(a.date));

export function examCards(e) {
  const order = new Map(e.deckIds.map((id, i) => [id, i]));
  return data.cards.filter(c => order.has(c.deckId)).sort((a, b) => order.get(a.deckId) - order.get(b.deckId));
}

// Lerntage: heute bis Vortag der Schularbeit (ohne Wochenende, falls so eingestellt – der Vortag bleibt immer)
export function learnDays(e) {
  const out = [], eve = addDays(e.date, -1);
  for (let d = todayStr(); d <= eve; d = addDays(d, 1)) {
    const wd = weekday(d);
    if (e.weekend !== false || (wd !== 0 && wd !== 6) || d === eve) out.push(d);
  }
  return out;
}

const mathLog = tp => data.mathLog[tp] || [];

export function computePlan(e) {
  const t = todayStr();
  const days = learnDays(e);
  const eve = days[days.length - 1];
  const reserve = days.length >= 3; // letzter Tag nur Generalprobe
  const newDays = reserve ? days.slice(0, -1) : days;
  const isNewDay = newDays.includes(t);
  const cards = examCards(e);

  // Neue Karten: Tagesquote zu Tagesbeginn festlegen (heute schon gelernte zählen mit)
  const unseen = cards.filter(c => !c.seen);
  const seenToday = cards.filter(c => c.firstSeen === t).length;
  const quotaBase = unseen.length + (isNewDay ? seenToday : 0);
  const newQuota = newDays.length ? Math.ceil(quotaBase / newDays.length) : unseen.length;
  const newTodo = isNewDay ? Math.max(0, Math.min(unseen.length, newQuota - seenToday)) : 0;
  const reviewDue = cards.filter(c => c.seen && isDue(c)).length;

  // Mathe-Übungen: jedes Thema MATH_PASSES-mal, gleichmäßig verteilt
  const topics = e.topics || [];
  const doneCount = tp => mathLog(tp).filter(d => d >= e.createdDay).length;
  const doneTodayTopics = topics.filter(tp => mathLog(tp).includes(t));
  const remaining = [];
  for (let pass = 0; pass < MATH_PASSES; pass++) for (const tp of topics) if (doneCount(tp) <= pass) remaining.push(tp);
  const mathBase = remaining.length + (isNewDay ? doneTodayTopics.length : 0);
  const mathQuota = newDays.length ? Math.ceil(mathBase / newDays.length) : 0;
  let mathTodo = isNewDay ? Math.max(0, mathQuota - doneTodayTopics.length) : 0;
  const mathToday = [];
  for (const tp of remaining) {
    if (mathToday.length >= mathTodo) break;
    if (!doneTodayTopics.includes(tp) && !mathToday.includes(tp)) mathToday.push(tp);
  }

  // Generalprobe am Vortag
  const isEve = t === eve;
  const probeDone = !!data.planDone[`${e.id}:${t}:karten`];
  const mixDone = mathLog('mix:' + e.id).includes(t);

  // Vorschau für die kommenden Tage
  const futureNew = newDays.filter(d => d > t);
  let restNew = unseen.length - newTodo;
  let restMath = remaining.filter(tp => !mathToday.includes(tp));
  const forecast = days.map(d => {
    const f = { date: d, neu: 0, mathe: [], probe: d === eve && (reserve || days.length === 1 || d === eve) };
    if (d === t) { f.neu = newTodo; f.mathe = mathToday; f.today = true; }
    else if (futureNew.includes(d)) {
      const left = futureNew.filter(x => x >= d).length;
      f.neu = Math.ceil(restNew / left); restNew -= f.neu;
      const m = Math.ceil(restMath.length / left); f.mathe = restMath.slice(0, m); restMath = restMath.slice(m);
    }
    return f;
  });

  const learned = cards.filter(c => (c.box || 0) >= LEARNED_BOX).length;
  const inWork = cards.filter(c => c.seen && (c.box || 0) < LEARNED_BOX).length;
  const load = newQuota > 40 ? 'knapp' : newQuota > 25 ? 'viel' : 'ok';
  // grobe Zeitschätzung in Minuten
  const minutes = Math.round(newTodo * 0.8 + reviewDue * 0.3 + mathToday.length * 12 + (isEve && !probeDone ? 15 : 0) + (isEve && topics.length && !mixDone ? 12 : 0));

  return {
    days, newDays, eve, cards, unseen: unseen.length, seenToday, newQuota, newTodo, reviewDue,
    topics, mathToday, doneTodayTopics, remainingMath: remaining.length,
    isEve, probeDone, mixDone, isExamDay: e.date === t, isLearnDay: days.includes(t), isNewDay,
    forecast, learned, inWork, load, minutes, daysLeft: daysBetween(t, e.date),
  };
}

// Karten aus Schularbeits-Stapeln kommen spätestens am Vortag noch einmal dran
export function capDueForExams(card) {
  const t = todayStr();
  for (const e of upcomingExams()) {
    if (!e.deckIds.includes(card.deckId)) continue;
    const cap = addDays(e.date, -1);
    if (cap >= t && card.due > cap) card.due = cap;
  }
}

export function logMathSession(key) {
  const t = todayStr();
  data.mathLog[key] = data.mathLog[key] || [];
  if (!data.mathLog[key].includes(t)) data.mathLog[key].push(t);
  if (data.mathLog[key].length > 60) data.mathLog[key] = data.mathLog[key].slice(-60);
}
