// Vokabeltabellen aus Schulbüchern: Wörter werden nach ihrer Lage auf dem Foto zu Zeilen und Spalten sortiert.
// Jede Spalte wird nach Sprache eingeordnet: Fremdsprache, Beispielsätze oder Deutsch. Gepaart wird jede deutsche
// Spalte mit der Vokabel-Spalte links davon – angeschnittene Nachbarseiten oder Doppelseiten stören so nicht.
import { langScore, isExtra } from './sprache.js';
const median = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[s.length >> 1] : 0; };
const letters = t => (t.match(/\p{L}/gu) || []).length;

// Störzeichen am Zeilenanfang (Randmarkierungen, Nummernkästchen, Schmutz) entfernen
function cleanCell(ws) {
  let i = 0;
  while (i < ws.length - 1) {
    const t = ws[i].text, n = letters(t);
    if (n <= 1 || (t.length <= 3 && !/\p{Ll}{2}/u.test(t))) i++;
    else break;
  }
  return ws.slice(i);
}

export function vocabTable(data, lang = 'fra') {
  const words = (data.words || []).filter(w => w.text && /[\p{L}\p{N}]/u.test(w.text)).map(w => {
    const b = w.bbox, bl = w.baseline;
    return { text: w.text.trim(), confidence: w.confidence, x0: b.x0, x1: b.x1, h: b.y1 - b.y0, y: bl && bl.has_baseline ? (bl.y0 + bl.y1) / 2 : b.y1 };
  });
  if (words.length < 8) return null;
  const h = median(words.filter(w => letters(w.text) >= 3).map(w => w.h)) || 20;
  // Schräglage aus den erkannten Textzeilen
  const slopes = (data.lines || []).map(l => l.baseline).filter(b => b && b.has_baseline && b.x1 - b.x0 > 8 * h).map(b => (b.y1 - b.y0) / (b.x1 - b.x0));
  const slope = median(slopes);

  // 1) Zeilen: jedes Wort von links nach rechts an die passende Zeile anhängen (verträgt leichte Wölbung)
  const rows = [];
  [...words].sort((a, b) => a.x0 - b.x0).forEach(w => {
    let best = null, bd = 0.55 * h;
    for (const r of rows) {
      if (r.x1 > w.x0 + h) continue;
      const d = Math.abs(r.y + slope * (w.x0 - r.x1) - w.y);
      if (d < bd) { bd = d; best = r; }
    }
    if (best) { best.ws.push(w); best.x1 = w.x1; best.y = w.y; }
    else rows.push({ ws: [w], x1: w.x1, y: w.y, y0: w.y - slope * w.x0 });
  });

  // 2) Zellen: große Lücken innerhalb einer Zeile trennen die Spalten
  const cells = [];
  rows.forEach((r, ri) => {
    let cur = [];
    const flush = () => { const ws = cleanCell(cur); cur = []; if (!ws.length) return;
      const conf = ws.reduce((s, w) => s + w.confidence, 0) / ws.length;
      // Schmutz, Stoffmuster usw. weglassen: es braucht ein echtes Wort
      if (!ws.some(w => letters(w.text) >= 3 && w.confidence >= 65) && conf < 12) return;
      if (!ws.some(w => letters(w.text) >= 3)) return;
      cells.push({ row: ri, x0: ws[0].x0, y: ws[0].y - slope * ws[0].x0, conf, text: ws.map(w => w.text).join(' ') }); };
    r.ws.forEach((w, i) => { if (i && w.x0 - r.ws[i - 1].x1 > 1.6 * h) flush(); cur.push(w); });
    flush();
  });
  if (cells.length < 6) return null;

  // 3) Spalten: Zellanfänge, die untereinander liegen, bilden eine Spalte
  const xs = cells.map(c => c.x0).sort((a, b) => a - b), groups = [];
  xs.forEach(x => { const g = groups[groups.length - 1]; if (g && x - g.last < 4 * h) { g.n++; g.sum += x; g.last = x; } else groups.push({ n: 1, sum: x, last: x }); });
  const top = Math.max(...groups.map(g => g.n));
  const cols = groups.filter(g => g.n >= Math.max(3, top * 0.25)).map(g => g.sum / g.n);
  if (cols.length < 2) return null;
  const colOf = x => cols.reduce((bi, c, i) => Math.abs(c - x) < Math.abs(cols[bi] - x) ? i : bi, 0);

  // 4) Spalten nach Sprache einordnen: D = Deutsch, X = Beispielsätze/Ableitungen, F = Vokabeln (Fremdsprache)
  const kind = cols.map((_, i) => {
    const cs = cells.filter(c => colOf(c.x0) === i);
    const extra = cs.filter(c => isExtra(c.text)).length / cs.length;
    const de = cs.map(c => langScore(c.text, lang));
    const deShare = de.filter(v => v > 0).length / cs.length, foShare = de.filter(v => v < 0).length / cs.length;
    return extra >= 0.45 ? 'X' : deShare >= 0.5 && deShare > foShare * 1.5 ? 'D' : 'F';
  });
  // Jede deutsche Spalte mit der ersten Vokabel-Spalte links davon paaren (nach der vorigen deutschen Spalte –
  // dazwischen stehen die Beispielsätze)
  const sets = [];
  let prevD = -1;
  kind.forEach((k, ri) => {
    if (k !== 'D') return;
    const li = kind.findIndex((x, i) => i > prevD && i < ri && x === 'F');
    if (li >= 0) sets.push([li, ri]);
    prevD = ri;
  });
  // Ohne erkennbare deutsche Spalte: wie bisher erste und letzte Spalte – außer die letzte ist eindeutig nicht Deutsch
  if (!sets.length && kind[kind.length - 1] !== 'F') sets.push([0, cols.length - 1]);

  // 5) Paare: Vokabel- und Deutsch-Spalte werden wie zwei Listen von oben nach unten zugeordnet.
  //    Kleine Verschiebungen (gewölbte Seite, schiefes Foto) stören so nicht; fehlende Einträge werden übersprungen.
  const pairCols = (li, ri) => {
    let L = cells.filter(c => colOf(c.x0) === li).sort((p, q) => p.y - q.y);
    let R = cells.filter(c => colOf(c.x0) === ri).sort((p, q) => p.y - q.y);
    if (L.length < 2 || R.length < 2) return [];
    // Nur der Bereich, in dem beide Spalten Text haben (Seitenzahl, Fußzeile, Stoff unter dem Buch fallen weg)
    const lo = Math.max(L[0].y, R[0].y) - 2.5 * h, hi = Math.min(L[L.length - 1].y, R[R.length - 1].y) + 2.5 * h;
    L = L.filter(c => c.y >= lo && c.y <= hi); R = R.filter(c => c.y >= lo && c.y <= hi);
    const gaps = L.slice(1).map((c, i) => c.y - L[i].y).filter(d => d > 0.6 * h);
    const step = Math.min(3 * h, Math.max(1.1 * h, median(gaps) || 1.5 * h));
    const near = L.map(c => R.reduce((m, r) => Math.abs(r.y - c.y) < Math.abs(m) ? r.y - c.y : m, 1e9)).filter(d => Math.abs(d) < step);
    const off = median(near), MAX = 1.6 * step;
    // In Vokabellisten hat fast jedes Wort eine Übersetzung → Überspringen ist teuer.
    // Unsichere Bruchstücke (schlecht lesbare Ecken) dürfen aber leichter übersprungen werden.
    const skip = c => 1.5 * step * Math.min(1, Math.max(0.25, c.conf / 70));
    const align = offAt => {
      const n = L.length, m = R.length, D = [], P = [];
      for (let i = 0; i <= n; i++) { D.push(new Float64Array(m + 1)); P.push(new Uint8Array(m + 1)); }
      for (let i = 1; i <= n; i++) { D[i][0] = D[i - 1][0] + skip(L[i - 1]); P[i][0] = 1; }
      for (let j = 1; j <= m; j++) { D[0][j] = D[0][j - 1] + skip(R[j - 1]); P[0][j] = 2; }
      for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
        const d = Math.abs(R[j - 1].y - L[i - 1].y - offAt(i - 1));
        let best = D[i - 1][j] + skip(L[i - 1]), how = 1;
        if (D[i][j - 1] + skip(R[j - 1]) < best) { best = D[i][j - 1] + skip(R[j - 1]); how = 2; }
        if (d < MAX && D[i - 1][j - 1] + d < best) { best = D[i - 1][j - 1] + d; how = 3; }
        D[i][j] = best; P[i][j] = how;
      }
      const out = [];
      for (let i = n, j = m; i || j;) {
        const how = P[i][j];
        if (how === 3) { out.push({ i: i - 1, j: j - 1 }); i--; j--; }
        else if (how === 1) { out.push({ i: i - 1 }); i--; }
        else { out.push({ j: j - 1 }); j--; }
      }
      return out.reverse();
    };
    // 1. Durchgang mit einer Verschiebung für die ganze Seite, 2. Durchgang mit örtlicher Verschiebung (gewölbte Seite)
    const first = align(() => off).filter(x => x.i !== undefined && x.j !== undefined).map(x => ({ i: x.i, d: R[x.j].y - L[x.i].y }));
    const offAt = i => { const nb = first.filter(x => Math.abs(x.i - i) <= 3).map(x => x.d); return nb.length ? median(nb) : off; };
    const pairs = align(offAt).map(x => ({ a: x.i !== undefined ? L[x.i] : null, b: x.j !== undefined ? R[x.j] : null }))
      .filter(p => (p.a && p.b) || (p.a || p.b).conf >= 40) // übrig gebliebene unsichere Bruchstücke weglassen
      .map(p => ({ a: p.a ? p.a.text : '', b: p.b ? p.b.text : '', y: p.a ? p.a.y : p.b.y - off }));
    // Ränder säubern: unvollständige Reste (angeschnittene Zeilen) und deutlich abgesetzte Zeilen (Kopf-/Fußzeile) weglassen
    const full = p => p.a && p.b;
    for (let changed = true; changed;) {
      changed = false;
      const k = pairs.length;
      if (k && !full(pairs[0])) { pairs.shift(); changed = true; continue; }
      if (k && !full(pairs[k - 1])) { pairs.pop(); changed = true; continue; }
      if (k > 3 && pairs[k - 1].y - pairs[k - 2].y > 2.2 * step) { pairs.pop(); changed = true; continue; }
      if (k > 3 && pairs[1].y - pairs[0].y > 2.2 * step) { pairs.shift(); changed = true; }
    }
    return pairs.filter(p => p.a && p.b).length >= 3 ? pairs : [];
  };
  const pairs = sets.flatMap(([li, ri]) => pairCols(li, ri));
  if (typeof location !== 'undefined' && location.hostname === 'localhost') window.__tab = { cols, kind, sets, n: cols.map((_, i) => cells.filter(c => colOf(c.x0) === i).map(c => c.text)) };
  if (pairs.filter(p => p.a && p.b).length < 3) return null;
  return pairs.map(p => p.a && p.b ? `${p.a} – ${p.b}` : p.a || p.b).join('\n');
}
