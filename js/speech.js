// Vorlesen mit der eingebauten Sprachausgabe des Geräts (kostenlos, auf iPad/iPhone/Android vorhanden)
const VOICE_LANG = { eng: 'en-GB', fra: 'fr-FR', spa: 'es-ES', ita: 'it-IT', rus: 'ru-RU' };

export const canSpeak = () => 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;

// Sprache eines Fachs (z. B. 'fra+deu' → 'fr-FR'); Latein/Griechisch haben keine Stimme
export function langFor(subject) {
  const code = (subject?.lang || '').split('+')[0];
  return VOICE_LANG[code] || null;
}

function pickVoice(lang) {
  const voices = speechSynthesis.getVoices();
  const norm = v => v.lang.replace('_', '-');
  return voices.find(v => norm(v) === lang && v.localService)
    || voices.find(v => norm(v) === lang)
    || voices.find(v => norm(v).startsWith(lang.slice(0, 2)));
}

// Klammern, Geschlechtsangaben und Platzhalter nicht mitlesen
const clean = t => String(t).replace(/\((m|f|n|m\/f|pl)\.?\)/gi, '').replace(/\.\.\.|…/g, '').replace(/\s*\/\s*/g, ', ').replace(/\s+/g, ' ').trim();

export function speak(text, lang, rate = 0.9) {
  if (!canSpeak() || !lang || !text) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(clean(text));
  u.lang = lang;
  const v = pickVoice(lang);
  if (v) u.voice = v;
  u.rate = rate;
  speechSynthesis.speak(u);
}

// Stimmen werden auf manchen Geräten erst nachgeladen
if (canSpeak()) speechSynthesis.getVoices();
