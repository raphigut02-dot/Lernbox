// Ereignisse für das Zeitstrahl-Spiel (Antike bis Ende des Mittelalters, passend zum Lehrplan).
// year: negative Zahl = v. Chr.
export const EVENTS = [
  { y: -776, t: 'Erste überlieferte Olympische Spiele' },
  { y: -753, t: 'Gründung Roms (Sage)' },
  { y: -509, t: 'Beginn der Römischen Republik' },
  { y: -508, t: 'Reformen des Kleisthenes in Athen' },
  { y: -490, t: 'Schlacht bei Marathon' },
  { y: -480, t: 'Seeschlacht bei Salamis' },
  { y: -431, t: 'Beginn des Peloponnesischen Kriegs' },
  { y: -336, t: 'Alexander wird König von Makedonien' },
  { y: -264, t: 'Beginn der Punischen Kriege' },
  { y: -146, t: 'Zerstörung Karthagos' },
  { y: -73, t: 'Sklavenaufstand des Spartacus' },
  { y: -44, t: 'Ermordung Caesars' },
  { y: -27, t: 'Augustus wird erster Kaiser' },
  { y: 212, t: 'Bürgerrecht für alle freien Reichsbewohner' },
  { y: 313, t: 'Christentum wird erlaubt (Konstantin)' },
  { y: 375, t: 'Hunnen-Einfall – Beginn der Völkerwanderung' },
  { y: 380, t: 'Christentum wird Staatsreligion' },
  { y: 395, t: 'Teilung des Römischen Reichs' },
  { y: 476, t: 'Ende des Weströmischen Reichs' },
  { y: 622, t: 'Hidschra – Beginn der islamischen Zeitrechnung' },
  { y: 711, t: 'Muslimische Eroberung Spaniens' },
  { y: 800, t: 'Kaiserkrönung Karls des Großen' },
  { y: 843, t: 'Vertrag von Verdun' },
  { y: 955, t: 'Schlacht auf dem Lechfeld' },
  { y: 962, t: 'Otto I. wird Kaiser' },
  { y: 996, t: 'Erste Erwähnung von „Ostarrichi“' },
  { y: 1077, t: 'Gang nach Canossa' },
  { y: 1096, t: 'Beginn des Ersten Kreuzzugs' },
  { y: 1122, t: 'Wormser Konkordat' },
  { y: 1156, t: 'Privilegium minus – Österreich wird Herzogtum' },
  { y: 1215, t: 'Magna Carta in England' },
  { y: 1278, t: 'Schlacht auf dem Marchfeld – Habsburger in Österreich' },
  { y: 1347, t: 'Die Pest erreicht Europa' },
  { y: 1453, t: 'Eroberung Konstantinopels' },
  { y: 1492, t: 'Kolumbus erreicht Amerika' },
];
export const yearText = y => (y < 0 ? `${-y} v. Chr.` : `${y} n. Chr.`);

// n Ereignisse mit verschiedenen Jahren zufällig auswählen
export function pickEvents(n = 5) {
  const pool = [...EVENTS].sort(() => Math.random() - 0.5);
  const out = [];
  for (const e of pool) { if (!out.some(o => o.y === e.y)) out.push(e); if (out.length === n) break; }
  return out;
}
