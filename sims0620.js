/* Chemistry with Yusuf – IGCSE 0620 simulations. Each SIMS[name](el) builds a sim inside el. */
window.SIMS = window.SIMS || {};
(function () {
const $q = (el, s) => el.querySelector(s);
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim() || '#1d7fd1';
function loop(el, f) { let last = performance.now(); const t = now => { if (!el.isConnected) return; f(Math.min(0.05, (now - last) / 1000)); last = now; requestAnimationFrame(t) }; requestAnimationFrame(t) }
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Ch 1: particles in three states + live heating/cooling curve ---------------- */
SIMS.states = function (el) {
  const MP = 0, BP = 100;                         // water-like substance
  el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center">
    <button class="btn alt" data-c>❄ Cool</button><button class="btn alt" data-p>⏸ Hold</button><button class="btn y" data-h>🔥 Heat</button>
    <button class="btn alt" data-r>Reset</button><span class="small muted" style="flex:1">Substance: water (m.p. 0 °C, b.p. 100 °C)</span></div>
   <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
    <canvas data-k width="300" height="220" style="flex:1 1 260px;max-width:340px;border:1px solid var(--line);border-radius:10px;background:var(--card)"></canvas>
    <svg data-g viewBox="0 0 320 220" style="flex:1 1 260px;max-width:380px"></svg></div>
   <div class="simfb ok" data-o></div>`;
  const cv = $q(el, '[data-k]'), x = cv.getContext('2d'); const N = 36;
  let T, E, dir, hist, P;
  function reset() { T = -30; E = 0; dir = 0; hist = [[0, T]]; P = [];
    for (let i = 0; i < N; i++) { const gx = 60 + (i % 6) * 18, gy = 120 + Math.floor(i / 6) * 18; P.push({ hx: gx, hy: gy, x: gx, y: gy, vx: 0, vy: 0 }) } }
  reset();
  // energy model: E is "melt progress" 0..1 at MP and "boil progress" 0..1 at BP
  let melt = 0, boil = 0, t = 0;
  function state() { if (T < MP || (T === MP && melt < 1)) return T === MP ? 'melting / freezing (solid + liquid)' : 'solid'; if (T < BP || (T === BP && boil < 1)) return T === BP ? 'boiling / condensing (liquid + gas)' : 'liquid'; return 'gas' }
  function step(dt) {
    const rate = 30 * dt * dir;                     // heat per frame
    if (dir) {
      t += dt;
      if (T === MP && ((dir > 0 && melt < 1) || (dir < 0 && melt > 0))) melt = Math.max(0, Math.min(1, melt + rate / 40));
      else if (T === BP && ((dir > 0 && boil < 1) || (dir < 0 && boil > 0))) boil = Math.max(0, Math.min(1, boil + rate / 120));
      else { let nT = T + rate; if (T < MP && nT >= MP) nT = MP; if (T > MP && nT <= MP) { nT = MP; melt = 1 } if (T < BP && nT >= BP) { nT = BP; boil = 0 } if (T > BP && nT <= BP) { nT = BP; boil = 1 } T = Math.max(-30, Math.min(140, nT)); if (T === -30 || T === 140) dir = 0 }
      if (hist.length < 400 && t - hist[hist.length - 1][0] > 0.15) hist.push([t, T]);
    }
    // particles
    const free = T < MP ? 0 : T === MP ? melt : 1, gas = T < BP ? 0 : T === BP ? boil : 1;
    const sp = 20 + Math.max(0, T + 30) * 1.4;
    P.forEach((p, i) => {
      const isGas = i < N * gas, isFree = i < N * free;
      if (!isFree) { p.x = p.hx + (Math.random() - .5) * (1 + (T + 30) / 12); p.y = p.hy + (Math.random() - .5) * (1 + (T + 30) / 12); p.vx = p.vy = 0; return }
      if (!p.vx && !p.vy) { const a = Math.random() * 6.28; p.vx = Math.cos(a) * sp; p.vy = Math.sin(a) * sp }
      const k = sp / Math.hypot(p.vx, p.vy); p.vx *= k; p.vy *= k;
      p.x += p.vx * dt; p.y += p.vy * dt;
      const top = isGas ? 10 : 112;              // liquid stays in bottom part
      if (p.x < 10) { p.x = 10; p.vx *= -1 } if (p.x > 290) { p.x = 290; p.vx *= -1 }
      if (p.y < top) { p.y = top; p.vy = Math.abs(p.vy) } if (p.y > 210) { p.y = 210; p.vy *= -1 }
      if (!isGas && !reduce) { p.vx += (Math.random() - .5) * 40; p.vy += (Math.random() - .5) * 40 }
    });
  }
  function draw() {
    x.clearRect(0, 0, 300, 220); x.fillStyle = css('--cyan');
    P.forEach(p => { x.beginPath(); x.arc(p.x, p.y, 7, 0, 6.29); x.fill() });
    x.fillStyle = css('--ink') || '#000'; x.font = '13px sans-serif'; x.fillText(`${Math.round(T)} °C`, 12, 20);
    const tm = Math.max(10, hist[hist.length - 1][0]), X = v => 40 + v / tm * 270, Y = v => 195 - (v + 30) / 170 * 180;
    $q(el, '[data-g]').innerHTML = `<path d="M40 10V195H312" fill="none" stroke="currentColor"/><line x1="40" x2="312" y1="${Y(0)}" y2="${Y(0)}" stroke="#999" stroke-dasharray="4 4"/><line x1="40" x2="312" y1="${Y(100)}" y2="${Y(100)}" stroke="#999" stroke-dasharray="4 4"/>
      <text x="2" y="${Y(0) + 4}" font-size="11" fill="currentColor">0 °C</text><text x="0" y="${Y(100) + 4}" font-size="11" fill="currentColor">100 °C</text><text x="240" y="214" font-size="12" fill="currentColor">time →</text>
      <polyline fill="none" stroke="${css('--cyan')}" stroke-width="3" points="${hist.concat([[t, T]]).map(([a, b]) => X(a) + ',' + Y(b)).join(' ')}"/>`;
    const s = state(); const flat = s.includes('/');
    $q(el, '[data-o]').innerHTML = `<b>${s[0].toUpperCase() + s.slice(1)}</b> at ${Math.round(T)} °C. ` + (s === 'solid' ? 'Particles vibrate about fixed positions in a regular lattice.' : s === 'liquid' ? 'Particles are close together but random, sliding past each other.' : s === 'gas' ? 'Particles are far apart and move quickly in all directions.' : (dir > 0 ? 'Energy is being taken in to overcome the attractive forces, so the temperature stays constant.' : dir < 0 ? 'Energy is being released as attractive forces form, so the temperature stays constant.' : 'Heat or cool to continue the change of state.')) + (flat ? ' <i>Notice the flat section on the graph.</i>' : '');
  }
  $q(el, '[data-h]').onclick = () => dir = 1; $q(el, '[data-c]').onclick = () => dir = -1; $q(el, '[data-p]').onclick = () => dir = 0;
  $q(el, '[data-r]').onclick = () => { reset(); melt = 0; boil = 0; t = 0 };
  loop(el, dt => { step(dt); draw() });
};

/* ---------------- Ch 1: diffusion race in a tube ---------------- */
const GASES = { 'ammonia, NH₃': 17, 'hydrogen chloride, HCl': 36.5, 'hydrogen, H₂': 2, 'methane, CH₄': 16, 'carbon dioxide, CO₂': 44, 'chlorine, Cl₂': 71, 'hydrogen bromide, HBr': 81, 'sulfur dioxide, SO₂': 64 };
SIMS.diffuse = function (el) {
  const ks = Object.keys(GASES);
  el.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap"><label class="small">Left end <select class="sel" data-a>${ks.map(k => `<option>${k}</option>`).join('')}</select></label>
   <label class="small">Right end <select class="sel" data-b>${ks.map((k, i) => `<option ${i === 1 ? 'selected' : ''}>${k}</option>`).join('')}</select></label><button class="btn y" data-go>Release the gases</button></div>
   <svg data-s viewBox="0 0 600 90" style="width:100%;display:block;margin-top:8px"></svg><div class="simfb ok" data-o>Predict: where will the two gases meet? Then press Release.</div>`;
  const s = $q(el, '[data-s]'); let run = false, pa = 0, pb = 0, met = false;
  function draw() {
    const A = $q(el, '[data-a]').value, B = $q(el, '[data-b]').value;
    s.innerHTML = `<rect x="30" y="30" width="540" height="30" rx="15" fill="none" stroke="currentColor" stroke-width="2"/><rect x="18" y="26" width="20" height="38" rx="5" fill="#9fc3ef"/><rect x="562" y="26" width="20" height="38" rx="5" fill="#f5b7b1"/>
      <rect x="40" y="34" width="${pa * 520}" height="22" fill="#1d7fd1" opacity=".35"/><rect x="${560 - pb * 520}" y="34" width="${pb * 520}" height="22" fill="#e0457b" opacity=".35"/>
      ${met ? `<rect x="${40 + pa * 520 - 4}" y="32" width="8" height="26" fill="#fff" stroke="#888"/>` : ''}
      <text x="40" y="20" font-size="13" fill="currentColor">${A} (Mr = ${GASES[A]})</text><text x="560" y="20" font-size="13" text-anchor="end" fill="currentColor">${B} (Mr = ${GASES[B]})</text>
      <text x="300" y="84" font-size="11" text-anchor="middle" fill="currentColor">middle of tube</text><line x1="300" x2="300" y1="62" y2="72" stroke="currentColor"/>`;
  }
  $q(el, '[data-go]').onclick = () => { pa = pb = 0; met = false; run = true };
  el.querySelectorAll('select').forEach(x => x.onchange = () => { pa = pb = 0; met = false; run = false; draw(); $q(el, '[data-o]').textContent = 'Predict: where will the two gases meet? Then press Release.' });
  loop(el, dt => {
    if (run) { const A = GASES[$q(el, '[data-a]').value], B = GASES[$q(el, '[data-b]').value], va = 1 / Math.sqrt(A), vb = 1 / Math.sqrt(B), k = 0.6 * dt / (va + vb) ;
      pa += va * k; pb += vb * k;
      if (pa + pb >= 1) { const f = va / (va + vb); pa = f; pb = 1 - f; run = false; met = true;
        const pc = Math.round(f * 100), A_ = $q(el, '[data-a]').value.split(',')[0], B_ = $q(el, '[data-b]').value.split(',')[0];
        $q(el, '[data-o]').innerHTML = A === B ? 'Same M<sub>r</sub>: the gases meet in the middle.' : `They meet ${pc}% of the way from the left. <b>${A < B ? A_ : B_}</b> has the lower M<sub>r</sub>, so its molecules move faster and travel further before the gases meet.` + ((/ammonia/.test(A_ + B_) && /hydrogen (chloride|bromide)/.test(A_ + B_)) ? ' Here a white ring of the ammonium salt forms where they meet.' : '') } }
    draw();
  });
};
/* ---------------- Ch 2: atom and ion builder (shells 2,8,8 for Z = 1–20) ---------------- */
SIMS.atombuild = function (el, EL) {
  let p = 6, n = 6, e = 6, target = null;
  el.innerHTML = `<div style="display:flex;gap:12px;flex-wrap:wrap;align-items:center"><svg data-s viewBox="-130 -130 260 260" style="flex:0 1 260px;max-width:260px"></svg>
   <div style="flex:1 1 220px"><div data-r style="font-size:18px;margin-bottom:8px"></div>
   ${[['p', 'Protons'], ['n', 'Neutrons'], ['e', 'Electrons']].map(([k, l]) => `<div class="row" style="gap:6px;align-items:center;margin:4px 0"><span style="width:80px">${l}</span><button class="btn alt" data-d="${k}-">−</button><b data-v="${k}" style="width:28px;text-align:center"></b><button class="btn alt" data-d="${k}+">+</button></div>`).join('')}
   <div class="row" style="gap:6px;margin-top:8px"><button class="btn alt" data-x="neu">Make neutral</button><button class="btn y" data-x="ch">Challenge me</button></div></div></div><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s);
  function shells(k) { const c = []; for (const cap of [2, 8, 8, 2]) { if (k <= 0) break; c.push(Math.min(cap, k)); k -= cap } return c }
  function draw() {
    p = Math.max(1, Math.min(20, p)); n = Math.max(0, Math.min(26, n)); e = Math.max(0, Math.min(22, e));
    el.querySelectorAll('[data-v]').forEach(b => b.textContent = { p, n, e }[b.dataset.v]);
    const X = EL[p - 1], A = p + n, ch = p - e, sh = shells(e);
    let g = `<circle r="16" fill="#f2b705"/><text y="5" text-anchor="middle" font-size="12" fill="#14204a">${p}p ${n}n</text>`;
    sh.forEach((k, i) => { const r = 34 + i * 26; g += `<circle r="${r}" fill="none" stroke="currentColor" opacity=".35"/>`;
      for (let j = 0; j < k; j++) { const a = j / k * 6.283 - 1.57; g += `<circle cx="${(r * Math.cos(a)).toFixed(1)}" cy="${(r * Math.sin(a)).toFixed(1)}" r="5" fill="#1d7fd1"/>` } });
    q('[data-s]').innerHTML = g;
    const chs = ch === 0 ? '' : (Math.abs(ch) === 1 ? '' : Math.abs(ch)) + (ch > 0 ? '+' : '−');
    q('[data-r]').innerHTML = `<b>${X.n || X.s}</b> &nbsp; <span style="font-size:22px"><sup>${A}</sup><sub>${p}</sub>${X.s}<sup>${chs}</sup></span><br><span class="small">configuration ${sh.join(',') || '—'}${ch === 0 ? ' · neutral atom' : ch > 0 ? ` · positive ion (lost ${ch} electron${ch > 1 ? 's' : ''})` : ` · negative ion (gained ${-ch} electron${ch < -1 ? 's' : ''})`}</span>`;
    let msg = `Protons decide the element (${p} → ${X.s}). Neutrons = ${A} − ${p} = ${n}.`;
    if (target) { const ok = p === target.p && n === target.n && e === target.e; msg = `<b>Challenge:</b> build ${target.label}. ` + (ok ? '✅ Correct! Press Challenge me for another.' : 'Keep adjusting…') }
    q('[data-o]').innerHTML = msg;
  }
  el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const [k, s] = [b.dataset.d[0], b.dataset.d[1]]; const d = s === '+' ? 1 : -1; if (k === 'p') p += d; if (k === 'n') n += d; if (k === 'e') e += d; draw() });
  q('[data-x="neu"]').onclick = () => { e = p; draw() };
  q('[data-x="ch"]').onclick = () => { const z = 1 + Math.floor(Math.random() * 20), X = EL[z - 1], m = Math.round(X.ar) + (Math.random() < .3 ? 1 : 0);
    const ions = { 3: 1, 11: 1, 19: 1, 4: 2, 12: 2, 20: 2, 13: 3, 8: -2, 16: -2, 9: -1, 17: -1, 7: -3 }; const c = Math.random() < .5 && ions[z] ? ions[z] : 0;
    const chs = c === 0 ? '' : (Math.abs(c) === 1 ? '' : Math.abs(c)) + (c > 0 ? '+' : '−');
    target = { p: z, n: m - z, e: z - c, label: `<sup>${m}</sup><sub>${z}</sub>${X.s}<sup>${chs}</sup>` }; p = 1; n = 0; e = 1; draw() };
  draw();
};

/* ---------------- Ch 2: relative atomic mass mixer ---------------- */
const ISO = { chlorine: [35, 37, 35.5], copper: [63, 65, 63.5], boron: [10, 11, 10.8], lithium: [6, 7, 6.9], bromine: [79, 81, 79.9], gallium: [69, 71, 69.7], rubidium: [85, 87, 85.5] };
SIMS.armix = function (el) {
  el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><select class="sel" data-e>${Object.keys(ISO).map(k => `<option>${k}</option>`).join('')}</select>
   <input type="range" min="0" max="100" value="50" data-a style="flex:1;min-width:180px" aria-label="abundance of the lighter isotope"><span class="small">← more heavy isotope · more light isotope →</span></div>
   <svg data-s viewBox="0 0 520 120" style="width:100%;display:block;margin-top:6px"></svg><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s);
  function go() { const [m1, m2, real] = ISO[q('[data-e]').value], a = +q('[data-a]').value, b = 100 - a, ar = (m1 * a + m2 * b) / 100;
    const X = v => 60 + (v - m1) / (m2 - m1) * 400;
    q('[data-s]').innerHTML = `<line x1="40" x2="480" y1="70" y2="70" stroke="currentColor"/><rect x="${X(m1) - 18}" y="${70 - a * .55}" width="36" height="${a * .55}" fill="#1d7fd1"/><rect x="${X(m2) - 18}" y="${70 - b * .55}" width="36" height="${b * .55}" fill="#e0457b"/>
      <text x="${X(m1)}" y="90" text-anchor="middle" font-size="13" fill="currentColor">mass ${m1}: ${a}%</text><text x="${X(m2)}" y="90" text-anchor="middle" font-size="13" fill="currentColor">mass ${m2}: ${b}%</text>
      <path d="M${X(ar)} 100 l-7 12h14z" fill="#f2b705"/><text x="${X(ar)}" y="22" text-anchor="middle" font-size="13" fill="currentColor">A<tspan font-size="10" dy="3">r</tspan><tspan dy="-3"> = ${ar.toFixed(2)}</tspan></text><line x1="${X(ar)}" x2="${X(ar)}" y1="28" y2="100" stroke="#f2b705" stroke-dasharray="3 3"/>`;
    const close = Math.abs(ar - real) < 0.05;
    q('[data-o]').innerHTML = `A<sub>r</sub> = (${m1} × ${a} + ${m2} × ${b}) ÷ 100 = <b>${ar.toFixed(2)}</b>. The real A<sub>r</sub> of ${q('[data-e]').value} is ${real}. ` + (close ? '✅ You have matched it: these are close to the natural abundances.' : `Move the slider ${ar > real ? 'right' : 'left'} to get closer.`) }
  q('[data-e]').onchange = go; q('[data-a]').oninput = go; go();
};

/* ---------------- Ch 3: ionic bond former (dot-and-cross) ---------------- */
const MET = { Li: 1, Na: 1, K: 1, Mg: 2, Ca: 2, Al: 3 }, NON = { F: 1, Cl: 1, Br: 1, O: 2, S: 2, N: 3 };
const NN = { Li: 'lithium', Na: 'sodium', K: 'potassium', Mg: 'magnesium', Ca: 'calcium', Al: 'aluminium', F: 'fluoride', Cl: 'chloride', Br: 'bromide', O: 'oxide', S: 'sulfide', N: 'nitride' };
SIMS.ionform = function (el) {
  let step = 0;
  el.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap;align-items:center"><select class="sel" data-m>${Object.keys(MET).map(k => `<option>${k}</option>`).join('')}</select> + <select class="sel" data-n>${Object.keys(NON).map(k => `<option ${k === 'Cl' ? 'selected' : ''}>${k}</option>`).join('')}</select>
   <button class="btn y" data-g>Transfer electrons</button><button class="btn alt" data-r>Reset</button></div>
   <div style="overflow-x:auto"><svg data-s viewBox="0 0 640 200" style="width:100%;min-width:480px;display:block;margin-top:8px"></svg></div><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s);
  const gcd = (a, b) => b ? gcd(b, a % b) : a;
  function atom(x, y, sym, n, mode) { // mode 'atom' outer n own electrons; 'anion' 8 with (8-gain) dots + gain crosses; 'cation' empty
    let g = `<circle cx="${x}" cy="${y}" r="34" fill="none" stroke="currentColor" opacity=".4"/><text x="${x}" y="${y + 6}" text-anchor="middle" font-size="18" font-weight="700" fill="currentColor">${sym}</text>`;
    const pts = (k) => [...Array(k)].map((_, i) => { const a = i / 8 * 6.283 - 1.57; return [x + 34 * Math.cos(a), y + 34 * Math.sin(a)] });
    if (mode.t === 'atom') pts(8).slice(0, mode.k).forEach(([a, b]) => g += mode.cross ? `<text x="${a}" y="${b + 5}" text-anchor="middle" font-size="16" fill="#e0457b">×</text>` : `<circle cx="${a}" cy="${b}" r="4.5" fill="#1d7fd1"/>`);
    if (mode.t === 'anion') pts(8).forEach(([a, b], i) => g += i < mode.own ? `<circle cx="${a}" cy="${b}" r="4.5" fill="#1d7fd1"/>` : `<text x="${a}" y="${b + 5}" text-anchor="middle" font-size="16" fill="#e0457b">×</text>`);
    if (mode.t !== 'atom') g += `<path d="M${x - 38} ${y - 44}h-6v88h6M${x + 38} ${y - 44}h6v88h-6" fill="none" stroke="currentColor" stroke-width="2" opacity=".7"/><text x="${x + 48}" y="${y - 40}" font-size="15" fill="currentColor">${mode.ch}</text>`;
    return g;
  }
  function draw() {
    const m = q('[data-m]').value, n = q('[data-n]').value, a = MET[m], b = NON[n], L = a * b / gcd(a, b), cm = L / a, cn = L / b;
    const sup = (v, s) => (v === 1 ? '' : v) + s;
    const total = cm + cn, gap = 600 / total; let g = '', x = gap / 2 + 20;
    for (let i = 0; i < cm; i++, x += gap) g += atom(x, 100, m, a, step ? { t: 'cation', ch: sup(a, '+') } : { t: 'atom', k: a, cross: true });
    for (let i = 0; i < cn; i++, x += gap) g += atom(x, 100, n, 8 - b, step ? { t: 'anion', own: 8 - b, ch: sup(b, '−') } : { t: 'atom', k: 8 - b });
    q('[data-s]').innerHTML = g;
    const f = `${m}${cm > 1 ? '<sub>' + cm + '</sub>' : ''}${n}${cn > 1 ? '<sub>' + cn + '</sub>' : ''}`;
    q('[data-o]').innerHTML = step === 0 ? `Outer shells only. Each ${m} atom has <b>${a}</b> outer electron${a > 1 ? 's' : ''} (×); each ${n} atom has <b>${8 - b}</b> (•). Press <b>Transfer electrons</b>.`
      : `Each ${m} atom loses ${a} electron${a > 1 ? 's' : ''} → ${m}<sup>${sup(a, '+')}</sup>. Each ${n} atom gains ${b} → ${n}<sup>${sup(b, '−')}</sup> with a full outer shell of 8. Electrons lost (${cm} × ${a}) = electrons gained (${cn} × ${b}) = ${L}, so the formula is <b>${f}</b> (${NN[m]} ${NN[n]}). The ions are held by strong electrostatic attraction: an <b>ionic bond</b>.`;
  }
  q('[data-g]').onclick = () => { step = 1; draw() }; q('[data-r]').onclick = () => { step = 0; draw() };
  el.querySelectorAll('select').forEach(x => x.onchange = () => { step = 0; draw() }); draw();
};

/* ---------------- Ch 4: formula builder from ions ---------------- */
const CAT = { 'sodium Na⁺': ['Na', 1], 'potassium K⁺': ['K', 1], 'ammonium NH₄⁺': ['NH₄', 1, 1], 'silver Ag⁺': ['Ag', 1], 'copper(I) Cu⁺': ['Cu', 1], 'magnesium Mg²⁺': ['Mg', 2], 'calcium Ca²⁺': ['Ca', 2], 'copper(II) Cu²⁺': ['Cu', 2], 'zinc Zn²⁺': ['Zn', 2], 'iron(II) Fe²⁺': ['Fe', 2], 'iron(III) Fe³⁺': ['Fe', 3], 'aluminium Al³⁺': ['Al', 3] };
const AN = { 'chloride Cl⁻': ['Cl', 1], 'bromide Br⁻': ['Br', 1], 'hydroxide OH⁻': ['OH', 1, 1], 'nitrate NO₃⁻': ['NO₃', 1, 1], 'oxide O²⁻': ['O', 2], 'sulfide S²⁻': ['S', 2], 'sulfate SO₄²⁻': ['SO₄', 2, 1], 'carbonate CO₃²⁻': ['CO₃', 2, 1], 'nitride N³⁻': ['N', 3], 'phosphate PO₄³⁻': ['PO₄', 3, 1] };
SIMS.formula = function (el) {
  el.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap"><select class="sel" data-c>${Object.keys(CAT).map(k => `<option>${k}</option>`).join('')}</select><select class="sel" data-a>${Object.keys(AN).map(k => `<option>${k}</option>`).join('')}</select></div>
   <div data-v style="margin:10px 0;display:flex;gap:6px;flex-wrap:wrap;align-items:center"></div><div class="simfb ok" data-o style="font-size:16px"></div>`;
  const q = s => el.querySelector(s), gcd = (a, b) => b ? gcd(b, a % b) : a, sub = n => String(n).split('').map(d => '₀₁₂₃₄₅₆₇₈₉'[d]).join('');
  function go() { const C = CAT[q('[data-c]').value], A = AN[q('[data-a]').value], L = C[1] * A[1] / gcd(C[1], A[1]), nc = L / C[1], na = L / A[1];
    const part = (x, n) => n === 1 ? x[0] : (x[2] ? `(${x[0]})${sub(n)}` : x[0] + sub(n));
    const chip = (x, sign, bg) => `<span style="background:${bg};color:#14204a;border-radius:8px;padding:6px 10px;font-weight:700">${x[0]}<sup>${x[1] > 1 ? x[1] : ''}${sign}</sup></span>`;
    q('[data-v]').innerHTML = [...Array(nc)].map(() => chip(C, '+', '#f9d97a')).join('') + '<span style="width:12px"></span>' + [...Array(na)].map(() => chip(A, '−', '#a9d0f5')).join('');
    const name = q('[data-c]').value.split(' ')[0] + ' ' + q('[data-a]').value.split(' ')[0];
    q('[data-o]').innerHTML = `Positive charge: ${nc} × (+${C[1]}) = +${L}. Negative charge: ${na} × (−${A[1]}) = −${L}. Total = 0.<br><b>${name} = ${part(C, nc)}${part(A, na)}</b>` + ((C[2] && nc > 1) || (A[2] && na > 1) ? '<br><span class="small">Brackets show that the whole polyatomic ion is repeated.</span>' : '') }
  el.querySelectorAll('select').forEach(x => x.onchange = go); go();
};

/* ---------------- Ch 4: equation balancer ---------------- */
const EQS = [
  [['H₂', { H: 2 }], ['O₂', { O: 2 }], '→', ['H₂O', { H: 2, O: 1 }]],
  [['Mg', { Mg: 1 }], ['O₂', { O: 2 }], '→', ['MgO', { Mg: 1, O: 1 }]],
  [['Na', { Na: 1 }], ['Cl₂', { Cl: 2 }], '→', ['NaCl', { Na: 1, Cl: 1 }]],
  [['N₂', { N: 2 }], ['H₂', { H: 2 }], '→', ['NH₃', { N: 1, H: 3 }]],
  [['CH₄', { C: 1, H: 4 }], ['O₂', { O: 2 }], '→', ['CO₂', { C: 1, O: 2 }], ['H₂O', { H: 2, O: 1 }]],
  [['Fe', { Fe: 1 }], ['O₂', { O: 2 }], '→', ['Fe₂O₃', { Fe: 2, O: 3 }]],
  [['Al', { Al: 1 }], ['HCl', { H: 1, Cl: 1 }], '→', ['AlCl₃', { Al: 1, Cl: 3 }], ['H₂', { H: 2 }]],
  [['C₃H₈', { C: 3, H: 8 }], ['O₂', { O: 2 }], '→', ['CO₂', { C: 1, O: 2 }], ['H₂O', { H: 2, O: 1 }]],
  [['Fe₂O₃', { Fe: 2, O: 3 }], ['CO', { C: 1, O: 1 }], '→', ['Fe', { Fe: 1 }], ['CO₂', { C: 1, O: 2 }]],
  [['Ca(OH)₂', { Ca: 1, O: 2, H: 2 }], ['HNO₃', { H: 1, N: 1, O: 3 }], '→', ['Ca(NO₃)₂', { Ca: 1, N: 2, O: 6 }], ['H₂O', { H: 2, O: 1 }]],
];
SIMS.eqbal = function (el) {
  let k = 0, c = [];
  el.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn alt" data-p>◀ Previous</button><button class="btn alt" data-n>Next equation ▶</button><button class="btn alt" data-r>Reset</button></div>
   <div data-e style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:12px 0;font-size:20px"></div><div style="overflow-x:auto"><table class="t small" data-t></table></div><div class="simfb" data-o></div>`;
  const q = s => el.querySelector(s);
  function load() { c = EQS[k].filter(x => x !== '→').map(() => 1); draw() }
  function draw() { const E = EQS[k], arr = E.indexOf('→'); let j = 0, html = '';
    E.forEach((x, i) => { if (x === '→') { html += '<b>→</b>'; return } const idx = j++;
      if (i > 0 && E[i - 1] !== '→') html += '<b>+</b>';
      html += `<span style="display:inline-flex;align-items:center;gap:2px;border:1px solid var(--line);border-radius:10px;padding:2px 4px"><button class="btn alt" data-d="${idx}-" style="padding:2px 8px">−</button><b style="min-width:18px;text-align:center;color:var(--cyan)">${c[idx] > 1 ? c[idx] : ''}</b>${x[0]}<button class="btn alt" data-d="${idx}+" style="padding:2px 8px">+</button></span>` });
    q('[data-e]').innerHTML = html;
    const els = [...new Set(E.filter(x => x !== '→').flatMap(x => Object.keys(x[1])))]; let L = {}, R = {}; j = 0;
    E.forEach((x, i) => { if (x === '→') return; const idx = j++, side = i < arr ? L : R; for (const e in x[1]) side[e] = (side[e] || 0) + x[1][e] * c[idx] });
    const ok = els.every(e => L[e] === R[e]);
    q('[data-t]').innerHTML = `<tr><th>atom</th>${els.map(e => `<th>${e}</th>`).join('')}</tr><tr><td>left</td>${els.map(e => `<td>${L[e]}</td>`).join('')}</tr><tr><td>right</td>${els.map(e => `<td style="color:${L[e] === R[e] ? 'inherit' : '#c0392b'}">${R[e]}</td>`).join('')}</tr>`;
    const o = q('[data-o]'); o.className = 'simfb ' + (ok ? 'ok' : ''); o.innerHTML = ok ? '✅ Balanced: every type of atom has the same number on both sides. You changed only the numbers in front, never the formulae.' : 'Use − and + to change the numbers in front of each formula until every row in the table matches.';
    el.querySelectorAll('[data-d]').forEach(b => b.onclick = () => { const i = +b.dataset.d.slice(0, -1); c[i] = Math.max(1, Math.min(12, c[i] + (b.dataset.d.endsWith('+') ? 1 : -1))); draw() }) }
  q('[data-n]').onclick = () => { k = (k + 1) % EQS.length; load() }; q('[data-p]').onclick = () => { k = (k + EQS.length - 1) % EQS.length; load() }; q('[data-r]').onclick = load; load();
};

/* ---------------- Ch 6: electrolysis cell ---------------- */
const ELY = {
  'molten lead(II) bromide': { cat: 'Pb²⁺', an: 'Br⁻', c: ['lead', 'Pb²⁺ + 2e⁻ → Pb', 'silvery liquid metal collects'], a: ['bromine', '2Br⁻ → Br₂ + 2e⁻', 'red-brown vapour'], col: '#cfcfcf', note: 'A molten binary compound gives the metal at the cathode and the non-metal at the anode.' },
  'molten sodium chloride': { cat: 'Na⁺', an: 'Cl⁻', c: ['sodium', 'Na⁺ + e⁻ → Na', 'silvery metal'], a: ['chlorine', '2Cl⁻ → Cl₂ + 2e⁻', 'pale yellow-green gas'], col: '#e9e9e9', note: 'No water is present, so the reactive metal itself is produced.' },
  'concentrated NaCl(aq) (brine)': { cat: 'Na⁺ H⁺', an: 'Cl⁻ OH⁻', c: ['hydrogen', '2H⁺ + 2e⁻ → H₂', 'colourless bubbles (pop test)'], a: ['chlorine', '2Cl⁻ → Cl₂ + 2e⁻', 'bubbles of pale yellow-green gas (bleaches damp litmus)'], col: '#eaf4ff', gasC: 1, gasA: 1, note: 'Sodium is more reactive than hydrogen, so H₂ forms. Chloride is concentrated, so Cl₂ forms. Na⁺ and OH⁻ remain: the solution becomes sodium hydroxide.' },
  'dilute NaCl(aq)': { cat: 'Na⁺ H⁺', an: 'Cl⁻ OH⁻', c: ['hydrogen', '2H⁺ + 2e⁻ → H₂', 'colourless bubbles'], a: ['oxygen', '4OH⁻ → 2H₂O + O₂ + 4e⁻', 'colourless bubbles (relight a glowing splint)'], col: '#f2f8ff', gasC: 1, gasA: 1, note: 'When the chloride is dilute, hydroxide ions from water are discharged instead: oxygen forms.' },
  'dilute H₂SO₄(aq)': { cat: 'H⁺', an: 'SO₄²⁻ OH⁻', c: ['hydrogen', '2H⁺ + 2e⁻ → H₂', 'colourless bubbles'], a: ['oxygen', '4OH⁻ → 2H₂O + O₂ + 4e⁻', 'colourless bubbles, half the volume of hydrogen'], col: '#f2f8ff', gasC: 2, gasA: 1, note: 'Sulfate ions are never discharged. Water is effectively split: 2 volumes H₂ : 1 volume O₂.' },
  'concentrated HCl(aq)': { cat: 'H⁺', an: 'Cl⁻ OH⁻', c: ['hydrogen', '2H⁺ + 2e⁻ → H₂', 'colourless bubbles'], a: ['chlorine', '2Cl⁻ → Cl₂ + 2e⁻', 'pale yellow-green gas'], col: '#f2f8ff', gasC: 1, gasA: 1, note: 'Concentrated chloride gives chlorine at the anode.' },
  'CuSO₄(aq), graphite electrodes': { cat: 'Cu²⁺ H⁺', an: 'SO₄²⁻ OH⁻', c: ['copper', 'Cu²⁺ + 2e⁻ → Cu', 'pink-brown coating'], a: ['oxygen', '4OH⁻ → 2H₂O + O₂ + 4e⁻', 'colourless bubbles'], col: '#7fb7ea', fade: 1, gasA: 1, plate: 1, note: 'Copper is less reactive than hydrogen, so copper is deposited. Cu²⁺ ions are used up: the blue colour fades.' },
  'CuSO₄(aq), copper electrodes': { cat: 'Cu²⁺ H⁺', an: 'SO₄²⁻ OH⁻', c: ['copper', 'Cu²⁺ + 2e⁻ → Cu', 'cathode grows (pink-brown copper)'], a: ['copper ions (anode dissolves)', 'Cu → Cu²⁺ + 2e⁻', 'anode gets thinner; no gas'], col: '#7fb7ea', plate: 1, shrink: 1, note: 'Copper moves from anode to cathode. Cu²⁺ is replaced as fast as it is removed, so the colour stays the same. This is how copper is purified and how objects are electroplated.' },
  'concentrated KBr(aq)': { cat: 'K⁺ H⁺', an: 'Br⁻ OH⁻', c: ['hydrogen', '2H⁺ + 2e⁻ → H₂', 'colourless bubbles'], a: ['bromine', '2Br⁻ → Br₂ + 2e⁻', 'orange-brown colour around the anode'], col: '#f2f8ff', gasC: 1, note: 'Potassium is too reactive to be discharged from water; bromide is discharged at the anode.' },
};
SIMS.electro = function (el) {
  el.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap"><select class="sel" data-e style="flex:1;min-width:230px">${Object.keys(ELY).map(k => `<option>${k}</option>`).join('')}</select><button class="btn y" data-g>Switch on</button></div>
   <svg data-s viewBox="0 0 520 260" style="width:100%;max-width:620px;display:block;margin:8px auto"></svg><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s); let on = false, t = 0, P = [];
  function reset() { on = false; t = 0; const E = ELY[q('[data-e]').value]; P = []; for (let i = 0; i < 14; i++) P.push({ x: 150 + Math.random() * 220, y: 140 + Math.random() * 90, pos: i % 2 === 0, lab: (i % 2 === 0 ? E.cat : E.an).split(' ')[0] }) ; draw() }
  function draw() { const E = ELY[q('[data-e]').value], f = Math.min(1, t / 8);
    let col = E.col; if (E.fade) col = `rgba(127,183,234,${1 - 0.75 * f})`;
    let g = `<rect x="110" y="110" width="300" height="140" rx="10" fill="${col}" stroke="currentColor" opacity=".9"/>
      <path d="M150 60V30H230M370 60V30H290" fill="none" stroke="currentColor" stroke-width="2"/><rect x="230" y="18" width="60" height="24" rx="4" fill="none" stroke="currentColor"/><text x="244" y="35" font-size="13" fill="currentColor">+ | −</text>
      <rect x="${140 + (E.shrink ? 4 * f : 0)}" y="60" width="${20 - (E.shrink ? 8 * f : 0)}" height="160" fill="#555"/><rect x="${360 - (E.plate ? 4 * f : 0)}" y="60" width="${20 + (E.plate ? 8 * f : 0)}" height="160" fill="${E.plate && f > 0.05 ? '#b8734a' : '#555'}"/>
      <text x="132" y="54" font-size="13" text-anchor="end" fill="currentColor">anode (+)</text><text x="388" y="54" font-size="13" fill="currentColor">cathode (−)</text>
      ${on ? `<text x="232" y="56" font-size="12" fill="#1d7fd1">e⁻ → → →</text>` : ''}`;
    P.forEach(p => g += `<g><circle cx="${p.x}" cy="${p.y}" r="11" fill="${p.pos ? '#f2b705' : '#1d7fd1'}" opacity=".85"/><text x="${p.x}" y="${p.y + 4}" font-size="9" text-anchor="middle" fill="#14204a">${p.lab}</text></g>`);
    if (on && E.gasA) for (let i = 0; i < 4 * E.gasA; i++) g += `<circle cx="${130 + (i * 7) % 14}" cy="${210 - ((t * 40 + i * 37) % 100)}" r="3" fill="none" stroke="currentColor"/>`;
    if (on && (E.gasC || !E.plate) && E.c[0] === 'hydrogen') for (let i = 0; i < 4 * (E.gasC || 1); i++) g += `<circle cx="${386 + (i * 7) % 14}" cy="${210 - ((t * 40 + i * 29) % 100)}" r="3" fill="none" stroke="currentColor"/>`;
    if (on && /bromine|iodine/.test(E.a[0])) g += `<ellipse cx="150" cy="${200 - 20 * f}" rx="${18 + 20 * f}" ry="${10 + 20 * f}" fill="#c9631e" opacity="${0.15 + 0.4 * f}"/>`;
    q('[data-s]').innerHTML = g;
    q('[data-o]').innerHTML = on ? `<b>Cathode (−):</b> ${E.c[0]} — ${E.c[1]} — ${E.c[2]}<br><b>Anode (+):</b> ${E.a[0]} — ${E.a[1]} — ${E.a[2]}<br>${E.note}` : `Ions present: <b>${E.cat}</b> (cations) and <b>${E.an}</b> (anions). Predict the product at each electrode, then switch on.`;
  }
  loop(el, dt => { if (!on) return; t += dt; P.forEach(p => { p.x += (p.pos ? 30 : -30) * dt; if (p.pos && p.x > 352) p.x = 160 + Math.random() * 40; if (!p.pos && p.x < 168) p.x = 330 + Math.random() * 30 }); draw() });
  q('[data-g]').onclick = () => { if (on) { reset(); q('[data-g]').textContent = 'Switch on' } else { on = true; q('[data-g]').textContent = 'Reset' } };
  q('[data-e]').onchange = () => { reset(); q('[data-g]').textContent = 'Switch on' }; reset();
};

/* ---------------- Ch 7: bond energy bar chart ---------------- */
const BE = { 'H–H': 436, 'O=O': 498, 'O–H': 464, 'C–H': 413, 'C=O': 805, 'Cl–Cl': 242, 'H–Cl': 431, 'N≡N': 944, 'N–H': 391, 'C=C': 614, 'C–C': 347, 'Br–Br': 193, 'H–Br': 366, 'C–Cl': 346 };
const BRX = [
  ['2H₂ + O₂ → 2H₂O', { 'H–H': 2, 'O=O': 1 }, { 'O–H': 4 }],
  ['CH₄ + 2O₂ → CO₂ + 2H₂O', { 'C–H': 4, 'O=O': 2 }, { 'C=O': 2, 'O–H': 4 }],
  ['H₂ + Cl₂ → 2HCl', { 'H–H': 1, 'Cl–Cl': 1 }, { 'H–Cl': 2 }],
  ['H₂ + Br₂ → 2HBr', { 'H–H': 1, 'Br–Br': 1 }, { 'H–Br': 2 }],
  ['N₂ + 3H₂ → 2NH₃', { 'N≡N': 1, 'H–H': 3 }, { 'N–H': 6 }],
  ['2NH₃ → N₂ + 3H₂', { 'N–H': 6 }, { 'N≡N': 1, 'H–H': 3 }],
  ['C₂H₄ + H₂ → C₂H₆', { 'C=C': 1, 'H–H': 1 }, { 'C–C': 1, 'C–H': 2 }],
  ['C₂H₄ + Cl₂ → C₂H₄Cl₂', { 'C=C': 1, 'Cl–Cl': 1 }, { 'C–C': 1, 'C–Cl': 2 }],
  ['2HCl → H₂ + Cl₂', { 'H–Cl': 2 }, { 'H–H': 1, 'Cl–Cl': 1 }],
];
SIMS.bondbar = function (el) {
  el.innerHTML = `<select class="sel" data-r style="width:100%">${BRX.map((r, i) => `<option value="${i}">${r[0]}</option>`).join('')}</select>
   <svg data-s viewBox="0 0 520 230" style="width:100%;max-width:600px;display:block;margin:8px auto"></svg><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s);
  function go() { const [eq, br, mk] = BRX[+q('[data-r]').value], sum = o => Object.entries(o).reduce((a, [k, n]) => a + BE[k] * n, 0), B = sum(br), M = sum(mk), H = B - M, mx = Math.max(B, M), sc = 160 / mx;
    const list = o => Object.entries(o).map(([k, n]) => `${n} × ${k} (${BE[k]})`).join(' + ');
    q('[data-s]').innerHTML = `<line x1="40" x2="500" y1="200" y2="200" stroke="currentColor"/>
      <rect x="90" y="${200 - B * sc}" width="110" height="${B * sc}" fill="#e0457b" opacity=".8"/><text x="145" y="${192 - B * sc}" text-anchor="middle" font-size="14" fill="currentColor">${B} kJ</text><text x="145" y="218" text-anchor="middle" font-size="13" fill="currentColor">bonds broken (in)</text>
      <rect x="300" y="${200 - M * sc}" width="110" height="${M * sc}" fill="#1c9a6c" opacity=".8"/><text x="355" y="${192 - M * sc}" text-anchor="middle" font-size="14" fill="currentColor">${M} kJ</text><text x="355" y="218" text-anchor="middle" font-size="13" fill="currentColor">bonds made (out)</text>`;
    q('[data-o]').innerHTML = `<b>Broken:</b> ${list(br)} = ${B} kJ<br><b>Made:</b> ${list(mk)} = ${M} kJ<br>ΔH = broken − made = ${B} − ${M} = <b>${H > 0 ? '+' : ''}${H} kJ/mol</b>: ${H < 0 ? 'exothermic (more energy given out making bonds)' : 'endothermic (more energy taken in breaking bonds)'}.` }
  q('[data-r]').onchange = go; go();
};

/* ---------------- Ch 8: rate experiment (volume of gas against time) ---------------- */
SIMS.rategraph = function (el) {
  const base = { T: 25, c: 1.0, sa: 'chips', cat: false, m: 1.0 };
  el.innerHTML = `<div class="row" style="gap:10px;flex-wrap:wrap;align-items:center">
   <label class="small">Temperature <select class="sel" data-k="T"><option>15</option><option selected>25</option><option>35</option><option>45</option></select> °C</label>
   <label class="small">Acid concentration <select class="sel" data-k="c"><option value="0.5">0.5</option><option value="1" selected>1.0</option><option value="2">2.0</option></select> mol/dm³</label>
   <label class="small">Marble <select class="sel" data-k="sa"><option value="lumps">large lumps</option><option value="chips" selected>small chips</option><option value="powder">powder</option></select></label>
   <label class="small">Mass of marble <select class="sel" data-k="m"><option value="0.5">0.50 g</option><option value="1" selected>1.00 g</option><option value="1.5">1.50 g</option></select></label>
   <label class="small"><input type="checkbox" data-k="cat"> catalyst</label></div>
   <svg data-s viewBox="0 0 520 260" style="width:100%;max-width:620px;display:block;margin:8px auto"></svg><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s);
  // marble is limiting (acid in excess): final volume ∝ mass; rate constant from factors
  const k = p => 0.035 * Math.pow(2, (p.T - 25) / 10) * p.c * ({ lumps: 0.5, chips: 1, powder: 2.5 })[p.sa] * (p.cat ? 1.8 : 1);
  const V = (p, t) => 240 * p.m * (1 - Math.exp(-k(p) * t));
  function go() { const p = { T: +q('[data-k="T"]').value, c: +q('[data-k="c"]').value, sa: q('[data-k="sa"]').value, m: +q('[data-k="m"]').value, cat: q('[data-k="cat"]').checked };
    const X = t => 50 + t * 2.3, Y = v => 230 - v * 0.52, pts = f => [...Array(91)].map((_, i) => { const t = i * 2; return X(t) + ',' + Y(f(t)) }).join(' ');
    q('[data-s]').innerHTML = `<path d="M50 10V230H480" fill="none" stroke="currentColor"/>${[0, 100, 200, 300].map(v => `<text x="44" y="${Y(v) + 4}" font-size="11" text-anchor="end" fill="currentColor">${v}</text>`).join('')}
      <text x="12" y="120" font-size="12" fill="currentColor" transform="rotate(-90 12 120)" text-anchor="middle">volume of CO₂ / cm³</text><text x="420" y="252" font-size="12" fill="currentColor">time / s →</text>
      <polyline fill="none" stroke="#999" stroke-width="2" stroke-dasharray="5 4" points="${pts(t => V(base, t))}"/><polyline fill="none" stroke="var(--cyan)" stroke-width="3" points="${pts(t => V(p, t))}"/>
      <text x="360" y="${Y(V(base, 180)) - 6}" font-size="11" fill="#888">standard</text>`;
    const r0 = k(p) * 240 * p.m, rb = k(base) * 240, why = [];
    if (p.T > 25) why.push('higher temperature: particles have more energy, collide more often and more collisions have at least E<sub>a</sub>'); if (p.T < 25) why.push('lower temperature: fewer, less energetic collisions');
    if (p.c > 1) why.push('more concentrated acid: more particles per cm³, so more frequent collisions'); if (p.c < 1) why.push('more dilute acid: fewer collisions per second');
    if (p.sa === 'powder') why.push('powder: larger surface area, more particles exposed'); if (p.sa === 'lumps') why.push('lumps: smaller surface area');
    if (p.cat) why.push('catalyst: lower activation energy, more successful collisions');
    if (p.m !== 1) why.push(`${p.m > 1 ? 'more' : 'less'} marble: the marble is the limiting reactant, so the <b>final volume</b> changes`);
    q('[data-o]').innerHTML = `Initial rate ≈ ${r0.toFixed(1)} cm³/s (standard ${rb.toFixed(1)}). Final volume ${Math.round(240 * p.m)} cm³.<br>` + (why.length ? why.map(w => '• ' + w).join('<br>') : 'These are the standard conditions (dashed line). Change one condition at a time.') + '<br><span class="small">The acid is in excess, so only the mass of marble changes how much gas is made in the end.</span>' }
  el.querySelectorAll('[data-k]').forEach(x => x.onchange = go); go();
};

/* ---------------- Ch 8: collision model ---------------- */
SIMS.collide = function (el) {
  el.innerHTML = `<div class="row" style="gap:10px;flex-wrap:wrap;align-items:center"><label class="small">Temperature <input type="range" min="1" max="5" value="2" data-t></label><label class="small">Concentration <input type="range" min="4" max="24" value="10" data-n></label><label class="small"><input type="checkbox" data-c> catalyst (lower E<sub>a</sub>)</label><button class="btn alt" data-r>Reset count</button></div>
   <canvas data-k width="520" height="220" style="width:100%;max-width:620px;display:block;margin:8px auto;border:1px solid var(--line);border-radius:10px"></canvas><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s), cv = q('[data-k]'), x = cv.getContext('2d'); let A = [], hits = 0, ok = 0, t0 = performance.now(), flash = [];
  function make() { const n = +q('[data-n]').value; A = []; for (let i = 0; i < 2 * n; i++) A.push({ x: 20 + Math.random() * 480, y: 20 + Math.random() * 180, vx: 0, vy: 0, red: i % 2 }); speed(); hits = ok = 0; t0 = performance.now() }
  function speed() { const T = +q('[data-t]').value; A.forEach(a => { const s = (40 + 35 * T) * (0.5 + Math.random()), ang = Math.random() * 6.28; a.vx = Math.cos(ang) * s; a.vy = Math.sin(ang) * s }) }
  loop(el, dt => { const Ea = q('[data-c]').checked ? 150 : 230;
    A.forEach(a => { a.x += a.vx * dt; a.y += a.vy * dt; if (a.x < 8 || a.x > 512) a.vx *= -1; if (a.y < 8 || a.y > 212) a.vy *= -1; a.x = Math.max(8, Math.min(512, a.x)); a.y = Math.max(8, Math.min(212, a.y)) });
    for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.red === b.red) continue; const dx = a.x - b.x, dy = a.y - b.y; if (dx * dx + dy * dy < 144) { const rel = Math.hypot(a.vx - b.vx, a.vy - b.vy); hits++; if (rel > Ea) { ok++; flash.push([a.x, a.y, 0.4]) } [a.vx, b.vx] = [b.vx, a.vx]; [a.vy, b.vy] = [b.vy, a.vy]; a.x += dx * .1; a.y += dy * .1 } }
    x.clearRect(0, 0, 520, 220); A.forEach(a => { x.fillStyle = a.red ? '#e0457b' : '#1d7fd1'; x.beginPath(); x.arc(a.x, a.y, 6, 0, 6.3); x.fill() });
    flash = flash.filter(f => (f[2] -= dt) > 0); flash.forEach(f => { x.strokeStyle = '#f2b705'; x.lineWidth = 3; x.beginPath(); x.arc(f[0], f[1], 14, 0, 6.3); x.stroke() });
    const s = (performance.now() - t0) / 1000;
    q('[data-o]').innerHTML = `Collisions per second: <b>${(hits / s).toFixed(1)}</b> · successful (energy ≥ E<sub>a</sub>, yellow rings) per second: <b>${(ok / s).toFixed(1)}</b> · fraction successful: ${(hits ? 100 * ok / hits : 0).toFixed(0)}%<br><span class="small">Concentration changes how often particles collide. Temperature changes how often <i>and</i> how hard. A catalyst lowers the energy needed.</span>` });
  q('[data-t]').oninput = () => { speed(); hits = ok = 0; t0 = performance.now() }; q('[data-n]').oninput = make; q('[data-c]').onchange = () => { hits = ok = 0; t0 = performance.now() }; q('[data-r]').onclick = () => { hits = ok = 0; t0 = performance.now() }; make();
};

/* ---------------- Ch 9: Haber process control room ---------------- */
SIMS.haber = function (el) {
  el.innerHTML = `<div class="row" style="gap:14px;flex-wrap:wrap;align-items:center"><label class="small">Temperature <b data-tv></b> °C <input type="range" min="250" max="650" step="25" value="450" data-t></label>
   <label class="small">Pressure <b data-pv></b> atm <input type="range" min="25" max="400" step="25" value="200" data-p></label><label class="small"><input type="checkbox" data-c checked> iron catalyst</label></div>
   <div data-g style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:10px 0"></div><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s);
  const bar = (lab, v, col, txt) => `<div><div class="small">${lab}</div><div style="height:16px;background:var(--line);border-radius:8px;overflow:hidden"><div style="width:${Math.max(2, Math.min(100, v))}%;height:100%;background:${col}"></div></div><b>${txt}</b></div>`;
  function go() { const T = +q('[data-t]').value, P = +q('[data-p]').value, cat = q('[data-c]').checked; q('[data-tv]').textContent = T; q('[data-pv]').textContent = P;
    const y = 100 * Math.pow(P / (P + 150), 0.9) * Math.exp(-(T - 250) / 170), rate = Math.exp((T - 450) / 70) * (P / 200) * (cat ? 1 : 0.08), cost = 15 + P / 4 + (T - 250) / 20;
    const perHour = y * rate;
    q('[data-g]').innerHTML = bar('Equilibrium yield of NH₃', y, '#1c9a6c', y.toFixed(0) + '%') + bar('Rate of reaction', rate * 40, '#1d7fd1', rate < 0.3 ? 'slow' : rate < 1.5 ? 'moderate' : 'fast') + bar('Plant and energy cost', cost, '#e0457b', cost < 50 ? 'low' : cost < 85 ? 'high' : 'very high') + bar('Ammonia made per hour', perHour * 3, '#f2b705', perHour.toFixed(1) + ' units');
    const tips = [];
    if (T < 400) tips.push('Low temperature favours the exothermic forward reaction (higher yield) but the rate is too slow.');
    if (T > 500) tips.push('High temperature gives a fast rate but shifts the equilibrium left, lowering the yield.');
    if (P > 250) tips.push('Very high pressure raises the yield (4 gas molecules → 2) but the equipment is expensive and risky.');
    if (P < 100) tips.push('Low pressure is cheap but gives a low yield and a slower rate.');
    if (!cat) tips.push('Without iron the reaction is extremely slow: the catalyst lowers the activation energy (it does not change the yield).');
    if (!tips.length) tips.push('These are close to the real compromise conditions: about 450 °C, 200 atm and an iron catalyst. Unreacted N₂ and H₂ are recycled.');
    q('[data-o]').innerHTML = 'N₂(g) + 3H₂(g) ⇌ 2NH₃(g) &nbsp; ΔH = −92 kJ/mol<br>' + tips.join('<br>') }
  el.querySelectorAll('input').forEach(x => x.oninput = go); go();
};

/* ---------------- Ch 11: pH and indicator explorer ---------------- */
const PHS = { 'dilute hydrochloric acid (strong)': 1, 'dilute sulfuric acid (strong)': 1, 'lemon juice': 2.5, 'dilute ethanoic acid (weak)': 3, 'carbonated water': 4.5, 'rain water': 5.6, 'pure water': 7, 'sea water': 8, 'sodium hydrogencarbonate solution': 8.5, 'aqueous ammonia (weak alkali)': 11, 'limewater': 12.4, 'dilute sodium hydroxide (strong)': 13.5 };
SIMS.phscale = function (el) {
  el.innerHTML = `<select class="sel" data-s style="width:100%">${Object.keys(PHS).map(k => `<option>${k}</option>`).join('')}</select><div data-b style="margin:10px 0"></div><div data-i style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px"></div><div class="simfb ok" data-o style="margin-top:8px"></div>`;
  const q = s => el.querySelector(s), UI = ['#d7191c', '#e8431f', '#f07c1f', '#f6a623', '#f5c518', '#d9d51d', '#9ccc3a', '#3daa4a', '#1f9e89', '#1a7ec0', '#2a5bb7', '#3a3fa6', '#4b2c8f', '#5a2178', '#611a6b'];
  function go() { const k = q('[data-s]').value, p = PHS[k];
    q('[data-b]').innerHTML = `<div style="display:flex;border-radius:8px;overflow:hidden">${UI.map((c, i) => `<div style="flex:1;height:26px;background:${c};color:#fff;font-size:11px;text-align:center;line-height:26px;outline:${Math.round(p) === i ? '3px solid #000' : 'none'};outline-offset:-3px">${i}</div>`).join('')}</div>`;
    const ind = [['universal indicator', UI[Math.round(p)], p < 7 ? (p < 3 ? 'red' : 'orange/yellow') : p === 7 ? 'green' : p < 11 ? 'blue' : 'purple'], ['litmus', p < 7 ? '#d7191c' : p > 7 ? '#2a5bb7' : '#7b4a9e', p < 7 ? 'red' : p > 7 ? 'blue' : 'purple'], ['methyl orange', p < 4 ? '#d7191c' : p < 4.5 ? '#f07c1f' : '#f5c518', p < 4 ? 'red' : p < 4.5 ? 'orange' : 'yellow'], ['thymolphthalein', p > 10 ? '#2a5bb7' : '#f2f2f2', p > 10 ? 'blue' : 'colourless']];
    q('[data-i]').innerHTML = ind.map(([n, c, w]) => `<div style="border:1px solid var(--line);border-radius:10px;padding:8px;text-align:center"><div style="width:34px;height:46px;margin:0 auto 4px;border-radius:0 0 12px 12px;border:2px solid #999;border-top:none;background:${c}"></div><b class="small">${n}</b><br><span class="small">${w}</span></div>`).join('');
    q('[data-o]').innerHTML = `pH ≈ <b>${p}</b>: ${p < 7 ? 'acidic — more H⁺ than OH⁻' : p > 7 ? 'alkaline — more OH⁻ than H⁺' : 'neutral'}. ` + (/weak/.test(k) ? 'This is <b>weak</b>: only partly dissociated, so fewer ions than a strong one of the same concentration and a pH closer to 7.' : /strong/.test(k) ? 'This is <b>strong</b>: fully dissociated into ions.' : '') }
  q('[data-s]').onchange = go; go();
};

/* ---------------- Ch 12: salt preparation planner ---------------- */
const SALTS = { 'copper(II) sulfate': ['A', 'copper(II) oxide (or carbonate)', 'dilute sulfuric acid', 'CuO + H₂SO₄ → CuSO₄ + H₂O'], 'zinc chloride': ['A', 'zinc oxide, carbonate or zinc metal', 'dilute hydrochloric acid', 'ZnCO₃ + 2HCl → ZnCl₂ + H₂O + CO₂'], 'magnesium nitrate': ['A', 'magnesium oxide or magnesium', 'dilute nitric acid', 'MgO + 2HNO₃ → Mg(NO₃)₂ + H₂O'],
  'sodium chloride': ['T', 'aqueous sodium hydroxide', 'dilute hydrochloric acid', 'NaOH + HCl → NaCl + H₂O'], 'potassium sulfate': ['T', 'aqueous potassium hydroxide', 'dilute sulfuric acid', '2KOH + H₂SO₄ → K₂SO₄ + 2H₂O'], 'ammonium nitrate': ['T', 'aqueous ammonia', 'dilute nitric acid', 'NH₃ + HNO₃ → NH₄NO₃'],
  'barium sulfate': ['P', 'aqueous barium chloride (or nitrate)', 'aqueous sodium sulfate (or dilute H₂SO₄)', 'Ba²⁺(aq) + SO₄²⁻(aq) → BaSO₄(s)'], 'silver chloride': ['P', 'aqueous silver nitrate', 'aqueous sodium chloride', 'Ag⁺(aq) + Cl⁻(aq) → AgCl(s)'], 'lead(II) iodide': ['P', 'aqueous lead(II) nitrate', 'aqueous potassium iodide', 'Pb²⁺(aq) + 2I⁻(aq) → PbI₂(s)'] };
const STEPS = { A: ['Warm the dilute acid in a beaker.', 'Add the insoluble base (or metal/carbonate) a little at a time, stirring, until some is left over: the solid is in <b>excess</b>, so all the acid is used up.', '<b>Filter</b> to remove the excess solid.', 'Heat the filtrate until it is <b>saturated</b> (crystals form on a cold glass rod).', 'Leave to <b>cool</b> so crystals form; filter them off and <b>dry</b> between filter papers.'],
  T: ['Use a pipette to put a measured volume of the alkali in a conical flask; add a few drops of indicator.', 'Add acid from a <b>burette</b> until the indicator just changes colour (the end-point). Note the volume.', 'Repeat with the <b>same volumes but no indicator</b>, so the salt is pure.', 'Heat the solution until saturated, then cool to crystallise; filter and dry.'],
  P: ['Mix the two solutions: an insoluble salt <b>precipitates</b>.', '<b>Filter</b>: the salt is the residue.', '<b>Wash</b> the residue with distilled water to remove soluble impurities.', '<b>Dry</b> in a warm oven or between filter papers.'] };
SIMS.saltmaker = function (el) {
  el.innerHTML = `<select class="sel" data-s style="width:100%">${Object.keys(SALTS).map(k => `<option>${k}</option>`).join('')}</select><div class="simfb ok" data-o style="margin-top:8px"></div>`;
  const q = s => el.querySelector(s);
  function go() { const [m, a, b, eq] = SALTS[q('[data-s]').value];
    const name = { A: 'Method 1: acid + excess insoluble base (or metal or carbonate)', T: 'Method 2: titration (acid + alkali — both soluble)', P: 'Method 3: precipitation (two soluble salts → insoluble salt)' }[m];
    const why = { A: 'The salt is soluble and the base is insoluble, so the excess can be filtered off.', T: 'The salt is soluble and both reactants are soluble (sodium, potassium and ammonium salts), so the exact amounts must be found by titration.', P: 'The salt is insoluble, so it is made from two soluble salts and collected as a solid.' }[m];
    q('[data-o]').innerHTML = `<b>${name}</b><br><span class="small">${why}</span><br>Reactants: ${a} + ${b}<br>Equation: ${eq}<ol style="margin:6px 0 0 18px">${STEPS[m].map(x => `<li>${x}</li>`).join('')}</ol>` }
  q('[data-s]').onchange = go; go();
};

/* ---------------- Ch 13: halogen displacement grid ---------------- */
SIMS.halodisp = function (el) {
  const H = ['chlorine', 'bromine', 'iodine'], X = ['chloride', 'bromide', 'iodide'], col = { chlorine: '#e9f3c8', bromine: '#e8a64a', iodine: '#7a3d12' };
  el.innerHTML = `<p class="small">Click a cell: add the halogen solution (row) to the potassium halide solution (column).</p><div style="overflow-x:auto"><table class="t" data-t></table></div><div class="simfb ok" data-o>Pick a combination.</div>`;
  const q = s => el.querySelector(s);
  q('[data-t]').innerHTML = `<tr><th></th>${X.map(x => `<th>potassium ${x}</th>`).join('')}</tr>` + H.map((h, i) => `<tr><th>${h} water</th>${X.map((x, j) => `<td><button class="btn alt" data-c="${i}${j}" style="width:100%">${i === j ? '—' : 'mix'}</button></td>`).join('')}</tr>`).join('');
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const i = +b.dataset.c[0], j = +b.dataset.c[1], h = H[i], x = X[j];
    if (i === j) { q('[data-o]').textContent = 'Same halogen: no reaction.'; return }
    const sym = ['Cl', 'Br', 'I'];
    if (i < j) { const prod = H[j]; b.style.background = col[prod]; b.style.color = j === 2 ? '#fff' : '#000'; b.textContent = 'reacts';
      q('[data-o]').innerHTML = `<b>Displacement.</b> ${h[0].toUpperCase() + h.slice(1)} is more reactive than ${prod}, so it takes its place: the solution turns ${j === 1 ? 'orange' : 'brown'} as ${prod} forms.<br>${sym[i]}₂ + 2${sym[j]}⁻ → 2${sym[i]}⁻ + ${sym[j]}₂ &nbsp; (${h} gains electrons: reduced; ${x} ions lose electrons: oxidised)` }
    else { b.textContent = 'no change'; b.style.background = ''; q('[data-o]').innerHTML = `<b>No reaction.</b> ${h[0].toUpperCase() + h.slice(1)} is <i>less</i> reactive than ${H[j]}, so it cannot displace it. The solution just shows the colour of the ${h} water.` } });
};

/* ---------------- Ch 13: Group I metals with water ---------------- */
const G1 = { lithium: ['Li', 'floats, fizzes steadily, slowly disappears', 1], sodium: ['Na', 'floats, melts into a silvery ball, fizzes and moves quickly', 2], potassium: ['K', 'floats, melts, fizzes violently; the hydrogen ignites with a lilac flame', 3], rubidium: ['Rb', 'reacts explosively (sinks: denser than water)', 4] };
SIMS.group1 = function (el) {
  el.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap">${Object.keys(G1).map(k => `<button class="btn alt" data-m="${k}">${k}</button>`).join('')}</div><svg data-s viewBox="0 0 400 170" style="width:100%;max-width:520px;display:block;margin:8px auto"></svg><div class="simfb ok" data-o>Choose a metal to drop into water containing thymolphthalein.</div>`;
  const q = s => el.querySelector(s); let m = null, t = 0;
  loop(el, dt => { if (!m) return; t += dt; const [sym, obs, r] = G1[m], f = Math.min(1, t / 4);
    let g = `<rect x="60" y="50" width="280" height="110" rx="8" fill="rgba(42,91,183,${0.15 + 0.5 * f})" stroke="currentColor"/>`;
    const y = r === 4 ? 140 : 52, x = 200 + Math.sin(t * r * 2) * 60 * (r > 1 ? 1 : 0.2), sz = 14 * (1 - 0.8 * f);
    if (f < 1) g += `<circle cx="${x}" cy="${y}" r="${sz}" fill="#bbb" stroke="#666"/>`;
    for (let i = 0; i < r * 4 && f < 1; i++) g += `<circle cx="${x + (i % 5 - 2) * 6}" cy="${y - 10 - ((t * 60 * r + i * 17) % 40)}" r="2.5" fill="none" stroke="currentColor"/>`;
    if (r >= 3 && f < 1) g += `<path d="M${x - 8} ${y - 6} q8 -${30 + 10 * Math.sin(t * 20)} 16 0z" fill="${r === 3 ? '#b57edc' : '#f2b705'}" opacity=".8"/>`;
    q('[data-s]').innerHTML = g + `<text x="200" y="30" text-anchor="middle" font-size="14" fill="currentColor">${m}</text>`;
    q('[data-o]').innerHTML = `<b>${m}:</b> ${obs}.<br>2${sym} + 2H₂O → 2${sym}OH + H₂. The solution turns thymolphthalein blue: an alkali (${sym}OH) forms.<br>Reactivity increases down Group I because the outer electron is further from the nucleus and is lost more easily.` });
  el.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { m = b.dataset.m; t = 0 });
};


/* ---------------- Ch 14: pure metal vs alloy under a force ---------------- */
SIMS.alloy = function (el) {
  el.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap"><button class="btn alt" data-k="0">pure metal</button><button class="btn alt" data-k="1">alloy</button><button class="btn" data-p>push the top layers</button></div><svg data-s viewBox="0 0 400 190" style="width:100%;max-width:520px;display:block;margin:8px auto"></svg><div class="simfb ok" data-o>Choose pure metal or alloy, then push.</div>`;
  const q = s => el.querySelector(s); let k = 0, push = 0, t = 0;
  const big = [], N = 9, R = 13;
  for (let r = 0; r < 5; r++) for (let c = 0; c < N; c++) big.push([70 + c * 2 * R, 40 + r * 2 * R, r]);
  const draw = () => { const alloyIdx = [12, 22, 30];
    let g = ''; const shift = Math.min(1, t) * (k ? 3 : 2 * R);
    big.forEach(([x, y, r], i) => { const top = r < 2; const dx = top ? shift : 0;
      if (k && alloyIdx.includes(i)) g += `<circle cx="${x + dx}" cy="${y}" r="${R + 6}" fill="#e8a64a" stroke="#8a5a14"/>`;
      else g += `<circle cx="${x + dx}" cy="${y}" r="${R - 1}" fill="#b9c4cf" stroke="#5a6773"/>` });
    if (push) g += `<path d="M20 ${53} h36 m-8 -6 l8 6 l-8 6" stroke="currentColor" fill="none" stroke-width="2"/>`;
    q('[data-s]').innerHTML = g + `<text x="200" y="182" text-anchor="middle" font-size="13" fill="currentColor">${k ? 'alloy: different-sized atoms' : 'pure metal: identical atoms in regular layers'}</text>`; };
  loop(el, dt => { if (push) t = Math.min(1, t + dt); draw();
    if (push && t >= 1) q('[data-o]').innerHTML = k ? '<b>The layers jam.</b> The larger atoms disrupt the regular layers, so the layers cannot slide easily. The alloy is <b>harder and stronger</b> than the pure metal.' : '<b>The layers slide.</b> All atoms are the same size, so whole layers slip over each other: the pure metal is <b>malleable and ductile</b> but relatively soft.' });
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { k = +b.dataset.k; push = 0; t = 0; q('[data-o]').textContent = 'Now push the top layers.' });
  q('[data-p]').onclick = () => { push = 1; t = 0 };
};

/* ---------------- Ch 15: metal displacement grid ---------------- */
SIMS.metaldisp = function (el) {
  const M = [['magnesium', 'Mg', 'magnesium sulfate', 'colourless'], ['zinc', 'Zn', 'zinc sulfate', 'colourless'], ['iron', 'Fe', 'iron(II) sulfate', 'pale green'], ['copper', 'Cu', 'copper(II) sulfate', 'blue']];
  el.innerHTML = `<p class="small">Click a cell: put the metal (row) into the salt solution (column). Metals are listed most reactive first.</p><div style="overflow-x:auto"><table class="t" data-t></table></div><div class="simfb ok" data-o>Pick a combination.</div>`;
  const q = s => el.querySelector(s);
  q('[data-t]').innerHTML = `<tr><th></th>${M.map(m => `<th>${m[2]}</th>`).join('')}</tr>` + M.map((m, i) => `<tr><th>${m[0]}</th>${M.map((n, j) => `<td><button class="btn alt" data-c="${i}${j}" style="width:100%">${i === j ? '—' : 'add'}</button></td>`).join('')}</tr>`).join('');
  el.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { const i = +b.dataset.c[0], j = +b.dataset.c[1], a = M[i], c = M[j];
    if (i === j) { q('[data-o]').textContent = 'Same metal: nothing happens.'; return }
    if (i < j) { b.textContent = 'reacts'; b.style.background = c[0] === 'copper' ? '#c77b4a' : '#9aa4ad';
      const look = c[0] === 'copper' ? 'a pink-brown coating of copper forms and the blue colour fades' : c[0] === 'iron' ? 'a dark grey coating of iron forms and the pale green colour fades' : 'a grey coating of zinc forms';
      const ch = (a[1] === 'Fe' ? 2 : 2);
      q('[data-o]').innerHTML = `<b>Displacement.</b> ${a[0][0].toUpperCase() + a[0].slice(1)} is more reactive than ${c[0]}: ${look}; the mixture warms up.<br>${a[1]} + ${c[1]}²⁺ → ${a[1]}²⁺ + ${c[1]}<br>${a[0]} atoms lose electrons (oxidised); ${c[0]} ions gain electrons (reduced).` }
    else { b.textContent = 'no change'; b.style.background = ''; q('[data-o]').innerHTML = `<b>No reaction.</b> ${a[0][0].toUpperCase() + a[0].slice(1)} is <i>less</i> reactive than ${c[0]}, so it cannot take its place in the compound.` } });
};

/* ---------------- Ch 16: rusting test tubes and sacrificial protection ---------------- */
SIMS.rust = function (el) {
  const T = [['air and water', 1, 'The nail rusts: both oxygen and water are present.'], ['dry air (calcium chloride)', 0, 'No rust: there is no water.'], ['boiled water under oil', 0, 'No rust: boiling removed dissolved oxygen and the oil stops air dissolving again.'], ['salt water and air', 2, 'Rusts fastest: dissolved salt speeds up rusting.'], ['painted nail, air and water', 0, 'No rust: the paint is a barrier that keeps out air and water.'], ['nail touching zinc, air and water', 0, 'No rust: zinc is more reactive, so it is oxidised instead (sacrificial protection).'], ['nail touching copper, air and water', 2, 'Rusts faster: copper is less reactive, so iron corrodes even more readily.']];
  el.innerHTML = `<div class="row" style="gap:6px;flex-wrap:wrap">${T.map((x, i) => `<button class="btn alt" data-k="${i}">${x[0]}</button>`).join('')}</div><svg data-s viewBox="0 0 400 200" style="width:100%;max-width:520px;display:block;margin:8px auto"></svg><div class="simfb ok" data-o>Choose a test tube and watch over a week.</div>`;
  const q = s => el.querySelector(s); let k = -1, t = 0;
  loop(el, dt => { if (k < 0) return; t = Math.min(7, t + dt * 2); const [lab, r] = T[k];
    const f = Math.min(1, t / 7) * (r ? (r === 2 ? 1 : 0.6) : 0);
    let g = `<path d="M170 20 v150 a30 30 0 0 0 60 0 v-150" fill="none" stroke="currentColor" stroke-width="2"/>`;
    if (!/dry/.test(lab)) g += `<path d="M171 ${/oil/.test(lab) ? 110 : 120} v50 a29 29 0 0 0 58 0 v-50z" fill="rgba(42,91,183,.25)"/>`;
    if (/oil/.test(lab)) g += `<rect x="171" y="98" width="58" height="12" fill="rgba(230,190,60,.7)"/>`;
    if (/dry/.test(lab)) g += `<rect x="171" y="160" width="58" height="24" fill="#eee" stroke="#aaa"/>`;
    const nc = /painted/.test(lab) ? '#2a8f5a' : `rgb(${150 + 60 * f},${150 - 60 * f},${150 - 100 * f})`;
    g += `<rect x="194" y="50" width="12" height="120" fill="${nc}" stroke="#555"/>`;
    if (/zinc/.test(lab)) g += `<rect x="186" y="140" width="28" height="14" fill="#cfd6dc" stroke="#555"/><text x="240" y="150" font-size="11" fill="currentColor">Zn</text>`;
    if (/copper/.test(lab)) g += `<rect x="186" y="140" width="28" height="14" fill="#c77b4a" stroke="#555"/><text x="240" y="150" font-size="11" fill="currentColor">Cu</text>`;
    q('[data-s]').innerHTML = g + `<text x="200" y="14" text-anchor="middle" font-size="12" fill="currentColor">day ${Math.floor(t)}</text>`;
    if (t >= 7) q('[data-o]').innerHTML = `<b>${lab}:</b> ${T[k][2]}<br>Rusting: iron + water + oxygen → hydrated iron(III) oxide.` });
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { k = +b.dataset.k; t = 0; q('[data-o]').textContent = 'Watching…' });
};


/* ---------------- Ch 17: greenhouse effect ---------------- */
SIMS.greenhouse = function (el) {
  el.innerHTML = `<label class="small">Greenhouse gas level: <input type="range" min="0" max="10" value="3" data-g style="vertical-align:middle"> <b data-v></b></label><svg data-s viewBox="0 0 400 220" style="width:100%;max-width:520px;display:block;margin:8px auto"></svg><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s); let g = 3, T = 14, ph = [];
  const rnd = (a, b) => a + Math.random() * (b - a);
  q('[data-g]').oninput = e => { g = +e.target.value };
  loop(el, dt => {
    if (Math.random() < 0.25) ph.push({ x: rnd(40, 360), y: 185, vx: rnd(-20, 20), vy: -70, ab: Math.random() < g / 12 ? rnd(48, 95) : -1, back: false });
    let esc = 0, ret = 0;
    ph.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; if (p.ab > 0 && p.y < p.ab && !p.done) { p.done = 1; if (Math.random() < 0.5) { p.vy = 70; p.back = true } else p.vy = -70; p.vx = rnd(-30, 30) } });
    ph = ph.filter(p => { if (p.y < 0) { esc++; return false } if (p.y > 186) { ret++; return false } return true });
    const target = 14 + g * 0.9; T += (target - T) * dt * 0.5;
    let s = `<rect x="0" y="40" width="400" height="${60 + 0}" fill="rgba(120,120,120,${0.05 + g * 0.03})"/><text x="8" y="56" font-size="11" fill="currentColor">greenhouse gases</text>`;
    s += `<rect x="0" y="186" width="400" height="34" fill="#4b8b3b"/><text x="8" y="208" font-size="12" fill="#fff">Earth's surface ≈ ${T.toFixed(1)} °C (model)</text>`;
    ph.forEach(p => s += `<circle cx="${p.x}" cy="${p.y}" r="3" fill="${p.back ? '#e0552b' : '#f2a33a'}"/>`);
    q('[data-s]').innerHTML = s; q('[data-v]').textContent = g;
    q('[data-o]').innerHTML = `Orange dots: infrared (thermal energy) emitted by the Earth. Red dots: energy re-emitted <b>back towards the Earth</b> by greenhouse gas molecules.<br>More CO₂ and CH₄ → more absorption and re-emission → less energy lost to space → the surface warms.`;
  });
};


/* ---------------- Ch 18: name builder ---------------- */
SIMS.namer = function (el) {
  const stems = ['meth', 'eth', 'prop', 'but'];
  el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap"><label>carbons <select data-n>${[1,2,3,4].map(n=>`<option>${n}</option>`).join('')}</select></label><label>series <select data-f><option value="ane">alkane</option><option value="ene">alkene</option><option value="ol">alcohol</option><option value="acid">carboxylic acid</option></select></label><label>position <select data-p><option>1</option><option>2</option></select></label></div><div class="simfb ok" data-o style="margin-top:8px"></div>`;
  const q = s => el.querySelector(s);
  const show = () => { const n = +q('[data-n]').value, f = q('[data-f]').value; let p = +q('[data-p]').value, nm, sf, mf, gf;
    const H = (k) => k ? `H${k > 1 ? '<sub>' + k + '</sub>' : ''}` : '';
    if (f === 'ane') { const c = ['CH₃'].concat(Array(Math.max(0, n - 2)).fill('CH₂')); if (n > 1) c.push('CH₃'); else c[0] = 'CH₄'; sf = c.join(''); nm = stems[n - 1] + 'ane'; mf = `C${n > 1 ? '<sub>' + n + '</sub>' : ''}${H(2 * n + 2)}`; gf = 'CₙH₂ₙ₊₂'; p = 0 }
    else if (f === 'ene') { if (n < 2) { q('[data-o]').innerHTML = 'An alkene needs at least 2 carbons (a C=C bond).'; return }
      if (n < 4) p = 1; const at = []; for (let i = 1; i <= n; i++) { const h = (i === 1 || i === n ? 3 : 2) - ((i === p || i === p + 1) ? 1 : 0); at.push('C' + (h ? 'H' + (h > 1 ? ['', '', '₂', '₃'][h] : '') : '')) }
      sf = at.map((a, i) => a + (i < n - 1 ? (i + 1 === p ? '=' : '') : '')).join(''); nm = n < 3 ? 'ethene' : n === 3 ? 'propene' : `but-${p}-ene`; mf = `C<sub>${n}</sub>${H(2 * n)}`; gf = 'CₙH₂ₙ' }
    else if (f === 'ol') { if (n < 3) p = 1; const at = []; for (let i = 1; i <= n; i++) { let h = (i === 1 || i === n ? 3 : 2); if (n === 1) h = 4; if (i === p) h--; at.push('C' + (h ? 'H' + ['', '', '₂', '₃'][h] : '') + (i === p ? (i === n || n === 1 ? 'OH' : '(OH)') : '')) }
      if (p === 1 && n > 1) { at.reverse(); at[at.length - 1] = at[at.length - 1].replace('(OH)', 'OH') } sf = at.join('');
      nm = n < 3 ? stems[n - 1] + 'anol' : `${stems[n - 1]}an-${p}-ol`; mf = `C${n > 1 ? '<sub>' + n + '</sub>' : ''}${H(2 * n + 2)}O`; gf = 'CₙH₂ₙ₊₁OH' }
    else { const c = Array(n - 1).fill('CH₂'); if (n > 1) c[0] = 'CH₃'; sf = (n === 1 ? 'H' : c.join('')) + 'COOH'; nm = stems[n - 1] + 'anoic acid'; mf = `C${n > 1 ? '<sub>' + n + '</sub>' : ''}${H(2 * n)}O<sub>2</sub>`; gf = 'CₙH₂ₙ₊₁COOH (n counts carbons outside –COOH)'; p = 0 }
    q('[data-o]').innerHTML = `<b>${nm}</b><br>structural formula: ${sf}<br>molecular formula: ${mf}<br>series general formula: ${gf}` + (p === 0 ? '<br><span class="small">(position does not apply to this series)</span>' : ''); };
  el.querySelectorAll('select').forEach(x => x.onchange = show); show();
};


/* ---------------- Ch 19: organic reaction picker ---------------- */
SIMS.orgreact = function (el) {
  const R = {
    'ethane|chlorine': ['UV light', 'substitution', 'C₂H₆ + Cl₂ → C₂H₅Cl + HCl', 'chloroethane forms; one H is replaced by Cl.'],
    'ethane|bromine water': ['—', 'no reaction', '—', 'Alkanes are saturated: bromine water stays orange.'],
    'ethane|hydrogen': ['—', 'no reaction', '—', 'There is no C=C bond to add to.'],
    'ethane|steam': ['—', 'no reaction', '—', 'There is no C=C bond to add to.'],
    'ethane|oxygen (excess)': ['ignite', 'combustion', '2C₂H₆ + 7O₂ → 4CO₂ + 6H₂O', 'Complete combustion gives carbon dioxide and water.'],
    'ethene|bromine water': ['room temperature', 'addition', 'C₂H₄ + Br₂ → CH₂BrCH₂Br', 'Orange → colourless: the test for C=C.'],
    'ethene|hydrogen': ['nickel catalyst, heat', 'addition (hydrogenation)', 'C₂H₄ + H₂ → C₂H₆', 'The alkene becomes the saturated alkane.'],
    'ethene|steam': ['300 °C, 60 atm, phosphoric acid', 'addition (hydration)', 'C₂H₄ + H₂O ⇌ C₂H₅OH', 'Industrial route to ethanol: fast, continuous, pure product.'],
    'ethene|chlorine': ['room temperature', 'addition', 'C₂H₄ + Cl₂ → CH₂ClCH₂Cl', 'Halogens add across the C=C.'],
    'ethene|oxygen (excess)': ['ignite', 'combustion', 'C₂H₄ + 3O₂ → 2CO₂ + 2H₂O', 'Complete combustion.'],
    'ethanol|oxygen (excess)': ['ignite', 'combustion', 'C₂H₅OH + 3O₂ → 2CO₂ + 3H₂O', 'Ethanol is used as a fuel.'],
    'ethanol|acidified KMnO₄': ['warm', 'oxidation', 'ethanol → ethanoic acid', 'Purple → colourless as manganate(VII) is reduced.'],
    'ethanol|ethanoic acid': ['acid catalyst, warm', 'esterification', 'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O', 'Ethyl ethanoate: a sweet-smelling ester.'],
    'ethanoic acid|magnesium': ['room temperature', 'acid + metal', '2CH₃COOH + Mg → (CH₃COO)₂Mg + H₂', 'Fizzing (slower than with HCl: weak acid).'],
    'ethanoic acid|sodium carbonate': ['room temperature', 'acid + carbonate', '2CH₃COOH + Na₂CO₃ → 2CH₃COONa + H₂O + CO₂', 'Fizzing; gas turns limewater milky.'],
    'ethanoic acid|sodium hydroxide': ['room temperature', 'neutralisation', 'CH₃COOH + NaOH → CH₃COONa + H₂O', 'Sodium ethanoate and water.'],
    'ethanoic acid|ethanol': ['acid catalyst, warm', 'esterification', 'CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O', 'Ethyl ethanoate.'],
  };
  const A = ['ethane', 'ethene', 'ethanol', 'ethanoic acid'], B = ['chlorine', 'bromine water', 'hydrogen', 'steam', 'oxygen (excess)', 'acidified KMnO₄', 'ethanoic acid', 'ethanol', 'magnesium', 'sodium carbonate', 'sodium hydroxide'];
  el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap"><label>compound <select data-a>${A.map(x => `<option>${x}</option>`).join('')}</select></label><label>reagent <select data-b>${B.map(x => `<option>${x}</option>`).join('')}</select></label></div><div class="simfb ok" data-o style="margin-top:8px"></div>`;
  const q = s => el.querySelector(s);
  const show = () => { const r = R[q('[data-a]').value + '|' + q('[data-b]').value];
    q('[data-o]').innerHTML = r ? `<b>${r[1]}</b><br>conditions: ${r[0]}<br>${r[2]}<br>${r[3]}` : 'No useful reaction at IGCSE level for this pair.'; };
  el.querySelectorAll('select').forEach(x => x.onchange = show); show();
};


/* ---------------- Ch 20: polymer builder ---------------- */
SIMS.polymerise = function (el) {
  const M = { 'ethene': ['CH₂=CH₂', 'CH₂–CH₂', 'poly(ethene)', 'add'], 'propene': ['CH₂=CHCH₃', 'CH₂–CH(CH₃)', 'poly(propene)', 'add'], 'chloroethene': ['CH₂=CHCl', 'CH₂–CHCl', 'poly(chloroethene) (PVC)', 'add'], 'styrene': ['CH₂=CHC₆H₅', 'CH₂–CH(C₆H₅)', 'poly(styrene)', 'add'],
    'diacid + diamine': ['HOOC–□–COOH + H₂N–■–NH₂', 'CO–□–CO–NH–■–NH', 'a polyamide (nylon)', 'con'], 'diacid + diol': ['HOOC–□–COOH + HO–■–OH', 'CO–□–CO–O–■–O', 'a polyester (e.g. PET)', 'con'], 'amino acid': ['H₂N–CH(R)–COOH', 'NH–CH(R)–CO', 'a protein (natural polyamide)', 'con'] };
  el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap"><select data-m>${Object.keys(M).map(k => `<option>${k}</option>`).join('')}</select><button class="btn" data-a>add a unit</button><button class="btn alt" data-r>reset</button></div><div data-c style="font-family:inherit;margin:10px 0;line-height:1.8;word-break:break-word"></div><div class="simfb ok" data-o></div>`;
  const q = s => el.querySelector(s); let n = 1;
  const show = () => { const m = M[q('[data-m]').value];
    q('[data-c]').innerHTML = n === 1 ? `monomer: <b>${m[0]}</b>` : `…–${Array(n).fill(m[1]).join('–')}–…`;
    const w = m[3] === 'con' && n > 1 ? `<br>${n - 1} water molecule${n > 2 ? 's' : ''} released so far (condensation).` : (m[3] === 'add' && n > 1 ? '<br>No other product (addition). Each C=C has opened to a single bond.' : '');
    q('[data-o]').innerHTML = `Polymer: <b>${m[2]}</b><br>repeat unit: –[${m[1]}]–${w}`; };
  q('[data-a]').onclick = () => { if (n < 6) n++; show() }; q('[data-r]').onclick = () => { n = 1; show() }; q('[data-m]').onchange = () => { n = 1; show() }; show();
};


/* ---------------- Ch 21: chromatogram with Rf ---------------- */
SIMS.chroma = function (el) {
  const S = [{ n: 'ink X', spots: [[0.22, '#2a5bb7'], [0.61, '#d13b3b']] }, { n: 'dye A', spots: [[0.22, '#2a5bb7']] }, { n: 'dye B', spots: [[0.61, '#d13b3b']] }, { n: 'dye C', spots: [[0.45, '#e0a020']] }];
  el.innerHTML = `<div class="row" style="gap:6px"><button class="btn" data-g>develop</button><button class="btn alt" data-r>reset</button></div><svg data-s viewBox="0 0 400 260" style="width:100%;max-width:460px;display:block;margin:8px auto;cursor:pointer"></svg><div class="simfb ok" data-o>Develop the chromatogram.</div>`;
  const q = s => el.querySelector(s); let t = 0, run = 0; const base = 220, top = 30, H = base - top;
  const draw = () => { const front = base - H * t; let g = `<rect x="40" y="10" width="320" height="240" fill="#fafaf5" stroke="#999"/><rect x="40" y="232" width="320" height="18" fill="rgba(42,91,183,.18)"/>`;
    g += `<line x1="40" y1="${base}" x2="360" y2="${base}" stroke="#555" stroke-dasharray="4 3"/><text x="44" y="${base - 4}" font-size="10" fill="#555">baseline (pencil)</text>`;
    if (t > 0) g += `<line x1="40" y1="${front}" x2="360" y2="${front}" stroke="#2a5bb7" stroke-dasharray="2 2"/>`;
    S.forEach((sm, i) => { const x = 90 + i * 70; sm.spots.forEach(([rf, c], j) => { const y = base - H * t * rf; g += `<circle data-x="${i}-${j}" cx="${x}" cy="${y}" r="8" fill="${c}" opacity=".85"/>` }); g += `<text x="${x}" y="246" text-anchor="middle" font-size="11" fill="#333">${sm.n}</text>` });
    q('[data-s]').innerHTML = g; };
  let drawn = -1; loop(el, dt => { if (run && t < 1) { t = Math.min(1, t + dt * 0.4); if (t >= 1) q('[data-o]').innerHTML = 'Done. The solvent front is marked. Click any spot to measure its Rf.' } if (t !== drawn) { drawn = t; draw() } });
  q('[data-g]').onclick = () => { run = 1 }; q('[data-r]').onclick = () => { run = 0; t = 0; q('[data-o]').textContent = 'Develop the chromatogram.' };
  q('[data-s]').onclick = e => { const id = e.target.dataset && e.target.dataset.x; if (!id || t < 1) return; const [i, j] = id.split('-').map(Number); const rf = S[i].spots[j][0];
    q('[data-o]').innerHTML = `${S[i].n}: spot moved ${(rf * 10).toFixed(1)} cm, solvent moved 10.0 cm → <b>Rf = ${rf.toFixed(2)}</b>.<br>Ink X has two spots, so it is a mixture. Its spots match dye A and dye B (same Rf, same solvent); dye C is not present.` };
};

/* ---------------- Ch 22: virtual analysis bench ---------------- */
SIMS.iontest = function (el) {
  const U = { 'unknown 1 (CuSO₄)': ['blue-green', 'light blue ppt, insoluble in excess', 'light blue ppt; dissolves in excess → dark blue solution', 'no change', 'white ppt'],
    'unknown 2 (FeCl₃)': ['no distinctive colour', 'red-brown ppt, insoluble in excess', 'red-brown ppt, insoluble in excess', 'white ppt', 'no change'],
    'unknown 3 (ZnBr₂)': ['no distinctive colour', 'white ppt, dissolves in excess', 'white ppt, dissolves in excess', 'cream ppt', 'no change'],
    'unknown 4 (KI)': ['lilac', 'no ppt', 'no ppt', 'yellow ppt', 'no change'],
    'unknown 5 (CaCl₂)': ['orange-red', 'white ppt, insoluble in excess', 'no ppt (or very slight)', 'white ppt', 'no change'],
    'unknown 6 (Al₂(SO₄)₃)': ['no distinctive colour', 'white ppt, dissolves in excess', 'white ppt, insoluble in excess', 'no change', 'white ppt'] };
  const T = ['flame test', 'NaOH(aq), then excess', 'NH₃(aq), then excess', 'HNO₃ then AgNO₃(aq)', 'HNO₃ then Ba(NO₃)₂(aq)'];
  el.innerHTML = `<div class="row" style="gap:8px;flex-wrap:wrap"><select data-u>${Object.keys(U).map((k, i) => `<option value="${k}">unknown ${i + 1}</option>`).join('')}</select>${T.map((x, i) => `<button class="btn alt" data-t="${i}">${x}</button>`).join('')}<button class="btn" data-a>reveal</button></div><div class="simfb ok" data-o style="margin-top:8px">Choose an unknown and run tests.</div>`;
  const q = s => el.querySelector(s); let log = [];
  q('[data-u]').onchange = () => { log = []; q('[data-o]').textContent = 'New unknown. Run tests.' };
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { const i = +b.dataset.t; const r = U[q('[data-u]').value][i]; log = log.filter(x => x[0] !== i); log.push([i, r]);
    q('[data-o]').innerHTML = log.map(([i, r]) => `<b>${T[i]}:</b> ${r}`).join('<br>') });
  q('[data-a]').onclick = () => { q('[data-o]').innerHTML += `<br><i>Answer: ${q('[data-u]').value.split('(')[1].replace(')', '')}</i>` };
};

})();
