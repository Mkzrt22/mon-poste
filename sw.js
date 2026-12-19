/* Mon Poste — service worker : garde l'app en mémoire pour qu'elle marche sans réseau.
   Pour publier une mise à jour : changer VERSION ci-dessous. */
const VERSION = 'mon-poste-1.0.0';
const FICHIERS = [
  './',
  './index.html',
  './styles.css',
  './app.js',
  './manifest.webmanifest',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/apple-touch-icon.png',
];
const DEV = ['localhost', '127.0.0.1'].includes(self.location.hostname);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((c) => c !== VERSION).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  // En développement : toujours le réseau d'abord, le cache seulement hors-ligne.
  if (DEV) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(() =>
        caches.match(req, { ignoreSearch: true }).then((rep) => rep || caches.match('./index.html'))
      )
    );
    return;
  }

  if (req.mode === 'navigate') {
    event.respondWith(caches.match('./index.html').then((rep) => rep || fetch(req)));
    return;
  }
  event.respondWith(caches.match(req, { ignoreSearch: true }).then((rep) => rep || fetch(req)));
});
