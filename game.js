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
  const LEVELS = window.LEVELS;
  const SAVE_KEY = 'pearlchem.v2';
  const blank = () => ({ stars: {}, crowns: {}, collection: {}, open: {}, muted: false });
  const save = (() => {
    try { return Object.assign(blank(), JSON.parse(localStorage.getItem(SAVE_KEY))); }
    catch (e) { return blank(); }
  })();
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  const UNLOCK_ALL = /[?&]all\b/.test(location.search);

  const qid = (li, qi) => LEVELS[li].questions[qi].id;
  // les questions s'ouvrent une par une ; un niveau s'ouvre quand le précédent est terminé
  function isUnlocked(li, qi) {
    if (UNLOCK_ALL || LEVELS[li].bonus) return true;
    const id = qid(li, qi);
    if (save.open[id]) return true;                                   // déjà ouverte un jour
    // réussie, ou ajoutée avant une question déjà réussie
    const path = LEVELS.filter(l => !l.bonus).flatMap(l => l.questions.map(q => q.id));
    if (path.slice(path.indexOf(id)).some(k => save.stars[k])) return true;
    if (qi > 0) return !!save.stars[qid(li, qi - 1)];
    return li === 0 || LEVELS[li - 1].questions.every(q => save.stars[q.id]);
  }

  // on note tout ce qui est ouvert, pour qu'une mise à jour ne le reverrouille pas
  function rememberOpen() {
    if (UNLOCK_ALL) return;
    LEVELS.forEach((level, li) => {
      if (!level.bonus) level.questions.forEach((q, qi) => { if (isUnlocked(li, qi)) save.open[q.id] = 1; });
    });
    persist();
  }
  const compoundsOf = q => q.type === 'build' ? [q.formula] : [...q.r, ...q.p];
  const ALL_COMPOUNDS = [...new Set(LEVELS.flatMap(l => l.questions.flatMap(compoundsOf)))];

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
    pop(level = 1) { const f = 360 + level * 35; this.tone(f, { dur: .16, to: f * 2.3, vol: .22 }); },
    unpop() { this.tone(620, { dur: .2, to: 200, vol: .18, type: 'triangle' }); },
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
    nope() { this.tone(180, { dur: .12, type: 'square', vol: .04 }); },
    click() { this.tone(900, { dur: .05, vol: .05, type: 'triangle' }); },
    error() {
      this.tone(330, { dur: .18, type: 'triangle', vol: .16, to: 300 });
      this.tone(247, { dur: .32, type: 'triangle', vol: .16, when: .16, to: 215 });
    },
    whoosh() { this.tone(300, { dur: .5, to: 1200, vol: .05, type: 'sawtooth' }); },
    win() {
      [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
        this.tone(f, { dur: .35, type: 'triangle', vol: .15, when: i * .09 });
        this.tone(f * 2, { dur: .25, vol: .035, when: i * .09 });
      });
      [523.25, 659.25, 783.99, 1046.5].forEach(f => this.tone(f, { dur: 1.2, vol: .06, when: .5 }));
    },
    star(i) {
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
  const centerOf = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };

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
  function showScreen(name) {
    document.body.classList.toggle('in-game', name === 'game');
    $('#screen-home').hidden = name !== 'home';
    $('#screen-game').hidden = name !== 'game';
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  function goHome() { stopBoss(); closeWin(); buildHome(); showScreen('home'); }

  function updateTotals() {
    const t = Object.values(save.stars).reduce((a, b) => a + b, 0);
    const c = Object.keys(save.crowns).length;
    $('#total-stars').textContent = '★ ' + t + (c ? ` · 👑 ${c}` : '');
    $('#coffret-count').textContent = `${ALL_COMPOUNDS.filter(f => save.collection[f]).length}/${ALL_COMPOUNDS.length}`;
  }

  const questionLabel = q => q.type === 'build'
    ? '🔧 Construis la molécule'
    : `${q.r.map(formulaHTML).join(' + ')} → ${q.p.map(formulaHTML).join(' + ')}`;

  function buildHome() {
    const examples = [['H2O', 'H₂O'], ['O2', 'O₂'], ['CH4', 'CH₄'], ['CH3COOH', 'CH₃COOH']];
    $('#hero-jewels').innerHTML = examples.map(([f, t]) => {
      const sp = makeSpecies(f, 'L', 1);
      return `<div class="hero-jewel"><div class="ecrin"><div class="jewel" style="--jw:${sp.geom.disp * 1.1}px;--sway:${rand(0, 3).toFixed(2)}s">${sp.geom.svg}</div></div>
        <div class="cap"><b>${t}</b> · ${KIND[sp.geom.kind][0]}</div></div>`;
    }).join('');
    $$('#hero-jewels .jewel').forEach(j => j.addEventListener('click', () => jiggle(j)));

    $('#home-legend').innerHTML = ['H', 'O', 'C', 'N', 'Cl', 'Na', 'Ca', 'Fe']
      .map(e => `<span class="legend-item">${beadIcon(e)}<b>${e}</b> ${ELEMENTS[e].name}</span>`).join('');

    const host = $('#levels');
    host.innerHTML = '';
    LEVELS.forEach((level, li) => {
      if (level.bonus) return;
      const done = level.questions.filter((_, qi) => save.stars[qid(li, qi)]).length;
      const block = document.createElement('div');
      block.className = 'mode-block' + (level.expert ? ' expert' : '');
      block.innerHTML = `<h2>${level.title} <small>${done}/${level.questions.length}</small></h2>` +
        (level.expert ? `<p class="mode-desc">Ici, certains bijoux portent des <b>breloques électriques</b> : <span class="charm-chip plus">+</span> ou <span class="charm-chip minus">−</span>. Il faut équilibrer les perles <b>et</b> les charges !</p>` : '') +
        (level.questions.some((_, qi) => isUnlocked(li, qi)) ? '' : `<p class="mode-lock">🔒 Termine le niveau précédent pour débloquer celui-ci.</p>`) +
        '<div class="level-grid"></div>';
      const grid = $('.level-grid', block);
      level.questions.forEach((q, qi) => {
        const stars = save.stars[qid(li, qi)] || 0;
        const boss = qi === level.questions.length - 1;
        const open = isUnlocked(li, qi);
        const b = document.createElement('button');
        b.className = 'lvl' + (boss ? ' boss' : '') + (q.type === 'build' ? ' build' : '');
        b.disabled = !open;
        b.style.setProperty('--tc', level.color);
        b.style.setProperty('--d', (qi * 30) + 'ms');
        b.innerHTML = `<span class="lvl-num">${!open ? '🔒' : boss ? '👑' : qi + 1}</span>
          <span class="lvl-name">${q.name}</span>
          <span class="lvl-eq">${questionLabel(q)}</span>
          <span class="lvl-stars">${[0, 1, 2].map(k => `<span class="${k < stars ? 'on' : ''}">★</span>`).join('')}${save.crowns[qid(li, qi)] ? ' 👑' : ''}</span>`;
        b.addEventListener('click', () => { Sound.init(); Sound.click(); startQuestion(li, qi); });
        grid.appendChild(b);
      });
      host.appendChild(block);
    });
    updateTotals();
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
  function startQuestion(li, qi) {
    stopBoss();
    const level = LEVELS[li], q = level.questions[qi];
    state = { li, qi, level, q, species: [], wrong: 0, hintStep: 0, hintUsed: false, busy: false, expert: !!level.expert };
    const boss = !level.bonus && qi === level.questions.length - 1;
    const isBuild = q.type === 'build';

    $('#level-label').innerHTML = `<span class="lbl">${level.title.replace(/^\S+\s/, '')} · ${level.bonus ? 'Défi' : 'Question'} </span>${qi + 1} / ${level.questions.length}`;
    $('#level-name').textContent = isBuild ? `Construis : ${q.name}` : q.name;
    $('#boss-bar').hidden = true;
    $('#mascot').classList.toggle('boss', boss);
    $('#check-btn').disabled = false;
    $('#reveal-btn').hidden = isBuild;
    $('#equation').hidden = isBuild;
    $('#workshop').hidden = !isBuild;
    $('#equation').innerHTML = '';
    $('#workshop').innerHTML = '';

    if (isBuild) {
      state.slots = q.atoms.map(([el]) => ({ el, placed: null }));
      state.elements = [...new Set(q.atoms.map(a => a[0]))];
    } else {
      q.r.forEach((f, i) => state.species.push(makeSpecies(f, 'L', q.sol[i])));
      q.p.forEach((f, i) => state.species.push(makeSpecies(f, 'R', q.sol[q.r.length + i])));
      if (q.start) state.species.forEach((sp, i) => sp.coef = q.start[i]);
      state.elements = [];
      state.species.forEach(sp => sp.atoms.forEach(a => { if (!state.elements.includes(a)) state.elements.push(a); }));
    }

    showScreen('game');
    if (isBuild) buildWorkshop();
    else {
      $('#game-legend').innerHTML = state.elements
        .map(e => `<span class="legend-item">${beadIcon(e)}<b>${e}</b> ${ELEMENTS[e].name}</span>`).join('') +
        (state.expert ? `<span class="legend-item"><span class="charm-chip plus">+</span><span class="charm-chip minus">−</span> breloques de charge</span>` : '');
      buildEquation();
    }
    buildCounter();
    update(true);
    setHintLabel();

    const first = li === 0 && qi === 0;
    if (first) {
      say('Bienvenue dans l\'atelier ! 👋 <b>Clique sur un dessin</b> pour découvrir ses perles. Cette équation est déjà équilibrée : clique ensuite sur <b>Vérifier</b>.');
    } else if (li === 0 && qi === 1) {
      say('À toi ! Utilise <b>+</b> et <b>−</b> pour changer le nombre de chaque composé. Le bouton <b>🧮 Compter les perles</b> t\'aide.');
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
  }

  // sur smartphone, la zone de jeu rétrécit au besoin pour tenir sans défiler
  const phone = matchMedia('(max-width: 600px)');
  function fitScreen() {
    const area = $('.play-area'), box = $('#play-fit');
    box.style.zoom = '';
    $('#bubble').classList.remove('open');
    if (!phone.matches || $('#screen-game').hidden) return;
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
      const chem = Compounds.code(sp.str, state.li === 0);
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

  const valence = { H: 1, O: 2, N: 3, C: 4 };   // nombre de « mains »
  const ATOM_CARD = {
    H: 'Le plus petit et le plus léger atome de l\'Univers. Il y en a dans l\'eau.',
    O: 'Le gaz que tes poumons vont chercher : environ 1/5 de l\'air.',
    C: 'L\'atome du charbon, des mines de crayon et des diamants. La base du vivant.',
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
        ${Compounds.code(q.formula, state.li === 0) ? `<div class="chem-name"><em>Nom de chimiste${state.li === 0 ? '' : ' · touche les morceaux'}</em>${Compounds.code(q.formula, state.li === 0)}</div>` : ''}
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
    c.hidden = !save.counterOpen;
    $('#count-btn').setAttribute('aria-pressed', String(!!save.counterOpen));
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
    const wrong = state.slots.map((s, i) => [s, i]).filter(([s]) => s.placed && s.placed !== s.el);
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
  function setHintLabel() {
    const free = state.q.type === 'build' && state.hintStep < 3;
    $('#hint-btn').innerHTML = `💡 <span class="lbl">Indice</span> <small>(${free ? `${state.hintStep + 1}/3 gratuit` : '−1★'})</small>`;
  }

  // construction : devinette, puis forme, puis tri des perles, puis une perle posée
  function buildHint() {
    let i = state.slots.findIndex(s => s.placed && s.placed !== s.el);
    if (i < 0) i = state.slots.findIndex(s => !s.placed);
    if (i < 0) { say('Tout est déjà parfait ! Clique sur <b>Vérifier ✨</b>', 'happy'); return; }
    const step = state.hintStep++;
    const [riddle, shape] = state.q.hints;
    if (step === 0) say(`🔎 <b>Devinette :</b> ${riddle}`, 'oh');
    else if (step === 1) say(`📐 <b>La forme :</b> ${shape}`, 'oh');
    else if (step === 2) {
      $$('#workshop .pbead').forEach(b => {
        if (!state.elements.includes(b.dataset.el)) b.classList.add('out');
      });
      if (picked && !state.elements.includes(picked)) picked = null;
      Sound.unpop();
      say('🧹 J\'ai rangé les perles qui ne servent pas. Regarde les mains de celles qui restent !', 'oh');
    } else {
      state.hintUsed = true;
      const el = state.slots[i].el;
      placeBead(i, el);
      say(`Psst… 🤫 ici, c'est ${elSpan(el)} !`, 'oh');
    }
    setHintLabel();
  }

  async function hint() {
    if (state.busy) return;
    Sound.init();
    if (state.q.type === 'build') { buildHint(); return; }
    const i = state.species.findIndex(sp => sp.coef !== sp.sol);
    if (i < 0) { say('Tout est déjà parfait ! Clique sur <b>Vérifier ✨</b>', 'happy'); return; }
    state.hintUsed = true;
    state.busy = true;
    const mine = state;
    const sp = state.species[i];
    sp.card.classList.add('hinted');
    reveal(sp);
    say(`Psst… 🤫 essaie avec <b>${sp.sol}</b> de ${formulaHTML(sp.str)} !`, 'oh');
    await sleep(700);
    while (state === mine && sp.coef !== sp.sol) {
      changeCoef(i, sp.coef < sp.sol ? 1 : -1, { silent: true });
      await sleep(230);
    }
    await sleep(600);
    sp.card.classList.remove('hinted');
    mine.busy = false;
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
    const isBuild = q.type === 'build';
    state.busy = true;
    $('#check-btn').disabled = true;
    const crown = !!bossTimer;      // chrono encore en cours
    stopBoss();

    if (isBuild) {
      say(`Magnifique ! Tu as fabriqué une molécule de <b>${q.name}</b> 🎉`, 'happy');
      await glowMolecule();
    } else {
      say('Équilibré ! 🎉 Regarde : les perles <b>changent juste de bijou</b>… aucune ne disparaît !', 'happy');
      if (revealAll()) await sleep(1500);
      await transformAnimation();
    }
    if (state !== mine) return;     // le joueur est parti entre-temps

    Sound.win();
    $$('#equation .jewel').forEach((j, k) => { j.style.setProperty('--cd', (k * 50) + 'ms'); j.classList.remove('celebrate'); void j.offsetWidth; j.classList.add('celebrate'); });
    const cols = state.elements.map(e => ELEMENTS[e].color).concat(['#ff6fb5', '#ffd23f']);
    const [cx, cy] = centerOf(isBuild ? $('#workshop .mol') : $('#scale'));
    FX.burst(cx, cy, { n: 60, speed: 12, size: [4, 9], colors: cols });
    FX.burst(innerWidth * .2, innerHeight * .6, { n: 30, speed: 13, size: [4, 8], colors: cols, spread: 1, angle: -Math.PI / 2.6 });
    FX.burst(innerWidth * .8, innerHeight * .6, { n: 30, speed: 13, size: [4, 8], colors: cols, spread: 1, angle: -Math.PI / 1.6 });
    setTimeout(() => FX.rain(cols, crown ? 200 : 110), 300);

    let stars = 3;
    const notes = [];
    if (state.hintUsed) { stars--; notes.push('indice utilisé'); }
    if (state.wrong >= 2) { stars--; notes.push(`${state.wrong} essais ratés`); }
    stars = Math.max(1, stars);
    const id = qid(state.li, state.qi);
    save.stars[id] = Math.max(save.stars[id] || 0, stars);
    if (crown) save.crowns[id] = 1;
    const news = compoundsOf(q).filter(f => !save.collection[f]);
    news.forEach(f => save.collection[f] = 1);
    rememberOpen();
    updateTotals();

    await sleep(1300);
    if (state !== mine) return;
    const g = isBuild ? 1 : state.species.map(s => s.coef).reduce(gcd);
    showWin(stars, notes, g, crown, news);
  }

  function showWin(stars, notes, g, crown, news) {
    const modal = $('#win-modal');
    const q = state.q, isBuild = q.type === 'build';
    const titles = ['Bravo !', 'Super !', 'Génial !', 'Magnifique !', 'Bien joué !', 'Trop fort !'];
    $('.win-title', modal).textContent = crown ? 'Boss vaincu ! 👑' : titles[(Math.random() * titles.length) | 0];
    const side = s => state.species.filter(sp => sp.side === s)
      .map(sp => (sp.coef > 1 ? `<span class="c">${sp.coef}</span> ` : '') + formulaHTML(sp.str)).join(' + ');
    $('#win-eq').innerHTML = isBuild
      ? `${q.name} = <span class="c">${formulaHTML(q.formula)}</span>${Compounds.code(q.formula, true)}`
      : `${side('L')} → ${side('R')}`;
    let note = notes.length ? `(${notes.join(', ')})` : 'Parfait, du premier coup ! 🌟';
    if (g > 1) note += `<br>Astuce : tous tes nombres se divisent par ${g}, tu aurais pu faire plus simple !`;
    if (news.length) note += `<br>💎 Nouveau dans ton coffret : <b>${news.map(f => Compounds.info[f].name).join(', ')}</b>`;
    const lastOfLevel = state.qi === state.level.questions.length - 1;
    const nextLevel = LEVELS[state.li + 1];
    if (lastOfLevel && !state.level.bonus && nextLevel && !nextLevel.bonus && isUnlocked(state.li + 1, 0)) note += `<br><b>🔓 ${nextLevel.title} débloqué !</b>`;
    $('#win-note').innerHTML = note;
    $('#win-fact').textContent = ' ' + q.fact;

    const sceneHost = $('#win-scene');
    const draw = () => sceneHost.innerHTML = isBuild ? `<div class="scene art-scene">${Compounds.art(q.formula)}</div>` : Scenes.render(q.scene);
    draw();
    sceneHost.onclick = () => { Sound.click(); draw(); };

    const nextBtn = $('#next-btn');
    nextBtn.hidden = !!state.level.bonus || (lastOfLevel && !(nextLevel && !nextLevel.bonus && isUnlocked(state.li + 1, 0)));
    nextBtn.textContent = lastOfLevel ? 'Niveau suivant ➜' : 'Question suivante ➜';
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
    const grid = $('#coffret-grid');
    grid.innerHTML = '';
    $('#fiche').hidden = true;
    ALL_COMPOUNDS.forEach(f => {
      const got = !!save.collection[f];
      const b = document.createElement('button');
      b.className = 'gem' + (got ? '' : ' locked');
      b.innerHTML = got ? `${Compounds.art(f)}<span>${formulaHTML(f)}</span>` : '<b>?</b>';
      b.title = got ? Compounds.info[f].name : 'Encore à découvrir';
      b.addEventListener('click', () => {
        if (!got) { Sound.nope(); return; }
        Sound.pop(3);
        const sp = makeSpecies(f, 'L', 1), fiche = $('#fiche');
        fiche.innerHTML = `<div class="fiche-art">${Compounds.art(f)}</div>
          <div class="fiche-jewel">${sp.geom.svg}</div>
          <div class="fiche-text"><b>${Compounds.info[f].name}</b> · ${formulaHTML(f)}${Compounds.code(f, true)}<p>📍 ${Compounds.info[f].where}</p></div>`;
        fiche.hidden = false;
        fiche.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      });
      grid.appendChild(b);
    });
    const bi = LEVELS.findIndex(l => l.bonus), list = $('#bonus-list');
    list.innerHTML = '';
    LEVELS[bi].questions.forEach((q, qi) => {
      const stars = save.stars[qid(bi, qi)] || 0;
      const b = document.createElement('button');
      b.className = 'btn bonus';
      b.innerHTML = `🔧 ${q.name} <small>${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</small>`;
      b.addEventListener('click', () => { Sound.click(); $('#coffret-modal').hidden = true; closeWin(); startQuestion(bi, qi); });
      list.appendChild(b);
    });
    $('#coffret-title').textContent = `💎 Mon coffret · ${ALL_COMPOUNDS.filter(f => save.collection[f]).length} / ${ALL_COMPOUNDS.length}`;
    $('#coffret-modal').hidden = false;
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
    $('#hint-btn').addEventListener('click', hint);
    $('#reveal-btn').addEventListener('click', () => {
      if (state.busy) return;
      Sound.init();
      if (revealAll()) { Sound.pop(3); Sound.whoosh(); }
    });
    $('#reset-btn').addEventListener('click', () => { if (!state.busy) { Sound.init(); Sound.unpop(); startQuestion(state.li, state.qi); } });
    $('#count-btn').addEventListener('click', () => {
      Sound.init(); Sound.click();
      save.counterOpen = !save.counterOpen; persist();
      $('#counter').hidden = !save.counterOpen;
      $('#count-btn').setAttribute('aria-pressed', String(save.counterOpen));
      update(true);
      fitScreen();
    });
    $('#back-btn').addEventListener('click', () => { Sound.init(); Sound.click(); goHome(); });
    $('#logo-btn').addEventListener('click', goHome);
    $('#replay-btn').addEventListener('click', () => { closeWin(); startQuestion(state.li, state.qi); });
    $('#levels-btn').addEventListener('click', goHome);
    $('#next-btn').addEventListener('click', () => {
      closeWin();
      if (state.qi + 1 < state.level.questions.length) startQuestion(state.li, state.qi + 1);
      else startQuestion(state.li + 1, 0);
    });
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
      save.stars = {}; save.crowns = {}; save.collection = {}; save.open = {};
      persist();
      resetModal.hidden = true;
      Sound.unpop();
      goHome();
      FX.burst(innerWidth / 2, innerHeight / 3, { n: 40, speed: 9, colors: Object.values(ELEMENTS).map(e => e.color), shapes: ['bead'] });
    });

    let resizeT;
    addEventListener('resize', () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { fitCodes(); fitScreen(); if (state) state.species.forEach(sp => sp.card && sp.card.isConnected && fitJewels(sp)); }, 150);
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
      if (!resetModal.hidden) resetModal.hidden = true;
      else if (!coffret.hidden) coffret.hidden = true;
      else if (!$('#win-modal').hidden) goHome();
    });
  }

  // auto-vérification des questions (console)
  function selfTest() {
    const ids = LEVELS.flatMap(l => l.questions.map(q => q.id));
    ids.forEach((id, i) => { if (!id || ids.indexOf(id) !== i) console.error(`Identifiant de question manquant ou en double : ${id}`); });
    LEVELS.forEach((level, li) => level.questions.forEach((q, qi) => {
      const bad = msg => console.error(`Niveau ${li + 1}, question ${qi + 1} : ${msg}`);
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
      if ((li || qi) && balanced(q.start || q.sol.map(() => 1))) bad('déjà équilibrée au départ');
    }));
  }

  injectDefs();
  FX.init();
  bubbles();
  wire();
  selfTest();
  rememberOpen();
  buildHome();
})();
