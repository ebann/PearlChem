/* Archipel — le moteur commun des jeux d'îles (ArchiPerles, Calculîles…).
   Il ne sait rien de la matière : le jeu lui donne ses îles, ses questions, son thème,
   et chaque type d'exercice est un fichier qui s'ajoute à window.TYPES.
   Le contrat complet est dans MOTEUR.md. */
window.TYPES = window.TYPES || {};
(() => {
'use strict';

/* petits dessins SVG animés, utiles aux décors des jeux */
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

function create(G) {
  /* =========================================================
     OUTILS
     ========================================================= */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const rand = (a, b) => a + Math.random() * (b - a);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shake = el => { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); };
  // sans élément (écran sans scène), on vise le centre de l'écran : la victoire ne doit jamais bloquer
  const centerOf = el => { if (!el) return [innerWidth / 2, innerHeight / 2]; const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const centerXY = el => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
  const phone = matchMedia('(max-width: 600px)');
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

  const { islands: ISLANDS, levels: LEVELS, theme: T } = G;
  const H = G.hooks || {};
  const X = T.texts;
  const QUESTIONS = G.questions || LEVELS.flatMap(l => l.questions);

  /* =========================================================
     SAUVEGARDE
     ========================================================= */
  const SAVE_KEY = G.saveKey, BACKUP_KEY = SAVE_KEY + '.secours';
  const blank = () => ({ stars: {}, crowns: {}, collection: {}, open: {}, muted: false, name: '', v: 0, tuto: {}, ...(G.saveExtra ? G.saveExtra() : {}) });
  const save = (() => {
    let text = null;
    try { text = localStorage.getItem(SAVE_KEY); return Object.assign(blank(), JSON.parse(text)); }
    catch (e) {
      // le premier enregistrement va écraser ce texte illisible : on en garde une copie
      try { if (text) localStorage.setItem(BACKUP_KEY, text); } catch (e2) { /* ignore */ }
      return blank();
    }
  })();
  const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  // le jeu ouvert dans deux onglets : sans ça, le plus ancien écraserait la progression de l'autre
  addEventListener('storage', e => { if (e.key === SAVE_KEY && e.newValue) Object.assign(save, JSON.parse(e.newValue)); });
  const UNLOCK_ALL = /[?&]all\b/.test(location.search);

  /* =========================================================
     PROGRESSION : les questions s'ouvrent une par une ; une étape s'ouvre quand la précédente est finie
     ========================================================= */
  const qid = (li, qi) => LEVELS[li].questions[qi].id;
  const islandOf = li => ISLANDS.indexOf(LEVELS[li].island);
  const stageDone = li => LEVELS[li].questions.every(q => save.stars[q.id]);
  const islandPath = ii => ISLANDS[ii].levels.flatMap(li => LEVELS[li].questions.map((q, qi) => [li, qi]));
  const isBoss = (level, qi) => !!level.bossTime && qi === level.questions.length - 1;

  // une île s'ouvre quand l'étape d'une île voisine est finie ; sans question, elle reste sous les nuages
  function islandOpen(ii) {
    const isl = ISLANDS[ii];
    if (!isl.levels.length) return false;
    if (UNLOCK_ALL || ii === 0) return true;
    const from = LEVELS.findIndex(l => l.id === isl.after);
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
    if (!UNLOCK_ALL) LEVELS.forEach((level, li) => level.questions.forEach((q, qi) => { if (isUnlocked(li, qi)) save.open[q.id] = 1; }));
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

  function islandStats(ii) {
    const qs = ISLANDS[ii].levels.flatMap(li => LEVELS[li].questions);
    return { stars: qs.reduce((n, q) => n + (save.stars[q.id] || 0), 0), max: qs.length * 3, crown: qs.some(q => save.crowns[q.id]) };
  }

  /* =========================================================
     SONS (WebAudio, synthétisés)
     ========================================================= */
  const Sound = {
    ctx: null, master: null,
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
     EFFETS : confettis (canvas)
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
    burst(x, y, { n = 20, colors = T.colors.fx, speed = 6, size = [3, 7],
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
        c.globalAlpha = Math.min(1, (p.life - p.age) / 25);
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

  /* =========================================================
     ÉTAT ET ÉCRANS
     ========================================================= */
  let state = null;          // la question en cours (null hors exercice)
  let currentIsland = null;  // l'île affichée, son id de salle (une chaîne), ou null sur la carte
  let mapKind = null;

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
    if (stopTuto) stopTuto();
    resetZoom();
    document.body.classList.toggle('in-game', name === 'game');
    $('#screen-home').hidden = name !== 'home';
    $('#screen-game').hidden = name !== 'game';
    window.scrollTo(0, 0);
  }
  // transitions entre écrans (zoom avant / arrière), avec l'API View Transitions quand elle existe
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
  // sans question en cours, tout ce qui attendait encore (victoire, tuto) s'arrête
  function leaveGame() { stopBoss(); closeWin(); state = null; $('#exercice').innerHTML = ''; $('#discover').hidden = true; showScreen('home'); }
  function hideViews() { $('#map-view').hidden = true; $('#island-view').hidden = true; $('#map-tip').hidden = true; (G.rooms || []).forEach(r => { const v = $('#' + r.view); if (v) v.hidden = true; }); }
  function goHome() { const from = currentIsland; leaveGame(); showMap(from); }
  function goIsland(ii) { leaveGame(); showIsland(ii); }
  function goRoom(id) { leaveGame(); showRoom(id); }

  function updateTotals() {
    // seules les questions du jeu comptent : une vieille sauvegarde peut contenir d'autres étoiles
    const t = QUESTIONS.reduce((n, q) => n + (save.stars[q.id] || 0), 0) + (H.extraStars ? H.extraStars() : 0);
    const c = QUESTIONS.filter(q => save.crowns[q.id]).length;
    $('#total-stars').innerHTML = T.coin + ' ' + t + (c ? ` · 👑 ${c}` : '');
    if (H.totals) H.totals();
  }

  /* =========================================================
     LA CARTE DE L'ARCHIPEL
     ========================================================= */

  const compass = (x, y) => `<g transform="translate(${x} ${y})"><g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="5s" repeatCount="indefinite"/>
    <circle r="30" fill="#fff" opacity=".55"/><path d="M0 -27 L6 0 L0 27 L-6 0Z" fill="#ff6fb5"/><path d="M-27 0 L0 6 L27 0 L0 -6Z" fill="${T.colors.compass[0]}"/><circle r="4" fill="#fff"/></g>
    <text y="-34" font-size="13" font-weight="700" fill="${T.colors.compass[1]}">N</text></g>`;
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
  // la progression d'une île, sous son nom (le thème peut la dessiner autrement)
  const islandProg = T.islandProg || ((txt, crown) => `<text class="il-prog" y="17">${T.coin} ${txt}${crown ? ' 👑' : ''}</text>`);

  function renderMap() {
    mapKind = phone.matches ? 'tall' : 'wide';
    const M = T.map, { w, h, R, pos } = M[mapKind], E = M.extra[mapKind], nxt = nextQuestion(), rooms = G.rooms || [];
    const f0 = n => n.toFixed(0);
    let s = `<defs><linearGradient id="seaG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ae6ff"/><stop offset="1" stop-color="#4aa3f0"/></linearGradient></defs>
      <rect width="${w}" height="${h}" rx="28" fill="url(#seaG)"/>`;
    for (let k = 0; k < 34; k++) {
      const x = rand(20, w - 40) | 0, y = rand(20, h - 20) | 0;
      s += `<path d="M0 0 q7 -6 14 0 t14 0" stroke="#fff" stroke-width="2.5" fill="none" opacity=".5" stroke-linecap="round"><animateTransform attributeName="transform" type="translate" values="${x} ${y};${x + 9} ${y};${x} ${y}" dur="${rand(3, 6).toFixed(1)}s" repeatCount="indefinite"/></path>`;
    }
    // la terre : de grandes taches qui se touchent, avec la plage et les hauts-fonds autour
    const land = [...ISLANDS.map((isl, ii) => [pos[isl.id], R * 1.42, ii * 1.7 + .4]),
      ...rooms.map(r => [pos[r.id], R * r.size * 1.4, r.seed]),
      ...M.links.map(([a, b], k) => [[(pos[a][0] + pos[b][0]) / 2, (pos[a][1] + pos[b][1]) / 2], R * (M.linkSize || 1.2), k * 2.3 + 1])]
      .map(([[x, y], r, seed]) => `<path d="${blobPath(r, seed)}" transform="translate(${f0(x)} ${f0(y)})"/>`).join('');
    s += `<g fill="#c4f0ff" stroke="#c4f0ff" stroke-width="46" stroke-linejoin="round" opacity=".8">${land}</g>
      <g fill="#ffe2a8" stroke="#ffe2a8" stroke-width="16" stroke-linejoin="round">${land}</g>
      <g fill="#a6e38c">${land}</g>`;
    s += E.islets.map(([x, y, r], k) => `<g transform="translate(${x} ${y})"><path d="${blobPath(r + 6, k + 3)}" fill="#ffe2a8"/><path d="${blobPath(r, k + 3)}" fill="#a6e38c"/>${k === 0 ? `<g transform="translate(2 4) scale(.45)">${tree(0, 0, 1, 0)}</g>` : ''}</g>`).join('');
    s += compass(...E.compass) + whale(...E.whale);
    const free = (tx, ty) => ISLANDS.every(i => Math.hypot(tx - pos[i.id][0], ty - pos[i.id][1]) > R * 1.2)
      && rooms.every(r => Math.hypot(tx - pos[r.id][0], ty - pos[r.id][1]) > R * r.size * 1.5);
    M.links.forEach(([a, b], k) => {
      const x = (pos[a][0] + pos[b][0]) / 2, y = (pos[a][1] + pos[b][1]) / 2;
      [[x + (k % 2 ? 22 : -22), y + 14, .5, k * .4], [x + (k % 2 ? -4 : 6), y - 10, .42, k * .4 + .5]]
        .forEach(([tx, ty, sc, b]) => { if (free(tx, ty)) s += tree(f0(tx), f0(ty), sc, b); });
    });
    // les régions
    ISLANDS.forEach((isl, ii) => {
      const [x, y] = pos[isl.id];
      s += `<path d="${blobPath(R * 1.02, ii * 1.7 + .4)}" transform="translate(${x} ${y})" fill="${islandOpen(ii) ? isl.land : '#d5e2ee'}" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>`;
    });
    rooms.forEach(r => { s += `<path d="${blobPath(R * r.size * 1.02, r.seed)}" transform="translate(${pos[r.id][0]} ${pos[r.id][1]})" fill="${r.land}" stroke="#fff" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>`; });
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
        <g class="isl-body">${open ? `<g transform="scale(${R / 100})">${T.decor[isl.id]()}</g>` : `<g transform="scale(${R / 100})">${fogCloud()}</g>`}</g>
        ${open && revealIslands.includes(isl.id) ? `<g class="lifting" transform="scale(${R / 100})">${fogCloud()}</g>` : ''}
        <g class="isl-label" transform="translate(0 ${(R * .86 + 24).toFixed(0)})">
          <rect x="${-W / 2}" y="-20" width="${W}" height="44" rx="22" fill="#fff"/>
          <text class="il-name" y="-1">${isl.emoji} ${isl.short}</text>
          ${open ? islandProg(`${st.stars} / ${st.max}`, st.crown) : `<text class="il-prog" y="17">${X.fogged}</text>`}
        </g>
        ${nxt && nxt[0] === ii ? `<g transform="translate(0 ${-R * .82 - 22})"><g><animateTransform attributeName="transform" type="translate" values="0 0;0 -8;0 0" dur="1.2s" repeatCount="indefinite"/>${T.marker}</g></g>` : ''}
      </g>`;
    });
    // les salles hors chemin (le labo…) : ouvertes dès le début, avec leur propre compte
    rooms.forEach(r => {
      const [x, y] = pos[r.id], RR = R * r.size, lab = r.label();
      s += `<g class="isl isl-room isl-${r.id}" data-room="${r.id}" transform="translate(${x} ${y})" tabindex="0" role="button" aria-label="${r.name}">
        <ellipse class="hit" rx="${RR * 1.1}" ry="${RR * .95}" fill="transparent"/>
        <g class="isl-body"><g transform="scale(${RR / 100})">${r.decor()}</g></g>
        <g class="isl-label" transform="translate(0 ${(RR * .78 + 24).toFixed(0)})">
          <rect x="-62" y="-20" width="124" height="44" rx="22" fill="#fff"/>
          <text class="il-name" y="-1">${lab.name}</text>
          <text class="il-prog" y="17">${lab.prog}</text>
        </g>
        ${r.badge && r.badge() ? `<g transform="translate(${(RR * .8).toFixed(0)} ${(-RR * .7).toFixed(0)})"><circle r="11" fill="#ff4f9a" stroke="#fff" stroke-width="2.5">${loop('r', '11;13;11', 1.2)}</circle><text y="5" text-anchor="middle" font-size="14" font-weight="700" fill="#fff">!</text></g>` : ''}
      </g>`;
    });
    s += `<g><animateMotion dur="60s" repeatCount="indefinite" path="M-60 ${h - 18} C ${w * .3} ${h - 8}, ${w * .6} ${h - 26}, ${w + 60} ${h - 14}"/>
      <g><animateTransform attributeName="transform" type="rotate" values="-6;6;-6" dur="3s" repeatCount="indefinite"/>
      <path d="M-15 0 L15 0 L9 8 L-9 8Z" fill="#8a5a3c"/><path d="M1 -28 L1 0 L18 -4Z" fill="#fff"/><path d="M-2 -24 L-2 -2 L-15 -4Z" fill="#ffd1e8"/></g></g>`;
    const lifted = revealIslands;
    revealIslands = [];
    if (lifted.length) setTimeout(() => { Sound.whoosh(); lifted.forEach(id => { const hh = $(`#map .isl[data-i="${ISLANDS.findIndex(i => i.id === id)}"] .hit`); if (hh) FX.burst(...centerXY(hh), { n: 40, speed: 8, colors: ['#fff', '#ffd23f', '#bfe9ff'], shapes: ['star', 'spark'] }); }); }, 900);
    $('#map').innerHTML = `<svg class="map-svg" id="map-svg" viewBox="0 0 ${w} ${h}" style="--ar:${w}/${h};width:min(100%, calc((100dvh - ${phone.matches ? 130 : 170}px) * ${(w / h).toFixed(3)}))">${s}</svg>`;
    $$('#map .isl').forEach(g => {
      const go = () => {
        Sound.init();
        if (g.dataset.room) { Sound.whoosh(); vt('in', () => showRoom(g.dataset.room), ...centerXY($('.hit', g))); return; }
        const ii = +g.dataset.i;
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
    tip.innerHTML = !isl.levels.length || !from ? `☁️ <b>${isl.short}</b> dort encore sous les nuages. Reviens bientôt !` : `☁️ Les nuages cachent <b>${isl.short}</b>. Termine l'étape « ${from.title} » de <b>${from.island.short}</b> pour les chasser !`;
    tip.hidden = false; tip.classList.remove('pop'); void tip.offsetWidth; tip.classList.add('pop');
    clearTimeout(tipT); tipT = setTimeout(() => tip.hidden = true, 4000);
  }

  function showMap(from = null) {
    currentIsland = null;
    hideViews();
    $('#map-view').hidden = false;
    renderMap();
    if (from !== null) {
      const hit = $(typeof from === 'string' ? `#map .isl[data-room="${from}"] .hit` : `#map .isl[data-i="${from}"] .hit`);
      if (hit) setOrigin(...centerXY(hit));
    }
  }

  // une salle hors chemin : le jeu la dessine lui-même dans sa vue
  function showRoom(id) {
    const r = G.rooms.find(x => x.id === id);
    currentIsland = id;
    hideViews();
    $('#' + r.view).hidden = false;
    r.show();
    window.scrollTo(0, 0);
    updateTotals();
  }

  /* =========================================================
     UNE ÎLE : le chemin des étapes
     ========================================================= */
  let hopFrom = null;      // la question qu'on vient de réussir : la mascotte sautera de là jusqu'à la suivante
  const typeIcon = (type, q) => typeof type.icone === 'function' ? type.icone(q) : type.icone;
  function stoneHTML(li, qi, k, nxt) {
    const level = LEVELS[li], q = level.questions[qi];
    const open = isUnlocked(li, qi), stars = save.stars[q.id] || 0;
    const boss = isBoss(level, qi);
    const isNext = nxt && nxt[1] === li && nxt[2] === qi;
    const ic = !open ? '🔒' : boss ? '👑' : typeIcon(types[q.type], q);
    const deco = T.pathDeco[level.island.id], side = Math.sin(k * 1.05) > 0 ? 'l' : 'r';
    return `<button class="stone t-${q.type}${boss ? ' boss' : ''}${stars ? ' done' : ''}${isNext ? ' next' : ''}" data-li="${li}" data-qi="${qi}" data-id="${q.id}" style="--k:${k}" ${open ? '' : 'disabled'}>
      <span class="st-deco ${side}" aria-hidden="true">${deco[k % deco.length]}</span>
      <span class="st-disc">${ic}${isNext ? T.pion : ''}</span>
      <span class="st-text"><b>${q.name}</b><small>${boss && X.bossStone ? X.bossStone : types[q.type].label(q)}</small>
        <span class="st-stars">${[0, 1, 2].map(n => T.star(n < stars)).join('')}${save.crowns[q.id] ? ' 👑' : ''}</span></span>
    </button>`;
  }

  function showIsland(ii) {
    currentIsland = ii;
    hideViews();
    const isl = ISLANDS[ii], v = $('#island-view'), st = islandStats(ii), nxt = nextQuestion(ii);
    v.hidden = false;
    v.style.setProperty('--ic', isl.color);
    v.style.setProperty('--land', isl.land);
    let k = 0;
    v.innerHTML = `<div class="isl-head">
        <button class="btn ghost" id="map-btn" title="La carte" aria-label="La carte">🗺️</button>
        <div class="isl-title"><span class="isl-emoji">${isl.emoji}</span><div><h2>${isl.name}</h2><p>${isl.about}</p></div></div>
        <div class="isl-score">${T.coin} ${st.stars}<small>/${st.max}</small></div>
      </div>
      <div class="isl-path" id="isl-path"><svg class="path-line" aria-hidden="true"></svg>` +
      isl.levels.map((li, s) => {
        const level = LEVELS[li];
        const done = level.questions.filter(q => save.stars[q.id]).length;
        const open = level.questions.some((_, qi) => isUnlocked(li, qi));
        return `<section class="stage${open ? '' : ' closed'}${done === level.questions.length ? ' cleared' : ''}">
          <div class="stage-banner"><span class="sign-post"></span><span class="sign-board">${level.icon} Étape ${s + 1} · ${level.title} <small>${done}/${level.questions.length}${done === level.questions.length ? ' ✅' : ''}</small></span></div>
          ${open ? '' : '<p class="stage-note">🔒 Termine l\'étape d\'avant pour l\'ouvrir.</p>'}
          ${open && H.stageNote ? H.stageNote(level) : ''}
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

  // la mascotte saute de la pierre réussie jusqu'à la suivante
  function hop(fromEl, toEl) {
    const pin = $('.st-pion', toEl);
    if (!pin || !fromEl.isConnected) return;
    const [x1, y1] = centerXY(fromEl), [x2, y2] = centerXY(toEl), r = pin.getBoundingClientRect();
    const f = pin.cloneNode(true);
    f.classList.add('flying');
    const face = $('.m-face', f);
    if (face) face.innerHTML = T.face('happy');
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
  function say(html, mood = 'normal') {
    const b = $('#bubble'), m = $('#mascot');
    b.innerHTML = html;
    b.classList.remove('pop', 'open'); void b.offsetWidth; b.classList.add('pop');
    m.classList.remove('happy', 'sad'); void m.offsetWidth;
    if (mood === 'happy' || mood === 'sad') m.classList.add(mood);
    if (mood === 'sad' && state && ++state.wrongSay >= 2) $('#hint-btn').classList.add('call');
    $('.m-face', m).innerHTML = T.face(mood);
  }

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
      $('#boss-text').textContent = left > 0 ? X.bossLeft(Math.ceil(left)) : X.bossLate;
      if (left <= 0) { bar.classList.add('late'); stopBoss(); }
    };
    tick();
    bossTimer = setInterval(tick, 250);
  }

  /* =========================================================
     TYPES D'EXERCICES BRANCHABLES (le contrat est dans MOTEUR.md)
     ========================================================= */
  const jeu = {
    $, $$, sleep, rand, esc, shake, centerOf, centerXY, phone, say, Sound, FX, save, persist,
    etat: () => state, check: () => check(), showRappel: r => showRappel(r), fitScreen: () => fitScreen(),
  };
  if (G.sound) G.sound(Sound);
  const types = Object.fromEntries(Object.entries(window.TYPES).map(([nom, creer]) => [nom, creer(jeu)]));
  const typeOf = q => types[q.type];

  /* =========================================================
     QUESTION
     ========================================================= */
  // une question du chemin d'une île
  function startQuestion(li, qi) {
    const level = LEVELS[li], q = level.questions[qi];
    const boss = isBoss(level, qi);
    play(q, { li, qi, level, boss, ii: islandOf(li), label: `<span class="lbl">${level.island.emoji} ${level.title} · </span>${qi + 1} / ${level.questions.length}` });
    if (boss) startBoss(level.bossTime);
  }

  /* une question, du chemin ou d'ailleurs (labo, défi…). La suite peut donner :
     label, bubble, mood, record(stars, crown) → notes, back(), replay(), onWin(msg), backIcon, noReset */
  function play(q, suite) {
    stopBoss();
    // ce que le type veut garder d'un essai à l'autre de la même question
    const keep = state && state.q === q && state.keep ? state.keep : {};
    state = { wrong: 0, wrongSay: 0, hintStep: 0, hintUsed: false, busy: false, keep, ...suite, q };
    const type = typeOf(q), { boss } = state;
    $('#level-label').innerHTML = suite.label;
    $('#level-name').textContent = type.title ? type.title(q, state) : q.name;
    $('#boss-bar').hidden = true;
    $('#reset-btn').hidden = !!suite.noReset;
    $('#mascot').classList.toggle('boss', !!boss);
    $('#check-btn').disabled = false;
    $('#exercice').innerHTML = '';
    if (H.beforeBuild) H.beforeBuild(state);

    showScreen('game');
    type.build($('#exercice'), q, state);
    setHintLabel();
    const intro = suite.bubble ? [suite.bubble, suite.mood] : type.intro ? type.intro(q, state) : null;
    const [html, mood] = Array.isArray(intro) ? intro : intro ? [intro] : [boss ? X.bossIntro : X.start, boss ? 'oh' : 'normal'];
    say(html, mood || 'normal');
    fitScreen();
    $('#hint-btn').classList.remove('call');
    $('#check-btn').classList.remove('ready');
    clearTimeout(idleT);
    idleT = setTimeout(() => { if (state && state.q === q && !$('#screen-game').hidden) $('#hint-btn').classList.add('call'); }, 60000);
    const kind = TUTOS['coach-' + q.id] ? 'coach-' + q.id : tutoKind();
    if (!boss && !(save.tuto || {})[kind]) setTimeout(() => { if (state && state.q === q) tutorial(kind); }, 750);
  }
  let idleT = null;
  const replay = () => { if (state.replay) state.replay(); else startQuestion(state.li, state.qi); };
  const back = () => { if (state.back) state.back(); else goIsland(state.ii); };

  /* =========================================================
     TUTO : la 1re fois qu'on rencontre un type d'exercice,
     la mascotte montre chaque zone de l'écran, une par une
     ========================================================= */
  const TUTOS = {
    ...Object.fromEntries(Object.entries(types).filter(([, t]) => t.tuto).map(([nom, t]) => [nom, t.tuto])),
    ...Object.assign({}, ...Object.values(types).map(t => t.tutos || {})),
    ...(G.tutos || {}),
  };
  const tutoKind = () => { const t = typeOf(state.q); return t.tutoKind ? t.tutoKind(state.q, state) : state.q.type; };
  let stopTuto = null;   // ferme le tuto en cours, s'il y en a un
  /* une étape : [sélecteur, texte] ou { sel, txt, ask: [réponses], ok, miss, wait: () => bool, enter(), leave() }
     une cible peut réunir plusieurs morceaux : 'a|b' = le rectangle qui englobe a et b */
  function tutorial(kind) {
    if (stopTuto) stopTuto();
    const parts = sel => sel.split('|').map(x => $(x)).filter(e => e && !e.hidden && e.getClientRects().length);
    const rectOf = sel => parts(sel).map(e => e.getBoundingClientRect()).reduce((a, r) => ({
      left: Math.min(a.left, r.left), top: Math.min(a.top, r.top), right: Math.max(a.right, r.right), bottom: Math.max(a.bottom, r.bottom) }));
    save.tuto = save.tuto || {};
    const list = (TUTOS[kind] || []).map(s => Array.isArray(s) ? { sel: s[0], txt: s[1] } : s);
    if (!save.tuto.basics && !kind.startsWith('coach')) list.push({ sel: X.tutoBasics[0], txt: X.tutoBasics[1], basics: true });
    const steps = list.filter(s => parts(s.sel).length);
    if (!steps.length) return;
    const ov = $('#tuto'), q = state.q;
    let i = 0, poll = null;
    const leave = () => { const s = steps[i]; if (s && s.leave) s.leave(); };
    const done = (keep = true) => {
      clearInterval(poll);
      leave();
      ov.hidden = true; ov.innerHTML = ''; ov.onclick = null; removeEventListener('resize', place);
      stopTuto = null;
      if (keep) { save.tuto[kind] = save.tuto[q.type] = 1; if (steps.some(s => s.basics)) save.tuto.basics = 1; persist(); }
    };
    // la bulle reste toujours au même endroit : en bas, ou en haut si elle cacherait la cible
    function place() {
      const s = steps[i], r = rectOf(s.sel), pad = 8;
      const box = { x: Math.max(4, r.left - pad), y: Math.max(4, r.top - pad), w: Math.min(innerWidth - 8, r.right - r.left + pad * 2), h: Math.min(innerHeight - 8, r.bottom - r.top + pad * 2) };
      const last = i === steps.length - 1;
      ov.classList.toggle('free', !!s.wait || !!s.ask);
      ov.innerHTML = `<div class="tuto-hole" style="left:${box.x}px;top:${box.y}px;width:${box.w}px;height:${box.h}px"></div>
        <div class="tuto-bubble">
          <div class="tuto-mascot">${T.tutoMascot}</div>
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
      if (s.enter) s.enter();
      parts(s.sel)[0].scrollIntoView({ block: 'center', behavior: 'instant' });
      place();
      Sound.pop(2 + i % 3);
      clearInterval(poll);
      if (s.wait) poll = setInterval(() => {
        if (!state || state.q !== q || $('#screen-game').hidden) { done(false); return; }
        if (s.wait()) next();
      }, 150);
    }
    const next = () => { leave(); if (++i >= steps.length) done(); else show(); };
    ov.onclick = e => {
      if (e.target.closest('.tuto-skip')) { Sound.click(); done(); return; }
      const a = e.target.closest('.tuto-ans');
      if (a) {
        if (+a.dataset.n === steps[i].ok) { Sound.pop(4); next(); }
        else { Sound.nope(); a.disabled = true; shake(a); $('.tuto-bubble p', ov).innerHTML = steps[i].txt + `<br><small>${steps[i].miss || 'Pas tout à fait, essaie encore 😉'}</small>`; }
        return;
      }
      if (!e.target.closest('.tuto-next')) return;
      Sound.click();
      next();
    };
    addEventListener('resize', place);
    stopTuto = () => done(false);
    ov.hidden = false;
    show();
  }

  // la zone de jeu rétrécit au besoin pour tenir dans l'écran sans défiler
  function fitScreen() {
    const area = $('.play-area'), box = $('#play-fit');
    box.style.zoom = '';
    $('#bubble').classList.remove('open');
    const type = state && typeOf(state.q);
    if (!$('#screen-game').hidden && (phone.matches || (type && type.fitDesktop && type.fitDesktop(state.q)))) {
      let z = 1;
      const cs = getComputedStyle(area);
      for (let k = 0; k < 6; k++) {
        const need = box.getBoundingClientRect().height, have = area.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
        if (need <= have) break;
        z = Math.max(.55, z * have / need - .005);
        box.style.zoom = z.toFixed(3);
      }
    }
    if (type && type.refit && !$('#screen-game').hidden) type.refit();
  }

  /* =========================================================
     VÉRIFICATION
     ========================================================= */
  // check() du type → { ok, msg, neutre } : neutre = pas accepté, mais pas une erreur (rien de choisi…)
  function check() {
    if (!state || state.busy) return;
    Sound.init();
    const { ok, neutre, msg } = typeOf(state.q).check(state.q, state);
    if (ok) { if (state.onWin) state.onWin(msg); else win(msg); return; }
    if (neutre) { Sound.nope(); say(msg, 'oh'); return; }
    state.wrong++;
    Sound.error();
    say(msg + X.nudge(state), 'sad');
  }

  /* =========================================================
     AIDE : d'abord gratuite (le rappel…), puis payante (−1 étoile en tout)
     ========================================================= */
  function showRappel(r) {
    $('#rappel-title').innerHTML = r.t;
    $('#rappel-extra').innerHTML = r.x || '';
    $('#rappel-list').innerHTML = r.h.map((x, i) => `<li style="--k:${i}">${x}</li>`).join('');
    $('#rappel-modal').hidden = false;
    $('#rappel-modal .primary').focus({ preventScroll: true });
    Sound.pop(2);
    say(X.rappel, 'oh');
  }

  const freeSteps = () => { const t = typeOf(state.q); return t.free === undefined ? 1 : t.free; };
  function setHintLabel() {
    const b = $('#hint-badge'), paidNext = state.hintStep >= freeSteps() && !state.hintUsed;
    b.innerHTML = paidNext ? X.hintCost(state) : '';
    $('#hint-btn').title = paidNext ? X.hintTitle(state) : 'Rappel';
  }

  /* aide(step) du type → { rappel } | { say, mood } | { done } ; free: true = ce coup-là ne coûte rien.
     Sans aide(), le moteur fait : rappel(q) au 1er appui, puis hint(0), hint(1)… */
  function hint() {
    if (!state || state.busy) return;
    Sound.init();
    const type = typeOf(state.q), step = state.hintStep;
    const res = type.aide ? type.aide(step, state.q, state) : step === 0 ? { rappel: type.rappel(state.q) } : { say: type.hint(step - 1) };
    if (res.done) { say(res.done, 'happy'); return; }
    state.hintStep++;
    if (step >= freeSteps() && !res.free) state.hintUsed = true;
    if (res.rappel) showRappel(res.rappel);
    else { Sound.pop(2); say(res.say, res.mood || 'oh'); }
    setHintLabel();
  }

  /* =========================================================
     VICTOIRE
     ========================================================= */
  async function win(msg) {
    const mine = state, q = state.q, type = typeOf(q);
    state.busy = true;
    $('#check-btn').disabled = true;
    const crown = !!bossTimer;      // chrono encore en cours
    stopBoss();

    // tout est enregistré avant l'animation : on peut la quitter sans rien perdre
    let stars = 3;
    const notes = [];
    if (state.hintUsed) { stars--; notes.push('indice utilisé'); }
    if (state.wrong >= 2) { stars--; notes.push(`${state.wrong} essais ratés`); }
    stars = Math.max(1, stars);
    const onPath = state.li !== undefined && !state.record;
    const path = onPath ? islandPath(state.ii) : [];
    const nx = onPath ? path[path.findIndex(([l, k]) => l === state.li && k === state.qi) + 1] : null;
    const openBefore = ISLANDS.map((_, i) => islandOpen(i)), nxBefore = !!nx && isUnlocked(...nx);
    const first = onPath ? !save.stars[q.id] : null;
    let extra = [];
    if (onPath) {
      hopFrom = q.id;
      save.stars[q.id] = Math.max(save.stars[q.id] || 0, stars);
      if (crown) save.crowns[q.id] = 1;
    } else extra = state.record(stars, crown) || [];
    const found = H.solved ? H.solved(state, { stars, crown, first }) : null;
    rememberOpen();
    const unlocks = { nx, stage: !!nx && nx[0] !== state.li && !nxBefore && isUnlocked(...nx), islands: ISLANDS.filter((_, i) => !openBefore[i] && islandOpen(i)) };
    revealIslands = unlocks.islands.map(i => i.id);

    if (type.celebrate) await type.celebrate(q, state, msg);
    else { say(msg || X.solved, 'happy'); await sleep(700); }
    if (state !== mine) return;     // le joueur est parti entre-temps

    Sound.win();
    const cols = type.winColors ? type.winColors(q, state) : ['#ff6fb5', '#ffd23f', state.level ? state.level.color : '#ff6fb5'];
    const [cx, cy] = centerOf(type.winCenter ? type.winCenter(q, state) : $('#exercice'));
    FX.burst(cx, cy, { n: 60, speed: 12, size: [4, 9], colors: cols });
    FX.burst(innerWidth * .2, innerHeight * .6, { n: 30, speed: 13, size: [4, 8], colors: cols, spread: 1, angle: -Math.PI / 2.6 });
    FX.burst(innerWidth * .8, innerHeight * .6, { n: 30, speed: 13, size: [4, 8], colors: cols, spread: 1, angle: -Math.PI / 1.6 });
    setTimeout(() => { if (state === mine) FX.rain(cols, crown ? 200 : 110); }, 300);
    updateTotals();

    await sleep(1300);
    if (state !== mine) return;
    if (found && found.items && found.items.length) { await discover(found.items, found); if (state !== mine) return; }
    if (unlocks.islands.length) { await regionReveal(unlocks.islands); if (state !== mine) return; }
    showWin(stars, notes, crown, unlocks, [...extra, ...((found && found.notes) || [])]);
  }

  function showWin(stars, notes, crown, unlocks, extra) {
    const modal = $('#win-modal');
    const mine = state, q = state.q, type = typeOf(q);
    const titles = ['Bravo !', 'Super !', 'Génial !', 'Magnifique !', 'Bien joué !', 'Trop fort !'];
    if (save.name) titles.push(`Bravo ${save.name} !`, `Bien joué ${save.name} !`);
    $('.win-title', modal).innerHTML = crown ? X.crownTitle : titles[(Math.random() * titles.length) | 0];
    $('#win-eq').innerHTML = type.winText(q, state);
    let note = notes.length ? `(${notes.join(', ')})` : state.wrong ? 'Bien rattrapé ! 💪' : 'Parfait, du premier coup ! 🌟';
    (type.winNotes ? type.winNotes(q, state) : []).concat(extra).forEach(n => { note += `<br>${n}`; });
    if (unlocks.stage) note += `<br><b>🔓 Étape suivante : ${LEVELS[unlocks.nx[0]].title} !</b>`;
    if (unlocks.islands.length) note += `<br><b>☀️ Les nuages s'en vont : ${unlocks.islands.map(i => i.emoji + ' ' + i.short).join(', ')} !</b>`;
    $('#win-note').innerHTML = note;
    $('#win-fact').textContent = ' ' + q.fact;
    const lb = $('#levels-btn');
    lb.textContent = state.backIcon || '🏝️';
    lb.title = state.backTitle || X.backTitle;
    lb.setAttribute('aria-label', lb.title);

    const sceneHost = $('#win-scene');
    const draw = () => { sceneHost.innerHTML = type.winScene(q, state); };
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
        if (state !== mine) return;
        s.classList.add('on');
        Sound.star(i);
        const [x, y] = centerOf(s);
        FX.burst(x, y, { n: 18, speed: 6, size: [2, 5], colors: ['#ffd23f', '#fff'], shapes: ['star', 'spark'] });
      }, 450 + i * 380);
    });
  }

  function closeWin() { $('#win-modal').hidden = true; }

  /* =========================================================
     DÉCOUVERTES : elles s'envolent dans le coffre ; une nouvelle île sort des nuages
     ========================================================= */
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
  let revealIslands = [];
  async function regionReveal(isls) {
    const ov = $('#discover'), mine = state;
    ov.innerHTML = `<div class="dc-title">${X.newRegion}</div>
      <div class="rg-items">${isls.map((i, k) => `<div class="rg-card" style="--ic:${i.color};--land:${i.land};--k:${k}">
        <div class="rg-emoji">${i.emoji}</div><b>${i.name}</b><p>${i.about}</p>
        <i class="rg-cloud l"></i><i class="rg-cloud r"></i></div>`).join('')}</div>
      <div class="dc-skip">${X.regionWaits}<br>Touche pour continuer</div>`;
    ov.className = 'discover region';
    ov.hidden = false;
    let skip = false;
    ov.onclick = () => { skip = true; };
    Sound.whoosh();
    setTimeout(() => { if (state !== mine) return; Sound.win(); FX.rain(isls.map(i => i.color).concat(['#ffd23f', '#fff', '#ff6fb5']), 120); }, 700);
    const t0 = performance.now();
    while (!skip && state === mine && performance.now() - t0 < 4200) await sleep(40);
    ov.classList.add('bye');
    await sleep(320);
    ov.hidden = true; ov.innerHTML = ''; ov.onclick = null;
  }

  // items : [{ art, name, kind, wide }] ; opts : { title, foot }
  async function discover(items, { title = '✨ Nouvelle découverte !', foot = '' } = {}) {
    const ov = $('#discover'), mine = state;
    ov.innerHTML = `<div class="dc-title">${title}</div>
      <div class="dc-items">${items.map((it, k) => `<div class="dc-item" style="--k:${k}"><div class="dc-rays"></div><div class="dc-art${it.wide ? ' wide' : ''}">${it.art}</div><small>${it.kind}</small><b>${it.name}</b></div>`).join('')}</div>
      <div class="dc-chest">${CHEST}</div><div class="dc-skip">${foot}Touche pour continuer</div>`;
    ov.className = 'discover';
    ov.hidden = false;
    let skip = false;
    ov.onclick = () => { skip = true; };
    const close = () => { ov.hidden = true; ov.innerHTML = ''; ov.onclick = null; };
    // le joueur est parti entre-temps : l'envol s'arrête, la découverte est déjà notée
    const wait = async ms => { const t0 = performance.now(); while (!skip && state === mine && performance.now() - t0 < ms) await sleep(40); return state === mine; };
    Sound.star(0); setTimeout(() => Sound.star(1), 160);
    if (!await wait(1700 + items.length * 150)) return close();
    ov.classList.add('open');
    Sound.whoosh();
    await sleep(380);
    if (state !== mine) return close();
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
    if (state !== mine) return close();
    FX.burst(cx, cy - 20, { n: 40, speed: 8, size: [2, 6], colors: ['#ffd23f', '#ff6fb5', '#fff', '#c77dff'], shapes: ['star', 'spark', 'bead'] });
    ov.classList.remove('open');
    ov.classList.add('shut');
    await sleep(650);
    const cb = $('#coffret-btn');
    cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump');
    ov.classList.add('bye');
    await sleep(320);
    close();
  }

  /* =========================================================
     DÉCOR + BRANCHEMENTS
     ========================================================= */
  function bubbles() {
    const host = $('#bg-bubbles'), cols = T.colors.deco;
    for (let i = 0; i < 16; i++) {
      const s = document.createElement('span');
      const size = rand(20, 90);
      s.style.cssText = `left:${rand(0, 100)}%;width:${size}px;height:${size}px;--c:${cols[i % cols.length]};--t:${rand(18, 40)}s;--d:${-rand(0, 40)}s`;
      host.appendChild(s);
    }
  }

  function wire() {
    $('.mascot-svg').innerHTML = T.mascot('normal');
    $('#check-btn').addEventListener('click', check);
    $('#hint-btn').addEventListener('click', () => { $('#hint-btn').classList.remove('call'); hint(); });
    $('#reset-btn').addEventListener('click', () => { if (state && !state.busy) { Sound.init(); Sound.unpop(); replay(); } });
    $('#back-btn').addEventListener('click', () => { Sound.init(); Sound.click(); vt('out', back); });
    $('#logo-btn').addEventListener('click', () => vt('out', goHome));
    $('#replay-btn').addEventListener('click', () => { closeWin(); replay(); });
    $('#levels-btn').addEventListener('click', () => vt('out', back));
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
        if (!confirm('🐞 Debug : tout marquer comme réalisé (3 étoiles partout, couronnes) ?')) return;
        LEVELS.forEach(l => l.questions.forEach((q, qi) => {
          save.stars[q.id] = 3;
          if (isBoss(l, qi)) save.crowns[q.id] = 1;
        }));
        save.tuto = Object.fromEntries(['basics', ...Object.keys(TUTOS)].map(k => [k, 1]));
        if (H.debugAll) H.debugAll();
        save.v = 3;
        persist();
        location.reload();
      });
    }
    const rappel = $('#rappel-modal');
    const closeRappel = () => { Sound.click(); rappel.hidden = true; $('#hint-btn').focus(); };
    rappel.addEventListener('click', closeRappel);
    $('#tuto-again').addEventListener('click', e => { e.stopPropagation(); Sound.click(); rappel.hidden = true; if (state) tutorial(tutoKind()); });
    $('#player-btn').addEventListener('click', () => { Sound.init(); Sound.click(); welcome({ rename: true }).then(syncName); });
    const sb = $('#sound-btn');
    const syncSound = () => sb.textContent = save.muted ? '🔇' : '🔊';
    syncSound();
    sb.addEventListener('click', () => { save.muted = !save.muted; persist(); syncSound(); Sound.init(); Sound.click(); });

    const coffret = $('#coffret-modal');
    $('#coffret-btn').addEventListener('click', () => { Sound.init(); Sound.click(); H.coffret(); });
    $('#coffret-close').addEventListener('click', () => coffret.hidden = true);
    coffret.addEventListener('click', e => { if (e.target === coffret) coffret.hidden = true; });

    // remise à zéro de toute la progression
    const resetModal = $('#reset-modal');
    $('#reset-all-btn').addEventListener('click', () => { Sound.init(); Sound.click(); resetModal.hidden = false; });
    $('#reset-cancel-btn').addEventListener('click', () => { Sound.click(); resetModal.hidden = true; });
    resetModal.addEventListener('click', e => { if (e.target === resetModal) resetModal.hidden = true; });
    $('#reset-confirm-btn').addEventListener('click', () => {
      // on oublie tout (même le prénom) : au rechargement, la mascotte se présente à nouveau
      const muted = save.muted;
      Object.keys(save).forEach(k => delete save[k]);
      Object.assign(save, blank(), { muted });
      persist();
      localStorage.removeItem(BACKUP_KEY);
      resetModal.hidden = true;
      Sound.unpop();
      FX.burst(innerWidth / 2, innerHeight / 3, { n: 40, speed: 9, colors: T.colors.deco, shapes: ['bead'] });
      setTimeout(() => location.reload(), 600);
    });

    let resizeT;
    addEventListener('resize', () => {
      clearTimeout(resizeT);
      resizeT = setTimeout(() => { fitScreen(); if (!$('#screen-home').hidden) { if (currentIsland === null) { if (mapKind !== (phone.matches ? 'tall' : 'wide')) renderMap(); } else drawPathLine(); } }, 150);
    });
    // un long message de la mascotte se déplie quand on le touche
    $('#bubble').addEventListener('click', () => $('#bubble').classList.toggle('open'));
    if (document.fonts) document.fonts.ready.then(fitScreen);

    document.addEventListener('keydown', e => {
      // Entrée maintenue ouvrirait le rappel, le fermerait, puis prendrait un indice payant
      if (e.repeat && e.key === 'Enter') e.preventDefault();
      if (!rappel.hidden) {
        const ok = e.key === 'Enter' || e.key === ' ';      // dans la fenêtre, le bouton qui a le focus répond déjà
        if (e.key === 'Escape' || (ok && !rappel.contains(document.activeElement))) { e.preventDefault(); closeRappel(); }
        return;
      }
      if (e.key !== 'Escape') return;
      if (!resetModal.hidden) resetModal.hidden = true;
      else if (!coffret.hidden) coffret.hidden = true;
      else if (!$('#win-modal').hidden) back();
    });
    if (H.wire) H.wire();
  }

  function syncName() {
    $('#player-name').textContent = save.name || '';
    $('#player-btn').classList.toggle('noname', !save.name);
    $('#hello').innerHTML = X.hello(save.name ? esc(save.name) : '');
  }

  // première visite (ou mise à jour) : le prénom, et que faire de l'ancienne progression
  function welcome({ rename = false } = {}) {
    return new Promise(resolve => {
      const m = $('#welcome-modal'), input = $('#name-input');
      const total = Object.values(save.stars).reduce((a, b) => a + b, 0), old = !rename && total > 0;
      if (old) { Object.assign(save, { stars: {}, crowns: {}, collection: {}, open: {} }, G.saveExtra ? G.saveExtra() : {}); persist(); }
      $('#wel-title').textContent = rename ? 'Ton prénom ✏️' : 'Bienvenue ! 👋';
      $('#wel-mascot').innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">${T.mascot('happy', { uid: 'W' })}</svg>`;
      $('#wel-old').hidden = !old;
      $('#wel-stars').innerHTML = `${T.coin} ${total}`;
      let keep = null;
      const btns = $$('#wel-old [data-keep]'), go = $('#wel-go');
      btns.forEach(b => {
        b.classList.remove('on');
        b.onclick = () => { Sound.init(); Sound.click(); keep = b.dataset.keep === '1'; btns.forEach(x => x.classList.toggle('on', x === b)); go.disabled = false; };
      });
      $$('#wel-old .wel-choice').forEach(x => x.hidden = true);
      go.disabled = false;
      input.value = save.name || '';
      // la 1re fois, la mascotte se présente avant de demander le prénom
      const ask = [$('.wel-label', m), input, $('.modal-actions', m)], talk = $('#wel-talk');
      const LINES = X.welcome;
      const showAsk = () => {
        talk.hidden = true; ask.forEach(e => e.hidden = false);
        $('#wel-title').textContent = rename ? 'Ton prénom ✏️' : X.welcomeAsk;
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

  /* =========================================================
     MISE À JOUR : le jeu ouvert se recharge seul, au calme
     ========================================================= */
  // sur la carte ou une île, sans fenêtre ni animation en cours
  const isCalm = () => !$('#screen-home').hidden && !FX.running
    && !$('.modal:not([hidden]), #discover:not([hidden]), #tuto:not([hidden]), #clouds')
    && !document.getAnimations().some(a => a.playState === 'running' && a.effect.getComputedTiming().endTime !== Infinity);
  function reloadWhenCalm() {
    let calm = 0;
    const timer = setInterval(() => {
      calm = isCalm() ? calm + 1 : 0;
      if (calm < 4) return;      // une petite pause peut précéder une animation (le saut de la mascotte)
      clearInterval(timer);
      persist();
      location.reload();
    }, 250);
  }
  function autoUpdate() {
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    const sw = navigator.serviceWorker;
    let installed = !!sw.controller, waiting = false;
    sw.addEventListener('controllerchange', () => {
      if (!installed) { installed = true; return; }      // première installation : la page est déjà à jour
      if (!waiting) { waiting = true; reloadWhenCalm(); }
    });
    sw.register('sw.js', { updateViaCache: 'none' }).then(reg => {
      const look = () => reg.update().catch(() => {});
      look();
      document.addEventListener('visibilitychange', () => { if (!document.hidden) look(); });
      setInterval(look, 30 * 60 * 1000);
    }).catch(() => {});
  }

  // auto-vérification des questions (console)
  function selfTest() {
    const placees = LEVELS.flatMap(l => l.questions);
    QUESTIONS.forEach((q, i) => {
      const bad = msg => console.error(`Question ${q.id} : ${msg}`);
      if (!q.id || QUESTIONS.findIndex(x => x.id === q.id) !== i) bad('identifiant manquant ou en double');
      const n = placees.filter(x => x === q).length;
      if (n !== 1) bad(n ? `rangée ${n} fois dans les îles` : 'rangée dans aucune île');
      const type = types[q.type];
      if (!type) { bad(`type inconnu « ${q.type} »`); return; }
      const erreur = type.verifie ? type.verifie(q) : null;
      if (erreur) bad(erreur);
    });
    ISLANDS.forEach(isl => {
      if (!T.map.wide.pos[isl.id] || !T.map.tall.pos[isl.id]) console.error(`Île ${isl.id} : sans place sur la carte (MAP)`);
      if (isl.levels.length && !T.decor[isl.id]) console.error(`Île ${isl.id} : sans décor`);
      if (!T.pathDeco[isl.id]) console.error(`Île ${isl.id} : sans décor de chemin`);
    });
    if (H.selfTest) H.selfTest();
  }

  /* =========================================================
     CE QUE LE JEU PEUT UTILISER
     ========================================================= */
  const api = {
    ...jeu, types, ISLANDS, LEVELS, QUESTIONS, UNLOCK_ALL, blank,
    vt, setOrigin, showScreen, play, startQuestion, goHome, goIsland, goRoom, showMap, renderMap, updateTotals,
    islandOf, islandOpen, isUnlocked, nextQuestion, rememberOpen, stageDone, islandPath, isBoss,
    discover, tutorial, closeWin, blobPath, loop, sparkle, tree,
    boot() {
      FX.init();
      bubbles();
      wire();
      selfTest();
      if (H.boot) H.boot();
      rememberOpen();
      showMap();
      syncName();
      intro();
      autoUpdate();
    },
  };
  return api;
}

window.Archipel = { create, svg: { blobPath, loop, sparkle, tree } };
})();
