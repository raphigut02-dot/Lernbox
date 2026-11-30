// Texterkennung direkt im Gerät (Tesseract.js). Fotos verlassen das Gerät nicht.
// Beim ersten Mal werden Programm und Sprachdaten geladen (danach im Speicher).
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

// Bild verkleinern, in Graustufen umwandeln und Kontrast erhöhen → bessere Erkennung
async function prepare(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(new Error('Das Bild konnte nicht geöffnet werden.')); i.src = url; });
    const scale = Math.min(1, 2200 / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const d = ctx.getImageData(0, 0, w, h), p = d.data;
    let min = 255, max = 0;
    const g = new Uint8ClampedArray(w * h);
    for (let i = 0, j = 0; i < p.length; i += 4, j++) {
      const v = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2];
      g[j] = v; if (v < min) min = v; if (v > max) max = v;
    }
    const range = Math.max(1, max - min);
    for (let i = 0, j = 0; i < p.length; i += 4, j++) {
      const v = (g[j] - min) * 255 / range;
      p[i] = p[i + 1] = p[i + 2] = v;
    }
    ctx.putImageData(d, 0, 0);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

export async function recognizeImage(file, langs, onProgress) {
  onProgress('Bild wird vorbereitet …', 0);
  const canvas = await prepare(file);
  await loadTesseract();
  const logger = m => onProgress(STATUS[m.status] || 'Bitte warten …', m.progress || 0);
  let worker;
  try {
    worker = await window.Tesseract.createWorker(langs, 1, { logger });
  } catch (e) {
    // Falls eine Sprache nicht geladen werden kann: nur Deutsch versuchen
    console.warn(e);
    worker = await window.Tesseract.createWorker('deu', 1, { logger });
  }
  try {
    const { data } = await worker.recognize(canvas);
    return cleanText(data.text || '');
  } finally { await worker.terminate(); }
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
