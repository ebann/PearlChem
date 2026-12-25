/* PearlChem — L'Atelier des Perles
   Mini-jeu d'équilibrage d'équations chimiques avec des bijoux de perles. */
(() => {
  'use strict';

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

  /* =========================================================
     OUTILS
     ========================================================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);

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

  /* =========================================================
     SAUVEGARDE
     ========================================================= */
  const LEVELS = window.LEVELS, ISLANDS = window.ISLANDS;
  const SAVE_KEY = 'pearlchem.v2';
  const blank = () => ({ stars: {}, crowns: {}, collection: {}, atoms: {}, open: {}, lab: {}, tried: {}, muted: false, name: '', v: 0, tuto: {} });
  const save = (() => {
    try { return Object.assign(blank(), JSON.parse(localStorage.getItem(SAVE_KEY))); }
    catch (e) { return blank(); }
  })();
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const UNLOCK_ALL = /[?&]all\b/.test(location.search);

  const qid = (li, qi) => LEVELS[li].questions[qi].id;
  // les questions s'ouvrent une par une ; un niveau s'ouvre quand le précédent est terminé
  const islandOf = li => ISLANDS.indexOf(LEVELS[li].island);
  const stageDone = li => LEVELS[li].questions.every(q => save.stars[q.id]);
  const islandPath = ii => ISLANDS[ii].levels.flatMap(li => LEVELS[li].questions.map((q, qi) => [li, qi]));

  // une île s'ouvre quand le pont est construit (étape d'une île voisine finie)
  function islandOpen(ii) {
    if (UNLOCK_ALL || ii === 0) return true;
    const isl = ISLANDS[ii], from = LEVELS.findIndex(l => l.id === isl.after);
    if (from >= 0 && stageDone(from)) return true;
    return isl.levels.some(li => LEVELS[li].questions.some(q => save.open[q.id] || save.stars[q.id]));
  }

  function isUnlocked(li, qi) {
    if (UNLOCK_ALL) return true;
    const level = LEVELS[li], id = level.questions[qi].id;
    if (save.open[id] || save.stars[id]) return true;                // déjà ouverte un jour
    // ajoutée avant une question déjà réussie de la même île
    const path = islandPath(islandOf(li)).map(([l, k]) => LEVELS[l].questions[k].id);
    if (path.slice(path.indexOf(id)).some(k => save.stars[k])) return true;
    if (qi > 0) return !!save.stars[level.questions[qi - 1].id];
    const isl = level.island, s = isl.levels.indexOf(li);
    return s > 0 ? stageDone(isl.levels[s - 1]) : islandOpen(islandOf(li));
  }

  // on note tout ce qui est ouvert, pour qu'une mise à jour ne le reverrouille pas
  function rememberOpen() {
    if (UNLOCK_ALL) { persist(); return; }
    LEVELS.forEach((level, li) => level.questions.forEach((q, qi) => { if (isUnlocked(li, qi)) save.open[q.id] = 1; }));
    persist();
  }

  // la prochaine question à jouer (dans une île donnée, ou n'importe où)
  function nextQuestion(only = null) {
    for (let ii = 0; ii < ISLANDS.length; ii++) {
      if ((only !== null && ii !== only) || !islandOpen(ii)) continue;
      const f = islandPath(ii).find(([li, qi]) => isUnlocked(li, qi) && !save.stars[LEVELS[li].questions[qi].id]);
      if (f) return [ii, ...f];
    }
    return null;
  }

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
  const atomKey = q => q.mode === 'ion' ? q.el + (q.charge > 0 ? '+' : '−') + Math.abs(q.charge) : q.el + q.A;
  const ATOM_INFO = {};
  LEVELS.forEach(l => l.questions.forEach(q => {
    if (q.type === 'atom') { const k = atomKey(q); ATOM_INFO[k] = ATOM_INFO[k] || { el: q.el, A: q.A, charge: q.mode === 'ion' ? q.charge : 0, fact: q.fact, q }; }
  }));
  const ALL_ATOMS = Object.keys(ATOM_INFO);
  const ALL_REACTIONS = LEVELS.flatMap(l => l.questions.filter(q => q.type === 'eq'));
  const COLLECTABLE = ALL_COMPOUNDS.length + ALL_ATOMS.length + ALL_REACTIONS.length + LAB_Q.length;
  const collected = () => ALL_COMPOUNDS.filter(f => save.collection[f]).length + ALL_ATOMS.filter(k => save.atoms[k]).length + ALL_REACTIONS.filter(q => save.stars[q.id]).length + LAB_Q.filter(q => save.lab[q.key]).length;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* =========================================================
     SONS (WebAudio, synthétisés)
     ========================================================= */
  const Sound = {
    ctx: null, master: null, lastTick: 0,
    init() {
      try {
        if (!this.ctx) {
          const AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          this.ctx = new AC();
          this.master = this.ctx.createGain();
          this.master.gain.value = .55;
          this.master.connect(this.ctx.destination);
        }
        if (this.ctx.state === 'suspended') this.ctx.resume();
      } catch (e) { /* pas de son */ }
    },
    tone(f, { dur = .15, type = 'sine', vol = .2, when = 0, to = null, attack = .006 } = {}) {
      if (save.muted || !this.ctx) return;
      const t = this.ctx.currentTime + when;
      const o = this.ctx.createOscillator(), g = this.ctx.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, t);
      if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur);
      g.gain.setValueAtTime(.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + attack);
      g.gain.exponentialRampToValueAtTime(.0001, t + dur);
      o.connect(g); g.connect(this.master);
      o.start(t); o.stop(t + dur + .05);
    },
    // vibrations (Android ; l'iPhone les ignore) : coupées avec le son
    buzz(p) { try { if (!save.muted && navigator.vibrate && matchMedia('(pointer: coarse)').matches) navigator.vibrate(p); } catch (e) { /* rien */ } },
    pop(level = 1) { this.buzz(8); const f = 360 + level * 35; this.tone(f, { dur: .16, to: f * 2.3, vol: .22 }); },
    unpop() { this.buzz(6); this.tone(620, { dur: .2, to: 200, vol: .18, type: 'triangle' }); },
    beads(atoms, stagger = .045) {
      atoms.slice(0, 14).forEach((el, i) => this.tone(EL_NOTE[el] || 880, { dur: .09, type: 'triangle', vol: .06, when: .14 + i * stagger }));
    },
    tick(el) {
      const now = performance.now();
      if (now - this.lastTick < 28) return;
      this.lastTick = now;
      const f = EL_NOTE[el] || 880;
      this.tone(f, { dur: .14, vol: .1 });
      this.tone(f * 2, { dur: .08, vol: .03 });
    },
    nope() { this.buzz([20, 40, 20]); this.tone(180, { dur: .12, type: 'square', vol: .04 }); },
    click() { this.tone(900, { dur: .05, vol: .05, type: 'triangle' }); },
    error() {
      this.buzz([60, 60, 90]);
      this.tone(330, { dur: .18, type: 'triangle', vol: .16, to: 300 });
      this.tone(247, { dur: .32, type: 'triangle', vol: .16, when: .16, to: 215 });
    },
    whoosh() { this.buzz(30); this.tone(300, { dur: .5, to: 1200, vol: .05, type: 'sawtooth' }); },
    win() {
      this.buzz([40, 50, 40, 50, 120]);
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.tone(f, { dur: .35, type: 'triangle', vol: .15, when: i * .09 });
        this.tone(f * 2, { dur: .25, vol: .035, when: i * .09 });
      });
      [523.25, 659.25, 783.99, 1046.5].forEach(f => this.tone(f, { dur: 1.2, vol: .06, when: .5 }));
    },
    star(i) {
      this.buzz(25 + i * 15);
      const f = [784, 988, 1175][i] || 1175;
      this.tone(f, { dur: .55, vol: .16 });
      this.tone(f * 2.01, { dur: .35, vol: .05 });
      this.tone(f * 3, { dur: .2, vol: .025 });
    },
  };

  /* =========================================================
     EFFETS : confettis de perles (canvas)
     ========================================================= */
  const FX = {
    cv: null, ctx: null, parts: [], running: false, dpr: 1,
    init() {
      this.cv = $('#fx'); this.ctx = this.cv.getContext('2d');
      const resize = () => {
        this.dpr = Math.min(2, window.devicePixelRatio || 1);
        this.cv.width = innerWidth * this.dpr; this.cv.height = innerHeight * this.dpr;
      };
      resize(); addEventListener('resize', resize);
    },
    burst(x, y, { n = 20, colors = ['#ff6fb5', '#8b5cf6', '#3fb5ff', '#ffd23f'], speed = 6, size = [3, 7],
      gravity = .22, life = [50, 90], angle = -Math.PI / 2, spread = Math.PI * 2, shapes = ['bead', 'star', 'spark'] } = {}) {
      for (let i = 0; i < n; i++) {
        const a = angle + (Math.random() - .5) * spread, s = rand(speed * .35, speed);
        this.parts.push({
          x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: gravity,
          r: rand(size[0], size[1]), c: colors[(Math.random() * colors.length) | 0],
          shape: shapes[(Math.random() * shapes.length) | 0],
          rot: rand(0, 6.3), vr: rand(-.2, .2), life: rand(life[0], life[1]), age: 0,
        });
      }
      this.start();
    },
    rain(colors, n = 140) {
      for (let i = 0; i < n; i++) {
        this.parts.push({
          x: rand(0, innerWidth), y: rand(-innerHeight * .6, -10), vx: rand(-1, 1), vy: rand(1, 4), g: .08,
          r: rand(4, 9), c: colors[(Math.random() * colors.length) | 0], shape: Math.random() < .75 ? 'bead' : 'star',
          rot: rand(0, 6.3), vr: rand(-.1, .1), life: rand(160, 260), age: 0,
        });
      }
      this.start();
    },
    start() { if (!this.running) { this.running = true; requestAnimationFrame(() => this.loop()); } },
    loop() {
      const c = this.ctx, d = this.dpr;
      c.setTransform(d, 0, 0, d, 0, 0);
      c.clearRect(0, 0, innerWidth, innerHeight);
      this.parts = this.parts.filter(p => p.age < p.life && p.y < innerHeight + 40);
      for (const p of this.parts) {
        p.age++; p.vy += p.g; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.rot += p.vr;
        const alpha = Math.min(1, (p.life - p.age) / 25);
        c.globalAlpha = alpha;
        if (p.shape === 'bead') {
          c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.283); c.fill();
          c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.arc(p.x + p.r * .15, p.y + p.r * .2, p.r * .85, 0, 6.283); c.fill();
          c.fillStyle = p.c; c.beginPath(); c.arc(p.x - p.r * .08, p.y - p.r * .08, p.r * .82, 0, 6.283); c.fill();
          c.fillStyle = 'rgba(255,255,255,.85)'; c.beginPath();
          c.ellipse(p.x - p.r * .35, p.y - p.r * .38, p.r * .32, p.r * .2, -.6, 0, 6.283); c.fill();
        } else if (p.shape === 'star') {
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#ffd23f';
          c.beginPath();
          for (let k = 0; k < 10; k++) {
            const rr = k % 2 ? p.r * .45 : p.r * 1.2, a = k * Math.PI / 5;
            c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
          }
          c.closePath(); c.fill(); c.restore();
        } else {
          c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillStyle = '#fff';
          c.beginPath(); c.moveTo(0, -p.r * 1.4); c.lineTo(p.r * .3, 0); c.lineTo(0, p.r * 1.4); c.lineTo(-p.r * .3, 0); c.closePath();
          c.moveTo(-p.r * 1.4, 0); c.lineTo(0, p.r * .3); c.lineTo(p.r * 1.4, 0); c.lineTo(0, -p.r * .3); c.closePath();
          c.fill(); c.restore();
        }
      }
      c.globalAlpha = 1;
      if (this.parts.length) requestAnimationFrame(() => this.loop());
      else { this.running = false; c.clearRect(0, 0, innerWidth, innerHeight); }
    },
  };
  // sans élément (écran sans scène), on vise le centre de l'écran : la victoire ne doit jamais bloquer
  const centerOf = el => { if (!el) return [innerWidth / 2, innerHeight / 2]; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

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

  /* =========================================================
     ÉTAT DU JEU
     ========================================================= */
  let state = null;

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

  /* =========================================================
     ÉCRANS
     ========================================================= */
  // on remet le zoom à 1 (pincement sur téléphone, et le rétrécissement de la zone de jeu)
  function resetZoom() {
    $('#play-fit').style.zoom = '';
    const vp = document.querySelector('meta[name="viewport"]');
    if (!vp || !(window.visualViewport && visualViewport.scale > 1.01)) return;
    const base = vp.content;
    vp.content = base + ', maximum-scale=1';
    setTimeout(() => { vp.content = base; }, 350);
  }
  function showScreen(name) {
    resetZoom();
    document.body.classList.toggle('in-game', name === 'game');
    $('#screen-home').hidden = name !== 'home';
    $('#screen-game').hidden = name !== 'game';
    window.scrollTo(0, 0);
  }
  // transitions entre écrans (zoom avant / arrière), avec l'API View Transitions quand elle existe
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  function setOrigin(x, y) { const d = document.documentElement.style; d.setProperty('--vx', Math.round(x) + 'px'); d.setProperty('--vy', Math.round(y) + 'px'); }
  function vt(kind, fn, x = innerWidth / 2, y = innerHeight / 2) {
    if (!document.startViewTransition || reduceMotion.matches) { fn(); return; }
    setOrigin(x, y);
    const d = document.documentElement;
    d.dataset.vt = kind;
    try {
      const t = document.startViewTransition(() => { fn(); });
      t.ready.catch(() => {});
      t.finished.catch(() => {}).finally(() => { if (d.dataset.vt === kind) delete d.dataset.vt; });
    } catch (e) { delete d.dataset.vt; fn(); }
  }
  const centerXY = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  // une nouvelle version est arrivée : on recharge dès qu'on n'est plus dans un exercice (la progression est dans localStorage)
  let updateReady = false;
  window.pcUpdateReady = () => { updateReady = true; if ($('#screen-game').hidden && $('#win-modal').hidden && $('#discover').hidden && $('#welcome-modal').hidden) location.reload(); };
  const reloadIfUpdate = () => { if (updateReady) { location.reload(); return true; } return false; };
  function goHome() { if (reloadIfUpdate()) return; const from = currentIsland; stopBoss(); closeWin(); showScreen('home'); showMap(from); }
  function goIsland(ii) { if (reloadIfUpdate()) return; stopBoss(); closeWin(); showScreen('home'); showIsland(ii); }

  function updateTotals() {
    const t = [...Object.values(save.stars), ...Object.values(save.lab)].reduce((a, b) => a + b, 0);
    const c = Object.keys(save.crowns).length;
    $('#total-stars').textContent = '★ ' + t + (c ? ` · 👑 ${c}` : '');
    $('#coffret-count').textContent = `${collected()}/${COLLECTABLE}`;
  }

  const ATOM_MODES = { meet: '👋 Fais connaissance', build: '⚛️ Fabrique l\'atome', ion: '⚡ Atome ou ion ?', who: '❓ Qui suis-je ?', hands: '✋ Combien de mains ?' };
  const questionLabel = q => q.type === 'build' ? '🔧 Construis la molécule'
    : q.type === 'atom' ? ATOM_MODES[q.mode]
    : `${q.r.map(formulaHTML).join(' + ')} → ${q.p.map(formulaHTML).join(' + ')}`;

  function islandStats(ii) {
    const qs = ISLANDS[ii].levels.flatMap(li => LEVELS[li].questions);
    return { stars: qs.reduce((n, q) => n + (save.stars[q.id] || 0), 0), max: qs.length * 3, crown: qs.some(q => save.crowns[q.id]) };
  }

  /* ---------- la carte de l'archipel ---------- */
  const MAP = {
    wide: { w: 1000, h: 640, R: 84, pos: { air: [170, 450], carbone: [330, 175], metaux: [480, 470], vivant: [620, 160], acides: [790, 440], cristaux: [880, 170], labo: [590, 345] } },
    tall: { w: 600, h: 1100, R: 96, pos: { air: [160, 960], metaux: [440, 820], carbone: [160, 650], acides: [455, 470], vivant: [160, 340], cristaux: [440, 160], labo: [295, 592] } },
  };
  let currentIsland = null, mapKind = null;

  function blobPath(R, seed) {
    const pts = [];
    for (let k = 0; k < 16; k++) {
      const a = k / 16 * Math.PI * 2, r = R * (1 + .09 * Math.sin(3 * a + seed) + .06 * Math.sin(5 * a + seed * 2.3));
      pts.push([r * Math.cos(a), r * Math.sin(a) * .82]);
    }
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], f = n => n.toFixed(1);
    const m0 = mid(pts[pts.length - 1], pts[0]);
    let d = `M${f(m0[0])} ${f(m0[1])}`;
    pts.forEach((p, k) => { const m = mid(p, pts[(k + 1) % pts.length]); d += ` Q${f(p[0])} ${f(p[1])} ${f(m[0])} ${f(m[1])}`; });
    return d + 'Z';
  }

  const loop = (attr, values, dur, begin = 0) => `<animate attributeName="${attr}" values="${values}" dur="${dur}s" begin="${begin}s" repeatCount="indefinite"/>`;
  const sparkle = (x, y, b, c = '#ffd23f') => `<path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z" fill="${c}" transform="translate(${x} ${y})" opacity="0">${loop('opacity', '0;1;0', 1.6, b)}</path>`;
  const tree = (x, y, sc, b) => `<g transform="translate(${x} ${y}) scale(${sc})"><g><animateTransform attributeName="transform" type="rotate" values="-3;3;-3" dur="4s" begin="${b}s" repeatCount="indefinite"/>
    <rect x="-3" y="-20" width="6" height="22" rx="2" fill="#8a5a3c"/><circle cy="-30" r="15" fill="#2f9e55"/><circle cx="-9" cy="-23" r="10" fill="#3dbb66"/><circle cx="9" cy="-23" r="10" fill="#3dbb66"/></g></g>`;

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
  const compass = (x, y) => `<g transform="translate(${x} ${y})"><g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="5s" repeatCount="indefinite"/>
    <circle r="30" fill="#fff" opacity=".55"/><path d="M0 -27 L6 0 L0 27 L-6 0Z" fill="#ff6fb5"/><path d="M-27 0 L0 6 L27 0 L0 -6Z" fill="#8b5cf6"/><circle r="4" fill="#fff"/></g>
    <text y="-34" font-size="13" font-weight="700" fill="#2b6cb0">N</text></g>`;
  const whale = (x, y) => `<g transform="translate(${x} ${y})"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 5;0 0" dur="2.6s" repeatCount="indefinite"/>
    <path d="M-32 8 Q-32 -22 0 -22 Q26 -22 30 0 Q40 -6 46 -16 Q50 4 34 12 Q18 20 -8 18 Q-32 18 -32 8Z" fill="#7aa8ff"/>
    <path d="M-28 10 Q0 22 28 10 Q0 16 -28 10Z" fill="#cfe0ff"/>
    <circle cx="-16" cy="-4" r="3.2" fill="#3a1d4d"/><circle cx="-15" cy="-5" r="1" fill="#fff"/><circle cx="-20" cy="5" r="4.5" fill="#ff8fc0" opacity=".55"/>
    <path d="M-10 6 Q-6 9 -2 6" stroke="#3a1d4d" stroke-width="2" fill="none" stroke-linecap="round"/>
    ${[0, 1, 2].map(k => `<circle cx="${-8 + k * 5}" cy="-26" r="3" fill="#d4f3ff" opacity="0">${loop('cy', '-26;-50', 1.6, k * .35)}${loop('opacity', '1;0', 1.6, k * .35)}</circle>`).join('')}</g></g>`;
  const FOG = [[-58, -8, 44], [-14, -34, 54], [46, -14, 46], [-34, 28, 42], [24, 30, 48], [0, -2, 56]];
  const fogCloud = () => `<g class="fog">${FOG.map(([cx, cy, r], k) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#fff" opacity=".97">${loop('cx', `${cx};${cx + 7};${cx}`, 4 + k % 3)}</circle>`).join('')}
    <path d="M-20 -6 Q-14 -1 -8 -6 M8 -6 Q14 -1 20 -6" stroke="#3a1d4d" stroke-width="2.6" fill="none" stroke-linecap="round"/>
    <path d="M-5 8 Q0 12 5 8" stroke="#3a1d4d" stroke-width="2.4" fill="none" stroke-linecap="round"/>
    <circle cx="-26" cy="5" r="6" fill="#ff8fc0" opacity=".45"/><circle cx="26" cy="5" r="6" fill="#ff8fc0" opacity=".45"/>
    <text x="34" y="-30" font-size="16" font-weight="700" fill="#9db4d8">z<tspan dy="-8" font-size="12">z</tspan></text></g>`;

  function renderMap() {
    mapKind = phone.matches ? 'tall' : 'wide';
    const { w, h, R, pos } = MAP[mapKind], X = MAP_EXTRA[mapKind], nxt = nextQuestion();
    const f0 = n => n.toFixed(0);
    let s = `<defs><linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ae6ff"/><stop offset="1" stop-color="#4aa3f0"/></linearGradient></defs>
      <rect width="${w}" height="${h}" rx="28" fill="url(#seaG)"/>`;
    for (let k = 0; k < 34; k++) {
      const x = rand(20, w - 40) | 0, y = rand(20, h - 20) | 0;
      s += `<path d="M0 0 q7 -6 14 0 t14 0" stroke="#fff" stroke-width="2.5" fill="none" opacity=".5" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="${x} ${y};${x + 9} ${y};${x} ${y}" dur="${rand(3, 6).toFixed(1)}s" repeatCount="indefinite"/></path>`;
    }
    // la terre : de grandes taches qui se touchent, avec la plage et les hauts-fonds autour
    const LR = R * .74;   // le Labo : une petite île ronde au milieu
    const land = [...ISLANDS.map((isl, ii) => [pos[isl.id], R * 1.42, ii * 1.7 + .4]), [pos.labo, LR * 1.4, 7.7],
      ...LINKS.map(([a, b], k) => [[(pos[a][0] + pos[b][0]) / 2, (pos[a][1] + pos[b][1]) / 2], R * .95, k * 2.3 + 1])]
      .map(([[x, y], r, seed]) => `<path d="${blobPath(r, seed)}" transform="translate(${f0(x)} ${f0(y)})"/>`).join('');
    s += `<g fill="#c4f0ff" stroke="#c4f0ff" stroke-width="46" stroke-linejoin="round" opacity=".8">${land}</g>
      <g fill="#ffe2a8" stroke="#ffe2a8" stroke-width="16" stroke-linejoin="round">${land}</g>
      <g fill="#a6e38c">${land}</g>`;
    s += X.islets.map(([x, y, r], k) => `<g transform="translate(${x} ${y})"><path d="${blobPath(r + 6, k + 3)}" fill="#ffe2a8"/><path d="${blobPath(r, k + 3)}" fill="#a6e38c"/>${k === 0 ? `<g transform="translate(2 4) scale(.45)">${tree(0, 0, 1, 0)}</g>` : ''}</g>`).join('');
    s += compass(...X.compass) + whale(...X.whale);
    LINKS.forEach(([a, b], k) => {
      const x = (pos[a][0] + pos[b][0]) / 2, y = (pos[a][1] + pos[b][1]) / 2;
      const free = (tx, ty) => ISLANDS.every(i => Math.hypot(tx - pos[i.id][0], ty - pos[i.id][1]) > R * 1.2) && Math.hypot(tx - pos.labo[0], ty - pos.labo[1]) > LR * 1.5;
      [[x + (k % 2 ? 22 : -22), y + 14, .5, k * .4], [x + (k % 2 ? -4 : 6), y - 10, .42, k * .4 + .5]]
        .forEach(([tx, ty, sc, b]) => { if (free(tx, ty)) s += tree(f0(tx), f0(ty), sc, b); });
    });
    // les régions
    ISLANDS.forEach((isl, ii) => {
      const [x, y] = pos[isl.id];
      s += `<path d="${blobPath(R * 1.02, ii * 1.7 + .4)}" transform="translate(${x} ${y})" fill="${islandOpen(ii) ? isl.land : '#d5e2ee'}" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>`;
    });
    s += `<path d="${blobPath(LR * 1.02, 7.7)}" transform="translate(${pos.labo[0]} ${pos.labo[1]})" fill="${LAB_ISLAND.land}" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>`;
    // les routes
    ISLANDS.forEach((isl, ii) => {
      const fromLv = LEVELS.find(l => l.id === isl.after);
      if (!fromLv) return;
      const [x1, y1] = pos[fromLv.island.id], [x2, y2] = pos[isl.id];
      const len = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / len, uy = (y2 - y1) / len;
      const a = [x1 + ux * R * .75, y1 + uy * R * .6], b = [x2 - ux * R * .75, y2 - uy * R * .6];
      const c = [(a[0] + b[0]) / 2 - uy * 30, (a[1] + b[1]) / 2 + ux * 30];
      const d = `M${f0(a[0])} ${f0(a[1])} Q${f0(c[0])} ${f0(c[1])} ${f0(b[0])} ${f0(b[1])}`;
      s += islandOpen(ii)
        ? `<path d="${d}" stroke="#d9a066" stroke-width="13" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#f8dcae" stroke-width="5" stroke-dasharray="10 9" fill="none" stroke-linecap="round"/>`
        : `<path d="${d}" stroke="#6faa5c" stroke-width="5" stroke-dasharray="2 11" fill="none" stroke-linecap="round" opacity=".7"/>`;
    });
    ISLANDS.forEach((isl, ii) => {
      const [x, y] = pos[isl.id], open = islandOpen(ii), st = islandStats(ii);
      const W = Math.max(130, 46 + isl.short.length * 10.5);
      s += `<g class="isl${open ? '' : ' locked'}" data-i="${ii}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${isl.name}">
        <ellipse class="hit" rx="${R * 1.1}" ry="${R * .9}" fill="transparent"/>
        <g class="isl-body">${open ? `<g transform="scale(${R / 100})">${DECOR[isl.id]()}</g>` : `<g transform="scale(${R / 100})">${fogCloud()}</g>`}</g>
        ${open && revealIslands.includes(isl.id) ? `<g class="lifting" transform="scale(${R / 100})">${fogCloud()}</g>` : ''}
        <g class="isl-label" transform="translate(0 ${(R * .86 + 24).toFixed(0)})">
          <rect x="${-W / 2}" y="-20" width="${W}" height="44" rx="22" fill="#fff"/>
          <text class="il-name" y="-1">${isl.emoji} ${isl.short}</text>
          <text class="il-prog" y="17">${open ? `★ ${st.stars} / ${st.max}${st.crown ? ' 👑' : ''}` : '☁️ à découvrir'}</text>
        </g>
        ${nxt && nxt[0] === ii ? `<g transform="translate(0 ${-R * .82 - 22})"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -8;0 0" dur="1.2s" repeatCount="indefinite"/>
          <circle r="15" fill="url(#g-pearl)" stroke="#fff" stroke-width="2"/><ellipse cx="-5" cy="-1" rx="2" ry="3" fill="#3a1d4d"/><ellipse cx="5" cy="-1" rx="2" ry="3" fill="#3a1d4d"/><path d="M-4 5 Q0 8 4 5" stroke="#3a1d4d" stroke-width="1.6" fill="none"/></g></g>` : ''}
      </g>`;
    });
    {
      const [x, y] = pos.labo, found = LAB_Q.filter(q => save.lab[q.key]).length, can = labPossible().length;
      const fresh = labPossible().some(q => !save.lab[q.key]);
      s += `<g class="isl isl-lab" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${LAB_ISLAND.name}">
        <ellipse class="hit" rx="${LR * 1.1}" ry="${LR * .95}" fill="transparent"/>
        <g class="isl-body"><g transform="scale(${LR / 100})">${DECOR.labo()}</g></g>
        <g class="isl-label" transform="translate(0 ${(LR * .78 + 24).toFixed(0)})">
          <rect x="-62" y="-20" width="124" height="44" rx="22" fill="#fff"/>
          <text class="il-name" y="-1">🧪 Labo</text>
          <text class="il-prog" y="17">⚗️ ${found} / ${can}</text>
        </g>
        ${fresh ? `<g transform="translate(${(LR * .8).toFixed(0)} ${(-LR * .7).toFixed(0)})"><circle r="11" fill="#ff4f9a" stroke="#fff" stroke-width="2.5">${loop('r', '11;13;11', 1.2)}</circle><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">!</text></g>` : ''}
      </g>`;
    }
    s += `<g><animateMotion dur="60s" repeatCount="indefinite" path="M-60 ${h - 18} C ${w * .3} ${h - 8}, ${w * .6} ${h - 26}, ${w + 60} ${h - 14}"/>
      <g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="3s" repeatCount="indefinite"/>
      <path d="M-15 0 L15 0 L9 8 L-9 8Z" fill="#8a5a3c"/><path d="M1 -28 L1 0 L18 -4Z" fill="#fff"/><path d="M-2 -24 L-2 -2 L-15 -4Z" fill="#ffd1e8"/></g></g>`;
    const lifted = revealIslands;
    revealIslands = [];
    if (lifted.length) setTimeout(() => { Sound.whoosh(); lifted.forEach(id => { const h = $(`#map .isl[data-i="${ISLANDS.findIndex(i => i.id === id)}"] .hit`); if (h) FX.burst(...centerXY(h), { n: 40, speed: 8, colors: ['#fff', '#ffd23f', '#bfe9ff'], shapes: ['star', 'spark'] }); }); }, 900);
    $('#map').innerHTML = `<svg class="map-svg" id="map-svg" viewBox="0 0 ${w} ${h}" style="--ar:${w}/${h};width:min(100%, calc((100dvh - ${phone.matches ? 130 : 170}px) * ${(w / h).toFixed(3)}))">${s}</svg>`;
    $$('#map .isl').forEach(g => {
      const go = () => {
        if (g.classList.contains('isl-lab')) { Sound.init(); Sound.whoosh(); vt('in', showLab, ...centerXY($('.hit', g))); return; }
        const ii = +g.dataset.i;
        Sound.init();
        if (!islandOpen(ii)) { Sound.nope(); mapTip(ii); g.classList.remove('nudge'); void g.getBoundingClientRect(); g.classList.add('nudge'); return; }
        Sound.whoosh();
        vt('in', () => showIsland(ii), ...centerXY($('.hit', g)));
      };
      g.addEventListener('click', go);
      g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    updateTotals();
  }

  let tipT;
  function mapTip(ii) {
    const isl = ISLANDS[ii], from = LEVELS.find(l => l.id === isl.after), tip = $('#map-tip');
    tip.innerHTML = `☁️ Les nuages cachent <b>${isl.short}</b>. Termine l'étape « ${from.title} » de <b>${from.island.short}</b> pour les chasser !`;
    tip.hidden = false; tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop');
    clearTimeout(tipT); tipT = setTimeout(() => tip.hidden = true, 4000);
  }

  function showMap(from = null) {
    currentIsland = null;
    $('#island-view').hidden = true;
    $('#map-view').hidden = false;
    renderMap();
    if (from !== null) { const hit = $(from === 'lab' ? '#map .isl-lab .hit' : `#map .isl[data-i="${from}"] .hit`); if (hit) setOrigin(...centerXY(hit)); }
  }

  /* ---------- une île : le chemin des étapes ---------- */
  const PATH_DECO = {
    air: ['🌳', '🌸', '💧', '🐦', '🌷', '☁️', '🦆', '🌼'],
    carbone: ['🌲', '🔥', '🪵', '💎', '✏️', '🍂', '🌰', '🦔'],
    metaux: ['⚙️', '🔩', '🧲', '🪙', '⛓️', '🔧', '🔥', '🛠️'],
    acides: ['🫧', '⚠️', '🧪', '🧂', '💨', '🍋', '🪵', '⚗️'],
    vivant: ['🐰', '🌻', '🐞', '🦔', '🦋', '🐸', '🐿️', '🐦'],
    cristaux: ['💎', '🔮', '✨', '🪨', '💜', '🟡', '⛏️', '💍'],
  };
  let hopFrom = null;      // la question qu'on vient de réussir : la perle sautera de là jusqu'à la suivante
  function stoneHTML(li, qi, k, nxt) {
    const level = LEVELS[li], q = level.questions[qi];
    const open = isUnlocked(li, qi), stars = save.stars[q.id] || 0;
    const boss = !!level.bossTime && qi === level.questions.length - 1;
    const isNext = nxt && nxt[1] === li && nxt[2] === qi;
    const ic = !open ? '🔒' : boss ? '👑' : q.mode === 'meet' ? '👋' : { atom: '⚛️', build: '🔧', eq: '⚗️' }[q.type];
    const deco = PATH_DECO[level.island.id], side = Math.sin(k * 1.05) > 0 ? 'l' : 'r';
    return `<button class="stone t-${q.type}${boss ? ' boss' : ''}${stars ? ' done' : ''}${isNext ? ' next' : ''}" data-li="${li}" data-qi="${qi}" data-id="${q.id}" style="--k:${k}" ${open ? '' : 'disabled'}>
      <span class="st-deco ${side}" aria-hidden="true">${deco[k % deco.length]}</span>
      <span class="st-disc">${ic}${isNext ? '<i class="st-pearl"><b></b></i>' : ''}</span>
      <span class="st-text"><b>${q.name}</b><small>${questionLabel(q)}</small>
        <span class="st-stars">${[0, 1, 2].map(n => `<i class="${n < stars ? 'on' : ''}">★</i>`).join('')}${save.crowns[q.id] ? ' 👑' : ''}</span></span>
    </button>`;
  }

  function showIsland(ii) {
    currentIsland = ii;
    $('#map-view').hidden = true;
    $('#map-tip').hidden = true;
    const isl = ISLANDS[ii], v = $('#island-view'), st = islandStats(ii), nxt = nextQuestion(ii);
    v.hidden = false;
    v.style.setProperty('--ic', isl.color);
    v.style.setProperty('--land', isl.land);
    let k = 0;
    v.innerHTML = `<div class="isl-head">
        <button class="btn ghost" id="map-btn" title="La carte" aria-label="La carte">🗺️</button>
        <div class="isl-title"><span class="isl-emoji">${isl.emoji}</span><div><h2>${isl.name}</h2><p>${isl.about}</p></div></div>
        <div class="isl-score">★ ${st.stars}<small>/${st.max}</small></div>
      </div>
      <div class="isl-path" id="isl-path"><svg class="path-line" aria-hidden="true"></svg>` +
      isl.levels.map((li, s) => {
        const level = LEVELS[li];
        const done = level.questions.filter(q => save.stars[q.id]).length;
        const open = level.questions.some((_, qi) => isUnlocked(li, qi));
        return `<section class="stage${open ? '' : ' closed'}${done === level.questions.length ? ' cleared' : ''}">
          <div class="stage-banner"><span class="sign-post"></span><span class="sign-board">${level.icon} Étape ${s + 1} · ${level.title} <small>${done}/${level.questions.length}${done === level.questions.length ? ' ✅' : ''}</small></span></div>
          ${level.expert && open ? '<p class="stage-note">Ici, certains bijoux portent des breloques <span class="charm-chip plus">+</span> <span class="charm-chip minus">−</span> : il faut équilibrer les perles <b>et</b> les charges.</p>' : ''}
          ${open ? '' : '<p class="stage-note">🔒 Termine l\'étape d\'avant pour l\'ouvrir.</p>'}
          <div class="stones">${level.questions.map((q, qi) => stoneHTML(li, qi, k++, nxt)).join('')}</div>
        </section>`;
      }).join('') + `<div class="path-end start">⛵<small>Départ</small></div><div class="path-end goal">${st.crown ? '👑' : '🏰'}<small>${isl.short}</small></div></div>`;
    $('#map-btn').addEventListener('click', () => { Sound.init(); Sound.click(); vt('out', goHome); });
    $$('.stone', v).forEach(b => b.addEventListener('click', () => { Sound.init(); Sound.click(); vt('in', () => startQuestion(+b.dataset.li, +b.dataset.qi), ...centerXY($('.st-disc', b))); }));
    window.scrollTo(0, 0);
    setTimeout(() => {
      drawPathLine();
      const n = $('.stone.next', v);
      if (n) n.scrollIntoView({ block: 'center', behavior: 'instant' });
      const from = hopFrom && $(`.stone[data-id="${hopFrom}"] .st-disc`, v);
      hopFrom = null;
      if (n && from) setTimeout(() => hop(from, $('.st-disc', n)), 500);
    }, 60);
    updateTotals();
  }

  /* ---------- le Labo des Perles : on mélange ce qu'on a découvert ---------- */
  const lab = { sel: [], heat: false };
  function goLab() { if (reloadIfUpdate()) return; stopBoss(); closeWin(); showScreen('home'); showLab(); }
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
    currentIsland = 'lab';
    lab.sel = [];
    $('#map-view').hidden = true;
    $('#map-tip').hidden = true;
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
    $('#map-btn').addEventListener('click', () => { Sound.init(); Sound.click(); vt('out', goHome); });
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
      vt('in', () => startLab(q), ...centerXY(b));
    }));
    $$('#lab-book .rx.locked').forEach(b => b.addEventListener('click', () => { Sound.nope(); labSay('Une réaction à trouver ! Essaie de mélanger tes ingrédients 🔎'); }));
    lab.heat = false;
    drawPot();
    labSay(!items.length ? 'Bienvenue au labo ! Pour l\'instant ton étagère est vide : va découvrir des perles dans les îles.'
      : found.length < can.length ? `Choisis <b>1 à 3 ingrédients</b>, chauffe si tu veux 🔥, puis <b>✨ Mélanger</b>. Il reste <b>${can.length - found.length}</b> réaction${can.length - found.length > 1 ? 's' : ''} à trouver !`
      : can.length ? 'Tu as trouvé toutes les réactions possibles pour l\'instant ! 🎉 Découvre de nouvelles perles dans les îles pour en débloquer d\'autres.'
      : 'Choisis des ingrédients et mélange-les pour voir ce qui se passe !');
    window.scrollTo(0, 0);
    updateTotals();
  }
  const PURE_OF = Object.fromEntries(Object.entries(PURE).map(([e, f]) => [f, e]));

  function drawPot() {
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
      persist();
      labSay(`${DUO[f]} se promène toujours <b>en couple</b> : voilà pourquoi on écrit ${formulaHTML(f)} ! 👫`, 'oh');
    }
  }

  // la réaction que donne le mélange en cours (selon qu'on chauffe ou non)
  function labFind() {
    const cands = LAB_Q.filter(q => q.rkey === [...lab.sel].sort().join('+'));
    return cands.find(q => lab.heat ? q.heat === 'need' : q.heat === 'cold') || cands.find(q => !q.heat);
  }
  function labMix() {
    Sound.init();
    if (!lab.sel.length) { Sound.nope(); labSay('Choisis d\'abord des ingrédients sur l\'étagère 👇'); return; }
    const key = [...lab.sel].sort().join('+');
    const cands = LAB_Q.filter(q => q.rkey === key);
    const pick = labFind();
    const pot = $('#lab-pot');
    save.tried[labTryKey()] = pick ? 'ok' : 'no';
    persist();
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

  // la perle-pion saute de la pierre réussie jusqu'à la suivante
  function hop(fromEl, toEl) {
    const pin = $('.st-pearl', toEl);
    if (!pin || !fromEl.isConnected) return;
    const [x1, y1] = centerXY(fromEl), [x2, y2] = centerXY(toEl), r = pin.getBoundingClientRect();
    const f = pin.cloneNode(true);
    f.classList.add('flying');
    f.style.cssText = `position:fixed;left:${x1 - r.width / 2}px;top:${y1 - r.height / 2 - 34}px;margin:0;z-index:30`;
    document.body.appendChild(f);
    pin.style.visibility = 'hidden';
    const dx = x2 - x1, dy = y2 - y1, n = 3, frames = [];
    for (let i = 0; i <= n * 4; i++) {
      const t = i / (n * 4), hopT = (t * n) % 1;
      frames.push({ transform: `translate(${dx * t}px, ${dy * t - Math.sin(hopT * Math.PI) * 40}px) scale(${1 + Math.sin(hopT * Math.PI) * .15}, ${1 - Math.sin(hopT * Math.PI) * .08})` });
    }
    Sound.pop(2); setTimeout(() => Sound.pop(3), 300); setTimeout(() => Sound.pop(4), 600);
    f.animate(frames, { duration: 950, easing: 'linear', fill: 'forwards' }).onfinish = () => {
      f.remove(); pin.style.visibility = '';
      const [x, y] = centerXY(toEl);
      FX.burst(x, y - 30, { n: 14, speed: 4, size: [2, 4], colors: ['#ff8fd0', '#ffd23f', '#fff'], shapes: ['star', 'spark'] });
    };
  }

  // le chemin en pointillés qui relie les pierres
  function drawPathLine() {
    const host = $('#isl-path');
    if (!host || $('#island-view').hidden) return;
    const svg = $('.path-line', host), box = host.getBoundingClientRect();
    const pts = $$('.st-disc', host).map(d => { const r = d.getBoundingClientRect(); return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top]; });
    svg.setAttribute('width', box.width); svg.setAttribute('height', box.height);
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`);
    let d = '';
    pts.forEach((p, i) => {
      if (!i) { d = `M${p[0].toFixed(0)} ${p[1].toFixed(0)}`; return; }
      const q = pts[i - 1], my = ((q[1] + p[1]) / 2).toFixed(0);
      d += ` C${q[0].toFixed(0)} ${my} ${p[0].toFixed(0)} ${my} ${p[0].toFixed(0)} ${p[1].toFixed(0)}`;
    });
    svg.innerHTML = `<path d="${d}" class="pl-bg"/><path d="${d}" class="pl-dots"/>`;
  }

  /* =========================================================
     MASCOTTE
     ========================================================= */
  const MOUTH = {
    normal: 'M42 66 Q50 74 58 66',
    happy: 'M38 63 Q50 82 62 63 Z',
    sad: 'M42 71 Q50 64 58 71',
    oh: 'M46 68 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0',
  };
  function say(html, mood = 'normal') {
    const b = $('#bubble'), m = $('#mascot');
    b.innerHTML = html;
    b.classList.remove('pop', 'open'); void b.offsetWidth; b.classList.add('pop');
    m.classList.remove('happy', 'sad'); void m.offsetWidth;
    if (mood === 'happy' || mood === 'sad') m.classList.add(mood);
    if (mood === 'sad' && state && ++state.wrongSay >= 2) $('#hint-btn').classList.add('call');
    const mouth = $('.m-mouth');
    mouth.setAttribute('d', MOUTH[mood] || MOUTH.normal);
    mouth.setAttribute('fill', mood === 'happy' ? '#3a1d4d' : 'none');
  }
  const elSpan = e => `<span class="el-name" style="color:${mix(ELEMENTS[e].color, '#000000', ELEMENTS[e].color === '#f3f1ff' ? .45 : .15)}">${ELEMENTS[e].name}</span> (perles ${ELEMENTS[e].adj})`;

  /* =========================================================
     BOSS : un chrono, une couronne à gagner, pas de défaite
     ========================================================= */
  let bossTimer = null;
  function stopBoss() { clearInterval(bossTimer); bossTimer = null; }
  function startBoss(seconds) {
    const bar = $('#boss-bar');
    bar.hidden = false;
    bar.classList.remove('late');
    state.bossStart = performance.now();
    state.bossTime = seconds;
    const tick = () => {
      const left = Math.max(0, seconds - (performance.now() - state.bossStart) / 1000);
      $('#boss-fill').style.width = (left / seconds * 100) + '%';
      $('#boss-text').textContent = left > 0
        ? `👑 BOSS · gagne la couronne : ${Math.ceil(left)} s`
        : '⏳ Temps écoulé… finis tranquillement, pas de défaite !';
      if (left <= 0) { bar.classList.add('late'); stopBoss(); }
    };
    tick();
    bossTimer = setInterval(tick, 250);
  }

  /* =========================================================
     QUESTION
     ========================================================= */
  // le Labo joue ses réactions comme une étape à une seule question (li = LAB)
  const LAB = -1;
  const LAB_ISLAND = { id: 'labo', name: 'Le Labo des Perles', short: 'Labo', emoji: '🧪', color: '#ff6fb5', land: '#ffd6ec' };
  const LAB_LEVEL = { id: 'labo', kind: 'reac', icon: '🧪', title: 'Le Labo', island: LAB_ISLAND, color: LAB_ISLAND.color, questions: [] };
  const levelOf = li => li === LAB ? LAB_LEVEL : LEVELS[li];
  function startLab(q) { LAB_LEVEL.questions = [q]; startQuestion(LAB, 0); }
  function backToRegion() { if (state.li === LAB) goLab(); else goIsland(islandOf(state.li)); }

  function startQuestion(li, qi) {
    stopBoss();
    const level = levelOf(li), q = level.questions[qi];
    // la calculette reste ouverte si on rejoue le même exercice, mais se range dès qu'on en change
    const counterOpen = !!(state && state.q === q && state.counterOpen), counterUsed = counterOpen;
    state = { li, qi, level, q, species: [], counterOpen, counterUsed, wrong: 0, wrongSay: 0, hintStep: 0, hintUsed: false, busy: false, expert: !!level.expert, tier: li === LAB ? 9 : islandOf(li) };
    const boss = !!level.bossTime && qi === level.questions.length - 1;
    const isBuild = q.type === 'build', isAtom = q.type === 'atom';

    $('#level-label').innerHTML = li === LAB ? `<span class="lbl">🧪 </span>Le Labo des Perles` : `<span class="lbl">${level.island.emoji} ${level.title} · </span>${qi + 1} / ${level.questions.length}`;
    const hardAtom = isAtom && (q.mode === 'build' || q.mode === 'ion') && state.tier >= 3;
    $('#level-name').textContent = isBuild ? `Construis : ${q.name}` : hardAtom ? (q.mode === 'ion' ? 'Fabrique cet ion' : 'Fabrique cet atome') : isAtom && q.mode === 'build' ? `Fabrique : ${q.name}` : q.name;
    $('#boss-bar').hidden = true;
    $('#mascot').classList.toggle('boss', boss);
    $('#check-btn').disabled = false;
    $('#reveal-btn').hidden = isBuild || isAtom;
    $('#count-btn').hidden = isAtom;
    $('#equation').hidden = isBuild || isAtom;
    $('#workshop').hidden = !isBuild;
    $('#atomlab').hidden = !isAtom;
    document.body.classList.toggle('atom-q', isAtom);
    $('#equation').innerHTML = '';
    $('#workshop').innerHTML = '';
    $('#atomlab').innerHTML = '';

    if (isBuild) {
      state.slots = q.atoms.map(([el]) => ({ el, placed: null }));
      state.elements = [...new Set(q.atoms.map(a => a[0]))];
    } else if (isAtom) {
      state.elements = [];
      initAtom();
    } else {
      q.r.forEach((f, i) => state.species.push(makeSpecies(f, 'L', q.sol[i])));
      q.p.forEach((f, i) => state.species.push(makeSpecies(f, 'R', q.sol[q.r.length + i])));
      if (q.start) state.species.forEach((sp, i) => sp.coef = q.start[i]);
      state.elements = [];
      state.species.forEach(sp => sp.atoms.forEach(a => { if (!state.elements.includes(a)) state.elements.push(a); }));
    }

    showScreen('game');
    if (isBuild) buildWorkshop();
    else if (isAtom) buildAtomLab();
    else {
      $('#game-legend').innerHTML = state.elements
        .map(e => `<span class="legend-item">${beadIcon(e)}<b>${e}</b> ${ELEMENTS[e].name}</span>`).join('') +
        (state.expert ? `<span class="legend-item"><span class="charm-chip plus">+</span><span class="charm-chip minus">−</span> breloques de charge</span>` : '');
      buildEquation();
    }
    if (isAtom) $('#counter').hidden = true;
    else { buildCounter(); update(true); }
    setHintLabel();

    if (isAtom && q.tuto === 1) {
      say(save.tuto && save.tuto['coach-p1'] ? q.clue : 'Ouvrons un atome ! 🔍 Je te guide 👇');
    } else if (isAtom && q.note) {
      say(q.note, 'oh');
    } else if (isAtom && (q.mode === 'build' || q.mode === 'ion') && state.tier >= 3) {
      say('À toi ! Lis bien l\'objectif et cherche l\'atome dans le tableau périodique 🔎');
    } else if (isAtom) {
      say(q.clue + (q.mode === 'build' || q.mode === 'ion' ? ' Utilise les boutons <b>+</b> et <b>−</b>, puis <b>✓</b>.' : ' Choisis ta réponse, puis <b>✓</b>.'));
    } else if (q.lab) {
      say(`Ça réagit ! ✨ Voici ce qui se forme. <b>Équilibre la réaction</b> pour l'ajouter à ton livre du labo 📖`, 'happy');
    } else if (q.tuto === 1) {
      say('Ta première équation ! 👋 <b>Clique sur un dessin</b> pour voir ses perles, puis utilise <b>+</b> et <b>−</b> pour avoir <b>autant de perles de chaque couleur</b> à gauche et à droite.');
    } else if (q.tuto === 2) {
      say('Astuce : le bouton <b>🧮 Compter les perles</b> compte chaque couleur des deux côtés. Rien ne se perd, rien ne se crée !');
    } else if (isBuild) {
      say(`${q.clue} <b>Touche une perle</b> pour lire sa carte, puis un cercle (ou fais-la glisser). Chaque fil doit être tenu par une « main » !`);
    } else if (boss) {
      say('👑 <b>Le boss du niveau !</b> Équilibre avant la fin du chrono pour gagner une couronne bonus.', 'oh');
    } else if (state.expert && qi === 0) {
      say('Mode expert ⚡ ! Certains bijoux portent des <b>breloques</b> <span class="charm-chip plus">+</span> ou <span class="charm-chip minus">−</span>. Il faut équilibrer les perles <b>et</b> le total des charges !');
    } else if (q.note) {
      say(q.note, 'oh');
    } else {
      const tips = [
        'Commence par la perle qui n\'apparaît que dans un seul bijou de chaque côté.',
        'Garde l\'hydrogène et l\'oxygène pour la fin, c\'est souvent plus facile !',
        'Si tu bloques sur un nombre impair, essaie de tout doubler.',
        'Observe la balance : elle penche du côté qui a le plus de perles.',
      ];
      say(tips[qi % tips.length]);
    }
    if (boss) startBoss(level.bossTime);
    fitScreen();
    $('#hint-btn').classList.remove('call');
    $('#check-btn').classList.remove('ready');
    clearTimeout(idleT);
    idleT = setTimeout(() => { if (state && state.q === q && !$('#screen-game').hidden) $('#hint-btn').classList.add('call'); }, 60000);
    const kind = TUTOS['coach-' + q.id] ? 'coach-' + q.id : tutoKind();
    if (!boss && !(save.tuto || {})[kind]) setTimeout(() => { if (state && state.q === q) tutorial(kind); }, 750);
  }
  let idleT = null;

  /* =========================================================
     TUTO : la 1re fois qu'on rencontre un type d'exercice,
     la perle montre chaque zone de l'écran, une par une
     ========================================================= */
  const tutoKind = () => state.q.type === 'atom' ? 'atom-' + state.q.mode : state.q.type === 'eq' && state.expert ? 'ioneq' : state.q.type;
  // 1 ou 2 bulles par tuto ; l'aide et ✓ ne sont présentés qu'une fois, au tout premier tuto
  const T_BASICS = ['#hint-btn|#check-btn', 'Perdu·e ? <b>💡</b> te fait un rappel. Et <b>✓</b> valide ta réponse.'];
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
      { sel: '#atomlab .aid-sym sup', txt: 'Ce petit <b>1</b>, c\'est le nombre de perles du noyau : <b>protons + neutrons</b>. Combien en tout ?', ask: [0, 1, 2], ok: 1 },
      { sel: '#atomlab .fz[data-z="1"]|#atomlab .prow[data-part="p"]', txt: 'L\'hydrogène est la case <b>n°1</b> du tableau : <b>1 proton</b>. Ajoute-le avec <b>+</b> !', find: 1, wait: () => state.atom.p === 1 },
      { sel: '#atomlab .prow[data-part="n"]|#atomlab .prow[data-part="e"]', txt: '1 perle en tout = le proton : <b>0 neutron</b>. Et <b>autant d\'électrons que de protons</b> : ajoute 1 électron.', wait: () => state.atom.p === 1 && state.atom.n === 0 && state.atom.e === 1 },
      { sel: '#check-btn', txt: 'Ton atome est prêt : touche <b>✓</b> ! 🎉', wait: () => state.busy },
    ],
  };
  function tutorial(kind) {
    // une cible peut réunir plusieurs morceaux : 'a|b' = le rectangle qui englobe a et b
    const parts = sel => sel.split('|').map(x => $(x)).filter(e => e && !e.hidden && e.getClientRects().length);
    const rectOf = sel => parts(sel).map(e => e.getBoundingClientRect()).reduce((a, r) => ({
      left: Math.min(a.left, r.left), top: Math.min(a.top, r.top), right: Math.max(a.right, r.right), bottom: Math.max(a.bottom, r.bottom) }));
    save.tuto = save.tuto || {};
    const list = (TUTOS[kind] || []).map(s => Array.isArray(s) ? { sel: s[0], txt: s[1] } : s);
    if (!save.tuto.basics && !kind.startsWith('coach')) list.push({ sel: T_BASICS[0], txt: T_BASICS[1], basics: true });
    const steps = list.filter(s => parts(s.sel).length);
    if (!steps.length) return;
    const ov = $('#tuto'), q = state.q;
    let i = 0, poll = null;
    const done = (keep = true) => {
      clearInterval(poll);
      $$('#atomlab .fz.find').forEach(f => f.classList.remove('find'));
      ov.hidden = true; ov.innerHTML = ''; ov.onclick = null; removeEventListener('resize', place);
      if (keep) { save.tuto[kind] = 1; if (steps.some(s => s.basics)) save.tuto.basics = 1; persist(); }
    };
    // la bulle reste toujours au même endroit : en bas, ou en haut si elle cacherait la cible
    function place() {
      const s = steps[i], r = rectOf(s.sel), pad = 8;
      const box = { x: Math.max(4, r.left - pad), y: Math.max(4, r.top - pad), w: Math.min(innerWidth - 8, r.right - r.left + pad * 2), h: Math.min(innerHeight - 8, r.bottom - r.top + pad * 2) };
      const last = i === steps.length - 1;
      ov.classList.toggle('free', !!s.wait || !!s.ask);
      ov.innerHTML = `<div class="tuto-hole" style="left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px"></div>
        <div class="tuto-bubble">
          <div class="tuto-pearl"><i></i></div>
          <p>${s.txt}</p>
          ${s.ask ? `<div class="tuto-ask">${s.ask.map(n => `<button class="btn tuto-ans" data-n="${n}">${n}</button>`).join('')}</div>` : ''}
          <div class="tuto-nav"><button class="tuto-skip">Passer</button><span>${steps.length > 1 ? steps.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('') : ''}</span>
          ${s.wait || s.ask ? '' : `<button class="btn primary tuto-next">${last ? 'OK 👍' : '➜'}</button>`}</div>
        </div>`;
      const b = $('.tuto-bubble', ov), br = b.getBoundingClientRect();
      if (br.top < box.y + box.h && br.bottom > box.y) b.classList.add('top');
    }
    function show() {
      const s = steps[i];
      parts(s.sel)[0].scrollIntoView({ block: 'center', behavior: 'instant' });
      $$('#atomlab .fz.find').forEach(f => f.classList.remove('find'));
      if (s.find) { const c = $(`#atomlab .fz[data-z="${s.find}"]`); if (c) c.classList.add('find'); }
      place();
      Sound.pop(2 + i % 3);
      clearInterval(poll);
      if (s.wait) poll = setInterval(() => {
        if (!state || state.q !== q || $('#screen-game').hidden) { done(false); return; }
        if (s.wait()) { if (++i >= steps.length) done(); else show(); }
      }, 150);
    }
    const next = () => { if (++i >= steps.length) done(); else show(); };
    ov.onclick = e => {
      if (e.target.closest('.tuto-skip')) { Sound.click(); done(); return; }
      const a = e.target.closest('.tuto-ans');
      if (a) {
        if (+a.dataset.n === steps[i].ok) { Sound.pop(4); next(); }
        else { Sound.nope(); a.disabled = true; shake(a); $('.tuto-bubble p', ov).innerHTML = steps[i].txt + '<br><small>Regarde bien le petit nombre en haut à gauche du H 😉</small>'; }
        return;
      }
      if (!e.target.closest('.tuto-next')) return;
      Sound.click();
      next();
    };
    addEventListener('resize', place);
    ov.hidden = false;
    show();
  }

  // la zone de jeu rétrécit au besoin pour tenir dans l'écran sans défiler
  const phone = matchMedia('(max-width: 600px)');
  function fitScreen() {
    const area = $('.play-area'), box = $('#play-fit');
    box.style.zoom = '';
    $('#bubble').classList.remove('open');
    if ($('#screen-game').hidden || (!phone.matches && !(state && state.q.type === 'atom'))) return;
    let z = 1;
    const cs = getComputedStyle(area);
    for (let k = 0; k < 6; k++) {
      const need = box.getBoundingClientRect().height, have = area.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      if (need <= have) break;
      z = Math.max(.55, z * have / need - .005);
      box.style.zoom = z.toFixed(3);
    }
    if (state) state.species.forEach(sp => sp.card && sp.card.isConnected && fitJewels(sp));
  }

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
    if (btn.classList.contains('picked')) { btn.classList.remove('picked'); answerAtom(btn); return; }
    $$('#atomlab .achoice.picked').forEach(b => b.classList.remove('picked'));
    btn.classList.add('picked');
    Sound.pop(3);
    $('#check-btn').classList.add('ready');
  }

  function answerAtom(btn) {
    if (state.busy || btn.disabled) return;
    Sound.init();
    if (String(state.answer) === btn.dataset.c) { btn.classList.add('right'); win(); return; }
    state.wrong++;
    Sound.error();
    btn.disabled = true; btn.classList.add('wrong'); shake(btn);
    const c = btn.dataset.c;
    let msg = state.q.mode === 'meet'
      ? `Oups, ça c'est la perle ${ofName(ELEMENTS[c].name)} : ${ELEMENTS[c].adj.replace(/s$/, '')}, avec un ${c}. ${state.q.ask === 'name' ? 'Regarde bien sa couleur et sa lettre !' : `Cherche la perle ${ELEMENTS[state.q.el].adj.replace(/s$/, '')} avec un <b>${state.q.el}</b>.`}`
      : state.q.mode === 'who'
      ? `Ce n'est pas moi ! ${cap1(theName(zName(zOf(c))))} a ${zOf(c)} protons. Compte bien les miens.`
      : 'Pas tout à fait : compte les petites places vides sur mon <b>dernier</b> anneau (le plus grand).';
    if (state.wrong >= 2 && !state.hintUsed) msg += ' Le bouton 💡 te donne un rappel.';
    say(msg, 'sad');
  }

  function checkAtom() {
    const q = state.q, a = state.atom, t = state.target;
    if (q.mode === 'who' || q.mode === 'hands' || q.mode === 'meet') {
      const p = $('#atomlab .achoice.picked');
      if (!p) { Sound.nope(); say('Choisis d\'abord une réponse en dessous 👇, puis touche <b>✓</b>.', 'oh'); return; }
      p.classList.remove('picked'); $('#check-btn').classList.remove('ready');
      answerAtom(p);
      return;
    }
    if (a.p === t.p && a.n === t.n && a.e === t.e) { win(); return; }
    state.wrong++;
    Sound.error();
    shake($('#atom-stage'));
    const name = zName(t.p);
    let msg;
    if (a.p !== t.p) msg = !a.p ? 'Il faut d\'abord des <b>protons</b> au centre !'
      : `Avec ${a.p} proton${a.p > 1 ? 's' : ''}, ton atome est un atome ${ofName(zName(a.p))}. ` + (state.tier >= 3 ? 'Ce n\'est pas celui de l\'objectif : cherche son symbole dans le tableau.' : `${cap1(theName(name))} est le n°${t.p} du tableau.`);
    else if (a.n !== t.n) msg = `C'est bien un atome ${ofName(name)} ! Mais son nombre de masse fait ${a.p + a.n} au lieu de ${q.A}. Nombre de masse = protons + neutrons.`;
    else msg = q.mode === 'ion'
      ? `Le noyau est parfait 👌 mais ta charge est ${fmtCharge(a.p - a.e)}, il faut ${fmtCharge(q.charge)}. Chaque électron porte une charge −1.`
      : `Ton atome a une charge ${fmtCharge(a.p - a.e)}. Un atome tout simple a <b>autant d'électrons que de protons</b>.`;
    if (state.wrong >= 2 && !state.hintUsed) msg += ' Le bouton 💡 te donne un rappel.';
    say(msg, 'sad');
  }

  // 1er appui : un rappel de cours (gratuit). Ensuite : un indice ciblé (−1★), jamais la réponse.
  function atomHint() {
    const q = state.q, a = state.atom, t = state.target;
    const choice = q.mode === 'who' || q.mode === 'hands' || q.mode === 'meet';
    if (!choice && a.p === t.p && a.n === t.n && a.e === t.e) { say('Tout est déjà parfait ! Appuie sur <b>✓</b>', 'happy'); return; }
    const step = state.hintStep++;
    if (step === 0) showRappel(atomRappel());
    else if (choice) {
      const wrongs = $$('#atomlab .achoice:not(:disabled)').filter(b => b.dataset.c !== String(state.answer));
      if (wrongs.length > 1) {
        state.hintUsed = true;
        wrongs[0].disabled = true; wrongs[0].classList.add('out');
        Sound.unpop();
        say('🧹 J\'ai retiré une mauvaise réponse !', 'oh');
      } else showRappel(atomRappel());
    } else {
      state.hintUsed = true;
      const k = ['p', 'n', 'e'].find(x => a[x] !== t[x]), row = $(`#atomlab .prow[data-part="${k}"]`);
      row.classList.remove('hint-glow'); void row.offsetWidth; row.classList.add('hint-glow');
      say(`👀 Regarde bien tes <b>${PARTS[k].name.toLowerCase()}</b> : il y en a ${a[k] < t[k] ? 'pas assez' : 'trop'} !`, 'oh');
    }
    setHintLabel();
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
  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }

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
    if (!wrong.length && !empty) { win(); return; }
    state.wrong++;
    Sound.error();
    shake($('#workshop .mol'));
    wrong.forEach(([, i]) => {
      const g = $(`#workshop .slot[data-i="${i}"]`);
      g.classList.remove('wrong'); void g.getBoundingClientRect(); g.classList.add('wrong');
    });
    let msg = wrong.length
      ? `Hmm, ${wrong.length > 1 ? `${wrong.length} perles ne s\'emboîtent pas` : 'une perle ne s\'emboîte pas'} (en rouge). Compare ses mains avec le nombre de fils du cercle.`
      : `C'est bien parti ! Il reste ${empty} cercle${empty > 1 ? 's' : ''} vide${empty > 1 ? 's' : ''}.`;
    if (state.wrong >= 3 && !state.hintUsed) msg += ' Tu peux demander un 💡 indice.';
    say(msg, 'sad');
  }

  function check() {
    if (state.busy) return;
    Sound.init();
    if (state.q.type === 'build') { checkBuild(); return; }
    if (state.q.type === 'atom') { checkAtom(); return; }
    const { L, R, qL, qR } = tally();
    const bad = state.elements.filter(e => L[e] !== R[e]);
    const badCharge = state.expert && qL !== qR;
    if (!bad.length && !badCharge) { win(); return; }

    state.wrong++;
    Sound.error();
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
    if (state.wrong >= 3 && !state.hintUsed) msg += ' Tu peux demander un 💡 indice si tu veux.';
    say(msg, 'sad');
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

  function showRappel(r) {
    $('#rappel-title').innerHTML = r.t;
    $('#rappel-extra').innerHTML = r.x || '';
    $('#rappel-list').innerHTML = r.h.map((x, i) => `<li style="--k:${i}">${x}</li>`).join('');
    $('#rappel-modal').hidden = false;
    Sound.pop(2);
    say('📖 Un petit rappel, puis à toi ! Si tu bloques encore, rappuie sur 💡 pour un indice.', 'oh');
  }

  function setHintLabel() {
    const free = { build: 3 }[state.q.type] || 1, b = $('#hint-badge');
    const paidNext = state.hintStep >= free && !state.hintUsed;
    b.textContent = paidNext ? '−★' : '';
    $('#hint-btn').title = paidNext ? 'Indice (−1 étoile)' : 'Rappel';
  }

  // construction : devinette, forme, rappel des mains (gratuits), puis tri des perles (−1★)
  function buildHint() {
    if (state.slots.every(s => s.placed === s.el)) { say('Tout est déjà parfait ! Appuie sur <b>✓</b>', 'happy'); return; }
    const step = state.hintStep++;
    const [riddle, shape] = state.q.hints;
    if (step === 0) say(`🔎 <b>Devinette :</b> ${riddle}`, 'oh');
    else if (step === 1) say(`📐 <b>La forme :</b> ${shape}`, 'oh');
    else if (step === 2) showRappel(molRappel());
    else if (step === 3) {
      state.hintUsed = true;
      $$('#workshop .pbead').forEach(b => { if (!state.elements.includes(b.dataset.el)) b.classList.add('out'); });
      if (picked && !state.elements.includes(picked)) picked = null;
      Sound.unpop();
      say('🧹 J\'ai rangé les perles qui ne servent pas. Regarde les mains de celles qui restent !', 'oh');
    } else showRappel(molRappel());
    setHintLabel();
  }

  // équation : un rappel, puis on montre QUELLE couleur regarder (mais pas le nombre)
  function eqHint() {
    const { L, R, qL, qR } = tally();
    const bad = state.elements.filter(e => L[e] !== R[e]), badCharge = state.expert && qL !== qR;
    if (!bad.length && !badCharge) { say('Tout est déjà parfait ! Appuie sur <b>✓</b>', 'happy'); return; }
    const step = state.hintStep++;
    if (step === 0) { showRappel(eqRappel()); setHintLabel(); return; }
    state.hintUsed = true;
    if (bad.length) {
      const nb = e => state.species.filter(sp => sp.atoms.includes(e)).length;
      const e = bad.slice().sort((a, b) => nb(a) - nb(b))[0];
      state.species.filter(sp => sp.atoms.includes(e)).forEach(sp => {
        reveal(sp, { quiet: true });
        sp.card.classList.add('hinted');
        setTimeout(() => sp.card.classList.remove('hinted'), 2400);
      });
      if ($(`.crow[data-el="${e}"]`)) flashRow(e);
      say(`👀 Occupe-toi d'abord de ${elSpan(e)} : <b>${L[e]}</b> à gauche, <b>${R[e]}</b> à droite. Change le nombre devant un bijou qui brille.`, 'oh');
    } else {
      say(`👀 Regarde les <b>charges</b> ⚡ : ${fmtCharge(qL)} à gauche, ${fmtCharge(qR)} à droite. Il faut le même total.`, 'oh');
    }
    setHintLabel();
  }

  function hint() {
    if (state.busy) return;
    Sound.init();
    if (state.q.type === 'build') buildHint();
    else if (state.q.type === 'atom') atomHint();
    else eqHint();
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

  async function win() {
    const mine = state, q = state.q;
    const isBuild = q.type === 'build', isAtom = q.type === 'atom';
    state.busy = true;
    $('#check-btn').disabled = true;
    const crown = !!bossTimer;      // chrono encore en cours
    stopBoss();

    if (isBuild) {
      say(`Magnifique ! Tu as fabriqué une molécule de <b>${q.name}</b> 🎉`, 'happy');
      await glowMolecule();
    } else if (isAtom) {
      say({ meet: `Oui ! C'est ${theName(zName(state.target.p))} ! 🎉 Tu le reconnaîtras partout.`, build: `Bravo ! Tu as fabriqué un atome ${ofName(q.name)} ⚛️`, ion: `Bravo ! Voici l'ion ${q.el}<sup>${chargeLabel(q.charge)}</sup> ⚡`,
        who: `Bien trouvé : je suis ${theName(zName(state.target.p))} ! 🎉`, hands: `Exactement : ${state.answer} main${state.answer > 1 ? 's' : ''} ! 🎉` }[q.mode], 'happy');
      await glowAtom();
    } else {
      say('Équilibré ! 🎉 Regarde : les perles <b>changent juste de bijou</b>… aucune ne disparaît !', 'happy');
      if (revealAll()) await sleep(1500);
      await transformAnimation();
    }
    if (state !== mine) return;     // le joueur est parti entre-temps

    Sound.win();
    $$('#equation .jewel').forEach((j, k) => { j.style.setProperty('--cd', (k * 50) + 'ms'); j.classList.remove('celebrate'); void j.offsetWidth; j.classList.add('celebrate'); });
    const cols = (isAtom ? ['#ff5a76', '#4fb0ff', '#c9c3dc'] : state.elements.map(e => ELEMENTS[e].color)).concat(['#ff6fb5', '#ffd23f']);
    const [cx, cy] = centerOf(isBuild ? $('#workshop .mol') : isAtom ? ($('#atom-stage') || $('#atomlab .meet')) : $('#scale'));
    FX.burst(cx, cy, { n: 60, speed: 12, size: [4, 9], colors: cols });
    FX.burst(innerWidth * .2, innerHeight * .6, { n: 30, speed: 13, size: [4, 8], colors: cols, spread: 1, angle: -Math.PI / 2.6 });
    FX.burst(innerWidth * .8, innerHeight * .6, { n: 30, speed: 13, size: [4, 8], colors: cols, spread: 1, angle: -Math.PI / 1.6 });
    setTimeout(() => FX.rain(cols, crown ? 200 : 110), 300);

    let stars = 3;
    const notes = [];
    if (state.hintUsed) { stars--; notes.push('indice utilisé'); }
    if (state.wrong >= 2) { stars--; notes.push(`${state.wrong} essais ratés`); }
    stars = Math.max(1, stars);
    const inLab = state.li === LAB, id = q.id;
    const path = inLab ? [] : islandPath(islandOf(state.li));
    const nx = inLab ? null : path[path.findIndex(([l, k]) => l === state.li && k === state.qi) + 1];
    const openBefore = ISLANDS.map((_, i) => islandOpen(i)), nxBefore = !!nx && isUnlocked(...nx);
    const firstSolve = inLab ? !save.lab[q.key] : !save.stars[id];
    const labBefore = labPossible().length;
    if (!inLab) hopFrom = id;
    const news = compoundsOf(q).filter(f => !save.collection[f]);
    news.forEach(f => save.collection[f] = 1);
    const newAtoms = isAtom && !save.atoms[atomKey(q)] ? [atomKey(q)] : [];
    newAtoms.forEach(k => save.atoms[k] = 1);
    if (inLab) save.lab[q.key] = Math.max(save.lab[q.key] || 0, stars);
    else save.stars[id] = Math.max(save.stars[id] || 0, stars);
    if (crown) save.crowns[id] = 1;
    rememberOpen();
    updateTotals();
    const unlocks = { nx, stage: !!nx && nx[0] !== state.li && !nxBefore && isUnlocked(...nx), islands: ISLANDS.filter((_, i) => !openBefore[i] && islandOpen(i)), lab: labPossible().length - labBefore };

    await sleep(1300);
    if (state !== mine) return;
    // la découverte s'envole dans le coffret
    const items = [
      ...newAtoms.map(k => { const p = atomParts(k); return { art: atomSVG(p.p, p.n, p.e, { slots: false }), name: atomLabel(k), kind: ATOM_INFO[k].charge ? '⚡ Ion' : '⚛️ Atome' }; }),
      ...news.map(f => ({ art: Compounds.art(f), name: Compounds.info[f].name, kind: '💎 Molécule' })),
      ...(q.type === 'eq' && firstSolve ? [{ art: Scenes.render(q.scene), name: q.name, kind: inLab ? '🧪 Réaction du labo' : '⚗️ Réaction', wide: true }] : []),
    ];
    if (items.length) { await discover(items); if (state !== mine) return; }
    if (unlocks.islands.length) { await regionReveal(unlocks.islands); if (state !== mine) return; }
    const g = isBuild || isAtom ? 1 : state.species.map(s => s.coef).reduce(gcd);
    showWin(stars, notes, g, crown, items.map(i => i.name), unlocks);
  }

  function showWin(stars, notes, g, crown, news, unlocks) {
    const modal = $('#win-modal');
    const q = state.q, isBuild = q.type === 'build', isAtom = q.type === 'atom', t = state.target;
    const titles = ['Bravo !', 'Super !', 'Génial !', 'Magnifique !', 'Bien joué !', 'Trop fort !'];
    if (save.name) titles.push(`Bravo ${save.name} !`, `Bien joué ${save.name} !`);
    $('.win-title', modal).textContent = crown ? 'Boss vaincu ! 👑' : titles[(Math.random() * titles.length) | 0];
    const side = s => state.species.filter(sp => sp.side === s)
      .map(sp => (sp.coef > 1 ? `<span class="c">${sp.coef}</span> ` : '') + formulaHTML(sp.str)).join(' + ');
    $('#win-eq').innerHTML = isAtom
      ? (q.mode === 'meet' ? `<span class="meet-win">${beadIcon(q.el)}</span> <span class="c">${q.el}</span> = ${zName(t.p)}`
        : q.mode === 'who' ? `<span class="c">${zName(t.p)}</span> : n°${t.p}, donc ${t.p} protons`
        : q.mode === 'hands' ? `${zName(t.p)} : <span class="c">${state.answer}</span> main${state.answer > 1 ? 's' : ''}`
        : `${t.p} protons + ${t.n} neutrons + ${t.e} électrons = <span class="c">${q.mode === 'ion' ? `${q.el}<sup>${chargeLabel(q.charge)}</sup>` : `${zName(t.p)} ${q.A}`}</span>`)
      : isBuild
      ? `${q.name} = <span class="c">${formulaHTML(q.formula)}</span>${Compounds.code(q.formula, true)}`
      : `${side('L')} → ${side('R')}`;
    let note = notes.length ? `(${notes.join(', ')})` : 'Parfait, du premier coup ! 🌟';
    if (q.type === 'eq' && !state.counterUsed) note += '<br>🧠 Et sans la calculette, en plus : chapeau !';
    if (g > 1) note += `<br>Astuce : tous tes nombres se divisent par ${g}, tu aurais pu faire plus simple !`;
    if (news.length) note += `<br>💎 Dans ton coffret : <b>${news.join(', ')}</b>`;
    if (unlocks.stage) note += `<br><b>🔓 Étape suivante : ${LEVELS[unlocks.nx[0]].title} !</b>`;
    if (unlocks.islands.length) note += `<br><b>☀️ Les nuages s'en vont : ${unlocks.islands.map(i => i.emoji + ' ' + i.short).join(', ')} !</b>`;
    if (unlocks.lab > 0) note += `<br><b>🧪 ${unlocks.lab} nouvelle${unlocks.lab > 1 ? 's' : ''} réaction${unlocks.lab > 1 ? 's' : ''} à tenter au labo !</b>`;
    $('#win-note').innerHTML = note;
    $('#win-fact').textContent = ' ' + q.fact;
    $('#levels-btn').textContent = state.li === LAB ? '🧪' : '🏝️';
    $('#levels-btn').title = state.li === LAB ? 'Retour au labo' : 'Retour à la région';

    const sceneHost = $('#win-scene');
    const draw = () => sceneHost.innerHTML = isAtom ? `<div class="atom-win"><div class="scene art-scene atom-scene">${atomSVG(t.p, t.n, t.e, { slots: q.mode === 'hands' })}</div>${atomScene(q)}</div>` : isBuild ? `<div class="scene art-scene">${Compounds.art(q.formula)}</div>` : Scenes.render(q.scene);
    draw();
    sceneHost.onclick = () => { Sound.click(); draw(); };

    const nextBtn = $('#next-btn');
    state.next = unlocks.nx && isUnlocked(...unlocks.nx) ? unlocks.nx : null;
    nextBtn.hidden = !state.next;
    nextBtn.title = state.next && state.next[0] !== state.li ? 'Étape suivante' : 'Question suivante';
    nextBtn.classList.toggle('stage-next', !!state.next && state.next[0] !== state.li);
    const starEls = $$('.star', modal);
    starEls.forEach(s => s.classList.remove('on'));
    modal.hidden = false;
    starEls.forEach((s, i) => {
      if (i < stars) setTimeout(() => {
        s.classList.add('on');
        Sound.star(i);
        const [x, y] = centerOf(s);
        FX.burst(x, y, { n: 18, speed: 6, size: [2, 5], colors: ['#ffd23f', '#fff'], shapes: ['star', 'spark'] });
      }, 450 + i * 380);
    });
  }

  function closeWin() { $('#win-modal').hidden = true; }

  /* =========================================================
     COFFRET : la collection des composés rencontrés
     ========================================================= */
  function openCoffret() {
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

  // l'animation « nouvelle découverte » : le coffret s'ouvre et avale la trouvaille
  const CHEST = `<svg viewBox="0 0 160 130" class="chest-svg" aria-hidden="true">
    <ellipse cx="80" cy="124" rx="62" ry="6" fill="rgba(58,37,86,.25)"/>
    <g class="dc-body"><rect x="14" y="56" width="132" height="66" rx="14" fill="#c77dff"/><rect x="14" y="56" width="132" height="14" fill="#a259e6"/>
      <rect x="70" y="56" width="20" height="66" fill="#ffd23f"/><circle cx="80" cy="82" r="8" fill="#fff3b0" stroke="#c4932c" stroke-width="3"/>
      <ellipse cx="44" cy="92" rx="5" ry="7" fill="#3a1d4d"/><ellipse cx="116" cy="92" rx="5" ry="7" fill="#3a1d4d"/>
      <circle cx="46" cy="89" r="2" fill="#fff"/><circle cx="118" cy="89" r="2" fill="#fff"/>
      <circle cx="32" cy="106" r="6" fill="#ff8fc0" opacity=".7"/><circle cx="128" cy="106" r="6" fill="#ff8fc0" opacity=".7"/>
      <path class="dc-mouth" d="M72 104 Q80 112 88 104" stroke="#3a1d4d" stroke-width="3" fill="none" stroke-linecap="round"/></g>
    <ellipse class="dc-glow" cx="80" cy="58" rx="58" ry="12" fill="#fff6b0"/>
    <g class="dc-lid"><path d="M10 58 Q10 18 80 16 Q150 18 150 58Z" fill="#d89bff"/><rect x="70" y="16" width="20" height="42" fill="#ffd23f"/><path d="M10 58 H150" stroke="#a259e6" stroke-width="6"/></g>
  </svg>`;
  // une nouvelle région : les nuages s'écartent, en grand
  let revealIslands = [];
  async function regionReveal(isls) {
    const ov = $('#discover');
    ov.innerHTML = `<div class="dc-title">☀️ Nouvelle région découverte !</div>
      <div class="rg-items">${isls.map((i, k) => `<div class="rg-card" style="--ic:${i.color};--land:${i.land};--k:${k}">
        <div class="rg-emoji">${i.emoji}</div><b>${i.name}</b><p>${i.about}</p>
        <i class="rg-cloud l"></i><i class="rg-cloud r"></i></div>`).join('')}</div>
      <div class="dc-skip">Les nuages se sont envolés : elle t'attend sur la carte 🗺️<br>Touche pour continuer</div>`;
    ov.className = 'discover region';
    ov.hidden = false;
    let skip = false;
    ov.onclick = () => { skip = true; };
    Sound.whoosh();
    setTimeout(() => { Sound.win(); FX.rain(isls.map(i => i.color).concat(['#ffd23f', '#fff', '#ff6fb5']), 120); }, 700);
    const t0 = performance.now();
    while (!skip && performance.now() - t0 < 4200) await sleep(40);
    revealIslands = isls.map(i => i.id);
    ov.classList.add('bye');
    await sleep(320);
    ov.hidden = true; ov.innerHTML = ''; ov.onclick = null;
  }

  async function discover(items) {
    const ov = $('#discover');
    ov.innerHTML = `<div class="dc-title">✨ Nouvelle découverte !</div>
      <div class="dc-items">${items.map((it, k) => `<div class="dc-item" style="--k:${k}"><div class="dc-rays"></div><div class="dc-art${it.wide ? ' wide' : ''}">${it.art}</div><small>${it.kind}</small><b>${it.name}</b></div>`).join('')}</div>
      <div class="dc-chest">${CHEST}</div><div class="dc-skip">Touche pour continuer</div>`;
    ov.className = 'discover';
    ov.hidden = false;
    let skip = false;
    ov.onclick = () => { skip = true; };
    const wait = async ms => { const t0 = performance.now(); while (!skip && performance.now() - t0 < ms) await sleep(40); };
    Sound.star(0); setTimeout(() => Sound.star(1), 160);
    await wait(1700 + items.length * 150);
    ov.classList.add('open');
    Sound.whoosh();
    await sleep(380);
    const [cx, cy] = centerXY($('.dc-chest', ov));
    const els = $$('.dc-item', ov);
    els.forEach((it, k) => {
      const [x, y] = centerXY(it), dx = cx - x, dy = cy - 20 - y;
      it.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(${dx * .4}px, ${dy * .4 - 70}px) scale(.75) rotate(-12deg)`, opacity: 1, offset: .45 },
        { transform: `translate(${dx}px, ${dy}px) scale(.08) rotate(20deg)`, opacity: .3 },
      ], { duration: 760, delay: k * 140, easing: 'cubic-bezier(.5,0,.5,1)', fill: 'forwards' });
      setTimeout(() => Sound.pop(3 + k), 700 + k * 140);
    });
    await sleep(760 + (els.length - 1) * 140);
    FX.burst(cx, cy - 20, { n: 40, speed: 8, size: [2, 6], colors: ['#ffd23f', '#ff6fb5', '#fff', '#c77dff'], shapes: ['star', 'spark', 'bead'] });
    ov.classList.remove('open');
    ov.classList.add('shut');
    await sleep(650);
    const cb = $('#coffret-btn');
    cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump');
    updateTotals();
    ov.classList.add('bye');
    await sleep(320);
    ov.hidden = true; ov.innerHTML = ''; ov.onclick = null;
  }

  /* =========================================================
     DÉCOR + BRANCHEMENTS
     ========================================================= */
  function bubbles() {
    const host = $('#bg-bubbles');
    const cols = Object.values(ELEMENTS).map(e => e.color);
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('span');
      const size = rand(20, 90);
      s.style.cssText = `left:${rand(0, 100)}%;width:${size}px;height:${size}px;--c:${cols[i % cols.length]};--t:${rand(18, 40)}s;--d:${-rand(0, 40)}s`;
      host.appendChild(s);
    }
  }

  function wire() {
    $('#check-btn').addEventListener('click', check);
    $('#hint-btn').addEventListener('click', () => { $('#hint-btn').classList.remove('call'); hint(); });
    $('#reveal-btn').addEventListener('click', () => {
      if (state.busy) return;
      Sound.init();
      if (revealAll()) { Sound.pop(3); Sound.whoosh(); }
    });
    $('#reset-btn').addEventListener('click', () => { if (!state.busy) { Sound.init(); Sound.unpop(); state.li === LAB ? startLab(state.q) : startQuestion(state.li, state.qi); } });
    $('#count-btn').addEventListener('click', () => {
      Sound.init(); Sound.click();
      state.counterOpen = !state.counterOpen;
      if (state.counterOpen) state.counterUsed = true;
      $('#counter').hidden = !state.counterOpen;
      $('#count-btn').setAttribute('aria-pressed', String(state.counterOpen));
      update(true);
      fitScreen();
    });
    $('#back-btn').addEventListener('click', () => { Sound.init(); Sound.click(); vt('out', backToRegion); });
    $('#logo-btn').addEventListener('click', () => vt('out', goHome));
    $('#replay-btn').addEventListener('click', () => { closeWin(); if (state.li === LAB) startLab(state.q); else startQuestion(state.li, state.qi); });
    $('#levels-btn').addEventListener('click', () => vt('out', backToRegion));
    $('#next-btn').addEventListener('click', () => {
      if (!state.next) return;
      const nx = state.next;
      vt('next', () => { closeWin(); startQuestion(...nx); });
    });

    // en local seulement : un bouton pour tout marquer comme réalisé
    if (['localhost', '127.0.0.1', '[::1]', ''].includes(location.hostname)) {
      const db = $('#debug-btn');
      db.hidden = false;
      db.addEventListener('click', () => {
        if (!confirm('🐞 Debug : tout marquer comme réalisé (3 étoiles partout, couronnes, coffret plein) ?')) return;
        LEVELS.forEach(l => l.questions.forEach((q, qi) => {
          save.stars[q.id] = 3;
          if (l.bossTime && qi === l.questions.length - 1) save.crowns[q.id] = 1;
          if (q.type === 'atom') save.atoms[atomKey(q)] = 1;
        }));
        ALL_COMPOUNDS.forEach(f => { save.collection[f] = 1; });
        save.tuto = Object.fromEntries(['eq', 'ioneq', 'build', 'atom-meet', 'atom-build', 'atom-ion', 'atom-who', 'atom-hands'].map(k => [k, 1]));
        save.v = 3;
        persist();
        location.reload();
      });
    }
    const rappel = $('#rappel-modal');
    rappel.addEventListener('click', () => { Sound.click(); rappel.hidden = true; });
    $('#tuto-again').addEventListener('click', e => { e.stopPropagation(); Sound.click(); rappel.hidden = true; if (state) tutorial(tutoKind()); });
    $('#player-btn').addEventListener('click', () => { Sound.init(); Sound.click(); welcome({ rename: true }).then(syncName); });
    const sb = $('#sound-btn');
    const syncSound = () => sb.textContent = save.muted ? '🔇' : '🔊';
    syncSound();
    sb.addEventListener('click', () => { save.muted = !save.muted; persist(); syncSound(); Sound.init(); Sound.click(); });

    const coffret = $('#coffret-modal');
    $('#coffret-btn').addEventListener('click', () => { Sound.init(); Sound.click(); openCoffret(); });
    $('#coffret-close').addEventListener('click', () => coffret.hidden = true);
    coffret.addEventListener('click', e => { if (e.target === coffret) coffret.hidden = true; });

    // remise à zéro de toute la progression
    const resetModal = $('#reset-modal');
    $('#reset-all-btn').addEventListener('click', () => { Sound.init(); Sound.click(); resetModal.hidden = false; });
    $('#reset-cancel-btn').addEventListener('click', () => { Sound.click(); resetModal.hidden = true; });
    resetModal.addEventListener('click', e => { if (e.target === resetModal) resetModal.hidden = true; });
    $('#reset-confirm-btn').addEventListener('click', () => {
      // on oublie tout (même le prénom) : au rechargement, Pearlie se présente à nouveau
      const muted = save.muted;
      Object.keys(save).forEach(k => delete save[k]);
      Object.assign(save, blank(), { muted });
      persist();
      resetModal.hidden = true;
      Sound.unpop();
      FX.burst(innerWidth / 2, innerHeight / 3, { n: 40, speed: 9, colors: Object.values(ELEMENTS).map(e => e.color), shapes: ['bead'] });
      setTimeout(() => location.reload(), 600);
    });

    let resizeT;
    addEventListener('resize', () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { fitCodes(); fitScreen(); if (!$('#screen-home').hidden) { if (currentIsland === null) { if (mapKind !== (phone.matches ? 'tall' : 'wide')) renderMap(); } else drawPathLine(); } if (state) state.species.forEach(sp => sp.card && sp.card.isConnected && fitJewels(sp)); }, 150);
    });
    document.addEventListener('click', e => {
      const tok = e.target.closest('.tok');
      if (!tok) return;
      Sound.init();
      tok.classList.toggle('open');
      if (tok.dataset.el) Sound.tick(tok.dataset.el); else Sound.pop(2);
    });

    // un long message de la mascotte se déplie quand on le touche
    $('#bubble').addEventListener('click', () => $('#bubble').classList.toggle('open'));
    if (document.fonts) document.fonts.ready.then(fitScreen);

    document.addEventListener('keydown', e => {
      if (e.key !== 'Escape') return;
      if (!rappel.hidden) rappel.hidden = true;
      else if (!resetModal.hidden) resetModal.hidden = true;
      else if (!coffret.hidden) coffret.hidden = true;
      else if (!$('#win-modal').hidden) backToRegion();
    });
  }

  function syncName() {
    $('#player-name').textContent = save.name || '';
    $('#player-btn').classList.toggle('noname', !save.name);
    $('#hello').innerHTML = save.name ? `Bonjour <b>${esc(save.name)}</b> ! Touche une région pour l'explorer.` : 'Atomes, molécules et réactions : touche une région pour l\'explorer !';
  }

  // première visite (ou mise à jour) : le prénom, et que faire de l'ancienne progression
  function welcome({ rename = false } = {}) {
    return new Promise(resolve => {
      const m = $('#welcome-modal'), input = $('#name-input');
      const total = Object.values(save.stars).reduce((a, b) => a + b, 0), old = !rename && total > 0;
      if (old) { save.stars = {}; save.crowns = {}; save.collection = {}; save.atoms = {}; save.open = {}; persist(); }
      $('#wel-title').textContent = rename ? 'Ton prénom ✏️' : 'Bienvenue ! 👋';
      $('#wel-mascot').innerHTML = $('.mascot-svg').outerHTML.replace(/mascotG/g, 'mascotW');
      $('#wel-old').hidden = !old;
      $('#wel-stars').textContent = `★ ${total}`;
      let keep = null;
      const btns = $$('#wel-old [data-keep]'), go = $('#wel-go');
      btns.forEach(b => {
        b.classList.remove('on');
        b.onclick = () => { Sound.init(); Sound.click(); keep = b.dataset.keep === '1'; btns.forEach(x => x.classList.toggle('on', x === b)); go.disabled = false; };
      });
      $$('#wel-old .wel-choice').forEach(x => x.hidden = true);
      go.disabled = false;
      input.value = save.name || '';
      // la 1re fois, Pearlie se présente avant de demander le prénom
      const ask = [$('.wel-label', m), input, $('.modal-actions', m)], talk = $('#wel-talk');
      const LINES = [
        'Coucou ! Moi, c\'est <b>Pearlie</b>, une perle un peu magique ✨',
        'Tout ce qui t\'entoure (l\'eau, l\'air, et même toi !) est fait de minuscules perles : les <b>atomes</b>.',
        'Ensemble, on va explorer l\'<b>archipel</b>, fabriquer des molécules et réussir des réactions de chimie 🧪'];
      const showAsk = () => {
        talk.hidden = true; ask.forEach(e => e.hidden = false);
        $('#wel-title').textContent = rename ? 'Ton prénom ✏️' : 'Enchantée ! 💖';
        if (!phone.matches) setTimeout(() => input.focus(), 350);
      };
      if (rename) showAsk();
      else {
        let k = 0;
        ask.forEach(e => e.hidden = true);
        $('#wel-title').textContent = 'Bienvenue ! 👋';
        talk.hidden = false;
        const line = () => {
          const p = $('#wel-line');
          p.innerHTML = LINES[k];
          p.classList.remove('pop'); void p.offsetWidth; p.classList.add('pop');
          const mas = $('#wel-mascot svg'); if (mas) { mas.classList.remove('hop'); void mas.offsetWidth; mas.classList.add('hop'); }
          $('#wel-dots').innerHTML = LINES.map((_, j) => `<i class="${j === k ? 'on' : ''}"></i>`).join('');
          Sound.pop(2 + k);
        };
        $('#wel-next').onclick = () => { Sound.init(); if (++k < LINES.length) line(); else { showAsk(); $('#wel-old').hidden = !old; } };
        line();
      }
      if (!rename) $('#wel-old').hidden = true;
      m.hidden = false;
      const done = () => {
        if (go.disabled) { shake($('#wel-old')); Sound.nope(); return; }
        Sound.init(); Sound.pop(3);
        save.name = input.value.trim().slice(0, 16);
        save.v = 3;
        persist();
        m.hidden = true;
        go.onclick = null; input.onkeydown = null;
        resolve();
      };
      go.onclick = done;
      input.onkeydown = e => { if (e.key === 'Enter') done(); };
    });
  }

  // à l'arrivée, la carte se dévoile sous les nuages
  async function intro() {
    const c = $('#clouds');
    c.innerHTML = Array.from({ length: 16 }, (_, k) => {
      const x = (k * 37 + 11) % 100, y = (k * 61 + 7) % 100;
      return `<i class="cloud ${x < 50 ? 'l' : 'r'}" style="left:${x - 18}%;top:${y - 10}%;--s:${(.8 + (k * 7 % 5) / 5).toFixed(2)};--d:${(k % 5) * 70}ms">${k === 3 || k === 10 ? '<b class="cface"></b>' : ''}</i>`;
    }).join('');
    if (!save.v) { await welcome(); rememberOpen(); renderMap(); syncName(); }
    await sleep(250);
    c.classList.add('part');
    setTimeout(() => c.remove(), 2000);
  }

  // auto-vérification des questions (console)
  function selfTest() {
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
    const ids = LEVELS.flatMap(l => l.questions.map(q => q.id));
    ids.forEach((id, i) => { if (!id || ids.indexOf(id) !== i) console.error(`Identifiant de question manquant ou en double : ${id}`); });
    LEVELS.forEach((level, li) => level.questions.forEach((q, qi) => {
      const bad = msg => console.error(`${level.id}, question ${qi + 1} (${q.id}) : ${msg}`);
      if (q.type === 'atom') {
        const Z = zOf(q.el);
        if (Z < 1) bad('élément inconnu ' + q.el);
        else if (q.A < Z || q.A - Z > PARTS.n.max || Z - q.charge < 0 || Z - q.charge > PARTS.e.max) bad('atome impossible');
        else if ((q.mode === 'who' || q.mode === 'meet') && !q.choices.includes(q.el)) bad('la bonne réponse manque');
        else if (q.mode === 'hands' && !q.choices.includes(handsOf(Z))) bad('la bonne réponse manque');
        return;
      }
      compoundsOf(q).forEach(f => { if (!Compounds.has(f) || !Compounds.info[f]) bad('pas de dessin ou de fiche pour ' + f); });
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

  injectDefs();
  FX.init();
  bubbles();
  wire();
  selfTest();
  rememberOpen();
  showMap();
  syncName();
  intro();
})();
