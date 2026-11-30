// Stoff der 5. Klasse AHS nach dem österreichischen Lehrplan
// Quelle: RIS, Lehrpläne – allgemeinbildende höhere Schulen (BGBl. Nr. 88/1985 idgF), Anlage A, Oberstufe.
// Latein: vierjährige Form (1. Lernjahr). Französisch: Zweite lebende Fremdsprache sechsjährig (3. Lernjahr, A2).
// Karten: eine Zeile pro Karte, „Vorderseite | Rückseite“.

const parse = s => s.trim().split('\n').map(l => l.trim()).filter(Boolean).map(l => {
  const i = l.indexOf(' | ');
  return [l.slice(0, i).trim(), l.slice(i + 3).trim()];
});

export const LEHRPLAN_QUELLE = 'https://www.ris.bka.gv.at/GeltendeFassung.wxe?Abfrage=Bundesnormen&Gesetzesnummer=10008568';

export const LEHRPLAN = {
  mathe: {
    info: 'Mathematik, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Mengen, Zahlen und Rechengesetze', 'Aussagen und Mengen · Zahlenmengen ℕ, ℤ, ℚ, ℝ · Beträge und Intervalle · Zahlensysteme (z. B. binär) · Zehnerpotenzen · Näherungswerte · Terme und Formeln · Primzahlen und Teiler'],
      ['Gleichungen und Gleichungssysteme', 'Lineare und quadratische Gleichungen mit Lösungsfällen · Lineare Gleichungssysteme mit zwei Variablen (auch geometrisch) · Anwendungen'],
      ['Funktionen', 'Terme, Tabellen und Graphen · Lineare und quadratische Funktionen · weitere nichtlineare Funktionen · direkte und indirekte Proportionalität · Funktionen als Modelle'],
      ['Trigonometrie', 'sin, cos, tan am Einheitskreis · Gleichungen sin(α) = c · rechtwinklige und allgemeine Dreiecke (Sinus- und Cosinussatz) · Polarkoordinaten'],
      ['Vektoren und analytische Geometrie in ℝ²', 'Rechnen mit Vektoren · Einheits- und Normalvektoren · Skalarprodukt und Winkel · Geraden (Parameter- und Normalvektordarstellung) · Abstände'],
    ],
    decks: [
      { key: 'm-zahlen', name: 'Zahlen, Mengen & Rechengesetze', type: 'frage', cards: parse(`
        Was ist ℕ? | Die natürlichen Zahlen: 0, 1, 2, 3, …
        Was ist ℤ? | Die ganzen Zahlen: …, −2, −1, 0, 1, 2, …
        Was ist ℚ? | Die rationalen Zahlen: alle Zahlen, die sich als Bruch a/b schreiben lassen (a, b ganz, b ≠ 0)
        Was ist ℝ? | Die reellen Zahlen: alle rationalen und irrationalen Zahlen – jeder Punkt der Zahlengeraden
        Was ist eine irrationale Zahl? | Eine Zahl, die kein Bruch ist: unendlich viele Nachkommastellen ohne Periode, z. B. √2 oder π
        Wie hängen ℕ, ℤ, ℚ und ℝ zusammen? | ℕ ⊂ ℤ ⊂ ℚ ⊂ ℝ
        Ist 0,333… (Periode 3) rational? | Ja – periodische Dezimalzahlen sind Brüche: 0,3̅ = 1/3
        Was bedeutet |−7|? | Der Betrag: Abstand von 0 auf der Zahlengeraden, also 7
        Was bedeutet das Intervall [2; 5]? | Alle reellen Zahlen von 2 bis 5, beide Grenzen gehören dazu (abgeschlossen)
        Was bedeutet das Intervall ]2; 5[? | Alle reellen Zahlen zwischen 2 und 5 ohne die Grenzen (offen)
        Was bedeutet [2; 5[? | Von 2 (inklusive) bis 5 (exklusive) – halboffenes Intervall
        Was ist A ∪ B? | Die Vereinigungsmenge: alles, was in A oder in B liegt
        Was ist A ∩ B? | Die Durchschnittsmenge: alles, was in A und in B liegt
        Was ist A \\ B? | Die Differenzmenge: alles aus A, was nicht in B liegt
        Was bedeutet A ⊆ B? | A ist Teilmenge von B: jedes Element von A liegt auch in B
        Was ist eine (mathematische) Aussage? | Ein Satz, der entweder wahr oder falsch ist
        Was ist eine Primzahl? | Eine natürliche Zahl größer als 1, die nur durch 1 und sich selbst teilbar ist
        Teilbarkeitsregel für 3 | Die Ziffernsumme ist durch 3 teilbar
        Teilbarkeitsregel für 4 | Die Zahl aus den letzten beiden Ziffern ist durch 4 teilbar
        Teilbarkeitsregel für 9 | Die Ziffernsumme ist durch 9 teilbar
        Was ist der ggT? | Der größte gemeinsame Teiler: die größte Zahl, die beide Zahlen ohne Rest teilt
        Was ist das kgV? | Das kleinste gemeinsame Vielfache zweier Zahlen
        10^a · 10^b = ? | 10^(a+b)
        10^a : 10^b = ? | 10^(a−b)
        Was ist 10⁻³? | 0,001 = 1/1000
        Was ist die Gleitkommadarstellung? | Zahl als a · 10ⁿ mit 1 ≤ |a| < 10, z. B. 45 000 = 4,5 · 10⁴
        Kilo, Mega, Giga | 10³, 10⁶, 10⁹
        Milli, Mikro, Nano | 10⁻³, 10⁻⁶, 10⁻⁹
        Was ist das Binärsystem? | Zahlensystem mit Basis 2: nur die Ziffern 0 und 1; Stellenwerte 1, 2, 4, 8, 16, …
        Was ist 1011₂ im Zehnersystem? | 11 (8 + 0 + 2 + 1)
        Was bedeutet „dekadisch“? | Zur Basis 10 – unser normales Zehnersystem
        Distributivgesetz | a · (b + c) = a · b + a · c
        Kommutativgesetz | a + b = b + a und a · b = b · a
        Assoziativgesetz | (a + b) + c = a + (b + c) und (a · b) · c = a · (b · c)
        (a + b)² = ? | a² + 2ab + b²
        (a − b)² = ? | a² − 2ab + b²
        (a + b) · (a − b) = ? | a² − b²
        Was ist ein sinnvoller Näherungswert? | Ein Ergebnis, das nicht genauer gerundet ist als die Ausgangswerte es erlauben
      `) },
      { key: 'm-gleichungen', name: 'Gleichungen & Funktionen', type: 'frage', cards: parse(`
        Große Lösungsformel für ax² + bx + c = 0 | x = (−b ± √(b² − 4ac)) / (2a)
        Kleine Lösungsformel für x² + px + q = 0 | x = −p/2 ± √((p/2)² − q)
        Was ist die Diskriminante? | D = b² − 4ac – der Ausdruck unter der Wurzel
        D > 0 – wie viele Lösungen? | Zwei verschiedene reelle Lösungen
        D = 0 – wie viele Lösungen? | Genau eine (doppelte) Lösung
        D < 0 – wie viele Lösungen? | Keine reelle Lösung
        Wie löst man x² + 5x = 0 am schnellsten? | x herausheben: x · (x + 5) = 0 → x = 0 oder x = −5
        Wann hat eine lineare Gleichung keine Lösung? | Wenn beim Umformen ein Widerspruch entsteht, z. B. 0 = 5
        Wann hat eine lineare Gleichung unendlich viele Lösungen? | Wenn eine immer wahre Aussage entsteht, z. B. 0 = 0
        Drei Verfahren zum Lösen eines linearen Gleichungssystems | Einsetzungs-, Gleichsetzungs- und Additions- (Eliminations-)verfahren
        Gleichungssystem mit genau einer Lösung – geometrisch? | Die beiden Geraden schneiden einander in einem Punkt
        Gleichungssystem ohne Lösung – geometrisch? | Die Geraden sind parallel
        Gleichungssystem mit unendlich vielen Lösungen – geometrisch? | Die Geraden sind identisch
        Funktionsgleichung einer linearen Funktion | f(x) = k · x + d
        Was gibt k an? | Die Steigung: um so viel ändert sich f(x), wenn x um 1 größer wird
        Was gibt d an? | Den Schnittpunkt mit der y-Achse: (0 | d)
        Steigung aus zwei Punkten | k = (y₂ − y₁) / (x₂ − x₁)
        Was ist eine Nullstelle? | Ein x-Wert mit f(x) = 0 – dort schneidet der Graph die x-Achse
        Direkte Proportionalität | f(x) = k · x: doppeltes x → doppeltes f(x); Graph ist eine Gerade durch den Ursprung
        Indirekte Proportionalität | f(x) = k / x: doppeltes x → halbes f(x); Graph ist eine Hyperbel
        Graph einer quadratischen Funktion | Eine Parabel
        Was bewirkt a in f(x) = ax² + bx + c? | a > 0: nach oben offen, a < 0: nach unten offen; |a| > 1 schmäler, |a| < 1 breiter
        Was ist der Scheitelpunkt? | Der höchste bzw. tiefste Punkt einer Parabel
        Was ist eine abschnittweise definierte Funktion? | Eine Funktion mit unterschiedlichen Termen für verschiedene x-Bereiche (z. B. Handytarif)
        Was ist die Definitionsmenge? | Alle x-Werte, die man in die Funktion einsetzen darf
        Wie kann man eine Funktion darstellen? | Als Term (Funktionsgleichung), Tabelle oder Graph
        Warum sind Funktionen „Modelle“? | Sie beschreiben die Wirklichkeit vereinfacht und gelten oft nur in einem bestimmten Bereich
      `) },
      { key: 'm-trigo', name: 'Trigonometrie', type: 'frage', cards: parse(`
        sin α im rechtwinkligen Dreieck | Gegenkathete : Hypotenuse
        cos α im rechtwinkligen Dreieck | Ankathete : Hypotenuse
        tan α im rechtwinkligen Dreieck | Gegenkathete : Ankathete
        Punkt am Einheitskreis zum Winkel α | P = (cos α | sin α)
        sin² α + cos² α = ? | 1
        tan α mit sin und cos ausgedrückt | tan α = sin α / cos α
        sin 30° | 1/2
        cos 60° | 1/2
        sin 90° | 1
        cos 90° | 0
        tan 45° | 1
        sin 45° bzw. cos 45° | √2 / 2 ≈ 0,707
        cos 30° bzw. sin 60° | √3 / 2 ≈ 0,866
        sin (180° − α) = ? | sin α
        cos (360° − α) = ? | cos α
        Lösungen von sin α = 0,5 zwischen 0° und 360° | α = 30° und α = 150°
        In welchen Quadranten ist cos α negativ? | Im 2. und 3. Quadranten (90° < α < 270°)
        Sinussatz | a / sin α = b / sin β = c / sin γ
        Cosinussatz | c² = a² + b² − 2ab · cos γ
        Wann verwendet man den Sinussatz? | Wenn eine Seite und der gegenüberliegende Winkel bekannt sind
        Wann verwendet man den Cosinussatz? | Wenn zwei Seiten und der eingeschlossene Winkel oder alle drei Seiten bekannt sind
        Flächeninhalt eines Dreiecks mit Sinus | A = ½ · a · b · sin γ
        Was sind Polarkoordinaten? | Ein Punkt wird durch seinen Abstand r vom Ursprung und den Winkel φ angegeben: P = (r ; φ)
        Polarkoordinaten → kartesische Koordinaten | x = r · cos φ, y = r · sin φ
        Was ist ein Höhenwinkel? | Der Winkel zwischen der Waagrechten und der Blickrichtung nach oben
      `) },
      { key: 'm-vektoren', name: 'Vektoren', type: 'frage', cards: parse(`
        Vektor AB aus den Punkten A und B | AB = B − A („Spitze minus Schaft“)
        Wie addiert man Vektoren? | Komponentenweise: (a₁ | a₂) + (b₁ | b₂) = (a₁ + b₁ | a₂ + b₂)
        Was bewirkt k · a bei einem Vektor? | Die Länge wird mit |k| multipliziert; bei k < 0 dreht sich die Richtung um
        Betrag (Länge) von a = (a₁|a₂) | |a| = √(a₁² + a₂²)
        Was ist ein Einheitsvektor? | Ein Vektor mit Länge 1: a₀ = a / |a|
        Normalvektor zu (a₁|a₂) | (−a₂ | a₁) oder (a₂ | −a₁)
        Skalarprodukt von (a₁|a₂) und (b₁|b₂) | a₁ · b₁ + a₂ · b₂
        Skalarprodukt = 0 bedeutet … | Die Vektoren stehen normal (im rechten Winkel) aufeinander
        Winkel zwischen zwei Vektoren | cos φ = (a · b) / (|a| · |b|)
        Parameterdarstellung einer Geraden | X = P + t · a (P: Punkt, a: Richtungsvektor, t ∈ ℝ)
        Normalvektordarstellung einer Geraden | n · X = n · P, also a·x + b·y = c mit n = (a | b)
        Abstand zweier Punkte A und B | |AB| = √((x₂ − x₁)² + (y₂ − y₁)²)
        Mittelpunkt der Strecke AB | M = (A + B) / 2
        Wann sind zwei Geraden parallel? | Wenn ihre Richtungsvektoren Vielfache voneinander sind
        Wie schneidet man zwei Geraden? | Gleichungen gleichsetzen bzw. als Gleichungssystem lösen
        Wie bestimmt man den Abstand Punkt–Gerade? | Lot vom Punkt auf die Gerade fällen (Normalvektor!) und die Länge bis zum Lotfußpunkt berechnen
      `) },
    ],
  },

  bio: {
    info: 'Biologie und Umweltbildung, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Die Zelle', 'Grundbaustein der Organismen; Zusammenhang von Lebensvorgängen und Zellstrukturen'],
      ['Mitose', 'Bedeutung für Wachstum, Zelldifferenzierung und vielzellige Organismen'],
      ['Pro- und Eukaryoten', 'Unterschiede; Mikroorganismen und Pilze in ökologischen Kreisläufen'],
      ['Biotechnik', 'Biotechnische Verfahren bei der Nahrungsmittelproduktion'],
      ['Pflanzen', 'Bau, Fortpflanzung und Lebensweise'],
      ['Stoffwechsel', 'Assimilation (Fotosynthese, heterotrophe Assimilation) und Dissimilation (Gärung, Zellatmung)'],
      ['Ökologie und Nachhaltigkeit', '(Welt-)Ernährung, Formen der Landwirtschaft'],
      ['Organsysteme des Stoffwechsels', 'Verdauung, Atmung, Kreislauf, Ausscheidung – auch bei anderen Lebewesen'],
      ['Ernährung', 'Gesunde und ausgewogene Ernährung'],
    ],
    decks: [
      { key: 'b-zelle', name: 'Die Zelle', type: 'frage', cards: parse(`
        Was besagt die Zelltheorie? | Alle Lebewesen bestehen aus Zellen, und jede Zelle entsteht aus einer anderen Zelle
        Welche Organisationsebenen gibt es? | Zelle → Gewebe → Organ → Organsystem → Organismus
        Aufgabe der Zellmembran | Grenzt die Zelle ab und regelt, welche Stoffe hinein und hinaus gelangen
        Woraus besteht die Zellmembran? | Aus einer Lipid-Doppelschicht (Phospholipide) mit eingelagerten Proteinen
        Aufgabe des Zellkerns | Enthält die Erbinformation (DNA) und steuert die Vorgänge in der Zelle
        Aufgabe der Mitochondrien | Zellatmung – sie gewinnen Energie (ATP) aus Nährstoffen („Kraftwerke“)
        Aufgabe der Chloroplasten | Fotosynthese – nur in Pflanzenzellen und Algen
        Aufgabe der Ribosomen | Herstellung von Proteinen (Eiweißen)
        Was macht das raue endoplasmatische Retikulum? | Mit Ribosomen besetztes Membransystem: stellt Proteine her und transportiert sie
        Aufgabe des Golgi-Apparats | Verarbeitet, sortiert und verpackt Stoffe in Bläschen (Vesikel) für Transport und Ausscheidung
        Was sind Lysosomen? | Bläschen mit Verdauungsenzymen; sie bauen Stoffe und alte Zellteile ab
        Aufgabe der großen Vakuole (Pflanzenzelle) | Speichert Wasser und Stoffe und erzeugt den Zellinnendruck (Turgor)
        Aufgabe der Zellwand | Gibt der Pflanzenzelle Form und Festigkeit; besteht aus Cellulose
        Was ist das Cytoplasma? | Der flüssige Zellinhalt, in dem die Organellen liegen
        Was ist das Cytoskelett? | Ein Netz aus Proteinfasern: stützt die Zelle und ermöglicht Bewegung und Transport
        Was haben Pflanzenzellen, Tierzellen aber nicht? | Zellwand, Chloroplasten und eine große Vakuole
        Was ist ATP? | Adenosintriphosphat – der universelle Energieträger der Zelle
        Was ist Diffusion? | Teilchen verteilen sich von selbst von hoher zu niedriger Konzentration
        Was ist Osmose? | Diffusion von Wasser durch eine halbdurchlässige (semipermeable) Membran
        Was passiert mit einer Pflanzenzelle in Salzwasser? | Sie verliert Wasser durch Osmose – die Vakuole schrumpft (Plasmolyse)
        Lichtmikroskop vs. Elektronenmikroskop | Das Elektronenmikroskop vergrößert viel stärker und zeigt Feinstrukturen der Organellen
      `) },
      { key: 'b-mitose', name: 'Mitose & Zellzyklus', type: 'frage', cards: parse(`
        Was ist die Mitose? | Eine Kernteilung, bei der zwei genetisch identische Tochterkerne entstehen
        Wozu dient die Mitose? | Wachstum, Ersatz alter oder verletzter Zellen und ungeschlechtliche Fortpflanzung
        Phasen der Mitose in der richtigen Reihenfolge | Prophase – Metaphase – Anaphase – Telophase
        Was passiert in der Prophase? | Chromosomen verdichten sich, die Kernhülle löst sich auf, der Spindelapparat entsteht
        Was passiert in der Metaphase? | Die Chromosomen ordnen sich in der Mitte (Äquatorialebene) an
        Was passiert in der Anaphase? | Die Schwesterchromatiden werden zu den beiden Zellpolen gezogen
        Was passiert in der Telophase? | Neue Kernhüllen entstehen, die Chromosomen entspiralisieren sich; danach teilt sich die Zelle (Cytokinese)
        Was passiert in der Interphase? | Die Zelle wächst und verdoppelt ihre DNA (in der S-Phase)
        Aus welchen Phasen besteht der Zellzyklus? | Interphase (G1, S, G2) und Mitose
        Was ist ein Chromatid? | Eine der beiden identischen Hälften eines verdoppelten Chromosoms
        Was ist das Centromer? | Die Stelle, an der die beiden Schwesterchromatiden zusammenhängen
        Wie viele Chromosomen hat eine menschliche Körperzelle? | 46 (23 Paare)
        Was ist Zelldifferenzierung? | Zellen spezialisieren sich für bestimmte Aufgaben, z. B. als Nerven- oder Muskelzellen
        Was sind Stammzellen? | Unspezialisierte Zellen, die sich teilen und zu verschiedenen Zelltypen werden können
        Wie entsteht aus einer Zelle ein vielzelliger Organismus? | Durch viele Mitosen und anschließende Zelldifferenzierung
        Was ist bei Krebs gestört? | Die Kontrolle des Zellzyklus – Zellen teilen sich unkontrolliert
      `) },
      { key: 'b-mikro', name: 'Pro-/Eukaryoten, Mikroorganismen & Pilze', type: 'frage', cards: parse(`
        Was sind Prokaryoten? | Lebewesen ohne Zellkern und ohne membranumhüllte Organellen, z. B. Bakterien
        Was sind Eukaryoten? | Lebewesen mit Zellkern und Organellen: Tiere, Pflanzen, Pilze und viele Einzeller
        Wo liegt die DNA bei Bakterien? | Frei im Cytoplasma als ringförmiges Chromosom, dazu oft kleine Plasmide
        Was ist ein Plasmid? | Ein kleiner DNA-Ring in Bakterien, z. B. mit Genen für Antibiotika-Resistenz
        Wie vermehren sich Bakterien? | Durch Zweiteilung
        Sind Viren Lebewesen? | Nein: Sie sind keine Zellen, haben keinen eigenen Stoffwechsel und vermehren sich nur in Wirtszellen
        Was besagt die Endosymbiontentheorie? | Mitochondrien und Chloroplasten waren ursprünglich Bakterien, die von einer größeren Zelle aufgenommen wurden
        Was sind Destruenten? | Zersetzer wie Bakterien und Pilze – sie bauen tote Biomasse zu Mineralstoffen ab
        Warum sind Destruenten für Kreisläufe wichtig? | Sie machen Mineralstoffe wieder für Pflanzen verfügbar
        Rolle von Bakterien im Stickstoffkreislauf | Manche binden Luftstickstoff (z. B. Knöllchenbakterien), andere wandeln Stickstoffverbindungen um
        Sind Pilze Pflanzen? | Nein, ein eigenes Reich: keine Fotosynthese (heterotroph), Zellwand aus Chitin
        Was sind Hyphen und Myzel? | Hyphen sind Pilzfäden, ihr Geflecht im Boden heißt Myzel; der Fruchtkörper ist nur ein kleiner Teil
        Was ist Mykorrhiza? | Symbiose von Pilz und Pflanzenwurzel: Der Pilz liefert Wasser und Mineralstoffe, die Pflanze Zucker
        Was ist eine Flechte? | Eine Lebensgemeinschaft (Symbiose) aus Pilz und Alge bzw. Cyanobakterium
        Was ist ein Antibiotikum? | Ein Stoff, der Bakterien abtötet oder hemmt – das erste war Penicillin aus einem Schimmelpilz (Fleming, 1928)
        Was macht die Darmflora (Mikrobiom)? | Darmbakterien helfen bei der Verdauung, bilden Vitamine und schützen vor Krankheitserregern
      `) },
      { key: 'b-biotech', name: 'Biotechnik & Lebensmittel', type: 'frage', cards: parse(`
        Was ist Biotechnologie? | Die Nutzung von Lebewesen (v. a. Mikroorganismen) oder ihren Enzymen, um Produkte herzustellen
        Wie entsteht Joghurt? | Milchsäurebakterien vergären Milchzucker zu Milchsäure – die Milch wird dick und sauer
        Warum geht Germteig auf? | Hefe vergärt Zucker zu Alkohol und CO₂ – das Gas lockert den Teig
        Wie entstehen Bier und Wein? | Durch alkoholische Gärung mit Hefen
        Wie entsteht Sauerkraut? | Durch Milchsäuregärung von Milchsäurebakterien
        Wie entsteht Essig? | Essigsäurebakterien wandeln Alkohol mit Sauerstoff in Essigsäure um
        Wie entsteht Käse? | Milch wird mit Lab (Enzym) oder Milchsäurebakterien dickgelegt, die Molke abgetrennt und der Käse reift (oft mit Schimmelpilzen)
        Was ist Pasteurisieren? | Kurzes Erhitzen (ca. 72 °C), um Krankheitserreger abzutöten
        Warum macht Salz oder Zucker Lebensmittel haltbar? | Es entzieht Mikroorganismen durch Osmose das Wasser
        Was ist ein gentechnisch veränderter Organismus (GVO)? | Ein Lebewesen, dessen Erbgut gezielt im Labor verändert wurde
        Wofür werden Enzyme in der Lebensmittelherstellung genutzt? | Z. B. Lab für Käse, Amylasen zum Backen und Brauen, Pektinasen für klare Fruchtsäfte
      `) },
      { key: 'b-pflanzen', name: 'Pflanzen: Bau & Fortpflanzung', type: 'frage', cards: parse(`
        Grundorgane einer Samenpflanze | Wurzel, Sprossachse und Blatt
        Aufgaben der Wurzel | Verankern, Wasser und Mineralstoffe aufnehmen, oft auch speichern
        Aufgaben der Sprossachse | Trägt Blätter und Blüten und leitet Wasser und Zucker
        Was leitet das Xylem (Holzteil)? | Wasser und Mineralstoffe von der Wurzel nach oben
        Was leitet das Phloem (Bastteil)? | Zucker (Assimilate) in alle Teile der Pflanze
        Was sind Spaltöffnungen? | Poren, meist an der Blattunterseite, für Gasaustausch und Wasserabgabe
        Was ist Transpiration? | Die Verdunstung von Wasser über die Blätter – sie treibt den Wassertransport an
        Blütenteile von außen nach innen | Kelchblätter, Kronblätter, Staubblätter, Fruchtblätter (Stempel)
        Männlicher Teil der Blüte | Staubblätter mit Staubbeuteln, in denen der Pollen entsteht
        Weiblicher Teil der Blüte | Stempel: Narbe, Griffel und Fruchtknoten mit Samenanlagen
        Was ist Bestäubung? | Pollen gelangt auf die Narbe – durch Wind, Insekten oder andere Tiere
        Was ist Befruchtung? | Die Spermazelle aus dem Pollenschlauch verschmilzt mit der Eizelle in der Samenanlage
        Woraus entstehen Frucht und Samen? | Der Fruchtknoten wird zur Frucht, die Samenanlage zum Samen
        Beispiele für ungeschlechtliche Vermehrung | Ausläufer (Erdbeere), Knollen (Kartoffel), Zwiebeln, Ableger, Stecklinge
        Was braucht ein Samen zum Keimen? | Wasser, Sauerstoff und eine passende Temperatur
        Bedecktsamer vs. Nacktsamer | Bedecktsamer: Samen im Fruchtknoten eingeschlossen; Nacktsamer (z. B. Nadelbäume): Samen liegen offen auf Zapfenschuppen
        Wie vermehren sich Moose und Farne? | Über Sporen, mit einem Generationswechsel
      `) },
      { key: 'b-stoffwechsel', name: 'Fotosynthese, Zellatmung & Gärung', type: 'frage', cards: parse(`
        Was ist Assimilation? | Der Aufbau körpereigener Stoffe aus aufgenommenen Stoffen
        Was ist Dissimilation? | Der Abbau energiereicher Stoffe zur Energiegewinnung
        Was bedeutet autotroph? | Ein Lebewesen stellt seine organischen Stoffe selbst aus anorganischen her (z. B. Pflanzen)
        Was bedeutet heterotroph? | Ein Lebewesen braucht organische Nahrung (Tiere, Pilze, Menschen)
        Was ist heterotrophe Assimilation? | Aus Bausteinen der Nahrung (z. B. Aminosäuren) baut der Körper eigene Stoffe (z. B. Proteine)
        Wortgleichung der Fotosynthese | Kohlenstoffdioxid + Wasser → (Licht, Chlorophyll) → Traubenzucker + Sauerstoff
        Summenformel der Fotosynthese | 6 CO₂ + 6 H₂O → C₆H₁₂O₆ + 6 O₂
        Wo läuft die Fotosynthese ab? | In den Chloroplasten: Lichtreaktion an den Thylakoiden, Calvin-Zyklus im Stroma
        Was ist Chlorophyll? | Der grüne Blattfarbstoff – er nimmt Licht auf (v. a. blaues und rotes)
        Wovon hängt die Fotosynthese-Leistung ab? | Licht, CO₂-Gehalt, Temperatur und Wasser
        Summenformel der Zellatmung | C₆H₁₂O₆ + 6 O₂ → 6 CO₂ + 6 H₂O + Energie (ATP)
        Wo läuft die Zellatmung ab? | Die Glykolyse im Cytoplasma, die weiteren Schritte in den Mitochondrien
        Was ist Gärung? | Abbau von Zucker ohne Sauerstoff – liefert nur wenig Energie
        Produkte der alkoholischen Gärung | Ethanol (Alkohol) und Kohlenstoffdioxid
        Produkt der Milchsäuregärung | Milchsäure – z. B. in Muskeln bei Sauerstoffmangel oder bei der Joghurtherstellung
        Energieausbeute Zellatmung vs. Gärung | Zellatmung ca. 30–38 ATP pro Glucose, Gärung nur 2 ATP
        Wie hängen Fotosynthese und Zellatmung zusammen? | Die Produkte der einen sind die Ausgangsstoffe der anderen
      `) },
      { key: 'b-organe', name: 'Verdauung, Atmung, Kreislauf, Ausscheidung', type: 'frage', cards: parse(`
        Weg der Nahrung durch den Körper | Mund → Speiseröhre → Magen → Dünndarm → Dickdarm → Mastdarm
        Wo beginnt die Verdauung der Stärke? | Im Mund – die Amylase im Speichel spaltet Stärke
        Was passiert im Magen? | Magensaft (Salzsäure + Pepsin) beginnt die Eiweißverdauung und tötet Keime ab
        Was passiert im Dünndarm? | Die Hauptverdauung und die Aufnahme der Nährstoffe ins Blut; Zotten vergrößern die Oberfläche
        Aufgaben der Bauchspeicheldrüse | Verdauungsenzyme für Kohlenhydrate, Fette und Eiweiße sowie die Hormone Insulin und Glukagon
        Was macht die Galle? | Sie wird in der Leber gebildet und zerteilt (emulgiert) Fette
        Aufgabe des Dickdarms | Er holt Wasser und Salze zurück; dort leben viele Darmbakterien
        Was ist ein Enzym? | Ein Biokatalysator (Protein), der eine bestimmte Reaktion beschleunigt – Schlüssel-Schloss-Prinzip
        Weg der Atemluft | Nase → Rachen → Kehlkopf → Luftröhre → Bronchien → Bronchiolen → Lungenbläschen
        Was passiert in den Lungenbläschen (Alveolen)? | Gasaustausch durch Diffusion: O₂ ins Blut, CO₂ aus dem Blut
        Wie funktioniert das Einatmen? | Das Zwerchfell zieht sich zusammen und der Brustkorb weitet sich – Luft strömt ein
        Wie atmen Fische und Insekten? | Fische mit Kiemen, Insekten mit Tracheen (verzweigten Luftröhrchen)
        Was sind Arterien und Venen? | Arterien führen Blut vom Herzen weg, Venen zum Herzen hin
        Was sind Kapillaren? | Die feinsten Blutgefäße – hier findet der Stoffaustausch mit dem Gewebe statt
        Aufbau des menschlichen Herzens | Zwei Vorhöfe und zwei Kammern; rechts sauerstoffarmes, links sauerstoffreiches Blut
        Was ist der doppelte Blutkreislauf? | Lungenkreislauf (Herz → Lunge → Herz) und Körperkreislauf (Herz → Körper → Herz)
        Offener vs. geschlossener Kreislauf | Insekten: offen (Blut umspült die Organe); Wirbeltiere: geschlossen in Gefäßen
        Aufgaben der Blutbestandteile | Rote Blutkörperchen: O₂-Transport; weiße: Abwehr; Blutplättchen: Gerinnung
        Aufgaben der Niere | Filtert das Blut, scheidet Harnstoff, Wasser und Salze aus und regelt den Wasserhaushalt
        Was ist ein Nephron? | Die kleinste Funktionseinheit der Niere
        Primärharn und Endharn pro Tag | Ca. 180 Liter Primärharn, daraus ca. 1,5 Liter Endharn
        Weg des Harns | Niere → Harnleiter → Harnblase → Harnröhre
        Woher kommt der Harnstoff? | Die Leber bildet ihn aus giftigem Ammoniak, das beim Eiweißabbau entsteht
      `) },
      { key: 'b-ernaehrung', name: 'Ernährung, Landwirtschaft & Nachhaltigkeit', type: 'frage', cards: parse(`
        Die drei Hauptnährstoffe | Kohlenhydrate, Fette und Eiweiße (Proteine)
        Energiegehalt pro Gramm | Kohlenhydrate und Eiweiß ca. 17 kJ (4 kcal), Fett ca. 37 kJ (9 kcal)
        Was sind Ballaststoffe? | Unverdauliche Pflanzenfasern – sie sättigen und fördern die Verdauung
        Wozu braucht man Vitamine und Mineralstoffe? | Für viele Körperfunktionen; nötig in kleinen Mengen, liefern aber keine Energie
        Was sind essenzielle Aminosäuren? | Eiweißbausteine, die der Körper nicht selbst herstellen kann
        Was steht an der Basis der Ernährungspyramide? | Wasser und alkoholfreie, ungesüßte Getränke, darüber Gemüse und Obst
        Wie viel sollte man täglich trinken? | Ca. 1,5 Liter, bei Hitze und Sport mehr
        Wie berechnet man den BMI? | Körpergewicht (kg) : Körpergröße² (m²)
        Was ist der Grundumsatz? | Die Energie, die der Körper in völliger Ruhe für lebenswichtige Funktionen braucht
        Biologische vs. konventionelle Landwirtschaft | Bio: keine chemisch-synthetischen Pflanzenschutzmittel und Mineraldünger, artgerechtere Tierhaltung, Fruchtfolge
        Was ist eine Monokultur? | Großflächiger Anbau nur einer Pflanzenart – fördert Schädlinge und laugt den Boden aus
        Warum braucht Fleisch mehr Ressourcen als pflanzliche Nahrung? | Pro Stufe der Nahrungskette gehen ca. 90 % der Energie verloren – Tiere brauchen viel Futter, Fläche und Wasser
        Ursachen für Hunger auf der Welt | Armut, Kriege, Dürren und Klimawandel, ungleiche Verteilung und Lebensmittelverschwendung
        Was ist der ökologische Fußabdruck? | Die Fläche, die nötig ist, um den Lebensstil eines Menschen dauerhaft zu ermöglichen
        Warum regional und saisonal einkaufen? | Kürzere Transportwege, weniger Energie für Glashäuser und Kühlung
        Was ist Lebensmittelverschwendung? | Essbare Lebensmittel landen im Müll – in Österreich viele Kilo pro Person und Jahr
      `) },
    ],
  },

  geschichte: {
    info: 'Geschichte und Politische Bildung, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Methoden', 'Schriftliche und bildliche Quellen analysieren · Geschichtskulturelle Produkte · Geschichtskarten · Perspektivität von Quellen'],
      ['Begriffe', '„Geschichte“ und „Vergangenheit“, „Quelle“ und „Darstellung“ · Belegbarkeit'],
      ['Themen: Antike bis Ende des Mittelalters', 'Politik, Gesellschaft, Wirtschaft und Kultur des Mittelmeerraums · Ausbreitung von Kultur, Religion und Herrschaft · Expansion und Migration · Herrschaft und Lebenswelt, Geschlechterrollen'],
    ],
    decks: [
      { key: 'g-methoden', name: 'Grundbegriffe & Quellenarbeit', type: 'frage', cards: parse(`
        Vergangenheit vs. Geschichte | Vergangenheit ist alles, was geschehen ist; Geschichte ist die Erzählung und Deutung, die Menschen darüber verfassen
        Was ist eine historische Quelle? | Alles aus der Zeit selbst, aus dem wir etwas über die Vergangenheit erfahren: Texte, Bilder, Gegenstände …
        Was ist eine Darstellung? | Eine spätere Erzählung über die Vergangenheit, z. B. Schulbuch, Doku oder Historienfilm
        Welche Arten von Quellen gibt es? | Schriftliche (Text-), Bild-, Sach- und mündliche Quellen
        Was bedeutet Perspektivität? | Jede Quelle zeigt die Sicht und Absicht ihres Urhebers – nie „die ganze Wahrheit“
        Wichtige Fragen an eine Quelle | Wer? Wann? Wo? Für wen? Mit welcher Absicht? Was wird gesagt – und was verschwiegen?
        Was bedeutet Belegbarkeit? | Aussagen über die Vergangenheit müssen mit Quellen begründet werden können
        Was ist Geschichtskultur? | Wie eine Gesellschaft mit Vergangenheit umgeht: Denkmäler, Filme, Museen, Spiele, Gedenktage …
        Worauf achtet man bei einer Geschichtskarte? | Titel, Zeitraum, Legende und Maßstab – und wer die Karte wann gemacht hat
        Die großen Epochen | Ur- und Frühgeschichte, Antike, Mittelalter, Neuzeit
        Zeitraum der griechisch-römischen Antike | Ca. 800 v. Chr. bis ca. 500 n. Chr.
        Zeitraum des Mittelalters | Ca. 500 bis ca. 1500
        Gibt es ein Jahr 0? | Nein – auf 1 v. Chr. folgt direkt 1 n. Chr.
        Was ist ein Anachronismus? | Etwas, das zeitlich nicht in die dargestellte Epoche passt
      `) },
      { key: 'g-griechen', name: 'Antikes Griechenland', type: 'frage', cards: parse(`
        Was ist eine Polis? | Ein griechischer Stadtstaat, z. B. Athen oder Sparta
        Was bedeutet Demokratie? | Herrschaft des Volkes
        Wann entstand die attische Demokratie? | Mit den Reformen des Kleisthenes 508/507 v. Chr.; Blüte unter Perikles im 5. Jh. v. Chr.
        Wer durfte in Athen mitbestimmen? | Nur freie, erwachsene Männer mit Bürgerrecht – keine Frauen, Sklaven oder Fremden (Metöken)
        Wie hieß die Volksversammlung in Athen? | Ekklesia
        Was war das Scherbengericht (Ostrakismos)? | Eine Abstimmung auf Tonscherben, mit der ein Politiker für 10 Jahre verbannt werden konnte
        Monarchie, Oligarchie, Tyrannis | Herrschaft eines Königs / einiger weniger / eines Alleinherrschers ohne rechtmäßigen Anspruch
        Was kennzeichnete Sparta? | Ein Kriegerstaat mit strenger militärischer Erziehung; Heloten als unfreie Bauern
        Rolle der Frauen in Athen | Keine politischen Rechte, Leben weitgehend im Haus; in Sparta hatten Frauen mehr Freiheiten
        Die Perserkriege | 490 v. Chr. Marathon, 480 v. Chr. Salamis – die Griechen wehren die Perser ab
        Der Peloponnesische Krieg | 431–404 v. Chr. zwischen Athen und Sparta – Sparta siegt
        Seit wann gibt es die Olympischen Spiele (überliefert)? | Seit 776 v. Chr. in Olympia, zu Ehren des Zeus
        Warum gründeten die Griechen Kolonien? | Bevölkerungsdruck, Landmangel und Handel – ab dem 8. Jh. rund ums Mittelmeer und Schwarze Meer
        Wer war Alexander der Große? | König von Makedonien (336–323 v. Chr.), eroberte das Perserreich bis nach Indien
        Was ist der Hellenismus? | Die Ausbreitung griechischer Sprache und Kultur nach den Eroberungen Alexanders
        Drei berühmte griechische Philosophen | Sokrates, Platon und Aristoteles
        Wo lebten die griechischen Götter? | Auf dem Olymp – Göttervater war Zeus
      `) },
      { key: 'g-rom', name: 'Rom: Republik und Kaiserzeit', type: 'frage', cards: parse(`
        Wann wurde Rom der Sage nach gegründet? | 753 v. Chr. durch Romulus
        Wann begann die Römische Republik? | Um 509 v. Chr., nach der Vertreibung des letzten Königs
        Was waren die Konsuln? | Die zwei obersten Beamten der Republik, jedes Jahr neu gewählt
        Was war der Senat? | Ein Rat aus ehemaligen Beamten, meist Adelige – sehr einflussreich
        Patrizier und Plebejer | Patrizier: alter Adel; Plebejer: das einfache Volk
        Was erreichten die Plebejer in den Ständekämpfen? | Mehr politische Rechte: Volkstribune und das Zwölftafelgesetz (um 450 v. Chr.)
        Die Punischen Kriege | 264–146 v. Chr. gegen Karthago (Feldherr Hannibal); 146 v. Chr. wird Karthago zerstört
        Was war eine Provinz? | Ein erobertes Gebiet außerhalb Italiens, verwaltet von einem Statthalter
        Wer war Gaius Iulius Caesar? | Feldherr und Politiker, eroberte Gallien, Diktator auf Lebenszeit; 44 v. Chr. ermordet
        Wer war der erste römische Kaiser? | Augustus (27 v. Chr. – 14 n. Chr.)
        Was war der Prinzipat? | Die Herrschaft des Kaisers als „erster Bürger“ – die Republik blieb nach außen bestehen
        Was war die Pax Romana? | Eine lange Friedenszeit im Römischen Reich (1. und 2. Jh. n. Chr.)
        Was war der Limes? | Die befestigte Grenze des Römischen Reichs – bei uns an der Donau
        Wie hieß die römische Provinz im heutigen Österreich? | Noricum (dazu Teile von Pannonien und Raetien)
        Römische Orte in Österreich | Vindobona (Wien), Carnuntum, Iuvavum (Salzburg), Lauriacum (Enns), Virunum
        Was war der pater familias? | Das Familienoberhaupt mit großer Macht über alle im Haus
        Rolle der Frauen in Rom | Keine politischen Rechte, aber oft mehr Freiheiten als in Athen (Öffentlichkeit, Besitz)
        Woher kamen die meisten Sklaven? | Aus Kriegsgefangenschaft; bekannt ist der Spartacus-Aufstand 73–71 v. Chr.
        Was bedeutet Romanisierung? | Die Übernahme römischer Sprache, Kultur und Lebensweise in den Provinzen
        Was bedeutet „Brot und Spiele“? | Versorgung und Unterhaltung des Volkes, um die Herrschaft zu sichern
        Wann bekamen alle freien Bewohner des Reichs das Bürgerrecht? | 212 n. Chr. (Constitutio Antoniniana)
      `) },
      { key: 'g-spaetantike', name: 'Spätantike, Christentum & Völkerwanderung', type: 'frage', cards: parse(`
        Wo und wann entstand das Christentum? | Im 1. Jh. n. Chr. in Palästina, durch die Lehre Jesu von Nazareth
        Wer verbreitete das Christentum stark im Mittelmeerraum? | Der Apostel Paulus
        Wann wurde das Christentum erlaubt? | 313 n. Chr. unter Kaiser Konstantin (Mailänder Vereinbarung)
        Wann wurde das Christentum Staatsreligion? | 380 n. Chr. unter Kaiser Theodosius
        Wann wurde das Reich endgültig geteilt? | 395 n. Chr. in West- und Ostrom
        Womit begann die Völkerwanderung? | 375 n. Chr. mit dem Einfall der Hunnen – germanische Völker zogen ins Römische Reich
        Wann endete das Weströmische Reich? | 476 n. Chr. – Odoaker setzte Romulus Augustulus ab
        Wie lange bestand Ostrom (Byzanz)? | Bis 1453 – Eroberung Konstantinopels durch die Osmanen
        Wer war der heilige Severin? | Ein Mönch, der im 5. Jh. der Bevölkerung in Noricum half
        Was leistete Kaiser Justinian? | Oströmischer Kaiser im 6. Jh.: Rechtssammlung (Corpus Iuris Civilis), Bau der Hagia Sophia
      `) },
      { key: 'g-mittelalter', name: 'Mittelalter', type: 'frage', cards: parse(`
        Welches germanische Reich wurde am mächtigsten? | Das Frankenreich – König Chlodwig ließ sich um 500 taufen
        Wann wurde Karl der Große Kaiser? | Im Jahr 800 in Rom
        Was war die karolingische Renaissance? | Förderung von Bildung, Klosterschulen und einer neuen Schrift unter Karl dem Großen
        Was war das Reisekönigtum? | Der König zog mit seinem Hof von Pfalz zu Pfalz, um zu herrschen
        Was regelte der Vertrag von Verdun (843)? | Die Teilung des Frankenreichs unter den Enkeln Karls des Großen
        Wann und wo entstand der Islam? | Im 7. Jh. auf der Arabischen Halbinsel (Mekka, Medina) durch den Propheten Mohammed
        Womit beginnt die islamische Zeitrechnung? | Mit der Hidschra 622 – Mohammeds Auswanderung von Mekka nach Medina
        Was war al-Andalus? | Das muslimisch beherrschte Spanien (ab 711) – ein Zentrum von Wissenschaft und Übersetzung
        Was geschah 955 auf dem Lechfeld? | Otto I. besiegte die Ungarn; 962 wurde er Kaiser
        Was bedeutet „Ostarrichi“? | Die erste urkundliche Nennung des Namens Österreich im Jahr 996
        Wer waren die Babenberger? | Herrscher in Österreich 976–1246; 1156 wurde Österreich Herzogtum (Privilegium minus)
        Wann übernahmen die Habsburger Österreich? | 1278 – Rudolf I. besiegte Ottokar auf dem Marchfeld
        Was war das Lehenswesen? | Ein Lehensherr gab Land (Lehen) an Vasallen; diese schuldeten Treue und Kriegsdienst
        Was war die Grundherrschaft? | Bauern bewirtschafteten das Land eines Grundherrn und leisteten Abgaben und Frondienste
        Die drei Stände des Mittelalters | Geistliche (Betende), Adel (Kämpfende), Bauern (Arbeitende)
        Was war der Investiturstreit? | Streit zwischen Papst und Kaiser um die Einsetzung der Bischöfe; 1077 Gang nach Canossa, 1122 Wormser Konkordat
        Was war die Regel des heiligen Benedikt? | „Ora et labora“ – bete und arbeite; Klöster wurden Zentren der Bildung
        Was waren die Kreuzzüge? | Kriegszüge ins Heilige Land (1096–1291); 1099 wurde Jerusalem erobert
        Was bedeutet „Stadtluft macht frei“? | Wer lange genug in einer Stadt lebte, wurde von der Leibeigenschaft frei
        Was waren Zünfte? | Zusammenschlüsse der Handwerker – sie regelten Ausbildung, Qualität und Preise
        Was war die Hanse? | Ein Bund von Handelsstädten an Nord- und Ostsee
        Rolle der Frauen im Mittelalter | Meist unter Vormundschaft eines Mannes; Arbeit in Haus, Hof und Handwerk; Klöster boten Bildung (z. B. Hildegard von Bingen)
        Wie erging es Juden im Mittelalter? | Sondergesetze, Berufsverbote und Verfolgungen (Pogrome), besonders zur Zeit der Pest
        Wann wütete die Pest („Schwarzer Tod“)? | Ab 1347/48 – etwa ein Drittel der Bevölkerung Europas starb
        Romanik vs. Gotik | Romanik: Rundbögen, dicke Mauern; Gotik: Spitzbögen, große Fenster, Strebewerk (z. B. Stephansdom)
        Was ist die Magna Carta? | 1215 in England: Der König musste Rechte des Adels anerkennen
        Ereignisse am Übergang zur Neuzeit | Buchdruck (Gutenberg, um 1450), Fall Konstantinopels 1453, Kolumbus in Amerika 1492
      `) },
    ],
  },

  latein: {
    info: 'Latein (vierjährig), 5. Klasse = 1. Lernjahr',
    punkte: [
      ['Sprache', 'Grundzüge der Morphologie und Syntax: Verb (Indikativ aktiv und passiv, Infinitive), Nomen (Kasus, Kongruenz), Adjektive und Adverbien mit Steigerung, häufige Pronomen, Präpositionen, einfache Satzgefüge'],
      ['Wortschatz', 'Basiswortschatz mit Lehn- und Fremdwörtern · Wortbildung (Präfixe und Suffixe)'],
      ['Kultur', 'Antike Kultur und ihr Fortwirken bis heute'],
    ],
    decks: [
      { key: 'l-verben', name: 'Grundwortschatz: Verben', type: 'vokabel', cards: parse(`
        esse, sum | sein
        posse, possum | können
        ire, eo | gehen
        venire, venio | kommen
        videre, video | sehen
        audire, audio | hören
        dicere, dico | sagen
        facere, facio | machen, tun
        habere, habeo | haben, halten
        dare, do | geben
        amare, amo | lieben
        laudare, laudo | loben
        vocare, voco | rufen, nennen
        clamare, clamo | schreien, rufen
        laborare, laboro | arbeiten
        parare, paro | vorbereiten
        spectare, specto | betrachten, schauen
        exspectare, exspecto | erwarten, warten
        stare, sto | stehen
        timere, timeo | fürchten
        tenere, teneo | halten
        manere, maneo | bleiben
        monere, moneo | mahnen, erinnern
        docere, doceo | lehren, unterrichten
        respondere, respondeo | antworten
        ponere, pono | setzen, stellen, legen
        ducere, duco | führen
        mittere, mitto | schicken
        scribere, scribo | schreiben
        legere, lego | lesen
        currere, curro | laufen
        agere, ago | handeln, tun
        quaerere, quaero | suchen, fragen
        capere, capio | fassen, nehmen
        cupere, cupio | wünschen, wollen
        dormire, dormio | schlafen
        sentire, sentio | fühlen, meinen
      `) },
      { key: 'l-nomen', name: 'Grundwortschatz: Nomen', type: 'vokabel', cards: parse(`
        amicus, -i m. | der Freund
        puella, -ae f. | das Mädchen
        puer, pueri m. | der Bub, das Kind
        vir, viri m. | der Mann
        femina, -ae f. | die Frau
        dominus, -i m. | der Herr
        servus, -i m. | der Sklave, der Diener
        filius, -i m. | der Sohn
        filia, -ae f. | die Tochter
        pater, patris m. | der Vater
        mater, matris f. | die Mutter
        frater, fratris m. | der Bruder
        soror, sororis f. | die Schwester
        homo, hominis m. | der Mensch
        rex, regis m. | der König
        urbs, urbis f. | die Stadt
        via, -ae f. | der Weg, die Straße
        forum, -i n. | der Marktplatz
        templum, -i n. | der Tempel
        deus, -i m. | der Gott
        dea, -ae f. | die Göttin
        terra, -ae f. | die Erde, das Land
        aqua, -ae f. | das Wasser
        tempus, temporis n. | die Zeit
        nomen, nominis n. | der Name
        corpus, corporis n. | der Körper
        pax, pacis f. | der Friede
        bellum, -i n. | der Krieg
        vita, -ae f. | das Leben
        mors, mortis f. | der Tod
        liber, libri m. | das Buch
        verbum, -i n. | das Wort
        populus, -i m. | das Volk
        miles, militis m. | der Soldat
      `) },
      { key: 'l-kleine', name: 'Grundwortschatz: Adjektive & kleine Wörter', type: 'vokabel', cards: parse(`
        bonus, -a, -um | gut
        malus, -a, -um | schlecht
        magnus, -a, -um | groß
        parvus, -a, -um | klein
        multi, -ae, -a | viele
        novus, -a, -um | neu
        laetus, -a, -um | froh
        miser, -a, -um | elend, arm
        pulcher, -chra, -chrum | schön
        omnis, -e | jeder, ganz; Pl.: alle
        fortis, -e | tapfer, stark
        celer, celeris, celere | schnell
        nunc | jetzt
        iam | schon
        semper | immer
        saepe | oft
        numquam | niemals
        hodie | heute
        cras | morgen
        non | nicht
        sed | aber, sondern
        et | und
        etiam | auch, sogar
        quod | weil
        ubi | wo
        cur | warum
        quis? quid? | wer? was?
        ego, tu | ich, du
        nos, vos | wir, ihr
        in + Abl. | in, auf (wo?)
        in + Akk. | in, nach (wohin?)
        cum + Abl. | mit
        ad + Akk. | zu, an, bei
        ex / e + Abl. | aus
        sine + Abl. | ohne
        per + Akk. | durch
        post + Akk. | nach, hinter
      `) },
      { key: 'l-grammatik', name: 'Grammatik', type: 'frage', cards: parse(`
        Die sechs lateinischen Fälle | Nominativ, Genitiv, Dativ, Akkusativ, Ablativ, Vokativ
        Wonach fragt der Ablativ? | Womit? Wodurch? Wo? Wann? Woher? (Mittel, Ort, Zeit, Trennung)
        Wofür verwendet man den Vokativ? | Für die Anrede: Marce! (o-Deklination auf -us → -e)
        a-Deklination Singular (Nom.–Abl.) | -a, -ae, -ae, -am, -ā
        a-Deklination Plural (Nom.–Abl.) | -ae, -ārum, -īs, -ās, -īs
        o-Deklination auf -us Singular | -us, -ī, -ō, -um, -ō
        o-Deklination Plural (m.) | -ī, -ōrum, -īs, -ōs, -īs
        Grundregel für Neutra | Nominativ = Akkusativ; im Plural auf -a
        3. Deklination: rex im Singular | rex, regis, regi, regem, rege
        3. Deklination: rex im Plural | reges, regum, regibus, reges, regibus
        Was bedeutet KNG-Kongruenz? | Ein Adjektiv stimmt mit seinem Nomen in Kasus, Numerus und Genus überein
        Die Konjugationsklassen | a-, e-, i-, konsonantische und gemischte (kurzvokalische i-) Konjugation
        Personalendungen aktiv | -o/-m, -s, -t, -mus, -tis, -nt
        Personalendungen passiv | -r, -ris, -tur, -mur, -minī, -ntur
        Kennzeichen des Imperfekts | -ba- (laudabam, monebam)
        Futur I der a- und e-Konjugation | -b- (laudabo, laudabis, laudabit …)
        Futur I der konsonantischen und i-Konjugation | -a-/-e- (regam, reges, reget …)
        Perfekt-Endungen aktiv | -ī, -istī, -it, -imus, -istis, -ērunt
        Arten der Perfektbildung | v-Perfekt (laudavi), u-Perfekt (monui), s-Perfekt (mansi), Dehnung (veni), Reduplikation (dedi), ohne Änderung (defendi)
        Kennzeichen des Plusquamperfekts | -era- (laudaveram)
        Kennzeichen des Futur II | -er(i)- (laudavero)
        Wie bildet man das Perfekt passiv? | PPP + Form von esse: laudatus sum (ich bin gelobt worden)
        Infinitiv Präsens aktiv und passiv | laudare / laudari, regere / regi
        Infinitiv Perfekt aktiv und passiv | laudavisse / laudatum esse
        esse im Präsens | sum, es, est, sumus, estis, sunt
        esse im Imperfekt | eram, eras, erat, eramus, eratis, erant
        esse im Perfekt | fui, fuisti, fuit, fuimus, fuistis, fuerunt
        posse im Präsens | possum, potes, potest, possumus, potestis, possunt
        Imperativ von laudare | lauda! (Sg.), laudate! (Pl.)
        Wie bildet man den Komparativ? | -ior (m./f.), -ius (n.): longior, longius
        Wie bildet man den Superlativ? | -issimus, -a, -um; bei -er: -errimus (pulcherrimus)
        bonus – Komparativ und Superlativ | melior – optimus
        malus – Komparativ und Superlativ | peior – pessimus
        magnus – Komparativ und Superlativ | maior – maximus
        parvus – Komparativ und Superlativ | minor – minimus
        Wie bildet man Adverbien? | a-/o-Deklination: -e (laete); 3. Deklination: -iter (fortiter)
        Präpositionen mit Ablativ | a/ab, cum, de, e/ex, sine, pro, prae; in (wo?)
        Präpositionen mit Akkusativ | ad, ante, apud, contra, inter, per, post, propter, trans; in (wohin?)
        is, ea, id | er, sie, es; dieser
        hic, haec, hoc | dieser (hier)
        ille, illa, illud | jener
        Relativpronomen im Nominativ Singular | qui, quae, quod
        Possessivpronomen | meus, tuus, suus, noster, vester
        Was ist ein AcI? | Akkusativ mit Infinitiv: bildet einen eigenen Gedanken, übersetzt meist mit „dass“
        Präfix ab- | weg- (abire = weggehen)
        Präfix ad- | hinzu-, heran- (adire = herangehen)
        Präfix con- | zusammen- (convenire = zusammenkommen)
        Präfix de- | herab-, weg- (descendere = herabsteigen)
        Präfix ex- | heraus- (exire = hinausgehen)
        Präfix re- | zurück-, wieder- (redire = zurückkehren)
        Präfix trans- | hinüber- (transire = hinübergehen)
        Suffix -tor | Person, die etwas tut: victor = Sieger
        Suffix -tas | Eigenschaft: libertas = Freiheit
        Suffix -io | Handlung: oratio = Rede
      `) },
      { key: 'l-lehnwoerter', name: 'Lehn- & Fremdwörter', type: 'vokabel', cards: parse(`
        fenestra | Fenster (Lehnwort)
        murus | Mauer (Lehnwort)
        tegula | Ziegel (Lehnwort)
        vinum | Wein (Lehnwort)
        via strata | Straße (Lehnwort)
        caseus | Käse (Lehnwort)
        cellarium | Keller (Lehnwort)
        moneta | Münze (Lehnwort)
        tabula | Tafel (Lehnwort)
        schola | Schule (Lehnwort)
        porta | Pforte (Lehnwort)
        planta | Pflanze (Lehnwort)
        aqua | Aquarium, Aquädukt (Fremdwörter)
        audire | Audio, Auditorium
        videre | Video
        scribere | Skript, Manuskript
        manus | manuell, Manuskript
        portare | Transport, Export
        terra | Terrasse, Territorium
        tempus | Tempo, temporär
        navis | Navigation
        sol | Solarium, Solarenergie
        populus | populär
        liber (frei) | liberal
        decem | Dezember (früher der 10. Monat)
        lex, legis | legal
      `) },
      { key: 'l-kultur', name: 'Antike Kultur & Mythologie', type: 'frage', cards: parse(`
        Jupiter (griech. Zeus) | Göttervater, Gott des Himmels und des Blitzes
        Juno (griech. Hera) | Göttin der Ehe, Gattin Jupiters
        Mars (griech. Ares) | Gott des Krieges
        Venus (griech. Aphrodite) | Göttin der Liebe und Schönheit
        Minerva (griech. Athene) | Göttin der Weisheit und des Handwerks
        Neptun (griech. Poseidon) | Gott des Meeres
        Merkur (griech. Hermes) | Götterbote, Gott des Handels
        Vesta (griech. Hestia) | Göttin des Herdfeuers – ihr dienten die Vestalinnen
        Apollo | Gott des Lichts, der Musik und der Weissagung (Orakel von Delphi)
        Diana (griech. Artemis) | Göttin der Jagd
        Romulus und Remus | Zwillinge, von einer Wölfin gesäugt; Romulus gründete Rom
        Aeneas | Trojaner, floh aus dem brennenden Troja nach Italien – Stammvater der Römer (Vergils Aeneis)
        Was war das Forum Romanum? | Das Zentrum Roms: Markt, Politik, Gericht und Tempel
        Domus und insula | Domus: Stadthaus der Reichen; insula: mehrstöckiges Mietshaus
        Was waren Thermen? | Öffentliche Badeanlagen – auch Treffpunkt
        Wofür diente das Kolosseum? | Amphitheater für Gladiatorenkämpfe und Tierhetzen (eröffnet 80 n. Chr.)
        Wofür diente der Circus Maximus? | Für Wagenrennen
        Die drei Teile eines römischen Männernamens | Vorname, Familienname, Beiname: Gaius Iulius Caesar
        Was war die Toga? | Das Obergewand römischer Bürger
        Was war das Lararium? | Ein Hausaltar für die Laren, die Schutzgötter des Hauses
        Was bedeutet SPQR? | Senatus Populusque Romanus – Senat und Volk von Rom
        Welche Sprachen stammen vom Latein ab? | Die romanischen: Italienisch, Französisch, Spanisch, Portugiesisch, Rumänisch …
      `) },
    ],
  },

  franz: {
    info: 'Französisch als zweite lebende Fremdsprache (sechsjährig), 5. Klasse = 3. Lernjahr, Niveau A2',
    punkte: [
      ['Hören', 'Konkrete Bedürfnisse verstehen, Thema eines Gesprächs erkennen (bei langsamer, deutlicher Sprache)'],
      ['Lesen', 'Unkomplizierte Texte über vertraute Themen verstehen; Beschreibungen von Ereignissen, Gefühlen und Wünschen'],
      ['Sprechen', 'Sich in Alltagssituationen (Schule, Freizeit) verständigen; Menschen, Routinen, Vorlieben beschreiben; gegenwärtige und vergangene Aktivitäten erzählen'],
      ['Schreiben', 'Kurze Texte über das eigene Umfeld; Ereignisse, vergangene Handlungen und Erfahrungen beschreiben'],
    ],
    decks: [
      { key: 'f-alltag', name: 'Tagesablauf & Alltag', type: 'vokabel', cards: parse(`
        se réveiller | aufwachen
        se lever | aufstehen
        se laver | sich waschen
        se doucher | sich duschen
        s'habiller | sich anziehen
        se brosser les dents | sich die Zähne putzen
        prendre le petit-déjeuner | frühstücken
        le déjeuner | das Mittagessen
        le dîner | das Abendessen
        partir | weggehen, abfahren
        rentrer | nach Hause kommen
        faire ses devoirs | die Hausübung machen
        se coucher | schlafen gehen
        s'endormir | einschlafen
        d'habitude | normalerweise
        d'abord | zuerst
        ensuite | dann, danach
        enfin | schließlich
        tôt | früh
        tard | spät
        être en retard | zu spät sein
        avoir le temps | Zeit haben
        faire les courses | einkaufen
        ranger sa chambre | sein Zimmer aufräumen
        mettre la table | den Tisch decken
      `) },
      { key: 'f-schule', name: 'Schule', type: 'vokabel', cards: parse(`
        l'emploi du temps (m) | der Stundenplan
        la matière | das Schulfach
        le cours | die Unterrichtsstunde
        la récré(ation) | die Pause
        la cantine | die Schulkantine
        le/la prof | der/die Lehrer/in
        l'élève (m/f) | der/die Schüler/in
        le contrôle | der Test, die Schularbeit
        la note | die Note
        réussir | schaffen, Erfolg haben
        rater | nicht schaffen, verpassen
        le cahier | das Heft
        le classeur | der Ordner
        la trousse | das Federpenal
        le stylo | der Kugelschreiber
        le crayon | der Bleistift
        la gomme | der Radiergummi
        expliquer | erklären
        comprendre | verstehen
        apprendre par cœur | auswendig lernen
        les maths (f) | Mathe
        l'histoire (f) | Geschichte
        la SVT | Biologie
        l'EPS (f) | Turnen, Sport
      `) },
      { key: 'f-freizeit', name: 'Freizeit & Hobbys', type: 'vokabel', cards: parse(`
        le loisir | die Freizeitbeschäftigung
        le temps libre | die Freizeit
        faire du sport | Sport treiben
        jouer au foot | Fußball spielen
        jouer du piano | Klavier spielen
        faire du vélo | Rad fahren
        faire de la natation | schwimmen (als Sport)
        faire une randonnée | wandern gehen
        sortir avec des amis | mit Freunden ausgehen
        aller au cinéma | ins Kino gehen
        regarder une série | eine Serie anschauen
        écouter de la musique | Musik hören
        dessiner | zeichnen
        chanter | singen
        danser | tanzen
        le jeu vidéo | das Videospiel
        le portable | das Handy
        envoyer un message | eine Nachricht schicken
        les vacances (f) | die Ferien
        s'amuser | Spaß haben
        s'ennuyer | sich langweilen
        avoir envie de | Lust haben auf
        préférer | lieber mögen
        adorer | sehr gern mögen
        détester | gar nicht mögen, hassen
      `) },
      { key: 'f-personen', name: 'Personen & Gefühle', type: 'vokabel', cards: parse(`
        mince | schlank
        les cheveux blonds / bruns / roux | blonde / braune / rote Haare
        les yeux bleus | blaue Augen
        porter des lunettes | eine Brille tragen
        sympa | nett
        gentil, gentille | lieb, nett
        drôle | lustig
        timide | schüchtern
        sérieux, sérieuse | ernst
        paresseux, paresseuse | faul
        curieux, curieuse | neugierig
        courageux, courageuse | mutig
        content, contente | zufrieden
        heureux, heureuse | glücklich
        triste | traurig
        fâché, fâchée | verärgert
        fatigué, fatiguée | müde
        avoir peur de | Angst haben vor
        être stressé(e) | gestresst sein
        être déçu(e) | enttäuscht sein
        être fier / fière de | stolz sein auf
        se sentir bien | sich wohlfühlen
        avoir raison | recht haben
        avoir tort | unrecht haben
      `) },
      { key: 'f-zeit', name: 'Zeitangaben', type: 'vokabel', cards: parse(`
        hier | gestern
        avant-hier | vorgestern
        la semaine dernière | letzte Woche
        l'année dernière | letztes Jahr
        il y a deux jours | vor zwei Tagen
        autrefois | früher
        quand j'étais petit(e) | als ich klein war
        pendant | während
        depuis | seit
        demain | morgen
        après-demain | übermorgen
        la semaine prochaine | nächste Woche
        bientôt | bald
        tout à coup | plötzlich
        un jour | eines Tages
        tous les jours | jeden Tag
        le lendemain | am nächsten Tag
        ce matin | heute Morgen
        ce soir | heute Abend
      `) },
      { key: 'f-saetze', name: 'Nützliche Sätze zum Sprechen', type: 'vokabel', cards: parse(`
        Qu'est-ce que tu fais pendant ton temps libre ? | Was machst du in deiner Freizeit?
        Ça te dit d'aller au cinéma ? | Hast du Lust, ins Kino zu gehen?
        Bonne idée ! | Gute Idee!
        Je suis d'accord. | Ich bin einverstanden.
        Je ne suis pas d'accord. | Ich bin nicht einverstanden.
        À mon avis, … | Meiner Meinung nach …
        Je pense que … | Ich glaube, dass …
        Tu peux répéter, s'il te plaît ? | Kannst du das bitte wiederholen?
        Comment dit-on … en français ? | Wie sagt man … auf Französisch?
        Qu'est-ce que ça veut dire ? | Was bedeutet das?
        Je n'ai pas compris. | Ich habe es nicht verstanden.
        On se retrouve où ? | Wo treffen wir uns?
        À quelle heure ? | Um wie viel Uhr?
        Ça coûte combien ? | Wie viel kostet das?
        Je voudrais … | Ich hätte gern …
        Le week-end dernier, je suis allé(e) à … | Letztes Wochenende bin ich nach … gefahren.
        Ça m'a beaucoup plu. | Das hat mir sehr gefallen.
        Ça ne me plaît pas. | Das gefällt mir nicht.
        J'ai mal à la tête. | Ich habe Kopfweh.
        Désolé(e) ! | Tut mir leid!
        Pas de problème. | Kein Problem.
        Bon courage ! | Viel Erfolg! / Kopf hoch!
        Amuse-toi bien ! | Viel Spaß!
      `) },
      { key: 'f-grammatik', name: 'Grammatik (A2)', type: 'frage', cards: parse(`
        Wie bildet man das passé composé? | avoir oder être im Präsens + participe passé: j'ai mangé, je suis allé(e)
        Welche Verben bilden das passé composé mit être? | Viele Verben der Bewegung/Veränderung (aller, venir, partir, arriver, entrer, sortir, monter, descendre, naître, mourir, rester, tomber …) und alle reflexiven Verben
        Angleichung beim passé composé mit être | Das participe passé richtet sich nach dem Subjekt: elle est allée, ils sont partis
        participe passé von avoir | eu
        participe passé von être | été
        participe passé von faire | fait
        participe passé von prendre | pris
        participe passé von voir | vu
        participe passé von mettre | mis
        participe passé von écrire | écrit
        participe passé von lire | lu
        participe passé von venir | venu
        participe passé von pouvoir | pu
        participe passé von vouloir | voulu
        participe passé von boire | bu
        passé composé von se lever (je) | je me suis levé(e)
        Wie bildet man das imparfait? | Stamm der 1. Person Plural (nous parl-ons) + -ais, -ais, -ait, -ions, -iez, -aient
        imparfait von être | j'étais, tu étais, il était, nous étions, vous étiez, ils étaient
        imparfait oder passé composé? | imparfait: Hintergrund, Beschreibung, Gewohnheit; passé composé: einzelne, abgeschlossene Handlungen
        Was ist das futur proche? | aller + Infinitiv: je vais partir (ich werde gleich fahren)
        Wie bildet man das futur simple? | Infinitiv + -ai, -as, -a, -ons, -ez, -ont (bei -re fällt das e weg: je prendrai)
        futur simple von être / avoir / aller | je serai / j'aurai / j'irai
        futur simple von faire / venir / pouvoir | je ferai / je viendrai / je pourrai
        Was ist das passé récent? | venir de + Infinitiv: je viens de manger = ich habe gerade gegessen
        Direkte Objektpronomen | me, te, le, la, nous, vous, les
        Indirekte Objektpronomen | me, te, lui, nous, vous, leur
        Wo stehen Objektpronomen? | Vor dem konjugierten Verb: je le vois; im passé composé vor avoir/être: je l'ai vu
        Wofür steht das Pronomen y? | Für eine Ortsangabe (mit à, en, dans …): J'y vais.
        Wofür steht das Pronomen en? | Für eine Ergänzung mit de oder eine Mengenangabe: J'en veux deux.
        Verneinungen mit ne … | ne … pas (nicht), ne … plus (nicht mehr), ne … jamais (nie), ne … rien (nichts), ne … personne (niemand)
        Verneinung im passé composé | ne + avoir/être + pas + participe: je n'ai pas mangé
        Komparativ | plus / moins / aussi + Adjektiv + que: Elle est plus grande que moi.
        Komparativ und Superlativ von bon | meilleur – le meilleur
        Superlativ | le / la / les plus + Adjektiv: la plus belle ville
        Drei Arten, eine Frage zu stellen | Intonation (Tu viens ?), est-ce que (Est-ce que tu viens ?), Inversion (Viens-tu ?)
        Fragewörter: wo, wann, warum, wie, wie viel | où, quand, pourquoi, comment, combien
        Relativpronomen qui oder que? | qui = Subjekt (l'ami qui vient); que = direktes Objekt (le film que je regarde)
        Relativpronomen où | Für Ort oder Zeit: la ville où j'habite
        Teilungsartikel | du, de la, de l', des: je mange du pain – nach Verneinung/Mengen nur de: pas de pain, beaucoup de pain
        Adjektive, die vor dem Nomen stehen | beau, bon, grand, petit, jeune, vieux, nouveau, joli, mauvais …
        beau, nouveau, vieux vor Vokal (maskulin) | bel, nouvel, vieil: un bel homme
        il faut + Infinitiv | man muss: Il faut travailler.
        Imperativ von manger | Mange ! Mangeons ! Mangez ! (bei -er-Verben ohne -s in der 2. Person)
        prendre im Präsens | je prends, tu prends, il prend, nous prenons, vous prenez, ils prennent
        faire im Präsens | je fais, tu fais, il fait, nous faisons, vous faites, ils font
        aller im Präsens | je vais, tu vas, il va, nous allons, vous allez, ils vont
        vouloir im Präsens | je veux, tu veux, il veut, nous voulons, vous voulez, ils veulent
        devoir im Präsens | je dois, tu dois, il doit, nous devons, vous devez, ils doivent
        savoir oder connaître? | savoir: wissen, können (Gelerntes); connaître: kennen (Personen, Orte)
      `) },
    ],
  },
};
