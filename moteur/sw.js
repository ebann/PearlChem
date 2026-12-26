/* Archipel — le service worker commun. Le sw.js du jeu le charge après avoir posé :
   self.CACHE  : le nom du cache, à changer à chaque publication ('monjeu-v12')
   self.PREFIX : le début commun des noms de cache du jeu ('monjeu-'), pour effacer les anciens
   self.FILES  : tous les fichiers du jeu, moteur compris. Un seul fichier manquant empêche le hors ligne.
   En ligne : toujours la dernière version ; sinon : la copie gardée. */
self.addEventListener('install', e => {
  e.waitUntil(caches.open(self.CACHE).then(c => c.addAll(self.FILES)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith(self.PREFIX) && k !== self.CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(
    fetch(e.request, { cache: 'no-cache' })
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(self.CACHE).then(c => c.put(e.request, copy)); }
        return res;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }))
  );
});
