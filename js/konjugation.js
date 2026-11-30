// Konjugations-Trainer: Französisch (A2) und Latein (1. Lernjahr) – Formen werden nach Regeln bzw. Tabellen erzeugt.

const pick = a => a[Math.floor(Math.random() * a.length)];

/* ================= Französisch ================= */
const FR_PERS = ['je', 'tu', 'il/elle', 'nous', 'vous', 'ils/elles'];
const FR_ER = { parler: 'sprechen', aimer: 'lieben, mögen', jouer: 'spielen', regarder: 'anschauen', écouter: 'hören', travailler: 'arbeiten',
  habiter: 'wohnen', chanter: 'singen', danser: 'tanzen', trouver: 'finden', donner: 'geben', demander: 'fragen',
  arriver: 'ankommen', rester: 'bleiben', entrer: 'eintreten', tomber: 'fallen' };
const FR_IR = { finir: 'beenden', choisir: 'wählen', réussir: 'schaffen', grandir: 'wachsen' };
const FR_RE = { vendre: 'verkaufen', attendre: 'warten', répondre: 'antworten', entendre: 'hören', perdre: 'verlieren' };
const FR_IRR = {
  être: { de: 'sein', pres: ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'], pp: 'été', impf: 'ét', fut: 'ser' },
  avoir: { de: 'haben', pres: ['ai', 'as', 'a', 'avons', 'avez', 'ont'], pp: 'eu', fut: 'aur' },
  aller: { de: 'gehen, fahren', pres: ['vais', 'vas', 'va', 'allons', 'allez', 'vont'], pp: 'allé', fut: 'ir' },
  faire: { de: 'machen', pres: ['fais', 'fais', 'fait', 'faisons', 'faites', 'font'], pp: 'fait', fut: 'fer' },
  prendre: { de: 'nehmen', pres: ['prends', 'prends', 'prend', 'prenons', 'prenez', 'prennent'], pp: 'pris' },
  venir: { de: 'kommen', pres: ['viens', 'viens', 'vient', 'venons', 'venez', 'viennent'], pp: 'venu', fut: 'viendr' },
  pouvoir: { de: 'können', pres: ['peux', 'peux', 'peut', 'pouvons', 'pouvez', 'peuvent'], pp: 'pu', fut: 'pourr' },
  vouloir: { de: 'wollen', pres: ['veux', 'veux', 'veut', 'voulons', 'voulez', 'veulent'], pp: 'voulu', fut: 'voudr' },
  devoir: { de: 'müssen', pres: ['dois', 'dois', 'doit', 'devons', 'devez', 'doivent'], pp: 'dû', fut: 'devr' },
  dire: { de: 'sagen', pres: ['dis', 'dis', 'dit', 'disons', 'dites', 'disent'], pp: 'dit' },
  voir: { de: 'sehen', pres: ['vois', 'vois', 'voit', 'voyons', 'voyez', 'voient'], pp: 'vu', fut: 'verr' },
  savoir: { de: 'wissen', pres: ['sais', 'sais', 'sait', 'savons', 'savez', 'savent'], pp: 'su', fut: 'saur' },
  partir: { de: 'weggehen, abfahren', pres: ['pars', 'pars', 'part', 'partons', 'partez', 'partent'], pp: 'parti' },
  sortir: { de: 'hinausgehen', pres: ['sors', 'sors', 'sort', 'sortons', 'sortez', 'sortent'], pp: 'sorti' },
};
const FR_ETRE = new Set(['aller', 'venir', 'partir', 'sortir', 'arriver', 'rester', 'entrer', 'tomber']);

const frType = v => (FR_IRR[v] ? 'irr' : FR_ER[v] ? 'er' : FR_IR[v] ? 'ir' : 're');
const frMeaning = v => FR_IRR[v]?.de || FR_ER[v] || FR_IR[v] || FR_RE[v];

function frPresent(v) {
  if (FR_IRR[v]) return FR_IRR[v].pres;
  const t = frType(v), st = v.slice(0, -2);
  if (t === 'er') return ['e', 'es', 'e', 'ons', 'ez', 'ent'].map(e => st + e);
  if (t === 'ir') return ['is', 'is', 'it', 'issons', 'issez', 'issent'].map(e => st + e);
  return ['s', 's', '', 'ons', 'ez', 'ent'].map(e => st + e);
}
function frPP(v) {
  if (FR_IRR[v]) return FR_IRR[v].pp;
  const t = frType(v), st = v.slice(0, -2);
  return st + (t === 'er' ? 'é' : t === 'ir' ? 'i' : 'u');
}
const frImpfStem = v => FR_IRR[v]?.impf || frPresent(v)[3].slice(0, -3);
const frFutStem = v => FR_IRR[v]?.fut || (v.endsWith('re') ? v.slice(0, -1) : v);

// Liste von Formen (ohne Pronomen); bei Passé composé mit être mehrere richtige Varianten (Angleichung)
function frForms(v, tense) {
  if (tense === 'present') return frPresent(v).map(f => [f]);
  if (tense === 'imparfait') return ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map(e => [frImpfStem(v) + e]);
  if (tense === 'futur') return ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map(e => [frFutStem(v) + e]);
  // passé composé
  const pp = frPP(v);
  if (FR_ETRE.has(v)) {
    const aux = ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'];
    return aux.map((a, i) => (i < 3 ? [`${a} ${pp}`, `${a} ${pp}e`] : [`${a} ${pp}s`, `${a} ${pp}es`]));
  }
  return ['ai', 'as', 'a', 'avons', 'avez', 'ont'].map(a => [`${a} ${pp}`]);
}
const elide = f => /^[aeéèêiouyh]/i.test(f);
function frWithPronoun(i, form) {
  if (i === 0) return [elide(form) ? `j'${form}` : `je ${form}`];
  if (i === 2) return [`il ${form}`, `elle ${form}`];
  if (i === 5) return [`ils ${form}`, `elles ${form}`];
  return [`${FR_PERS[i]} ${form}`];
}

export const FR_TENSES = { present: 'Présent', passe: 'Passé composé', imparfait: 'Imparfait', futur: 'Futur simple' };
export const FR_VERBS = [...Object.keys(FR_IRR), ...Object.keys(FR_ER), ...Object.keys(FR_IR), ...Object.keys(FR_RE)];

// Passé composé mit être: alle angeglichenen Varianten akzeptieren
const etreVariants = (f, i) => (i < 3 ? [f, f + 'e'] : [f, f.replace(/s$/, '') + 'es']);

// custom: eigene Verben { inf, de, etre, forms: { present: [6], passe: [6], imparfait: [6], futur: [6] } }
export function frTask(tenses, custom = [], only = false) {
  const tense = pick(tenses), i = Math.floor(Math.random() * 6);
  const mine = custom.filter(v => v.forms?.[tense]?.every(x => x && x.trim()));
  const pool = only && mine.length ? mine : [...FR_VERBS, ...mine, ...mine];
  const v = pick(pool);
  let forms, verb, meaning, etre;
  if (typeof v === 'string') { forms = frForms(v, tense); verb = v; meaning = frMeaning(v); etre = FR_ETRE.has(v); }
  else {
    verb = v.inf; meaning = v.de || ''; etre = !!v.etre;
    forms = v.forms[tense].map((f, k) => (tense === 'passe' && etre ? etreVariants(f.trim(), k) : [f.trim()]));
  }
  const answers = [...forms[i], ...forms[i].flatMap(f => frWithPronoun(i, f))];
  const table = forms.map((fs, k) => ({ p: '', f: frWithPronoun(k, fs[0])[0] + (fs.length > 1 ? ` (${fs[1].split(' ').pop()})` : '') }));
  return {
    lang: 'fr', verb, meaning, tense: FR_TENSES[tense], person: FR_PERS[i], row: i, own: typeof v !== 'string',
    question: `${verb} · ${FR_TENSES[tense]} · ${FR_PERS[i]}`,
    answers, show: frWithPronoun(i, forms[i][0])[0], table,
    hint: tense === 'passe' && etre ? 'Dieses Verb bildet das Passé composé mit être – das Partizip wird angeglichen.' : '',
  };
}

// Formen für ein neues französisches Verb vorschlagen (regelmäßige -er/-ir/-re-Verben)
export function frGenerate(inf, { etre = false, pp = '' } = {}) {
  inf = inf.trim().toLowerCase();
  const empty = () => Array(6).fill('');
  if (FR_IRR[inf]) return { known: true, type: 'irr', forms: { present: frForms(inf, 'present').map(x => x[0]), passe: frForms(inf, 'passe').map(x => x[0]), imparfait: frForms(inf, 'imparfait').map(x => x[0]), futur: frForms(inf, 'futur').map(x => x[0]) } };
  const t = inf.endsWith('er') ? 'er' : inf.endsWith('ir') ? 'ir' : inf.endsWith('re') ? 're' : null;
  if (!t || inf.length < 3) return { known: false, type: null, forms: { present: empty(), passe: empty(), imparfait: empty(), futur: empty() } };
  const st = inf.slice(0, -2);
  let present;
  if (t === 'er') {
    // manger → nous mangeons, commencer → nous commençons
    const nousSt = st.endsWith('g') ? st + 'e' : st.endsWith('c') ? st.slice(0, -1) + 'ç' : st;
    present = [st + 'e', st + 'es', st + 'e', nousSt + 'ons', st + 'ez', st + 'ent'];
  } else if (t === 'ir') present = ['is', 'is', 'it', 'issons', 'issez', 'issent'].map(e => st + e);
  else present = ['s', 's', '', 'ons', 'ez', 'ent'].map(e => st + e);
  const nousStem = present[3].slice(0, -3);
  const imparfait = ['ais', 'ais', 'ait', 'ions', 'iez', 'aient'].map((e, k) => ((k === 3 || k === 4) && t === 'er' ? st : nousStem) + e);
  const futur = ['ai', 'as', 'a', 'ons', 'ez', 'ont'].map(e => (t === 're' ? inf.slice(0, -1) : inf) + e);
  const part = pp.trim() || (t === 'er' ? st + 'é' : t === 'ir' ? st + 'i' : st + 'u');
  const passe = etre ? ['suis', 'es', 'est', 'sommes', 'êtes', 'sont'].map((x, k) => `${x} ${part}${k < 3 ? '' : 's'}`)
    : ['ai', 'as', 'a', 'avons', 'avez', 'ont'].map(x => `${x} ${part}`);
  return { known: true, type: t, forms: { present, passe, imparfait, futur } };
}

/* ================= Latein ================= */
const LA_PERS = ['1. Person Sg. (ich)', '2. Person Sg. (du)', '3. Person Sg. (er/sie/es)', '1. Person Pl. (wir)', '2. Person Pl. (ihr)', '3. Person Pl. (sie)'];
// [Infinitiv, Präsensstamm-Rest, Perfektstamm, Bedeutung, hat Passiv?]
const LA_VERBS = {
  a: [['laudare', 'laud', 'laudav', 'loben', 1], ['amare', 'am', 'amav', 'lieben', 1], ['vocare', 'voc', 'vocav', 'rufen', 1], ['spectare', 'spect', 'spectav', 'betrachten', 1], ['laborare', 'labor', 'laborav', 'arbeiten', 0]],
  e: [['monere', 'mon', 'monu', 'mahnen', 1], ['habere', 'hab', 'habu', 'haben, halten', 1], ['timere', 'tim', 'timu', 'fürchten', 1], ['docere', 'doc', 'docu', 'lehren', 1]],
  k: [['regere', 'reg', 'rex', 'lenken, herrschen', 1], ['mittere', 'mitt', 'mis', 'schicken', 1], ['ducere', 'duc', 'dux', 'führen', 1], ['scribere', 'scrib', 'scrips', 'schreiben', 1], ['dicere', 'dic', 'dix', 'sagen', 1], ['legere', 'leg', 'leg', 'lesen', 1], ['agere', 'ag', 'eg', 'handeln, tun', 1]],
  i: [['audire', 'aud', 'audiv', 'hören', 1], ['venire', 'ven', 'ven', 'kommen', 0], ['dormire', 'dorm', 'dormiv', 'schlafen', 0], ['sentire', 'sent', 'sens', 'fühlen, merken', 1], ['invenire', 'inven', 'inven', 'finden', 1]],
  g: [['capere', 'cap', 'cep', 'fassen, nehmen', 1], ['facere', 'fac', 'fec', 'machen', 0], ['cupere', 'cup', 'cupiv', 'wünschen', 0], ['fugere', 'fug', 'fug', 'fliehen', 0]],
};
const LA_END = {
  praes: { a: ['o', 'as', 'at', 'amus', 'atis', 'ant'], e: ['eo', 'es', 'et', 'emus', 'etis', 'ent'], k: ['o', 'is', 'it', 'imus', 'itis', 'unt'], i: ['io', 'is', 'it', 'imus', 'itis', 'iunt'], g: ['io', 'is', 'it', 'imus', 'itis', 'iunt'] },
  impf: { a: 'aba', e: 'eba', k: 'eba', i: 'ieba', g: 'ieba' },
  fut: { a: ['abo', 'abis', 'abit', 'abimus', 'abitis', 'abunt'], e: ['ebo', 'ebis', 'ebit', 'ebimus', 'ebitis', 'ebunt'], k: ['am', 'es', 'et', 'emus', 'etis', 'ent'], i: ['iam', 'ies', 'iet', 'iemus', 'ietis', 'ient'], g: ['iam', 'ies', 'iet', 'iemus', 'ietis', 'ient'] },
  pass: { a: ['or', 'aris', 'atur', 'amur', 'amini', 'antur'], e: ['eor', 'eris', 'etur', 'emur', 'emini', 'entur'], k: ['or', 'eris', 'itur', 'imur', 'imini', 'untur'], i: ['ior', 'iris', 'itur', 'imur', 'imini', 'iuntur'], g: ['ior', 'eris', 'itur', 'imur', 'imini', 'iuntur'] },
};
const LA_IRR = {
  esse: { de: 'sein', praes: ['sum', 'es', 'est', 'sumus', 'estis', 'sunt'], impf: ['eram', 'eras', 'erat', 'eramus', 'eratis', 'erant'], fut: ['ero', 'eris', 'erit', 'erimus', 'eritis', 'erunt'], perf: 'fu' },
  posse: { de: 'können', praes: ['possum', 'potes', 'potest', 'possumus', 'potestis', 'possunt'], impf: ['poteram', 'poteras', 'poterat', 'poteramus', 'poteratis', 'poterant'], fut: ['potero', 'poteris', 'poterit', 'poterimus', 'poteritis', 'poterunt'], perf: 'potu' },
};
const PERF_END = ['i', 'isti', 'it', 'imus', 'istis', 'erunt'];
const IMPF_END = ['m', 's', 't', 'mus', 'tis', 'nt'];
export const LA_TENSES = { praes: 'Präsens', impf: 'Imperfekt', fut: 'Futur I', perf: 'Perfekt', pass: 'Präsens Passiv' };
const KLASSE = { a: 'a-Konjugation', e: 'e-Konjugation', k: 'konsonantische Konjugation', i: 'i-Konjugation', g: 'gemischte Konjugation' };

function laForms(entry, cls, tense) {
  if (cls === 'irr') {
    const v = LA_IRR[entry];
    return tense === 'perf' ? PERF_END.map(e => v.perf + e) : v[tense];
  }
  const [, r, pf] = entry;
  if (tense === 'praes') return LA_END.praes[cls].map(e => r + e);
  if (tense === 'impf') return IMPF_END.map(e => r + LA_END.impf[cls] + e);
  if (tense === 'fut') return LA_END.fut[cls].map(e => r + e);
  if (tense === 'perf') return PERF_END.map(e => pf + e);
  return LA_END.pass[cls].map(e => r + e);
}

export function laTask(tenses, custom = [], only = false) {
  const tense = pick(tenses), i = Math.floor(Math.random() * 6);
  const mine = custom.filter(v => v.forms?.[tense]?.every(x => x && x.trim()));
  let forms, inf, de, hint;
  const useMine = mine.length && (only || Math.random() < Math.min(0.6, mine.length * 0.15));
  if (useMine) {
    const v = pick(mine);
    forms = v.forms[tense].map(f => f.trim()); inf = v.inf; de = v.de || ''; hint = 'Eines deiner eigenen Verben';
  } else {
    let cls, entry;
    if (tense !== 'pass' && Math.random() < 0.18) { cls = 'irr'; inf = pick(Object.keys(LA_IRR)); entry = inf; de = LA_IRR[inf].de; }
    else {
      cls = pick(Object.keys(LA_VERBS));
      const pool = LA_VERBS[cls].filter(v => tense !== 'pass' || v[4]);
      entry = pick(pool.length ? pool : LA_VERBS.a); if (!pool.length) cls = 'a';
      inf = entry[0]; de = entry[3];
    }
    forms = laForms(entry, cls, tense);
    hint = cls === 'irr' ? 'Unregelmäßiges Verb – die Formen muss man auswendig können.' : `${KLASSE[cls]}`;
  }
  return {
    lang: 'la', verb: inf, meaning: de, tense: LA_TENSES[tense], person: LA_PERS[i], row: i, own: !!useMine,
    question: `${inf} · ${LA_TENSES[tense]} · ${LA_PERS[i]}`,
    answers: [forms[i]], show: forms[i],
    table: forms.map((f, k) => ({ p: LA_PERS[k].split(' (')[0], f })),
    hint,
  };
}

// Konjugationsklasse aus Infinitiv und 1. Person erkennen
export function laClass(inf, first) {
  inf = inf.trim().toLowerCase(); first = (first || '').trim().toLowerCase();
  if (inf.endsWith('are')) return 'a';
  if (inf.endsWith('ire')) return 'i';
  if (inf.endsWith('ere')) return first.endsWith('eo') ? 'e' : first.endsWith('io') ? 'g' : 'k';
  return null;
}
export const LA_KLASSEN = KLASSE;

// Formen für ein neues lateinisches Verb vorschlagen
export function laGenerate(inf, first, perfect, cls = laClass(inf, first), passiv = true) {
  inf = inf.trim().toLowerCase(); first = (first || '').trim().toLowerCase(); perfect = (perfect || '').trim().toLowerCase();
  const empty = () => Array(6).fill('');
  if (LA_IRR[inf]) { const v = LA_IRR[inf]; return { cls: 'irr', forms: { praes: v.praes, impf: v.impf, fut: v.fut, perf: PERF_END.map(e => v.perf + e), pass: empty() } }; }
  if (!cls) return { cls: null, forms: { praes: empty(), impf: empty(), fut: empty(), perf: empty(), pass: empty() } };
  const r = cls === 'a' ? inf.slice(0, -3) : cls === 'k' ? (first ? first.slice(0, -1) : inf.slice(0, -3)) : (first ? first.slice(0, -2) : inf.slice(0, -3));
  const pf = perfect.endsWith('i') ? perfect.slice(0, -1) : '';
  const e = [inf, r, pf];
  return { cls, forms: { praes: laForms(e, cls, 'praes'), impf: laForms(e, cls, 'impf'), fut: laForms(e, cls, 'fut'), perf: pf ? laForms(e, cls, 'perf') : empty(), pass: passiv ? laForms(e, cls, 'pass') : empty() } };
}
