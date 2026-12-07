/* Learn with Yusuf – offline support. Network first (so daily updates arrive), cache as fallback. */
const VERSION = 'cy9701-v51';
const CORE = ['./', 'index.html', 'sims.js', 'games.js', 'extras.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'data/elements.json', 'ptable.json', 'data/ch01.json', 'data/ch02.json', 'data/ch03.json', 'data/ch04.json', 'data/ch05.json', 'data/ch06.json', 'data/ch07.json', 'data/ch08.json', 'data/ch09.json', 'data/ch10.json', 'data/ch11.json', 'data/ch12.json', 'data/ch13.json', 'data/ch14.json', 'data/ch15.json', 'data/ch16.json', 'data/ch17.json', 'data/ch18.json', 'data/ch19.json', 'data/ch20.json', 'data/ch21.json', 'data/ch22.json',
  'igcse.html', 'sims0620.js', 'fbsdk.js', 'school.js', 'testmaker.js', 'chapterart.js', 'subjects.js', 'challenge.js','calc.js', 'data/0620/ch01.json', 'data/0620/ch02.json', 'data/0620/ch03.json', 'data/0620/ch04.json', 'data/0620/ch05.json', 'data/0620/ch06.json', 'data/0620/ch07.json', 'data/0620/ch08.json', 'data/0620/ch09.json', 'data/0620/ch10.json', 'data/0620/ch11.json', 'data/0620/ch12.json', 'data/0620/ch13.json', 'data/0620/ch14.json', 'data/0620/ch15.json', 'data/0620/ch16.json', 'data/0620/ch17.json', 'data/0620/ch18.json', 'data/0620/ch19.json', 'data/0620/ch20.json', 'data/0620/ch21.json', 'data/0620/ch22.json', 'alevel.html', 'sims_a2.js', 'data/a2/ch01.json', 'data/a2/ch02.json', 'data/a2/ch03.json', 'data/a2/ch04.json', 'data/a2/ch05.json', 'data/a2/ch06.json', 'data/a2/ch07.json', 'data/a2/ch08.json', 'data/a2/ch09.json', 'data/a2/ch10.json', 'data/a2/ch11.json', 'data/a2/ch12.json', 'data/a2/ch13.json', 'data/a2/ch14.json', 'data/a2/ch15.json', 'psych-as.html', 'psych.js', 'data/psy-ch01.json', 'data/psy-ch02.json', 'data/psy-ch03.json', 'data/psy-ch04.json', 'data/psy-ch05.json', 'data/psy-ch06.json', 'data/psy-ch07.json', 'data/psy-ch08.json', 'data/psy-ch09.json', 'data/psy-ch10.json', 'data/psy-ch11.json', 'data/psy-ch12.json', 'data/psy-ch13.json', 'data/psy-ch14.json', 'data/psy-ch15.json', 'data/psy-ch16.json', 'data/psy-ch17.json', 'data/psy-ch18.json', 'data/psy-ch19.json', 'data/psy-ch20.json', 'data/psy-ch21.json', 'maths-as.html', 'maths.js', 'katex.min.js', 'katex.min.css', 'katex-auto-render.min.js', 'KaTeX_AMS-Regular.woff2', 'KaTeX_Caligraphic-Bold.woff2', 'KaTeX_Caligraphic-Regular.woff2', 'KaTeX_Fraktur-Bold.woff2', 'KaTeX_Fraktur-Regular.woff2', 'KaTeX_Main-Bold.woff2', 'KaTeX_Main-BoldItalic.woff2', 'KaTeX_Main-Italic.woff2', 'KaTeX_Main-Regular.woff2', 'KaTeX_Math-BoldItalic.woff2', 'KaTeX_Math-Italic.woff2', 'KaTeX_SansSerif-Bold.woff2', 'KaTeX_SansSerif-Italic.woff2', 'KaTeX_SansSerif-Regular.woff2', 'KaTeX_Script-Regular.woff2', 'KaTeX_Size1-Regular.woff2', 'KaTeX_Size2-Regular.woff2', 'KaTeX_Size3-Regular.woff2', 'KaTeX_Size4-Regular.woff2', 'KaTeX_Typewriter-Regular.woff2', 'm9709-ch01.json', 'm9709-ch02.json', 'm9709-ch03.json', 'm9709-ch04.json', 'm9709-ch05.json', 'm9709-ch06.json', 'm9709-ch07.json', 'm9709-ch08.json', 'm9709-ch09.json', 'm9709-ch10.json', 'm9709-ch11.json', 'm9709-ch12.json', 'm9709-ch13.json', 'm9709-ch14.json', 'm9709-ch15.json', 'm9709-ch16.json', 'm9709-ch17.json', 'm9709-ch18.json', 'm9709-ch19.json', 'maths-a2.html', 'm9709a-ch01.json', 'm9709a-ch02.json', 'm9709a-ch03.json', 'm9709a-ch04.json', 'm9709a-ch05.json', 'm9709a-ch06.json', 'm9709a-ch07.json', 'm9709a-ch08.json', 'm9709a-ch09.json', 'm9709a-ch10.json', 'm9709a-ch11.json', 'm9709a-ch12.json', 'm9709a-ch13.json', 'm9709a-ch14.json', 'm9709a-ch15.json', 'm9709a-ch16.json', 'm9709a-ch17.json', 'm9709a-ch18.json', 'm9709a-ch19.json'];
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
