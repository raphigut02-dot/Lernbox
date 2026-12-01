// Aus fotografierten Unterlagen (Buch, Heft, Arbeitsblatt) automatisch Lernkarten machen.
// Alle Karten haben kurze, eindeutig prüfbare Antworten (Begriff, Name, Jahreszahl) – kein Selbstbewerten.

const DOT = '․';
const norm = s => String(s).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/ß/g, 'ss');
const protect = t => t
  .replace(/\b(v|n|z|u|d|s|o|a|h|B|Chr|bzw|ca|etc|Jh|Jhd|St|Nr|vgl|sog|usw|Mio|Mrd|Hl|hl|Dr|Prof|bspw|evtl|ggf|inkl|max|min|Abb|Kap|[A-ZÄÖÜ])\./g, `$1${DOT}`)
  // „3. Jahrhundert“ ist eine Ordnungszahl, „… = 0.“ ein Satzende
  .replace(/(^|\s)(\d{1,2})\.(?= \S)/g, (m, sp, d, off, str) => (/[=+\-*/<>]\s?$/.test(str.slice(Math.max(0, off - 2), off)) ? m : `${sp}${d}${DOT}`));
const restore = x => x.split(DOT).join('.');
const words = s => s.split(/\s+/).filter(Boolean);
const core = t => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
const BULLET = /^\s*([-–•*·▪►✓→>]|\d+[.)]|[a-z][.)])\s+/i;
// Anteil an Buchstaben – Texterkennungs-Müll („|_~;:“) fliegt raus
const clean = s => { const l = (s.match(/\p{L}/gu) || []).length; return l >= 0.6 * s.replace(/\s/g, '').length; };

const GENERIC = new Set(('wesentlichen allgemeinen bezeichnung bezeichnungen verlauf rahmen laufe zusammenhang bereich bereiche teil teile form formen weise ende anfang beginn mitte folge folgen grund grunde regel gegensatz jahrhundert jahrhunderts jahre jahren jahr zeit zeiten beispiel beispiele begriff begriffe menschen personen gruppe gruppen art arten fall falle bedeutung rolle moglichkeit aufgabe aufgaben ergebnis seite seiten stelle anzahl mehrheit grossteil gebiet gebiete entwicklung situation verhaltnis ausnahme halfte abbildung tabelle merke beachte hinweis uberblick zusammenfassung kapitel lektion ubung').split(' '));
const START_CTX = /^(Diese[rsmn]?|Dies|Sie|Er|Es|Seine?[rsmn]?|Ihre?[rsmn]?|Dabei|Dazu|Daher|Darauf|Danach|Hier|Dort|Damit|Deshalb|Dadurch|Außerdem|Zudem|Ebenso|Auch|Dann|So)\b/;

// Text in Absätze, Stichpunkte (mit Überschrift) und „Begriff: Erklärung“-Paare zerlegen
function structure(text) {
  const items = [];
  let para = [], heading = null, bullets = [];
  const flushPara = () => { if (para.length) items.push({ type: 'para', text: para.join(' ') }); para = []; };
  const flushList = () => { if (bullets.length) items.push({ type: 'list', heading, bullets }); bullets = []; };
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) { flushPara(); continue; }
    if (BULLET.test(line)) { flushPara(); bullets.push(line.replace(BULLET, '').trim()); continue; }
    flushList();
    const pair = line.match(/^([^.:=–—]{2,45}?)\s*(?::|=|\s[–—-]\s)\s*(.{2,})$/);
    if (pair && words(pair[1]).length <= 5 && !/[.!?]$/.test(pair[1])) {
      flushPara();
      if (/:$/.test(line) || !pair[2].trim()) { heading = pair[1].trim(); continue; }
      items.push({ type: 'pair', term: pair[1].trim(), expl: pair[2].trim() });
      continue;
    }
    if (/:$/.test(line) && words(line).length <= 8) { flushPara(); heading = line.replace(/:$/, '').trim(); continue; }
    // kurze Zeile ohne Satzzeichen am Absatzanfang = Überschrift („Die Zelle“, „3.2 Osmose“)
    if (!para.length && words(line).length <= 5 && !/[.,;!?]$/.test(line)) { heading = line.replace(/^\d+(\.\d+)*\s*/, '').trim(); continue; }
    para.push(line);
  }
  flushPara(); flushList();
  return items;
}

function sentences(text) {
  const flat = protect(text.replace(/\s+/g, ' ').trim());
  return (flat.match(/[^.!?]+[.!?]+["»«“”)]*|[^.!?]+$/g) || []).map(s => restore(s.trim()));
}

// Wichtigstes Wort im Satz: Jahreszahl, sonst Hauptwort/Name, das im Text öfter vorkommt
function pickWord(s, freq, avoid) {
  const toks = words(s);
  let best = -1, score = 0;
  toks.forEach((t, j) => {
    const w = core(t), n = norm(w);
    let sc = 0;
    if (/^\d{3,4}$/.test(w)) sc = 60;
    else if (j > 0 && /^\p{Lu}/u.test(w) && w.length >= 4 && !GENERIC.has(n) && !avoid.has(n)) sc = 10 + Math.min(w.length, 14) + (freq[n.slice(0, 6)] || 1) * 6;
    else if (w.length >= 10 && !GENERIC.has(n)) sc = w.length; // lange Fachwörter (auch klein geschrieben, z. B. Fremdsprachen)
    if (sc > score) { score = sc; best = j; }
  });
  return best >= 0 ? { j: best, word: core(toks[best]), toks } : null;
}
const blank = (toks, j, word) => toks.map((t, x) => (x === j ? t.replace(word, '_____') : t)).join(' ');

/**
 * @param text   erkannter Text (eine oder mehrere Seiten)
 * @param opts   { foreign: bool }  (Fremdsprache → Vokabel-Erkennung)
 * @returns { mode: 'vokabel'|'frage', cards: [[vorne, hinten], …] }
 */
export function makeCards(text, opts = {}) {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  // Vokabelliste? (bei Fremdsprachen: die meisten Zeilen sind „Wort – Übersetzung“)
  if (opts.foreign) {
    const pairs = lines.map(l => l.split(/\t| {2,}| [–—-] |\s*=\s*|\s*;\s*|\s*:\s+/).map(x => x.trim()).filter(Boolean)).filter(p => p.length >= 2 && words(p[0]).length <= 5 && words(p.slice(1).join(' ')).length <= 6);
    if (lines.length >= 3 && pairs.length >= lines.length * 0.5) {
      const seen = new Set();
      return { mode: 'vokabel', cards: pairs.filter(p => clean(p[0]) && clean(p[1])).map(p => [p[0], p.slice(1).join(', ')]).filter(([f]) => !seen.has(f) && seen.add(f)) };
    }
  }
  const items = structure(text);
  const freq = {};
  for (const w of text.match(/\p{L}{5,}/gu) || []) { const k = norm(w).slice(0, 6); freq[k] = (freq[k] || 0) + 1; }
  const cards = [], fronts = new Set(), answers = {};
  const add = (f, b) => {
    f = f.trim(); b = b.trim();
    if (!f || !b || fronts.has(f) || f.length > 260) return;
    const k = norm(b).slice(0, 8);
    if ((answers[k] || 0) >= 2) return; // gleiche Antwort höchstens 2×
    answers[k] = (answers[k] || 0) + 1; fronts.add(f); cards.push([f, b]);
  };
  for (const it of items) {
    if (it.type === 'pair') {
      if (!clean(it.term) || !clean(it.expl)) continue;
      const termShort = words(it.term).length <= 4, explWords = words(it.expl).length;
      if (explWords <= 3 && termShort) { add(`Was bedeutet „${it.term}“?`, it.expl); continue; }
      if (termShort) add(`Welcher Begriff ist gemeint? ${it.expl}`, it.term);
      if (explWords >= 4) { const p = pickWord(it.expl, freq, new Set([norm(it.term)])); if (p) add(`${it.term}: ${blank(p.toks, p.j, p.word)}`, p.word); }
    } else if (it.type === 'list') {
      const bl = it.bullets.filter(clean);
      const short = bl.filter(b => words(b).length <= 4);
      if (it.heading && short.length >= 2) {
        // Liste mit Lücke: „Merkmale des Lebens: Stoffwechsel, _____, Fortpflanzung“
        short.forEach((b, i) => add(`${it.heading}: ${short.map((x, j) => (j === i ? '_____' : x)).join(', ')}`, b));
      }
      for (const b of bl.filter(x => words(x).length >= 5)) {
        const p = pickWord(b, freq, new Set());
        if (p) add((it.heading ? it.heading + ': ' : '') + blank(p.toks, p.j, p.word), p.word);
      }
    } else {
      sentences(it.text).forEach((s, i) => {
        const w = words(s).length;
        // „… nennt man Ständekampf.“ / „… bezeichnet man als Osmose.“ → Begriff am Ende ausblenden (auch nach „Diese …“)
        const named = s.match(/(?:nennt man|bezeichnet man als|heißt|spricht man von)\s+(?:(?:der|die|das|den|dem)\s+)?([\p{Lu}][\p{L}\-]{3,})[.!]?$/u);
        if (named && w >= 4 && w <= 35 && clean(s)) { add(s.replace(new RegExp(named[1] + '(?=[.!]?$)', 'u'), '_____'), named[1]); return; }
        if (w < 5 || w > 35 || !clean(s) || !/^[\p{Lu}0-9„"]/u.test(s) || (i > 0 && START_CTX.test(s))) return;
        // Definition: „Die Fotosynthese ist …“ → Begriff ausblenden
        const def = s.match(/^(?:(?:Der|Die|Das|Ein|Eine|Unter)\s+)?((?!(?:Der|Die|Das|Ein|Eine)\s)[\p{Lu}][\p{L}\-]+(?:\s+(?!(?:Der|Die|Das|Ein|Eine)\s)[\p{Lu}][\p{L}\-]+){0,2})\s+(ist|sind|war|waren|nennt man|bezeichnet|heißt|heißen|bedeutet|bedeuten)\s/u);
        if (def && def[1].length >= 4 && !GENERIC.has(norm(def[1]))) { add(s.replace(def[1], '_____'), def[1]); return; }
        const p = pickWord(s, freq, new Set());
        if (p) add(blank(p.toks, p.j, p.word), p.word);
      });
    }
  }
  return { mode: 'frage', cards };
}

// Mathe: welche Rechenübungen passen zu den Unterlagen? (Stichwörter je Übung)
export function mathTopicsIn(text, syn, minHits = 1) {
  const n = ' ' + norm(text).replace(/[^a-z0-9²³√%]+/g, ' ') + ' ';
  const out = [];
  for (const [id, list] of Object.entries(syn)) {
    const hits = list.split(' ').filter(w => w.length >= 4 && n.includes(' ' + norm(w))).length;
    if (hits >= minHits) out.push([id, hits]);
  }
  if (syn.quadratisch && /x²|x\^2|\bx2\b/.test(text) && !out.some(o => o[0] === 'quadratisch')) out.push(['quadratisch', 1]);
  if (syn.trigo && /\b(sin|cos|tan)\b/i.test(text) && !out.some(o => o[0] === 'trigo')) out.push(['trigo', 1]);
  return out.sort((a, b) => b[1] - a[1]).map(o => o[0]);
}
