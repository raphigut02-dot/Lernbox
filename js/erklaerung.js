// Erklärungen zu jedem Mathe-Aufgabentyp: Regel, durchgerechnetes Beispiel, typische Fehler.
// Alles fest hinterlegt – funktioniert offline und ohne KI.

const F = (z, n) => `<span class="frac"><span>${z}</span><span>${n}</span></span>`;
const ex = lines => `<div class="ex-box">${lines.map(l => `<div>${l}</div>`).join('')}</div>`;

export const EXPLAIN = {
  textaufgabe: {
    title: 'Textaufgaben lösen',
    rule: `<ol><li><b>Genau lesen</b> – am besten zweimal.</li><li><b>Gegeben / gesucht</b> herausschreiben (mit Einheiten!).</li>
      <li>Passende <b>Formel oder Gleichung</b> aufstellen – oft hilft eine Skizze.</li><li><b>Ausrechnen</b> und prüfen: Ist das Ergebnis sinnvoll?</li>
      <li>Einen <b>Antwortsatz</b> formulieren.</li></ol>`,
    example: ex(['Tarif: 8 € Grundgebühr + 2 € pro GB, 5 GB verbraucht', 'Gegeben: G = 8, p = 2, x = 5 · Gesucht: Kosten K', 'K = 8 + 2 · 5 = <b>18 €</b>', 'Antwort: Der Monat kostet 18 €.']),
    mistakes: ['Einheiten vergessen oder vermischen (Minuten und Stunden!)', 'Das Falsche ausrechnen – lies die Frage am Ende nochmal'],
  },
  'gleichung-lin': {
    title: 'Lineare Gleichungen lösen',
    rule: `<p>Ziel: <b>x steht allein</b> auf einer Seite. Die Gleichung bleibt richtig, solange du auf <b>beiden Seiten dasselbe</b> machst.</p>
      <ol><li>Alle x-Glieder auf eine Seite, alle Zahlen auf die andere (mit der Gegenrechnung: aus + wird −).</li>
      <li>Zusammenfassen.</li><li>Durch die Zahl vor dem x dividieren.</li></ol>`,
    example: ex(['3x + 4 = x + 10 &nbsp;&nbsp;| − x', '2x + 4 = 10 &nbsp;&nbsp;| − 4', '2x = 6 &nbsp;&nbsp;| : 2', '<b>x = 3</b>', 'Probe: 3·3 + 4 = 13 und 3 + 10 = 13 ✓']),
    mistakes: ['Nur auf einer Seite rechnen', 'Vorzeichen vergessen, wenn ein Glied die Seite wechselt', 'Durch eine negative Zahl dividieren und das Minus vergessen'],
  },
  'gleichung-klammer': {
    title: 'Gleichungen mit Klammern',
    rule: `<p>Zuerst die <b>Klammer auflösen</b> (Distributivgesetz): a · (b + c) = a·b + a·c. Dann wie eine normale lineare Gleichung lösen.</p>`,
    example: ex(['2 · (x + 3) = 14', '2x + 6 = 14 &nbsp;&nbsp;| − 6', '2x = 8 &nbsp;&nbsp;| : 2', '<b>x = 4</b>', 'Schneller: zuerst durch 2 → x + 3 = 7 → x = 4']),
    mistakes: ['Nur das erste Glied in der Klammer multiplizieren', 'Bei einem Minus vor der Klammer die Vorzeichen nicht umdrehen: −2·(x − 3) = −2x + 6'],
  },
  'bruch-add': {
    title: 'Brüche addieren und subtrahieren',
    rule: `<ol><li><b>Gemeinsamen Nenner</b> suchen (am besten das kgV der Nenner).</li><li>Beide Brüche darauf <b>erweitern</b>.</li>
      <li>Nur die <b>Zähler</b> addieren bzw. subtrahieren – der Nenner bleibt.</li><li>Am Ende <b>kürzen</b>.</li></ol>`,
    example: ex([`${F(1, 4)} + ${F(1, 6)} &nbsp;→ gemeinsamer Nenner 12`, `${F(3, 12)} + ${F(2, 12)} = <b>${F(5, 12)}</b>`]),
    mistakes: ['Nenner einfach mitaddieren (1/4 + 1/6 ist NICHT 2/10)', 'Beim Erweitern nur den Nenner, aber nicht den Zähler multiplizieren'],
  },
  'bruch-mul': {
    title: 'Brüche multiplizieren',
    rule: `<p><b>Zähler mal Zähler, Nenner mal Nenner.</b> Einen gemeinsamen Nenner brauchst du hier nicht! Tipp: Vorher über Kreuz kürzen spart Arbeit.</p>`,
    example: ex([`${F(2, 3)} · ${F(9, 4)} = ${F('2·9', '3·4')} = ${F(18, 12)} = <b>${F(3, 2)}</b>`]),
    mistakes: ['Einen gemeinsamen Nenner bilden (unnötig)', 'Das Ergebnis nicht kürzen'],
  },
  'bruch-div': {
    title: 'Durch einen Bruch dividieren',
    rule: `<p>Durch einen Bruch dividierst du, indem du mit seinem <b>Kehrwert multiplizierst</b> (Zähler und Nenner tauschen).</p>`,
    example: ex([`${F(3, 4)} : ${F(2, 5)} = ${F(3, 4)} · ${F(5, 2)} = <b>${F(15, 8)}</b>`]),
    mistakes: ['Den Kehrwert vom ersten statt vom zweiten Bruch nehmen', 'Das Minus beim Kehrwert verlieren'],
  },
  'potenz-wert': {
    title: 'Potenzen berechnen',
    rule: `<ul><li>aⁿ heißt: a wird n-mal mit sich selbst multipliziert.</li><li><b>a⁰ = 1</b> (für jede Zahl außer 0).</li>
      <li><b>Negative Hochzahl = Kehrwert:</b> a⁻ⁿ = 1 / aⁿ.</li><li>Negative Basis: gerade Hochzahl → positiv, ungerade → negativ.</li></ul>`,
    example: ex(['2³ = 2 · 2 · 2 = 8', '5⁰ = 1', `2⁻³ = ${F(1, '2³')} = ${F(1, 8)}`, '(−2)³ = −8, &nbsp;(−2)⁴ = 16']),
    mistakes: ['2³ als 2 · 3 rechnen', 'Bei negativer Hochzahl ein negatives Ergebnis erwarten (2⁻³ ist positiv!)'],
  },
  'potenz-regel': {
    title: 'Rechenregeln für Potenzen',
    rule: `<p>Gilt nur bei <b>gleicher Basis</b>:</p><ul><li>Multiplizieren → Hochzahlen <b>addieren</b>: aᵐ · aⁿ = aᵐ⁺ⁿ</li>
      <li>Dividieren → Hochzahlen <b>subtrahieren</b>: aᵐ : aⁿ = aᵐ⁻ⁿ</li><li>Potenzieren → Hochzahlen <b>multiplizieren</b>: (aᵐ)ⁿ = aᵐ·ⁿ</li></ul>`,
    example: ex(['a³ · a⁵ = a⁸', 'a⁷ : a² = a⁵', '(a²)⁴ = a⁸']),
    mistakes: ['Bei a³ · a⁵ die Hochzahlen multiplizieren (falsch: a¹⁵)'],
  },
  'potenz-gleitkomma': {
    title: 'Gleitkommadarstellung (Zehnerpotenzen)',
    rule: `<p>Jede Zahl lässt sich als <b>a · 10ⁿ</b> schreiben, wobei genau <b>eine Ziffer (nicht 0) vor dem Komma</b> steht. Zähle, um wie viele Stellen du das Komma verschiebst:</p>
      <ul><li>Große Zahl (Komma nach links) → <b>positive</b> Hochzahl</li><li>Kleine Zahl unter 1 (Komma nach rechts) → <b>negative</b> Hochzahl</li></ul>`,
    example: ex(['45 000 = 4,5 · 10⁴ &nbsp;(Komma 4 Stellen nach links)', '0,0032 = 3,2 · 10⁻³ &nbsp;(Komma 3 Stellen nach rechts)']),
    mistakes: ['Die Nullen zählen statt der Stellen, um die das Komma wandert', 'Das Vorzeichen der Hochzahl vertauschen'],
  },
  'prozent-W': {
    title: 'Prozentwert berechnen',
    rule: `<p><b>Prozentwert = Grundwert · p / 100</b><br>„p % von G“ heißt: G mal p durch 100.</p>`,
    example: ex(['20 % von 80 €', '80 · 20 / 100 = <b>16 €</b>', 'Kopfrechentrick: 10 % = durch 10 → 8 €, also 20 % = 16 €']),
    mistakes: ['Grundwert und Prozentwert verwechseln', 'Durch 100 zu teilen vergessen'],
  },
  'prozent-p': {
    title: 'Prozentsatz berechnen',
    rule: `<p><b>Prozentsatz = Prozentwert : Grundwert · 100</b><br>Der Grundwert ist immer „das Ganze“ (100 %).</p>`,
    example: ex(['Wie viel Prozent sind 15 € von 60 €?', '15 : 60 = 0,25', '0,25 · 100 = <b>25 %</b>']),
    mistakes: ['Grundwert : Prozentwert rechnen (umgekehrt)'],
  },
  'prozent-G': {
    title: 'Grundwert berechnen',
    rule: `<p><b>Grundwert = Prozentwert : p · 100</b><br>Überlege: Wie viel ist 1 %? Dann mal 100.</p>`,
    example: ex(['30 % sind 12 €. Wie viel sind 100 %?', '1 % = 12 : 30 = 0,4 €', '100 % = 0,4 · 100 = <b>40 €</b>']),
    mistakes: ['Prozentwert · p rechnen statt dividieren'],
  },
  'prozent-rabatt': {
    title: 'Rabatt – Preis nach Reduktion',
    rule: `<p>Bei <b>p % Rabatt</b> bleiben <b>(100 − p) %</b> vom Preis übrig.<br>Neuer Preis = alter Preis · (100 − p) / 100</p>`,
    example: ex(['80 € minus 25 %', 'Es bleiben 75 %: 80 · 75 / 100 = <b>60 €</b>', 'Oder: Rabatt 80 · 0,25 = 20 € → 80 − 20 = 60 €']),
    mistakes: ['Nur den Rabatt ausrechnen und vergessen, ihn abzuziehen'],
  },
  pythagoras: {
    title: 'Satz des Pythagoras',
    rule: `<p>Im <b>rechtwinkligen</b> Dreieck gilt: <b>c² = a² + b²</b><br>c ist die <b>Hypotenuse</b> – die längste Seite, gegenüber dem rechten Winkel.</p>
      <ul><li>Hypotenuse gesucht: c = √(a² + b²)</li><li>Kathete gesucht: b = √(c² − a²)</li></ul>`,
    example: ex(['a = 3, b = 4', 'c² = 9 + 16 = 25', 'c = √25 = <b>5</b>']),
    mistakes: ['Bei einer gesuchten Kathete addieren statt subtrahieren', 'Die Wurzel am Ende vergessen'],
  },
  system: {
    title: 'Gleichungssysteme lösen',
    rule: `<p><b>Additionsverfahren:</b> Multipliziere die Gleichungen so, dass eine Variable beim Addieren (oder Subtrahieren) <b>wegfällt</b>. Dann die andere ausrechnen und in eine Gleichung einsetzen.</p>
      <p>Alternativen: Einsetzungs- oder Gleichsetzungsverfahren.</p>`,
    example: ex(['I: x + y = 5', 'II: x − y = 1', 'I + II: 2x = 6 → <b>x = 3</b>', 'in I: 3 + y = 5 → <b>y = 2</b>']),
    mistakes: ['Nur eine Seite der Gleichung multiplizieren', 'Vergessen, die zweite Variable auszurechnen'],
  },
  funktion: {
    title: 'Lineare Funktion durch zwei Punkte',
    rule: `<p>f(x) = k · x + d</p><ul><li><b>Steigung:</b> k = (y₂ − y₁) : (x₂ − x₁)</li><li><b>d:</b> einen Punkt einsetzen: d = y₁ − k · x₁</li></ul>`,
    example: ex(['P(1 | 5), Q(3 | 9)', 'k = (9 − 5) : (3 − 1) = 4 : 2 = <b>2</b>', 'd = 5 − 2 · 1 = <b>3</b>', 'f(x) = 2x + 3']),
    mistakes: ['x- und y-Werte vertauschen', 'Die Reihenfolge oben und unten mischen (y₂ − y₁, aber x₁ − x₂)'],
  },
  quadratisch: {
    title: 'Quadratische Gleichungen',
    rule: `<p>Für <b>ax² + bx + c = 0</b>:</p><p class="formula">x = (−b ± √(b² − 4ac)) / (2a)</p>
      <ul><li>Diskriminante D = b² − 4ac: D > 0 → 2 Lösungen, D = 0 → 1 Lösung, D < 0 → keine.</li><li>Ohne Zahl (c = 0)? Dann geht x-Herausheben schneller.</li></ul>`,
    example: ex(['x² − 5x + 6 = 0 → a = 1, b = −5, c = 6', 'D = 25 − 24 = 1', 'x = (5 ± 1) / 2', '<b>x₁ = 3, x₂ = 2</b>']),
    mistakes: ['Bei −b das Vorzeichen falsch (b = −5 → −b = +5)', 'Durch 2 statt durch 2a dividieren'],
  },
  'quadratisch-heraus': {
    title: 'Quadratische Gleichungen ohne Zahl',
    rule: `<p>Fehlt die Zahl ohne x (z. B. x² + 5x = 0), kannst du <b>x herausheben</b>. Ein Produkt ist 0, wenn <b>einer der Faktoren 0</b> ist.</p>`,
    example: ex(['x² − 7x = 0', 'x · (x − 7) = 0', 'x = 0 oder x − 7 = 0', '<b>x₁ = 0, x₂ = 7</b>']),
    mistakes: ['Durch x dividieren – dabei geht die Lösung x = 0 verloren!'],
  },
  'trigo-gk': {
    title: 'Seite mit Sinus berechnen',
    rule: `<p>Im rechtwinkligen Dreieck, vom Winkel α aus gesehen:</p><ul><li><b>sin α = Gegenkathete : Hypotenuse</b></li><li>cos α = Ankathete : Hypotenuse</li><li>tan α = Gegenkathete : Ankathete</li></ul>
      <p>Gegeben Hypotenuse, gesucht Gegenkathete → <b>Sinus</b>: a = c · sin α</p><p>⚠️ Taschenrechner auf <b>DEG</b> (Grad) stellen!</p>`,
    example: ex(['c = 10 cm, α = 30°', 'a = 10 · sin 30° = 10 · 0,5 = <b>5 cm</b>']),
    mistakes: ['Taschenrechner steht auf RAD statt DEG', 'Ankathete und Gegenkathete verwechseln (Gegenkathete liegt dem Winkel gegenüber)'],
  },
  'trigo-ak': {
    title: 'Seite mit Tangens berechnen',
    rule: `<p><b>tan α = Gegenkathete : Ankathete</b><br>Gegeben Ankathete, gesucht Gegenkathete → a = b · tan α</p><p>⚠️ Taschenrechner auf <b>DEG</b>!</p>`,
    example: ex(['b = 8 cm, α = 45°', 'a = 8 · tan 45° = 8 · 1 = <b>8 cm</b>']),
    mistakes: ['Sinus statt Tangens nehmen, obwohl keine Hypotenuse vorkommt'],
  },
  'trigo-winkel': {
    title: 'Winkel berechnen',
    rule: `<p>Seitenverhältnis bilden, dann mit der <b>Umkehrfunktion</b> (am Taschenrechner meist SHIFT + sin) den Winkel ausrechnen:</p><p class="formula">sin α = a : c &nbsp;→&nbsp; α = sin⁻¹(a : c)</p>`,
    example: ex(['a = 5 cm, c = 10 cm', 'sin α = 5 : 10 = 0,5', 'α = sin⁻¹(0,5) = <b>30°</b>']),
    mistakes: ['sin(0,5) statt sin⁻¹(0,5) rechnen'],
  },
  'trigo-cos': {
    title: 'Cosinussatz',
    rule: `<p>Für <b>jedes</b> Dreieck (nicht nur rechtwinklige):</p><p class="formula">c² = a² + b² − 2ab · cos γ</p><p>γ ist der Winkel <b>zwischen</b> a und b. Am Ende die Wurzel ziehen.</p>`,
    example: ex(['a = 3, b = 4, γ = 90°', 'c² = 9 + 16 − 24 · cos 90° = 25 − 0 = 25', 'c = <b>5</b> &nbsp;(das ist genau Pythagoras!)']),
    mistakes: ['Die Wurzel vergessen', 'Bei γ über 90° ist cos γ negativ – dann wird c² größer'],
  },
  'vektor-summe': {
    title: 'Vektoren addieren',
    rule: `<p>Vektoren werden <b>komponentenweise</b> addiert: x mit x, y mit y.</p><p class="formula">(a₁ | a₂) + (b₁ | b₂) = (a₁ + b₁ | a₂ + b₂)</p>`,
    example: ex(['(2 | −1) + (3 | 4) = (5 | 3)']),
    mistakes: ['x und y durcheinanderbringen'],
  },
  'vektor-linear': {
    title: 'Mit Vektoren rechnen',
    rule: `<p>Zuerst <b>mit der Zahl multiplizieren</b> (jede Komponente), dann komponentenweise addieren oder subtrahieren.</p>`,
    example: ex(['a = (1 | 3), b = (2 | −1)', '2 · a = (2 | 6)', '2a − b = (2 − 2 | 6 − (−1)) = <b>(0 | 7)</b>']),
    mistakes: ['Minus mal Minus: 6 − (−1) = 7, nicht 5'],
  },
  'vektor-skalar': {
    title: 'Skalarprodukt',
    rule: `<p class="formula">a · b = a₁ · b₁ + a₂ · b₂</p><p>Das Ergebnis ist eine <b>Zahl</b>, kein Vektor. Ist es <b>0</b>, stehen die Vektoren <b>normal (90°)</b> aufeinander.</p>`,
    example: ex(['(2 | 3) · (4 | −1) = 2·4 + 3·(−1) = 8 − 3 = <b>5</b>']),
    mistakes: ['Einen Vektor als Ergebnis angeben'],
  },
  'vektor-betrag': {
    title: 'Länge eines Vektors',
    rule: `<p>Die Länge (der Betrag) kommt aus dem Pythagoras:</p><p class="formula">|a| = √(a₁² + a₂²)</p>`,
    example: ex(['a = (−3 | 4)', '|a| = √(9 + 16) = √25 = <b>5</b>']),
    mistakes: ['(−3)² ist +9, nicht −9'],
  },
  'vektor-ab': {
    title: 'Vektor zwischen zwei Punkten',
    rule: `<p><b>Spitze minus Schaft:</b> AB = B − A (Ziel minus Start).</p>`,
    example: ex(['A(1 | 2), B(4 | −2)', 'AB = (4 − 1 | −2 − 2) = <b>(3 | −4)</b>']),
    mistakes: ['A − B rechnen – dann zeigt der Vektor in die falsche Richtung'],
  },
  'vektor-winkel': {
    title: 'Winkel zwischen zwei Vektoren',
    rule: `<p class="formula">cos φ = (a · b) : (|a| · |b|)</p><ol><li>Skalarprodukt ausrechnen.</li><li>Beide Längen ausrechnen.</li><li>Dividieren und mit cos⁻¹ den Winkel bestimmen.</li></ol>`,
    example: ex(['a = (1 | 0), b = (1 | 1)', 'a · b = 1, |a| = 1, |b| = √2', 'cos φ = 1 : √2 ≈ 0,707 → <b>φ = 45°</b>']),
    mistakes: ['cos statt cos⁻¹ verwenden', 'Taschenrechner auf RAD'],
  },
  'binaer-dez': {
    title: 'Binärzahl → Zehnersystem',
    rule: `<p>Jede Stelle hat einen Wert – von rechts: <b>1, 2, 4, 8, 16, 32, 64 …</b> (immer das Doppelte). Addiere die Werte aller Stellen mit einer <b>1</b>.</p>`,
    example: ex(['1011₂', '= 8 + 0 + 2 + 1', '= <b>11</b>']),
    mistakes: ['Von links statt von rechts mit 1 beginnen'],
  },
  'dez-binaer': {
    title: 'Zehnersystem → Binärzahl',
    rule: `<p>Ziehe immer die <b>größte passende Zweierpotenz</b> ab (32, 16, 8, 4, 2, 1). Jede verwendete Potenz bekommt eine <b>1</b>, jede ausgelassene eine <b>0</b>.</p><p>Oder: immer durch 2 teilen und die Reste von unten nach oben lesen.</p>`,
    example: ex(['13 = 8 + 4 + 1', '8 ✓ · 4 ✓ · 2 ✗ · 1 ✓', '= <b>1101₂</b>']),
    mistakes: ['Die Nullen für ausgelassene Stellen vergessen'],
  },
  ggt: {
    title: 'Größter gemeinsamer Teiler (ggT)',
    rule: `<p>Beide Zahlen in <b>Primfaktoren</b> zerlegen, dann die <b>gemeinsamen</b> Faktoren multiplizieren.</p>`,
    example: ex(['12 = 2 · 2 · 3', '18 = 2 · 3 · 3', 'gemeinsam: 2 · 3 = <b>6</b>']),
    mistakes: ['Alle Faktoren multiplizieren (das wäre das kgV)'],
  },
  kgv: {
    title: 'Kleinstes gemeinsames Vielfaches (kgV)',
    rule: `<p>Beide Zahlen in Primfaktoren zerlegen und <b>jeden Faktor so oft</b> nehmen, wie er <b>höchstens</b> in einer Zahl vorkommt. Abkürzung: kgV = a · b : ggT.</p>`,
    example: ex(['12 = 2 · 2 · 3', '18 = 2 · 3 · 3', 'kgV = 2 · 2 · 3 · 3 = <b>36</b>', 'Kontrolle: 12 · 18 : 6 = 36 ✓']),
    mistakes: ['Einfach a · b rechnen – das ist meist zu groß'],
  },
};

// Welche Erklärung passt zu dieser konkreten Aufgabe?
export function explainKey(topicId, t) {
  const q = t.question, p = t.prompt;
  switch (topicId) {
    case 'gleichungen': return q.includes('(') ? 'gleichung-klammer' : 'gleichung-lin';
    case 'brueche': return q.includes('·') ? 'bruch-mul' : q.includes(':') ? 'bruch-div' : 'bruch-add';
    case 'potenzen': return p.includes('Gleitkomma') ? 'potenz-gleitkomma' : p.includes('Fasse') ? 'potenz-regel' : 'potenz-wert';
    case 'prozent': return p.includes('Prozentwert') ? 'prozent-W' : p.includes('Prozentsatz') ? 'prozent-p' : p.includes('Grundwert') ? 'prozent-G' : 'prozent-rabatt';
    case 'pythagoras': return 'pythagoras';
    case 'systeme': return 'system';
    case 'funktionen': return 'funktion';
    case 'quadratisch': return /^x² [+−] \d*x = 0$/.test(q) ? 'quadratisch-heraus' : 'quadratisch';
    case 'trigo': return p.includes('Cosinussatz') ? 'trigo-cos' : p.includes('Winkel') ? 'trigo-winkel' : q.includes('Ankathete') ? 'trigo-ak' : 'trigo-gk';
    case 'vektoren': return p.includes('a + b') ? 'vektor-summe' : p.includes('Skalarprodukt') ? 'vektor-skalar' : p.includes('Länge') ? 'vektor-betrag'
      : p.includes('Vektor AB') ? 'vektor-ab' : p.includes('Winkel') ? 'vektor-winkel' : 'vektor-linear';
    case 'binaer': return p.includes('Binärsystem') ? 'dez-binaer' : 'binaer-dez';
    case 'teiler': return q.startsWith('ggT') ? 'ggt' : 'kgv';
    case 'text': return 'textaufgabe';
    default: return null;
  }
}
