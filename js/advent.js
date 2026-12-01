// Adventskalender: 24 Türchen. Ein Türchen geht nur auf, wenn an dem Tag das Tagesziel geschafft ist.
// Verpasste Türchen kann man nachholen: eines pro Tag, an dem man das Tagesziel schafft.
export const ADVENT_ITEMS = [
  { id: 'adv-glocke', e: '🔔', n: 'Glöckchen' },
  { id: 'adv-nikolaus', e: '🎅', n: 'Nikolaus-Freund' },
  { id: 'adv-schneemann', e: '⛄', n: 'Schneemann' },
  { id: 'adv-rentier', e: '🦌', n: 'Rentier' },
  { id: 'adv-baum', e: '🎄', n: 'Christbaum' },
];
export const ADVENT_BG = [{ id: 'winter', n: 'Winterwunderland', css: 'linear-gradient(180deg,#bfdbfe 0%,#eff6ff 60%,#ffffff 100%)', price: 0 }];

// Belohnung + kleines Wissen für jeden Tag
export const ADVENT = {
  1: { coins: 20, fact: '🇫🇷 „Joyeux Noël !“ heißt „Frohe Weihnachten!“ – und „l’Avent“ ist der Advent.' },
  2: { xp: 30, fact: '🏛️ „Noël“ kommt vom lateinischen „natalis (dies)“ = „Tag der Geburt“.' },
  3: { coins: 25, fact: '🕯️ Der erste Adventkranz (1839, Hamburg) war ein Wagenrad mit über 20 Kerzen – eine für jeden Tag bis Weihnachten.' },
  4: { item: 'adv-glocke', fact: '🇫🇷 „la cloche“ = die Glocke, „la bougie“ = die Kerze.' },
  5: { coins: 25, fact: '😈 Der Krampus kommt in Österreich am 5. Dezember – am Vorabend des Nikolaustags.' },
  6: { item: 'adv-nikolaus', fact: '🎅 Der heilige Nikolaus war Bischof von Myra – das liegt in der heutigen Türkei.' },
  7: { xp: 40, fact: '🏛️ Latein: „stella“ = der Stern, „nox“ = die Nacht, „lux“ = das Licht.' },
  8: { coins: 30, fact: '🗓️ Bei den Römern hieß der erste Tag jedes Monats „Kalendae“ – daher kommt unser Wort „Kalender“.' },
  9: { coins: 20, fact: '🌲 Tannen bleiben im Winter grün: Ihre Nadeln haben eine dicke Wachsschicht, die vor Austrocknung schützt.' },
  10: { xp: 40, fact: '🇫🇷 „le sapin“ = der Tannenbaum, „la neige“ = der Schnee, „il neige“ = es schneit.' },
  11: { coins: 30, fact: '🍊 Mandarinen und Orangen enthalten viel Vitamin C – gut fürs Immunsystem im Winter.' },
  12: { coins: 25, fact: '🏛️ Im Dezember feierten die Römer die Saturnalien: Man schenkte sich Kleinigkeiten, und Sklaven saßen mit am Tisch.' },
  13: { item: 'adv-schneemann', fact: '❄️ Schneeflocken haben fast immer sechs Arme – das liegt am Aufbau der Wassermoleküle im Eiskristall.' },
  14: { xp: 50, fact: '🇫🇷 „le père Noël“ = der Weihnachtsmann, „le cadeau“ = das Geschenk.' },
  15: { coins: 30, fact: '🗓️ Julius Caesar führte den Julianischen Kalender ein – er galt ab 45 v. Chr.' },
  16: { coins: 30, fact: '🌿 Die Mistel ist ein Halbschmarotzer: Sie holt sich Wasser vom Baum, macht aber selbst Fotosynthese.' },
  17: { xp: 50, fact: '🏛️ Latein: „donum“ = das Geschenk, „gaudium“ = die Freude.' },
  18: { item: 'adv-rentier', fact: '🦌 Bei Rentieren tragen auch die Weibchen ein Geweih – als einzige Hirschart.' },
  19: { coins: 35, fact: '🍪 Zimt, Nelken und Muskat für Lebkuchen kamen früher über lange Handelswege aus Asien – und waren sehr teuer.' },
  20: { xp: 50, fact: '🇫🇷 „Bonne année !“ = „Gutes neues Jahr!“' },
  21: { coins: 35, fact: '🌍 Um den 21. Dezember ist Wintersonnenwende: der kürzeste Tag und die längste Nacht des Jahres.' },
  22: { coins: 35, fact: '🐻 Igel, Siebenschläfer und Murmeltiere halten Winterschlaf – ihr Herz schlägt dann ganz langsam.' },
  23: { item: 'adv-baum', fact: '🎶 „Stille Nacht“ wurde 1818 in Oberndorf bei Salzburg zum ersten Mal gesungen.' },
  24: { coins: 100, xp: 100, bg: 'winter', fact: '🎄 Frohe Weihnachten! Danke, dass du so fleißig gelernt hast. Dein Haustier bekommt das Winterwunderland!' },
};
// Feste, „zufällige“ Anordnung der Türchen
export const ADVENT_ORDER = [7, 15, 2, 20, 11, 4, 18, 9, 13, 1, 22, 6, 16, 3, 24, 10, 19, 5, 14, 21, 8, 12, 17, 23];
