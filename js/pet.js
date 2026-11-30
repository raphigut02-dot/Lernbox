// Lern-Haustier: wächst mit dem Level (reine Belohnung, keine Strafen).
export const SPECIES = {
  drache: { name: 'Drache', stages: [[1, '🥚', 'Drachen-Ei'], [3, '🦎', 'Baby-Drache'], [6, '🐲', 'Junger Drache'], [10, '🐉', 'Großer Drache']] },
  eule: { name: 'Eule', stages: [[1, '🥚', 'Ei'], [3, '🐣', 'Küken'], [5, '🐥', 'Junge Eule'], [8, '🦉', 'Weise Eule']] },
  pflanze: { name: 'Pflanze', stages: [[1, '🌰', 'Samen'], [2, '🌱', 'Keimling'], [4, '🌿', 'Pflänzchen'], [6, '🪴', 'Topfpflanze'], [9, '🌳', 'Baum'], [13, '🌸', 'Blühender Baum']] },
  fuchs: { name: 'Fuchs', stages: [[1, '🥚', 'Geheimnisvolles Ei'], [3, '🐾', 'Fuchsjunges'], [6, '🦊', 'Fuchs'], [11, '🦊✨', 'Magischer Fuchs']] },
};
export const ACCESSORIES = [[4, '🎀', 'Schleife'], [7, '🎓', 'Doktorhut'], [9, '🕶️', 'Sonnenbrille'], [12, '👑', 'Krone'], [15, '🌟', 'Sternenglanz']];

export function petState(level, species = 'drache') {
  const st = SPECIES[species]?.stages || SPECIES.drache.stages;
  let cur = st[0], next = null;
  for (const s of st) { if (level >= s[0]) cur = s; else { next = s; break; } }
  return { emoji: cur[1], stage: cur[2], nextLevel: next?.[0] || null, nextName: next?.[2] || null };
}

export function petMood(todayAnswers, goal, lastDay, today, yesterday) {
  if (todayAnswers >= goal) return ['😊', 'glücklich – Tagesziel geschafft!'];
  if (todayAnswers > 0) return ['🙂', 'zufrieden – noch ein bisschen?'];
  if (lastDay === yesterday) return ['👀', 'wartet schon auf dich'];
  return ['😴', 'schläft – lern etwas, um es zu wecken'];
}

// Shop & Futter (bezahlt mit Lernmünzen)
export const SHOP_ACC = [
  { id: 'blume', e: '🌼', n: 'Blume', price: 40 }, { id: 'schal', e: '🧣', n: 'Schal', price: 50 }, { id: 'kappe', e: '🧢', n: 'Kappe', price: 60 },
  { id: 'kopfhoerer', e: '🎧', n: 'Kopfhörer', price: 80 }, { id: 'zylinder', e: '🎩', n: 'Zylinder', price: 100 }, { id: 'zauberstab', e: '🪄', n: 'Zauberstab', price: 120 },
];
export const BACKGROUNDS = [
  { id: 'wiese', n: 'Wiese', css: 'linear-gradient(180deg,#bae6fd,#bbf7d0)', price: 0 },
  { id: 'strand', n: 'Strand', css: 'linear-gradient(180deg,#93c5fd,#fde68a)', price: 80 },
  { id: 'wald', n: 'Wald', css: 'linear-gradient(180deg,#d9f99d,#15803d)', price: 100 },
  { id: 'nacht', n: 'Sternennacht', css: 'linear-gradient(180deg,#0f172a,#4c1d95)', price: 120 },
  { id: 'burg', n: 'Burg', css: 'linear-gradient(180deg,#fde68a,#f97316)', price: 150 },
  { id: 'weltall', n: 'Weltall', css: 'radial-gradient(circle at 30% 20%,#4338ca,#020617 70%)', price: 200 },
];
export const FOOD = [
  { id: 'apfel', e: '🍎', n: 'Apfel', price: 5, joy: 10 }, { id: 'keks', e: '🍪', n: 'Keks', price: 10, joy: 20 },
  { id: 'kuchen', e: '🍰', n: 'Kuchen', price: 25, joy: 45 }, { id: 'festmahl', e: '🍱', n: 'Festmahl', price: 50, joy: 100 },
];
