/* ArchiPerles — la chimie : perles, bijoux, atomes, compteur.
   Trois types d'exercices pour le moteur Archipel : atom (l'atome), build (la molécule), eq (la réaction).
   Les outils utiles au reste du jeu (labo, coffret) sont rangés dans window.Chimie. */
(() => {
  'use strict';
  let jeu, $, $$, sleep, rand, say, Sound, FX, save, shake, centerOf, showRappel;
  let state = null;          // la question en cours, posée par le moteur (jeu.etat())
  function bind(j) {
    if (jeu) return;
    jeu = j;
    ({ $, $$, sleep, rand, say, Sound, FX, save, shake, centerOf, showRappel } = j);
    injectDefs();
  }

  /* =========================================================
     DONNÉES
     ========================================================= */
  const ELEMENTS = {
    H:  { name: 'Hydrogène', color: '#f3f1ff', text: '#6b6390', adj: 'blanches' },
    O:  { name: 'Oxygène',   color: '#ff4f6d', text: '#ffffff', adj: 'rouges' },
    C:  { name: 'Carbone',   color: '#3b3b4f', text: '#ffffff', adj: 'noires' },
    N:  { name: 'Azote',     color: '#3f7bff', text: '#ffffff', adj: 'bleues' },
    Cl: { name: 'Chlore',    color: '#2fd27a', text: '#0b4026', adj: 'vertes' },
    Na: { name: 'Sodium',    color: '#c77dff', text: '#ffffff', adj: 'lilas' },
    Ca: { name: 'Calcium',   color: '#ffb703', text: '#4a2a00', adj: 'dorées' },
    Fe: { name: 'Fer',       color: '#8e3b1f', text: '#ffffff', adj: 'brunes' },
    Mg: { name: 'Magnésium', color: '#ff77c8', text: '#5a0f3c', adj: 'roses' },
    Al: { name: 'Aluminium', color: '#7fa3c7', text: '#16263a', adj: 'gris-bleu' },
    Ag: { name: 'Argent',    color: '#d5dde8', text: '#3d4a5c', adj: 'argentées' },
    Cu: { name: 'Cuivre',    color: '#f08a4b', text: '#4a1c00', adj: 'cuivrées' },
    Zn: { name: 'Zinc',      color: '#5fd0d6', text: '#0a3b3e', adj: 'turquoise' },
    Pb: { name: 'Plomb',     color: '#5c6b8a', text: '#ffffff', adj: 'ardoise' },
    I:  { name: 'Iode',      color: '#5a189a', text: '#ffffff', adj: 'violettes' },
    P:  { name: 'Phosphore', color: '#a8e05f', text: '#2b4205', adj: 'vert pomme' },
    Si: { name: 'Silicium',  color: '#cdb68c', text: '#4a3a1c', adj: 'couleur sable' },
    F:  { name: 'Fluor',     color: '#8af0c8', text: '#0c4a36', adj: 'vert menthe' },
    S:  { name: 'Soufre',    color: '#ffe14d', text: '#5a4500', adj: 'jaunes' },
  };

  const MAX_COEF = 12;
  const BR = 10;          // rayon d'une perle (unités SVG)
  const GAP = BR * 2.15;  // espacement des perles
  const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.51, 1567.98, 1760];
  const EL_NOTE = Object.fromEntries(Object.keys(ELEMENTS).map((k, i) => [k, PENTA[i % PENTA.length]]));

  function hexToRgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mix(h1, h2, t) {
    const a = hexToRgb(h1), b = hexToRgb(h2);
    return '#' + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, '0')).join('');
  }
  function gcd(a, b) { return b ? gcd(b, a % b) : a; }

  // "Ca(CH3COO)2" -> ['Ca','C','H','H','H','C','O','O', ...] (dans l'ordre)
  function parseFormula(f) {
    let i = 0;
    function group() {
      const out = [];
      while (i < f.length && f[i] !== ')') {
        let part;
        if (f[i] === '(') { i++; part = group(); i++; }
        else {
          const m = f.slice(i).match(/^[A-Z][a-z]?/);
          if (!m) throw new Error('Formule invalide : ' + f);
          i += m[0].length; part = [m[0]];
        }
        const d = f.slice(i).match(/^\d+/);
        let n = 1;
        if (d) { n = +d[0]; i += d[0].length; }
        for (let k = 0; k < n; k++) out.push(...part);
      }
      return out;
    }
    return group();
  }
  function parseSpecies(s) {
    const [base, ch] = s.split('^');
    let charge = 0;
    if (ch) {
      const m = ch.match(/^(\d*)([+-])$/);
      charge = (m[1] ? +m[1] : 1) * (m[2] === '+' ? 1 : -1);
    }
    return { base, charge, atoms: parseFormula(base) };
  }
  function chargeLabel(c) {
    if (!c) return '';
    const n = Math.abs(c);
    return (n > 1 ? n : '') + (c > 0 ? '+' : '−');
  }
  function formulaHTML(s) {
    const { base, charge } = parseSpecies(s);
    return base.replace(/(\d+)/g, '<sub>$1</sub>') + (charge ? `<sup>${chargeLabel(charge)}</sup>` : '');
  }
  function formulaText(s) {
    const subs = '₀₁₂₃₄₅₆₇₈₉', sups = { '+': '⁺', '−': '⁻', '1': '¹', '2': '²', '3': '³', '4': '⁴' };
    const { base, charge } = parseSpecies(s);
    return base.replace(/\d/g, d => subs[d]) + chargeLabel(charge).split('').map(c => sups[c] || c).join('');
  }
  function fmtCharge(c) { return c === 0 ? '0' : (c > 0 ? '+' + c : '−' + Math.abs(c)); }

  // les atomes du jeu, rangés par notation (H1, O16, Na+1…)
  const LEVELS = window.LEVELS;
  const atomKey = q => q.mode === 'ion' ? q.el + (q.charge > 0 ? '+' : '−') + Math.abs(q.charge) : q.el + q.A;
  const ATOM_INFO = {};
  LEVELS.forEach(l => l.questions.forEach(q => {
    if (q.type === 'atom') { const k = atomKey(q); ATOM_INFO[k] = ATOM_INFO[k] || { el: q.el, A: q.A, charge: q.mode === 'ion' ? q.charge : 0, fact: q.fact, q }; }
  }));

  /* =========================================================
     BIJOUX (SVG)
     ========================================================= */
  function injectDefs() {
    let s = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
    for (const [k, e] of Object.entries(ELEMENTS)) {
      s += `<radialGradient id="bg-${k}" cx="35%" cy="30%" r="75%">
        <stop offset="0" stop-color="${mix(e.color, '#ffffff', .75)}"/>
        <stop offset=".45" stop-color="${e.color}"/>
        <stop offset="1" stop-color="${mix(e.color, '#000000', .5)}"/></radialGradient>`;
    }
    s += `<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#fff4c2"/><stop offset=".5" stop-color="#e6b54a"/><stop offset="1" stop-color="#a8761a"/></linearGradient>
      <radialGradient id="charmP" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff6c4"/><stop offset=".55" stop-color="#ffb703"/><stop offset="1" stop-color="#c27c00"/></radialGradient>
      <radialGradient id="g-p" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffe1e6"/><stop offset=".45" stop-color="#ff5a76"/><stop offset="1" stop-color="#b3173c"/></radialGradient>
      <radialGradient id="g-n" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#c9c3dc"/><stop offset="1" stop-color="#6f6789"/></radialGradient>
      <radialGradient id="g-e" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#e3f3ff"/><stop offset=".45" stop-color="#4fb0ff"/><stop offset="1" stop-color="#1a54c4"/></radialGradient>
      <radialGradient id="g-pearl" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#fff0fa"/><stop offset=".5" stop-color="#ff8fd0"/><stop offset="1" stop-color="#c2408f"/></radialGradient>
      <radialGradient id="charmM" cx="35%" cy="30%" r="75%"><stop offset="0" stop-color="#d9f6ff"/><stop offset=".55" stop-color="#34b3e4"/><stop offset="1" stop-color="#116b93"/></radialGradient>`;
    s += '</defs></svg>';
    document.body.insertAdjacentHTML('afterbegin', s);
  }

  function beadMarkup(el, x, y, i) {
    const e = ELEMENTS[el];
    return `<g transform="translate(${x.toFixed(1)},${y.toFixed(1)})"><g class="bead" data-el="${el}" style="--i:${i}">` +
      `<title>${e.name} (${el})</title>` +
      `<circle r="${BR}" fill="url(#bg-${el})" stroke="rgba(255,255,255,.45)" stroke-width=".8"/>` +
      `<ellipse cx="-3.4" cy="-4" rx="3.6" ry="2.2" fill="#fff" opacity=".75" transform="rotate(-35 -3.4 -4)"/>` +
      `<text y="3.3" text-anchor="middle" font-size="${el.length > 1 ? 8 : 9.5}" font-weight="600" font-family="Fredoka, sans-serif" fill="${e.text}" pointer-events="none">${el}</text>` +
      `</g></g>`;
  }
  function beadIcon(el) {
    return `<svg viewBox="-11 -11 22 22">${beadMarkup(el, 0, 0, 0)}</svg>`;
  }

  const KIND = {
    ring: ['bague', 'bagues'],
    earrings: ['paire de boucles', 'paires de boucles'],
    bracelet: ['bracelet', 'bracelets'],
    necklace: ['collier', 'colliers'],
  };
  const jewelKind = n => n === 2 ? 'earrings' : n <= 3 ? 'ring' : n <= 6 ? 'bracelet' : 'necklace';

  function jewelGeometry(atoms, charge = 0) {
    const n = atoms.length, kind = jewelKind(n);
    let body = '', minX, minY, maxX, maxY;
    if (kind === 'ring') {
      const bandR = 16, cy = 15, topY = cy - bandR;
      body += `<circle cx="0" cy="${cy}" r="${bandR}" fill="none" stroke="url(#gold)" stroke-width="5"/>`;
      body += `<circle cx="0" cy="${cy}" r="${bandR - 2.6}" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/>`;
      const xs = n === 1 ? [0] : [-GAP * .95, 0, GAP * .95];
      const ys = n === 1 ? [topY - BR + 3] : [topY - BR + 7, topY - BR + 1, topY - BR + 7];
      body += `<ellipse cx="0" cy="${topY + 1}" rx="${n === 1 ? 9 : GAP + 6}" ry="4" fill="url(#gold)"/>`;
      xs.forEach((x, i) => body += beadMarkup(atoms[i], x, ys[i], i));
      const halfW = Math.max(bandR + 4, (n === 1 ? 0 : GAP * .95) + BR + 2);
      minX = -halfW; maxX = halfW; minY = Math.min(...ys) - BR - 2; maxY = cy + bandR + 4;
    } else if (kind === 'earrings') {
      const xs = [-15, 15];
      xs.forEach((x, i) => {
        body += `<path d="M ${x - 5} -22 a 5 5 0 1 1 5 5 v 6" fill="none" stroke="url(#gold)" stroke-width="2.2" stroke-linecap="round"/>`;
        body += `<circle cx="${x}" cy="-11" r="1.8" fill="#e6b54a"/>`;
        body += beadMarkup(atoms[i], x, -11 + BR - 1, i);
      });
      minX = -15 - BR - 3; maxX = -minX; minY = -31; maxY = -11 + BR - 1 + BR + 2;
    } else if (kind === 'bracelet') {
      const R = Math.max(n * GAP / (2 * Math.PI), 17);
      body += `<circle r="${R}" fill="none" stroke="url(#gold)" stroke-width="2.6"/>`;
      for (let k = 0; k < n; k++) {
        const a = -Math.PI / 2 + k * 2 * Math.PI / n;
        body += beadMarkup(atoms[k], R * Math.cos(a), R * Math.sin(a), k);
      }
      const h = R + BR + 2;
      minX = -h; maxX = h; minY = -h; maxY = h;
    } else {
      const R = Math.max(n * GAP / (2 * Math.PI * .6), 30);
      const step = GAP / R, start = Math.PI / 2 - step * (n - 1) / 2;
      body += `<circle r="${R}" fill="none" stroke="url(#gold)" stroke-width="1.8" stroke-dasharray="3.5 2.2"/>`;
      body += `<circle cx="0" cy="${-R - 5}" r="3" fill="none" stroke="url(#gold)" stroke-width="1.6"/>`;
      body += `<circle cx="0" cy="${-R}" r="3.4" fill="url(#gold)"/>`;
      for (let k = 0; k < n; k++) {
        const a = start + k * step;
        body += beadMarkup(atoms[k], R * Math.cos(a), R * Math.sin(a), k);
      }
      const h = R + BR + 2;
      minX = -h; maxX = h; minY = -R - 10; maxY = h;
    }
    // breloques de charge (mode expert)
    if (charge) {
      const m = Math.abs(charge), sp = 15, plus = charge > 0;
      const y0 = maxY - 2;
      for (let k = 0; k < m; k++) {
        const x = (k - (m - 1) / 2) * sp;
        body += `<g transform="translate(${x},${y0})"><g class="charm" data-sign="${plus ? '+' : '-'}" style="--i:${(-k * .3).toFixed(1)}s">` +
          `<line x1="0" y1="0" x2="0" y2="6" stroke="#e6b54a" stroke-width="1.5"/>` +
          `<circle cy="12.5" r="6.5" fill="url(#${plus ? 'charmP' : 'charmM'})" stroke="rgba(255,255,255,.6)" stroke-width=".8"/>` +
          `<text y="16.5" text-anchor="middle" font-size="11" font-weight="700" font-family="Fredoka, sans-serif" fill="${plus ? '#5a3a00' : '#fff'}">${plus ? '+' : '−'}</text>` +
          `</g></g>`;
      }
      maxY = y0 + 21;
      minX = Math.min(minX, -((m - 1) / 2) * sp - 9); maxX = -minX;
    }
    const w = maxX - minX, h = maxY - minY;
    const disp = Math.max(50, Math.min(170, w));
    return { kind, disp, svg: `<svg viewBox="${minX.toFixed(1)} ${minY.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" aria-hidden="true">${body}</svg>` };
  }

  function makeSpecies(str, side, sol) {
    const { base, charge, atoms } = parseSpecies(str);
    const counts = {};
    atoms.forEach(a => counts[a] = (counts[a] || 0) + 1);
    return { str, base, charge, atoms, counts, side, sol, coef: 1, jewels: [], revealed: false, geom: jewelGeometry(atoms, charge) };
  }

  function tally() {
    const L = {}, R = {};
    let qL = 0, qR = 0;
    state.elements.forEach(e => { L[e] = 0; R[e] = 0; });
    for (const sp of state.species) {
      const T = sp.side === 'L' ? L : R;
      for (const [e, n] of Object.entries(sp.counts)) T[e] += n * sp.coef;
      if (sp.side === 'L') qL += sp.charge * sp.coef; else qR += sp.charge * sp.coef;
    }
    return { L, R, qL, qR };
  }


  const ATOM_MODES = { meet: '👋 Fais connaissance', build: '⚛️ Fabrique l\'atome', ion: '⚡ Atome ou ion ?', who: '❓ Qui suis-je ?', hands: '✋ Combien de mains ?' };
  const questionLabel = q => q.type === 'build' ? '🔧 Construis la molécule'
    : q.type === 'atom' ? ATOM_MODES[q.mode]
    : `${q.r.map(formulaHTML).join(' + ')} → ${q.p.map(formulaHTML).join(' + ')}`;
  const elSpan = e => `<span class="el-name" style="color:${mix(ELEMENTS[e].color, '#000000', ELEMENTS[e].color === '#f3f1ff' ? .45 : .15)}">${ELEMENTS[e].name}</span> (perles ${ELEMENTS[e].adj})`;



  /* =========================================================
     ÉQUATION : cartes dessin ⇄ perles (taille fixe)
     ========================================================= */
  function buildEquation() {
    const eq = $('#equation');
    const left = document.createElement('div'); left.className = 'side side-L';
    const right = document.createElement('div'); right.className = 'side side-R';
    left.innerHTML = '<div class="side-label">Réactifs</div>';
    right.innerHTML = '<div class="side-label">Produits</div>';
    const middle = document.createElement('div');
    middle.className = 'middle';
    middle.innerHTML = `
      <svg class="scale" id="scale" viewBox="0 0 160 120" aria-hidden="true">
        <rect x="77" y="28" width="6" height="74" rx="3" fill="#d9a93a"/>
        <path d="M56 110 Q80 94 104 110 Z" fill="#e6b54a"/>
        <rect x="52" y="108" width="56" height="7" rx="3.5" fill="#c4932c"/>
        <g id="beam"><rect x="16" y="26" width="128" height="6" rx="3" fill="#e6b54a"/></g>
        <circle cx="80" cy="29" r="6" fill="#fff4c2" stroke="#c4932c" stroke-width="2"/>
        <g class="pan" id="panL">
          <line x1="18" y1="29" x2="5" y2="64" stroke="#c4932c" stroke-width="1.3"/>
          <line x1="18" y1="29" x2="31" y2="64" stroke="#c4932c" stroke-width="1.3"/>
          <path d="M1 64 Q18 80 35 64 Z" fill="#e6b54a" stroke="#c4932c"/>
          <text class="pan-num" id="panL-num" x="18" y="92" text-anchor="middle">0</text>
        </g>
        <g class="pan" id="panR">
          <line x1="142" y1="29" x2="129" y2="64" stroke="#c4932c" stroke-width="1.3"/>
          <line x1="142" y1="29" x2="155" y2="64" stroke="#c4932c" stroke-width="1.3"/>
          <path d="M125 64 Q142 80 159 64 Z" fill="#e6b54a" stroke="#c4932c"/>
          <text class="pan-num" id="panR-num" x="142" y="92" text-anchor="middle">0</text>
        </g>
      </svg>
      <div class="arrow">⟶</div>
      <div class="arrow-cap">devient</div>`;

    let prevSide = null;
    state.species.forEach((sp, i) => {
      const host = sp.side === 'L' ? left : right;
      if (prevSide === sp.side) {
        const p = document.createElement('div'); p.className = 'plus-sign'; p.textContent = '+';
        host.appendChild(p);
      }
      prevSide = sp.side;
      const name = (Compounds.info[sp.str] || {}).name || '';
      const card = document.createElement('div');
      const chem = Compounds.code(sp.str, !!state.level.island.easyNames);
      const sameName = Compounds.codeText(sp.str).toLowerCase() === name.toLowerCase();
      card.className = 'species';
      card.style.setProperty('--delay', (i * 90) + 'ms');
      card.innerHTML = `
        <div class="ecrin">
          <div class="jewels"></div>
          <button class="cover" aria-label="Voir les perles de ${name}">
            ${Compounds.art(sp.str)}<span class="times"></span><span class="peek">🔍 voir les perles</span>
          </button>
        </div>
        <div class="names">${sameName ? '' : `<div class="sname" title="${name}">${name}</div>`}${chem}</div>
        <div class="formula"><span class="fcoef"></span><span class="fname">${formulaHTML(sp.str)}</span></div>
        <div class="stepper">
          <button class="minus" aria-label="Retirer">−</button>
          <span class="coef">1</span>
          <button class="plus" aria-label="Ajouter">+</button>
        </div>
        <div class="jtype"></div>`;
      sp.card = card;
      sp.jewelsEl = $('.jewels', card);
      $('.minus', card).addEventListener('click', () => changeCoef(i, -1));
      $('.plus', card).addEventListener('click', () => changeCoef(i, +1));
      $('.cover', card).addEventListener('click', () => { Sound.init(); reveal(sp); });
      host.appendChild(card);
      sp.jewels = [];
      refreshSpecies(sp, false);
    });
    [left, right].forEach(side => {
      const cards = $$('.species', side);
      if (cards.length % 2) cards[cards.length - 1].classList.add('solo');   // la dernière, seule sur sa ligne, se centre
    });
    eq.append(left, middle, right);
    fitCodes();
  }

  // un long nom de chimiste rétrécit pour tenir sur une ligne
  function fitCodes() {
    $$('#equation .names .code').forEach(c => {
      c.style.fontSize = '';
      let size = parseFloat(getComputedStyle(c).fontSize);
      while (c.scrollWidth > c.clientWidth && size > 8) c.style.fontSize = (size -= .5) + 'px';
    });
  }

  function reveal(sp, { quiet = false } = {}) {
    if (sp.revealed) return;
    sp.revealed = true;
    sp.card.classList.add('revealed');
    for (let k = 0; k < sp.coef; k++) addJewel(sp, { delay: 150 + k * 60 });
    fitJewels(sp);
    refreshSpecies(sp, false);
    if (!quiet) {
      Sound.pop(2); Sound.beads(sp.atoms);
      const [x, y] = centerOf($('.ecrin', sp.card));
      FX.burst(x, y, { n: 16, speed: 5, size: [2, 5], colors: [...new Set(sp.atoms.map(a => ELEMENTS[a].color))], shapes: ['spark', 'bead'] });
    }
  }
  function revealAll() {
    const hidden = state.species.filter(sp => !sp.revealed);
    hidden.forEach(sp => reveal(sp, { quiet: true }));
    return hidden.length > 0;
  }

  // les bijoux rétrécissent pour tenir dans l'écrin : la carte ne change jamais de taille
  function fitJewels(sp) {
    const n = sp.jewels.length;
    if (!n) return;
    const box = sp.jewelsEl;
    const W = box.clientWidth, H = box.clientHeight, gap = 4;
    const [, , vw, vh] = sp.geom.svg.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number);
    const ratio = vw / vh;
    let best = 10;
    for (let cols = 1; cols <= n; cols++) {
      const rows = Math.ceil(n / cols);
      const w = Math.min((W - gap * (cols - 1)) / cols, (H - gap * (rows - 1)) / rows * ratio);
      best = Math.max(best, w);
    }
    const size = Math.floor(Math.min(best * .94, sp.geom.disp));
    sp.jewels.forEach(j => j.style.setProperty('--jw', size + 'px'));
  }

  function addJewel(sp, { delay = 0, sparkle = false } = {}) {
    const j = document.createElement('div');
    j.className = 'jewel enter';
    j.style.setProperty('--sway', rand(-4, 0).toFixed(2) + 's');
    const st = Math.min(45, 900 / sp.atoms.length);
    j.style.setProperty('--st', st + 'ms');
    j.innerHTML = sp.geom.svg;
    if (delay) $('svg', j).style.animationDelay = delay + 'ms';
    if (delay) $$('.bead', j).forEach(b => b.style.animationDelay = `${delay + 120 + (+b.style.getPropertyValue('--i')) * st}ms`);
    j.addEventListener('click', () => { Sound.init(); jiggle(j, sp.atoms); });
    sp.jewelsEl.appendChild(j);
    sp.jewels.push(j);
    setTimeout(() => j.classList.remove('enter'), delay + 700 + sp.atoms.length * st);
    if (sparkle) {
      requestAnimationFrame(() => {
        const [x, y] = centerOf(j);
        FX.burst(x, y, { n: 14, speed: 5, size: [2, 5], colors: [...new Set(sp.atoms.map(a => ELEMENTS[a].color))], shapes: ['spark', 'bead', 'star'] });
      });
    }
  }

  function removeJewel(sp) {
    const j = sp.jewels.pop();
    if (!j) return;
    const [x, y] = centerOf(j);
    j.remove();
    FX.burst(x, y, { n: 14, speed: 4, size: [3, 6], colors: [...new Set(sp.atoms.map(a => ELEMENTS[a].color))], shapes: ['bead'], gravity: .35 });
  }

  function jiggle(j, atoms) {
    j.classList.remove('jiggle'); void j.offsetWidth; j.classList.add('jiggle');
    if (atoms) Sound.beads(atoms, .035);
  }

  function refreshSpecies(sp, bump = true) {
    const c = $('.coef', sp.card), f = $('.fcoef', sp.card), t = $('.times', sp.card);
    c.textContent = sp.coef;
    f.textContent = sp.coef;
    t.textContent = '×' + sp.coef;
    f.classList.toggle('one', sp.coef === 1);
    if (bump) [c, f, t].forEach(el => { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); });
    const k = KIND[sp.geom.kind];
    const nb = sp.atoms.length;
    $('.jtype', sp.card).textContent = sp.revealed
      ? `${sp.coef} ${sp.coef > 1 ? k[1] : k[0]} · ${nb} perle${nb > 1 ? 's' : ''}`
      : 'perles cachées';
  }

  function changeCoef(i, d, { silent = false } = {}) {
    if (state.busy && !silent) return;
    Sound.init();
    const sp = state.species[i];
    const nv = sp.coef + d;
    if (nv < 1 || nv > MAX_COEF) {
      const st = $('.stepper', sp.card);
      st.classList.remove('nope'); void st.offsetWidth; st.classList.add('nope');
      Sound.nope();
      if (nv < 1) say('Il faut au moins <b>un</b> exemplaire de chaque composé ! 😉');
      else say(`Waouh, ${MAX_COEF} c\'est le maximum ! Essaie plutôt d\'en enlever ailleurs.`);
      return;
    }
    sp.coef = nv;
    if (d > 0) {
      if (sp.revealed) addJewel(sp, { sparkle: true });
      Sound.pop(nv); Sound.beads(sp.atoms, Math.min(45, 900 / sp.atoms.length) / 1000);
    } else {
      if (sp.revealed) removeJewel(sp);
      Sound.unpop();
    }
    if (sp.revealed) fitJewels(sp);
    refreshSpecies(sp);
    update();
  }


  /* =========================================================
     ATELIER : construire une molécule
     ========================================================= */
  const SP = 62;   // écart entre deux atomes
  const SR = 19;   // rayon d'un emplacement
  let picked = null;

  const valence = { H: 1, O: 2, N: 3, C: 4, Cl: 1, Si: 4, F: 1, S: 2 };   // nombre de « mains »
  const ATOM_CARD = {
    H: 'Le plus petit et le plus léger atome de l\'Univers. Il y en a dans l\'eau.',
    O: 'Le gaz que tes poumons vont chercher : environ 1/5 de l\'air.',
    C: 'L\'atome du charbon, des mines de crayon et des diamants. La base du vivant.',
    Cl: 'L\'atome du sel de cuisine et de l\'eau de Javel. Il n\'a qu\'une seule main.',
    Si: 'L\'atome du sable, du quartz et du verre. 4 mains, comme le carbone.',
    F: 'L\'atome du dentifrice et de la fluorine. Une seule main, comme le chlore.',
    S: 'L\'atome jaune des volcans. Cousin de l\'oxygène : 2 mains.',
    N: 'Presque 4/5 de l\'air ! On en met dans les engrais. Son symbole N vient de son autre nom, « nitrogène ».',
  };
  const OFFSETS = { 1: [0], 2: [-5.5, 5.5], 3: [-10, 0, 10] };

  // une perle de la palette avec ses mains tout autour
  function handBead(el) {
    const v = valence[el];
    let knobs = '';
    for (let k = 0; k < v; k++) {
      const a = -Math.PI / 2 + k * 2 * Math.PI / v + (v === 4 ? Math.PI / 4 : 0);
      knobs += `<circle class="knob" cx="${(13 * Math.cos(a)).toFixed(1)}" cy="${(13 * Math.sin(a)).toFixed(1)}" r="4.2"/>`;
    }
    return `<svg viewBox="-18 -18 36 36">${knobs}${beadMarkup(el, 0, 0, 0)}</svg>`;
  }

  // positions des fils qui arrivent sur chaque cercle
  function slotPorts(q, pts) {
    const ports = pts.map(() => []);
    q.bonds.forEach(([a, b, order]) => {
      const [x1, y1] = pts[a], [x2, y2] = pts[b];
      const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      OFFSETS[order].forEach(o => {
        const dx = -uy * o, dy = ux * o;
        ports[a].push({ x: ux * (SR + 3) + dx, y: uy * (SR + 3) + dy, angle: Math.atan2(uy, ux) });
        ports[b].push({ x: -ux * (SR + 3) + dx, y: -uy * (SR + 3) + dy, angle: Math.atan2(-uy, -ux) });
      });
    });
    return ports;
  }

  const fits = i => { const s = state.slots[i]; return !!s.placed && valence[s.placed] === state.ports[i].length; };

  // dessine les mains : accrochées (or), en trop (rouge) ; fil lâché = anneau rouge
  function drawHands() {
    state.slots.forEach((slot, i) => {
      const host = $(`#workshop .slot[data-i="${i}"] .hands`);
      if (!slot.placed) { host.innerHTML = ''; return; }
      const ports = state.ports[i], v = valence[slot.placed];
      let s = '';
      ports.forEach((p, k) => s += `<circle class="${k < v ? 'knob' : 'loose'}" cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="4.8"/>`);
      const used = ports.map(p => p.angle);
      for (let k = ports.length; k < v; k++) {
        // la main en trop se place dans le plus grand espace libre
        const sorted = [...used].sort((a, b) => a - b);
        let best = 0, angle = 0;
        sorted.forEach((a, n) => {
          const gap = (n + 1 < sorted.length ? sorted[n + 1] : sorted[0] + 2 * Math.PI) - a;
          if (gap > best) { best = gap; angle = a + gap / 2; }
        });
        angle = Math.atan2(Math.sin(angle), Math.cos(angle));
        used.push(angle);
        s += `<g class="extra"><circle cx="${((SR + 6) * Math.cos(angle)).toFixed(1)}" cy="${((SR + 6) * Math.sin(angle)).toFixed(1)}" r="5"/></g>`;
      }
      host.innerHTML = s;
    });
    state.q.bonds.forEach(([a, b], n) => $$(`#workshop .bond[data-b="${n}"]`).forEach(l => l.classList.toggle('ok', fits(a) && fits(b))));
  }

  function showAtomCard(el) {
    const card = $('#atom-card');
    card.innerHTML = `${handBead(el)}<div><b>${ELEMENTS[el].name} (${el}) · ${valence[el]} main${valence[el] > 1 ? 's' : ''}</b><span>${ATOM_CARD[el]}</span></div>`;
    card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop');
  }

  function buildWorkshop() {
    const q = state.q, w = $('#workshop');
    const pts = q.atoms.map(([, x, y]) => [x * SP, y * SP]);
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const pad = SR + 14;
    const vb = [Math.min(...xs) - pad, Math.min(...ys) - pad, Math.max(...xs) - Math.min(...xs) + 2 * pad, Math.max(...ys) - Math.min(...ys) + 2 * pad];
    let svg = '';
    state.ports = slotPorts(q, pts);
    q.bonds.forEach(([a, b, order], n) => {
      const [x1, y1] = pts[a], [x2, y2] = pts[b];
      const len = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / len, ny = (x2 - x1) / len;
      OFFSETS[order].forEach(o => svg += `<line class="bond" data-b="${n}" x1="${x1 + nx * o}" y1="${y1 + ny * o}" x2="${x2 + nx * o}" y2="${y2 + ny * o}"/>`);
    });
    pts.forEach(([x, y], i) => svg += `<g class="slot" data-i="${i}" transform="translate(${x},${y})"><circle class="hole" r="${SR}"/><g class="hands"></g><g class="content"></g></g>`);

    // perles proposées : celles de la molécule + quelques intruses
    const palette = [...new Set([...state.elements, 'H', 'O', 'C', 'N'])];
    state.palette = palette;
    picked = null;
    w.innerHTML = `
      <div class="model-card">
        ${Compounds.art(q.formula)}
        <div class="model-name" ${Compounds.codeText(q.formula).toLowerCase() === q.name.toLowerCase() ? 'hidden' : ''}>${q.name}</div>
        ${Compounds.code(q.formula, !!state.level.island.easyNames) ? `<div class="chem-name"><em>Nom de chimiste${!!state.level.island.easyNames ? '' : ' · touche les morceaux'}</em>${Compounds.code(q.formula, !!state.level.island.easyNames)}</div>` : ''}
      </div>
      <div class="bench">
        <svg class="mol" viewBox="${vb.join(' ')}" style="max-width:${Math.min(560, vb[2] * 1.6)}px">${svg}</svg>
        <div class="palette">${palette.map(e => `<button class="pbead" data-el="${e}" title="${ELEMENTS[e].name}">${handBead(e)}<span>${ELEMENTS[e].name}</span></button>`).join('')}</div>
        <div class="atom-card" id="atom-card">👆 Touche une perle pour lire sa carte d'identité.</div>
      </div>`;
    $('#game-legend').innerHTML = palette.filter(e => valence[e])
      .map(e => `<span class="legend-item">${beadIcon(e)}<b>${e}</b> ${valence[e]} main${valence[e] > 1 ? 's' : ''}</span>`).join('');

    $$('.slot', w).forEach(s => s.addEventListener('click', () => {
      if (state.busy) return;
      const i = +s.dataset.i, slot = state.slots[i];
      if (picked && slot.placed !== picked) placeBead(i, picked);
      else if (slot.placed) placeBead(i, null);
      else { Sound.nope(); say('Choisis d\'abord une perle en dessous 👇'); }
    }));
    $$('.pbead', w).forEach(b => {
      b.addEventListener('pointerdown', ev => startDrag(ev, b.dataset.el));
      b.addEventListener('click', () => pick(b.dataset.el));
    });
  }

  function pick(el) {
    Sound.init(); Sound.tick(el);
    picked = el;
    $$('#workshop .pbead').forEach(b => b.classList.toggle('picked', b.dataset.el === el));
    showAtomCard(el);
  }

  function startDrag(ev, el) {
    if (state.busy) return;
    pick(el);
    const x0 = ev.clientX, y0 = ev.clientY;
    let ghost = null;
    const col = ELEMENTS[el].color;
    const move = e => {
      if (!ghost && Math.hypot(e.clientX - x0, e.clientY - y0) > 8) {
        ghost = document.createElement('div');
        ghost.className = 'flyer';
        ghost.style.width = ghost.style.height = '40px';
        ghost.style.setProperty('--c', col);
        ghost.style.setProperty('--cl', mix(col, '#ffffff', .75));
        ghost.style.setProperty('--cd', mix(col, '#000000', .5));
        document.body.appendChild(ghost);
      }
      if (ghost) { ghost.style.left = (e.clientX - 20) + 'px'; ghost.style.top = (e.clientY - 20) + 'px'; }
    };
    const up = e => {
      removeEventListener('pointermove', move);
      removeEventListener('pointerup', up);
      removeEventListener('pointercancel', up);
      if (!ghost) return;
      ghost.remove();
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const slot = hit && hit.closest('.slot');
      if (slot && e.type === 'pointerup') placeBead(+slot.dataset.i, el);
    };
    addEventListener('pointermove', move);
    addEventListener('pointerup', up);
    addEventListener('pointercancel', up);
  }

  function placeBead(i, el) {
    Sound.init();
    const slot = state.slots[i];
    const wasFit = state.slots.map((_, k) => fits(k));
    slot.placed = el;
    const g = $(`#workshop .slot[data-i="${i}"]`);
    g.classList.toggle('filled', !!el);
    g.classList.remove('wrong');
    $('.content', g).innerHTML = el ? `<g class="drop-in"><g transform="scale(${SR / BR})">${beadMarkup(el, 0, 0, 0)}</g></g>` : '';
    if (el) {
      Sound.pop(2); Sound.tick(el);
      const [x, y] = centerOf(g);
      FX.burst(x, y, { n: 10, speed: 4, size: [2, 4], colors: [ELEMENTS[el].color, '#ffffff'], shapes: ['spark', 'bead'] });
    } else Sound.unpop();
    drawHands();
    // « clic ! » quand la perle s'emboîte parfaitement
    if (el && !wasFit[i] && fits(i)) setTimeout(() => Sound.star(0), 90);
    update();
  }


  /* =========================================================
     COMPTEUR + BALANCE
     ========================================================= */
  /* =========================================================
     ATOMES : protons, neutrons, électrons
     ========================================================= */
  const ZT = [null, ['H', 'Hydrogène'], ['He', 'Hélium'], ['Li', 'Lithium'], ['Be', 'Béryllium'], ['B', 'Bore'], ['C', 'Carbone'], ['N', 'Azote'],
    ['O', 'Oxygène'], ['F', 'Fluor'], ['Ne', 'Néon'], ['Na', 'Sodium'], ['Mg', 'Magnésium'], ['Al', 'Aluminium'], ['Si', 'Silicium'], ['P', 'Phosphore'],
    ['S', 'Soufre'], ['Cl', 'Chlore'], ['Ar', 'Argon'], ['K', 'Potassium'], ['Ca', 'Calcium']];
  const SHELLS = [2, 8, 8, 2], ORBITS = [58, 86, 112, 136];
  const PARTS = { p: { name: 'Protons', one: 'proton', max: 20 }, n: { name: 'Neutrons', one: 'neutron', max: 22 }, e: { name: 'Électrons', one: 'électron', max: 20 } };
  const zOf = sym => ZT.findIndex(x => x && x[0] === sym);
  const zName = z => (ZT[z] || [])[1];
  const vowel = w => /^[aeiouyhéè]/i.test(w);
  const theName = w => (vowel(w) ? 'l\'' : 'le ') + w.toLowerCase();
  const ofName = w => (vowel(w) ? 'd\'' : 'de ') + w.toLowerCase();
  const cap1 = w => w.charAt(0).toUpperCase() + w.slice(1);
  function shellsOf(e) { const out = []; let left = e; for (const cap of SHELLS) { if (left <= 0) break; out.push(Math.min(cap, left)); left -= cap; } return out; }
  function handsOf(z) { const sh = shellsOf(z); return SHELLS[sh.length - 1] - sh[sh.length - 1]; }
  const partIcon = t => `<svg viewBox="-10 -10 20 20" class="part-ic"><circle r="8.5" fill="url(#g-${t})"/>${t === 'n' ? '' : `<text y="3.8">${t === 'p' ? '+' : '−'}</text>`}</svg>`;

  // le dessin : noyau de perles + anneaux d'électrons qui tournent
  function atomSVG(p, n, e, { slots = true } = {}) {
    const sh = shellsOf(e);
    let s = '';
    for (let k = 0; k < Math.max(sh.length, 1); k++) {
      const R = ORBITS[k], cap = SHELLS[k], m = sh[k] || 0;
      let g = '';
      for (let j = 0; j < cap; j++) {
        const a = -Math.PI / 2 + j * 2 * Math.PI / cap, x = (R * Math.cos(a)).toFixed(1), y = (R * Math.sin(a)).toFixed(1);
        if (j < m) g += `<g class="el" transform="translate(${x} ${y})"><circle r="8" fill="url(#g-e)"/><text y="3.8">−</text></g>`;
        else if (slots) g += `<circle class="slot-e" cx="${x}" cy="${y}" r="5"/>`;
      }
      s += `<circle class="orbit" r="${R}"/><g><animateTransform attributeName="transform" type="rotate" from="0" to="${k % 2 ? -360 : 360}" dur="${16 + k * 8}s" repeatCount="indefinite"/>${g}</g>`;
    }
    const order = [];
    let pi = 0, ni = 0;
    for (let k = 0; k < p + n; k++) {
      if (ni >= n || (pi < p && pi * n <= ni * p)) { order.push('p'); pi++; } else { order.push('n'); ni++; }
    }
    let nuc = order.length ? '' : '<circle class="slot-nuc" r="14"/>';
    const rb = order.length <= 20 ? 9 : 7;      // perles plus grosses pour les petits noyaux
    for (let k = order.length - 1; k >= 0; k--) {
      const a = k * 2.39996, r = rb * .95 * Math.sqrt(k);
      nuc += `<g transform="translate(${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)})"><circle r="${rb}" fill="url(#g-${order[k]})"/>${order[k] === 'p' ? `<text y="3.6" style="font-size:${rb + 3}px">+</text>` : ''}</g>`;
    }
    return `<svg class="atom-svg" viewBox="-150 -150 300 300">${s}<g class="nucleus">${nuc}</g></svg>`;
  }

  const notation = (A, sym, charge = 0) => `<span class="nucl"><sup>${A}</sup><b>${sym}</b>${charge ? `<sup class="nucl-c">${chargeLabel(charge)}</sup>` : ''}</span>`;
  const atomParts = k => { const i = ATOM_INFO[k], Z = zOf(i.el); return { p: Z, n: i.A - Z, e: Z - i.charge }; };
  const atomLabel = k => { const i = ATOM_INFO[k]; return i.charge ? `Ion ${i.el}${chargeLabel(i.charge)}` : `${zName(zOf(i.el))} ${i.A}`; };

  // un extrait du tableau périodique : les 4 premières lignes
  const PT_POS = z => z === 1 ? [1, 1] : z === 2 ? [1, 8] : z <= 10 ? [2, z - 2] : z <= 18 ? [3, z - 10] : [4, z - 18];
  const ptableHTML = (mark = null) => `<div class="ptable">
      <div class="pt-title">Tableau périodique <small>(extrait)</small></div>
      ${ZT.slice(1).map(([sym, name], i) => { const z = i + 1, [r, c] = PT_POS(z); return `<button class="fz${sym === mark ? ' find' : ''}" data-z="${z}" title="${name}" style="grid-area:${r}/${c};--fc:${(ELEMENTS[sym] || {}).color || '#cfc4e6'}"><small>${z}</small>${sym}</button>`; }).join('')}
      <div class="pt-more">… et encore 98 autres !</div></div>`;

  function initAtom() {
    const q = state.q, Z = zOf(q.el), make = q.mode === 'build' || q.mode === 'ion';
    state.target = { p: Z, n: q.A - Z, e: Z - q.charge };
    state.atom = make ? { p: 0, n: 0, e: 0 } : { p: Z, n: q.A - Z, e: Z };
    state.locked = make ? [] : ['p', 'n', 'e'];
    state.answer = q.mode === 'who' || q.mode === 'meet' ? q.el : q.mode === 'hands' ? handsOf(Z) : null;
  }

  // plus on avance (île après île), moins l'objectif donne d'aide
  const bigBead = (el, lab = true) => `<svg class="big-bead" viewBox="-12 -12 24 24">${lab ? beadMarkup(el, 0, 0, 0) : beadMarkup(el, 0, 0, 0).replace(/<text[\s\S]*?<\/text>/, '').replace(/<title>[\s\S]*?<\/title>/, '')}</svg>`;
  function buildMeet() {
    const q = state.q, lab = $('#atomlab'), byName = q.ask === 'name', letters = q.letters !== false;
    const card = byName ? `<div class="meet-card mystery">${bigBead(q.el, letters)}<div class="meet-name">???</div></div>` : '';
    const goal = byName ? '🤔 <b>Comment s\'appelle cette perle ?</b>' : `🔎 Qui est <b>${theName(ELEMENTS[q.el].name)}</b> parmi ces 3 perles ?`;
    lab.innerHTML = `<div class="meet">${card}<div class="atom-goal">${goal}</div>
      <div class="atom-choices meet-choices">${q.choices.map(c => byName
        ? `<button class="btn achoice" data-c="${c}">${ELEMENTS[c].name}</button>`
        : `<button class="btn achoice bead-choice" data-c="${c}" aria-label="${letters ? 'Perle ' + c : 'Une perle'}">${bigBead(c, letters)}</button>`).join('')}</div></div>`;
    $$('.achoice', lab).forEach(b => b.addEventListener('click', () => pickAnswer(b)));
    $('#game-legend').innerHTML = '';
  }

  function buildAtomLab() {
    const q = state.q, lab = $('#atomlab'), tier = state.tier, Z = state.target.p;
    if (q.mode === 'meet') { buildMeet(); return; }
    const choice = q.mode === 'who' || q.mode === 'hands', hard = tier >= 3;
    const goal = {
      build: hard ? '🎯 Fabrique cet atome' : `🎯 Fabrique : <b>${q.name}</b>`,
      ion: hard ? '🎯 Fabrique cet ion' : `🎯 Fabrique l'ion <b>${q.el}<sup>${chargeLabel(q.charge)}</sup></b>`,
      who: '❓ <b>Qui suis-je ?</b>',
      hands: '✋ <b>Combien de mains ?</b>',
    }[q.mode];
    let card;
    if (q.mode === 'who') card = '<div class="aid-sym">?</div><div class="aid-name">Mystère…</div>';
    else if (q.mode === 'hands') card = `<div class="aid-sym">${q.el}</div><div class="aid-name">${zName(Z)}</div>`;
    else {
      const help = q.mode === 'ion'
        ? (tier <= 2 ? `<b>${chargeLabel(q.charge)}</b> = la charge = protons − électrons` : '')
        : (tier <= 1 ? `<b>${q.A}</b> = le nombre de masse = protons + neutrons` : '');
      card = `<small class="aid-k">🎯 Objectif</small><div class="aid-sym">${notation(q.A, q.el, q.charge)}</div>
        <div class="aid-name">${hard ? '?' : `${zName(Z)} ${q.A}`}</div>${help ? `<div class="aid-help">${help}</div>` : ''}`;
    }
    lab.innerHTML = `${choice ? `<div class="atom-goal">${goal}</div>` : ''}
      <div class="atom-main">
        <div class="atom-stage" id="atom-stage"></div>
        <div class="atom-side">
          <div class="atom-id">${card}</div>
          <div class="atom-rows">${['p', 'n', 'e'].map(t => {
            const lock = state.locked.includes(t);
            return `<div class="prow p-${t}${lock ? ' locked' : ''}" data-part="${t}">${partIcon(t)}<span class="pname">${PARTS[t].name}</span>
              ${lock ? '' : `<button class="pbtn minus" data-d="-1" aria-label="Retirer un ${PARTS[t].one}">−</button>`}
              <b class="pnum">0</b>
              ${lock ? '<span class="plock">🔒</span>' : `<button class="pbtn plus" data-d="1" aria-label="Ajouter un ${PARTS[t].one}">+</button>`}</div>`;
          }).join('')}</div>
        </div>
      </div>
      ${choice ? `<div class="atom-choices">${q.choices.map(c => `<button class="btn achoice" data-c="${c}">${q.mode === 'who' ? `${zName(zOf(c))} <small>(${c})</small>` : `${c} main${c > 1 ? 's' : ''}`}</button>`).join('')}</div>` : ''}
      ${ptableHTML()}`;
    $$('.pbtn', lab).forEach(b => b.addEventListener('click', () => changePart(b.closest('.prow').dataset.part, +b.dataset.d)));
    $$('.achoice', lab).forEach(b => b.addEventListener('click', () => pickAnswer(b)));
    $$('.fz', lab).forEach(f => f.addEventListener('click', () => {
      Sound.init(); Sound.pop(2);
      const z = +f.dataset.z;
      say(`N°${z} : <b>${zName(z)}</b> (${ZT[z][0]}). Son numéro, c'est son nombre de protons : ${z}.`);
    }));
    $('#game-legend').innerHTML = ['p', 'n', 'e'].map(t => `<span class="legend-item">${partIcon(t)} ${PARTS[t].name}</span>`).join('');
    refreshAtom(true);
  }

  // pas de nom ni de charge en direct : on ne le découvre qu'en vérifiant
  function refreshAtom(quiet = false) {
    const hideNum = state.q.mode === 'who' && state.tier >= 2;
    $('#atom-stage').innerHTML = atomSVG(state.atom.p, state.atom.n, state.atom.e);
    ['p', 'n', 'e'].forEach(t => {
      const el = $(`#atomlab .prow[data-part="${t}"] .pnum`);
      if (hideNum) el.textContent = '?'; else setNum(el, state.atom[t], quiet);
    });
  }

  function changePart(t, d) {
    if (state.busy || state.locked.includes(t)) return;
    Sound.init();
    const v = state.atom[t] + d;
    if (v < 0 || v > PARTS[t].max) { Sound.nope(); return; }
    state.atom[t] = v;
    if (d > 0) Sound.pop(t === 'e' ? 4 : 2); else Sound.unpop();
    $$('#atomlab .prow.hint-glow').forEach(r => r.classList.remove('hint-glow'));
    refreshAtom();
  }

  // on choisit une réponse (elle s'allume), puis ✓ valide ; retoucher la même réponse valide aussi
  function pickAnswer(btn) {
    if (state.busy || btn.disabled) return;
    Sound.init();
    if (btn.classList.contains('picked')) { jeu.check(); return; }
    $$('#atomlab .achoice.picked').forEach(b => b.classList.remove('picked'));
    btn.classList.add('picked');
    Sound.pop(3);
    $('#check-btn').classList.add('ready');
  }

  function answerAtom(btn) {
    if (String(state.answer) === btn.dataset.c) { btn.classList.add('right'); return { ok: true }; }
    btn.disabled = true; btn.classList.add('wrong'); shake(btn);
    const c = btn.dataset.c;
    let msg = state.q.mode === 'meet'
      ? `Oups, ça c'est la perle ${ofName(ELEMENTS[c].name)} : ${ELEMENTS[c].adj.replace(/s$/, '')}, avec un ${c}. ${state.q.ask === 'name' ? 'Regarde bien sa couleur et sa lettre !' : `Cherche la perle ${ELEMENTS[state.q.el].adj.replace(/s$/, '')} avec un <b>${state.q.el}</b>.`}`
      : state.q.mode === 'who'
      ? `Ce n'est pas moi ! ${cap1(theName(zName(zOf(c))))} a ${zOf(c)} protons. Compte bien les miens.`
      : 'Pas tout à fait : compte les petites places vides sur mon <b>dernier</b> anneau (le plus grand).';
    return { ok: false, msg };
  }

  function checkAtom() {
    const q = state.q, a = state.atom, t = state.target;
    if (q.mode === 'who' || q.mode === 'hands' || q.mode === 'meet') {
      const p = $('#atomlab .achoice.picked');
      if (!p) return { neutre: true, msg: 'Choisis d\'abord une réponse en dessous 👇, puis touche <b>✓</b>.' };
      p.classList.remove('picked'); $('#check-btn').classList.remove('ready');
      return answerAtom(p);
    }
    if (a.p === t.p && a.n === t.n && a.e === t.e) return { ok: true };
    shake($('#atom-stage'));
    const name = zName(t.p);
    let msg;
    if (a.p !== t.p) msg = !a.p ? 'Il faut d\'abord des <b>protons</b> au centre !'
      : `Avec ${a.p} proton${a.p > 1 ? 's' : ''}, ton atome est un atome ${ofName(zName(a.p))}. ` + (state.tier >= 3 ? 'Ce n\'est pas celui de l\'objectif : cherche son symbole dans le tableau.' : `${cap1(theName(name))} est le n°${t.p} du tableau.`);
    else if (a.n !== t.n) msg = `C'est bien un atome ${ofName(name)} ! Mais son nombre de masse fait ${a.p + a.n} au lieu de ${q.A}. Nombre de masse = protons + neutrons.`;
    else msg = q.mode === 'ion'
      ? `Le noyau est parfait 👌 mais ta charge est ${fmtCharge(a.p - a.e)}, il faut ${fmtCharge(q.charge)}. Chaque électron porte une charge −1.`
      : `Ton atome a une charge ${fmtCharge(a.p - a.e)}. Un atome tout simple a <b>autant d'électrons que de protons</b>.`;
    return { ok: false, msg };
  }

  // 1er appui : un rappel de cours (gratuit). Ensuite : un indice ciblé (−1★), jamais la réponse.
  function atomAide(step) {
    const q = state.q, a = state.atom, t = state.target;
    const choice = q.mode === 'who' || q.mode === 'hands' || q.mode === 'meet';
    if (!choice && a.p === t.p && a.n === t.n && a.e === t.e) return { done: 'Tout est déjà parfait ! Appuie sur <b>✓</b>' };
    if (step === 0) return { rappel: atomRappel() };
    if (choice) {
      const wrongs = $$('#atomlab .achoice:not(:disabled)').filter(b => b.dataset.c !== String(state.answer));
      if (wrongs.length < 2) return { rappel: atomRappel(), free: true };
      wrongs[0].disabled = true; wrongs[0].classList.add('out');
      Sound.unpop();
      return { say: '🧹 J\'ai retiré une mauvaise réponse !' };
    }
    const k = ['p', 'n', 'e'].find(x => a[x] !== t[x]), row = $(`#atomlab .prow[data-part="${k}"]`);
    row.classList.remove('hint-glow'); void row.offsetWidth; row.classList.add('hint-glow');
    return { say: `👀 Regarde bien tes <b>${PARTS[k].name.toLowerCase()}</b> : il y en a ${a[k] < t[k] ? 'pas assez' : 'trop'} !` };
  }

  // la petite histoire animée de l'atome, dans la fenêtre de victoire
  const elColor = sym => (ELEMENTS[sym] || {}).color || ['#ffb3d9', '#ffd23f', '#9be7ff', '#c3a6ff', '#a8f0c0'][zOf(sym) % 5];
  const outerE = sym => { const sh = shellsOf(zOf(sym)); return sh[sh.length - 1]; };
  function miniAtom(sym, x, y, ne, { lab = sym, extra = 0, at = 0, lab2 = '' } = {}) {
    let el = '';
    const tot = ne + extra;
    for (let j = 0; j < tot; j++) {
      const an = j * 2 * Math.PI / Math.max(tot, 1) - Math.PI / 2;
      el += `<circle cx="${(30 * Math.cos(an)).toFixed(1)}" cy="${(30 * Math.sin(an)).toFixed(1)}" r="4.5" fill="url(#g-e)"${j >= ne ? ` opacity="0"><set attributeName="opacity" to="1" begin="${at}s" fill="freeze"/></circle>` : '/>'}`;
    }
    const txt = (t, o, b) => `<text y="6" font-size="15" font-weight="700" fill="#3a2556" text-anchor="middle" opacity="${o}">${t}${b === undefined ? '' : `<set attributeName="opacity" to="${o ? 0 : 1}" begin="${b}s" fill="freeze"/>`}</text>`;
    return `<g transform="translate(${x} ${y})">
      <circle r="30" fill="none" stroke="rgba(120,90,170,.45)" stroke-dasharray="3 4"/>
      <g><animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="8s" repeatCount="indefinite"/>${el}</g>
      <circle r="17" fill="${elColor(sym)}" stroke="#fff" stroke-width="2"/>
      ${lab2 ? txt(lab, 1, at) + txt(lab2, 0, at) : txt(lab, 1)}</g>`;
  }
  const pop = (x, y, emo, cap, b) => `<g transform="translate(${x} ${y})"><g transform="scale(0)"><animateTransform attributeName="transform" type="scale" values="0;1.3;1" dur=".6s" begin="${b}s" fill="freeze"/>
      <g><animateTransform attributeName="transform" type="translate" values="0 0;0 -4;0 0" dur="1.8s" begin="${b + .6}s" repeatCount="indefinite"/>
      <text y="8" font-size="34" text-anchor="middle">${emo}</text></g>
      <text y="36" font-size="11" font-weight="600" fill="#3a2556" text-anchor="middle">${cap}</text></g></g>`;
  const ionLab = (sym, c) => `${sym}<tspan dy="-7" font-size="10">${chargeLabel(c)}</tspan>`;
  function atomScene(q) {
    const st = q.story || {};
    let s;
    if (q.mode === 'ion' && st.partner) {
      // l'atome donne (ou reçoit) ses électrons au partenaire, puis les deux ions s'attirent
      const give = q.charge > 0, k = Math.abs(q.charge), P = st.partner;
      const tA = 2.1 + k * .35, xA = 62, xB = 172;
      const eA = outerE(q.el), eB = outerE(P);
      let fly = '';
      for (let j = 0; j < k; j++) {
        const [fx, tx] = give ? [xA, xB] : [xB, xA], b = .7 + j * .35;
        fly += `<circle cx="${fx}" cy="50" r="4.5" fill="url(#g-e)"><animateMotion path="M0 0 Q${(tx - fx) / 2} -46 ${tx - fx} 0" dur=".9s" begin="${b}s" fill="freeze"/><set attributeName="opacity" to="0" begin="${tA}s" fill="freeze"/></circle>`;
      }
      const move = (dx, inner) => `<g><animateTransform attributeName="transform" type="translate" values="0 0;${dx} 0" dur=".5s" begin="${tA + .3}s" fill="freeze"/>${inner}</g>`;
      s = move(24, miniAtom(q.el, xA, 80, give ? eA - k : eA, { extra: give ? 0 : k, at: tA, lab2: ionLab(q.el, q.charge) }))
        + move(-24, miniAtom(P, xB, 80, give ? eB : eB - k, { extra: give ? k : 0, at: tA, lab2: ionLab(P, -q.charge) }))
        + fly
        + `<text x="117" y="140" font-size="11" font-weight="600" fill="#6d5a8a" text-anchor="middle" opacity="0">⚡ + et − s'attirent !<set attributeName="opacity" to="1" begin="${tA + .5}s" fill="freeze"/></text>`
        + `<text x="230" y="86" font-size="22" fill="#8b5cf6" text-anchor="middle" opacity="0">→<set attributeName="opacity" to="1" begin="${tA + .8}s" fill="freeze"/></text>`
        + pop(278, 72, st.result[0], st.result[1], tA + 1);
    } else {
      const Z = zOf(q.el), pics = st.pics || [];
      s = miniAtom(q.el, 60, 72, outerE(q.el)) + `<text x="60" y="128" font-size="11" font-weight="600" fill="#3a2556" text-anchor="middle">${zName(Z)}</text>`
        + `<text x="113" y="78" font-size="22" fill="#8b5cf6" text-anchor="middle">→</text>`
        + pics.map(([e, c], i) => pop(160 + i * 62, 64, e, c, .4 + i * .5)).join('');
    }
    return `<div class="scene atom-story" style="background:linear-gradient(#f4ecff,#e2f4ff)"><svg viewBox="0 0 320 160" font-family="Fredoka, sans-serif" aria-hidden="true">${s}</svg></div>`;
  }

  async function glowAtom() {
    const svg = $('#atom-stage .atom-svg') || $('#atomlab .achoice.right');
    if (svg) svg.classList.add('win');
    Sound.whoosh();
    const [x, y] = centerOf(svg);
    FX.burst(x, y, { n: 30, speed: 7, size: [2, 5], colors: ['#ff5a76', '#4fb0ff', '#fff'], shapes: ['spark', 'star'] });
    await sleep(1300);
  }

  const rowVars = e => {
    const col = ELEMENTS[e].color;
    return `--c:${col};--cl:${mix(col, '#ffffff', .75)};--cd:${mix(col, '#000000', .5)}`;
  };

  function buildCounter() {
    const c = $('#counter');
    const isBuild = state.q.type === 'build';
    const rows = isBuild ? state.palette : state.elements;
    let html = isBuild
      ? '<h3>🧮 Perles attendues</h3><div class="chead"><span>Posées</span><span></span><span>Il en faut</span></div>'
      : '<h3>🧮 Le comptoir des perles</h3>';
    html += rows.map(e => `<div class="crow" data-el="${e}" style="${rowVars(e)}">
        <div class="cside cL"><div class="mini-beads"></div><span class="cnum">0</span></div>
        <div class="cel">${beadIcon(e)}<span>${ELEMENTS[e].name}</span><b class="cstatus"></b></div>
        <div class="cside cR"><span class="cnum">0</span><div class="mini-beads"></div></div>
      </div>`).join('');
    if (state.expert) {
      html += `<div class="crow" data-el="charge">
        <div class="cside cL"><div class="mini-beads"></div><span class="cnum">0</span></div>
        <div class="cel"><span class="charm-chip plus">+</span><span>Charges</span><span class="charm-chip minus">−</span><b class="cstatus"></b></div>
        <div class="cside cR"><span class="cnum">0</span><div class="mini-beads"></div></div>
      </div>`;
    }
    c.innerHTML = html;
    c.hidden = !state.counterOpen;
    $('#count-btn').setAttribute('aria-pressed', String(!!state.counterOpen));
  }

  function setMiniBeads(host, n, cls = '') {
    const MAX = 24;
    const want = Math.min(n, MAX);
    if ((host.dataset.cls || '') !== cls) { host.innerHTML = ''; host.dataset.cls = cls; }
    let cur = $$('.mb', host);
    while (cur.length > want) { cur.pop().remove(); }
    const more = $('.mb-more', host);
    if (more) more.remove();
    for (let k = cur.length; k < want; k++) {
      const s = document.createElement('span'); s.className = 'mb ' + cls; host.appendChild(s);
    }
    if (n > MAX) { const m = document.createElement('span'); m.className = 'mb-more'; m.textContent = '+' + (n - MAX); host.appendChild(m); }
  }

  function setNum(el, v, quiet) {
    if (el.textContent !== String(v)) {
      el.textContent = v;
      if (!quiet) { el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    }
  }

  function setRow(key, l, r, quiet, cls = ['', '']) {
    const row = $(`.crow[data-el="${key}"]`);
    const [nl, nr] = $$('.cnum', row);
    const isCharge = key === 'charge';
    setNum(nl, isCharge ? fmtCharge(l) : l, quiet); setNum(nr, isCharge ? fmtCharge(r) : r, quiet);
    const [ml, mr] = $$('.mini-beads', row);
    setMiniBeads(ml, Math.abs(l), cls[0]); setMiniBeads(mr, Math.abs(r), cls[1]);
    const ok = l === r;
    row.classList.toggle('ok', ok); row.classList.toggle('ko', !ok);
    $('.cstatus', row).textContent = ok ? '✔' : '≠';
    return ok;
  }

  const countBy = list => list.reduce((o, e) => (o[e] = (o[e] || 0) + 1, o), {});

  function update(quiet = false) {
    if (state.q.type === 'atom') return;
    if (state.q.type === 'build') {
      const have = countBy(state.slots.map(s => s.placed).filter(Boolean));
      const need = countBy(state.slots.map(s => s.el));
      state.palette.forEach(e => {
        setRow(e, have[e] || 0, need[e] || 0, quiet);
        $(`.crow[data-el="${e}"]`).hidden = !have[e] && !need[e];   // intruses : visibles seulement si posées
      });
      return;
    }
    const { L, R, qL, qR } = tally();
    let allOk = true;
    for (const e of state.elements) if (!setRow(e, L[e], R[e], quiet)) allOk = false;
    if (state.expert) {
      const cls = q => q >= 0 ? 'charge-p' : 'charge-m';
      if (!setRow('charge', qL, qR, quiet, [cls(qL), cls(qR)])) allOk = false;
    }
    // balance : penche selon le nombre total de perles
    const tL = Object.values(L).reduce((a, b) => a + b, 0), tR = Object.values(R).reduce((a, b) => a + b, 0);
    const deg = Math.max(-20, Math.min(20, (tR - tL) * 3));
    const th = deg * Math.PI / 180, A = 62;
    $('#beam').style.transform = `rotate(${deg}deg)`;
    $('#panL').style.transform = `translate(${(A - A * Math.cos(th)).toFixed(2)}px, ${(-A * Math.sin(th)).toFixed(2)}px)`;
    $('#panR').style.transform = `translate(${(A * Math.cos(th) - A).toFixed(2)}px, ${(A * Math.sin(th)).toFixed(2)}px)`;
    $('#panL-num').textContent = tL;
    $('#panR-num').textContent = tR;
    $('#scale').classList.toggle('balanced', allOk && !$('#counter').hidden);
  }


  /* =========================================================
     VÉRIFICATION
     ========================================================= */
  function flashRow(key) {
    const row = $(`.crow[data-el="${key}"]`);
    row.classList.remove('flash-row'); void row.offsetWidth; row.classList.add('flash-row');
    setTimeout(() => row.classList.remove('flash-row'), 1900);
  }

  function checkBuild() {
    // Deux perles qui ont le même nombre de mains sont interchangeables (HF = FH en perles) :
    // on accepte la perle si elle a les mains du cercle et qu'elle fait partie de la molécule.
    const need = {};
    state.slots.forEach(s => need[s.el] = (need[s.el] || 0) + 1);
    const ok = state.slots.map(s => s.placed === s.el);
    ok.forEach((v, i) => { if (v) need[state.slots[i].el]--; });
    state.slots.forEach((s, i) => {
      if (ok[i] || !s.placed || valence[s.placed] !== valence[s.el] || !(need[s.placed] > 0)) return;
      need[s.placed]--; ok[i] = true;
    });
    const wrong = state.slots.map((s, i) => [s, i]).filter(([s], i) => s.placed && !ok[i]);
    const empty = state.slots.filter(s => !s.placed).length;
    if (!wrong.length && !empty) return { ok: true };
    shake($('#workshop .mol'));
    wrong.forEach(([, i]) => {
      const g = $(`#workshop .slot[data-i="${i}"]`);
      g.classList.remove('wrong'); void g.getBoundingClientRect(); g.classList.add('wrong');
    });
    let msg = wrong.length
      ? `Hmm, ${wrong.length > 1 ? `${wrong.length} perles ne s\'emboîtent pas` : 'une perle ne s\'emboîte pas'} (en rouge). Compare ses mains avec le nombre de fils du cercle.`
      : `C'est bien parti ! Il reste ${empty} cercle${empty > 1 ? 's' : ''} vide${empty > 1 ? 's' : ''}.`;
    return { ok: false, msg };
  }

  function checkEq() {
    const { L, R, qL, qR } = tally();
    const bad = state.elements.filter(e => L[e] !== R[e]);
    const badCharge = state.expert && qL !== qR;
    if (!bad.length && !badCharge) return { ok: true };

    const eq = $('#equation');
    const justRevealed = revealAll();
    shake(eq);
    setTimeout(() => {
      bad.forEach(e => $$(`.bead[data-el="${e}"]`, eq).forEach(b => b.classList.add('flash')));
      if (badCharge) $$('.charm', eq).forEach(c => c.classList.add('flash'));
      setTimeout(() => $$('.bead.flash, .charm.flash').forEach(b => b.classList.remove('flash')), 1900);
    }, justRevealed ? 1300 : 0);
    bad.forEach(flashRow);
    if (badCharge) flashRow('charge');

    let msg;
    if (bad.length) {
      const names = bad.slice(0, 2).map(elSpan).join(' et ');
      const e = bad[0];
      msg = `Pas encore ! Regarde les perles qui clignotent : ${names} ${bad.length > 1 ? 'ne sont pas équilibrées' : 'n\'est pas équilibré'}.`;
      if (bad.length === 1) msg += ` (${L[e]} à gauche, ${R[e]} à droite)`;
    } else {
      msg = `Les perles sont parfaites 👌 mais pas les <b>charges</b> ⚡ : ${fmtCharge(qL)} à gauche, ${fmtCharge(qR)} à droite. Le total des breloques doit être le même !`;
    }
    return { ok: false, msg };
  }

  /* =========================================================
     INDICE
     ========================================================= */
  const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
  const beadList = atoms => Object.entries(countBy(atoms)).map(([e, n]) => `${plural(n, 'perle')} ${ELEMENTS[e] ? ELEMENTS[e].adj.replace(/s$/, n > 1 ? 's' : '') : e} (${e})`).join(', ');

  // le rappel parle de l'atome de l'exercice : sa notation, et où le trouver dans le tableau
  function atomRappel() {
    const q = state.q, ion = q.mode === 'ion', k = Math.abs(q.charge);
    if (q.mode === 'build' || ion) {
      const x = `<div class="rp-nota">
          <div class="rp-part a"><b>${q.A}</b><i>le nombre de masse :<br>protons + neutrons</i></div>
          <div class="rp-part s"><b>${q.el}</b><i>le symbole :<br>cherche-le dans le tableau</i></div>
          ${ion ? `<div class="rp-part c"><b>${chargeLabel(q.charge)}</b><i>la charge :<br>protons − électrons</i></div>` : ''}
        </div>${ptableHTML(q.el)}`;
      return { t: `${ion ? '⚡' : '⚛️'} Comment lire ${notation(q.A, q.el, q.charge)} ?`, x, h: [
        `${partIcon('p')} <b>${q.el}</b> : trouve-le dans le tableau. Son <b>numéro</b> = son nombre de <b>protons</b>.`,
        `${partIcon('n')} <b>${q.A}</b>, en haut à gauche, c'est le <b>nombre de masse</b> = protons + neutrons. Donc neutrons = ${q.A} − protons.`,
        ion
          ? `${partIcon('e')} <b>${chargeLabel(q.charge)}</b>, en haut à droite, c'est la <b>charge</b>. Un électron compte <b>−1</b> : un ion ${q.charge > 0 ? '+' : '−'} a ${q.charge > 0 ? 'perdu' : 'gagné'} ${plural(k, 'électron')}, il en a donc ${k} de ${q.charge > 0 ? 'moins' : 'plus'} que de protons.`
          : `${partIcon('e')} Pas de charge écrite en haut à droite : l'atome est neutre, il a <b>autant d'électrons que de protons</b>.`,
      ] };
    }
    if (q.mode === 'meet') return { t: '🎨 Les perles-atomes', x: `<div class="rp-hands">${['H', 'O', 'C', 'N'].map(e => `<div>${beadIcon(e)}<b>${ELEMENTS[e].name}</b><small>${ELEMENTS[e].adj.replace(/s$/, '')} · ${e}</small></div>`).join('')}</div>`, h: [
      'Chaque sorte d\'atome a sa <b>couleur</b> de perle et son <b>symbole</b> : 1 ou 2 lettres.',
      'Le symbole, c\'est souvent la 1re lettre de son nom : <b>H</b> pour hydrogène, <b>O</b> pour oxygène, <b>C</b> pour carbone.',
      'Mais pas toujours : l\'azote s\'écrit <b>N</b>, car en latin il s\'appelle « nitrogenium » !'] };
    if (q.mode === 'who') return { t: '🔎 Comment trouver qui je suis ?', x: ptableHTML(), h: [
      `${partIcon('p')} Compte les perles <b>avec un +</b> dans mon noyau : ce sont mes protons.`,
      'Dans le tableau, le <b>petit numéro</b> de chaque case = son nombre de protons. Cherche le mien !',
      `${partIcon('n')} Les neutrons et ${partIcon('e')} les électrons ne changent pas qui je suis.`] };
    const ex = q.el === 'N' ? 'F' : 'N', z = zOf(ex), sh = shellsOf(z);
    return { t: '✋ Comment compter les mains ?', x: `<div class="rp-ex"><div class="rp-atom">${atomSVG(z, 0, z)}</div><div>Exemple : ${theName(zName(z))}, ${z} électrons.<br>${sh.join(' + ')} → il manque <b>${handsOf(z)}</b> sur le dernier anneau : <b>${plural(handsOf(z), 'main')}</b>.</div></div>`, h: [
      'Les électrons remplissent les anneaux dans l\'ordre : <b>2</b> places sur le 1er, <b>8</b> sur le 2e, <b>8</b> sur le 3e.',
      'Les <b>mains</b> = les places <b>vides</b> (les petits ronds en pointillés) sur le <b>dernier</b> anneau.'] };
  }

  // équation : on lit l'un de SES bijoux
  function eqRappel() {
    const sp = state.species.slice().sort((a, b) => b.atoms.length - a.atoms.length)[0], f = sp.str;
    const two = sp.atoms.concat(sp.atoms), svg = makeSpecies(f, 'L', 1).geom.svg;
    const h = [
      `Dans <b>${formulaHTML(f)}</b>, les <b>petits chiffres</b> comptent les perles d'<b>un</b> bijou : ${beadList(sp.atoms)}. On n'y touche jamais !`,
      `Le <b>grand nombre</b> devant multiplie tout le bijou : <b>2</b> ${formulaHTML(f)} = ${beadList(two)}.`,
      '<b>Rien ne se perd, rien ne se crée</b> : il faut autant de perles de chaque couleur à gauche et à droite.'];
    if (state.expert) h.push('Mode expert ⚡ : le <b>total des charges</b> (breloques + et −) doit aussi être le même des deux côtés.');
    return { t: '⚗️ Comment lire une formule ?', x: `<div class="rp-jewels"><div class="rp-j">${svg}</div><b>×2</b><div class="rp-j">${svg}</div><div class="rp-j">${svg}</div></div>`, h };
  }

  // construction : les mains des perles de CETTE molécule
  function molRappel() {
    const els = state.elements;
    return { t: '🔧 Les mains de tes perles', x: `<div class="rp-hands">${els.map(e => `<div>${beadIcon(e)}<b>${ELEMENTS[e].name}</b><span>${'✋'.repeat(valence[e])}</span><small>${plural(valence[e], 'main')}</small></div>`).join('')}</div>`, h: [
      'Un fil simple prend 1 main de chaque perle, un double fil 2, un triple fil 3.',
      'Toutes les mains doivent tenir un fil : aucune main vide, aucune main en trop !'] };
  }

  // construction : devinette, forme, rappel des mains (gratuits), puis tri des perles (−1★)
  function buildAide(step) {
    if (state.slots.every(s => s.placed === s.el)) return { done: 'Tout est déjà parfait ! Appuie sur <b>✓</b>' };
    const [riddle, shape] = state.q.hints;
    if (step === 0) return { say: `🔎 <b>Devinette :</b> ${riddle}` };
    if (step === 1) return { say: `📐 <b>La forme :</b> ${shape}` };
    if (step !== 3) return { rappel: molRappel() };
    {
      $$('#workshop .pbead').forEach(b => { if (!state.elements.includes(b.dataset.el)) b.classList.add('out'); });
      if (picked && !state.elements.includes(picked)) picked = null;
      Sound.unpop();
      return { say: '🧹 J\'ai rangé les perles qui ne servent pas. Regarde les mains de celles qui restent !' };
    }
  }

  // équation : un rappel, puis on montre QUELLE couleur regarder (mais pas le nombre)
  function eqAide(step) {
    const { L, R, qL, qR } = tally();
    const bad = state.elements.filter(e => L[e] !== R[e]), badCharge = state.expert && qL !== qR;
    if (!bad.length && !badCharge) return { done: 'Tout est déjà parfait ! Appuie sur <b>✓</b>' };
    if (step === 0) return { rappel: eqRappel() };
    if (bad.length) {
      const nb = e => state.species.filter(sp => sp.atoms.includes(e)).length;
      const e = bad.slice().sort((a, b) => nb(a) - nb(b))[0];
      state.species.filter(sp => sp.atoms.includes(e)).forEach(sp => {
        reveal(sp, { quiet: true });
        sp.card.classList.add('hinted');
        setTimeout(() => sp.card.classList.remove('hinted'), 2400);
      });
      if ($(`.crow[data-el="${e}"]`)) flashRow(e);
      return { say: `👀 Occupe-toi d'abord de ${elSpan(e)} : <b>${L[e]}</b> à gauche, <b>${R[e]}</b> à droite. Change le nombre devant un bijou qui brille.` };
    }
    return { say: `👀 Regarde les <b>charges</b> ⚡ : ${fmtCharge(qL)} à gauche, ${fmtCharge(qR)} à droite. Il faut le même total.` };
  }

  /* =========================================================
     VICTOIRE
     ========================================================= */
  function transformAnimation() {
    return new Promise(resolve => {
      const eq = $('#equation');
      const leftBeads = $$('.side-L .bead', eq), rightBeads = $$('.side-R .bead', eq);
      const byEl = {};
      rightBeads.forEach(b => (byEl[b.dataset.el] = byEl[b.dataset.el] || []).push(b));
      const used = {}, pairs = [];
      leftBeads.forEach(b => {
        const e = b.dataset.el, k = used[e] = (used[e] || 0);
        used[e]++;
        const t = byEl[e] && byEl[e][k];
        if (t) pairs.push([b, t]);
      });
      if (!pairs.length) return resolve();
      rightBeads.forEach(b => b.classList.add('await'));
      const N = pairs.length, gap = Math.min(70, 1700 / N), dur = 800;
      Sound.whoosh();
      pairs.forEach(([a, b], k) => {
        setTimeout(() => {
          if (!a.isConnected) return;
          const ca = $('circle', a).getBoundingClientRect(), cb = $('circle', b).getBoundingClientRect();
          const el = a.dataset.el, col = ELEMENTS[el].color;
          const f = document.createElement('div');
          f.className = 'flyer';
          f.style.width = f.style.height = ca.width + 'px';
          f.style.left = ca.left + 'px'; f.style.top = ca.top + 'px';
          f.style.setProperty('--c', col);
          f.style.setProperty('--cl', mix(col, '#ffffff', .75));
          f.style.setProperty('--cd', mix(col, '#000000', .5));
          document.body.appendChild(f);
          a.classList.add('gone');
          const dx = (cb.left + cb.width / 2) - (ca.left + ca.width / 2);
          const dy = (cb.top + cb.height / 2) - (ca.top + ca.height / 2);
          const lift = -rand(70, 160), s2 = cb.width / Math.max(1, ca.width);
          const anim = f.animate([
            { transform: 'translate(0,0) scale(1)' },
            { transform: `translate(${dx * .5}px, ${dy * .5 + lift}px) scale(1.7) rotate(180deg)`, offset: .5 },
            { transform: `translate(${dx}px, ${dy}px) scale(${s2}) rotate(360deg)` },
          ], { duration: dur, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' });
          anim.onfinish = () => {
            f.remove();
            b.classList.remove('await');
            b.classList.add('land');
            Sound.tick(el);
            FX.burst(cb.left + cb.width / 2, cb.top + cb.height / 2, { n: 5, speed: 3, size: [1.5, 3.5], colors: [col, '#fff'], shapes: ['spark', 'bead'], gravity: .05, life: [20, 40] });
          };
        }, k * gap);
      });
      setTimeout(() => { rightBeads.forEach(b => b.classList.remove('await')); resolve(); }, (N - 1) * gap + dur + 300);
    });
  }

  // la molécule construite « s'allume » perle après perle
  async function glowMolecule() {
    const slots = $$('#workshop .slot');
    for (const [k, g] of slots.entries()) {
      g.classList.add('glow');
      Sound.tick(state.slots[k].el);
      const [x, y] = centerOf(g);
      FX.burst(x, y, { n: 6, speed: 3, size: [2, 4], colors: [ELEMENTS[state.slots[k].el].color, '#fff'], shapes: ['spark', 'star'] });
      await sleep(Math.min(150, 1100 / slots.length));
    }
    $('#workshop .mol').classList.add('dance');
    await sleep(900);
  }


  /* =========================================================
     TUTO : 1 ou 2 bulles par type ; la toute première fabrication d'atome est guidée geste par geste
     ========================================================= */
  const findCell = z => () => { const c = $(`#atomlab .fz[data-z="${z}"]`); if (c) c.classList.add('find'); };
  const unfind = () => $$('#atomlab .fz.find').forEach(f => f.classList.remove('find'));
  const TUTOS = {
    eq: [
      ['#equation .species', 'Un <b>bijou</b> et sa formule. <b>+</b> et <b>−</b> changent le nombre de bijoux.'],
      ['#equation', 'But : <b>autant de perles de chaque couleur</b> des deux côtés de la flèche.'],
    ],
    ioneq: [['#equation .species', 'Les breloques <b>+</b> et <b>−</b> sont des charges : équilibre-les aussi !']],
    build: [
      ['#workshop .palette', 'Choisis une perle ici, puis pose-la sur un <b>rond vide</b>.'],
      ['#game-legend', 'Chaque <b>main</b> doit tenir un fil, ni plus ni moins.'],
    ],
    'atom-build': [['#atomlab .atom-rows', '<b>+</b> et <b>−</b> pour les protons, neutrons et électrons.']],
    'atom-ion': [['#atomlab .atom-id', 'Un <b>ion</b> a perdu ou gagné des électrons. Chaque électron compte <b>−1</b>.']],
    'atom-who': [
      ['#atomlab .atom-stage', 'Compte mes <b>protons</b> (les perles +)…'],
      ['#atomlab .ptable', '…et cherche ce <b>numéro</b> dans le tableau !'],
    ],
    'atom-hands': [['#atomlab .atom-stage', 'Les ronds vides de mon dernier anneau sont mes <b>mains</b>. Combien ?']],
    'atom-meet': [['#atomlab .atom-choices', 'Chaque atome a sa <b>couleur</b> et sa <b>lettre</b>. Choisis, puis <b>✓</b>.']],
    // la toute première fabrication d'atome : on guide chaque geste (4 bulles)
    'coach-p1': [
      { sel: '#atomlab .aid-sym sup', txt: 'Ce petit <b>1</b>, c\'est le nombre de perles du noyau : <b>protons + neutrons</b>. Combien en tout ?', ask: [0, 1, 2], ok: 1, miss: 'Regarde bien le petit nombre en haut à gauche du H 😉' },
      { sel: '#atomlab .fz[data-z="1"]|#atomlab .prow[data-part="p"]', txt: 'L\'hydrogène est la case <b>n°1</b> du tableau : <b>1 proton</b>. Ajoute-le avec <b>+</b> !', enter: findCell(1), leave: unfind, wait: () => state.atom.p === 1 },
      { sel: '#atomlab .prow[data-part="n"]|#atomlab .prow[data-part="e"]', txt: '1 perle en tout = le proton : <b>0 neutron</b>. Et <b>autant d\'électrons que de protons</b> : ajoute 1 électron.', wait: () => state.atom.p === 1 && state.atom.n === 0 && state.atom.e === 1 },
      { sel: '#check-btn', txt: 'Ton atome est prêt : touche <b>✓</b> ! 🎉', wait: () => state.busy },
    ],
  };

  /* =========================================================
     LES TROIS TYPES D'EXERCICES
     ========================================================= */
  // ce qui est commun aux trois : l'état de la question, les outils et la zone de jeu
  function prep(zone, q, st) {
    state = st;
    const isBuild = q.type === 'build', isAtom = q.type === 'atom';
    // la calculette reste ouverte si on rejoue le même exercice, mais se range dès qu'on en change
    Object.assign(state, { species: [], counterOpen: !!st.keep.counterOpen, counterUsed: !!st.keep.counterOpen, expert: !!(st.level && st.level.expert), tier: st.lab ? 9 : st.ii });
    $('#reveal-btn').hidden = isBuild || isAtom;
    $('#count-btn').hidden = isAtom;
    $('#game-legend').innerHTML = '';
    document.body.classList.toggle('atom-q', isAtom);
    zone.innerHTML = isAtom ? '<div id="atomlab" class="atomlab"></div>'
      : `<div id="${isBuild ? 'workshop' : 'equation'}" class="${isBuild ? 'workshop' : 'equation'}"></div><div id="counter" class="counter" hidden></div>`;
  }

  const ATOM_WIN = { meet: () => `Oui ! C'est ${theName(zName(state.target.p))} ! 🎉 Tu le reconnaîtras partout.`, build: q => `Bravo ! Tu as fabriqué un atome ${ofName(q.name)} ⚛️`, ion: q => `Bravo ! Voici l'ion ${q.el}<sup>${chargeLabel(q.charge)}</sup> ⚡`,
    who: () => `Bien trouvé : je suis ${theName(zName(state.target.p))} ! 🎉`, hands: () => `Exactement : ${state.answer} main${state.answer > 1 ? 's' : ''} ! 🎉` };

  const common = {
    label: questionLabel,
    fitDesktop: q => q.type === 'atom',
    refit() { fitCodes(); if (state) state.species.forEach(sp => sp.card && sp.card.isConnected && fitJewels(sp)); },
    winColors: q => (q.type === 'atom' ? ['#ff5a76', '#4fb0ff', '#c9c3dc'] : state.elements.map(e => ELEMENTS[e].color)).concat(['#ff6fb5', '#ffd23f']),
  };

  const atom = j => (bind(j), {
    ...common,
    icone: q => q.mode === 'meet' ? '👋' : '⚛️',
    tutos: Object.fromEntries(Object.entries(TUTOS).filter(([k]) => k.startsWith('atom-') || k.startsWith('coach-'))),
    tutoKind: q => 'atom-' + q.mode,
    title: (q, st) => {
      const hard = (q.mode === 'build' || q.mode === 'ion') && st.ii >= 3;
      return hard ? (q.mode === 'ion' ? 'Fabrique cet ion' : 'Fabrique cet atome') : q.mode === 'build' ? `Fabrique : ${q.name}` : q.name;
    },
    build(zone, q, st) {
      prep(zone, q, st);
      state.elements = [];
      initAtom();
      buildAtomLab();
    },
    intro(q) {
      if (q.tuto === 1) return save.tuto && save.tuto['coach-p1'] ? q.clue : 'Ouvrons un atome ! 🔍 Je te guide 👇';
      if (q.note) return [q.note, 'oh'];
      if ((q.mode === 'build' || q.mode === 'ion') && state.tier >= 3) return 'À toi ! Lis bien l\'objectif et cherche l\'atome dans le tableau périodique 🔎';
      return q.clue + (q.mode === 'build' || q.mode === 'ion' ? ' Utilise les boutons <b>+</b> et <b>−</b>, puis <b>✓</b>.' : ' Choisis ta réponse, puis <b>✓</b>.');
    },
    check: checkAtom,
    aide: atomAide,
    async celebrate(q) { say(ATOM_WIN[q.mode](q), 'happy'); await glowAtom(); },
    winCenter: () => $('#atom-stage') || $('#atomlab .meet'),
    winText(q) {
      const t = state.target;
      return q.mode === 'meet' ? `<span class="meet-win">${beadIcon(q.el)}</span> <span class="c">${q.el}</span> = ${zName(t.p)}`
        : q.mode === 'who' ? `<span class="c">${zName(t.p)}</span> : n°${t.p}, donc ${t.p} protons`
        : q.mode === 'hands' ? `${zName(t.p)} : <span class="c">${state.answer}</span> main${state.answer > 1 ? 's' : ''}`
        : `${t.p} protons + ${t.n} neutrons + ${t.e} électrons = <span class="c">${q.mode === 'ion' ? `${q.el}<sup>${chargeLabel(q.charge)}</sup>` : `${zName(t.p)} ${q.A}`}</span>`;
    },
    winScene(q) { const t = state.target; return `<div class="atom-win"><div class="scene art-scene atom-scene">${atomSVG(t.p, t.n, t.e, { slots: q.mode === 'hands' })}</div>${atomScene(q)}</div>`; },
  });

  const build = j => (bind(j), {
    ...common,
    icone: '🔧',
    free: 3,          // devinette, forme et rappel des mains sont gratuits
    tuto: TUTOS.build,
    title: q => `Construis : ${q.name}`,
    build(zone, q, st) {
      prep(zone, q, st);
      state.slots = q.atoms.map(([el]) => ({ el, placed: null }));
      state.elements = [...new Set(q.atoms.map(a => a[0]))];
      buildWorkshop();
      buildCounter(); update(true);
    },
    intro: q => q.tuto === 1 ? 'Ta première équation ! 👋 <b>Clique sur un dessin</b> pour voir ses perles, puis utilise <b>+</b> et <b>−</b> pour avoir <b>autant de perles de chaque couleur</b> à gauche et à droite.'
      : q.tuto === 2 ? 'Astuce : le bouton <b>🧮 Compter les perles</b> compte chaque couleur des deux côtés. Rien ne se perd, rien ne se crée !'
      : `${q.clue} <b>Touche une perle</b> pour lire sa carte, puis un cercle (ou fais-la glisser). Chaque fil doit être tenu par une « main » !`,
    check: checkBuild,
    aide: buildAide,
    async celebrate(q) { say(`Magnifique ! Tu as fabriqué une molécule de <b>${q.name}</b> 🎉`, 'happy'); await glowMolecule(); },
    winCenter: () => $('#workshop .mol'),
    winText: q => `${q.name} = <span class="c">${formulaHTML(q.formula)}</span>${Compounds.code(q.formula, true)}`,
    winScene: q => `<div class="scene art-scene">${Compounds.art(q.formula)}</div>`,
  });

  const TIPS = [
    'Commence par la perle qui n\'apparaît que dans un seul bijou de chaque côté.',
    'Garde l\'hydrogène et l\'oxygène pour la fin, c\'est souvent plus facile !',
    'Si tu bloques sur un nombre impair, essaie de tout doubler.',
    'Observe la balance : elle penche du côté qui a le plus de perles.',
  ];
  const sideHTML = s => state.species.filter(sp => sp.side === s).map(sp => (sp.coef > 1 ? `<span class="c">${sp.coef}</span> ` : '') + formulaHTML(sp.str)).join(' + ');
  const eq = j => (bind(j), {
    ...common,
    icone: '⚗️',
    tutos: { eq: TUTOS.eq, ioneq: TUTOS.ioneq },
    tutoKind: (q, st) => st.expert ? 'ioneq' : 'eq',
    build(zone, q, st) {
      prep(zone, q, st);
      q.r.forEach((f, i) => state.species.push(makeSpecies(f, 'L', q.sol[i])));
      q.p.forEach((f, i) => state.species.push(makeSpecies(f, 'R', q.sol[q.r.length + i])));
      if (q.start) state.species.forEach((sp, i) => sp.coef = q.start[i]);
      state.elements = [];
      state.species.forEach(sp => sp.atoms.forEach(a => { if (!state.elements.includes(a)) state.elements.push(a); }));
      $('#game-legend').innerHTML = state.elements
        .map(e => `<span class="legend-item">${beadIcon(e)}<b>${e}</b> ${ELEMENTS[e].name}</span>`).join('') +
        (state.expert ? `<span class="legend-item"><span class="charm-chip plus">+</span><span class="charm-chip minus">−</span> breloques de charge</span>` : '');
      buildEquation();
      buildCounter(); update(true);
    },
    intro(q, st) {
      if (q.lab) return [`Ça réagit ! ✨ Voici ce qui se forme. <b>Équilibre la réaction</b> pour l'ajouter à ton livre du labo 📖`, 'happy'];
      if (q.tuto === 1) return 'Ta première équation ! 👋 <b>Clique sur un dessin</b> pour voir ses perles, puis utilise <b>+</b> et <b>−</b> pour avoir <b>autant de perles de chaque couleur</b> à gauche et à droite.';
      if (q.tuto === 2) return 'Astuce : le bouton <b>🧮 Compter les perles</b> compte chaque couleur des deux côtés. Rien ne se perd, rien ne se crée !';
      if (st.boss) return ['👑 <b>Le boss du niveau !</b> Équilibre avant la fin du chrono pour gagner une couronne bonus.', 'oh'];
      if (st.expert && st.qi === 0) return 'Mode expert ⚡ ! Certains bijoux portent des <b>breloques</b> <span class="charm-chip plus">+</span> ou <span class="charm-chip minus">−</span>. Il faut équilibrer les perles <b>et</b> le total des charges !';
      if (q.note) return [q.note, 'oh'];
      return TIPS[(st.qi || 0) % TIPS.length];
    },
    check: checkEq,
    aide: eqAide,
    async celebrate() {
      say('Équilibré ! 🎉 Regarde : les perles <b>changent juste de bijou</b>… aucune ne disparaît !', 'happy');
      if (revealAll()) await sleep(1500);
      await transformAnimation();
      $$('#equation .jewel').forEach((jw, k) => { jw.style.setProperty('--cd', (k * 50) + 'ms'); jw.classList.remove('celebrate'); void jw.offsetWidth; jw.classList.add('celebrate'); });
    },
    winCenter: () => $('#scale'),
    winText: () => `${sideHTML('L')} → ${sideHTML('R')}`,
    winNotes() {
      const notes = [], g = state.species.map(s => s.coef).reduce(gcd);
      if (!state.counterUsed) notes.push('🧠 Et sans la calculette, en plus : chapeau !');
      if (g > 1) notes.push(`Astuce : tous tes nombres se divisent par ${g}, tu aurais pu faire plus simple !`);
      return notes;
    },
    winScene: q => Scenes.render(q.scene),
  });

  Object.assign(window.TYPES, { atom, build, eq });

  /* =========================================================
     POUR LE RESTE DU JEU
     ========================================================= */
  // les sons des perles : chaque élément a sa note
  function sound(S) {
    S.lastTick = 0;
    S.beads = function (atoms, stagger = .045) {
      atoms.slice(0, 14).forEach((el, i) => this.tone(EL_NOTE[el] || 880, { dur: .09, type: 'triangle', vol: .06, when: .14 + i * stagger }));
    };
    S.tick = function (el) {
      const now = performance.now();
      if (now - this.lastTick < 28) return;
      this.lastTick = now;
      const f = EL_NOTE[el] || 880;
      this.tone(f, { dur: .14, vol: .1 });
      this.tone(f * 2, { dur: .08, vol: .03 });
    };
  }
  // la calculette 🧮 : elle reste ouverte quand on rejoue la même question
  function toggleCounter() {
    state.counterOpen = state.keep.counterOpen = !state.counterOpen;
    if (state.counterOpen) state.counterUsed = true;
    $('#counter').hidden = !state.counterOpen;
    $('#count-btn').setAttribute('aria-pressed', String(state.counterOpen));
    update(true);
  }

  // auto-vérification des questions des îles (console)
  function selfTest() {
    LEVELS.forEach(level => level.questions.forEach((q, qi) => {
      const bad = msg => console.error(`${level.id}, question ${qi + 1} (${q.id}) : ${msg}`);
      if (q.type === 'atom') {
        const Z = zOf(q.el);
        if (Z < 1) bad('élément inconnu ' + q.el);
        else if (q.A < Z || q.A - Z > PARTS.n.max || Z - q.charge < 0 || Z - q.charge > PARTS.e.max) bad('atome impossible');
        else if ((q.mode === 'who' || q.mode === 'meet') && !q.choices.includes(q.el)) bad('la bonne réponse manque');
        else if (q.mode === 'hands' && !q.choices.includes(handsOf(Z))) bad('la bonne réponse manque');
        return;
      }
      (q.type === 'build' ? [q.formula] : [...q.r, ...q.p]).forEach(f => { if (!Compounds.has(f) || !Compounds.info[f]) bad('pas de dessin ou de fiche pour ' + f); });
      if (q.type === 'build') {
        const a = countBy(q.atoms.map(x => x[0])), b = countBy(parseSpecies(q.formula).atoms);
        if (Object.keys({ ...a, ...b }).some(e => a[e] !== b[e])) bad('atomes différents de la formule');
        q.atoms.forEach(([el], i) => {
          const hands = q.bonds.reduce((n, [x, y, o]) => n + (x === i || y === i ? o : 0), 0);
          if (hands !== valence[el]) bad(`l'atome ${i} (${el}) a ${hands} liaisons`);
        });
        return;
      }
      const balanced = coefs => {
        const cnt = { L: {}, R: {} }, ch = { L: 0, R: 0 };
        [...q.r.map(f => [f, 'L']), ...q.p.map(f => [f, 'R'])].forEach(([f, s], k) => {
          const x = parseSpecies(f);
          x.atoms.forEach(e => cnt[s][e] = (cnt[s][e] || 0) + coefs[k]);
          ch[s] += x.charge * coefs[k];
        });
        return Object.keys({ ...cnt.L, ...cnt.R }).every(e => cnt.L[e] === cnt.R[e]) && ch.L === ch.R;
      };
      if (!balanced(q.sol)) bad('solution mal équilibrée');
      if (balanced(q.start || q.sol.map(() => 1))) bad('déjà équilibrée au départ');
    }));
  }

  window.Chimie = {
    ELEMENTS, ATOM_INFO, atomKey, atomSVG, atomParts, atomLabel, beadIcon, mix,
    parseSpecies, formulaHTML, formulaText, zOf, chargeLabel, notation, makeSpecies, revealAll: () => revealAll(), toggleCounter, sound, selfTest,
  };
})();
