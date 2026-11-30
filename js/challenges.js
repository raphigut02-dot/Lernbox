// Wochen-Challenges: jede Woche drei Aufgaben, Fortschritt aus dem Lernverlauf, Belohnung je 100 XP.
import { data, todayStr, addDays, goalFor } from './store.js';

export const CHALLENGE_XP = 100;

export function weekKey(d = todayStr()) {
  const wd = (new Date(d + 'T12:00').getDay() + 6) % 7; // 0 = Montag
  return addDays(d, -wd);
}

const POOL = [
  { id: 'tage4', icon: '📅', text: 'Lerne an 4 verschiedenen Tagen', goal: 4, val: w => w.activeDays },
  { id: 'antw150', icon: '💬', text: 'Beantworte 150 Fragen', goal: 150, val: w => w.a },
  { id: 'ziel3', icon: '🎯', text: 'Schaffe 3-mal dein Tagesziel', goal: 3, val: w => w.goalDays },
  { id: 'mathe20', icon: '📐', text: 'Löse 20 Mathe-Aufgaben ohne Erklärung', goal: 20, val: w => w.ms },
  { id: 'faecher3', icon: '🌈', text: 'Lerne in 3 verschiedenen Fächern', goal: 3, val: w => w.subjects },
  { id: 'zeit45', icon: '⏱️', text: 'Lerne insgesamt 45 Minuten', goal: 45, val: w => Math.floor(w.t / 60), unit: ' Min.' },
  { id: 'quote80', icon: '✅', text: 'Schaffe 80 % richtig (ab 50 Antworten)', goal: 80, val: w => (w.a >= 50 ? Math.round(w.c / w.a * 100) : 0), unit: ' %' },
  { id: 'probe1', icon: '📝', text: 'Schreib eine Probe-Schularbeit', goal: 1, val: w => w.tests },
  { id: 'hoeren20', icon: '🎧', text: 'Schaffe 20 Hör-Aufgaben', goal: 20, val: w => w.hear },
  { id: 'verben30', icon: '🔤', text: 'Konjugiere 30 Verben richtig', goal: 30, val: w => w.conj },
  { id: 'zeit3', icon: '📜', text: 'Löse 3 Zeitstrahl-Runden richtig', goal: 3, val: w => w.time },
];

// Deterministisch 3 Challenges pro Woche (auf allen Geräten gleich)
export function weekChallenges(k = weekKey()) {
  let h = 0;
  for (const ch of k) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  const ids = [], pool = [...POOL];
  while (ids.length < 3) { h = (h * 1103515245 + 12345) >>> 0; ids.push(pool.splice(h % pool.length, 1)[0]); }
  return ids;
}

export function weekStats(k = weekKey()) {
  const w = { a: 0, c: 0, t: 0, ms: 0, hear: 0, conj: 0, time: 0, activeDays: 0, goalDays: 0, subjects: 0, tests: 0 };
  const subs = new Set();
  for (let i = 0; i < 7; i++) {
    const d = addDays(k, i), h = data.history[d];
    const n = h?.a || data.stats.days[d] || 0;
    if (n) w.activeDays++;
    if (n >= goalFor(d)) w.goalDays++;
    if (!h) { w.a += n; continue; }
    for (const f of ['a', 'c', 't', 'ms', 'hear', 'conj', 'time']) w[f] += h[f] || 0;
    for (const [s, v] of Object.entries(h.s || {})) if (v.a) subs.add(s);
  }
  w.subjects = subs.size;
  w.tests = (data.tests || []).filter(t => t.date >= k && t.date <= addDays(k, 6)).length;
  return w;
}

export function challengeStatus(k = weekKey()) {
  const w = weekStats(k), done = data.challengesDone?.[k] || [];
  return weekChallenges(k).map(c => { const v = c.val(w); return { ...c, value: Math.min(v, c.goal), done: done.includes(c.id) || v >= c.goal, claimed: done.includes(c.id) }; });
}

// Neu geschaffte Challenges eintragen (Belohnung wird über bonusXP() gezählt)
export function claimChallenges() {
  const k = weekKey(), list = challengeStatus(k).filter(c => c.done && !c.claimed);
  if (!list.length) return [];
  data.challengesDone = data.challengesDone || {};
  data.challengesDone[k] = [...new Set([...(data.challengesDone[k] || []), ...list.map(c => c.id)])];
  return list;
}
