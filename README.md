# PearlChem · L'Atelier des Perles

Mini-jeu pour apprendre à équilibrer des équations chimiques et construire des molécules avec des perles.
Page web statique, sans dépendance, jouable hors ligne après la première visite.

Le jeu tourne sur le moteur commun **Archipel**, dans le dossier `moteur/` (carte, chemins, boss, aides, tuto, victoire, sauvegarde, hors-ligne). Le contrat est dans `moteur/MOTEUR.md`, et la façon de le mettre à jour dans `moteur/CONTRIBUTING.md`.

| Fichier | Rôle |
| --- | --- |
| `levels.js`, `lab.js`, `scenes.js`, `compounds.js` | Les données : régions, questions, réactions du labo, dessins. |
| `chimie.js` | La chimie : perles, bijoux, atomes, et les trois types d'exercices (`atom`, `build`, `eq`). |
| `game.js` | Le thème de l'archipel, Pearlie, le Labo des Perles et le coffret. |
| `moteur/` | Le moteur Archipel. Ne pas le modifier ici sans renvoyer le changement au moteur. |

La police Fredoka est distribuée sous licence SIL OFL (voir `moteur/fonts/OFL.txt`).

## Ajouter des questions ou des niveaux sans effacer la progression

La progression reste dans le navigateur de chaque joueur, rangée sous l'identifiant de chaque question.

- **Nouvelle question** (`levels.js`) : écris-la avec un identifiant jamais utilisé, puis range cet identifiant dans une étape d'une région (`ISLANDS`, rubriques `atom`, `mol`, `reac`, `ion`).
- **Nouvelle région** : un nouvel `id`, sa position sur la carte (`MAP` et `LINKS` dans `game.js`), son décor (`DECOR`), ses emojis de chemin (`PATH_DECO`) et l'étape qui chasse ses nuages (`after`).
- **Question sur l'atome** : `atom(id, mode, symbole, masse, …)` avec `mode` parmi `build`, `ion`, `who`, `hands`. Sa petite histoire de victoire se règle dans `STORY` (`levels.js`). L'aide affichée diminue d'une région à l'autre.
- **Ne jamais** changer, échanger ou réutiliser un identifiant déjà publié, même après suppression.
- **Ne pas renommer** la clé de sauvegarde `pearlchem.v2` (`saveKey` dans `game.js`), ni le préfixe `pearlchem-` du cache (`sw.js`), ni changer l'adresse du site.
- Un nouveau fichier `.js`, image ou police s'ajoute aussi à la liste `FILES` de `sw.js` (mode hors ligne).

La dernière question d'une région est son « boss » : ajoutée à la fin, une question devient le nouveau boss.
Pour vérifier : ouvre le jeu avec la console du navigateur, les erreurs de contenu s'y affichent.
