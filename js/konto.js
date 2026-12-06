// Konten: zwei feste Konten (Theresa + Raphi zum Testen). Die Lerndaten liegen zusätzlich im Lernbox-Dienst
// (Cloudflare, kostenlos) und werden auf allen angemeldeten Geräten automatisch zusammengeführt – nichts wird überschrieben.
import { data, setSaveHook, replaceData, normalize } from './store.js';
import { mergeData, withOwnShare, deviceId } from './sync.js';

export const ACCOUNTS = {
  theresa: { name: 'Theresa', icon: '🎓', note: 'Lernkonto' },
  raphi: { name: 'Raphi', icon: '🧪', note: 'zum Testen' },
};
const KK = 'lernbox-konto';
export const konto = () => { try { return JSON.parse(localStorage.getItem(KK)); } catch { return null; } };
const setKonto = k => (k ? localStorage.setItem(KK, JSON.stringify(k)) : localStorage.removeItem(KK));

async function api(path, body) {
  const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 25000);
  try {
    const r = await fetch(self.LERNBOX_PUSH.url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: ctl.signal });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) { const e = new Error(j.error || 'Der Lernbox-Dienst antwortet nicht.'); e.status = r.status; throw e; }
    return j;
  } catch (e) {
    if (e.status) throw e;
    throw new Error('Keine Verbindung – bist du online?');
  } finally { clearTimeout(t); }
}

// Vergleich unabhängig von der Reihenfolge der Schlüssel (sonst würde ständig neu gespeichert)
const canon = v => Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== undefined).sort().map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
  : JSON.stringify(v ?? null);
const clone = o => JSON.parse(JSON.stringify(o));

export const kontoStatus = { state: 'aus', at: 0, error: '' };
let hooks = { canApply: () => true, applied: () => {}, status: () => {}, loggedOut: () => {} };
let timer = null, running = null, again = false, pending = false;
const setState = (state, error = '') => { Object.assign(kontoStatus, { state, error }, state === 'ok' ? { at: Date.now() } : {}); hooks.status(kontoStatus); };
const schedule = ms => { clearTimeout(timer); timer = setTimeout(() => syncNow(), ms); };
export const needsApply = () => pending;

export function initKonto(h) {
  hooks = { ...hooks, ...h };
  setSaveHook(() => { if (konto()) schedule(15000); });
  document.addEventListener('visibilitychange', () => { if (konto()) syncNow(); });
  window.addEventListener('online', () => { if (konto()) syncNow(); });
  setInterval(() => { if (konto() && document.visibilityState === 'visible') syncNow(); }, 60000);
  if (konto()) syncNow();
}

export async function login(acc, pw) {
  const r = await api('/konto/login', { acc, pw });
  setKonto({ acc, token: r.token });
  return r;
}

// Abgleich: Stand vom Dienst holen, mit diesem Gerät zusammenführen, Ergebnis hier übernehmen und hochladen.
// fresh = true: nur den Stand vom Dienst übernehmen (Daten auf dem Gerät werden verworfen).
export function syncNow({ fresh = false } = {}) {
  if (running) { again = true; return running; }
  running = (async () => {
    const k = konto();
    if (!k) return;
    clearTimeout(timer);
    setState('sync');
    try {
      const srv = await api('/konto/laden', k);
      // ab hier ohne Pause bis zum Übernehmen – so geht keine Antwort verloren, die gerade gegeben wird
      const server = srv.data ? normalize(srv.data) : null;
      const merged = fresh ? (server || normalize({})) : normalize(server ? mergeData(withOwnShare(clone(data)), server) : withOwnShare(clone(data)));
      const changedHere = canon(merged) !== canon(data);
      if (changedHere) {
        if (fresh || hooks.canApply()) { replaceData(merged); pending = false; hooks.applied(); }
        else pending = true; // gerade mitten im Lernen – später übernehmen
      }
      if (!server || canon(merged) !== canon(server)) await api('/konto/speichern', { ...k, dev: deviceId(), data: merged });
      setState('ok');
    } catch (e) {
      if (e.status === 401) { setKonto(null); setState('aus', 'Bitte neu anmelden.'); hooks.loggedOut(); return; }
      setState('fehler', e.message);
      schedule(60000);
    }
  })().finally(() => { running = null; if (again) { again = false; syncNow(); } });
  return running;
}

// Abmelden: vorher noch abgleichen, dann die Daten auf diesem Gerät löschen (sie liegen ja im Konto)
export async function logout() {
  const k = konto();
  if (k) { try { await api('/konto/abmelden', k); } catch { /* egal – das Gerät vergisst den Schlüssel trotzdem */ } }
  setKonto(null);
  replaceData({});
  setState('aus');
}
