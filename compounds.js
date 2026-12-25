/* PearlChem — chaque composé : son nom, où on le trouve, et son petit dessin animé.
   Compounds.art(formule) -> SVG 100×100 ; Compounds.info[formule] -> { name, where } */
(() => {
  'use strict';
  const { bubbles, flame, sparkles } = Scenes.kit;
  const txt = (x, y, t, size = 11, fill = '#fff') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="600" fill="${fill}">${t}</text>`;
  const shadow = '<ellipse cx="50" cy="91" rx="30" ry="4" fill="rgba(0,0,0,.18)"/>';

  /* ---------- formes de base ---------- */
  const bottle = (body, cap, lab = '', labFill = '#fff') => shadow +
    `<g class="i-bob"><rect x="40" y="8" width="20" height="14" rx="3" fill="${cap}"/>
     <path d="M42 20 L42 30 Q28 36 28 48 L28 82 Q28 90 36 90 L64 90 Q72 90 72 82 L72 48 Q72 36 58 30 L58 20Z" fill="${body}" stroke="rgba(255,255,255,.7)" stroke-width="2"/>
     <rect x="31" y="54" width="38" height="20" rx="3" fill="#fff"/>${txt(50, 68, lab, 9.5, labFill === '#fff' ? '#3a2556' : labFill)}
     <path d="M34 44 L34 50" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/></g>`;
  const tube = (liquid, bits = '') => shadow +
    `<path d="M36 34 L36 74 A14 14 0 0 0 64 74 L64 34Z" fill="${liquid}"/>${bits}
     <path d="M32 10 L36 14 L36 74 A14 14 0 0 0 64 74 L64 14 L68 10" fill="none" stroke="#e6ecff" stroke-width="3" stroke-linejoin="round"/>
     <path d="M42 22 L42 68" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".7"/>`;
  const ions = (liquid, sym, color) => tube(liquid, bubbles({ n: 6, x0: 40, x1: 60, y: 80, h: 40, r: [1.5, 3], fill: color, dur: [1.8, 3] })) +
    `<g class="i-sway"><circle cx="76" cy="36" r="13" fill="${color}" stroke="#fff" stroke-width="2"/>${txt(76, 40, sym, 10)}</g>`;
  const metal = (c, d, sym, ink = '#fff') => shadow +
    `<path d="M18 62 L34 46 L84 46 L68 62Z" fill="${c}"/><path d="M18 62 L68 62 L68 84 L18 84Z" fill="${c}"/><path d="M68 62 L84 46 L84 68 L68 84Z" fill="${d}"/>
     <path d="M18 62 L34 46 L84 46 L68 62Z" fill="rgba(255,255,255,.35)"/>${txt(43, 78, sym, 13, ink)}${sparkles(4, 25, 80, 40, 75)}`;
  const powder = (c, edge, extra = '') => shadow +
    `<path d="M10 86 Q30 78 38 60 Q50 38 62 60 Q70 78 90 86Z" fill="${c}" stroke="${edge}" stroke-width="2"/>
     <circle cx="38" cy="76" r="2" fill="${edge}"/><circle cx="56" cy="62" r="2" fill="${edge}"/><circle cx="62" cy="78" r="2" fill="${edge}"/><circle cx="48" cy="70" r="1.5" fill="${edge}"/>${extra}`;
  const gasTank = (c, lab) => shadow +
    `<rect x="43" y="10" width="14" height="10" rx="2" fill="#aab4c4"/><rect x="38" y="16" width="24" height="8" rx="3" fill="${c}"/>
     <rect x="27" y="22" width="46" height="68" rx="16" fill="${c}" stroke="rgba(255,255,255,.6)" stroke-width="2"/>
     <rect x="31" y="46" width="38" height="20" rx="3" fill="#fff"/>${txt(50, 60, lab, 10, '#3a2556')}
     <path d="M35 34 L35 42" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` + `<g class="i-twinkle">${flame(80, 40, .5, '#3f7bff', '#bfe3ff')}</g>`;
  const crystals = (c, d) => shadow +
    [[30, 84, 11, 30], [50, 86, 14, 52], [70, 84, 11, 36], [42, 88, 8, 22], [62, 88, 8, 20]].map(([x, y, w, h]) =>
      `<path d="M${x - w / 2} ${y} L${x - w / 2} ${y - h + 8} L${x} ${y - h} L${x + w / 2} ${y - h + 8} L${x + w / 2} ${y}Z" fill="${c}" stroke="${d}" stroke-width="1.5"/>
       <path d="M${x} ${y - h} L${x} ${y}" stroke="rgba(255,255,255,.6)" stroke-width="1.5"/>`).join('') + sparkles(6, 18, 82, 20, 70);

  /* ---------- dessins ---------- */
  const ART = {
    C: () => shadow + `<path d="M20 78 L28 52 L48 46 L56 66 L40 84Z" fill="#3b3b4f"/><path d="M50 80 L52 58 L74 50 L84 70 L68 86Z" fill="#4c4c64"/><path d="M36 54 L48 34 L66 40 L62 56Z" fill="#2c2c3e"/>${sparkles(5, 25, 80, 35, 75, 0, '#ff9f1c')}`,
    O2: () => `<circle cx="50" cy="50" r="34" fill="rgba(160,220,255,.35)" stroke="#bfe9ff" stroke-width="2"/>${bubbles({ n: 10, x0: 28, x1: 72, y: 80, h: 55, r: [3, 7], fill: '#bfe9ff' })}${txt(50, 55, 'air', 15)}`,
    H2: () => `<g class="i-bob"><ellipse cx="50" cy="38" rx="25" ry="29" fill="#ff6fb5"/><ellipse cx="40" cy="27" rx="7" ry="10" fill="#fff" opacity=".6"/><path d="M50 67 L45 73 L55 73Z" fill="#ff6fb5"/><path d="M50 73 Q42 82 52 88 Q58 92 50 98" stroke="#fff" stroke-width="1.5" fill="none"/>${txt(50, 45, 'H₂', 14)}</g>`,
    N2: () => `<g class="i-sway"><path d="M16 34 Q50 18 62 34 Q70 46 56 46" stroke="#bfe9ff" stroke-width="5" fill="none" stroke-linecap="round"/></g><g class="i-sway" style="--d:.8s"><path d="M14 58 L72 58 Q88 58 84 46 Q80 38 72 44" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g><g class="i-sway" style="--d:1.5s"><path d="M22 74 L58 74 Q72 76 66 84" stroke="#bfe9ff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
    CO2: () => shadow + `<path d="M28 24 L34 90 L66 90 L72 24Z" fill="rgba(180,90,60,.9)" stroke="#fff" stroke-width="2"/><path d="M28 24 L72 24 L71 34 L29 34Z" fill="#f6e0c8"/><path d="M62 30 L74 4" stroke="#ff4f6d" stroke-width="4" stroke-linecap="round"/>${bubbles({ n: 14, x0: 36, x1: 64, y: 84, h: 56, r: [1.5, 3.5] })}`,
    H2O: () => `<g class="i-bob"><path d="M50 10 C62 32 76 46 76 64 A26 26 0 1 1 24 64 C24 46 38 32 50 10Z" fill="#4cc9f0" stroke="#bfefff" stroke-width="2"/><ellipse cx="38" cy="60" rx="6" ry="11" fill="#fff" opacity=".6"/><circle cx="44" cy="68" r="3" fill="#14305a"/><circle cx="60" cy="68" r="3" fill="#14305a"/><path d="M46 76 Q52 81 58 76" stroke="#14305a" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>`,
    Na: () => shadow + `<path d="M50 90 L50 22 Q50 12 66 12" stroke="#aab4c4" stroke-width="5" fill="none"/><circle class="i-pulse" cx="68" cy="26" r="20" fill="rgba(255,190,40,.35)"/><path d="M58 16 L78 16 L74 30 L62 30Z" fill="#ffc933"/>${txt(30, 60, 'Na', 16, '#ffd978')}`,
    Cl2: () => shadow + `<rect x="12" y="52" width="76" height="36" rx="8" fill="#4cc9f0" stroke="#fff" stroke-width="3"/><path d="M16 62 Q26 56 36 62 T56 62 T76 62 T86 62" stroke="#fff" stroke-width="2.5" fill="none"/><circle cx="42" cy="58" r="9" fill="#ffcc9f"/><path d="M33 56 Q42 40 51 56Z" fill="#ff4f6d"/>${bubbles({ n: 6, x0: 55, x1: 80, y: 52, h: 36, fill: '#2fd27a' })}`,
    NaCl: () => shadow + `<g class="i-shake"><rect x="32" y="14" width="36" height="52" rx="9" fill="rgba(255,255,255,.65)" stroke="#fff" stroke-width="2"/><rect x="36" y="30" width="28" height="33" rx="6" fill="#fff"/><rect x="34" y="62" width="32" height="12" rx="4" fill="#c9d3df"/>${txt(50, 48, 'SEL', 12, '#8a7aa6')}</g>${powder('#fff', '#c9d3df').replace(shadow, '').replace('<path d="M10 86 Q30 78 38 60 Q50 38 62 60 Q70 78 90 86Z"', '<path d="M24 92 Q40 90 44 84 Q50 78 56 84 Q62 90 76 92Z"').replace(/<circle[^>]*\/>/g, '')}`,
    Mg: () => shadow + `<path d="M18 84 Q40 70 34 56 Q28 40 56 40 Q80 40 70 24" stroke="#c9d3df" stroke-width="9" fill="none" stroke-linecap="round"/><circle class="i-pulse" cx="70" cy="22" r="13" fill="#fff"/>${sparkles(10, 50, 92, 4, 46)}`,
    MgO: () => powder('#fff', '#cfd6e4', sparkles(5, 30, 70, 25, 70)),
    NH3: () => shadow + `<path d="M24 90 L30 30 Q50 22 70 30 L76 90Z" fill="#e9d6b8" stroke="#b9996b" stroke-width="2"/><path d="M34 28 L40 14 L60 14 L66 28Z" fill="#d9c19a"/>${txt(50, 52, 'ENGRAIS', 10, '#6a5030')}<path d="M50 82 L50 66" stroke="#22a05a" stroke-width="3"/><ellipse cx="43" cy="68" rx="7" ry="4" fill="#3fdc8f"/><ellipse cx="57" cy="64" rx="7" ry="4" fill="#3fdc8f"/>`,
    HCl: () => bottle('rgba(255,225,120,.9)', '#ff5a6e', 'ACIDE', '#d6283c') + bubbles({ n: 5, x0: 36, x1: 64, y: 52, h: 18 }),
    MgCl2: () => shadow + `<path d="M14 62 L34 50 L86 50 L66 62Z" fill="#fff9e8"/><path d="M14 62 L66 62 L66 84 L14 84Z" fill="#f6ecd0"/><path d="M66 62 L86 50 L86 72 L66 84Z" fill="#e2d4ac"/><g class="i-bob"><circle cx="36" cy="30" r="3" fill="#fff"/><circle cx="50" cy="22" r="3" fill="#fff"/><circle cx="62" cy="34" r="3" fill="#fff"/></g>${txt(40, 77, 'tofu', 11, '#9a8650')}`,
    CH4: () => shadow + `<ellipse cx="46" cy="60" rx="30" ry="22" fill="#fff"/><ellipse cx="34" cy="52" rx="10" ry="8" fill="#3b3b4f"/><ellipse cx="58" cy="68" rx="9" ry="7" fill="#3b3b4f"/><rect x="26" y="74" width="7" height="16" fill="#fff"/><rect x="56" y="74" width="7" height="16" fill="#fff"/><circle cx="76" cy="46" r="15" fill="#fff"/><ellipse cx="77" cy="54" rx="11" ry="7" fill="#ffb4c8"/><circle cx="71" cy="42" r="2.5" fill="#222"/><circle cx="82" cy="42" r="2.5" fill="#222"/>${bubbles({ n: 5, x0: 10, x1: 22, y: 56, h: 40, fill: '#b9e07a' })}`,
    Al: () => shadow + `<rect x="30" y="18" width="40" height="72" rx="7" fill="#b8c4d6"/><rect x="30" y="40" width="40" height="28" fill="#ff6fb5"/><ellipse cx="50" cy="19" rx="20" ry="5" fill="#e6ecf5" stroke="#9aa5b5"/>${txt(50, 59, 'Al', 15)}<path d="M36 26 L36 84" stroke="#fff" stroke-width="3" opacity=".6"/>${sparkles(4, 25, 75, 20, 80)}`,
    Al2O3: () => shadow + `<g class="i-bob"><path d="M28 30 L72 30 L88 50 L50 88 L12 50Z" fill="#e0245e" stroke="#ff9ab8" stroke-width="2"/><path d="M28 30 L38 50 L50 30 L62 50 L72 30 M12 50 L88 50 M38 50 L50 88 L62 50" stroke="#ff9ab8" stroke-width="1.5" fill="none"/></g>${sparkles(7, 10, 90, 14, 70)}`,
    Fe: () => shadow + `<g transform="rotate(-35 50 52)"><rect x="12" y="45" width="10" height="26" rx="3" transform="translate(0,-6)" fill="#8592a6"/><rect x="20" y="46" width="58" height="9" fill="#aab4c4"/><path d="M78 46 L92 50.5 L78 55Z" fill="#aab4c4"/><rect x="20" y="47" width="58" height="2.5" fill="#e6ecf5"/></g>${sparkles(5, 20, 80, 20, 70)}`,
    Fe2O3: () => shadow + `<g transform="rotate(-35 50 52)"><rect x="12" y="39" width="10" height="26" rx="3" fill="#7a3a1e"/><rect x="20" y="46" width="58" height="9" fill="#b5541c"/><path d="M78 46 L92 50.5 L78 55Z" fill="#b5541c"/><circle cx="32" cy="49" r="4" fill="#8e3b1f"/><circle cx="52" cy="53" r="5" fill="#d0742c"/><circle cx="68" cy="48" r="3.5" fill="#8e3b1f"/></g><g class="i-bob"><path d="M76 8 Q83 18 76 22 Q69 18 76 8Z" fill="#4cc9f0"/></g>`,
    H2O2: () => bottle('#8b5a2b', '#fff', 'H₂O₂') + bubbles({ n: 6, x0: 66, x1: 90, y: 70, h: 40 }),
    NaHCO3: () => shadow + `<rect x="26" y="22" width="48" height="68" rx="4" fill="#ff9f1c"/><path d="M26 22 L34 12 L66 12 L74 22Z" fill="#ffc15c"/><rect x="30" y="38" width="40" height="30" rx="4" fill="#fff"/>${txt(50, 51, 'Bicar-', 10, '#c45f00')}${txt(50, 63, 'bonate', 10, '#c45f00')}${sparkles(4, 20, 80, 10, 40)}`,
    CH3COOH: () => bottle('rgba(240,200,110,.92)', '#8a6b2a', 'Vinaigre') + `<g class="i-sway">${txt(82, 30, '👃', 14)}</g>`,
    CH3COONa: () => shadow + `<path d="M22 36 Q50 22 78 36 Q92 62 78 84 Q50 94 22 84 Q8 62 22 36Z" fill="rgba(120,200,255,.8)" stroke="#fff" stroke-width="2"/><circle cx="62" cy="68" r="7" fill="#c9d3df" stroke="#fff"/><g class="i-pulse">${txt(42, 62, '🔥', 22)}</g>`,
    CaCO3: () => shadow + `<g class="i-bob"><path d="M50 86 L14 54 Q12 22 50 18 Q88 22 86 54Z" fill="#ffd9c2" stroke="#e8a888" stroke-width="2"/><path d="M50 86 L26 32 M50 86 L40 22 M50 86 L60 22 M50 86 L74 32" stroke="#e8a888" stroke-width="2" fill="none"/></g>${sparkles(3, 20, 80, 20, 60)}`,
    CaCl2: () => `<rect x="6" y="64" width="88" height="26" rx="3" fill="#5a5a72"/><path d="M14 77 L30 77 M44 77 L60 77 M74 77 L88 77" stroke="#fff" stroke-width="3"/>${[20, 38, 55, 72, 46].map((x, i) => `<g class="i-bob" style="animation-delay:${i * .25}s"><rect x="${x}" y="${30 + (i % 3) * 10}" width="7" height="7" rx="1.5" fill="#fff"/></g>`).join('')}${txt(50, 20, '❄️', 16)}`,
    Ca: () => metal('#d9c58a', '#a8955a', 'Ca'),
    CH3COO: () => bottle('rgba(250,230,170,.85)', '#c9a23a', 'Acétate'),
    'Ca(CH3COO)2': () => bottle('rgba(235,245,255,.85)', '#9fb4cc', 'Acétate') + sparkles(4, 22, 78, 20, 60),
    AlCl3: () => shadow + `<rect x="32" y="40" width="36" height="50" rx="8" fill="#7ad0f0"/><rect x="36" y="22" width="28" height="22" rx="11" fill="#fff"/>${txt(50, 70, 'Déo', 12)}${sparkles(6, 22, 80, 8, 34)}`,
    C3H8: () => gasTank('#4aa3d8', 'Propane'),
    C2H4: () => shadow + `<g class="i-sway"><path d="M20 30 Q24 82 78 80 Q88 78 86 70 Q44 72 34 28 Q28 20 20 30Z" fill="#ffe14d" stroke="#d4a800" stroke-width="2"/><path d="M24 26 L20 14" stroke="#7a5a10" stroke-width="5" stroke-linecap="round"/><circle cx="46" cy="64" r="2.5" fill="#8a6a10"/><circle cx="60" cy="72" r="2" fill="#8a6a10"/></g>${bubbles({ n: 6, x0: 48, x1: 84, y: 60, h: 48, fill: '#c8f58a' })}`,
    C2H6: () => gasTank('#8b5cf6', 'Éthane'),
    C2H5OH: () => bottle('rgba(150,225,255,.85)', '#3fb5ff', 'Gel mains') + sparkles(5, 14, 86, 14, 80),
    C6H12O6: () => shadow + `<g class="i-sway"><path d="M30 50 L8 34 L12 52 L8 68Z M70 50 L92 34 L88 52 L92 68Z" fill="#ff9ec8"/><circle cx="50" cy="51" r="24" fill="#ff6fb5"/><path d="M34 40 Q50 30 62 46 Q70 60 56 70" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>${sparkles(4, 20, 80, 16, 84)}`,

    'H^+': () => shadow + `<g class="i-sway"><ellipse cx="50" cy="54" rx="34" ry="27" fill="#ffe14d" stroke="#e6b800" stroke-width="2"/><path d="M48 27 Q60 12 74 20 Q62 34 48 27Z" fill="#3fdc8f"/>${txt(50, 60, 'H⁺', 18, '#8a6b00')}</g>`,
    'Mg^2+': () => bottle('rgba(160,220,255,.85)', '#22c97a', 'Eau min.') + bubbles({ n: 5, x0: 36, x1: 64, y: 86, h: 40 }),
    'Ag^+': () => ions('rgba(225,235,250,.8)', 'Ag⁺', '#8592a6'),
    Ag: () => shadow + `<circle cx="50" cy="60" r="25" fill="none" stroke="#dfe5ee" stroke-width="10"/><circle cx="50" cy="60" r="25" fill="none" stroke="#fff" stroke-width="2"/><path d="M38 30 L62 30 L68 38 L50 52 L32 38Z" fill="#bfe9ff" stroke="#fff"/>${sparkles(7, 16, 84, 18, 80)}`,
    Cu: () => shadow + `<path d="M12 70 Q20 40 32 62 T52 62 T72 62 T90 44" stroke="#f08a4b" stroke-width="8" fill="none" stroke-linecap="round"/>${txt(50, 30, 'Cu', 16, '#ffb27d')}${sparkles(4, 15, 85, 40, 75)}`,
    'Cu^2+': () => ions('rgba(60,140,255,.9)', 'Cu²⁺', '#2f6fe0'),
    'Pb^2+': () => ions('rgba(220,225,240,.75)', 'Pb²⁺', '#5c6b8a'),
    'I^-': () => ions('rgba(235,225,255,.75)', 'I⁻', '#7b2cbf'),
    PbI2: () => crystals('#ffd23f', '#d49a00'),
    'Fe^3+': () => ions('rgba(255,180,70,.9)', 'Fe³⁺', '#b5541c'),
    'OH^-': () => shadow + `<g class="i-bob"><rect x="22" y="56" width="56" height="30" rx="14" fill="#ff9ec8" stroke="#fff" stroke-width="2"/>${txt(50, 76, 'savon', 12)}</g>${bubbles({ n: 10, x0: 22, x1: 78, y: 54, h: 40, r: [3, 7] })}`,
    'Fe(OH)3': () => tube('rgba(255,225,170,.8)', '<circle cx="46" cy="70" r="9" fill="#b5541c" opacity=".8"/><circle cx="56" cy="76" r="9" fill="#8e3b1f" opacity=".8"/><circle cx="52" cy="56" r="7" fill="#b5541c" opacity=".6"/>'),
    'Ca^2+': () => shadow + `<path d="M30 20 L34 90 L66 90 L70 20Z" fill="rgba(220,240,255,.45)" stroke="#fff" stroke-width="2"/><path d="M32 40 L34 88 L66 88 L68 40Z" fill="#fff"/><circle cx="44" cy="60" r="2.5" fill="#444"/><circle cx="56" cy="60" r="2.5" fill="#444"/><path d="M44 68 Q50 74 56 68" stroke="#444" stroke-width="2" fill="none"/>${txt(50, 14, 'lait', 12)}`,
    'CH3COO^-': () => bottle('rgba(250,230,170,.85)', '#c9a23a', 'Acétate⁻'),
    'PO4^3-': () => shadow + `<path d="M30 30 L34 90 L66 90 L70 30Z" fill="rgba(80,30,20,.92)" stroke="#fff" stroke-width="2"/><path d="M58 36 L72 6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>${txt(50, 64, 'cola', 13)}${bubbles({ n: 7, x0: 37, x1: 63, y: 84, h: 44 })}`,
    'Ca3(PO4)2': () => shadow + `<g class="i-sway"><path d="M30 72 L70 32" stroke="#fff" stroke-width="15" stroke-linecap="round"/><circle cx="24" cy="68" r="10" fill="#fff"/><circle cx="34" cy="78" r="10" fill="#fff"/><circle cx="66" cy="24" r="10" fill="#fff"/><circle cx="76" cy="34" r="10" fill="#fff"/></g>${sparkles(4, 15, 85, 15, 85)}`,
    'Al^3+': () => ions('rgba(220,235,250,.8)', 'Al³⁺', '#7fa3c7'),
    Zn: () => metal('#8fb8c2', '#5f8792', 'Zn'),
    S: () => crystals('#ffe14d', '#d4a800'),
    SiH4: () => gasTank('#b9a3e8', 'Silane'),
    HF: () => shadow + `<path d="M22 30 L26 88 L74 88 L78 30Z" fill="rgba(220,240,255,.55)" stroke="#fff" stroke-width="2"/><path d="M34 46 Q42 38 50 48 T66 46 M36 62 L46 70 L56 58 L64 68" stroke="#9fb4cc" stroke-width="2.5" fill="none" stroke-linecap="round"/><g class="i-twinkle">${txt(50, 82, '✨', 12)}</g>`,
    H2S: () => shadow + `<g class="i-bob"><ellipse cx="44" cy="62" rx="20" ry="26" fill="#fff8e6" stroke="#e6d6b0" stroke-width="2"/><path d="M30 52 L36 58 L42 50 L48 58 L54 50 L60 58" stroke="#e6d6b0" stroke-width="2" fill="none"/></g>${bubbles({ n: 6, x0: 60, x1: 84, y: 54, h: 40, r: [3, 6], fill: '#d9f07a' })}${txt(78, 24, '🤢', 14)}`,
    FeS2: () => shadow + `<g class="i-bob"><path d="M22 52 L46 40 L70 52 L46 64Z" fill="#ffe98a"/><path d="M22 52 L46 64 L46 88 L22 76Z" fill="#e6c13a"/><path d="M46 64 L70 52 L70 76 L46 88Z" fill="#c49a1e"/><path d="M56 30 L70 23 L84 30 L70 37Z" fill="#ffe98a"/><path d="M56 30 L70 37 L70 51 L56 44Z" fill="#e6c13a"/><path d="M70 37 L84 30 L84 44 L70 51Z" fill="#c49a1e"/></g>${sparkles(6, 16, 88, 14, 70)}`,
    SiO2: () => shadow + [[34, 88, 14, 54, '#f2ecff'], [54, 88, 16, 66, '#e9dcff'], [72, 88, 12, 42, '#f7f2ff']].map(([x, y, w, h, c]) =>
      `<path d="M${x - w / 2} ${y} L${x - w / 2} ${y - h + 10} L${x} ${y - h} L${x + w / 2} ${y - h + 10} L${x + w / 2} ${y}Z" fill="${c}" stroke="#b9a3e8" stroke-width="1.5"/><path d="M${x} ${y - h} L${x} ${y}" stroke="#fff" stroke-width="2"/>`).join('') + sparkles(6, 18, 84, 16, 70),
    NaF: () => shadow + `<g class="i-sway"><rect x="20" y="52" width="60" height="22" rx="8" fill="#fff" stroke="#c9d3df" stroke-width="2"/><rect x="70" y="56" width="16" height="14" rx="3" fill="#3fb5ff"/><path d="M24 50 Q34 34 44 46 Q52 30 62 44" stroke="#7fd4ff" stroke-width="7" fill="none" stroke-linecap="round"/></g>${txt(40, 68, 'NaF', 10, '#3fb5ff')}`,
    CaF2: () => shadow + `<g class="i-bob"><path d="M24 50 L50 36 L76 50 L50 64Z" fill="#d6b8ff"/><path d="M24 50 L50 64 L50 90 L24 76Z" fill="#a874ff"/><path d="M50 64 L76 50 L76 76 L50 90Z" fill="#7d48e0"/></g>${sparkles(6, 14, 86, 14, 70)}`,
    Ag2S: () => shadow + `<circle cx="50" cy="60" r="25" fill="none" stroke="#5a5566" stroke-width="10"/><circle cx="50" cy="60" r="25" fill="none" stroke="#8a8596" stroke-width="2"/><path d="M38 30 L62 30 L68 38 L50 52 L32 38Z" fill="#bfe9ff" stroke="#fff"/><g class="i-sway">${txt(80, 28, '🧽', 16)}</g>`,
    SO2: () => shadow + `<path d="M20 90 L38 52 L50 62 L62 46 L80 90Z" fill="#8a7d70"/><path d="M45 58 L50 50 L55 58Z" fill="#ffb347"/>${bubbles({ n: 7, x0: 42, x1: 58, y: 48, h: 40, r: [4, 8], fill: '#f4f0b8' })}${txt(74, 26, 'SO₂', 12, '#8a7d70')}`,
    'Zn^2+': () => shadow + `<rect x="28" y="30" width="44" height="60" rx="11" fill="#fff" stroke="#c9d3df" stroke-width="2"/><rect x="32" y="16" width="36" height="16" rx="5" fill="#ff9f1c"/>${txt(50, 56, 'crème', 11, '#c45f00')}${txt(50, 70, 'au zinc', 11, '#c45f00')}`,
    /* ---------- les produits du Labo ---------- */
    NO: () => `<rect width="100" height="100" rx="12" fill="#2a2156"/><path class="i-twinkle" d="M58 6 L36 48 L52 48 L40 92 L70 40 L54 40 L66 6Z" fill="#fff6c4" stroke="#ffd23f" stroke-width="2"/>${txt(22, 86, 'NO', 13, '#bfe3ff')}`,
    F2: () => shadow + `<circle cx="50" cy="52" r="30" fill="rgba(200,255,220,.45)" stroke="#8af0c8" stroke-width="2"/>${bubbles({ n: 8, x0: 30, x1: 70, y: 76, h: 46, r: [3, 6], fill: '#b6f7da' })}${txt(50, 58, 'F₂', 16, '#0c4a36')}<g class="i-sway">${txt(82, 22, '⚠️', 14)}</g>`,
    NH4Cl: () => shadow + `<path d="M28 86 L32 40 L68 40 L72 86Z" fill="rgba(220,240,255,.5)" stroke="#fff" stroke-width="2"/>${Scenes.kit.puffs({ n: 4, x0: 36, x1: 64, y: 40, h: 30, r: [8, 12], fill: 'rgba(255,255,255,.9)' })}${txt(50, 74, 'fumée', 10, '#6b6390')}`,
    CuO: () => powder('#2b2b2b', '#55555f'),
    ZnO: () => shadow + `<rect x="30" y="30" width="40" height="60" rx="10" fill="#fff" stroke="#c9d3df" stroke-width="2"/><rect x="34" y="18" width="32" height="14" rx="5" fill="#3fb5ff"/>${txt(50, 58, '☀️', 16)}${txt(50, 78, 'SPF 50', 9, '#3fb5ff')}`,
    Na2O: () => powder('#ece6f2', '#c7bcd6'),
    CaO: () => powder('#ffffff', '#d9d0bd', `<g class="i-pulse">${txt(76, 30, '🔥', 12)}</g>`),
    'Ca(OH)2': () => shadow + `<path d="M22 90 L22 44 L78 44 L78 90Z" fill="#f4f4f6" stroke="#c9c9d2" stroke-width="2"/><path d="M22 44 Q50 34 78 44" fill="#fff" stroke="#c9c9d2" stroke-width="2"/><path d="M60 40 L84 14" stroke="#8a5a3c" stroke-width="5" stroke-linecap="round"/><path d="M50 40 L60 40 L58 46 L50 46Z" fill="#aab4c4"/>${txt(50, 72, 'chaux', 11, '#8a8596')}`,
    'Mg(OH)2': () => bottle('rgba(250,250,252,.95)', '#3fb5ff', 'Magnésie', '#3f7bff'),
    NaOH: () => bottle('rgba(235,245,255,.9)', '#ff9f1c', '⚠️ Soude', '#c45f00'),
    Si: () => shadow + `<g class="i-bob"><rect x="24" y="30" width="52" height="52" rx="6" fill="#4a5a7a"/><rect x="32" y="38" width="36" height="36" rx="3" fill="#6a7fa8"/>${[0, 1, 2, 3].map(k => `<rect x="${30 + k * 12}" y="22" width="4" height="8" fill="#cdb68c"/><rect x="${30 + k * 12}" y="82" width="4" height="8" fill="#cdb68c"/>`).join('')}${txt(50, 61, 'Si', 13)}</g>`,
    P: () => shadow + `<g class="i-sway"><rect x="47" y="34" width="6" height="56" rx="2" fill="#e8c39a"/><ellipse cx="50" cy="30" rx="8" ry="11" fill="#e0245e"/></g><g class="i-twinkle">${flame(50, 22, .5, '#ff9f1c', '#fff6c4')}</g>`,
    P2O5: () => powder('#ffffff', '#d6e8c0', sparkles(3, 30, 70, 30, 70)),
    FeCl3: () => bottle('rgba(255,200,70,.92)', '#b5541c', 'FeCl₃', '#b5541c'),
    FeCl2: () => bottle('rgba(190,235,180,.9)', '#6a9a5a', 'FeCl₂', '#3f7a3a'),
    CuCl2: () => bottle('rgba(70,180,200,.9)', '#2f6fe0', 'CuCl₂', '#1f5fa0'),
    ZnCl2: () => bottle('rgba(235,245,255,.9)', '#5fd0d6', 'Soudure', '#2a8a90'),
    FeS: () => shadow + `<g class="i-bob"><path d="M20 80 L30 50 L56 42 L72 56 L66 84Z" fill="#3b3b4f"/><path d="M30 50 L56 42 L52 56Z" fill="#5a5a6e"/><path d="M56 42 L72 56 L60 60Z" fill="#4a4a5c"/></g>${txt(78, 30, '🧲✖', 12, '#8e3b1f')}`,
    ZnS: () => shadow + `<circle class="i-pulse" cx="50" cy="56" r="30" fill="rgba(170,255,150,.35)"/><circle cx="50" cy="56" r="22" fill="#fff" stroke="#c9d3df" stroke-width="3"/><path d="M50 56 L50 40 M50 56 L62 62" stroke="#3a2556" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="56" r="2.5" fill="#3a2556"/>${[0, 1, 2, 3].map(k => `<circle cx="${50 + 17 * Math.cos(k * Math.PI / 2)}" cy="${56 + 17 * Math.sin(k * Math.PI / 2)}" r="2.5" fill="#7dff6a"/>`).join('')}`,
    Na2CO3: () => crystals('#ffffff', '#b8c8d8'),
    SiF4: () => shadow + `<path d="M20 86 L20 30 L80 30 L80 86Z" fill="rgba(200,230,255,.45)" stroke="#9fb4cc" stroke-width="2"/><path d="M34 44 L42 56 L50 44 L58 56 L66 44 M40 70 Q50 62 60 70" stroke="#ffffff" stroke-width="3" fill="none" stroke-linecap="round"/>${sparkles(5, 24, 76, 34, 80)}`,
  };

  const I = (name, where) => ({ name, where });
  const info = {
    C: I('Charbon (carbone)', 'Le charbon de bois, la mine des crayons… et même les diamants !'),
    O2: I('Dioxygène', 'Environ un cinquième de l\'air que tu respires.'),
    H2: I('Dihydrogène', 'Le gaz le plus léger : il propulse des fusées.'),
    N2: I('Diazote', 'Presque 4/5 de l\'air autour de toi !'),
    CO2: I('Dioxyde de carbone', 'Les bulles des sodas et l\'air que tu expires.'),
    H2O: I('Eau', 'Océans, nuages, pluie… et plus de la moitié de ton corps.'),
    Na: I('Sodium', 'Dans les lampadaires à lumière orange.'),
    Cl2: I('Dichlore', 'Ses composés désinfectent l\'eau des piscines.'),
    NaCl: I('Sel de table', 'Dans la mer, les mines de sel et ta salière.'),
    Mg: I('Magnésium', 'Feux d\'artifice et jantes légères.'),
    MgO: I('Oxyde de magnésium', 'Une poudre blanche utilisée dans des médicaments contre les brûlures d\'estomac.'),
    NH3: I('Ammoniac', 'Il sert à fabriquer des engrais et des produits ménagers.'),
    HCl: I('Acide chlorhydrique', 'Ton estomac en fabrique pour digérer !'),
    MgCl2: I('Chlorure de magnésium', 'Le « nigari » qui fait cailler le tofu.'),
    CH4: I('Méthane', 'Le gaz de ville… et les rots des vaches.'),
    Al: I('Aluminium', 'Canettes, papier alu, avions.'),
    Al2O3: I('Oxyde d\'aluminium', 'Les rubis et les saphirs en sont faits !'),
    Fe: I('Fer', 'Clous, ponts, et aussi dans ton sang.'),
    Fe2O3: I('Rouille', 'Sur les vieux clous, et dans le sol rouge de la planète Mars.'),
    H2O2: I('Eau oxygénée', 'Dans la trousse à pharmacie.'),
    NaHCO3: I('Bicarbonate de soude', 'Dans la levure chimique et pour nettoyer.'),
    CH3COOH: I('Acide acétique (vinaigre)', 'Dans la vinaigrette et les cornichons.'),
    CH3COONa: I('Acétate de sodium', 'Dans les chaufferettes de poche réutilisables.'),
    CaCO3: I('Carbonate de calcium (calcaire)', 'Coquillages, craie, falaises, marbre.'),
    CaCl2: I('Chlorure de calcium', 'On le répand sur les routes contre le verglas.'),
    Ca: I('Calcium', 'Un métal ; ses composés construisent tes os.'),
    CH3COO: I('Acétate', 'Le morceau du vinaigre qui reste quand il perd un H.'),
    'Ca(CH3COO)2': I('Acétate de calcium', 'Ce qui reste, dissous dans l\'eau, quand le vinaigre a mangé le calcaire.'),
    AlCl3: I('Chlorure d\'aluminium', 'Dans certains anti-transpirants.'),
    C3H8: I('Propane', 'Bouteilles de camping et barbecues à gaz.'),
    C2H4: I('Éthylène', 'Les fruits qui mûrissent en dégagent.'),
    C2H6: I('Éthane', 'Dans le gaz naturel, avec le méthane.'),
    C2H5OH: I('Éthanol', 'Gel désinfectant pour les mains, carburants.'),
    C6H12O6: I('Glucose (sucre)', 'Fruits, miel, bonbons.'),
    'H^+': I('Ion hydrogène', 'Ce qui rend le citron et les acides… acides !'),
    'Mg^2+': I('Ion magnésium', 'Écrit sur l\'étiquette des eaux minérales.'),
    'Ag^+': I('Ion argent', 'Dans certains pansements antibactériens.'),
    Ag: I('Argent', 'Bijoux, couverts et miroirs.'),
    Cu: I('Cuivre', 'Fils électriques et casseroles.'),
    'Cu^2+': I('Ion cuivre', 'La « bouillie bordelaise » bleue des jardiniers.'),
    'Pb^2+': I('Ion plomb', 'Toxique ! Réservé au laboratoire.'),
    'I^-': I('Ion iodure', 'Dans le sel iodé.'),
    PbI2: I('Iodure de plomb', 'Les paillettes jaunes de la « pluie d\'or » (toxique, à regarder seulement).'),
    'Fe^3+': I('Ion fer III', 'Il donne une couleur jaune-orange à l\'eau.'),
    'OH^-': I('Ion hydroxyde', 'Dans les savons et les déboucheurs.'),
    'Fe(OH)3': I('Hydroxyde de fer', 'Les dépôts orangés de certaines rivières.'),
    'Ca^2+': I('Ion calcium', 'Dans le lait et le fromage.'),
    'CH3COO^-': I('Ion acétate', 'Le vinaigre qui a donné son H⁺.'),
    'PO4^3-': I('Ion phosphate', 'Ses cousins sont dans le cola et les engrais.'),
    'Ca3(PO4)2': I('Phosphate de calcium', 'Tes os et tes dents.'),
    'Al^3+': I('Ion aluminium', 'Il aide à clarifier l\'eau des stations de traitement.'),
    Zn: I('Zinc', 'Gouttières et piles.'),
    S: I('Soufre', 'De beaux cristaux jaunes près des volcans.'),
    SiH4: I('Silane', 'Un gaz qui s\'enflamme tout seul à l\'air ; on s\'en sert pour fabriquer les puces électroniques.'),
    HF: I('Fluorure d\'hydrogène', 'Dissous dans l\'eau, il grave le verre (très dangereux, réservé aux pros !).'),
    H2S: I('Sulfure d\'hydrogène', 'L\'odeur d\'œuf pourri des volcans et des sources chaudes.'),
    FeS2: I('Pyrite (« l\'or des fous »)', 'Des cubes dorés qu\'on trouve dans les roches.'),
    SiO2: I('Silice (quartz)', 'Le sable, le quartz, l\'améthyste… et le verre.'),
    NaF: I('Fluorure de sodium', 'Dans le dentifrice, pour protéger les dents.'),
    CaF2: I('Fluorine', 'Une pierre aux couleurs vives, souvent violette.'),
    Ag2S: I('Sulfure d\'argent', 'La couche noire sur les vieux bijoux en argent.'),
    SO2: I('Dioxyde de soufre', 'Il sort des volcans ; dans l\'air, il peut former des pluies acides.'),
    NO: I('Monoxyde d\'azote', 'Il naît dans les éclairs et les moteurs chauds.'),
    F2: I('Difluor', 'Un gaz jaune pâle, le plus réactif de tous !'),
    NH4Cl: I('Chlorure d\'ammonium', 'Dans les bonbons salés nordiques (salmiak) et les piles.'),
    CuO: I('Oxyde de cuivre', 'La poudre noire qui recouvre le cuivre chauffé.'),
    ZnO: I('Oxyde de zinc', 'La crème solaire blanche et les pommades.'),
    Na2O: I('Oxyde de sodium', 'Un ingrédient du verre.'),
    CaO: I('Chaux vive', 'Elle chauffe très fort quand on y verse de l\'eau.'),
    'Ca(OH)2': I('Chaux éteinte', 'Le mortier des maçons et l\'eau de chaux.'),
    'Mg(OH)2': I('Hydroxyde de magnésium', 'Le « lait de magnésie » contre les maux de ventre.'),
    NaOH: I('Soude', 'Dans les déboucheurs et pour fabriquer le savon (très corrosive !).'),
    Si: I('Silicium', 'Le cœur des puces électroniques et des panneaux solaires.'),
    P: I('Phosphore', 'Sur le grattoir des boîtes d\'allumettes.'),
    P2O5: I('Oxyde de phosphore', 'Une poudre blanche qui avale l\'eau de l\'air.'),
    FeCl3: I('Chlorure de fer', 'Il sert à graver les circuits électroniques et à nettoyer l\'eau.'),
    FeCl2: I('Chlorure de fer II', 'Un liquide vert pâle.'),
    CuCl2: I('Chlorure de cuivre', 'Il colore les flammes en bleu-vert dans les feux d\'artifice.'),
    ZnCl2: I('Chlorure de zinc', 'Il aide à souder les métaux.'),
    FeS: I('Sulfure de fer', 'Une pierre noire que l\'aimant n\'attire plus.'),
    ZnS: I('Sulfure de zinc', 'Il brille dans le noir sur les aiguilles des vieux réveils.'),
    Na2CO3: I('Carbonate de sodium', 'Les « cristaux de soude » pour le ménage et le verre.'),
    SiF4: I('Tétrafluorure de silicium', 'Le gaz qui s\'échappe quand on grave le verre.'),
    'Zn^2+': I('Ion zinc', 'Dans des crèmes pour la peau.'),
  };

  const art = f => `<svg class="art" viewBox="0 0 100 100" font-family="Fredoka, sans-serif" aria-hidden="true">${ART[f] ? ART[f]() : ''}</svg>`;
  /* ---------- noms de chimiste, découpés en morceaux à décoder ---------- */
  const CODES = {
    O2: 'di|oxygène', N2: 'di|azote', H2: 'di|hydrogène', Cl2: 'di|chlore',
    H2O: 'oxyde| de |di|hydrogène', CO2: 'di|oxyde| de |carbone', NH3: 'tri|hydrure| d’|azote',
    CH4: 'tétra|hydrure| de |carbone', H2O2: 'di|oxyde| de |di|hydrogène',
    C2H4: 'tétra|hydrure| de |di|carbone', C2H6: 'hexa|hydrure| de |di|carbone', C3H8: 'octa|hydrure| de |tri|carbone',
    NaCl: 'chlorure| de |sodium', MgO: 'oxyde| de |magnésium', HCl: 'chlorure| d’|hydrogène',
    MgCl2: 'di|chlorure| de |magnésium', CaCl2: 'di|chlorure| de |calcium', AlCl3: 'tri|chlorure| d’|aluminium',
    SiH4: 'tétra|hydrure| de |silicium', HF: 'fluorure| d’|hydrogène', H2S: 'sulfure| de |di|hydrogène',
    SiO2: 'di|oxyde| de |silicium', SO2: 'di|oxyde| de |soufre', FeS2: 'di|sulfure| de |fer',
    NaF: 'fluorure| de |sodium', CaF2: 'di|fluorure| de |calcium', Ag2S: 'sulfure| de |di|argent',
    NO: 'mon|oxyde| d’|azote', CuO: 'oxyde| de |cuivre', ZnO: 'oxyde| de |zinc',
    Na2O: 'oxyde| de |di|sodium', CaO: 'oxyde| de |calcium', FeCl3: 'tri|chlorure| de |fer', FeCl2: 'di|chlorure| de |fer',
    CuCl2: 'di|chlorure| de |cuivre', ZnCl2: 'di|chlorure| de |zinc', FeS: 'sulfure| de |fer', ZnS: 'sulfure| de |zinc',
    P2O5: 'penta|oxyde| de |di|phosphore', SiF4: 'tétra|fluorure| de |silicium', F2: 'di|fluor',
    Al2O3: 'tri|oxyde| de |di|aluminium', Fe2O3: 'tri|oxyde| de |di|fer', PbI2: 'di|iodure| de |plomb',
  };
  const PREFIX = { mon: 1, penta: 5, di: 2, tri: 3, 'tétra': 4, hexa: 6, octa: 8 };
  const ROOT = {
    'hydrogène': 'H', hydrure: 'H', 'oxygène': 'O', oxyde: 'O', azote: 'N', carbone: 'C', chlore: 'Cl', chlorure: 'Cl', iodure: 'I',
    sodium: 'Na', 'magnésium': 'Mg', calcium: 'Ca', aluminium: 'Al', fer: 'Fe', plomb: 'Pb',
    silicium: 'Si', fluorure: 'F', fluor: 'F', cuivre: 'Cu', zinc: 'Zn', phosphore: 'P', soufre: 'S', sulfure: 'S', argent: 'Ag',
  };
  // open = true : les morceaux sont déjà décodés ; sinon on les touche
  function code(f, open = false) {
    if (!CODES[f]) return '';
    return `<span class="code">` + CODES[f].split('|').map(t => {
      const n = PREFIX[t], el = ROOT[t];
      if (!n && !el) return `<span class="glue">${t.trim()}</span>`;
      return `<button type="button" class="tok ${n ? 'num' : 'root'}${open ? ' open' : ''}" ${el ? `data-el="${el}"` : ''}>
        <span>${t}</span><small>${n ? '× ' + n : el}</small></button>`;
    }).join('') + `</span>`;
  }
  const codeText = f => (CODES[f] || '').replace(/\|/g, '');

  window.Compounds = { art, info, code, codeText, has: f => !!ART[f] };
})();
