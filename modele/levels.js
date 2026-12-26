/* Les îles et leurs questions.
   L'identifiant d'une île, d'une étape ou d'une question est PERMANENT : la progression est rangée dessous.
   On peut déplacer ou ajouter, mais jamais changer ni réutiliser un identifiant publié.
   La forme d'une question dépend de son type : voir le fichier du type dans types/. */
(() => {
  'use strict';

  const QUESTIONS = [
    { id: 'plage-01', type: 'choix', name: 'Les doigts', texte: 'Combien de doigts sur une main ?', choix: ['4', '5', '6'], ok: 1,
      indices: ['Compte-les un par un.'], rappel: { t: '✋ Compter', h: ['On touche chaque doigt une seule fois.'] },
      fact: 'Le pouce est le seul doigt qui n\'a que deux os.' },
    { id: 'plage-02', type: 'choix', name: 'Les pattes', texte: 'Combien de pattes a une araignée ?', choix: ['6', '8', '10'], ok: 1,
      indices: ['C\'est plus qu\'un insecte, qui en a 6.'], rappel: { t: '🕷️ Les araignées', h: ['Les araignées ne sont pas des insectes.'] },
      fact: 'Les araignées ont aussi souvent 8 yeux.' },
    { id: 'plage-03', type: 'choix', name: 'Le boss de la plage', texte: 'Combien font 7 + 5 ?', choix: ['11', '12', '13'], ok: 1,
      indices: ['7 + 3 = 10, et il reste 2.'], rappel: { t: '➕ Passer la dizaine', h: ['On complète jusqu\'à 10, puis on ajoute le reste.'] },
      fact: 'On compte en base 10 parce qu\'on a 10 doigts.' },
    { id: 'foret-01', type: 'choix', name: 'Les saisons', texte: 'Combien y a-t-il de saisons ?', choix: ['2', '4', '12'], ok: 1,
      indices: ['Printemps, été…'], rappel: { t: '🍂 L\'année', h: ['Une année a 12 mois et 4 saisons.'] },
      fact: 'Les saisons viennent de l\'inclinaison de la Terre.' },
  ];

  const ISLANDS = [
    { id: 'plage', name: 'La Plage', short: 'Plage', emoji: '🏖️', color: '#3fb5ff', land: '#8fe08a', bossTime: 60,
      about: 'Une première île pour s\'échauffer.', stages: { debut: ['plage-01', 'plage-02', 'plage-03'] } },
    { id: 'foret', name: 'La Forêt', short: 'Forêt', emoji: '🌲', color: '#2f9e55', land: '#9fcf86', after: 'plage-debut',
      about: 'Elle sort des nuages quand la plage est finie.', stages: { debut: ['foret-01'] } },
  ];
  const STAGES = { debut: ['🌱', 'Le début'] };

  const LEVELS = [];
  ISLANDS.forEach(isl => {
    isl.levels = [];
    Object.entries(STAGES).forEach(([stage, [icon, title]]) => {
      const questions = (isl.stages[stage] || []).map(id => QUESTIONS.find(q => q.id === id) || console.error('Question absente : ' + id)).filter(Boolean);
      if (!questions.length) return;
      isl.levels.push(LEVELS.length);
      // bossTime > 0 : la dernière question de l'étape est un boss chronométré
      LEVELS.push({ id: isl.id + '-' + stage, icon, title, island: isl, color: isl.color, questions, bossTime: isl.bossTime || 0 });
    });
  });

  Object.assign(window, { QUESTIONS, LEVELS, ISLANDS });
})();
