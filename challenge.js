/* Chemistry with Yusuf – Challenge assignments: three tries, a live class leaderboard, music and confetti.
   school.js calls window.CYC.run(ctx) with the assignment, its questions and functions to save and read the leaderboard. */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const app = () => document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmtT = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0') };
const TRIES = 3;

/* ---------- music: an original upbeat loop made in the browser (Web Audio), no audio files ---------- */
const Music = (() => {
  let ctx = null, master = null, timer = null, step = 0, next = 0, on = (localStorage.getItem('cy-ch-music') ?? '1') === '1';
  const BPM = 118, SPB = 60 / BPM / 2; // eighth notes
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]; // Am F C G
  const bassN = [45, 41, 36, 43];
  const lead = [76, 0, 74, 72, 0, 72, 74, 0, 72, 0, 69, 67, 0, 69, 72, 0, 67, 0, 69, 72, 0, 74, 76, 0, 74, 0, 72, 71, 0, 72, 74, 79];
  function tone(t, f, d, type, vol, dest) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(dest || master); o.start(t); o.stop(t + d + 0.05) }
  function hat(t, vol) { const b = ctx.createBuffer(1, ctx.sampleRate * 0.05, ctx.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 7000; g.gain.value = vol; s.buffer = b; s.connect(f); f.connect(g); g.connect(master); s.start(t) }
  function kick(t) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12); g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.2) }
  function schedule() {
    while (next < ctx.currentTime + 0.25) {
      const bar = Math.floor(step / 8) % 4, s = step % 8, t = next;
      if (s % 4 === 0) kick(t); hat(t, s % 2 ? 0.05 : 0.1);
      if (s % 2 === 0) tone(t, hz(bassN[bar] + (s === 6 ? 7 : 0)), SPB * 1.8, 'triangle', 0.22);
      tone(t, hz(prog[bar][s % 3] + 12), SPB * 0.9, 'square', 0.035);
      const ln = lead[step % 32]; if (ln) tone(t, hz(ln), SPB * 1.6, 'sawtooth', 0.04);
      step++; next += SPB;
    }
  }
  function ensure() { if (!ctx) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC(); master = ctx.createGain(); master.gain.value = 0.55; const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 5200; master.connect(lp); lp.connect(ctx.destination) } if (ctx.state === 'suspended') ctx.resume(); return true }
  return {
    get on() { return on },
    start() { if (!on || timer || !ensure()) return; step = 0; next = ctx.currentTime + 0.05; timer = setInterval(schedule, 60) },
    stop() { if (timer) { clearInterval(timer); timer = null } },
    toggle() { on = !on; localStorage.setItem('cy-ch-music', on ? '1' : '0'); if (!on) this.stop(); return on },
    click() { if (on && ensure()) tone(ctx.currentTime, 880, 0.08, 'triangle', 0.12) },
    fanfare(big) { if (!on || !ensure()) return; const t = ctx.currentTime; (big ? [72, 76, 79, 84, 79, 84] : [72, 76, 79]).forEach((n, i) => tone(t + i * 0.13, hz(n), 0.35, 'square', 0.08)) }
  };
})();

/* ---------- confetti ---------- */
function confetti() {
  const c = document.createElement('canvas'); c.className = 'cyc-conf'; document.body.appendChild(c); const g = c.getContext('2d');
  const W = c.width = innerWidth, H = c.height = innerHeight; const cols = ['#ffd23f', '#ff6a3d', '#4d8dff', '#3fcf8e', '#b48cff', '#ff8fb3'];
  const P = [...Array(160)].map(() => ({ x: W / 2 + (Math.random() - .5) * 200, y: H * .35, vx: (Math.random() - .5) * 14, vy: -Math.random() * 14 - 4, r: Math.random() * 6 + 4, c: cols[Math.random() * cols.length | 0], a: Math.random() * 6, va: (Math.random() - .5) * .4 }));
  let f = 0; (function loop() { g.clearRect(0, 0, W, H); P.forEach(p => { p.x += p.vx; p.y += p.vy; p.vy += .35; p.vx *= .99; p.a += p.va; g.save(); g.translate(p.x, p.y); g.rotate(p.a); g.fillStyle = p.c; g.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); g.restore() }); if (++f < 170) requestAnimationFrame(loop); else c.remove() })();
}

/* ---------- screens ---------- */
let CTX = null;
async function run(ctx) { CTX = ctx; await lobby() }
function triesUsed() { const p = CTX.prev; return p ? (p.tries || 1) : 0 }
function rankRows(rows) { return rows.slice().sort((a, b) => (b.best / (b.total || 1)) - (a.best / (a.total || 1)) || (a.bestTime || 1e9) - (b.bestTime || 1e9)) }
function podium(rows) {
  const top = rankRows(rows).slice(0, 3); const order = [1, 0, 2]; const medal = ['🥇', '🥈', '🥉'], cls = ['gold', 'silver', 'bronze'];
  if (!top.length) return '<p class="cyc-empty">No scores yet. Be the first on the leaderboard!</p>';
  return `<div class="cyc-pod">${order.filter(i => top[i]).map(i => { const r = top[i]; const me = r.uid === CTX.me.uid; return `<div class="cyc-pl ${cls[i]}${me ? ' me' : ''}"><div class="cyc-med">${medal[i]}</div><div class="cyc-nm">${esc(r.name)}${me ? ' (you)' : ''}</div><div class="cyc-sc">${Math.round(r.best / (r.total || 1) * 100)}%</div><div class="cyc-tm">${fmtT(r.bestTime || 0)}</div><div class="cyc-step">${i + 1}</div></div>` }).join('')}</div>`;
}
async function board() { try { return await CTX.board() } catch (e) { console.warn('leaderboard', e); return null } }
async function lobby(extra) {
  const a = CTX.a, used = triesUsed(), left = Math.max(0, TRIES - used), over = new Date() > new Date(a.due); const p = CTX.prev;
  app().innerHTML = `${CTX.head}<div class="cyc"><div class="cyc-hero"><div class="cyc-trophy" aria-hidden="true">🏆</div><div><div class="cyc-tag">Challenge</div><h2>${esc(a.title)}</h2><p>${CTX.Q.length} questions${a.mins ? ` · ${a.mins} minutes` : ''} · 3 tries · your best score counts</p></div>
     <button class="cyc-mute" id="cyc-mute" aria-pressed="${Music.on}" title="Music on or off">${Music.on ? '🔊 Music on' : '🔈 Music off'}</button></div>
    ${extra || ''}
    <div class="cyc-grid"><div class="cyc-card"><h3>Your tries</h3><div class="cyc-dots" aria-label="${left} of 3 tries left">${[0, 1, 2].map(i => `<span class="${i < used ? 'used' : ''}"></span>`).join('')}<b>${left} of 3 left</b></div>
      <p>${p ? `Best so far: <b>${p.score}/${p.total} (${Math.round(p.score / p.total * 100)}%)</b> in ${fmtT(p.bestTime || 0)}` : 'You have not tried yet.'}</p>
      ${over ? '<p class="cyc-note">The deadline has passed.</p>' : left ? `<button class="btn y cyc-go" id="cyc-go">${used ? `Try again (${left} ${left === 1 ? 'try' : 'tries'} left)` : 'Start the challenge'}</button><p class="small muted">Answer as many as you can, as fast as you can. Ties are broken by time.</p>` : '<p class="cyc-note">You have used all 3 tries. Your best score is in the gradebook.</p>'}
      ${(p && (left === 0 || over)) ? '<button class="btn alt" id="cyc-rev">See the answers</button>' : ''}</div>
     <div class="cyc-card"><h3>Leaderboard <span class="small muted">top 3</span></h3><div id="cyc-board"><p class="muted">Loading…</p></div></div></div><div id="cyc-r"></div></div>`;
  $('#cyc-mute').onclick = e => { const on = Music.toggle(); e.currentTarget.textContent = on ? '🔊 Music on' : '🔈 Music off'; e.currentTarget.setAttribute('aria-pressed', on) };
  const go = $('#cyc-go'); if (go) go.onclick = play;
  const rv = $('#cyc-rev'); if (rv) rv.onclick = review;
  const rows = await board(); const el = $('#cyc-board'); if (!el) return;
  if (!rows) { el.innerHTML = '<p class="muted">The leaderboard could not load. Check your connection.</p>'; return }
  const ranked = rankRows(rows); const myRank = ranked.findIndex(r => r.uid === CTX.me.uid) + 1;
  el.innerHTML = podium(rows) + (myRank > 3 ? `<p class="cyc-you">You are <b>#${myRank}</b> of ${ranked.length}. ${left ? 'One more try could put you on the podium!' : ''}</p>` : myRank ? `<p class="cyc-you">You are on the podium at <b>#${myRank}</b>!</p>` : '') + `<p class="small muted">${ranked.length} ${ranked.length === 1 ? 'student has' : 'students have'} taken part.</p>`;
}
function play() {
  const Q = CTX.Q, a = CTX.a; const ans = Array(Q.length).fill(null); let i = 0; const t0 = performance.now(); let tick = null; const limit = a.mins ? a.mins * 60 : 0;
  Music.start();
  const finish = async () => { clearInterval(tick); Music.stop(); const time = (performance.now() - t0) / 1000;
    const detail = Q.map((q, k) => ({ id: q.id, t: 'm', a: ans[k], c: q.a, s: ans[k] === q.a ? 1 : 0 })); const correct = detail.reduce((p, d) => p + d.s, 0);
    app().querySelector('.cyc-game').innerHTML = '<div class="cyc-wait">Marking…</div>';
    let res; try { res = await CTX.save({ correct, total: Q.length, time: Math.round(time), detail }) } catch (e) { res = { error: e } }
    if (res && res.prev) CTX.prev = res.prev;
    const best = res && res.better; const pct = Math.round(correct / Q.length * 100);
    if (best) { confetti(); Music.fanfare(true) } else Music.fanfare(false);
    await lobby(`<div class="cyc-result ${best ? 'best' : ''}"><div class="cyc-big">${pct}%</div><div><b>${correct} out of ${Q.length}</b> correct in ${fmtT(time)}${best ? '<div class="cyc-pb">⭐ New personal best! It has gone to the gradebook.</div>' : `<div>Your best is still ${CTX.prev ? CTX.prev.score + '/' + CTX.prev.total : ''}.</div>`}${res && res.error ? '<div class="err">Saved on this device; it will be sent when you are online.</div>' : ''}</div></div>`);
  };
  const draw = () => {
    const q = Q[i]; const opts = q.opts || [];
    app().innerHTML = `<div class="cyc cyc-game"><div class="cyc-top"><span class="cyc-qn">Question ${i + 1} of ${Q.length}</span><div class="cyc-bar"><i style="width:${i / Q.length * 100}%"></i></div><span class="cyc-clock" id="cyc-clock">${limit ? fmtT(limit) : '0:00'}</span><button class="cyc-mute sm" id="cyc-mute2" title="Music on or off">${Music.on ? '🔊' : '🔈'}</button></div>
      <div class="cyc-q">${q.stem || ''}</div>${q.table ? `<table class="t cyc-tab"><tr><th></th>${q.table.head.map(h => `<th>${h}</th>`).join('')}</tr>${q.table.rows.map((r, k) => `<tr><td><b>${'ABCD'[k]}</b></td>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>` : ''}
      <div class="cyc-opts">${'ABCD'.split('').slice(0, Math.max(4, opts.length) > 4 ? opts.length : 4).map((L, k) => `<button class="cyc-opt${ans[i] === L ? ' on' : ''}" data-a="${L}"><span>${L}</span><div>${opts[k] != null ? opts[k] : (q.table ? 'Row ' + L : '')}</div></button>`).join('')}</div>
      <div class="cyc-nav"><button class="btn alt" id="cyc-prev" ${i ? '' : 'disabled'}>← Back</button><button class="btn ${i === Q.length - 1 ? 'y' : 'alt'}" id="cyc-next">${i === Q.length - 1 ? 'Finish' : 'Skip →'}</button></div></div>`;
    document.querySelectorAll('.cyc-opt').forEach(b => b.onclick = () => { ans[i] = b.dataset.a; Music.click(); document.querySelectorAll('.cyc-opt').forEach(x => x.classList.toggle('on', x === b)); setTimeout(() => { if (i < Q.length - 1) { i++; draw() } else confirmFinish() }, 260) });
    $('#cyc-prev').onclick = () => { i--; draw() };
    $('#cyc-next').onclick = () => { if (i < Q.length - 1) { i++; draw() } else confirmFinish() };
    $('#cyc-mute2').onclick = e => { const on = Music.toggle(); e.currentTarget.textContent = on ? '🔊' : '🔈'; if (on) Music.start() };
  };
  const confirmFinish = () => { const blank = ans.filter(x => !x).length; if (blank && !confirm(`You have ${blank} unanswered question${blank > 1 ? 's' : ''}. Finish anyway?`)) return; finish() };
  tick = setInterval(() => { const el = document.getElementById('cyc-clock'); const s = (performance.now() - t0) / 1000; if (limit) { const r = limit - s; if (el) { el.textContent = fmtT(r); el.classList.toggle('low', r < 30) } if (r <= 0) finish() } else if (el) el.textContent = fmtT(s) }, 250);
  draw();
}
function review() {
  const p = CTX.prev; if (!p || !Array.isArray(p.detail)) return; const by = {}; CTX.Q.forEach(q => by[q.id] = q);
  $('#cyc-r').innerHTML = '<h2>Answers (your best try)</h2>' + p.detail.map((d, k) => { const q = by[d.id]; if (!q) return ''; return `<div class="card gb-q"><span class="small muted">Q${k + 1}</span> ${d.s ? '✔' : '✘'} your answer ${d.a || 'none'} · correct answer <b>${d.c}</b><div>${q.stem}</div>${q.exp ? `<p class="small">${q.exp}</p>` : ''}</div>` }).join('');
}

const CSS = `.cyc{--g1:#2b1a6b;--g2:#7a2fd8;--g3:#ff6a3d}
.cyc-hero{position:relative;display:flex;gap:18px;align-items:center;padding:22px 24px;border-radius:20px;color:#fff;background:linear-gradient(120deg,var(--g1),var(--g2) 60%,var(--g3));box-shadow:0 14px 30px rgba(60,20,120,.3);overflow:hidden;flex-wrap:wrap}
.cyc-hero:after{content:'';position:absolute;inset:-40%;background:radial-gradient(circle at 80% 20%,rgba(255,255,255,.25),transparent 40%);pointer-events:none}
.cyc-hero h2{margin:2px 0 4px;color:#fff;font-size:1.7rem}.cyc-hero p{margin:0;opacity:.9}.cyc-tag{display:inline-block;font-weight:800;font-size:.8rem;background:#ffd23f;color:#3a2600;border-radius:999px;padding:2px 10px}
.cyc-trophy{font-size:56px;filter:drop-shadow(0 6px 10px rgba(0,0,0,.3));animation:cycbob 2.4s ease-in-out infinite}@keyframes cycbob{50%{transform:translateY(-6px) rotate(-4deg)}}
.cyc-mute{margin-left:auto;position:relative;z-index:1;background:rgba(255,255,255,.18);color:#fff;border:1px solid rgba(255,255,255,.4);border-radius:999px;padding:6px 14px;font-weight:700;cursor:pointer}.cyc-mute.sm{margin-left:0;padding:4px 10px;background:var(--soft,#eef2fb);color:inherit;border-color:var(--line,#dde3ee)}
.cyc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:16px;margin-top:16px}.cyc-card{background:var(--card,#fff);border:1px solid var(--line,#dde3ee);border-radius:18px;padding:18px 20px;box-shadow:0 6px 18px rgba(20,32,74,.06)}.cyc-card h3{margin:0 0 10px}
.cyc-dots{display:flex;gap:10px;margin:6px 0 12px;align-items:center}.cyc-dots b{margin-left:6px}.cyc-dots span{width:26px;height:26px;border-radius:50%;background:linear-gradient(135deg,#ffd23f,#ff8a3d);box-shadow:0 3px 8px rgba(255,138,61,.4)}.cyc-dots span.used{background:var(--line,#dde3ee);box-shadow:none}
.cyc-go{font-size:1.1rem;padding:12px 22px;animation:cycpulse 1.8s infinite}@keyframes cycpulse{50%{box-shadow:0 0 0 8px rgba(255,210,63,.25)}}.cyc-note{font-weight:700}
.cyc-pod{display:flex;justify-content:center;align-items:flex-end;gap:10px;margin:8px 0}.cyc-pl{flex:1;max-width:130px;text-align:center}.cyc-med{font-size:30px}.cyc-nm{font-weight:800;font-size:.92rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.cyc-sc{font-weight:800;font-size:1.2rem}.cyc-tm{font-size:.8rem;opacity:.7}
.cyc-step{margin-top:6px;border-radius:10px 10px 0 0;color:#fff;font-weight:900;font-size:1.4rem;display:flex;align-items:center;justify-content:center}.gold .cyc-step{height:86px;background:linear-gradient(#ffd23f,#e3a800)}.silver .cyc-step{height:62px;background:linear-gradient(#cfd8e3,#97a3b3)}.bronze .cyc-step{height:46px;background:linear-gradient(#f0a46a,#b8682e)}
.cyc-pl.me .cyc-nm{color:#7a2fd8}.cyc-you{text-align:center;margin:6px 0}.cyc-empty{text-align:center;padding:24px 0;opacity:.8}
.cyc-result{display:flex;gap:18px;align-items:center;margin-top:16px;padding:16px 20px;border-radius:18px;background:var(--soft,#eef2fb);border:1px solid var(--line,#dde3ee)}.cyc-result.best{background:linear-gradient(120deg,#fff7d6,#ffe3f0);border-color:#ffd23f}.cyc-big{font-size:2.6rem;font-weight:900;color:#7a2fd8}.cyc-pb{margin-top:4px;font-weight:800;color:#b25d00}
.cyc-game{max-width:820px;margin:0 auto}.cyc-top{display:flex;align-items:center;gap:12px;margin-bottom:16px}.cyc-qn{font-weight:800;white-space:nowrap}.cyc-bar{flex:1;height:10px;border-radius:999px;background:var(--line,#dde3ee);overflow:hidden}.cyc-bar i{display:block;height:100%;background:linear-gradient(90deg,#7a2fd8,#ff6a3d);transition:width .3s}
.cyc-clock{font:800 1.1rem/1 ui-monospace,Consolas,monospace;padding:6px 10px;border-radius:10px;background:var(--soft,#eef2fb)}.cyc-clock.low{background:#ffe0dc;color:#b3261e;animation:cycpulse 1s infinite}
.cyc-q{font-size:1.15rem;line-height:1.55;background:var(--card,#fff);border:1px solid var(--line,#dde3ee);border-radius:16px;padding:18px 20px}.cyc-tab{margin:10px 0}
.cyc-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px;margin:14px 0}.cyc-opt{display:flex;gap:12px;align-items:center;text-align:left;padding:14px 16px;border-radius:14px;border:2px solid var(--line,#dde3ee);background:var(--card,#fff);color:inherit;font:inherit;cursor:pointer;transition:transform .12s,border-color .12s,box-shadow .12s}
.cyc-opt:hover{transform:translateY(-2px);border-color:#b48cff;box-shadow:0 6px 16px rgba(122,47,216,.15)}.cyc-opt span{flex:none;width:34px;height:34px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:900;background:#efe6ff;color:#5b21b6}.cyc-opt.on{border-color:#7a2fd8;background:#f6f0ff}.cyc-opt.on span{background:#7a2fd8;color:#fff}
.cyc-nav{display:flex;justify-content:space-between}.cyc-wait{text-align:center;padding:60px;font-size:1.3rem;font-weight:800}
.cyc-conf{position:fixed;inset:0;pointer-events:none;z-index:9999}
[data-theme=dark] .cyc-opt span{background:#3b2a66;color:#e8dcff}[data-theme=dark] .cyc-opt.on{background:#2a1f4a}
@media(prefers-reduced-motion:reduce){.cyc-trophy,.cyc-go,.cyc-clock.low{animation:none}}`;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
window.CYC = { run, Music };
})();
