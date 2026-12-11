/* PearlChem — les questions.
   Le 1er argument ('a1', 'b3'…) est l'identifiant PERMANENT de la question : la progression
   des joueurs est rangée dessous. On peut déplacer une question ou en ajouter, mais jamais
   changer ni réutiliser un identifiant déjà publié (idem pour l'id d'un niveau). Voir README.
   Équation : r = réactifs, p = produits, sol = coefficients solution, start = départ (sinon tout à 1).
   Construction : atoms = [élément, x, y], bonds = [atome, atome, nombre de fils].
   "X^2+" => ion de charge +2 (mode expert). */
(() => {
  'use strict';
  const eq = (id, name, r, p, sol, scene, fact, extra = {}) => ({ id, type: 'eq', name, r, p, sol, scene, fact, ...extra });
  const build = (id, formula, name, clue, atoms, bonds, fact) => ({ id, type: 'build', formula, name, clue, atoms, bonds, fact });

  /* ---------- Niveau 1 ---------- */
  const L1 = [
    eq('a1', 'Le feu de barbecue', ['C', 'O2'], ['CO2'], [1, 1, 1], { type: 'bbq' },
      'Quand le charbon de bois brûle, chaque atome de carbone s\'accroche à deux atomes d\'oxygène de l\'air : ça donne du dioxyde de carbone (CO₂).'),
    eq('a2', 'L\'eau des fusées', ['H2', 'O2'], ['H2O'], [2, 1, 2], { type: 'rocket' },
      'Certaines fusées brûlent de l\'hydrogène avec de l\'oxygène. Ce qui sort des moteurs ? De la vapeur d\'eau !'),
    build('a3', 'O2', 'Dioxygène', 'Tes poumons le cherchent à chaque inspiration.',
      [['O', -.6, 0], ['O', .6, 0]], [[0, 1, 2]],
      'Le dioxygène voyage toujours par deux : les deux oxygènes se tiennent avec leurs deux mains.'),
    eq('a4', 'Le sel de cuisine', ['Na', 'Cl2'], ['NaCl'], [2, 1, 2], { type: 'salt' },
      'Le sodium est un métal qui explose dans l\'eau, le chlore un gaz toxique… et ensemble ils font le sel qu\'on met sur les frites !'),
    eq('a5', 'Le flash du photographe', ['Mg', 'O2'], ['MgO'], [2, 1, 2], { type: 'flash' },
      'Le magnésium brûle avec une lumière blanche éblouissante. Les premiers flashs d\'appareil photo l\'utilisaient !'),
    build('a6', 'H2O', 'Eau', 'Elle remplit les océans, les nuages et ton verre.',
      [['O', 0, 0], ['H', -1, .65], ['H', 1, .65]], [[0, 1, 1], [0, 2, 1]],
      'Une molécule d\'eau est pliée comme un boomerang : l\'oxygène au sommet et un hydrogène de chaque côté.'),
    eq('a7', 'L\'engrais des plantes', ['N2', 'H2'], ['NH3'], [1, 3, 2], { type: 'plant' },
      'L\'ammoniac (NH₃) sert à fabriquer des engrais. Cette réaction aide à nourrir près de la moitié des humains sur Terre !'),
    eq('a8', 'Le magnésium pétillant', ['Mg', 'HCl'], ['MgCl2', 'H2'], [1, 2, 1, 1], { type: 'fizz', metal: '#ff77c8', acid: 'HCl' },
      'Plonge un ruban de magnésium dans de l\'acide chlorhydrique : il se couvre de petites bulles. Ce sont des bulles de dihydrogène (H₂) !'),
    build('a9', 'CO2', 'Dioxyde de carbone', 'C\'est lui qui fait les bulles des sodas.',
      [['C', 0, 0], ['O', -1.2, 0], ['O', 1.2, 0]], [[0, 1, 2], [0, 2, 2]],
      'Le carbone a 4 « mains » : il en donne 2 à chaque oxygène. Ce sont des doubles liaisons !'),
    eq('a10', 'La flamme bleue', ['CH4', 'O2'], ['CO2', 'H2O'], [1, 2, 1, 2], { type: 'stove' },
      'Le méthane (CH₄), c\'est le gaz de la cuisinière. Sa jolie flamme bleue produit du CO₂ et de la vapeur d\'eau.'),
  ];

  /* ---------- Niveau 2 ---------- */
  const L2 = [
    eq('b1', 'Le bouclier d\'aluminium', ['Al', 'O2'], ['Al2O3'], [4, 3, 2], { type: 'shield' },
      'L\'aluminium se couvre tout seul d\'une couche très fine d\'oxyde (Al₂O₃) qui le protège. C\'est pour ça que les canettes ne rouillent pas !'),
    eq('b2', 'La rouille', ['Fe', 'O2'], ['Fe2O3'], [4, 3, 2], { type: 'rust' },
      'La rouille, c\'est du fer qui s\'est combiné avec l\'oxygène de l\'air (avec l\'aide de l\'humidité). Lentement… mais sûrement !'),
    build('b3', 'N2', 'Diazote', 'Le gaz le plus présent dans l\'air.',
      [['N', -.6, 0], ['N', .6, 0]], [[0, 1, 3]],
      'Les deux azotes se tiennent avec leurs trois mains : cette triple liaison est très difficile à casser !'),
    eq('b4', 'La mousse sur le bobo', ['H2O2'], ['H2O', 'O2'], [2, 2, 1], { type: 'fizz', metal: '#ffb4a2', acid: 'H₂O₂', gas: 'O₂' },
      'Sur une petite blessure, l\'eau oxygénée mousse : elle se transforme en eau et en bulles de dioxygène.'),
    eq('b5', 'Le volcan de cuisine', ['NaHCO3', 'CH3COOH'], ['CH3COONa', 'CO2', 'H2O'], [1, 1, 1, 1, 1], { type: 'volcano' },
      'Bicarbonate + vinaigre = mousse géante ! Les bulles sont du CO₂ : c\'est le célèbre « volcan » des fêtes de la science.',
      { start: [2, 1, 1, 3, 1], note: 'Oh ! Quelqu\'un a mis le bazar dans les nombres… remets de l\'ordre !' }),
    build('b6', 'NH3', 'Ammoniac', 'Son odeur pique le nez ; on en fait des engrais.',
      [['N', 0, 0], ['H', -1.05, .2], ['H', 1.05, .2], ['H', 0, 1.1]], [[0, 1, 1], [0, 2, 1], [0, 3, 1]],
      'L\'azote a 3 « mains » : il peut tenir exactement 3 hydrogènes.'),
    eq('b7', 'Le test du géologue', ['CaCO3', 'HCl'], ['CaCl2', 'CO2', 'H2O'], [1, 2, 1, 1, 1], { type: 'rock' },
      'Les géologues versent une goutte d\'acide sur une roche : si elle fait des bulles, c\'est du calcaire (CaCO₃) !'),
    eq('b8', 'Le détartrant', ['CaCO3', 'CH3COOH'], ['Ca', 'CH3COO', 'CO2', 'H2O'], [1, 2, 1, 2, 1, 1], { type: 'kettle' },
      'Le vinaigre dissout le calcaire : c\'est pour ça qu\'on l\'utilise pour détartrer les bouilloires et les robinets.'),
    build('b9', 'CH4', 'Méthane', 'Le gaz de la cuisinière… et des pets de vache !',
      [['C', 0, 0], ['H', 0, -1], ['H', 1, 0], ['H', 0, 1], ['H', -1, 0]], [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
      'Le carbone a 4 « mains » : avec 4 hydrogènes, toutes sont occupées.'),
    eq('b10', 'L\'aluminium dans l\'acide', ['Al', 'HCl'], ['AlCl3', 'H2'], [2, 6, 2, 3], { type: 'fizz', metal: '#b8c4d6', acid: 'HCl', fast: true },
      'Dans l\'acide, l\'aluminium disparaît en libérant beaucoup de dihydrogène. Attention : ce gaz est très inflammable !'),
  ];

  /* ---------- Niveau 3 ---------- */
  const L3 = [
    eq('c1', 'Le haut fourneau', ['Fe2O3', 'C'], ['Fe', 'CO2'], [2, 3, 4, 3], { type: 'furnace' },
      'Dans un haut fourneau, le carbone « vole » l\'oxygène du minerai de fer. Il reste du fer pur pour fabriquer l\'acier.'),
    eq('c2', 'La pâte qui lève', ['C6H12O6'], ['C2H5OH', 'CO2'], [1, 2, 2], { type: 'bread' },
      'Les levures mangent du sucre et rejettent du CO₂ : ce sont ces bulles qui font gonfler le pain. L\'alcool s\'évapore à la cuisson.'),
    build('c3', 'H2O2', 'Eau oxygénée', 'Elle désinfecte et mousse sur les petites blessures.',
      [['H', -1.55, .75], ['O', -.55, 0], ['O', .55, 0], ['H', 1.55, -.75]], [[0, 1, 1], [1, 2, 1], [2, 3, 1]],
      'C\'est de l\'eau avec un oxygène en plus : les deux oxygènes se tiennent au milieu.'),
    eq('c4', 'Le barbecue au gaz', ['C3H8', 'O2'], ['CO2', 'H2O'], [1, 5, 3, 4], { type: 'bbq', gas: true },
      'Le propane (C₃H₈) est le gaz des bouteilles de camping et des barbecues à gaz.'),
    eq('c5', 'La photosynthèse', ['CO2', 'H2O'], ['C6H12O6', 'O2'], [6, 6, 1, 6], { type: 'plant', photo: true },
      'Avec la lumière du Soleil, les plantes fabriquent du sucre et rejettent l\'oxygène que tu respires. Merci les feuilles !'),
    build('c6', 'C2H4', 'Éthylène', 'Un gaz qui fait mûrir les fruits.',
      [['C', -.6, 0], ['C', .6, 0], ['H', -1.4, -.85], ['H', -1.4, .85], ['H', 1.4, -.85], ['H', 1.4, .85]], [[0, 1, 2], [0, 2, 1], [0, 3, 1], [1, 4, 1], [1, 5, 1]],
      'Une banane mûre dégage de l\'éthylène : pose-la à côté d\'un avocat dur et il mûrira plus vite !'),
    eq('c7', 'La lampe à alcool', ['C2H5OH', 'O2'], ['CO2', 'H2O'], [1, 3, 2, 3], { type: 'stove', fuel: 'C₂H₅OH' },
      'L\'éthanol brûle avec une flamme presque invisible. Certaines voitures roulent avec !'),
    eq('c8', 'La respiration', ['C6H12O6', 'O2'], ['CO2', 'H2O'], [1, 6, 6, 6], { type: 'breath' },
      'Tes cellules brûlent du glucose avec l\'oxygène que tu respires. C\'est ce qui te donne ton énergie… et le CO₂ que tu expires !'),
    build('c9', 'C2H6', 'Éthane', 'Un gaz cousin du méthane, avec deux carbones.',
      [['C', -.55, 0], ['C', .55, 0], ['H', -1.6, 0], ['H', -.55, -1.05], ['H', -.55, 1.05], ['H', 1.6, 0], ['H', .55, -1.05], ['H', .55, 1.05]],
      [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1], [1, 5, 1], [1, 6, 1], [1, 7, 1]],
      'Deux carbones se donnent la main, et les 6 mains restantes tiennent des hydrogènes.'),
    eq('c10', 'Le défi de l\'éthane', ['C2H6', 'O2'], ['CO2', 'H2O'], [2, 7, 4, 6], { type: 'stove', fuel: 'C₂H₆' },
      'Bravo, c\'était la plus difficile ! Astuce de pro : quand on bloque sur un nombre impair, on double tout.'),
  ];

  /* ---------- Mode Expert : les ions ---------- */
  const X = [
    eq('x1', 'Bulles électriques', ['Mg', 'H^+'], ['Mg^2+', 'H2'], [1, 2, 1, 1], { type: 'fizz', metal: '#ff77c8', acid: 'H⁺' },
      'Dans un acide, ce sont les ions H⁺ qui attaquent le métal. Le magnésium perd 2 électrons et devient l\'ion Mg²⁺.'),
    eq('x2', 'L\'arbre d\'argent', ['Ag^+', 'Cu'], ['Ag', 'Cu^2+'], [2, 1, 2, 1], { type: 'silverTree' },
      'Un fil de cuivre dans une solution d\'ions argent se couvre de cristaux d\'argent brillants, et la solution devient bleue !'),
    eq('x3', 'La pluie d\'or', ['Pb^2+', 'I^-'], ['PbI2'], [1, 2, 1], { type: 'goldenRain' },
      'Quand on mélange ces ions, de minuscules paillettes jaunes d\'iodure de plomb se forment : les chimistes appellent ça « la pluie d\'or ».'),
    eq('x4', 'La rouille liquide', ['Fe^3+', 'OH^-'], ['Fe(OH)3'], [1, 3, 1], { type: 'precipitate' },
      'L\'hydroxyde de fer Fe(OH)₃ forme un dépôt couleur rouille. Les chimistes l\'utilisent pour reconnaître les ions fer.'),
    eq('x5', 'Le calcaire attaqué', ['CaCO3', 'H^+'], ['Ca^2+', 'CO2', 'H2O'], [1, 2, 1, 1, 1], { type: 'rock', rain: true },
      'Les pluies acides contiennent des ions H⁺ qui abîment lentement les statues en marbre (du calcaire !).'),
    eq('x6', 'Le détartrant expert', ['CaCO3', 'CH3COOH'], ['Ca^2+', 'CH3COO^-', 'CO2', 'H2O'], [1, 2, 1, 2, 1, 1], { type: 'kettle' },
      'Voilà la vraie version : le calcium devient l\'ion Ca²⁺ et chaque CH₃COO emporte une charge −. Deux charges − compensent la charge 2+.'),
    eq('x7', 'Le cuivre caché', ['Al', 'Cu^2+'], ['Al^3+', 'Cu'], [2, 3, 2, 3], { type: 'deposit', c1: 'rgba(90,170,255,.85)', c2: 'rgba(230,242,255,.8)', metal: '#b8c4d6', coat: '#e0703a', lab1: 'Cu²⁺ 💙', lab2: 'Cu !' },
      'Une feuille d\'aluminium dans une solution bleue d\'ions cuivre se couvre de cuivre rouge-orangé, et le bleu disparaît.'),
    eq('x8', 'Les os et les dents', ['Ca^2+', 'PO4^3-'], ['Ca3(PO4)2'], [3, 2, 1], { type: 'tooth' },
      'Le phosphate de calcium est le minéral principal de tes os et de tes dents !'),
    eq('x9', 'L\'aluminium ionique', ['Al', 'H^+'], ['Al^3+', 'H2'], [2, 6, 2, 3], { type: 'fizz', metal: '#b8c4d6', acid: 'H⁺', fast: true },
      'Chaque atome d\'aluminium perd 3 électrons. Il faut donc beaucoup d\'ions H⁺ pour les récupérer !'),
    eq('x10', 'Le grand défi des ions', ['Zn', 'Fe^3+'], ['Zn^2+', 'Fe'], [3, 2, 3, 2], { type: 'deposit', c1: 'rgba(255,190,90,.85)', c2: 'rgba(230,242,255,.8)', metal: '#5fd0d6', coat: '#4a4a5e', lab1: 'Fe³⁺', lab2: 'Fe !' },
      'Champion·ne ! Les charges 2+ et 3+ se rejoignent à 6 : 3 × 2 = 2 × 3. C\'est le plus petit multiple commun.'),
  ];

  /* ---------- Défis bonus (depuis le coffret) ---------- */
  const BONUS = [
    build('z1', 'C2H5OH', 'Éthanol', 'On le trouve dans le gel désinfectant pour les mains.',
      [['C', -1.05, 0], ['C', 0, 0], ['O', 1.05, 0], ['H', 2, .55], ['H', -2.05, 0], ['H', -1.05, -1.05], ['H', -1.05, 1.05], ['H', 0, -1.05], ['H', 0, 1.05]],
      [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 4, 1], [0, 5, 1], [0, 6, 1], [1, 7, 1], [1, 8, 1]],
      'L\'éthanol, c\'est un éthane où un petit groupe O–H a remplacé un hydrogène.'),
    build('z2', 'CH3COOH', 'Acide acétique', 'C\'est lui qui donne son goût piquant au vinaigre.',
      [['C', -.85, 0], ['C', .25, 0], ['O', .25, -1.15], ['O', 1.3, 0], ['H', 2.15, .65], ['H', -1.9, 0], ['H', -.85, -1.05], ['H', -.85, 1.05]],
      [[0, 1, 1], [1, 2, 2], [1, 3, 1], [3, 4, 1], [0, 5, 1], [0, 6, 1], [0, 7, 1]],
      'Le vinaigre de cuisine contient environ 5 à 8 % de cette molécule, le reste c\'est surtout de l\'eau.'),
    build('z3', 'C3H8', 'Propane', 'Le gaz des bouteilles de camping.',
      [['C', -1.05, 0], ['C', 0, 0], ['C', 1.05, 0], ['H', -2.05, 0], ['H', -1.05, -1.05], ['H', -1.05, 1.05], ['H', 0, -1.05], ['H', 0, 1.05], ['H', 1.05, -1.05], ['H', 1.05, 1.05], ['H', 2.05, 0]],
      [[0, 1, 1], [1, 2, 1], [0, 3, 1], [0, 4, 1], [0, 5, 1], [1, 6, 1], [1, 7, 1], [2, 8, 1], [2, 9, 1], [2, 10, 1]],
      'Méthane, éthane, propane… on ajoute à chaque fois un carbone et deux hydrogènes à la chaîne.'),
  ];

  /* Indices de construction : [devinette, forme]. Ils font réfléchir sans nommer les atomes. */
  const HINTS = {
    O2: ['« Di » veut dire deux. Et je suis le gaz que tes poumons vont chercher dans l\'air.', '2 perles identiques, qui se tiennent par un double fil.'],
    H2O: ['Je suis faite du gaz le plus léger de l\'Univers et du gaz que tu respires.', '1 perle au sommet et 2 perles identiques sur les côtés.'],
    CO2: ['Mon nom est un code : « di » = 2, « oxyde » = un certain atome… et « carbone » l\'autre.', '1 perle au centre et 2 identiques autour, avec des doubles fils.'],
    N2: ['« Di » veut dire deux. Et je remplis presque 4/5 de l\'air.', '2 perles identiques, qui se tiennent par un triple fil.'],
    NH3: ['Mon atome principal est le plus abondant dans l\'air. Les autres sont les plus légers de l\'Univers.', '1 perle au centre et 3 identiques autour.'],
    CH4: ['Mon atome central se trouve dans le charbon et les diamants. Autour : les plus légers de l\'Univers.', '1 perle au centre et 4 identiques autour.'],
    H2O2: ['Je suis presque de l\'eau… avec un deuxième atome du gaz qu\'on respire.', '2 perles identiques au milieu et 1 plus petite à chaque bout.'],
    C2H4: ['Au cœur, deux atomes du charbon. Autour, les plus légers de l\'Univers.', '2 identiques au milieu (double fil) et 4 identiques autour.'],
    C2H6: ['« Éth » signale 2 atomes du charbon. Le reste : les plus légers de l\'Univers.', '2 identiques au milieu et 6 identiques autour.'],
    C2H5OH: ['C\'est un éthane (2 atomes du charbon) où s\'est glissé un atome du gaz qu\'on respire.', 'Une chaîne de 3 perles, entourée de 6 petites identiques.'],
    CH3COOH: ['J\'ai 2 atomes du charbon, 2 du gaz qu\'on respire et 4 des plus légers.', '2 identiques au centre ; l\'un tient 2 perles d\'une autre sorte, dont une par un double fil.'],
    C3H8: ['Comme l\'éthane, mais avec un atome du charbon de plus.', 'Une chaîne de 3 identiques, entourée de 8 petites identiques.'],
  };
  [...L1, ...L2, ...L3, ...BONUS].forEach(q => { if (q.type === 'build') q.hints = HINTS[q.formula]; });

  window.LEVELS = [
    { id: 'a', title: '💎 Niveau 1 · Apprenti', color: '#3fb5ff', bossTime: 60, questions: L1 },
    { id: 'b', title: '💍 Niveau 2 · Joaillier', color: '#22c97a', bossTime: 90, questions: L2 },
    { id: 'c', title: '👑 Niveau 3 · Maître', color: '#ff9f1c', bossTime: 150, questions: L3 },
    { id: 'x', title: '⚡ Mode Expert · Les ions', color: '#8b5cf6', bossTime: 120, expert: true, questions: X },
    { id: 'z', title: '🔧 Défis bonus', color: '#ff6fb5', bonus: true, questions: BONUS },
  ];
})();
