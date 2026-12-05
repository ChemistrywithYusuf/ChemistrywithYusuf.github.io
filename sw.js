/* Learn with Yusuf – offline support. Network first (so daily updates arrive), cache as fallback. */
const VERSION = 'cy9701-v47';
const CORE = ['./', 'index.html', 'sims.js', 'games.js', 'extras.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'data/elements.json', 'ptable.json', 'data/ch01.json', 'data/ch02.json', 'data/ch03.json', 'data/ch04.json', 'data/ch05.json', 'data/ch06.json', 'data/ch07.json', 'data/ch08.json', 'data/ch09.json', 'data/ch10.json', 'data/ch11.json', 'data/ch12.json', 'data/ch13.json', 'data/ch14.json', 'data/ch15.json', 'data/ch16.json', 'data/ch17.json', 'data/ch18.json', 'data/ch19.json', 'data/ch20.json', 'data/ch21.json', 'data/ch22.json',
  'igcse.html', 'sims0620.js', 'fbsdk.js', 'school.js', 'testmaker.js', 'chapterart.js', 'subjects.js', 'challenge.js','calc.js', 'data/0620/ch01.json', 'data/0620/ch02.json', 'data/0620/ch03.json', 'data/0620/ch04.json', 'data/0620/ch05.json', 'data/0620/ch06.json', 'data/0620/ch07.json', 'data/0620/ch08.json', 'data/0620/ch09.json', 'data/0620/ch10.json', 'data/0620/ch11.json', 'data/0620/ch12.json', 'data/0620/ch13.json', 'data/0620/ch14.json', 'data/0620/ch15.json', 'data/0620/ch16.json', 'data/0620/ch17.json', 'data/0620/ch18.json', 'data/0620/ch19.json', 'data/0620/ch20.json', 'data/0620/ch21.json', 'data/0620/ch22.json', 'alevel.html', 'sims_a2.js', 'data/a2/ch01.json', 'data/a2/ch02.json', 'data/a2/ch03.json', 'data/a2/ch04.json', 'data/a2/ch05.json', 'data/a2/ch06.json', 'data/a2/ch07.json', 'data/a2/ch08.json', 'data/a2/ch09.json', 'data/a2/ch10.json', 'data/a2/ch11.json', 'data/a2/ch12.json', 'data/a2/ch13.json', 'data/a2/ch14.json', 'data/a2/ch15.json', 'psych-as.html', 'psych.js', 'data/9990/ch01.json', 'data/9990/ch02.json', 'data/9990/ch03.json', 'data/9990/ch04.json', 'data/9990/ch05.json', 'data/9990/ch06.json', 'data/9990/ch07.json', 'data/9990/ch08.json', 'data/9990/ch09.json', 'data/9990/ch10.json', 'data/9990/ch11.json', 'data/9990/ch12.json', 'data/9990/ch13.json', 'data/9990/ch14.json', 'data/9990/ch15.json', 'data/9990/ch16.json', 'data/9990/ch17.json', 'data/9990/ch18.json', 'data/9990/ch19.json', 'data/9990/ch20.json', 'data/9990/ch21.json'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => Promise.all(CORE.map(u => c.add(new Request(u, { cache: 'reload' })).catch(() => null)))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
const timeout = (ms) => new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), ms));
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const same = url.origin === location.origin;
  const font = /fonts\.(googleapis|gstatic)\.com$/.test(url.hostname);
  if (!same && !font) return;                     // YouTube etc. go straight to the network
  if (font) {                                     // fonts: cache first
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)); return res })));
    return;
  }
  const net = fetch(req).then(res => { if (res && res.ok) { const cp = res.clone(); caches.open(VERSION).then(c => c.put(req, cp)) } return res });
  const fallback = () => caches.match(req, { ignoreSearch: true }).then(r => r || (req.mode === 'navigate' ? caches.match('index.html') : null));
  e.respondWith(Promise.race([net, timeout(4000)])
    .catch(() => fallback().then(r => r || net))      // slow or offline: use the saved copy if there is one
    .catch(() => fallback().then(r => r || Response.error())));
});
