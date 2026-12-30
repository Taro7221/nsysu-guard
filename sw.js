// 讓遊戲可以安裝、沒網路也能玩。
// 自己的檔案：有網路就抓最新的，沒網路才用存起來的，所以平常更新遊戲不用改這個檔案。
// 如果新增了遊戲一定要用到的檔案，把檔名加進 FILES，再把 CACHE 的數字加 1。
const CACHE = 'nsysu-guard-1';
const FILES = ['./', 'index.html', 'monkey.html', 'game.js', 'monkey.js', 'map.json', 'terrain.json', 'manifest.webmanifest', 'icon-192.png'];
const THREE = 'https://cdn.jsdelivr.net/npm/three@0.170.0/'; // 換 three.js 版本時，這裡要跟 html 裡的一樣
const LIBS = ['build/three.module.min.js', 'examples/jsm/loaders/GLTFLoader.js', 'examples/jsm/utils/SkeletonUtils.js', 'examples/jsm/utils/BufferGeometryUtils.js'].map(f => THREE + f);

const plain = url => url.split(/[?#]/)[0]; // game.js?v=4 和 game.js 當成同一個檔案

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...FILES.map(f => new Request(f, {cache: 'no-cache'})), ...LIBS])).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => { // 刪掉舊的快取
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('nsysu-guard-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

self.addEventListener('fetch', e => {
  const url = e.request.url, host = new URL(url).hostname;
  if (e.request.method !== 'GET') return;
  if (url.startsWith(self.registration.scope)) e.respondWith(fresh(e, plain(url)));
  else if (['cdn.jsdelivr.net', 'fonts.googleapis.com', 'fonts.gstatic.com'].includes(host)) e.respondWith(saved(e)); // 3D 引擎和字型不會變，存過就直接用
});

async function fresh(e, key) {
  try {
    const r = await fetch(e.request.url, {cache: 'no-cache'});
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(key, copy))); }
    return r;
  } catch (err) {
    const old = await caches.match(key);
    if (old) return old;
    throw err;
  }
}

async function saved(e) {
  const old = await caches.match(e.request);
  if (old) return old;
  const r = await fetch(e.request);
  if (r.ok || r.type === 'opaque') { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
  return r;
}
