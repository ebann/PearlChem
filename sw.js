/* ArchiPerles — hors ligne : le service worker commun du moteur (moteur/sw.js), avec la liste des fichiers du jeu. */
self.CACHE = 'pearlchem-v22';
self.PREFIX = 'pearlchem-';
self.FILES = [
  "./",
  "index.html",
  "moteur/archipel.css",
  "style.css",
  "scenes.js",
  "compounds.js",
  "levels.js",
  "lab.js",
  "moteur/archipel.js",
  "chimie.js",
  "game.js",
  "manifest.webmanifest",
  "icons/icon-192.png",
  "icons/icon-512.png",
  "moteur/fonts/fredoka-latin-ext.woff2",
  "moteur/fonts/fredoka-latin.woff2"
];
importScripts('moteur/sw.js');
