# Contribuer au moteur

À lire avant de changer quoi que ce soit. Le contrat entre le moteur et les jeux est dans [MOTEUR.md](MOTEUR.md).

Il faut : Git, Python 3 (serveur local), et GitHub CLI (`gh`) connecté avec un accès en écriture.

## Règles

- Une issue GitHub par changement. Le travail à faire vit dans les issues, jamais dans un fichier.
- Jamais de push direct sur `main`.
- Pas de `git stash`, de push forcé ni de reset dur.
- Ce dépôt est privé, mais son code est publié dans chaque jeu (GitHub Pages). Pas de secret ni de donnée personnelle : ni chemin local, ni nom, ni adresse e-mail.
- Tout est en français : textes, commentaires, issues, PR. Seuls les noms de labels restent en anglais.
- Une découverte sans rapport avec l'issue en cours devient une nouvelle issue.

## Ce qui va dans le moteur

- Ce qui sert à **tous** les jeux : carte, chemins, étoiles, boss, aides, tuto, victoire, découvertes, sauvegarde, hors-ligne, sons et confettis.
- Une correction trouvée dans un jeu, si le code fautif vient du moteur.
- Pas de matière (chimie, maths…), pas de dessin ni de texte propres à un jeu : ils passent par `theme`, `texts`, `hooks` ou un type d'exercice.
- Quand un jeu a besoin d'une variante, ajouter une option au contrat avec une valeur par défaut qui garde le comportement actuel.

## Compatibilité

- Les jeux ne passent à une nouvelle version du moteur que quand ils le décident. Un changement ne doit casser aucun jeu.
- Renommer ou retirer une clé du contrat : l'annoncer dans la PR et ouvrir une issue dans chaque jeu concerné.
- Le moteur ne change jamais la forme d'une sauvegarde existante. Une mise à jour n'efface et ne reverrouille jamais la progression.
- Mettre à jour [MOTEUR.md](MOTEUR.md) dans la même PR que le changement du contrat.

## 1. Issue

| Label | Usage |
| --- | --- |
| `bug` | Quelque chose est cassé ou faux. |
| `feature` | Une nouvelle capacité. |
| `enhancement` | Améliorer l'existant : code, outils, docs. |
| `ready-for-agent` | Le périmètre est réglé. On peut commencer. |
| `human-required` | Un humain doit d'abord décider, valider ou agir. |

Une issue se suffit à elle-même : Contexte, Résultat, Dépend de, Décisions, Périmètre, Référence, Tests et docs, Terminé quand.
Issue incomplète : poser la question en commentaire, passer à `human-required`, et prendre une autre issue.

## 2. Worktree

```powershell
git fetch origin
git worktree add -b issue-12-nom-court ../Archipel.worktrees/issue-12-nom-court origin/main
```

## 3. Vérifier

Le moteur se vérifie dans un jeu qui tourne :

```powershell
python -m http.server 8650 --directory modele
```

- Le modèle a besoin du moteur dans `modele/moteur/` : copier `archipel.js`, `archipel.css`, `sw.js` et `fonts/` (ce dossier est ignoré par git).
- Jouer le chemin touché en grand et en 360 × 640. `?all` ouvre tout.
- La console ne montre aucune erreur : `selfTest` y signale les données fausses.
- Pour un changement qui touche un jeu, le tester aussi dans ce jeu (copie locale du moteur dans son `moteur/`, sans commit).

## 4. Pull request et fusion

```powershell
git push -u origin HEAD
gh pr create --base main --title 'Décrire le résultat' --body-file <fichier>
gh pr merge 34 --squash
```

- `Closes #12` seul sur sa ligne.
- Dire ce qui a été vérifié, et dans quels jeux.

## Dans un jeu

Le moteur vit dans le dossier `moteur/` de chaque jeu, par `git subtree`. Le jeu reste servi tel quel par GitHub Pages.

Ajouter le moteur à un jeu (une seule fois) :

```powershell
git remote add moteur https://github.com/ebann/Archipel.git
git subtree add --prefix=moteur moteur main --squash
```

Le dossier `moteur/` reçoit tout le dépôt. Le jeu n'utilise que `archipel.js`, `archipel.css`, `sw.js` et `fonts/`.

Prendre la dernière version du moteur :

```powershell
git subtree pull --prefix=moteur moteur main --squash
```

Renvoyer une correction faite dans `moteur/` depuis un jeu :

```powershell
git subtree push --prefix=moteur moteur fix-nom-court
gh pr create --repo ebann/Archipel --head fix-nom-court --base main
```

- Ne jamais modifier `moteur/` dans un jeu sans renvoyer le changement au moteur.
- Après une mise à jour du moteur, changer `CACHE` dans le `sw.js` du jeu.
