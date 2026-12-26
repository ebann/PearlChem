/* ArchiPerles — L'Atelier des Perles, sur le moteur Archipel (moteur/).
   Ici : les décors de l'archipel, la mascotte Pearlie, le Labo des Perles et le coffret.
   La chimie (perles, bijoux, atomes et les trois types d'exercices) est dans chimie.js. */
(() => {
  'use strict';
  const { ELEMENTS, ATOM_INFO, atomKey, atomSVG, atomParts, atomLabel, beadIcon, parseSpecies, formulaHTML, formulaText, zOf, chargeLabel, notation, makeSpecies } = window.Chimie;
  const { loop, sparkle, tree } = Archipel.svg;
  const LEVELS = window.LEVELS, ISLANDS = window.ISLANDS;
  let A;                       // le moteur, une fois créé
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // ce que le jeu garde en plus des étoiles : les atomes fabriqués, les réactions du labo, les mélanges essayés
  const SAVE_EXTRA = () => ({ atoms: {}, lab: {}, tried: {} });
  let save = null;             // la sauvegarde du moteur (A.save)
  const UNLOCK_ALL = /[?&]all\b/.test(location.search);

  /* =========================================================
     LE COFFRET ET LE LABO : ce qu'on peut découvrir
     ========================================================= */
  const compoundsOf = q => q.type === 'build' ? [q.formula] : q.type === 'atom' ? [] : [...q.r, ...q.p];
  /* ---------- le Labo : chaque réaction devient une question d'équilibrage ---------- */
  const rxKey = (r, p) => [...r].sort().join('+') + '>' + [...p].sort().join('+');
  const ISLAND_EQ = LEVELS.flatMap(l => l.questions.filter(q => q.type === 'eq'));
  const LAB_Q = window.LAB.REACTIONS.map(x => {
    const key = rxKey(x.r, x.p), twin = ISLAND_EQ.find(q => rxKey(q.r, q.p) === key);
    return { id: 'lab:' + key, key, rkey: [...x.r].sort().join('+'), type: 'eq', lab: true, heat: x.heat, r: x.r, p: x.p, sol: x.sol,
      name: x.name || twin.name, fact: x.fact || twin.fact,
      scene: x.scene && x.scene.type === 'lab' ? { tag: x.p.filter(f => f !== 'H2O' || x.p.length === 1).map(formulaText).join(' + '), ...x.scene } : x.scene || twin.scene };
  });
  // les ingrédients : les atomes découverts (en corps pur : O -> O₂…) et les molécules du coffret
  const PURE = { H: 'H2', O: 'O2', N: 'N2', Cl: 'Cl2', F: 'F2' };
  const LAB_ALL = [...new Set(LAB_Q.flatMap(q => [...q.r, ...q.p]))];
  function labShelf() {
    const set = new Set();
    if (UNLOCK_ALL) LAB_ALL.forEach(f => set.add(f));
    Object.keys(save.atoms).forEach(k => { const el = ATOM_INFO[k] && ATOM_INFO[k].el; if (el) set.add(PURE[el] || el); });
    Object.keys(save.collection).forEach(f => { if (!f.includes('^')) set.add(f); });
    return set;
  }
  const labPossible = (shelf = labShelf()) => LAB_Q.filter(q => q.r.every(f => shelf.has(f)));

  const ALL_COMPOUNDS = [...new Set([...LEVELS.flatMap(l => l.questions.flatMap(compoundsOf)), ...LAB_ALL])];
  // le coffret range aussi les atomes (et ions) fabriqués, et les réactions réussies
  const ALL_ATOMS = Object.keys(ATOM_INFO);
  const ALL_REACTIONS = LEVELS.flatMap(l => l.questions.filter(q => q.type === 'eq'));
  const COLLECTABLE = ALL_COMPOUNDS.length + ALL_ATOMS.length + ALL_REACTIONS.length + LAB_Q.length;
  const collected = () => ALL_COMPOUNDS.filter(f => save.collection[f]).length + ALL_ATOMS.filter(k => save.atoms[k]).length + ALL_REACTIONS.filter(q => save.stars[q.id]).length + LAB_Q.filter(q => save.lab[q.key]).length;

  // le Labo joue ses réactions comme une étape à une seule question
  const LAB_ISLAND = { id: 'labo', name: 'Le Labo des Perles', short: 'Labo', emoji: '🧪', color: '#ff6fb5', land: '#ffd6ec' };
  const LAB_LEVEL = { id: 'labo', kind: 'reac', icon: '🧪', title: 'Le Labo', island: LAB_ISLAND, color: LAB_ISLAND.color, questions: [] };
  function startLab(q) {
    A.play(q, {
      lab: true, level: LAB_LEVEL, label: '<span class="lbl">🧪 </span>Le Labo des Perles',
      back: () => A.goRoom('labo'), replay: () => startLab(q), backIcon: '🧪', backTitle: 'Retour au labo',
      record(stars) { this.firstLab = !save.lab[q.key]; save.lab[q.key] = Math.max(save.lab[q.key] || 0, stars); },
    });
  }

  /* =========================================================
     LA CARTE : places des îles, décors, chemins
     ========================================================= */
  const MAP = {
    wide: { w: 1000, h: 640, R: 84, pos: { air: [170, 450], carbone: [330, 175], metaux: [480, 470], vivant: [620, 160], acides: [790, 440], cristaux: [880, 170], labo: [590, 345] } },
    tall: { w: 600, h: 1100, R: 96, pos: { air: [160, 960], metaux: [440, 820], carbone: [160, 650], acides: [455, 470], vivant: [160, 340], cristaux: [440, 160], labo: [295, 592] } },
  };

  // les décors animés de chaque île (dessinés pour un rayon de 100)
  const DECOR = {
    // le Labo : un grand ballon rose qui bouillonne sur son brûleur, entouré d'éprouvettes
    labo: () => `<ellipse cx="0" cy="40" rx="62" ry="14" fill="#f2c6e0"/>
      <rect x="-30" y="22" width="60" height="8" rx="3" fill="#9aa5b5"/><rect x="-6" y="30" width="12" height="16" rx="3" fill="#7f8fb0"/>
      <g transform="translate(0 30)"><path d="M0 0 C-8 -3 -8 -15 0 -26 C8 -15 8 -3 0 0Z" fill="#ff9f1c">${loop('opacity', '1;.6;1', .6)}</path><path d="M0 0 C-4 -2 -4 -9 0 -16 C4 -9 4 -2 0 0Z" fill="#fff6c4"/></g>
      <path d="M-11 -62 L-11 -34 A34 34 0 1 0 11 -34 L11 -62Z" fill="rgba(255,255,255,.55)" stroke="#fff" stroke-width="4"/>
      <path d="M-30 -14 A33 33 0 0 0 30 -14 A34 34 0 0 1 -30 -14Z" fill="#ff6fb5"/><path d="M-31 -16 A33 33 0 1 0 31 -16Z" fill="#ff6fb5"/>
      <ellipse cx="-14" cy="-26" rx="6" ry="9" fill="#fff" opacity=".6"/>
      <ellipse cx="-8" cy="-4" rx="3" ry="4.2" fill="#3a1d4d"/><ellipse cx="8" cy="-4" rx="3" ry="4.2" fill="#3a1d4d"/><path d="M-5 5 Q0 9 5 5" stroke="#3a1d4d" stroke-width="2.2" fill="none" stroke-linecap="round"/>
      <rect x="-14" y="-68" width="28" height="7" rx="3" fill="#c77dff"/>
      ${[-4, 3, -1].map((x, k) => `<circle cx="${x}" cy="-70" r="${5 - k}" fill="#ffd6ec" stroke="#fff">${loop('cy', '-70;-104', 1.6, k * .5)}${loop('opacity', '1;0', 1.6, k * .5)}</circle>`).join('')}
      ${[['#3fb5ff', -58], ['#a8e05f', -46], ['#ffd23f', 46], ['#c77dff', 58]].map(([c, x], k) => `<g transform="translate(${x} 18)"><rect x="-5" y="-34" width="10" height="34" rx="5" fill="rgba(255,255,255,.7)" stroke="#fff" stroke-width="2"/><rect x="-4" y="-16" width="8" height="15" rx="4" fill="${c}"/>${sparkle(0, -40, k * .4, '#fff')}</g>`).join('')}`,
    air: () => `<ellipse cx="0" cy="18" rx="50" ry="22" fill="#5cc8ff"/><ellipse cx="-12" cy="13" rx="18" ry="5" fill="#d4f5ff">${loop('opacity', '.9;.2;.9', 3)}</ellipse>
      ${tree(-66, 2, .8, 0)}${tree(66, 8, .75, 1)}
      <g><animateTransform attributeName="transform" type="translate" values="-10 0;10 0;-10 0" dur="7s" repeatCount="indefinite"/>
        <g transform="translate(-14 -74)"><circle cx="-14" r="13" fill="#fff"/><circle cx="2" cy="-7" r="16" fill="#fff"/><circle cx="18" r="12" fill="#fff"/><rect x="-14" width="32" height="10" fill="#fff"/></g>
        ${[-24, -12, 0].map((x, k) => `<circle cx="${x}" cy="-60" r="2.4" fill="#4fb0ff">${loop('cy', '-60;-20', 1.2, k * .4)}${loop('opacity', '1;0', 1.2, k * .4)}</circle>`).join('')}
      </g>`,
    carbone: () => `<g transform="translate(-50 4)">
        <rect x="-15" y="-24" width="30" height="46" rx="13" fill="#3f7bff"/><rect x="-11" y="-20" width="6" height="34" rx="3" fill="#fff" opacity=".35"/>
        <rect x="-15" y="-2" width="30" height="10" fill="#ffd23f"/><text y="6" text-anchor="middle" font-size="8" font-weight="700" font-family="Fredoka, sans-serif" fill="#3b3b4f">GAZ</text>
        <rect x="-8" y="-32" width="16" height="9" rx="3" fill="#7f8fb0"/><rect x="-3" y="-38" width="6" height="7" rx="1" fill="#5c6178"/><rect x="2" y="-36" width="9" height="3" rx="1.5" fill="#ff7a3d"/>
        <rect x="-13" y="20" width="26" height="5" rx="2" fill="#2c5fd6"/>
        ${sparkle(16, -30, .4, '#fff')}
      </g>
      <g transform="translate(6 22)">
        <rect x="-26" y="-6" width="52" height="11" rx="5" fill="#8a5a3c" transform="rotate(14)"/><rect x="-26" y="-6" width="52" height="11" rx="5" fill="#a06c3f" transform="rotate(-14)"/>
        <path d="M-16 -4 C-20 -24 -6 -30 0 -48 C6 -30 20 -24 16 -4Z" fill="#ff7a3d">${loop('d', 'M-16 -4 C-20 -24 -6 -30 0 -48 C6 -30 20 -24 16 -4Z;M-16 -4 C-22 -22 -4 -34 2 -52 C8 -30 22 -24 16 -4Z;M-16 -4 C-20 -24 -6 -30 0 -48 C6 -30 20 -24 16 -4Z', .6)}</path>
        <path d="M-8 -4 C-10 -16 -2 -20 0 -32 C2 -20 10 -16 8 -4Z" fill="#ffd23f">${loop('d', 'M-8 -4 C-10 -16 -2 -20 0 -32 C2 -20 10 -16 8 -4Z;M-8 -4 C-11 -14 -1 -22 1 -35 C3 -20 11 -16 8 -4Z;M-8 -4 C-10 -16 -2 -20 0 -32 C2 -20 10 -16 8 -4Z', .45)}</path>
        ${[0, 1, 2].map(k => `<circle cx="${-2 + k * 3}" cy="-54" r="7" fill="#d9d3e6" opacity="0">${loop('cy', '-54;-110', 3, k)}${loop('r', '6;16', 3, k)}${loop('opacity', '.8;0', 3, k)}</circle>`).join('')}
      </g>
      <g transform="translate(50 26)"><circle cx="-8" cy="4" r="8" fill="#2f2f3d"/><circle cx="6" cy="5" r="7" fill="#3b3b4f"/><circle cx="-1" cy="-5" r="7" fill="#45455a"/><circle cx="-3" cy="-7" r="2" fill="#7a7a92"/></g>
      <g transform="translate(52 -22)"><path d="M-10 -4 L-5 -11 L5 -11 L10 -4 L0 9Z" fill="#c6f4ff" stroke="#7fdcff" stroke-width="1.5"/><path d="M-10 -4 H10 M-5 -11 L0 -4 L5 -11 M0 -4 V9" stroke="#7fdcff" stroke-width="1" fill="none"/></g>
      ${sparkle(64, -32, .2, '#fff')}${sparkle(40, -30, 1.1, '#fff')}
      <g transform="translate(-24 40) rotate(-20)"><rect x="-22" y="-4" width="36" height="8" fill="#ffd23f"/><rect x="14" y="-4" width="6" height="8" fill="#ff8fc0"/><path d="M-22 -4 L-30 0 L-22 4Z" fill="#f3d2a2"/><path d="M-27 -1.5 L-30 0 L-27 1.5Z" fill="#3b3b4f"/></g>`,
    metaux: () => `
      <g transform="translate(-50 2)">
        ${[0, 1, 2].map(k => `<circle cx="16" cy="-50" r="6" fill="#cfd3e0" opacity="0">${loop('cy', '-50;-100', 3.2, k * 1.05)}${loop('r', '5;15', 3.2, k * 1.05)}${loop('opacity', '.85;0', 3.2, k * 1.05)}</circle>`).join('')}
        <rect x="11" y="-50" width="10" height="34" fill="#5c6178"/><rect x="11" y="-44" width="10" height="4" fill="#ff7a3d"/>
        <rect x="-22" y="-14" width="50" height="40" fill="#8a8fa8"/>
        <path d="M-22 -14 V-28 L-9 -14 V-28 L4 -14 V-28 L17 -14 V-28 L28 -14Z" fill="#6f7590"/>
        <rect x="-15" y="-4" width="10" height="10" rx="2" fill="#ffb347">${loop('fill', '#ffb347;#ff7a3d;#ffd23f;#ffb347', 1.2)}</rect>
        <rect x="3" y="-4" width="10" height="10" rx="2" fill="#ffd23f">${loop('fill', '#ffd23f;#ffb347;#ff7a3d;#ffd23f', 1.4)}</rect>
        <path d="M-4 26 V12 Q3 6 10 12 V26Z" fill="#4a4f63"/>
      </g>
      <g transform="translate(46 -26)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="6s" repeatCount="indefinite"/>
        ${[...Array(8)].map((_, k) => `<rect x="-3" y="-18" width="6" height="7" rx="1" fill="#c4932c" transform="rotate(${k * 45})"/>`).join('')}
        <circle r="13" fill="#ffd23f" stroke="#c4932c" stroke-width="2"/><circle r="4" fill="#c4932c"/></g></g>
      <g transform="translate(66 -6)"><g><animateTransform attributeName="transform" type="rotate" from="0" to="-360" dur="3.7s" repeatCount="indefinite"/>
        ${[...Array(6)].map((_, k) => `<rect x="-3" y="-13" width="6" height="7" rx="1" fill="#8f97ab" transform="rotate(${k * 60})"/>`).join('')}
        <circle r="8" fill="#d5dde8" stroke="#8f97ab" stroke-width="2"/><circle r="3" fill="#8f97ab"/></g></g>
      <g transform="translate(24 28)">
        <path d="M-16 -8 H14 Q14 -2 6 -1 V4 H12 V8 H-10 V4 H-4 V-1 Q-14 -2 -22 -8Z" fill="#4a4f63"/>
        <rect x="-8" y="-11" width="12" height="4" rx="1" fill="#ff7a3d">${loop('fill', '#ff7a3d;#ffd23f;#ff7a3d', 1)}</rect>
        <g transform="translate(18 -14)"><g><animateTransform attributeName="transform" type="rotate" values="55;7;55" keyTimes="0;.3;1" dur="1s" repeatCount="indefinite"/>
          <rect x="-26" y="-2" width="24" height="4" rx="2" fill="#a06c3f"/><rect x="-32" y="-7" width="10" height="14" rx="2" fill="#7f8fb0"/></g></g>
        ${[[-14, -20], [-4, -24], [6, -18], [-20, -12]].map(([x, y], k) => `<circle cx="-2" cy="-11" r="1.8" fill="#ffd23f" opacity="0">${loop('cx', `-2;${x}`, 1, .3 + k * .02)}${loop('cy', `-11;${y}`, 1, .3 + k * .02)}${loop('opacity', '1;0;0', 1, .3 + k * .02)}</circle>`).join('')}
      </g>
      <g transform="translate(-6 40)">
        <path d="M-30 0 L-26 -7 H-12 L-8 0Z" fill="#ffd23f" stroke="#c4932c"/><path d="M-8 0 L-4 -7 H10 L14 0Z" fill="#d5dde8" stroke="#8f97ab"/>
        <path d="M-19 -7 L-15 -14 H-1 L3 -7Z" fill="#e0703a" stroke="#a84a1f"/>
      </g>
      ${sparkle(-62, 36, .3, '#fff')}${sparkle(40, -48, 1, '#ffd23f')}${sparkle(-8, 22, .7, '#fff')}`,
    acides: () => {
      const deadTree = (x, y, s, f = 1) => `<g transform="translate(${x} ${y}) scale(${s * f} ${s})" stroke="#7d6f62" stroke-linecap="round" fill="none">
        <path d="M0 0 V-34" stroke-width="5"/><path d="M0 -14 L-12 -24 L-16 -34 M-12 -24 L-20 -24" stroke-width="3"/><path d="M0 -22 L10 -32 L12 -42 M10 -32 L18 -34" stroke-width="3"/><path d="M0 -34 L-4 -44" stroke-width="2.5"/></g>`;
      const vent = (x, y, b) => `<g transform="translate(${x} ${y})"><path d="M-9 4 L-4 -4 H4 L9 4Z" fill="#9b958a"/><ellipse cy="-4" rx="4" ry="1.6" fill="#5c574f"/>
        ${[0, 1].map(k => `<circle cy="-6" r="4" fill="#f4f0b8" opacity="0">${loop('cy', '-6;-46', 2.6, b + k * 1.3)}${loop('r', '3;11', 2.6, b + k * 1.3)}${loop('opacity', '.9;0', 2.6, b + k * 1.3)}</circle>`).join('')}</g>`;
      return `<ellipse cx="-6" cy="14" rx="48" ry="22" fill="#e6f7a0"/><ellipse cx="-6" cy="14" rx="39" ry="15" fill="#b6ef3a"/><ellipse cx="-16" cy="10" rx="12" ry="4" fill="#fff" opacity=".35"/>
      ${[-30, -12, 6, 20].map((x, k) => `<circle cx="${x}" cy="12" r="${3 + k % 2 * 2}" fill="rgba(255,255,255,.5)" stroke="#fff" stroke-width="1.5" opacity="0">${loop('cy', '14;-50', 2.6, k * .6)}${loop('opacity', '1;0', 2.6, k * .6)}</circle>`).join('')}
      ${deadTree(-66, 34, 1)}${deadTree(-50, 46, .7, -1)}
      ${vent(52, 0, 0)}${vent(70, 24, 1.1)}
      <g transform="translate(-26 -36)"><rect x="-1.5" y="0" width="3" height="26" fill="#7d6f62"/>
        <g><animateTransform attributeName="transform" type="rotate" values="-4;4;-4" dur="3s" repeatCount="indefinite"/>
        <path d="M0 -20 L14 4 H-14Z" fill="#ffd23f" stroke="#2f2f3d" stroke-width="2.5" stroke-linejoin="round"/><rect x="-1.5" y="-11" width="3" height="8" rx="1" fill="#2f2f3d"/><circle cy="0" r="1.8" fill="#2f2f3d"/></g></g>
      <rect x="12" y="-34" width="10" height="10" fill="#fff" stroke="#d9d0ec" transform="rotate(12 17 -29)"/><rect x="26" y="-26" width="7" height="7" fill="#fff" stroke="#d9d0ec" transform="rotate(-10 29 -22)"/>${sparkle(20, -40, .5, '#fff')}`;
    },
    cristaux: () => {
      const gem = (x, y, w, h, c1, c2, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M${-w / 2} 0 L${-w / 2} ${-h + w * .6} L0 ${-h} L${w / 2} ${-h + w * .6} L${w / 2} 0Z" fill="${c1}" stroke="${c2}" stroke-width="1.5"/><path d="M0 ${-h} L0 0 M${-w / 2} ${-h + w * .6} L0 ${-h + w} L${w / 2} ${-h + w * .6}" stroke="#fff" stroke-width="1.2" fill="none" opacity=".7"/></g>`;
      const cube = (x, y, k) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M-10 -5 L0 -10 L10 -5 L0 0Z" fill="#ffe98a"/><path d="M-10 -5 L0 0 L0 11 L-10 6Z" fill="#e6c13a"/><path d="M0 0 L10 -5 L10 6 L0 11Z" fill="#c49a1e"/></g>`;
      return `<path d="M-74 28 Q-76 -38 -30 -46 Q8 -50 14 -6 L14 28Z" fill="#8c7aa8"/><path d="M-62 28 Q-62 -22 -30 -28 Q0 -30 2 0 L2 28Z" fill="#3e2f58"/>
        ${[[-44, -8], [-22, 4], [-34, 16]].map(([x, y], k) => `<circle cx="${x}" cy="${y}" r="2.2" fill="#d6b8ff">${loop('opacity', '.2;1;.2', 2, k * .6)}</circle>`).join('')}
        <g><animateTransform attributeName="transform" type="translate" values="0 0;0 -3;0 0" dur="3s" repeatCount="indefinite"/>
          ${gem(44, 24, 16, 52, '#b07cff', '#7d48e0', -14)}${gem(60, 26, 18, 66, '#c9a2ff', '#7d48e0')}${gem(76, 26, 14, 44, '#a874ff', '#7d48e0', 16)}</g>
        <ellipse cx="60" cy="0" rx="26" ry="30" fill="#e5d4ff" opacity="0">${loop('opacity', '0;.45;0', 2.4)}</ellipse>
        ${gem(26, 40, 10, 26, '#ff9ec8', '#e0245e', -10)}${gem(36, 42, 8, 18, '#7fd4ff', '#2f6fe0', 12)}
        ${gem(-14, -40, 9, 22, '#ffe14d', '#d4a800', -8)}${gem(-4, -40, 7, 15, '#ffe14d', '#d4a800', 14)}
        ${cube(-56, 44, 1.2)}${cube(-40, 50, .8)}
        ${sparkle(50, -44, 0, '#fff')}${sparkle(80, -20, .8, '#fff')}${sparkle(-60, 34, .4, '#ffe98a')}${sparkle(30, 20, 1.2, '#fff')}`;
    },
    vivant: () => `${tree(4, -18, 1.1, .7)}
      <g font-size="36" text-anchor="middle">
        <g transform="translate(-48 28)"><text>🐰<animateTransform attributeName="transform" type="translate" values="0 0;0 -12;0 0;0 0" keyTimes="0;.2;.4;1" dur="1.6s" repeatCount="indefinite"/></text></g>
        <g transform="translate(50 30)"><text>🐄</text></g>
        <g><animateTransform attributeName="transform" type="translate" values="-30 52;24 52;-30 52" dur="10s" repeatCount="indefinite"/><text font-size="26">🦔</text></g>
        <g transform="translate(-44 -16)"><text font-size="28">🐿️<animateTransform attributeName="transform" type="rotate" values="-8;8;-8" dur="1.2s" repeatCount="indefinite"/></text></g>
        <g><animateTransform attributeName="transform" type="translate" values="40 -40;60 -60;30 -64;40 -40" dur="5s" repeatCount="indefinite"/><text font-size="20">🐝</text></g>
      </g>
      ${[[-70, 30, '#ff6fb5'], [-20, 40, '#ffd23f'], [20, 44, '#ff6fb5'], [70, 34, '#fff']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="4" fill="${c}"/><circle cx="${x}" cy="${y}" r="1.6" fill="#ffd23f"/>`).join('')}
      <g><animateTransform attributeName="transform" type="translate" values="-50 -40;20 -76;60 -30;-50 -40" dur="9s" repeatCount="indefinite"/>
        <path d="M0 0 C-9 -11 -13 3 0 0 C9 -11 13 3 0 0" fill="#ff8fd0">${loop('d', 'M0 0 C-9 -11 -13 3 0 0 C9 -11 13 3 0 0;M0 0 C-3 -11 -5 3 0 0 C3 -11 5 3 0 0;M0 0 C-9 -11 -13 3 0 0 C9 -11 13 3 0 0', .4)}</path></g>`,
  };

  const LINKS = [['air', 'carbone'], ['air', 'metaux'], ['carbone', 'metaux'], ['carbone', 'vivant'], ['metaux', 'acides'], ['acides', 'vivant'], ['acides', 'cristaux'], ['vivant', 'cristaux']];
  const MAP_EXTRA = {
    wide: { compass: [945, 590], whale: [95, 80], islets: [[40, 605, 18], [630, 600, 16]] },
    tall: { compass: [545, 1040], whale: [110, 110], islets: [[570, 660, 14], [40, 490, 12]] },
  };
  const PATH_DECO = {
    air: ['🌳', '🌸', '💧', '🐦', '🌷', '☁️', '🦆', '🌼'],
    carbone: ['🌲', '🔥', '🪵', '💎', '✏️', '🍂', '🌰', '🦔'],
    metaux: ['⚙️', '🔩', '🧲', '🪙', '⛓️', '🔧', '🔥', '🛠️'],
    acides: ['🫧', '⚠️', '🧪', '🧂', '💨', '🍋', '🪵', '⚗️'],
    vivant: ['🐰', '🌻', '🐞', '🦔', '🦋', '🐸', '🐿️', '🐦'],
    cristaux: ['💎', '🔮', '✨', '🪨', '💜', '🟡', '⛏️', '💍'],
  };

  /* =========================================================
     PEARLIE, la perle-mascotte
     ========================================================= */
  const MOUTH = {
    normal: 'M42 66 Q50 74 58 66',
    happy: 'M38 63 Q50 82 62 63 Z',
    sad: 'M42 71 Q50 64 58 71',
    oh: 'M46 68 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0',
  };
  const face = mood => `<g class="m-eyes"><ellipse cx="38" cy="52" rx="5" ry="7" fill="#3a1d4d"/><ellipse cx="62" cy="52" rx="5" ry="7" fill="#3a1d4d"/>
    <circle cx="40" cy="49" r="2" fill="#fff"/><circle cx="64" cy="49" r="2" fill="#fff"/></g>
    <path class="m-mouth" d="${MOUTH[mood] || MOUTH.normal}" stroke="#3a1d4d" stroke-width="3" fill="${mood === 'happy' ? '#3a1d4d' : 'none'}" stroke-linecap="round"/>`;
  const mascot = (mood = 'normal', { uid = '' } = {}) => `<defs><radialGradient id="mascotG${uid}" cx="35%" cy="30%" r="75%">
      <stop offset="0" stop-color="#fff0fa"/><stop offset=".5" stop-color="#ff8fd0"/><stop offset="1" stop-color="#c2408f"/></radialGradient></defs>
    <ellipse class="m-shadow" cx="50" cy="95" rx="24" ry="4" fill="rgba(80,40,120,.2)"/>
    <g class="m-body"><circle cx="50" cy="52" r="38" fill="url(#mascotG${uid})"/>
      <ellipse cx="35" cy="33" rx="12" ry="7" fill="#fff" opacity=".75" transform="rotate(-30 35 33)"/>
      <circle cx="27" cy="64" r="5" fill="#ff4f9a" opacity=".45"/><circle cx="73" cy="64" r="5" fill="#ff4f9a" opacity=".45"/>
      <path class="m-crown" d="M30 18 L34 0 L43 10 L50 -4 L57 10 L66 0 L70 18Z" fill="#ffd23f" stroke="#c4932c" stroke-width="2"/>
      <g class="m-face">${face(mood)}</g></g>`;

  /* =========================================================
     LE LABO DES PERLES : on mélange ce qu'on a découvert
     ========================================================= */
  const lab = { sel: [], heat: false };
  const DUO = { H2: 'L\'hydrogène', O2: 'L\'oxygène', N2: 'L\'azote', Cl2: 'Le chlore', F2: 'Le fluor' };
  const NOTHING = [
    'Ces perles s\'ignorent poliment… 😅 Rien ne se passe.',
    'Rien ! Elles restent chacune dans leur bijou.',
    'Pas de réaction : elles ne s\'aiment pas assez pour échanger leurs perles 💔',
    'Hmm… le ballon reste tout calme. Essaie un autre mélange !',
  ];
  function labSay(html, mood = '') {
    const b = $('#lab-say');
    if (!b) return;
    b.innerHTML = html;
    b.className = 'lab-say ' + mood;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
  }
  const ingName = f => (Compounds.info[f] ? Compounds.info[f].name : f);

  function showLab() {
    const { Sound } = A, save = A.save;
    lab.sel = [];
    const v = $('#island-view'), shelf = labShelf(), can = labPossible(shelf), found = can.filter(q => save.lab[q.key]);
    const order = f => (ELEMENTS[f] || PURE_OF[f] ? 0 : 1);
    const items = [...shelf].sort((a, b) => order(a) - order(b) || a.localeCompare(b));
    v.hidden = false;
    v.style.setProperty('--ic', LAB_ISLAND.color);
    v.style.setProperty('--land', LAB_ISLAND.land);
    const eqText = q => `${q.r.map((f, i) => (q.sol[i] > 1 ? q.sol[i] + ' ' : '') + formulaHTML(f)).join(' + ')} → ${q.p.map((f, i) => (q.sol[q.r.length + i] > 1 ? q.sol[q.r.length + i] + ' ' : '') + formulaHTML(f)).join(' + ')}`;
    v.innerHTML = `<div class="isl-head">
        <button class="btn ghost" id="map-btn" title="La carte" aria-label="La carte">🗺️</button>
        <div class="isl-title"><span class="isl-emoji">🧪</span><div><h2>${LAB_ISLAND.name}</h2><p>Mélange tes découvertes et regarde si elles réagissent !</p></div></div>
        <div class="isl-score">⚗️ ${found.length}<small>/${can.length}</small></div>
      </div>
      <div class="lab-bench">
        <div class="lab-pot" id="lab-pot"></div>
        <div class="lab-actions">
          <button class="btn lab-heat" id="lab-heat" aria-pressed="false" title="Chauffer">🔥 <span>Chauffer</span></button>
          <button class="btn primary lab-mix" id="lab-mix" title="Mélanger">✨ Mélanger</button>
        </div>
        <div class="lab-tried" id="lab-tried"></div>
        <div class="lab-say" id="lab-say"></div>
      </div>
      <h3 class="lab-h">🧴 Mes ingrédients <small>${items.length} · grisé = plus rien de nouveau à trouver avec ta sélection</small></h3>
      <div class="lab-shelf" id="lab-shelf">${items.length ? items.map(f => `<button class="ing" data-f="${esc(f)}" title="${esc(ingName(f))}">${Compounds.art(f)}<b>${formulaHTML(f)}</b></button>`).join('')
        : '<p class="lab-empty">Ton étagère est vide ! Découvre des atomes et des molécules dans les îles 🏝️</p>'}</div>
      <h3 class="lab-h">📖 Mon livre du labo <small>${found.length} / ${can.length} réactions possibles</small></h3>
      <div class="lab-book" id="lab-book">${[...found, ...can.filter(q => !save.lab[q.key])].map(q => save.lab[q.key]
        ? `<button class="rx done" data-k="${esc(q.key)}"><span class="rx-name">${q.name}</span><span class="rx-eq">${eqText(q)}</span><span class="rx-stars">${'★'.repeat(save.lab[q.key])}</span></button>`
        : `<span class="rx locked" title="À découvrir">?</span>`).join('') || '<p class="lab-empty">Pas encore de réaction possible avec tes ingrédients.</p>'}</div>
      <p class="lab-foot">Chaque nouvel atome ou molécule découvert dans les îles (ou ici !) ajoute des réactions possibles.</p>`;
    $('#map-btn').addEventListener('click', () => { Sound.init(); Sound.click(); A.vt('out', A.goHome); });
    $$('#lab-shelf .ing').forEach(b => b.addEventListener('click', () => labPick(b.dataset.f)));
    $('#lab-heat').addEventListener('click', () => {
      Sound.init(); Sound.click();
      lab.heat = !lab.heat;
      $('#lab-heat').setAttribute('aria-pressed', String(lab.heat));
      drawPot();
    });
    $('#lab-mix').addEventListener('click', labMix);
    $$('#lab-book .rx.done').forEach(b => b.addEventListener('click', () => {
      Sound.init(); Sound.click();
      const q = LAB_Q.find(x => x.key === b.dataset.k);
      A.vt('in', () => startLab(q), ...A.centerXY(b));
    }));
    $$('#lab-book .rx.locked').forEach(b => b.addEventListener('click', () => { Sound.nope(); labSay('Une réaction à trouver ! Essaie de mélanger tes ingrédients 🔎'); }));
    lab.heat = false;
    drawPot();
    labSay(!items.length ? 'Bienvenue au labo ! Pour l\'instant ton étagère est vide : va découvrir des perles dans les îles.'
      : found.length < can.length ? `Choisis <b>1 à 3 ingrédients</b>, chauffe si tu veux 🔥, puis <b>✨ Mélanger</b>. Il reste <b>${can.length - found.length}</b> réaction${can.length - found.length > 1 ? 's' : ''} à trouver !`
      : can.length ? 'Tu as trouvé toutes les réactions possibles pour l\'instant ! 🎉 Découvre de nouvelles perles dans les îles pour en débloquer d\'autres.'
      : 'Choisis des ingrédients et mélange-les pour voir ce qui se passe !');
  }
  const PURE_OF = Object.fromEntries(Object.entries(PURE).map(([e, f]) => [f, e]));

  function drawPot() {
    const { Sound } = A;
    const pot = $('#lab-pot');
    if (!pot) return;
    const slot = i => {
      const f = lab.sel[i];
      return f ? `<button class="pot-slot full" data-i="${i}" title="Retirer">${Compounds.art(f)}<b>${formulaHTML(f)}</b></button>` : `<span class="pot-slot">?</span>`;
    };
    pot.innerHTML = `${slot(0)}<i>+</i>${slot(1)}<i>+</i>${slot(2)}<span class="pot-arrow">${lab.heat ? '🔥' : ''}→</span><span class="pot-slot result">⚗️</span>`;
    pot.classList.toggle('hot', lab.heat);
    $$('#lab-pot .pot-slot.full').forEach(b => b.addEventListener('click', () => { Sound.unpop(); lab.sel.splice(+b.dataset.i, 1); drawPot(); }));
    // ce qui reste à trouver avec mes ingrédients
    const shelf = labShelf(), left = labPossible(shelf).filter(q => !save.lab[q.key]);
    const open = sel => left.some(q => sel.every(f => q.r.includes(f)));
    $$('#lab-shelf .ing').forEach(b => {
      const f = b.dataset.f, on = lab.sel.includes(f);
      b.classList.toggle('on', on);
      b.classList.toggle('spent', !on && (lab.sel.length >= 3 || !open([...lab.sel, f])));
    });
    // déjà essayé ?
    const t = $('#lab-tried');
    if (!t) return;
    const was = lab.sel.length && save.tried[labTryKey()];
    t.className = 'lab-tried' + (was ? ' ' + was : '');
    const got = lab.sel.length && labFind();
    t.className = 'lab-tried' + (got && save.lab[got.key] ? ' ok' : was ? ' ' + was : '');
    t.innerHTML = !lab.sel.length ? ''
      : got && save.lab[got.key] ? `✅ Déjà trouvée : « ${got.name} » est dans ton livre`
      : was === 'ok' ? '✨ Déjà essayé : ça réagit ! Il te reste à l\'équilibrer'
      : was === 'no' ? `❌ Déjà essayé${lab.heat ? ' en chauffant' : ' sans chauffer'} : rien ne se passe`
      : !open(lab.sel) ? '😴 Plus rien de nouveau à trouver avec ce mélange'
      : '';
  }

  const labTryKey = () => [...lab.sel].sort().join('+') + (lab.heat ? '|🔥' : '');
  function labPick(f) {
    const { Sound } = A;
    Sound.init();
    const at = lab.sel.indexOf(f);
    if (at >= 0) { Sound.unpop(); lab.sel.splice(at, 1); drawPot(); return; }
    if (lab.sel.length >= 3) { Sound.nope(); labSay('Le ballon est plein : <b>3 ingrédients</b> maximum. Touche-en un pour le retirer.'); return; }
    Sound.pop(lab.sel.length + 1);
    lab.sel.push(f);
    drawPot();
    if (PURE_OF[f] && !(save.tuto || {})['lab-duo']) {
      save.tuto = save.tuto || {};
      save.tuto['lab-duo'] = 1;
      A.persist();
      labSay(`${DUO[f]} se promène toujours <b>en couple</b> : voilà pourquoi on écrit ${formulaHTML(f)} ! 👫`, 'oh');
    }
  }

  // la réaction que donne le mélange en cours (selon qu'on chauffe ou non)
  function labFind() {
    const cands = LAB_Q.filter(q => q.rkey === [...lab.sel].sort().join('+'));
    return cands.find(q => lab.heat ? q.heat === 'need' : q.heat === 'cold') || cands.find(q => !q.heat);
  }
  function labMix() {
    const { Sound, FX, centerXY, vt } = A;
    Sound.init();
    if (!lab.sel.length) { Sound.nope(); labSay('Choisis d\'abord des ingrédients sur l\'étagère 👇'); return; }
    const key = [...lab.sel].sort().join('+');
    const cands = LAB_Q.filter(q => q.rkey === key);
    const pick = labFind();
    const pot = $('#lab-pot');
    save.tried[labTryKey()] = pick ? 'ok' : 'no';
    A.persist();
    if (pick) {
      Sound.whoosh();
      FX.burst(...centerXY(pot), { n: 40, speed: 9, colors: ['#ff6fb5', '#ffd23f', '#fff', '#8b5cf6'], shapes: ['star', 'spark'] });
      const known = !!save.lab[pick.key];
      labSay(known ? `Tu connais déjà celle-là : <b>${pick.name}</b> ! On la rejoue ?` : 'Ça réagit !! ✨', 'happy');
      setTimeout(() => vt('in', () => startLab(pick), ...centerXY(pot)), 700);
      return;
    }
    Sound.error();
    drawPot();
    pot.classList.remove('shake'); void pot.offsetWidth; pot.classList.add('shake');
    if (cands.length && cands.some(q => q.heat === 'need')) { labSay('À froid, il ne se passe rien… 🤔 Et si tu <b>chauffais</b> ? 🔥', 'oh'); return; }
    if (cands.length) { labSay('Oups, trop chaud ! 🥵 Celle-là se fait <b>sans chauffer</b>.', 'oh'); return; }
    if (window.LAB.NOPE[key]) { labSay(window.LAB.NOPE[key], 'oh'); return; }
    // presque : il manque un ingrédient à une vraie réaction
    if (lab.sel.length >= 2) {
      const shelf = labShelf();
      const near = LAB_Q.filter(q => lab.sel.every(f => q.r.includes(f)) && q.r.length > lab.sel.length);
      if (near.length) {
        labSay(near.some(q => q.r.every(f => shelf.has(f)))
          ? 'Il se passe un petit quelque chose… 👀 mais il manque <b>un ingrédient</b> !'
          : 'Il se passe un petit quelque chose… 👀 mais il manque un ingrédient que tu n\'as <b>pas encore découvert</b>.', 'oh');
        return;
      }
    }
    if (lab.sel.length === 1) { labSay(`Tout seul, ${formulaHTML(lab.sel[0])} ne fait rien${lab.heat ? ', même chauffé' : ''}… Ajoute un partenaire !`); return; }
    labSay(NOTHING[(Math.random() * NOTHING.length) | 0]);
  }

  /* =========================================================
     COFFRET : la collection des atomes, molécules et réactions découverts
     ========================================================= */
  function openCoffret() {
    const { Sound } = A;
    const host = $('#coffret-grid');
    host.innerHTML = '';
    $('#fiche').hidden = true;
    const fiche = (art, jewel, text) => {
      const f = $('#fiche');
      f.innerHTML = `<div class="fiche-art">${art}</div>${jewel ? `<div class="fiche-jewel">${jewel}</div>` : ''}<div class="fiche-text">${text}</div>`;
      f.hidden = false;
      f.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    };
    const section = (title, keys, got, draw, open, cls = '') => {
      const h = document.createElement('h3');
      h.className = 'cof-sec';
      h.innerHTML = `${title} <small>${keys.filter(got).length} / ${keys.length}</small>`;
      const grid = document.createElement('div');
      grid.className = 'coffret-grid ' + cls;
      keys.forEach(k => {
        const has = got(k), b = document.createElement('button');
        b.className = 'gem' + (has ? '' : ' locked');
        b.innerHTML = has ? draw(k) : '<b>?</b>';
        b.addEventListener('click', () => { if (!has) { Sound.nope(); return; } Sound.pop(3); open(k); });
        grid.appendChild(b);
      });
      host.append(h, grid);
    };
    const atoms = ALL_ATOMS.slice().sort((a, b) => zOf(ATOM_INFO[a].el) - zOf(ATOM_INFO[b].el) || ATOM_INFO[a].A - ATOM_INFO[b].A || ATOM_INFO[a].charge - ATOM_INFO[b].charge);
    section('⚛️ Atomes et ions', atoms, k => !!save.atoms[k],
      k => { const p = atomParts(k), i = ATOM_INFO[k]; return `${atomSVG(p.p, p.n, p.e, { slots: false })}<span>${i.el}${i.charge ? `<sup>${chargeLabel(i.charge)}</sup>` : `<sup>${i.A}</sup>`}</span>`; },
      k => { const p = atomParts(k), i = ATOM_INFO[k]; fiche(atomSVG(p.p, p.n, p.e, { slots: false }), '', `<b>${atomLabel(k)}</b> · ${notation(i.A, i.el, i.charge)}<p>${p.p} protons, ${p.n} neutrons, ${p.e} électrons</p><p>💡 ${i.fact}</p>`); });
    section('💎 Molécules', ALL_COMPOUNDS, f => !!save.collection[f],
      f => `${Compounds.art(f)}<span>${formulaHTML(f)}</span>`,
      f => { const sp = makeSpecies(f, 'L', 1); fiche(Compounds.art(f), sp.geom.svg, `<b>${Compounds.info[f].name}</b> · ${formulaHTML(f)}${Compounds.code(f, true)}<p>📍 ${Compounds.info[f].where}</p>`); });
    const eqText = q => `${q.r.map((f, i) => (q.sol[i] > 1 ? q.sol[i] + ' ' : '') + formulaHTML(f)).join(' + ')} → ${q.p.map((f, i) => (q.sol[q.r.length + i] > 1 ? q.sol[q.r.length + i] + ' ' : '') + formulaHTML(f)).join(' + ')}`;
    section('⚗️ Réactions', ALL_REACTIONS.map(q => q.id), id => !!save.stars[id],
      id => { const q = ALL_REACTIONS.find(x => x.id === id); return `${Scenes.render(q.scene)}<span>${q.name}</span>`; },
      id => { const q = ALL_REACTIONS.find(x => x.id === id); fiche(Scenes.render(q.scene), '', `<b>${q.name}</b><p class="fiche-eq">${eqText(q)}</p><p>💡 ${q.fact}</p>`); }, 'reactions');
    section('🧪 Réactions du labo', LAB_Q.map(q => q.key), k => !!save.lab[k],
      k => { const q = LAB_Q.find(x => x.key === k); return `${Scenes.render(q.scene)}<span>${q.name}</span>`; },
      k => { const q = LAB_Q.find(x => x.key === k); fiche(Scenes.render(q.scene), '', `<b>${q.name}</b><p class="fiche-eq">${eqText(q)}${q.heat === 'need' ? ' 🔥' : ''}</p><p>💡 ${q.fact}</p>`); }, 'reactions');
    $('#coffret-title').textContent = `💎 Mon coffret · ${collected()} / ${COLLECTABLE}`;
    $('#coffret-modal').hidden = false;
  }


  /* =========================================================
     LE JEU, DÉCRIT AU MOTEUR
     ========================================================= */
  // une question réussie : ce qui entre dans le coffret, et les réactions que ça ouvre au labo
  function solved(st, { first }) {
    const q = st.q, s = save, labBefore = labPossible().length;
    const news = compoundsOf(q).filter(f => !s.collection[f]);
    news.forEach(f => s.collection[f] = 1);
    const newAtoms = q.type === 'atom' && !s.atoms[atomKey(q)] ? [atomKey(q)] : [];
    newAtoms.forEach(k => s.atoms[k] = 1);
    const firstSolve = st.lab ? st.firstLab : first;
    const items = [
      ...newAtoms.map(k => { const p = atomParts(k); return { art: atomSVG(p.p, p.n, p.e, { slots: false }), name: atomLabel(k), kind: ATOM_INFO[k].charge ? '⚡ Ion' : '⚛️ Atome' }; }),
      ...news.map(f => ({ art: Compounds.art(f), name: Compounds.info[f].name, kind: '💎 Molécule' })),
      ...(q.type === 'eq' && firstSolve ? [{ art: Scenes.render(q.scene), name: q.name, kind: st.lab ? '🧪 Réaction du labo' : '⚗️ Réaction', wide: true }] : []),
    ];
    const notes = [], more = labPossible().length - labBefore;
    if (items.length) notes.push(`💎 Dans ton coffret : <b>${items.map(i => i.name).join(', ')}</b>`);
    if (more > 0) notes.push(`<b>🧪 ${more} nouvelle${more > 1 ? 's' : ''} réaction${more > 1 ? 's' : ''} à tenter au labo !</b>`);
    return { items, notes };
  }

  A = Archipel.create({
    saveKey: 'pearlchem.v2',      // ne jamais changer : la progression des joueurs est rangée là
    saveExtra: SAVE_EXTRA,
    islands: ISLANDS,
    levels: LEVELS,
    sound: Chimie.sound,
    rooms: [{
      id: 'labo', name: LAB_ISLAND.name, view: 'island-view', size: .74, seed: 7.7, land: LAB_ISLAND.land,
      decor: DECOR.labo, show: showLab,
      label: () => ({ name: '🧪 Labo', prog: `⚗️ ${LAB_Q.filter(q => save.lab[q.key]).length} / ${labPossible().length}` }),
      badge: () => labPossible().some(q => !save.lab[q.key]),
    }],
    theme: {
      map: { ...MAP, extra: MAP_EXTRA, links: LINKS, linkSize: .95 },
      decor: DECOR,
      pathDeco: PATH_DECO,
      coin: '★',
      star: on => `<i class="${on ? 'on' : ''}">★</i>`,
      mascot, face,
      marker: `<circle r="15" fill="url(#g-pearl)" stroke="#fff" stroke-width="2"/><ellipse cx="-5" cy="-1" rx="2" ry="3" fill="#3a1d4d"/><ellipse cx="5" cy="-1" rx="2" ry="3" fill="#3a1d4d"/><path d="M-4 5 Q0 8 4 5" stroke="#3a1d4d" stroke-width="1.6" fill="none"/>`,
      pion: '<i class="st-pion st-pearl"><b></b></i>',
      tutoMascot: '<div class="tuto-pearl"><i></i></div>',
      colors: { fx: ['#ff6fb5', '#8b5cf6', '#3fb5ff', '#ffd23f'], deco: Object.values(ELEMENTS).map(e => e.color), compass: ['#8b5cf6', '#2b6cb0'] },
      texts: {
        hello: name => name ? `Bonjour <b>${name}</b> ! Touche une région pour l'explorer.` : 'Atomes, molécules et réactions : touche une région pour l\'explorer !',
        welcome: [
          'Coucou ! Moi, c\'est <b>Pearlie</b>, une perle un peu magique ✨',
          'Tout ce qui t\'entoure (l\'eau, l\'air, et même toi !) est fait de minuscules perles : les <b>atomes</b>.',
          'Ensemble, on va explorer l\'<b>archipel</b>, fabriquer des molécules et réussir des réactions de chimie 🧪'],
        welcomeAsk: 'Enchantée ! 💖',
        fogged: '☁️ à découvrir',
        start: 'À toi de jouer !',
        bossIntro: '👑 <b>Le boss du niveau !</b>',
        bossLeft: s => `👑 BOSS · gagne la couronne : ${s} s`,
        bossLate: '⏳ Temps écoulé… finis tranquillement, pas de défaite !',
        crownTitle: 'Boss vaincu ! 👑',
        solved: 'Bravo ! 🎉',
        tutoBasics: ['#hint-btn|#check-btn', 'Perdu·e ? <b>💡</b> te fait un rappel. Et <b>✓</b> valide ta réponse.'],
        rappel: '📖 Un petit rappel, puis à toi ! Si tu bloques encore, rappuie sur 💡 pour un indice.',
        hintCost: () => '−★',
        hintTitle: () => 'Indice (−1 étoile)',
        nudge: st => st.q.type === 'atom' ? (st.wrong >= 2 && !st.hintUsed ? ' Le bouton 💡 te donne un rappel.' : '')
          : st.wrong >= 3 && !st.hintUsed ? ' Tu peux demander un 💡 indice si tu veux.' : '',
        backTitle: 'Retour à la région',
        newRegion: '☀️ Nouvelle région découverte !',
        regionWaits: 'Les nuages se sont envolés : elle t\'attend sur la carte 🗺️',
      },
    },
    hooks: {
      solved,
      extraStars: () => Object.values(save.lab).reduce((a, b) => a + b, 0),
      totals: () => { $('#coffret-count').textContent = `${collected()}/${COLLECTABLE}`; },
      coffret: openCoffret,
      stageNote: level => level.expert ? '<p class="stage-note">Ici, certains bijoux portent des breloques <span class="charm-chip plus">+</span> <span class="charm-chip minus">−</span> : il faut équilibrer les perles <b>et</b> les charges.</p>' : '',
      debugAll() {
        const s = save;
        LEVELS.forEach(l => l.questions.forEach(q => { if (q.type === 'atom') s.atoms[atomKey(q)] = 1; }));
        ALL_COMPOUNDS.forEach(f => { s.collection[f] = 1; });
      },
      wire() {
        const { Sound } = A;
        $('#reveal-btn').addEventListener('click', () => {
          const st = A.etat();
          if (!st || st.busy) return;
          Sound.init();
          if (Chimie.revealAll()) { Sound.pop(3); Sound.whoosh(); }
        });
        $('#count-btn').addEventListener('click', () => { Sound.init(); Sound.click(); Chimie.toggleCounter(); A.fitScreen(); });
        // les formules du jeu se déplient quand on les touche
        document.addEventListener('click', e => {
          const tok = e.target.closest('.tok');
          if (!tok) return;
          Sound.init();
          tok.classList.toggle('open');
          if (tok.dataset.el) Sound.tick(tok.dataset.el); else Sound.pop(2);
        });
      },
      selfTest() {
        // le Labo : formules connues, dessins, équilibre
    const lk = new Set();
    LAB_Q.forEach(q => {
      const bad = msg => console.error(`Labo ${q.key} : ${msg}`);
      if (lk.has(q.key + q.heat)) bad('en double');
      lk.add(q.key + q.heat);
      if (!q.name || !q.fact || !q.scene || !Scenes.types.includes(q.scene.type)) bad('nom, fait ou scène manquant');
      [...q.r, ...q.p].forEach(f => { if (!Compounds.has(f) || !Compounds.info[f]) bad('pas de dessin ou de fiche pour ' + f); parseSpecies(f).atoms.forEach(e => { if (!ELEMENTS[e]) bad('élément inconnu ' + e); }); });
      const cnt = { L: {}, R: {} };
      [...q.r.map(f => [f, 'L']), ...q.p.map(f => [f, 'R'])].forEach(([f, sd], k) => parseSpecies(f).atoms.forEach(e => cnt[sd][e] = (cnt[sd][e] || 0) + q.sol[k]));
      if (Object.keys({ ...cnt.L, ...cnt.R }).some(e => cnt.L[e] !== cnt.R[e])) bad('mal équilibrée');
    });
        Chimie.selfTest();
      },
    },
  });
  save = A.save;
  A.boot();
})();
