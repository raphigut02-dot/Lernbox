// „Mehr erfahren“: Kurzfassung aus der deutschen Wikipedia (kostenlos, ohne Konto/Schlüssel)
const API = 'https://de.wikipedia.org';

const STOP = new Set(('was wer wen wem wessen wann wo woher wohin wie welche welcher welches welchen welchem warum wozu weshalb ' +
  'ist sind war waren wird wurde wurden werden hat haben hatte gilt gelten als der die das den dem des ein eine einer eines einem einen ' +
  'und oder in im an am auf aus bei mit von vom zu zum zur für über unter nach vor seit bis durch man sich es er sie nicht kein keine ' +
  'heißt bedeutet nennt nennen beschreibt gibt passiert macht machen entsteht entstehen findet statt viele viel aber auch nur noch sehr ' +
  'kann können muss soll liegt liegen braucht steht stehen kommt kommen geht gab').split(' '));

const keywords = s => s.replace(/\(.*?\)/g, ' ').replace(/[„“"?!.,:;–—/]/g, ' ').split(/\s+/)
  .filter(w => w && w.length > 2 && !STOP.has(w.toLowerCase()));
const stripArticle = s => s.replace(/^(der|die|das|ein|eine|einen|einem|im|in den|in der|an den|am|zum|zur)\s+/i, '').trim();

// Suchbegriff aus einer Karte ableiten
export function wikiTerm(front, back) {
  const f = front.trim();
  const m = f.match(/^(Was ist|Was sind|Was war|Was waren|Was bedeutet|Was bedeuten|Wer war|Wer ist|Wer waren|Was macht|Was beschreibt|Was misst|Was regelt|Was besagt|Was meint)\s+(.+?)\??$/i);
  if (m) {
    const x = stripArticle(m[2].replace(/[„“"]/g, ''));
    if (x.split(/\s+/).length <= 4) return x;
  }
  if (!f.endsWith('?')) return keywords(f).slice(0, 4).join(' ') || f;
  const b = stripArticle(back.split(/[–;:,(]/)[0].trim());
  const bk = keywords(b), digits = (b.match(/\d/g) || []).length;
  // Rückseite nur verwenden, wenn sie mit einem Hauptwort beginnt (kein Adjektiv, kein „Ja/Nein“, keine Zahl)
  const nounish = w => /^[A-ZÄÖÜ]/.test(w) && !/(lich|isch|ig|bar|sam|los|haft|iv)(e|er|es|en|em)?$/.test(w)
    && !/^(ja|nein|über|unter|mehr|weniger|durch|mit|ohne|alle|viele|immer|nie|etwa)$/i.test(w);
  if (bk.length && bk.length <= 3 && digits === 0 && nounish(bk[0])) return bk.join(' ');
  return keywords(f).slice(0, 4).join(' ') || f;
}

export async function wikiSearch(term) {
  const url = `${API}/w/api.php?action=query&list=search&format=json&origin=*&srlimit=6&srsearch=${encodeURIComponent(term)}`;
  const r = await fetch(url);
  if (!r.ok) throw new Error('Wikipedia ist gerade nicht erreichbar.');
  const j = await r.json();
  return (j.query?.search || []).map(s => s.title);
}

export async function wikiSummary(title) {
  const r = await fetch(`${API}/api/rest_v1/page/summary/${encodeURIComponent(title.replace(/ /g, '_'))}`);
  if (!r.ok) throw new Error('Artikel nicht gefunden.');
  const j = await r.json();
  return {
    title: j.title, extract: j.extract || '', type: j.type,
    thumb: j.thumbnail?.source || null,
    url: j.content_urls?.mobile?.page || j.content_urls?.desktop?.page || `${API}/wiki/${encodeURIComponent(title)}`,
  };
}

// Einleitung eines passenden Artikels (für automatisch angelegte Themen).
// hint = Fach (z. B. „Biologie“), damit bei mehrdeutigen Begriffen der richtige Artikel kommt.
const normW = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
export async function wikiIntro(term, hint) {
  const words = normW(term).split(/[^a-z0-9ß]+/).filter(w => w.length >= 4);
  const relevant = title => !words.length || words.some(w => normW(title).includes(w.slice(0, Math.max(4, w.length - 2))));
  // Kandidaten: Suche mit Fach + ohne Fach + der Begriff selbst; genau passende Titel zuerst
  const found = [];
  for (const q of [hint ? `${term} ${hint}` : null, term].filter(Boolean)) found.push(...(await wikiSearch(q)).slice(0, 4));
  const exact = t => normW(t.replace(/\s*\(.*\)$/, '')) === normW(term);
  const cands = [...new Set([...found.filter(exact), term, ...found])].filter(relevant);
  {
    for (const t of cands.slice(0, 6)) {
      // Einleitung + erste Abschnitte (ca. 6000 Zeichen); Überschriften und Listen fallen weg
      const r = await fetch(`${API}/w/api.php?action=query&prop=extracts|pageprops&explaintext=1&exsectionformat=plain&redirects=1&format=json&origin=*&titles=${encodeURIComponent(t)}`);
      if (!r.ok) continue;
      const p = Object.values((await r.json()).query?.pages || {})[0];
      if (!p || p.missing !== undefined || p.pageprops?.disambiguation !== undefined || (p.extract || '').length < 150) continue;
      const paras = p.extract.slice(0, 15000).split('\n').map(l => l.trim()).filter(l => /[.!?]$/.test(l) && l.split(' ').length >= 6);
      return { title: p.title, text: paras.join(' '), paras, url: `${API}/wiki/${encodeURIComponent(p.title.replace(/ /g, '_'))}` };
    }
  }
  return null;
}
