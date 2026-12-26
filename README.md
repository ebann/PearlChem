# Archipel

Le moteur commun des jeux éducatifs « d'îles » : ArchiPerles (chimie) et Calculîles (maths).

Un joueur explore une carte d'îles. Chaque île a un chemin de questions, des étoiles à gagner, un boss chronométré, des aides et un tuto.
Le moteur fait tout cela. Le jeu n'apporte que sa matière, son thème et ses types d'exercices.

- Vanilla JS, sans dépendance ni étape de build.
- Hors ligne (service worker), installable sur téléphone.
- Progression sauvegardée sur l'appareil, jamais effacée par une mise à jour.

## Contenu

| Chemin | Rôle |
| --- | --- |
| `archipel.js`, `archipel.css`, `sw.js`, `fonts/` | Le moteur, copié tel quel dans le dossier `moteur/` de chaque jeu. |
| [MOTEUR.md](MOTEUR.md) | Le contrat entre le moteur et un jeu. |
| [modele/](modele/) | Un jeu minimal qui tourne : le point de départ d'un nouveau jeu. |
| [CONTRIBUTING.md](CONTRIBUTING.md) | Comment travailler sur le moteur, et le faire passer dans les jeux. |

## Créer un nouveau jeu

1. Créer le dépôt du jeu et y copier le contenu de `modele/`.
2. Ajouter le moteur dans `moteur/` (voir [CONTRIBUTING.md](CONTRIBUTING.md#dans-un-jeu)).
3. Changer `saveKey` dans `game.js`, `CACHE` et `PREFIX` dans `sw.js`, le titre et le manifeste.
4. Écrire les îles dans `levels.js`, le thème dans `game.js` et `style.css`, et un fichier par type d'exercice dans `types/`.
5. Servir le dossier (`python -m http.server 8650`) et ouvrir http://localhost:8650 (`?all` ouvre tout).

Les jeux publiés sur la même origine (`ebann.github.io`) doivent avoir chacun leur `saveKey` et leur `PREFIX`.
