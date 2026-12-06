// Eingescannter/eingefügter Text aus Vokabeltabellen (z. B. iPad „Text scannen“):
// jede Zeile wird als Deutsch, Fremdsprache oder Beispielsatz erkannt – so landet nichts auf der falschen Seite.
const DE = new Set(('der die das den dem des ein eine einen einem einer und oder sich etw jdn jdm etwas jemanden hier nicht kein keine mit zu zum zur auf an im ins von vom für über unter sehr viel sein haben werden ist sind ich du er sie es wir ihr man auch noch schon nur aus bei nach vor durch gegen ohne um wie was wer wo wann warum dass weil wenn aber dagegen hingegen früher einst heute morgen gestern draußen drinnen immer oft manchmal nie').split(' '));
const FOREIGN = {
  fra: new Set(('le la les l d de du des un une et à au aux qc qn se en est je tu il elle nous vous ils elles ne pas que qui pour avec sur dans ce cette ces ma mon ta ton sa son mes tes ses leur très plus moins bien où y ou mais donc car être avoir faire aller').split(' ')),
  eng: new Set(('the a an to of and is are be sb sth someone something i you he she it we they my your his her its our their this that these those with for on at from by not do does did have has had will would can could').split(' ')),
  lat: new Set(('et est sunt in ad cum non sed ab ex de per pro sine sub ut ne qui quae quod esse').split(' ')),
};
const words = s => s.split(/\s+/).filter(Boolean);
const core = w => w.toLowerCase().replace(/^[^\p{L}]+|[^\p{L}]+$/gu, '');

// > 0 deutsch, < 0 Fremdsprache, 0 unklar
function tokenScore(w, i, lang) {
  const F = FOREIGN[lang] || FOREIGN.fra;
  let s = 0;
  w.split('/').filter(Boolean).forEach((x, k) => {
    const c = core(x), parts = c.split(/['’]/);
    if (/[äöüß]/.test(c)) s += 2;
    if (lang === 'fra' && /[éèêàçôûîëïœâ]/.test(c)) s -= 2;
    if (lang === 'fra' && /^(l|d|j|n|qu|s|c|m|t)['’]\p{L}/u.test(x.toLowerCase())) s -= 1.5;
    if (DE.has(c) || DE.has(parts[0])) s += 1.2;
    if (F.has(c) || (parts.length > 1 && F.has(parts[0]))) s -= 1.2;
    if ((i > 0 || k > 0) && /^\p{Lu}\p{Ll}/u.test(x) && !F.has(c)) s += 0.8; // großgeschriebenes Hauptwort mitten in der Zeile
    if (/^\p{Ll}{4,}en$/u.test(c) && !F.has(c)) s += 0.5;                    // deutsche Verben/Mehrzahl auf -en
  });
  return s;
}
export function langScore(seg, lang = 'fra') {
  return words(seg).reduce((s, w, i) => s + tokenScore(w, i, lang), 0);
}

// Eine Zeile, in der mehrere Tabellenspalten hintereinander stehen, an den Übergängen auftrennen:
// vor → / ≠ / =, vor einem Beispielsatz (Großbuchstabe … Satzzeichen) und beim Wechsel Fremdsprache → Deutsch
function explode(line, lang) {
  const out = [];
  line.split(/\s(?=(?:→|->|≠|=)\s)/).forEach(piece => {
    const ws = words(piece);
    if (ws.length < 2) return out.push(piece);
    const F0 = FOREIGN[lang] || FOREIGN.fra;
    // Namen nach „et“, „de“ … (z. B. „Jeannot et Margot“) zählen nicht als deutsches Hauptwort
    const t = ws.map((w, i) => i && F0.has(core(ws[i - 1])) && /^\p{Lu}/u.test(w) ? Math.min(0, tokenScore(w, i, lang)) : tokenScore(w, i, lang));
    // bester Schnitt: links möglichst fremdsprachig, rechts möglichst deutsch (bei Gleichstand möglichst weit rechts)
    const lowStart = /^\p{Ll}/u.test(ws[0]);
    let bk = 0, bv = -1e9;
    for (let k = 1; k < ws.length; k++) {
      const left = t.slice(0, k).reduce((a, b) => a + b, 0), right = t.slice(k).reduce((a, b) => a + b, 0);
      const okLeft = left <= -1 || (left <= 0 && lowStart);
      if (okLeft && right >= 1.5 && right - left >= bv) { bv = right - left; bk = k; }
    }
    const parts = bk ? [ws.slice(0, bk).join(' '), ws.slice(bk).join(' ')] : [piece];
    // vor einem Beispielsatz trennen: „autrefois Autrefois, j'aimais jouer à chat.“ / „Jeannot et Margot Ma conte … Margot.“
    const F = FOREIGN[lang] || FOREIGN.fra, pw = words(parts[0]);
    if (/[.!?…]["»”]?$/.test(parts[0]) && pw.length >= 4) {
      const cand = [];
      for (let i = 1; i <= pw.length - 3; i++) if (/^\p{Lu}/u.test(pw[i])) cand.push(i);
      const starter = cand.find(i => F.has(core(pw[i])) || /^\p{Lu}['’]/u.test(pw[i]));
      const at = starter || (/^\p{Ll}/u.test(pw[0]) ? cand[0] : 0);
      if (at) parts.splice(0, 1, pw.slice(0, at).join(' '), pw.slice(at).join(' '));
    }
    out.push(...parts);
  });
  return out;
}

// Beispielsatz, Hinweis oder Ableitung (→ …, = …, ≠ …) – gehört weder zur Vokabel noch zur Übersetzung
export function isExtra(seg) {
  const t = seg.trim(), n = words(t.replace(/\([^)]*\)/g, '')).length;
  // Beispielsätze beginnen groß und enden mit Satzzeichen; Vokabeln wie „se souvenir de qc./qn. (irr.)“ nicht
  return /^(→|->|=>|⇒|≠|=|~|\+|»)/.test(t) || n >= 8 || (n >= 3 && /^\p{Lu}/u.test(t) && /[.!?…]["»”]?$/.test(t));
}

const cleanLine = l => l.replace(/^\s*(\d+[.)]?|[-–•*·▪|])\s+/, '').trim();
const linesOf = (text, lang) => text.split('\n').map(cleanLine).flatMap(l => lang ? explode(l, lang).map(cleanLine) : [l]).filter(l => /\p{L}/u.test(l));

// Eine Seite des Zwei-Seiten-Imports säubern: side 'a' = Fremdsprache, 'b' = Deutsch
// other = Text der anderen Seite: Zeilen, die dort auch stehen, gehören nicht auf diese Seite
export function sideLines(text, side, lang, other = '') {
  const seen = new Set(linesOf(other, lang).map(l => l.toLowerCase()));
  return linesOf(text, lang).filter(l => {
    if (isExtra(l)) return false;
    if (side === 'b' && seen.has(l.toLowerCase())) return false;
    const s = langScore(l, lang);
    return side === 'b' ? s >= 0 : s <= 0.8; // Unklares bleibt auf der Seite, auf die es gescannt wurde
  });
}

// Alles in einem Feld (z. B. die ganze Tabelle gescannt): Zeilen nach Sprache trennen und der Reihe nach paaren.
// Gibt null zurück, wenn der Text schon „Wort – Übersetzung“-Zeilen hat (dann reicht die normale Erkennung).
export function smartPairs(text, lang) {
  const raw = linesOf(text);
  if (raw.length < 3) return null;
  const sep = raw.filter(l => /\t| {2,}|\s[–—-]\s|\s=\s|;\s/.test(l)).length;
  if (sep >= raw.length * 0.4) return null;
  const ls = linesOf(text, lang);
  const items = ls.filter(l => !isExtra(l)).map(l => ({ l, s: langScore(l, lang) }));
  const known = items.filter(x => Math.abs(x.s) >= 1);
  if (known.filter(x => x.s > 0).length < 2 || known.filter(x => x.s < 0).length < 2) return null;
  // Abwechselnd (Zeile für Zeile) oder blockweise (erst alle Wörter, dann alle Übersetzungen)?
  let switches = 0; known.forEach((x, i) => { if (i && Math.sign(x.s) !== Math.sign(known[i - 1].s)) switches++; });
  const alternating = switches >= known.length * 0.4;
  const F = [], G = [];
  let prev = alternating ? 'G' : (known[0].s < 0 ? 'F' : 'G');
  items.forEach(x => {
    let side = x.s >= 1 ? 'G' : x.s <= -1 ? 'F' : null;
    // Unklare Zeile: abwechselnd → die andere Seite als zuletzt; blockweise → dieselbe Seite wie zuletzt
    if (!side) side = alternating ? (prev === 'F' ? 'G' : 'F') : prev;
    (side === 'F' ? F : G).push(x.l); prev = side;
  });
  const n = Math.max(F.length, G.length);
  return Array.from({ length: n }, (_, i) => [F[i] || '', G[i] || '']);
}
