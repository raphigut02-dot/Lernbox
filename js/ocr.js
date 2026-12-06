// Texterkennung direkt im Gerät (Tesseract.js). Fotos verlassen das Gerät nicht.
// Beim ersten Mal werden Programm und Sprachdaten geladen (danach im Speicher).
import { vocabTable } from './tabelle.js';
const TESSERACT_URL = 'https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
let loading = null;

function loadTesseract() {
  if (window.Tesseract) return Promise.resolve();
  if (!loading) {
    loading = new Promise((res, rej) => {
      const s = document.createElement('script');
      s.src = TESSERACT_URL;
      s.onload = res;
      s.onerror = () => { loading = null; s.remove(); rej(new Error('Die Texterkennung konnte nicht geladen werden. Beim ersten Mal braucht die App Internet.')); };
      document.head.appendChild(s);
    });
  }
  return loading;
}

const STATUS = {
  'loading tesseract core': 'Texterkennung wird geladen …',
  'initializing tesseract': 'Texterkennung startet …',
  'loading language traineddata': 'Sprachdaten werden geladen …',
  'loading language traineddata (from cache)': 'Sprachdaten werden geladen …',
  'initializing api': 'Fast bereit …',
  'recognizing text': 'Text wird erkannt …',
};

// Bild verkleinern; mit bw=true zusätzlich in Schwarz/Weiß umwandeln (hilft bei Schatten und schlechtem Licht)
async function prepare(file, bw) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Das Bild konnte nicht geöffnet werden – bitte ein normales Foto (JPG/PNG) wählen.')); i.src = url; });
    // ca. 3000 Pixel: kleine Buchschrift wird so deutlich besser gelesen (kleine Fotos werden vergrößert)
    const scale = Math.min(2, 3000 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    if (!bw) return c;
    const d = ctx.getImageData(0, 0, w, h), p = d.data;
    let min = 255, max = 0;
    const g = new Uint8ClampedArray(w * h);
    for (let i = 0, j = 0; i < p.length; i += 4, j++) {
      const v = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      g[j] = v; if (v < min) min = v; if (v > max) max = v;
    }
    // Schwarz/Weiß mit örtlicher Schwelle (Bradley): jedes Pixel wird mit seiner Umgebung verglichen –
    // so stören Schatten, Lichtverlauf und dunkle Ränder nicht mehr
    const W1 = w + 1, sum = new Uint32Array(W1 * (h + 1));
    for (let y = 0; y < h; y++) {
      let row = 0;
      for (let x = 0; x < w; x++) { row += g[y * w + x]; sum[(y + 1) * W1 + x + 1] = sum[y * W1 + x + 1] + row; }
    }
    const r = Math.max(12, Math.round(Math.max(w, h) / 48)), T = 0.85, flat = max - min < 40;
    for (let y = 0; y < h; y++) {
      const y0 = Math.max(0, y - r), y1 = Math.min(h, y + r + 1);
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r), x1 = Math.min(w, x + r + 1);
        const area = (x1 - x0) * (y1 - y0), s = sum[y1 * W1 + x1] - sum[y0 * W1 + x1] - sum[y1 * W1 + x0] + sum[y0 * W1 + x0];
        const v = flat ? 255 : g[y * w + x] * area < s * T ? 0 : 255, i = (y * w + x) * 4;
        p[i] = p[i + 1] = p[i + 2] = v;
      }
    }
    ctx.putImageData(d, 0, 0);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

// Ein Worker wird für mehrere Fotos wiederverwendet (schneller, weniger Speicher) und nach 60 s Pause beendet
let shared = null, idleTimer = null, progressCb = () => {}, lastTick = 0;
const logger = m => { lastTick = Date.now(); progressCb(STATUS[m.status] || 'Bitte warten …', m.progress || 0); };
async function getWorker(langs) {
  clearTimeout(idleTimer);
  if (shared?.langs === langs) return shared.worker;
  if (shared) { const w = shared.worker; shared = null; w.terminate().catch(() => {}); }
  let worker;
  try { worker = await window.Tesseract.createWorker(langs, 1, { logger }); }
  catch (e) {
    console.warn(e); // Falls eine Sprache nicht geladen werden kann: nur Deutsch versuchen
    worker = await window.Tesseract.createWorker('deu', 1, { logger });
  }
  shared = { langs, worker };
  return worker;
}
const releaseLater = () => { clearTimeout(idleTimer); idleTimer = setTimeout(() => { if (shared) { shared.worker.terminate().catch(() => {}); shared = null; } }, 60000); };

// Bricht ab, wenn sich 90 Sekunden lang nichts tut (z. B. Internet weg beim ersten Laden)
function watchdog(promise) {
  lastTick = Date.now();
  let iv;
  const stall = new Promise((_, rej) => { iv = setInterval(() => { if (Date.now() - lastTick > 90000) rej(new Error('Die Texterkennung hängt – bitte prüfe das Internet (beim ersten Mal nötig) und versuch es nochmal.')); }, 3000); });
  return Promise.race([promise, stall]).finally(() => clearInterval(iv));
}

// Qualität der letzten Erkennung: conf = Sicherheit 0–100, words = Anzahl Wörter
export let lastOCR = { conf: 0, words: 0 };
export const looksUnreadable = q => q.words < 4 || q.conf < 55;

export async function recognizeImage(file, langs, onProgress) {
  progressCb = onProgress;
  onProgress('Bild wird vorbereitet …', 0);
  await watchdog(loadTesseract());
  // Zuerst das Foto, wie es ist; klappt das schlecht, zusätzlich in Schwarz/Weiß – das bessere Ergebnis zählt
  const run = async bw => {
    const canvas = await prepare(file, bw);
    try {
      const worker = await watchdog(getWorker(langs));
      const { data } = await watchdog(worker.recognize(canvas));
      const text = cleanText(data.text || '');
      let table = null;
      try { table = vocabTable(data, langs.split('+')[0]); } catch (e) { console.warn(e); }
      if (location.hostname === 'localhost') window.__ocrData = data; // nur für Tests am PC
      return { text, table, conf: Math.round(data.confidence || 0), words: (text.match(/\p{L}{2,}/gu) || []).length };
    } finally { canvas.width = canvas.height = 0; }
  };
  try {
    let best = await run(false);
    if (best.conf < 60 || best.words < 4) {
      onProgress('Zweiter Versuch mit Schwarz/Weiß …', 0);
      const alt = await run(true);
      const pairs = r => (r.table || '').split('\n').filter(l => l.includes(' – ')).length, score = r => r.conf * Math.min(r.words, 40);
      // Eine erkannte Vokabeltabelle hat Vorrang; sonst gewinnt die sicherere Erkennung
      if (pairs(alt) > pairs(best) * 1.25 || (pairs(alt) >= pairs(best) * 0.8 && score(alt) > score(best) * 1.1)) best = alt;
    }
    lastOCR = { conf: best.conf, words: best.words, table: best.table };
    return best.text;
  } catch (e) {
    if (shared) { shared.worker.terminate().catch(() => {}); shared = null; } // nach Fehler sauber neu starten
    throw e;
  } finally { releaseLater(); }
}

// Mehrere Fotos nacheinander lesen. onProgress(text, anteil, nr, gesamt). Ergebnis: [{ text, conf, words, error }]
export async function recognizeMany(files, langs, onProgress) {
  const out = [];
  for (let i = 0; i < files.length; i++) {
    try {
      const text = await recognizeImage(files[i], langs, (m, p) => onProgress(files.length > 1 ? `Foto ${i + 1} von ${files.length}: ${m}` : m, (i + p) / files.length, i, files.length));
      out.push({ text, ...lastOCR });
    } catch (e) { out.push({ text: '', conf: 0, words: 0, error: e.message || 'Texterkennung fehlgeschlagen' }); }
  }
  return out;
}

export function cleanText(t) {
  return t
    .replace(/\r/g, '')
    .replace(/(\p{L})[-¬]\n(\p{Ll})/gu, '$1$2') // Silbentrennung am Zeilenende zusammenfügen
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

// Vokabelliste: pro Zeile "Wort – Übersetzung" (auch =, :, Tab, ; oder mehrere Leerzeichen)
export function parseVocab(text) {
  return text.split(/\n/).map(l => l.trim()).filter(l => l.length > 1).map(l => {
    // Gedankenstrich mit Leerzeichen trennt eindeutig – dann nur dort trennen (z. B. „marcher – hier: laufen“)
    const dash = l.match(/\s[–—]\s/);
    if (dash) return [l.slice(0, dash.index).trim(), l.slice(dash.index + dash[0].length).trim()];
    const parts = l.split(/\t| {2,}| [–—-] |\s*=\s*|\s*;\s*|\s*:\s+/).map(s => s.trim()).filter(Boolean);
    if (parts.length >= 2) return [parts[0], parts.slice(1).join(', ')];
    return [l, ''];
  });
}

export function splitSentences(text) {
  const flat = text.replace(/\s+/g, ' ').trim();
  return (flat.match(/[^.!?]+[.!?]+["»«“”)]*|[^.!?]+$/g) || []).map(s => s.trim()).filter(s => s.split(' ').length >= 3);
}

export const tokenize = s => s.split(/\s+/).filter(Boolean);
export const wordCore = t => t.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');

// Für jeden Satz das wichtigste Wort vorschlagen: Jahreszahlen, dann lange Hauptwörter
export function suggestClozes(sentences) {
  const out = [];
  sentences.forEach((s, i) => {
    const toks = tokenize(s);
    if (toks.length < 4) return;
    let best = -1, score = 0;
    toks.forEach((t, j) => {
      const w = wordCore(t);
      let sc = 0;
      if (/^\d{3,4}$/.test(w)) sc = 100;
      else if (j > 0 && /^\p{Lu}/u.test(w) && w.length >= 5) sc = 20 + w.length;
      else if (w.length >= 9) sc = w.length;
      if (sc > score) { score = sc; best = j; }
    });
    if (best >= 0) out.push(`${i}:${best}`);
  });
  return out;
}
