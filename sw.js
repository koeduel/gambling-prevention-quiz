'use strict';
// Increment the version whenever any offline asset is changed.
const PREFIX = 'gambling-prevention-quiz:' + self.registration.scope + ':';
const CACHE = PREFIX + 'v1.2';
const ROOT = new URL('./', self.location.href);
const paths = [
  'index.html','style.css','questions.js','app.js','pwa.js',
  'manifest.webmanifest','icons/icon-192.png','icons/icon-512.png',
  'icons/maskable-512.png','icons/apple-touch-icon.png'
];
const assets = paths.map(p => new URL(p, ROOT).href);
const index = assets[0];
const assetSet = new Set(assets);
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    // Install only after every required file is downloaded. No student data is cached.
    await cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})));
    // Do not force-update a quiz that is running in an existing window.
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== ROOT.origin || !url.pathname.startsWith(ROOT.pathname)) return;
  if (request.mode === 'navigate' &&
      (url.pathname === ROOT.pathname || url.pathname === new URL(index).pathname)) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      return (await cache.match(index)) || fetch(request);
    })());
    return;
  }
  // Cache only bundled public files, never student input or other websites.
  if (!assetSet.has(url.href)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    return (await cache.match(url.href)) || fetch(request);
  })());
});
self.addEventListener('message', event => {
  if (event.data !== 'CHECK_OFFLINE_CACHE' || !event.ports[0]) return;
  event.waitUntil((async () => {
    try {
      const cache = await caches.open(CACHE);
      const ready = (await Promise.all(assets.map(url => cache.match(url)))).every(Boolean);
      event.ports[0].postMessage({ready});
    } catch (_) {
      event.ports[0].postMessage({ready:false});
    }
  })());
});
