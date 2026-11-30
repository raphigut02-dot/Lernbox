// Rechenblatt: kariertes Papier zum Schreiben mit dem Apple Pencil (oder Finger/Maus).
// Sobald ein Stift erkannt wird, werden Finger/Handballen ignoriert.

const COLORS = ['#1b1d2e', '#2563eb', '#dc2626'];
let penSeenGlobal = false; // bleibt für die ganze Sitzung gemerkt

export function createPad(container, { height = 360 } = {}) {
  const wrap = document.createElement('div');
  wrap.className = 'pad';
  wrap.innerHTML = `
    <div class="pad-tools">
      ${COLORS.map((c, i) => `<button type="button" class="sw ${i === 0 ? 'on' : ''}" data-color="${c}" style="--sw:${c}" aria-label="Stiftfarbe"></button>`).join('')}
      <button type="button" class="tool" data-tool="eraser" aria-label="Radierer">🧽</button>
      <span class="sp"></span>
      <button type="button" class="tool" data-cmd="undo" aria-label="Rückgängig">↶</button>
      <button type="button" class="tool" data-cmd="more" aria-label="Mehr Platz">⇕</button>
      <button type="button" class="tool" data-cmd="clear" aria-label="Alles löschen">🗑️</button>
    </div>
    <div class="pad-paper"><canvas></canvas><div class="pad-hint">✏️ Hier rechnen</div></div>`;
  container.appendChild(wrap);

  const paper = wrap.querySelector('.pad-paper');
  const canvas = wrap.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  const hint = wrap.querySelector('.pad-hint');
  let h = height, strokes = [], cur = null, color = COLORS[0], eraser = false, dpr = 1;

  function resize() {
    dpr = window.devicePixelRatio || 1;
    const w = paper.clientWidth;
    paper.style.height = h + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    redraw();
  }

  const widthFor = (s, p) => s.eraser ? 26 : 1.4 + 2.6 * (p ?? 0.5);

  function drawStroke(s, from = 1) {
    ctx.save();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = s.eraser ? 'destination-out' : 'source-over';
    ctx.strokeStyle = s.color; ctx.fillStyle = s.color;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const pts = s.pts;
    if (pts.length === 1) {
      ctx.beginPath(); ctx.arc(pts[0][0], pts[0][1], widthFor(s, pts[0][2]) / 2, 0, Math.PI * 2); ctx.fill();
    }
    for (let i = Math.max(1, from); i < pts.length; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1, p] = pts[i];
      const pm = i > 1 ? pts[i - 2] : pts[i - 1];
      // weiche Linie: von Mittelpunkt zu Mittelpunkt mit Kontrollpunkt
      ctx.beginPath();
      ctx.lineWidth = widthFor(s, p);
      ctx.moveTo((pm[0] + x0) / 2, (pm[1] + y0) / 2);
      ctx.quadraticCurveTo(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function redraw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const s of strokes) drawStroke(s);
    hint.hidden = strokes.length > 0;
  }

  const pos = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, e.pointerType === 'mouse' ? 0.5 : (e.pressure || 0.5)]; };

  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'pen') penSeenGlobal = true;
    if (penSeenGlobal && e.pointerType === 'touch') return; // Handballen ignorieren
    e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch { /* manche Geräte erlauben das nicht – Zeichnen geht trotzdem */ }
    cur = { color, eraser, pts: [pos(e)], id: e.pointerId };
    strokes.push(cur);
    hint.hidden = true;
    drawStroke(cur);
  });
  canvas.addEventListener('pointermove', e => {
    if (!cur || e.pointerId !== cur.id) return;
    e.preventDefault();
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
    const start = cur.pts.length;
    for (const ev of (evs.length ? evs : [e])) cur.pts.push(pos(ev));
    drawStroke(cur, start);
  });
  const end = e => { if (cur && e.pointerId === cur.id) cur = null; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);
  // iOS: Lupe, Textauswahl und Scrollen beim Schreiben verhindern
  canvas.addEventListener('touchstart', e => { if (!penSeenGlobal || [...e.touches].some(t => t.touchType === 'stylus')) e.preventDefault(); }, { passive: false });

  wrap.querySelector('.pad-tools').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.color) {
      color = b.dataset.color; eraser = false;
      wrap.querySelectorAll('.sw, [data-tool]').forEach(x => x.classList.toggle('on', x === b));
    } else if (b.dataset.tool === 'eraser') {
      eraser = true;
      wrap.querySelectorAll('.sw, [data-tool]').forEach(x => x.classList.toggle('on', x === b));
    } else if (b.dataset.cmd === 'undo') { strokes.pop(); redraw(); }
    else if (b.dataset.cmd === 'clear') { strokes = []; redraw(); }
    else if (b.dataset.cmd === 'more') { h += 260; resize(); paper.scrollIntoView({ block: 'end', behavior: 'smooth' }); }
  });

  const ro = new ResizeObserver(() => { if (canvas.width !== Math.round(paper.clientWidth * dpr)) resize(); });
  ro.observe(paper);
  resize();

  return {
    el: wrap,
    isEmpty: () => strokes.length === 0,
    clear: () => { strokes = []; redraw(); },
    destroy: () => { ro.disconnect(); wrap.remove(); },
  };
}

export const penSeen = () => penSeenGlobal;
