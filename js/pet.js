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
