const CACHE_NAME = 'naif-net-v7-secure';
const ASSETS_TO_CACHE = [
  './',
  './index.html',
  './manifest.json',
  'https://cdn.jsdelivr.net/npm/html2canvas@1.4.1/dist/html2canvas.min.js',
  'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js',
  'https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&display=swap'
];
const ALLOWED_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com'];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS_TO_CACHE).catch(() => {}))
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(
      keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
    ))
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);
  // السحابة وتيليجرام: مباشرة بلا كاش
  if (url.hostname === 'script.google.com' ||
      url.hostname.endsWith('.googleusercontent.com') ||
      url.hostname === 'api.telegram.org') return;

  const sameOrigin = url.origin === self.location.origin;
  const allowedExternal = ASSETS_TO_CACHE.includes(req.url) || ALLOWED_HOSTS.includes(url.hostname);
  if (!sameOrigin && !allowedExternal) return;

  const store = (res) => {
    if (res && (res.ok || res.type === 'opaque')) {
      const clone = res.clone();
      caches.open(CACHE_NAME).then((c) => c.put(req, clone));
    }
    return res;
  };

  if (req.mode === 'navigate' || sameOrigin) {
    // صفحات التطبيق: الشبكة أولاً حتى تصل التحديثات، ثم الكاش عند انقطاع الاتصال
    event.respondWith(
      fetch(req).then(store).catch(() =>
        caches.match(req).then((r) => r || (req.mode === 'navigate' ? caches.match('./index.html') : null) || Response.error())
      )
    );
  } else {
    // المكتبات والخطوط: الكاش أولاً
    event.respondWith(
      caches.match(req).then((r) => r || fetch(req).then(store).catch(() => Response.error()))
    );
  }
});
