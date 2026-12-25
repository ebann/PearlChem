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
  // atome : mode build (fabriquer), ion (changer les électrons), who (qui suis-je ?), hands (combien de mains ?)
  const atom = (id, mode, el, A, name, clue, fact, extra = {}) => ({ id, type: 'atom', mode, el, A, name, clue, fact, charge: 0, ...extra });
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
      'L\'aluminium se couvre tout seul d\'une couche très fine d\'oxyde (Al₂O₃) qui le protège. C\'est pour ça que l\'aluminium s\'abîme si peu à l\'air. (Et il ne rouille jamais : la rouille, c\'est seulement le fer !)'),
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
    eq('b8', 'Le détartrant', ['CaCO3', 'CH3COOH'], ['Ca(CH3COO)2', 'CO2', 'H2O'], [1, 2, 1, 1, 1], { type: 'kettle' },
      'Le vinaigre dissout le calcaire : c\'est pour ça qu\'on l\'utilise pour détartrer les bouilloires et les robinets.'),
    build('b9', 'CH4', 'Méthane', 'Le gaz de la cuisinière… et des rots de vache !',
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
      'Les pluies acides contiennent des ions H⁺ qui abîment lentement les statues en marbre (fait, comme le calcaire, de carbonate de calcium).'),
    eq('x6', 'Le détartrant expert', ['CaCO3', 'CH3COOH'], ['Ca^2+', 'CH3COO^-', 'CO2', 'H2O'], [1, 2, 1, 2, 1, 1], { type: 'kettle' },
      'Dans l\'eau, l\'acétate de calcium se sépare en ions : un Ca²⁺ et deux CH₃COO⁻. Les deux charges − compensent la charge 2+.'),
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

  /* ---------- Faisons connaissance : reconnaître les perles-atomes ----------
     ask 'bead' = on montre l'atome, on retrouve sa perle ; ask 'name' = on montre une perle, on trouve son nom */
  const MEET = [
    atom('r1', 'meet', 'H', 1, 'Le tout premier atome', 'Bienvenue sur l\'archipel ! 👋 Tout ce qui existe est fait de minuscules perles : les <b>atomes</b>. Chaque sorte d\'atome a sa <b>couleur</b> et son <b>symbole</b>. Qui est l\'<b>hydrogène</b> ?',
      'L\'hydrogène, c\'est la perle blanche avec un H. C\'est l\'atome le plus petit et le plus léger : il y en a dans chaque goutte d\'eau !', { ask: 'bead', choices: ['O', 'H', 'C'] }),
    atom('r2', 'meet', 'O', 16, 'L\'atome qu\'on respire', 'L\'<b>oxygène</b>, c\'est l\'atome du gaz que tu respires. Retrouve sa perle !',
      'L\'oxygène, c\'est la perle rouge avec un O. Tu la retrouveras dans l\'eau, dans l\'air… et dans le feu !', { ask: 'bead', choices: ['H', 'C', 'O'] }),
    atom('r3', 'meet', 'C', 12, 'La perle du charbon', 'Cette fois, les lettres ont disparu ! 😮 Petit indice : le <b>carbone</b> est noir comme le charbon.',
      'Le carbone, c\'est la perle noire avec un C. Il est partout dans le vivant : dans le bois, le sucre… et dans ton corps !', { ask: 'bead', choices: ['C', 'O', 'H'], letters: false }),
    atom('r4', 'meet', 'O', 16, 'La perle mystère', 'Une perle est arrivée toute seule, sans sa lettre… Tu te souviens de son nom ?',
      'Bravo, tu reconnais déjà les perles ! Rouge : c\'est l\'oxygène.', { ask: 'name', choices: ['H', 'O', 'C'], letters: false }),
  ];

  /* ---------- Au cœur des atomes ---------- */
  const ATOMS = [
    atom('p1', 'build', 'H', 1, 'Hydrogène', 'Mets <b>1 proton</b> au centre et <b>1 électron</b> qui tourne autour.',
      'L\'hydrogène est l\'atome le plus simple de tous. Environ 9 atomes sur 10 dans l\'Univers sont des hydrogènes !'),
    atom('p2', 'build', 'O', 16, 'Oxygène 16', 'L\'oxygène est le n°8 du tableau. Son nombre de masse, 16, c\'est protons + neutrons.',
      'Presque tout l\'oxygène que tu respires a 8 protons et 8 neutrons. Il a été fabriqué au cœur des étoiles !'),
    atom('p3', 'who', 'N', 14, 'L\'atome mystère de l\'air', 'Compte mes protons, puis cherche ce numéro dans le tableau.',
      'L\'azote (n°7) forme presque 4/5 de l\'air. Ses atomes voyagent par deux : N₂.', { choices: ['C', 'N', 'O', 'H'] }),
    atom('p4', 'hands', 'O', 16, 'Les mains de l\'oxygène', 'Mon dernier anneau a 8 places. Combien sont vides ?',
      'Il manque 2 électrons à l\'oxygène : il s\'accroche à ses voisins avec 2 mains. Voilà pourquoi il tient 2 hydrogènes dans H₂O !', { choices: [1, 2, 3, 4] }),
    atom('p5', 'build', 'C', 12, 'Carbone 12', 'Le carbone est le n°6 du tableau.',
      'Le carbone 12 est la brique de base du vivant : ton corps en contient environ 18 % !'),
    atom('p6', 'hands', 'C', 12, 'Les mains du carbone', 'Compte les places vides sur mon dernier anneau.',
      'Il manque 4 électrons au carbone : 4 mains ! C\'est pour ça qu\'il forme des chaînes et des millions de molécules différentes.', { choices: [1, 2, 3, 4] }),
    atom('p7', 'build', 'C', 14, 'Carbone 14, le jumeau', 'Autant de protons que le carbone 12… mais un nombre de masse de 14.',
      'Le carbone 14 est un « jumeau » (un isotope) un peu instable : il disparaît très lentement. En le mesurant, on date des os vieux de milliers d\'années !'),
    atom('p8', 'build', 'Na', 23, 'Sodium 23', 'Le sodium est le n°11 du tableau.',
      'Le sodium est un métal si mou qu\'on le coupe au couteau… et il explose au contact de l\'eau !'),
    atom('p9', 'ion', 'Na', 23, 'Le sodium devient Na⁺', 'Le sodium veut devenir l\'ion <b>Na⁺</b> : une charge +1.',
      'Le sodium donne facilement l\'électron solitaire de son dernier anneau. Il devient Na⁺, l\'ion du sel de cuisine.', { charge: 1 }),
    atom('p10', 'who', 'Al', 27, 'Le métal mystère', 'Compte mes protons, puis cherche ce numéro dans le tableau.',
      'L\'aluminium (n°13) est le métal le plus abondant sous nos pieds. Léger, il sert à faire des avions et des canettes.', { choices: ['Mg', 'Al', 'Na', 'Si'] }),
    atom('p11', 'ion', 'Mg', 24, 'Le magnésium devient Mg²⁺', 'Le magnésium veut devenir l\'ion <b>Mg²⁺</b> : une charge +2.',
      'En perdant les 2 électrons de son dernier anneau, le magnésium devient Mg²⁺. Il y en a dans les amandes et le chocolat !', { charge: 2 }),
    atom('p12', 'build', 'Cl', 35, 'Chlore 35', 'Le chlore est le n°17 du tableau.',
      'Le chlore pur est un gaz vert toxique… mais accroché au sodium, il donne le sel de cuisine !'),
    atom('p13', 'ion', 'Cl', 35, 'Le chlore devient Cl⁻', 'Le chlore veut devenir l\'ion <b>Cl⁻</b> : une charge −1.',
      'Le chlore attrape l\'électron que le sodium donne : Na⁺ et Cl⁻ s\'attirent et forment les cristaux de sel.', { charge: -1 }),
    atom('p14', 'hands', 'Cl', 35, 'Les mains du chlore', 'Compte les places vides sur mon dernier anneau.',
      'Il ne manque qu\'un électron au chlore : 1 seule main, comme l\'hydrogène. Ensemble, ils forment HCl.', { choices: [1, 2, 3, 4] }),
    atom('p15', 'build', 'Ca', 40, 'Calcium 40', 'Le calcium est le n°20 du tableau.',
      'Le squelette d\'un adulte contient environ 1 kg de calcium !'),
    atom('p16', 'ion', 'Ca', 40, 'Le calcium devient Ca²⁺', 'Le calcium veut devenir l\'ion <b>Ca²⁺</b> : une charge +2.',
      'Dans ton corps, le calcium voyage sous forme d\'ions Ca²⁺ : ils aident tes muscles à se contracter et ton cœur à battre.', { charge: 2 }),
    atom('p17', 'who', 'P', 31, 'L\'atome mystère des os', 'Compte mes protons, puis cherche ce numéro dans le tableau.',
      'Le phosphore (n°15) est dans ton ADN et dans tes os. Son nom veut dire « qui porte la lumière » : il brille dans le noir !', { choices: ['S', 'Si', 'P', 'Cl'] }),
  ];

  /* ---------- Molécules ajoutées ---------- */
  /* ---------- La Grotte aux Cristaux : les pierres précieuses sont faites de perles-atomes ---------- */
  const CRISTAUX = [
    atom('g1', 'build', 'Si', 28, 'Silicium 28', 'Le silicium est le n°14 du tableau.',
      'Le silicium est l\'atome du sable, du quartz et du verre. Après l\'oxygène, c\'est l\'atome le plus courant dans les roches de la Terre !'),
    atom('g2', 'hands', 'Si', 28, 'Les mains du silicium', 'Compte les places vides sur mon dernier anneau.',
      'Comme le carbone, le silicium a 4 mains : dans le quartz, chaque silicium tient 4 oxygènes, qui forment un cristal solide et transparent.', { choices: [2, 3, 4, 5] }),
    atom('g3', 'build', 'F', 19, 'Fluor 19', 'Le fluor est le n°9 du tableau.',
      'Le fluor est l\'atome le plus « gourmand » d\'électrons. On le trouve dans le dentifrice (il protège l\'émail des dents) et dans la fluorine, une pierre souvent violette.'),
    atom('g4', 'ion', 'F', 19, 'Le fluor devient F⁻', 'Le fluor veut devenir l\'ion <b>F⁻</b> : une charge −1.',
      'Il ne manque qu\'un électron au fluor : il l\'attrape très facilement et devient F⁻, l\'ion fluorure du dentifrice.', { charge: -1 }),
    atom('g5', 'who', 'S', 32, 'L\'atome jaune des volcans', 'Compte mes protons, puis cherche ce numéro dans le tableau.',
      'Le soufre (n°16) forme de beaux cristaux jaunes autour des volcans. Il est cousin de l\'oxygène : 2 mains lui aussi.', { choices: ['P', 'S', 'Cl', 'Si'] }),
    build('g6', 'SiH4', 'Silane', 'Le cousin du méthane, avec l\'atome du sable au centre.',
      [['Si', 0, 0], ['H', 0, -1], ['H', 1, 0], ['H', 0, 1], ['H', -1, 0]], [[0, 1, 1], [0, 2, 1], [0, 3, 1], [0, 4, 1]],
      'Le silicium a 4 mains, comme le carbone : SiH₄ ressemble à CH₄. Mais lui s\'enflamme tout seul au contact de l\'air !'),
    build('g7', 'HF', 'Fluorure d\'hydrogène', 'Un acide si fort qu\'il grave le verre.',
      [['H', -.6, 0], ['F', .6, 0]], [[0, 1, 1]],
      'Le fluor n\'a qu\'une main, comme le chlore : HF ressemble à HCl. Pour écrire la formule, on lit le nom à l\'envers : fluorure d\'hydrogène → H puis F. Les artisans verriers l\'utilisent pour graver des dessins sur le verre.'),
    build('g8', 'H2S', 'Sulfure d\'hydrogène', 'Le gaz qui sent l\'œuf pourri.',
      [['S', 0, 0], ['H', -1, .65], ['H', 1, .65]], [[0, 1, 1], [0, 2, 1]],
      'Le soufre a 2 mains, comme l\'oxygène : H₂S a la même forme pliée que H₂O. Mais quelle odeur… d\'œuf pourri !'),
    eq('g9', 'Les cristaux jaunes du volcan', ['H2S', 'SO2'], ['S', 'H2O'], [2, 1, 3, 2], { type: 'sulfur' },
      'Près des volcans, deux gaz soufrés se rencontrent et déposent du soufre pur : de jolis cristaux jaunes tout autour des fumerolles.'),
    eq('g10', 'Le silane qui s\'enflamme', ['SiH4', 'O2'], ['SiO2', 'H2O'], [1, 2, 1, 2], { type: 'silane' },
      'Le silane s\'enflamme tout seul à l\'air et laisse une fumée blanche de silice (SiO₂) : c\'est la même matière que le quartz et le sable.'),
    eq('g11', 'La fluorine violette', ['CaCl2', 'NaF'], ['CaF2', 'NaCl'], [1, 2, 1, 2], { type: 'precipitate', cloud: '#b07cff', start: 'rgba(220,240,255,.8)', lab: 'CaF₂' },
      'Mélange deux eaux transparentes et pouf : des grains blancs de fluorure de calcium apparaissent. Dans la nature, la fluorine forme des cubes violets, verts ou bleus.'),
    eq('g12', 'Le bijou d\'argent qui noircit', ['Ag', 'H2S', 'O2'], ['Ag2S', 'H2O'], [4, 2, 1, 2, 2], { type: 'tarnish' },
      'Les bijoux en argent noircissent avec le temps : un peu de H₂S dans l\'air suffit à former une fine couche noire de sulfure d\'argent. Un petit coup de chiffon, et ça brille à nouveau !'),
    eq('g13', 'La soudure des rails', ['Al', 'Fe2O3'], ['Al2O3', 'Fe'], [2, 1, 1, 2], { type: 'thermite' },
      'L\'aluminium arrache l\'oxygène de la rouille dans une chaleur énorme : le fer fond ! On s\'en sert pour souder les rails de train.'),
    eq('g14', 'L\'or des fous', ['FeS2', 'O2'], ['Fe2O3', 'SO2'], [4, 11, 2, 8], { type: 'pyrite' },
      'La pyrite brille comme de l\'or, mais c\'est du fer et du soufre : on l\'appelle « l\'or des fous ». Chauffée dans l\'air, elle se transforme en rouille et en SO₂.'),
  ];

  const MORE = [
    build('m1', 'HCl', 'Acide chlorhydrique', 'L\'acide que ton estomac fabrique pour digérer.',
      [['H', -.6, 0], ['Cl', .6, 0]], [[0, 1, 1]],
      'Le chlore n\'a qu\'une main, comme l\'hydrogène : un seul fil suffit. Dissous dans l\'eau, HCl devient un acide puissant.'),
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
    HCl: ['Je suis fait du gaz le plus léger de l\'Univers et d\'un atome du sel de cuisine.', '2 perles différentes, tenues par un seul fil.'],
    SiH4: ['Comme le méthane, mais l\'atome du centre vient du sable.', 'Une perle au centre, entourée de 4 petites identiques.'],
    HF: ['L\'atome du dentifrice, accroché au plus petit des atomes.', 'Juste 2 perles qui se tiennent la main.'],
    H2S: ['Comme l\'eau, mais avec l\'atome jaune des volcans.', 'Pliée comme un boomerang : une perle au sommet, une petite de chaque côté.'],
    C3H8: ['Comme l\'éthane, mais avec un atome du charbon de plus.', 'Une chaîne de 3 identiques, entourée de 8 petites identiques.'],
  };
  [...L1, ...L2, ...L3, ...BONUS, ...MORE, ...CRISTAUX].forEach(q => { if (q.type === 'build') q.hints = HINTS[q.formula]; });

  /* ---------- L'archipel : chaque île est un thème, ses étapes montent en difficulté ----------
     On range les questions par identifiant : déplacer une question ne change rien à la progression. */
  const Q = {};
  [...L1, ...L2, ...L3, ...X, ...BONUS, ...MEET, ...ATOMS, ...MORE, ...CRISTAUX].forEach(q => { if (Q[q.id]) console.error('Identifiant en double : ' + q.id); Q[q.id] = q; });
  Q.a2.tuto = 1;   // première équation : la mascotte explique les + et −
  Q.a7.tuto = 2;
  Q.a1.start = [2, 2, 1];
  Q.p1.tuto = 1;
  Q.p2.note = 'Nouveau : les <b>neutrons</b> ! Le <b>16</b> de « oxygène 16 », c\'est son <b>nombre de masse</b> : le nombre de perles de son noyau, <b>protons + neutrons</b>.';

  // les petites histoires animées qui suivent chaque atome réussi
  const STORY = {
    g1: { pics: [['🏖️', 'le sable'], ['🪟', 'le verre'], ['💻', 'les puces']] },
    g2: { pics: [['✋', '4 mains'], ['💎', 'le quartz'], ['🪨', 'les roches']] },
    g3: { pics: [['🦷', 'le dentifrice'], ['🍳', 'les poêles'], ['💜', 'la fluorine']] },
    g4: { partner: 'Na', result: ['🦷', 'NaF, le dentifrice'] },
    g5: { pics: [['🌋', 'les volcans'], ['🟡', 'tout jaune'], ['🥚', 'les œufs']] },
    r1: { pics: [['💧', 'l\'eau'], ['☀️', 'le Soleil'], ['🎈', 'tout léger']] },
    r2: { pics: [['🫁', 'tes poumons'], ['💧', 'l\'eau'], ['🔥', 'le feu']] },
    r3: { pics: [['✏️', 'la mine'], ['🌳', 'le bois'], ['💎', 'le diamant']] },
    r4: { pics: [['🔴', 'rouge'], ['🅾️', 'le O'], ['🫁', 'l\'air']] },
    p1: { pics: [['☀️', 'le Soleil'], ['💧', 'l\'eau'], ['🚀', 'les fusées']] },
    p2: { pics: [['🫁', 'tes poumons'], ['🔥', 'le feu'], ['💧', 'l\'eau']] },
    p3: { pics: [['💨', '78 % de l\'air'], ['🌱', 'les engrais'], ['🧬', 'ton ADN']] },
    p4: { pics: [['✋', '2 mains'], ['💧', 'H₂O'], ['🫧', 'O₂']] },
    p5: { pics: [['✏️', 'la mine'], ['💎', 'le diamant'], ['🌳', 'le bois']] },
    p6: { pics: [['✋', '4 mains'], ['⛓️', 'des chaînes'], ['🍬', 'le sucre']] },
    p7: { pics: [['🦴', 'les vieux os'], ['⏳', 'le temps'], ['🦣', 'dater le passé']] },
    p8: { pics: [['🔪', 'tout mou'], ['💥', 'boum dans l\'eau'], ['🧂', 'le sel']] },
    p9: { partner: 'Cl', result: ['🧂', 'le sel NaCl'] },
    p10: { pics: [['✈️', 'les avions'], ['🥫', 'les canettes'], ['🪨', 'le sol']] },
    p11: { partner: 'O', result: ['💡', 'MgO, le flash'] },
    p12: { pics: [['🏊', 'la piscine'], ['🧂', 'le sel'], ['🟢', 'un gaz vert']] },
    p13: { partner: 'Na', result: ['🧂', 'le sel NaCl'] },
    p14: { pics: [['✋', '1 main'], ['🤝', 'H–Cl'], ['😋', 'la digestion']] },
    p15: { pics: [['🦴', 'tes os'], ['🥛', 'le lait'], ['🐚', 'les coquillages']] },
    p16: { partner: 'O', result: ['🧱', 'CaO, la chaux'] },
    p17: { pics: [['🦴', 'tes os'], ['🧬', 'ton ADN'], ['✨', 'il brille !']] },
  };
  Object.entries(STORY).forEach(([id, s]) => { Q[id].story = s; });

  const ISLANDS = [
    { id: 'air', name: 'Vallée de l\'Air et de l\'Eau', short: 'Air et Eau', emoji: '💧', color: '#3fb5ff', land: '#8fe08a', bossTime: 60, easyNames: true,
      about: 'Hydrogène, oxygène, azote : l\'eau qu\'on boit et l\'air qu\'on respire.',
      stages: { meet: ['r1', 'r2', 'r3', 'r4'], atom: ['p1', 'p2', 'p3', 'p4'], mol: ['a3', 'a6', 'b3', 'b6', 'c3'], reac: ['a2', 'a7', 'b4'] } },
    { id: 'carbone', name: 'Le Camp du Carbone', short: 'Carbone', emoji: '🔥', color: '#ff7a3d', land: '#9fcf86', bossTime: 150, after: 'air-mol',
      about: 'Le bois qui brûle, le charbon, le diamant et les chaînes de carbone.',
      stages: { atom: ['p5', 'p6', 'p7'], mol: ['a9', 'b9', 'c9', 'c6', 'z3', 'z1'], reac: ['a1', 'a10', 'c7', 'c4', 'c10'] } },
    { id: 'metaux', name: 'La Forge des Métaux', short: 'Métaux', emoji: '⚒️', color: '#7f8fb0', land: '#c6c9d6', bossTime: 120, after: 'air-mol',
      about: 'Usines, forges, engrenages : la rouille et les métaux qui changent de couleur.',
      stages: { atom: ['p8', 'p9', 'p10', 'p11'], reac: ['a5', 'b1', 'b2', 'a8', 'c1'], ion: ['x1', 'x4', 'x2', 'x7', 'x3', 'x10'] } },
    { id: 'acides', name: 'Les Bassins Acides', short: 'Sels et Acides', emoji: '🧪', color: '#9bcf3a', land: '#d8d4a4', bossTime: 120, after: 'metaux-atom',
      about: 'Le sel, le vinaigre, le calcaire et les bulles.',
      stages: { atom: ['p12', 'p13', 'p14'], mol: ['m1', 'z2'], reac: ['a4', 'b10', 'b7', 'b5', 'b8'], ion: ['x5', 'x9', 'x6'] } },
    { id: 'vivant', name: 'Jardin du Vivant', short: 'Vivant', emoji: '🌿', color: '#2fbf71', land: '#6fd37e', bossTime: 90, after: 'carbone-mol',
      about: 'Les plantes, la respiration, le pain… et tes os.',
      stages: { atom: ['p15', 'p16', 'p17'], reac: ['c2', 'c5', 'c8'], ion: ['x8'] } },
    { id: 'cristaux', name: 'La Grotte aux Cristaux', short: 'Cristaux', emoji: '💎', color: '#9b6dff', land: '#d9ccf2', bossTime: 150, after: 'acides-reac',
      about: 'Quartz, fluorine, pyrite : les pierres précieuses sont faites de perles-atomes.',
      stages: { atom: ['g1', 'g2', 'g3', 'g4', 'g5'], mol: ['g6', 'g7', 'g8'], reac: ['g9', 'g10', 'g11', 'g12', 'g13', 'g14'] } },
  ];
  const STAGES = { meet: ['👋', 'Faisons connaissance'], atom: ['⚛️', 'Les atomes'], mol: ['🔧', 'Les molécules'], reac: ['⚗️', 'Les réactions'], ion: ['⚡', 'Expert · les ions'] };

  const LEVELS = [], used = new Set();
  ISLANDS.forEach(isl => {
    isl.levels = [];
    Object.keys(STAGES).forEach(kind => {
      const ids = isl.stages[kind];
      if (!ids || !ids.length) return;
      const questions = ids.map(id => { if (!Q[id] || used.has(id)) console.error('Question absente ou placée deux fois : ' + id); used.add(id); return Q[id]; });
      isl.levels.push(LEVELS.length);
      LEVELS.push({ id: isl.id + '-' + kind, kind, icon: STAGES[kind][0], title: STAGES[kind][1], island: isl, color: isl.color, expert: kind === 'ion', questions });
    });
    LEVELS[isl.levels[isl.levels.length - 1]].bossTime = isl.bossTime;   // la dernière question de l'île est son boss
  });
  Object.keys(Q).forEach(id => { if (!used.has(id)) console.error('Question rangée dans aucune île : ' + id); });

  window.LEVELS = LEVELS;
  window.ISLANDS = ISLANDS;
})();
