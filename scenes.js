/* PearlChem — petites scènes animées qui illustrent chaque expérience.
   Scenes.render({ type, ...options }) -> HTML (div.scene contenant un SVG 320×160). */
(() => {
  'use strict';
  const R = (a, b) => a + Math.random() * (b - a);
  const f1 = n => (+n).toFixed(1);
  const st = o => Object.entries(o).map(([k, v]) => `--${k}:${v}`).join(';');

  /* ---------------- éléments réutilisables ---------------- */
  // bulles qui montent (boucle)
  function bubbles({ n = 10, x0, x1, y, h = 60, r = [1.5, 3.5], fill = '#ffffff', dur = [1.4, 2.4], start = 0, op = .75 }) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const d = R(dur[0], dur[1]);
      s += `<circle class="i-bub" cx="${f1(R(x0, x1))}" cy="${y}" r="${f1(R(r[0], r[1]))}" fill="${fill}" fill-opacity="${op}" stroke="#fff" stroke-opacity=".9" stroke-width=".8"
        style="${st({ h: -h + 'px', dx: f1(R(-6, 6)) + 'px', d: f1(start + R(0, d)) + 's', dur: f1(d) + 's' })}"/>`;
    }
    return s;
  }
  // nuages de gaz (boucle), avec étiquette éventuelle
  function puffs({ n = 4, x0, x1, y, h = 50, r = [9, 14], fill = 'rgba(140,130,170,.35)', labels = [], dur = [2.6, 3.6], start = 0, textFill = '#5b4a78' }) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const d = R(dur[0], dur[1]), rr = R(r[0], r[1]), x = R(x0, x1);
      const lab = labels.length ? labels[i % labels.length] : '';
      s += `<g class="i-puff" style="${st({ h: -h + 'px', dx: f1(R(-14, 14)) + 'px', d: f1(start + i * d / n) + 's', dur: f1(d) + 's' })}">
        <circle cx="${f1(x)}" cy="${y}" r="${f1(rr)}" fill="${fill}"/>
        ${lab ? `<text x="${f1(x)}" y="${y + 3.5}" text-anchor="middle" font-size="10" font-weight="600" fill="${textFill}">${lab}</text>` : ''}</g>`;
    }
    return s;
  }
  // chute en boucle (gouttes, grains…)
  function falling({ n = 8, x0, x1, y, h = 60, shape, dur = [1, 1.6], start = 0 }) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const d = R(dur[0], dur[1]);
      s += `<g class="i-fall" style="${st({ h: h + 'px', dx: f1(R(-4, 4)) + 'px', d: f1(start + R(0, d)) + 's', dur: f1(d) + 's' })}">${shape(f1(R(x0, x1)), y)}</g>`;
    }
    return s;
  }
  const drop = (c = '#4cc9f0') => (x, y) => `<path d="M${x} ${y - 6} Q${+x + 4} ${y} ${x} ${y + 3} Q${x - 4} ${y} ${x} ${y - 6}Z" fill="${c}"/>`;
  function flame(x, y, s, c1, c2, d = 0) {
    return `<g transform="translate(${f1(x)},${f1(y)}) scale(${s})">
      <path class="i-flicker" style="--d:${f1(d)}s" d="M0 0 C-11 -4 -11 -20 0 -36 C11 -20 11 -4 0 0Z" fill="${c1}"/>
      <path class="i-flicker" style="--d:${f1(d + .12)}s" d="M0 0 C-6 -3 -6 -12 0 -22 C6 -12 6 -3 0 0Z" fill="${c2}"/></g>`;
  }
  function sparkles(n, x0, x1, y0, y1, start = 0, c = '#ffffff') {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = R(x0, x1), y = R(y0, y1), r = R(3, 6);
      s += `<path class="i-twinkle" style="${st({ d: f1(start + R(0, 2)) + 's' })}" fill="${c}"
        d="M${f1(x)} ${f1(y - r)} L${f1(x + r * .25)} ${f1(y)} L${f1(x)} ${f1(y + r)} L${f1(x - r * .25)} ${f1(y)}Z M${f1(x - r)} ${f1(y)} L${f1(x)} ${f1(y + r * .25)} L${f1(x + r)} ${f1(y)} L${f1(x)} ${f1(y - r * .25)}Z"/>`;
    }
    return s;
  }
  // bécher : liquide (couleur qui peut changer) + verre
  function beaker({ x = 110, y = 145, w = 100, h = 105, level = .65, c1 = 'rgba(200,235,255,.75)', c2 = null, t = 5, start = .3 }) {
    const ly = y - h * level;
    const liquid = `<path class="${c2 ? 'o-fill' : ''}" style="${st({ c1, c2: c2 || c1, t: t + 's', d: start + 's' })}" fill="${c1}"
      d="M${x + 2} ${f1(ly)} L${x + 2} ${y - 10} Q${x + 2} ${y - 2} ${x + 10} ${y - 2} L${x + w - 10} ${y - 2} Q${x + w - 2} ${y - 2} ${x + w - 2} ${y - 10} L${x + w - 2} ${f1(ly)}Z"/>`;
    const glass = `<path d="M${x - 4} ${y - h} L${x} ${y - h + 4} L${x} ${y - 10} Q${x} ${y} ${x + 10} ${y} L${x + w - 10} ${y} Q${x + w} ${y} ${x + w} ${y - 10} L${x + w} ${y - h}"
      fill="rgba(255,255,255,.25)" stroke="#8fa6c2" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M${x + 8} ${y - h + 12} L${x + 8} ${y - 18}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
    return { liquid, glass, ly };
  }
  function pipette(x, y, c = '#ff6fb5') {
    return `<rect x="${x - 4}" y="${y - 34}" width="8" height="30" rx="2" fill="rgba(255,255,255,.6)" stroke="#8fa6c2" stroke-width="1.5"/>
      <path d="M${x - 2} ${y - 4} L${x} ${y + 2} L${x + 2} ${y - 4}Z" fill="#8fa6c2"/>
      <rect x="${x - 6}" y="${y - 48}" width="12" height="16" rx="6" fill="${c}"/>`;
  }
  const ground = (c = '#c9f2d8', y = 140) => `<rect x="0" y="${y}" width="320" height="${160 - y}" fill="${c}"/>`;
  const label = (x, y, txt, size = 11, fill = '#3a2556') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${size}" font-weight="600" fill="${fill}">${txt}</text>`;

  /* ---------------- les scènes ---------------- */
  const SCENES = {
    bbq({ gas = false }) {
      let s = ground('#c9f2d8');
      s += `<line x1="122" y1="108" x2="106" y2="146" stroke="#3b3b4f" stroke-width="4" stroke-linecap="round"/>
            <line x1="198" y1="108" x2="214" y2="146" stroke="#3b3b4f" stroke-width="4" stroke-linecap="round"/>`;
      s += puffs({ n: 5, x0: 130, x1: 190, y: 70, h: 60, labels: ['CO₂', '', 'CO₂', '', gas ? 'H₂O' : ''], start: 1 });
      if (gas) {
        s += `<path d="M232 120 Q220 140 200 118" stroke="#3b3b4f" stroke-width="3" fill="none"/>
              <rect x="230" y="88" width="34" height="52" rx="10" fill="#4cc9f0" stroke="#2a8fb8" stroke-width="2"/>
              <rect x="240" y="80" width="14" height="10" rx="2" fill="#9aa5b5"/>${label(247, 118, 'C₃H₈', 10, '#fff')}`;
      }
      for (let i = 0; i < 7; i++) {
        s += `<g class="o-pop" style="--d:${f1(.3 + i * .08)}s">` + flame(120 + i * 13.3, 100, R(.6, .9), gas ? '#3f7bff' : '#ff7a1a', gas ? '#bfe3ff' : '#ffd23f', R(0, .3)) + '</g>';
      }
      s += `<path d="M100 98 Q160 150 220 98 Z" fill="#3b3b4f"/>`;
      if (!gas) for (let i = 0; i < 6; i++) s += `<circle class="i-glow" style="--d:${f1(R(0, 1))}s" cx="${125 + i * 14}" cy="102" r="6" fill="#4a4a5e"/>`;
      s += `<line x1="96" y1="98" x2="224" y2="98" stroke="#9aa5b5" stroke-width="3" stroke-linecap="round"/>`;
      s += `<rect class="o-slide" style="--fy:-60px;--d:.1s" x="128" y="90" width="26" height="8" rx="4" fill="#c0603a"/>
            <rect class="o-slide" style="--fy:-60px;--d:.25s" x="164" y="90" width="26" height="8" rx="4" fill="#c0603a"/>`;
      s += label(160, 128, gas ? 'C₃H₈ + O₂' : 'C + O₂', 10, '#fff');
      return { bg: 'linear-gradient(#bfe6ff, #f3fbff)', svg: s };
    },

    flash() {
      let s = ground('#4a3a6e', 140);
      for (let i = 0; i < 12; i++) s += `<g transform="rotate(${i * 30} 160 70)"><line class="i-twinkle" style="--d:${f1(R(0, .8))}s" x1="160" y1="40" x2="160" y2="8" stroke="#fff6c4" stroke-width="4" stroke-linecap="round"/></g>`;
      s += `<circle class="i-pulse" cx="160" cy="70" r="30" fill="rgba(255,255,255,.35)"/><circle class="i-pulse" cx="160" cy="70" r="16" fill="#fff"/>`;
      s += `<rect x="157" y="76" width="6" height="64" rx="2" fill="#c9d3df"/>`;
      s += puffs({ n: 4, x0: 150, x1: 170, y: 52, h: 40, fill: 'rgba(255,255,255,.5)', labels: ['MgO'], start: .8 });
      s += sparkles(14, 90, 230, 20, 120, 0);
      s += label(60, 80, 'FLASH !', 18, '#fff6c4');
      return { bg: 'linear-gradient(#1b1440, #5a3a8a)', svg: s };
    },

    bread() {
      let s = ground('#c9a27a', 138);
      s += `<g class="o-grow" style="--d:.3s;--t:4s"><path d="M104 138 Q96 70 160 66 Q224 70 216 138Z" fill="#f2cf8f" stroke="#d2a45c" stroke-width="3"/>
            <path d="M132 86 Q142 98 138 112 M162 80 Q172 94 168 108 M190 90 Q198 102 194 116" stroke="#d2a45c" stroke-width="3" fill="none" stroke-linecap="round"/></g>`;
      s += bubbles({ n: 12, x0: 125, x1: 195, y: 132, h: 40, fill: '#fff6dd', start: .6, dur: [1.6, 2.6] });
      s += puffs({ n: 4, x0: 130, x1: 190, y: 55, h: 40, labels: ['CO₂'], start: 1.5, fill: 'rgba(200,190,215,.45)' });
      s += `<g class="o-pop" style="--d:3.8s">${label(262, 100, 'Miam ! 🍞', 14)}</g>` + label(55, 100, 'levures 🦠', 12, '#8a5a2a');
      return { bg: 'linear-gradient(#fff6e5, #ffe9d0)', svg: s };
    },

    rocket() {
      let s = '';
      for (let i = 0; i < 26; i++) s += `<circle class="i-streak" style="${st({ d: f1(-R(0, 1.2)) + 's', dur: f1(R(.6, 1.2)) + 's' })}" cx="${f1(R(0, 320))}" cy="${f1(R(-20, 150))}" r="${f1(R(.6, 1.8))}" fill="#fff"/>`;
      s += puffs({ n: 7, x0: 110, x1: 210, y: 150, h: 30, r: [14, 22], fill: 'rgba(255,255,255,.75)', labels: ['H₂O', '', 'H₂O', ''], textFill: '#4a6fa5', dur: [1.4, 2] });
      s += `<g class="i-bob">
        <g transform="translate(160,101) scale(1.3,-1.6)">
          <path class="i-flicker" d="M0 0 C-11 -4 -11 -20 0 -36 C11 -20 11 -4 0 0Z" fill="#ff9f1c"/>
          <path class="i-flicker" style="--d:.1s" d="M0 0 C-6 -3 -6 -12 0 -22 C6 -12 6 -3 0 0Z" fill="#fff6c4"/></g>
        <path d="M144 84 L128 108 L145 100Z M176 84 L192 108 L175 100Z" fill="#ff4f6d"/>
        <path d="M160 18 C176 34 179 64 177 102 L143 102 C141 64 144 34 160 18Z" fill="#fff" stroke="#c9c3e6" stroke-width="2"/>
        <path d="M160 18 C168 26 172 34 174 42 L146 42 C148 34 152 26 160 18Z" fill="#ff4f6d"/>
        <circle cx="160" cy="62" r="8" fill="#3fb5ff" stroke="#8b5cf6" stroke-width="3"/>
        ${label(160, 90, 'H₂+O₂', 8, '#8b5cf6')}</g>`;
      return { bg: 'linear-gradient(#1b1440, #4a2a7a)', svg: s };
    },

    salt() {
      let s = ground('#ffe9c7', 146);
      s += `<g class="i-shake">
        <rect x="140" y="6" width="40" height="46" rx="8" fill="rgba(255,255,255,.75)" stroke="#9aa5b5" stroke-width="2"/>
        <rect x="143" y="20" width="34" height="29" rx="6" fill="#fff"/>
        <rect x="142" y="50" width="36" height="12" rx="4" fill="#c9d3df" stroke="#9aa5b5" stroke-width="1.5"/>
        <circle cx="152" cy="60" r="1.5" fill="#6b7a90"/><circle cx="160" cy="60" r="1.5" fill="#6b7a90"/><circle cx="168" cy="60" r="1.5" fill="#6b7a90"/>
        ${label(160, 38, 'NaCl', 10, '#9aa5b5')}</g>`;
      s += falling({ n: 16, x0: 150, x1: 170, y: 66, h: 34, dur: [.6, 1], shape: (x, y) => `<rect x="${x}" y="${y}" width="3" height="3" fill="#fff" stroke="#c9d3df" stroke-width=".6"/>` });
      for (let i = 0; i < 9; i++) s += `<rect x="${130 + i * 7}" y="${92 + (i % 3) * 4}" width="6" height="34" rx="2" fill="#ffd23f" stroke="#e0a800" stroke-width="1" transform="rotate(${(i - 4) * 4} ${133 + i * 7} 126)"/>`;
      s += `<path d="M122 110 L198 110 L188 150 L132 150Z" fill="#ff4f6d"/><path d="M128 120 L192 120" stroke="#fff" stroke-width="3"/>`;
      s += sparkles(6, 120, 200, 80, 110, .5);
      s += `<g class="i-sway" style="--d:0s">${label(60, 60, 'Na', 14, '#c77dff')}${label(60, 80, '+', 14)}${label(60, 100, 'Cl₂', 14, '#2fd27a')}</g>`;
      s += `<g class="o-pop" style="--d:.8s">${label(260, 85, '= sel ! 🍟', 14)}</g>`;
      return { bg: 'linear-gradient(#fff6e5, #ffe9f3)', svg: s };
    },

    plant({ photo = false }) {
      let s = `<g class="i-spin"><circle cx="40" cy="32" r="16" fill="#ffd23f"/>`;
      for (let i = 0; i < 8; i++) s += `<line x1="40" y1="8" x2="40" y2="2" stroke="#ffd23f" stroke-width="3" stroke-linecap="round" transform="rotate(${i * 45} 40 32)"/>`;
      s += '</g>';
      s += `<rect x="0" y="128" width="320" height="32" fill="#8b5a3c"/><rect x="0" y="124" width="320" height="6" fill="#6fd38a"/>`;
      if (photo) {
        s += puffs({ n: 4, x0: 175, x1: 215, y: 80, h: 55, labels: ['O₂'], start: 2, fill: 'rgba(255,255,255,.85)', textFill: '#ff4f6d' });
        s += label(255, 70, 'CO₂ + H₂O', 12, '#3b3b4f') + `<g class="o-pop" style="--d:2.6s">${label(255, 100, '→ sucre 🍬', 12, '#d63a8a')}</g>`;
      } else {
        s += `<path d="M232 128 L240 92 L276 92 L284 128Z" fill="#e9d6b8" stroke="#b9996b" stroke-width="2"/>${label(258, 116, 'NH₃', 12, '#3f7bff')}`;
        s += falling({ n: 8, x0: 238, x1: 252, y: 92, h: 32, dur: [.7, 1.1], shape: (x, y) => `<circle cx="${+x - 40}" cy="${y}" r="2.2" fill="#3f7bff"/>` });
      }
      s += `<path class="o-grow" style="--d:.2s;--t:1.6s" d="M160 128 C158 104 163 86 160 52" stroke="#22c97a" stroke-width="5" fill="none" stroke-linecap="round"/>`;
      const leaves = [[150, 104, -35], [171, 92, 35], [150, 80, -30], [170, 68, 30]];
      leaves.forEach(([x, y, a], i) => s += `<ellipse class="o-pop" style="--d:${f1(.9 + i * .3)}s" cx="${x}" cy="${y}" rx="12" ry="6" fill="#3fdc8f" transform="rotate(${a} ${x} ${y})"/>`);
      s += `<g class="o-pop" style="--d:2.2s"><g class="i-sway">`;
      for (let i = 0; i < 6; i++) s += `<circle cx="${160 + 9 * Math.cos(i * Math.PI / 3)}" cy="${48 + 9 * Math.sin(i * Math.PI / 3)}" r="7" fill="#ff77c8"/>`;
      s += `<circle cx="160" cy="48" r="6" fill="#ffd23f"/></g></g>`;
      s += sparkles(5, 130, 190, 30, 110, 2.4, '#fff6c4');
      return { bg: 'linear-gradient(#bfe6ff, #eafff1)', svg: s };
    },

    fizz({ metal = '#ff77c8', acid = 'HCl', fast = false, gas = 'H₂' }) {
      let s = '';
      s += `<path d="M140 55 L140 122 A20 20 0 0 0 180 122 L180 55Z" fill="rgba(190,232,255,.75)"/>`;
      s += `<rect class="o-slide" style="--fy:-110px;--d:.2s" x="153" y="84" width="14" height="50" rx="2" fill="${metal}" stroke="rgba(0,0,0,.2)"/>`;
      s += bubbles({ n: fast ? 26 : 16, x0: 146, x1: 174, y: 130, h: 72, dur: fast ? [.7, 1.2] : [1.1, 1.8], start: .8 });
      s += puffs({ n: 3, x0: 150, x1: 170, y: 30, h: 28, r: [8, 11], fill: 'rgba(255,255,255,.85)', labels: [gas], start: 1.3, dur: [1.6, 2.2] });
      s += `<path d="M136 20 L140 24 L140 122 A20 20 0 0 0 180 122 L180 24 L184 20" fill="none" stroke="#8fa6c2" stroke-width="3" stroke-linejoin="round"/>
            <path d="M147 34 L147 118" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`;
      s += `<rect x="110" y="140" width="100" height="8" rx="4" fill="#c9a27a"/>`;
      s += `<rect x="232" y="96" width="34" height="48" rx="6" fill="rgba(190,232,255,.8)" stroke="#8fa6c2" stroke-width="2"/><rect x="240" y="84" width="18" height="14" rx="3" fill="#ff5a6e"/>${label(249, 126, acid, 11)}`;
      s += `<g class="o-pop" style="--d:1.6s">${label(70, 70, 'Pschhh !', 14, '#8b5cf6')}</g>`;
      return { bg: 'linear-gradient(#f3eaff, #e6f7ff)', svg: s };
    },

    stove({ fuel = 'CH₄' }) {
      let s = '';
      s += puffs({ n: 5, x0: 135, x1: 185, y: 38, h: 34, r: [8, 12], fill: 'rgba(255,255,255,.9)', start: .8 });
      s += puffs({ n: 4, x0: 80, x1: 100, y: 105, h: 60, labels: ['CO₂', 'H₂O'], start: 1, r: [10, 12] });
      s += puffs({ n: 4, x0: 220, x1: 240, y: 105, h: 60, labels: ['H₂O', 'CO₂'], start: 1.4, r: [10, 12] });
      s += `<rect x="106" y="54" width="108" height="44" rx="8" fill="#8b5cf6"/><rect x="100" y="50" width="120" height="8" rx="4" fill="#6d42d9"/>
            <rect x="88" y="62" width="20" height="6" rx="3" fill="#6d42d9"/><rect x="212" y="62" width="20" height="6" rx="3" fill="#6d42d9"/>`;
      for (let i = 0; i < 9; i++) s += `<g class="o-pop" style="--d:${f1(.1 + i * .06)}s">${flame(122 + i * 9.5, 112, .42, '#3f7bff', '#bfe3ff', R(0, .3))}</g>`;
      s += `<ellipse cx="160" cy="113" rx="50" ry="5" fill="#3b3b4f"/><rect x="70" y="118" width="180" height="30" rx="6" fill="#dfe5ee"/>
            <circle cx="110" cy="133" r="6" fill="#9aa5b5"/><circle cx="210" cy="133" r="6" fill="#9aa5b5"/>${label(160, 137, fuel, 11, '#6b7a90')}`;
      return { bg: 'linear-gradient(#f3eaff, #fff4f9)', svg: s };
    },

    shield() {
      let s = ground('#e6ecf5', 140);
      s += `<defs><clipPath id="sc-can"><rect x="134" y="40" width="52" height="92" rx="8"/></clipPath></defs>`;
      s += `<rect x="134" y="40" width="52" height="92" rx="8" fill="#b8c4d6"/>
            <rect x="134" y="66" width="52" height="34" fill="#ff6fb5"/>${label(160, 89, 'Al', 16, '#fff')}
            <ellipse cx="160" cy="42" rx="26" ry="5" fill="#dfe5ee" stroke="#9aa5b5"/>
            <g clip-path="url(#sc-can)"><rect class="i-sweep" x="110" y="30" width="14" height="110" fill="rgba(255,255,255,.7)" transform="skewX(-15)"/></g>`;
      s += `<g class="o-fade" style="--d:.6s;--t:1s"><ellipse class="i-pulse" cx="160" cy="86" rx="44" ry="58" fill="rgba(63,181,255,.12)" stroke="#3fb5ff" stroke-width="3" stroke-dasharray="6 4"/></g>`;
      const o2 = (x, y) => `<circle cx="${x - 4}" cy="${y}" r="5" fill="#ff4f6d"/><circle cx="${x + 4}" cy="${y}" r="5" fill="#ff4f6d"/>`;
      [[70, 50, 1], [60, 100, 1], [250, 60, -1], [262, 112, -1]].forEach(([x, y, dir], i) =>
        s += `<g class="i-bounce" style="${st({ dx: dir * 40 + 'px', d: f1(i * .4) + 's' })}">${o2(x, y)}</g>`);
      s += label(65, 140, 'O₂', 12, '#ff4f6d') + label(258, 140, 'O₂', 12, '#ff4f6d');
      return { bg: 'linear-gradient(#eef4ff, #fbf2ff)', svg: s };
    },

    rust() {
      let s = '';
      s += `<g class="i-sway"><ellipse cx="120" cy="22" rx="30" ry="12" fill="#fff"/><ellipse cx="150" cy="18" rx="26" ry="14" fill="#fff"/><ellipse cx="180" cy="24" rx="26" ry="11" fill="#fff"/></g>`;
      s += falling({ n: 9, x0: 105, x1: 200, y: 38, h: 38, dur: [.9, 1.4], shape: drop('#4cc9f0') });
      s += `<rect x="60" y="64" width="14" height="40" rx="3" fill="#7d8798"/><rect x="72" y="78" width="176" height="12" fill="#9aa5b5"/>
            <path d="M248 78 L274 84 L248 90Z" fill="#9aa5b5"/><rect x="72" y="79" width="176" height="3" fill="#c9d1dc"/>`;
      for (let i = 0; i < 16; i++) {
        const x = R(80, 250), y = R(78, 90), r = R(2.5, 6);
        s += `<circle class="o-pop" style="--d:${f1(.4 + i * .18)}s" cx="${f1(x)}" cy="${f1(y)}" r="${f1(r)}" fill="${['#b5541c', '#8e3b1f', '#d0742c'][i % 3]}"/>`;
      }
      s += `<rect x="0" y="128" width="320" height="32" fill="#e8ddd0"/>`;
      s += `<g class="o-pop" style="--d:3.4s">${label(160, 146, 'Fe₂O₃ = rouille !', 13, '#8e3b1f')}</g>`;
      return { bg: 'linear-gradient(#d8e3ef, #f4efe9)', svg: s };
    },

    volcano() {
      let s = ground('#9be3a8', 140);
      for (let i = 0; i < 22; i++) {
        const dx = R(-90, 90);
        s += `<circle class="i-erupt" style="${st({ dx: f1(dx) + 'px', up: f1(-R(30, 55)) + 'px', down: f1(R(40, 70)) + 'px', d: f1(R(0, 1.6)) + 's', dur: f1(R(1.3, 1.9)) + 's' })}"
          cx="160" cy="62" r="${f1(R(4, 8))}" fill="${['#fff8e1', '#ffd1ea', '#ffffff'][i % 3]}"/>`;
      }
      s += `<path d="M60 142 L136 60 L184 60 L260 142Z" fill="#c0603a"/><path d="M96 142 L140 80 L150 142Z" fill="#a14e2e" opacity=".5"/>
            <ellipse cx="160" cy="60" rx="24" ry="5" fill="#7a3a1e"/>`;
      s += `<path class="o-draw" style="--d:.6s;--t:1.4s" pathLength="100" d="M142 62 Q128 90 112 112 Q104 124 96 138" stroke="#fff8e1" stroke-width="9" fill="none" stroke-linecap="round"/>
            <path class="o-draw" style="--d:.9s;--t:1.4s" pathLength="100" d="M178 62 Q196 92 210 112 Q218 126 226 138" stroke="#ffd1ea" stroke-width="8" fill="none" stroke-linecap="round"/>`;
      s += puffs({ n: 4, x0: 140, x1: 180, y: 40, h: 30, labels: ['CO₂'], start: .6, r: [10, 12], fill: 'rgba(255,255,255,.7)' });
      s += label(160, 110, 'bicarbonate', 10, '#fff') + label(160, 123, '+ vinaigre', 10, '#fff');
      return { bg: 'linear-gradient(#bfe6ff, #fff3e0)', svg: s };
    },

    rock({ rain = false }) {
      let s = ground('#d8cfbf', 136);
      if (rain) {
        s += `<g class="i-sway"><ellipse cx="130" cy="20" rx="40" ry="14" fill="#9aa5b5"/><ellipse cx="175" cy="16" rx="34" ry="16" fill="#8592a6"/><ellipse cx="205" cy="24" rx="26" ry="11" fill="#9aa5b5"/></g>`;
        s += falling({ n: 14, x0: 100, x1: 225, y: 36, h: 58, dur: [.7, 1.1], shape: drop('#7fd3ff') });
        s += label(268, 30, 'H⁺', 14, '#ff5a6e');
      } else {
        s += pipette(160, 52, '#ff5a6e') + label(196, 20, 'HCl', 12, '#ff5a6e');
        s += falling({ n: 2, x0: 160, x1: 160, y: 58, h: 36, dur: [1, 1.2], shape: drop('#ffd1dc') });
      }
      s += `<path d="M104 136 L112 104 L134 92 L168 88 L198 96 L214 112 L220 136Z" fill="#efe9dc" stroke="#c9bfa9" stroke-width="2"/>
            <circle cx="140" cy="112" r="3" fill="#d8cfbf"/><circle cx="180" cy="120" r="4" fill="#d8cfbf"/><circle cx="200" cy="108" r="2.5" fill="#d8cfbf"/>
            ${label(162, 128, 'CaCO₃', 11, '#9a8d72')}`;
      s += bubbles({ n: 16, x0: 126, x1: 200, y: 96, h: 24, r: [1.5, 3.5], dur: [.7, 1.2], start: .9, fill: '#e6f7ff' });
      s += puffs({ n: 3, x0: 130, x1: 200, y: 80, h: 30, r: [9, 11], labels: ['CO₂'], start: 1.2, fill: 'rgba(255,255,255,.75)' });
      return { bg: rain ? 'linear-gradient(#c9d3df, #eef2f7)' : 'linear-gradient(#fff3e0, #f3eaff)', svg: s };
    },

    kettle() {
      let s = '';
      s += `<path d="M206 96 Q238 88 246 64" stroke="#9aa5b5" stroke-width="10" fill="none" stroke-linecap="round"/>
            <path d="M120 70 Q160 26 200 70" stroke="#6d5a8a" stroke-width="8" fill="none" stroke-linecap="round"/>
            <path d="M108 140 Q100 74 160 64 Q220 74 212 140Z" fill="#dfe5ee" stroke="#9aa5b5" stroke-width="3"/>
            <ellipse cx="160" cy="66" rx="22" ry="5" fill="#c9d3df"/><circle cx="160" cy="60" r="5" fill="#6d5a8a"/>
            <ellipse cx="160" cy="110" rx="38" ry="22" fill="rgba(200,235,255,.9)" stroke="#9aa5b5" stroke-width="2"/>`;
      for (let i = 0; i < 9; i++) {
        const x = 132 + i * 7, y = 122 + (i % 2) * 3;
        s += `<circle class="o-shrink" style="--d:${f1(.6 + i * .22)}s" cx="${x}" cy="${y}" r="${f1(R(4, 7))}" fill="#fff" stroke="#e6e0d0"/>`;
      }
      s += bubbles({ n: 12, x0: 132, x1: 188, y: 124, h: 30, dur: [.8, 1.3], start: .5 });
      s += `<g class="i-sway" style="--d:.5s"><g transform="rotate(-25 268 80)">
              <rect x="256" y="58" width="26" height="62" rx="6" fill="rgba(255,250,220,.9)" stroke="#c9b37a" stroke-width="2"/>
              <rect x="263" y="46" width="12" height="14" rx="2" fill="#c9b37a"/>${label(269, 95, 'vinaigre', 7, '#8a7340')}</g></g>`;
      s += `<g class="o-pop" style="--d:2.8s">${sparkles(6, 110, 210, 70, 140, 2.8)}${label(70, 60, 'Tout propre !', 13, '#8b5cf6')}</g>`;
      return { bg: 'linear-gradient(#eaf7ff, #fff4f9)', svg: s };
    },

    furnace() {
      let s = ground('#5b4a6e', 140);
      s += falling({ n: 6, x0: 148, x1: 172, y: 2, h: 26, dur: [.8, 1.2], shape: (x, y) => `<rect x="${x}" y="${y}" width="6" height="6" rx="1" fill="${Math.random() < .5 ? '#3b3b4f' : '#8e3b1f'}"/>` });
      s += puffs({ n: 4, x0: 140, x1: 180, y: 26, h: 28, r: [9, 13], labels: ['CO₂'], fill: 'rgba(200,190,215,.6)', textFill: '#fff' });
      s += `<path d="M118 140 L130 30 L190 30 L202 140Z" fill="#6d5a8a"/>`;
      for (let y = 40; y < 140; y += 12) s += `<line x1="${124 + (140 - y) * .02}" y1="${y}" x2="${196}" y2="${y}" stroke="#5b4a6e" stroke-width="1.5"/>`;
      s += `<rect class="i-glow-fill" x="140" y="62" width="40" height="56" rx="6" fill="#ff7a1a"/>`;
      s += `<path class="o-draw" style="--d:.6s;--t:1.2s" pathLength="100" d="M196 128 Q236 126 262 134" stroke="#ff9f1c" stroke-width="7" fill="none" stroke-linecap="round"/>`;
      s += `<rect x="248" y="128" width="50" height="16" rx="3" fill="#3b3b4f"/>
            <rect class="o-grow" style="--d:1.6s;--t:1.6s" x="251" y="131" width="44" height="10" rx="2" fill="#ffb703"/>
            <g class="o-pop" style="--d:3s">${label(273, 124, 'Fe', 13, '#ffd23f')}</g>`;
      s += sparkles(4, 140, 180, 62, 118, .5, '#fff6c4');
      return { bg: 'linear-gradient(#2d1b4e, #8a4a6e)', svg: s };
    },

    breath() {
      let s = '';
      s += `<path d="M160 18 L160 64 M160 64 Q140 70 132 82 M160 64 Q180 70 188 82" stroke="#ff8fb0" stroke-width="6" fill="none" stroke-linecap="round"/>`;
      s += `<g class="i-breathe">
        <path d="M150 70 Q112 64 104 108 Q100 142 132 140 Q152 138 152 110Z" fill="#ff9ec0" stroke="#e5608f" stroke-width="2"/>
        <path d="M170 70 Q208 64 216 108 Q220 142 188 140 Q168 138 168 110Z" fill="#ff9ec0" stroke="#e5608f" stroke-width="2"/></g>`;
      s += `<path class="i-beat" d="M160 132 C150 122 146 114 152 110 C156 107 160 112 160 114 C160 112 164 107 168 110 C174 114 170 122 160 132Z" fill="#ff2d55"/>`;
      for (let i = 0; i < 6; i++) s += `<g class="i-inhale" style="--d:${f1(i * .4)}s"><circle cx="${f1(R(152, 168))}" cy="10" r="5" fill="#ff4f6d"/></g>`;
      s += label(60, 40, 'O₂ ➜', 14, '#ff4f6d') + label(70, 62, 'inspire', 10, '#8a7aa6');
      s += puffs({ n: 4, x0: 230, x1: 270, y: 40, h: 34, labels: ['CO₂'], r: [10, 12], fill: 'rgba(180,170,200,.45)' });
      s += label(250, 92, '➜ expire', 10, '#8a7aa6');
      s += `<g class="i-sway"><rect x="34" y="102" width="34" height="34" rx="6" fill="#fff" stroke="#e0d6f0" stroke-width="2"/>${label(51, 123, 'C₆H₁₂O₆', 7, '#8b5cf6')}</g>`;
      return { bg: 'linear-gradient(#fff0f6, #eef4ff)', svg: s };
    },

    silverTree() {
      const b = beaker({ c1: 'rgba(225,240,255,.8)', c2: 'rgba(90,170,255,.85)', t: 5 });
      let s = b.liquid;
      s += `<path d="M160 20 L160 50 Q150 56 160 62 Q170 68 160 74 Q150 80 160 86 Q170 92 160 98 Q150 104 160 110 Q170 116 160 122 L160 132" stroke="#f08a4b" stroke-width="3.5" fill="none" stroke-linecap="round"/>`;
      const branches = ['M160 70 L140 60 L130 64', 'M160 82 L184 72 L192 76', 'M160 96 L136 92 L128 98', 'M160 108 L186 104 L196 110',
        'M160 118 L142 122 L132 116', 'M160 64 L176 56', 'M140 60 L136 52', 'M184 72 L188 64', 'M136 92 L132 84', 'M186 104 L192 96'];
      branches.forEach((d, i) => s += `<path class="o-draw" style="--d:${f1(.5 + i * .35)}s;--t:1s" pathLength="100" d="${d}" stroke="#eef3fa" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
      s += sparkles(10, 125, 200, 55, 125, 1.5);
      s += b.glass;
      s += label(245, 40, 'Ag⁺', 13, '#6b7a90') + `<g class="o-pop" style="--d:3.5s">${label(255, 70, 'Cu²⁺ 💙', 13, '#3f7bff')}</g>`;
      return { bg: 'linear-gradient(#eef4ff, #f6f0ff)', svg: s };
    },

    goldenRain() {
      const b = beaker({ c1: 'rgba(230,242,255,.8)' });
      let s = b.liquid;
      for (let i = 0; i < 28; i++) {
        const x = R(118, 202), d = R(1.8, 3);
        s += `<path class="i-flake" style="${st({ h: f1(R(50, 62)) + 'px', d: f1(.4 + R(0, 3)) + 's', dur: f1(d) + 's' })}" d="M${f1(x)} 76 l3 3 l-3 3 l-3 -3Z" fill="#ffc81f"/>`;
      }
      s += `<path class="o-grow" style="--d:1.4s;--t:3s" d="M112 143 L208 143 L208 136 Q160 128 112 136Z" fill="#ffc81f"/>`;
      s += sparkles(8, 118, 202, 80, 140, 1, '#fff6c4');
      s += b.glass;
      s += label(60, 50, 'Pb²⁺', 13, '#5c6b8a') + label(60, 72, '+ I⁻', 13, '#5a189a') + `<g class="o-pop" style="--d:2s">${label(262, 60, 'PbI₂ ✨', 14, '#d49a00')}</g>`;
      return { bg: 'linear-gradient(#2b2350, #4a3a7a)', svg: s };
    },

    precipitate({ cloud = '#b5541c', start = 'rgba(255,236,170,.8)', lab = 'Fe(OH)₃' }) {
      const b = beaker({ c1: start });
      let s = b.liquid;
      s += pipette(160, 30, '#3fb5ff');
      s += falling({ n: 2, x0: 160, x1: 160, y: 36, h: 30, dur: [.9, 1.1], shape: drop('#bfe3ff') });
      for (let i = 0; i < 14; i++) {
        s += `<circle class="o-cloud" style="--d:${f1(.4 + i * .15)}s" cx="${f1(160 + R(-34, 34))}" cy="${f1(R(72, 118))}" r="${f1(R(8, 15))}" fill="${cloud}" opacity="0"/>`;
      }
      s += `<path class="o-grow" style="--d:2.4s;--t:2s" d="M112 143 L208 143 L208 134 Q160 126 112 134Z" fill="${cloud}"/>`;
      s += b.glass;
      s += `<g class="o-pop" style="--d:2.6s">${label(262, 80, lab, 13, cloud)}</g>`;
      return { bg: 'linear-gradient(#fff6e5, #f3eaff)', svg: s };
    },

    deposit({ c1, c2, metal, coat, lab1, lab2 }) {
      const b = beaker({ c1, c2, t: 5 });
      let s = b.liquid;
      s += `<rect class="o-slide" style="--fy:-120px;--d:.1s" x="148" y="34" width="24" height="98" rx="2" fill="${metal}" stroke="rgba(0,0,0,.15)"/>`;
      s += `<rect class="o-fade" style="--d:.8s;--t:4s" x="146" y="${f1(b.ly)}" width="28" height="${f1(132 - b.ly)}" rx="3" fill="${coat}"/>`;
      for (let i = 0; i < 10; i++) s += `<circle class="o-pop" style="--d:${f1(1 + i * .3)}s" cx="${f1(R(146, 174))}" cy="${f1(R(b.ly + 4, 130))}" r="${f1(R(2, 4))}" fill="${coat}"/>`;
      s += sparkles(5, 130, 190, 60, 130, 3);
      s += b.glass;
      s += label(60, 60, lab1, 13, '#3a2556') + `<g class="o-pop" style="--d:3.6s">${label(262, 60, lab2, 13, '#3a2556')}</g>`;
      return { bg: 'linear-gradient(#eef4ff, #fff4f9)', svg: s };
    },

    // La Grotte aux Cristaux
    sulfur() {
      let s = ground('#8a7d70', 136);
      const vent = x => `<path d="M${x - 26} 136 L${x - 10} 104 L${x + 10} 104 L${x + 26} 136Z" fill="#9b958a"/><ellipse cx="${x}" cy="104" rx="10" ry="3.5" fill="#5c574f"/>`;
      s += vent(110) + vent(210);
      s += puffs({ n: 4, x0: 100, x1: 120, y: 92, h: 50, labels: ['H₂S'], fill: 'rgba(240,240,190,.7)', textFill: '#7a6a30' });
      s += puffs({ n: 4, x0: 200, x1: 220, y: 92, h: 50, labels: ['SO₂'], fill: 'rgba(220,215,230,.7)', textFill: '#5c574f', start: .5 });
      [[86, 126], [100, 112], [128, 118], [140, 130], [186, 124], [198, 110], [226, 116], [236, 130], [160, 132]].forEach(([x, y], i) =>
        s += `<path class="o-pop" style="--d:${f1(1 + i * .25)}s" d="M${x - 6} ${y + 6} L${x - 6} ${y - 4} L${x} ${y - 10} L${x + 6} ${y - 4} L${x + 6} ${y + 6}Z" fill="#ffe14d" stroke="#d4a800" stroke-width="1.5"/>`);
      s += sparkles(8, 80, 240, 96, 130, 2, '#fff6c4');
      s += `<g class="o-pop" style="--d:3.4s">${label(160, 30, 'du soufre jaune !', 13, '#c49a1e')}</g>`;
      return { bg: 'linear-gradient(#ffe9c8, #f3eaff)', svg: s };
    },

    silane() {
      let s = ground('#ece6f7', 140);
      s += `<path d="M60 140 L60 100 L100 100" stroke="#9aa5b5" stroke-width="8" fill="none" stroke-linejoin="round"/><rect x="40" y="70" width="40" height="70" rx="12" fill="#b9a3e8"/>${label(60, 110, 'SiH₄', 11, '#fff')}`;
      s += `<g class="o-pop" style="--d:.5s">${flame(118, 104, 1.1, '#ff7a1a', '#ffd23f')}</g>`;
      s += puffs({ n: 6, x0: 130, x1: 200, y: 86, h: 60, r: [10, 16], labels: ['SiO₂', '', 'H₂O'], fill: 'rgba(255,255,255,.9)', start: .8, textFill: '#8a7aa6' });
      for (let i = 0; i < 12; i++) s += `<circle class="o-pop" style="--d:${f1(1.2 + i * .15)}s" cx="${f1(R(150, 290))}" cy="${f1(R(128, 138))}" r="${f1(R(2, 4))}" fill="#fff" stroke="#d9d0ec"/>`;
      s += `<g class="o-pop" style="--d:3s">${label(240, 40, 'pouf ! de la silice', 12, '#8a7aa6')}</g>`;
      return { bg: 'linear-gradient(#e6f3ff, #f6f0ff)', svg: s };
    },

    tarnish() {
      let s = ground('#f1e6ff', 140);
      s += `<circle cx="160" cy="88" r="38" fill="none" stroke="#dfe5ee" stroke-width="13"/>
            <circle class="o-fade" style="--d:1s;--t:3s" cx="160" cy="88" r="38" fill="none" stroke="#4a4552" stroke-width="13"/>
            <path d="M142 40 L178 40 L186 50 L160 68 L134 50Z" fill="#bfe9ff" stroke="#fff" stroke-width="2"/>`;
      s += puffs({ n: 3, x0: 60, x1: 90, y: 100, h: 30, labels: ['H₂S'], fill: 'rgba(240,240,190,.7)', textFill: '#7a6a30' });
      s += puffs({ n: 3, x0: 230, x1: 260, y: 100, h: 30, labels: ['O₂'], fill: 'rgba(255,200,210,.6)', textFill: '#ff4f6d', start: .6 });
      s += `<g class="o-pop" style="--d:4.2s"><g class="i-sway">${label(236, 52, '🧽', 26)}</g></g>`;
      s += `<g class="o-pop" style="--d:4.2s">${label(160, 152, 'Ag₂S : un coup de chiffon et ça brille !', 11, '#6b5a8a')}</g>`;
      return { bg: 'linear-gradient(#f6f0ff, #fff0f8)', svg: s };
    },

    thermite() {
      let s = ground('#6d6a7a', 132);
      s += `<rect x="20" y="126" width="280" height="8" fill="#9aa5b5"/><rect x="20" y="128" width="280" height="2" fill="#dfe5ee"/>`;
      s += `<path d="M130 52 L190 52 L178 100 L142 100Z" fill="#b5541c" stroke="#7a3a1e" stroke-width="3"/>${label(160, 76, 'Al + Fe₂O₃', 10, '#fff')}`;
      s += `<path class="o-draw" style="--d:1s;--t:1.2s" pathLength="100" d="M160 100 L160 124" stroke="#ffb703" stroke-width="10" stroke-linecap="round"/>`;
      s += `<rect class="o-grow" style="--d:2s;--t:1.2s" x="140" y="118" width="40" height="10" rx="4" fill="#ffd23f"/>`;
      for (let i = 0; i < 18; i++) {
        const a = R(-Math.PI, 0), d = R(20, 60);
        s += `<circle class="o-pop" style="--d:${f1(.8 + R(0, 2))}s" cx="${f1(160 + Math.cos(a) * d * 1.6)}" cy="${f1(56 + Math.sin(a) * d)}" r="${f1(R(1.5, 3))}" fill="${['#fff6c4', '#ffb703', '#fff'][i % 3]}"/>`;
      }
      s += `<g class="o-pop" style="--d:3.2s">${label(250, 112, 'fer fondu !', 12, '#ffd23f')}</g>`;
      return { bg: 'linear-gradient(#2d1b4e, #7a4a8a)', svg: s };
    },

    pyrite() {
      let s = ground('#5b4a6e', 140);
      const cube = (x, y, k, cls = '') => `<g class="${cls}" transform="translate(${x} ${y}) scale(${k})"><path d="M-14 -7 L0 -14 L14 -7 L0 0Z" fill="#ffe98a"/><path d="M-14 -7 L0 0 L0 16 L-14 9Z" fill="#e6c13a"/><path d="M0 0 L14 -7 L14 9 L0 16Z" fill="#c49a1e"/></g>`;
      s += `<path d="M90 140 L104 40 L216 40 L230 140Z" fill="#6d5a8a"/><rect class="i-glow-fill" x="122" y="70" width="76" height="56" rx="8" fill="#ff7a1a"/>`;
      s += cube(146, 104, 1, 'o-shrink') + cube(172, 110, .8, 'o-shrink');
      s += puffs({ n: 5, x0: 130, x1: 190, y: 36, h: 32, r: [10, 13], labels: ['SO₂'], fill: 'rgba(240,235,200,.7)', textFill: '#5c574f', start: .8 });
      s += cube(46, 120, 1.4) + label(46, 152, 'or des fous ?', 10, '#ffe98a') + sparkles(4, 26, 66, 92, 130, 0, '#fff6c4');
      s += `<g class="o-pop" style="--d:2.4s"><path d="M252 136 Q270 116 288 136Z" fill="#b5541c"/>${label(270, 152, 'Fe₂O₃', 11, '#ffb27d')}</g>`;
      return { bg: 'linear-gradient(#2d1b4e, #6a4a7e)', svg: s };
    },

    // Le Labo : un bécher générique (chauffé ou non) où l'on voit ce qui se passe
    lab({ c1 = 'rgba(200,235,255,.6)', c2 = null, heat = false, flame: fc = '#ff9f1c', fx = null, gas = '', smoke = null, solid = null, c2s = null, metal = null, coat = null, bubbles: bub = false, tag = '', bg = 'linear-gradient(#f3eaff, #e6f3ff)' }) {
      const y = heat ? 124 : 145, h = heat ? 92 : 105;
      const b = beaker({ x: 110, y, w: 100, h, c1, c2, t: 4, start: .6 });
      let s = '';
      if (heat) {
        s += `<rect x="146" y="${y + 18}" width="28" height="18" rx="4" fill="#8fa6c2"/><rect x="100" y="${y + 2}" width="120" height="5" rx="2" fill="#9aa5b5"/>`;
        s += flame(152, y + 18, .7, fc, '#fff6c4') + flame(168, y + 18, .7, fc, '#fff6c4', .2);
      }
      s += b.liquid;
      if (solid) {
        s += `<path d="M126 ${y - 4} Q160 ${y - 22} 194 ${y - 4}Z" fill="${solid}" stroke="rgba(0,0,0,.12)"/>`;
        if (c2s) s += `<path class="o-fade" style="--d:1.2s;--t:3s" d="M126 ${y - 4} Q160 ${y - 22} 194 ${y - 4}Z" fill="${c2s}"/>`;
      }
      if (metal) {
        s += `<rect class="o-slide" style="--fy:-110px;--d:.1s" x="148" y="${y - h + 14}" width="24" height="${h - 22}" rx="3" fill="${metal}" stroke="rgba(0,0,0,.15)"/>`;
        if (coat) s += `<rect class="o-fade" style="--d:1s;--t:3s" x="147" y="${y - h + 14}" width="26" height="${h - 22}" rx="3" fill="${coat}"/>`;
      }
      if (bub || gas) s += bubbles({ n: 14, x0: 124, x1: 196, y: y - 8, h: h * .55, start: .8, dur: [1, 1.8] });
      if (fx === 'spark') s += sparkles(12, 110, 210, y - h, y - 10, .5, '#fff6c4') + `<g class="o-pop" style="--d:.6s">${label(70, 60, 'Fssst !', 14, '#8b5cf6')}</g>`;
      if (fx === 'fire') s += flame(160, y - h * .55, 1.1, '#ff9f1c', '#fff6c4', .3);
      if (fx === 'glow') s += `<circle class="i-pulse" cx="160" cy="${y - 14}" r="30" fill="rgba(255,120,40,.35)"/>`;
      if (fx === 'drop') s += pipette(160, y - h - 4, '#ff6fb5') + falling({ n: 2, x0: 160, x1: 160, y: y - h + 2, h: 30, dur: [.9, 1.1], shape: drop('#ffd1dc') });
      if (smoke) s += puffs({ n: 6, x0: 130, x1: 190, y: y - h + 10, h: 40, r: [10, 15], fill: smoke === '#ffffff' ? 'rgba(255,255,255,.85)' : smoke + 'aa', start: .9 });
      if (gas) s += puffs({ n: 3, x0: 140, x1: 180, y: y - h + 4, h: 32, r: [10, 12], fill: 'rgba(255,255,255,.8)', labels: [gas], start: 1.2 });
      s += b.glass;
      s += label(60, 86, '🧪', 30);
      if (tag) s += `<g class="o-pop" style="--d:2.6s"><rect x="${f1(262 - tag.length * 4.2 - 10)}" y="62" width="${f1(tag.length * 8.4 + 20)}" height="30" rx="15" fill="#fff" stroke="#ff6fb5" stroke-width="2"/>${label(262, 82, tag, 14, '#8b5cf6')}</g>`;
      s += `<g class="o-pop" style="--d:3s">${sparkles(5, 230, 300, 30, 120, 3)}</g>`;
      return { bg, svg: s };
    },

    tooth() {
      let s = '';
      s += `<g class="i-sway" style="--d:.3s"><path d="M40 120 L90 70" stroke="#fff" stroke-width="10" stroke-linecap="round"/>
            <circle cx="36" cy="118" r="7" fill="#fff"/><circle cx="44" cy="126" r="7" fill="#fff"/><circle cx="86" cy="66" r="7" fill="#fff"/><circle cx="94" cy="74" r="7" fill="#fff"/></g>`;
      s += `<g class="i-bob"><path d="M130 40 Q160 28 190 40 Q208 60 196 92 L188 130 Q183 142 177 128 L170 102 Q160 96 150 102 L143 128 Q137 142 132 130 L124 92 Q112 60 130 40Z" fill="#fff" stroke="#cfe0ee" stroke-width="3"/>
            <ellipse cx="148" cy="66" rx="3.5" ry="5" fill="#3a1d4d"/><ellipse cx="172" cy="66" rx="3.5" ry="5" fill="#3a1d4d"/>
            <path d="M150 80 Q160 88 170 80" stroke="#3a1d4d" stroke-width="2.5" fill="none" stroke-linecap="round"/>
            <circle cx="142" cy="78" r="4" fill="#ff9ec0" opacity=".6"/><circle cx="178" cy="78" r="4" fill="#ff9ec0" opacity=".6"/></g>`;
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4, c = i % 2 ? '#ffb703' : '#a8e05f';
        s += `<circle class="i-gather" style="${st({ dx: f1(Math.cos(a) * 90) + 'px', dy: f1(Math.sin(a) * 60) + 'px', d: f1(i * .3) + 's' })}" cx="160" cy="80" r="5" fill="${c}"/>`;
      }
      s += sparkles(8, 110, 220, 25, 140, .3, '#ffffff');
      s += label(262, 120, 'Ca₃(PO₄)₂', 12, '#2f8f6a');
      return { bg: 'linear-gradient(#d8fff0, #e6f3ff)', svg: s };
    },
  };

  function render(spec) {
    if (!spec || !SCENES[spec.type]) return '';
    const { bg, svg } = SCENES[spec.type](spec);
    return `<div class="scene" style="background:${bg}" title="Clique pour rejouer l'animation">
      <svg viewBox="0 0 320 160" font-family="Fredoka, sans-serif" aria-hidden="true">${svg}</svg></div>`;
  }

  window.Scenes = { render, types: Object.keys(SCENES), kit: { bubbles, puffs, flame, sparkles, label } };
})();
