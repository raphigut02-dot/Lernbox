// Geräte abgleichen: zwei Geräte verbinden sich direkt (WebRTC, verschlüsselt) über einen 6-stelligen Code.
// Der kostenlose PeerJS-Vermittlungsdienst stellt nur die Verbindung her – die Lerndaten gehen direkt von Gerät zu Gerät.
// Beide Geräte führen dieselbe Zusammenführung durch und haben danach denselben Stand.
import { data, save } from './store.js';
import { DEFAULT_SUBJECTS } from './faecher.js';

const PEER_URL = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js';
const PREFIX = 'lernbox-abgleich-';
let loading = null;

function loadPeer() {
  if (window.Peer) return Promise.resolve();
  if (!loading) loading = new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = PEER_URL; s.onload = res;
    s.onerror = () => { loading = null; s.remove(); rej(new Error('Der Abgleich-Dienst konnte nicht geladen werden. Bist du online?')); };
    document.head.appendChild(s);
  });
  return loading;
}

/* ---------- Zusammenführen (symmetrisch: merge(a,b) ergibt dasselbe wie merge(b,a)) ---------- */
const sig = o => JSON.stringify(o);
function better(x, y, rank) {
  const rx = rank(x), ry = rank(y);
  for (let i = 0; i < rx.length; i++) if (rx[i] !== ry[i]) return rx[i] > ry[i] ? x : y;
  return sig(x) >= sig(y) ? x : y;
}
const maxNum = (x, y) => Math.max(x || 0, y || 0);
const byId = (x, y) => (x.id < y.id ? -1 : x.id > y.id ? 1 : 0);

// pro Schlüssel der höhere Wert; Schlüssel sortiert, damit beide Geräte exakt dasselbe Ergebnis haben
const mergeMax = (x = {}, y = {}) => { const o = { ...x }; for (const [k, v] of Object.entries(y || {})) o[k] = maxNum(o[k], v); return Object.fromEntries(Object.entries(o).sort()); };
const sumMaps = list => { const o = {}; for (const m of list) for (const [k, v] of Object.entries(m || {})) o[k] = (o[k] || 0) + (v || 0); return Object.fromEntries(Object.entries(o).sort()); };
// Verschachtelte Zahlen-Objekte (z. B. Verlauf): Blattweise Maximum / Summe / Rest
const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
const sortObj = o => Object.fromEntries(Object.entries(o).sort());
function maxNested(x = {}, y = {}) {
  const o = {};
  for (const k of new Set([...Object.keys(x || {}), ...Object.keys(y || {})])) {
    const a = x?.[k], b = y?.[k];
    o[k] = isObj(a) || isObj(b) ? maxNested(a, b) : maxNum(a, b);
  }
  return sortObj(o);
}
function sumNested(list) {
  const o = {};
  for (const m of list) for (const [k, v] of Object.entries(m || {})) o[k] = isObj(v) ? sumNested([o[k], v]) : (o[k] || 0) + (v || 0);
  return sortObj(o);
}
function restNested(total = {}, others = []) {
  const o = {};
  for (const [k, v] of Object.entries(total || {})) {
    if (isObj(v)) { const r = restNested(v, others.map(x => x?.[k])); if (Object.keys(r).length) o[k] = r; }
    else { const r = Math.max(0, (v || 0) - others.reduce((n, x) => n + (x?.[k] || 0), 0)); if (r > 0) o[k] = r; }
  }
  return sortObj(o);
}

const COUNTERS = ['xp', 'totalAnswers', 'totalCorrect', 'mathCorrect', 'mathHelped', 'mathAnswers', 'quizPerfect', 'photoImports'];

function mergeShare(x, y) {
  if (!x) return y;
  const o = {};
  for (const k of COUNTERS) o[k] = maxNum(x[k], y[k]);
  o.days = mergeMax(x.days, y.days);
  o.subjects = mergeMax(x.subjects, y.subjects);
  o.mathStats = {};
  for (const t of [...new Set([...Object.keys(x.mathStats || {}), ...Object.keys(y.mathStats || {})])].sort()) o.mathStats[t] = mergeMax(x.mathStats?.[t], y.mathStats?.[t]);
  o.history = maxNested(x.history, y.history);
  return o;
}

// Dieses Gerät eindeutig kennzeichnen (wird nicht abgeglichen)
export function deviceId() {
  let id = localStorage.getItem('lernbox-device');
  if (!id) { id = 'g' + Math.random().toString(36).slice(2, 10); localStorage.setItem('lernbox-device', id); }
  return id;
}

// Eigenen Anteil an der Statistik ausrechnen: Gesamtwerte minus Anteile der anderen Geräte
export function withOwnShare(d, dev = deviceId()) {
  const st = d.stats || {}, per = { ...(st.perDev || {}) };
  const others = Object.entries(per).filter(([k]) => k !== dev).map(([, v]) => v);
  const rest = (total, pick) => Math.max(0, (total || 0) - others.reduce((n, o) => n + (pick(o) || 0), 0));
  const own = {};
  for (const k of COUNTERS) own[k] = rest(st[k], o => o[k]);
  const restMap = (map, pick) => Object.fromEntries(Object.entries(map || {}).map(([k, v]) => [k, rest(v, o => pick(o)?.[k])]).filter(([, v]) => v > 0).sort());
  own.days = restMap(st.days, o => o.days);
  own.subjects = restMap(st.subjects, o => o.subjects);
  own.mathStats = Object.fromEntries(Object.entries(d.mathStats || {}).map(([t, m]) => [t, restMap(m, o => o.mathStats?.[t])]).sort());
  own.history = restNested(d.history, others.map(o => o.history));
  per[dev] = own;
  return { ...d, stats: { ...st, perDev: per } };
}

export function mergeData(a, b) {
  const deleted = { ...(b.deleted || {}), ...(a.deleted || {}) };

  // Stapel: gleiche ID zusammenführen; Lehrplan-Stapel (gleicher lp-Schlüssel) nur einmal behalten
  const deckMap = new Map(), decks = new Map(), lpDeck = new Map();
  const allDecks = [...(a.decks || []), ...(b.decks || [])].filter(d => !deleted[d.id])
    .sort((x, y) => (x.created || 0) - (y.created || 0) || byId(x, y));
  for (const d of allDecks) {
    if (decks.has(d.id)) { decks.set(d.id, { ...better(decks.get(d.id), d, o => [o.upd || 0]) }); continue; }
    if (d.lp && lpDeck.has(d.lp)) { deckMap.set(d.id, lpDeck.get(d.lp)); continue; }
    decks.set(d.id, { ...d }); deckMap.set(d.id, d.id);
    if (d.lp) lpDeck.set(d.lp, d.id);
  }

  // Karten: gleiche ID oder gleicher Text im selben Stapel → Text vom zuletzt bearbeiteten, Lernstand vom weiter fortgeschrittenen
  const cards = new Map(), byText = new Map();
  const allCards = [...(a.cards || []), ...(b.cards || [])].filter(c => !deleted[c.id]).sort(byId);
  for (const c0 of allCards) {
    const deckId = deckMap.get(c0.deckId);
    if (!deckId) continue;
    const c = { ...c0, deckId }, tkey = `${deckId}|${c.front}|${c.back}`;
    const exId = cards.has(c.id) ? c.id : byText.get(tkey);
    if (exId) {
      const ex = cards.get(exId);
      const txt = better(ex, c, o => [o.upd || 0]);
      const prog = better(ex, c, o => [o.seen || 0, o.box || 0, o.due || '']);
      const firstSeen = [ex.firstSeen, c.firstSeen].filter(Boolean).sort()[0];
      const upd = maxNum(ex.upd, c.upd);
      cards.set(exId, { ...prog, id: exId, deckId, front: txt.front, back: txt.back, ...((txt.memo ?? prog.memo) ? { memo: txt.memo ?? prog.memo } : {}), ...(upd ? { upd } : {}), ...(firstSeen ? { firstSeen } : {}) });
    } else {
      cards.set(c.id, c);
      byText.set(tkey, c.id);
    }
  }

  // Schularbeiten
  const exams = new Map();
  for (const e of [...(a.exams || []), ...(b.exams || [])].filter(e => !deleted[e.id]).sort(byId)) {
    const ex = exams.get(e.id), w = ex ? better(ex, e, o => [o.upd || 0]) : e;
    exams.set(e.id, { ...w, deckIds: [...new Set((w.deckIds || []).map(id => deckMap.get(id)).filter(Boolean))] });
  }

  // Eigene Fächer
  const customs = new Map();
  for (const s of [...(a.customSubjects || []), ...(b.customSubjects || [])].filter(s => !deleted[s.key]))
    customs.set(s.key, customs.has(s.key) ? better(customs.get(s.key), s, o => [o.upd || 0]) : s);

  // Statistik (Zähler: jeweils der höhere Wert; Tage: pro Tag der höhere Wert)
  // Hausübungen/Termine, Noten, Probe-Schularbeiten: nach ID vereinigen, zuletzt Bearbeitetes gewinnt
  const unionById = (x = [], y = []) => {
    const m = new Map();
    for (const o of [...x, ...y].filter(o => o && !deleted[o.id]).sort(byId)) m.set(o.id, m.has(o.id) ? better(m.get(o.id), o, v => [v.upd || 0]) : o);
    return [...m.values()];
  };
  const customVerbs = unionById(a.customVerbs, b.customVerbs), petBuys = unionById(a.petBuys, b.petBuys), petFeeds = unionById(a.petFeeds, b.petFeeds);
  const goals = mergeMax(a.goals, b.goals);
  const focusLog = unionById(a.focusLog, b.focusLog), chests = unionById(a.chests, b.chests), journal = unionById(a.journal, b.journal), freezeUsed = unionById(a.freezeUsed, b.freezeUsed);
  const advent = unionById(a.advent, b.advent), games = unionById(a.games, b.games), examReviews = unionById(a.examReviews, b.examReviews), labelBest = mergeMax(a.labelBest, b.labelBest);
  const eveningDone = sortObj({ ...(b.eveningDone || {}), ...(a.eveningDone || {}) });
  const todos = unionById(a.todos, b.todos), grades = unionById(a.grades, b.grades), tests = unionById(a.tests, b.tests);
  const timetable = a.timetable && b.timetable ? better(a.timetable, b.timetable, v => [v.upd || 0]) : (a.timetable || b.timetable || null);
  const challengesDone = {};
  for (const src of [a.challengesDone || {}, b.challengesDone || {}]) for (const [k, v] of Object.entries(src)) challengesDone[k] = [...new Set([...(challengesDone[k] || []), ...v])].sort();

  // Statistik: jedes Gerät führt seinen eigenen Anteil (perDev). Anteile werden pro Gerät zusammengeführt
  // (höherer Wert, denn ein Gerät zählt nur hoch) und dann über alle Geräte ADDIERT.
  const sa = a.stats || {}, sb = b.stats || {}, stats = { ...sb, ...sa };
  for (const k of new Set([...Object.keys(sa), ...Object.keys(sb)])) if (typeof (sa[k] ?? sb[k]) === 'number') stats[k] = maxNum(sa[k], sb[k]);
  const perDev = {};
  for (const src of [sa.perDev || {}, sb.perDev || {}]) for (const [dev, share] of Object.entries(src)) perDev[dev] = mergeShare(perDev[dev], share);
  const devs = Object.keys(perDev).sort();
  if (devs.length) {
    const sorted = Object.fromEntries(devs.map(k => [k, perDev[k]]));
    stats.perDev = sorted;
    for (const k of COUNTERS) stats[k] = devs.reduce((n, d) => n + (perDev[d][k] || 0), 0);
    stats.days = sumMaps(devs.map(d => perDev[d].days));
    stats.subjects = sumMaps(devs.map(d => perDev[d].subjects));
  } else {
    stats.days = mergeMax(sa.days, sb.days);
    stats.subjects = mergeMax(sa.subjects, sb.subjects);
  }
  const later = (sa.lastGoalDay || '') > (sb.lastGoalDay || '') ? sa : (sb.lastGoalDay || '') > (sa.lastGoalDay || '') ? sb : (sa.streak || 0) >= (sb.streak || 0) ? sa : sb;
  stats.lastGoalDay = later.lastGoalDay ?? null; stats.streak = later.streak || 0;

  const badges = { ...(b.badges || {}) };
  for (const [k, v] of Object.entries(a.badges || {})) badges[k] = badges[k] && badges[k] < v ? badges[k] : v;
  const history = devs.length ? sumNested(devs.map(d => perDev[d].history)) : maxNested(a.history, b.history);
  const mathLog = {};
  for (const src of [a.mathLog || {}, b.mathLog || {}]) for (const [k, v] of Object.entries(src)) mathLog[k] = [...new Set([...(mathLog[k] || []), ...v])].sort();
  let mathStats = {};
  if (devs.length) {
    for (const d of devs) for (const [t, v] of Object.entries(perDev[d].mathStats || {})) mathStats[t] = sumMaps([mathStats[t], v]);
    mathStats = Object.fromEntries(Object.entries(mathStats).sort());
  } else for (const src of [a.mathStats || {}, b.mathStats || {}]) for (const [k, v] of Object.entries(src)) mathStats[k] = mergeMax(mathStats[k], v);

  // Einstellungen: lokale behalten, aktive Fächer vereinigen
  const subjA = a.settings?.subjects, subjB = b.settings?.subjects;
  const settings = { ...(b.settings || {}), ...(a.settings || {}) };
  if (subjA || subjB) settings.subjects = [...new Set([...(subjA || DEFAULT_SUBJECTS), ...(subjB || DEFAULT_SUBJECTS)])];

  return {
    ...b, ...a,
    decks: [...decks.values()], cards: [...cards.values()], exams: [...exams.values()], customSubjects: [...customs.values()],
    stats, badges, mathLog, mathStats, settings, history, todos, grades, tests, timetable, customVerbs, petBuys, petFeeds, goals, focusLog, chests, journal, freezeUsed, eveningDone, advent, games, examReviews, labelBest, challengesDone: sortObj(challengesDone),
    planDone: { ...(b.planDone || {}), ...(a.planDone || {}) },
    deleted,
  };
}

/* ---------- Verbindung ---------- */
function apply(merged) {
  for (const k of Object.keys(data)) delete data[k];
  Object.assign(data, merged);
  save();
}

function handle(conn, cb) {
  const mine = () => withOwnShare(JSON.parse(JSON.stringify(data)));
  conn.on('open', () => conn.send({ t: 'lernbox', v: 1, data: mine() }));
  conn.on('data', msg => {
    if (!msg || msg.t !== 'lernbox' || !msg.data) return;
    const before = { cards: data.cards.length, decks: data.decks.length, exams: data.exams.length, xp: data.stats.xp };
    apply(mergeData(mine(), msg.data));
    cb.done({ cards: data.cards.length - before.cards, decks: data.decks.length - before.decks, exams: data.exams.length - before.exams, total: data.cards.length });
    setTimeout(() => conn.close(), 2000);
  });
  conn.on('error', e => cb.error(e));
}

const ERR = {
  'peer-unavailable': 'Kein Gerät mit diesem Code gefunden. Stimmt der Code, und ist am anderen Gerät „Code anzeigen“ noch offen?',
  'network': 'Keine Verbindung zum Abgleich-Dienst. Bist du online?',
  'server-error': 'Der Abgleich-Dienst ist gerade nicht erreichbar. Versuch es später nochmal.',
  'browser-incompatible': 'Dieser Browser unterstützt den Abgleich leider nicht.',
};
export const errorText = e => ERR[e?.type] || e?.message || 'Unbekannter Fehler beim Abgleich.';

// Gerät A: Code anzeigen und warten
export async function hostSync(cb) {
  await loadPeer();
  const code = String(Math.floor(100000 + Math.random() * 900000));
  const peer = new window.Peer(PREFIX + code);
  peer.on('open', () => cb.code(code));
  peer.on('connection', conn => { cb.connected?.(); handle(conn, cb); });
  peer.on('error', e => (e.type === 'unavailable-id' ? cb.retry?.() : cb.error(e)));
  return peer;
}

// Gerät B: Code eingeben und verbinden
export async function joinSync(code, cb) {
  await loadPeer();
  const peer = new window.Peer();
  peer.on('open', () => { const conn = peer.connect(PREFIX + code, { reliable: true }); conn.on('open', () => cb.connected?.()); handle(conn, cb); });
  peer.on('error', e => cb.error(e));
  return peer;
}
