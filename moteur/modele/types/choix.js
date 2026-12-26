/* Type « choix » : une question, plusieurs réponses. On en touche une, puis ✓.
   { id, type: 'choix', name, texte, choix: […], ok: <indice>, indices: […], rappel: { t, x, h }, fact } */
window.TYPES.choix = ({ $, $$, Sound, shake, etat }) => {
  const boutons = () => $$('#exercice .achoice');
  const choisi = () => $('#exercice .achoice.picked');

  function choisir(btn) {
    if (etat().busy) return;
    Sound.init();
    if (choisi()) choisi().classList.remove('picked');
    btn.classList.add('picked');
    Sound.pop(3);
    $('#check-btn').classList.add('ready');
  }

  return {
    icone: '💎',
    label: () => '💎 Choisis la réponse',
    build(zone, q) {
      zone.innerHTML = `<div class="choix-texte">${q.texte}</div>
        <div class="choix-liste">${q.choix.map(c => `<button class="btn achoice">${c}</button>`).join('')}</div>`;
      boutons().forEach(b => b.addEventListener('click', () => choisir(b)));
    },
    check() {
      const btn = choisi(), { q } = etat();
      if (!btn) return { ok: false, neutre: true, msg: 'Choisis d\'abord une réponse, puis touche <b>✓</b>.' };
      const ok = boutons().indexOf(btn) === q.ok;
      btn.classList.remove('picked');
      btn.classList.add(ok ? 'right' : 'wrong');
      $('#check-btn').classList.remove('ready');
      if (!ok) { btn.disabled = true; shake(btn); }
      return { ok, msg: ok ? 'Oui, c\'est la bonne réponse ! 🎉' : 'Pas tout à fait ! Essaie une autre réponse.' };
    },
    rappel: q => q.rappel,
    hint: step => { const { indices } = etat().q; return indices[Math.min(step, indices.length - 1)]; },
    winText: q => `Réponse : <span class="c">${q.choix[q.ok]}</span>`,
    winScene: q => `<div class="scene choix-scene"><span>${q.texte}</span><b>💎 ${q.choix[q.ok]}</b></div>`,
    tuto: [['#exercice', 'Lis la question, puis touche la <b>bonne réponse</b>.']],
    verifie(q) {
      if (!Array.isArray(q.choix) || q.choix.length < 2) return 'il faut au moins deux choix';
      if (new Set(q.choix.map(String)).size < q.choix.length) return 'choix en double';
      if (!Number.isInteger(q.ok) || q.ok < 0 || q.ok >= q.choix.length) return 'la bonne réponse est hors des choix';
      if (!q.rappel || !q.indices || !q.indices.length) return 'il manque le rappel ou un indice';
      return null;
    },
  };
};
