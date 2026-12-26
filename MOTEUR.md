# Le contrat du moteur

Le moteur affiche la carte, les îles, les chemins de questions, la victoire, les aides, le tuto, la sauvegarde et le hors-ligne.
Le jeu lui donne sa matière : îles, questions, types d'exercices, thème et textes.

## Fichiers

| Fichier | Rôle |
| --- | --- |
| `archipel.js` | Le moteur. Définit `window.Archipel` et `window.TYPES`. |
| `archipel.css` | Le style commun. Chargé **avant** le `style.css` du jeu, qui peut donc tout surcharger. |
| `sw.js` | Le service worker commun. Le `sw.js` du jeu le charge. |
| `fonts/` | Fredoka (licence OFL). `archipel.css` la charge. |

## Démarrer

```html
<link rel="stylesheet" href="moteur/archipel.css">
<link rel="stylesheet" href="style.css">
…
<script src="levels.js"></script>          <!-- ISLANDS, LEVELS -->
<script src="moteur/archipel.js"></script>
<script src="types/choix.js"></script>      <!-- un fichier par type -->
<script src="game.js"></script>            <!-- Archipel.create(G).boot() -->
```

```js
const A = Archipel.create(G);   // G : la description du jeu, ci-dessous
A.boot();
```

Le squelette HTML attendu est celui de `modele/index.html`. Le moteur y cherche ses éléments par `id`.
Un jeu peut ajouter des éléments, mais ne doit pas en retirer.

## La description du jeu `G`

| Clé | Obligatoire | Rôle |
| --- | --- | --- |
| `saveKey` | oui | Clé `localStorage` de la sauvegarde. **Ne change jamais** une fois publiée. |
| `saveExtra()` | non | Champs propres au jeu dans la sauvegarde, avec leur valeur vide. Exemple : `() => ({ atoms: {} })`. |
| `islands` | oui | Les îles (voir plus bas). |
| `levels` | oui | Les étapes, dans l'ordre du jeu. |
| `questions` | non | Toutes les questions. Par défaut : celles des étapes. |
| `theme` | oui | Dessins, carte, couleurs et textes (voir plus bas). |
| `rooms` | non | Des lieux hors chemin sur la carte (un labo, une boutique…). |
| `tutos` | non | Tutos partagés entre types, par nom. |
| `sound(Sound)` | non | Ajoute des sons à `Sound`. |
| `hooks` | non | Points d'accroche (voir plus bas). |

### Île et étape

```js
// île
{ id: 'nombres', name: 'La Crique des Nombres', short: 'Nombres', emoji: '💎',
  color: '#f0587a', land: '#a8dc7c', about: 'Une phrase.',
  after: 'air-mol',          // s'ouvre quand l'étape 'air-mol' est finie ; absent = ouverte dès le début
  levels: [0, 1] }            // indices dans LEVELS, remplis par levels.js
// étape
{ id: 'nombres-5e', icon: '🌱', title: 'Niveau 5e', island, color, questions: […],
  bossTime: 120 }             // > 0 : la dernière question est un boss chronométré
// question : au minimum
{ id: 'nombres-5e-01', type: 'choix', name: 'Titre court', fact: 'Le savais-tu ?' }
```

- Un `id` publié (île, étape, question) est **permanent** : la progression est rangée dessous.
- Le reste de la question dépend de son type.

### Thème `theme`

| Clé | Rôle |
| --- | --- |
| `map.wide`, `map.tall` | `{ w, h, R, pos: { idÎle: [x, y], idLieu: [x, y] } }` : la carte en paysage et en portrait. |
| `map.links` | `[['air', 'carbone'], …]` : les routes en pointillés. |
| `map.linkSize` | Épaisseur des routes (1 par défaut). |
| `map.extra.wide/tall` | `{ compass: [x, y], whale: [x, y], islets: [[x, y, r], …] }`. |
| `decor[idÎle]()` | Le dessin SVG au centre d'une île. |
| `pathDeco[idÎle]` | Emojis semés le long du chemin de l'île. |
| `coin` | Le symbole des points (`'★'`). |
| `star(on)` | Une étoile de pierre de chemin, allumée ou non. |
| `islandProg(texte, couronne)` | Optionnel : la ligne de progression sous le nom d'une île (SVG). |
| `marker` | SVG du pion qui saute au-dessus de l'île suivante sur la carte. |
| `pion` | HTML du pion sur le chemin. Doit avoir la classe `st-pion`. |
| `mascot(mood, { uid })` | SVG intérieur de la mascotte. Doit contenir `<g class="m-face">`. `uid` rend les `id` uniques. |
| `face(mood)` | Le contenu de `.m-face` pour `normal`, `happy`, `sad`, `oh`. |
| `tutoMascot` | HTML de la mascotte dans les bulles du tuto. |
| `colors.fx` | Couleurs des confettis. |
| `colors.deco` | Couleurs des perles décoratives du fond. |
| `colors.compass` | `[couleur, couleur du texte]` de la rose des vents. |
| `texts` | Tous les textes du moteur (voir plus bas). |

### Textes `theme.texts`

| Clé | Rôle |
| --- | --- |
| `hello(nom)` | Sous le titre de la carte. `nom` est vide sans prénom. |
| `welcome` | Les répliques de la mascotte à la première visite. |
| `welcomeAsk` | Sa réplique quand elle demande le prénom. |
| `fogged` | Sous une île encore dans les nuages. |
| `bossStone` | Texte de la pierre du boss, ou `null`. |
| `bossIntro` | Bulle au début d'un boss. |
| `bossLeft(s)` | Barre du chrono. |
| `bossLate` | Barre quand le temps est écoulé. |
| `crownTitle` | Titre de victoire avec couronne. |
| `start` | Bulle par défaut au début d'une question. |
| `tutoBasics` | `[sélecteur, texte]` : la dernière bulle de tout tuto (aide et validation). |
| `nudge(state)` | Ajouté au message d'erreur, par exemple pour proposer l'aide. |
| `rappel` | Bulle quand le rappel s'ouvre. |
| `hintCost(state)` | Pastille du bouton d'aide quand l'aide coûte. |
| `hintTitle(state)` | Titre du bouton d'aide quand l'aide coûte. |
| `backTitle` | Titre du bouton retour. |
| `newRegion`, `regionWaits` | Annonce d'une île qui sort des nuages. |
| `solved` | Message de victoire par défaut. |

### Lieux `rooms`

Un lieu est une île sans chemin, avec son propre écran.

```js
{ id: 'labo', name: 'Le Labo', view: 'island-view', size: .74, seed: 7.7, land: '#ffd6ec',
  decor: () => '<svg…>',                       // dessin de l'île sur la carte
  label: () => ({ name: '🧪 Labo', prog: '2 / 13' }),
  badge: () => true,                           // une pastille « ! » sur la carte
  show: () => { … } }                          // remplit #island-view
```

- Sa place est dans `map.wide.pos` et `map.tall.pos`, sous son `id`.
- `A.goRoom(id)` y revient, par exemple depuis le bouton retour d'une question.

### Points d'accroche `hooks`

| Clé | Quand | Rôle |
| --- | --- | --- |
| `boot()` | au démarrage | Préparer le jeu. |
| `wire()` | au démarrage | Brancher les boutons propres au jeu. |
| `selfTest()` | au démarrage | Vérifier les données du jeu (erreurs en console). |
| `beforeBuild(state)` | avant chaque question | Préparer l'écran. |
| `solved(state, { stars, crown, first })` | après une victoire | Renvoie `{ items, notes, title, foot }` : découvertes à montrer et lignes de la fenêtre de victoire. |
| `extraStars()` | au calcul du total | Points gagnés hors chemin. |
| `totals()` | au calcul du total | Mettre à jour les compteurs du jeu. |
| `coffret()` | bouton `#coffret-btn` | Ouvrir la collection. |
| `stageNote(level)` | panneau d'une étape | HTML ajouté sous le titre de l'étape. |
| `debugAll()` | bouton debug (`?all`) | Remplir les collections du jeu. |

## Les types d'exercices

Un type est un fichier qui ajoute une fabrique à `window.TYPES` :

```js
window.TYPES.choix = jeu => ({
  icone: '💎',
  label: q => '💎 Choisis la réponse',
  build(zone, q, state) { zone.innerHTML = '…'; },
  check(q, state) { return { ok: true, msg: 'Bravo !' }; },
  rappel: q => ({ t: 'Titre', h: ['Point 1', 'Point 2'] }),
  hint: step => 'Un indice',
  winText: q => 'La réponse',
  winScene: q => '<div>…</div>',
  tuto: [['#exercice', 'Touche la bonne réponse.']],
  verifie: q => null,       // un message si la question est mal écrite
});
```

`jeu` donne : `$`, `$$`, `sleep`, `rand`, `esc`, `shake`, `centerOf`, `centerXY`, `phone`, `say(html, mood)`, `Sound`, `FX`, `save`, `persist()`, `etat()`, `check()`, `showRappel()`, `fitScreen()`.

### Obligatoire

| Clé | Rôle |
| --- | --- |
| `build(zone, q, state)` | Dessine l'exercice dans `#exercice`. |
| `check(q, state)` | Renvoie `{ ok, msg, neutre }`. `neutre` : ni juste ni faux (rien de rempli). Le moteur compte l'erreur, joue le son et ajoute `texts.nudge`. |
| `label(q)` | Sous-titre de la pierre de chemin. |
| `rappel(q)` | Le rappel de cours : `{ t: titre, h: [points], x: html en plus }`. |
| `hint(step)` | Le texte de l'indice n° `step` (la question est dans `etat().q`). |

### Optionnel

| Clé | Rôle |
| --- | --- |
| `icone` | Emoji de la pierre de chemin, ou fonction `q => emoji`. |
| `title(q, state)` | Titre en haut de l'écran. Par défaut : `q.name`. |
| `intro(q, state)` | Bulle de départ : texte, ou `[html, humeur]`. |
| `free` | Nombre d'aides gratuites (1 par défaut : le rappel). |
| `aide(step, q, state)` | Remplace l'aide par défaut. Renvoie `{ rappel: unRappel }`, `{ say, mood }` ou `{ done: true }`. Avec `free: true`, l'étape ne coûte rien. |
| `tuto`, `tutos`, `tutoKind(q, state)` | Le tuto du type, ou plusieurs tutos choisis par question. Une étape : `[sélecteur, texte]` ou `{ sel, txt, enter, leave, miss }`. |
| `celebrate(q, state, msg)` | Animation de victoire (`async`). |
| `winText`, `winScene`, `winNotes(q, state)` | Le contenu de la fenêtre de victoire. |
| `winColors`, `winCenter` | Couleurs et point de départ des confettis. |
| `fitDesktop(q)`, `refit()` | Ajuster la taille de l'exercice à l'écran. |

`state` contient la question `q`, son étape `level`, `wrong`, `hintUsed`, `busy`, et `keep` : un objet qui survit quand on rejoue la même question.

## Jouer une question hors chemin

```js
A.play(q, {
  label: '🧪 Le Labo', level: UNE_ETAPE,
  back: () => A.goRoom('labo'), replay: () => rejouer(q),
  backIcon: '🧪', backTitle: 'Retour au labo',
  record(stars, crown) { /* ranger le résultat */ },
  onWin(msg) { /* au lieu de la fenêtre de victoire */ },
});
```

Les champs ajoutés à cet objet se retrouvent dans `state` (par exemple `state.lab`).

## API rendue par `Archipel.create`

`save`, `persist()`, `play`, `startQuestion(li, qi)`, `goHome()`, `goIsland(ii)`, `goRoom(id)`, `showMap()`, `updateTotals()`, `discover(items, { title, foot })`, `tutorial()`, `vt(sens, fn, x, y)`, `fitScreen()`, `etat()`, `Sound`, `FX`, et tous les outils de `jeu`.

`Archipel.svg` donne des petits dessins pour les décors : `blobPath`, `loop`, `sparkle`, `tree`.

## Hors ligne

Le `sw.js` du jeu :

```js
self.CACHE = 'monjeu-v1';         // à changer à chaque publication
self.PREFIX = 'monjeu-';          // propre au jeu : les jeux d'une même origine ne s'effacent pas
self.FILES = ['./', 'index.html', 'moteur/archipel.css', 'moteur/archipel.js', 'moteur/sw.js', …];
importScripts('moteur/sw.js');
```

- Le moteur enregistre le service worker lui-même.
- Une nouvelle version se charge quand le joueur n'est pas en pleine question.
