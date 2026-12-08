/**
 * ============================================================================
 * DEAD RECKONING: 100-DAY SURVIVAL SIMULATOR — OFFLINE SERVICE WORKER
 * ============================================================================
 */
const CACHE_NAME = 'dead-reckoning-pwa-v7';
const CORE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './game.js',
  './scenarios_expansion.js',
  './morality_trauma_expansion.js',
  './recurring_characters.js',
  './loot_expansion.js',
  './manifest.json'
];

const EXTERNAL_SPRITE_ASSETS = [
  'https://i.postimg.cc/TYG86FtF/Gemini-Generated-Image-pi15u2pi15u2pi15.jpg',
  'https://i.postimg.cc/CKW8Bjtr/Gemini-Generated-Image-diwn99diwn99diwn.jpg',
  'https://deadreckoning100.gamer.gd/images/medic.png',
  'https://deadreckoning100.gamer.gd/images/urban.png',
  'https://deadreckoning100.gamer.gd/images/marksman.png',
  'https://deadreckoning100.gamer.gd/images/scrap.png',
  'https://deadreckoning100.gamer.gd/images/thumb/engineer-thumb.png',
  'https://deadreckoning100.gamer.gd/images/thumb/medic-thumb.png',
  'https://deadreckoning100.gamer.gd/images/thumb/marksman-thumb.png',
  'https://deadreckoning100.gamer.gd/images/thumb/scavenger-thumb.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then(async (cache) => {
      await cache.addAll(CORE_ASSETS);
      await Promise.allSettled(
        EXTERNAL_SPRITE_ASSETS.map((url) =>
          fetch(url, { mode: 'no-cors' })
            .then((res) => cache.put(url, res))
            .catch(() => {})
        )
      );
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((key) => key !== CACHE_NAME)
          .map((oldKey) => caches.delete(oldKey))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;

  const isSameOrigin = event.request.url.startsWith(self.location.origin);
  const isImageAsset = event.request.destination === 'image';

  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        fetch(event.request)
          .then((networkRes) => {
            if (networkRes && (networkRes.status === 200 || networkRes.type === 'opaque') && (isSameOrigin || isImageAsset)) {
              caches.open(CACHE_NAME).then((cache) => cache.put(event.request, networkRes.clone()));
            }
          })
          .catch(() => {});
        return cachedResponse;
      }

      return fetch(event.request)
        .then((networkRes) => {
          if (networkRes && (networkRes.status === 200 || networkRes.type === 'opaque') && (isSameOrigin || isImageAsset)) {
            const copy = networkRes.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return networkRes;
        })
        .catch(() => {
          if (event.request.mode === 'navigate') {
            return caches.match('./index.html');
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
    })
  );
});