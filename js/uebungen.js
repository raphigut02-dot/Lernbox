// Übungen für Latein, Deutsch, Englisch, Geographie, Informatik und Musik –
// wie die Mathe-Übungen: jede Aufgabe wird neu erzeugt und automatisch geprüft.
// Aufgabe: { prompt, question (HTML), inputs:[{label, answer, accept?, text?, tol?}], choices?, steps:[HTML] }
// text:true → Wort-Antwort (Groß/klein, Akzente und Längenzeichen egal); choices → Antwort-Knöpfe.

import { TOPICS as MATH_TOPICS } from './mathgen.js';

const ri = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const num = n => String(Math.round(n * 1000) / 1000).replace('.', ',');
const gap = s => `<span class="ugap">${s}</span>`;
// Auswahl-Aufgabe: richtige Antwort + Ablenker (gemischt)
const mc = (answer, others, n = 4) => shuffle([answer, ...shuffle(others.filter(o => o !== answer)).slice(0, n - 1)]);
const choice = (prompt, question, answer, choices, steps) => ({ prompt, question, inputs: [{ label: '', answer, text: true }], choices, steps });
const textTask = (prompt, question, answer, steps, accept = [], label = '') => ({ prompt, question, inputs: [{ label, answer, accept, text: true }], steps });

/* ===================== Latein ===================== */
const LA_NOUNS = [
  ['puella', 'puellae', 'f', 'a', 'Mädchen'], ['amica', 'amicae', 'f', 'a', 'Freundin'], ['villa', 'villae', 'f', 'a', 'Landhaus'], ['via', 'viae', 'f', 'a', 'Weg'],
  ['silva', 'silvae', 'f', 'a', 'Wald'], ['porta', 'portae', 'f', 'a', 'Tor'], ['terra', 'terrae', 'f', 'a', 'Land, Erde'], ['aqua', 'aquae', 'f', 'a', 'Wasser'],
  ['poeta', 'poetae', 'm', 'a', 'Dichter'], ['agricola', 'agricolae', 'm', 'a', 'Bauer'],
  ['servus', 'servi', 'm', 'o', 'Sklave'], ['amicus', 'amici', 'm', 'o', 'Freund'], ['dominus', 'domini', 'm', 'o', 'Herr'], ['equus', 'equi', 'm', 'o', 'Pferd'],
  ['murus', 'muri', 'm', 'o', 'Mauer'], ['puer', 'pueri', 'm', 'o', 'Junge'], ['ager', 'agri', 'm', 'o', 'Acker'], ['magister', 'magistri', 'm', 'o', 'Lehrer'],
  ['templum', 'templi', 'n', 'o', 'Tempel'], ['donum', 'doni', 'n', 'o', 'Geschenk'], ['bellum', 'belli', 'n', 'o', 'Krieg'], ['verbum', 'verbi', 'n', 'o', 'Wort'], ['oppidum', 'oppidi', 'n', 'o', 'Stadt'],
  ['rex', 'regis', 'm', 'k', 'König'], ['mercator', 'mercatoris', 'm', 'k', 'Kaufmann'], ['senator', 'senatoris', 'm', 'k', 'Senator'], ['homo', 'hominis', 'm', 'k', 'Mensch'],
  ['miles', 'militis', 'm', 'k', 'Soldat'], ['pater', 'patris', 'm', 'k', 'Vater'], ['pax', 'pacis', 'f', 'k', 'Friede'], ['vox', 'vocis', 'f', 'k', 'Stimme'],
  ['lex', 'legis', 'f', 'k', 'Gesetz'], ['soror', 'sororis', 'f', 'k', 'Schwester'], ['mater', 'matris', 'f', 'k', 'Mutter'],
  ['corpus', 'corporis', 'n', 'k', 'Körper'], ['nomen', 'nominis', 'n', 'k', 'Name'], ['tempus', 'temporis', 'n', 'k', 'Zeit'], ['flumen', 'fluminis', 'n', 'k', 'Fluss'],
];
const CASES = ['Nominativ Singular', 'Genitiv Singular', 'Dativ Singular', 'Akkusativ Singular', 'Ablativ Singular', 'Nominativ Plural', 'Genitiv Plural', 'Dativ Plural', 'Akkusativ Plural', 'Ablativ Plural'];
const END = {
  a: ['a', 'ae', 'ae', 'am', 'a', 'ae', 'arum', 'is', 'as', 'is'],
  o: ['us', 'i', 'o', 'um', 'o', 'i', 'orum', 'is', 'os', 'is'],
  on: ['um', 'i', 'o', 'um', 'o', 'a', 'orum', 'is', 'a', 'is'],
  k: [null, 'is', 'i', 'em', 'e', 'es', 'um', 'ibus', 'es', 'ibus'],
  kn: [null, 'is', 'i', null, 'e', 'a', 'um', 'ibus', 'a', 'ibus'],
};
const DEKL_NAME = { a: 'a-Deklination', o: 'o-Deklination', on: 'o-Deklination (Neutrum)', k: 'konsonantische Deklination', kn: 'konsonantische Deklination (Neutrum)' };
const declOf = n => (n[3] === 'a' ? 'a' : n[3] === 'o' ? (n[2] === 'n' ? 'on' : 'o') : n[2] === 'n' ? 'kn' : 'k');
const stemOf = n => n[1].slice(0, -(n[3] === 'a' ? 2 : n[3] === 'o' ? 1 : 2));
function laForm(n, i) {
  if (i === 0) return n[0];
  const d = declOf(n);
  if (d === 'kn' && i === 3) return n[0]; // Neutrum: Akkusativ = Nominativ
  return stemOf(n) + END[d][i];
}
const lemma = n => `<b>${n[0]}, ${n[1]}</b> ${n[2]}. <span class="muted">(${n[4]})</span>`;

function laDekl() {
  const n = pick(LA_NOUNS), i = ri(1, 9), f = laForm(n, i), d = declOf(n);
  return textTask('Bilde die gesuchte Form.', `${lemma(n)}<br>→ ${CASES[i]}`, f, [
    `${n[0]} gehört zur <b>${DEKL_NAME[d]}</b>.`,
    `Stamm (Genitiv ohne Endung): <b>${stemOf(n)}-</b>`,
    d === 'kn' && i === 3 ? 'Bei Neutra ist der Akkusativ gleich dem Nominativ.' : `Endung im ${CASES[i]}: <b>-${END[d][i]}</b>`,
    `<b>${f}</b>`,
  ]);
}
function laKasus() {
  const n = pick(LA_NOUNS), i = ri(0, 9), f = laForm(n, i);
  const possible = CASES.filter((_, j) => laForm(n, j) === f);
  const others = CASES.filter(c => !possible.includes(c));
  return choice('Welche Bestimmung passt zu dieser Form?', `<b style="font-size:1.3em">${f}</b><br><span class="muted small">von ${n[0]}, ${n[1]} ${n[2]}. (${n[4]})</span>`,
    CASES[i], mc(CASES[i], others), [`Möglich sind: <b>${possible.join(', ')}</b>`, possible.length > 1 ? 'Diese Form ist mehrdeutig – im Satz entscheidet der Zusammenhang.' : 'Diese Form ist eindeutig.']);
}
const LA_ADJ = [['bonus', 'gut'], ['magnus', 'groß'], ['novus', 'neu'], ['laetus', 'froh'], ['clarus', 'berühmt'], ['parvus', 'klein'], ['longus', 'lang'], ['altus', 'hoch']];
function laKNG() {
  const n = pick(LA_NOUNS), i = ri(0, 9), [adj, de] = pick(LA_ADJ), st = adj.slice(0, -2);
  const end = n[2] === 'm' ? END.o : n[2] === 'f' ? END.a : END.on;
  const f = st + end[i], G = { m: 'maskulin', f: 'feminin', n: 'neutrum' }[n[2]];
  return textTask(`Ergänze die passende Form von „${adj}“ (${de}).`, `<b>${laForm(n, i)}</b> <span class="muted small">(${CASES[i]})</span> + ${adj}`, f, [
    `KNG-Regel: Das Adjektiv richtet sich in <b>K</b>asus, <b>N</b>umerus und <b>G</b>enus nach dem Nomen.`,
    `${n[0]} ist <b>${G}</b> – ${adj} geht dann nach der ${n[2] === 'f' ? 'a' : 'o'}-Deklination.`,
    n[3] === 'k' || (n[3] === 'a' && n[2] === 'm') ? 'Achtung: Die Endungen von Nomen und Adjektiv müssen nicht gleich aussehen!' : '',
    `<b>${laForm(n, i)} ${f}</b>`,
  ].filter(Boolean));
}

/* ===================== Deutsch ===================== */
const DASS = [
  ['Ich hoffe, ___ du morgen kommst.', 'dass'], ['Das Buch, ___ auf dem Tisch liegt, gehört mir.', 'das'], ['___ Wetter ist heute schön.', 'das'],
  ['Sie sagt, ___ sie keine Zeit hat.', 'dass'], ['Ist ___ dein Fahrrad?', 'das'], ['Er weiß, ___ er sich beeilen muss.', 'dass'],
  ['Das Haus, ___ wir gekauft haben, ist alt.', 'das'], ['Es ist wichtig, ___ wir pünktlich sind.', 'dass'], ['Ich glaube ___ nicht.', 'das'],
  ['Das Mädchen, ___ dort singt, ist meine Schwester.', 'das'], ['Wir freuen uns, ___ ihr gekommen seid.', 'dass'], ['Kennst du ___ Lied?', 'das'],
  ['Ich finde es toll, ___ du mir hilfst.', 'dass'], ['___ du so schnell laufen kannst, wusste ich nicht.', 'dass'], ['Das Auto, ___ vor dem Haus parkt, ist neu.', 'das'],
  ['Er hat mir versprochen, ___ er anruft.', 'dass'], ['Ich habe ___ schon gewusst.', 'das'], ['Es ist schade, ___ es regnet.', 'dass'],
  ['Das Problem, ___ du beschreibst, kenne ich.', 'das'], ['Mama meint, ___ wir mehr lesen sollten.', 'dass'], ['Wer hat ___ gesagt?', 'das'],
  ['Wir wissen, ___ die Erde um die Sonne kreist.', 'dass'], ['Das Kind, ___ weint, hat sich verletzt.', 'das'],
];
function deDass() {
  const [s, a] = pick(DASS), cap = s.startsWith('___');
  const disp = x => (cap ? x[0].toUpperCase() + x.slice(1) : x);
  return choice('Setze „das“ oder „dass“ ein.', s.replace('___', gap('?')), disp(a), [disp('das'), disp('dass')],
    [a === 'das' ? 'Ersatzprobe: „dieses“ oder „welches“ passt hinein → <b>das</b> (Artikel, Relativ- oder Demonstrativpronomen).'
      : '„dieses“/„welches“ passt nicht – es ist eine Konjunktion, die einen Nebensatz einleitet → <b>dass</b>.', s.replace('___', `<b>${disp(a)}</b>`)]);
}
const KOMMA = [
  ['Ich bleibe zu Hause, weil ich krank bin.', 'Vor „weil“ beginnt ein Nebensatz.'], ['Obwohl es regnet, gehen wir spazieren.', 'Nach dem Nebensatz („Obwohl …“) folgt der Hauptsatz.'],
  ['Er sagt, dass er morgen kommt.', 'Vor „dass“ beginnt ein Nebensatz.'], ['Wenn du Zeit hast, ruf mich an.', 'Der wenn-Satz ist ein Nebensatz.'],
  ['Ich weiß nicht, ob sie kommt.', 'Vor „ob“ beginnt ein Nebensatz.'], ['Sie lernt fleißig, denn morgen ist die Schularbeit.', 'Vor „denn“ steht immer ein Komma.'],
  ['Als wir ankamen, war das Konzert schon vorbei.', 'Der als-Satz ist ein Nebensatz.'], ['Ich kaufe das Kleid, das mir gefällt.', 'Vor dem Relativsatz („das mir gefällt“) steht ein Komma.'],
  ['Er lief schnell, aber er verpasste den Bus.', 'Vor „aber“ steht immer ein Komma.'], ['Nachdem sie gegessen hatte, machte sie Hausaufgaben.', 'Der nachdem-Satz ist ein Nebensatz.'],
  ['Wir gehen ins Kino, sobald der Regen aufhört.', 'Vor „sobald“ beginnt ein Nebensatz.'], ['Kannst du mir sagen, wie spät es ist?', 'Vor dem Fragewort „wie“ beginnt ein Nebensatz.'],
  ['Sie öffnete das Fenster, um frische Luft hereinzulassen.', 'Infinitivgruppen mit „um … zu“ werden immer abgetrennt.'], ['Da es spät war, fuhren wir nach Hause.', 'Der da-Satz ist ein Nebensatz.'],
  ['Ich kenne den Mann, der dort steht.', 'Vor dem Relativsatz („der dort steht“) steht ein Komma.'], ['Wir spielten Fußball, bis es dunkel wurde.', 'Vor „bis“ beginnt ein Nebensatz.'],
  ['Lisa, komm bitte her!', 'Anreden werden mit Komma abgetrennt.'], ['Ja, das stimmt.', '„Ja“ und „Nein“ am Satzanfang werden abgetrennt.'],
  ['Er hat gelogen, deshalb bin ich wütend.', 'Zwei Hauptsätze ohne „und/oder“ werden durch ein Komma getrennt.'], ['Ich ging nach Hause, ohne mich zu verabschieden.', 'Infinitivgruppen mit „ohne … zu“ werden immer abgetrennt.'],
];
function deKomma() {
  const [s, why] = pick(KOMMA), i = s.indexOf(','), before = s.slice(0, i).split(/\s+/).pop();
  return textTask('In diesem Satz fehlt genau ein Komma. Nach welchem Wort muss es stehen?', s.replace(',', ''), before, [why, s.replace(',', '<b>,</b>')], [], 'Nach:');
}
const FAELLE = [
  ['[Der Lehrer] erklärt die Aufgabe.', 'Nominativ'], ['Ich schenke [meiner Mutter] Blumen.', 'Dativ'], ['Ich schenke meiner Mutter [Blumen].', 'Akkusativ'],
  ['Das ist das Auto [meines Vaters].', 'Genitiv'], ['Wir besuchen [den Zoo].', 'Akkusativ'], ['Er hilft [dem alten Mann].', 'Dativ'], ['[Die Katze] schläft auf dem Sofa.', 'Nominativ'],
  ['Ich gebe [dir] das Buch.', 'Dativ'], ['Der Hund jagt [die Katze].', 'Akkusativ'], ['Trotz [des Regens] spielten wir draußen.', 'Genitiv'], ['Wir fahren mit [dem Bus].', 'Dativ'],
  ['Ich warte auf [meinen Freund].', 'Akkusativ'], ['[Mein Bruder] spielt Gitarre.', 'Nominativ'], ['Das Fahrrad [der Nachbarin] ist rot.', 'Genitiv'], ['Wir danken [unseren Gästen].', 'Dativ'],
  ['Ich sehe [einen Vogel].', 'Akkusativ'], ['Er ist [ein guter Schüler].', 'Nominativ'], ['Wegen [des Staus] kamen wir zu spät.', 'Genitiv'], ['Sie wohnt bei [ihrer Tante].', 'Dativ'],
  ['Er geht durch [den Park].', 'Akkusativ'], ['Gehört das Buch [dir]?', 'Dativ'], ['Am Abend kam [der Postbote].', 'Nominativ'], ['Die Farbe [des Himmels] ist blau.', 'Genitiv'],
];
const FRAGE = { Nominativ: 'Wer oder was?', Genitiv: 'Wessen?', Dativ: 'Wem?', Akkusativ: 'Wen oder was?' };
function deFaelle() {
  const [s, a] = pick(FAELLE);
  return choice('In welchem Fall steht der markierte Satzteil?', s.replace(/\[(.+?)\]/, '<u><b>$1</b></u>'), a, ['Nominativ', 'Genitiv', 'Dativ', 'Akkusativ'],
    [`Frage: <b>${FRAGE[a]}</b> → ${a}`, /(Trotz|Wegen|mit|bei|durch|auf) \[/.test(s) ? 'Tipp: Hier bestimmt die Präposition den Fall.' : ''].filter(Boolean));
}
const STIL = [
  ['Das Leben ist eine Reise.', 'Metapher'], ['Er ist stark wie ein Bär.', 'Vergleich'], ['Die Sonne lacht.', 'Personifikation'], ['Milch macht müde Männer munter.', 'Alliteration'],
  ['Das Wasser rauscht, das Wasser schwoll.', 'Anapher'], ['Ich habe dir schon tausendmal gesagt, du sollst aufräumen.', 'Hyperbel'], ['Wer will schon verlieren?', 'Rhetorische Frage'],
  ['Der Tag ist hell, die Nacht ist dunkel.', 'Antithese'], ['eisiges Feuer', 'Oxymoron'], ['Die Bäume flüstern im Wind.', 'Personifikation'], ['Sie hat ein Herz aus Stein.', 'Metapher'],
  ['Seine Augen leuchteten wie Sterne.', 'Vergleich'], ['Kind und Kegel', 'Alliteration'], ['Ist das nicht wunderbar?', 'Rhetorische Frage'], ['bittersüße Erinnerung', 'Oxymoron'],
  ['Die Stadt schläft.', 'Personifikation'], ['Zeit ist Geld.', 'Metapher'], ['Ich sterbe vor Hunger.', 'Hyperbel'], ['Jung und Alt kamen zum Fest.', 'Antithese'],
  ['Wir wollen kämpfen. Wir wollen siegen.', 'Anapher'], ['Sie war schön wie eine Rose.', 'Vergleich'], ['Der Wind heult ums Haus.', 'Personifikation'],
];
const STIL_INFO = {
  Metapher: 'bildhafter Ausdruck ohne „wie“', Vergleich: 'Bild mit „wie“ oder „als“', Personifikation: 'Dinge oder Natur werden vermenschlicht', Alliteration: 'gleicher Anfangslaut aufeinanderfolgender Wörter',
  Anapher: 'Wiederholung am Satz- oder Versanfang', Hyperbel: 'starke Übertreibung', 'Rhetorische Frage': 'Frage, auf die keine Antwort erwartet wird', Antithese: 'Gegenüberstellung von Gegensätzen',
  Oxymoron: 'zwei Begriffe, die sich widersprechen, in einem Ausdruck',
};
function deStil() {
  const [s, a] = pick(STIL);
  return choice('Welches Stilmittel ist das?', `„${s}“`, a, mc(a, Object.keys(STIL_INFO)), [`<b>${a}</b>: ${STIL_INFO[a]}.`]);
}

/* ===================== Englisch ===================== */
const IRR = [
  ['be', 'was/were', 'been', 'sein'], ['begin', 'began', 'begun', 'beginnen'], ['break', 'broke', 'broken', 'brechen'], ['bring', 'brought', 'brought', 'bringen'],
  ['buy', 'bought', 'bought', 'kaufen'], ['catch', 'caught', 'caught', 'fangen'], ['choose', 'chose', 'chosen', 'wählen'], ['come', 'came', 'come', 'kommen'],
  ['do', 'did', 'done', 'tun'], ['drink', 'drank', 'drunk', 'trinken'], ['drive', 'drove', 'driven', 'fahren'], ['eat', 'ate', 'eaten', 'essen'], ['fall', 'fell', 'fallen', 'fallen'],
  ['feel', 'felt', 'felt', 'fühlen'], ['find', 'found', 'found', 'finden'], ['fly', 'flew', 'flown', 'fliegen'], ['forget', 'forgot', 'forgotten', 'vergessen'],
  ['get', 'got', 'got', 'bekommen'], ['give', 'gave', 'given', 'geben'], ['go', 'went', 'gone', 'gehen'], ['hear', 'heard', 'heard', 'hören'], ['keep', 'kept', 'kept', 'behalten'],
  ['know', 'knew', 'known', 'wissen, kennen'], ['leave', 'left', 'left', 'verlassen'], ['lose', 'lost', 'lost', 'verlieren'], ['make', 'made', 'made', 'machen'], ['meet', 'met', 'met', 'treffen'],
  ['pay', 'paid', 'paid', 'bezahlen'], ['put', 'put', 'put', 'legen, stellen'], ['read', 'read', 'read', 'lesen'], ['ride', 'rode', 'ridden', 'reiten, fahren'], ['run', 'ran', 'run', 'laufen'],
  ['say', 'said', 'said', 'sagen'], ['see', 'saw', 'seen', 'sehen'], ['sell', 'sold', 'sold', 'verkaufen'], ['send', 'sent', 'sent', 'schicken'], ['sing', 'sang', 'sung', 'singen'],
  ['sleep', 'slept', 'slept', 'schlafen'], ['speak', 'spoke', 'spoken', 'sprechen'], ['spend', 'spent', 'spent', 'ausgeben, verbringen'], ['swim', 'swam', 'swum', 'schwimmen'],
  ['take', 'took', 'taken', 'nehmen'], ['teach', 'taught', 'taught', 'unterrichten'], ['tell', 'told', 'told', 'erzählen'], ['think', 'thought', 'thought', 'denken'],
  ['throw', 'threw', 'thrown', 'werfen'], ['understand', 'understood', 'understood', 'verstehen'], ['wear', 'wore', 'worn', 'tragen'], ['win', 'won', 'won', 'gewinnen'], ['write', 'wrote', 'written', 'schreiben'],
];
function enIrregular() {
  const [b, p, pp, de] = pick(IRR);
  return { prompt: 'Ergänze die Formen des unregelmäßigen Verbs.', question: `to <b>${b}</b> <span class="muted">(${de})</span>`,
    inputs: [{ label: 'Past simple:', answer: p, accept: b === 'be' ? ['was', 'were', 'was / were', 'was, were', 'was were', 'were/was'] : [], text: true },
      { label: 'Past participle:', answer: pp, accept: b === 'get' ? ['gotten'] : [], text: true }],
    steps: [`${b} – <b>${p}</b> – <b>${pp}</b>`] };
}
const EN_VERBS = [
  ['play', 'plays', 'playing', 'played', 'played', 'tennis'], ['watch', 'watches', 'watching', 'watched', 'watched', 'a film'], ['read', 'reads', 'reading', 'read', 'read', 'a book'],
  ['write', 'writes', 'writing', 'wrote', 'written', 'an email'], ['eat', 'eats', 'eating', 'ate', 'eaten', 'pizza'], ['visit', 'visits', 'visiting', 'visited', 'visited', 'their grandparents'],
  ['study', 'studies', 'studying', 'studied', 'studied', 'French'], ['make', 'makes', 'making', 'made', 'made', 'a cake'], ['clean', 'cleans', 'cleaning', 'cleaned', 'cleaned', 'the kitchen'],
  ['buy', 'buys', 'buying', 'bought', 'bought', 'new shoes'], ['swim', 'swims', 'swimming', 'swam', 'swum', 'in the lake'], ['cook', 'cooks', 'cooking', 'cooked', 'cooked', 'dinner'],
];
const EN_SUBJ = [['I', 1], ['You', 2], ['He', 3], ['She', 3], ['We', 2], ['They', 2], ['My brother', 3], ['Anna and Tom', 2], ['Our teacher', 3]];
function enTenses() {
  const v = pick(EN_VERBS), [s, p] = pick(EN_SUBJ), t = ri(0, 3);
  const be = p === 1 ? ['am', "'m"] : p === 3 ? ['is', "'s"] : ['are', "'re"];
  const hv = p === 3 ? ['has', "'s"] : ['have', "'ve"];
  let q, a, acc = [], step;
  if (t === 0) {
    const sig = pick(['every day', 'every weekend', 'on Mondays', 'usually', 'often']);
    const pre = ['usually', 'often'].includes(sig);
    q = `${s} ${pre ? sig + ' ' : ''}${gap('(' + v[0] + ')')} ${v[5]}${pre ? '' : ' ' + sig}.`;
    a = p === 3 ? v[1] : v[0];
    step = [`Signalwort <b>${sig}</b> → <b>Present simple</b> (Gewohnheit, regelmäßig).`, p === 3 ? 'he/she/it: das <b>-s</b> nicht vergessen!' : ''];
  } else if (t === 1) {
    const sig = pick(['at the moment', 'right now', 'Look!', 'Listen!']), pre = sig.endsWith('!');
    q = `${pre ? sig + ' ' : ''}${s} ${gap('(' + v[0] + ')')} ${v[5]}${pre ? '' : ' ' + sig}.`;
    a = `${be[0]} ${v[2]}`; acc = [`${be[1]} ${v[2]}`];
    step = [`Signalwort <b>${sig}</b> → <b>Present progressive</b> (passiert gerade).`, `Form: am/is/are + -ing`];
  } else if (t === 2) {
    const sig = pick(['yesterday', 'last weekend', 'two days ago', 'in 2020', 'last summer']);
    q = `${s} ${gap('(' + v[0] + ')')} ${v[5]} ${sig}.`;
    a = v[3];
    step = [`Signalwort <b>${sig}</b> → <b>Past simple</b> (abgeschlossen, Zeitpunkt in der Vergangenheit).`];
  } else {
    const adv = pick(['already', 'just', 'never']);
    q = `${s} ${gap('(' + adv + ' / ' + v[0] + ')')} ${v[5]}.`;
    a = `${hv[0]} ${adv} ${v[4]}`; acc = [`${hv[1]} ${adv} ${v[4]}`];
    step = [`Signalwort <b>${adv}</b> → <b>Present perfect</b> (have/has + 3. Form).`, `Das Signalwort steht zwischen ${hv[0]} und der 3. Form.`];
  }
  return textTask('Setze das Verb in der richtigen Zeitform ein.', q, a, [...step.filter(Boolean), `<b>${a}</b>`], acc, 'Antwort:');
}
const IFS = [
  ['it', ['rain', 'rains', 'rained'], '', 'we', 'stay', 'at home'], ['you', ['study', 'study', 'studied'], 'harder', 'you', 'pass', 'the test'],
  ['she', ['have', 'has', 'had'], 'time', 'she', 'help', 'you'], ['I', ['win', 'win', 'won'], 'the lottery', 'I', 'buy', 'a big house'],
  ['we', ['leave', 'leave', 'left'], 'now', 'we', 'catch', 'the bus'], ['they', ['invite', 'invite', 'invited'], 'us', 'we', 'go', 'to the party'],
  ['he', ['eat', 'eats', 'ate'], 'too much', 'he', 'feel', 'sick'], ['I', ['be', 'am', 'were'], 'you', 'I', 'talk', 'to her', 2],
  ['you', ['ask', 'ask', 'asked'], 'her', 'she', 'tell', 'you the truth'], ['Tom', ['miss', 'misses', 'missed'], 'the bus', 'he', 'be', 'late'],
];
function enIf() {
  const [s, v, r, ms, mv, mr, only] = pick(IFS), type = only || ri(1, 2);
  const a1 = type === 1 ? v[1] : v[2], a2 = type === 1 ? `will ${mv}` : `would ${mv}`;
  return { prompt: `Setze die richtigen Formen ein (if-Satz Typ ${type}).`,
    question: `If ${s} ${gap('(' + v[0] + ')')}${r ? ' ' + r : ''}, ${ms} ${gap('(' + mv + ')')} ${mr}.`,
    inputs: [{ label: 'if-Teil:', answer: a1, accept: v[0] === 'be' && ['I', 'he', 'she', 'it'].includes(s) && type === 2 ? ['was'] : [], text: true },
      { label: 'Hauptsatz:', answer: a2, accept: [type === 1 ? `'ll ${mv}` : `'d ${mv}`], text: true }],
    steps: [type === 1 ? 'Typ 1 (realistisch): if + <b>present simple</b>, Hauptsatz mit <b>will</b> + Grundform.' : 'Typ 2 (unwahrscheinlich): if + <b>past simple</b>, Hauptsatz mit <b>would</b> + Grundform.',
      type === 2 && v[0] === 'be' ? 'Bei „be“ heißt es im if-Satz Typ 2 meist „were“ – auch bei I/he/she.' : '', `If ${s} <b>${a1}</b>${r ? ' ' + r : ''}, ${ms} <b>${a2}</b> ${mr}.`].filter(Boolean) };
}

/* ===================== Geographie: Klimadiagramme ===================== */
const CLIMATES = [
  { id: 'tropen', name: 'Tropen (immerfeucht, Regenwald)', T: [26, 26, 27, 27, 27, 26, 26, 26, 27, 27, 27, 26], P: [250, 230, 280, 270, 220, 180, 170, 190, 210, 260, 280, 270], hint: 'Das ganze Jahr heiß (über 18 °C) und das ganze Jahr sehr nass.' },
  { id: 'savanne', name: 'Tropen (wechselfeucht, Savanne)', T: [24, 26, 28, 30, 29, 27, 26, 26, 26, 26, 25, 24], P: [0, 1, 5, 20, 80, 150, 220, 250, 160, 40, 3, 0], hint: 'Immer warm, aber eine ausgeprägte Regenzeit und eine Trockenzeit.' },
  { id: 'wueste', name: 'Subtropen (trocken, Wüste)', T: [14, 16, 20, 25, 30, 33, 34, 33, 30, 25, 19, 15], P: [5, 4, 3, 1, 0, 0, 0, 0, 0, 1, 3, 5], hint: 'Fast kein Niederschlag – alle Monate sind arid.' },
  { id: 'medi', name: 'Subtropen (winterfeucht, Mittelmeerklima)', T: [10, 11, 13, 16, 20, 24, 27, 27, 24, 19, 15, 11], P: [80, 70, 55, 45, 25, 10, 3, 8, 30, 65, 90, 95], hint: 'Heiße, trockene Sommer und milde, feuchte Winter.' },
  { id: 'gemaessigt', name: 'Gemäßigte Zone (z. B. Mitteleuropa)', T: [-1, 1, 5, 10, 15, 18, 20, 19, 15, 10, 4, 0], P: [40, 40, 45, 55, 70, 80, 85, 75, 55, 45, 50, 45], hint: 'Deutliche Jahreszeiten, Niederschlag das ganze Jahr, Winter um 0 °C.' },
  { id: 'taiga', name: 'Kalt-gemäßigte Zone (Taiga)', T: [-22, -19, -10, 0, 8, 15, 18, 15, 8, -1, -12, -19], P: [20, 15, 18, 25, 40, 60, 70, 65, 45, 35, 30, 25], hint: 'Sehr kalte, lange Winter (unter −10 °C), aber warme Sommer.' },
  { id: 'polar', name: 'Polare Zone (Tundra)', T: [-28, -29, -26, -18, -6, 2, 6, 5, -1, -11, -20, -25], P: [10, 10, 10, 10, 12, 15, 25, 30, 20, 15, 12, 10], hint: 'Auch im Sommer kaum über 5 °C, wenig Niederschlag.' },
];
const MONTHS = ['Jänner', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
function climateData(c) {
  const T = c.T.map(t => Math.round(t + (Math.random() * 3 - 1.5))), P = c.P.map(p => Math.max(0, Math.round(p * (0.85 + Math.random() * 0.3))));
  // Grenzfälle vermeiden, damit „arid oder humid“ eindeutig ablesbar ist
  for (let i = 0; i < 12; i++) if (T[i] > 0 && Math.abs(P[i] - 2 * T[i]) < 10) P[i] = P[i] < 2 * T[i] ? Math.max(0, 2 * T[i] - 12) : 2 * T[i] + 12;
  return { T, P };
}
function climateSVG({ T, P }) {
  const pu = p => (p <= 100 ? p / 2 : 50 + (p - 100) / 20); // Niederschlag in °C-Einheiten (10 °C = 20 mm, über 100 mm gestaucht)
  const lo = Math.min(0, Math.floor(Math.min(...T) / 10) * 10), hi = Math.max(40, Math.ceil(Math.max(...T, ...P.map(pu)) / 10) * 10);
  const X0 = 44, X1 = 286, Y0 = 16, Y1 = 196, cw = (X1 - X0) / 12, y = v => Y1 - (v - lo) / (hi - lo) * (Y1 - Y0);
  let s = `<svg viewBox="0 0 330 222" class="climate" role="img" aria-label="Klimadiagramm">`;
  for (let v = lo; v <= hi; v += 10) {
    s += `<line x1="${X0}" x2="${X1}" y1="${y(v)}" y2="${y(v)}" stroke="currentColor" stroke-opacity="${v === 0 ? 0.5 : 0.15}"/>`;
    if (v <= 50) s += `<text x="${X0 - 5}" y="${y(v) + 4}" text-anchor="end" fill="#e5484d" font-size="10">${v}</text>`;
    const mm = v < 0 ? '' : v <= 50 ? v * 2 : 100 + (v - 50) * 20;
    if (mm !== '') s += `<text x="${X1 + 5}" y="${y(v) + 4}" fill="#2563eb" font-size="10">${mm}</text>`;
  }
  P.forEach((p, i) => { const top = y(Math.max(0, lo) + pu(p)), base = y(Math.max(0, lo)); s += `<rect x="${X0 + i * cw + 3}" y="${Math.min(top, base)}" width="${cw - 6}" height="${Math.abs(base - top)}" fill="#2563eb" fill-opacity="0.75" rx="2"/>`; });
  s += `<polyline fill="none" stroke="#e5484d" stroke-width="2.5" stroke-linejoin="round" points="${T.map((t, i) => `${X0 + (i + 0.5) * cw},${y(t)}`).join(' ')}"/>`;
  T.forEach((t, i) => { s += `<circle cx="${X0 + (i + 0.5) * cw}" cy="${y(t)}" r="2.5" fill="#e5484d"/>`; });
  'JFMAMJJASOND'.split('').forEach((m, i) => { s += `<text x="${X0 + (i + 0.5) * cw}" y="${Y1 + 16}" text-anchor="middle" font-size="10" fill="currentColor">${m}</text>`; });
  s += `<text x="${X0 - 5}" y="10" text-anchor="end" fill="#e5484d" font-size="10">°C</text><text x="${X1 + 5}" y="10" fill="#2563eb" font-size="10">mm</text></svg>`;
  return s;
}
function gwKlima() {
  const c = pick(CLIMATES), d = climateData(c), svg = climateSVG(d), q = ri(0, 3);
  const arid = d.T.filter((t, i) => d.P[i] < 2 * t).length;
  const legend = '<p class="muted small" style="margin:4px 0 0">Rote Linie: Temperatur (°C, links) · blaue Balken: Niederschlag (mm, rechts) · 10 °C ≙ 20 mm</p>';
  const ablesen = 'Arid (trocken) ist ein Monat, wenn der Niederschlagsbalken <b>unter</b> der Temperaturkurve bleibt (N &lt; 2·T).';
  if (q === 0) return choice('Zu welcher Klimazone gehört dieses Klimadiagramm?', svg + legend, c.name, mc(c.name, CLIMATES.map(x => x.name)), [c.hint, `→ <b>${c.name}</b>`]);
  if (q === 1) {
    const amp = Math.max(...d.T) - Math.min(...d.T);
    return { prompt: 'Lies ab: Wie groß ist die Jahresschwankung der Temperatur (wärmster minus kältester Monat)?', question: svg + legend,
      inputs: [{ label: 'Schwankung ≈', answer: amp, tol: 2.5, unit: '°C' }],
      steps: [`Wärmster Monat ≈ ${Math.max(...d.T)} °C, kältester ≈ ${Math.min(...d.T)} °C`, `${Math.max(...d.T)} − (${Math.min(...d.T)}) ≈ <b>${amp} °C</b> (± 2 °C zählt als richtig)`, amp > 20 ? 'Große Schwankung → kontinental bzw. fern vom Äquator.' : 'Kleine Schwankung → typisch für Tropen oder Meeresnähe.'] };
  }
  if (q === 2) return { prompt: 'Wie viele Monate sind arid (trocken)?', question: svg + legend, inputs: [{ label: 'Aride Monate:', answer: arid }],
    steps: [ablesen, `Aride Monate: ${d.T.map((t, i) => (d.P[i] < 2 * t ? MONTHS[i] : null)).filter(Boolean).join(', ') || 'keine'}`, `→ <b>${arid}</b>`] };
  const wi = d.T.indexOf(Math.max(...d.T)), sorted = [...d.T].sort((a, b) => b - a);
  if (sorted[0] - sorted[1] < 1) return gwKlima();
  // Nur Monate als Auswahl, die deutlich kühler sind – sonst ist es im Diagramm nicht sicher ablesbar
  const others = MONTHS.filter((_, j) => sorted[0] - d.T[j] >= 3);
  if (others.length < 3) return gwKlima();
  return choice('Welcher Monat ist am wärmsten?', svg + legend, MONTHS[wi], mc(MONTHS[wi], others), [`Höchster Punkt der roten Linie: <b>${MONTHS[wi]}</b> (≈ ${d.T[wi]} °C)`]);
}

/* ===================== Informatik ===================== */
function infEinheiten() {
  const k = ri(0, 3);
  if (k === 0) { const n = ri(2, 64); return { prompt: 'Rechne um.', question: `${n} Byte = ? Bit`, inputs: [{ label: 'Bit:', answer: n * 8 }], steps: ['1 Byte = 8 Bit', `${n} · 8 = <b>${n * 8}</b>`] }; }
  if (k === 1) {
    const [from, to] = pick([['GB', 'MB'], ['MB', 'kB'], ['TB', 'GB'], ['kB', 'Byte']]), v = pick([1.5, 2, 2.5, 4, 8, 16, 0.5, 32, 64, 0.25]);
    return { prompt: 'Rechne um (1 kB = 1000 Byte, 1 MB = 1000 kB, 1 GB = 1000 MB, 1 TB = 1000 GB).', question: `${num(v)} ${from} = ? ${to}`, inputs: [{ label: to + ':', answer: v * 1000 }], steps: [`1 ${from} = 1000 ${to}`, `${num(v)} · 1000 = <b>${num(v * 1000)}</b>`] };
  }
  if (k === 2) {
    let mb, sp;
    do { mb = ri(1, 20) * 100; sp = pick([10, 20, 25, 40, 50, 100]); } while ((mb * 8) % sp);
    return { prompt: 'Wie viele Sekunden dauert der Download?', question: `Datei: ${mb} MB · Internet: ${sp} Mbit/s`, inputs: [{ label: 'Zeit:', answer: mb * 8 / sp, unit: 's' }],
      steps: ['Achtung: Mbit, nicht MByte! 1 Byte = 8 Bit', `${mb} MB = ${mb * 8} Mbit`, `${mb * 8} : ${sp} = <b>${mb * 8 / sp} s</b>`] };
  }
  const gb = pick([8, 16, 32, 64, 128]), mbf = pick([2, 4, 5, 8]);
  return { prompt: 'Wie viele Fotos passen auf den USB-Stick? (1 GB = 1000 MB)', question: `USB-Stick: ${gb} GB · ein Foto: ${mbf} MB`, inputs: [{ label: 'Fotos:', answer: gb * 1000 / mbf }],
    steps: [`${gb} GB = ${gb * 1000} MB`, `${gb * 1000} : ${mbf} = <b>${gb * 1000 / mbf}</b>`] };
}
const LOGIK = [
  ['A AND B', (a, b) => a & b], ['A OR B', (a, b) => a | b], ['NOT A', a => 1 - a], ['A XOR B', (a, b) => a ^ b],
  ['(A AND B) OR C', (a, b, c) => (a & b) | c], ['A AND (NOT B)', (a, b) => a & (1 - b)], ['NOT (A OR B)', (a, b) => 1 - (a | b)],
  ['(A OR B) AND (NOT C)', (a, b, c) => (a | b) & (1 - c)], ['A XOR (B AND C)', (a, b, c) => a ^ (b & c)], ['NOT (A AND B)', (a, b) => 1 - (a & b)],
];
function infLogik() {
  const [ex, f] = pick(LOGIK), a = ri(0, 1), b = ri(0, 1), c = ri(0, 1), r = f(a, b, c);
  const vars = ['A', 'B', 'C'].filter(v => ex.includes(v)).map(v => `${v} = ${{ A: a, B: b, C: c }[v]}`).join(', ');
  return choice('Was ist das Ergebnis? (1 = wahr, 0 = falsch)', `<code style="font-size:1.15em">${ex}</code><br><span class="muted">mit ${vars}</span>`, String(r), ['0', '1'],
    ['AND: nur 1, wenn beide 1 sind · OR: 1, wenn mindestens einer 1 ist · NOT: dreht um · XOR: 1, wenn genau einer 1 ist', 'Klammern zuerst ausrechnen.', `Ergebnis: <b>${r}</b>`]);
}
function infAlgo() {
  const k = ri(0, 5);
  let code, ans, steps;
  if (k === 0) { const a = ri(1, 9), n = ri(3, 6), b = ri(2, 7); code = `x = ${a}\nwiederhole ${n}-mal:\n    x = x + ${b}`; ans = a + n * b; steps = [`x wird ${n}-mal um ${b} größer`, `${a} + ${n} · ${b} = <b>${ans}</b>`]; }
  else if (k === 1) { const a = ri(1, 5), n = ri(2, 5); code = `x = ${a}\nwiederhole ${n}-mal:\n    x = x * 2`; ans = a * 2 ** n; steps = [`x wird ${n}-mal verdoppelt`, `${a} · 2^${n} = <b>${ans}</b>`]; }
  else if (k === 2) { const n = ri(4, 10); code = `summe = 0\nfür i von 1 bis ${n}:\n    summe = summe + i`; ans = n * (n + 1) / 2; steps = [`1 + 2 + … + ${n}`, `= <b>${ans}</b>`]; }
  else if (k === 3) { const a = ri(1, 20), b = ri(5, 15); code = `x = ${a}\nwenn x > ${b}:\n    x = x - ${b}\nsonst:\n    x = x + ${b}`; ans = a > b ? a - b : a + b; steps = [`Ist ${a} > ${b}? ${a > b ? 'Ja' : 'Nein'}`, `→ x = ${a} ${a > b ? '−' : '+'} ${b} = <b>${ans}</b>`]; }
  else if (k === 4) { const a = ri(0, 5), s = ri(3, 7), g = ri(15, 40); let x = a, n = 0; while (x < g) { x += s; n++; } code = `x = ${a}\nsolange x < ${g}:\n    x = x + ${s}`; ans = x; steps = [`Die Schleife läuft ${n}-mal, bis x nicht mehr kleiner als ${g} ist.`, `${a} + ${n} · ${s} = <b>${ans}</b>`]; }
  else { const n = ri(6, 15); code = `zaehler = 0\nfür i von 1 bis ${n}:\n    wenn i gerade ist:\n        zaehler = zaehler + 1`; ans = Math.floor(n / 2); steps = [`Gerade Zahlen von 1 bis ${n}: ${Array.from({ length: ans }, (_, i) => 2 * (i + 1)).join(', ')}`, `→ <b>${ans}</b>`]; }
  const v = /^(\w+)/.exec(code)[1];
  return { prompt: `Welchen Wert hat <b>${v}</b> am Ende?`, question: `<pre class="code">${esc(code)}</pre>`, inputs: [{ label: v + ' =', answer: ans }], steps };
}

/* ===================== Musik ===================== */
const NOTE_NAMES = ['c', 'd', 'e', 'f', 'g', 'a', 'h'];
// Notensystem im Violinschlüssel; idx 0 = c' (Hilfslinie unten) … 12 = a'' (Hilfslinie oben)
function staffSVG(notes) {
  const yOf = i => 90 - i * 5;
  let s = '<svg viewBox="0 0 220 120" class="staff" role="img" aria-label="Noten">';
  for (let l = 0; l < 5; l++) s += `<line x1="10" x2="210" y1="${40 + l * 10}" y2="${40 + l * 10}" stroke="currentColor" stroke-width="1.2"/>`;
  s += '<text x="14" y="86" font-size="58" fill="currentColor" font-family="serif">𝄞</text>';
  notes.forEach((i, k) => {
    const x = notes.length === 1 ? 130 : 105 + k * 55, y = yOf(i);
    if (i <= 0) s += `<line x1="${x - 13}" x2="${x + 13}" y1="90" y2="90" stroke="currentColor" stroke-width="1.2"/>`;
    if (i >= 12) s += `<line x1="${x - 13}" x2="${x + 13}" y1="30" y2="30" stroke="currentColor" stroke-width="1.2"/>`;
    s += `<ellipse cx="${x}" cy="${y}" rx="7" ry="5" transform="rotate(-20 ${x} ${y})" fill="currentColor"/>`;
    s += i < 6 ? `<line x1="${x + 6.3}" x2="${x + 6.3}" y1="${y - 1}" y2="${y - 34}" stroke="currentColor" stroke-width="1.4"/>`
      : `<line x1="${x - 6.3}" x2="${x - 6.3}" y1="${y + 1}" y2="${y + 34}" stroke="currentColor" stroke-width="1.4"/>`;
  });
  return s + '</svg>';
}
const noteName = i => NOTE_NAMES[i % 7] + (i >= 7 ? "''" : "'");
function muNoten() {
  const i = ri(0, 12);
  return choice('Wie heißt diese Note? (Violinschlüssel)', staffSVG([i]), NOTE_NAMES[i % 7], NOTE_NAMES,
    ['Merkhilfe Linien von unten: e – g – h – d – f', 'Zwischenräume von unten: f – a – c – e', 'Unter der 1. Linie mit Hilfslinie: c\'', `→ <b>${noteName(i)}</b> („${NOTE_NAMES[i % 7]}“)`]);
}
const INTERVALS = ['Prime', 'Sekunde', 'Terz', 'Quarte', 'Quinte', 'Sexte', 'Septime', 'Oktave'];
function muIntervalle() {
  const a = ri(0, 10), d = ri(0, Math.min(7, 12 - a)), b = a + d;
  return choice('Welches Intervall ist das?', staffSVG([a, b]), INTERVALS[d], mc(INTERVALS[d], INTERVALS),
    [`Zähle die Stammtöne von unten nach oben – beide mitgezählt: ${Array.from({ length: d + 1 }, (_, k) => NOTE_NAMES[(a + k) % 7]).join(' – ')}`, `${d + 1} Töne → <b>${INTERVALS[d]}</b>`]);
}
const VALUES = [['Ganze', 8], ['Halbe', 4], ['Viertel', 2], ['Achtel', 1], ['Sechzehntel', 0.5], ['punktierte Halbe', 6], ['punktierte Viertel', 3]];
function muWerte() {
  if (Math.random() < 0.3) {
    const [z, n] = pick([[2, 4], [3, 4], [4, 4], [6, 8], [3, 8]]), [vn, vv] = pick(VALUES.filter(v => v[1] <= 2));
    const takt = z * (n === 4 ? 2 : 1), ans = takt / vv;
    if (!Number.isInteger(ans)) return muWerte();
    return { prompt: 'Wie viele Noten passen in einen Takt?', question: `Wie viele <b>${vn}</b> passen in einen <b>${z}/${n}-Takt</b>?`, inputs: [{ label: 'Anzahl:', answer: ans }],
      steps: [`Ein ${z}/${n}-Takt hat ${z} ${n === 4 ? 'Viertel' : 'Achtel'} = ${takt} Achtel`, `1 ${vn} = ${num(vv)} Achtel`, `${takt} : ${num(vv)} = <b>${ans}</b>`] };
  }
  let big, small;
  do { big = pick(VALUES); small = pick(VALUES); } while (big[1] <= small[1] || !Number.isInteger(big[1] / small[1]));
  return { prompt: 'Rechne mit Notenwerten.', question: `Wie viele <b>${small[0]}</b> dauern so lang wie eine <b>${big[0]}</b>?`, inputs: [{ label: 'Anzahl:', answer: big[1] / small[1] }],
    steps: ['In Achteln gerechnet: Ganze 8 · Halbe 4 · Viertel 2 · Achtel 1 · Sechzehntel ½ – ein Punkt verlängert um die Hälfte', `${big[0]} = ${num(big[1])} Achtel, ${small[0]} = ${num(small[1])} Achtel`, `${num(big[1])} : ${num(small[1])} = <b>${big[1] / small[1]}</b>`] };
}

/* ===================== Liste aller Übungen ===================== */
const ex = (title, rule, example) => ({ title, rule, example });
export const UEBUNGEN = [
  { subject: 'latein', id: 'la-dekl', name: 'Nomen deklinieren', icon: '🏛️', gen: laDekl, syn: 'deklination deklinieren nomen substantiv a-deklination o-deklination konsonantische deklination formen bilden',
    explain: ex('Deklinationen', '<p>Den Stamm findest du, wenn du beim <b>Genitiv Singular</b> die Endung weglässt (puell-ae, serv-i, reg-is). Dann die Endung der Deklination anhängen.</p><table class="mini"><tr><th></th><th>a</th><th>o</th><th>o (n)</th><th>kons.</th></tr><tr><td>Nom</td><td>-a</td><td>-us</td><td>-um</td><td>—</td></tr><tr><td>Gen</td><td>-ae</td><td>-i</td><td>-i</td><td>-is</td></tr><tr><td>Dat</td><td>-ae</td><td>-o</td><td>-o</td><td>-i</td></tr><tr><td>Akk</td><td>-am</td><td>-um</td><td>-um</td><td>-em</td></tr><tr><td>Abl</td><td>-a</td><td>-o</td><td>-o</td><td>-e</td></tr><tr><td>Nom Pl</td><td>-ae</td><td>-i</td><td>-a</td><td>-es</td></tr><tr><td>Gen Pl</td><td>-arum</td><td>-orum</td><td>-orum</td><td>-um</td></tr><tr><td>Dat Pl</td><td>-is</td><td>-is</td><td>-is</td><td>-ibus</td></tr><tr><td>Akk Pl</td><td>-as</td><td>-os</td><td>-a</td><td>-es</td></tr><tr><td>Abl Pl</td><td>-is</td><td>-is</td><td>-is</td><td>-ibus</td></tr></table>', '<p>rex, reg-is → Dativ Plural: reg + ibus = <b>regibus</b></p>') },
  { subject: 'latein', id: 'la-kasus', name: 'Formen bestimmen', icon: '🔍', gen: laKasus, syn: 'kasus bestimmen formen bestimmen fall numerus',
    explain: ex('Formen bestimmen', '<p>Schau auf die Endung und überlege, welche Fälle sie haben kann. Viele Endungen sind mehrdeutig – z. B. <b>-ae</b> (Gen. Sg., Dat. Sg., Nom. Pl.) oder <b>-is</b> (Dat./Abl. Pl.).</p>', '<p>servis → Dativ Plural oder Ablativ Plural</p>') },
  { subject: 'latein', id: 'la-kng', name: 'Adjektive (KNG)', icon: '🤝', gen: laKNG, syn: 'kng kongruenz adjektiv adjektive bonus übereinstimmung',
    explain: ex('KNG-Kongruenz', '<p>Ein Adjektiv richtet sich in <b>Kasus, Numerus und Genus</b> nach seinem Nomen. Adjektive wie bonus, -a, -um gehen im Maskulinum und Neutrum nach der o-Deklination, im Femininum nach der a-Deklination.</p>', '<p>regi (Dat. Sg. m.) → regi <b>bono</b> · poetae (Dat. Sg. m.) → poetae <b>bono</b></p>') },
  { subject: 'deutsch', id: 'de-dass', name: 'das oder dass', icon: '✍️', gen: deDass, syn: 'das dass rechtschreibung konjunktion',
    explain: ex('das oder dass?', '<p><b>Ersatzprobe:</b> Passt „dieses“, „jenes“ oder „welches“ an die Stelle, schreibt man <b>das</b>. Passt nichts davon, ist es die Konjunktion <b>dass</b>.</p>', '<p>Das Buch, das (welches ✓) ich lese … · Ich hoffe, dass (welches ✗) du kommst.</p>') },
  { subject: 'deutsch', id: 'de-komma', name: 'Kommas setzen', icon: '❝', gen: deKomma, syn: 'komma beistrich zeichensetzung nebensatz',
    explain: ex('Kommaregeln', '<ul><li>Zwischen Haupt- und Nebensatz (weil, dass, obwohl, wenn, als, ob …)</li><li>Vor Relativsätzen (der, die, das, welcher)</li><li>Vor „aber“, „sondern“, „denn“</li><li>Bei Infinitivgruppen mit um/ohne/statt … zu</li><li>Bei Anreden und Ausrufen (Lisa, …; Ja, …)</li></ul>', '<p>Ich bleibe zu Hause<b>,</b> weil ich krank bin.</p>') },
  { subject: 'deutsch', id: 'de-faelle', name: 'Fälle bestimmen', icon: '🔎', gen: deFaelle, syn: 'fälle fall nominativ genitiv dativ akkusativ kasus grammatik',
    explain: ex('Die vier Fälle', '<p>Nominativ: <b>Wer oder was?</b> · Genitiv: <b>Wessen?</b> · Dativ: <b>Wem?</b> · Akkusativ: <b>Wen oder was?</b></p><p>Nach Präpositionen bestimmt die Präposition den Fall: mit, bei, von, zu, aus → Dativ; durch, für, ohne, gegen → Akkusativ; wegen, trotz → Genitiv.</p>', '<p>Ich schenke <u>meiner Mutter</u> Blumen. → Wem? → Dativ</p>') },
  { subject: 'deutsch', id: 'de-stil', name: 'Stilmittel erkennen', icon: '🎭', gen: deStil, syn: 'stilmittel rhetorische mittel metapher vergleich personifikation lyrik gedicht',
    explain: ex('Stilmittel', `<ul>${Object.entries(STIL_INFO).map(([k, v]) => `<li><b>${k}</b>: ${v}</li>`).join('')}</ul>`, '<p>„Die Sonne lacht.“ → Personifikation</p>') },
  { subject: 'englisch', id: 'en-irregular', name: 'Irregular verbs', icon: '🔤', gen: enIrregular, syn: 'irregular verbs unregelmäßige verben past participle',
    explain: ex('Irregular verbs', '<p>Unregelmäßige Verben haben eigene Formen für das <b>past simple</b> (2. Form) und das <b>past participle</b> (3. Form). Die musst du auswendig lernen.</p>', '<p>go – went – gone · write – wrote – written</p>') },
  { subject: 'englisch', id: 'en-tenses', name: 'Tenses', icon: '⏰', gen: enTenses, syn: 'tenses zeiten present simple progressive past simple present perfect signalwörter',
    explain: ex('Signalwörter', '<ul><li><b>Present simple</b>: every day, usually, often, on Mondays (he/she/it: -s!)</li><li><b>Present progressive</b>: now, at the moment, Look! → am/is/are + -ing</li><li><b>Past simple</b>: yesterday, last …, … ago, in 2020</li><li><b>Present perfect</b>: already, just, never, ever, yet → have/has + 3. Form</li></ul>', '<p>She <b>has already made</b> a cake.</p>') },
  { subject: 'englisch', id: 'en-if', name: 'If-clauses', icon: '🔀', gen: enIf, syn: 'if clauses conditional conditionals bedingungssätze',
    explain: ex('If-clauses', '<p><b>Typ 1</b> (realistisch): If + present simple, … will + Grundform.<br><b>Typ 2</b> (unwahrscheinlich): If + past simple, … would + Grundform.</p>', '<p>If it rains, we will stay at home. · If I won the lottery, I would buy a house.</p>') },
  { subject: 'gwb', id: 'gw-klima', name: 'Klimadiagramme lesen', icon: '🌡️', gen: gwKlima, syn: 'klima klimadiagramm klimadiagramme klimazonen vegetationszonen niederschlag temperatur arid humid',
    explain: ex('Klimadiagramme', '<p>Rote Linie = Temperatur (linke Achse), blaue Balken = Niederschlag (rechte Achse). 10 °C entsprechen 20 mm.</p><p><b>Humid</b> (feucht): Balken über der Kurve. <b>Arid</b> (trocken): Balken unter der Kurve.</p><p>Klimazone erkennen: Wie warm ist der kälteste Monat? Gibt es Regen- und Trockenzeiten?</p>', '<p>Alle Monate über 18 °C und viel Regen → Tropen (Regenwald)</p>') },
  { subject: 'informatik', id: 'inf-zahlen', name: 'Zahlensysteme', icon: '💻', gen: () => MATH_TOPICS.find(t => t.id === 'binaer').gen(), syn: 'zahlensystem zahlensysteme binär dual hexadezimal stellenwert' },
  { subject: 'informatik', id: 'inf-einheiten', name: 'Bit, Byte & Datenmengen', icon: '💾', gen: infEinheiten, syn: 'bit byte speicher einheiten kilobyte megabyte gigabyte datenmenge download',
    explain: ex('Datenmengen', '<p>1 Byte = 8 Bit · 1 kB = 1000 Byte · 1 MB = 1000 kB · 1 GB = 1000 MB · 1 TB = 1000 GB</p><p>Internet-Geschwindigkeit wird in <b>Mbit/s</b> angegeben, Dateien in <b>MB</b> – also mal 8 rechnen!</p>', '<p>800 MB bei 100 Mbit/s: 800 · 8 = 6400 Mbit → 6400 : 100 = 64 s</p>') },
  { subject: 'informatik', id: 'inf-logik', name: 'Logik (AND, OR, NOT)', icon: '🔌', gen: infLogik, syn: 'logik und oder nicht xor gatter wahrheitstabelle boolesch and or not',
    explain: ex('Logische Verknüpfungen', '<p><b>AND</b>: 1 nur wenn beide 1 · <b>OR</b>: 1 wenn mindestens einer 1 · <b>NOT</b>: kehrt um · <b>XOR</b>: 1 wenn genau einer 1</p>', '<p>(1 AND 0) OR 1 = 0 OR 1 = 1</p>') },
  { subject: 'informatik', id: 'inf-algo', name: 'Programme nachvollziehen', icon: '🧩', gen: infAlgo, syn: 'algorithmus algorithmen programm programmieren schleife variable verzweigung',
    explain: ex('Programme nachvollziehen', '<p>Geh Zeile für Zeile durch und schreib dir den Wert jeder Variable auf. Eine Schleife wiederholt die eingerückten Zeilen; „wenn“ führt nur einen Zweig aus.</p>', '<p>x = 2, wiederhole 3-mal: x = x · 2 → 4, 8, 16</p>') },
  { subject: 'musik', id: 'mu-noten', name: 'Noten lesen', icon: '🎼', gen: muNoten, syn: 'noten notennamen violinschlüssel notenlesen notensystem',
    explain: ex('Noten im Violinschlüssel', '<p>Linien von unten: <b>e – g – h – d – f</b><br>Zwischenräume von unten: <b>f – a – c – e</b><br>Mit Hilfslinie unten: c\' · über der obersten Linie: g\'\', mit Hilfslinie: a\'\'</p><p>Achtung: Im Deutschen heißt der Ton „h“ (englisch: B).</p>', '') },
  { subject: 'musik', id: 'mu-intervalle', name: 'Intervalle', icon: '🎹', gen: muIntervalle, syn: 'intervall intervalle prime sekunde terz quarte quinte sexte septime oktave',
    explain: ex('Intervalle', '<p>Ein Intervall ist der Abstand zwischen zwei Tönen. Zähle die Stammtöne – den ersten und den letzten mitgezählt:</p><p>1 Prime · 2 Sekunde · 3 Terz · 4 Quarte · 5 Quinte · 6 Sexte · 7 Septime · 8 Oktave</p>', '<p>c – d – e: 3 Töne → Terz</p>') },
  { subject: 'musik', id: 'mu-werte', name: 'Notenwerte & Takt', icon: '🥁', gen: muWerte, syn: 'notenwerte rhythmus takt viertel achtel halbe ganze',
    explain: ex('Notenwerte', '<p>1 Ganze = 2 Halbe = 4 Viertel = 8 Achtel = 16 Sechzehntel. Ein <b>Punkt</b> verlängert die Note um die Hälfte (punktierte Viertel = 3 Achtel).</p><p>Ein 3/4-Takt hat 3 Viertel, ein 6/8-Takt 6 Achtel.</p>', '<p>Eine Halbe = 4 Achtel</p>') },
];
