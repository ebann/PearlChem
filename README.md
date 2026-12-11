# PearlChem · L'Atelier des Perles

Mini-jeu pour apprendre à équilibrer des équations chimiques et construire des molécules avec des perles.
Page web statique, sans dépendance, jouable hors ligne après la première visite.

La police Fredoka est distribuée sous licence SIL OFL (voir `fonts/OFL.txt`).

## Ajouter des questions ou des niveaux sans effacer la progression

La progression reste dans le navigateur de chaque joueur, rangée sous l'identifiant de chaque question.

- **Nouvelle question** (`levels.js`) : donne-lui un identifiant jamais utilisé (`a11`, `a12`…), puis place-la où tu veux.
- **Nouveau niveau** : nouvel `id` de niveau, et des identifiants de questions neufs.
- **Ne jamais** changer, échanger ou réutiliser un identifiant déjà publié, même après suppression.
- **Ne pas renommer** la clé de sauvegarde `pearlchem.v2` (`game.js`), ni changer l'adresse du site.
- Un nouveau fichier `.js`, image ou police s'ajoute aussi à la liste `FILES` de `sw.js` (mode hors ligne).

La dernière question d'un niveau est son « boss » : ajoutée à la fin, une question devient le nouveau boss.
Pour vérifier : ouvre le jeu avec la console du navigateur, les erreurs de contenu s'y affichent.
