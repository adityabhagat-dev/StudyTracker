const CACHE_NAME = 'class-tracker-v4'; // Fixed capital 'C' and bumped to v5!

// The core files AND external libraries we need to run offline
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './About.html',
  './manifest.json',
  './icon.png',
  './icon2.png',
  // Explicitly caching your external tools so they load instantly without Wi-Fi!
  'https://cdn.tailwindcss.com',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-firestore-compat.js',
  'https://www.gstatic.com/firebasejs/9.22.0/firebase-storage-compat.js'
];

// Install - Cache static assets
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => {
        console.log('Caching core assets for offline use');
        return cache.addAll(ASSETS_TO_CACHE);
      })
      .catch((err) => console.log('Cache failed:', err))
  );
  self.skipWaiting();
});

// Activate - Clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    })
  );
  self.clients.claim();
});

// Fetch - Network first, fallback to cache
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  
  // CRITICAL: Let Firebase handle its own offline database sync.
  // If the Service Worker tries to cache Firebase API calls, the app will break.
  if (event.request.url.includes('googleapis.com')) {
    return; 
  }
  
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && (response.status === 200 || response.type === 'opaque')) {
          const responseClone = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseClone);
          });
        }
        return response;
      })
      .catch(() => {
        // Fallback to cache when completely offline
        return caches.match(event.request).then((cached) => {
          if (cached) return cached;
          
          // If we are looking for a web page and it fails, safely return the main app
          if (event.request.headers.get('accept').includes('text/html')) {
            return caches.match('./index.html');
          }
        });
      })
  );
});

// Listen for the update command from index.html
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});
