// 인터넷이 없을 때도 열리게: 늘 새 파일을 먼저 받고, 안 되면 저장해 둔 것을 씀
const BOX = 'zero-files';
const FILES = ['./', 'index.html', 'style.css', 'engine.js', 'landmarks.js', 'bigfx.js', 'board.js', 'skins.js', 'playtime.js', 'store.js', 'sound.js', 'cloud.js', 'rank.js', 'main.js', 'splash.js', 'manifest.json', 'apple-touch-icon.png', 'fonts/px9.woff2', 'fonts/px11b.woff2', 'fonts/px14.woff2'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(BOX).then(c => c.addAll(FILES))); });
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.endsWith('version.txt')) return;
  e.respondWith((async () => {
    const box = await caches.open(BOX), key = u.origin + u.pathname;
    try {
      const r = await Promise.race([fetch(e.request), new Promise((_, no) => setTimeout(no, 4000))]);
      if (r.ok) await box.put(key, r.clone());
      return r;
    } catch (x) { return (await box.match(key)) || Response.error(); }
  })());
});
