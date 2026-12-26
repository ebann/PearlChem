/* Hors ligne : le service worker commun du moteur, avec la liste des fichiers du jeu. */
self.CACHE = 'monarchipel-v1';     // à changer à chaque publication
self.PREFIX = 'monarchipel-';      // propre au jeu
self.FILES = [
  "./",
  "index.html",
  "moteur/archipel.css",
  "style.css",
  "levels.js",
  "moteur/archipel.js",
  "types/choix.js",
  "game.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "moteur/fonts/fredoka-latin-ext.woff2",
  "moteur/fonts/fredoka-latin.woff2"
];
importScripts('moteur/sw.js');
