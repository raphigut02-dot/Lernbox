// Fächer-Katalog der AHS-Oberstufe mit hinterlegtem Lehrplan (Quelle: RIS, Lehrpläne AHS, Anlage A)
// und fertigen Lernkarten. Karten: eine Zeile pro Karte, „Vorderseite | Rückseite“.

const parse = s => s.trim().split('\n').map(l => l.trim()).filter(Boolean).map(l => {
  const i = l.indexOf(' | ');
  return [l.slice(0, i).trim(), l.slice(i + 3).trim()];
});

// Alle Fächer, die man hinzufügen kann. ab = ab wann der Oberstufen-Lehrplan gilt.
export const CATALOG = {
  deutsch: { name: 'Deutsch', icon: '📖', color: '#0ea5e9', lang: 'deu', foreign: null, group: 'Sprachen' },
  englisch: { name: 'Englisch', icon: '💂', color: '#2563eb', lang: 'eng+deu', foreign: 'Englisch', group: 'Sprachen' },
  franz: { name: 'Französisch', icon: '🥐', color: '#e5484d', lang: 'fra+deu', foreign: 'Französisch', group: 'Sprachen' },
  latein: { name: 'Latein', icon: '🏛️', color: '#d97706', lang: 'lat+deu', foreign: 'Latein', group: 'Sprachen' },
  spanisch: { name: 'Spanisch', icon: '💃', color: '#dc2626', lang: 'spa+deu', foreign: 'Spanisch', group: 'Sprachen', ab: 'als 2. Fremdsprache ab der 5. Klasse' },
  italienisch: { name: 'Italienisch', icon: '🍕', color: '#059669', lang: 'ita+deu', foreign: 'Italienisch', group: 'Sprachen', ab: 'als 2. Fremdsprache ab der 5. Klasse' },
  russisch: { name: 'Russisch', icon: '🪆', color: '#1d4ed8', lang: 'rus+deu', foreign: 'Russisch', group: 'Sprachen', ab: 'als 2. Fremdsprache ab der 5. Klasse' },
  griechisch: { name: 'Griechisch', icon: '🏺', color: '#0891b2', lang: 'grc+deu', foreign: 'Griechisch', group: 'Sprachen' },
  mathe: { name: 'Mathe', icon: '📐', color: '#2f6fed', lang: 'deu', foreign: null, group: 'Mathematik & Naturwissenschaften' },
  bio: { name: 'Biologie', icon: '🧬', color: '#16a34a', lang: 'deu', foreign: null, group: 'Mathematik & Naturwissenschaften' },
  physik: { name: 'Physik', icon: '⚛️', color: '#7c3aed', lang: 'deu', foreign: null, group: 'Mathematik & Naturwissenschaften' },
  chemie: { name: 'Chemie', icon: '🧪', color: '#0d9488', lang: 'deu', foreign: null, group: 'Mathematik & Naturwissenschaften', ab: 'Lehrplan ab der 7. Klasse (Gymnasium)' },
  informatik: { name: 'Informatik', icon: '💻', color: '#475569', lang: 'deu', foreign: null, group: 'Mathematik & Naturwissenschaften' },
  dg: { name: 'Darstellende Geometrie', icon: '📏', color: '#64748b', lang: 'deu', foreign: null, group: 'Mathematik & Naturwissenschaften', ab: 'Lehrplan ab der 7. Klasse' },
  geschichte: { name: 'Geschichte', icon: '📜', color: '#8b5cf6', lang: 'deu', foreign: null, group: 'Gesellschaft' },
  gwb: { name: 'Geographie', icon: '🌍', color: '#65a30d', lang: 'deu', foreign: null, group: 'Gesellschaft' },
  pup: { name: 'Psychologie & Philosophie', icon: '🧠', color: '#db2777', lang: 'deu', foreign: null, group: 'Gesellschaft', ab: 'Lehrplan ab der 7. Klasse' },
  ethik: { name: 'Ethik', icon: '🤝', color: '#ca8a04', lang: 'deu', foreign: null, group: 'Gesellschaft' },
  religion: { name: 'Religion', icon: '🕊️', color: '#a16207', lang: 'deu', foreign: null, group: 'Gesellschaft' },
  musik: { name: 'Musik', icon: '🎵', color: '#e11d48', lang: 'deu', foreign: null, group: 'Kreativ & Bewegung' },
  kunst: { name: 'Kunst und Gestaltung', icon: '🎨', color: '#f97316', lang: 'deu', foreign: null, group: 'Kreativ & Bewegung' },
  sport: { name: 'Bewegung und Sport', icon: '🏃', color: '#0284c7', lang: 'deu', foreign: null, group: 'Kreativ & Bewegung' },
};
export const DEFAULT_SUBJECTS = ['mathe', 'franz', 'latein', 'bio', 'geschichte'];

// Lehrplan und Karten der zusätzlichen Fächer (die fünf Hauptfächer stehen in lehrplan.js)
export const LEHRPLAN_EXTRA = {
  deutsch: {
    info: 'Deutsch, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Mündliche Kompetenz', 'Redebeiträgen folgen, Inhalts- und Beziehungsebene unterscheiden · an Kommunikationssituationen teilnehmen · Präsentationsformen anwenden'],
      ['Schriftliche Kompetenz', 'Schreibhaltungen und Textsorten, insbesondere Zusammenfassung, Leserbrief, Erörterung · Schreibprozess: planen, formulieren, überarbeiten · eigene Rechtschreibschwächen abbauen'],
      ['Textkompetenz', 'Informationen aus linearen und nichtlinearen Texten entnehmen · Gliederung und gedanklichen Aufbau erkennen · Texte reflektieren und bewerten'],
      ['Literarische Bildung', 'Ästhetische Texte, insbesondere aus der Antike, im Kontext erfassen · Ort, Figuren, Geschehen, Zeit · Erzähler und lyrisches Ich · filmsprachliche Mittel'],
      ['Mediale Bildung', 'Informationen aus Medien entnehmen (Querlesen, Hypertextlesen) · Medienformen in Funktion und Wirkung unterscheiden'],
    ],
    decks: [
      { key: 'd-schreiben', name: 'Textsorten & Kommunikation', type: 'frage', cards: parse(`
        Merkmale einer Zusammenfassung | Präsens, sachlich, eigene Worte, keine wörtliche Rede, keine eigene Meinung; Einleitung mit Titel, Autor/in, Textsorte und Thema
        Aufbau eines Leserbriefs | Bezug auf den Artikel (Titel, Medium, Datum) – eigene Meinung mit Argumenten – Schluss mit Forderung oder Appell; Name und Wohnort
        Aufbau einer Erörterung | Einleitung (Thema, Anlass) – Hauptteil mit Argumenten – Schluss mit eigener Stellungnahme
        Aufbau eines Arguments | Behauptung (These) – Begründung – Beispiel oder Beleg
        Lineare vs. dialektische Erörterung | Linear: nur eine Seite einer Frage; dialektisch: Pro und Contra werden abgewogen
        Lineare vs. nichtlineare Texte | Linear: Fließtext; nichtlinear: Tabellen, Grafiken, Diagramme, Infografiken
        Die drei Schritte des Schreibprozesses | Planen – Formulieren – Überarbeiten
        Inhalts- und Beziehungsebene | Jede Nachricht hat einen Sachinhalt und sagt etwas über die Beziehung der Gesprächspartner aus (Watzlawick)
        Die vier Seiten einer Nachricht (Schulz von Thun) | Sachinhalt, Selbstoffenbarung, Beziehung, Appell
        „Man kann nicht nicht kommunizieren“ – von wem? | Paul Watzlawick – auch Schweigen und Körpersprache teilen etwas mit
        das oder dass? | „dass“ ist eine Konjunktion; „das“ ist Artikel oder Pronomen – Ersatzprobe: lässt es sich durch „dieses“ oder „welches“ ersetzen, schreibt man „das“
        seit oder seid? | „seit“ = Zeitangabe (seit gestern); „seid“ = Form von sein (ihr seid)
        wider oder wieder? | „wider“ = gegen (Widerstand); „wieder“ = noch einmal (wiederholen)
        Komma vor „und“ bei Aufzählungen? | Nein – nur bei Hauptsätzen, Einschüben oder wenn ein Nebensatz endet
        Wann steht immer ein Komma? | Zwischen Haupt- und Nebensatz (z. B. vor „dass“, „weil“, „obwohl“, „der/die/das“ als Relativpronomen)
        Wie erkennt man Fake News? | Quelle und Impressum prüfen, Datum ansehen, mit seriösen Medien vergleichen, Bilder rückwärts suchen, auf reißerische Sprache achten
      `) },
      { key: 'd-literatur', name: 'Literatur & Stilmittel', type: 'frage', cards: parse(`
        Die drei literarischen Gattungen | Epik (erzählende Texte), Lyrik (Gedichte), Dramatik (Theaterstücke)
        Erzähler/in vs. Autor/in | Der Autor ist die reale Person; der Erzähler ist eine Figur bzw. Stimme im Text
        Ich-Erzähler | Eine Figur der Handlung erzählt aus ihrer eigenen Sicht
        Auktorialer Erzähler | „Allwissend“ – kennt Gedanken aller Figuren, kommentiert das Geschehen
        Personaler Erzähler | Erzählt in der 3. Person, aber aus der Sicht einer Figur – ohne Überblick
        Was ist das lyrische Ich? | Die Sprecherstimme eines Gedichts – nicht gleich dem Dichter
        Literarische Grundelemente | Ort, Zeit, Figuren, Handlung (Geschehen)
        Metapher | Bildhafter Ausdruck ohne „wie“: „Das Leben ist eine Reise“
        Vergleich | Bild mit „wie“ oder „als“: „stark wie ein Bär“
        Personifikation | Dinge oder Tiere werden vermenschlicht: „Die Sonne lacht“
        Alliteration | Gleicher Anfangslaut: „Milch macht müde Männer munter“
        Anapher | Wiederholung am Satz- oder Versanfang
        Hyperbel | Übertreibung: „Ich habe tausendmal angerufen“
        Rhetorische Frage | Frage, auf die keine Antwort erwartet wird
        Antithese | Gegenüberstellung von Gegensätzen: „Der Tag ist hell, die Nacht ist dunkel“
        Paarreim, Kreuzreim, umarmender Reim | aabb – abab – abba
        Jambus und Trochäus | Jambus: unbetont–betont (x X); Trochäus: betont–unbetont (X x)
        Tragödie vs. Komödie | Tragödie: Held scheitert, ernstes Ende; Komödie: heiteres, glückliches Ende
        Katharsis (Aristoteles) | „Reinigung“ der Zuschauer durch Mitleid und Furcht in der Tragödie
        Wer schrieb die Odyssee? | Homer – die Irrfahrten des Odysseus nach dem Trojanischen Krieg
        Worum geht es in „König Ödipus“ (Sophokles)? | Ödipus tötet unwissentlich seinen Vater und heiratet seine Mutter – er kann seinem Schicksal nicht entkommen
        Was sind Ovids Metamorphosen? | Sammlung von Verwandlungssagen, z. B. Narziss, Daedalus und Ikarus, Pyramus und Thisbe
        Einstellungsgrößen im Film | Totale, Halbtotale, Halbnah, Nah, Großaufnahme, Detail
        Vogel- und Froschperspektive | Vogel: von oben (Figur wirkt klein); Frosch: von unten (Figur wirkt mächtig)
      `) },
    ],
  },

  englisch: {
    info: 'Englisch (erste lebende Fremdsprache), 5. Klasse – Niveau B1',
    punkte: [
      ['Hören', 'Hauptpunkte verstehen, wenn über Vertrautes aus Ausbildung und Freizeit gesprochen wird · kurze Erzählungen'],
      ['Lesen', 'Unkomplizierte Texte, auch Zeitungsartikel und einfache literarische Texte · Beschreibungen von Ereignissen, Gefühlen und Wünschen'],
      ['Sprechen', 'Ohne Vorbereitung über Alltag, aktuelle Ereignisse, Reisen sprechen · Meinungen, Gefühle, Träume ausdrücken · Filme und Bücher beschreiben · Vergleiche anstellen, begründen'],
      ['Schreiben', 'Zusammenhängende Texte, persönliche Briefe, E-Mails, Blogs · Ereignisse und Reisen beschreiben · über Erfahrungen und Gefühle berichten · Ansichten begründen'],
    ],
    decks: [
      { key: 'e-irregular', name: 'Irregular verbs', type: 'frage', cards: parse(`
        be (sein) | was/were – been
        begin (beginnen) | began – begun
        break (brechen) | broke – broken
        bring (bringen) | brought – brought
        buy (kaufen) | bought – bought
        catch (fangen) | caught – caught
        choose (wählen) | chose – chosen
        come (kommen) | came – come
        do (tun) | did – done
        drink (trinken) | drank – drunk
        drive (fahren) | drove – driven
        eat (essen) | ate – eaten
        fall (fallen) | fell – fallen
        feel (fühlen) | felt – felt
        find (finden) | found – found
        fly (fliegen) | flew – flown
        forget (vergessen) | forgot – forgotten
        get (bekommen) | got – got
        give (geben) | gave – given
        go (gehen) | went – gone
        hear (hören) | heard – heard
        keep (behalten) | kept – kept
        know (wissen, kennen) | knew – known
        leave (verlassen) | left – left
        lose (verlieren) | lost – lost
        make (machen) | made – made
        meet (treffen) | met – met
        pay (bezahlen) | paid – paid
        put (legen, stellen) | put – put
        read (lesen) | read – read
        ride (reiten, fahren) | rode – ridden
        run (laufen) | ran – run
        say (sagen) | said – said
        see (sehen) | saw – seen
        sell (verkaufen) | sold – sold
        send (schicken) | sent – sent
        sing (singen) | sang – sung
        sleep (schlafen) | slept – slept
        speak (sprechen) | spoke – spoken
        spend (ausgeben, verbringen) | spent – spent
        swim (schwimmen) | swam – swum
        take (nehmen) | took – taken
        teach (unterrichten) | taught – taught
        tell (erzählen) | told – told
        think (denken) | thought – thought
        throw (werfen) | threw – thrown
        understand (verstehen) | understood – understood
        wear (tragen) | wore – worn
        win (gewinnen) | won – won
        write (schreiben) | wrote – written
      `) },
      { key: 'e-grammar', name: 'Grammar (B1)', type: 'frage', cards: parse(`
        When do you use the present perfect? | Handlung mit Bezug zur Gegenwart oder ohne genauen Zeitpunkt (ever, never, already, yet, since, for)
        When do you use the past simple? | Abgeschlossene Handlung zu einem bestimmten Zeitpunkt (yesterday, last week, two years ago)
        since or for? | since + Zeitpunkt (since 2020); for + Zeitraum (for three years)
        will or going to? | will: spontane Entscheidung, Vermutung; going to: Plan oder sichtbares Anzeichen
        Present continuous for the future | Fest vereinbarte Termine: I'm meeting Tom tomorrow.
        First conditional | If + present, will + Infinitiv: If it rains, we will stay at home.
        Second conditional | If + past, would + Infinitiv: If I had money, I would travel.
        Third conditional | If + past perfect, would have + past participle: If I had known, I would have come.
        How do you form the passive? | Form von be + past participle: The house was built in 1900.
        Reported speech: backshift | present → past, past → past perfect, will → would, can → could
        Verbs followed by -ing | enjoy, mind, avoid, finish, suggest, can't stand: I enjoy reading.
        who, which, that, whose | who: Personen; which: Dinge; that: beides (notwendige Relativsätze); whose: wessen
        good – better – best | bad – worse – worst; far – further – furthest
        much or many? | much: nicht zählbar (much water); many: zählbar (many books)
        some or any? | some: bejahte Sätze und Angebote; any: Fragen und Verneinungen
        used to | Frühere Gewohnheit: I used to play football (früher habe ich …)
        Question tags | It's nice, isn't it? – You don't smoke, do you?
        Adjective or adverb? | Adjektiv beschreibt Nomen (a quick runner), Adverb beschreibt Verb (he runs quickly); good → well
        however / although | however = jedoch (neuer Satz); although = obwohl (Nebensatz)
        despite / in spite of | trotz + Nomen oder -ing: despite the rain
        therefore / as a result | deshalb / folglich
        Formal email: greeting and ending | Dear Sir or Madam … Yours faithfully; Dear Ms Smith … Yours sincerely
        Giving your opinion | In my opinion … / I strongly believe that … / From my point of view …
        actually (false friend) | eigentlich, tatsächlich – nicht „aktuell“ (= current)
        eventually (false friend) | schließlich, letztendlich – nicht „eventuell“ (= possibly)
        become (false friend) | werden – nicht „bekommen“ (= get)
        sensible (false friend) | vernünftig – „sensibel“ heißt sensitive
      `) },
      { key: 'e-vocab', name: 'Travel, feelings & opinions', type: 'vokabel', cards: parse(`
        to book a room | ein Zimmer buchen
        luggage | das Gepäck
        departure | die Abfahrt, der Abflug
        arrival | die Ankunft
        destination | das Reiseziel
        accommodation | die Unterkunft
        abroad | im Ausland
        to recommend | empfehlen
        to suggest | vorschlagen
        to complain | sich beschweren
        to look forward to | sich freuen auf
        to be worried about | sich Sorgen machen um
        to be keen on | begeistert sein von
        disappointed | enttäuscht
        surprised | überrascht
        embarrassed | verlegen, peinlich berührt
        to achieve | erreichen, schaffen
        to improve | verbessern
        experience | die Erfahrung, das Erlebnis
        environment | die Umwelt
        advantage | der Vorteil
        disadvantage | der Nachteil
        reliable | zuverlässig
        to argue | argumentieren, streiten
        to agree | zustimmen
      `) },
    ],
  },

  spanisch: {
    info: 'Spanisch als zweite lebende Fremdsprache (vierjährig), 5. Klasse = 1. Lernjahr, Niveau A1',
    punkte: [
      ['Hören & Lesen', 'Vertraute Wörter und einfache Sätze zu Person, Familie, konkreten Dingen · kurze, einfache Texte'],
      ['Sprechen', 'Sich einfach verständigen · einfache Fragen stellen und beantworten · Leute beschreiben und sagen, wo man wohnt'],
      ['Schreiben', 'Einfache Sätze über Familie und Alltag mit „und, aber, weil“ · kurze Mitteilungen und E-Mails, sich bedanken oder entschuldigen'],
    ],
    decks: [
      { key: 'es-a1', name: 'Grundwortschatz A1', type: 'vokabel', cards: parse(`
        hola | hallo
        buenos días | guten Morgen / guten Tag
        adiós | auf Wiedersehen
        gracias | danke
        por favor | bitte
        me llamo … | ich heiße …
        ¿Cómo te llamas? | Wie heißt du?
        tengo … años | ich bin … Jahre alt
        ¿Dónde vives? | Wo wohnst du?
        la familia | die Familie
        el padre | der Vater
        la madre | die Mutter
        el hermano | der Bruder
        la hermana | die Schwester
        el amigo / la amiga | der Freund / die Freundin
        la casa | das Haus
        el colegio | die Schule
        el libro | das Buch
        hablar | sprechen
        comer | essen
        vivir | wohnen, leben
        tener | haben
        ir | gehen, fahren
        hoy | heute
        mañana | morgen
        grande | groß
        pequeño, pequeña | klein
        me gusta | mir gefällt, ich mag
        perdón | Entschuldigung
        y / pero / porque | und / aber / weil
      `) },
      { key: 'es-gram', name: 'Grammatik A1', type: 'frage', cards: parse(`
        Bestimmte Artikel | el (m. Sg.), la (f. Sg.), los (m. Pl.), las (f. Pl.)
        ser oder estar? | ser: dauerhafte Eigenschaften, Herkunft, Beruf; estar: Zustand, Befinden, Ort
        ser im Präsens | soy, eres, es, somos, sois, son
        estar im Präsens | estoy, estás, está, estamos, estáis, están
        hablar im Präsens (-ar) | hablo, hablas, habla, hablamos, habláis, hablan
        tener im Präsens | tengo, tienes, tiene, tenemos, tenéis, tienen
        ir im Präsens | voy, vas, va, vamos, vais, van
        Wozu ¿ und ¡? | Fragen und Ausrufe beginnen mit umgedrehtem Zeichen: ¿Qué tal? ¡Hola!
        Wie funktioniert „gustar“? | Me gusta + Singular / me gustan + Plural: Me gustan los perros.
        tener que + Infinitiv | müssen: Tengo que estudiar.
      `) },
    ],
  },

  italienisch: {
    info: 'Italienisch als zweite lebende Fremdsprache (vierjährig), 5. Klasse = 1. Lernjahr, Niveau A1',
    punkte: [
      ['Hören & Lesen', 'Vertraute Wörter und einfache Sätze zu Person, Familie, konkreten Dingen · kurze, einfache Texte'],
      ['Sprechen', 'Sich einfach verständigen · einfache Fragen stellen und beantworten · Leute beschreiben und sagen, wo man wohnt'],
      ['Schreiben', 'Einfache Sätze über Familie und Alltag · kurze Mitteilungen und E-Mails, sich bedanken oder entschuldigen'],
    ],
    decks: [
      { key: 'it-a1', name: 'Grundwortschatz A1', type: 'vokabel', cards: parse(`
        ciao | hallo, tschüss
        buongiorno | guten Morgen / guten Tag
        arrivederci | auf Wiedersehen
        grazie | danke
        per favore | bitte
        prego | bitte (sehr), gern geschehen
        mi chiamo … | ich heiße …
        Come ti chiami? | Wie heißt du?
        Come stai? | Wie geht es dir?
        bene | gut
        ho … anni | ich bin … Jahre alt
        Dove abiti? | Wo wohnst du?
        la famiglia | die Familie
        il padre | der Vater
        la madre | die Mutter
        il fratello | der Bruder
        la sorella | die Schwester
        l'amico / l'amica | der Freund / die Freundin
        la casa | das Haus
        la scuola | die Schule
        il libro | das Buch
        parlare | sprechen
        mangiare | essen
        abitare | wohnen
        andare | gehen, fahren
        oggi | heute
        domani | morgen
        grande | groß
        piccolo, piccola | klein
        mi piace | mir gefällt, ich mag
      `) },
      { key: 'it-gram', name: 'Grammatik A1', type: 'frage', cards: parse(`
        Bestimmte Artikel (Singular) | il, lo (vor s+Konsonant, z), l' (vor Vokal), la
        Bestimmte Artikel (Plural) | i, gli, le
        essere im Präsens | sono, sei, è, siamo, siete, sono
        avere im Präsens | ho, hai, ha, abbiamo, avete, hanno
        parlare im Präsens (-are) | parlo, parli, parla, parliamo, parlate, parlano
        Pluralbildung | -o → -i (libro – libri), -a → -e (casa – case), -e → -i
        Verneinung | non vor dem Verb: Non parlo tedesco.
        mi piace / mi piacciono | Singular / Plural: Mi piacciono i gatti.
      `) },
    ],
  },

  russisch: {
    info: 'Russisch als zweite lebende Fremdsprache (vierjährig), 5. Klasse = 1. Lernjahr, Niveau A1',
    punkte: [
      ['Hören & Lesen', 'Vertraute Wörter und einfache Sätze zu Person, Familie, konkreten Dingen · kurze, einfache Texte'],
      ['Sprechen', 'Sich einfach verständigen · einfache Fragen stellen und beantworten · Leute beschreiben und sagen, wo man wohnt'],
      ['Schreiben', 'Einfache Sätze über Familie und Alltag · kurze Mitteilungen und E-Mails'],
    ],
    decks: [
      { key: 'ru-a1', name: 'Grundwortschatz A1', type: 'vokabel', cards: parse(`
        здравствуйте | Guten Tag (höflich)
        привет | hallo
        до свидания | auf Wiedersehen
        спасибо | danke
        пожалуйста | bitte
        да | ja
        нет | nein
        Меня зовут … | Ich heiße …
        Как тебя зовут? | Wie heißt du?
        Как дела? | Wie geht's?
        хорошо | gut
        мама | Mama
        папа | Papa
        брат | der Bruder
        сестра | die Schwester
        друг | der Freund
        дом | das Haus
        школа | die Schule
        книга | das Buch
        вода | das Wasser
        я / ты | ich / du
        он / она | er / sie
        говорить | sprechen
        читать | lesen
        писать | schreiben
        жить | wohnen, leben
      `) },
      { key: 'ru-schrift', name: 'Kyrillische Schrift', type: 'frage', cards: parse(`
        А а | a
        Б б | b
        В в | w
        Г г | g
        Д д | d
        Е е | je
        Ж ж | sch (stimmhaft, wie in „Journal“)
        З з | s (stimmhaft)
        И и | i
        К к | k
        Л л | l
        М м | m
        Н н | n
        О о | o
        П п | p
        Р р | r (gerollt)
        С с | s (stimmlos)
        Т т | t
        У у | u
        Ф ф | f
        Х х | ch (wie in „Bach“)
        Ц ц | z
        Ч ч | tsch
        Ш ш | sch
        Ы ы | y (dumpfes i)
        Я я | ja
      `) },
    ],
  },

  griechisch: {
    info: 'Griechisch, 5. Klasse = 1. Lernjahr',
    punkte: [
      ['Sprache', 'Griechische Schrift · attische Morphologie (Verben auf -ω, verba contracta, häufige unregelmäßige Verben; Deklination, Pronomen, Adverbien, Steigerung) · Kasuslehre und Syntax, Konjunktiv und Optativ'],
      ['Wortschatz', 'Basiswortschatz mit Lehn- und Fremdwörtern · Wortbildung (Präfixe, Suffixe)'],
      ['Kultur', 'Antike griechische Kultur und ihr Fortwirken bis heute'],
    ],
    decks: [
      { key: 'gr-alphabet', name: 'Das griechische Alphabet', type: 'frage', cards: parse(`
        Α α | Alpha – a
        Β β | Beta – b
        Γ γ | Gamma – g
        Δ δ | Delta – d
        Ε ε | Epsilon – kurzes e
        Ζ ζ | Zeta – z (ds)
        Η η | Eta – langes e (ē)
        Θ θ | Theta – th
        Ι ι | Iota – i
        Κ κ | Kappa – k
        Λ λ | Lambda – l
        Μ μ | My – m
        Ν ν | Ny – n
        Ξ ξ | Xi – x
        Ο ο | Omikron – kurzes o
        Π π | Pi – p
        Ρ ρ | Rho – r
        Σ σ ς | Sigma – s (ς am Wortende)
        Τ τ | Tau – t
        Υ υ | Ypsilon – y (ü)
        Φ φ | Phi – ph (f)
        Χ χ | Chi – ch
        Ψ ψ | Psi – ps
        Ω ω | Omega – langes o (ō)
      `) },
      { key: 'gr-gram', name: 'Grundlagen & Fremdwörter', type: 'frage', cards: parse(`
        Bestimmter Artikel (Nom. Sg.) | ὁ (m.), ἡ (f.), τό (n.)
        λύω im Präsens | λύω, λύεις, λύει, λύομεν, λύετε, λύουσι(ν)
        Was ist der Spiritus asper (῾)? | Ein Hauchzeichen am Wortanfang: wird als „h“ gesprochen (ἡ = hē)
        Was ist der Spiritus lenis (᾿)? | Zeigt an, dass ein Wort ohne h-Laut beginnt
        Welche Modi kennt das Griechische zusätzlich zum Lateinischen? | Den Optativ (Wunsch, Möglichkeit)
        Was ist das Medium? | Eine Verbform zwischen Aktiv und Passiv: Handlung für sich selbst
        ψυχή | Seele → Psyche, Psychologie
        λόγος | Wort, Vernunft → Logik, Biologie
        βίος | Leben → Biologie, Biografie
        γράφω | schreiben → Grafik, Geografie
        φίλος | Freund → Philosophie (Liebe zur Weisheit)
        δῆμος | Volk → Demokratie
      `) },
    ],
  },

  physik: {
    info: 'Physik, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Größenordnungen', 'Mikro- und Makrokosmos; unsere Stellung im Universum'],
      ['Mechanik I', 'Relativität von Ruhe und Bewegung · Bewegungsänderung durch Kräfte · Newton’sche Bewegungsgleichung · geradlinige und kreisförmige Bewegung · Gravitation'],
      ['Thermodynamik', 'Energie und Energieerhaltung · Teilchenmodell · Entropie · thermodynamische Hauptsätze · nachhaltiger Umgang mit Energie'],
    ],
    decks: [
      { key: 'p-mechanik', name: 'Größenordnungen & Mechanik', type: 'frage', cards: parse(`
        Größe eines Atoms | ca. 10⁻¹⁰ m (0,1 Nanometer)
        Größe eines Atomkerns | ca. 10⁻¹⁵ m – 100 000-mal kleiner als das Atom
        Abstand Erde–Sonne | ca. 1,5 · 10¹¹ m (1 Astronomische Einheit)
        Lichtgeschwindigkeit | ca. 3 · 10⁸ m/s
        Was ist ein Lichtjahr? | Die Strecke, die Licht in einem Jahr zurücklegt: ca. 9,46 · 10¹⁵ m
        Unsere „Adresse“ im Universum | Erde – Sonnensystem – Milchstraße – Lokale Gruppe – Virgo-Superhaufen
        Relativität der Bewegung | Ob etwas ruht oder sich bewegt, hängt vom Bezugssystem ab
        Geschwindigkeit | v = s / t, Einheit m/s; 1 m/s = 3,6 km/h
        Beschleunigung | a = Δv / Δt, Einheit m/s²
        Gleichförmige Bewegung | s = v · t
        Gleichmäßig beschleunigte Bewegung (aus der Ruhe) | v = a · t, s = ½ · a · t²
        1. Newton’sches Gesetz | Trägheitsprinzip: Ohne Kraft bleibt ein Körper in Ruhe oder bewegt sich gleichförmig geradlinig
        2. Newton’sches Gesetz | F = m · a (Kraft = Masse · Beschleunigung)
        3. Newton’sches Gesetz | actio = reactio: Jede Kraft hat eine gleich große Gegenkraft
        Einheit der Kraft | Newton: 1 N = 1 kg · m/s²
        Gewichtskraft | F_G = m · g mit g ≈ 9,81 m/s²
        Freier Fall | v = g · t, s = ½ · g · t² (ohne Luftwiderstand fallen alle Körper gleich schnell)
        Gravitationsgesetz | F = G · m₁ · m₂ / r² – Anziehung zweier Massen
        Zentripetalkraft | F = m · v² / r – hält einen Körper auf der Kreisbahn
        Masse vs. Gewicht | Masse (kg) ist überall gleich; die Gewichtskraft (N) hängt vom Ort ab (Mond: ⅙)
      `) },
      { key: 'p-thermo', name: 'Energie & Thermodynamik', type: 'frage', cards: parse(`
        Energieerhaltungssatz | Energie kann nicht erzeugt oder vernichtet, nur umgewandelt werden
        Kinetische Energie | E = ½ · m · v²
        Potenzielle (Lage-)Energie | E = m · g · h
        Arbeit | W = F · s, Einheit Joule (J)
        Leistung | P = W / t, Einheit Watt (W = J/s)
        Wirkungsgrad | η = Nutzenergie / zugeführte Energie – immer kleiner als 100 %
        Temperatur im Teilchenmodell | Maß für die mittlere Bewegungsenergie der Teilchen
        Kelvin und Celsius | T (K) = ϑ (°C) + 273,15; 0 K ist der absolute Nullpunkt
        Drei Arten der Wärmeübertragung | Wärmeleitung, Konvektion (Strömung), Wärmestrahlung
        1. Hauptsatz der Thermodynamik | Energieerhaltung: Änderung der inneren Energie = zugeführte Wärme + Arbeit
        2. Hauptsatz der Thermodynamik | Wärme fließt von selbst nur von warm nach kalt; die Entropie nimmt nicht ab
        3. Hauptsatz der Thermodynamik | Der absolute Nullpunkt (0 K) ist nicht erreichbar
        Was ist Entropie? | Ein Maß für die „Unordnung“ bzw. die Zahl der möglichen Anordnungen eines Systems
        Warum gibt es kein Perpetuum mobile? | Es würde Energieerhaltung bzw. den 2. Hauptsatz verletzen
        Erneuerbare Energieträger | Sonne, Wind, Wasser, Biomasse, Erdwärme
        kWh in Joule | 1 kWh = 3,6 · 10⁶ J
      `) },
    ],
  },

  chemie: {
    info: 'Chemie, Lehrplan ab der 7. Klasse (Gymnasium) – 5./6. Semester',
    punkte: [
      ['Modellbildung', 'Stoff- und Teilchenebene unterscheiden · Atommodelle · Periodensystem · Modelle der chemischen Bindung'],
      ['Strukturen', 'Eigenschaften aus Teilchen und Bindungen erklären · Molekülgeometrie'],
      ['Substanz und Energie', 'Stoff- und Energieumsätze, Stöchiometrie, Katalyse · fossile Rohstoffe'],
      ['Gleichgewicht & Übertragung', 'Chemisches Gleichgewicht, Massenwirkungsgesetz · Säure-Base-, Redox- und Komplexreaktionen · Elektrochemie'],
    ],
    decks: [
      { key: 'c-grundlagen', name: 'Atombau, Bindung & Reaktionen', type: 'frage', cards: parse(`
        Bausteine eines Atoms | Protonen (+) und Neutronen im Kern, Elektronen (−) in der Hülle
        Was gibt die Ordnungszahl an? | Die Zahl der Protonen im Kern
        Was sind Isotope? | Atome desselben Elements mit unterschiedlich vielen Neutronen
        Gruppen und Perioden im Periodensystem | Gruppen = Spalten (gleiche Zahl Valenzelektronen); Perioden = Zeilen (Zahl der Schalen)
        Was sind Valenzelektronen? | Die Elektronen der äußersten Schale – sie bestimmen das chemische Verhalten
        Oktettregel | Atome streben acht Außenelektronen an (Edelgaskonfiguration)
        Ionenbindung | Zwischen Metall und Nichtmetall: Elektronen werden übertragen, Ionen ziehen sich an (z. B. NaCl)
        Atombindung (Elektronenpaarbindung) | Zwischen Nichtmetallen: gemeinsame Elektronenpaare (z. B. H₂O)
        Metallbindung | Metallionen im „Elektronengas“ – erklärt Leitfähigkeit und Verformbarkeit
        Was ist Elektronegativität? | Die Fähigkeit eines Atoms, Bindungselektronen anzuziehen – am höchsten bei Fluor
        Polare Bindung | Atombindung mit ungleich verteilten Elektronen (Teilladungen δ+ und δ−)
        Wasserstoffbrücken | Anziehung zwischen H an O/N/F und einem freien Elektronenpaar – erklärt hohen Siedepunkt von Wasser
        Was ist ein Mol? | Stoffmenge mit 6,022 · 10²³ Teilchen (Avogadro-Konstante)
        Molare Masse | Masse von 1 mol eines Stoffes in g/mol (z. B. H₂O: 18 g/mol)
        Exotherm vs. endotherm | Exotherm: gibt Energie ab; endotherm: nimmt Energie auf
        Was macht ein Katalysator? | Senkt die Aktivierungsenergie und beschleunigt die Reaktion, ohne verbraucht zu werden
        Säure nach Brønsted | Protonendonator (gibt H⁺ ab)
        Base nach Brønsted | Protonenakzeptor (nimmt H⁺ auf)
        pH-Wert | < 7 sauer, 7 neutral, > 7 basisch
        Neutralisation | Säure + Base → Salz + Wasser
        Oxidation und Reduktion | Oxidation = Elektronenabgabe; Reduktion = Elektronenaufnahme
        Chemisches Gleichgewicht | Hin- und Rückreaktion laufen gleich schnell ab – die Konzentrationen bleiben konstant
        Prinzip von Le Chatelier | Ein Gleichgewicht weicht einem äußeren Zwang aus
      `) },
    ],
  },

  informatik: {
    info: 'Informatik, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Informatik, Mensch und Gesellschaft', 'Bedeutung und Auswirkungen der Informatik · Datensicherheit, Datenschutz, Urheberrecht · Geschichte · Berufe'],
      ['Informatiksysteme', 'Aufbau digitaler Endgeräte · Funktionsweise · Betriebssysteme · Netzwerke'],
      ['Angewandte Informatik', 'Standardsoftware für Dokumente, Präsentationen, Kalkulation · Informationsquellen bewerten'],
      ['Praktische Informatik', 'Algorithmen entwerfen und programmieren · Automaten, Datenstrukturen · Datenbanken und Datenmodelle'],
    ],
    decks: [
      { key: 'i-grundlagen', name: 'Hardware, Netze & Sicherheit', type: 'frage', cards: parse(`
        EVA-Prinzip | Eingabe – Verarbeitung – Ausgabe
        Aufgabe der CPU | Der Prozessor führt die Befehle von Programmen aus
        RAM vs. SSD/Festplatte | RAM: schneller Arbeitsspeicher, verliert Daten ohne Strom; SSD/Festplatte: dauerhafter Speicher
        Bit und Byte | 1 Bit = 0 oder 1; 1 Byte = 8 Bit
        Kilobyte, Megabyte, Gigabyte | 1 kB = 1000 Byte, 1 MB = 1000 kB, 1 GB = 1000 MB
        Aufgabe des Betriebssystems | Verwaltet Hardware, Speicher und Programme und bietet die Benutzeroberfläche
        Was ist eine IP-Adresse? | Die Adresse eines Geräts im Netzwerk, z. B. 192.168.0.10
        Was macht DNS? | Übersetzt Namen (z. B. orf.at) in IP-Adressen
        Was macht ein Router? | Verbindet Netzwerke und leitet Datenpakete weiter
        LAN, WLAN, WAN | Lokales Netz mit Kabel / Funknetz / weitreichendes Netz wie das Internet
        HTTP vs. HTTPS | HTTPS ist verschlüsselt (Schloss-Symbol)
        Merkmale eines sicheren Passworts | Lang (12+ Zeichen), keine echten Wörter, nirgends doppelt verwendet – am besten ein Passwort-Manager
        Was ist Phishing? | Gefälschte Nachrichten oder Webseiten, die Zugangsdaten stehlen wollen
        Zwei-Faktor-Authentifizierung | Anmeldung mit Passwort plus zweitem Nachweis (z. B. Code am Handy)
        Was regelt die DSGVO? | Den Schutz personenbezogener Daten in der EU – z. B. Recht auf Auskunft und Löschung
        Urheberrecht im Netz | Fremde Bilder, Musik, Texte nur mit Erlaubnis oder passender Lizenz (z. B. Creative Commons) verwenden
        3-2-1-Backup-Regel | 3 Kopien, 2 verschiedene Speichermedien, 1 Kopie außer Haus
        Was ist Malware? | Schadsoftware wie Viren, Trojaner, Ransomware
      `) },
      { key: 'i-programmieren', name: 'Algorithmen, Programme & Datenbanken', type: 'frage', cards: parse(`
        Was ist ein Algorithmus? | Eine eindeutige, endliche Abfolge von Schritten zur Lösung eines Problems
        Was ist eine Variable? | Ein benannter Speicherplatz für einen Wert
        Verzweigung | Wenn–dann–sonst (if/else): je nach Bedingung andere Befehle
        Schleife | Wiederholung von Befehlen (for, while)
        Was ist eine Funktion? | Ein wiederverwendbarer, benannter Programmteil
        Was ist ein Bug? | Ein Fehler in einem Programm
        Darstellungsformen von Algorithmen | Text, Pseudocode, Flussdiagramm, Struktogramm
        Datenbank: Tabelle, Datensatz, Feld | Tabelle = Sammlung; Datensatz = Zeile; Feld/Attribut = Spalte
        Was ist ein Primärschlüssel? | Ein Feld, das jeden Datensatz eindeutig kennzeichnet (z. B. Schülernummer)
        SQL: Daten abfragen | SELECT Spalten FROM Tabelle WHERE Bedingung
        Relativer vs. absoluter Zellbezug | A1 verändert sich beim Kopieren; $A$1 bleibt fest
        Was ist ein endlicher Automat? | Ein Modell mit Zuständen und Übergängen (z. B. Getränkeautomat, Ampel)
      `) },
    ],
  },

  dg: {
    info: 'Darstellende Geometrie, Lehrplan ab der 7. Klasse',
    punkte: [
      ['Geometrische Objekte', 'Punkt, Gerade, Ebene, Polygon · Koordinatensysteme · Grundkörper und besondere Polyeder · 3D-CAD'],
      ['Relationen', 'Lageaufgaben, Schnitte, Durchdringungen · Boolesche Operationen'],
      ['Transformationen', 'Schiebung, Drehung, Spiegelung, Skalierung'],
    ],
    decks: [
      { key: 'dg-grund', name: 'Grundbegriffe', type: 'frage', cards: parse(`
        Grundriss und Aufriss | Grundriss: Ansicht von oben; Aufriss: Ansicht von vorne
        Kreuzriss | Ansicht von der Seite
        Parallelprojektion vs. Zentralprojektion | Parallel: Projektionsstrahlen parallel; zentral: alle Strahlen durch einen Punkt (Augpunkt) – wirkt räumlich echt
        Was ist ein Normalriss? | Parallelprojektion mit Strahlen normal (rechtwinklig) auf die Bildebene
        Die fünf platonischen Körper | Tetraeder, Würfel (Hexaeder), Oktaeder, Dodekaeder, Ikosaeder
        Boolesche Operationen | Vereinigung, Durchschnitt, Differenz von Körpern
        Kongruenztransformationen | Schiebung, Drehung, Spiegelung – Form und Größe bleiben gleich
        Skalierung | Vergrößerung oder Verkleinerung mit einem Faktor
        Flächenmodell vs. Volumsmodell | Flächenmodell: nur Oberfläche; Volumsmodell: „massiver“ Körper
        Drehkörper | Entsteht durch Drehung eines Profils um eine Achse (z. B. Zylinder, Kegel, Kugel)
      `) },
    ],
  },

  gwb: {
    info: 'Geographie und wirtschaftliche Bildung, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Gliederungen der Erde', 'Naturräumliche, kulturelle, politische und ökonomische Gliederungen und ihre Interessensgebundenheit'],
      ['Geoökosysteme', 'Klimadiagramme · Klimagliederungen · Wechselwirkungen von Klima, Relief, Boden, Wasser, Vegetation · menschliche Überformung'],
      ['Bevölkerung und Gesellschaft', 'Verteilung und Dynamik der Weltbevölkerung · räumliche und soziale Mobilität'],
      ['Wirtschaftliche Bedürfnisse', 'Markt und Marktversagen · wirtschaftliche Ungleichheiten und ihre Ursachen · Nachhaltigkeit'],
      ['Nutzungskonflikte', 'Konflikte um Boden, Wasser, Bodenschätze · Folgen von Naturereignissen · Tragfähigkeit der Erde'],
    ],
    decks: [
      { key: 'gw-klima', name: 'Klima & Geoökosysteme', type: 'frage', cards: parse(`
        Wetter vs. Klima | Wetter: Zustand der Atmosphäre jetzt; Klima: Durchschnitt über mindestens 30 Jahre
        Wie liest man ein Klimadiagramm? | Rote Linie: Temperatur; blaue Balken: Niederschlag pro Monat
        Humid vs. arid | Humid: Niederschlag größer als Verdunstung (feucht); arid: Verdunstung größer (trocken)
        Die Klimazonen der Erde | Tropen, Subtropen, gemäßigte Zone, subpolare und polare Zone
        Was ist die ITC? | Innertropische Konvergenzzone: Tiefdruckgürtel nahe dem Äquator mit Zenitalregen
        Was sind Passate? | Beständige Winde von den subtropischen Hochdruckgebieten zum Äquator
        Vegetationszonen vom Äquator zum Pol | Regenwald – Savanne – Wüste – Steppe/Hartlaubwald – Laub- und Mischwald – Taiga – Tundra
        Was ist die Taiga? | Borealer Nadelwald im Norden Russlands, Skandinaviens und Kanadas
        Wechselwirkungen in einem Geoökosystem | Klima, Relief, Boden, Wasser und Vegetation beeinflussen einander
        Beispiel für menschliche Überformung | Rodung des Regenwalds, Bewässerung in Trockengebieten, Versiegelung von Böden
        Äquator und Nullmeridian | Äquator: 0° Breite; Nullmeridian: 0° Länge (durch Greenwich)
        Naturereignis vs. Naturkatastrophe | Ein Naturereignis wird zur Katastrophe, wenn es Menschen schwer trifft – abhängig von ihrer Verwundbarkeit (Vulnerabilität)
      `) },
      { key: 'gw-bevoelkerung', name: 'Bevölkerung & Wirtschaft', type: 'frage', cards: parse(`
        Wie viele Menschen leben auf der Erde? | Über 8 Milliarden (Stand 2025)
        Formen von Bevölkerungspyramiden | Pyramide (wachsend), Glocke (stabil), Urne (schrumpfend, alternd)
        Was beschreibt der demografische Übergang? | Den Wandel von hohen zu niedrigen Geburten- und Sterberaten in fünf Phasen
        Push- und Pull-Faktoren | Push: Gründe wegzugehen (Krieg, Armut); Pull: Gründe anzukommen (Arbeit, Sicherheit)
        Was ist Verstädterung? | Wachsender Anteil der Bevölkerung, der in Städten lebt
        Wie entsteht ein Marktpreis? | Durch Angebot und Nachfrage – im Gleichgewicht sind beide gleich groß
        Was ist Marktversagen? | Der Markt führt nicht zu einem guten Ergebnis, z. B. bei Umweltschäden, öffentlichen Gütern oder Monopolen
        Was ist das BIP? | Bruttoinlandsprodukt: Wert aller in einem Land in einem Jahr erzeugten Waren und Dienstleistungen
        Was misst der HDI? | Den Index der menschlichen Entwicklung: Lebenserwartung, Bildung und Einkommen
        Globaler Norden und Süden | Begriffe für wirtschaftlich reiche bzw. benachteiligte Länder – nicht streng geografisch
        Drei Dimensionen der Nachhaltigkeit | Ökologie, Ökonomie und Soziales
        Was ist virtuelles Wasser? | Das Wasser, das zur Herstellung eines Produkts nötig ist (z. B. viele Liter für 1 kg Rindfleisch)
        Beispiel für einen Ressourcenkonflikt | Streit um Nilwasser (Äthiopien, Sudan, Ägypten) oder um Bodenschätze wie seltene Erden
        Was meint „Tragfähigkeit der Erde“? | Wie viele Menschen die Erde dauerhaft versorgen kann, ohne sie zu übernutzen
      `) },
    ],
  },

  pup: {
    info: 'Psychologie und Philosophie, Lehrplan ab der 7. Klasse',
    punkte: [
      ['Wissenschaftliche Psychologie', 'Zentrale Begriffe und Methoden · Alltagspsychologie vs. Wissenschaft'],
      ['Wahrnehmung', 'Aktiver Prozess · Wahrnehmungsfehler · selektive Wahrnehmung'],
      ['Denken und Lernen', 'Gedächtnis- und Lernmodelle'],
      ['Soziales, Entwicklung, Persönlichkeit', 'Aggression, Kommunikation · psychische Entwicklung · Emotionen, seelische Gesundheit'],
    ],
    decks: [
      { key: 'pp-psych', name: 'Psychologie-Grundbegriffe', type: 'frage', cards: parse(`
        Was ist Psychologie? | Die Wissenschaft vom Erleben und Verhalten des Menschen
        Unabhängige und abhängige Variable | Die unabhängige wird im Experiment verändert, die abhängige gemessen
        Gütekriterien einer Untersuchung | Objektivität, Reliabilität (Zuverlässigkeit), Validität (Gültigkeit)
        Was bedeutet selektive Wahrnehmung? | Wir nehmen nur einen Teil der Reize bewusst wahr – gesteuert von Aufmerksamkeit, Erwartung, Interesse
        Gestaltgesetze | Nähe, Ähnlichkeit, Geschlossenheit, gute Fortsetzung
        Mehrspeichermodell des Gedächtnisses | Sensorisches Gedächtnis → Kurzzeitgedächtnis → Langzeitgedächtnis
        Vergessenskurve (Ebbinghaus) | Das meiste wird kurz nach dem Lernen vergessen – Wiederholen hilft
        Klassische Konditionierung (Pawlow) | Ein neutraler Reiz löst nach Kopplung dieselbe Reaktion aus (Glocke → Speichelfluss)
        Operante Konditionierung (Skinner) | Lernen durch Konsequenzen: Belohnung verstärkt, Bestrafung schwächt Verhalten
        Modelllernen (Bandura) | Lernen durch Beobachten und Nachahmen von Vorbildern
        Frustrations-Aggressions-Hypothese | Frustration kann zu Aggression führen
        Die Big Five der Persönlichkeit | Offenheit, Gewissenhaftigkeit, Extraversion, Verträglichkeit, Neurotizismus
        Basisemotionen | Freude, Trauer, Angst, Wut, Ekel, Überraschung
        Piagets Entwicklungsstufen | Sensomotorisch – präoperational – konkret-operational – formal-operational
      `) },
    ],
  },

  ethik: {
    info: 'Ethik, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Grundbegriffe', 'Ethik und Moral, Gut und Böse, Tugenden und Laster, Wert und Würde, Freiheit und Verantwortung, Rechte und Pflichten, Gewissen'],
      ['Grund- und Menschenrechte', 'Menschenwürde, Grundrechte, Kinderrechte'],
      ['Soziale Beziehungen', 'Familie, Partnerschaft, Freundschaft · Autoritäten, Vorbilder, Jugendkultur'],
      ['Glück · Sucht', 'Glücksvorstellungen, Glücksethiken, Glücksforschung · Suchtprävention und Verantwortung'],
      ['Natur und Wirtschaft', 'Umwelt, globale Gerechtigkeit, Nachhaltigkeit, Klima, Konsumethik'],
      ['Religion und Weltanschauung', 'Religionsgemeinschaften und säkulare Weltanschauungen in Österreich; Religion und Staat'],
    ],
    decks: [
      { key: 'et-grund', name: 'Grundbegriffe & Glücksethik', type: 'frage', cards: parse(`
        Ethik vs. Moral | Moral: die gelebten Regeln und Werte; Ethik: das Nachdenken über Moral
        Was ist eine Tugend (Aristoteles)? | Eine gute Haltung als „Mitte“ zwischen zwei Extremen, z. B. Mut zwischen Feigheit und Tollkühnheit
        Die vier Kardinaltugenden | Klugheit, Gerechtigkeit, Tapferkeit, Mäßigung
        Was ist das Gewissen? | Die innere Instanz, die unser Handeln als gut oder schlecht beurteilt
        Freiheit und Verantwortung | Wer frei entscheiden kann, muss auch für die Folgen einstehen
        Die Goldene Regel | „Behandle andere so, wie du selbst behandelt werden willst“
        Kategorischer Imperativ (Kant) | Handle nur nach der Regel, von der du wollen kannst, dass sie allgemeines Gesetz wird
        Utilitarismus (Bentham, Mill) | Gut ist, was das größte Glück der größten Zahl bewirkt
        Eudaimonia (Aristoteles) | Glück als gelingendes Leben durch tugendhaftes Handeln
        Epikurs Glücksbegriff | Glück als Freiheit von Schmerz und Seelenruhe – maßvolle Freuden
        Was sagt die Glücksforschung? | Beziehungen, Gesundheit und Sinn machen glücklicher als Besitz (ab einem gewissen Einkommen)
        Allgemeine Erklärung der Menschenrechte | 1948 von der UNO beschlossen
        UN-Kinderrechtskonvention | 1989 beschlossen – Rechte auf Schutz, Förderung und Beteiligung
        Was ist Menschenwürde? | Der unverlierbare Wert jedes Menschen, unabhängig von Leistung oder Herkunft
        Merkmale einer Sucht | Zwang zum Konsum, Kontrollverlust, Dosissteigerung, Entzugserscheinungen
        Was bedeutet Fair Trade? | Gerechte Preise und Arbeitsbedingungen für Produzenten im globalen Süden
        Säkularer Staat | Staat und Religion sind getrennt; der Staat ist weltanschaulich neutral
        Religionsfreiheit in Österreich | Garantiert u. a. im Staatsgrundgesetz 1867 und in der Europäischen Menschenrechtskonvention
      `) },
    ],
  },

  religion: {
    info: 'Religion – die Lehrpläne erlässt die jeweilige Kirche bzw. Religionsgesellschaft (im RIS nur verlautbart). Hier ein Überblick über die Weltreligionen.',
    punkte: [
      ['Hinweis', 'Den genauen Stoff bestimmt der Lehrplan deiner Religionsgemeinschaft – ergänze eigene Stapel nach deinem Unterricht.'],
      ['Überblick', 'Weltreligionen, heilige Schriften, Feste, Grundbegriffe'],
    ],
    decks: [
      { key: 'r-welt', name: 'Weltreligionen im Überblick', type: 'frage', cards: parse(`
        Die fünf großen Weltreligionen | Judentum, Christentum, Islam, Hinduismus, Buddhismus
        Abrahamitische Religionen | Judentum, Christentum, Islam – berufen sich auf Abraham
        Heilige Schrift des Judentums | Tanach (mit der Tora, den fünf Büchern Mose)
        Heilige Schrift des Christentums | Die Bibel (Altes und Neues Testament)
        Heilige Schrift des Islam | Der Koran
        Die fünf Säulen des Islam | Glaubensbekenntnis, Gebet, Almosen, Fasten im Ramadan, Pilgerfahrt nach Mekka
        Sabbat | Jüdischer Ruhetag von Freitagabend bis Samstagabend
        Was ist Ostern? | Das wichtigste christliche Fest: Auferstehung Jesu
        Was feiert man zu Pfingsten? | Die Sendung des Heiligen Geistes
        Die sieben Sakramente (katholisch) | Taufe, Firmung, Eucharistie, Beichte, Krankensalbung, Weihe, Ehe
        Reformation | Ab 1517 durch Martin Luther – Entstehung der evangelischen Kirchen
        Was bedeutet Ökumene? | Zusammenarbeit der christlichen Kirchen
        Karma und Wiedergeburt | Zentrale Vorstellungen im Hinduismus und Buddhismus: Taten wirken in künftigen Leben nach
        Die vier edlen Wahrheiten (Buddhismus) | Leben ist Leiden – Leiden hat eine Ursache (Begehren) – Leiden kann enden – der achtfache Pfad führt dorthin
        Gotteshäuser | Kirche (Christentum), Synagoge (Judentum), Moschee (Islam), Tempel (Hinduismus, Buddhismus)
      `) },
    ],
  },

  musik: {
    info: 'Musik, 5. Klasse – Themenrahmen „Das Populäre in der Musik“',
    punkte: [
      ['Musikpraxis', 'Singen, Musizieren und Gestalten aus dem Bereich „Das Populäre in der Musik“'],
      ['Hören und erfassen', 'Formale und melodisch-harmonische Abläufe hören · Klang von Instrumenten, Ensembles und Stimmen'],
      ['Beschreiben und einordnen', 'Stilmerkmale erkennen · Werke musikgeschichtlich einordnen · Musik als Wirtschaftsfaktor'],
      ['Exemplarische Inhalte', 'Populäre Werke aller Epochen · Merkmale populärer Musik · Stars und Virtuosen · Musik und Technik · Musiksoftware · Songwriting · Urheberrecht'],
    ],
    decks: [
      { key: 'mu-pop', name: 'Populäre Musik & Grundlagen', type: 'frage', cards: parse(`
        Typischer Aufbau eines Popsongs | Intro – Strophe (Verse) – Refrain (Chorus) – Strophe – Refrain – Bridge – Refrain – Outro
        Was ist eine Hook? | Ein besonders einprägsamer Teil eines Songs, der „hängen bleibt“
        Merkmale populärer Musik | Eingängige Melodie, klare Songform, meist 4/4-Takt, Wiederholung, Massenverbreitung
        Was ist eine Bridge? | Ein Kontrastteil, meist vor dem letzten Refrain
        Was ist ein Riff? | Eine kurze, wiederholte Tonfolge, oft auf der Gitarre
        Was ist eine DAW? | Digital Audio Workstation – Software zum Aufnehmen und Produzieren (z. B. GarageBand)
        Was ist MIDI? | Ein Standard, mit dem elektronische Instrumente und Computer Noten-Informationen austauschen
        Was ist Sampling? | Das Verwenden von Ausschnitten bestehender Aufnahmen in neuer Musik
        Musikepochen in der richtigen Reihenfolge | Mittelalter – Renaissance – Barock – Klassik – Romantik – 20./21. Jahrhundert
        Barock (ca. 1600–1750) | Z. B. Bach, Vivaldi, Händel
        Klassik (ca. 1750–1820) | Z. B. Haydn, Mozart, Beethoven
        Romantik (ca. 1820–1900) | Z. B. Schubert, Chopin, Liszt, Wagner
        Berühmte Virtuosen des 19. Jahrhunderts | Niccolò Paganini (Geige), Franz Liszt (Klavier) – die „Stars“ ihrer Zeit
        Instrumentengruppen im Orchester | Streicher, Holzbläser, Blechbläser, Schlagwerk (dazu Tasteninstrumente)
        Stimmlagen | Sopran, Alt (Frauen); Tenor, Bass (Männer)
        Dur und Moll | Dur klingt meist hell/fröhlich, Moll eher dunkel/traurig
        Wer verwaltet in Österreich die Rechte von Musikschaffenden? | Die AKM (Verwertungsgesellschaft)
      `) },
    ],
  },

  kunst: {
    info: 'Kunst und Gestaltung, 5. Klasse (1. und 2. Semester)',
    punkte: [
      ['Bildnerische Praxis', 'Gestaltungsaufgaben aus verschiedenen Bereichen · Sachzeichnungen, Raumdarstellungen, Skizzen'],
      ['Reflexion', 'Eigene Arbeiten bewerten · Werkstoffe · Massenmedien · Funktionen von Bildern · Entwicklungslinien der Kunst'],
      ['Dokumentation', 'Mappe, Werktagebuch, Präsentation'],
      ['Exemplarische Inhalte', 'Bildmittel, Bildordnung, Farbe · Fachvokabular · Bildgattungen, Epochenraster · Original und Reproduktion · Werbung, Manipulation, Urheberrecht'],
    ],
    decks: [
      { key: 'k-grund', name: 'Farbe, Bild & Epochen', type: 'frage', cards: parse(`
        Grundfarben im Farbkreis (Malen) | Rot (Magenta), Gelb, Blau (Cyan)
        Sekundärfarben | Orange, Grün, Violett – je aus zwei Grundfarben gemischt
        Komplementärfarben | Gegenüber im Farbkreis: Rot–Grün, Blau–Orange, Gelb–Violett
        Additive vs. subtraktive Farbmischung | Additiv: Licht (RGB, ergibt Weiß); subtraktiv: Farbstoffe (CMY, ergibt dunkel)
        Warme und kalte Farben | Warm: Rot, Orange, Gelb; kalt: Blau, Grün, Violett
        Goldener Schnitt | Teilungsverhältnis von etwa 1 : 1,618 – wirkt besonders harmonisch
        Zentralperspektive | Parallele Linien laufen auf einen Fluchtpunkt am Horizont zu
        Luftperspektive | Entferntes wirkt heller, bläulicher und unschärfer
        Bildgattungen | Porträt, Landschaft, Stillleben, Historienbild, Genrebild (Alltagsszene)
        Renaissance (ca. 1400–1600) | Wiederentdeckung der Antike, Zentralperspektive – Leonardo da Vinci, Michelangelo, Raffael
        Barock (ca. 1600–1750) | Prunk, Bewegung, Licht-Schatten-Kontraste – Caravaggio, Rubens
        Impressionismus | Flüchtige Eindrücke, Licht, sichtbare Pinselstriche – Monet, Renoir
        Expressionismus | Gefühl statt Abbild, starke Farben, verzerrte Formen – Munch, Schiele, Kokoschka
        Kubismus | Gegenstände aus mehreren Ansichten gleichzeitig, geometrische Formen – Picasso, Braque
        Wiener Secession / Jugendstil | Ornament, Gold, fließende Linien – Gustav Klimt („Der Kuss“)
        Pop-Art | Alltagsgegenstände und Massenmedien als Kunst – Andy Warhol
        Original vs. Reproduktion | Original: das einzigartige Werk; Reproduktion: Kopie, Druck, Foto davon
        Wie manipuliert Werbung mit Bildern? | Durch Bildausschnitt, Bearbeitung, Farben, Idealbilder und emotionale Verknüpfungen
      `) },
    ],
  },

  sport: {
    info: 'Bewegung und Sport – eigener Lehrplan (Verordnung BGBl. Nr. 37/1989). Hier ein allgemeiner Überblick mit Theorie-Wissen.',
    punkte: [
      ['Hinweis', 'Der Sport-Lehrplan der Oberstufe steht in einer eigenen Verordnung – Schwerpunkte legt deine Lehrkraft fest.'],
      ['Bereiche', 'Motorische Grundlagen (Kondition, Koordination) · Spiele · Gestalten und Darstellen · Gesundheit · Erleben und Wagen'],
    ],
    decks: [
      { key: 'sp-theorie', name: 'Sport-Theorie', type: 'frage', cards: parse(`
        Warum wärmt man sich auf? | Puls und Körpertemperatur steigen, Muskeln werden durchblutet – weniger Verletzungen, bessere Leistung
        Motorische Grundeigenschaften | Ausdauer, Kraft, Schnelligkeit, Beweglichkeit, Koordination
        Aerob vs. anaerob | Aerob: Energiegewinnung mit Sauerstoff (lange Belastung); anaerob: ohne Sauerstoff (kurz, intensiv)
        Faustformel für den Maximalpuls | 220 minus Lebensalter
        Was ist Superkompensation? | Nach Belastung und Erholung steigt die Leistungsfähigkeit über das Ausgangsniveau
        Statisches vs. dynamisches Dehnen | Statisch: Position halten; dynamisch: federnde, schwingende Bewegungen
        PECH-Regel bei Sportverletzungen | Pause, Eis, Compression (Druckverband), Hochlagern
        Was bedeutet Fair Play? | Regeln einhalten, Gegner respektieren, Chancengleichheit wahren
        Volleyball: Spieler und Satzgewinn | 6 Spieler; ein Satz geht auf 25 Punkte mit 2 Punkten Vorsprung
        Basketball: Spieler und Schrittfehler | 5 Spieler; mit dem Ball in der Hand nur zwei Schritte
        Handball: Spieler | 7 pro Team (6 Feldspieler + Tormann)
        Was ist Doping? | Verbotene Mittel oder Methoden zur Leistungssteigerung – unfair und gesundheitsschädlich
      `) },
    ],
  },
};
