// シモッピーをアプリとして動かすための裏方ファイル（サービスワーカー）
// ・ネットにつながらないときでも、前に開いた画面を表示できるようにする
// ・今後、プッシュ通知を受け取る役目もここに追加する

// ファイルの中身を大きく変えたら、この番号を上げると古い保存分が入れ替わる
const CACHE_NAME = 'shimoppy-v1';

// 最初にスマホへ保存しておくファイル
const APP_FILES = [
  './shimoppy_voice_demo.html',
  './shimoppy_persona.js',
  './manifest.webmanifest',
  './images/icons/icon-192.png',
  './images/icons/icon-512.png',
  './images/web/shimoppy_avatar.jpg',
  './images/web/shimoppy_normal.jpg',
  './images/web/shimoppy_happy.jpg',
  './images/web/shimoppy_surprised.jpg',
  './images/web/shimoppy_thinking.jpg',
  './images/web/shimoppy_talk.jpg',
  './images/web/shimoppy_blink.jpg'
];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE_NAME).then((cache) => cache.addAll(APP_FILES)));
  self.skipWaiting();
});

// 古い番号の保存分を消す
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((names) => Promise.all(
      names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name))
    ))
  );
  self.clients.claim();
});

// まずネットから最新を取りに行き、つながらないときだけ保存分を使う。
// （ファイルを直したらすぐ反映されるように、保存分は「予備」として使う）
// Difyなど、ほかのサイトへの通信には手を出さない。
self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || new URL(request.url).origin !== self.location.origin) return;

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
        }
        return response;
      })
      .catch(() => caches.match(request).then((cached) => {
        if (cached) return cached;
        throw new Error(`オフラインで、保存分もありません: ${request.url}`);
      }))
  );
});
