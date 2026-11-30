// Mathe-Aufgaben, die jedes Mal neu erzeugt werden (Stoff 5. Klasse AHS).
// Jede Aufgabe: { prompt, question (HTML), text?, inputs:[{label, answer, show, unit}], steps:[HTML] }

const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const nz = (a, b) => { let v; do { v = ri(a, b); } while (v === 0); return v; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
const lcm = (a, b) => Math.abs(a * b) / gcd(a, b);
const M = '−';

export function num(n) {
  if (Number.isInteger(n)) return (n < 0 ? M : '') + Math.abs(n);
  const r = Math.round(n * 10000) / 10000;
  return (r < 0 ? M : '') + String(Math.abs(r)).replace('.', ',');
}
function red(n, d) { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; }
const fracHTML = (n, d) => `${n < 0 ? M : ''}<span class="frac"><span>${Math.abs(n)}</span><span>${d}</span></span>`;
const raw = (n, d) => (d === 1 ? num(n) : fracHTML(n, d)); // ungekürzt anzeigen
const fr = (n, d) => { [n, d] = red(n, d); return raw(n, d); };
const frText = (n, d) => { [n, d] = red(n, d); return d === 1 ? num(n) : `${n < 0 ? M : ''}${Math.abs(n)}/${d}`; };
const par = (s, neg) => (neg ? `(${s})` : s);

// a·x + b als Text
function lin(a, b, v = 'x') {
  let s = '';
  if (a !== 0) s = a === 1 ? v : a === -1 ? M + v : num(a) + v;
  if (b !== 0) s = s ? s + (b > 0 ? ' + ' + b : ` ${M} ${-b}`) : num(b);
  return s || '0';
}
// a·x + b·y
function lin2(a, b) {
  const x = a === 1 ? 'x' : a === -1 ? M + 'x' : num(a) + 'x';
  const yAbs = Math.abs(b) === 1 ? 'y' : Math.abs(b) + 'y';
  return `${x} ${b > 0 ? '+' : M} ${yAbs}`;
}

function gleichung() {
  const x = nz(-9, 9);
  if (Math.random() < 0.55) {
    let a, c;
    do { a = nz(-7, 7); c = nz(-7, 7); } while (a === c);
    const b = ri(-15, 15), d = (a - c) * x + b;
    const steps = [
      `${c > 0 ? 'Subtrahiere ' + lin(c, 0) : 'Addiere ' + lin(-c, 0)}${b !== 0 ? ` und ${b > 0 ? 'subtrahiere ' + b : 'addiere ' + -b}` : ''} auf beiden Seiten:`,
      `${lin(a - c, 0)} = ${num(d - b)}`,
    ];
    if (a - c !== 1) steps.push(`Dividiere durch ${num(a - c)}: <b>x = ${num(x)}</b>`);
    else steps.push(`<b>x = ${num(x)}</b>`);
    return { prompt: 'Löse die Gleichung nach x.', question: `${lin(a, b)} = ${lin(c, d)}`, inputs: [{ label: 'x =', answer: x }], steps };
  }
  const a = pick([-6, -5, -4, -3, -2, 2, 3, 4, 5, 6]), b = nz(-9, 9), c = a * (x + b);
  return {
    prompt: 'Löse die Gleichung nach x.',
    question: `${num(a)} · (x ${b > 0 ? '+ ' + b : M + ' ' + -b}) = ${num(c)}`,
    inputs: [{ label: 'x =', answer: x }],
    steps: [
      `Klammer auflösen: ${lin(a, a * b)} = ${num(c)}`,
      `${a * b > 0 ? 'Subtrahiere ' + a * b : 'Addiere ' + -a * b}: ${lin(a, 0)} = ${num(c - a * b)}`,
      `Dividiere durch ${num(a)}: <b>x = ${num(x)}</b>`,
    ],
  };
}

function bruch() {
  const op = pick(['+', M, '·', ':']);
  const d1 = ri(2, 10), d2 = ri(2, 10);
  const n1 = ri(1, d1 + 3), n2 = (Math.random() < 0.2 ? -1 : 1) * ri(1, 9);
  const show2 = par(raw(n2, d2), n2 < 0);
  let rn, rd, steps;
  if (op === '+' || op === M) {
    const L = lcm(d1, d2), a = n1 * (L / d1), b = n2 * (L / d2);
    rn = op === '+' ? a + b : a - b; rd = L;
    steps = [
      `Gemeinsamer Nenner: ${L}`,
      `${raw(a, L)} ${op} ${par(raw(b, L), b < 0)} = ${raw(rn, L)}`,
    ];
  } else if (op === '·') {
    rn = n1 * n2; rd = d1 * d2;
    steps = ['Zähler mal Zähler, Nenner mal Nenner:', `${raw(n1, d1)} · ${show2} = ${raw(rn, rd)}`];
  } else {
    rn = n1 * d2; rd = d1 * n2;
    const kn = n2 < 0 ? -d2 : d2, kd = Math.abs(n2);
    steps = ['Mit dem Kehrwert multiplizieren:', `${raw(n1, d1)} · ${par(raw(kn, kd), kn < 0)} = ${raw(n1 * kn, d1 * kd)}`];
  }
  const [fn, fd] = red(rn, rd);
  steps.push(`Gekürzt: <b>${raw(fn, fd)}</b>`);
  return {
    prompt: 'Berechne und kürze das Ergebnis.',
    question: `${raw(n1, d1)} ${op} ${show2}`,
    inputs: [{ label: '=', answer: fn / fd, show: frText(fn, fd) }],
    steps,
  };
}

function potenz() {
  const v = pick(['wert', 'wert', 'regel', 'regel', 'gleitkomma']);
  if (v === 'wert') {
    const base = pick([2, 3, 4, 5, 10, -2, -3]);
    const exp = Math.abs(base) >= 4 ? ri(-2, 3) : ri(-3, 4);
    const b = base < 0 ? `(${num(base)})` : String(base);
    const p = base ** Math.abs(exp);
    let ans, show, steps;
    if (exp === 0) { ans = 1; show = '1'; steps = ['Jede Zahl (außer 0) hoch 0 ergibt <b>1</b>.']; }
    else if (exp > 0) {
      ans = p; show = num(p);
      steps = [`${Array(exp).fill(b).join(' · ')} = <b>${num(p)}</b>`];
      if (base < 0) steps.push(exp % 2 ? 'Ungerade Hochzahl → Ergebnis negativ.' : 'Gerade Hochzahl → Ergebnis positiv.');
    } else {
      ans = 1 / p; show = frText(1, p);
      steps = ['Negative Hochzahl heißt: Kehrwert nehmen.', `${b}<sup>${num(exp)}</sup> = 1 / ${b}<sup>${-exp}</sup> = <b>${fr(1, p)}</b>`];
    }
    return { prompt: 'Berechne die Potenz.', question: `${b}<sup>${num(exp)}</sup>`, inputs: [{ label: '=', answer: ans, show }], steps };
  }
  if (v === 'regel') {
    const t = pick(['mal', 'durch', 'hoch']);
    let m = ri(2, 9), n = ri(2, 9), q, ans, rule;
    if (t === 'mal') { q = `a<sup>${m}</sup> · a<sup>${n}</sup>`; ans = m + n; rule = `Gleiche Basis multiplizieren → Hochzahlen addieren: ${m} + ${n} = <b>${ans}</b>`; }
    else if (t === 'durch') { if (m <= n) m = n + ri(1, 5); q = `a<sup>${m}</sup> : a<sup>${n}</sup>`; ans = m - n; rule = `Gleiche Basis dividieren → Hochzahlen subtrahieren: ${m} ${M} ${n} = <b>${ans}</b>`; }
    else { m = ri(2, 5); n = ri(2, 5); q = `(a<sup>${m}</sup>)<sup>${n}</sup>`; ans = m * n; rule = `Potenz potenzieren → Hochzahlen multiplizieren: ${m} · ${n} = <b>${ans}</b>`; }
    return { prompt: 'Fasse zu einer Potenz zusammen. Welche Hochzahl kommt heraus?', question: `${q} = a<sup>?</sup>`, inputs: [{ label: 'Hochzahl', answer: ans }], steps: [rule] };
  }
  // Gleitkommadarstellung
  let m10 = ri(11, 99);
  const digits = String(m10).replace(/0+$/, '');
  const m = m10 / 10;
  const exp = pick([-6, -5, -4, -3, -2, -1, 2, 3, 4, 5, 6, 7]);
  let shown;
  if (exp < 0) shown = '0,' + '0'.repeat(-exp - 1) + digits;
  else shown = digits.padEnd(exp + 1, '0').replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return {
    prompt: 'Schreibe in Gleitkommadarstellung. Welche Hochzahl fehlt?',
    question: `${shown} = ${num(m)} · 10<sup>?</sup>`,
    inputs: [{ label: 'Hochzahl', answer: exp }],
    steps: [`Das Komma wandert um ${Math.abs(exp)} Stellen nach ${exp > 0 ? 'links' : 'rechts'}, bis genau eine Ziffer davor steht.`,
      `${exp > 0 ? 'Große Zahl → positive' : 'Kleine Zahl → negative'} Hochzahl: <b>${num(exp)}</b>`],
  };
}

function prozent() {
  const v = pick(['W', 'p', 'G', 'rabatt']);
  const ps = [5, 10, 15, 20, 25, 30, 40, 50, 60, 75, 12, 8];
  if (v === 'W') {
    const G = ri(2, 80) * 10, p = pick(ps), W = G * p / 100;
    return { prompt: 'Berechne den Prozentwert.', question: `${p} % von ${G} €`, inputs: [{ label: '=', answer: W, unit: '€' }],
      steps: ['Prozentwert = Grundwert · p / 100', `${G} · ${p} / 100 = <b>${num(W)} €</b>`] };
  }
  if (v === 'p') {
    const G = pick([20, 40, 50, 80, 120, 200, 250, 400, 500]), p = pick(ps), W = G * p / 100;
    return { prompt: 'Berechne den Prozentsatz.', text: true, question: `Wie viel Prozent sind ${num(W)} € von ${G} €?`, inputs: [{ label: 'p =', answer: p, unit: '%' }],
      steps: ['Prozentsatz = Prozentwert : Grundwert · 100', `${num(W)} : ${G} · 100 = <b>${p} %</b>`] };
  }
  if (v === 'G') {
    const G = ri(2, 60) * 10, p = pick(ps), W = G * p / 100;
    return { prompt: 'Berechne den Grundwert.', text: true, question: `${p} % eines Betrags sind ${num(W)} €. Wie groß ist der ganze Betrag?`, inputs: [{ label: 'G =', answer: G, unit: '€' }],
      steps: ['Grundwert = Prozentwert : p · 100', `${num(W)} : ${p} · 100 = <b>${G} €</b>`] };
  }
  const item = pick(['Eine Jacke', 'Ein Rucksack', 'Ein Paar Sneaker', 'Ein Fahrrad', 'Ein Handy', 'Eine Konzertkarte']);
  const P = ri(4, 60) * 5, p = pick([10, 20, 25, 30, 40, 50]), N = P * (100 - p) / 100;
  return { prompt: 'Rabatt berechnen.', text: true, question: `${item} kostet ${P} €. Der Preis wird um ${p} % reduziert. Wie viel kostet es jetzt?`,
    inputs: [{ label: 'Preis', answer: N, unit: '€' }],
    steps: [`Es bleiben ${100 - p} % vom Preis übrig.`, `${P} · ${100 - p} / 100 = <b>${num(N)} €</b>`] };
}

function pythagoras() {
  const [a0, b0, c0] = pick([[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41]]);
  const k = pick([1, 1, 2, 3]), a = a0 * k, b = b0 * k, c = c0 * k;
  if (Math.random() < 0.5) {
    return { prompt: 'Rechtwinkliges Dreieck: Berechne die Hypotenuse c.', text: true, question: `Kathete a = ${a} cm, Kathete b = ${b} cm`,
      inputs: [{ label: 'c =', answer: c, unit: 'cm' }],
      steps: ['c² = a² + b²', `c² = ${a * a} + ${b * b} = ${c * c}`, `c = √${c * c} = <b>${c} cm</b>`] };
  }
  return { prompt: 'Rechtwinkliges Dreieck: Berechne die fehlende Kathete b.', text: true, question: `Hypotenuse c = ${c} cm, Kathete a = ${a} cm`,
    inputs: [{ label: 'b =', answer: b, unit: 'cm' }],
    steps: ['b² = c² − a²', `b² = ${c * c} − ${a * a} = ${b * b}`, `b = √${b * b} = <b>${b} cm</b>`] };
}

function system() {
  const x = ri(-6, 6), y = ri(-6, 6);
  let a1, b1, a2, b2;
  do { a1 = nz(-5, 5); b1 = nz(-5, 5); a2 = nz(-5, 5); b2 = nz(-5, 5); } while (a1 * b2 - a2 * b1 === 0);
  const c1 = a1 * x + b1 * y, c2 = a2 * x + b2 * y;
  const ky = a2 * b1 - a1 * b2, kc = a2 * c1 - a1 * c2;
  return {
    prompt: 'Löse das Gleichungssystem.',
    question: `I: ${lin2(a1, b1)} = ${num(c1)}<br>II: ${lin2(a2, b2)} = ${num(c2)}`,
    inputs: [{ label: 'x =', answer: x }, { label: 'y =', answer: y }],
    steps: [
      `Additionsverfahren: ${num(a2)} · I ${M} ${par(num(a1), a1 < 0)} · II, damit x wegfällt:`,
      `${lin(ky, 0, 'y')} = ${num(kc)} → <b>y = ${num(y)}</b>`,
      `y in I einsetzen: ${lin(a1, 0)} ${b1 * y >= 0 ? '+' : M} ${Math.abs(b1 * y)} = ${num(c1)} → <b>x = ${num(x)}</b>`,
    ],
  };
}

function funktion() {
  const k = nz(-4, 4), d = ri(-8, 8);
  const x1 = ri(-5, 4); let x2; do { x2 = ri(-5, 5); } while (x2 === x1);
  const y1 = k * x1 + d, y2 = k * x2 + d;
  const P = (x, y) => `(${num(x)} | ${num(y)})`;
  return {
    prompt: 'Die Gerade f(x) = k·x + d geht durch beide Punkte. Bestimme k und d.',
    question: `P${P(x1, y1)} &nbsp; Q${P(x2, y2)}`,
    inputs: [{ label: 'k =', answer: k }, { label: 'd =', answer: d }],
    steps: [
      `k = (y₂ ${M} y₁) : (x₂ ${M} x₁) = ${num(y2 - y1)} : ${num(x2 - x1)} = <b>${num(k)}</b>`,
      `d = y₁ ${M} k · x₁ = ${num(y1)} ${M} ${par(num(k), k < 0)} · ${par(num(x1), x1 < 0)} = <b>${num(d)}</b>`,
      `Also: f(x) = ${lin(k, d)}`,
    ],
  };
}


const r2 = x => Math.round(x * 100) / 100;
const deg = x => x * Math.PI / 180;

function quadratisch() {
  let x1 = ri(-9, 9), x2; do { x2 = ri(-9, 9); } while (x2 === x1);
  const v = pick(['norm', 'norm', 'allg', 'heraus']);
  if (v === 'heraus') {
    x1 = 0; x2 = nz(-12, 12);
    const p = -x2;
    return { prompt: 'Löse die quadratische Gleichung. (Reihenfolge egal)', question: `x² ${p > 0 ? '+ ' + p : M + ' ' + -p}x = 0`, unordered: true,
      inputs: [{ label: 'x₁ =', answer: x1 }, { label: 'x₂ =', answer: x2 }],
      steps: [`x herausheben: x · (x ${p > 0 ? '+ ' + p : M + ' ' + -p}) = 0`, 'Ein Produkt ist 0, wenn ein Faktor 0 ist:', `<b>x₁ = 0, x₂ = ${num(x2)}</b>`] };
  }
  const a = v === 'allg' ? pick([2, 3, -1, -2]) : 1;
  const b = -a * (x1 + x2), c = a * x1 * x2;
  const term = `${a === 1 ? '' : a === -1 ? M : num(a)}x²${b ? (b > 0 ? ' + ' : ` ${M} `) + (Math.abs(b) === 1 ? '' : Math.abs(b)) + 'x' : ''}${c ? (c > 0 ? ' + ' : ` ${M} `) + Math.abs(c) : ''}`;
  const D = b * b - 4 * a * c;
  return {
    prompt: 'Löse die quadratische Gleichung. (Reihenfolge egal)', question: `${term} = 0`, unordered: true,
    inputs: [{ label: 'x₁ =', answer: x1 }, { label: 'x₂ =', answer: x2 }],
    steps: [`a = ${num(a)}, b = ${num(b)}, c = ${num(c)}`, `D = b² ${M} 4ac = ${b * b} ${M} ${par(num(4 * a * c), 4 * a * c < 0)} = ${D}`,
      `x = (${num(-b)} ± √${D}) / ${par(num(2 * a), a < 0)} = (${num(-b)} ± ${Math.sqrt(D)}) / ${par(num(2 * a), a < 0)}`, `<b>x₁ = ${num(x1)}, x₂ = ${num(x2)}</b>`],
  };
}

function trigo() {
  const v = pick(['gk', 'ak', 'winkel', 'cos']);
  const al = ri(15, 75);
  if (v === 'gk') {
    const c = ri(4, 30), a = r2(c * Math.sin(deg(al)));
    return { prompt: 'Rechtwinkliges Dreieck (γ = 90°). Berechne die Gegenkathete a – auf 2 Dezimalen.', text: true,
      question: `Hypotenuse c = ${c} cm, Winkel α = ${al}°`, inputs: [{ label: 'a ≈', answer: a, unit: 'cm', tol: 0.02 }],
      steps: ['sin α = Gegenkathete : Hypotenuse → a = c · sin α', `a = ${c} · sin ${al}° ≈ <b>${num(a)} cm</b>`] };
  }
  if (v === 'ak') {
    const b = ri(3, 25), a = r2(b * Math.tan(deg(al)));
    return { prompt: 'Rechtwinkliges Dreieck (γ = 90°). Berechne die Gegenkathete a – auf 2 Dezimalen.', text: true,
      question: `Ankathete b = ${b} cm, Winkel α = ${al}°`, inputs: [{ label: 'a ≈', answer: a, unit: 'cm', tol: 0.02 }],
      steps: ['tan α = Gegenkathete : Ankathete → a = b · tan α', `a = ${b} · tan ${al}° ≈ <b>${num(a)} cm</b>`] };
  }
  if (v === 'winkel') {
    const c = ri(8, 30), a = ri(2, c - 2), w = Math.round(Math.asin(a / c) * 1800 / Math.PI) / 10;
    return { prompt: 'Rechtwinkliges Dreieck (γ = 90°). Berechne den Winkel α – auf 1 Dezimale.', text: true,
      question: `Gegenkathete a = ${a} cm, Hypotenuse c = ${c} cm`, inputs: [{ label: 'α ≈', answer: w, unit: '°', tol: 0.15 }],
      steps: [`sin α = a : c = ${a} : ${c}`, `α = sin⁻¹(${a} : ${c}) ≈ <b>${num(w)}°</b>`] };
  }
  const a = ri(4, 15), b = ri(4, 15), g = pick([30, 40, 50, 60, 70, 80, 100, 110, 120]);
  const c = r2(Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(deg(g))));
  return { prompt: 'Allgemeines Dreieck: Berechne c mit dem Cosinussatz – auf 2 Dezimalen.', text: true,
    question: `a = ${a} cm, b = ${b} cm, γ = ${g}°`, inputs: [{ label: 'c ≈', answer: c, unit: 'cm', tol: 0.02 }],
    steps: ['c² = a² + b² − 2ab · cos γ', `c² = ${a * a} + ${b * b} − ${2 * a * b} · cos ${g}°`, `c ≈ <b>${num(c)} cm</b>`] };
}

function vektor() {
  const V = (x, y) => `(${num(x)} | ${num(y)})`;
  const a1 = nz(-6, 6), a2 = nz(-6, 6), b1 = nz(-6, 6), b2 = nz(-6, 6);
  const v = pick(['summe', 'linear', 'skalar', 'betrag', 'ab', 'winkel']);
  if (v === 'summe') return { prompt: 'Berechne a + b.', question: `a = ${V(a1, a2)}, b = ${V(b1, b2)}`,
    inputs: [{ label: 'x =', answer: a1 + b1 }, { label: 'y =', answer: a2 + b2 }], steps: ['Komponentenweise addieren:', `a + b = <b>${V(a1 + b1, a2 + b2)}</b>`] };
  if (v === 'linear') {
    const k = pick([2, 3, -2]);
    return { prompt: `Berechne ${num(k)} · a ${M} b.`, question: `a = ${V(a1, a2)}, b = ${V(b1, b2)}`,
      inputs: [{ label: 'x =', answer: k * a1 - b1 }, { label: 'y =', answer: k * a2 - b2 }],
      steps: [`${num(k)} · a = ${V(k * a1, k * a2)}`, `${V(k * a1, k * a2)} ${M} ${V(b1, b2)} = <b>${V(k * a1 - b1, k * a2 - b2)}</b>`] };
  }
  if (v === 'skalar') {
    const s = a1 * b1 + a2 * b2;
    return { prompt: 'Berechne das Skalarprodukt a · b.', question: `a = ${V(a1, a2)}, b = ${V(b1, b2)}`,
      inputs: [{ label: 'a · b =', answer: s }],
      steps: [`a₁ · b₁ + a₂ · b₂ = ${par(num(a1), a1 < 0)} · ${par(num(b1), b1 < 0)} + ${par(num(a2), a2 < 0)} · ${par(num(b2), b2 < 0)} = <b>${num(s)}</b>`, s === 0 ? 'Skalarprodukt 0 → die Vektoren stehen normal aufeinander!' : ''].filter(Boolean) };
  }
  if (v === 'betrag') {
    const [p, q, r] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15]]);
    const x = p * pick([1, -1]), y = q * pick([1, -1]);
    return { prompt: 'Berechne die Länge (den Betrag) des Vektors.', question: `a = ${V(x, y)}`, inputs: [{ label: '|a| =', answer: r }],
      steps: [`|a| = √(${par(num(x), x < 0)}² + ${par(num(y), y < 0)}²) = √${p * p + q * q} = <b>${r}</b>`] };
  }
  if (v === 'ab') return { prompt: 'Berechne den Vektor AB.', question: `A${V(a1, a2)}, B${V(b1, b2)}`,
    inputs: [{ label: 'x =', answer: b1 - a1 }, { label: 'y =', answer: b2 - a2 }], steps: ['Spitze minus Schaft: AB = B − A', `AB = <b>${V(b1 - a1, b2 - a2)}</b>`] };
  const dot = a1 * b1 + a2 * b2, la = Math.hypot(a1, a2), lb = Math.hypot(b1, b2);
  const w = Math.round(Math.acos(Math.max(-1, Math.min(1, dot / (la * lb)))) * 1800 / Math.PI) / 10;
  return { prompt: 'Berechne den Winkel zwischen a und b – auf 1 Dezimale.', question: `a = ${V(a1, a2)}, b = ${V(b1, b2)}`,
    inputs: [{ label: 'φ ≈', answer: w, unit: '°', tol: 0.15 }],
    steps: ['cos φ = (a · b) / (|a| · |b|)', `a · b = ${num(dot)}, |a| ≈ ${num(r2(la))}, |b| ≈ ${num(r2(lb))}`, `φ ≈ <b>${num(w)}°</b>`] };
}

function zahlensystem() {
  const n = ri(5, 63), bin = n.toString(2);
  const parts = bin.split('').map((d, i) => d === '1' ? 2 ** (bin.length - 1 - i) : 0).filter(Boolean);
  if (Math.random() < 0.5) return { prompt: 'Rechne die Binärzahl ins Zehnersystem um.', question: `${bin}<sub>2</sub>`, inputs: [{ label: '=', answer: n }],
    steps: ['Stellenwerte von rechts: 1, 2, 4, 8, 16, 32 …', `${parts.join(' + ')} = <b>${n}</b>`] };
  return { prompt: 'Schreibe die Zahl im Binärsystem (nur 0 und 1).', question: `${n}<sub>10</sub>`, inputs: [{ label: '=', answer: Number(bin), show: bin }],
    steps: [`${n} = ${parts.join(' + ')}`, `Stellen mit 1 markieren: <b>${bin}<sub>2</sub></b>`] };
}

function teiler() {
  const f = n => { const out = []; let d = 2; while (n > 1) { while (n % d === 0) { out.push(d); n /= d; } d++; } return out.join(' · '); };
  const g = pick([2, 3, 4, 5, 6, 7, 8, 9, 12]), a = g * ri(2, 12); let b; do { b = g * ri(2, 12); } while (b === a);
  const G = gcd(a, b), K = a * b / G;
  if (Math.random() < 0.5) return { prompt: 'Berechne den größten gemeinsamen Teiler.', question: `ggT(${a}, ${b})`, inputs: [{ label: '=', answer: G }],
    steps: [`${a} = ${f(a)}`, `${b} = ${f(b)}`, `Gemeinsame Primfaktoren multiplizieren: <b>${G}</b>`] };
  return { prompt: 'Berechne das kleinste gemeinsame Vielfache.', question: `kgV(${a}, ${b})`, inputs: [{ label: '=', answer: K }],
    steps: [`${a} = ${f(a)}`, `${b} = ${f(b)}`, `Alle Primfaktoren in der höchsten Anzahl: <b>${K}</b>`, `(Tipp: kgV = a · b : ggT = ${a} · ${b} : ${G})`] };
}


// Textaufgaben aus dem Alltag (passend zum Stoff der 5. Klasse)
function textaufgabe() {
  const name = pick(['Lena', 'Jonas', 'Mia', 'David', 'Sophie', 'Elias', 'Anna', 'Paul']);
  const v = pick(['handy', 'handy2', 'fahrt', 'fahrzeit', 'kino', 'sparen', 'leiter', 'baum', 'rechteck', 'zinsen']);
  if (v === 'handy') {
    const G = ri(5, 15), p = pick([1, 2, 3]), x = ri(3, 20), K = G + p * x;
    return { prompt: 'Textaufgabe – Handytarif', text: true, question: `Ein Handytarif kostet ${G} € Grundgebühr pro Monat und ${p} € pro verbrauchtem GB. ${name} verbraucht in einem Monat ${x} GB. Wie viel muss ${name} zahlen?`,
      inputs: [{ label: 'Kosten', answer: K, unit: '€' }], steps: ['Kosten = Grundgebühr + Preis pro GB · GB', `K = ${G} + ${p} · ${x}`, `<b>K = ${K} €</b>`, 'Das ist eine lineare Funktion: K(x) = ' + p + 'x + ' + G] };
  }
  if (v === 'handy2') {
    const G = ri(5, 15), p = pick([2, 3, 4]), x = ri(3, 15), K = G + p * x;
    return { prompt: 'Textaufgabe – Handytarif', text: true, question: `Ein Tarif kostet ${G} € pro Monat plus ${p} € pro GB. ${name}s Rechnung beträgt ${K} €. Wie viele GB hat ${name} verbraucht?`,
      inputs: [{ label: 'x =', answer: x, unit: 'GB' }], steps: [`Gleichung aufstellen: ${G} + ${p}x = ${K}`, `${p}x = ${K - G}`, `<b>x = ${x} GB</b>`] };
  }
  if (v === 'fahrt') {
    const sp = ri(4, 12) * 10, t = pick([0.5, 1, 1.5, 2, 2.5, 3]), s = sp * t;
    return { prompt: 'Textaufgabe – Geschwindigkeit', text: true, question: `Ein Zug fährt mit durchschnittlich ${sp} km/h. Wie weit kommt er in ${num(t)} Stunden?`,
      inputs: [{ label: 's =', answer: s, unit: 'km' }], steps: ['Weg = Geschwindigkeit · Zeit (s = v · t)', `s = ${sp} · ${num(t)}`, `<b>s = ${num(s)} km</b>`] };
  }
  if (v === 'fahrzeit') {
    const sp = pick([40, 50, 60, 80, 90, 100, 120]), min = pick([15, 30, 45, 60, 90, 120]), s = sp * min / 60;
    return { prompt: 'Textaufgabe – Fahrzeit', text: true, question: `${name} fährt mit dem Auto der Eltern mit: ${num(s)} km bei durchschnittlich ${sp} km/h. Wie viele Minuten dauert die Fahrt?`,
      inputs: [{ label: 't =', answer: min, unit: 'min' }], steps: ['Zeit = Weg : Geschwindigkeit (t = s : v)', `t = ${num(s)} : ${sp} = ${num(min / 60)} h`, `${num(min / 60)} h · 60 = <b>${min} min</b>`] };
  }
  if (v === 'kino') {
    const E = ri(8, 12), Kp = E - ri(2, 4), x = ri(1, 5), y = ri(1, 6), n = x + y, P = E * x + Kp * y;
    return { prompt: 'Textaufgabe – Gleichungssystem', text: true, question: `Eine Gruppe von ${n} Personen geht ins Kino. Erwachsene zahlen ${E} €, Kinder ${Kp} €. Insgesamt zahlen sie ${P} €. Wie viele Erwachsene (x) und Kinder (y) sind es?`,
      inputs: [{ label: 'x =', answer: x }, { label: 'y =', answer: y }],
      steps: [`I: x + y = ${n}`, `II: ${E}x + ${Kp}y = ${P}`, `Aus I: y = ${n} − x → in II einsetzen: ${E}x + ${Kp}(${n} − x) = ${P}`, `${E - Kp}x = ${P - Kp * n} → <b>x = ${x}</b>, <b>y = ${y}</b>`] };
  }
  if (v === 'sparen') {
    const S = ri(0, 10) * 5, w = pick([5, 8, 10, 12, 15]), n = ri(4, 20), Z = S + w * n;
    return { prompt: 'Textaufgabe – Sparen', text: true, question: `${name} hat schon ${S} € gespart und legt jede Woche ${w} € dazu. Nach wie vielen Wochen hat ${name} ${Z} € für neue Kopfhörer?`,
      inputs: [{ label: 'n =', answer: n, unit: 'Wochen' }], steps: [`Gleichung: ${S} + ${w} · n = ${Z}`, `${w} · n = ${Z - S}`, `<b>n = ${n} Wochen</b>`] };
  }
  if (v === 'leiter') {
    const [a0, b0, c0] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15]]), f = pick([0.5, 1]);
    const a = a0 * f, h = b0 * f, L = c0 * f;
    return { prompt: 'Textaufgabe – Pythagoras', text: true, question: `Eine ${num(L)} m lange Leiter lehnt an einer Hauswand. Ihr Fuß steht ${num(a)} m von der Wand entfernt. In welcher Höhe berührt sie die Wand?`,
      inputs: [{ label: 'h =', answer: h, unit: 'm' }], steps: ['Wand, Boden und Leiter bilden ein rechtwinkliges Dreieck – die Leiter ist die Hypotenuse.', `h² = ${num(L)}² − ${num(a)}² = ${num(L * L)} − ${num(a * a)} = ${num(h * h)}`, `<b>h = ${num(h)} m</b>`] };
  }
  if (v === 'baum') {
    const d = ri(10, 40), al = pick([25, 30, 35, 40, 45, 50]), h = Math.round(d * Math.tan(al * Math.PI / 180) * 100) / 100;
    return { prompt: 'Textaufgabe – Trigonometrie (auf 2 Dezimalen)', text: true, question: `${name} steht ${d} m von einem Baum entfernt und sieht die Baumspitze unter einem Höhenwinkel von ${al}°. Wie hoch ist der Baum? (Augenhöhe vernachlässigen)`,
      inputs: [{ label: 'h ≈', answer: h, unit: 'm', tol: 0.02 }], steps: ['tan α = Gegenkathete : Ankathete = Höhe : Abstand', `h = ${d} · tan ${al}°`, `<b>h ≈ ${num(h)} m</b>`] };
  }
  if (v === 'rechteck') {
    const b = ri(3, 12), k = ri(1, 6), A = b * (b + k);
    return { prompt: 'Textaufgabe – quadratische Gleichung', text: true, question: `Ein rechteckiges Beet ist ${k} m länger als breit. Seine Fläche beträgt ${A} m². Wie breit ist das Beet?`,
      inputs: [{ label: 'b =', answer: b, unit: 'm' }], steps: [`b · (b + ${k}) = ${A}`, `b² + ${k}b − ${A} = 0`, `Lösungsformel → b = ${b} (die negative Lösung passt nicht zu einer Länge)`, `<b>b = ${b} m</b>`] };
  }
  const K = ri(4, 40) * 50, p = pick([1, 1.5, 2, 2.5, 3, 4]), Z = K * p / 100;
  return { prompt: 'Textaufgabe – Zinsen', text: true, question: `${name}s Oma legt ${K} € für ein Jahr auf ein Sparbuch mit ${num(p)} % Zinsen. Wie viele Zinsen bekommt sie nach einem Jahr?`,
    inputs: [{ label: 'Z =', answer: Z, unit: '€' }], steps: ['Zinsen = Kapital · p / 100', `Z = ${K} · ${num(p)} / 100`, `<b>Z = ${num(Z)} €</b>`] };
}

export const TOPICS = [
  { lp: true, id: 'quadratisch', name: 'Quadratische Gleichungen', icon: '🧮', gen: quadratisch },
  { lp: true, id: 'gleichungen', name: 'Lineare Gleichungen', icon: '⚖️', gen: gleichung },
  { lp: true, id: 'systeme', name: 'Gleichungs­systeme', icon: '🔀', gen: system },
  { lp: true, id: 'funktionen', name: 'Lineare Funktionen', icon: '📈', gen: funktion },
  { lp: true, id: 'trigo', name: 'Trigonometrie', icon: '📏', gen: trigo },
  { lp: true, id: 'vektoren', name: 'Vektoren', icon: '➡️', gen: vektor },
  { lp: true, id: 'potenzen', name: 'Potenzen', icon: '🔢', gen: potenz },
  { lp: true, id: 'binaer', name: 'Zahlensysteme', icon: '💻', gen: zahlensystem },
  { lp: true, id: 'teiler', name: 'ggT & kgV', icon: '🔗', gen: teiler },
  { lp: true, id: 'text', name: 'Textaufgaben', icon: '📝', gen: textaufgabe },
  { id: 'brueche', name: 'Bruchrechnen', icon: '🍕', gen: bruch },
  { id: 'prozent', name: 'Prozent', icon: '💯', gen: prozent },
  { id: 'pythagoras', name: 'Pythagoras', icon: '📐', gen: pythagoras },
];

export function parseNumber(s) {
  s = String(s).trim();
  // Handschrift: O → 0, l/I/| → 1, ÷/: als Bruchstrich, × entfernen
  if (/^[-−–+\s\doOlI|.,/÷:]+$/.test(s) && /\d/.test(s)) s = s.replace(/[oO]/g, '0').replace(/[lI|]/g, '1').replace(/[÷:]/g, '/');
  s = s.replace(/[−–]/g, '-').replace(/\s|€|%|cm|°/g, '').replace(/^[a-z]+=/i, '').replace(/,/g, '.');
  if (!s) return NaN;
  if (/^[-+]?\d+(\.\d+)?\/[-+]?\d+(\.\d+)?$/.test(s)) {
    const [a, b] = s.split('/').map(Number);
    return b === 0 ? NaN : a / b;
  }
  if (/^[-+]?(\d+\.?\d*|\.\d+)$/.test(s)) return Number(s);
  return NaN;
}

// true / false, oder null wenn die Eingabe keine Zahl ist
export function checkNumber(input, answer, tolerance) {
  const v = parseNumber(input);
  if (Number.isNaN(v)) return null;
  const tol = tolerance ?? (Number.isInteger(answer) ? 1e-9 : 0.006);
  return Math.abs(v - answer) <= tol;
}
