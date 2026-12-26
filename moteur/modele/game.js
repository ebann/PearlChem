/* Le jeu : son thème, ses textes, sa mascotte, ses décors. Tout le reste est dans le moteur (moteur/, voir MOTEUR.md). */
(() => {
  'use strict';
  const { loop, sparkle, tree } = Archipel.svg;

  // la mascotte : une bulle ronde. face(mood) dessine les yeux et la bouche pour normal, happy, sad, oh.
  const MOUTH = { normal: 'M42 66 Q50 74 58 66', happy: 'M38 63 Q50 82 62 63 Z', sad: 'M42 71 Q50 64 58 71', oh: 'M46 68 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0' };
  const face = mood => `<ellipse cx="38" cy="52" rx="5" ry="7" fill="#3a2556"/><ellipse cx="62" cy="52" rx="5" ry="7" fill="#3a2556"/>
    <circle cx="40" cy="49" r="2" fill="#fff"/><circle cx="64" cy="49" r="2" fill="#fff"/>
    <path d="${MOUTH[mood] || MOUTH.normal}" stroke="#3a2556" stroke-width="3" fill="${mood === 'happy' ? '#3a2556' : 'none'}" stroke-linecap="round"/>`;
  const mascot = (mood = 'normal', { uid = '' } = {}) => `<defs><radialGradient id="mascotG${uid}" cx="35%" cy="30%" r="75%">
      <stop offset="0" stop-color="#f0fbff"/><stop offset=".5" stop-color="#7fd3ff"/><stop offset="1" stop-color="#2b8fd6"/></radialGradient></defs>
    <ellipse cx="50" cy="95" rx="24" ry="4" fill="rgba(40,80,120,.2)"/>
    <g class="m-body"><circle cx="50" cy="52" r="38" fill="url(#mascotG${uid})"/>
      <ellipse cx="35" cy="33" rx="12" ry="7" fill="#fff" opacity=".75" transform="rotate(-30 35 33)"/>
      <g class="m-face">${face(mood)}</g></g>`;

  // le dessin au centre de chaque île (coordonnées autour de 0,0)
  const DECOR = {
    plage: () => `<ellipse cx="0" cy="30" rx="50" ry="12" fill="#ffe7a3"/>${tree(-30, 20, .9, 0)}
      <circle cx="28" cy="-10" r="16" fill="#ffd23f">${loop('r', '16;18;16', 3)}</circle>${sparkle(10, -30, 0)}`,
    foret: () => `${tree(-26, 26, 1, 0)}${tree(0, 14, 1.2, .5)}${tree(26, 28, .9, 1)}${sparkle(-6, -36, .4)}`,
  };

  const A = Archipel.create({
    saveKey: 'monarchipel.v1',     // ne jamais changer une fois publié
    islands: window.ISLANDS,
    levels: window.LEVELS,
    theme: {
      map: {
        wide: { w: 1000, h: 640, R: 90, pos: { plage: [300, 420], foret: [680, 220] } },
        tall: { w: 600, h: 1100, R: 100, pos: { plage: [200, 820], foret: [400, 330] } },
        links: [['plage', 'foret']],
        extra: {
          wide: { compass: [945, 590], whale: [95, 80], islets: [[40, 605, 18]] },
          tall: { compass: [545, 1040], whale: [110, 110], islets: [[570, 660, 14]] },
        },
      },
      decor: DECOR,
      pathDeco: { plage: ['🐚', '🦀', '🌴', '⛱️'], foret: ['🍄', '🦔', '🌰', '🐿️'] },
      coin: '★',
      star: on => `<i class="${on ? 'on' : ''}">★</i>`,
      mascot, face,
      marker: '<circle r="15" fill="#7fd3ff" stroke="#fff" stroke-width="2"/><ellipse cx="-5" cy="-1" rx="2" ry="3" fill="#3a2556"/><ellipse cx="5" cy="-1" rx="2" ry="3" fill="#3a2556"/>',
      pion: '<i class="st-pion"><b></b></i>',
      tutoMascot: `<svg viewBox="0 0 100 100" width="56" height="56">${mascot('happy', { uid: 'T' })}</svg>`,
      colors: { fx: ['#ff6fb5', '#8b5cf6', '#3fb5ff', '#ffd23f'], deco: ['#ff6fb5', '#7fd3ff', '#ffd23f', '#8fe08a'], compass: ['#8b5cf6', '#2b6cb0'] },
      texts: {
        hello: name => name ? `Bonjour <b>${name}</b> ! Touche une île pour l'explorer.` : 'Touche une île pour l\'explorer !',
        welcome: ['Coucou ! Moi, c\'est <b>Bulle</b> 👋', 'Ensemble, on va explorer l\'<b>archipel</b>, île après île.'],
        welcomeAsk: 'Enchantée ! 💙',
        fogged: '☁️ à découvrir',
        bossStone: null,
        start: 'À toi de jouer !',
        bossIntro: '👑 <b>Le boss de l\'île !</b>',
        bossLeft: s => `👑 BOSS · gagne la couronne : ${s} s`,
        bossLate: '⏳ Temps écoulé… finis tranquillement, pas de défaite !',
        crownTitle: 'Boss vaincu ! 👑',
        solved: 'Bravo ! 🎉',
        tutoBasics: ['#hint-btn|#check-btn', 'Perdu·e ? <b>💡</b> te fait un rappel. Et <b>✓</b> valide ta réponse.'],
        rappel: '📖 Un petit rappel, puis à toi !',
        nudge: st => st.wrong >= 2 && !st.hintUsed ? ' Le bouton 💡 peut t\'aider.' : '',
        hintCost: () => '−★',
        hintTitle: () => 'Indice (−1 étoile)',
        backTitle: 'Retour à l\'île',
        newRegion: '☀️ Nouvelle île découverte !',
        regionWaits: 'Les nuages se sont envolés : elle t\'attend sur la carte 🗺️',
      },
    },
    hooks: {
      // le coffret du modèle est vide : un jeu y range ses découvertes (voir hooks.solved dans MOTEUR.md)
      coffret() {
        document.querySelector('#coffret-grid').innerHTML = '<p>Rien ici pour l\'instant.</p>';
        document.querySelector('#coffret-modal').hidden = false;
      },
    },
  });
  A.boot();
})();
