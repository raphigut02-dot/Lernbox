import { totalXP, bonusXP, goalFor, freezesLeft, freezeAvailable } from './store.js';
import { play } from './sound.js';
import { ADVENT, ADVENT_ITEMS, ADVENT_BG, ADVENT_ORDER } from './advent.js';
import { DIAGRAMS } from './beschriften.js';
import { makeCards, mathTopicsIn } from './unterlagen.js';
import { data, save, uid, todayStr, addDays, recordAnswer, levelInfo, BADGES, currentStreak, exportJSON, importJSON, resetAll, checkBadges } from './store.js';
import { isDue, applyAnswer, newCard, MAX_BOX } from './srs.js';
import { TOPICS, checkNumber } from './mathgen.js';
import { UEBUNGEN } from './uebungen.js';
import { createPad } from './pad.js';
import { EXPLAIN, explainKey } from './erklaerung.js';
import { speak, langFor, canSpeak } from './speech.js';
import { wikiTerm, wikiSearch, wikiSummary, wikiIntro } from './wiki.js';
import { ACCOUNTS, konto, login, logout, syncNow, initKonto, kontoStatus, needsApply } from './konto.js';
import { frTask, laTask, FR_TENSES, LA_TENSES, frGenerate, laGenerate, LA_KLASSEN } from './konjugation.js';
import { pickEvents, yearText } from './zeitstrahl.js';
import { challengeStatus, claimChallenges, weekKey, CHALLENGE_XP } from './challenges.js';
import { SPECIES, ACCESSORIES, petState, petMood, SHOP_ACC, BACKGROUNDS, FOOD } from './pet.js';
import { sideLines, smartPairs } from './sprache.js';
import { recognizeImage, recognizeMany, lastOCR, looksUnreadable, parseVocab, splitSentences, tokenize, wordCore, suggestClozes } from './ocr.js';
import { LEHRPLAN, LEHRPLAN_QUELLE } from './lehrplan.js';
import { CATALOG, DEFAULT_SUBJECTS, LEHRPLAN_EXTRA } from './faecher.js';
import { EXAM_TYPES, computePlan, upcomingExams, pastExams, examById, examCards, capDueForExams, logMathSession, fmtDay, LEARNED_BOX } from './plan.js';

// Alle bekannten Fächer: Katalog (mit Lehrplan) + selbst angelegte Fächer
export const SUBJECTS = {};
function refreshSubjects() {
  for (const k of Object.keys(SUBJECTS)) delete SUBJECTS[k];
  Object.assign(SUBJECTS, CATALOG);
  for (const c of data.customSubjects || []) SUBJECTS[c.key] = c;
}
refreshSubjects();
// Fächer, die auf der Startseite angezeigt werden
const activeKeys = () => (data.settings.subjects || DEFAULT_SUBJECTS).filter(k => SUBJECTS[k]);
const setActive = keys => { data.settings.subjects = keys; save(); };
const LP = { ...LEHRPLAN, ...LEHRPLAN_EXTRA };
// Übungsthemen: Mathe (mathgen.js) und die anderen Fächer (uebungen.js) – jede Aufgabe wird neu erzeugt
const topicById = id => TOPICS.find(t => t.id === id) || UEBUNGEN.find(t => t.id === id);
const topicSubject = id => UEBUNGEN.find(t => t.id === id)?.subject || 'mathe';
const uebOf = k => (k === 'mathe' ? TOPICS : UEBUNGEN.filter(t => t.subject === k));
const normAns = s => noAcc(String(s).toLowerCase()).replace(/[’`´]/g, "'").replace(/\s*\/\s*/g, '/').replace(/[.!?]+$/, '').replace(/\s+/g, ' ').trim();
function checkInp(inp, v) {
  if (!inp.text) return checkNumber(v, inp.answer, inp.tol);
  if (!String(v).trim()) return null;
  const n = normAns(v);
  return [inp.answer, ...(inp.accept || [])].some(a => normAns(a) === n);
}
const isTextTask = t => !!t.choices || t.inputs.some(i => i.text);
function taskInputsHTML(t, pen) {
  if (t.choices) return `<div class="options ueb-opts">${t.choices.map((c, k) => `<button type="button" class="btn option" data-act="taskPick" data-k="${k}">${esc(c)}</button>`).join('')}</div><input type="hidden" name="a0">`;
  return t.inputs.map((inp, i) => `<label class="math-in ${inp.text ? 'text' : ''}"><span>${inp.label}</span><input class="input" name="a${i}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" ${pen ? 'placeholder="✏️"' : ''}>${inp.unit ? `<em>${inp.unit}</em>` : ''}</label>`).join('');
}
const markChoices = (t, picked) => document.querySelectorAll('[data-act="taskPick"]').forEach(b => { b.disabled = true; if (b.textContent === t.inputs[0].answer) b.classList.add('right'); else if (b.textContent === picked) b.classList.add('wrong'); });
const PRIMARY = '#5b5bd6';

/* ---------- Hilfsfunktionen ---------- */
const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = s => esc(s).replace(/\n/g, '<br>');
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const deckById = id => data.decks.find(d => d.id === id);
const cardById = id => data.cards.find(c => c.id === id);
const cardsOfDeck = id => data.cards.filter(c => c.deckId === id);
const cardsOfSubject = k => { const ids = new Set(data.decks.filter(d => d.subject === k).map(d => d.id)); return data.cards.filter(c => ids.has(c.deckId)); };
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const isIPad = () => /iPad/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const penMode = () => data.settings.penMode ?? isIPad();
const isIOS = () => /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

// „dran“ = schon gelernte Karte, die wiederholt werden soll; nie gelernte Karten zählen als „neu“
const isReview = c => c.seen && isDue(c);

// Gelöschtes merken, damit es beim Geräte-Abgleich nicht wieder auftaucht
const markDeleted = (...ids) => { data.deleted = data.deleted || {}; for (const id of ids) data.deleted[id] = todayStr(); };

// Vorlesen: Sprache des Stapels (nur Vokabel-Stapel mit Stimme)
const speakLang = d => (d?.type === 'vokabel' ? langFor(SUBJECTS[d.subject]) : null);
const speakBtn = (text, lang) => (lang && canSpeak()
  ? `<button type="button" class="speak" data-act="speak" data-lang="${lang}" data-t="${esc(text)}" aria-label="Vorlesen">🔊</button>` : '');
// „Mehr erfahren“ nur bei Wissenskarten (nicht bei Vokabeln)
const wikiBtn = (c, d) => (d?.type !== 'vokabel' ? `<button type="button" class="wiki-btn" data-act="wiki" data-id="${c.id}">📚 Mehr erfahren</button>` : '');

let S = null; // aktuelle Lern-Sitzung

function setHeader(title, back, color) {
  $('#title').textContent = title;
  const b = $('#back');
  b.hidden = !back;
  if (back) b.href = back;
  document.documentElement.style.setProperty('--accent', color || PRIMARY);
  const st = currentStreak(), pill = $('#streakPill');
  pill.textContent = `🔥 ${st}`;
  pill.classList.toggle('off', !st);
}
const setFocus = on => document.body.classList.toggle('focus', on);
const progressBar = p => `<div class="progress"><i style="width:${Math.round(p * 100)}%"></i></div>`;

function toast(msg, ms = 2600) {
  const t = document.createElement('div');
  t.className = 'toast'; t.textContent = msg;
  $('#toasts').appendChild(t);
  setTimeout(() => t.remove(), ms);
}

function modal(html, onMount) {
  const bg = document.createElement('div');
  bg.className = 'modal-bg';
  bg.innerHTML = `<div class="modal" role="dialog">${html}</div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.addEventListener('click', e => { if (e.target === bg || e.target.closest('[data-close]')) close(); });
  onMount?.(bg.firstElementChild, close);
  const first = bg.querySelector('input, textarea');
  if (first && window.innerWidth > 700) first.focus();
  return close;
}

// Feiern: Tagesziel, Level-Aufstieg, Abzeichen (nacheinander)
const celebrations = [];
let celebrating = false;
function celebrate(icon, title, text) { celebrations.push({ icon, title, text }); if (!celebrating) nextCelebration(); }
function nextCelebration() {
  const c = celebrations.shift();
  if (!c) { celebrating = false; return; }
  celebrating = true;
  const el = document.createElement('div');
  el.className = 'celebrate';
  el.innerHTML = `<div><div class="big">${c.icon}</div><h2>${esc(c.title)}</h2><p>${esc(c.text)}</p></div>`;
  document.body.appendChild(el);
  const colors = ['#f59e0b', '#ef4444', '#8b5cf6', '#10b981', '#3b82f6', '#ec4899'];
  for (let i = 0; i < 40; i++) {
    const f = document.createElement('i');
    f.className = 'confetti';
    f.style.left = Math.random() * 100 + 'vw';
    const lvl = levelInfo(totalXP()).level, fancy = lvl >= 10 ? ['⭐', '🌈', '💎', '✨'] : lvl >= 5 ? ['⭐', '✨'] : null;
    if (fancy && i % 3 === 0) { f.textContent = fancy[i % fancy.length]; f.classList.add('emoji'); } else f.style.background = colors[i % colors.length];
    f.style.animationDuration = 1.6 + Math.random() * 1.6 + 's';
    f.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(f);
    setTimeout(() => f.remove(), 3800);
  }
  const done = () => { el.remove(); clearTimeout(timer); nextCelebration(); };
  const timer = setTimeout(done, 3200);
  el.addEventListener('click', done);
}
function handleEvents(ev) {
  if (ev.ok !== undefined) sound(ev.ok ? 'ok' : 'bad');
  if (ev.freezeUsed) celebrate('❄️', 'Streak gerettet!', 'Dein Streak-Schutz hat den ausgelassenen Tag aufgefangen.');
  if (ev.goalReached) { sound('goal'); celebrate('🎯', 'Tagesziel geschafft!', `🔥 ${plural(currentStreak(), 'Tag', 'Tage')} in Folge${chestToday() ? '' : ' · 🎁 Überraschungskiste wartet!'}`); }
  if (ev.levelUp) sound('level');
  if (ev.levelUp) celebrate('⭐', `Level ${ev.levelUp}!`, 'Du wirst immer besser.');
  for (const b of ev.badges) celebrate(b.icon, `Abzeichen: ${b.name}`, b.desc);
  if (ev.levelUp) checkPetEvolution();
  $('#streakPill').textContent = `🔥 ${currentStreak()}`;
  $('#streakPill').classList.toggle('off', !currentStreak());
}

/* ---------- Navigation ---------- */
function route() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').map(decodeURIComponent);
  const [p0, p1, p2, p3] = parts;
  ensureTodayGoal();
  S?.pad?.destroy();
  S?.peer?.destroy();
  S?.stop?.();
  if (S?.timer) clearInterval(S.timer);
  if (canSpeak()) speechSynthesis.cancel();
  S = null;
  setFocus(false);
  const tab = !p0 ? 'start' : (p0 === 'fach' && p1 === 'mathe') || (p0 === 'mathe' && topicSubject(p1) === 'mathe') || p0 === 'funktionen' ? 'mathe' : p0 === 'mathe' ? 'start' : ['aufgaben', 'noten', 'stundenplan', 'probe', 'rueckblick', 'unterlagen'].includes(p0) ? 'plan' : p0 === 'bericht' ? 'erfolge' : p0;
  document.querySelectorAll('.tabbar a').forEach(a => a.classList.toggle('active', a.dataset.tab === tab));
  window.scrollTo(0, 0);
  if (!konto() && !sessionStorage.getItem('lernbox-spaeter')) return renderLogin();
  if (needsApply() && calmNow(p0, p1)) setTimeout(() => syncNow(), 300);
  switch (p0) {
    case 'fach': return renderSubject(p1);
    case 'stapel': return renderDeck(p1);
    case 'lernen': return startLearn(p1, p2 === 'frei');
    case 'quiz': return startQuiz(p1);
    case 'schreiben': return startWrite(p1);
    case 'mathe': return startMath(p1, p2);
    case 'plan': return p1 === 'neu' ? renderExamForm() : p1 === 'bearbeiten' ? renderExamForm(p2) : renderPlan();
    case 'import': return startImport(p1);
    case 'faecher': return renderSubjectManager();
    case 'abgleich': return renderKonto();
    case 'probe': return startProbe(p1);
    case 'fehler': return renderErrors();
    case 'hoeren': return startHear(p1);
    case 'verben': return p2 === 'eigene' ? renderMyVerbs(p1) : p2 === 'neu' ? verbEditor(p1) : p2 === 'bearbeiten' ? verbEditor(p1, p3) : startVerbs(p1);
    case 'zeitstrahl': return startTimeline();
    case 'haustier': return renderPet(p1 || '');
    case 'aufgaben': return renderTodos();
    case 'noten': return renderGrades();
    case 'stundenplan': return renderTimetable();
    case 'bericht': return renderReport();
    case 'fokus': return renderFocus();
    case 'tagebuch': return renderJournal();
    case 'erinnerungen': return renderReminders();
    case 'advent': return renderAdvent();
    case 'tipps': return renderTips();
    case 'unterlagen': return startUnterlagen(p1);
    case 'beschriften': return p1 ? startLabel(p1) : renderLabelList();
    case 'funktionen': return startFunc(p1 || 'entdecken');
    case 'rueckblick': return renderReview(p1);
    case 'erfolge': return renderAchievements();
    case 'einstellungen': return renderSettings();
    default: return renderHome();
  }
}
const go = h => { if (location.hash === h) route(); else location.hash = h; };

// Klicks: alle Elemente mit data-act="…"
const A = {};
A.speak = el => speak(el.dataset.t, el.dataset.lang);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]');
  if (!el || !A[el.dataset.act]) return;
  e.preventDefault();
  A[el.dataset.act](el, e);
});

/* ---------- Startseite ---------- */
function greeting() {
  const h = new Date().getHours();
  return h < 5 ? 'Noch wach' : h < 11 ? 'Guten Morgen' : h < 17 ? 'Hallo' : h < 22 ? 'Guten Abend' : 'Noch wach';
}

function renderHome() {
  checkChallengeRewards();
  checkPetEvolution();
  syncReminders();
  setHeader('Lernbox');
  const t = data.stats.days[todayStr()] || 0, goal = goalToday();
  const lv = levelInfo(totalXP()), streak = currentStreak();
  const dueAll = data.cards.filter(isReview).length;
  const name = data.settings.name;
  const tiles = activeKeys().map(k => [k, SUBJECTS[k]]).map(([k, s]) => {
    const cards = cardsOfSubject(k), due = cards.filter(isReview).length;
    const meta = uebOf(k).length ? `${uebOf(k).length} Übungsthemen${cards.length ? ' · ' + plural(cards.length, 'Karte', 'Karten') : ''}` : cards.length ? plural(cards.length, 'Karte', 'Karten') : 'Noch leer';
    return `<a class="subject" href="#/fach/${k}" style="--c:${s.color}">
      ${due ? `<span class="badge-due">${due}</span>` : ''}
      <span class="ico">${s.icon}</span><span class="name">${esc(s.name)}</span><span class="meta">${meta}</span></a>`;
  }).join('') + `<a class="subject add" href="#/faecher"><span class="ico">＋</span><span class="name">Fach hinzufügen</span><span class="meta">${Object.keys(CATALOG).length} Fächer mit Lehrplan</span></a>`;
  const showHint = !isStandalone() && !data.settings.hideInstallHint;
  view.innerHTML = `
    <section class="hero">
      <div class="hero-text">
        <p class="hello">${greeting()}${name ? ', ' + esc(name) : ''}!</p>
        <h2>${t >= goal ? 'Tagesziel geschafft 🎉' : t === 0 ? 'Bereit für heute?' : `Noch ${goal - t} richtige bis zum Tagesziel`}</h2>
        <div class="chips"><span class="chip">🔥 ${plural(streak, 'Tag', 'Tage')}</span><span class="chip">⭐ Level ${lv.level}</span><span class="chip">${totalXP()} XP</span>${freezesLeft() ? `<span class="chip">❄️ ${freezesLeft()}</span>` : ''}<a class="chip chip-link" href="#/fokus">🍅 ${focusActive() ? 'läuft' : 'Fokus'}</a></div>
      </div>
      <div class="ring" style="--p:${Math.min(1, t / goal)}"><span>${t}/${goal}</span></div>
    </section>
    ${data.goalWhy?.date === todayStr() ? `<p class="goal-why">🎯 Tagesziel heute: <b>${goal} richtige Antworten</b> – wegen: ${esc(data.goalWhy.text)}</p>` : ''}
    ${data.decks.length ? homePlanHTML() : ''}
    ${adventHomeHTML()}
    ${nudgeHTML()}
    ${reviewHomeHTML()}
    ${tipHTML()}
    ${chestHTML()}
    ${eveningHTML()}
    ${journalPromptHTML()}
    ${homeTodosHTML()}
    ${homeTomorrowHTML()}
    ${data.decks.length ? `<div class="home-duo">${petCardHTML()}${errorBtnHTML()}</div>${challengesHTML(true)}` : ''}
    ${dueAll ? `<a class="due-banner" href="#/lernen/alle"><span>🃏 ${plural(dueAll, 'Karte ist', 'Karten sind')} heute dran</span><b>Lernen →</b></a>` : ''}
    <h3 class="section-title">Fächer</h3>
    <div class="subject-grid">${tiles}</div>
    ${!data.decks.length ? `<div class="hint-box"><p>👋 <b>Neu hier?</b> Lade den Stoff der 5. Klasse nach dem österreichischen Lehrplan – fertige Lernkarten für deine Fächer. Weitere Fächer fügst du mit „＋ Fach hinzufügen“ dazu. Eigene Stapel kannst du jederzeit dazu anlegen.</p></div>
      <div class="footer-actions"><button class="btn primary" data-act="loadLehrplanAll">📚 Stoff der 5. Klasse laden</button></div>` : ''}
    ${showHint ? `<div class="hint-box"><p>📲 <b>Als App installieren:</b> ${isIOS() ? 'Tippe in Safari auf <b>Teilen</b> (□↑) und dann auf <b>„Zum Home-Bildschirm“</b>.' : 'Öffne das Browser-Menü und wähle <b>„App installieren“</b> bzw. <b>„Zum Startbildschirm hinzufügen“</b>.'}</p><button data-act="hideHint" aria-label="Ausblenden">✕</button></div>` : ''}
  `;
}
A.hideHint = () => { data.settings.hideInstallHint = true; save(); renderHome(); };
// Lehrplan-Stapel anlegen (jeden höchstens einmal)
function addLehrplanDeck(subject, def) {
  if (data.decks.some(d => d.lp === def.key)) return 0;
  const d = { id: uid(), subject, name: def.name, type: def.type, dir: 'vor', lp: def.key, created: Date.now() };
  data.decks.push(d);
  for (const [f, b] of def.cards) data.cards.push(newCard(d.id, f, b, uid()));
  return def.cards.length;
}
A.loadLehrplanAll = () => {
  let n = 0;
  for (const k of activeKeys()) for (const def of LP[k]?.decks || []) n += addLehrplanDeck(k, def);
  save(); toast(`📚 ${n} Lernkarten geladen`); renderHome();
};
A.lpPick = el => {
  const key = el.dataset.subject, lp = LP[key];
  modal(`<h2>📚 Lehrplan-Stapel</h2><p class="muted small" style="margin-top:-6px">${esc(lp.info)}</p>
    <form id="f"><div class="list" style="margin-bottom:14px">${lp.decks.map(d => {
      const has = data.decks.some(x => x.lp === d.key);
      return `<label class="li" style="cursor:pointer"><span>${esc(d.name)} <span class="muted small">· ${d.cards.length} Karten</span></span>
        <input type="checkbox" name="d" value="${d.key}" ${has ? 'checked disabled' : 'checked'} style="width:22px;height:22px"></label>`;
    }).join('')}</div>
    <p class="muted small">Schon vorhandene Stapel sind ausgegraut und werden nicht doppelt angelegt.</p>
    <div class="row"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Hinzufügen</button></div></form>`,
  (m, close) => {
    $('#f', m).addEventListener('submit', e => {
      e.preventDefault();
      const keys = [...m.querySelectorAll('input[name=d]:checked:not(:disabled)')].map(i => i.value);
      let n = 0;
      for (const def of lp.decks) if (keys.includes(def.key)) n += addLehrplanDeck(key, def);
      save(); close();
      toast(n ? `📚 ${n} Lernkarten hinzugefügt` : 'Nichts Neues hinzugefügt');
      renderSubject(key);
    });
  });
};

/* ---------- Fach ---------- */
function renderSubject(key) {
  const s = SUBJECTS[key];
  if (!s) return go('#/');
  setHeader(s.name, '#/', s.color);
  const decks = data.decks.filter(d => d.subject === key);
  const due = cardsOfSubject(key).filter(isReview).length;
  const deckHTML = decks.map(d => {
    const cards = cardsOfDeck(d.id), dd = cards.filter(isReview).length;
    const sure = cards.length ? cards.filter(c => c.box >= 4).length / cards.length : 0;
    return `<a class="deck" href="#/stapel/${d.id}"><div class="info"><div class="name">${esc(d.name)}</div>
      <div class="meta">${d.type === 'vokabel' ? 'Vokabeln' : 'Fragen & Begriffe'} · ${plural(cards.length, 'Karte', 'Karten')}</div>
      <div class="bar"><i style="width:${Math.round(sure * 100)}%"></i></div></div>
      ${dd ? `<span class="due">${dd}</span>` : '<span class="muted">›</span>'}</a>`;
  }).join('');
  const lp = LP[key], missing = lp ? lp.decks.filter(d => !data.decks.some(x => x.lp === d.key)).length : 0;
  const topic = t => `<a class="topic" href="#/mathe/${t.id}"><span>${t.icon}</span>${t.name}</a>`;
  view.innerHTML = `
    ${lp ? `<details class="card lp-card"><summary><b>📚 Lehrplan 5. Klasse</b><span class="muted small">${missing ? missing + ' Stapel noch nicht geladen' : 'alle Stapel geladen ✓'}</span></summary>
      <p class="muted small">${esc(lp.info)}</p>
      <ul>${lp.punkte.map(([t, d]) => `<li><b>${esc(t)}:</b> ${esc(d)}</li>`).join('')}</ul>
      <p class="muted small">Quelle: <a href="${LEHRPLAN_QUELLE}" target="_blank" rel="noopener">Lehrplan AHS im RIS</a></p>
      ${missing ? `<button class="btn primary small" data-act="lpPick" data-subject="${key}">Lehrplan-Stapel hinzufügen</button>` : ''}</details>` : ''}
    ${key === 'mathe' ? `<h3 class="section-title">Übungen zum Stoff der 5. Klasse</h3>
      <div class="topic-grid">${TOPICS.filter(t => t.lp).map(topic).join('')}<a class="topic" href="#/funktionen"><span>📈</span>Funktionen zeichnen &amp; ablesen</a></div>
      <h3 class="section-title">Wiederholung Unterstufe</h3>
      <div class="topic-grid">${TOPICS.filter(t => !t.lp).map(topic).join('')}</div>
      <h3 class="section-title">Lernkarten (Formeln, Begriffe)</h3>` : ''}
    ${key !== 'mathe' && uebOf(key).length ? `<h3 class="section-title">🏋️ Übungen – jede Aufgabe neu</h3>
      <div class="topic-grid">${uebOf(key).map(topic).join('')}</div>
      <h3 class="section-title">Lernkarten</h3>` : ''}
    ${due ? `<a class="btn primary" style="width:100%;margin:8px 0 14px" href="#/lernen/fach:${key}">🃏 Alle fälligen lernen (${due})</a>` : ''}
    ${decks.length ? `<div class="deck-list">${deckHTML}</div>` : `<div class="empty"><div class="big">${s.icon}</div><p>Noch keine Stapel in ${s.name}.<br>Ein Stapel ist z. B. eine Lektion oder ein Kapitel.</p></div>`}
    <div class="footer-actions"><button class="btn primary" data-act="newDeck" data-subject="${key}">＋ Neuer Stapel</button></div>
    ${subjectExtrasHTML(key)}`;
}

A.newDeck = el => {
  const key = el.dataset.subject, s = SUBJECTS[key];
  modal(`<h2>Neuer Stapel in ${s.name}</h2>
    <form id="f"><div class="field"><label>Name</label><input class="input" name="name" placeholder="${s.foreign ? 'z. B. Lektion 3' : 'z. B. Kapitel Zelle'}" required maxlength="60"></div>
    <div class="field"><label>Art</label><select class="input" name="type">
      <option value="vokabel" ${s.foreign ? 'selected' : ''}>Vokabeln (${s.foreign || 'Fremdwort'} ↔ Deutsch)</option>
      <option value="frage" ${s.foreign ? '' : 'selected'}>Fragen & Begriffe</option></select></div>
    <div class="row"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Anlegen</button></div></form>`,
  (m, close) => {
    $('#f', m).addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target);
      const d = { id: uid(), subject: key, name: fd.get('name').trim() || 'Neuer Stapel', type: fd.get('type'), dir: 'vor', created: Date.now() };
      data.decks.push(d); save(); close(); go('#/stapel/' + d.id);
    });
  });
};

/* ---------- Stapel ---------- */
function labels(d) {
  const f = SUBJECTS[d.subject].foreign;
  return d.type === 'vokabel' ? [f || 'Fremdwort', 'Deutsch'] : ['Frage / Begriff', 'Antwort'];
}

function renderDeck(id) {
  const d = deckById(id);
  if (!d) return go('#/');
  const s = SUBJECTS[d.subject];
  setHeader(d.name, '#/fach/' + d.subject, s.color);
  const cards = cardsOfDeck(id), due = cards.filter(isReview).length, fresh = cards.filter(c => !c.seen).length, sure = cards.filter(c => c.box >= 4).length;
  const [l1] = labels(d);
  const dl = speakLang(d);
  const list = cards.map(c => `<div class="card-item" data-act="editCard" data-id="${c.id}">
      <div class="txt"><div>${esc(c.front)}</div><div>${esc(c.back)}</div></div>${speakBtn(c.front, dl)}
      <div class="dots" title="Lernfortschritt">${Array.from({ length: MAX_BOX }, (_, i) => `<i class="${i < c.box ? 'on' : ''}"></i>`).join('')}</div></div>`).join('');
  view.innerHTML = `
    ${d.auto ? `<div class="feedback neutral small" style="margin:0 0 12px">✨ Automatisch angelegt${d.source ? ` – Lückentexte aus <a href="${esc(d.source)}" target="_blank" rel="noopener">Wikipedia: ${esc(d.sourceTitle || d.name)}</a>` : ''}. Tippe auf eine Karte, um sie zu ändern, oder ergänze Karten per Foto aus dem Buch.</div>` : ''}
    <div class="stats-row"><div class="stat"><b>${cards.length}</b><span>Karten</span></div><div class="stat"><b>${due}</b><span>heute dran</span></div><div class="stat"><b>${sure}</b><span>sitzen sicher</span></div></div>
    <div class="actions-grid">
      <a class="action primary" href="#/lernen/${id}">🃏 Lernen<small>${due ? plural(due, 'Karte', 'Karten') + ' dran' : fresh ? fresh + ' neu' : 'Alles erledigt'}</small></a>
      <a class="action" href="#/quiz/${id}">❓ Quiz<small>Multiple Choice</small></a>
      ${d.type === 'vokabel' ? `<a class="action" href="#/schreiben/${id}">✍️ Schreiben<small>Wort eintippen</small></a>` : ''}
      ${speakLang(d) && canSpeak() ? `<a class="action" href="#/hoeren/${id}">🎧 Hören<small>Gehörtes schreiben</small></a>` : ''}
      <a class="action" href="#/import/${id}">📷 Aus Foto<small>Text erkennen</small></a>
    </div>
    ${d.type === 'vokabel' ? `<div class="segmented">
      <button data-act="setDir" data-v="vor" class="${d.dir === 'vor' ? 'on' : ''}">${esc(l1)} → Deutsch</button>
      <button data-act="setDir" data-v="rueck" class="${d.dir === 'rueck' ? 'on' : ''}">Deutsch → ${esc(l1)}</button>
      <button data-act="setDir" data-v="mix" class="${d.dir === 'mix' ? 'on' : ''}">Gemischt</button></div>` : ''}
    <div class="row-between"><h3>Karten</h3><button class="btn small primary" data-act="addCard">＋ Karte</button></div>
    ${cards.length ? `<div class="card-list">${list}</div>` : '<div class="empty"><p>Noch keine Karten. Tippe auf <b>＋ Karte</b> oder erstelle sie mit <b>📷 Aus Foto</b>.</p></div>'}
    <div class="footer-actions"><button class="btn small" data-act="renameDeck">Umbenennen</button><button class="btn small danger" data-act="deleteDeck">Stapel löschen</button></div>`;
  S = { kind: 'deck', deckId: id };
}
A.setDir = el => { const d = deckById(S.deckId); d.dir = el.dataset.v; d.upd = Date.now(); save(); renderDeck(d.id); };
A.renameDeck = () => {
  const d = deckById(S.deckId);
  const n = prompt('Neuer Name für den Stapel:', d.name);
  if (n && n.trim()) { d.name = n.trim().slice(0, 60); d.upd = Date.now(); save(); renderDeck(d.id); }
};
A.deleteDeck = () => {
  const d = deckById(S.deckId), n = cardsOfDeck(d.id).length;
  if (!confirm(`Stapel „${d.name}“ mit ${plural(n, 'Karte', 'Karten')} wirklich löschen? Das kann man nicht rückgängig machen.`)) return;
  markDeleted(d.id, ...cardsOfDeck(d.id).map(c => c.id));
  data.cards = data.cards.filter(c => c.deckId !== d.id);
  data.decks = data.decks.filter(x => x.id !== d.id);
  save(); toast('Stapel gelöscht'); go('#/fach/' + d.subject);
};

function cardEditor(deckId, card) {
  const d = deckById(deckId), [l1, l2] = labels(d);
  modal(`<h2>${card ? 'Karte bearbeiten' : 'Neue Karte'}</h2>
    <form id="f"><div class="field"><label>${esc(l1)}</label><textarea class="input" name="front" rows="2" required style="min-height:70px">${esc(card?.front)}</textarea></div>
    <div class="field"><label>${esc(l2)}</label><textarea class="input" name="back" rows="2" required style="min-height:70px">${esc(card?.back)}</textarea></div>
    <div class="field"><label>💡 Eselsbrücke (optional)</label><input class="input" name="memo" value="${esc(card?.memo || '')}" maxlength="200" placeholder="Merkhilfe, erscheint bei Fehlern"></div>
    ${d.type === 'vokabel' ? '<p class="muted small">Tipp: Mehrere richtige Antworten mit Komma trennen, z. B. „schön, hübsch“.</p>' : ''}
    ${card ? `<div class="row" style="justify-content:flex-start;margin-bottom:10px">${speakBtn(card.front, speakLang(d))}${wikiBtn(card, d)}</div>` : ''}
    <div class="row">${card ? '<button type="button" class="btn danger" data-act="deleteCard">Löschen</button><span style="flex:1"></span>' : ''}
      <button type="button" class="btn ghost" data-close>${card ? 'Abbrechen' : 'Fertig'}</button>
      <button class="btn primary">${card ? 'Speichern' : 'Speichern & nächste'}</button></div></form>`,
  (m, close) => {
    m.dataset.cardId = card?.id || '';
    const f = $('#f', m);
    f.addEventListener('submit', e => {
      e.preventDefault();
      const front = f.front.value.trim(), back = f.back.value.trim();
      if (!front || !back) return;
      const memo = f.memo.value.trim();
      if (card) { card.front = front; card.back = back; card.memo = memo; card.upd = Date.now(); save(); close(); }
      else {
        data.cards.push({ ...newCard(deckId, front, back, uid()), ...(memo ? { memo } : {}) }); save();
        f.reset(); f.front.focus(); toast('Karte gespeichert', 1200);
      }
      renderDeck(deckId);
    });
    // Enter im ersten Feld springt ins zweite
    f.front.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.back.focus(); } });
    f.back.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); f.requestSubmit(); } });
  });
}
A.addCard = () => cardEditor(S.deckId);
A.editCard = el => cardEditor(S.deckId, cardById(el.dataset.id));
A.deleteCard = el => {
  const m = el.closest('.modal'), c = cardById(m.dataset.cardId);
  if (!c || !confirm('Diese Karte löschen?')) return;
  markDeleted(c.id);
  data.cards = data.cards.filter(x => x.id !== c.id); save();
  m.parentElement.remove(); renderDeck(c.deckId);
};

/* ---------- Lernkarten-Sitzung ---------- */
function directionFor(d) { return d.type === 'vokabel' && (d.dir === 'rueck' || (d.dir === 'mix' && Math.random() < 0.5)); }

function startLearn(target, free) {
  let cards, back, title, color;
  if (target === 'alle') { cards = data.cards; back = '#/'; title = 'Alle Fächer'; }
  else if (target?.startsWith('fach:')) { const k = target.slice(5); cards = cardsOfSubject(k); back = '#/fach/' + k; title = SUBJECTS[k]?.name; color = SUBJECTS[k]?.color; }
  else if (target?.startsWith('plan:')) return startPlanLearn(target);
  else if (target === 'fehler' || target?.startsWith('fehler:')) {
    const k = target.split(':')[1];
    cards = (k ? cardsOfSubject(k) : data.cards).filter(isErrorCard).sort((a, b) => (b.wrong || 0) - (a.wrong || 0));
    back = '#/fehler'; title = 'Fehlertraining' + (k && SUBJECTS[k] ? ': ' + SUBJECTS[k].name : ''); color = SUBJECTS[k]?.color;
    var errorMode = true;
  }
  else if (target === 'abend') {
    cards = shuffle(data.cards.filter(c => c.last === todayStr())).slice(0, 5); back = '#/'; title = '🌙 Abend-Wiederholung';
    free = true; var eveKey = todayStr();
  }
  else { const d = deckById(target); if (!d) return go('#/'); cards = cardsOfDeck(d.id); back = '#/stapel/' + d.id; title = d.name; color = SUBJECTS[d.subject].color; }
  setHeader(title || 'Lernen', back, color);
  setFocus(true);
  const pool = free || errorMode ? cards : cards.filter(isDue);
  if (!pool.length) {
    view.innerHTML = `<div class="end"><div class="big">${cards.length ? '🎉' : '🗂️'}</div>
      <h2>${errorMode ? 'Keine offenen Fehler!' : cards.length ? 'Für heute ist alles erledigt!' : 'Noch keine Karten'}</h2>
      <p>${cards.length ? 'Die Karten kommen wieder, wenn es Zeit zum Wiederholen ist.' : 'Lege zuerst ein paar Karten an.'}</p>
      <div class="stack" style="margin-top:22px">${cards.length ? `<a class="btn primary" href="#/lernen/${encodeURIComponent(target)}/frei">Trotzdem alle üben</a>` : ''}<a class="btn" href="${back}">Zurück</a></div></div>`;
    return;
  }
  const ordered = free ? shuffle(pool) : [...shuffle(pool.filter(c => c.seen)), ...shuffle(pool.filter(c => !c.seen))];
  const queue = ordered.slice(0, free ? 40 : 30).map(c => ({ id: c.id, rev: directionFor(deckById(c.deckId)), retry: false }));
  // Schwache Stelle zuerst: bis zu 3 Fehlerkarten aus demselben Bereich an den Anfang
  if (!free && !errorMode) {
    const weak = cards.filter(isErrorCard).sort((a, b) => (b.wrong || 0) - (a.wrong || 0)).slice(0, 3), ids = new Set(weak.map(c => c.id));
    for (let i = queue.length - 1; i >= 0; i--) if (ids.has(queue[i].id)) queue.splice(i, 1);
    queue.unshift(...weak.map(c => ({ id: c.id, rev: directionFor(deckById(c.deckId)), retry: false, weak: true })));
  }
  S = { kind: 'learn', queue, total: queue.length, done: 0, right: 0, wrong: 0, xp: 0, free, back, flipped: false, eveKey };
  renderLearnCard();
}

// Lernrunde aus dem Lernplan: neue Karten, Wiederholung oder Generalprobe
function startPlanLearn(target) {
  const [, eid, mode] = target.split(':');
  const e = examById(eid);
  if (!e) return go('#/plan');
  const p = computePlan(e), s = SUBJECTS[e.subject];
  setHeader(mode === 'neu' ? 'Neue Karten' : mode === 'wdh' ? 'Wiederholen' : 'Generalprobe', '#/plan', s.color);
  setFocus(true);
  const ec = examCards(e);
  let pool = mode === 'neu' ? ec.filter(c => !c.seen).slice(0, p.newTodo)
    : mode === 'wdh' ? shuffle(ec.filter(c => c.seen && isDue(c))).slice(0, 40)
    : shuffle(ec).sort((a, b) => (a.box || 0) - (b.box || 0)).slice(0, 50);
  if (!pool.length) {
    view.innerHTML = `<div class="end"><div class="big">🎉</div><h2>Dafür gibt es heute nichts mehr zu tun!</h2><div class="stack" style="margin-top:22px"><a class="btn primary" href="#/plan">Zum Lernplan</a></div></div>`;
    return;
  }
  if (mode === 'neu') pool = shuffle(pool);
  const queue = pool.map(c => ({ id: c.id, rev: directionFor(deckById(c.deckId)), retry: false }));
  S = { kind: 'learn', queue, total: queue.length, done: 0, right: 0, wrong: 0, xp: 0, free: false, back: '#/plan', flipped: false,
    planKey: mode === 'alle' ? `${e.id}:${todayStr()}:karten` : null };
  renderLearnCard();
}

// Antwort prüfen (ohne Selbstbewertung): Artikel im Deutschen egal, Akzente/kleine Tippfehler bei langen Wörtern verziehen
const ART_DE = /^(der|die|das|den|dem|des|ein|eine|einen|einem|einer)\s+/;
const normA = s => s.toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[’`´]/g, "'")
  .replace(/\bvor christus\b/g, 'v chr').replace(/\bnach christus\b/g, 'n chr')
  .replace(/[.!?¿¡"„“:;]/g, ' ').replace(/\s+/g, ' ').trim();
const noAcc = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
// Abstand zweier Wörter; vertauschte Nachbarbuchstaben zählen als 1 Fehler
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 1) return 2;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
  }
  return d[a.length][b.length];
}
// Tippfehler nur verzeihen, wenn genau EIN langes Wort (ab 6 Buchstaben, keine Zahl) um 1 Zeichen abweicht
function smallTypo(a, u) {
  const wa = a.split(' '), wu = u.split(' ');
  if (wa.length !== wu.length) return false;
  const diff = wa.map((w, i) => [w, wu[i]]).filter(([x, y]) => x !== y);
  return diff.length === 1 && diff[0][0].length >= 6 && !/\d/.test(diff[0][0] + diff[0][1]) && lev(diff[0][0], diff[0][1]) <= 1;
}
function judge(input, answer, foreign = false) {
  const strip = x => (foreign ? x : x.replace(ART_DE, ''));
  const u = strip(normA(input));
  if (!u) return 'wrong';
  const alts = [answer, ...answer.split(/[,;/]|\boder\b/)].map(normA).map(strip).filter(Boolean);
  if (alts.includes(u)) return 'ok';
  if (alts.map(noAcc).includes(noAcc(u))) return 'accent';
  if (alts.some(a => smallTypo(noAcc(a), noAcc(u)))) return 'typo';
  return 'wrong';
}

// Welche Abfrage passt zur Karte?
const stripParens = t => t.replace(/\(.*?\)/g, '').trim();
const isShort = back => { const core = stripParens(back).replace(ART_DE, ''); return core.split(/\s+/).filter(Boolean).length <= 4 && core.length <= 40; };
function clozeWord(text) {
  const toks = tokenize(text);
  let best = -1, score = 0;
  toks.forEach((t, j) => {
    const w = wordCore(t);
    let sc = 0;
    if (/^\d{2,4}$/.test(w)) sc = 100;
    else if (/^\p{Lu}/u.test(w) && w.length >= 5 && j > 0) sc = 20 + w.length;
    else if (/^\p{Lu}/u.test(w) && w.length >= 6) sc = 15 + w.length;
    else if (w.length >= 8) sc = w.length;
    if (sc > score) { score = sc; best = j; }
  });
  return best >= 0 ? { j: best, word: wordCore(toks[best]), toks } : null;
}
function mcPool(c, d) {
  const same = cardsOfDeck(d.id).filter(o => o.id !== c.id).map(o => o.back);
  const more = same.length >= 3 ? [] : cardsOfSubject(d.subject).filter(o => o.id !== c.id).map(o => o.back);
  return [...new Set([...same, ...more])].filter(x => x !== c.back);
}
function askMode(c, d) {
  if (d.type === 'vokabel' || isShort(c.back)) return 'type';
  if ((c.box || 0) >= 2 && clozeWord(c.back)) return 'cloze';
  if (mcPool(c, d).length >= 3) return 'mc';
  return clozeWord(c.back) ? 'cloze' : 'type';
}

function renderLearnCard() {
  const it = S.queue[0], c = cardById(it?.id);
  if (!c) { S.queue.shift(); return S.queue.length ? renderLearnCard() : renderLearnEnd(); }
  const d = deckById(c.deckId), [l1, l2] = labels(d), lang = speakLang(d);
  const [q, a, lq, la] = it.rev ? [c.back, c.front, l2, l1] : [c.front, c.back, l1, l2];
  const pen = penMode();
  S.answered = false;
  const head = `${progressBar(S.done / (S.done + S.queue.length))}
    <div class="session-meta">${SUBJECTS[d.subject].icon} ${esc(d.name)} ${it.retry ? '<span class="tag">Nochmal</span>' : ''}${it.weak ? '<span class="tag weak">🧠 Schwache Stelle</span>' : ''}${S.free && !S.eveKey ? '<span class="tag">Freies Üben</span>' : ''}</div>`;

  // Neue Karte: zuerst einprägen (keine Punkte), wird kurz danach abgefragt
  if (!S.free && !c.seen && !it.shown) {
    S.step = 'learn';
    view.innerHTML = `${head}
      <div class="card learn-card"><span class="tag new">Neue Karte – präg sie dir ein</span>
        <div class="lbl">${esc(l1)}</div><div class="txt">${fmt(c.front)}${speakBtn(c.front, lang)}</div>
        <div class="divider"></div>
        <div class="lbl">${esc(l2)}</div><div class="txt">${fmt(c.back)}</div>${wikiBtn(c, d)}</div>
      <p class="center muted small">Gleich wird diese Karte abgefragt.</p>
      <button class="btn primary" style="width:100%" data-act="learnSeen">Weiter →</button>`;
    if (lang && data.settings.autoSpeak) setTimeout(() => speak(c.front, lang), 250);
    return;
  }

  S.step = 'ask';
  const mode = askMode(c, d);
  const foreign = d.type === 'vokabel' && it.rev;
  S.ask = { mode, card: c, deck: d, foreign, answer: a, lang };
  const qBox = `<div class="card quiz-q"><div class="lbl muted small" style="font-weight:600;margin-bottom:8px">${esc(lq)}</div>${fmt(q)}${!it.rev ? speakBtn(c.front, lang) : ''}</div>`;
  const inputHTML = ph => `<form id="af" style="margin-top:14px"><input class="input ${pen ? 'pen-in' : ''}" id="ai" placeholder="${esc(ph)}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
      <div id="afb"></div>
      <div class="answer-row" id="abtn"><button type="button" class="btn" data-act="askSkip">Weiß nicht</button><button class="btn primary">Prüfen</button></div></form>`;

  if (mode === 'mc') {
    const opts = shuffle([c.back, ...shuffle(mcPool(c, d)).slice(0, 3)]);
    S.ask.opts = opts;
    view.innerHTML = `${head}${qBox}<p class="muted small center" style="margin:10px 0 0">Welche Antwort stimmt?</p>
      <div class="options">${opts.map((o, k) => `<button class="btn option" data-act="askPick" data-k="${k}">${fmt(o)}</button>`).join('')}</div>
      <div id="afb"></div><div id="abtn" style="margin-top:12px"></div>`;
    return;
  }
  if (mode === 'cloze') {
    const cz = clozeWord(c.back);
    S.ask.answer = cz.word;
    view.innerHTML = `${head}${qBox}
      <div class="card cloze-box"><div class="lbl muted small" style="font-weight:600;margin-bottom:6px">Ergänze das fehlende Wort</div>
        ${cz.toks.map((t, j) => (j === cz.j ? t.replace(cz.word, '<span class="gap">?</span>') : esc(t))).join(' ')}</div>
      ${inputHTML('Fehlendes Wort …')}`;
  } else {
    view.innerHTML = `${head}${qBox}${inputHTML(`${la}${pen ? ' – mit dem Stift schreiben' : ' eintippen'} …`)}`;
  }
  $('#af').addEventListener('submit', e => { e.preventDefault(); S.answered ? A.learnNext() : askCheck(false); });
  if (!pen) $('#ai').focus();
}

// Ergebnis sofort werten (auch wenn danach die App verlassen wird)
function askResult(ok, html) {
  S.answered = true;
  $('#afb').innerHTML = html;
  const it = S.queue[0], c = cardById(it.id);
  if (c) {
    if (!it.retry) {
      if (!S.free) { applyAnswer(c, ok); capDueForExams(c); }
      ok ? S.right++ : S.wrong++;
    }
    const ev = recordAnswer(ok, deckById(c.deckId)?.subject);
    S.xp += ev.xp; handleEvents(ev);
  }
  S.queue.shift();
  if (!ok && c) S.queue.splice(Math.min(S.queue.length, 3), 0, { ...it, retry: true, shown: true });
  S.done++;
  save();
  const { card, deck, lang, foreign } = S.ask;
  if (!ok) $('#afb').insertAdjacentHTML('beforeend', memoHTML(card));
  const extra = `${foreign ? speakBtn(card.front, lang) : ''}${wikiBtn(card, deck)}${!ok ? `<button type="button" class="wiki-btn" data-act="memoAdd" data-id="${card.id}">✍️ ${card.memo ? 'Eselsbrücke ändern' : 'Eselsbrücke'}</button>` : ''}`;
  $('#abtn').innerHTML = `${extra ? `<div class="row" style="justify-content:center;margin-bottom:10px">${extra}</div>` : ''}<button type="button" class="btn primary" style="width:100%" data-act="learnNext">Weiter →</button>`;
  $('#abtn').className = '';
  if (foreign && lang && data.settings.autoSpeak) speak(card.front, lang);
}
function askCheck(skip) {
  const { answer, foreign, mode } = S.ask;
  const input = skip ? '' : $('#ai').value;
  if (!skip && !input.trim()) return toast('Schreib zuerst eine Antwort – oder tippe auf „Weiß nicht“.');
  const r = skip ? 'wrong' : judge(input, answer, foreign);
  const ok = r !== 'wrong';
  const el = $('#ai'); el.readOnly = true; el.classList.add(ok ? 'right' : 'wrong');
  const full = mode === 'cloze' ? `<br><span class="muted small">${esc(S.ask.card.back)}</span>` : '';
  askResult(ok, r === 'ok' ? `<div class="feedback ok">✓ Richtig!${full}</div>`
    : r === 'accent' ? `<div class="feedback ok">✓ Richtig – achte auf die Akzente: <b>${esc(answer)}</b></div>`
    : r === 'typo' ? `<div class="feedback ok">✓ Richtig – kleiner Tippfehler: <b>${esc(answer)}</b></div>`
    : `<div class="feedback bad">✗ Richtig wäre: <b>${esc(answer)}</b>${full}</div>`);
}
A.askSkip = () => { if (!S.answered) askCheck(true); };
A.askPick = el => {
  if (S.answered) return;
  const k = +el.dataset.k, ok = S.ask.opts[k] === S.ask.card.back;
  document.querySelectorAll('.option').forEach((b, i) => {
    if (S.ask.opts[i] === S.ask.card.back) b.classList.add('right');
    else if (i === k) b.classList.add('wrong');
    b.disabled = true;
  });
  askResult(ok, ok ? '<div class="feedback ok">✓ Richtig!</div>' : '<div class="feedback bad">✗ Leider falsch – die richtige Antwort ist grün markiert.</div>');
};
A.learnSeen = () => {
  const it = S.queue.shift();
  it.shown = true;
  S.queue.splice(Math.min(S.queue.length, 2), 0, it);
  renderLearnCard();
};
A.learnNext = () => (S.queue.length ? renderLearnCard() : renderLearnEnd());

function renderLearnEnd() {
  if (S.planKey) { data.planDone[S.planKey] = true; save(); }
  if (S.eveKey) { data.eveningDone = data.eveningDone || {}; data.eveningDone[S.eveKey] = true; save(); }
  const total = S.right + S.wrong, pct = total ? Math.round(S.right / total * 100) : 0;
  renderEnd(pct >= 90 ? '🏆' : pct >= 60 ? '💪' : '🌱', pct >= 90 ? 'Super gemacht!' : pct >= 60 ? 'Gut gemacht!' : 'Dranbleiben lohnt sich!',
    [`${S.right} von ${total} sofort gewusst (${pct} %)`, S.free ? 'Freies Üben – der Lernplan bleibt unverändert.' : 'Nicht gewusste Karten kommen bald wieder.'], S.back);
}

function renderEnd(icon, title, lines, back) {
  syncReminders(1500);
  setTimeout(checkChallengeRewards, 400);
  view.innerHTML = `<div class="end"><div class="big">${icon}</div><h2>${title}</h2>${lines.map(l => `<p>${l}</p>`).join('')}
    <div class="xp-gain">+${S.xp} XP</div>
    <div class="stack"><button class="btn primary" data-act="again">Nochmal</button><a class="btn" href="${back}">Fertig</a></div></div>`;
}
A.again = () => route();

/* ---------- Quiz (Multiple Choice) ---------- */
function startQuiz(id) {
  const d = deckById(id);
  if (!d) return go('#/');
  const back = '#/stapel/' + id;
  setHeader('Quiz: ' + d.name, back, SUBJECTS[d.subject].color);
  setFocus(true);
  const cards = cardsOfDeck(id), pool = cards.length >= 4 ? cards : cardsOfSubject(d.subject);
  if (!cards.length || pool.length < 4) {
    view.innerHTML = `<div class="end"><div class="big">🧩</div><h2>Noch zu wenige Karten</h2><p>Für ein Quiz brauchst du mindestens 4 Karten.</p><div class="stack" style="margin-top:20px"><a class="btn" href="${back}">Zurück</a></div></div>`;
    return;
  }
  const qs = shuffle(cards).slice(0, 10).map(c => {
    const rev = directionFor(d);
    const a = rev ? c.front : c.back;
    const others = [...new Set(shuffle(pool.filter(o => o.id !== c.id)).map(o => rev ? o.front : o.back))].filter(x => x !== a).slice(0, 3);
    return { cid: c.id, rev, q: rev ? c.back : c.front, a, opts: shuffle([a, ...others]) };
  });
  S = { kind: 'quiz', deckId: id, subject: d.subject, qs, i: 0, right: 0, xp: 0, answered: false, back, lang: speakLang(d) };
  renderQuiz();
}
function renderQuiz() {
  const q = S.qs[S.i];
  S.answered = false;
  view.innerHTML = `${progressBar(S.i / S.qs.length)}
    <div class="session-meta">Frage ${S.i + 1} von ${S.qs.length}</div>
    <div class="card quiz-q">${fmt(q.q)}${!q.rev ? speakBtn(q.q, S.lang) : ''}</div>
    <div class="options">${q.opts.map((o, k) => `<button class="btn option" data-act="quizPick" data-k="${k}">${fmt(o)}</button>`).join('')}</div>
    <div id="next" style="margin-top:14px"></div>`;
}
A.quizPick = el => {
  if (S.answered) return;
  S.answered = true;
  const q = S.qs[S.i], chosen = q.opts[+el.dataset.k], ok = chosen === q.a;
  document.querySelectorAll('.option').forEach((b, k) => {
    if (q.opts[k] === q.a) b.classList.add('right');
    else if (b === el) b.classList.add('wrong');
  });
  if (ok) S.right++;
  else { const c = cardById(q.cid); if (c) { c.box = 0; c.due = todayStr(); c.wrong = (c.wrong || 0) + 1; } } // Fehler kommen in die Lernkarten
  const ev = recordAnswer(ok, S.subject);
  S.xp += ev.xp; handleEvents(ev);
  const qc = cardById(q.cid), qd = deckById(S.deckId);
  $('#next').innerHTML = `${(q.rev && S.lang) || qd.type !== 'vokabel' ? `<div class="row" style="justify-content:center;margin-bottom:10px">${q.rev ? speakBtn(q.a, S.lang) : ''}${qc ? wikiBtn(qc, qd) : ''}</div>` : ''}
    <button class="btn primary" style="width:100%" data-act="quizNext">${S.i + 1 < S.qs.length ? 'Weiter →' : 'Ergebnis'}</button>`;
  if (q.rev && S.lang && data.settings.autoSpeak) speak(q.a, S.lang);
};
A.quizNext = () => {
  S.i++;
  if (S.i < S.qs.length) return renderQuiz();
  const n = S.qs.length, perfect = S.right === n;
  if (perfect) { data.stats.quizPerfect++; handleEvents({ badges: checkBadges() }); }
  save();
  renderEnd(perfect ? '🎯' : S.right / n >= 0.7 ? '💪' : '🌱', perfect ? 'Alles richtig!' : `${S.right} von ${n} richtig`,
    [perfect ? 'Ein perfektes Quiz!' : 'Falsche Antworten kommen in deine Lernkarten.'], S.back);
};

/* ---------- Schreiben (Vokabeln eintippen) ---------- */
function startWrite(id) {
  const d = deckById(id);
  if (!d) return go('#/');
  const back = '#/stapel/' + id;
  setHeader('Schreiben: ' + d.name, back, SUBJECTS[d.subject].color);
  setFocus(true);
  const cards = cardsOfDeck(id);
  if (!cards.length) { view.innerHTML = `<div class="end"><div class="big">✍️</div><h2>Noch keine Karten</h2><div class="stack"><a class="btn" href="${back}">Zurück</a></div></div>`; return; }
  const due = cards.filter(isDue);
  const list = shuffle(due.length >= 5 ? due : cards).slice(0, 15).map(c => ({ id: c.id, rev: directionFor(d) }));
  S = { kind: 'write', deckId: id, subject: d.subject, list, i: 0, right: 0, xp: 0, checked: false, back };
  renderWrite();
}
function renderWrite() {
  const it = S.list[S.i], c = cardById(it.id), d = deckById(S.deckId), [l1, l2] = labels(d);
  S.checked = false;
  view.innerHTML = `${progressBar(S.i / S.list.length)}
    <div class="session-meta">Wort ${S.i + 1} von ${S.list.length}</div>
    <div class="card quiz-q"><div class="lbl muted small" style="font-weight:600;margin-bottom:8px">${esc(it.rev ? l2 : l1)}</div>${fmt(it.rev ? c.back : c.front)}${!it.rev ? speakBtn(c.front, speakLang(d)) : ''}</div>
    <form id="wf" style="margin-top:14px"><input class="input" id="wi" placeholder="${esc(it.rev ? l1 : l2)} eintippen …" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
    <div id="wfb"></div>
    <div class="answer-row" id="wbtn"><button type="button" class="btn" data-act="writeSkip">Weiß nicht</button><button class="btn primary">Prüfen</button></div></form>`;
  $('#wf').addEventListener('submit', e => { e.preventDefault(); S.checked ? writeNext() : writeCheck(false); });
  $('#wi').focus();
}
function writeCheck(skip) {
  const it = S.list[S.i], c = cardById(it.id), answer = it.rev ? c.front : c.back;
  const r = skip ? 'wrong' : judge($('#wi').value, answer, it.rev);
  S.checked = true; S.lastOk = r !== 'wrong';
  $('#wi').classList.add(S.lastOk ? 'right' : 'wrong');
  $('#wi').readOnly = true;
  $('#wfb').innerHTML = r === 'ok' ? `<div class="feedback ok">✓ Richtig!</div>`
    : r === 'accent' ? `<div class="feedback ok">✓ Fast perfekt – achte auf die Akzente: <b>${esc(answer)}</b></div>`
    : r === 'typo' ? `<div class="feedback ok">✓ Richtig – kleiner Tippfehler: <b>${esc(answer)}</b></div>`
    : `<div class="feedback bad">✗ Richtig wäre: <b>${esc(answer)}</b></div>`;
  const wl = speakLang(deckById(S.deckId));
  if (it.rev && wl) { $('#wfb').insertAdjacentHTML('beforeend', `<div class="row" style="justify-content:center;margin-top:8px">${speakBtn(answer, wl)}</div>`); if (data.settings.autoSpeak) speak(answer, wl); }
  $('#wbtn').innerHTML = `<span></span><button class="btn primary">Weiter →</button>`;
  writeRecord();
}
function writeRecord() {
  const it = S.list[S.i], c = cardById(it.id);
  if (S.lastOk) S.right++;
  if (c) { applyAnswer(c, S.lastOk); capDueForExams(c); }
  const ev = recordAnswer(S.lastOk, S.subject);
  S.xp += ev.xp; handleEvents(ev);
}
A.writeSkip = () => writeCheck(true);
function writeNext() {
  S.i++;
  if (S.i < S.list.length) return renderWrite();
  const n = S.list.length;
  renderEnd(S.right === n ? '🏆' : S.right / n >= 0.6 ? '💪' : '🌱', `${S.right} von ${n} richtig geschrieben`, ['Jedes Wort, das du schreibst, merkst du dir besser.'], S.back);
}

/* ---------- Mathe ---------- */
function startMath(topicId, from) {
  let topic = topicById(topicId);
  if (!topic && topicId?.startsWith('mix:')) {
    const e = examById(topicId.slice(4)), list = (e?.topics || []).map(topicById).filter(Boolean);
    if (list.length) topic = { id: topicId, subject: e.subject, name: `${SUBJECTS[e.subject]?.name || 'Übungs'}-Mix`, icon: '🧮', gen: () => { const tp = list[Math.floor(Math.random() * list.length)]; return { ...tp.gen(), topicId: tp.id }; } };
  }
  if (!topic) return go('#/fach/mathe');
  const subj = topic.subject || 'mathe';
  const back = from === 'plan' ? '#/plan' : '#/fach/' + subj;
  setHeader(topic.name.replace('­', ''), back, SUBJECTS[subj]?.color);
  setFocus(true);
  S = { kind: 'math', topic, n: 0, total: 10, right: 0, xp: 0, back };
  nextMathTask();
}
function nextMathTask() {
  S.seenQ = S.seenQ || new Set();
  let tries = 0;
  do { S.task = S.topic.gen(); } while (tries++ < 8 && S.seenQ.has(S.task.question));
  S.seenQ.add(S.task.question);
  S.task.topicId = S.task.topicId || S.topic.id;
  S.helped = false;
  S.checked = false;
  renderMathTask();
}
function renderMathTask() {
  const t = S.task, txt = isTextTask(t), pen = penMode() && !txt;
  S.pad?.destroy(); S.pad = null;
  view.innerHTML = `${progressBar(S.n / S.total)}
    <div class="session-meta" style="justify-content:space-between">${S.topic.icon} Aufgabe ${S.n + 1} von ${S.total}
      ${txt ? '' : `<button class="pen-toggle ${pen ? 'on' : ''}" data-act="togglePen">✏️ Stift ${pen ? 'an' : 'aus'}</button>`}</div>
    <div class="card math-q"><div class="prompt">${t.prompt}</div><div class="expr ${t.text ? 'text' : ''}">${t.question}</div>
      ${explainOf(t) ? '<button type="button" class="explain-btn" data-act="mathExplain">💡 Erklärung</button>' : ''}</div>
    ${pen ? '<div id="padBox"></div>' : ''}
    <form id="mf" class="math-inputs ${pen ? 'pen' : ''}">
      ${taskInputsHTML(t, pen)}
      ${txt ? '' : `<p class="muted small" style="margin:0">${pen
        ? 'Rechne auf dem Blatt und schreib das Ergebnis mit dem Stift ins Feld (Brüche als 3/4).'
        : 'Brüche als 3/4 eingeben, Dezimalzahlen mit Komma.'}</p>`}
      <div id="mfb"></div>
      <div class="answer-row" id="mbtn">${pen
        ? '<button type="button" class="btn" data-act="mathSkip">Lösung zeigen</button>'
        : '<button type="button" class="btn" data-act="mathSkip">Lösung zeigen</button>'}${t.choices ? '' : '<button class="btn primary">Prüfen</button>'}</div>
    </form>`;
  if (pen) S.pad = createPad($('#padBox'), { height: window.innerWidth >= 700 ? 420 : 320 });
  $('#mf').addEventListener('submit', e => {
    e.preventDefault();
    if (S.checked === 'self') return;
    S.checked ? mathNext() : mathCheck(false);
  });
  if (!pen && !t.choices) $('#mf input').focus();
}
// Antwort-Knopf bei Auswahl-Aufgaben (Übung und Probe-Schularbeit)
A.taskPick = el => {
  const f = el.closest('form');
  if (!f || (S?.kind === 'math' && S.checked)) return;
  f.querySelector('input[type=hidden]').value = el.textContent;
  if (S.kind === 'math') mathCheck(false); else if (S.kind === 'probe') probeAnswer(false);
};
const explainOf = t => EXPLAIN[explainKey(t.topicId, t)] || topicById(t.topicId)?.explain;
A.mathExplain = () => {
  const t = S.task, e = explainOf(t);
  if (!e) return;
  if (!S.checked) S.helped = true; // vor dem Antworten geöffnet → „mit Erklärung“
  const canTip = !S.checked && t.steps.length > 1;
  modal(`<h2>💡 ${e.title}</h2>
    <div class="explain">${e.rule}
      ${e.example ? `<h3>Beispiel</h3>${e.example}` : ''}
      ${e.mistakes?.length ? `<h3>Typische Fehler</h3><ul class="mistakes">${e.mistakes.map(m => `<li>${m}</li>`).join('')}</ul>` : ''}
      ${S.checked ? `<h3>Lösungsweg dieser Aufgabe</h3><ol class="steps">${t.steps.map(x => `<li>${x}</li>`).join('')}</ol>`
        : canTip ? `<div id="tipBox"><button type="button" class="btn small" data-act="mathTip">🔍 Tipp: ersten Schritt zeigen</button></div>` : ''}
    </div>
    <div class="row" style="margin-top:14px"><button class="btn primary" data-close>Verstanden – weiterrechnen</button></div>`);
};
A.mathTip = el => {
  const st = S.task.steps;
  // Ist der erste Schritt nur eine Überschrift („…:“), gehört die Rechnung dazu
  const tip = st[0].trim().endsWith(':') && st.length > 2 ? `${st[0]}<br>${st[1]}` : st[0];
  el.closest('#tipBox').innerHTML = `<div class="feedback neutral" style="margin-top:4px"><b>Erster Schritt:</b> ${tip}</div>`;
};
A.togglePen = () => {
  data.settings.penMode = !penMode(); save();
  if (S?.kind === 'math' && !S.checked) renderMathTask();
  else toast(`Stift-Modus ${penMode() ? 'an' : 'aus'} – gilt ab der nächsten Aufgabe`);
};
const mathSolution = t => t.inputs.map(inp => `${inp.label} ${inp.show || inp.text ? inp.show || inp.answer : String(inp.answer).replace('.', ',').replace('-', '−')}${inp.unit ? ' ' + inp.unit : ''}`).join(', ');
function mathCheck(skip) {
  const t = S.task, inputs = [...document.querySelectorAll('#mf input')];
  let results = inputs.map((el, i) => skip ? false : checkInp(t.inputs[i], el.value));
  if (!skip && t.unordered && !results.every(Boolean)) {
    // Reihenfolge egal (z. B. Lösungen einer quadratischen Gleichung)
    const n = inputs.length;
    const swapped = inputs.map((el, i) => checkInp(t.inputs[n - 1 - i], el.value));
    if (swapped.every(Boolean)) results = swapped;
  }
  if (!skip && results.some(r => r === null)) {
    const empty = inputs.some(el => !el.value.trim());
    $('#mfb').innerHTML = `<div class="feedback bad">${empty ? 'Bitte fülle alle Felder aus.' : 'Das sieht nicht wie eine Zahl aus. Beispiele: 7, −2, 3/4, 0,5'}</div>`;
    return;
  }
  S.checked = true;
  const ok = results.every(Boolean);
  inputs.forEach((el, i) => { el.readOnly = true; el.classList.add(results[i] ? 'right' : 'wrong'); });
  if (t.choices) markChoices(t, inputs[0].value);
  const sol = mathSolution(t);
  $('#mfb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'bad'}">${ok ? (S.helped ? '✓ Richtig – mit Erklärung 💡' : '✓ Richtig!') : `✗ Lösung: ${sol}`}
    <ol class="steps">${t.steps.map(s => `<li>${s}</li>`).join('')}</ol></div>`;
  $('#mbtn').innerHTML = `<span></span><button class="btn primary">${S.n + 1 < S.total ? 'Nächste Aufgabe →' : 'Ergebnis'}</button>`;
  if (ok) { S.right++; if (S.helped) S.rightHelped = (S.rightHelped || 0) + 1; }
  const su = topicSubject(S.task.topicId), ev = recordAnswer(ok, su, su === 'mathe' ? 'math' : 'ueb', { helped: S.helped, topic: S.task.topicId });
  S.xp += ev.xp; handleEvents(ev);
}
A.mathSkip = () => mathCheck(true);
function mathNext() {
  S.n++;
  if (S.n < S.total) return nextMathTask();
  S.pad?.destroy(); S.pad = null;
  logMathSession(S.topic.id); save();
  const helped = S.rightHelped || 0, solo = S.right - helped;
  renderEnd(solo >= 9 ? '🏆' : S.right >= 6 ? '💪' : '🌱', `${S.right} von ${S.total} richtig`,
    [helped ? `✅ ${solo} selbstständig · 💡 ${helped} mit Erklärung` : 'Alles ohne Hilfe gelöst – stark!',
      solo >= 9 ? 'Du hast das Thema voll im Griff!' : helped ? 'Versuch es beim nächsten Mal zuerst ohne Erklärung.' : 'Übung macht die Meisterin – nochmal?'].filter(Boolean), S.back);
}

/* ---------- Texterkennung: Hilfen ---------- */
// iPad/iPhone: eingebautes „Text scannen“ (Live Text) – liest auch Handschrift, alles auf dem Gerät
function scanModal(onText) {
  modal(`<h2>✍️ Mit Kamera scannen</h2>
    <div class="hint-box" style="margin-top:0"><p style="margin-top:0"><b>So geht's am iPad:</b> Tippe ins Feld unten, dann nochmal hinein und wähle <b>„Text scannen“</b> (Symbol 📷 mit Strichen – manchmal auch oben über der Tastatur). Halte die Kamera über die Seite und tippe <b>„Einsetzen“</b>. Für weitere Seiten einfach nochmal scannen.</p>
    <p class="small" style="margin-bottom:0"><b>Foto schon gemacht?</b> In der Fotos-App das Foto öffnen → unten rechts auf das Text-Symbol tippen → <b>„Alle kopieren“</b> → hier einfügen.</p></div>
    <textarea class="input" id="scanTxt" rows="9" placeholder="Hier tippen, dann „Text scannen“ …"></textarea>
    <div class="row" style="margin-top:12px"><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary" id="scanOk">Übernehmen</button></div>`,
  (m, close) => $('#scanOk', m).addEventListener('click', () => { const v = $('#scanTxt', m).value.trim(); if (!v) return toast('Das Feld ist noch leer.'); close(); onText(v); }));
}
const unreadableHint = () => toast('⚠️ Das Foto war kaum lesbar. Bei Handschrift: „✍️ Mit Kamera scannen“ – sonst gerade, scharf und mit gutem Licht fotografieren.', 6000);
function ocrErrorModal(e) {
  modal(`<h2>😕 Texterkennung hat nicht geklappt</h2><p>${esc(e?.message || 'Unbekannter Fehler')}</p>
    <p class="muted small">Tipps: beim ersten Mal mit dem Internet verbunden sein · App einmal ganz schließen und neu öffnen · oder „✍️ Mit Kamera scannen“ verwenden.</p>
    <div class="row" style="margin-top:12px"><button class="btn primary" data-close>OK</button></div>`);
}

/* ---------- Vokabeln: Fremdsprache und Deutsch auf getrennten Fotos ---------- */
const vocabLines = t => t.split('\n').map(l => l.replace(/^\s*(\d+[.)]|[-–•*·▪])\s*/, '').trim()).filter(l => /\p{L}/u.test(l));
function twoSidesModal(k, onDone) {
  const sub = SUBJECTS[k], fname = sub.foreign || 'Fremdsprache';
  const sides = [{ key: 'a', title: `📗 ${fname}-Seite`, lang: (sub.lang || 'deu').split('+')[0] }, { key: 'b', title: '📘 Deutsch-Seite', lang: 'deu' }];
  modal(`<h2>📖 Vokabeln von zwei Seiten</h2>
    <p class="muted small" style="margin-top:-6px">Fotografiere die ${esc(fname)}-Seite und die deutsche Seite jeweils extra. Die Lernbox legt die Zeilen der Reihe nach zusammen – danach prüfst du die Paare.</p>
    ${sides.map(x => `<div class="card two-side"><div class="row-between"><b>${x.title}</b><label class="btn small primary">📷 Foto(s)<input type="file" accept="image/*" multiple hidden data-side="${x.key}"></label></div>
      <p class="muted small" id="ts-st-${x.key}" style="margin:6px 0">Foto machen – oder ins Feld tippen und „Text scannen“ wählen bzw. Text einfügen.</p>
      <textarea class="input" rows="6" id="ts-${x.key}" placeholder="eine Vokabel pro Zeile"></textarea></div>`).join('')}
    <div class="row" style="margin-top:12px"><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary" id="tsNext">Weiter → Paare prüfen</button></div>`,
  (m, close) => {
    m.querySelectorAll('input[type=file]').forEach(inp => inp.addEventListener('change', async () => {
      const files = [...inp.files]; inp.value = '';
      if (!files.length) return;
      const side = sides.find(x => x.key === inp.dataset.side), st = $('#ts-st-' + side.key, m), ta = $('#ts-' + side.key, m);
      st.textContent = '⏳ Bild wird vorbereitet …';
      try {
        const res = await recognizeMany(files, side.lang, msg => { st.textContent = '⏳ ' + msg; });
        const ok = res.filter(r => !r.error);
        if (!ok.length) throw new Error(res[0].error);
        ta.value = [ta.value.trim(), ...ok.map(r => r.text)].filter(Boolean).join('\n');
        st.textContent = `✓ ${plural(vocabLines(ta.value).length, 'Zeile', 'Zeilen')} – bitte kurz prüfen${ok.some(looksUnreadable) ? ' · ⚠️ schlecht lesbar' : ''}`;
      } catch (e) { st.textContent = '⚠️ ' + (e.message || 'Texterkennung fehlgeschlagen'); }
    }));
    $('#tsNext', m).addEventListener('click', () => {
      // Nur passende Zeilen behalten: Deutsch-Seite nur Deutsch, Fremdsprach-Seite nur Vokabeln – Beispielsätze und
      // „→ …“-Zeilen fallen weg (die iPad-Texterkennung scannt oft die ganze Tabelle mit)
      const ta = $('#ts-a', m).value, tb = $('#ts-b', m).value, lg = sides[0].lang;
      const a = sideLines(ta, 'a', lg, tb), b = sideLines(tb, 'b', lg, ta);
      if (!a.length || !b.length) return toast('Bitte beide Seiten ausfüllen.');
      close(); pairEditor(a, b, fname, onDone);
    });
  });
}
// Paare prüfen: Zeilen bearbeiten, löschen oder an die Zeile darüber anhängen (wenn ein Eintrag auf zwei Zeilen gerutscht ist)
function pairEditor(a, b, fname, onDone) {
  const rows = Array.from({ length: Math.max(a.length, b.length) }, (_, i) => [a[i] || '', b[i] || '']);
  modal(`<h2>🔗 Paare prüfen</h2>
    <p class="muted small" style="margin-top:-6px">${a.length === b.length ? `${a.length} Zeilen auf beiden Seiten 👍` : `⚠️ ${esc(fname)}: ${a.length} Zeilen, Deutsch: ${b.length} Zeilen – bitte prüfen.`} Mit <b>⤒</b> hängst du ein Feld an die Zeile darüber an.</p>
    <div class="pe-head muted small"><span>${esc(fname)}</span><span>Deutsch</span></div>
    <div id="pe" class="pair-ed"></div>
    <div class="row" style="margin-top:12px"><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary" id="peOk">Übernehmen</button></div>`,
  (m, close) => {
    const box = $('#pe', m);
    const read = () => box.querySelectorAll('.pe-row').forEach((r, i) => { const [x, y] = r.querySelectorAll('input'); rows[i] = [x.value, y.value]; });
    const draw = () => {
      box.innerHTML = rows.map((r, i) => `<div class="pe-row">${[0, 1].map(c => `<div class="pe-cell"><input class="input" value="${esc(r[c])}">${i ? `<button type="button" class="pe-up" data-i="${i}" data-c="${c}" aria-label="an die Zeile darüber anhängen">⤒</button>` : ''}</div>`).join('')}<button type="button" class="pe-del" data-i="${i}" aria-label="Zeile löschen">✕</button></div>`).join('');
      $('#peOk', m).textContent = `Übernehmen (${rows.filter(r => r[0].trim() && r[1].trim()).length})`;
    };
    draw();
    box.addEventListener('click', ev => {
      const up = ev.target.closest('.pe-up'), del = ev.target.closest('.pe-del');
      if (!up && !del) return;
      read();
      if (del) rows.splice(+del.dataset.i, 1);
      else {
        const i = +up.dataset.i, c = +up.dataset.c;
        rows[i - 1][c] = `${rows[i - 1][c]} ${rows[i][c]}`.trim();
        for (let j = i; j < rows.length - 1; j++) rows[j][c] = rows[j + 1][c];
        rows[rows.length - 1][c] = '';
        if (!rows[rows.length - 1][0] && !rows[rows.length - 1][1]) rows.pop();
      }
      draw();
    });
    box.addEventListener('input', () => { read(); $('#peOk', m).textContent = `Übernehmen (${rows.filter(r => r[0].trim() && r[1].trim()).length})`; });
    $('#peOk', m).addEventListener('click', () => {
      read();
      const pairs = rows.map(r => r.map(x => x.trim())).filter(([x, y]) => x && y);
      if (!pairs.length) return toast('Es gibt noch keine vollständigen Paare.');
      close(); onDone(pairs);
    });
  });
}

/* ---------- Import aus Foto / Text ---------- */
function startImport(id) {
  const d = deckById(id);
  if (!d) return go('#/');
  setHeader('Karten aus Foto', '#/stapel/' + id, SUBJECTS[d.subject].color);
  setFocus(true);
  S = { kind: 'import', deckId: id, mode: d.type === 'vokabel' ? 'vokabel' : 'luecke', text: '', back: '#/stapel/' + id };
  renderImportSource();
}
function renderImportSource() {
  const d = deckById(S.deckId);
  view.innerHTML = `
    <div class="segmented" style="margin:4px 0 16px">
      <button data-act="impMode" data-v="vokabel" class="${S.mode === 'vokabel' ? 'on' : ''}">📝 Vokabelliste</button>
      <button data-act="impMode" data-v="luecke" class="${S.mode === 'luecke' ? 'on' : ''}">🧩 Lückentext</button></div>
    <p class="muted small" style="margin-top:0">${S.mode === 'vokabel'
      ? 'Fotografiere eine Vokabelliste. Jede Zeile wird zu einer Karte – z. B. <i>la maison – das Haus</i>.'
      : 'Fotografiere eine Seite aus Buch oder Heft. Danach tippst du die wichtigen Wörter an – daraus werden Lückentext-Karten.'}</p>
    <div class="source-grid">
      <label class="source"><span>📷</span>Fotos auswählen<small>auch mehrere auf einmal</small>
        <input type="file" accept="image/*" multiple id="imgIn" hidden></label>
      <button class="source" data-act="impScan"><span>✍️</span>Mit Kamera scannen<small>auch Handschrift (iPad)</small></button>
      <button class="source" data-act="impPaste"><span>📋</span>Text einfügen<small>abtippen oder kopieren</small></button>
      ${S.mode === 'vokabel' ? `<button class="source" data-act="impTwo"><span>📖</span>Zwei Seiten<small>${esc(SUBJECTS[d.subject].foreign || 'Fremdsprache')} und Deutsch getrennt fotografieren</small></button>` : ''}
    </div>
    <div class="hint-box"><p>🔒 Die Texterkennung läuft direkt auf dem Gerät – das Foto wird nirgends hochgeladen. Beim allerersten Mal werden die Sprachdaten für ${SUBJECTS[d.subject].name} geladen (braucht Internet, ca. 10–20 MB).</p></div>`;
  $('#imgIn').addEventListener('change', e => { const files = [...e.target.files]; e.target.value = ''; if (files.length) runOCR(files); });
}
A.impMode = el => { S.mode = el.dataset.v; renderImportSource(); };
A.impPaste = () => { S.text = ''; renderImportText(); };
A.impTwo = () => twoSidesModal(deckById(S.deckId).subject, pairs => { if (S?.kind !== 'import') return; S.rows = pairs; S.fromPhoto = true; renderVocabTable(); });
A.impScan = () => scanModal(v => { if (S?.kind !== 'import') return; S.text = v; S.fromPhoto = true; renderImportText(); });

async function runOCR(files) {
  const d = deckById(S.deckId), url = URL.createObjectURL(files[0]);
  view.innerHTML = `<div class="ocr-progress"><img class="preview-img" src="${url}" alt=""><div class="spinner"></div><b id="ocrStat">Bild wird vorbereitet …</b>
    <div class="progress" style="max-width:280px;margin:14px auto"><i id="ocrBar" style="width:0"></i></div><p class="muted small">${files.length > 1 ? `${files.length} Fotos – ` : ''}Das kann ein bisschen dauern.</p></div>`;
  const session = S;
  try {
    const res = await recognizeMany(files, SUBJECTS[d.subject].lang, (msg, p) => {
      const st = $('#ocrStat'), bar = $('#ocrBar');
      if (st) st.textContent = msg;
      if (bar) bar.style.width = Math.round(p * 100) + '%';
    });
    if (S !== session) return; // Nutzerin hat die Seite inzwischen verlassen
    const errs = res.filter(r => r.error);
    if (errs.length === res.length) throw new Error(errs[0].error);
    // Vokabeltabelle (Wort | Beispielsatz | Übersetzung) erkannt → nur Wort und Übersetzung übernehmen
    S.tableFound = S.mode === 'vokabel' && res.some(r => r.table);
    S.text = res.map(r => (S.mode === 'vokabel' && r.table) || r.text).filter(Boolean).join('\n\n'); S.fromPhoto = true;
    if (errs.length) toast(`⚠️ ${plural(errs.length, 'Foto', 'Fotos')} nicht lesbar: ${errs[0].error}`, 5000);
    if (res.some(r => !r.error && looksUnreadable(r))) unreadableHint();
    renderImportText();
  } catch (e) {
    if (S !== session) return;
    console.error(e);
    ocrErrorModal(e);
    renderImportSource();
  } finally { URL.revokeObjectURL(url); }
}

function renderImportText() {
  view.innerHTML = `<h3 style="margin:4px 0 6px">${S.fromPhoto ? 'Erkannter Text' : 'Text einfügen'}</h3>
    <p class="muted small" style="margin-top:0">${S.fromPhoto && S.tableFound ? `📚 Vokabeltabelle erkannt: linke Spalte = ${esc(labels(deckById(S.deckId))[0])}, rechte Spalte = Übersetzung, Beispielsätze in der Mitte weggelassen. Prüfe die Zeilen kurz und lösche, was nicht dazugehört.` : S.fromPhoto ? 'Prüfe den Text kurz und verbessere Erkennungsfehler.' : S.mode === 'vokabel' ? 'Eine Vokabel pro Zeile, z. B. <i>la maison – das Haus</i>.' : 'Füge einen Text ein, aus dem Lückentext-Karten werden sollen.'}</p>
    <textarea class="input" id="impText" placeholder="${S.mode === 'vokabel' ? 'la maison – das Haus\nle chat – die Katze' : 'Text hier einfügen …'}">${esc(S.text)}</textarea>
    <div class="answer-row"><button class="btn" data-act="impBack">Zurück</button><button class="btn primary" data-act="impNext">Weiter →</button></div>`;
}
A.impBack = () => { S.fromPhoto = false; renderImportSource(); };
A.impNext = () => {
  S.text = $('#impText').value;
  if (!S.text.trim()) return toast('Der Text ist noch leer.');
  if (S.mode === 'vokabel') {
    // Ohne Trennzeichen (z. B. ganze Tabelle mit dem iPad gescannt): Zeilen nach Sprache trennen und paaren
    const sp = smartPairs(S.text, (SUBJECTS[deckById(S.deckId).subject].lang || 'fra').split('+')[0]);
    S.rows = sp && sp.filter(([x, y]) => x && y).length >= 2 ? sp : parseVocab(S.text);
    renderVocabTable();
  }
  else { S.sentences = splitSentences(S.text); S.sel = new Set(suggestClozes(S.sentences)); renderCloze(); }
};

function renderVocabTable() {
  const d = deckById(S.deckId), [l1, l2] = labels(d);
  view.innerHTML = `<h3 style="margin:4px 0 6px">${plural(S.rows.length, 'Vokabel', 'Vokabeln')} gefunden</h3>
    <p class="muted small" style="margin-top:0">Prüfe die Paare. Leere Zeilen werden nicht gespeichert.</p>
    <div class="vocab-row muted small" style="font-weight:600"><span>${esc(l1)}</span><span>${esc(l2)}</span><span></span></div>
    <div id="rows">${S.rows.map(([a, b]) => vocabRow(a, b)).join('')}</div>
    <button class="btn small" data-act="vocabAdd">＋ Zeile</button>
    <div class="sticky-save"><button class="btn primary" data-act="vocabSave">In Stapel speichern</button></div>`;
}
const vocabRow = (a = '', b = '') => `<div class="vocab-row"><input class="input" value="${esc(a)}"><input class="input" value="${esc(b)}"><button data-act="vocabDel" aria-label="Zeile löschen">✕</button></div>`;
A.vocabAdd = () => $('#rows').insertAdjacentHTML('beforeend', vocabRow());
A.vocabDel = el => el.parentElement.remove();
A.vocabSave = () => {
  const pairs = [...document.querySelectorAll('#rows .vocab-row')].map(r => [...r.querySelectorAll('input')].map(i => i.value.trim())).filter(([a, b]) => a && b);
  if (!pairs.length) return toast('Es gibt noch keine vollständigen Paare.');
  for (const [a, b] of pairs) data.cards.push(newCard(S.deckId, a, b, uid()));
  finishImport(pairs.length);
};

function renderCloze() {
  if (!S.sentences.length) { toast('Keine vollständigen Sätze gefunden.'); return renderImportText(); }
  view.innerHTML = `<h3 style="margin:4px 0 6px">Wichtige Wörter antippen</h3>
    <p class="muted small" style="margin-top:0">Jedes markierte Wort wird zu einer Lücke. Vorschläge sind schon markiert – tippe zum Ändern.</p>
    <div class="row" style="margin-bottom:12px"><button class="btn small" data-act="clozeSuggest">✨ Vorschläge</button><button class="btn small" data-act="clozeClear">Alle abwählen</button></div>
    ${S.sentences.map((s, i) => `<div class="sentence">${tokenize(s).map((t, j) => `<button class="w ${S.sel.has(i + ':' + j) ? 'sel' : ''}" data-act="clozeToggle" data-k="${i}:${j}">${esc(t)}</button>`).join(' ')}</div>`).join('')}
    <div class="sticky-save"><button class="btn primary" id="clozeSave" data-act="clozeSave">${plural(S.sel.size, 'Karte', 'Karten')} speichern</button></div>`;
}
A.clozeToggle = el => {
  const k = el.dataset.k;
  S.sel.has(k) ? S.sel.delete(k) : S.sel.add(k);
  el.classList.toggle('sel');
  $('#clozeSave').textContent = `${plural(S.sel.size, 'Karte', 'Karten')} speichern`;
};
A.clozeSuggest = () => { S.sel = new Set(suggestClozes(S.sentences)); renderCloze(); };
A.clozeClear = () => { S.sel.clear(); renderCloze(); };
A.clozeSave = () => {
  let n = 0;
  for (const k of S.sel) {
    const [i, j] = k.split(':').map(Number), toks = tokenize(S.sentences[i]), core = wordCore(toks[j]);
    if (!core) continue;
    const front = toks.map((t, x) => x === j ? t.replace(core, '_____') : t).join(' ');
    data.cards.push(newCard(S.deckId, front, core, uid()));
    n++;
  }
  if (!n) return toast('Tippe zuerst auf mindestens ein Wort.');
  finishImport(n);
};
function finishImport(n) {
  if (S.fromPhoto) data.stats.photoImports++;
  const b = checkBadges();
  save();
  handleEvents({ badges: b });
  toast(`✓ ${plural(n, 'Karte', 'Karten')} hinzugefügt`);
  go('#/stapel/' + S.deckId);
}

/* ---------- Lernplan & Schularbeiten ---------- */
const topicName = id => (id === 'funktion' ? FUNC_TOPIC.name : topicById(id)?.name.replace('­', '')) || id;
const examTitle = e => `${SUBJECTS[e.subject].name}-${EXAM_TYPES[e.type] || 'Schularbeit'}`;
const countdown = n => n === 0 ? 'heute' : n === 1 ? 'morgen' : `in ${n} Tagen`;

// Aufgaben für heute zu einer Schularbeit
function planTasks(e, p) {
  const s = SUBJECTS[e.subject], tasks = [];
  if (p.isExamDay) return [{ icon: '🍀', text: `Heute ist die ${examTitle(e)} – viel Erfolg!`, info: true }];
  if (!p.isLearnDay) return [];
  if (p.newTodo > 0) tasks.push({ icon: '🆕', text: `${plural(p.newTodo, 'neue Karte', 'neue Karten')} lernen`, href: `#/lernen/plan:${e.id}:neu` });
  else if (p.isNewDay && p.seenToday > 0) tasks.push({ icon: '🆕', text: 'Neue Karten für heute', done: true });
  if (p.reviewDue > 0) tasks.push({ icon: '🔁', text: `${plural(p.reviewDue, 'Karte', 'Karten')} wiederholen`, href: `#/lernen/plan:${e.id}:wdh` });
  for (const tp of p.mathToday) tasks.push({ icon: topicById(tp)?.icon || '📐', text: `10 Aufgaben: ${topicName(tp)}`, href: `#/mathe/${tp}/plan` });
  for (const tp of p.doneTodayTopics) tasks.push({ icon: topicById(tp)?.icon || '📐', text: topicName(tp), done: true });
  if (p.isEve) {
    if (p.cards.length) tasks.push({ icon: '🎯', text: 'Generalprobe: alle Karten', href: `#/lernen/plan:${e.id}:alle`, done: p.probeDone });
    if (p.topics.length) tasks.push({ icon: '🧮', text: `${s.name}-Mix aus allen Übungen`, href: `#/mathe/mix:${e.id}/plan`, done: p.mixDone });
  }
  return tasks.map(t => ({ ...t, color: s.color, sub: examTitle(e) }));
}
const taskHTML = t => t.info ? `<div class="task info"><span class="ti">${t.icon}</span><div class="tt"><b>${esc(t.text)}</b></div></div>`
  : t.done ? `<div class="task done" style="--c:${t.color}"><span class="ti">✓</span><div class="tt"><b>${esc(t.text)}</b><small>${esc(t.sub)}</small></div><span class="muted small">erledigt</span></div>`
  : `<a class="task" href="${t.href}" style="--c:${t.color}"><span class="ti">${t.icon}</span><div class="tt"><b>${esc(t.text)}</b><small>${esc(t.sub)}</small></div><span class="go">Start</span></a>`;

function todayOverview() {
  const exams = upcomingExams();
  const all = exams.map(e => [e, computePlan(e)]);
  const tasks = all.flatMap(([e, p]) => planTasks(e, p));
  const open = tasks.filter(t => !t.done && !t.info);
  const minutes = all.reduce((n, [, p]) => n + p.minutes, 0);
  return { exams, all, tasks, open, minutes };
}

function renderPlan() {
  setHeader('Lernplan');
  const nav = planNav('plan');
  const { exams, all, tasks, open, minutes } = todayOverview();
  const past = pastExams();
  if (!exams.length) {
    view.innerHTML = `${nav}<div class="empty"><div class="big">📅</div><h2 style="color:var(--text)">Wann ist die nächste Schularbeit?</h2>
      <p>Trag Fach, Datum und Themen ein – die Lernbox verteilt den Stoff automatisch auf die Tage bis dahin, damit sich alles ausgeht.</p></div>
      <div class="footer-actions"><a class="btn primary" href="#/plan/neu">＋ Schularbeit eintragen</a></div>
      ${past.length ? pastHTML(past) : ''}`;
    return;
  }
  view.innerHTML = `${nav}
    <div class="row-between" style="margin-top:12px"><h3>Heute</h3><span class="muted small">${open.length ? `ca. ${Math.max(5, minutes)} Minuten` : ''}</span></div>
    ${tasks.length ? `<div class="tasks">${tasks.map(taskHTML).join('')}</div>` : '<div class="card muted">Heute ist lernfrei 😎</div>'}
    ${tasks.length && !open.length ? '<p class="center" style="margin:14px 0 0">🎉 <b>Alles für heute erledigt!</b></p>' : ''}
    <div class="row-between"><h3>Schularbeiten & Tests</h3><a class="btn small primary" href="#/plan/neu">＋ Neu</a></div>
    <div class="stack">${all.map(([e, p]) => examCardHTML(e, p)).join('')}</div>
    ${past.length ? pastHTML(past) : ''}`;
}

function examCardHTML(e, p) {
  const s = SUBJECTS[e.subject];
  const pct = p.cards.length ? Math.round(p.learned / p.cards.length * 100) : 0;
  const decks = e.deckIds.map(deckById).filter(Boolean);
  const status = p.isExamDay ? '🍀 Heute ist es so weit – du hast dich vorbereitet!'
    : p.unseen === 0 && p.remainingMath === 0 ? '✅ Alles einmal gelernt – jetzt nur noch wiederholen.'
    : !p.cards.length ? `🏋️ Noch ${plural(p.remainingMath, 'Übungsrunde', 'Übungsrunden')} – verteilt auf die Tage bis dahin.`
    : p.load === 'knapp' ? `⚠️ Wird knapp: ca. ${p.newQuota} neue Karten pro Tag. Tipp: jeden Tag dranbleiben oder Themen kürzen.`
    : p.load === 'viel' ? `💪 Ordentlich Stoff: ca. ${p.newQuota} neue Karten pro Tag.`
    : `👍 Gut machbar: ca. ${p.newQuota} neue Karten pro Tag.`;
  const days = p.forecast.map(f => {
    const parts = [];
    if (f.today && p.seenToday && !f.neu) parts.push(`${p.seenToday} neue ✓`);
    if (f.neu) parts.push(plural(f.neu, 'neue Karte', 'neue Karten'));
    if (f.today) parts.push(...p.doneTodayTopics.map(t => topicName(t) + ' ✓'));
    if (f.mathe.length) parts.push(f.mathe.map(topicName).join(', '));
    if (f.date === p.eve) parts.push('🎯 Generalprobe');
    if (!parts.length) parts.push('nur wiederholen');
    return `<li class="${f.today ? 'today' : ''}"><span>${f.today ? 'Heute' : fmtDay(f.date)}</span><span>${parts.join(' · ')}</span></li>`;
  }).join('');
  return `<div class="card exam" style="--c:${s.color}">
    <div class="exam-head"><span class="exam-ico">${s.icon}</span><div style="flex:1;min-width:0"><b>${esc(examTitle(e))}</b>
      <div class="muted small">${fmtDay(e.date)}${e.note ? ' · ' + esc(e.note) : ''}</div></div><span class="cd">${countdown(p.daysLeft)}</span></div>
    ${p.cards.length ? `<div class="bar" style="height:10px;margin-top:12px"><i style="width:${pct}%;background:var(--c)"></i></div>
    <div class="exam-stats"><span><b>${p.learned}</b> gut gelernt</span><span><b>${p.inWork}</b> in Arbeit</span><span><b>${p.unseen}</b> neu</span></div>` : ''}
    <p class="small" style="margin:10px 0 6px">${status}</p>
    ${examForecast(e, p)}
    <div class="chips-row">${decks.map(d => `<span class="tchip">${esc(d.name)}</span>`).join('')}${(e.topics || []).map(t => `<span class="tchip">${topicById(t)?.icon || '📐'} ${esc(topicName(t))}</span>`).join('')}</div>
    ${!p.isExamDay ? `<details class="days"><summary>Plan bis zur ${esc(EXAM_TYPES[e.type] || 'Schularbeit')} (${plural(p.days.length, 'Lerntag', 'Lerntage')})</summary><ul>${days}</ul></details>` : ''}
    <div class="row" style="justify-content:flex-end;margin-top:8px;flex-wrap:wrap"><a class="btn small primary" href="#/unterlagen/${e.id}">📸 Unterlagen</a><a class="btn small primary" href="#/probe/${e.id}">📝 Probe-Schularbeit</a><a class="btn small" href="#/plan/bearbeiten/${e.id}">Bearbeiten</a><button class="btn small danger" data-act="deleteExam" data-id="${e.id}">Löschen</button></div>
  </div>`;
}

function pastHTML(past) {
  return `<details class="card" style="margin-top:18px" ${past.some(e => !data.grades.some(g => g.examId === e.id) && e.date >= addDays(todayStr(), -14)) ? 'open' : ''}><summary class="muted">Vergangene (${past.length}) – Note eintragen</summary>
    <div class="list" style="margin-top:10px;box-shadow:none">${past.map(e => `<div><span>${SUBJECTS[e.subject].icon} ${esc(examTitle(e))} · ${fmtDay(e.date)}</span><span class="row" style="gap:6px"><a class="btn small" href="#/rueckblick/${e.id}">🔁 Rückblick</a>${data.grades.some(g => g.examId === e.id) ? '' : `<button class="btn small" data-act="gradeFromExam" data-id="${e.id}">🎓 Note</button>`}<button class="btn small danger" data-act="deleteExam" data-id="${e.id}">✕</button></span></div>`).join('')}</div></details>`;
}

A.deleteExam = el => {
  const e = examById(el.dataset.id);
  if (!e || !confirm(`${examTitle(e)} am ${fmtDay(e.date)} aus dem Plan löschen? Die Karten bleiben erhalten.`)) return;
  markDeleted(e.id);
  data.exams = data.exams.filter(x => x.id !== e.id); save(); renderPlan();
};

/* ---------- Themen für Schularbeiten: Suche, Lehrplan, automatisch neue Themen ---------- */
const normT = s => noAcc(String(s).toLowerCase()).replace(/ß/g, 'ss').replace(/[­]/g, '');
// Zusätzliche Suchwörter für die Mathe-Übungen
const MATH_SYN = {
  quadratisch: 'quadratische gleichung mitternachtsformel lösungsformel parabel x²', gleichungen: 'lineare gleichung umformen gleichung lösen',
  systeme: 'gleichungssystem zwei variablen einsetzungsverfahren gleichsetzungsverfahren additionsverfahren', funktionen: 'lineare funktion gerade steigung graph k d',
  trigo: 'trigonometrie sinus cosinus tangens sin cos tan winkel dreieck einheitskreis', vektoren: 'vektor vektoren pfeil betrag', potenzen: 'potenz hochzahl exponent zehnerpotenz wurzel',
  binaer: 'zahlensystem binär dual hexadezimal stellenwert', teiler: 'ggt kgv teiler vielfache primzahl primfaktor', text: 'textaufgabe sachaufgabe anwendung',
  brueche: 'bruch brüche bruchrechnen kürzen erweitern', prozent: 'prozent prozentrechnung zinsen rabatt', pythagoras: 'pythagoras rechtwinkliges dreieck hypotenuse kathete',
};
// Alles, was für ein Fach als Thema in Frage kommt
function topicCatalog(subject) {
  const items = [];
  for (const d of data.decks.filter(x => x.subject === subject)) {
    const cs = cardsOfDeck(d.id);
    items.push({ key: 'd:' + d.id, label: d.name, icon: '🃏', sub: plural(cs.length, 'Karte', 'Karten'), cards: cs.map(c => [c.front, c.back]) });
  }
  for (const def of LP[subject]?.decks || []) if (!data.decks.some(x => x.lp === def.key))
    items.push({ key: 'lp:' + def.key, label: def.name, icon: '📚', sub: `Lehrplan · ${def.cards.length} Karten`, cards: def.cards });
  for (const t of uebOf(subject)) items.push({ key: 't:' + t.id, label: t.name.replace('­', ''), icon: t.icon, sub: 'Übungsaufgaben', syn: MATH_SYN[t.id] || t.syn || '', cards: [] });
  return items;
}
// Suche: zuerst Namen, dann Inhalt der Karten
function topicSearch(subject, q) {
  const n = normT(q).trim();
  if (n.length < 2) return [];
  const words = n.split(/\s+/);
  const out = [];
  for (const it of topicCatalog(subject)) {
    const name = normT(it.label), syn = normT(it.syn || '');
    let score = 0, hit = '';
    if (name === n) score = 120;
    else if (name.startsWith(n)) score = 100;
    else if (name.includes(n)) score = 80;
    else if (name.length >= 6 && n.includes(name)) score = 75; // „Lineare Gleichungssysteme“ → „Gleichungssysteme“
    else if (words.every(w => name.split(/[^a-z0-9]+/).some(x => x.startsWith(w)))) score = 70;
    else if (syn && words.every(w => syn.includes(w))) score = 60;
    else {
      const c = it.cards.find(([f, b]) => (' ' + normT(f + ' ' + b)).replace(/[^a-z0-9]+/g, ' ').includes(' ' + n));
      if (c) { score = 30; hit = c[0]; }
    }
    if (score) out.push({ ...it, score, hit });
  }
  return out.sort((a, b) => b.score - a.score || (b.key.startsWith('t:') - a.key.startsWith('t:'))).slice(0, 6);
}
// Neues Thema anlegen: passende Karten aus Lehrplan/Stapeln übernehmen, Rest aus Wikipedia
const NO_WIKI = /\b(lektion|unit|vokabel|vokabeln|kapitel|seite|seiten|buch|arbeitsblatt|übung|s\.)\b|\d+\s*[-–]\s*\d+/i;
function createAutoTopic(subject, name) {
  const s = SUBJECTS[subject], n = normT(name);
  const d = { id: uid(), subject, name, type: s.foreign && NO_WIKI.test(name) ? 'vokabel' : 'frage', dir: 'vor', created: Date.now(), auto: true };
  data.decks.push(d);
  const seen = new Set();
  const pool = [...(LP[subject]?.decks || []).flatMap(x => x.cards), ...cardsOfSubject(subject).map(c => [c.front, c.back])];
  let copied = 0;
  for (const [f, b] of pool) {
    if (copied >= 15 || n.length < 4 || seen.has(f) || !normT(f + ' ' + b).includes(n)) continue;
    seen.add(f); data.cards.push(newCard(d.id, f, b, uid())); copied++;
  }
  return { deck: d, copied, wiki: !NO_WIKI.test(name) };
}
// Lückentext-Karten aus der Wikipedia-Einleitung (kurze, prüfbare Antworten – kein Schummeln möglich)
function wikiCards(intro) {
  const DOT = '․'; // Punkt in Abkürzungen schützen, damit „v. Chr.“ keinen Satz zerschneidet
  const clean = t => t.replace(/\s*\([^()]*\)/g, '').replace(/\s*\[[^\]]*\]/g, '').replace(/\s+/g, ' ')
    .replace(/\b(v|n|z|u|d|s|o|a|h|B|Chr|bzw|ca|etc|Jh|Jhd|St|Nr|vgl|sog|usw|Mio|Mrd|Hl|hl|Dr|Prof|[A-ZÄÖÜ])\./g, `$1${DOT}`)
    .replace(/(^|\s)(\d{1,2})\.(?= \S)/g, `$1$2${DOT}`); // Ordnungszahlen wie „3. Jahrhundert“
  const restore = x => x.split(DOT).join('.');
  const text = clean(intro.text);
  // Sätze, die ohne den Satz davor unverständlich sind („Diese …“, „Sie …“), und sehr lange Sätze weglassen
  const NEEDS_CONTEXT = /^(Diese[rsmn]?|Dies|Sie|Er|Es|Seine?[rsmn]?|Ihre?[rsmn]?|Dabei|Dazu|Daher|Darauf|Danach|Hier|Dort|Damit|Deshalb|Dadurch|Außerdem|Zudem|Ebenso|Auch|Durch\s+(die|den|das))\b/;
  const okSent = (x, first) => { const w = x.split(' ').length; return w >= 6 && w <= 32 && /^[A-ZÄÖÜ0-9„"]/.test(x) && (first || !NEEDS_CONTEXT.test(x)); };
  // Einleitung ganz, danach aus jedem Absatz die ersten beiden Sätze (dort steht meist das Wichtigste)
  const paras = intro.paras?.length ? intro.paras : [intro.text];
  const sents = paras.flatMap((p, pi) => splitSentences(clean(p)).map(restore).filter((x, i) => okSent(x, pi === 0 && i === 0)).slice(0, pi === 0 ? 6 : 2)).slice(0, 24);
  const cards = [], title = intro.title.replace(/\s*\(.*\)$/, ''), tn = normT(title);
  if (sents[0] && normT(sents[0]).includes(tn)) {
    const front = sents[0].replace(new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), '_____');
    if (front.includes('_____')) cards.push([front, title]);
  }
  // Lücke wählen: Jahreszahlen, Namen und Fachbegriffe, die im Text öfter vorkommen – keine Allerweltswörter
  const GENERIC = new Set(normT('Wesentlichen Allgemeinen Aktivitäten Bezeichnung Bezeichnungen Folgejahr Verlauf Rahmen Laufe Zusammenhang Bereich Bereiche Teil Teile Form Formen Weise Ende Anfang Beginn Mitte Folge Folgen Grund Gründe Regel Gegensatz Jahrhundert Jahrhunderts Jahre Jahren Jahr Zeit Zeiten Beispiel Begriff Begriffe Menschen Personen Gruppe Gruppen Art Arten Fall Fälle Bedeutung Rolle Möglichkeit Aufgabe Aufgaben Ergebnis Seite Seiten Stelle Anzahl Mehrheit Großteil Gebiet Gebiete Entwicklung Situation Verhältnis Ausnahme Hälfte').split(' '));
  const freq = {};
  for (const w of text.match(/\p{L}{5,}/gu) || []) { const k = normT(w).slice(0, 6); freq[k] = (freq[k] || 0) + 1; }
  const pick = s => {
    const toks = tokenize(s);
    let best = -1, score = 0;
    toks.forEach((t, j) => {
      const w = wordCore(t), n = normT(w);
      let sc = 0;
      if (/^\d{3,4}$/.test(w)) sc = 60;
      else if (j > 0 && /^\p{Lu}/u.test(w) && w.length >= 5 && !GENERIC.has(n) && n !== tn) sc = 10 + w.length + (freq[n.slice(0, 6)] || 1) * 6;
      if (sc > score) { score = sc; best = j; }
    });
    return best >= 0 ? { j: best, word: wordCore(toks[best]), toks } : null;
  };
  for (const s of sents.slice(cards.length ? 1 : 0)) {
    if (cards.length >= 12) break;
    const cz = pick(s);
    if (!cz || cards.filter(c => normT(c[1]).slice(0, 6) === normT(cz.word).slice(0, 6)).length >= 2) continue; // gleiche Antwort höchstens 2×
    const front = cz.toks.map((t, x) => x === cz.j ? t.replace(cz.word, '_____') : t).join(' ');
    if (!cards.some(c => c[0] === front)) cards.push([front, cz.word]);
  }
  return cards;
}
const WIKI_HINT = { bio: 'Biologie', geschichte: 'Geschichte', mathe: 'Mathematik', physik: 'Physik', chemie: 'Chemie', geo: 'Geographie', franz: 'Französisch', latein: 'Latein' };
async function fillAutoTopic(deckId, name) {
  const d = deckById(deckId);
  if (!d) return 0;
  try {
    const intro = await wikiIntro(name, WIKI_HINT[d.subject] || SUBJECTS[d.subject]?.name);
    if (!intro) return 0;
    const have = new Set(cardsOfDeck(deckId).map(c => c.front));
    let n = 0;
    for (const [f, b] of wikiCards(intro)) if (!have.has(f)) { data.cards.push(newCard(deckId, f, b, uid())); n++; }
    d.source = intro.url; d.sourceTitle = intro.title; d.upd = Date.now();
    save();
    return n;
  } catch { return 0; }
}

function renderExamForm(id) {
  const existing = id ? examById(id) : null;
  if (id && !existing) return go('#/plan');
  const e = existing ? { ...existing, deckIds: [...existing.deckIds], topics: [...(existing.topics || [])] }
    : { subject: 'mathe', type: 'sa', date: addDays(todayStr(), 14), deckIds: [], topics: [], weekend: true, note: '' };
  setHeader(existing ? 'Schularbeit bearbeiten' : 'Schularbeit eintragen', '#/plan');
  setFocus(true);
  // Ausgewählte Themen: d:<Stapel>, lp:<Lehrplan-Stapel>, t:<Mathe-Thema>, n:<neues Thema>
  let sel = new Set([...e.deckIds.map(x => 'd:' + x), ...e.topics.map(x => 't:' + x)]);
  const api = {};
  const draw = () => {
    const s = SUBJECTS[e.subject];
    document.documentElement.style.setProperty('--accent', s.color);
    const decks = data.decks.filter(d => d.subject === e.subject);
    view.innerHTML = `<form id="ef">
      <div class="stoff-row"><label class="btn">📸 Stoffzettel fotografieren<input type="file" accept="image/*" multiple id="stoffImg" hidden></label><button type="button" class="btn" id="stoffTxtBtn">📋 Text einfügen</button></div>
      <p class="muted small" style="margin:6px 2px 12px">Foto von der Tafel, dem Zettel oder eine Nachricht der Lehrerin – die Lernbox erkennt Fach, Datum und Themen selbst.</p>
      <div class="card">
        <div class="field"><label>Fach</label><select class="input" name="subject">${[...new Set([...activeKeys(), e.subject])].map(k => [k, SUBJECTS[k]]).map(([k, x]) => `<option value="${k}" ${k === e.subject ? 'selected' : ''}>${x.icon} ${x.name}</option>`).join('')}</select></div>
        <div class="row" style="gap:10px;align-items:flex-start">
          <div class="field" style="flex:1"><label>Art</label><select class="input" name="type">${Object.entries(EXAM_TYPES).map(([k, v]) => `<option value="${k}" ${k === e.type ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
          <div class="field" style="flex:1"><label>Datum</label><input class="input" type="date" name="date" value="${e.date}" min="${addDays(todayStr(), 1)}" required></div>
        </div>
        <div class="field" style="margin:0"><label>Notiz (optional)</label><input class="input" name="note" value="${esc(e.note)}" placeholder="z. B. Lektion 4–6, Buch S. 40–58" maxlength="80"></div>
      </div>
      <h3 class="section-title">Welche Themen kommen?</h3>
      <div class="card tpick">
        <div class="row" style="gap:8px"><input class="input" id="tq" placeholder="Thema eintippen, z. B. ${e.subject === 'mathe' ? 'Gleichungen, Sinus' : s.foreign ? 'Passé composé, Lektion 5' : 'Zelle, Mitose, Römer'}" autocomplete="off" enterkeyhint="done">
          <button type="button" class="btn primary" id="tqAdd" style="flex:none">＋</button></div>
        <div id="tqSug"></div>
        <div id="tqSel" class="tsel"></div>
        <button type="button" class="btn" id="untGo" style="width:100%;margin-top:10px">📸 Aus meinen Unterlagen (Buch, Heft, Arbeitsblatt fotografieren)</button>
        <p class="muted small" style="margin:8px 0 0">Mehrere Themen mit Komma trennen. Steht ein Thema nicht im Lehrplan, legt die Lernbox automatisch Lernkarten dazu an – aus passenden Lehrplan-Karten und Wikipedia.</p>
      </div>
      <details class="tall" ${sel.size ? '' : 'open'}><summary>📚 Alle Themen in ${esc(s.name)} zum Antippen</summary><div id="tqAll" class="tchips"></div></details>
      <div class="list" style="margin-top:14px"><label class="li check"><span>Auch am Wochenende lernen</span><input type="checkbox" name="weekend" ${e.weekend !== false ? 'checked' : ''}></label></div>
      <div id="efPreview"></div>
      <div class="sticky-save"><button class="btn primary">${existing ? 'Speichern' : 'Lernplan erstellen'}</button></div>
    </form>`;
    const f = $('#ef');
    const read = () => {
      e.type = f.type.value; e.date = f.date.value; e.note = f.note.value.trim(); e.weekend = f.weekend.checked;
      e.deckIds = [...sel].filter(k => k.startsWith('d:')).map(k => k.slice(2));
      e.topics = [...sel].filter(k => k.startsWith('t:')).map(k => k.slice(2));
    };
    const preview = () => {
      read();
      const box = $('#efPreview');
      if (!e.date || e.date <= todayStr()) { box.innerHTML = '<div class="feedback bad">Das Datum muss in der Zukunft liegen.</div>'; return; }
      const extra = [...sel].filter(k => k.startsWith('lp:') || k.startsWith('n:'));
      if (!e.deckIds.length && !e.topics.length && !extra.length) { box.innerHTML = ''; return; }
      if (!e.deckIds.length && !e.topics.length) { box.innerHTML = `<div class="feedback neutral">${plural(extra.length, 'Thema wird', 'Themen werden')} beim Speichern angelegt – dann siehst du den Plan.</div>`; return; }
      const p = computePlan({ ...e, id: 'vorschau', createdDay: existing?.createdDay || todayStr() });
      box.innerHTML = `<div class="feedback ${p.load === 'knapp' ? 'bad' : 'ok'}" style="font-weight:500">
        ${plural(p.days.length, 'Lerntag', 'Lerntage')} · ${plural(p.cards.length, 'Karte', 'Karten')}${e.topics.length ? ` · ${plural(e.topics.length, 'Übung', 'Übungen')}` : ''}<br>
        ${p.unseen ? `Ca. <b>${p.newQuota} neue Karten pro Tag</b>${p.load === 'knapp' ? ' – das wird knapp! Früher anfangen oder Themen kürzen.' : p.load === 'viel' ? ' – machbar, wenn du dranbleibst.' : ' – gut machbar.'}` : 'Alle Karten schon einmal gelernt – es wird nur wiederholt.'}
        ${p.days.length >= 3 ? '<br>Am Tag davor: 🎯 Generalprobe.' : ''}</div>`;
    };
    f.subject.addEventListener('change', () => { read(); e.subject = f.subject.value; e.deckIds = []; e.topics = []; sel = new Set(); draw(); });
    f.addEventListener('change', e2 => { if (e2.target.name !== 'subject' && e2.target.id !== 'tq') preview(); });
    // ---- Themen-Auswahl ----
    const cat = () => topicCatalog(e.subject);
    const labelOf = k => k.startsWith('n:') ? { icon: '✨', label: k.slice(2), sub: 'neu – wird automatisch angelegt' } : cat().find(i => i.key === k) || { icon: '•', label: k, sub: '' };
    const drawSel = () => {
      $('#tqSel').innerHTML = [...sel].map(k => { const it = labelOf(k); return `<button type="button" class="tchip on" data-pick="${esc(k)}">${it.icon} ${esc(it.label)} <span class="x">✕</span></button>`; }).join('');
      $('#tqAll').innerHTML = cat().map(it => `<button type="button" class="tchip ${sel.has(it.key) ? 'on' : ''}" data-pick="${esc(it.key)}">${it.icon} ${esc(it.label)}<small>${esc(it.sub)}</small></button>`).join('');
      preview();
    };
    const drawSug = () => {
      const q = $('#tq').value.split(/[,;\n]/).pop().trim(), res = topicSearch(e.subject, q);
      $('#tqSug').innerHTML = q.length < 2 ? '' : `<div class="tsug">${res.map(it => `<button type="button" data-pick="${esc(it.key)}" data-from="sug" class="${sel.has(it.key) ? 'on' : ''}"><span>${it.icon}</span><span><b>${esc(it.label)}</b><small>${it.hit ? `enthält „${esc(it.hit.slice(0, 50))}“` : esc(it.sub)}</small></span></button>`).join('')}
        <button type="button" data-new="${esc(q)}"><span>✨</span><span><b>„${esc(q)}“ als neues Thema</b><small>Karten werden automatisch angelegt</small></span></button></div>`;
    };
    const addTyped = () => {
      const parts = $('#tq').value.split(/[,;\n]+/).map(x => x.trim()).filter(x => x.length >= 2);
      $('#tq').value = ''; $('#tqSug').innerHTML = '';
      addParts(parts);
    };
    const addParts = parts => {
      if (!parts.length) return;
      const msg = [];
      for (const part of parts) {
        const res = topicSearch(e.subject, part), best = res[0];
        if (best && best.score >= 60) {
          sel.add(best.key); msg.push(`${best.icon} ${best.label}`);
          // Mathe: zur Übung auch die Theorie-Karten (und umgekehrt), damit Rechnen UND Begriffe drankommen
          if (uebOf(e.subject).length) { const other = res.find(x => x.score >= 60 && x.key.startsWith('t:') !== best.key.startsWith('t:')); if (other) sel.add(other.key); }
        }
        else { sel.add('n:' + part.slice(0, 60)); msg.push(`✨ ${part} (neu)`); }
      }
      drawSel();
      toast(msg.join(' · '), 3000);
    };
    api.addParts = addParts;
    // Stoffzettel (Foto oder Text) → Fach, Art, Datum, Themen übernehmen
    const applyStoff = r => {
      read();
      if (r.subject && SUBJECTS[r.subject] && r.subject !== e.subject) { e.subject = r.subject; e.deckIds = []; e.topics = []; sel = new Set(); }
      if (r.type) e.type = r.type;
      if (r.date) e.date = r.date;
      if (r.note.length) e.note = [e.note, ...r.note].filter(Boolean).join(' · ').slice(0, 80);
      draw();
      const found = [r.subject && SUBJECTS[r.subject].name, r.type && EXAM_TYPES[r.type], r.date && fmtDay(r.date)].filter(Boolean);
      if (r.topics.length) api.addParts(r.topics);
      setTimeout(() => toast(`📋 Erkannt: ${found.length ? found.join(', ') : 'kein Fach/Datum'} · ${plural(r.topics.length, 'Thema', 'Themen')}${found.length < 3 ? ' – bitte den Rest kurz prüfen' : ''}`, 4500), 3100);
    };
    $('#stoffImg').addEventListener('change', ev => { const files = [...ev.target.files]; ev.target.value = ''; if (files.length) stoffPhoto(files, applyStoff); });
    $('#stoffTxtBtn').addEventListener('click', () => stoffModal('', applyStoff));
    $('#tq').addEventListener('input', drawSug);
    $('#tq').addEventListener('keydown', ev => { if (ev.key === 'Enter') { ev.preventDefault(); addTyped(); } });
    $('#tqAdd').addEventListener('click', addTyped);
    f.addEventListener('click', ev => {
      const b = ev.target.closest('[data-pick],[data-new]');
      if (!b) return;
      ev.preventDefault();
      if (b.dataset.new) sel.add('n:' + b.dataset.new.slice(0, 60));
      else if (sel.has(b.dataset.pick) && !b.dataset.from) sel.delete(b.dataset.pick);
      else sel.add(b.dataset.pick);
      if (b.closest('#tqSug')) { const v = $('#tq').value.split(/[,;]/); v.pop(); $('#tq').value = v.length ? v.join(',') + ', ' : ''; $('#tqSug').innerHTML = ''; }
      drawSel();
    });
    drawSel();
    let goUnt = false;
    $('#untGo').addEventListener('click', () => { goUnt = true; f.requestSubmit(); });
    f.addEventListener('submit', ev => {
      ev.preventDefault(); read();
      const toUnt = goUnt; goUnt = false;
      if (!e.date || e.date <= todayStr()) return toast('Bitte ein Datum in der Zukunft wählen.');
      if ($('#tq').value.trim()) { addTyped(); read(); }
      if (!sel.size && !toUnt) return toast('Wähle mindestens ein Thema aus – oder fotografiere deine Unterlagen.');
      // Lehrplan-Stapel laden und neue Themen anlegen
      const fresh = [];
      for (const k of [...sel]) {
        if (k.startsWith('lp:')) {
          const def = (LP[e.subject]?.decks || []).find(x => x.key === k.slice(3));
          if (def) addLehrplanDeck(e.subject, def);
          const d = data.decks.find(x => x.lp === k.slice(3));
          if (d) e.deckIds.push(d.id);
        } else if (k.startsWith('n:')) {
          const r = createAutoTopic(e.subject, k.slice(2));
          e.deckIds.push(r.deck.id); fresh.push(r);
        }
      }
      e.deckIds = [...new Set(e.deckIds)];
      const examId = existing?.id || uid();
      if (existing) Object.assign(existing, e, { upd: Date.now() });
      else data.exams.push({ ...e, id: examId, created: Date.now(), createdDay: todayStr() });
      for (const c of data.cards) if (e.deckIds.includes(c.deckId)) capDueForExams(c);
      save(); toast(existing ? 'Gespeichert' : '📅 Lernplan erstellt'); go(toUnt ? '#/unterlagen/' + examId : '#/plan');
      // Neue Themen im Hintergrund mit Wikipedia-Karten füllen
      for (const r of fresh) {
        if (!r.wiki) { toast(`✨ „${r.deck.name}“ angelegt${r.copied ? ` mit ${plural(r.copied, 'Karte', 'Karten')}` : ''} – ergänze die Vokabeln am besten per Foto.`, 5000); continue; }
        fillAutoTopic(r.deck.id, r.deck.name).then(n => {
          for (const c of cardsOfDeck(r.deck.id)) capDueForExams(c);
          save();
          const total = r.copied + n;
          toast(total ? `✨ „${r.deck.name}“: ${plural(total, 'Lernkarte', 'Lernkarten')} automatisch angelegt` : `„${r.deck.name}“ angelegt – dazu wurde nichts gefunden. Füge Karten selbst hinzu (z. B. per Foto).`, 5000);
          if (location.hash.startsWith('#/plan') && !location.hash.includes('/neu') && !location.hash.includes('/bearbeiten')) renderPlan();
        });
      }
    });
  };
  draw();
}

// Startseite: kleiner Block „Heute im Lernplan“
function homePlanHTML() {
  const { exams, open, minutes } = todayOverview();
  if (!exams.length) return `<a class="due-banner" href="#/plan/neu"><span>📅 Schularbeit eintragen und Lernplan erstellen</span><b>→</b></a>`;
  const next = exams[0], p = computePlan(next);
  return `<a class="plan-banner" href="#/plan" style="--c:${SUBJECTS[next.subject].color}">
    <div><b>📅 ${open.length ? `Heute im Lernplan: ${plural(open.length, 'Aufgabe', 'Aufgaben')}` : 'Lernplan für heute erledigt ✓'}</b>
    <div class="muted small">${open.length ? `ca. ${Math.max(5, minutes)} Min. · ` : ''}${esc(examTitle(next))} ${countdown(p.daysLeft)}</div></div><b class="go">→</b></a>`;
}


/* ---------- Mehr erfahren (Wikipedia) ---------- */
A.wiki = el => {
  const c = cardById(el.dataset.id);
  if (c) openWiki(wikiTerm(c.front, c.back));
};
function openWiki(term) {
  modal(`<h2>📚 Mehr erfahren</h2>
    <form id="wq" class="row" style="margin-bottom:12px"><input class="input" name="q" value="${esc(term)}" style="font-size:16px;flex:1;padding:10px 12px" autocomplete="off"><button class="btn primary">Suchen</button></form>
    <div id="wres"></div>
    <p class="muted small" style="margin-bottom:0">Quelle: Wikipedia (Lizenz CC BY-SA). Der Suchbegriff wird an Wikipedia gesendet.</p>
    <div class="row" style="margin-top:10px"><button class="btn" data-close>Schließen</button></div>`,
  m => {
    const box = $('#wres', m);
    const show = async (title, others) => {
      box.innerHTML = '<div class="spinner" style="margin:20px auto"></div>';
      try {
        const w = await wikiSummary(title);
        box.innerHTML = `<div class="wiki-card">${w.thumb ? `<img src="${esc(w.thumb)}" alt="">` : ''}<h3>${esc(w.title)}</h3>
          <p>${esc(w.extract) || 'Keine Kurzfassung vorhanden.'}</p><a href="${esc(w.url)}" target="_blank" rel="noopener">Ganzen Artikel lesen ↗</a></div>
          ${others.length ? `<div class="chips-row" style="margin-top:10px"><span class="muted small">Andere Treffer:</span>${others.map(t => `<button type="button" class="tchip" data-wt="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}`;
      } catch (e) { box.innerHTML = `<div class="feedback bad">${esc(e.message)}</div>`; }
    };
    let titles = [];
    const run = async q => {
      box.innerHTML = '<div class="spinner" style="margin:20px auto"></div>';
      try {
        titles = await wikiSearch(q);
        if (!titles.length) { box.innerHTML = '<div class="feedback neutral">Nichts gefunden – probier einen anderen Suchbegriff.</div>'; return; }
        show(titles[0], titles.slice(1, 5));
      } catch (e) { box.innerHTML = '<div class="feedback bad">Wikipedia ist gerade nicht erreichbar. Bist du online?</div>'; }
    };
    $('#wq', m).addEventListener('submit', e => { e.preventDefault(); run(e.target.q.value.trim()); });
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-wt]');
      if (b) { e.preventDefault(); const t = b.dataset.wt; show(t, titles.filter(x => x !== t).slice(0, 4)); }
    });
    run(term);
  });
}

/* ---------- Konto (Abgleich zwischen allen Geräten) ---------- */
// Nur auf „ruhigen“ Seiten fremde Änderungen übernehmen – nie mitten im Lernen, in einem Fenster oder beim Tippen
const CALM = ['', 'fach', 'erfolge', 'einstellungen', 'abgleich', 'aufgaben', 'noten', 'stundenplan', 'bericht', 'tagebuch', 'tipps', 'faecher', 'erinnerungen'];
function calmNow(p0, p1) {
  if (p0 === undefined) [p0, p1] = location.hash.replace(/^#\/?/, '').split('/');
  const okRoute = CALM.includes(p0 || '') || (p0 === 'plan' && !p1);
  return okRoute && !document.querySelector('.modal-bg, .celebrate') && !document.activeElement?.matches?.('input, textarea, select');
}
const hasLocalData = () => data.cards.length > 0 || (data.stats.xp || 0) > 0 || data.grades.length > 0 || data.exams.length > 0;
const agoText = ms => { const m = Math.round((Date.now() - ms) / 60000); return m < 1 ? 'gerade eben' : m < 60 ? `vor ${m} Min.` : `vor ${Math.round(m / 60)} Std.`; };

function renderLogin() {
  setHeader('Willkommen');
  view.innerHTML = `<div class="card center"><div class="big" style="font-size:44px">📚</div>
      <h2 style="margin:6px 0">Wer lernt hier?</h2>
      <p class="muted small" style="margin-bottom:0">Mit deinem Konto ist dein Lernstand auf allen Geräten gleich – iPad, Handy und PC.</p></div>
    <div class="source-grid" style="margin-top:14px">
      ${Object.entries(ACCOUNTS).map(([k, a]) => `<button class="source" data-act="loginPick" data-acc="${k}"><span>${a.icon}</span>${esc(a.name)}<small>${esc(a.note)}</small></button>`).join('')}</div>
    <p class="center" style="margin-top:18px"><button class="btn small" data-act="loginLater">Später anmelden</button></p>`;
}
A.loginLater = () => { sessionStorage.setItem('lernbox-spaeter', '1'); route(); };
A.loginPick = el => {
  const acc = el.dataset.acc, a = ACCOUNTS[acc];
  modal(`<h2>${a.icon} ${esc(a.name)}</h2>
    <form id="lf"><label class="muted small" style="font-weight:600">Passwort</label>
      <input class="input" type="password" name="pw" autocomplete="current-password" style="margin:8px 0 6px">
      <p class="muted small" style="margin:0 0 12px">Beim allerersten Anmelden legst du hier das Passwort für ${esc(a.name)} fest (mindestens 4 Zeichen). Auf jedem weiteren Gerät gibst du dasselbe ein.</p>
      <div id="lfMsg"></div>
      <div class="row"><button type="button" class="btn" data-close>Abbrechen</button><button class="btn primary">Anmelden</button></div></form>`, (m, close) => {
    $('#lf', m).addEventListener('submit', async e => {
      e.preventDefault();
      const btn = e.target.querySelector('.btn.primary'), msg = $('#lfMsg', m);
      btn.disabled = true; msg.innerHTML = '<div class="ocr-progress"><div class="spinner"></div><b>Anmelden …</b></div>';
      try {
        const r = await login(acc, e.target.pw.value);
        close();
        afterLogin(acc, r.neu);
      } catch (err) { btn.disabled = false; msg.innerHTML = `<div class="feedback bad">${esc(err.message)}</div>`; }
    });
  });
};
// Was passiert mit den Daten, die schon auf diesem Gerät sind?
function afterLogin(acc, neu) {
  const finish = async fresh => {
    view.innerHTML = '<div class="ocr-progress"><div class="spinner"></div><b>Lernstand wird abgeglichen …</b></div>';
    await syncNow({ fresh });
    if (kontoStatus.state === 'fehler') toast(kontoStatus.error + ' – der Abgleich wird später wiederholt.', 4000);
    else toast(`✓ Angemeldet als ${ACCOUNTS[acc].name}`);
    if (fresh) { location.hash = '#/'; location.reload(); } else { refreshSubjects(); go('#/'); }
  };
  if (!hasLocalData()) return finish(true);
  modal(`<h2>Daten auf diesem Gerät</h2>
    <p>Auf diesem Gerät ist schon gelernt worden (${plural(data.cards.length, 'Karte', 'Karten')}, ${data.stats.xp || 0} XP).${neu ? ' Das Konto ist noch leer.' : ''}</p>
    <div class="stack">
      <button class="btn primary" data-act="kontoKeep">Ins Konto übernehmen</button>
      <button class="btn" data-act="kontoDrop">Verwerfen – nur den Stand vom Konto verwenden</button></div>`, (m, close) => {
    A.kontoKeep = () => { close(); finish(false); };
    A.kontoDrop = () => { if (!confirm('Die Lerndaten auf diesem Gerät werden gelöscht. Sicher?')) return; close(); finish(true); };
  });
}

function renderKonto() {
  const k = konto();
  setHeader('Konto', '#/einstellungen');
  if (!k) return renderLogin();
  const a = ACCOUNTS[k.acc], st = kontoStatus;
  const line = st.state === 'sync' ? '🔄 Wird gerade abgeglichen …' : st.state === 'fehler' ? `⚠️ ${esc(st.error)}` : st.at ? `✅ Abgeglichen ${agoText(st.at)}` : '…';
  view.innerHTML = `<div class="card center"><div class="big" style="font-size:44px">${a.icon}</div>
      <h2 style="margin:6px 0">${esc(a.name)}</h2><p class="muted" id="kontoLine" style="margin:0">${line}</p></div>
    <div class="card" style="margin-top:12px"><p style="margin-top:0">Karten, Lernstand, Noten, Schularbeiten und Erfolge werden <b>automatisch</b> mit allen Geräten abgeglichen, auf denen dieses Konto angemeldet ist – beim Öffnen der App, nach dem Lernen und jede Minute.</p>
      <p class="muted small" style="margin-bottom:0">Nichts wird überschrieben: Die Stände werden zusammengeführt. Ohne Internet lernst du ganz normal weiter, abgeglichen wird, sobald das Gerät wieder online ist.</p></div>
    <div class="stack" style="margin-top:14px">
      <button class="btn primary" data-act="kontoSync">🔄 Jetzt abgleichen</button>
      <button class="btn" data-act="kontoSwitch">Abmelden / Konto wechseln</button></div>`;
}
A.kontoSync = async () => { await syncNow(); if (kontoStatus.state === 'fehler') toast(kontoStatus.error, 3500); else { toast('✓ Abgeglichen', 1500); refreshSubjects(); route(); } };
A.kontoSwitch = async () => {
  if (!confirm('Abmelden? Die Lerndaten verschwinden von diesem Gerät, bleiben aber im Konto gespeichert.')) return;
  view.innerHTML = '<div class="ocr-progress"><div class="spinner"></div><b>Letzter Abgleich …</b></div>';
  await syncNow();
  if (kontoStatus.state === 'fehler' && !confirm(`Der letzte Abgleich hat nicht geklappt (${kontoStatus.error}). Was du seitdem auf diesem Gerät gelernt hast, geht beim Abmelden verloren. Trotzdem abmelden?`)) return route();
  await logout();
  sessionStorage.removeItem('lernbox-spaeter');
  location.hash = '#/'; location.reload();
};

/* ---------- Fächer verwalten ---------- */
function renderSubjectManager() {
  setHeader('Fächer', '#/');
  const active = activeKeys();
  const groups = {};
  for (const [k, sub] of Object.entries(SUBJECTS)) (groups[sub.group || 'Eigene Fächer'] ||= []).push(k);
  const row = k => {
    const sub = SUBJECTS[k], lp = LP[k], on = active.includes(k);
    const nCards = lp ? lp.decks.reduce((n, d) => n + d.cards.length, 0) : 0;
    const info = [lp ? `Lehrplan hinterlegt · ${nCards} Lernkarten` : sub.custom ? 'Eigenes Fach' : '', sub.ab || ''].filter(Boolean).join(' · ');
    return `<div class="subj-row ${on ? 'on' : ''}" style="--c:${sub.color}"><span class="ico">${sub.icon}</span>
      <div class="info"><b>${esc(sub.name)}</b><small>${esc(info)}</small></div>
      ${on ? `<a class="btn small" href="#/fach/${k}">Öffnen</a><button class="btn small ghost" data-act="subjRemove" data-key="${k}" aria-label="Ausblenden">✕</button>`
        : `<button class="btn small primary" data-act="subjAdd" data-key="${k}">＋ Hinzufügen</button>`}</div>`;
  };
  view.innerHTML = `<p class="muted small" style="margin-top:4px">Füge deine Fächer hinzu – zu jedem Fach ist der österreichische Lehrplan (AHS-Oberstufe) mit fertigen Lernkarten hinterlegt. Ausgeblendete Fächer behalten ihre Karten.</p>
    ${Object.entries(groups).map(([g, keys]) => `<h3 class="section-title">${esc(g)}</h3><div class="stack">${keys.map(row).join('')}</div>`).join('')}
    <div class="footer-actions"><button class="btn primary" data-act="customSubject">＋ Eigenes Fach erstellen</button></div>
    <p class="muted small center">Für Fächer, die nicht in der Liste sind – z. B. Wahlpflichtfächer.</p>`;
}
A.subjAdd = el => {
  const k = el.dataset.key, keys = activeKeys();
  if (!keys.includes(k)) keys.push(k);
  setActive(keys);
  let n = 0;
  for (const def of LP[k]?.decks || []) n += addLehrplanDeck(k, def);
  save();
  toast(`${SUBJECTS[k].icon} ${SUBJECTS[k].name} hinzugefügt${n ? ` · ${n} Lernkarten` : ''}`);
  renderSubjectManager();
};
A.subjRemove = el => {
  const k = el.dataset.key, sub = SUBJECTS[k];
  const n = cardsOfSubject(k).length;
  if (sub.custom) {
    modal(`<h2>${sub.icon} ${esc(sub.name)}</h2><p>Was möchtest du tun?</p>
      <div class="stack"><button class="btn" data-act="subjHide" data-key="${k}">Nur ausblenden (Karten bleiben)</button>
      <button class="btn danger" data-act="subjDelete" data-key="${k}">Fach mit ${plural(n, 'Karte', 'Karten')} löschen</button>
      <button class="btn ghost" data-close>Abbrechen</button></div>`);
    return;
  }
  if (!confirm(`${sub.name} ausblenden? ${n ? `Deine ${plural(n, 'Karte', 'Karten')} bleiben gespeichert – ` : ''}du kannst das Fach jederzeit wieder hinzufügen.`)) return;
  setActive(activeKeys().filter(x => x !== k));
  renderSubjectManager();
};
A.subjHide = el => { setActive(activeKeys().filter(x => x !== el.dataset.key)); el.closest('.modal-bg').remove(); renderSubjectManager(); };
A.subjDelete = el => {
  const k = el.dataset.key;
  if (!confirm('Fach mit allen Stapeln, Karten und Schularbeiten wirklich löschen? Das kann man nicht rückgängig machen.')) return;
  const deckIds = new Set(data.decks.filter(d => d.subject === k).map(d => d.id));
  markDeleted(k, ...deckIds, ...data.cards.filter(c => deckIds.has(c.deckId)).map(c => c.id), ...data.exams.filter(e => e.subject === k).map(e => e.id));
  data.cards = data.cards.filter(c => !deckIds.has(c.deckId));
  data.decks = data.decks.filter(d => d.subject !== k);
  data.exams = data.exams.filter(e => e.subject !== k);
  data.customSubjects = data.customSubjects.filter(c => c.key !== k);
  setActive(activeKeys().filter(x => x !== k));
  refreshSubjects();
  el.closest('.modal-bg').remove(); toast('Fach gelöscht'); renderSubjectManager();
};

const CUSTOM_ICONS = ['📘', '📗', '📕', '📙', '🔬', '🌱', '💡', '🎭', '🗺️', '⚖️', '💼', '🍳', '🧵', '🎹', '🧩', '✏️'];
const CUSTOM_COLORS = ['#5b5bd6', '#0ea5e9', '#16a34a', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#14b8a6', '#64748b', '#a16207'];
const LANGS = { '': 'Keine Fremdsprache', eng: 'Englisch', fra: 'Französisch', spa: 'Spanisch', ita: 'Italienisch', lat: 'Latein', rus: 'Russisch', deu: 'Andere Sprache' };
A.customSubject = () => {
  modal(`<h2>Eigenes Fach</h2>
    <form id="f"><div class="field"><label>Name</label><input class="input" name="name" required maxlength="30" placeholder="z. B. Wirtschaftskunde"></div>
    <div class="field"><label>Symbol</label><div class="pick">${CUSTOM_ICONS.map((i, n) => `<label><input type="radio" name="icon" value="${i}" ${n === 0 ? 'checked' : ''}><span>${i}</span></label>`).join('')}</div></div>
    <div class="field"><label>Farbe</label><div class="pick">${CUSTOM_COLORS.map((c, n) => `<label><input type="radio" name="color" value="${c}" ${n === 0 ? 'checked' : ''}><span class="dot" style="background:${c}"></span></label>`).join('')}</div></div>
    <div class="field"><label>Sprache (für Vokabeln und Texterkennung)</label><select class="input" name="lang">${Object.entries(LANGS).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></div>
    <div class="row"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Erstellen</button></div></form>`,
  (m, close) => {
    $('#f', m).addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target), name = fd.get('name').trim(), lang = fd.get('lang');
      if (!name) return;
      const key = 'c_' + uid();
      data.customSubjects = data.customSubjects || [];
      data.customSubjects.push({ key, name, icon: fd.get('icon'), color: fd.get('color'), custom: true, group: 'Eigene Fächer',
        lang: lang && lang !== 'deu' ? `${lang}+deu` : 'deu', foreign: lang ? name : null });
      refreshSubjects();
      setActive([...activeKeys(), key]);
      close(); toast(`${fd.get('icon')} ${name} erstellt`); go('#/fach/' + key);
    });
  });
};

/* ---------- Erfolge ---------- */
function mathStatsHTML() {
  const rows = [...TOPICS, FUNC_TOPIC, ...UEBUNGEN].map(t => [t, data.mathStats[t.id]]).filter(([, m]) => m && (m.solo + m.help + m.wrong));
  if (!rows.length) return '';
  const sum = rows.reduce((a, [, m]) => ({ solo: a.solo + m.solo, help: a.help + m.help, wrong: a.wrong + m.wrong }), { solo: 0, help: 0, wrong: 0 });
  const bar = m => { const n = m.solo + m.help + m.wrong; const w = x => (x / n * 100).toFixed(1) + '%';
    return `<div class="mbar"><i class="solo" style="width:${w(m.solo)}"></i><i class="help" style="width:${w(m.help)}"></i><i class="wrong" style="width:${w(m.wrong)}"></i></div>`; };
  return `<h3 class="section-title">Mathe</h3>
    <div class="stats-row"><div class="stat"><b>✅ ${sum.solo}</b><span>selbstständig</span></div><div class="stat"><b>💡 ${sum.help}</b><span>mit Erklärung</span></div><div class="stat"><b>❌ ${sum.wrong}</b><span>falsch</span></div></div>
    <div class="card" style="margin-top:10px">${rows.map(([t, m]) => `<div class="mrow"><div class="mhead"><span>${t.icon} ${t.name.replace('\u00ad', '')}</span>
      <span class="muted small">✅ ${m.solo} · 💡 ${m.help} · ❌ ${m.wrong}</span></div>${bar(m)}</div>`).join('')}
      <p class="muted small" style="margin:10px 0 0">Grün = selbstständig gelöst, gelb = mit Erklärung gelöst, rot = falsch. Viel Gelb oder Rot zeigt, welches Thema noch Übung braucht.</p></div>`;
}
/* ========== Probe-Schularbeit (mit Zeitlimit und Note) ========== */
const NOTEN = [[87.5, 1, 'Sehr gut'], [75, 2, 'Gut'], [62.5, 3, 'Befriedigend'], [50, 4, 'Genügend'], [0, 5, 'Nicht genügend']];
const noteFor = p => NOTEN.find(g => p >= g[0]);

function probeSource(target) {
  if (target?.startsWith('fach:')) {
    const k = target.slice(5);
    if (!SUBJECTS[k]) return null;
    return { title: SUBJECTS[k].name, subject: k, examId: null, cards: cardsOfSubject(k), topics: (k === 'mathe' ? TOPICS.filter(t => t.lp) : uebOf(k)).map(t => t.id) };
  }
  const e = examById(target);
  if (!e) return null;
  let topics = [...(e.topics || [])];
  if (uebOf(e.subject).length) {
    // Stapelnamen wie „Gleichungen & Funktionen“ in Teile zerlegen und passende Übungen suchen
    for (const id of e.deckIds) {
      const d = deckById(id); if (!d) continue;
      for (const part of d.name.split(/\s*(?:&|,|\/|\bund\b)\s*/)) for (const r of topicSearch(e.subject, part)) if (r.score >= 60 && r.key.startsWith('t:')) topics.push(r.key.slice(2));
    }
    topics = [...new Set(topics)];
    if (!topics.length && e.subject === 'mathe') topics = TOPICS.filter(t => t.lp).map(t => t.id); // keine passende Übung gefunden → Stoff der 5. Klasse
  }
  return { title: examTitle(e), subject: e.subject, examId: e.id, cards: examCards(e), topics };
}
function startProbe(target) {
  const src = probeSource(target);
  if (!src) return go('#/plan');
  setHeader('Probe-Schularbeit', src.examId ? '#/plan' : '#/fach/' + src.subject, SUBJECTS[src.subject].color);
  setFocus(true);
  if (!src.cards.length && !src.topics.length) {
    view.innerHTML = `<div class="end"><div class="big">📝</div><h2>Noch kein Stoff</h2><p>Für eine Probe-Schularbeit braucht es Karten oder Übungen.</p><div class="stack"><a class="btn" href="#/plan">Zurück</a></div></div>`;
    return;
  }
  S = { kind: 'probe-setup', target, src, n: 15, min: 30 };
  renderProbeSetup();
}
function renderProbeSetup() {
  const { src } = S;
  view.innerHTML = `<div class="card"><h2 style="margin-top:0">📝 ${esc(src.title)}</h2>
      <p>Wie bei einer echten Schularbeit: <b>keine Erklärungen, keine Hilfen, kein Zurück</b>. Die Zeit läuft mit, am Ende gibt es eine Note.</p>
      <p class="muted small" style="margin-bottom:0">Stoff: ${plural(src.cards.length, 'Karte', 'Karten')}${src.topics.length ? ` · ${plural(src.topics.length, 'Übung', 'Übungen')}` : ''}</p></div>
    <h3 class="section-title">Wie viele Aufgaben?</h3><div class="segmented">${[10, 15, 20, 25].map(n => `<button data-act="probeN" data-v="${n}" class="${S.n === n ? 'on' : ''}">${n}</button>`).join('')}</div>
    <h3 class="section-title">Zeit</h3><div class="segmented">${[15, 30, 50].map(m => `<button data-act="probeMin" data-v="${m}" class="${S.min === m ? 'on' : ''}">${m} Minuten</button>`).join('')}</div>
    <button class="btn primary" style="width:100%;margin-top:22px" data-act="probeGo">Los geht's – die Zeit startet</button>`;
}
A.probeN = el => { S.n = +el.dataset.v; renderProbeSetup(); };
A.probeMin = el => { S.min = +el.dataset.v; renderProbeSetup(); };
A.probeGo = () => {
  const { src, n, min, target } = S;
  const items = [];
  const nMath = src.topics.length ? (src.cards.length ? Math.round(n * (src.subject === 'mathe' ? 0.7 : 0.5)) : n) : 0; // Mathe: 70 % Rechenaufgaben
  const order = shuffle(src.topics);
  for (let i = 0; i < nMath; i++) {
    const tp = topicById(order[i % order.length]);
    if (!tp) continue;
    // dieselbe Aufgabe nicht zweimal (bei Übungen mit fester Satz-Liste möglich)
    let task, tries = 0;
    do { task = tp.gen(); } while (tries++ < 8 && items.some(x => x.kind === 'math' && x.task.question === task.question));
    items.push({ kind: 'math', task: { ...task, topicId: tp.id }, label: tp.name.replace('­', '') });
  }
  for (const c of shuffle(src.cards).slice(0, n - items.length)) {
    const d = deckById(c.deckId), rev = d.type === 'vokabel' && Math.random() < 0.5;
    let mode = d.type === 'vokabel' || isShort(c.back) ? 'type' : clozeWord(c.back) ? 'cloze' : mcPool(c, d).length >= 3 ? 'mc' : 'type';
    const it = { kind: 'card', cardId: c.id, rev, mode, label: d.name };
    if (mode === 'mc') it.opts = shuffle([c.back, ...shuffle(mcPool(c, d)).slice(0, 3)]);
    items.push(it);
  }
  S = { kind: 'probe', target, src, items: shuffle(items), i: 0, results: [], startedAt: Date.now(), endAt: Date.now() + min * 60000, xp: 0, min };
  S.timer = setInterval(probeTick, 1000);
  renderProbeQ();
};
function probeTick() {
  if (!S || S.kind !== 'probe') return;
  const left = Math.max(0, S.endAt - Date.now()), m = Math.floor(left / 60000), sec = Math.floor(left / 1000) % 60;
  const el = $('#ptimer');
  if (el) { el.textContent = `⏱ ${m}:${String(sec).padStart(2, '0')}`; el.classList.toggle('low', left < 120000); }
  if (left <= 0) finishProbe(true);
}
function renderProbeQ() {
  const it = S.items[S.i], pen = penMode();
  S.pad?.destroy(); S.pad = null;
  const head = `${progressBar(S.i / S.items.length)}<div class="session-meta" style="justify-content:space-between"><span>Aufgabe ${S.i + 1} von ${S.items.length} · ${esc(it.label)}</span><b id="ptimer" class="ptimer"></b></div>`;
  const btns = `<div class="answer-row"><button type="button" class="btn" data-act="probeSkip">Weiß nicht</button><button class="btn primary">Abgeben →</button></div>`;
  if (it.kind === 'math') {
    const t = it.task;
    view.innerHTML = `${head}<div class="card math-q"><div class="prompt">${t.prompt}</div><div class="expr ${t.text ? 'text' : ''}">${t.question}</div></div>
      ${pen && !isTextTask(t) ? '<div id="padBox"></div>' : ''}
      <form id="pf" class="math-inputs ${pen && !isTextTask(t) ? 'pen' : ''}">${taskInputsHTML(t, false)}${t.choices ? '<div class="answer-row"><button type="button" class="btn" data-act="probeSkip">Weiß nicht</button><span></span></div>' : btns}</form>`;
    if (pen && !isTextTask(t)) S.pad = createPad($('#padBox'), { height: 300 });
  } else {
    const c = cardById(it.cardId), d = deckById(c?.deckId);
    if (!c || !d) { S.i++; return S.i < S.items.length ? renderProbeQ() : finishProbe(false); }
    const [l1, l2] = labels(d), q = it.rev ? c.back : c.front;
    const qBox = `<div class="card quiz-q"><div class="lbl muted small" style="font-weight:600;margin-bottom:8px">${esc(it.rev ? l2 : l1)}</div>${fmt(q)}</div>`;
    if (it.mode === 'mc') {
      view.innerHTML = `${head}${qBox}<div class="options">${it.opts.map((o, k) => `<button class="btn option" data-act="probePick" data-k="${k}">${fmt(o)}</button>`).join('')}</div>`;
    } else {
      const cz = it.mode === 'cloze' ? clozeWord(c.back) : null;
      view.innerHTML = `${head}${qBox}${cz ? `<div class="card cloze-box">${cz.toks.map((t, j) => (j === cz.j ? t.replace(cz.word, '<span class="gap">?</span>') : esc(t))).join(' ')}</div>` : ''}
        <form id="pf" style="margin-top:14px"><input class="input ${pen ? 'pen-in' : ''}" id="pi" placeholder="${cz ? 'Fehlendes Wort' : esc(it.rev ? l1 : l2)} …" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">${btns}</form>`;
    }
  }
  $('#pf')?.addEventListener('submit', e => { e.preventDefault(); probeAnswer(false); });
  if (!pen) $('#pf input')?.focus();
  probeTick();
}
function probeAnswer(skip, picked) {
  const it = S.items[S.i];
  let ok = false, given = '', correct = '', qText = '';
  if (it.kind === 'math') {
    const t = it.task, vals = [...document.querySelectorAll('#pf input')].map(x => x.value);
    if (!skip && vals.some(v => !v.trim())) return toast('Bitte alle Felder ausfüllen – oder „Weiß nicht“.');
    const chk = order => vals.every((v, i) => checkInp(t.inputs[order[i]], v) === true);
    const idx = t.inputs.map((_, i) => i);
    ok = !skip && (chk(idx) || (t.unordered && chk([...idx].reverse())));
    given = skip ? '—' : vals.join(', '); correct = mathSolution(t); qText = (/<svg/.test(t.question) ? t.prompt + ' ' : '') + t.question.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<[^>]+>/g, ' ');
    const su = topicSubject(t.topicId), ev = recordAnswer(ok, su, su === 'mathe' ? 'math' : 'ueb', { helped: false, topic: t.topicId });
    S.xp += ev.xp; handleEvents(ev);
  } else {
    const c = cardById(it.cardId), d = deckById(c.deckId);
    qText = it.rev ? c.back : c.front;
    if (it.mode === 'mc') { given = skip ? '—' : it.opts[picked]; correct = c.back; ok = !skip && given === c.back; }
    else {
      const input = skip ? '' : $('#pi').value;
      if (!skip && !input.trim()) return toast('Schreib eine Antwort – oder „Weiß nicht“.');
      const ans = it.mode === 'cloze' ? clozeWord(c.back).word : it.rev ? c.front : c.back;
      ok = !skip && judge(input, ans, d.type === 'vokabel' && it.rev) !== 'wrong';
      given = skip ? '—' : input; correct = ans;
    }
    applyAnswer(c, ok); capDueForExams(c);
    const ev = recordAnswer(ok, d.subject);
    S.xp += ev.xp; handleEvents(ev);
  }
  S.results.push({ label: it.label, q: qText, given, correct, ok });
  save();
  S.i++;
  S.i < S.items.length ? renderProbeQ() : finishProbe(false);
}
A.probeSkip = () => probeAnswer(true);
A.probePick = el => probeAnswer(false, +el.dataset.k);
function finishProbe(timeout) {
  clearInterval(S.timer); S.timer = null;
  S.pad?.destroy(); S.pad = null;
  for (let i = S.results.length; i < S.items.length; i++) S.results.push({ label: S.items[i].label, q: '(nicht mehr bearbeitet)', given: '—', correct: '', ok: false });
  const total = S.results.length, right = S.results.filter(r => r.ok).length, p = total ? right / total * 100 : 0, [, note, noteName] = noteFor(p);
  const per = {};
  for (const r of S.results) { const x = per[r.label] = per[r.label] || { a: 0, c: 0 }; x.a++; if (r.ok) x.c++; }
  const dur = Math.round((Date.now() - S.startedAt) / 1000);
  data.tests.push({ id: uid(), date: todayStr(), subject: S.src.subject, examId: S.src.examId, title: S.src.title, total, right, pct: Math.round(p), note, dur, per, upd: Date.now() });
  save();
  const xp = S.xp, s = SUBJECTS[S.src.subject];
  view.innerHTML = `<div class="end" style="padding-bottom:10px"><div class="note-big n${note}">${note}</div><h2>${noteName}</h2>
      <p>${right} von ${total} richtig (${Math.round(p)} %) · ${fmtTime(dur)}${timeout ? ' · ⏰ Zeit abgelaufen' : ''}</p><div class="xp-gain">+${xp} XP</div></div>
    <h3 class="section-title">Nach Themen</h3>
    <div class="card">${Object.entries(per).map(([l, x]) => `<div class="mrow"><div class="mhead"><span>${esc(l)}</span><span class="muted small">${x.c} von ${x.a}</span></div><div class="mbar"><i style="width:${x.c / x.a * 100}%;background:${x.c / x.a >= 0.75 ? '#16a34a' : x.c / x.a >= 0.5 ? '#f59e0b' : '#e5484d'}"></i></div></div>`).join('')}</div>
    <h3 class="section-title">Deine Antworten</h3>
    <div class="list">${S.results.map(r => `<div class="li" style="align-items:flex-start"><span style="min-width:0"><b style="display:block">${r.ok ? '✅' : '❌'} ${esc(r.q).slice(0, 120)}</b>
      <span class="muted small">Deine Antwort: ${esc(r.given)}${r.ok ? '' : ` · richtig: <b>${r.correct.includes('<') ? r.correct : esc(r.correct)}</b>`}</span></span></div>`).join('')}</div>
    <p class="muted small">Die Note ist ein Richtwert nach dem üblichen Schema (ab 87,5 % Sehr gut, ab 75 % Gut, ab 62,5 % Befriedigend, ab 50 % Genügend) – jede Lehrkraft legt ihre eigenen Grenzen fest.</p>
    <div class="stack" style="margin:16px 0"><a class="btn primary" href="#/fehler">🔁 Fehler üben</a><button class="btn" data-act="again">Nochmal</button><a class="btn" href="${S.src.examId ? '#/plan' : '#/fach/' + S.src.subject}">Fertig</a></div>`;
  S = { kind: 'probe-done', xp };
  if (note <= 2) celebrate(note === 1 ? '🏆' : '🎉', `Probe-Schularbeit: ${noteName}!`, `${s.icon} ${right} von ${total} richtig`);
  checkChallengeRewards();
}

/* ========== Fehlertraining ========== */
const isErrorCard = c => (c.wrong || 0) > 0 && (c.box || 0) < 3;
function renderErrors() {
  setHeader('Fehlertraining', '#/');
  const keys = [...new Set([...activeKeys(), ...data.decks.map(d => d.subject)])].filter(k => SUBJECTS[k]);
  const rows = keys.map(k => [k, cardsOfSubject(k).filter(isErrorCard).length]).filter(([, n]) => n);
  const total = rows.reduce((n, [, x]) => n + x, 0);
  const weakMath = [...TOPICS, ...UEBUNGEN].map(t => [t, data.mathStats[t.id]]).filter(([, m]) => m && (m.wrong + m.help) >= 3 && (m.wrong + m.help) / (m.solo + m.help + m.wrong) >= 0.3)
    .sort((a, b) => (b[1].wrong + b[1].help) / (b[1].solo + b[1].help + b[1].wrong) - (a[1].wrong + a[1].help) / (a[1].solo + a[1].help + a[1].wrong));
  view.innerHTML = `<p class="muted small" style="margin-top:4px">Hier landet alles, was zuletzt falsch war. Eine Karte verlässt die Liste, sobald sie 3-mal hintereinander richtig beantwortet wurde.</p>
    ${total ? `<a class="btn primary" style="width:100%;margin:6px 0 14px" href="#/lernen/fehler">🔁 Alle Fehler üben (${total})</a>
      <div class="list">${rows.map(([k, n]) => `<a class="li" href="#/lernen/fehler:${k}"><span>${SUBJECTS[k].icon} ${esc(SUBJECTS[k].name)}</span><span class="wrong-pill">${plural(n, 'Fehler', 'Fehler')}</span></a>`).join('')}</div>`
      : '<div class="empty"><div class="big">🎉</div><p>Keine offenen Fehler bei den Karten!</p></div>'}
    ${weakMath.length ? `<h3 class="section-title">Übungen mit vielen Fehlern</h3><div class="list">${weakMath.map(([t, m]) => `<a class="li" href="#/mathe/${t.id}"><span>${t.icon} ${t.name.replace('­', '')}</span><span class="muted small">❌ ${m.wrong} · 💡 ${m.help} · ✅ ${m.solo}</span></a>`).join('')}</div>` : ''}`;
}

/* ========== Hörtraining ========== */
function startHear(deckId) {
  const d = deckById(deckId), lang = speakLang(d);
  if (!d) return go('#/');
  const back = '#/stapel/' + d.id;
  setHeader('Hören: ' + d.name, back, SUBJECTS[d.subject].color);
  setFocus(true);
  if (!lang || !canSpeak()) { view.innerHTML = `<div class="end"><div class="big">🎧</div><h2>Für diesen Stapel gibt es keine Stimme</h2><div class="stack"><a class="btn" href="${back}">Zurück</a></div></div>`; return; }
  const cards = cardsOfDeck(d.id);
  const list = [...shuffle(cards.filter(c => c.seen)), ...shuffle(cards.filter(c => !c.seen))].slice(0, 10).map(c => c.id);
  S = { kind: 'hear', deckId: d.id, list, i: 0, right: 0, xp: 0, lang, back };
  renderHear();
}
function renderHear() {
  const c = cardById(S.list[S.i]), pen = penMode();
  S.answered = false;
  view.innerHTML = `${progressBar(S.i / S.list.length)}<div class="session-meta">Wort ${S.i + 1} von ${S.list.length}</div>
    <div class="card center hear-box"><p class="muted" style="margin-top:0">Hör genau hin und schreib, was du hörst.</p>
      <div class="row" style="justify-content:center"><button class="btn primary big-play" data-act="hearPlay">🔊 Anhören</button><button class="btn" data-act="hearSlow">🐢 Langsam</button></div></div>
    <form id="hf" style="margin-top:14px"><input class="input ${pen ? 'pen-in' : ''}" id="hi" placeholder="Was hast du gehört?" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
      <div id="hfb"></div><div class="answer-row" id="hbtn"><button type="button" class="btn" data-act="hearSkip">Weiß nicht</button><button class="btn primary">Prüfen</button></div></form>`;
  $('#hf').addEventListener('submit', e => { e.preventDefault(); S.answered ? hearNext() : hearCheck(false); });
  setTimeout(() => speak(c.front, S.lang), 300);
}
A.hearPlay = () => speak(cardById(S.list[S.i]).front, S.lang);
A.hearSlow = () => speak(cardById(S.list[S.i]).front, S.lang, 0.55);
A.hearSkip = () => { if (!S.answered) hearCheck(true); };
function hearCheck(skip) {
  const c = cardById(S.list[S.i]), input = skip ? '' : $('#hi').value;
  if (!skip && !input.trim()) return toast('Schreib zuerst, was du gehört hast.');
  const r = skip ? 'wrong' : judge(input, c.front, true), ok = r !== 'wrong';
  S.answered = true; if (ok) S.right++;
  $('#hi').readOnly = true; $('#hi').classList.add(ok ? 'right' : 'wrong');
  $('#hfb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'bad'}">${ok ? (r === 'ok' ? '✓ Richtig gehört!' : '✓ Richtig – achte auf die Schreibweise:') : '✗ Es war:'} <b>${esc(c.front)}</b> <span class="muted">= ${esc(c.back)}</span></div>`;
  $('#hbtn').innerHTML = `<span></span><button class="btn primary">Weiter →</button>`;
  const ev = recordAnswer(ok, deckById(c.deckId).subject, 'hear');
  S.xp += ev.xp; handleEvents(ev);
}
function hearNext() {
  S.i++;
  if (S.i < S.list.length) return renderHear();
  renderEnd(S.right >= 9 ? '🎧' : '💪', `${S.right} von ${S.list.length} richtig gehört`, ['Hören und Schreiben zusammen – so lernt man Vokabeln am besten.'], S.back);
  checkChallengeRewards();
}

/* ========== Verben konjugieren ========== */
function startVerbs(k) {
  if (k !== 'franz' && k !== 'latein') return go('#/');
  setHeader(k === 'franz' ? 'Verben: Französisch' : 'Verben: Latein', '#/fach/' + k, SUBJECTS[k].color);
  setFocus(true);
  const all = Object.keys(k === 'franz' ? FR_TENSES : LA_TENSES);
  const prev = S?.kind === 'verbs' && S.k === k ? S : null;
  S = { kind: 'verbs', k, tenses: prev ? prev.tenses : all, onlyMine: prev ? prev.onlyMine : false, n: 0, total: 10, right: 0, xp: 0, back: '#/fach/' + k };
  nextVerb();
}
function nextVerb() {
  const mine = myVerbs(S.k);
  S.task = S.k === 'franz' ? frTask(S.tenses, mine, S.onlyMine) : laTask(S.tenses, mine, S.onlyMine);
  S.answered = false;
  renderVerb();
}
function renderVerb() {
  const t = S.task, pen = penMode(), names = S.k === 'franz' ? FR_TENSES : LA_TENSES;
  view.innerHTML = `${progressBar(S.n / S.total)}
    <div class="chips-row" style="margin-bottom:8px">${Object.entries(names).map(([id, n]) => `<button class="tchip tense ${S.tenses.includes(id) ? 'on' : ''}" data-act="verbTense" data-v="${id}">${n}</button>`).join('')}</div>
    <div class="row" style="margin-bottom:10px;gap:8px"><div class="segmented" style="margin:0;flex:1"><button data-act="verbOnly" data-v="0" class="${!S.onlyMine ? 'on' : ''}">Alle Verben</button><button data-act="verbOnly" data-v="1" class="${S.onlyMine ? 'on' : ''}" ${myVerbs(S.k).length ? '' : 'disabled'}>Nur meine (${myVerbs(S.k).length})</button></div><a class="btn small" href="#/verben/${S.k}/eigene">✏️ Meine</a></div>
    <div class="card verb-q"><div class="muted small">Aufgabe ${S.n + 1} von ${S.total}</div>
      <div class="verb">${esc(t.verb)} <span class="muted">(${esc(t.meaning)})</span>${t.own ? ' <span class="tag new">meins</span>' : ''}</div>
      <div class="verb-meta"><span>${esc(t.tense)}</span><span>${esc(t.person)}</span></div></div>
    <form id="vf" style="margin-top:14px"><input class="input ${pen ? 'pen-in' : ''}" id="vi" placeholder="${S.k === 'franz' ? 'z. B. nous sommes allés' : 'Verbform'} …" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">
      <div id="vfb"></div><div class="answer-row" id="vbtn"><button type="button" class="btn" data-act="verbSkip">Weiß nicht</button><button class="btn primary">Prüfen</button></div></form>`;
  $('#vf').addEventListener('submit', e => { e.preventDefault(); S.answered ? verbNext() : verbCheck(false); });
  if (!pen) $('#vi').focus();
}
A.verbTense = el => {
  const v = el.dataset.v, has = S.tenses.includes(v);
  if (has && S.tenses.length === 1) return toast('Mindestens eine Zeit muss ausgewählt sein.');
  S.tenses = has ? S.tenses.filter(x => x !== v) : [...S.tenses, v];
  if (!S.answered) nextVerb(); else renderVerbChips();
};
const renderVerbChips = () => document.querySelectorAll('.tense').forEach(b => b.classList.toggle('on', S.tenses.includes(b.dataset.v)));
A.verbSkip = () => { if (!S.answered) verbCheck(true); };
function verbCheck(skip) {
  const t = S.task, input = skip ? '' : $('#vi').value;
  if (!skip && !input.trim()) return toast('Schreib zuerst die Verbform.');
  const rs = skip ? ['wrong'] : t.answers.map(a => judge(input, a, true));
  const r = rs.includes('ok') ? 'ok' : rs.includes('accent') ? 'accent' : rs.includes('typo') ? 'typo' : 'wrong', ok = r !== 'wrong';
  S.answered = true; if (ok) S.right++;
  $('#vi').readOnly = true; $('#vi').classList.add(ok ? 'right' : 'wrong');
  $('#vfb').innerHTML = `<div class="feedback ${ok ? 'ok' : 'bad'}">${ok ? (r === 'ok' ? '✓ Richtig!' : r === 'accent' ? '✓ Richtig – achte auf die Akzente:' : '✓ Richtig – kleiner Tippfehler:') : '✗ Richtig wäre:'} <b>${esc(t.show)}</b>
    <table class="paradigm">${t.table.map((r2, i) => `<tr class="${i === t.row ? 'hl' : ''}">${r2.p ? `<td>${esc(r2.p)}</td>` : ''}<td>${esc(r2.f)}</td></tr>`).join('')}</table>
    ${t.hint ? `<p class="small" style="margin:6px 0 0;font-weight:500">${esc(t.hint)}</p>` : ''}</div>`;
  $('#vbtn').innerHTML = `<span></span><button class="btn primary">Weiter →</button>`;
  const ev = recordAnswer(ok, S.k, 'conj');
  S.xp += ev.xp; handleEvents(ev);
}
function verbNext() {
  S.n++;
  if (S.n < S.total) return nextVerb();
  renderEnd(S.right >= 9 ? '🏆' : S.right >= 6 ? '💪' : '🌱', `${S.right} von ${S.total} Verben richtig`, ['Verben sitzen nur durch Wiederholen – morgen gleich nochmal!'], S.back);
  checkChallengeRewards();
}

/* ========== Zeitstrahl-Spiel ========== */
function startTimeline() {
  setHeader('Zeitstrahl', '#/fach/geschichte', SUBJECTS.geschichte.color);
  setFocus(true);
  S = { kind: 'timeline', round: 0, total: 5, right: 0, xp: 0, back: '#/fach/geschichte' };
  newTimelineRound();
}
function newTimelineRound() {
  S.events = pickEvents(5); S.order = []; S.checked = false;
  renderTimeline();
}
function renderTimeline() {
  const posOf = i => S.order.indexOf(i);
  const sorted = [...S.events].sort((a, b) => a.y - b.y);
  view.innerHTML = `${progressBar(S.round / S.total)}<div class="session-meta">Runde ${S.round + 1} von ${S.total}</div>
    <div class="card"><b>Tippe die Ereignisse in der richtigen Reihenfolge an – vom ältesten zum jüngsten.</b><p class="muted small" style="margin:4px 0 0">Nochmal tippen nimmt die letzte Auswahl zurück.</p></div>
    <div class="tl-list">${S.events.map((e, i) => {
      const p = posOf(i), res = S.checked ? (sorted[p] === e ? 'right' : 'wrong') : '';
      return `<button class="btn tl-item ${p >= 0 ? 'picked' : ''} ${res}" data-act="tlPick" data-i="${i}"><span class="tl-num">${p >= 0 ? p + 1 : ''}</span><span class="tl-text">${esc(e.t)}</span>${S.checked ? `<span class="tl-year">${yearText(e.y)}</span>` : ''}</button>`;
    }).join('')}</div>
    <div id="tlfb"></div>
    <button class="btn primary" style="width:100%;margin-top:12px" data-act="${S.checked ? 'tlNext' : 'tlCheck'}" ${!S.checked && S.order.length < S.events.length ? 'disabled' : ''}>${S.checked ? (S.round + 1 < S.total ? 'Nächste Runde →' : 'Ergebnis') : 'Prüfen'}</button>`;
  if (S.checked) $('#tlfb').innerHTML = `<div class="feedback ${S.lastOk ? 'ok' : 'bad'}">${S.lastOk ? '✓ Perfekt – alles in der richtigen Reihenfolge!' : '✗ Nicht ganz. Richtig ist:'}${S.lastOk ? '' : `<ol class="steps">${sorted.map(e => `<li><b>${yearText(e.y)}</b> – ${esc(e.t)}</li>`).join('')}</ol>`}</div>`;
}
A.tlPick = el => {
  if (S.checked) return;
  const i = +el.dataset.i, p = S.order.indexOf(i);
  if (p === -1) S.order.push(i); else if (p === S.order.length - 1) S.order.pop();
  renderTimeline();
};
A.tlCheck = () => {
  const sorted = [...S.events].sort((a, b) => a.y - b.y);
  S.lastOk = S.order.every((idx, p) => S.events[idx] === sorted[p]);
  S.checked = true; if (S.lastOk) S.right++;
  const ev = recordAnswer(S.lastOk, 'geschichte', 'time');
  S.xp += ev.xp; handleEvents(ev);
  renderTimeline();
};
A.tlNext = () => {
  S.round++;
  if (S.round < S.total) return newTimelineRound();
  renderEnd(S.right === S.total ? '🏆' : S.right >= 3 ? '💪' : '🌱', `${S.right} von ${S.total} Runden richtig`, ['Jahreszahlen merkt man sich am besten im Zusammenhang.'], S.back);
  checkChallengeRewards();
};

/* ========== Wochen-Challenges ========== */
function checkChallengeRewards() {
  const fresh = claimChallenges();
  if (!fresh.length) return;
  save();
  for (const c of fresh) celebrate('🏅', 'Wochen-Challenge geschafft!', `${c.text} · +${CHALLENGE_XP} XP`);
}
function challengesHTML(compact) {
  const list = challengeStatus();
  const doneN = list.filter(c => c.done).length;
  return `<div class="card challenges ${compact ? 'compact' : ''}">
    <div class="row-between" style="margin:0 0 8px"><b>🏅 Wochen-Challenges</b><span class="muted small">${doneN}/3 geschafft · je +${CHALLENGE_XP} XP</span></div>
    ${list.map(c => `<div class="ch ${c.done ? 'done' : ''}"><span class="ch-ico">${c.done ? '✅' : c.icon}</span><div class="ch-body"><div class="ch-text">${esc(c.text)}</div>
      <div class="bar"><i style="width:${Math.round(c.value / c.goal * 100)}%"></i></div></div><span class="ch-num">${c.value}${c.unit || ''}/${c.goal}${c.unit || ''}</span></div>`).join('')}
    ${compact ? '' : '<p class="muted small" style="margin:8px 0 0">Jeden Montag gibt es drei neue Challenges.</p>'}</div>`;
}

/* ========== Lern-Haustier (eigenes Menü) ========== */
function petCardHTML() {
  const p = data.settings.pet;
  if (!p) return `<a class="pet-card" href="#/haustier"><span class="pet-emoji">🥚</span><div><b>Hol dir ein Lern-Haustier!</b><div class="muted small">Es wächst mit jedem Level.</div></div><b class="go">→</b></a>`;
  const lv = levelInfo(totalXP()).level, st = petState(lv, p.species), [mood] = petMoodNow();
  return `<a class="pet-card" href="#/haustier"><span class="pet-emoji">${st.emoji}${p.acc ? `<i class="acc">${p.acc}</i>` : ''}</span>
    <div><b>${esc(p.name || st.stage)}</b><div class="muted small">${mood} Freude ${petJoy()} % · 🪙 ${coins()}</div></div><b class="go">→</b></a>`;
}
function petMoodNow() {
  const t = todayStr(), joy = petJoy();
  const lastDay = Object.keys(data.stats.days).filter(d => data.stats.days[d] > 0 && d < t).sort().pop();
  if (joy >= 70) return ['🥰', 'überglücklich'];
  const away = daysAway(), nToday = data.stats.days[t] || 0;
  if (!nToday && away >= 4) return ['😭', `vermisst dich sehr – ${away} Tage ohne Lernen`];
  if (!nToday && away >= 2) return ['😢', `ist traurig – ${away} Tage ohne Lernen`];
  if (joy >= 35 && !(data.stats.days[t] >= goalToday())) return ['😊', 'satt und zufrieden'];
  return petMood(data.stats.days[t] || 0, goalToday(), lastDay, t, addDays(t, -1));
}
const setPet = patch => { data.settings.pet = { species: 'drache', name: '', acc: '', bg: 'wiese', ...(data.settings.pet || {}), ...patch }; save(); };
const PET_TABS = [['', '🏠 Übersicht'], ['fuettern', '🍎 Füttern'], ['spiel', '🎮 Spiel'], ['shop', '🛍️ Shop'], ['aussehen', '🎨 Aussehen']];

function petScene(big = true) {
  const p = data.settings.pet || { species: 'drache', bg: 'wiese' };
  const lv = levelInfo(totalXP()).level, st = petState(lv, p.species);
  const bg = [...BACKGROUNDS, ...ADVENT_BG].find(b => b.id === (p.bg || 'wiese')) || BACKGROUNDS[0];
  const sad = ['😢', '😭'].includes(petMoodNow()[0]);
  return `<div class="pet-scene" style="background:${bg.css}"><button class="pet-tap" data-act="petTap" aria-label="Streicheln"><span class="pet-emoji xl ${sad ? 'sad' : 'bounce'}">${st.emoji}${p.acc ? `<i class="acc">${p.acc}</i>` : ''}</span></button><div id="hearts"></div></div>`;
}
function renderPet(tab = '') {
  setHeader('Haustier');
  if (!data.settings.pet) setPet({});
  const p = data.settings.pet, lvl = levelInfo(totalXP()), st = petState(lvl.level, p.species), [mood, moodText] = petMoodNow(), joy = petJoy();
  const nav = `<div class="segmented subnav">${PET_TABS.map(([k, l]) => `<a href="#/haustier${k ? '/' + k : ''}" class="${k === tab ? 'on' : ''}">${l}</a>`).join('')}</div>`;
  const head = `${petScene()}
    <div class="pet-head"><div><h2 style="margin:0">${esc(p.name || st.stage)}</h2><div class="muted small">${st.stage} · Level ${lvl.level} · ${mood} ${moodText}</div></div><span class="coins">🪙 ${coins()}</span></div>
    <div class="joy"><span>Freude</span><div class="bar"><i style="width:${joy}%"></i></div><b>${joy} %</b></div>`;
  let body = '';
  if (!tab) {
    const stages = SPECIES[p.species].stages;
    body = `<h3 class="section-title">Entwicklung</h3><div class="card evo">${stages.map(([l, e, n]) => `<div class="evo-step ${lvl.level >= l ? 'on' : ''}"><span>${lvl.level >= l ? e : '❔'}</span><small>${lvl.level >= l ? n : 'Level ' + l}</small></div>`).join('<i class="evo-arrow">→</i>')}</div>
      ${st.nextLevel ? (() => { const from = 50 * lvl.level * (lvl.level - 1), to = 50 * st.nextLevel * (st.nextLevel - 1); return `<div class="joy"><span>Wachstum</span><div class="bar"><i style="width:${Math.round(Math.min(1, (totalXP() - from) / Math.max(1, to - from)) * 100)}%;background:#16a34a"></i></div><b>${st.nextName}</b></div>`; })() : ''}
      <p class="small">📅 Ihr habt schon an <b>${plural(learnDays(), 'Tag', 'Tagen')}</b> zusammen gelernt.${daysAway() >= 2 && !(data.stats.days[todayStr()] > 0) ? ' Dein Haustier ist traurig, weil du ein paar Tage nicht da warst – lern etwas, dann freut es sich wieder!' : ''}</p>
      ${st.nextLevel ? `<p class="muted small">Nächste Stufe ab Level ${st.nextLevel} – noch ${Math.max(0, 50 * st.nextLevel * (st.nextLevel - 1) - totalXP())} XP. Lernen bringt XP!</p>` : '<p class="muted small">Höchste Stufe erreicht! 🌟</p>'}
      <h3 class="section-title">So verdienst du Lernmünzen 🪙</h3>
      <div class="list"><div><span>Jede richtige Antwort</span><b>+1</b></div><div><span>Tagesziel geschafft</span><b>+10</b></div><div><span>Wochen-Challenge geschafft</span><b>+20</b></div><div><span>Abzeichen bekommen</span><b>+30</b></div></div>
      <p class="muted small">Mit Münzen kannst du dein Haustier füttern (mehr Freude) und im Shop Zubehör und Hintergründe kaufen. Freude sinkt langsam, wenn du länger nicht lernst – dein Haustier wird aber nie krank.</p>`;
  } else if (tab === 'fuettern') {
    body = `<h3 class="section-title">Füttern</h3><div class="shop-grid">${FOOD.map(f => `<button class="shop-item" data-act="petFeed" data-id="${f.id}" ${coins() < f.price ? 'disabled' : ''}><span class="big">${f.e}</span><b>${f.n}</b><small>+${f.joy} Freude</small><span class="price">🪙 ${f.price}</span></button>`).join('')}</div>
      <p class="muted small">Futter wirkt etwa 3 Tage lang. Zu wenig Münzen? Ein paar richtige Antworten und du hast wieder welche.</p>`;
  } else if (tab === 'spiel') {
    body = renderGame();
  } else if (tab === 'shop') {
    body = `<h3 class="section-title">Zubehör</h3><div class="shop-grid">${SHOP_ACC.map(a => owns(a.id) ? `<button class="shop-item owned" data-act="petWear" data-v="${a.e}"><span class="big">${a.e}</span><b>${a.n}</b><span class="price">${p.acc === a.e ? '✓ angezogen' : 'gekauft – anziehen'}</span></button>`
        : `<button class="shop-item" data-act="petBuy" data-id="${a.id}" ${coins() < a.price ? 'disabled' : ''}><span class="big">${a.e}</span><b>${a.n}</b><span class="price">🪙 ${a.price}</span></button>`).join('')}</div>
      <h3 class="section-title">Streak-Schutz</h3>
      <div class="card freeze-card"><span class="big">❄️</span><div style="flex:1"><b>Streak-Schutz</b> · du hast ${freezesLeft()}/2
        <div class="muted small">Rettet deinen Streak, wenn du einen Tag auslässt – höchstens einmal pro Woche, wird automatisch eingesetzt.</div></div>
        <button class="btn small primary" data-act="buyFreeze" ${coins() < FREEZE_PRICE || freezesLeft() >= 2 ? 'disabled' : ''}>🪙 ${FREEZE_PRICE}</button></div>
      <h3 class="section-title">Hintergründe</h3><div class="shop-grid">${[...BACKGROUNDS, ...ADVENT_BG.filter(b => owns(b.id))].map(b => (b.price === 0 || owns(b.id)) ? `<button class="shop-item owned" data-act="petBg" data-v="${b.id}"><span class="bg-prev" style="background:${b.css}"></span><b>${b.n}</b><span class="price">${(p.bg || 'wiese') === b.id ? '✓ aktiv' : 'verwenden'}</span></button>`
        : `<button class="shop-item" data-act="petBuy" data-id="${b.id}" ${coins() < b.price ? 'disabled' : ''}><span class="bg-prev" style="background:${b.css}"></span><b>${b.n}</b><span class="price">🪙 ${b.price}</span></button>`).join('')}</div>`;
  } else {
    body = `<h3 class="section-title">Name</h3><input class="input" id="petName" value="${esc(p.name || '')}" placeholder="Gib deinem Haustier einen Namen" maxlength="20">
      <h3 class="section-title">Art</h3><div class="pet-pick">${Object.entries(SPECIES).map(([k, sp]) => `<button class="btn ${p.species === k ? 'primary' : ''}" data-act="petSpecies" data-v="${k}">${petState(lvl.level, k).emoji} ${sp.name}</button>`).join('')}</div>
      <h3 class="section-title">Zubehör tragen</h3><div class="pet-pick">
        <button class="btn ${!p.acc ? 'primary' : ''}" data-act="petWear" data-v="">ohne</button>
        ${ACCESSORIES.map(([l, e, n]) => lvl.level >= l ? `<button class="btn ${p.acc === e ? 'primary' : ''}" data-act="petWear" data-v="${e}">${e} ${n}</button>` : `<button class="btn" disabled>🔒 ${n} (Level ${l})</button>`).join('')}
        ${[...SHOP_ACC, ...RARE, ...ADVENT_ITEMS].filter(a => owns(a.id)).map(a => `<button class="btn ${p.acc === a.e ? 'primary' : ''}" data-act="petWear" data-v="${a.e}">${a.e} ${a.n}</button>`).join('')}</div>
      <p class="muted small">Weiteres Zubehör gibt es im Shop oder ab einem höheren Level.</p>`;
  }
  view.innerHTML = nav + head + body;
  $('#petName')?.addEventListener('change', e => { setPet({ name: e.target.value.trim() }); toast('Name gespeichert', 1200); renderPet(tab); });
}
const petTab = () => location.hash.split('/')[2] || '';
A.petSpecies = el => { setPet({ species: el.dataset.v }); renderPet(petTab()); };
A.petWear = el => { setPet({ acc: el.dataset.v }); renderPet(petTab()); };
A.petBg = el => { setPet({ bg: el.dataset.v }); renderPet(petTab()); };
A.petBuy = el => {
  const it = [...SHOP_ACC, ...BACKGROUNDS].find(x => x.id === el.dataset.id);
  if (!it || owns(it.id)) return;
  if (coins() < it.price) return toast('Dafür fehlen dir noch Münzen – lern ein bisschen!');
  data.petBuys = data.petBuys || [];
  data.petBuys.push({ id: uid(), item: it.id, price: it.price, upd: Date.now() });
  if (it.e) setPet({ acc: it.e }); else setPet({ bg: it.id });
  save(); petHearts('🎉'); toast(`${it.e || '🖼️'} ${it.n} gekauft!`); renderPet('shop');
};
A.petFeed = el => {
  const f = FOOD.find(x => x.id === el.dataset.id);
  if (!f || coins() < f.price) return toast('Dafür fehlen dir noch Münzen.');
  data.petFeeds = data.petFeeds || [];
  data.petFeeds.push({ id: uid(), food: f.id, price: f.price, joy: f.joy, at: Date.now(), upd: Date.now() });
  save(); renderPet('fuettern'); petHearts(f.e);
};
A.petTap = () => petHearts('💖');
function petHearts(e) {
  const box = $('#hearts');
  if (!box) return;
  for (let i = 0; i < 6; i++) {
    const h = document.createElement('span'); h.className = 'heart'; h.textContent = e;
    h.style.left = 30 + Math.random() * 40 + '%'; h.style.animationDelay = i * 0.12 + 's';
    box.appendChild(h); setTimeout(() => h.remove(), 1800);
  }
}

/* ========== Unterseiten-Navigation im Plan-Bereich ========== */
const planNav = active => `<div class="segmented subnav">${[['plan', '📅 Lernplan'], ['aufgaben', '📝 Aufgaben'], ['noten', '🎓 Noten'], ['stundenplan', '🗓️ Stunden']]
  .map(([k, l]) => `<a href="#/${k}" class="${k === active ? 'on' : ''}">${l}</a>`).join('')}</div>`;

/* ========== Hausübungen & Termine ========== */
const TODO_KINDS = { hue: '📝 Hausübung', termin: '📌 Termin' };
function renderTodos() {
  setHeader('Aufgaben & Termine');
  const t = todayStr(), open = data.todos.filter(x => !x.done).sort((a, b) => (a.due || '9').localeCompare(b.due || '9'));
  const done = data.todos.filter(x => x.done).sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0)).slice(0, 10);
  const groups = [['⚠️ Überfällig', x => x.due && x.due < t], ['Heute', x => x.due === t], ['Morgen', x => x.due === addDays(t, 1)], ['Später', x => !x.due || x.due > addDays(t, 1)]];
  view.innerHTML = `${planNav('aufgaben')}
    <div class="row-between" style="margin-top:12px"><h3>Offen (${open.length})</h3><button class="btn small primary" data-act="todoAdd">＋ Neu</button></div>
    ${open.length ? groups.map(([title, f]) => { const xs = open.filter(f); return xs.length ? `<p class="todo-group">${title}</p><div class="list">${xs.map(todoRow).join('')}</div>` : ''; }).join('')
      : '<div class="empty"><div class="big">✅</div><p>Nichts offen – genieß die Freizeit!</p></div>'}
    ${done.length ? `<p class="todo-group">Erledigt</p><div class="list">${done.map(todoRow).join('')}</div>` : ''}`;
}
function todoRow(x) {
  const s = SUBJECTS[x.subject], t = todayStr();
  const when = !x.due ? '' : x.due === t ? 'heute' : x.due === addDays(t, 1) ? 'morgen' : fmtDay(x.due);
  return `<div class="li todo ${x.done ? 'is-done' : ''} ${!x.done && x.due && x.due < t ? 'late' : ''}">
    <button class="todo-check" data-act="todoToggle" data-id="${x.id}" aria-label="Erledigt">${x.done ? '✓' : ''}</button>
    <span class="todo-main" data-act="todoEdit" data-id="${x.id}"><b>${esc(x.title)}</b><span class="muted small">${TODO_KINDS[x.kind] || ''}${s ? ` · ${s.icon} ${esc(s.name)}` : ''}${when ? ` · ${when}` : ''}</span></span></div>`;
}
A.todoToggle = el => { const x = data.todos.find(o => o.id === el.dataset.id); if (!x) return; x.done = !x.done; x.doneAt = x.done ? Date.now() : null; x.upd = Date.now(); save(); renderTodos(); };
A.todoAdd = () => todoEditor();
A.todoEdit = el => todoEditor(data.todos.find(o => o.id === el.dataset.id));
function todoEditor(x) {
  const keys = activeKeys();
  modal(`<h2>${x ? 'Bearbeiten' : 'Neue Aufgabe'}</h2><form id="f">
    <div class="segmented" style="margin:0 0 12px">${Object.entries(TODO_KINDS).map(([k, l]) => `<label class="seg"><input type="radio" name="kind" value="${k}" ${(x?.kind || 'hue') === k ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div>
    <div class="field"><label>Was?</label><input class="input" name="title" required maxlength="80" value="${esc(x?.title || '')}" placeholder="z. B. Buch S. 42, Nr. 3–5"></div>
    <div class="row" style="gap:10px;align-items:flex-start">
      <div class="field" style="flex:1"><label>Fach</label><select class="input" name="subject"><option value="">–</option>${keys.map(k => `<option value="${k}" ${x?.subject === k ? 'selected' : ''}>${SUBJECTS[k].icon} ${esc(SUBJECTS[k].name)}</option>`).join('')}</select></div>
      <div class="field" style="flex:1"><label>Bis wann?</label><input class="input" type="date" name="due" value="${x?.due || addDays(todayStr(), 1)}"></div></div>
    <div class="row">${x ? '<button type="button" class="btn danger" data-act="todoDelete">Löschen</button><span style="flex:1"></span>' : ''}<button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Speichern</button></div></form>`,
  (m, close) => {
    m.dataset.id = x?.id || '';
    $('#f', m).addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(e.target), v = { kind: fd.get('kind'), title: fd.get('title').trim(), subject: fd.get('subject'), due: fd.get('due'), upd: Date.now() };
      if (!v.title) return;
      if (x) Object.assign(x, v); else data.todos.push({ id: uid(), done: false, ...v });
      save(); close(); renderTodos();
    });
  });
}
A.todoDelete = el => {
  const m = el.closest('.modal'), id = m.dataset.id;
  if (!confirm('Diesen Eintrag löschen?')) return;
  markDeleted(id); data.todos = data.todos.filter(o => o.id !== id); save();
  m.parentElement.remove(); renderTodos();
};

/* ========== Noten ========== */
const GRADE_KINDS = { sa: ['Schularbeit', 2], test: ['Test', 1], muendlich: ['Mündliche Prüfung', 1], mitarbeit: ['Mitarbeit', 1], hue: ['Hausübung', 0.5], sonst: ['Sonstiges', 1] };
const NOTE_NAMEN = { 1: 'Sehr gut', 2: 'Gut', 3: 'Befriedigend', 4: 'Genügend', 5: 'Nicht genügend' };
const avgOf = gs => { const w = gs.reduce((n, g) => n + (g.weight || 1), 0); return w ? gs.reduce((n, g) => n + g.grade * (g.weight || 1), 0) / w : null; };
const fmtAvg = a => a.toFixed(2).replace('.', ',');
function renderGrades() {
  setHeader('Noten');
  const bySub = {};
  for (const g of data.grades) (bySub[g.subject] ||= []).push(g);
  const subs = Object.keys(bySub).filter(k => SUBJECTS[k]).sort((a, b) => SUBJECTS[a].name.localeCompare(SUBJECTS[b].name));
  const avgs = subs.map(k => avgOf(bySub[k]));
  const total = avgs.length ? avgs.reduce((a, b) => a + b, 0) / avgs.length : null;
  view.innerHTML = `${planNav('noten')}
    ${total !== null ? `<div class="card center" style="margin-top:12px"><div class="muted small">Gesamtschnitt aller Fächer</div><div class="avg-big">${fmtAvg(total)}</div></div>` : ''}
    ${forecastHTMLGrades(subs, bySub)}
    <div class="row-between"><h3>Fächer</h3><button class="btn small primary" data-act="gradeAdd">＋ Note</button></div>
    ${subs.length ? subs.map((k, i) => { const s = SUBJECTS[k], a = avgs[i], gs = bySub[k].sort((x, y) => (y.date || '').localeCompare(x.date || ''));
      return `<div class="card grade-card" style="--c:${s.color}"><div class="row-between" style="margin:0"><b>${s.icon} ${esc(s.name)}</b><span class="avg">Ø ${fmtAvg(a)} <span class="muted small">≈ ${NOTE_NAMEN[Math.min(5, Math.max(1, Math.round(a)))]}</span></span></div>
        <div class="chips-row" style="margin-top:8px">${gs.map(g => `<button class="grade-chip n${g.grade}" data-act="gradeEdit" data-id="${g.id}" title="${esc(GRADE_KINDS[g.kind]?.[0] || '')}">${g.grade}<small>${esc((GRADE_KINDS[g.kind]?.[0] || '').slice(0, 10))}</small></button>`).join('')}</div></div>`; }).join('')
      : '<div class="empty"><div class="big">🎓</div><p>Noch keine Noten eingetragen.</p></div>'}
    <p class="muted small">Gewichtung: Schularbeit ×2, Hausübung ×0,5, alles andere ×1 – beim Eintragen änderbar. Der Schnitt ist nur ein Richtwert: Die Zeugnisnote legt die Lehrkraft fest, und dabei zählt mehr als der Durchschnitt.</p>`;
}
A.gradeAdd = el => gradeEditor(null, el.dataset.subject ? { subject: el.dataset.subject, kind: el.dataset.kind || 'sa', date: el.dataset.date } : null);
A.gradeEdit = el => gradeEditor(data.grades.find(g => g.id === el.dataset.id));
A.gradeFromExam = el => { const e = examById(el.dataset.id); if (e) gradeEditor(null, { subject: e.subject, kind: e.type === 'test' ? 'test' : 'sa', date: e.date, note: examTitle(e), examId: e.id }); };
function gradeEditor(g, preset) {
  const keys = [...new Set([...activeKeys(), ...(g ? [g.subject] : []), ...(preset ? [preset.subject] : [])])];
  const v = g || { subject: preset?.subject || keys[0], kind: preset?.kind || 'sa', grade: 2, date: preset?.date || todayStr(), note: preset?.note || '' };
  modal(`<h2>${g ? 'Note bearbeiten' : 'Note eintragen'}</h2><form id="f">
    <div class="field"><label>Fach</label><select class="input" name="subject">${keys.map(k => `<option value="${k}" ${v.subject === k ? 'selected' : ''}>${SUBJECTS[k].icon} ${esc(SUBJECTS[k].name)}</option>`).join('')}</select></div>
    <div class="field"><label>Note</label><div class="pick">${[1, 2, 3, 4, 5].map(n => `<label><input type="radio" name="grade" value="${n}" ${v.grade === n ? 'checked' : ''}><span class="grade-pick n${n}">${n}</span></label>`).join('')}</div></div>
    <div class="row" style="gap:10px;align-items:flex-start">
      <div class="field" style="flex:1"><label>Art</label><select class="input" name="kind">${Object.entries(GRADE_KINDS).map(([k, [l]]) => `<option value="${k}" ${v.kind === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="field" style="flex:1"><label>Datum</label><input class="input" type="date" name="date" value="${v.date}"></div></div>
    <div class="field"><label>Gewichtung</label><select class="input" name="weight">${[0.5, 1, 2, 3].map(w => `<option value="${w}" ${(v.weight ?? GRADE_KINDS[v.kind][1]) === w ? 'selected' : ''}>×${String(w).replace('.', ',')}</option>`).join('')}</select></div>
    <div class="field"><label>Notiz (optional)</label><input class="input" name="note" value="${esc(v.note || '')}" maxlength="60"></div>
    <div class="row">${g ? '<button type="button" class="btn danger" data-act="gradeDelete">Löschen</button><span style="flex:1"></span>' : ''}<button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Speichern</button></div></form>`,
  (m, close) => {
    m.dataset.id = g?.id || '';
    const f = $('#f', m);
    f.kind.addEventListener('change', () => { f.weight.value = String(GRADE_KINDS[f.kind.value][1]); });
    f.addEventListener('submit', e => {
      e.preventDefault();
      const fd = new FormData(f), x = { subject: fd.get('subject'), grade: +fd.get('grade'), kind: fd.get('kind'), date: fd.get('date'), weight: +fd.get('weight'), note: fd.get('note').trim(), examId: g?.examId || preset?.examId || null, upd: Date.now() };
      if (g) Object.assign(g, x); else data.grades.push({ id: uid(), ...x });
      save(); close(); toast('Note gespeichert', 1200);
      location.hash === '#/noten' ? renderGrades() : go('#/noten');
    });
  });
}
A.gradeDelete = el => {
  const m = el.closest('.modal'), id = m.dataset.id;
  if (!confirm('Diese Note löschen?')) return;
  markDeleted(id); data.grades = data.grades.filter(g => g.id !== id); save();
  m.parentElement.remove(); renderGrades();
};

/* ========== Stundenplan ========== */
const TT_DAYS = ['Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag'];
const timetable = () => data.timetable?.days || {};
function renderTimetable() {
  setHeader('Stundenplan');
  const tt = timetable(), keys = activeKeys();
  view.innerHTML = `${planNav('stundenplan')}
    <p class="muted small" style="margin-top:12px">Trag deine Fächer ein – dann schlägt dir die Startseite jeden Tag vor, was du für morgen wiederholen solltest.</p>
    ${TT_DAYS.map((name, i) => { const d = i + 1, list = tt[d] || [];
      return `<div class="card tt-day"><b>${name}</b><div class="chips-row" style="margin-top:8px">${list.map((k, j) => SUBJECTS[k] ? `<button class="tchip tt-chip" data-act="ttRemove" data-d="${d}" data-j="${j}" style="--c:${SUBJECTS[k].color}">${SUBJECTS[k].icon} ${esc(SUBJECTS[k].name)} <span class="muted">✕</span></button>` : '').join('')}
        <select class="tt-add" data-d="${d}"><option value="">＋ Fach</option>${keys.map(k => `<option value="${k}">${SUBJECTS[k].icon} ${esc(SUBJECTS[k].name)}</option>`).join('')}</select></div></div>`; }).join('')}`;
  document.querySelectorAll('.tt-add').forEach(sel => sel.addEventListener('change', () => {
    if (!sel.value) return;
    const d = sel.dataset.d, days = { ...timetable() };
    days[d] = [...(days[d] || []), sel.value];
    data.timetable = { days, upd: Date.now() }; save(); renderTimetable();
  }));
}
A.ttRemove = el => {
  const d = el.dataset.d, j = +el.dataset.j, days = { ...timetable() };
  days[d] = (days[d] || []).filter((_, i) => i !== j);
  data.timetable = { days, upd: Date.now() }; save(); renderTimetable();
};
// Nächster Schultag (morgen; am Freitag/Samstag → Montag)
function nextSchoolDay() {
  let d = addDays(todayStr(), 1);
  while ([0, 6].includes(new Date(d + 'T12:00').getDay())) d = addDays(d, 1);
  const wd = new Date(d + 'T12:00').getDay();
  return { date: d, wd, subjects: [...new Set(timetable()[wd] || [])].filter(k => SUBJECTS[k]) };
}
function homeTomorrowHTML() {
  if (!data.timetable) return '';
  const n = nextSchoolDay();
  if (!n.subjects.length) return '';
  const label = n.date === addDays(todayStr(), 1) ? 'Morgen' : TT_DAYS[n.wd - 1];
  return `<div class="card tomorrow"><b>🗓️ ${label}: ${n.subjects.map(k => esc(SUBJECTS[k].name)).join(' · ')}</b>
    <p class="muted small" style="margin:4px 0 8px">Kurz wiederholen, dann bist du vorbereitet:</p>
    <div class="chips-row">${n.subjects.map(k => { const due = cardsOfSubject(k).filter(isReview).length, has = cardsOfSubject(k).length;
      const href = uebOf(k).length && !has ? '#/fach/' + k : due ? `#/lernen/fach:${k}` : `#/lernen/fach:${k}/frei`;
      return `<a class="tchip go-chip" href="${href}" style="--c:${SUBJECTS[k].color}">${SUBJECTS[k].icon} ${esc(SUBJECTS[k].name)}${due ? ` · ${due}` : ''}</a>`; }).join('')}</div></div>`;
}

/* ========== Wochenbericht ========== */
function reportText() {
  const t = todayStr(), days = Array.from({ length: 7 }, (_, i) => addDays(t, i - 6)), s = sumDays(days);
  const name = data.settings.name || 'Lernbox';
  const subs = Object.entries(s.s).filter(([k, v]) => SUBJECTS[k] && v.a).sort((a, b) => b[1].a - a[1].a);
  const weak = subs.filter(([, v]) => v.a >= 10).sort((a, b) => a[1].c / a[1].a - b[1].c / b[1].a)[0];
  const strong = subs.filter(([, v]) => v.a >= 10).sort((a, b) => b[1].c / b[1].a - a[1].c / a[1].a)[0];
  const ch = challengeStatus(weekKey()).filter(c => c.done).length;
  const exams = upcomingExams().slice(0, 3).map(e => { const p = computePlan(e); return `• ${examTitle(e)} am ${fmtDay(e.date)} (${countdown(p.daysLeft)}) – ${p.cards.length ? pct(p.learned, p.cards.length) + ' % gut gelernt' : 'Mathe-Übungen'}`; });
  const tests = (data.tests || []).filter(x => x.date >= days[0]).map(x => `• Probe-Schularbeit ${x.title}: ${x.note} (${NOTE_NAMEN[x.note]}, ${x.pct} %)`);
  const openTodos = data.todos.filter(x => !x.done).length;
  const lines = [
    `📊 Wochenbericht – ${name} (${fmtDay(days[0])} bis ${fmtDay(t)})`, '',
    `⏱️ Lernzeit: ${s.t ? fmtTime(s.t) : 'unter 1 Min.'} an ${plural(s.active, 'Tag', 'Tagen')}`,
    `💬 ${s.a} Antworten${s.aKnown ? `, ${pct(s.c, s.aKnown)} % richtig` : ''}`,
    `🔥 Streak: ${plural(currentStreak(), 'Tag', 'Tage')} · Level ${levelInfo(totalXP()).level}`,
    `🏅 Wochen-Challenges: ${ch}/3 geschafft`,
  ];
  if (subs.length) lines.push('', 'Fächer:', ...subs.map(([k, v]) => `• ${SUBJECTS[k].name}: ${v.a} Antworten, ${pct(v.c, v.a)} % richtig`));
  if (strong && weak && strong[0] !== weak[0]) lines.push('', `💪 Stärkstes Fach: ${SUBJECTS[strong[0]].name} · 🎯 Mehr üben: ${SUBJECTS[weak[0]].name}`);
  if (tests.length) lines.push('', ...tests);
  if (exams.length) lines.push('', 'Kommende Schularbeiten:', ...exams);
  if (openTodos) lines.push('', `📝 Offene Hausübungen/Termine: ${openTodos}`);
  return lines.join('\n');
}
function renderReport() {
  setHeader('Wochenbericht', '#/erfolge');
  const text = reportText();
  view.innerHTML = `<div class="card report">${esc(text).replace(/\n/g, '<br>')}</div>
    <div class="stack" style="margin-top:14px"><button class="btn primary" data-act="reportShare">📤 Teilen (z. B. per WhatsApp)</button><button class="btn" data-act="reportCopy">📋 Text kopieren</button></div>
    <p class="muted small">Der Bericht wird nur geteilt, wenn du auf „Teilen“ tippst – die App schickt nichts von selbst.</p>`;
}
A.reportShare = async () => {
  const text = reportText();
  if (navigator.share) { try { await navigator.share({ title: 'Lernbox – Wochenbericht', text }); return; } catch (e) { if (e.name === 'AbortError') return; } }
  A.reportCopy();
};
A.reportCopy = async () => {
  try { await navigator.clipboard.writeText(reportText()); toast('📋 Kopiert – jetzt einfügen, wo du willst'); }
  catch { toast('Kopieren hat nicht geklappt – markiere den Text und kopiere ihn von Hand.'); }
};


/* ========== Kleine Bausteine für Startseite, Fächer und Statistik ========== */
function homeTodosHTML() {
  const t = todayStr(), soon = data.todos.filter(x => !x.done && x.due && x.due <= addDays(t, 1));
  if (!soon.length) return '';
  const late = soon.filter(x => x.due < t).length;
  return `<a class="plan-banner" href="#/aufgaben" style="--c:${late ? '#e5484d' : '#f59e0b'}"><div><b>📝 ${plural(soon.length, 'Aufgabe', 'Aufgaben')} bis morgen${late ? ` · ${late} überfällig` : ''}</b>
    <div class="muted small">${soon.slice(0, 3).map(x => esc(x.title)).join(' · ')}</div></div><b class="go">→</b></a>`;
}
function errorBtnHTML() {
  const n = data.cards.filter(isErrorCard).length;
  return n ? `<a class="pet-card err" href="#/fehler"><span class="pet-emoji">🔁</span><div><b>Fehler üben</b><div class="muted small">${plural(n, 'Karte', 'Karten')} warten</div></div><b class="go">→</b></a>`
    : `<a class="pet-card err" href="#/zeitstrahl"><span class="pet-emoji">⏳</span><div><b>Zeitstrahl</b><div class="muted small">Geschichte als Spiel</div></div><b class="go">→</b></a>`;
}
function subjectExtrasHTML(k) {
  const items = [];
  if (cardsOfSubject(k).length || uebOf(k).length) items.push(`<a class="action" href="#/probe/fach:${k}">📝 Probe-Schularbeit<small>mit Zeitlimit & Note</small></a>`);
  if (k === 'franz' || k === 'latein') items.push(`<a class="action" href="#/verben/${k}">🔤 Verben konjugieren<small>${k === 'franz' ? 'Présent, Passé composé …' : 'Präsens, Perfekt, Passiv …'}</small></a>`);
  items.unshift(`<a class="action primary" href="#/unterlagen/fach:${k}">📸 Aus Unterlagen lernen<small>Buch, Heft, Arbeitsblatt fotografieren</small></a>`);
  if (k === 'geschichte') items.push(`<a class="action" href="#/zeitstrahl">⏳ Zeitstrahl-Spiel<small>Ereignisse ordnen</small></a>`);
  if (DIAGRAMS.some(d => d.subject === k)) items.push(`<a class="action" href="#/beschriften">🖍️ Bilder beschriften<small>${DIAGRAMS.filter(d => d.subject === k).map(d => d.title.replace(/^(Die|Das|Der) /, '')).join(', ')}</small></a>`);
  if (cardsOfSubject(k).some(isErrorCard)) items.push(`<a class="action" href="#/lernen/fehler:${k}">🔁 Fehler üben<small>${plural(cardsOfSubject(k).filter(isErrorCard).length, 'Karte', 'Karten')}</small></a>`);
  return items.length ? `<h3 class="section-title">Mehr üben</h3><div class="actions-grid" style="margin-top:0">${items.join('')}</div>` : '';
}
function testsHTML() {
  const list = (data.tests || []).slice().sort((a, b) => (b.date + b.upd).localeCompare(a.date + a.upd)).slice(0, 8);
  if (!list.length) return '';
  return `<h3 class="section-title">Probe-Schularbeiten</h3><div class="list">${list.map(t => `<div class="li"><span><b>${SUBJECTS[t.subject]?.icon || ''} ${esc(t.title)}</b><span class="muted small" style="display:block">${fmtDay(t.date)} · ${t.right}/${t.total} richtig (${t.pct} %)</span></span><span class="grade-chip n${t.note}">${t.note}</span></div>`).join('')}</div>`;
}

/* ========== Eigene Verben ========== */
const myVerbs = k => (data.customVerbs || []).filter(v => v.lang === k);
const VERB_TENSES = k => (k === 'franz' ? FR_TENSES : LA_TENSES);
A.verbOnly = el => { S.onlyMine = el.dataset.v === '1'; nextVerb(); };
function renderMyVerbs(k) {
  if (k !== 'franz' && k !== 'latein') return go('#/');
  setHeader('Meine Verben', '#/verben/' + k, SUBJECTS[k].color);
  const list = myVerbs(k).sort((a, b) => a.inf.localeCompare(b.inf));
  const names = VERB_TENSES(k);
  view.innerHTML = `<p class="muted small" style="margin-top:4px">Füge Verben aus deinem Unterricht dazu. Die Formen werden automatisch vorgeschlagen – du kannst jede Form korrigieren.</p>
    <a class="btn primary" style="width:100%;margin:6px 0 14px" href="#/verben/${k}/neu">＋ Neues Verb</a>
    ${list.length ? `<div class="list">${list.map(v => { const done = Object.keys(names).filter(t => v.forms?.[t]?.every(x => x && x.trim()));
      return `<a class="li" href="#/verben/${k}/bearbeiten/${v.id}"><span><b>${esc(v.inf)}</b> <span class="muted">(${esc(v.de || '–')})</span><span class="muted small" style="display:block">${done.map(t => names[t]).join(' · ') || 'noch keine vollständigen Formen'}</span></span><span class="muted">›</span></a>`; }).join('')}</div>`
      : '<div class="empty"><div class="big">🔤</div><p>Noch keine eigenen Verben.</p></div>'}
    <a class="btn" style="width:100%;margin-top:14px" href="#/verben/${k}">🎯 Verben üben</a>`;
}
function verbEditor(k, id) {
  if (k !== 'franz' && k !== 'latein') return go('#/');
  const existing = id ? myVerbs(k).find(v => v.id === id) : null;
  if (id && !existing) return go(`#/verben/${k}/eigene`);
  setHeader(existing ? 'Verb bearbeiten' : 'Neues Verb', `#/verben/${k}/eigene`, SUBJECTS[k].color);
  setFocus(true);
  const v = existing ? JSON.parse(JSON.stringify(existing)) : { lang: k, inf: '', de: '', etre: false, first: '', perfect: '', passiv: true, forms: {} };
  const names = VERB_TENSES(k), pers = k === 'franz' ? ['je', 'tu', 'il/elle', 'nous', 'vous', 'ils/elles'] : ['ich', 'du', 'er/sie/es', 'wir', 'ihr', 'sie'];
  const draw = () => {
    view.innerHTML = `<form id="ve"><div class="card">
      <div class="field"><label>Infinitiv</label><input class="input" name="inf" value="${esc(v.inf)}" placeholder="${k === 'franz' ? 'z. B. manger' : 'z. B. videre'}" required autocomplete="off" autocapitalize="off" spellcheck="false"></div>
      <div class="field"><label>Bedeutung</label><input class="input" name="de" value="${esc(v.de)}" placeholder="${k === 'franz' ? 'essen' : 'sehen'}"></div>
      ${k === 'franz' ? `<label class="li check" style="padding:6px 0"><span>Passé composé mit <b>être</b> (z. B. aller, partir, descendre)</span><input type="checkbox" name="etre" ${v.etre ? 'checked' : ''}></label>`
        : `<div class="row" style="gap:10px;align-items:flex-start"><div class="field" style="flex:1"><label>1. Person Sg. Präsens</label><input class="input" name="first" value="${esc(v.first)}" placeholder="video" autocapitalize="off" spellcheck="false"></div>
           <div class="field" style="flex:1"><label>1. Person Sg. Perfekt</label><input class="input" name="perfect" value="${esc(v.perfect)}" placeholder="vidi" autocapitalize="off" spellcheck="false"></div></div>
           <label class="li check" style="padding:6px 0"><span>Hat ein Passiv</span><input type="checkbox" name="passiv" ${v.passiv !== false ? 'checked' : ''}></label>`}
      <button type="button" class="btn small primary" data-act="verbGen" style="margin-top:6px">✨ Formen vorschlagen</button>
      <p class="muted small" id="genInfo" style="margin:8px 0 0">${v.genInfo || ''}</p></div>
      ${Object.entries(names).map(([t, n]) => `<h3 class="section-title">${n}</h3><div class="card form-grid">${pers.map((p, i) => `<label><span>${p}</span><input class="input" data-t="${t}" data-i="${i}" value="${esc(v.forms?.[t]?.[i] || '')}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>`).join('')}</div>`).join('')}
      <p class="muted small">Zeiten, die nicht vollständig ausgefüllt sind, werden beim Üben einfach weggelassen.${k === 'franz' ? ' Formen ohne Pronomen eintragen (z. B. „mange“, „suis allé“).' : ''}</p>
      <div class="sticky-save"><button class="btn primary">Speichern</button></div>
      ${existing ? '<div class="footer-actions"><button type="button" class="btn small danger" data-act="verbDelete">Verb löschen</button></div>' : ''}</form>`;
    const f = $('#ve');
    f.addEventListener('submit', e => { e.preventDefault(); read(); saveVerb(); });
  };
  const read = () => {
    const f = $('#ve');
    v.inf = f.inf.value.trim(); v.de = f.de.value.trim();
    if (k === 'franz') v.etre = f.etre.checked; else { v.first = f.first.value.trim(); v.perfect = f.perfect.value.trim(); v.passiv = f.passiv.checked; }
    v.forms = {};
    f.querySelectorAll('input[data-t]').forEach(inp => { (v.forms[inp.dataset.t] ||= Array(6).fill(''))[+inp.dataset.i] = inp.value.trim(); });
  };
  const saveVerb = () => {
    if (!v.inf) return toast('Bitte den Infinitiv eingeben.');
    const ok = Object.keys(names).filter(t => v.forms[t]?.every(Boolean));
    if (!ok.length) return toast('Füll mindestens eine Zeit vollständig aus – oder tippe auf „Formen vorschlagen“.');
    const rec = { id: existing?.id || uid(), lang: k, inf: v.inf, de: v.de, etre: !!v.etre, first: v.first, perfect: v.perfect, passiv: v.passiv, forms: v.forms, upd: Date.now() };
    data.customVerbs = (data.customVerbs || []).filter(x => x.id !== rec.id).concat(rec);
    save(); toast(`✓ ${rec.inf} gespeichert`); go(`#/verben/${k}/eigene`);
  };
  A.verbGen = () => {
    read();
    if (!v.inf) return toast('Gib zuerst den Infinitiv ein.');
    if (k === 'franz') {
      const g = frGenerate(v.inf, { etre: v.etre });
      if (!g.known) { v.genInfo = '⚠️ Endung nicht erkannt (nur -er, -ir, -re) – bitte die Formen selbst eintragen.'; }
      else { v.forms = g.forms; v.genInfo = g.type === 'irr' ? '✓ Bekanntes unregelmäßiges Verb – Formen übernommen.' : `✓ Vorschlag nach dem Muster der -${g.type}-Verben${g.type === 'ir' ? ' (wie finir)' : g.type === 're' ? ' (wie vendre)' : ''}. Bei unregelmäßigen Verben bitte prüfen!`; }
    } else {
      const g = laGenerate(v.inf, v.first, v.perfect, undefined, v.passiv);
      if (!g.cls) v.genInfo = '⚠️ Konjugation nicht erkannt – Infinitiv muss auf -are, -ere oder -ire enden.';
      else { v.forms = g.forms; v.genInfo = g.cls === 'irr' ? '✓ Bekanntes unregelmäßiges Verb.' : `✓ ${LA_KLASSEN[g.cls]} erkannt.${v.perfect ? '' : ' Für das Perfekt fehlt die Perfektform (z. B. „vidi“).'} Bitte kurz prüfen!`; }
    }
    draw();
  };
  A.verbDelete = () => {
    if (!confirm(`„${v.inf}“ löschen?`)) return;
    markDeleted(existing.id); data.customVerbs = data.customVerbs.filter(x => x.id !== existing.id); save(); go(`#/verben/${k}/eigene`);
  };
  draw();
}

/* ========== Automatisches Tagesziel ========== */
// Wird einmal pro Tag festgelegt: fällige Wiederholungen + Lernplan + bisheriges Tempo
function ensureTodayGoal() {
  const t = todayStr();
  data.goals = data.goals || {};
  if (data.goals[t]) return;
  const parts = [];
  const due = data.cards.filter(isReview).length;
  if (due) parts.push(`${plural(due, 'Karte', 'Karten')} zum Wiederholen`);
  let plan = 0, soon = null;
  for (const e of upcomingExams()) {
    const p = computePlan(e);
    const n = p.newTodo * 2 + p.mathToday.length * 10 + (p.isEve ? Math.min(p.cards.length, 40) : 0);
    if (n) { plan += n; parts.push(`Lernplan ${examTitle(e)}`); }
    if (p.daysLeft > 0 && p.daysLeft <= 3) soon = soon || e;
  }
  const rv = (data.examReviews || []).find(r => r.weak?.length && reviewDates(r).includes(t));
  if (rv) { plan += 10; parts.push('Rückblick nach der Schularbeit'); }
  const recent = Array.from({ length: 14 }, (_, i) => data.stats.days[addDays(t, -i - 1)] || 0).filter(Boolean);
  const avg = recent.length ? recent.reduce((a, b) => a + b, 0) / recent.length : 0;
  let goal = Math.min(due, 60) + plan;
  if (avg) goal = Math.max(goal, Math.round(avg * 0.7));
  if (soon) { goal = Math.max(goal, 30); parts.push(`${examTitle(soon)} ${countdown(computePlan(soon).daysLeft)}`); }
  goal = Math.min(80, Math.max(10, Math.round(goal / 5) * 5));
  if (!parts.length) parts.push(avg ? 'dein Lerntempo der letzten Tage' : 'ein guter Start');
  data.goals[t] = goal;
  data.goalWhy = { date: t, text: parts.slice(0, 3).join(' · ') };
  save();
}
const goalToday = () => goalFor(todayStr());

/* ========== Haustier: Lernmünzen ========== */
function coinsEarned() {
  const goalDays = Object.entries(data.stats.days).filter(([d, n]) => n >= goalFor(d)).length;
  const challenges = Object.values(data.challengesDone || {}).reduce((n, l) => n + l.length, 0);
  const focusBonus = Object.values(data.history).reduce((n, h) => n + (h.fc || 0), 0) + (data.focusLog || []).length * 15;
  const chestCoins = (data.chests || []).reduce((n, c) => n + (c.coins || 0), 0);
  const extra = [...(data.advent || []), ...(data.games || [])].reduce((n, x) => n + (x.coins || 0), 0);
  return extra + (data.stats.totalCorrect || 0) + goalDays * 10 + challenges * 20 + Object.keys(data.badges).length * 30 + focusBonus + chestCoins + (data.journal || []).length * 5;
}
const coinsSpent = () => (data.petBuys || []).reduce((n, b) => n + b.price, 0) + (data.petFeeds || []).reduce((n, f) => n + f.price, 0);
const coins = () => Math.max(0, coinsEarned() - coinsSpent());
const owns = id => (data.petBuys || []).some(b => b.item === id) || (data.chests || []).some(c => c.item === id) || (data.advent || []).some(a => a.item === id);
function petJoy() {
  const now = Date.now(), t = todayStr();
  let j = (data.stats.days[t] || 0) >= goalToday() ? 30 : (data.stats.days[t] || 0) > 0 ? 15 : 0;
  for (const f of data.petFeeds || []) { const age = (now - f.at) / 864e5; if (age < 3) j += f.joy * (1 - age / 3); }
  return Math.min(100, Math.round(j));
}

/* ========== 1. Fokus-Timer (Pomodoro) ========== */
const focusActive = () => data.focus && Date.now() < data.focus.endAt;
function renderFocus() {
  setHeader('Fokus-Timer', '#/');
  const p = data.settings.pet, st = petState(levelInfo(totalXP()).level, p?.species || 'drache');
  const today = (data.focusLog || []).filter(f => f.date === todayStr()).length;
  if (focusActive()) {
    view.innerHTML = `<div class="card center focus-card"><div class="focus-ring" id="fring"><span id="ftime">–</span></div>
        <p style="margin:14px 0 4px"><b>Fokuszeit läuft!</b> Jede richtige Antwort bringt jetzt <b>doppelte Münzen</b> 🪙🪙</p>
        <p class="muted small" style="margin:0">${st.emoji}📚 ${esc(p?.name || 'Dein Haustier')} lernt mit dir. Handy weglegen, nur die Lernbox!</p></div>
      <div class="stack" style="margin-top:14px"><a class="btn primary" href="#/">📚 Jetzt lernen</a><a class="btn" href="#/plan">📅 Zum Lernplan</a><button class="btn danger" data-act="focusStop">Fokuszeit abbrechen</button></div>`;
    tickFocus();
  } else {
    view.innerHTML = `<div class="card center"><div class="big-emoji">🍅</div><h2 style="margin:6px 0">Konzentriert lernen</h2>
        <p class="muted" style="margin-top:0">Stell den Timer, lern ohne Ablenkung – danach 5 Minuten Pause. In der Fokuszeit gibt es <b>doppelte Münzen</b>, und jede geschaffte Runde bringt <b>+15 🪙</b>.</p></div>
      <h3 class="section-title">Wie lange?</h3>
      <div class="source-grid">${[[15, 'Kurz'], [25, 'Klassisch'], [45, 'Lang']].map(([m, l]) => `<button class="source" data-act="focusStart" data-v="${m}"><span>${m}</span>Minuten<small>${l}</small></button>`).join('')}</div>
      <p class="muted small center">Heute geschafft: ${plural(today, 'Fokusrunde', 'Fokusrunden')}</p>`;
  }
}
A.focusStart = el => { const m = +el.dataset.v; data.focus = { start: Date.now(), endAt: Date.now() + m * 60000, min: m }; save(); renderFocus(); };
A.focusStop = () => { if (confirm('Fokuszeit wirklich abbrechen? Dann gibt es keine Bonus-Münzen für diese Runde.')) { data.focus = null; save(); renderFocus(); } };
function tickFocus() {
  if (data.focus && Date.now() >= data.focus.endAt) {
    const f = data.focus; data.focus = null;
    data.focusLog = data.focusLog || [];
    data.focusLog.push({ id: 'fk-' + f.start, date: todayStr(), min: f.min, upd: Date.now() });
    save(); sound('goal');
    celebrate('🍅', 'Fokuszeit geschafft!', `${f.min} Minuten konzentriert · +15 🪙 · Jetzt 5 Minuten Pause!`);
    if (location.hash.startsWith('#/fokus')) renderFocus();
  }
  const pill = $('#focusPill');
  if (focusActive()) {
    const left = data.focus.endAt - Date.now(), m = Math.floor(left / 60000), s = Math.floor(left / 1000) % 60, txt = `${m}:${String(s).padStart(2, '0')}`;
    pill.hidden = false; pill.textContent = `🍅 ${txt}`;
    const t = $('#ftime'); if (t) t.textContent = txt;
    const r = $('#fring'); if (r) r.style.setProperty('--p', 1 - left / (data.focus.min * 60000));
  } else pill.hidden = true;
}

/* ========== 3. Abend-Wiederholung ========== */
function eveningHTML() {
  const t = todayStr();
  if (new Date().getHours() < 18 || data.eveningDone?.[t]) return '';
  const n = data.cards.filter(c => c.last === t).length;
  if (n < 3) return '';
  return `<a class="plan-banner" href="#/lernen/abend" style="--c:#6366f1"><div><b>🌙 Abend-Wiederholung: 5 Karten von heute</b><div class="muted small">Vor dem Schlafen nochmal wiederholen – so bleibt es besonders gut hängen.</div></div><b class="go">→</b></a>`;
}

/* ========== 4. Schularbeits-Prognose ========== */
function examForecast(e, p) {
  if (!p.cards.length || p.isExamDay) return '';
  const t = todayStr(), last14 = Array.from({ length: 14 }, (_, i) => addDays(t, -i));
  const pace = last14.reduce((n, d) => n + (data.stats.days[d] || 0), 0) / 14;
  const all = last14.reduce((n, d) => n + (data.history[d]?.a || 0), 0), subj = last14.reduce((n, d) => n + (data.history[d]?.s?.[e.subject]?.a || 0), 0);
  const share = all ? Math.max(0.25, subj / all) : 0.5;
  const open = p.unseen + p.inWork, needed = p.unseen * 2 + p.inWork * 1.5;
  if (!open) return `<p class="small forecast ok">📈 Prognose: alles gut gelernt – jetzt nur noch wiederholen!</p>`;
  const perDay0 = Math.ceil(needed / Math.max(1, p.days.length));
  if (last14.filter(d => data.stats.days[d] > 0).length < 3) return `<p class="small forecast mid">📈 Für eine Prognose fehlen noch Lerntage (ab 3 Tagen). Tipp: Mit ca. <b>${perDay0} Antworten pro Tag</b> in ${esc(SUBJECTS[e.subject].name)} bist du gut vorbereitet.</p>`;
  const expected = pace * share * p.days.length, f = needed ? Math.min(1, expected / needed) : 1;
  const proj = Math.round((p.learned + f * open) / p.cards.length * 100);
  const perDay = Math.ceil(needed / Math.max(1, p.days.length));
  return `<p class="small forecast ${proj >= 85 ? 'ok' : proj >= 60 ? 'mid' : 'low'}">📈 Prognose: ca. <b>${proj} %</b> gut gelernt bis zur ${esc(EXAM_TYPES[e.type] || 'Schularbeit')}, wenn du so weiterlernst.${proj < 95 ? ` Tipp: Mit ca. <b>${perDay} Antworten pro Tag</b> in ${esc(SUBJECTS[e.subject].name)} schaffst du fast 100 %.` : ''}</p>`;
}

/* ========== 5. Eselsbrücken ========== */
A.memoAdd = el => {
  const c = cardById(el.dataset.id);
  if (!c) return;
  modal(`<h2>✍️ Eselsbrücke</h2><p class="muted small" style="margin-top:-6px">${esc(c.front)} → <b>${esc(c.back)}</b></p>
    <form id="f"><textarea class="input" name="memo" style="min-height:90px" maxlength="200" placeholder="z. B. „Mitochondrien = Mini-Kraftwerke“ oder ein lustiger Reim">${esc(c.memo || '')}</textarea>
    <p class="muted small">Die Eselsbrücke erscheint, wenn du diese Karte das nächste Mal falsch hast.</p>
    <div class="row"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn primary">Speichern</button></div></form>`,
  (m, close) => $('#f', m).addEventListener('submit', e => { e.preventDefault(); c.memo = e.target.memo.value.trim(); c.upd = Date.now(); save(); close(); toast('💡 Eselsbrücke gespeichert'); }));
};
const memoHTML = c => (c.memo ? `<div class="memo">💡 <b>Deine Eselsbrücke:</b> ${esc(c.memo)}</div>` : '');

/* ========== 6. Streak-Schutz ========== */
const FREEZE_PRICE = 60;
A.buyFreeze = () => {
  if (freezesLeft() >= 2) return toast('Du hast schon 2 Streak-Schutze – mehr geht nicht.');
  if (coins() < FREEZE_PRICE) return toast('Dafür fehlen dir noch Münzen.');
  data.petBuys = data.petBuys || [];
  data.petBuys.push({ id: uid(), item: 'freeze', price: FREEZE_PRICE, upd: Date.now() });
  save(); sound('chest'); toast('❄️ Streak-Schutz gekauft!'); renderPet('shop');
};

/* ========== 7. Überraschungskiste ========== */
const RARE = [{ id: 'einhorn', e: '🦄', n: 'Einhorn-Horn' }, { id: 'diamant', e: '💎', n: 'Diamant' }, { id: 'regenbogen', e: '🌈', n: 'Regenbogen' }, { id: 'rakete', e: '🚀', n: 'Rakete' }];
const chestToday = () => (data.chests || []).find(c => c.date === todayStr());
function chestHTML() {
  const t = todayStr();
  if ((data.stats.days[t] || 0) < goalToday() || chestToday()) return '';
  return `<button class="chest-card" data-act="chestOpen"><span class="chest-emoji shake">🎁</span><div><b>Überraschungskiste!</b><div class="muted small">Tagesziel geschafft – tippe zum Öffnen</div></div></button>`;
}
A.chestOpen = () => {
  if (chestToday()) return;
  const r = Math.random(), t = todayStr(), missing = RARE.filter(x => !owns(x.id));
  let rec;
  if (r < 0.15 && missing.length) { const it = missing[Math.floor(Math.random() * missing.length)]; rec = { type: 'item', item: it.id, label: `${it.e} ${it.n} (selten!)` }; }
  else if (r < 0.4) rec = { type: 'xp', xp: 50, label: '⭐ +50 XP' };
  else { const c = 15 + 5 * Math.floor(Math.random() * 10); rec = { type: 'coins', coins: c, label: `🪙 +${c} Münzen` }; }
  data.chests = data.chests || [];
  data.chests.push({ id: 'chest-' + t, date: t, ...rec, upd: Date.now() });
  save(); sound('chest');
  celebrate('🎁', 'Kiste geöffnet!', rec.label + (rec.type === 'item' ? ' – im Haustier-Menü anziehen' : ''));
  route();
};

/* ========== 8. Rekorde ========== */
function recordsHTML() {
  const k0 = weekKey(), weeks = Array.from({ length: 8 }, (_, i) => addDays(k0, -7 * (7 - i)));
  const sumWeek = k => Array.from({ length: 7 }, (_, i) => data.stats.days[addDays(k, i)] || 0).reduce((a, b) => a + b, 0);
  const vals = weeks.map(sumWeek), cur = vals[7], prev = vals[6];
  const allWeeks = {}; for (const [d, n] of Object.entries(data.stats.days)) { const k = weekKey(d); allWeeks[k] = (allWeeks[k] || 0) + n; }
  const bestOld = Math.max(0, ...Object.entries(allWeeks).filter(([k]) => k !== k0).map(([, n]) => n));
  const bestDay = Object.entries(data.stats.days).sort((a, b) => b[1] - a[1])[0];
  const max = Math.max(1, ...vals);
  const medal = cur > 0 && cur > bestOld;
  const diff = prev ? Math.round((cur - prev) / prev * 100) : null;
  return `<h3 class="section-title">🏆 Deine Rekorde</h3><div class="card">
    ${medal ? '<div class="medal">🥇 <b>Neuer Wochenrekord!</b> So viel hast du noch in keiner Woche gelernt.</div>' : ''}
    <div class="weeks">${weeks.map((k, i) => `<div class="wk ${i === 7 ? 'cur' : ''}" data-tip="${esc(`Woche ab ${fmtDay(k)}: ${vals[i]} richtige Antworten`)}"><b>${vals[i] || ''}</b><i style="height:${Math.max(3, vals[i] / max * 70)}px"></i><span>${i === 7 ? 'jetzt' : new Date(k + 'T12:00').getDate() + '.' + (new Date(k + 'T12:00').getMonth() + 1) + '.'}</span></div>`).join('')}</div>
    <div class="list" style="box-shadow:none;margin-top:10px">
      <div><span>Diese Woche vs. letzte Woche</span><b>${diff === null ? '–' : (diff >= 0 ? '▲ ' : '▼ ') + Math.abs(diff) + ' %'}</b></div>
      <div><span>Beste Woche</span><b>${Math.max(bestOld, cur)} richtige</b></div>
      <div><span>Bester Tag</span><b>${bestDay ? `${bestDay[1]} (${fmtDay(bestDay[0])})` : '–'}</b></div>
      <div><span>Längster Streak</span><b>🔥 ${data.stats.bestStreak} Tage</b></div>
      <div><span>Fokusrunden gesamt</span><b>🍅 ${(data.focusLog || []).length}</b></div></div></div>`;
}

/* ========== 9. Lerntagebuch ========== */
const MOODS = ['😄', '🙂', '😐', '😕', '😫'];
const journalToday = () => (data.journal || []).find(j => j.date === todayStr());
function journalPromptHTML() {
  const t = todayStr(), n = data.stats.days[t] || 0;
  if (journalToday() || !(n >= goalToday() || (new Date().getHours() >= 17 && n > 0))) return '';
  return `<div class="card journal-prompt"><b>📜 Was hast du heute gelernt?</b><p class="muted small" style="margin:4px 0 8px">Ein Satz reicht – später ist das dein Rückblick. (+5 🪙)</p>
    <div class="pick" id="jmood">${MOODS.map((m, i) => `<label><input type="radio" name="jm" value="${m}" ${i === 1 ? 'checked' : ''}><span>${m}</span></label>`).join('')}</div>
    <textarea class="input" id="jtext" style="min-height:70px;margin-top:8px" maxlength="300" placeholder="z. B. Heute habe ich den Satz des Pythagoras verstanden!"></textarea>
    <button class="btn primary small" style="margin-top:8px" data-act="journalSave">Eintragen</button></div>`;
}
A.journalSave = () => {
  const text = $('#jtext')?.value.trim();
  if (!text) return toast('Schreib einen kurzen Satz.');
  const mood = document.querySelector('#jmood input:checked')?.value || '🙂', t = todayStr();
  data.journal = (data.journal || []).filter(j => j.date !== t);
  data.journal.push({ id: 'j-' + t, date: t, text, mood, upd: Date.now() });
  save(); toast('📜 Eingetragen · +5 🪙'); route();
};
function renderJournal() {
  setHeader('Lerntagebuch', '#/einstellungen');
  const list = (data.journal || []).slice().sort((a, b) => b.date.localeCompare(a.date));
  view.innerHTML = `${journalToday() ? '' : `<div class="card"><b>Heute</b><div class="pick" id="jmood" style="margin-top:8px">${MOODS.map((m, i) => `<label><input type="radio" name="jm" value="${m}" ${i === 1 ? 'checked' : ''}><span>${m}</span></label>`).join('')}</div>
      <textarea class="input" id="jtext" style="min-height:70px;margin-top:8px" maxlength="300" placeholder="Was hast du heute gelernt?"></textarea><button class="btn primary small" style="margin-top:8px" data-act="journalSave">Eintragen</button></div>`}
    ${list.length ? `<h3 class="section-title">Rückblick (${list.length})</h3><div class="stack">${list.map(j => `<div class="card journal"><div class="row-between" style="margin:0"><b>${fmtDay(j.date)}</b><span style="font-size:22px">${j.mood || ''}</span></div><p style="margin:6px 0 0">${esc(j.text)}</p></div>`).join('')}</div>`
      : '<div class="empty"><div class="big">📜</div><p>Noch keine Einträge. Nach dem Lernen einen Satz notieren – das ist später ein schöner Rückblick.</p></div>'}`;
}

/* ========== 10. Töne & Konfetti ========== */
const sound = kind => { if (data.settings.sound !== false) play(kind, levelInfo(totalXP()).level); };

/* ========== 11. Erinnerungen beim Öffnen ========== */
function nudgeHTML() {
  const t = todayStr(), h = new Date().getHours(), n = data.stats.days[t] || 0, goal = goalToday();
  const ex = upcomingExams().find(e => { const d = computePlan(e).daysLeft; return d > 0 && d <= 2; });
  if (ex) { const p = computePlan(ex); return nudge('📝', `${examTitle(ex)} ist ${countdown(p.daysLeft)}!`, p.isEve ? 'Heute ist Generalprobe – du schaffst das!' : 'Heute nochmal konzentriert lernen.', '#/plan'); }
  if (h >= 18 && n < goal && currentStreak() > 0) return nudge('🔥', `Dein Streak von ${plural(currentStreak(), 'Tag', 'Tagen')} wartet!`, `Noch ${goal - n} richtige Antworten bis zum Tagesziel.`, '#/lernen/alle');
  if (data.timetable) {
    const nx = nextSchoolDay(), k = nx.subjects.find(s => cardsOfSubject(s).some(isReview));
    if (k && nx.date === addDays(t, 1)) return nudge(SUBJECTS[k].icon, `Morgen ist ${SUBJECTS[k].name} – 10 Minuten reichen!`, `${plural(cardsOfSubject(k).filter(isReview).length, 'Karte wartet', 'Karten warten')} auf dich.`, `#/lernen/fach:${k}`);
  }
  const lastBy = {};
  for (const [d, hh] of Object.entries(data.history)) for (const [s, v] of Object.entries(hh.s || {})) if (v.a && (!lastBy[s] || d > lastBy[s])) lastBy[s] = d;
  const stale = activeKeys().filter(k => (cardsOfSubject(k).length || k === 'mathe') && lastBy[k] && lastBy[k] <= addDays(t, -4)).sort((a, b) => lastBy[a].localeCompare(lastBy[b]))[0];
  if (stale) { const days = Math.round((new Date(t + 'T12:00') - new Date(lastBy[stale] + 'T12:00')) / 864e5); return nudge(SUBJECTS[stale].icon, `Seit ${days} Tagen kein ${SUBJECTS[stale].name}`, 'Kurz üben, damit nichts verloren geht?', stale === 'mathe' ? '#/fach/mathe' : `#/lernen/fach:${stale}/frei`); }
  return '';
}
const nudge = (icon, title, text, href) => `<a class="nudge" href="${href}"><span class="nudge-ico">${icon}</span><div><b>${esc(title)}</b><div class="muted small">${esc(text)}</div></div><b class="go">→</b></a>`;

/* ========== Push-Erinnerungen ========== */
const PUSH_CFG = () => window.LERNBOX_PUSH || {};
const pushState = () => { try { return JSON.parse(localStorage.getItem('lernbox-push')) || {}; } catch { return {}; } };
const setPushState = s => localStorage.setItem('lernbox-push', JSON.stringify(s));
const PUSH_DEFAULT = { learn: true, time: '16:00', streak: true, exams: true, timetable: true, todos: true, quietFrom: '20:30', quietTo: '13:00' };
const pushPrefs = () => ({ ...PUSH_DEFAULT, ...(pushState().prefs || {}) });
const pushSupported = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const b64ToBytes = s => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function pushApi(path, body) {
  const r = await fetch(PUSH_CFG().url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Dienst nicht erreichbar');
  return j;
}

// Zeitpunkt „Tag + HH:MM“ (lokal) → Millisekunden; Ruhezeiten werden beachtet
const atTime = (day, hhmm) => { const [h, m] = hhmm.split(':').map(Number); const d = new Date(day + 'T00:00'); d.setHours(h, m, 0, 0); return d.getTime(); };
const minutesOf = hhmm => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
function inQuiet(ms, pr) {
  const d = new Date(ms), m = d.getHours() * 60 + d.getMinutes(), from = minutesOf(pr.quietFrom), to = minutesOf(pr.quietTo);
  return from > to ? (m >= from || m < to) : (m >= from && m < to);
}

// Erinnerungsplan für heute und die nächsten Tage – passend zum Lernplan
function buildReminders() {
  const pr = pushPrefs(), now = Date.now(), t = todayStr(), list = [];
  const add = (day, hhmm, title, body, url) => { const at = atTime(day, hhmm); if (at > now + 60000 && !inQuiet(at, pr)) list.push({ at, title, body, url }); };
  const n = data.stats.days[t] || 0, goal = goalToday(), streak = currentStreak();
  const p = data.settings.pet, petName = p?.name || 'Dein Haustier';
  // Tägliche Lern-Erinnerung (heute nur, wenn das Ziel noch fehlt)
  const advTitle = day => { const x = new Date(day + 'T12:00'); return x.getMonth() === 11 && x.getDate() <= 24 ? `🎄 Türchen ${x.getDate()} wartet!` : '📚 Zeit für die Lernbox!'; };
  if (pr.learn !== false) {
    if (n < goal) add(t, pr.time, advTitle(t), `Heute noch ${goal - n} richtige Antworten bis zum Tagesziel.${p ? ` ${petName} wartet schon.` : ''}`, '#/');
    for (let i = 1; i <= 3; i++) add(addDays(t, i), pr.time, advTitle(addDays(t, i)), i === 1 ? 'Ein paar Minuten reichen – dein Tagesziel wartet.' : `${petName} vermisst dich schon 🥺`, '#/');
  }
  // Rückblick nach der Schularbeit (Wiederholung der Fehler-Themen)
  if (pr.exams) for (const r of data.examReviews || []) if (r.weak?.length) for (const d of reviewDates(r)) if (d >= t && d <= addDays(t, 3) && !reviewDayDone(r, d)) { const e = examById(r.examId); add(d, '16:30', '🔁 Rückblick-Training', `Heute die Fehler-Themen ${e ? 'aus ' + examTitle(e) : ''} wiederholen – so bleibt es hängen.`, `#/rueckblick/${r.examId}`); }
  // Streak in Gefahr (abends, nur wenn heute noch nicht geschafft)
  if (pr.streak && streak > 0 && n < goal) add(t, '19:00', `🔥 Dein ${streak}-Tage-Streak!`, `Noch ${goal - n} richtige Antworten – dann ist er gerettet.`, '#/lernen/alle');
  // Schularbeiten
  if (pr.exams) for (const e of upcomingExams()) {
    const pl = computePlan(e);
    if (pl.daysLeft === 1) add(t, '16:30', `📝 Morgen: ${examTitle(e)}`, 'Heute ist Generalprobe – du schaffst das!', '#/plan');
    else if (pl.daysLeft >= 2 && pl.daysLeft <= 4) add(t, '16:30', `📅 ${examTitle(e)} ${countdown(pl.daysLeft)}`, pl.newTodo ? `Heute stehen ${plural(pl.newTodo, 'neue Karte', 'neue Karten')} im Lernplan.` : 'Heute wiederholen – dann sitzt alles.', '#/plan');
    if (pl.daysLeft >= 2) add(addDays(e.date, -1), '16:30', `📝 Morgen: ${examTitle(e)}`, 'Heute ist Generalprobe – du schaffst das!', '#/plan');
  }
  // Stundenplan: am Vorabend
  if (pr.timetable && data.timetable) {
    for (let i = 0; i <= 1; i++) {
      const day = addDays(t, i + 1), wd = new Date(day + 'T12:00').getDay();
      const subs = [...new Set(timetable()[wd] || [])].filter(k => SUBJECTS[k] && cardsOfSubject(k).length);
      if (subs.length && wd >= 1 && wd <= 5) add(addDays(day, -1), '17:30', `🗓️ Morgen: ${subs.map(k => SUBJECTS[k].name).join(', ')}`, '10 Minuten wiederholen – dann bist du vorbereitet.', `#/lernen/fach:${subs[0]}/frei`);
    }
  }
  // Hausübungen bis morgen
  if (pr.todos) {
    const dueTomorrow = data.todos.filter(x => !x.done && x.due === addDays(t, 1));
    if (dueTomorrow.length) add(t, '17:00', `📝 Bis morgen: ${dueTomorrow[0].title}`, dueTomorrow.length > 1 ? `und ${dueTomorrow.length - 1} weitere Aufgabe(n)` : 'Schon erledigt? Dann abhaken!', '#/aufgaben');
  }
  // höchstens 3 pro Tag, gleiche Uhrzeit nur einmal
  const byDay = {};
  return list.sort((a, b) => a.at - b.at).filter(r => {
    const d = new Date(r.at).toDateString();
    byDay[d] = byDay[d] || [];
    if (byDay[d].length >= 3 || byDay[d].some(x => Math.abs(x - r.at) < 30 * 60000)) return false;
    byDay[d].push(r.at); return true;
  });
}

let pushTimer = null;
function syncReminders(delay = 4000) {
  const st = pushState();
  if (!st.id || !PUSH_CFG().url || !navigator.onLine) return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    const s0 = pushState(), body = { reminders: buildReminders() };
    if (s0.reportTo) body.report = weeklyPushText(nextReportAt());
    const sig = JSON.stringify(body);
    if (sig === s0.lastSig && Date.now() - (s0.lastAt || 0) < 6 * 3600000) return; // nichts Neues → Dienst schonen
    pushApi('/plan', { id: s0.id, token: s0.token, ...body }).then(r => {
      const s = pushState(); s.lastSig = sig; s.lastAt = Date.now();
      if (r.geteilt === false) delete s.reportTo;
      setPushState(s);
    }).catch(e => console.warn('Erinnerungen:', e.message));
  }, delay);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') syncReminders(0); });

function renderReminders() {
  setHeader('Erinnerungen', '#/einstellungen');
  const st = pushState(), pr = pushPrefs(), cfg = PUSH_CFG();
  const ios = isIOS(), standalone = isStandalone();
  let status;
  if (!cfg.url) status = '<div class="feedback neutral">⚙️ Der Erinnerungsdienst ist noch nicht eingerichtet.</div>';
  else if (ios && !standalone) status = '<div class="feedback bad">📲 Am iPad/iPhone funktionieren Erinnerungen nur, wenn die Lernbox über <b>„Zum Home-Bildschirm“</b> installiert ist und von dort geöffnet wird.</div>';
  else if (!pushSupported()) status = '<div class="feedback bad">Dieses Gerät oder dieser Browser unterstützt leider keine Push-Nachrichten (am iPad: iPadOS 16.4 oder neuer nötig).</div>';
  else if (Notification.permission === 'denied') status = '<div class="feedback bad">Benachrichtigungen wurden abgelehnt. Erlauben kannst du sie in den iPad-Einstellungen → Mitteilungen → Lernbox.</div>';
  else status = st.id ? '<div class="feedback ok">✅ Erinnerungen sind eingeschaltet.</div>' : '';
  const ready = cfg.url && pushSupported() && !(ios && !standalone) && Notification.permission !== 'denied';
  const times = ['14:00', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00', '19:00'];
  const next = st.id ? buildReminders().slice(0, 4) : [];
  view.innerHTML = `<p class="muted small" style="margin-top:4px">Die Lernbox erinnert dich passend zu deinem Lernplan – z. B. vor Schularbeiten, wenn dein Streak in Gefahr ist oder am Vorabend eines Schultags. Hast du dein Tagesziel schon geschafft, kommt keine unnötige Nachricht.</p>
    ${status}
    ${ready && !st.id ? '<button class="btn primary" style="width:100%;margin-top:12px" data-act="pushOn">🔔 Erinnerungen erlauben</button>' : ''}
    ${st.id ? `<div class="stack" style="margin-top:12px"><button class="btn primary" data-act="pushTest">📨 Testnachricht schicken</button></div>` : ''}
    <h3 class="section-title">Einstellungen</h3>
    <div class="list">
      <label class="li check"><span>📚 Tägliche Lern-Erinnerung</span><input type="checkbox" data-p="learn" ${pr.learn !== false ? 'checked' : ''}></label>
      <label class="li"><span>&nbsp;&nbsp;&nbsp;um</span><select class="input" style="width:auto" id="pTime">${times.map(x => `<option ${x === pr.time ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="li check"><span>🔥 Streak in Gefahr (19:00)</span><input type="checkbox" data-p="streak" ${pr.streak ? 'checked' : ''}></label>
      <label class="li check"><span>📝 Schularbeiten & Generalprobe</span><input type="checkbox" data-p="exams" ${pr.exams ? 'checked' : ''}></label>
      <label class="li check"><span>🗓️ Stundenplan am Vorabend</span><input type="checkbox" data-p="timetable" ${pr.timetable ? 'checked' : ''}></label>
      <label class="li check"><span>✅ Hausübungen bis morgen</span><input type="checkbox" data-p="todos" ${pr.todos ? 'checked' : ''}></label>
      <label class="li"><span>🌙 Ruhe ab</span><select class="input" style="width:auto" id="pQuiet">${['19:30', '20:00', '20:30', '21:00', '21:30'].map(x => `<option ${x === pr.quietFrom ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    </div>
    ${next.length ? `<h3 class="section-title">Als Nächstes geplant</h3><div class="list">${next.map(r => `<div><span><b>${esc(r.title)}</b><span class="muted small" style="display:block">${esc(r.body)}</span></span><span class="muted small" style="white-space:nowrap">${fmtDay(dateStrOf(r.at))} ${new Date(r.at).toTimeString().slice(0, 5)}</span></div>`).join('')}</div>` : ''}
    ${reportBoxHTML()}
    ${st.id ? '<div class="footer-actions"><button class="btn small danger" data-act="pushOff">Erinnerungen ausschalten</button></div>' : ''}
    <p class="muted small">Der Erinnerungsdienst (Cloudflare) bekommt nur die Texte und Uhrzeiten der Erinnerungen (und, falls du ihn teilst, den kurzen Wochenbericht) – keine Karten, Noten oder Namen.</p>`;
  const savePrefs = patch => { const s = pushState(); s.prefs = { ...pushPrefs(), ...patch }; setPushState(s); syncReminders(500); };
  $('#pTime').addEventListener('change', e => { savePrefs({ time: e.target.value }); renderReminders(); });
  $('#pQuiet').addEventListener('change', e => { savePrefs({ quietFrom: e.target.value }); renderReminders(); });
  view.querySelectorAll('[data-p]').forEach(cb => cb.addEventListener('change', () => { savePrefs({ [cb.dataset.p]: cb.checked }); renderReminders(); }));
}
const dateStrOf = ms => { const d = new Date(ms); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
A.pushOn = async () => {
  try {
    const perm = await Notification.requestPermission();
    if (perm !== 'granted') { toast('Ohne Erlaubnis kann die Lernbox keine Erinnerungen schicken.'); return renderReminders(); }
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToBytes(PUSH_CFG().key) });
    const r = await pushApi('/register', { sub: sub.toJSON() });
    setPushState({ ...pushState(), id: r.id, token: r.token });
    syncReminders(0);
    toast('🔔 Erinnerungen eingeschaltet!'); renderReminders();
  } catch (e) { console.error(e); toast('Das hat nicht geklappt: ' + (e.message || e), 5000); }
};
A.pushTest = async () => {
  const st = pushState();
  try { const r = await pushApi('/test', { id: st.id, token: st.token }); toast(r.ok ? '📨 Testnachricht ist unterwegs!' : `Der Push-Dienst meldet Fehler ${r.status}.`, 4000); }
  catch (e) { toast('Test fehlgeschlagen: ' + e.message, 5000); }
};
A.pushOff = async () => {
  const st = pushState();
  if (!confirm('Erinnerungen wirklich ausschalten?')) return;
  try { await pushApi('/unregister', { id: st.id, token: st.token }); } catch { /* egal */ }
  try { const reg = await navigator.serviceWorker.ready; const sub = await reg.pushManager.getSubscription(); await sub?.unsubscribe(); } catch { /* egal */ }
  setPushState({ prefs: st.prefs }); toast('Erinnerungen ausgeschaltet'); renderReminders();
};

/* ========== Adventskalender ========== */
const goalDone = d => (data.stats.days[d] || 0) >= goalFor(d);
function adventInfo() {
  const now = new Date(), y = now.getFullYear(), m = now.getMonth() + 1, day = now.getDate(), t = todayStr();
  if (m !== 12) return null;
  const opened = (data.advent || []).filter(a => a.year === y);
  const isOpen = d => opened.some(a => a.day === d);
  const dateOf = d => `${y}-12-${String(d).padStart(2, '0')}`;
  const catchUpToday = opened.some(a => a.date === t && a.catchUp);
  const todayDoor = day <= 24 ? day : null;
  const goalNow = goalDone(t);
  const can = d => {
    if (isOpen(d) || d > Math.min(day, 24)) return false;
    if (d === todayDoor) return goalNow;
    if (goalDone(dateOf(d))) return true; // Ziel damals geschafft, nur nicht geöffnet
    return goalNow && (!todayDoor || isOpen(todayDoor)) && !catchUpToday; // nachholen: eines pro Tag
  };
  return { y, day, t, opened, isOpen, can, todayDoor, goalNow, catchUpToday, dateOf };
}
function adventHomeHTML() {
  const a = adventInfo();
  if (!a || (a.day > 24 && a.opened.length >= 24)) return '';
  const ready = Array.from({ length: 24 }, (_, i) => i + 1).filter(a.can);
  const text = a.todayDoor && !a.isOpen(a.todayDoor)
    ? (a.goalNow ? `Türchen ${a.todayDoor} wartet – tippe zum Öffnen!` : `Schaff dein Tagesziel, dann geht Türchen ${a.todayDoor} auf.`)
    : ready.length ? `Du kannst ein verpasstes Türchen nachholen 🎁` : `${a.opened.length}/24 Türchen offen – morgen geht das nächste auf.`;
  return `<a class="advent-card ${ready.length ? 'ready' : ''}" href="#/advent"><span class="adv-ico ${ready.length ? 'shake' : ''}">🎄</span><div><b>Adventskalender</b><div class="small">${text}</div></div><b class="go">→</b></a>`;
}
function renderAdvent() {
  setHeader('Adventskalender', '#/');
  const a = adventInfo();
  if (!a) { view.innerHTML = `<div class="empty"><div class="big">🎄</div><p>Der Adventskalender ist vom 1. bis 31. Dezember da.</p></div>`; return; }
  const doors = ADVENT_ORDER.map(d => {
    const open = a.opened.find(o => o.day === d), can = a.can(d), future = d > a.day;
    const r = ADVENT[d];
    const inner = open ? `<span class="adv-gift">${advGiftIcon(r)}</span>` : `<span class="adv-num">${d}</span>${can ? '<span class="adv-key">✨</span>' : future ? '' : '<span class="adv-key">🔒</span>'}`;
    return `<button class="door ${d === 24 ? 'big' : ''} ${open ? 'open' : can ? 'can' : future ? 'future' : 'missed'}" data-act="adventDoor" data-d="${d}">${inner}</button>`;
  }).join('');
  view.innerHTML = `<div class="advent-head"><b>🎄 ${a.opened.length}/24 Türchen geöffnet</b>
      <p class="small" style="margin:4px 0 0">Jedes Türchen geht auf, wenn du an dem Tag dein Tagesziel schaffst. Ein verpasstes Türchen kannst du nachholen: eines pro Tag, an dem du dein Tagesziel schaffst.</p></div>
    <div class="advent-grid">${doors}</div>
    ${a.opened.length ? `<h3 class="section-title">Deine Schätze</h3><div class="list">${a.opened.slice().sort((x, y) => x.day - y.day).map(o => `<div><span><b>${o.day}.</b> ${esc(ADVENT[o.day].fact)}</span><span class="muted small" style="white-space:nowrap">${advGiftLabel(ADVENT[o.day])}</span></div>`).join('')}</div>` : ''}`;
}
const advItem = id => ADVENT_ITEMS.find(x => x.id === id);
const advGiftIcon = r => r.bg ? '🌨️' : r.item ? advItem(r.item).e : r.xp && !r.coins ? '⭐' : '🪙';
const advGiftLabel = r => [r.coins && `🪙 +${r.coins}`, r.xp && `⭐ +${r.xp} XP`, r.item && `${advItem(r.item).e} ${advItem(r.item).n}`, r.bg && '🌨️ Winter-Hintergrund'].filter(Boolean).join(' · ');
A.adventDoor = el => {
  const a = adventInfo(), d = +el.dataset.d, r = ADVENT[d];
  if (!a) return;
  const open = a.opened.find(o => o.day === d);
  if (open) return modal(`<h2>Türchen ${d} ${advGiftIcon(r)}</h2><p>${esc(r.fact)}</p><p class="muted small">${advGiftLabel(r)}</p><div class="footer-actions"><button class="btn primary" data-close>Schön!</button></div>`);
  if (!a.can(d)) {
    const msg = d > a.day ? `Türchen ${d} geht erst am ${d}. Dezember auf – Geduld! 😉`
      : d === a.todayDoor ? `Schaff zuerst dein Tagesziel (${data.stats.days[a.t] || 0}/${goalToday()}) – dann geht das Türchen auf.`
      : !a.goalNow ? 'Verpasste Türchen kannst du nachholen, sobald du heute dein Tagesziel geschafft hast.'
      : a.todayDoor && !a.isOpen(a.todayDoor) ? `Öffne zuerst das heutige Türchen ${a.todayDoor}.` : 'Heute hast du schon ein Türchen nachgeholt – morgen geht das nächste.';
    return toast(msg, 3500);
  }
  const catchUp = d !== a.todayDoor && !goalDone(a.dateOf(d));
  data.advent = data.advent || [];
  data.advent.push({ id: `advent-${a.y}-${d}`, year: a.y, day: d, date: a.t, catchUp, coins: r.coins || 0, xp: r.xp || 0, item: r.item || r.bg || null, upd: Date.now() });
  save(); sound('chest');
  if (r.bg) setPet({ bg: r.bg });
  celebrate(d === 24 ? '🎄' : advGiftIcon(r), `Türchen ${d}!`, `${advGiftLabel(r)}`);
  renderAdvent();
  setTimeout(() => modal(`<h2>Türchen ${d} ${advGiftIcon(r)}</h2><p>${esc(r.fact)}</p><p class="muted small">${advGiftLabel(r)}${r.item ? ' – im Haustier-Menü unter „Aussehen“ anziehen' : ''}</p><div class="footer-actions"><button class="btn primary" data-close>Schön!</button></div>`), 400);
};

/* ========== Haustier: Entwicklung, Stimmung, Mini-Spiel ========== */
const learnDays = () => Object.values(data.stats.days).filter(n => n > 0).length;
function daysAway() {
  const t = todayStr(), last = Object.keys(data.stats.days).filter(d => data.stats.days[d] > 0 && d < t).sort().pop();
  return last ? daysBetweenStr(last, t) : 0;
}
// Neue Entwicklungsstufe erreicht? → feiern (einmal pro Stufe)
function checkPetEvolution() {
  const p = data.settings.pet;
  if (!p) return;
  const st = petState(levelInfo(totalXP()).level, p.species);
  if (p.stageSeen === undefined) { setPet({ stageSeen: st.stage }); return; }
  if (p.stageSeen !== st.stage) {
    const old = p.stageSeen;
    setPet({ stageSeen: st.stage });
    celebrate(st.emoji, `${p.name || 'Dein Haustier'} hat sich entwickelt!`, `${old} → ${st.stage}`);
  }
}

const GAME_SECS = 40;
const GOOD = [['🍎', 1], ['🍪', 1], ['🍓', 1], ['⭐', 3]], BAD = ['🌩️', '🪨'];
const gameToday = () => (data.games || []).find(g => g.date === todayStr());
function renderGame() {
  const t = todayStr(), unlocked = goalDone(t), p = data.settings.pet || { species: 'drache' };
  const st = petState(levelInfo(totalXP()).level, p.species), best = data.settings.gameBest || 0, g = gameToday();
  if (!unlocked) {
    return `<div class="card center" style="margin-top:12px"><div class="big">🔒</div><h3>Das Spiel ist noch gesperrt</h3><p class="muted">Schaff zuerst dein Tagesziel (${data.stats.days[t] || 0}/${goalToday()}) – dann darfst du mit ${esc(p.name || 'deinem Haustier')} spielen.</p><a class="btn primary" href="#/lernen/alle">Lernen →</a></div>`;
  }
  return `<div class="card" style="margin-top:12px"><h3 style="margin-top:0">🎮 Futter fangen</h3>
    <p class="small" style="margin:0 0 8px">Bewege ${st.emoji} mit dem Finger nach links und rechts. Fang 🍎🍪🍓 (+1) und ⭐ (+3) – weich 🌩️ und 🪨 aus! Du hast 3 Leben und ${GAME_SECS} Sekunden.</p>
    <p class="muted small" style="margin:0 0 12px">🏆 Rekord: ${best} · ${g ? `Heute schon bekommen: 🪙 ${g.coins} (Münzen gibt es einmal pro Tag)` : 'Die erste Runde heute bringt Münzen (bis zu 15).'}</p>
    <button class="btn primary" style="width:100%" data-act="gameStart">▶ Spiel starten</button></div>`;
}
A.gameStart = () => {
  if (!goalDone(todayStr())) return;
  const p = data.settings.pet || { species: 'drache' }, st = petState(levelInfo(totalXP()).level, p.species);
  setFocus(true);
  view.innerHTML = `<div class="game-top"><span id="gScore">⭐ 0</span><span id="gLives">❤️❤️❤️</span><span id="gTime">⏱️ ${GAME_SECS}</span></div>
    <div class="game" id="game"><div class="game-pet" id="gPet">${st.emoji}${p.acc ? `<i class="acc">${p.acc}</i>` : ''}</div></div>`;
  const box = $('#game'), pet = $('#gPet');
  const G = { x: 0.5, items: [], score: 0, lives: 3, start: performance.now(), last: performance.now(), spawn: 0, over: false };
  const W = () => box.clientWidth, H = () => box.clientHeight;
  const move = e => { const r = box.getBoundingClientRect(); G.x = Math.min(0.95, Math.max(0.05, (e.clientX - r.left) / r.width)); };
  box.addEventListener('pointermove', move); box.addEventListener('pointerdown', move);
  const key = e => { if (e.key === 'ArrowLeft') G.x = Math.max(0.05, G.x - 0.08); if (e.key === 'ArrowRight') G.x = Math.min(0.95, G.x + 0.08); };
  document.addEventListener('keydown', key);
  const end = () => {
    if (G.over) return; G.over = true; cancelAnimationFrame(G.raf); document.removeEventListener('keydown', key);
    setFocus(false);
    const t = todayStr(), first = !gameToday(), c = first ? Math.min(15, Math.ceil(G.score / 3)) : 0;
    const best = data.settings.gameBest || 0, rec = G.score > best;
    if (rec) data.settings.gameBest = G.score;
    if (first) { data.games = data.games || []; data.games.push({ id: 'game-' + t, date: t, score: G.score, coins: c, upd: Date.now() }); }
    save(); sound(rec ? 'goal' : 'ok');
    view.innerHTML = `<div class="end"><div class="big">${rec ? '🏆' : st.emoji}</div><h2>${G.score} Punkte${rec ? ' – neuer Rekord!' : ''}</h2>
      <p>${c ? `Du bekommst 🪙 ${c} Münzen.` : 'Münzen gibt es nur für die erste Runde am Tag – aber üben macht trotzdem Spaß!'}</p>
      <div class="stack" style="margin-top:22px"><button class="btn primary" data-act="gameStart">Nochmal spielen</button><a class="btn" href="#/haustier/spiel">Zurück</a></div></div>`;
  };
  const loop = now => {
    if (G.over || !document.body.contains(box)) return;
    const dt = Math.min(0.05, (now - G.last) / 1000), el = (now - G.start) / 1000; G.last = now;
    const left = Math.max(0, GAME_SECS - el), speed = 0.28 + el / GAME_SECS * 0.35; // Bildschirmhöhen pro Sekunde
    G.spawn -= dt;
    if (G.spawn <= 0) {
      G.spawn = Math.max(0.35, 0.8 - el / 80);
      const bad = Math.random() < 0.22 + el / GAME_SECS * 0.15, [e, pts] = bad ? [BAD[Math.floor(Math.random() * BAD.length)], 0] : GOOD[Math.random() < 0.12 ? 3 : Math.floor(Math.random() * 3)];
      const n = document.createElement('span'); n.className = 'game-item'; n.textContent = e; box.appendChild(n);
      G.items.push({ x: 0.06 + Math.random() * 0.88, y: -0.05, bad, pts, n, v: speed * (0.85 + Math.random() * 0.3) });
    }
    pet.style.left = G.x * 100 + '%';
    for (const it of G.items) {
      it.y += it.v * dt;
      it.n.style.transform = `translate(${it.x * W() - 18}px, ${it.y * H()}px)`;
      if (!it.done && it.y > 0.8 && it.y < 0.95 && Math.abs(it.x - G.x) * W() < 42) {
        it.done = true; it.n.remove();
        if (it.bad) { G.lives--; sound('bad'); box.classList.add('hit'); setTimeout(() => box.classList.remove('hit'), 250); }
        else { G.score += it.pts; sound('ok'); }
      }
      if (it.y > 1.05) { it.done = true; it.n.remove(); }
    }
    G.items = G.items.filter(i => !i.done);
    $('#gScore').textContent = `⭐ ${G.score}`; $('#gLives').textContent = '❤️'.repeat(Math.max(0, G.lives)) || '💔'; $('#gTime').textContent = `⏱️ ${Math.ceil(left)}`;
    if (G.lives <= 0 || left <= 0) return end();
    G.raf = requestAnimationFrame(loop);
  };
  G.raf = requestAnimationFrame(loop);
  S = { kind: 'game', stop: () => { G.over = true; cancelAnimationFrame(G.raf); document.removeEventListener('keydown', key); } };
};

/* ========== Bilder beschriften ========== */
function renderLabelList() {
  setHeader('Bilder beschriften', '#/');
  const best = data.labelBest || {};
  const group = k => DIAGRAMS.filter(d => d.subject === k).map(d => `<a class="topic" href="#/beschriften/${d.id}"><span>${d.icon}</span>${esc(d.title)}${best[d.id] !== undefined ? `<small class="muted" style="margin-left:auto">${best[d.id]}/${d.points.length}</small>` : ''}</a>`).join('');
  view.innerHTML = `<p class="muted small">Ordne jedem Punkt im Bild den richtigen Begriff zu. Tippe zuerst auf einen Begriff, dann auf die Nummer.</p>
    <h3 class="section-title">🧬 Biologie</h3><div class="topic-grid">${group('bio')}</div>
    <h3 class="section-title">🏛️ Geschichte</h3><div class="topic-grid">${group('geschichte')}</div>`;
}
function startLabel(id) {
  const d = DIAGRAMS.find(x => x.id === id);
  if (!d) return go('#/beschriften');
  setHeader(d.title, '#/beschriften', SUBJECTS[d.subject]?.color);
  S = { kind: 'label', d, place: Array(d.points.length).fill(null), pool: shuffle(d.points.map((_, i) => i)), sel: null, checked: false };
  renderLabel();
}
function renderLabel() {
  const { d, place, pool, sel, checked, res } = S;
  const marks = d.points.map((p, i) => {
    const cls = checked ? (res[i] ? 'ok' : 'bad') : place[i] !== null ? 'set' : '';
    return `<g class="mark ${cls}" data-act="labelSlot" data-i="${i}"><circle cx="${p.x}" cy="${p.y}" r="11"/><text x="${p.x}" y="${p.y + 4}" text-anchor="middle">${i + 1}</text></g>`;
  }).join('');
  const rows = d.points.map((p, i) => `<button class="label-row ${checked ? (res[i] ? 'ok' : 'bad') : ''} ${place[i] !== null ? 'set' : ''}" data-act="labelSlot" data-i="${i}">
      <span class="ln">${i + 1}</span><span>${place[i] !== null ? esc(d.points[place[i]].a) : '<span class="muted">…</span>'}</span>${checked && !res[i] ? `<small>✓ ${esc(p.a)}</small>` : ''}</button>`).join('');
  view.innerHTML = `<div class="label-pic"><svg viewBox="0 0 400 300" role="img" aria-label="${esc(d.title)}">${d.svg}${marks}</svg></div>
    ${checked ? '' : `<div class="label-pool">${pool.map(j => `<button class="lchip ${sel === j ? 'on' : ''}" data-act="labelPick" data-j="${j}">${esc(d.points[j].a)}</button>`).join('') || '<span class="muted small">Alle Begriffe verteilt – jetzt prüfen!</span>'}</div>`}
    <div class="label-rows">${rows}</div>
    <div id="lfb">${checked ? `<div class="feedback ${S.right === d.points.length ? 'ok' : 'bad'}">${S.right === d.points.length ? '✓ Alles richtig – super!' : `${S.right} von ${d.points.length} richtig. Die richtigen Begriffe stehen bei den roten Feldern.`}</div>` : ''}</div>
    <div class="footer-actions">${checked ? `<button class="btn" data-act="labelAgain">🔁 Nochmal</button><a class="btn primary" href="#/beschriften">Fertig</a>` : `<button class="btn primary" data-act="labelCheck" ${pool.length ? 'disabled' : ''}>Prüfen</button>`}</div>`;
}
A.labelPick = el => { if (S?.kind !== 'label' || S.checked) return; const j = +el.dataset.j; S.sel = S.sel === j ? null : j; renderLabel(); };
A.labelSlot = el => {
  if (S?.kind !== 'label' || S.checked) return;
  const i = +el.dataset.i;
  if (S.sel !== null) {
    if (S.place[i] !== null) S.pool.push(S.place[i]);
    S.place[i] = S.sel; S.pool = S.pool.filter(j => j !== S.sel); S.sel = null;
  } else if (S.place[i] !== null) { S.pool.push(S.place[i]); S.place[i] = null; }
  else return toast('Tippe zuerst unten auf einen Begriff.', 1800);
  renderLabel();
};
A.labelCheck = () => {
  if (S?.kind !== 'label' || S.pool.length) return;
  const d = S.d;
  S.res = S.place.map((j, i) => j === i || d.points[j].a === d.points[i].a);
  S.right = S.res.filter(Boolean).length; S.checked = true;
  let last;
  for (const ok of S.res) last = recordAnswer(ok, d.subject, 'label');
  data.labelBest = { ...(data.labelBest || {}), [d.id]: Math.max(S.right, data.labelBest?.[d.id] || 0) }; save();
  if (last) handleEvents({ ...last, ok: S.right === d.points.length });
  renderLabel();
};
A.labelAgain = () => startLabel(S.d.id);

/* ========== Mathe: Funktionen zum Anschauen ========== */
const FUNC_TOPIC = { id: 'funktion', icon: '📈', name: 'Lineare Funktionen (Graph)' };
const GX = v => 150 + v * 25, GY = v => 150 - v * 25; // −6 … 6
const fracTxt = k => { const r = Math.round(k * 2); return Number.isInteger(k) ? String(k).replace('-', '−') : `${r < 0 ? '−' : ''}${Math.abs(r)}/2`; };
const lineTxt = (k, d) => `y = ${k === 0 ? '' : k === 1 ? 'x' : k === -1 ? '−x' : fracTxt(k) + 'x'}${d ? (k === 0 ? fracTxt(d) : ` ${d < 0 ? '−' : '+'} ${Math.abs(d)}`) : k === 0 ? '0' : ''}`;
function graphSVG(lines = [], pts = [], extra = '') {
  let g = '';
  for (let i = -6; i <= 6; i++) g += `<line x1="${GX(i)}" y1="0" x2="${GX(i)}" y2="300" class="gl ${i === 0 ? 'ax' : ''}"/><line x1="0" y1="${GY(i)}" x2="300" y2="${GY(i)}" class="gl ${i === 0 ? 'ax' : ''}"/>`;
  for (let i = -5; i <= 5; i++) if (i) g += `<text x="${GX(i)}" y="${GY(0) + 13}" class="gn">${i}</text><text x="${GX(0) - 8}" y="${GY(i) + 4}" class="gn">${i}</text>`;
  g += `<text x="292" y="${GY(0) - 6}" class="gn">x</text><text x="${GX(0) + 8}" y="12" class="gn">y</text>`;
  const ln = lines.map(([k, d, c]) => `<line x1="${GX(-7)}" y1="${GY(-7 * k + d)}" x2="${GX(7)}" y2="${GY(7 * k + d)}" stroke="${c}" stroke-width="3"/>`).join('');
  const pt = pts.map(([x, y, c]) => `<circle cx="${GX(x)}" cy="${GY(y)}" r="6" fill="${c || '#e5484d'}" stroke="#fff" stroke-width="2"/>`).join('');
  return `<svg viewBox="0 0 300 300" class="graph" id="graph">${g}${ln}${extra}${pt}</svg>`;
}
// Gerade durch die zwei getippten Punkte (auch senkrecht möglich)
function userLineSVG() {
  if (S.pts.length < 2) return '';
  const [[x1, y1], [x2, y2]] = S.pts, c = S.checked && !S.ok ? '#e5484d' : '#5b5bd6';
  if (x1 === x2) return `<line x1="${GX(x1)}" y1="0" x2="${GX(x1)}" y2="300" stroke="${c}" stroke-width="3"/>`;
  const k = (y2 - y1) / (x2 - x1), d = y1 - k * x1;
  return `<line x1="${GX(-7)}" y1="${GY(-7 * k + d)}" x2="${GX(7)}" y2="${GY(7 * k + d)}" stroke="${c}" stroke-width="3"/>`;
}
const FUNC_MODES =[['entdecken', '🔎 Entdecken'], ['ablesen', '👀 Ablesen'], ['zeichnen', '✏️ Zeichnen'], ['schnitt', '✖️ Schnittpunkt']];
const randK = () => [-3, -2, -1, -0.5, 0.5, 1, 2, 3][Math.floor(Math.random() * 8)];
const randD = () => Math.floor(Math.random() * 9) - 4;
function startFunc(mode = 'entdecken') {
  setHeader('Funktionen', '#/fach/mathe', SUBJECTS.mathe?.color);
  S = { kind: 'func', mode, k: 1, d: 0, n: 0, right: 0, helped: false };
  newFuncTask(); renderFunc();
}
function newFuncTask() {
  S.checked = false; S.helped = false; S.pts = [];
  if (S.mode === 'ablesen' || S.mode === 'zeichnen') { S.k = randK(); S.d = randD(); if (S.mode === 'zeichnen' && !Number.isInteger(S.k)) S.d = randD(); }
  if (S.mode === 'schnitt') {
    for (;;) {
      const x0 = Math.floor(Math.random() * 7) - 3, y0 = Math.floor(Math.random() * 7) - 3;
      const ks = shuffle([-2, -1, -0.5, 0.5, 1, 2]), k1 = ks[0], k2 = ks[1], d1 = y0 - k1 * x0, d2 = y0 - k2 * x0;
      if (Number.isInteger(d1) && Number.isInteger(d2) && Math.abs(d1) <= 5 && Math.abs(d2) <= 5) { Object.assign(S, { x0, y0, k1, k2, d1, d2 }); break; }
    }
  }
}
const FUNC_HELP = {
  ablesen: 'd ist die Stelle, an der die Gerade die y-Achse schneidet. Für k gehst du von einem Punkt der Geraden 1 nach rechts und schaust, wie viel es hinauf (+) oder hinunter (−) geht. Geht es erst nach 2 Schritten um 1 hinauf, ist k = 1/2.',
  zeichnen: 'Setz den ersten Punkt bei (0 | d) auf die y-Achse. Von dort gehst du 1 nach rechts und k nach oben (oder unten, wenn k negativ ist). Bei k = 1/2 gehst du 2 nach rechts und 1 nach oben.',
  schnitt: 'Der Schnittpunkt ist der Punkt, an dem sich die beiden Geraden kreuzen. Lies zuerst die x-Koordinate (nach rechts/links), dann die y-Koordinate (nach oben/unten) ab. Er erfüllt beide Gleichungen – das kannst du durch Einsetzen prüfen.',
};
function renderFunc() {
  const nav = `<div class="segmented subnav">${FUNC_MODES.map(([k, l]) => `<button class="${k === S.mode ? 'on' : ''}" data-act="funcMode" data-v="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (S.mode === 'entdecken') {
    body = `${graphSVG([[S.k, S.d, '#5b5bd6']], [[0, S.d, '#e5484d'], [1, S.k + S.d, '#16a34a']])}
      <p class="center" style="font-size:22px;margin:6px 0"><b id="feq">${lineTxt(S.k, S.d)}</b></p>
      <div class="card"><label class="small">Steigung k = <b id="fkv">${fracTxt(S.k)}</b></label><input type="range" min="-3" max="3" step="0.5" value="${S.k}" id="fk" style="width:100%">
      <label class="small">Achsenabschnitt d = <b id="fdv">${fracTxt(S.d)}</b></label><input type="range" min="-5" max="5" step="1" value="${S.d}" id="fd" style="width:100%">
      <p class="muted small" style="margin:8px 0 0">🔴 Hier schneidet die Gerade die y-Achse: (0 | d). 🟢 Einen Schritt weiter rechts ist die Gerade um k höher. k &gt; 0: steigt · k &lt; 0: fällt · k = 0: waagrecht.</p></div>`;
  } else if (S.mode === 'ablesen') {
    body = `${graphSVG([[S.k, S.d, '#5b5bd6']])}
      <p class="center"><b>Welche Funktion ist das? y = k·x + d</b></p>
      <div class="row" style="gap:10px" id="ff"><label class="field" style="flex:1"><span>k =</span><input class="input" inputmode="text" id="ik" autocomplete="off"></label><label class="field" style="flex:1"><span>d =</span><input class="input" inputmode="numeric" id="id" autocomplete="off"></label></div>`;
  } else if (S.mode === 'zeichnen') {
    body = `<p class="center" style="font-size:20px;margin:6px 0">Zeichne <b>${lineTxt(S.k, S.d)}</b></p>
      <p class="muted small center" style="margin:0 0 6px">Tippe zwei Punkte der Geraden ins Koordinatensystem.</p>
      ${graphSVG([], S.pts.map(p => [p[0], p[1], '#5b5bd6']), userLineSVG() + (S.checked && !S.ok ? `<line x1="${GX(-7)}" y1="${GY(-7 * S.k + S.d)}" x2="${GX(7)}" y2="${GY(7 * S.k + S.d)}" stroke="#16a34a" stroke-width="3" stroke-dasharray="6 5"/>` : ''))}`;
  } else {
    body = `${graphSVG([[S.k1, S.d1, '#5b5bd6'], [S.k2, S.d2, '#f59e0b']])}
      <p class="center"><b style="color:#5b5bd6">${lineTxt(S.k1, S.d1)}</b> · <b style="color:#d97706">${lineTxt(S.k2, S.d2)}</b><br>Wo schneiden sich die beiden Geraden?</p>
      <div class="row" style="gap:10px" id="ff"><label class="field" style="flex:1"><span>x =</span><input class="input" inputmode="numeric" id="ix" autocomplete="off"></label><label class="field" style="flex:1"><span>y =</span><input class="input" inputmode="numeric" id="iy" autocomplete="off"></label></div>`;
  }
  const task = S.mode !== 'entdecken';
  view.innerHTML = `${nav}${body}<div id="ffb"></div>
    ${task ? `<div class="row-between" style="margin-top:12px">${S.checked ? '<span></span>' : `<button class="btn small" data-act="funcHelp">💡 Erklärung</button>`}
      ${S.checked ? `<button class="btn primary" data-act="funcNext">Nächste Aufgabe →</button>` : `<button class="btn primary" data-act="funcCheck" ${S.mode === 'zeichnen' && S.pts.length < 2 ? 'disabled' : ''}>Prüfen</button>`}</div>
      <p class="muted small center">${S.n ? `${S.right} von ${S.n} richtig` : ''}</p>` : ''}`;
  if (S.mode === 'entdecken') {
    // nur Graph + Texte neu zeichnen, damit der Schieberegler beim Ziehen nicht verloren geht
    const upd = () => { $('#graph').outerHTML = graphSVG([[S.k, S.d, '#5b5bd6']], [[0, S.d, '#e5484d'], [1, S.k + S.d, '#16a34a']]); $('#feq').textContent = lineTxt(S.k, S.d); $('#fkv').textContent = fracTxt(S.k); $('#fdv').textContent = fracTxt(S.d); };
    $('#fk').addEventListener('input', e => { S.k = +e.target.value; upd(); });
    $('#fd').addEventListener('input', e => { S.d = +e.target.value; upd(); });
  }
  if (S.mode === 'zeichnen' && !S.checked) $('#graph').addEventListener('pointerdown', e => {
    const svg = $('#graph'), r = svg.getBoundingClientRect();
    const x = Math.round(((e.clientX - r.left) / r.width * 300 - 150) / 25), y = Math.round((150 - (e.clientY - r.top) / r.height * 300) / 25);
    if (Math.abs(x) > 6 || Math.abs(y) > 6) return;
    const i = S.pts.findIndex(p => p[0] === x && p[1] === y);
    if (i >= 0) S.pts.splice(i, 1); else { if (S.pts.length >= 2) S.pts.shift(); S.pts.push([x, y]); }
    renderFunc();
  });
  if (S.helped && task && !S.checked) $('#ffb').innerHTML = `<div class="feedback neutral">💡 ${FUNC_HELP[S.mode]}</div>`;
  if (S.fb) { $('#ffb').innerHTML = S.fb; }
}
A.funcMode = el => { S.mode = el.dataset.v; S.fb = ''; newFuncTask(); renderFunc(); };
A.funcHelp = () => { S.helped = true; renderFunc(); };
A.funcNext = () => { S.fb = ''; newFuncTask(); renderFunc(); };
A.funcCheck = () => {
  if (S.checked) return;
  let ok, sol;
  if (S.mode === 'ablesen') {
    const a = checkNumber($('#ik').value, S.k, 0.001), b = checkNumber($('#id').value, S.d, 0.001);
    if (a === null || b === null) return ($('#ffb').innerHTML = '<div class="feedback bad">Bitte beide Felder mit einer Zahl ausfüllen (z. B. 2, −1, 1/2).</div>');
    ok = a && b; sol = `${lineTxt(S.k, S.d)} (k = ${fracTxt(S.k)}, d = ${fracTxt(S.d)})`;
  } else if (S.mode === 'zeichnen') {
    const on = ([x, y]) => Math.abs(S.k * x + S.d - y) < 0.001;
    ok = S.pts.length === 2 && S.pts.every(on); S.ok = ok;
    sol = `z. B. (0 | ${S.d}) und (${Number.isInteger(S.k) ? 1 : 2} | ${S.k * (Number.isInteger(S.k) ? 1 : 2) + S.d}) – die grün gestrichelte Gerade`;
  } else {
    const a = checkNumber($('#ix').value, S.x0, 0.001), b = checkNumber($('#iy').value, S.y0, 0.001);
    if (a === null || b === null) return ($('#ffb').innerHTML = '<div class="feedback bad">Bitte x und y ausfüllen.</div>');
    ok = a && b; sol = `S(${S.x0} | ${S.y0})`.replace(/-/g, '−');
  }
  S.checked = true; S.n++; if (ok) S.right++;
  S.fb = `<div class="feedback ${ok ? 'ok' : 'bad'}">${ok ? (S.helped ? '✓ Richtig – mit Erklärung 💡' : '✓ Richtig!') : `✗ Richtig wäre: ${sol}`}</div>`;
  handleEvents(recordAnswer(ok, 'mathe', 'math', { helped: S.helped, topic: 'funktion' }));
  renderFunc();
  view.querySelectorAll('#ff input').forEach(i => { i.readOnly = true; });
};

/* ========== Rückblick nach der Schularbeit ========== */
const REVIEW_DAYS = [1, 3, 7, 14, 21];
const reviewOf = examId => (data.examReviews || []).find(r => r.examId === examId);
const reviewDates = r => REVIEW_DAYS.map(n => addDays(r.date, n));
const reviewDayDone = (r, d) => (dayData(d).s?.[r.subject]?.a || 0) >= 10;
// offene Rückblicke: Schularbeit vorbei (höchstens 3 Wochen), noch nichts eingetragen
const pendingReviews = () => pastExams().filter(e => e.date >= addDays(todayStr(), -21) && !reviewOf(e.id) && SUBJECTS[e.subject]);
// heute fälliges Rückblick-Training
const reviewToday = () => (data.examReviews || []).find(r => r.weak?.length && reviewDates(r).includes(todayStr()) && !reviewDayDone(r, todayStr()));
function reviewHomeHTML() {
  const r = reviewToday();
  if (r) { const e = examById(r.examId); return nudge('🔁', `Rückblick: ${e ? examTitle(e) : 'Schularbeit'}`, `Heute die Fehler-Themen wiederholen (Runde ${reviewDates(r).indexOf(todayStr()) + 1} von ${REVIEW_DAYS.length}).`, `#/rueckblick/${r.examId}`); }
  const p = pendingReviews()[0];
  return p ? nudge('📝', `Wie lief ${examTitle(p)}?`, 'Trag ein, wo du Fehler hattest – die Lernbox übt genau das mit dir.', `#/rueckblick/${p.id}`) : '';
}
function renderReview(examId) {
  const e = examById(examId);
  if (!e || !SUBJECTS[e.subject]) return go('#/plan');
  setHeader('Rückblick', '#/plan', SUBJECTS[e.subject].color);
  const r = reviewOf(e.id);
  const decks = e.deckIds.map(deckById).filter(Boolean), topics = e.topics || [];
  if (!r || S?.editReview) {
    const sel = new Set((r?.weak || []).map(w => w.kind + ':' + w.id));
    const opt = (kind, id, label) => `<label class="li check"><span>${label}</span><input type="checkbox" data-w="${kind}:${id}" ${sel.has(kind + ':' + id) ? 'checked' : ''}></label>`;
    view.innerHTML = `<div class="card"><b>${SUBJECTS[e.subject].icon} ${esc(examTitle(e))}</b><div class="muted small">${fmtDay(e.date)}</div></div>
      <h3 class="section-title">Bei welchen Themen hattest du Fehler?</h3>
      <p class="muted small" style="margin-top:0">Schau dir die zurückgegebene ${esc(EXAM_TYPES[e.type] || "Schularbeit")} an und hake ehrlich alles an, wo etwas falsch war. Die Lernbox wiederholt diese Themen dann nach 1, 3, 7, 14 und 21 Tagen mit dir – so bleibt es hängen.</p>
      ${decks.length || topics.length ? `<div class="list">${decks.map(d => opt('deck', d.id, '🃏 ' + esc(d.name))).join('')}${topics.map(t => opt('topic', t, '📐 ' + esc(topicName(t)))).join('')}</div>`
        : `<p class="muted">Für diese Schularbeit waren keine Themen eingetragen. Wähl Stapel aus dem Fach:</p><div class="list">${data.decks.filter(d => d.subject === e.subject).map(d => opt('deck', d.id, '🃏 ' + esc(d.name))).join('') || '<div class="muted">Keine Stapel vorhanden.</div>'}</div>`}
      <div class="stack" style="margin-top:14px"><button class="btn primary" data-act="reviewSave" data-id="${e.id}">Speichern</button>
        ${r ? '' : `<button class="btn" data-act="reviewSave" data-id="${e.id}" data-none="1">😎 Ich hatte keine Fehler</button>`}</div>`;
    return;
  }
  const dates = reviewDates(r), t = todayStr();
  const link = w => w.kind === 'topic' ? `<a class="topic" href="#/mathe/${w.id}"><span>📐</span>${esc(topicName(w.id))}</a>` : deckById(w.id) ? `<a class="topic" href="#/lernen/${w.id}/frei"><span>🃏</span>${esc(deckById(w.id).name)}</a>` : '';
  view.innerHTML = `<div class="card"><b>${SUBJECTS[e.subject].icon} ${esc(examTitle(e))}</b><div class="muted small">${fmtDay(e.date)}${data.grades.some(g => g.examId === e.id) ? '' : ` · <a href="#" data-act="gradeFromExam" data-id="${e.id}">Note eintragen</a>`}</div></div>
    ${r.weak.length ? `<h3 class="section-title">Deine Fehler-Themen</h3><div class="topic-grid">${r.weak.map(link).join('')}</div>
      <h3 class="section-title">Wiederholungs-Plan</h3>
      <div class="list">${dates.map((d, i) => `<div><span>Runde ${i + 1} · ${fmtDay(d)}</span><span>${reviewDayDone(r, d) ? '✅' : d < t ? '<span class="muted">verpasst</span>' : d === t ? '<b>heute</b>' : '<span class="muted">geplant</span>'}</span></div>`).join('')}</div>
      <p class="muted small">Eine Runde zählt als geschafft, wenn du an dem Tag mindestens 10 Aufgaben in ${esc(SUBJECTS[e.subject].name)} löst.</p>`
      : '<div class="feedback ok">😎 Keine Fehler eingetragen – stark!</div>'}
    <div class="footer-actions"><button class="btn small" data-act="reviewEdit" data-id="${e.id}">Themen ändern</button></div>`;
}
A.reviewSave = el => {
  const e = examById(el.dataset.id);
  if (!e) return;
  const weak = el.dataset.none ? [] : [...view.querySelectorAll('[data-w]:checked')].map(c => { const [kind, ...id] = c.dataset.w.split(':'); return { kind, id: id.join(':') }; });
  if (!el.dataset.none && !weak.length) return toast('Hake mindestens ein Thema an – oder tippe auf „Ich hatte keine Fehler“.', 3500);
  const old = reviewOf(e.id);
  data.examReviews = (data.examReviews || []).filter(r => r.examId !== e.id);
  data.examReviews.push({ id: 'rev-' + e.id, examId: e.id, subject: e.subject, date: old?.date || todayStr(), weak, upd: Date.now() });
  save(); S = null; toast(weak.length ? '🔁 Gespeichert – die Wiederholungen sind geplant!' : '😎 Super!'); renderReview(e.id);
};
A.reviewEdit = el => { S = { editReview: true }; renderReview(el.dataset.id); };

/* ========== Wochenbericht per Push ========== */
function nextReportAt() {
  const d = new Date(); d.setHours(18, 0, 0, 0);
  const add = (7 - d.getDay()) % 7; d.setDate(d.getDate() + add);
  if (d.getTime() <= Date.now() + 60000) d.setDate(d.getDate() + 7);
  return d.getTime();
}
function weeklyPushText(at) {
  const end = dateStrOf(at), days = Array.from({ length: 7 }, (_, i) => addDays(end, i - 6)), s = sumDays(days.filter(d => d <= todayStr()));
  const subs = Object.entries(s.s).filter(([k, v]) => SUBJECTS[k] && v.a >= 5);
  const weak = subs.slice().sort((a, b) => a[1].c / a[1].a - b[1].c / b[1].a)[0], strong = subs.slice().sort((a, b) => b[1].c / b[1].a - a[1].c / a[1].a)[0];
  const ex = upcomingExams().find(e => e.date > end);
  const parts = [`${s.active}/7 Tage gelernt`, `${s.a} Antworten${s.aKnown ? `, ${pct(s.c, s.aKnown)} % richtig` : ''}`, `🔥 Streak ${currentStreak()}`];
  if (strong && weak && strong[0] !== weak[0]) parts.push(`💪 ${SUBJECTS[strong[0]].name} · 🎯 ${SUBJECTS[weak[0]].name}`);
  if (ex) { const left = computePlan(ex).daysLeft - daysBetweenStr(todayStr(), end); if (left > 0) parts.push(`📝 ${examTitle(ex)} ${countdown(left)}`); }
  const stand = todayStr() === end ? '' : ` (Stand ${dayLabel(todayStr())})`;
  return { at, title: '📊 Lernbox-Wochenbericht', body: parts.join(' · ') + stand };
}
function reportBoxHTML() {
  const st = pushState();
  if (!st.id) return '';
  return `<h3 class="section-title">📤 Wochenbericht teilen</h3>
    ${st.reportTo ? `<div class="card"><div class="feedback ok" style="margin:0 0 10px">✓ Geteilt – jeden Sonntag um 18:00 bekommt das verbundene Gerät eine kurze Zusammenfassung.</div>
        <p class="small" style="margin:0"><b>So sieht sie aus:</b><br>${esc(weeklyPushText(nextReportAt()).body)}</p>
        <button class="btn small danger" style="margin-top:10px" data-act="reportUnlink">Nicht mehr teilen</button></div>`
      : `<div class="card"><p class="small" style="margin-top:0">Jemand (z. B. dein Bruder) kann jeden Sonntag eine kurze Zusammenfassung bekommen: Lerntage, Antworten, Streak, nächste Schularbeit – keine Karten, keine Noten. Dafür erzeugt das andere Gerät einen Code, den du hier eingibst.</p>
        <div class="row" style="gap:8px"><input class="input" id="repCode" inputmode="numeric" maxlength="7" placeholder="6-stelliger Code" style="flex:1"><button class="btn primary" data-act="reportLink">Verbinden</button></div></div>`}
    <h3 class="section-title">📥 Wochenbericht empfangen</h3>
    <div class="card"><p class="small" style="margin-top:0">Du willst auf <b>diesem</b> Gerät die Wochenberichte von jemand anderem bekommen? Erzeuge einen Code und lass ihn auf dem anderen Gerät eingeben.</p>
      ${st.watchCode && st.watchUntil > Date.now() ? `<p class="center" style="font-size:34px;letter-spacing:6px;margin:6px 0"><b>${st.watchCode}</b></p><p class="muted small center" style="margin:0">gültig bis ${new Date(st.watchUntil).toTimeString().slice(0, 5)} Uhr</p>`
        : '<button class="btn" data-act="reportWatch">🔑 Code erzeugen</button>'}</div>`;
}
A.reportWatch = async () => {
  const st = pushState();
  try { const r = await pushApi('/watch', { id: st.id, token: st.token }); setPushState({ ...pushState(), watchCode: r.code, watchUntil: Date.now() + 3600000 }); renderReminders(); }
  catch (e) { toast('Das hat nicht geklappt: ' + e.message, 4000); }
};
A.reportLink = async () => {
  const st = pushState(), code = ($('#repCode')?.value || '').replace(/\D/g, '');
  if (code.length !== 6) return toast('Der Code hat 6 Ziffern.');
  try {
    await pushApi('/link', { id: st.id, token: st.token, code });
    setPushState({ ...pushState(), reportTo: true, lastSig: '' }); syncReminders(0);
    toast('✓ Verbunden – der erste Bericht kommt am Sonntag um 18:00.', 4000); renderReminders();
  } catch (e) { toast(e.message, 4000); }
};
A.reportUnlink = async () => {
  if (!confirm('Wochenbericht nicht mehr teilen?')) return;
  const st = pushState();
  try { await pushApi('/unlink', { id: st.id, token: st.token }); } catch { /* egal */ }
  const s = pushState(); delete s.reportTo; s.lastSig = ''; setPushState(s); toast('Wird nicht mehr geteilt'); renderReminders();
};

/* ========== Stoffzettel: Foto oder Text → Fach, Art, Datum, Themen ========== */
const MONATE = { jaenner: 1, januar: 1, jan: 1, februar: 2, feber: 2, feb: 2, maerz: 3, mrz: 3, april: 4, apr: 4, mai: 5, juni: 6, jun: 6, juli: 7, jul: 7, august: 8, aug: 8, september: 9, sept: 9, sep: 9, oktober: 10, okt: 10, november: 11, nov: 11, dezember: 12, dez: 12 };
const SUBJ_ALIAS = { mathe: 'mathe|mathematik|math', franz: 'franzosisch|franz|french|francais', latein: 'latein|lat', bio: 'biologie|bio|bu|biologie und umweltbildung|biologie und umweltkunde', geschichte: 'geschichte|gsk|gspb|ges|geschichte und politische bildung', englisch: 'englisch|english|engl', deutsch: 'deutsch', physik: 'physik|ph', chemie: 'chemie|ch', geo: 'geographie|geografie|gwk|geo|gw' };
function parseStoff(text) {
  const out = { subject: null, type: null, date: null, topics: [], note: [] };
  const low = normT(text);
  // Fach
  for (const k of Object.keys(SUBJECTS)) {
    const alias = [SUBJ_ALIAS[k], normT(SUBJECTS[k].name)].filter(Boolean).join('|');
    if (new RegExp(`(^|[^a-z])(${alias})([^a-z]|$)`).test(low)) { out.subject = k; break; }
  }
  // Art
  out.type = /(^|[^a-z])(test|lzk|lernzielkontrolle|quiz)([^a-z]|$)/.test(low) ? 'test' : /pruefung|prufung/.test(low) ? 'pruefung' : /schularbeit|(^|[^a-z])sa([^a-z]|$)/.test(low) ? 'sa' : null;
  // Datum: 12.1. · 12.01.2027 · 12. Jänner
  const t = todayStr(), y0 = +t.slice(0, 4);
  const mk = (d, m, y) => {
    if (!(d >= 1 && d <= 31 && m >= 1 && m <= 12)) return null;
    let yy = y ? (y < 100 ? 2000 + y : y) : y0;
    let s = `${yy}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    if (!y && s <= t) s = `${yy + 1}-${s.slice(5)}`;
    return s > t ? s : null;
  };
  const m1 = text.match(/(\d{1,2})\.\s?(\d{1,2})\.(?:\s?(\d{2,4}))?/);
  const m2 = low.match(/(\d{1,2})\.?\s*(jaenner|januar|jan|februar|feber|feb|maerz|marz|mrz|april|apr|mai|juni|jun|juli|jul|august|aug|september|sept|sep|oktober|okt|november|nov|dezember|dez)/);
  out.date = (m1 && mk(+m1[1], +m1[2], m1[3] ? +m1[3] : 0)) || (m2 && mk(+m2[1], MONATE[m2[2].replace('marz', 'maerz')] || 0, 0)) || null;
  // Themen: Zeilen und Aufzählungen, ohne Überschriften, Datum, Fach usw.
  const junk = /^(stoff|stoffgebiet|stoffgebiete|themen?|inhalt|inhalte|lernstoff|schularbeit|test|prufung|pruefung|termin|datum|am|bis|fur|fuer|die|der|das|zur|zum|und|klasse|5\.?\s*klasse|liebe.*|hallo.*|viel gluck.*|lg.*)$/;
  for (let line of text.split(/\n+/)) {
    line = line.replace(/^\s*([-–•*·▪►✓]|\d+[.)]|[a-z][.)])\s+/i, '').replace(/\s*\([^)]*\)/g, '').trim();
    if (!line) continue;
    // Überschrift wie „Bio-Test am 15.12.“ oder „Die 2. Mathe-Schularbeit findet am … statt“ → keine Themen
    const head0 = normT(line.split(':')[0]);
    const hasSubj = Object.keys(SUBJECTS).some(k => new RegExp(`(^|[^a-z])(${[SUBJ_ALIAS[k], normT(SUBJECTS[k].name)].filter(Boolean).join('|')})`).test(head0));
    const hasType = /(schularbeit|test|prufung|lzk|lernzielkontrolle)/.test(head0), hasDate = /\d{1,2}\.\s?\d{1,2}\.|\d{1,2}\.?\s*(jaenner|januar|februar|feber|marz|maerz|april|mai|juni|juli|august|september|oktober|november|dezember)/.test(head0);
    if ((hasSubj || hasType) && (hasDate || (hasType && hasSubj) || /findet|statt|termin/.test(head0))) {
      if (!line.includes(':')) continue;
      line = line.split(':').slice(1).join(':').trim();
      if (!line) continue;
    }
    if (/:/.test(line)) { const [head, ...rest] = line.split(':'); if (rest.join(':').trim()) { if (!/s\.\s*\d|seite/i.test(head)) line = rest.join(':').trim(); } else continue; }
    if (/(^|\s)(s\.|seite|seiten|buch|ab|arbeitsheft|ah)\s*\d/i.test(line) || /\bs\.\s*\d+/i.test(line)) { out.note.push(line); continue; }
    for (let part of line.split(/[,;]|\s+[–-]\s+/)) {
      part = part.replace(/\(.*?\)/g, '').replace(/\d{1,2}\.\s?\d{1,2}\.(\s?\d{2,4})?/g, '').replace(/[.!?]+$/, '').trim();
      const n = normT(part).replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
      if (n.length < 3 || n.length > 60 || junk.test(n) || /^\d+$/.test(n)) continue;
      if (Object.keys(SUBJECTS).some(k => new RegExp(`^(${[SUBJ_ALIAS[k], normT(SUBJECTS[k].name)].filter(Boolean).join('|')})( ?(schularbeit|test|sa))?$`).test(n))) continue;
      if (/^(schularbeit|test|sa|prufung)\b/.test(n) && n.split(' ').length <= 4) continue;
      if (!out.topics.some(x => normT(x) === normT(part))) out.topics.push(part);
    }
  }
  out.topics = out.topics.slice(0, 15);
  return out;
}
function stoffModal(initial, apply) {
  modal(`<h2>📋 Stoffzettel</h2>
    <p class="muted small" style="margin-top:-6px">Prüf kurz den Text – du kannst ihn hier noch ändern. Danach erkennt die Lernbox Fach, Datum und Themen.<br>📱 Tipp am iPad: ins Feld tippen → <b>„Text scannen“</b> – liest auch Handschrift.</p>
    <textarea class="input" id="stoffTxt" rows="9" placeholder="z. B.&#10;Bio-Test am 15.12.&#10;Stoff: Zelle, Mitose, Fotosynthese&#10;Buch S. 40–58">${esc(initial)}</textarea>
    <div class="row" style="margin-top:12px"><button type="button" class="btn ghost" data-close>Abbrechen</button><button type="button" class="btn primary" id="stoffGo">Übernehmen</button></div>`,
  (m, close) => { $('#stoffGo', m).addEventListener('click', () => { const v = $('#stoffTxt', m).value; close(); apply(parseStoff(v)); }); });
}
async function stoffPhoto(files, apply) {
  const url = URL.createObjectURL(files[0]);
  const closeWait = modal(`<div class="center"><img class="preview-img" src="${url}" alt="" style="max-height:200px"><div class="spinner"></div><b id="ocrStat">Bild wird vorbereitet …</b>
    <div class="progress" style="max-width:280px;margin:14px auto"><i id="ocrBar" style="width:0"></i></div><p class="muted small">Die Texterkennung läuft auf dem Gerät – das Foto wird nirgends hochgeladen.</p></div>`);
  try {
    const res = await recognizeMany(files, 'deu', (msg, p) => { const st = $('#ocrStat'), bar = $('#ocrBar'); if (st) st.textContent = msg; if (bar) bar.style.width = Math.round(p * 100) + '%'; });
    closeWait();
    const errs = res.filter(r => r.error);
    if (errs.length === res.length) throw new Error(errs[0].error);
    const text = res.map(r => r.text).filter(Boolean).join('\n\n');
    if (!text.trim()) return unreadableHint();
    stoffModal(text.trim(), apply);
    if (res.some(r => !r.error && looksUnreadable(r))) toast('⚠️ Ein Foto war schlecht lesbar – prüf den Text oder nutze im Feld „Text scannen“.', 5000);
  } catch (e) { closeWait(); ocrErrorModal(e); }
  finally { URL.revokeObjectURL(url); }
}

/* ========== Noten: Was brauche ich noch? & Zeugnis-Prognose ========== */
// schlechteste Note, die bei der nächsten Arbeit (Gewicht w) noch reicht, damit der Schnitt unter ziel + 0,5 bleibt
function neededGrade(gs, ziel, w) {
  const W = gs.reduce((n, g) => n + (g.weight || 1), 0), sum = gs.reduce((n, g) => n + g.grade * (g.weight || 1), 0);
  let ok = null;
  for (let g = 1; g <= 5; g++) if ((sum + g * w) / (W + w) < ziel + 0.5) ok = g;
  return ok;
}
function forecastOf(gs) {
  const a = avgOf(gs);
  if (a === null) return null;
  const frac = a - Math.floor(a), base = Math.min(5, Math.max(1, Math.round(a)));
  const close = frac >= 0.35 && frac <= 0.65 && a < 5;
  const sorted = gs.slice().sort((x, y) => (x.date || '').localeCompare(y.date || ''));
  const last2 = sorted.slice(-2), before = sorted.slice(0, -2);
  const trend = before.length && last2.length ? avgOf(last2) - avgOf(before) : 0;
  return { a, grade: base, close, between: close ? [Math.floor(a), Math.floor(a) + 1] : null, trend, risk5: a > 4.3 };
}
function forecastHTMLGrades(subs, bySub) {
  if (!subs.length) return '';
  const rows = subs.map(k => {
    const f = forecastOf(bySub[k]), s = SUBJECTS[k], ex = upcomingExams().find(e => e.subject === k);
    const trend = f.trend <= -0.4 ? '<span title="wird besser" style="color:#16a34a">↗</span>' : f.trend >= 0.4 ? '<span title="wird schlechter" style="color:#e5484d">↘</span>' : '';
    const what = f.risk5 ? '⚠️ Gefahr Nicht genügend' : f.close ? `knapp zwischen ${f.between[0]} und ${f.between[1]}` : NOTE_NAMEN[f.grade];
    return `<div><span>${s.icon} ${esc(s.name)} ${trend}<span class="muted small" style="display:block">${what}${ex ? ` · nächste ${esc(EXAM_TYPES[ex.type] || 'Arbeit')} ${countdown(computePlan(ex).daysLeft)}` : ''}</span></span>
      <span class="row" style="gap:8px"><span class="grade-chip n${f.grade}">${f.close ? f.between.join('/') : f.grade}</span><button class="btn small" data-act="gradeNeed" data-subject="${k}">🎯</button></span></div>`;
  }).join('');
  return `<h3 class="section-title">🔮 Zeugnis-Prognose</h3><div class="list">${rows}</div>
    <p class="muted small">Tippe auf 🎯, um zu sehen, welche Note du bei der nächsten Arbeit brauchst. ↗ = zuletzt besser, ↘ = zuletzt schlechter.</p>`;
}
A.gradeNeed = el => {
  const k = el.dataset.subject, gs = data.grades.filter(g => g.subject === k), s = SUBJECTS[k];
  const f = forecastOf(gs);
  // Vorschlag: bei „knapp“ die bessere der beiden Noten, sonst eine Note besser als jetzt
  let ziel = Math.max(1, Math.min(4, f?.close ? Math.floor(f.a) : (f?.grade || 4) - 1)), kind = upcomingExams().find(e => e.subject === k)?.type === 'test' ? 'test' : 'sa';
  const close = modal(`<h2>🎯 ${s.icon} ${esc(s.name)}</h2><div id="needBox"></div><div class="footer-actions"><button class="btn primary" data-close>Alles klar</button></div>`, m => {
    const draw = () => {
      const w = GRADE_KINDS[kind][1], g = neededGrade(gs, ziel, w);
      const res = g === null ? `<div class="feedback bad">Mit einer einzigen ${GRADE_KINDS[kind][0]} geht sich ein <b>${NOTE_NAMEN[ziel]}</b> rechnerisch nicht mehr aus – auch mit einem Sehr gut nicht. Aber: Mitarbeit, Hausübungen und mündliche Prüfungen zählen auch, und die Lehrkraft sieht die Entwicklung. Dranbleiben lohnt sich!</div>`
        : g === 5 ? `<div class="feedback ok">Du stehst schon so gut, dass der Schnitt sogar mit einem Nicht genügend für <b>${NOTE_NAMEN[ziel]}</b> reichen würde. 😎 Trotzdem: Gut vorbereiten!</div>`
        : `<div class="feedback ${g >= 3 ? 'ok' : 'neutral'}">Für <b>${NOTE_NAMEN[ziel]}</b> brauchst du bei der nächsten ${GRADE_KINDS[kind][0]} mindestens ein <b>${NOTE_NAMEN[g]} (${g})</b>.</div>`;
      $('#needBox', m).innerHTML = `<p class="muted small" style="margin-top:-6px">Jetziger Schnitt: <b>Ø ${fmtAvg(f.a)}</b> aus ${plural(gs.length, 'Note', 'Noten')}</p>
        <div class="field"><label>Welche Zeugnisnote willst du?</label><div class="segmented" style="margin-top:4px">${[1, 2, 3, 4].map(n => `<button type="button" class="${n === ziel ? 'on' : ''}" data-z="${n}">${n}</button>`).join('')}</div></div>
        <div class="field"><label>Was kommt als Nächstes?</label><div class="segmented" style="margin-top:4px">${['sa', 'test', 'muendlich'].map(x => `<button type="button" class="${x === kind ? 'on' : ''}" data-k="${x}">${GRADE_KINDS[x][0].replace('Mündliche Prüfung', 'Mündlich')}</button>`).join('')}</div></div>
        ${res}<p class="muted small">Gerechnet mit dem gewichteten Schnitt deiner eingetragenen Noten. Die Zeugnisnote legt aber die Lehrkraft fest – das hier ist nur ein Richtwert.</p>`;
      m.querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', () => { ziel = +b.dataset.z; draw(); }));
      m.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { kind = b.dataset.k; draw(); }));
    };
    draw();
  });
};

/* ========== Lerntechnik-Tipps ========== */
const TIPS = [
  { id: 'verteilt', icon: '📆', title: 'Lieber verteilt als auf einmal', text: 'Wer den Stoff auf mehrere Tage verteilt, merkt ihn sich viel länger als beim Lernen am letzten Abend. Dein Lernplan macht genau das – bleib jeden Tag ein bisschen dran.' },
  { id: 'erklaeren', icon: '🗣️', title: 'Erklär es jemand anderem', text: 'Wenn ein Fach gerade schwer fällt: Erklär das Thema laut, als wärst du die Lehrerin – deinem Haustier, einer Freundin oder dem Spiegel. Wo du stockst, ist die Lücke.' },
  { id: 'selbst', icon: '💪', title: 'Erst selbst probieren', text: 'Die Erklärung ist super – aber versuch es zuerst 2 Minuten selbst. Auch ein falscher Versuch hilft dem Gehirn, sich die richtige Lösung danach besser zu merken.' },
  { id: 'pause', icon: '☕', title: 'Pause machen!', text: 'Nach 25–45 Minuten lässt die Konzentration nach. 5 Minuten aufstehen, trinken, aus dem Fenster schauen – danach geht es wieder viel besser. Der Fokus-Timer hilft dabei.', href: '#/fokus' },
  { id: 'schlaf', icon: '😴', title: 'Schlaf ist Lernzeit', text: 'Im Schlaf sortiert das Gehirn, was du tagsüber gelernt hast. Lieber jetzt schlafen gehen und morgen weitermachen – das bringt mehr als eine lange Nacht.' },
  { id: 'abend', icon: '🌙', title: 'Kurz vor dem Schlafen wiederholen', text: '5 Minuten Wiederholung am Abend wirken wie ein Speichern-Knopf. Probier die Abend-Wiederholung auf der Startseite.' },
  { id: 'fehler', icon: '💎', title: 'Fehler sind Gold wert', text: 'Jeder Fehler zeigt dir genau, was du noch üben musst. Schau dir deine Fehlerkarten an – die bringen dir am meisten.', href: '#/fehler' },
  { id: 'klein', icon: '🧩', title: 'Kleine Portionen jeden Tag', text: 'Schon 10 Minuten am Tag reichen, wenn du sie jeden Tag machst. Kleine Schritte sind leichter anzufangen als ein großer Berg.' },
  { id: 'eselsbruecke', icon: '🐴', title: 'Bau dir eine Eselsbrücke', text: 'Eine Karte will einfach nicht sitzen? Denk dir einen lustigen Satz, ein Bild oder einen Reim dazu aus – je verrückter, desto besser. Du kannst Eselsbrücken direkt bei der Karte speichern.' },
  { id: 'abrufen', icon: '🎯', title: 'Abfragen statt nur Lesen', text: 'Durchlesen fühlt sich gut an, bringt aber wenig. Sich selbst abfragen – so wie in der Lernbox – ist eine der wirksamsten Lernmethoden überhaupt.' },
  { id: 'handy', icon: '📵', title: 'Ablenkungen weg', text: 'Benachrichtigungen aus, andere Apps zu. Schon ein kurzer Blick aufs Handy kostet viel Konzentration. Mit dem Fokus-Timer gibt es dafür sogar doppelte Münzen.', href: '#/fokus' },
  { id: 'laut', icon: '🔊', title: 'Vokabeln laut sprechen', text: 'Sprich Vokabeln laut aus und hör sie dir an. Was du hörst, sprichst und schreibst, bleibt dreifach im Kopf.' },
  { id: 'mischen', icon: '🔀', title: 'Themen mischen', text: 'Statt 30 Aufgaben vom gleichen Typ: Mische verschiedene Themen. Das ist anstrengender, aber genau so ist es auch bei der Schularbeit.' },
  { id: 'bilder', icon: '🖼️', title: 'Mach dir ein Bild', text: 'Zeichne Skizzen, Mindmaps oder Zeitleisten. Bilder merkt sich das Gehirn leichter als reinen Text – besonders in Bio und Geschichte.' },
  { id: 'start', icon: '🚀', title: 'Mit dem Leichtesten anfangen', text: 'Keine Lust? Fang mit 5 leichten Karten an. Wenn du einmal angefangen hast, geht der Rest fast von selbst.' },
  { id: 'belohnen', icon: '🎁', title: 'Belohn dich', text: 'Tagesziel geschafft? Gönn dir etwas – eine Folge deiner Serie, ein Spiel mit deinem Haustier oder einfach einen Snack. Das Gehirn lernt, dass Lernen sich lohnt.' },
];
// Welcher Tipp passt gerade? Zuerst passende (je nach Lernverhalten), sonst einer zum Durchwechseln
function tipForToday() {
  const t = todayStr(), seen = data.settings.tipsSeen || {}, h = new Date().getHours();
  if (seen._today === t) return null; // heute schon gelesen
  const recent = id => seen[id] && seen[id] > addDays(t, -10);
  const week = sumDays(Array.from({ length: 7 }, (_, i) => addDays(t, -i)));
  const today = dayData(t), ctx = [];
  if (upcomingExams().some(e => { const p = computePlan(e); return p.daysLeft <= 2 && p.unseen > 15; })) ctx.push('verteilt');
  if (Object.entries(week.s).some(([, v]) => v.a >= 15 && v.c / v.a < 0.6)) ctx.push('erklaeren');
  if ((data.stats.mathHelped || 0) >= 10 && data.stats.mathHelped / Math.max(1, data.stats.mathCorrect) > 0.5) ctx.push('selbst');
  if (today.t > 45 * 60) ctx.push('pause');
  if (h >= 22 && today.a > 0) ctx.push('schlaf');
  if (h >= 18 && today.a > 0 && !data.eveningDone?.[t]) ctx.push('abend');
  if (data.cards.filter(isErrorCard).length > 15) ctx.push('fehler');
  if (!currentStreak() && Object.keys(data.stats.days).length > 3) ctx.push('klein');
  if (data.cards.some(c => (c.wrong || 0) >= 3 && !c.memo)) ctx.push('eselsbruecke');
  const pick = ctx.find(id => !recent(id));
  if (pick) return TIPS.find(x => x.id === pick);
  const general = TIPS.filter(x => !recent(x.id));
  if (!general.length) return null;
  const n = Math.floor(new Date(t + 'T12:00').getTime() / 864e5);
  return n % 2 ? null : general[n % general.length]; // allgemeine Tipps nur jeden 2. Tag
}
function tipHTML() {
  const tip = tipForToday();
  return tip ? `<div class="tip-card"><span class="tip-ico">${tip.icon}</span><div style="flex:1"><b>💡 Lerntipp: ${esc(tip.title)}</b><div class="small">${esc(tip.text)}</div>
    <div class="row" style="gap:8px;margin-top:8px">${tip.href ? `<a class="btn small primary" href="${tip.href}">Ausprobieren</a>` : ''}<button class="btn small" data-act="tipOk" data-id="${tip.id}">👍 Verstanden</button></div></div></div>` : '';
}
A.tipOk = el => { data.settings.tipsSeen = { ...(data.settings.tipsSeen || {}), [el.dataset.id]: todayStr(), _today: todayStr() }; save(); el.closest('.tip-card')?.remove(); };
function renderTips() {
  setHeader('Lerntipps', '#/einstellungen');
  view.innerHTML = `<p class="muted small">So lernst du schlauer statt länger – die Lernbox zeigt dir auf der Startseite immer wieder einen Tipp, der gerade zu dir passt.</p>
    <div class="stack">${TIPS.map(x => `<div class="card"><b>${x.icon} ${esc(x.title)}</b><p class="small" style="margin:6px 0 0">${esc(x.text)}</p></div>`).join('')}</div>`;
}

/* ========== Unterlagen fotografieren → Lernkarten (Buch, Heft, Arbeitsblatt) ========== */
function untTarget(target) {
  if (target?.startsWith('fach:')) { const k = target.slice(5); return SUBJECTS[k] ? { subject: k, exam: null, title: SUBJECTS[k].name, back: '#/fach/' + k } : null; }
  const e = examById(target);
  return e && SUBJECTS[e.subject] ? { subject: e.subject, exam: e, title: examTitle(e) + ' · ' + fmtDay(e.date), back: '#/plan' } : null;
}
function startUnterlagen(target) {
  const t = untTarget(target);
  if (!t) return go('#/plan');
  setHeader('Unterlagen', t.back, SUBJECTS[t.subject].color);
  S = { kind: 'unterlagen', target, ...t, pages: [], removed: new Set(), edits: {}, math: null, only: true };
  renderUnterlagen();
}
// Karten aus allen Seiten; Bearbeitungen/Löschungen hängen am ursprünglichen Fragetext
function untResult() {
  // schlecht lesbare Seiten (Wortsalat) nicht verwenden – außer sie wurden mit „Text“ korrigiert
  const text = S.pages.filter(p => !p.busy && !p.bad).map(p => p.text || '').join('\n\n');
  const r = makeCards(text, { foreign: !!SUBJECTS[S.subject].foreign });
  if (uebOf(S.subject).length) {
    const found = S.subject === 'mathe' ? mathTopicsIn(text, MATH_SYN) : mathTopicsIn(text, Object.fromEntries(uebOf(S.subject).map(t => [t.id, t.syn])), 2);
    S.mathFound = found;
    if (S.math === null && !S.pages.some(p => p.busy)) S.math = new Set(found);
  }
  return { mode: r.mode, list: r.cards.map(([f, b]) => ({ key: f, f: S.edits[f]?.[0] ?? f, b: S.edits[f]?.[1] ?? b })).filter(c => !S.removed.has(c.key)) };
}
function renderUnterlagen() {
  const busy = S.pages.some(p => p.busy), r = S.pages.length ? untResult() : null, s = SUBJECTS[S.subject];
  const pages = S.pages.map((p, i) => `<div class="unt-page"><span>📄 Seite ${i + 1}</span>
    <span class="muted small" id="untSt${i}" style="flex:1">${p.busy ? esc(p.status) : p.error ? '⚠️ ' + esc(p.error) : (p.text || '').trim() ? `${(p.text.match(/\S+/g) || []).length} Wörter erkannt${p.bad ? ' · ⚠️ schlecht lesbar, wird nicht verwendet. Handschrift? Dann „✍️ Mit Kamera scannen“ – oder mit „Text“ korrigieren' : ''}` : 'kein Text erkannt – Handschrift? Dann „✍️ Mit Kamera scannen“'}</span>
    ${p.busy ? '<span class="spinner small"></span>' : `<button class="btn small" data-act="untView" data-i="${i}">Text</button><button class="btn small danger" data-act="untDel" data-i="${i}">✕</button>`}</div>`).join('');
  const mathChips = uebOf(S.subject).length && r ? `<h3 class="section-title">🧮 ${S.subject === 'mathe' ? 'Rechenübungen' : 'Übungen'} dazu</h3>
    <div class="tchips" style="margin-top:0">${uebOf(S.subject).filter(t => (S.mathFound || []).includes(t.id) || S.math?.has(t.id)).map(t => `<button class="tchip ${S.math?.has(t.id) ? 'on' : ''}" data-act="untMath" data-id="${t.id}">${t.icon} ${t.name.replace('­', '')}</button>`).join('') || '<span class="muted small">In den Unterlagen wurde keine passende Übung erkannt – mit „＋ andere“ kannst du welche wählen.</span>'}
    <button class="tchip" data-act="untMathAll">＋ andere</button></div>` : '';
  const preview = r ? `<h3 class="section-title">✨ ${plural(r.list.length, 'Frage', 'Fragen')} erstellt${r.mode === 'vokabel' ? ' (Vokabeln)' : ''}</h3>
    ${mathChips}
    ${S.exam ? `<label class="li check card" style="margin:10px 0;display:flex;gap:12px;align-items:center"><span style="flex:1"><b>Nur aus meinen Unterlagen lernen</b><br><span class="muted small">Lehrplan- und andere Karten fallen aus dem Lernplan dieser ${esc(EXAM_TYPES[S.exam.type] || 'Schularbeit')} – sie bleiben aber gespeichert.</span></span><input type="checkbox" id="untOnly" ${S.only ? 'checked' : ''}></label>` : ''}
    ${busy ? '<p class="muted small">⏳ Weitere Seiten werden noch gelesen …</p>' : ''}
    <div class="unt-cards">${r.list.map(c => `<div class="unt-card"><button class="unt-q" data-act="untEdit" data-k="${esc(c.key)}"><span>${esc(c.f)}</span><b>${esc(c.b)}</b></button><button class="unt-x" data-act="untRm" data-k="${esc(c.key)}" aria-label="Frage löschen">✕</button></div>`).join('')
      || '<div class="card muted small">Aus diesem Text konnten keine Fragen gemacht werden. Tipp: Seite gerade und mit gutem Licht fotografieren – oder mit „Text“ nachsehen, was erkannt wurde.</div>'}</div>
    <p class="muted small">Tippfehler vom Foto? Tippe auf eine Frage, um sie zu korrigieren. Unpassende Fragen löschst du mit ✕.</p>
    <div class="sticky-save"><button class="btn primary" data-act="untSave" ${busy || !(r.list.length || S.math?.size) ? 'disabled' : ''}>${busy ? 'Bitte warten …' : `Speichern & lernen (${r.list.length})`}</button></div>` : '';
  view.innerHTML = `<div class="card"><b>📸 ${esc(S.title)}</b><p class="small" style="margin:6px 0 0">Fotografiere die Buchseiten, deine Mitschrift oder Arbeitsblätter – genau den Stoff, der kommt. Die Lernbox macht daraus automatisch Fragen${S.exam ? ' für deinen Lernplan' : ''}.</p></div>
    <div class="source-grid" style="margin-top:12px">
      <label class="source"><span>📷</span>Seiten fotografieren<small>auch mehrere auf einmal</small><input type="file" accept="image/*" multiple id="untImg" hidden></label>
      <button class="source" data-act="untScan"><span>✍️</span>Mit Kamera scannen<small>auch Handschrift (iPad)</small></button>
      <button class="source" data-act="untPaste"><span>📋</span>Text einfügen<small>z. B. aus einem Dokument</small></button>
      ${s.foreign ? `<button class="source" data-act="untTwo"><span>📖</span>Vokabeln: zwei Seiten<small>${esc(s.foreign)} und Deutsch getrennt fotografieren</small></button>` : ''}
    </div>
    ${pages ? `<div class="unt-pages">${pages}</div>` : `<div class="hint-box"><p>🔒 Die Fotos werden nur auf dem Gerät gelesen und nirgends hochgeladen. Gedruckte Seiten klappen mit „Seiten fotografieren“ am besten. Für <b>Handschrift</b> (Mitschrift, Heft) nimm „✍️ Mit Kamera scannen“ – das nutzt die Texterkennung des iPads.</p></div>`}
    ${preview}`;
  $('#untImg').addEventListener('change', ev => { const files = [...ev.target.files]; ev.target.value = ''; if (files.length) untOCR(files); });
  $('#untOnly')?.addEventListener('change', ev => { S.only = ev.target.checked; });
}
async function untOCR(files) {
  const session = S, lang = SUBJECTS[S.subject].lang || 'deu';
  const pgs = files.map(f => ({ file: f, busy: true, status: 'wartet …', text: '' }));
  S.pages.push(...pgs); renderUnterlagen();
  for (const p of pgs) {
    if (S !== session) return;
    try {
      p.text = await recognizeImage(p.file, lang, (msg, pr) => {
        p.status = `${msg} ${Math.round(pr * 100)} %`;
        const el = document.getElementById('untSt' + session.pages.indexOf(p)); if (el) el.textContent = p.status;
      });
      p.bad = looksUnreadable(lastOCR);
      // Vokabeltabelle aus dem Buch: nur Wort und Übersetzung übernehmen, Beispielsätze weglassen
      if (SUBJECTS[session.subject].foreign && lastOCR.table) { p.text = lastOCR.table; p.vocab = true; p.bad = false; }
    } catch (e) { p.error = e.message || 'Texterkennung fehlgeschlagen'; }
    p.busy = false; delete p.file;
    if (S === session) renderUnterlagen();
  }
}
A.untPaste = () => modal(`<h2>📋 Text einfügen</h2><textarea class="input" id="untTxt" rows="10" placeholder="Text aus Buch, Heft oder Arbeitsblatt …"></textarea>
  <div class="row" style="margin-top:12px"><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary" id="untTxtOk">Übernehmen</button></div>`,
  (m, close) => $('#untTxtOk', m).addEventListener('click', () => { const v = $('#untTxt', m).value.trim(); close(); if (v && S?.kind === 'unterlagen') { S.pages.push({ text: v }); renderUnterlagen(); } }));
A.untTwo = () => twoSidesModal(S.subject, pairs => { if (S?.kind === 'unterlagen') { S.pages.push({ text: pairs.map(([a, b]) => `${a} – ${b}`).join('\n'), vocab: true }); renderUnterlagen(); } });
A.untScan = () => scanModal(v => { if (S?.kind === 'unterlagen') { S.pages.push({ text: v }); renderUnterlagen(); } });
A.untView = el => {
  const p = S.pages[+el.dataset.i];
  modal(`<h2>📄 Seite ${+el.dataset.i + 1}</h2><p class="muted small" style="margin-top:-6px">So wurde der Text erkannt. Du kannst Fehler hier verbessern.</p>
    <textarea class="input" id="untTxt" rows="12">${esc(p.text || '')}</textarea>
    <div class="row" style="margin-top:12px"><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary" id="untTxtOk">Speichern</button></div>`,
  (m, close) => $('#untTxtOk', m).addEventListener('click', () => { p.text = $('#untTxt', m).value; p.bad = false; close(); renderUnterlagen(); }));
};
A.untDel = el => { S.pages.splice(+el.dataset.i, 1); S.math = null; renderUnterlagen(); };
A.untRm = el => { S.removed.add(el.dataset.k); renderUnterlagen(); };
A.untEdit = el => {
  const k = el.dataset.k, cur = untResult().list.find(c => c.key === k);
  if (!cur) return;
  modal(`<h2>Frage bearbeiten</h2><div class="field"><label>Frage (Lücke mit _____)</label><textarea class="input" id="uf" rows="3">${esc(cur.f)}</textarea></div>
    <div class="field"><label>Richtige Antwort</label><input class="input" id="ub" value="${esc(cur.b)}"></div>
    <div class="row"><button class="btn ghost" data-close>Abbrechen</button><button class="btn primary" id="uok">Speichern</button></div>`,
  (m, close) => $('#uok', m).addEventListener('click', () => { const f = $('#uf', m).value.trim(), b = $('#ub', m).value.trim(); if (f && b) S.edits[k] = [f, b]; close(); renderUnterlagen(); }));
};
A.untMath = el => { S.math = S.math || new Set(); S.math.has(el.dataset.id) ? S.math.delete(el.dataset.id) : S.math.add(el.dataset.id); renderUnterlagen(); };
A.untMathAll = () => modal(`<h2>🧮 Übungen</h2><div class="tchips">${uebOf(S.subject).map(t => `<button class="tchip ${S.math?.has(t.id) ? 'on' : ''}" data-id="${t.id}">${t.icon} ${t.name.replace('­', '')}</button>`).join('')}</div>
  <div class="footer-actions"><button class="btn primary" data-close>Fertig</button></div>`,
  (m) => m.addEventListener('click', ev => { const b = ev.target.closest('[data-id]'); if (!b) return; S.math = S.math || new Set(); S.math.has(b.dataset.id) ? S.math.delete(b.dataset.id) : S.math.add(b.dataset.id); b.classList.toggle('on'); renderUnterlagen(); }));
A.untSave = () => {
  if (S?.kind !== 'unterlagen' || S.pages.some(p => p.busy)) return;
  const r = untResult(), { subject, exam } = S;
  let deck = null;
  if (r.list.length) {
    const n = data.decks.filter(d => d.photos && (exam ? d.examId === exam.id : d.subject === subject && !d.examId)).length;
    deck = { id: uid(), subject, name: `📸 ${exam ? examTitle(exam) + ' ' + fmtDay(exam.date) : 'Unterlagen ' + fmtDay(todayStr())}${n ? ` (Teil ${n + 1})` : ''}`, type: r.mode, dir: 'vor', created: Date.now(), photos: true, examId: exam?.id || null };
    data.decks.push(deck);
    for (const c of r.list) data.cards.push(newCard(deck.id, c.f, c.b, uid()));
    data.stats.photoImports = (data.stats.photoImports || 0) + 1;
  }
  if (exam) {
    const only = S.only, mt = [...(S.math || [])];
    const keep = only ? exam.deckIds.filter(id => deckById(id)?.photos) : exam.deckIds;
    exam.deckIds = [...new Set([...keep, ...(deck ? [deck.id] : [])])];
    if (uebOf(subject).length) exam.topics = only && mt.length ? mt : [...new Set([...(exam.topics || []), ...mt])];
    else if (only) exam.topics = [];
    exam.upd = Date.now();
    if (deck) for (const c of cardsOfDeck(deck.id)) capDueForExams(c);
  }
  const b = checkBadges(); save(); handleEvents({ badges: b });
  toast(`📸 ${plural(r.list.length, 'Frage', 'Fragen')} gespeichert${exam ? ' – der Lernplan ist angepasst' : ''}`, 3500);
  go(exam ? '#/plan' : deck ? '#/stapel/' + deck.id : '#/fach/' + subject);
};

/* ---------- Statistik ---------- */
let statRange = 7; // 7, 30 oder 0 (= gesamt)
const WD = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
const dayLabel = d => { const x = new Date(d + 'T12:00'); return `${WD[x.getDay()]} ${x.getDate()}.${x.getMonth() + 1}.`; };
const fmtTime = s => { const m = Math.round(s / 60); return m < 60 ? `${m} Min.` : `${Math.floor(m / 60)} Std. ${m % 60} Min.`; };
const pct = (a, b) => (b ? Math.round(a / b * 100) : 0);

// Tageswerte: Verlauf (genau) oder – für ältere Tage – nur die Anzahl
function dayData(d) {
  const h = data.history[d];
  if (h) return { a: h.a, c: h.c, t: h.t, s: h.s || {}, exact: true };
  const n = data.stats.days[d] || 0;
  return { a: n, c: null, t: 0, s: {}, exact: false };
}
function rangeDays(n) {
  if (n) return Array.from({ length: n }, (_, i) => addDays(todayStr(), i - n + 1));
  const all = [...new Set([...Object.keys(data.stats.days), ...Object.keys(data.history)])].sort();
  return all.length ? Array.from({ length: Math.max(1, daysBetweenStr(all[0], todayStr()) + 1) }, (_, i) => addDays(all[0], i)) : [todayStr()];
}
const daysBetweenStr = (a, b) => Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5);
function sumDays(days) {
  const o = { a: 0, c: 0, cKnown: 0, aKnown: 0, t: 0, active: 0, s: {} };
  for (const d of days) {
    const x = dayData(d);
    o.a += x.a; o.t += x.t; if (x.a) o.active++;
    if (x.exact) { o.aKnown += x.a; o.c += x.c; }
    for (const [k, v] of Object.entries(x.s)) { const t = o.s[k] = o.s[k] || { a: 0, c: 0, t: 0 }; t.a += v.a; t.c += v.c; t.t += v.t; }
  }
  return o;
}

function renderAchievements() {
  setHeader('Statistik');
  const st = data.stats, lv = levelInfo(totalXP()), streak = currentStreak();
  checkChallengeRewards();
  const days = rangeDays(statRange), sum = sumDays(days);
  const prev = statRange ? sumDays(rangeDays(statRange * 2).slice(0, statRange)) : null;
  const trend = prev && prev.a ? Math.round((sum.a - prev.a) / prev.a * 100) : null;
  const rangeName = statRange === 7 ? 'letzte 7 Tage' : statRange === 30 ? 'letzte 30 Tage' : 'gesamt';
  const accText = sum.aKnown ? `${pct(sum.c, sum.aKnown)} %` : '–';

  view.innerHTML = `
    <div class="card level-card"><div class="level-num">${lv.level}</div><div style="flex:1">
      <h2 style="margin:0">Level ${lv.level}</h2><div class="muted small">${totalXP()} XP · noch ${lv.to - totalXP()} XP bis Level ${lv.level + 1} · 🔥 ${plural(streak, 'Tag', 'Tage')} (Rekord ${st.bestStreak})</div>
      <div class="bar" style="height:10px"><i style="width:${Math.round(lv.progress * 100)}%;background:linear-gradient(90deg,#f59e0b,#ef4444)"></i></div></div></div>

    <div class="segmented" style="margin-top:16px">${[[7, '7 Tage'], [30, '30 Tage'], [0, 'Gesamt']].map(([v, l]) =>
      `<button data-act="statRange" data-v="${v}" class="${statRange === v ? 'on' : ''}">${l}</button>`).join('')}</div>
    <div class="kpis">
      <div class="stat"><b>${sum.a}</b><span>Antworten${trend !== null ? `<br><em class="${trend >= 0 ? 'up' : 'down'}">${trend >= 0 ? '▲' : '▼'} ${Math.abs(trend)} % zum Zeitraum davor</em>` : ''}</span></div>
      <div class="stat"><b>${accText}</b><span>richtig</span></div>
      <div class="stat"><b>${sum.t ? fmtTime(sum.t) : '–'}</b><span>Lernzeit (geschätzt)</span></div>
      <div class="stat"><b>${sum.active}</b><span>${sum.active === 1 ? 'Lerntag' : 'Lerntage'}${statRange ? ` von ${statRange}` : ''}</span></div>
    </div>

    <h3 class="section-title">Verlauf · ${rangeName}</h3>
    <div class="card">${historyChart(days.slice(-Math.min(days.length, statRange || 30)))}</div>

    <h3 class="section-title">Lernkalender</h3>
    <div class="card">${heatmap()}</div>

    <h3 class="section-title">Fächer · ${rangeName}</h3>
    <div class="card">${subjectTable(sum)}</div>

    <h3 class="section-title">Lernstand der Karten</h3>
    <div class="card">${masteryHTML()}</div>

    <h3 class="section-title">Wiederholungen in den nächsten 7 Tagen</h3>
    <div class="card">${forecastHTML()}</div>

    ${recordsHTML()}
    <h3 class="section-title">Diese Woche</h3>${challengesHTML(false)}
    ${testsHTML()}
    ${hardCardsHTML()}
    ${examReadyHTML()}
    ${mathStatsHTML()}

    <div class="stack" style="margin-top:18px"><a class="btn" href="#/bericht">📤 Wochenbericht teilen</a><a class="btn" href="#/fehler">🔁 Fehlertraining</a></div>
    <h3 class="section-title">Abzeichen (${Object.keys(data.badges).length}/${BADGES.length})</h3>
    <div class="badges">${BADGES.map(b => `<div class="badge ${data.badges[b.id] ? '' : 'locked'}"><div class="i">${b.icon}</div><b>${b.name}</b><span>${b.desc}</span></div>`).join('')}</div>`;
}
A.statRange = el => { statRange = +el.dataset.v; renderAchievements(); };

// Säulen pro Tag: richtig (grün) / falsch (rot), ältere Tage ohne Aufteilung grau, Linie = Tagesziel
function historyChart(days) {
  const goal = goalToday();
  const vals = days.map(d => ({ d, ...dayData(d) }));
  const max = Math.max(goal, ...vals.map(v => v.a), 1);
  const H = 120;
  const few = days.length <= 14;
  const cols = vals.map(v => {
    const tip = v.a ? `${dayLabel(v.d)}: ${v.a} Antworten${v.exact ? `, ${v.c} richtig (${pct(v.c, v.a)} %)` : ''}${v.t ? `, ${fmtTime(v.t)}` : ''}` : `${dayLabel(v.d)}: nicht gelernt`;
    const hOk = v.exact ? v.c / max * H : 0, hBad = v.exact ? (v.a - v.c) / max * H : 0, hUnk = v.exact ? 0 : v.a / max * H;
    const x = new Date(v.d + 'T12:00');
    return `<div class="hcol" data-tip="${esc(tip)}"><div class="hstack" style="height:${H}px">
        ${hUnk ? `<i class="unk" style="height:${hUnk}px"></i>` : ''}${hBad ? `<i class="bad" style="height:${hBad}px"></i>` : ''}${hOk ? `<i class="ok" style="height:${hOk}px"></i>` : ''}</div>
      <span>${few ? WD[x.getDay()] : (x.getDate() === 1 || x.getDay() === 1 ? x.getDate() + '.' : '')}</span></div>`;
  }).join('');
  return `<div class="hchart"><div class="goal-line" style="bottom:${goal / max * H + 18}px"><span>Ziel ${goal}</span></div>${cols}</div>
    <div class="legend"><span><i class="ok"></i>richtig</span><span><i class="bad"></i>falsch</span>${vals.some(v => !v.exact && v.a) ? '<span><i class="unk"></i>ohne Aufteilung (ältere Tage)</span>' : ''}<span class="muted">Tippe auf eine Säule für Details</span></div>`;
}

// Kalender der letzten 16 Wochen (Montag oben), Farbe = Anzahl Antworten
function heatmap() {
  const weeks = 16, today = todayStr();
  const wdToday = (new Date(today + 'T12:00').getDay() + 6) % 7; // 0 = Montag
  const start = addDays(today, -(weeks - 1) * 7 - wdToday);
  const goal = goalToday();
  const level = n => (!n ? 0 : n < goal * 0.25 ? 1 : n < goal * 0.6 ? 2 : n < goal ? 3 : 4);
  let cells = '', total = 0, activeDays = 0;
  for (let w = 0; w < weeks; w++) {
    cells += '<div class="hm-week">';
    for (let d = 0; d < 7; d++) {
      const day = addDays(start, w * 7 + d);
      if (day > today) { cells += '<i class="hm-cell future"></i>'; continue; }
      const n = dayData(day).a; total += n; if (n) activeDays++;
      cells += `<i class="hm-cell l${level(n)}" data-tip="${esc(`${dayLabel(day)}: ${n ? plural(n, 'Antwort', 'Antworten') : 'nicht gelernt'}`)}"></i>`;
    }
    cells += '</div>';
  }
  return `<div class="hm"><div class="hm-days"><span>Mo</span><span></span><span>Mi</span><span></span><span>Fr</span><span></span><span>So</span></div><div class="hm-grid">${cells}</div></div>
    <div class="legend"><span class="muted">weniger</span>${[0, 1, 2, 3, 4].map(l => `<i class="hm-cell l${l}"></i>`).join('')}<span class="muted">mehr</span>
      <span class="muted" style="margin-left:auto">${activeDays} Lerntage · ${total} Antworten in 16 Wochen</span></div>`;
}

// Pro Fach: Antworten, Trefferquote, Lernzeit, dazu Karten und „sicher“-Anteil
function subjectTable(sum) {
  const keys = [...new Set([...activeKeys(), ...Object.keys(sum.s)])].filter(k => SUBJECTS[k]);
  const rows = keys.map(k => {
    const s = sum.s[k] || { a: 0, c: 0, t: 0 };
    const cards = cardsOfSubject(k), sure = cards.filter(c => (c.box || 0) >= 4).length;
    return { k, sub: SUBJECTS[k], ...s, cards: cards.length, sure };
  }).filter(r => r.a || r.cards).sort((x, y) => y.a - x.a || y.cards - x.cards);
  if (!rows.length) return '<p class="muted small" style="margin:0">Noch keine Daten.</p>';
  const maxA = Math.max(1, ...rows.map(r => r.a));
  return `<div class="subj-stats">${rows.map(r => `<div class="ss-row" data-tip="${esc(`${r.sub.name}: ${r.a} Antworten, ${r.a ? pct(r.c, r.a) + ' % richtig' : 'noch keine'}, ${fmtTime(r.t)} · ${r.sure} von ${r.cards} Karten sicher`)}">
      <div class="ss-name">${r.sub.icon} ${esc(r.sub.name)}</div>
      <div class="ss-bar"><i style="width:${r.a / maxA * 100}%;background:${r.sub.color}"></i></div>
      <div class="ss-num"><b>${r.a}</b> <span class="muted">· ${r.a ? pct(r.c, r.a) + ' %' : '–'} · ${r.t ? fmtTime(r.t) : '0 Min.'}</span></div></div>`).join('')}</div>
    <p class="muted small" style="margin:8px 0 0">Balken = Anzahl Antworten · dahinter: richtig in % · Lernzeit</p>`;
}

// Karten nach Lernstand: neu / in Arbeit / gut / sicher – gesamt und pro Fach
function masteryHTML() {
  const groups = [['neu', c => !c.seen], ['in Arbeit', c => c.seen && (c.box || 0) < 2], ['gut', c => (c.box || 0) >= 2 && (c.box || 0) < 4], ['sicher', c => (c.box || 0) >= 4]];
  const bar = cards => {
    const n = cards.length || 1, counts = groups.map(([, f]) => cards.filter(f).length);
    return { counts, html: `<div class="mbar ms">${counts.map((c, i) => `<i class="m${i}" style="width:${c / n * 100}%"></i>`).join('')}</div>` };
  };
  const keys = activeKeys().filter(k => cardsOfSubject(k).length);
  if (!keys.length) return '<p class="muted small" style="margin:0">Noch keine Karten.</p>';
  const all = bar(data.cards.filter(c => keys.some(k => deckById(c.deckId)?.subject === k)));
  return `<div class="ms-total">${groups.map(([l], i) => `<div><b>${all.counts[i]}</b><span><i class="dot m${i}"></i>${l}</span></div>`).join('')}</div>
    ${all.html}
    <div style="margin-top:12px">${keys.map(k => { const b = bar(cardsOfSubject(k)); return `<div class="mrow" data-tip="${esc(`${SUBJECTS[k].name}: ${groups.map(([l], i) => `${b.counts[i]} ${l}`).join(', ')}`)}"><div class="mhead"><span>${SUBJECTS[k].icon} ${esc(SUBJECTS[k].name)}</span><span class="muted small">${b.counts[3]} von ${b.counts.reduce((x, y) => x + y, 0)} sicher</span></div>${b.html}</div>`; }).join('')}</div>
    <p class="muted small" style="margin:10px 0 0">„Gut“ = mindestens 2-mal hintereinander richtig, „sicher“ = 4-mal und öfter.</p>`;
}

// Wie viele Karten in den nächsten Tagen zur Wiederholung fällig werden
function forecastHTML() {
  const t = todayStr(), days = Array.from({ length: 7 }, (_, i) => addDays(t, i));
  const seen = data.cards.filter(c => c.seen);
  const counts = days.map((d, i) => seen.filter(c => (i === 0 ? (c.due || '') <= d : c.due === d)).length);
  const max = Math.max(1, ...counts);
  return `<div class="fc">${days.map((d, i) => `<div class="fc-col" data-tip="${esc(`${i === 0 ? 'Heute' : dayLabel(d)}: ${plural(counts[i], 'Karte', 'Karten')}`)}"><b>${counts[i]}</b><i style="height:${Math.max(3, counts[i] / max * 70)}px"></i><span>${i === 0 ? 'heute' : WD[new Date(d + 'T12:00').getDay()]}</span></div>`).join('')}</div>`;
}

// Karten, die am häufigsten falsch waren
function hardCardsHTML() {
  const hard = data.cards.filter(c => (c.wrong || 0) >= 2 && deckById(c.deckId)).sort((a, b) => b.wrong - a.wrong || (a.box || 0) - (b.box || 0)).slice(0, 8);
  if (!hard.length) return '';
  return `<h3 class="section-title">Schwierigste Karten</h3>
    <div class="list">${hard.map(c => { const d = deckById(c.deckId); return `<a class="li" href="#/stapel/${d.id}"><span style="min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(c.front)}</b><span class="muted small">${SUBJECTS[d.subject].icon} ${esc(d.name)} · ${esc(c.back).slice(0, 60)}</span></span><span class="wrong-pill">${c.wrong}× falsch</span></a>`; }).join('')}</div>
    <p class="muted small">Tipp: Genau diese Karten lohnt es sich, extra zu wiederholen.</p>`;
}

// Schularbeiten: wie viel ist schon gelernt?
function examReadyHTML() {
  const ex = upcomingExams();
  if (!ex.length) return '';
  return `<h3 class="section-title">Bereit für die Schularbeiten?</h3>
    <div class="card">${ex.map(e => { const p = computePlan(e), n = p.cards.length, s = SUBJECTS[e.subject];
      return `<div class="mrow"><div class="mhead"><span>${s.icon} ${esc(examTitle(e))} · ${fmtDay(e.date)}</span><span class="muted small">${n ? pct(p.learned, n) + ' % gut gelernt' : 'nur Mathe-Übungen'} · ${countdown(p.daysLeft)}</span></div>
        ${n ? `<div class="mbar"><i style="width:${pct(p.learned, n)}%;background:${s.color}"></i></div>` : ''}</div>`; }).join('')}</div>`;
}

// Kleine Erklär-Blase beim Antippen/Überfahren von Diagrammteilen (funktioniert auch am iPad)
(() => {
  let tipEl = null, timer;
  const hide = () => { tipEl?.remove(); tipEl = null; };
  const show = el => {
    hide();
    tipEl = document.createElement('div'); tipEl.className = 'tip'; tipEl.textContent = el.dataset.tip;
    document.body.appendChild(tipEl);
    const r = el.getBoundingClientRect(), w = tipEl.offsetWidth;
    tipEl.style.left = Math.max(8, Math.min(window.innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px';
    tipEl.style.top = Math.max(8, r.top - tipEl.offsetHeight - 8) + 'px';
    clearTimeout(timer); timer = setTimeout(hide, 3000);
  };
  document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') { const el = e.target.closest('[data-tip]'); if (el) show(el); else hide(); } });
  document.addEventListener('click', e => { const el = e.target.closest('[data-tip]'); if (el && !e.target.closest('a,button')) show(el); });
  window.addEventListener('scroll', hide, { passive: true });
})();

/* ---------- Einstellungen ---------- */
function renderSettings() {
  setHeader('Mehr');
  const s = data.settings;
  view.innerHTML = `
    <h3 class="section-title" style="margin-top:8px">Profil</h3>
    <div class="card"><div class="field"><label>Dein Name</label><input class="input" id="setName" value="${esc(s.name)}" placeholder="Wie soll die App dich nennen?" maxlength="30"></div>
      <p class="muted small" style="margin:0">🎯 Das Tagesziel legt die App jeden Morgen automatisch fest – je nachdem, wie viel gerade ansteht (fällige Wiederholungen, Lernplan, nahe Schularbeiten). Heute: <b>${goalToday()} richtige Antworten</b> – falsche Antworten zählen nicht.</p></div>
    <h3 class="section-title">Sicherung</h3>
    <p class="muted small" style="margin-top:0">Alle Karten sind nur auf diesem Gerät gespeichert. Mach ab und zu eine Sicherung – damit kannst du sie auch auf ein anderes Gerät übertragen.${s.lastBackup ? ` Letzte Sicherung: ${new Date(s.lastBackup + 'T12:00').toLocaleDateString('de-AT')}.` : ''}</p>
    <div class="list">
      <button class="li" data-act="exportData"><span>💾 Sicherung speichern</span><span class="muted">›</span></button>
      <label class="li" style="cursor:pointer"><span>📂 Sicherung laden</span><span class="muted">›</span><input type="file" accept=".json,application/json" id="impFile" hidden></label>
    </div>
    <h3 class="section-title">Info</h3>
    <div class="list">
      <div><span>Karten insgesamt</span><b>${data.cards.length}</b></div>
      <div><span>Stapel</span><b>${data.decks.length}</b></div>
      <label class="li check"><span>✏️ Stift-Modus für Mathe<br><span class="muted small">Rechenblatt zum Schreiben + Antwort per Handschrift</span></span><input type="checkbox" id="setPen" ${penMode() ? 'checked' : ''}></label>
      <a class="li" href="#/haustier"><span>🐉 Lern-Haustier</span><span class="muted">›</span></a>
      <a class="li" href="#/erinnerungen"><span>🔔 Erinnerungen</span><span class="muted">${pushState().id ? 'an' : 'aus'} ›</span></a>
      <a class="li" href="#/fokus"><span>🍅 Fokus-Timer</span><span class="muted">›</span></a>
      <a class="li" href="#/tipps"><span>💡 Lerntipps</span><span class="muted">${TIPS.length} Tipps ›</span></a>
      <a class="li" href="#/beschriften"><span>🖍️ Bilder beschriften</span><span class="muted">Bio & Geschichte ›</span></a>
      ${adventInfo() ? '<a class="li" href="#/advent"><span>🎄 Adventskalender</span><span class="muted">›</span></a>' : ''}
      <a class="li" href="#/tagebuch"><span>📜 Lerntagebuch</span><span class="muted">${(data.journal || []).length} Einträge ›</span></a>
      <label class="li check"><span>🔊 Belohnungs-Töne</span><input type="checkbox" id="setSound" ${data.settings.sound !== false ? 'checked' : ''}></label>
      <a class="li" href="#/bericht"><span>📤 Wochenbericht</span><span class="muted">›</span></a>
      <a class="li" href="#/abgleich"><span>☁️ Konto</span><span class="muted">${konto() ? esc(ACCOUNTS[konto().acc].name) : 'nicht angemeldet'} ›</span></a>
      ${canSpeak() ? `<label class="li check"><span>🔊 Vokabeln automatisch vorlesen<br><span class="muted small">Beim Lernen, im Quiz und beim Schreiben</span></span><input type="checkbox" id="setSpeak" ${data.settings.autoSpeak ? 'checked' : ''}></label>` : ''}
      <a class="li" href="#/faecher"><span>📚 Fächer verwalten</span><span class="muted">${activeKeys().length} aktiv ›</span></a>
      <button class="li" data-act="installHelp"><span>📲 App auf dem Home-Bildschirm</span><span class="muted">›</span></button>
    </div>
    <div class="footer-actions"><button class="btn small danger" data-act="resetAll">Alle Daten löschen</button></div>
    <p class="center muted small">Lernbox · läuft komplett offline auf deinem Gerät</p>`;
  $('#setName').addEventListener('change', e => { s.name = e.target.value.trim(); save(); toast('Gespeichert', 1200); });
  $('#setSpeak')?.addEventListener('change', e => { data.settings.autoSpeak = e.target.checked; save(); if (e.target.checked) speak('Bonjour !', 'fr-FR'); });
  $('#setSound').addEventListener('change', e => { data.settings.sound = e.target.checked; save(); if (e.target.checked) play('ok', levelInfo(totalXP()).level); });
  $('#setPen').addEventListener('change', e => { data.settings.penMode = e.target.checked; save(); toast(`Stift-Modus ${e.target.checked ? 'an' : 'aus'}`, 1200); });
  $('#impFile').addEventListener('change', async e => {
    const f = e.target.files[0];
    if (!f) return;
    if (!confirm('Sicherung laden? Die aktuellen Daten auf diesem Gerät werden dabei ersetzt.')) return;
    try { importJSON(await f.text()); refreshSubjects(); toast('✓ Sicherung geladen'); go('#/'); }
    catch (err) { toast(err.message || 'Die Datei konnte nicht gelesen werden.', 4000); }
  });
}
A.exportData = async () => {
  const name = `lernbox-sicherung-${todayStr()}.json`;
  const file = new File([exportJSON()], name, { type: 'application/json' });
  data.settings.lastBackup = todayStr(); save();
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'Lernbox-Sicherung' }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file), a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
};
A.installHelp = () => modal(`<h2>📲 Als App installieren</h2>
  <div class="card"><b>iPad / iPhone (Safari)</b><ol style="margin:8px 0 0;padding-left:20px"><li>Tippe auf <b>Teilen</b> (□↑)</li><li>Wähle <b>„Zum Home-Bildschirm“</b></li><li>Tippe auf <b>Hinzufügen</b></li></ol></div>
  <div class="card" style="margin-top:10px"><b>Android (Chrome)</b><ol style="margin:8px 0 0;padding-left:20px"><li>Tippe oben rechts auf <b>⋮</b></li><li>Wähle <b>„App installieren“</b> oder <b>„Zum Startbildschirm hinzufügen“</b></li></ol></div>
  <div class="row" style="margin-top:14px"><button class="btn primary" data-close>Alles klar</button></div>`);
A.resetAll = () => {
  if (!confirm('Wirklich ALLE Karten, Stapel und Erfolge löschen? Das kann man nicht rückgängig machen.')) return;
  if (!confirm('Ganz sicher? Mach vorher am besten eine Sicherung.')) return;
  // Stundenplan, Fächerauswahl und eigene Fächer bleiben erhalten
  const keep = { tt: data.timetable || { days: TT_5C }, subjects: data.settings.subjects, custom: data.customSubjects };
  resetAll();
  data.timetable = { days: keep.tt.days, upd: Date.now() };
  if (keep.subjects) data.settings.subjects = keep.subjects;
  if (keep.custom?.length) data.customSubjects = keep.custom;
  data.settings.ttPreset5c = 1;
  save(); refreshSubjects(); toast('Alle Daten gelöscht – Stundenplan und Fächer bleiben'); go('#/');
};

/* ---------- Tastatur (iPad mit Tastatur, PC) ---------- */
document.addEventListener('keydown', e => {
  if (!S || S.kind !== 'learn' || e.key !== 'Enter' || e.target.closest('input, textarea')) return;
  if (S.step === 'learn') { e.preventDefault(); A.learnSeen(); }
  else if (S.answered) { e.preventDefault(); A.learnNext(); }
});

/* ---------- Stundenplan der 5C (einmalig eintragen, Fächer anpassen) ---------- */
// Nur Fächer, für die man lernt – Kunst und Sport bleiben weg. 1 = Montag … 5 = Freitag, in Stunden-Reihenfolge.
const TT_5C = {
  1: ['bio', 'musik', 'englisch', 'mathe'],
  2: ['franz', 'religion', 'bio', 'latein', 'gwb', 'musik'],
  3: ['franz', 'latein', 'englisch', 'mathe', 'deutsch', 'informatik'],
  4: ['deutsch', 'mathe', 'gwb', 'informatik', 'religion'],
  5: ['latein', 'franz', 'deutsch', 'englisch'],
};
if (!data.settings.ttPreset5c) {
  const inPlan = [...new Set(Object.values(TT_5C).flat())];
  // Geschichte steht nicht im Stundenplan → ausblenden (Karten bleiben), außer es ist noch eine Schularbeit eingetragen
  const keepGesch = upcomingExams().some(e => e.subject === 'geschichte');
  const keys = [...new Set([...inPlan, ...activeKeys().filter(k => k !== 'geschichte' || keepGesch)])];
  data.settings.subjects = keys.filter(k => SUBJECTS[k]);
  data.timetable = { days: TT_5C, upd: Date.now() };
  data.settings.ttPreset5c = 1;
  save();
}
// Ab v24 zählen fürs Tagesziel nur richtige Antworten – den heutigen Stand einmalig anpassen
if (!data.settings.goalCorrectOnly) {
  const t = todayStr(), h = data.history?.[t];
  if (h && typeof h.c === 'number' && (data.stats.days[t] || 0) > h.c) data.stats.days[t] = h.c;
  data.settings.goalCorrectOnly = 1;
  save();
}

/* ---------- Start ---------- */
window.addEventListener('hashchange', route);
initKonto({
  canApply: () => calmNow(),
  applied: () => { refreshSubjects(); route(); },
  status: st => { const el = $('#kontoLine'); if (el) el.textContent = st.state === 'sync' ? '🔄 Wird gerade abgeglichen …' : st.state === 'fehler' ? `⚠️ ${st.error}` : `✅ Abgeglichen ${agoText(st.at)}`; },
  loggedOut: () => { toast('Bitte melde dich neu an.', 3500); route(); },
});
route();
setInterval(tickFocus, 1000);
navigator.storage?.persist?.().catch(() => {});
if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(e => console.warn('Service Worker:', e));
}
