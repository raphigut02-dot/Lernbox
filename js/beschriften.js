// Bilder beschriften: selbst gezeichnete Schaubilder (SVG, 400×300) mit nummerierten Stellen.
// Jede Stelle hat genau einen richtigen Begriff – geprüft wird automatisch.
const T = (x, y, s, size = 11, anchor = 'middle', w = 400) => `<text x="${x}" y="${y}" font-size="${size}" text-anchor="${anchor}" fill="#334155">${s}</text>`;

export const DIAGRAMS = [
  {
    id: 'tierzelle', subject: 'bio', title: 'Die Tierzelle', icon: '🔬',
    svg: `<ellipse cx="200" cy="150" rx="172" ry="122" fill="#fde2e4" stroke="#e11d48" stroke-width="4"/>
      <circle cx="185" cy="148" r="46" fill="#ddd6fe" stroke="#7c3aed" stroke-width="3"/>
      <circle cx="200" cy="138" r="13" fill="#7c3aed"/>
      <g fill="none" stroke="#0891b2" stroke-width="3"><path d="M95 175 q15 -12 30 0 t30 0"/><path d="M92 190 q15 -12 30 0 t30 0"/><path d="M98 205 q15 -12 30 0 t30 0"/></g>
      <g fill="#0891b2"><circle cx="100" cy="168" r="2.5"/><circle cx="140" cy="166" r="2.5"/><circle cx="118" cy="214" r="2.5"/><circle cx="150" cy="200" r="2.5"/></g>
      <ellipse cx="300" cy="105" rx="34" ry="15" fill="#fdba74" stroke="#c2410c" stroke-width="2.5"/><path d="M272 105 q6 -9 12 0 t12 0 t12 0 t12 0" fill="none" stroke="#c2410c" stroke-width="2"/>
      <g fill="none" stroke="#ca8a04" stroke-width="5" stroke-linecap="round"><path d="M268 190 q25 -14 50 0"/><path d="M265 204 q28 -14 56 0"/><path d="M268 218 q25 -14 50 0"/></g>`,
    points: [
      { x: 200, y: 29, a: 'Zellmembran' }, { x: 165, y: 152, a: 'Zellkern' }, { x: 200, y: 138, a: 'Kernkörperchen' },
      { x: 300, y: 105, a: 'Mitochondrium' }, { x: 292, y: 204, a: 'Golgi-Apparat' }, { x: 112, y: 190, a: 'Endoplasmatisches Retikulum' },
      { x: 100, y: 110, a: 'Zytoplasma' },
    ],
  },
  {
    id: 'pflanzenzelle', subject: 'bio', title: 'Die Pflanzenzelle', icon: '🌿',
    svg: `<rect x="14" y="14" width="372" height="272" rx="18" fill="#bbf7d0" stroke="#15803d" stroke-width="10"/>
      <rect x="34" y="34" width="332" height="232" rx="12" fill="#f0fdf4" stroke="#22c55e" stroke-width="2.5"/>
      <rect x="160" y="60" width="185" height="165" rx="40" fill="#bae6fd" stroke="#0284c7" stroke-width="2.5"/>
      <circle cx="92" cy="92" r="32" fill="#ddd6fe" stroke="#7c3aed" stroke-width="3"/><circle cx="100" cy="86" r="9" fill="#7c3aed"/>
      <g fill="#22c55e" stroke="#166534" stroke-width="2"><ellipse cx="80" cy="215" rx="20" ry="11"/><ellipse cx="135" cy="245" rx="20" ry="11"/><ellipse cx="60" cy="160" rx="11" ry="18"/><ellipse cx="200" cy="248" rx="18" ry="10"/></g>
      <ellipse cx="125" cy="165" rx="24" ry="11" fill="#fdba74" stroke="#c2410c" stroke-width="2"/><path d="M105 165 q5 -7 10 0 t10 0 t10 0 t10 0" fill="none" stroke="#c2410c" stroke-width="1.8"/>`,
    points: [
      { x: 200, y: 14, a: 'Zellwand' }, { x: 300, y: 266, a: 'Zellmembran' }, { x: 80, y: 102, a: 'Zellkern' },
      { x: 252, y: 142, a: 'Vakuole' }, { x: 80, y: 215, a: 'Chloroplast' }, { x: 125, y: 165, a: 'Mitochondrium' },
      { x: 255, y: 245, a: 'Zytoplasma' },
    ],
  },
  {
    id: 'mikroskop', subject: 'bio', title: 'Das Lichtmikroskop', icon: '🔍',
    svg: `<rect x="110" y="256" width="210" height="28" rx="9" fill="#475569"/>
      <rect x="248" y="86" width="30" height="172" rx="12" fill="#64748b"/>
      <rect x="196" y="96" width="62" height="22" rx="8" fill="#64748b"/>
      <rect x="172" y="44" width="34" height="96" rx="4" fill="#94a3b8" stroke="#475569" stroke-width="2"/>
      <rect x="177" y="14" width="24" height="32" rx="4" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>
      <ellipse cx="189" cy="146" rx="36" ry="11" fill="#475569"/>
      <rect x="167" y="152" width="11" height="30" rx="2" fill="#94a3b8" stroke="#334155"/><rect x="184" y="152" width="11" height="38" rx="2" fill="#94a3b8" stroke="#334155"/><rect x="201" y="152" width="11" height="24" rx="2" fill="#94a3b8" stroke="#334155"/>
      <rect x="118" y="198" width="160" height="10" rx="3" fill="#334155"/>
      <circle cx="189" cy="238" r="13" fill="#fde047" stroke="#ca8a04" stroke-width="2"/>
      <circle cx="294" cy="176" r="16" fill="#334155"/><circle cx="294" cy="214" r="9" fill="#334155"/>`,
    points: [
      { x: 189, y: 26, a: 'Okular' }, { x: 189, y: 92, a: 'Tubus' }, { x: 218, y: 146, a: 'Objektivrevolver' },
      { x: 189, y: 182, a: 'Objektiv' }, { x: 140, y: 203, a: 'Objekttisch' }, { x: 189, y: 238, a: 'Lichtquelle' },
      { x: 294, y: 176, a: 'Grobtrieb' }, { x: 294, y: 214, a: 'Feintrieb' }, { x: 263, y: 150, a: 'Stativ' },
    ],
  },
  {
    id: 'aegypten', subject: 'geschichte', title: 'Gesellschaft im alten Ägypten', icon: '🔺',
    svg: (() => {
      const cols = ['#fde68a', '#fcd34d', '#fbbf24', '#f59e0b', '#d97706', '#b45309'];
      let s = '';
      for (let i = 0; i < 6; i++) {
        const y1 = 20 + i * 44, y2 = y1 + 44, w = y => (y - 20) / 264 * 180;
        s += `<polygon points="${200 - w(y1)},${y1} ${200 + w(y1)},${y1} ${200 + w(y2)},${y2} ${200 - w(y2)},${y2}" fill="${cols[i]}" stroke="#fff" stroke-width="3"/>`;
      }
      return s;
    })(),
    points: ['Pharao', 'Wesir, Priester & hohe Beamte', 'Schreiber', 'Handwerker & Händler', 'Bauern', 'Sklaven'].map((a, i) => ({ x: 200, y: 20 + i * 44 + (i ? 22 : 30), a })),
  },
  {
    id: 'saeulen', subject: 'geschichte', title: 'Griechische Säulenordnungen', icon: '🏛️',
    svg: `<rect x="30" y="28" width="340" height="30" rx="3" fill="#e2e8f0" stroke="#64748b" stroke-width="2"/>
      <rect x="64" y="58" width="72" height="12" fill="#cbd5e1" stroke="#64748b"/><path d="M72 70 L128 70 L118 82 L82 82 Z" fill="#cbd5e1" stroke="#64748b"/>
      <rect x="82" y="82" width="36" height="182" fill="#f1f5f9" stroke="#64748b" stroke-width="2"/>
      <g stroke="#94a3b8"><line x1="92" y1="84" x2="92" y2="262"/><line x1="100" y1="84" x2="100" y2="262"/><line x1="108" y1="84" x2="108" y2="262"/></g>
      <rect x="176" y="62" width="48" height="12" fill="#cbd5e1" stroke="#64748b"/>
      <circle cx="176" cy="76" r="11" fill="#f1f5f9" stroke="#64748b" stroke-width="2"/><circle cx="176" cy="76" r="4" fill="#64748b"/>
      <circle cx="224" cy="76" r="11" fill="#f1f5f9" stroke="#64748b" stroke-width="2"/><circle cx="224" cy="76" r="4" fill="#64748b"/>
      <rect x="184" y="86" width="32" height="166" fill="#f1f5f9" stroke="#64748b" stroke-width="2"/>
      <g stroke="#94a3b8"><line x1="193" y1="88" x2="193" y2="250"/><line x1="200" y1="88" x2="200" y2="250"/><line x1="207" y1="88" x2="207" y2="250"/></g>
      <rect x="176" y="252" width="48" height="8" rx="2" fill="#cbd5e1" stroke="#64748b"/><rect x="170" y="260" width="60" height="8" rx="2" fill="#cbd5e1" stroke="#64748b"/>
      <rect x="290" y="60" width="60" height="8" fill="#cbd5e1" stroke="#64748b"/>
      <path d="M296 68 Q300 92 320 96 Q340 92 344 68 Z" fill="#bbf7d0" stroke="#15803d" stroke-width="1.5"/>
      <path d="M302 80 q-8 -6 -6 -12 M338 80 q8 -6 6 -12 M320 90 q-6 -10 0 -20 M311 88 q-8 -8 -4 -18 M329 88 q8 -8 4 -18" fill="none" stroke="#15803d" stroke-width="1.5"/>
      <rect x="304" y="96" width="32" height="156" fill="#f1f5f9" stroke="#64748b" stroke-width="2"/>
      <g stroke="#94a3b8"><line x1="313" y1="98" x2="313" y2="250"/><line x1="320" y1="98" x2="320" y2="250"/><line x1="327" y1="98" x2="327" y2="250"/></g>
      <rect x="296" y="252" width="48" height="8" rx="2" fill="#cbd5e1" stroke="#64748b"/><rect x="290" y="260" width="60" height="8" rx="2" fill="#cbd5e1" stroke="#64748b"/>
      <line x1="20" y1="268" x2="380" y2="268" stroke="#64748b" stroke-width="2"/>`,
    points: [
      { x: 60, y: 43, a: 'Gebälk' }, { x: 320, y: 80, a: 'Kapitell' }, { x: 200, y: 170, a: 'Säulenschaft' }, { x: 200, y: 258, a: 'Basis (Säulenfuß)' },
      { x: 100, y: 286, a: 'Dorische Säule' }, { x: 200, y: 286, a: 'Ionische Säule' }, { x: 320, y: 286, a: 'Korinthische Säule' },
    ],
  },
  {
    id: 'rom', subject: 'geschichte', title: 'Die Römische Republik', icon: '🦅',
    svg: (() => {
      const boxes = [
        [8, 20, ['2 Männer, 1 Jahr im Amt', 'führen Regierung und Heer']],
        [204, 20, ['ehemalige Beamte, auf Lebenszeit', 'beraten, großer Einfluss']],
        [8, 115, ['alle freien männlichen Bürger', 'wählen Beamte, beschließen Gesetze']],
        [204, 115, ['schützen die Plebejer', 'können mit „Veto“ Beschlüsse stoppen']],
        [8, 210, ['sprechen Recht', 'leiten Gerichtsverfahren']],
        [204, 210, ['nur in großer Not ernannt', 'höchstens 6 Monate an der Macht']],
      ];
      return boxes.map(([x, y, l]) => `<rect x="${x}" y="${y}" width="188" height="76" rx="12" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>${T(x + 94, y + 46, l[0], 10.5)}${T(x + 94, y + 62, l[1], 10.5)}`).join('');
    })(),
    points: ['Konsuln', 'Senat', 'Volksversammlung', 'Volkstribunen', 'Prätoren', 'Diktator'].map((a, i) => ({ x: (i % 2 ? 204 : 8) + 94, y: [20, 115, 210][Math.floor(i / 2)] + 20, a })),
  },
];
