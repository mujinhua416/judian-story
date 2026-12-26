/* 句点物语 Service Worker · 离线缓存构建产物（不缓存翻译和 AI 请求） */
const CACHE = 'judian-story-shell-v8';
const SCENES = ['gate', 'clubroom', 'classroom', 'rooftop', 'library', 'studio', 'stage', 'night'].map((name) => `./scenes/${name}.jpg`);
const PORTRAITS = ['zhixia', 'yuan', 'suyao', 'player-short', 'player-short-avatar', 'player-bob', 'player-bob-avatar', 'player-ponytail', 'player-ponytail-avatar', 'player-buns', 'player-buns-avatar'].map((name) => `./characters/${name}.webp`);
const CORE = ['./', './index.html', './manifest.webmanifest', './favicon.svg', './icon-192.png', './icon-512.png', ...SCENES, ...PORTRAITS];

async function precacheShell() {
  const cache = await caches.open(CACHE);
  const scope = self.registration.scope;
  const results = await Promise.allSettled(CORE.map((path) => cache.add(new URL(path, scope).toString())));
  try {
    const htmlResponse = await fetch(new URL('./index.html', scope).toString(), { cache: 'no-store' });
    if (!htmlResponse.ok) return;
    const html = await htmlResponse.clone().text();
    await cache.put(new URL('./index.html', scope).toString(), htmlResponse);
    const assets = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)].map((match) => match[1]).filter((url) => !/^(?:#|https?:|mailto:|data:)/.test(url)).map((url) => new URL(url, scope).toString());
    await Promise.allSettled([...new Set(assets)].map((url) => cache.add(url)));
    // 预缓存 CSS 引用的字体，离线时也能保持排版。
    const cssUrls = [...new Set(assets)].filter((url) => url.endsWith('.css'));
    const fontUrls = [];
    for (const cssUrl of cssUrls) {
      const cssResponse = await cache.match(cssUrl);
      if (!cssResponse) continue;
      const css = await cssResponse.text();
      for (const match of css.matchAll(/url\(([^)]+)\)/g)) {
        const raw = match[1].trim().replace(/^['"]|['"]$/g, '');
        if (/^(?:data:|https?:)/.test(raw)) continue;
        fontUrls.push(new URL(raw, cssUrl).toString());
      }
    }
    await Promise.allSettled([...new Set(fontUrls)].map((url) => cache.add(url)));
  } catch (error) {
    // 安装时预缓存失败不应该阻塞 Service Worker 注册。
    console.warn('[句点] precache incomplete', error);
  }
  void results;
}

self.addEventListener('install', (event) => {
  event.waitUntil(precacheShell().then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((key) => key !== CACHE && key.startsWith('judian-')).map((key) => caches.delete(key))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request, { cache: 'no-store' })
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE).then((cache) => cache.put(new URL('./index.html', self.registration.scope).toString(), copy));
          }
          return response;
        })
        .catch(async () => (await caches.match(new URL('./index.html', self.registration.scope).toString(), { ignoreVary: true })) || (await caches.match('./index.html', { ignoreVary: true }))),
    );
    return;
  }

  event.respondWith(
    caches.match(request, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(request).then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copy));
        }
        return response;
      });
    }),
  );
});