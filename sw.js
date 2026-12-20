/**
 * sw.js - Service Worker for Vidyarthi AI Class 5 PWA
 * Caches core app shell for offline readiness and fast reload.
 */

const CACHE_NAME = 'vidyarthi-ai-v1.3.0';

const PRECACHE_ASSETS = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './js/config.js',
  './js/storage.js',
  './js/voice.js',
  './js/gemini.js',
  './js/mocktest.js',
  './js/app.js',
  './syllabus/manifest.json'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[SW] Precaching app shell...');
      return cache.addAll(PRECACHE_ASSETS);
    }).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.map((key) => {
          if (key !== CACHE_NAME) {
            console.log('[SW] Clearing old cache:', key);
            return caches.delete(key);
          }
        })
      );
    }).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') {
    return;
  }

  const url = new URL(event.request.url);
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    return;
  }

  // For external API calls to Google Gemini or Google Drive, do not cache
  if (url.origin.includes('googleapis.com') || url.origin.includes('google.com')) {
    return;
  }

  // Cache-first strategy for app shell assets, network fallback
  event.respondWith(
    caches.match(event.request).then((cachedResponse) => {
      if (cachedResponse) {
        // Fetch in background to update cache (stale-while-revalidate)
        fetch(event.request)
          .then((networkResponse) => {
            if (networkResponse && networkResponse.status === 200 && (networkResponse.type === 'basic' || url.origin.includes('cdnjs.cloudflare.com') || url.origin.includes('fonts.gstatic.com'))) {
              caches.open(CACHE_NAME).then((cache) => {
                cache.put(event.request, networkResponse);
              });
            }
          })
          .catch(() => {});
        return cachedResponse;
      }

      return fetch(event.request).then((response) => {
        // Optionally cache CDN libraries like PDF.js or fonts
        if (response && response.status === 200 && (url.origin.includes('cdnjs.cloudflare.com') || url.origin.includes('fonts.gstatic.com'))) {
          const responseToCache = response.clone();
          caches.open(CACHE_NAME).then((cache) => {
            cache.put(event.request, responseToCache);
          });
        }
        return response;
      });
    })
  );
});
