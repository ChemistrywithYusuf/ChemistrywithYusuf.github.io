/* Learn with Yusuf – Mathematics (9709, 0580): maths rendering, course cards, formula sheet and interactive simulations. */
window.EMBEL = window.EMBEL || [];
(function () {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CFG = window.MATHS_CFG || { key: 'cy9709', areas: [['p1', 'Paper 1 · Pure Mathematics 1', '#1d4ed8'], ['p2', 'Paper 2 · Pure Mathematics 2', '#7c3aed'], ['p4', 'Paper 4 · Mechanics', '#c2410c']], papers: [['p1', 1, 8], ['p2', 9, 14], ['p4', 15, 19]] };
const PAPER = {}; CFG.areas.forEach(([k, name, col]) => { const p = CFG.papers.find(x => x[0] === k) || [k, 1, 0]; PAPER[k] = [name, col, p[1], p[2]] });

/* ---------- KaTeX: render $…$ and $$…$$ wherever new content appears ---------- */
let busy = false, queued = false;
function renderMath(el) {
  if (!window.renderMathInElement || !el) return;
  busy = true;
  try {
    renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
      ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code', 'option', 'input', 'select'], throwOnError: false });
  } catch (e) { }
  busy = false;
}
window.renderMath = renderMath;
function schedule() { if (queued) return; queued = true; requestAnimationFrame(() => { queued = false; renderMath(document.body) }) }
new MutationObserver(muts => { if (busy) return; for (const m of muts) { for (const n of m.addedNodes) { if ((n.textContent || '').includes('$')) { schedule(); return } } if (m.type === 'characterData' && (m.target.textContent || '').includes('$')) { schedule(); return } } })
  .observe(document.documentElement, { childList: true, subtree: true, characterData: true });
document.addEventListener('DOMContentLoaded', schedule);

const css = `.katex{font-size:1.06em}.katex-display{margin:.6em 0;overflow-x:auto;overflow-y:hidden;padding:2px 0}
.m-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:18px;margin-top:calc(-1*clamp(64px,8vw,84px));position:relative}
.m-cards .course-card .code{font-size:20px}
.fs-wrap{display:grid;gap:22px}.fs-paper{background:var(--card);border:1px solid var(--line);border-top:6px solid var(--pc);border-radius:16px;padding:18px 20px}
.fs-paper h2{margin:0 0 6px;color:var(--pc)}.fs-ch{border-top:1px solid var(--line);padding:10px 0}.fs-ch h3{margin:4px 0 8px;font-size:1.05rem}
.fs-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px 18px}.fs-item{display:grid;grid-template-columns:minmax(110px,auto) 1fr;gap:10px;align-items:baseline;font-size:15px}
.fs-item b{color:var(--mute);font-weight:600}.fs-filter{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 18px}.fs-filter button{border:1.5px solid var(--line);background:var(--card);border-radius:999px;padding:7px 14px;font-weight:600;cursor:pointer;color:var(--ink)}
.fs-filter button[aria-pressed=true]{background:var(--ink);color:var(--card);border-color:var(--ink)}
@media print{.fs-filter{display:none}}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

function cards() {
  let P = {}; try { P = JSON.parse(localStorage.getItem(CFG.key) || '{}') } catch (e) { }
  const done = n => !!(P.done || {})[n];
  return `<section class="m-cards">${Object.entries(PAPER).map(([k, [name, col, a, b]]) => {
    const tot = b - a + 1; let d = 0; for (let n = a; n <= b; n++) if (done(n)) d++;
    return `<a class="course-card" href="#chapters" data-paper="${k}" style="border-top-color:${col}"><span class="code" style="color:${col}">${esc((CFG.short && CFG.short[k]) || k.toUpperCase())}</span><span><b>${esc(name)}</b><br><span class="small muted">Chapters ${a}–${b} · ${d} of ${tot} completed</span><div class="bar"><i style="width:${d / tot * 100}%;background:${col}"></i></div></span></a>`;
  }).join('')}</section>`;
}

async function formulas(ctx) {
  const { loadAll, app, CHAPTERS, D } = ctx; await loadAll();
  let filt = '';
  const draw = () => {
    app.querySelector('#fs').innerHTML = Object.entries(PAPER).filter(([k]) => !filt || k === filt).map(([k, [name, col, a, b]]) => `<section class="fs-paper" style="--pc:${col}"><h2>${esc(name)}</h2>
      ${CHAPTERS.filter(c => c[0] >= a && c[0] <= b).map(c => { const ch = D[c[0]]; if (!ch) return ''; return `<div class="fs-ch"><h3>${c[0]}. ${esc(c[1])}</h3><div class="fs-grid">${(ch.flash || []).map(f => `<div class="fs-item"><b>${f.q}</b><span>${f.a}</span></div>`).join('')}</div></div>` }).join('')}</section>`).join('');
    app.querySelectorAll('.fs-filter button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === filt)));
  };
  app.innerHTML = `<h1>Key formulas and facts</h1><p class="muted" style="max-width:66ch">Every formula, rule and key fact from the course on one page, grouped by ${CFG.group || 'paper'}. Check the formula booklet you are allowed in the exam, and learn the rest by heart.</p>
  <div class="fs-filter"><button data-f="">All ${CFG.group === 'topic' ? 'topics' : 'papers'}</button>${Object.entries(PAPER).map(([k, [n]]) => `<button data-f="${k}">${esc(n.split(' · ')[0])}</button>`).join('')}</div><div id="fs" class="fs-wrap"></div>`;
  app.querySelectorAll('.fs-filter button').forEach(b => b.onclick = () => { filt = b.dataset.f; draw() });
  draw();
}
window.MATHS = { cards, formulas, PAPER };
})();

/* ================= Maths simulations (window.SIMS) ================= */
window.SIMS = window.SIMS || {};
(function () {
'use strict';
const st = document.createElement('style');
st.textContent = `.ms{display:grid;gap:10px}.ms .row{display:flex;flex-wrap:wrap;gap:10px 16px;align-items:center}.ms label{display:flex;gap:8px;align-items:center;font-size:15px}
.ms input[type=range]{width:150px}.ms select,.ms input[type=number],.ms input[type=text]{padding:7px 9px;border:1.5px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit}
.ms .pic>svg{width:100%;max-width:560px;height:auto;background:var(--card);border:1px solid var(--line);border-radius:12px;touch-action:none}
.ms .out{background:color-mix(in srgb,#1d4ed8 8%,transparent);border-radius:12px;padding:10px 14px;line-height:1.6}.ms .out b{font-variant-numeric:tabular-nums}
.ms .chips button{border:1.5px solid var(--line);background:var(--card);border-radius:999px;padding:6px 12px;font-weight:600;cursor:pointer;color:var(--ink)}.ms .chips button.on{background:var(--ink);color:var(--card)}
.ms table{border-collapse:collapse;font-size:14px}.ms td,.ms th{border:1px solid var(--line);padding:4px 8px;text-align:center}`;
document.head.appendChild(st);
const f3 = x => (Math.abs(x) < 1e-9 ? 0 : +x.toPrecision(4)).toString();
const f2 = x => (Math.round(x * 100) / 100).toString();
const C = { ink: 'currentColor', a: '#1d4ed8', b: '#c2410c', c: '#047857', d: '#7c3aed', g: '#94a3b8' };
/* slider helper: spec [[key,label,min,max,step,value],…] */
function sliders(host, spec, onChange) {
  const row = document.createElement('div'); row.className = 'row';
  row.innerHTML = spec.map(([k, l, a, b, s, v]) => `<label>${l} <input type="range" data-k="${k}" min="${a}" max="${b}" step="${s}" value="${v}"><b data-v="${k}">${v}</b></label>`).join('');
  host.appendChild(row);
  const V = {}; spec.forEach(([k, , , , , v]) => V[k] = +v);
  row.querySelectorAll('input').forEach(i => i.oninput = () => { V[i.dataset.k] = +i.value; row.querySelector(`[data-v="${i.dataset.k}"]`).textContent = i.value; onChange(V) });
  return V;
}
/* plotting frame: world [x0,x1]×[y0,y1] into W×H */
function frame(x0, x1, y0, y1, W = 520, H = 340) {
  const X = x => 40 + (x - x0) / (x1 - x0) * (W - 60), Y = y => H - 30 - (y - y0) / (y1 - y0) * (H - 50);
  const axes = () => { let s = ''; const sx = niceStep(x1 - x0), sy = niceStep(y1 - y0);
    for (let x = Math.ceil(x0 / sx) * sx; x <= x1 + 1e-9; x += sx) s += `<line x1="${X(x)}" y1="${Y(y0)}" x2="${X(x)}" y2="${Y(y1)}" stroke="${C.g}" stroke-opacity=".25"/><text x="${X(x)}" y="${Math.min(H - 12, Math.max(14, Y(0) + 14))}" font-size="11" text-anchor="middle" fill="currentColor" opacity=".7">${f3(x)}</text>`;
    for (let y = Math.ceil(y0 / sy) * sy; y <= y1 + 1e-9; y += sy) s += `<line x1="${X(x0)}" y1="${Y(y)}" x2="${X(x1)}" y2="${Y(y)}" stroke="${C.g}" stroke-opacity=".25"/><text x="${Math.max(30, Math.min(W - 20, X(0) - 5))}" y="${Y(y) + 4}" font-size="11" text-anchor="end" fill="currentColor" opacity=".7">${f3(y)}</text>`;
    if (y0 <= 0 && y1 >= 0) s += `<line x1="${X(x0)}" y1="${Y(0)}" x2="${X(x1)}" y2="${Y(0)}" stroke="currentColor"/>`;
    if (x0 <= 0 && x1 >= 0) s += `<line x1="${X(0)}" y1="${Y(y0)}" x2="${X(0)}" y2="${Y(y1)}" stroke="currentColor"/>`;
    return s };
  const curve = (f, col = C.a, w = 2.5, a = x0, b = x1, dash = '') => { let d = '', pen = false; const n = 400;
    for (let i = 0; i <= n; i++) { const x = a + (b - a) * i / n, y = f(x); if (!isFinite(y) || y < y0 - (y1 - y0) || y > y1 + (y1 - y0)) { pen = false; continue } d += (pen ? 'L' : 'M') + X(x).toFixed(1) + ' ' + Y(y).toFixed(1); pen = true }
    return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" ${dash ? `stroke-dasharray="${dash}"` : ''}/>` };
  const dot = (x, y, col = C.b, r = 5) => `<circle cx="${X(x)}" cy="${Y(y)}" r="${r}" fill="${col}"/>`;
  const svg = inner => `<svg viewBox="0 0 ${W} ${H}" role="img"><defs><clipPath id="cl"><rect x="40" y="20" width="${W - 60}" height="${H - 50}"/></clipPath></defs>${axes()}<g clip-path="url(#cl)">${inner}</g></svg>`;
  return { X, Y, curve, dot, svg, W, H };
}
function niceStep(r) { const s = r / 8, p = Math.pow(10, Math.floor(Math.log10(s))), m = s / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p }
function box(el, title) { el.innerHTML = `<div class="ms"><div class="ctl"></div><div class="pic"></div><div class="out"></div></div>`; return { ctl: el.querySelector('.ctl'), pic: el.querySelector('.pic'), out: el.querySelector('.out') } }
const fact = n => n <= 1 ? 1 : n * fact(n - 1);
const nCr = (n, r) => r < 0 || r > n ? 0 : Math.round(fact(n) / (fact(r) * fact(n - r)));
const erf = x => { const t = 1 / (1 + .3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y };
const Phi = z => .5 * (1 + erf(z / Math.SQRT2));

/* 1. Parabola explorer */
SIMS.quadgraph = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'a', -3, 3, .5, 1], ['p', 'p', -5, 5, .5, -2], ['q', 'q', -6, 6, .5, -3]], draw);
  function draw() { const { a, p, q } = V; const F = frame(-8, 8, -8, 8); const f = x => a * (x + p) ** 2 + q;
    const A = a, Bc = 2 * a * p, Cc = a * p * p + q, D = Bc * Bc - 4 * A * Cc; let roots = '';
    if (a === 0) roots = 'a = 0: this is not a quadratic.'; else if (D > 1e-9) { const r1 = (-Bc - Math.sqrt(D)) / (2 * A), r2 = (-Bc + Math.sqrt(D)) / (2 * A); roots = `two distinct real roots: x = ${f3(Math.min(r1, r2))}, ${f3(Math.max(r1, r2))}` } else if (Math.abs(D) <= 1e-9) roots = `one repeated root: x = ${f3(-p)}`; else roots = 'no real roots';
    B.pic.innerHTML = F.svg(F.curve(f) + F.dot(-p, q));
    B.out.innerHTML = `$y=${f3(a)}(x${p >= 0 ? '+' : '-'}${f3(Math.abs(p))})^2${q >= 0 ? '+' : '-'}${f3(Math.abs(q))}$ = $${f3(A)}x^2${Bc >= 0 ? '+' : '-'}${f3(Math.abs(Bc))}x${Cc >= 0 ? '+' : '-'}${f3(Math.abs(Cc))}$<br>Vertex <b>(${f3(-p)}, ${f3(q)})</b>, a ${a > 0 ? 'minimum' : a < 0 ? 'maximum' : '—'} · discriminant $b^2-4ac$ = <b>${f3(D)}</b> → ${roots}` } draw() };

/* 2. Graph transformer */
SIMS.transform = el => { const B = box(el); const base = { 'x²': x => x * x, 'x³': x => x ** 3 / 3, 'sin x': x => Math.sin(x), '|x|': x => Math.abs(x), '√x': x => Math.sqrt(x) };
  const sel = document.createElement('div'); sel.className = 'row'; sel.innerHTML = `<label>Base graph f(x) = <select>${Object.keys(base).map((k, i) => `<option value="${i}">${k}</option>`).join('')}</select></label>`; B.ctl.appendChild(sel);
  const V = sliders(B.ctl, [['a', 'a (outside stretch)', -3, 3, .5, 2], ['b', 'b (inside stretch)', .5, 3, .5, 1], ['c', 'c (inside shift)', -4, 4, .5, 1], ['d', 'd (outside shift)', -4, 4, .5, -1]], draw); sel.querySelector('select').onchange = draw;
  function draw() { const f = Object.values(base)[+sel.querySelector('select').value], { a, b, c, d } = V; const F = frame(-6, 6, -6, 6);
    B.pic.innerHTML = F.svg(F.curve(f, C.g, 2, -6, 6, '6 5') + F.curve(x => a * f(b * x + c) + d, C.a));
    B.out.innerHTML = `Dashed: $y=f(x)$. Blue: $y=${a}f(${b}x${c >= 0 ? '+' : ''}${c})${d >= 0 ? '+' : ''}${d}$.<br>One valid order: translation $\\begin{pmatrix}${-c}\\\\0\\end{pmatrix}$, stretch parallel to the x-axis factor ${f3(1 / b)}, stretch parallel to the y-axis factor ${a}${a < 0 ? ' (includes a reflection in the x-axis)' : ''}, then translation $\\begin{pmatrix}0\\\\${d}\\end{pmatrix}$.` } draw() };

/* 3. Circle and line */
SIMS.circle = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'centre a', -3, 3, 1, 1], ['b', 'centre b', -3, 3, 1, -1], ['r', 'radius r', 1, 5, .5, 3], ['m', 'line gradient m', -3, 3, .25, .5], ['k', 'line intercept k', -8, 8, .25, 2]], draw);
  function draw() { const { a, b, r, m, k } = V; const F = frame(-8, 8, -8, 8);
    // substitute y = mx + k into (x-a)^2 + (y-b)^2 = r^2
    const A = 1 + m * m, Bq = -2 * a + 2 * m * (k - b), Cq = a * a + (k - b) ** 2 - r * r, D = Bq * Bq - 4 * A * Cq;
    let pts = '', msg; if (D > 1e-9) { const xs = [(-Bq - Math.sqrt(D)) / (2 * A), (-Bq + Math.sqrt(D)) / (2 * A)]; pts = xs.map(x => F.dot(x, m * x + k)).join(''); msg = `cuts the circle at (${xs.map(x => f2(x) + ', ' + f2(m * x + k)).join(') and (')})` }
    else if (Math.abs(D) <= 1e-9) { const x = -Bq / (2 * A); pts = F.dot(x, m * x + k); msg = 'is a tangent to the circle' } else msg = 'does not meet the circle';
    const circ = `<circle cx="${F.X(a)}" cy="${F.Y(b)}" r="${F.X(a + r) - F.X(a)}" fill="none" stroke="${C.a}" stroke-width="2.5"/>`;
    B.pic.innerHTML = F.svg(circ + F.dot(a, b, C.a, 4) + F.curve(x => m * x + k, C.b) + pts);
    B.out.innerHTML = `Circle $(x${a >= 0 ? '-' : '+'}${Math.abs(a)})^2+(y${b >= 0 ? '-' : '+'}${Math.abs(b)})^2=${f3(r * r)}$ · line $y=${m}x${k >= 0 ? '+' : ''}${k}$<br>Combined quadratic: discriminant = <b>${f3(D)}</b>, so the line ${msg}.` } draw() };

/* 4. Sector builder */
SIMS.sector = el => { const B = box(el); const V = sliders(B.ctl, [['r', 'radius r', 1, 10, .5, 6], ['t', 'angle θ (radians)', .1, 6.2, .05, 1.2]], draw);
  function draw() { const { r, t } = V; const W = 360, H = 300, cx = 180, cy = 160, R = 120, x1 = cx + R, y1 = cy, x2 = cx + R * Math.cos(t), y2 = cy - R * Math.sin(t), big = t > Math.PI ? 1 : 0;
    B.pic.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><path d="M${cx} ${cy} L${x1} ${y1} A${R} ${R} 0 ${big} 0 ${x2} ${y2} Z" fill="#1d4ed8" fill-opacity=".18" stroke="#1d4ed8" stroke-width="2.5"/><path d="M${x1} ${y1} A${R} ${R} 0 ${big} 0 ${x2} ${y2} Z" fill="#c2410c" fill-opacity=".35"/><line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#c2410c" stroke-width="2"/><text x="${cx + 18}" y="${cy - 6}" font-size="13" fill="currentColor">θ</text><circle cx="${cx}" cy="${cy}" r="3" fill="currentColor"/></svg>`;
    const arc = r * t, sec = .5 * r * r * t, tri = .5 * r * r * Math.sin(t), seg = sec - tri, chord = 2 * r * Math.sin(t / 2);
    B.out.innerHTML = `θ = ${t} rad = <b>${f3(t * 180 / Math.PI)}°</b><br>Arc $s=r\\theta$ = <b>${f3(arc)}</b> · sector $\\tfrac12r^2\\theta$ = <b>${f3(sec)}</b> · triangle $\\tfrac12r^2\\sin\\theta$ = <b>${f3(tri)}</b><br>Segment (orange) = <b>${f3(seg)}</b> · chord $2r\\sin\\frac\\theta2$ = <b>${f3(chord)}</b> · sector perimeter = <b>${f3(arc + 2 * r)}</b>` } draw() };

/* 5. Unit circle and graphs */
SIMS.unitcircle = el => { const B = box(el); const V = sliders(B.ctl, [['d', 'angle θ (degrees)', 0, 360, 5, 150]], draw);
  function draw() { const th = V.d * Math.PI / 180, s = Math.sin(th), c = Math.cos(th), W = 560, H = 260, cx = 120, cy = 130, R = 90;
    const gx = d => 250 + d / 360 * 290, gy = v => cy - v * 90; let sp = '', cp = ''; for (let d = 0; d <= 360; d += 3) { const t = d * Math.PI / 180; sp += (d ? 'L' : 'M') + gx(d) + ' ' + gy(Math.sin(t)); cp += (d ? 'L' : 'M') + gx(d) + ' ' + gy(Math.cos(t)) }
    B.pic.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#94a3b8"/><line x1="${cx - R - 10}" y1="${cy}" x2="${cx + R + 10}" y2="${cy}" stroke="currentColor"/><line x1="${cx}" y1="${cy - R - 10}" x2="${cx}" y2="${cy + R + 10}" stroke="currentColor"/>
      <line x1="${cx}" y1="${cy}" x2="${cx + R * c}" y2="${cy - R * s}" stroke="currentColor" stroke-width="2"/><line x1="${cx + R * c}" y1="${cy}" x2="${cx + R * c}" y2="${cy - R * s}" stroke="#c2410c" stroke-width="3"/><line x1="${cx}" y1="${cy}" x2="${cx + R * c}" y2="${cy}" stroke="#1d4ed8" stroke-width="3"/><circle cx="${cx + R * c}" cy="${cy - R * s}" r="5" fill="currentColor"/>
      <line x1="250" y1="${cy}" x2="545" y2="${cy}" stroke="currentColor"/><path d="${sp}" fill="none" stroke="#c2410c" stroke-width="2"/><path d="${cp}" fill="none" stroke="#1d4ed8" stroke-width="2"/><line x1="${gx(V.d)}" y1="30" x2="${gx(V.d)}" y2="230" stroke="#94a3b8" stroke-dasharray="4 4"/><circle cx="${gx(V.d)}" cy="${gy(s)}" r="4" fill="#c2410c"/><circle cx="${gx(V.d)}" cy="${gy(c)}" r="4" fill="#1d4ed8"/>
      <text x="252" y="20" font-size="12" fill="#c2410c">sin θ</text><text x="300" y="20" font-size="12" fill="#1d4ed8">cos θ</text></svg>`;
    const q = V.d % 360 < 90 ? 1 : V.d < 180 ? 2 : V.d < 270 ? 3 : 4;
    B.out.innerHTML = `θ = ${V.d}° (quadrant ${q}) · $\\sin\\theta$ = <b>${f3(s)}</b> · $\\cos\\theta$ = <b>${f3(c)}</b> · $\\tan\\theta$ = <b>${Math.abs(c) < 1e-9 ? 'undefined' : f3(s / c)}</b><br>Other angle with the same sine: <b>${(180 - V.d + 360) % 360}°</b> · same cosine: <b>${(360 - V.d) % 360}°</b> · same tangent: <b>${(V.d + 180) % 360}°</b>` } draw() };

/* 6. Progressions */
SIMS.seq = el => { const B = box(el); const kind = document.createElement('div'); kind.className = 'row chips'; kind.innerHTML = '<button class="on" data-k="ap">Arithmetic</button><button data-k="gp">Geometric</button>'; B.ctl.appendChild(kind);
  let K = 'ap'; kind.querySelectorAll('button').forEach(b => b.onclick = () => { K = b.dataset.k; kind.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw() });
  const V = sliders(B.ctl, [['a', 'first term a', -10, 20, 1, 8], ['d', 'd (AP)', -5, 5, .5, 2], ['r', 'r (GP)', -1.5, 1.5, .05, .6], ['n', 'terms n', 2, 25, 1, 12]], draw);
  function draw() { const { a, d, r, n } = V; const T = [...Array(n)].map((_, i) => K === 'ap' ? a + i * d : a * r ** i); const S = []; T.reduce((s, t, i) => (S[i] = s + t), 0);
    const ymin = Math.min(0, ...T, ...S), ymax = Math.max(1, ...T, ...S); const F = frame(0, n + 1, ymin - 1, ymax + 1);
    let bars = T.map((t, i) => `<rect x="${F.X(i + 1) - 6}" y="${Math.min(F.Y(t), F.Y(0))}" width="12" height="${Math.abs(F.Y(t) - F.Y(0))}" fill="#1d4ed8" opacity=".75"/>`).join('');
    let line = S.map((s, i) => F.dot(i + 1, s, '#c2410c', 3.5)).join('');
    B.pic.innerHTML = F.svg(bars + line);
    const inf = K === 'gp' ? (Math.abs(r) < 1 ? `Sum to infinity $\\frac{a}{1-r}$ = <b>${f3(a / (1 - r))}</b> (|r| < 1, so the series converges).` : 'Since |r| ≥ 1 the series does not converge: no sum to infinity.') : 'An arithmetic series (d ≠ 0) has no sum to infinity.';
    B.out.innerHTML = `Blue bars: terms · orange dots: partial sums.<br>$u_{${n}}$ = <b>${f3(T[n - 1])}</b> · $S_{${n}}$ = <b>${f3(S[n - 1])}</b><br>${inf}` } draw() };

/* 7. Chord to tangent */
SIMS.tangent = el => { const B = box(el); const V = sliders(B.ctl, [['x', 'point x', -2, 2, .25, 1], ['h', 'h', .01, 2, .01, 1]], draw);
  function draw() { const f = x => x ** 3 / 2 - x, df = x => 1.5 * x * x - 1, { x, h } = V; const F = frame(-3, 3.5, -4, 6);
    const m = (f(x + h) - f(x)) / h, mt = df(x);
    B.pic.innerHTML = F.svg(F.curve(f) + F.curve(t => f(x) + mt * (t - x), '#94a3b8', 2, -3, 3.5, '5 4') + F.curve(t => f(x) + m * (t - x), '#c2410c', 2) + F.dot(x, f(x), '#1d4ed8') + F.dot(x + h, f(x + h)));
    B.out.innerHTML = `Curve $y=\\tfrac12x^3-x$. Chord gradient $\\frac{f(x+h)-f(x)}{h}$ = <b>${f3(m)}</b> · tangent gradient $f'(x)$ = <b>${f3(mt)}</b><br>Make h smaller: the chord (orange) turns into the tangent (dashed).` } draw() };

/* 8. Area under a curve */
SIMS.area = el => { const B = box(el); const V = sliders(B.ctl, [['n', 'number of strips', 1, 40, 1, 6], ['b', 'upper limit b', 1, 4, .5, 3]], draw);
  function draw() { const f = x => 4 * x - x * x + 1, Fi = x => 2 * x * x - x ** 3 / 3 + x, { n, b } = V; const F = frame(-.5, 4.5, -1, 6); const h = b / n; let r = '', sum = 0;
    for (let i = 0; i < n; i++) { const x = i * h, y = f(x + h / 2); sum += y * h; r += `<rect x="${F.X(x)}" y="${F.Y(Math.max(y, 0))}" width="${F.X(x + h) - F.X(x)}" height="${Math.abs(F.Y(y) - F.Y(0))}" fill="#1d4ed8" fill-opacity=".22" stroke="#1d4ed8" stroke-width=".8"/>` }
    B.pic.innerHTML = F.svg(r + F.curve(f, '#c2410c'));
    B.out.innerHTML = `Area under $y=4x-x^2+1$ from 0 to ${b}. Rectangles (mid-point heights): <b>${f3(sum)}</b> · exact $\\int_0^{${b}}f(x)\\,dx$ = <b>${f3(Fi(b))}</b> · error <b>${f3(sum - Fi(b))}</b>` } draw() };

/* 9. Straightening a curve with logs */
SIMS.loglin = el => { const B = box(el); const kind = document.createElement('div'); kind.className = 'row chips'; kind.innerHTML = '<button class="on" data-k="pow">y = kxⁿ</button><button data-k="exp">y = kaˣ</button><button data-k="log">show the log graph</button>'; B.ctl.appendChild(kind);
  let K = 'pow', L = false; kind.querySelectorAll('button').forEach(b => b.onclick = () => { if (b.dataset.k === 'log') { L = !L; b.classList.toggle('on', L) } else { K = b.dataset.k; kind.querySelectorAll('[data-k=pow],[data-k=exp]').forEach(x => x.classList.toggle('on', x === b)) } draw() });
  const V = sliders(B.ctl, [['k', 'k', .5, 5, .5, 2], ['n', 'n or a', .5, 3, .1, 1.5]], draw);
  function draw() { const { k, n } = V; const f = K === 'pow' ? x => k * x ** n : x => k * n ** x; let F, inner, txt;
    if (!L) { F = frame(0, 5, 0, Math.min(60, Math.max(5, f(5)))); inner = F.curve(f, '#1d4ed8', 2.5, .01, 5); txt = `Curve ${K === 'pow' ? `$y=${k}x^{${n}}$` : `$y=${k}\\times${n}^x$`}.` }
    else if (K === 'pow') { F = frame(-1, 2, Math.log(k) - 3, Math.log(k) + 4); inner = F.curve(u => Math.log(k) + n * u, '#c2410c'); txt = `Plot $\\ln y$ against $\\ln x$: straight line, gradient $n$ = <b>${n}</b>, intercept $\\ln k$ = <b>${f3(Math.log(k))}</b>.` }
    else { F = frame(0, 5, Math.log(k) - 2, Math.log(k) + 5 * Math.abs(Math.log(n)) + 1); inner = F.curve(x => Math.log(k) + x * Math.log(n), '#c2410c'); txt = `Plot $\\ln y$ against $x$: straight line, gradient $\\ln a$ = <b>${f3(Math.log(n))}</b>, intercept $\\ln k$ = <b>${f3(Math.log(k))}</b>.` }
    B.pic.innerHTML = F.svg(inner); B.out.innerHTML = txt } draw() };

/* 10. R-form */
SIMS.rform = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'a (sin)', -6, 6, 1, 3], ['b', 'b (cos)', -6, 6, 1, 4]], draw);
  function draw() { const { a, b } = V, R = Math.hypot(a, b), al = Math.atan2(b, a); const F = frame(0, 360, -8, 8);
    B.pic.innerHTML = F.svg(F.curve(d => a * Math.sin(d * Math.PI / 180) + b * Math.cos(d * Math.PI / 180), '#1d4ed8', 5) + F.curve(d => R * Math.sin(d * Math.PI / 180 + al), '#c2410c', 2, 0, 360, '6 5'));
    B.out.innerHTML = `$${a}\\sin\\theta${b >= 0 ? '+' : ''}${b}\\cos\\theta=R\\sin(\\theta+\\alpha)$ with $R=\\sqrt{a^2+b^2}$ = <b>${f3(R)}</b>, $\\alpha$ = <b>${f3(al * 180 / Math.PI)}°</b><br>Greatest value <b>${f3(R)}</b> at θ = ${f3(((90 - al * 180 / Math.PI) % 360 + 360) % 360)}°; least value <b>${f3(-R)}</b>.` } draw() };

/* 11. Trapezium rule */
SIMS.trap = el => { const B = box(el); const fs = { 'eˣ (concave up)': [x => Math.exp(x / 2), 0, 3], '√(1 + x³)': [x => Math.sqrt(1 + x ** 3), 0, 2], 'ln(x + 1) (concave down)': [x => Math.log(x + 1), 0, 4], 'sin x': [x => Math.sin(x), 0, Math.PI] };
  const sel = document.createElement('div'); sel.className = 'row'; sel.innerHTML = `<label>Curve <select>${Object.keys(fs).map((k, i) => `<option value="${i}">${k}</option>`).join('')}</select></label>`; B.ctl.appendChild(sel); sel.querySelector('select').onchange = draw;
  const V = sliders(B.ctl, [['n', 'intervals n', 1, 12, 1, 3]], draw);
  function draw() { const [f, a, b] = Object.values(fs)[+sel.querySelector('select').value], n = V.n, h = (b - a) / n; const ys = [...Array(n + 1)].map((_, i) => f(a + i * h)); const T = h / 2 * (ys[0] + ys[n] + 2 * ys.slice(1, -1).reduce((s, y) => s + y, 0));
    let ex = 0; const N = 2000; for (let i = 0; i < N; i++) ex += f(a + (i + .5) * (b - a) / N) * (b - a) / N;
    const F = frame(a - .2, b + .2, -.3, Math.max(...ys) * 1.15 + .3); const poly = ys.map((y, i) => `<path d="M${F.X(a + i * h)} ${F.Y(0)} L${F.X(a + i * h)} ${F.Y(y)} L${F.X(a + (i + 1) * h)} ${F.Y(ys[i + 1])} L${F.X(a + (i + 1) * h)} ${F.Y(0)}Z" fill="#1d4ed8" fill-opacity=".2" stroke="#1d4ed8"/>`).slice(0, n).join('');
    B.pic.innerHTML = F.svg(poly + F.curve(f, '#c2410c', 2.5, a, b));
    B.out.innerHTML = `h = ${f3(h)}, ${n + 1} ordinates. Trapezium estimate <b>${f3(T)}</b> · accurate value <b>${f3(ex)}</b> → ${T > ex ? 'an <b>over-estimate</b>' : 'an <b>under-estimate</b>'}.` } draw() };

/* 12. Cobweb iteration */
SIMS.iterate = el => { const B = box(el); const fs = { 'x = ∛(5 − x)  [root of x³ + x − 5 = 0]': x => Math.cbrt(5 - x), 'x = e^(−x)': x => Math.exp(-x), 'x = 4 − ln x': x => 4 - Math.log(x), 'x = (x³ + 1)/3  (does not converge from 2)': x => (x ** 3 + 1) / 3 };
  const sel = document.createElement('div'); sel.className = 'row'; sel.innerHTML = `<label>Iteration <select>${Object.keys(fs).map((k, i) => `<option value="${i}">${k}</option>`).join('')}</select></label>`; B.ctl.appendChild(sel); sel.querySelector('select').onchange = draw;
  const V = sliders(B.ctl, [['x', 'start x₁', .2, 4, .1, 2], ['n', 'steps', 1, 12, 1, 6]], draw);
  function draw() { const F0 = Object.values(fs)[+sel.querySelector('select').value]; let x = V.x; const xs = [x]; for (let i = 0; i < V.n; i++) { x = F0(x); xs.push(x); if (!isFinite(x) || Math.abs(x) > 50) break }
    const F = frame(0, 4.5, 0, 4.5); let web = ''; for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (!isFinite(b)) break; web += `<path d="M${F.X(a)} ${F.Y(i ? a : 0)} L${F.X(a)} ${F.Y(b)} L${F.X(b)} ${F.Y(b)}" fill="none" stroke="#c2410c" stroke-width="1.6"/>` }
    B.pic.innerHTML = F.svg(F.curve(t => t, '#94a3b8', 1.5) + F.curve(F0, '#1d4ed8', 2.5, .01, 4.5) + web);
    B.out.innerHTML = `Iterates: ${xs.map((v, i) => `$x_{${i + 1}}$ = <b>${isFinite(v) ? v.toFixed(5) : '—'}</b>`).join(', ')}` } draw() };

/* 13. Forces on a slope */
SIMS.forces = el => { const B = box(el); const V = sliders(B.ctl, [['m', 'mass (kg)', 1, 10, .5, 4], ['t', 'slope angle (°)', 0, 60, 1, 25], ['mu', 'μ', 0, 1, .05, .3], ['P', 'force P up the slope (N)', 0, 80, 1, 20]], draw);
  function draw() { const { m, t, mu, P } = V, th = t * Math.PI / 180, g = 10, R = m * g * Math.cos(th), Wd = m * g * Math.sin(th), Fmax = mu * R, net = P - Wd;
    let state, Fr; if (Math.abs(net) <= Fmax + 1e-9) { Fr = -net; state = Math.abs(Math.abs(net) - Fmax) < 1e-6 && Fmax > 0 ? 'in <b>limiting equilibrium</b> (about to slip)' : 'in <b>equilibrium</b>' } else { Fr = -Math.sign(net) * Fmax; state = `<b>accelerating ${net > 0 ? 'up' : 'down'} the slope</b> at ${f3((net + Fr) / m)} m s⁻²` }
    const W = 520, H = 280, ox = 60, oy = 240, L = 420, ux = Math.cos(th), uy = -Math.sin(th), cx = ox + L * .55 * ux, cy = oy + L * .55 * uy, s = 1.6;
    const arrow = (x, y, dx, dy, col, lab) => `<line x1="${x}" y1="${y}" x2="${x + dx}" y2="${y + dy}" stroke="${col}" stroke-width="3" marker-end="url(#ah)"/><text x="${x + dx * 1.08}" y="${y + dy * 1.08}" font-size="12" fill="${col}">${lab}</text>`;
    B.pic.innerHTML = `<svg viewBox="0 0 ${W} ${H}"><defs><marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>
      <path d="M${ox} ${oy} L${ox + L * ux} ${oy + L * uy} L${ox + L * ux} ${oy}Z" fill="#94a3b8" fill-opacity=".25" stroke="currentColor"/><rect x="${cx - 18}" y="${cy - 36}" width="36" height="36" transform="rotate(${-t} ${cx} ${cy})" fill="#1d4ed8" fill-opacity=".3" stroke="#1d4ed8"/>
      ${arrow(cx, cy - 18, 0, m * g * s, '#c2410c', 'W')}${arrow(cx, cy - 18, -Math.sin(th) * R * s, -Math.cos(th) * R * s, '#047857', 'R')}
      ${P ? arrow(cx, cy - 18, ux * P * s, uy * P * s, '#7c3aed', 'P') : ''}${Math.abs(Fr) > .01 ? arrow(cx, cy - 6, ux * Fr * s, uy * Fr * s, '#b45309', 'F') : ''}</svg>`;
    B.out.innerHTML = `$R=mg\\cos\\theta$ = <b>${f3(R)}</b> N · weight down slope $mg\\sin\\theta$ = <b>${f3(Wd)}</b> N · $F_{\\max}=\\mu R$ = <b>${f3(Fmax)}</b> N<br>Friction = <b>${f3(Math.abs(Fr))}</b> N ${Fr > 0 ? 'up' : Fr < 0 ? 'down' : ''} the slope. The block is ${state}.` } draw() };

/* 14. Velocity–time graph builder */
SIMS.vt = el => { const B = box(el); const V = sliders(B.ctl, [['v', 'top speed (m/s)', 2, 30, 1, 12], ['t1', 'accelerate for (s)', 1, 20, 1, 6], ['t2', 'steady for (s)', 0, 40, 1, 20], ['t3', 'decelerate for (s)', 1, 20, 1, 8]], draw);
  function draw() { const { v, t1, t2, t3 } = V, T = t1 + t2 + t3; const F = frame(0, T + 2, 0, v * 1.25);
    const d = `M${F.X(0)} ${F.Y(0)} L${F.X(t1)} ${F.Y(v)} L${F.X(t1 + t2)} ${F.Y(v)} L${F.X(T)} ${F.Y(0)}`;
    B.pic.innerHTML = F.svg(`<path d="${d}Z" fill="#1d4ed8" fill-opacity=".18"/><path d="${d}" fill="none" stroke="#1d4ed8" stroke-width="2.5"/>`);
    const D = v * t1 / 2 + v * t2 + v * t3 / 2;
    B.out.innerHTML = `Acceleration <b>${f3(v / t1)}</b> m s⁻² · deceleration <b>${f3(v / t3)}</b> m s⁻²<br>Distance = area under the graph = <b>${f3(D)}</b> m · average speed <b>${f3(D / T)}</b> m s⁻¹` } draw() };

/* 15. Collision lab */
SIMS.collide = el => { const B = box(el); const V = sliders(B.ctl, [['m1', 'mass A (kg)', .5, 6, .5, 3], ['u1', 'velocity A (m/s)', -8, 8, .5, 5], ['m2', 'mass B (kg)', .5, 6, .5, 2], ['u2', 'velocity B (m/s)', -8, 8, .5, -1], ['v2', 'velocity B after (m/s)', -8, 10, .5, 4]], draw);
  const mode = document.createElement('div'); mode.className = 'row'; mode.innerHTML = '<label><input type="checkbox" id="co"> Particles coalesce</label>'; B.ctl.appendChild(mode); mode.querySelector('input').onchange = draw;
  function draw() { const { m1, u1, m2, u2 } = V, co = mode.querySelector('input').checked; const p = m1 * u1 + m2 * u2; let v1, v2;
    if (co) { v1 = v2 = p / (m1 + m2) } else { v2 = V.v2; v1 = (p - m2 * v2) / m1 }
    const KE0 = .5 * m1 * u1 * u1 + .5 * m2 * u2 * u2, KE1 = .5 * m1 * v1 * v1 + .5 * m2 * v2 * v2, ok = KE1 <= KE0 + 1e-9 && (co || v1 <= v2 + 1e-9);
    const bar = (x, y, vel, col, lab) => `<circle cx="${x}" cy="${y}" r="16" fill="${col}" fill-opacity=".85"/><text x="${x}" y="${y + 4}" font-size="12" text-anchor="middle" fill="#fff">${lab}</text>${vel ? `<line x1="${x}" y1="${y - 26}" x2="${x + vel * 16}" y2="${y - 26}" stroke="${col}" stroke-width="3" marker-end="url(#ah2)"/>` : ''}`;
    B.pic.innerHTML = `<svg viewBox="0 0 520 200"><defs><marker id="ah2" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs><text x="10" y="22" font-size="13" fill="currentColor">Before</text><text x="10" y="122" font-size="13" fill="currentColor">After</text>${bar(200, 70, u1, '#1d4ed8', 'A')}${bar(320, 70, u2, '#c2410c', 'B')}${co ? bar(260, 170, v1, '#7c3aed', 'AB') : bar(200, 170, v1, '#1d4ed8', 'A') + bar(320, 170, v2, '#c2410c', 'B')}</svg>`;
    B.out.innerHTML = `Momentum before = after = <b>${f3(p)}</b> N s · v(A) after = <b>${f3(v1)}</b> m s⁻¹${co ? '' : ` · v(B) after = <b>${f3(v2)}</b> m s⁻¹`}<br>KE before <b>${f3(KE0)}</b> J · KE after <b>${f3(KE1)}</b> J · loss <b>${f3(KE0 - KE1)}</b> J${ok ? '' : '<br><b>Not physically possible:</b> kinetic energy would increase, or A would pass through B.'}` } draw() };

/* 16. Pulley system */
SIMS.pulley = el => { const B = box(el); const V = sliders(B.ctl, [['m1', 'mass on table A (kg)', 0, 10, .5, 4], ['m2', 'hanging mass B (kg)', .5, 10, .5, 2], ['mu', 'μ for the table', 0, 1, .05, .25]], draw);
  function draw() { const { m1, m2, mu } = V, g = 10, F = mu * m1 * g; let a, T, msg;
    if (m2 * g <= F + 1e-9) { a = 0; T = m2 * g; msg = 'Friction is large enough: the system stays at rest.' } else { a = (m2 * g - F) / (m1 + m2); T = m2 * (g - a); msg = 'The system accelerates.' }
    B.pic.innerHTML = `<svg viewBox="0 0 420 230"><rect x="20" y="90" width="300" height="14" fill="#94a3b8"/><rect x="${150}" y="${50}" width="${50 + m1 * 3}" height="40" fill="#1d4ed8" fill-opacity=".35" stroke="#1d4ed8"/><text x="${160}" y="76" font-size="13" fill="currentColor">A ${m1} kg</text><circle cx="330" cy="82" r="12" fill="none" stroke="currentColor" stroke-width="2"/><line x1="${200 + m1 * 3}" y1="70" x2="330" y2="70" stroke="currentColor"/><line x1="342" y1="82" x2="342" y2="160" stroke="currentColor"/><rect x="${322}" y="160" width="40" height="${20 + m2 * 3}" fill="#c2410c" fill-opacity=".4" stroke="#c2410c"/><text x="370" y="180" font-size="13" fill="currentColor">B ${m2} kg</text></svg>`;
    B.out.innerHTML = `${msg}<br>Friction on A = <b>${f3(a ? F : Math.min(F, m2 * g))}</b> N · acceleration <b>${f3(a)}</b> m s⁻² · tension <b>${f3(T)}</b> N<br>Equations: B: $${f3(m2 * g)}-T=${m2}a$ ; A: $T-${f3(F)}=${m1}a$` } draw() };

/* 17. Energy on a slope */
SIMS.energy = el => { const B = box(el); const V = sliders(B.ctl, [['m', 'mass (kg)', 1, 50, 1, 25], ['h', 'height (m)', 1, 20, .5, 3], ['L', 'slope length (m)', 1, 40, .5, 6], ['F', 'friction (N)', 0, 200, 5, 20]], draw);
  function draw() { const { m, h, L, F } = V, PE = m * 10 * h, W = F * Math.min(L, 1e9), KE = PE - W;
    const w = 400, scale = 260 / Math.max(PE, 1); B.pic.innerHTML = `<svg viewBox="0 0 ${w} 120"><rect x="20" y="20" width="${PE * scale}" height="26" fill="#1d4ed8" fill-opacity=".6"/><text x="24" y="38" font-size="12" fill="#fff">GPE lost ${f3(PE)} J</text><rect x="20" y="60" width="${Math.max(0, KE) * scale}" height="26" fill="#047857" fill-opacity=".7"/><rect x="${20 + Math.max(0, KE) * scale}" y="60" width="${Math.min(W, PE) * scale}" height="26" fill="#c2410c" fill-opacity=".6"/><text x="24" y="104" font-size="12" fill="currentColor">green: KE gained · orange: work against friction</text></svg>`;
    B.out.innerHTML = KE > 0 ? `$\\tfrac12mv^2=mgh-F\\times L$ = ${f3(PE)} − ${f3(W)} = <b>${f3(KE)}</b> J, so the speed at the bottom is <b>${f3(Math.sqrt(2 * KE / m))}</b> m s⁻¹.` : 'Friction removes all the energy: the particle would not reach the bottom from rest (in fact friction would not let it start).' } draw() };

/* 18. Data display lab */
SIMS.datadisplay = el => { const B = box(el); const row = document.createElement('div'); row.className = 'row'; row.innerHTML = `<label>Data <input type="text" size="44" value="12 15 17 18 21 21 22 24 25 27 28 30 31 35 42"></label><button class="btn sm" type="button">Random data</button>`; B.ctl.appendChild(row);
  const kind = document.createElement('div'); kind.className = 'row chips'; kind.innerHTML = '<button class="on" data-k="sl">Stem-and-leaf</button><button data-k="bp">Box plot</button><button data-k="hi">Histogram</button>'; B.ctl.appendChild(kind);
  let K = 'sl'; kind.querySelectorAll('button').forEach(b => b.onclick = () => { K = b.dataset.k; kind.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw() });
  row.querySelector('input').oninput = draw; row.querySelector('button').onclick = () => { row.querySelector('input').value = [...Array(20)].map(() => Math.round(30 + 9 * (Math.random() + Math.random() + Math.random() - 1.5) * 1.6)).join(' '); draw() };
  const q = (s, p) => { const n = s.length, k = n * p; return Number.isInteger(k) ? (s[k - 1] + s[k]) / 2 : s[Math.ceil(k) - 1] };
  function draw() { const s = (row.querySelector('input').value.match(/-?\d+(\.\d+)?/g) || []).map(Number).sort((a, b) => a - b); if (s.length < 4) { B.pic.innerHTML = ''; B.out.textContent = 'Enter at least four numbers.'; return }
    const n = s.length, mean = s.reduce((a, b) => a + b, 0) / n, sd = Math.sqrt(s.reduce((a, b) => a + b * b, 0) / n - mean * mean), Q1 = q(s, .25), M = q(s, .5), Q3 = q(s, .75), iqr = Q3 - Q1;
    if (K === 'sl') { const stems = {}; s.forEach(v => { const st = Math.floor(v / 10); (stems[st] = stems[st] || []).push(Math.round(v) % 10) }); const ks = Object.keys(stems).map(Number); let rows = ''; for (let k = Math.min(...ks); k <= Math.max(...ks); k++) rows += `<tr><th>${k}</th><td style="text-align:left;letter-spacing:.5em">${(stems[k] || []).join('')}</td></tr>`; B.pic.innerHTML = `<table>${rows}</table><p class="small muted">Key: 2 | 5 means 25</p>` }
    else if (K === 'bp') { const lo = s[0], hi = s[n - 1], F = frame(lo - 5, hi + 5, 0, 4, 520, 140), y = F.Y(2); B.pic.innerHTML = F.svg(`<line x1="${F.X(lo)}" y1="${y}" x2="${F.X(Q1)}" y2="${y}" stroke="currentColor" stroke-width="2"/><line x1="${F.X(Q3)}" y1="${y}" x2="${F.X(hi)}" y2="${y}" stroke="currentColor" stroke-width="2"/><rect x="${F.X(Q1)}" y="${y - 22}" width="${F.X(Q3) - F.X(Q1)}" height="44" fill="#1d4ed8" fill-opacity=".2" stroke="#1d4ed8" stroke-width="2"/><line x1="${F.X(M)}" y1="${y - 22}" x2="${F.X(M)}" y2="${y + 22}" stroke="#c2410c" stroke-width="3"/>`) }
    else { const lo = Math.floor(s[0] / 10) * 10, hi = Math.ceil((s[n - 1] + .001) / 10) * 10, bins = []; for (let x = lo; x < hi; x += 10) bins.push([x, s.filter(v => v >= x && v < x + 10).length]); const F = frame(lo, hi, 0, Math.max(...bins.map(b => b[1])) / 10 * 1.2 + .05); B.pic.innerHTML = F.svg(bins.map(([x, c]) => `<rect x="${F.X(x)}" y="${F.Y(c / 10)}" width="${F.X(x + 10) - F.X(x)}" height="${F.Y(0) - F.Y(c / 10)}" fill="#047857" fill-opacity=".35" stroke="#047857"/>`).join('')) + '<p class="small muted">Vertical axis: frequency density (frequency ÷ class width 10).</p>' }
    B.out.innerHTML = `n = ${n} · mean <b>${f3(mean)}</b> · s.d. <b>${f3(sd)}</b> · median <b>${f3(M)}</b> · Q₁ <b>${f3(Q1)}</b> · Q₃ <b>${f3(Q3)}</b> · IQR <b>${f3(iqr)}</b>${s.some(v => v < Q1 - 1.5 * iqr || v > Q3 + 1.5 * iqr) ? ' · <b>outlier(s) present</b> (beyond 1.5 × IQR)' : ''}` } draw() };

/* 19. Arrangement counter */
SIMS.perm = el => { const B = box(el); const row = document.createElement('div'); row.className = 'row'; row.innerHTML = `<label>Word <input type="text" value="NEEDLESS" maxlength="12" style="text-transform:uppercase"></label><label>Letter that must be together <input type="text" maxlength="1" value="E" style="width:3em;text-transform:uppercase"></label>`; B.ctl.appendChild(row);
  row.querySelectorAll('input').forEach(i => i.oninput = draw);
  function arr(letters) { const c = {}; letters.forEach(l => c[l] = (c[l] || 0) + 1); return fact(letters.length) / Object.values(c).reduce((p, k) => p * fact(k), 1) }
  function draw() { const w = row.querySelectorAll('input')[0].value.toUpperCase().replace(/[^A-Z]/g, ''), t = row.querySelectorAll('input')[1].value.toUpperCase(); if (!w) { B.out.textContent = 'Type a word.'; B.pic.innerHTML = ''; return }
    const L = [...w], cnt = {}; L.forEach(l => cnt[l] = (cnt[l] || 0) + 1); const tot = arr(L); let tog = '';
    if (t && cnt[t] > 1) { const rest = L.filter(l => l !== t).concat(['[' + t.repeat(cnt[t]) + ']']); const g = arr(rest); tog = `<br>All the ${t}s together: treat ${t.repeat(cnt[t])} as one block → <b>${g.toLocaleString()}</b> arrangements; not all together: <b>${(tot - g).toLocaleString()}</b>.` }
    B.pic.innerHTML = `<p>${Object.entries(cnt).map(([k, v]) => `<span class="tag" style="display:inline-block;padding:2px 9px;margin:2px;border-radius:99px;background:var(--line)">${k} × ${v}</span>`).join('')}</p>`;
    B.out.innerHTML = `$\\dfrac{${L.length}!}{${Object.values(cnt).filter(v => v > 1).map(v => v + '!').join('\\,') || '1'}}$ = <b>${tot.toLocaleString()}</b> arrangements of ${w}.${tog}` } draw() };

/* 20. Tree diagram */
SIMS.tree = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'P(A)', 0, 1, .05, .7], ['b', 'P(L | A)', 0, 1, .05, .2], ['c', "P(L | A')", 0, 1, .05, .1]], draw);
  function draw() { const { a, b, c } = V, pAL = a * b, pAN = a * (1 - b), pBL = (1 - a) * c, pBN = (1 - a) * (1 - c), pL = pAL + pBL;
    const t = (x, y, s) => `<text x="${x}" y="${y}" font-size="13" fill="currentColor">${s}</text>`, l = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="currentColor"/>`;
    B.pic.innerHTML = `<svg viewBox="0 0 520 240">${l(20, 120, 170, 60)}${l(20, 120, 170, 180)}${t(80, 78, f2(a))}${t(80, 172, f2(1 - a))}${t(178, 64, 'A')}${t(178, 184, "A′")}${l(200, 60, 350, 30)}${l(200, 60, 350, 90)}${l(200, 180, 350, 150)}${l(200, 180, 350, 210)}${t(260, 38, f2(b))}${t(260, 90, f2(1 - b))}${t(260, 158, f2(c))}${t(260, 212, f2(1 - c))}${t(358, 34, 'L  → ' + f3(pAL))}${t(358, 94, "L′ → " + f3(pAN))}${t(358, 154, 'L  → ' + f3(pBL))}${t(358, 214, "L′ → " + f3(pBN))}</svg>`;
    B.out.innerHTML = `$P(L)$ = ${f3(pAL)} + ${f3(pBL)} = <b>${f3(pL)}</b> · $P(A\\mid L)=\\frac{P(A\\cap L)}{P(L)}$ = <b>${pL ? f3(pAL / pL) : '—'}</b><br>A and L are ${Math.abs(pAL - a * pL) < 1e-9 ? '<b>independent</b>' : '<b>not independent</b>'} ($P(A)P(L)$ = ${f3(a * pL)}).` } draw() };

/* 21. Binomial distribution */
SIMS.binom = el => { const B = box(el); const V = sliders(B.ctl, [['n', 'n', 1, 40, 1, 10], ['p', 'p', .05, .95, .05, .3], ['k', 'shade X ≤', 0, 40, 1, 2]], draw);
  function draw() { const { n, p } = V, k = Math.min(V.k, n); const P = [...Array(n + 1)].map((_, r) => nCr(n, r) * p ** r * (1 - p) ** (n - r)); const F = frame(-1, n + 1, 0, Math.max(...P) * 1.15);
    B.pic.innerHTML = F.svg(P.map((v, r) => `<rect x="${F.X(r) - Math.max(2, 200 / (n + 1)) / 2}" y="${F.Y(v)}" width="${Math.max(2, 200 / (n + 1))}" height="${F.Y(0) - F.Y(v)}" fill="${r <= k ? '#c2410c' : '#1d4ed8'}" fill-opacity=".7"/>`).join(''));
    const cum = P.slice(0, k + 1).reduce((s, v) => s + v, 0);
    B.out.innerHTML = `$X\\sim B(${n},${p})$: $E(X)=np$ = <b>${f3(n * p)}</b>, $\\mathrm{Var}(X)=np(1-p)$ = <b>${f3(n * p * (1 - p))}</b><br>$P(X=${k})$ = <b>${f3(P[k])}</b> · $P(X\\le${k})$ = <b>${f3(cum)}</b> · $P(X\\ge${k + 1})$ = <b>${f3(1 - cum)}</b>${n * p > 5 && n * (1 - p) > 5 ? '<br>np > 5 and nq > 5: a normal approximation would be reasonable.' : ''}` } draw() };

/* 22. Normal distribution */
SIMS.normal = el => { const B = box(el); const V = sliders(B.ctl, [['mu', 'μ', 0, 100, 1, 50], ['s', 'σ', 1, 20, .5, 4], ['a', 'lower value a', 0, 100, .5, 45], ['b', 'upper value b', 0, 100, .5, 55]], draw);
  function draw() { const { mu, s } = V, a = Math.min(V.a, V.b), b = Math.max(V.a, V.b), f = x => Math.exp(-((x - mu) ** 2) / (2 * s * s)) / (s * Math.sqrt(2 * Math.PI)); const F = frame(mu - 4 * s, mu + 4 * s, 0, f(mu) * 1.15);
    let shade = `M${F.X(Math.max(a, mu - 4 * s))} ${F.Y(0)}`; for (let i = 0; i <= 120; i++) { const x = Math.max(a, mu - 4 * s) + (Math.min(b, mu + 4 * s) - Math.max(a, mu - 4 * s)) * i / 120; shade += `L${F.X(x)} ${F.Y(f(x))}` } shade += `L${F.X(Math.min(b, mu + 4 * s))} ${F.Y(0)}Z`;
    B.pic.innerHTML = F.svg(`<path d="${shade}" fill="#1d4ed8" fill-opacity=".3"/>` + F.curve(f, '#1d4ed8'));
    const za = (a - mu) / s, zb = (b - mu) / s;
    B.out.innerHTML = `$X\\sim N(${mu},${f3(s * s)})$ · $z_a=\\frac{${a}-${mu}}{${s}}$ = <b>${f3(za)}</b>, $z_b$ = <b>${f3(zb)}</b><br>$P(${a}\\lt X\\lt ${b})=\\Phi(${f3(zb)})-\\Phi(${f3(za)})$ = <b>${(Phi(zb) - Phi(za)).toFixed(4)}</b> · $P(X>${b})$ = <b>${(1 - Phi(zb)).toFixed(4)}</b>` } draw() };

/* 23. Vector explorer */
SIMS.vectors = el => { const B = box(el); const V = sliders(B.ctl, [['a1', 'a: x', -5, 5, 1, 3], ['a2', 'a: y', -5, 5, 1, 1], ['b1', 'b: x', -5, 5, 1, 1], ['b2', 'b: y', -5, 5, 1, 4]], draw);
  function draw() { const { a1, a2, b1, b2 } = V; const F = frame(-8, 8, -8, 8); const ar = (x, y, c) => `<line x1="${F.X(0)}" y1="${F.Y(0)}" x2="${F.X(x)}" y2="${F.Y(y)}" stroke="${c}" stroke-width="3"/>` + F.dot(x, y, c, 4);
    const dot = a1 * b1 + a2 * b2, ma = Math.hypot(a1, a2), mb = Math.hypot(b1, b2), ang = ma && mb ? Math.acos(Math.max(-1, Math.min(1, dot / (ma * mb)))) * 180 / Math.PI : NaN;
    B.pic.innerHTML = F.svg(ar(a1, a2, '#1d4ed8') + ar(b1, b2, '#c2410c') + ar(a1 + b1, a2 + b2, '#047857') + `<line x1="${F.X(a1)}" y1="${F.Y(a2)}" x2="${F.X(a1 + b1)}" y2="${F.Y(a2 + b2)}" stroke="#c2410c" stroke-dasharray="5 4"/>`);
    B.out.innerHTML = `Blue $\\mathbf a$ = (${a1}, ${a2}), orange $\\mathbf b$ = (${b1}, ${b2}), green $\\mathbf a+\\mathbf b$ = (${a1 + b1}, ${a2 + b2})<br>$|\\mathbf a|$ = <b>${f3(ma)}</b> · $|\\mathbf b|$ = <b>${f3(mb)}</b> · $\\mathbf a\\cdot\\mathbf b$ = <b>${dot}</b> · angle = <b>${isFinite(ang) ? f3(ang) + '°' : '—'}</b>${dot === 0 && ma && mb ? ' (perpendicular)' : ''}` } draw() };

/* 24. Slope field */
SIMS.slope = el => { const B = box(el); const des = { "dy/dx = 0.5y": [(x, y) => .5 * y, (x0, y0) => x => y0 * Math.exp(.5 * (x - x0))], 'dy/dx = x/y': [(x, y) => x / y, (x0, y0) => x => Math.sign(y0) * Math.sqrt(Math.max(0, y0 * y0 + x * x - x0 * x0))], 'dy/dx = y/x²': [(x, y) => y / (x * x), (x0, y0) => x => x > 0 ? y0 * Math.exp(1 / x0 - 1 / x) : NaN] };
  const sel = document.createElement('div'); sel.className = 'row'; sel.innerHTML = `<label>Equation <select>${Object.keys(des).map((k, i) => `<option value="${i}">${k.split('  ')[0]}</option>`).join('')}</select></label>`; B.ctl.appendChild(sel); sel.querySelector('select').onchange = draw;
  const V = sliders(B.ctl, [['x0', 'start x₀', .5, 3, .5, 1], ['y0', 'start y₀', -3, 3, .5, 1]], draw);
  function draw() { const [f, sol] = Object.values(des)[+sel.querySelector('select').value]; const F = frame(0, 4, -4, 4); let seg = '';
    for (let x = .25; x < 4; x += .35) for (let y = -3.75; y < 4; y += .5) { const m = f(x, y); if (!isFinite(m)) continue; const d = .14 / Math.sqrt(1 + m * m); seg += `<line x1="${F.X(x - d)}" y1="${F.Y(y - m * d)}" x2="${F.X(x + d)}" y2="${F.Y(y + m * d)}" stroke="#94a3b8" stroke-width="1.4"/>` }
    const y0 = V.y0 || .5; B.pic.innerHTML = F.svg(seg + F.curve(sol(V.x0, y0), '#c2410c', 2.5, .05, 4) + F.dot(V.x0, y0, '#1d4ed8'));
    B.out.innerHTML = `Grey segments show the gradient $\\frac{dy}{dx}$ at each point. The orange curve is the particular solution through (${V.x0}, ${y0}).` } draw() };

/* 25. Argand diagram */
SIMS.argand = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'z₁ real', -4, 4, .5, 2], ['b', 'z₁ imag', -4, 4, .5, 1], ['c', 'z₂ real', -4, 4, .5, -1], ['d', 'z₂ imag', -4, 4, .5, 2]], draw);
  function draw() { const { a, b, c, d } = V; const pr = [a * c - b * d, a * d + b * c], m2 = c * c + d * d, q = m2 ? [(a * c + b * d) / m2, (b * c - a * d) / m2] : [NaN, NaN]; const F = frame(-8, 8, -8, 8);
    const pt = (x, y, col, l) => isFinite(x) ? F.dot(x, y, col, 5) + `<text x="${F.X(x) + 7}" y="${F.Y(y) - 7}" font-size="12" fill="${col}">${l}</text>` : '';
    const mod = (x, y) => f3(Math.hypot(x, y)), arg = (x, y) => f3(Math.atan2(y, x));
    B.pic.innerHTML = F.svg(pt(a, b, '#1d4ed8', 'z₁') + pt(c, d, '#c2410c', 'z₂') + pt(a + c, b + d, '#047857', 'z₁+z₂') + pt(pr[0], pr[1], '#7c3aed', 'z₁z₂') + pt(q[0], q[1], '#b45309', 'z₁/z₂'));
    B.out.innerHTML = `$|z_1|$ = <b>${mod(a, b)}</b>, $\\arg z_1$ = <b>${arg(a, b)}</b> · $|z_2|$ = <b>${mod(c, d)}</b>, $\\arg z_2$ = <b>${arg(c, d)}</b> (radians)<br>$z_1z_2$ = <b>${f3(pr[0])} ${pr[1] < 0 ? '−' : '+'} ${f3(Math.abs(pr[1]))}i</b>: modulus ${mod(pr[0], pr[1])}, argument ${arg(pr[0], pr[1])} — moduli multiply, arguments add.` } draw() };

/* 26. Poisson distribution */
SIMS.poisson = el => { const B = box(el); const V = sliders(B.ctl, [['l', 'λ', .5, 25, .5, 3], ['k', 'shade X ≤', 0, 40, 1, 2]], draw);
  function draw() { const { l } = V, N = Math.max(12, Math.ceil(l + 4 * Math.sqrt(l))), k = Math.min(V.k, N); const P = [Math.exp(-l)]; for (let r = 1; r <= N; r++) P[r] = P[r - 1] * l / r; const F = frame(-1, N + 1, 0, Math.max(...P) * 1.15);
    B.pic.innerHTML = F.svg(P.map((v, r) => `<rect x="${F.X(r) - 4}" y="${F.Y(v)}" width="8" height="${F.Y(0) - F.Y(v)}" fill="${r <= k ? '#c2410c' : '#1d4ed8'}" fill-opacity=".75"/>`).join(''));
    const cum = P.slice(0, k + 1).reduce((s, v) => s + v, 0);
    B.out.innerHTML = `$X\\sim\\mathrm{Po}(${l})$: mean = variance = <b>${l}</b><br>$P(X=${k})$ = <b>${P[k].toFixed(4)}</b> · $P(X\\le${k})$ = <b>${cum.toFixed(4)}</b> · $P(X\\ge${k + 1})$ = <b>${(1 - cum).toFixed(4)}</b>${l > 15 ? '<br>λ > 15: a normal approximation N(λ, λ) would be reasonable.' : ''}` } draw() };

/* 27. Probability density explorer */
SIMS.pdf = el => { const B = box(el); const fs = { 'f(x) = x²/9, 0 ≤ x ≤ 3': [x => x * x / 9, 0, 3], 'f(x) = 3(4 − x²)/16, 0 ≤ x ≤ 2': [x => 3 * (4 - x * x) / 16, 0, 2], 'f(x) = x/2, 0 ≤ x ≤ 2': [x => x / 2, 0, 2], 'f(x) = 3/x⁴, x ≥ 1': [x => 3 / x ** 4, 1, 6] };
  const sel = document.createElement('div'); sel.className = 'row'; sel.innerHTML = `<label>Density <select>${Object.keys(fs).map((k, i) => `<option value="${i}">${k}</option>`).join('')}</select></label>`; B.ctl.appendChild(sel); sel.querySelector('select').onchange = draw;
  const V = sliders(B.ctl, [['p', 'shade from a (fraction of range)', 0, 1, .05, .3], ['q', 'to b (fraction of range)', 0, 1, .05, .7]], draw);
  const integ = (f, a, b, n = 4000) => { let s = 0; const h = (b - a) / n; for (let i = 0; i < n; i++) s += f(a + (i + .5) * h) * h; return s };
  function draw() { const [f, lo, hi] = Object.values(fs)[+sel.querySelector('select').value]; const a = lo + (hi - lo) * Math.min(V.p, V.q), b = lo + (hi - lo) * Math.max(V.p, V.q); const top = Math.max(...[...Array(50)].map((_, i) => f(lo + (hi - lo) * i / 49)));
    const F = frame(lo - .2, hi + .2, 0, top * 1.2); let sh = `M${F.X(a)} ${F.Y(0)}`; for (let i = 0; i <= 80; i++) { const x = a + (b - a) * i / 80; sh += `L${F.X(x)} ${F.Y(f(x))}` } sh += `L${F.X(b)} ${F.Y(0)}Z`;
    const H = hi === 6 ? 400 : hi; const mean = integ(x => x * f(x), lo, H, 20000); let m = lo, acc = 0; const h = (H - lo) / 20000; while (acc < .5 && m < H) { acc += f(m + h / 2) * h; m += h }
    B.pic.innerHTML = F.svg(`<path d="${sh}" fill="#1d4ed8" fill-opacity=".3"/>` + F.curve(f, '#1d4ed8', 2.5, lo, hi) + `<line x1="${F.X(m)}" y1="${F.Y(0)}" x2="${F.X(m)}" y2="${F.Y(f(m))}" stroke="#c2410c" stroke-width="2" stroke-dasharray="5 4"/>`);
    B.out.innerHTML = `$P(${f2(a)}\\lt X\\lt ${f2(b)})$ = <b>${integ(f, a, b).toFixed(4)}</b> · mean $E(X)$ = <b>${f3(mean)}</b> · median (dashed) = <b>${f3(m)}</b>` } draw() };

/* 28. Central Limit Theorem */
SIMS.clt = el => { const B = box(el); const V = sliders(B.ctl, [['n', 'sample size n', 1, 50, 1, 2]], draw); const row = document.createElement('div'); row.className = 'row'; row.innerHTML = '<button class="btn sm" type="button">Draw 2000 new samples</button>'; B.ctl.appendChild(row); row.querySelector('button').onclick = draw;
  function draw() { const n = V.n, draw1 = () => -Math.log(1 - Math.random()) * 2; const means = [...Array(2000)].map(() => { let s = 0; for (let i = 0; i < n; i++) s += draw1(); return s / n });
    const bins = Array(30).fill(0), lo = 0, hi = 6; means.forEach(m => { const k = Math.floor((m - lo) / (hi - lo) * 30); if (k >= 0 && k < 30) bins[k]++ }); const F = frame(lo, hi, 0, Math.max(...bins) / 2000 / .2 * 1.15);
    const sd = 2 / Math.sqrt(n), nd = x => Math.exp(-((x - 2) ** 2) / (2 * sd * sd)) / (sd * Math.sqrt(2 * Math.PI));
    B.pic.innerHTML = F.svg(bins.map((c, i) => `<rect x="${F.X(lo + i * .2)}" y="${F.Y(c / 2000 / .2)}" width="${F.X(.2) - F.X(0)}" height="${F.Y(0) - F.Y(c / 2000 / .2)}" fill="#1d4ed8" fill-opacity=".35" stroke="#1d4ed8" stroke-width=".5"/>`).join('') + F.curve(nd, '#c2410c', 2.5));
    const mu = means.reduce((a, b) => a + b, 0) / 2000; B.out.innerHTML = `Population: skewed (exponential), mean 2, s.d. 2. Histogram: 2000 sample means with n = ${n}. Orange: $N\\!\\left(2,\\frac{4}{${n}}\\right)$.<br>Mean of the sample means <b>${f3(mu)}</b> · predicted s.d. $\\frac{\\sigma}{\\sqrt{n}}$ = <b>${f3(sd)}</b>` } draw() };

/* 29. Hypothesis test visualiser */
SIMS.htest = el => { const B = box(el); const V = sliders(B.ctl, [['mu', 'μ₀ (null mean)', 480, 520, 1, 500], ['s', 'σ', 1, 20, 1, 6], ['n', 'n', 4, 100, 1, 36], ['x', 'observed x̄', 480, 520, .1, 498.1], ['a', 'significance level %', 1, 10, 1, 5]], draw);
  const tail = document.createElement('div'); tail.className = 'row chips'; tail.innerHTML = '<button class="on" data-t="2">two-tailed</button><button data-t="l">H₁: μ < μ₀</button><button data-t="u">H₁: μ > μ₀</button>'; B.ctl.appendChild(tail); let T = '2';
  tail.querySelectorAll('button').forEach(b => b.onclick = () => { T = b.dataset.t; tail.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw() });
  const zinv = p => { let lo = -6, hi = 6; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; (Phi(m) < p ? lo = m : hi = m) } return (lo + hi) / 2 };
  function draw() { const { mu, s, n, x, a } = V, se = s / Math.sqrt(n), z = (x - mu) / se, al = a / 100; const zc = T === '2' ? zinv(1 - al / 2) : zinv(1 - al);
    const rej = T === '2' ? Math.abs(z) > zc : T === 'l' ? z < -zc : z > zc; const F = frame(-4, 4, 0, .45); const nd = t => Math.exp(-t * t / 2) / Math.sqrt(2 * Math.PI);
    const shade = (a0, b0) => { let d = `M${F.X(a0)} ${F.Y(0)}`; for (let i = 0; i <= 60; i++) { const t = a0 + (b0 - a0) * i / 60; d += `L${F.X(t)} ${F.Y(nd(t))}` } return `<path d="${d}L${F.X(b0)} ${F.Y(0)}Z" fill="#c2410c" fill-opacity=".4"/>` };
    const regs = (T !== 'u' ? shade(-4, T === '2' ? -zc : -zc) : '') + (T !== 'l' ? shade(zc, 4) : '');
    B.pic.innerHTML = F.svg(regs + F.curve(nd, '#1d4ed8') + `<line x1="${F.X(Math.max(-4, Math.min(4, z)))}" y1="${F.Y(0)}" x2="${F.X(Math.max(-4, Math.min(4, z)))}" y2="${F.Y(.42)}" stroke="#047857" stroke-width="3"/>`);
    B.out.innerHTML = `Test statistic $z=\\frac{\\bar x-\\mu_0}{\\sigma/\\sqrt{n}}$ = <b>${f3(z)}</b> (green) · critical value${T === '2' ? 's' : ''} <b>${T === '2' ? '±' : T === 'l' ? '−' : ''}${f3(zc)}</b> (orange region)<br>${rej ? '<b>Reject H₀</b>: there is sufficient evidence at the ' + a + '% level.' : '<b>Do not reject H₀</b>: there is insufficient evidence at the ' + a + '% level.'}` } draw() };
/* ===== IGCSE 0580 simulations ===== */
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const frac = (n, d) => { if (!d) return '—'; const g = gcd(n, d) || 1; return d / g === 1 ? `${n / g}` : `\\frac{${n / g}}{${d / g}}` };
const chips = (host, opts, on) => { const r = document.createElement('div'); r.className = 'row chips'; r.innerHTML = opts.map((o, i) => `<button type="button" class="${i ? '' : 'on'}" data-i="${i}">${o}</button>`).join(''); host.appendChild(r); let cur = 0;
  r.querySelectorAll('button').forEach(b => b.onclick = () => { cur = +b.dataset.i; r.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); on(cur) }); return () => cur };
const world = (ev, svg, x0, x1, y0, y1, W = 520, H = 340) => { const r = svg.getBoundingClientRect(); const px = (ev.clientX - r.left) / r.width * W, py = (ev.clientY - r.top) / r.height * H; return [x0 + (px - 40) / (W - 60) * (x1 - x0), y0 + (H - 30 - py) / (H - 50) * (y1 - y0)] };
const sgn = (v, first) => v < 0 ? `-${f3(-v)}` : (first ? f3(v) : `+${f3(v)}`);
const lin = (m, c) => `${m === 0 ? '' : m === 1 ? 'x' : m === -1 ? '-x' : f3(m) + 'x'}${m === 0 ? f3(c) : c ? sgn(c) : ''}`;
const T = (x, y, s, o = '') => `<text x="${x}" y="${y}" font-size="13" fill="currentColor" ${o}>${s}</text>`;
const Ln = (x1, y1, x2, y2, c = 'currentColor', w = 1.5, d = '') => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${c}" stroke-width="${w}" ${d ? `stroke-dasharray="${d}"` : ''}/>`;

/* Venn diagram */
SIMS.venn = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'A only', 0, 20, 1, 7], ['ab', 'A ∩ B', 0, 20, 1, 4], ['b', 'B only', 0, 20, 1, 6], ['n', 'neither', 0, 20, 1, 3]], draw);
  function draw() { const { a, ab, b, n } = V, U = a + ab + b + n;
    B.pic.innerHTML = `<svg viewBox="0 0 520 280"><rect x="10" y="10" width="500" height="260" rx="10" fill="none" stroke="currentColor"/>${T(22, 32, 'ℰ')}<circle cx="205" cy="140" r="100" fill="#1d4ed8" fill-opacity=".15" stroke="#1d4ed8" stroke-width="2"/><circle cx="315" cy="140" r="100" fill="#c2410c" fill-opacity=".15" stroke="#c2410c" stroke-width="2"/>${T(120, 52, 'A', 'font-weight="700"')}${T(392, 52, 'B', 'font-weight="700"')}${T(150, 146, a, 'font-size="20"')}${T(252, 146, ab, 'font-size="20"')}${T(352, 146, b, 'font-size="20"')}${T(470, 250, n, 'font-size="20"')}</svg>`;
    B.out.innerHTML = `$n(\\mathscr E)$ = <b>${U}</b> · $n(A)$ = <b>${a + ab}</b> · $n(B)$ = <b>${ab + b}</b> · $n(A\\cup B)$ = <b>${a + ab + b}</b> · $n(A\\cap B)$ = <b>${ab}</b> · $n(A')$ = <b>${b + n}</b> · $n(A\\cap B')$ = <b>${a}</b><br>$P(A)=${frac(a + ab, U)}$ · $P(A\\cup B)=${frac(a + ab + b, U)}$ · $P(A\\mid B)=${frac(ab, ab + b)}$` } draw() };

/* Laws of indices */
SIMS.indices = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'base a', 2, 10, 1, 2], ['m', 'm', -4, 6, 1, 3], ['n', 'n', -4, 6, 1, 2]], draw);
  function draw() { const { a, m, n } = V, v = k => { const x = a ** k; return k < 0 ? `\\frac{1}{${a ** -k}}` : `${x}` };
    B.pic.innerHTML = '';
    B.out.innerHTML = `$${a}^{${m}}\\times${a}^{${n}}=${a}^{${m}+${n < 0 ? `(${n})` : n}}=${a}^{${m + n}}=${v(m + n)}$<br>$${a}^{${m}}\\div${a}^{${n}}=${a}^{${m}-${n < 0 ? `(${n})` : n}}=${a}^{${m - n}}=${v(m - n)}$<br>$(${a}^{${m}})^{${n}}=${a}^{${m * n}}${Math.abs(m * n) <= 12 ? '=' + v(m * n) : ''}$<br>$${a}^{0}=1$<br>$${a}^{-${Math.abs(n) || 1}}=\\frac{1}{${a}^{${Math.abs(n) || 1}}}$<br>$${a ** 2}^{\\frac12}=\\sqrt{${a ** 2}}=${a}$` } draw() };

/* Upper and lower bounds */
SIMS.bounds = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'a (measured)', 2, 60, 1, 12], ['b', 'b (measured)', 1, 30, 1, 5]], draw); const acc = chips(B.ctl, ['to the nearest 1', 'to the nearest 10', 'to 1 decimal place'], draw);
  function draw() { const u = [1, 10, .1][acc()], h = u / 2, a = V.a * (acc() === 1 ? 10 : 1), b = V.b * (acc() === 1 ? 10 : 1), r = x => +x.toFixed(4);
    const [aL, aU, bL, bU] = [a - h, a + h, b - h, b + h];
    const F = frame(aL - u, aU + u, -1, 1, 520, 120); B.pic.innerHTML = `<svg viewBox="0 0 520 120">${Ln(F.X(aL - u), 60, F.X(aU + u), 60)}<rect x="${F.X(aL)}" y="50" width="${F.X(aU) - F.X(aL)}" height="20" fill="#1d4ed8" fill-opacity=".25"/>${T(F.X(aL) - 14, 92, r(aL))}${T(F.X(aU) - 14, 92, r(aU))}${T(F.X(a) - 6, 40, a, 'font-weight="700"')}<circle cx="${F.X(aL)}" cy="60" r="5" fill="#1d4ed8"/><circle cx="${F.X(aU)}" cy="60" r="5" fill="var(--card)" stroke="#1d4ed8" stroke-width="2"/></svg>`;
    B.out.innerHTML = `$${r(aL)}\\le a\\lt ${r(aU)}$ and $${r(bL)}\\le b\\lt ${r(bU)}$<br>$a+b$: LB <b>${r(aL + bL)}</b>, UB <b>${r(aU + bU)}</b> · $a-b$: LB = $a_L-b_U$ = <b>${r(aL - bU)}</b>, UB = $a_U-b_L$ = <b>${r(aU - bL)}</b><br>$a\\times b$: LB <b>${r(aL * bL)}</b>, UB <b>${r(aU * bU)}</b> · $a\\div b$: LB = $\\frac{a_L}{b_U}$ = <b>${f3(aL / bU)}</b>, UB = $\\frac{a_U}{b_L}$ = <b>${f3(aU / bL)}</b>` } draw() };

/* Compound interest and growth/decay */
SIMS.compound = el => { const B = box(el); const V = sliders(B.ctl, [['p', 'start value', 100, 5000, 100, 1000], ['r', 'rate % per year', -30, 30, .5, 5], ['n', 'years n', 1, 25, 1, 10]], draw); const kind = chips(B.ctl, ['compound', 'simple'], draw);
  function draw() { const { p, r, n } = V, c = kind() === 0, val = k => c ? p * (1 + r / 100) ** k : p * (1 + r * k / 100); const vs = [...Array(n + 1)].map((_, k) => val(k)), top = Math.max(...vs, p) * 1.15;
    const F = frame(0, n, 0, top); B.pic.innerHTML = F.svg(vs.map((v, k) => `<rect x="${F.X(k) - 6}" y="${F.Y(Math.max(0, v))}" width="12" height="${F.Y(0) - F.Y(Math.max(0, v))}" fill="${c ? '#1d4ed8' : '#047857'}" fill-opacity=".6"/>`).join(''));
    B.out.innerHTML = (c ? `$V=${p}\\times\\left(1${r < 0 ? '-' : '+'}\\frac{${Math.abs(r)}}{100}\\right)^{${n}}$ — multiplier <b>${f3(1 + r / 100)}</b>` : `Simple interest: $I=\\frac{PRT}{100}=\\frac{${p}\\times${r}\\times${n}}{100}$ = <b>${f2(p * r * n / 100)}</b>`) + `<br>Value after ${n} years = <b>${f2(val(n))}</b> · change = <b>${f2(val(n) - p)}</b> (${f2((val(n) / p - 1) * 100)}%)` } draw() };

/* Constructions */
SIMS.construct = el => { const B = box(el); let step = 0; const kind = chips(B.ctl, ['Perpendicular bisector', 'Angle bisector'], () => { step = 0; draw() });
  const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<button class="btn sm" type="button">Next step</button><button class="btn sm" type="button">Start again</button>'; B.ctl.appendChild(r); const [nx, rs] = r.querySelectorAll('button'); nx.onclick = () => { step = Math.min(step + 1, 3); draw() }; rs.onclick = () => { step = 0; draw() };
  const arc = (cx, cy, R, a0, a1, c = '#c2410c') => { const p = t => [cx + R * Math.cos(t * Math.PI / 180), cy - R * Math.sin(t * Math.PI / 180)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `<path d="M${x0} ${y0} A${R} ${R} 0 0 0 ${x1} ${y1}" fill="none" stroke="${c}" stroke-width="1.8"/>` };
  function draw() { let s = ''; const txt = [];
    if (kind() === 0) { const A = [160, 200], Bp = [360, 200], R = 130; s += Ln(...A, ...Bp, 'currentColor', 2.5) + T(A[0] - 18, A[1] + 5, 'A') + T(Bp[0] + 8, Bp[1] + 5, 'B');
      txt.push('Draw AB. Open the compasses to more than half of AB.');
      if (step >= 1) { s += arc(...A, R, 30, 70) + arc(...A, R, -70, -30); txt.push('With centre A, draw arcs above and below AB.') }
      if (step >= 2) { s += arc(...Bp, R, 110, 150) + arc(...Bp, R, -150, -110); txt.push('With the same radius and centre B, draw arcs that cross the first ones.') }
      if (step >= 3) { const h = Math.sqrt(R * R - 100 * 100); s += Ln(260, 200 - h - 10, 260, 200 + h + 10, '#1d4ed8', 2.5); txt.push('Join the crossing points. Every point on this line is the same distance from A and B.') } }
    else { const O = [120, 250], a1 = 0, a2 = 50, L = 330, R = 120; const P = t => [O[0] + L * Math.cos(t * Math.PI / 180), O[1] - L * Math.sin(t * Math.PI / 180)];
      s += Ln(...O, ...P(a1), 'currentColor', 2.5) + Ln(...O, ...P(a2), 'currentColor', 2.5) + T(O[0] - 18, O[1] + 5, 'B') + T(P(a1)[0] - 10, P(a1)[1] + 20, 'C') + T(P(a2)[0], P(a2)[1] - 6, 'A'); txt.push('Angle ABC.');
      const X1 = [O[0] + R, O[1]], X2 = [O[0] + R * Math.cos(a2 * Math.PI / 180), O[1] - R * Math.sin(a2 * Math.PI / 180)];
      if (step >= 1) { s += arc(...O, R, -8, 58); txt.push('With centre B, draw an arc crossing both arms.') }
      if (step >= 2) { s += arc(...X1, 100, 40, 90) + arc(...X2, 100, -20, 30); txt.push('From each crossing point, draw arcs with the same radius so that they meet.') }
      if (step >= 3) { const m = P(a2 / 2); s += Ln(...O, m[0], m[1], '#1d4ed8', 2.5); txt.push('Join B to the meeting point: this line bisects the angle.') } }
    B.pic.innerHTML = `<svg viewBox="0 0 520 400">${s}</svg>`; B.out.innerHTML = txt.map((t, i) => `${i}. ${t}`).join('<br>').replace(/^0\. /, '') } draw() };

/* Factorising practice */
SIMS.factorise = el => { const B = box(el); let q; const r = document.createElement('div'); r.className = 'row';
  r.innerHTML = `<label>( <input type="number" data-i="0" style="width:60px" value="1">x + <input type="number" data-i="1" style="width:60px">)( <input type="number" data-i="2" style="width:60px" value="1">x + <input type="number" data-i="3" style="width:60px">)</label><button class="btn sm" type="button">Check</button><button class="btn sm" type="button">New quadratic</button>`;
  B.ctl.appendChild(r); const I = r.querySelectorAll('input'), [ck, nw] = r.querySelectorAll('button'); const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const show = (a, b, c) => `${a === 1 ? '' : a}x^2${b ? sgn(b).replace(/^([+-])1$/, '$1') + 'x' : ''}${c ? sgn(c) : ''}`;
  function gen() { let p, s; const a1 = rnd(1, 3), a2 = Math.random() < .6 ? 1 : rnd(1, 2); do { p = rnd(-7, 7); s = rnd(-7, 7) } while (!p || !s); q = [a1 * a2, a1 * s + a2 * p, p * s]; I[0].value = 1; I[2].value = 1; I[1].value = I[3].value = ''; B.pic.innerHTML = `<div style="font-size:20px;padding:8px">Factorise $${show(...q)}$</div>`; B.out.innerHTML = 'Fill in the brackets and press Check.' }
  ck.onclick = () => { const [a, b, c, d] = [...I].map(i => +i.value || 0), e = [a * c, a * d + b * c, b * d]; const ok = e.every((v, i) => v === q[i]);
    B.out.innerHTML = `Your brackets expand to $${show(...e)}$. ${ok ? '<b>Correct.</b>' : '<b>Not yet.</b> Compare each term with the target: the $x^2$ term, the constant, then the middle term.'}` };
  nw.onclick = gen; gen() };

/* Families of graphs */
SIMS.graphshape = el => { const B = box(el); const fam = chips(B.ctl, ['linear', 'quadratic', 'cubic', 'reciprocal', 'exponential'], draw); const V = sliders(B.ctl, [['a', 'a', -3, 3, .5, 1], ['b', 'b', -4, 4, .5, 0], ['c', 'c', -4, 4, .5, 0]], draw);
  function draw() { const { a, b, c } = V, k = fam(); const fs = [x => a * x + b, x => a * x * x + b * x + c, x => a * x ** 3 + b * x + c, x => a / x + b, x => a * 2 ** x + b], lab = [`y=${lin(a, b)}`, `y=${f3(a)}x^2${b ? sgn(b) + 'x' : ''}${c ? sgn(c) : ''}`, `y=${f3(a)}x^3${b ? sgn(b) + 'x' : ''}${c ? sgn(c) : ''}`, `y=\\frac{${f3(a)}}{x}${b ? sgn(b) : ''}`, `y=${f3(a)}\\times2^x${b ? sgn(b) : ''}`];
    const F = frame(-6, 6, -8, 8); let extra = ''; if (k === 3) extra = F.curve(() => b, '#94a3b8', 1.5, -6, 6, '6 4') + Ln(F.X(0), F.Y(-8), F.X(0), F.Y(8), '#94a3b8', 1.5, '6 4'); if (k === 4) extra = F.curve(() => b, '#94a3b8', 1.5, -6, 6, '6 4');
    const f = fs[k]; B.pic.innerHTML = F.svg(extra + (k === 3 ? F.curve(f, '#1d4ed8', 2.5, -6, -.01) + F.curve(f, '#1d4ed8', 2.5, .01, 6) : F.curve(f)));
    let info = ''; if (k === 1 && a) { const xv = -b / (2 * a); info = `Turning point (${f3(xv)}, ${f3(f(xv))}), a ${a > 0 ? 'minimum (∪ shape)' : 'maximum (∩ shape)'}.` } else if (k === 3) info = `Asymptotes $x=0$ and $y=${f3(b)}$.`; else if (k === 4) info = `Asymptote $y=${f3(b)}$; $y$-intercept ${f3(a + b)}.`; else if (k === 0) info = `Gradient ${f3(a)}.`; else if (k === 2) info = 'A cubic has up to two turning points.';
    B.out.innerHTML = `$${lab[k]}$<br>${info} $y$-intercept: ${k === 3 ? 'none' : f3(f(0))}.` } draw() };

/* Histogram with unequal widths */
SIMS.histogram = el => { const B = box(el); const r = document.createElement('div'); r.className = 'row'; r.innerHTML = `<label>Classes <input type="text" size="44" value="0-10:8, 10-15:12, 15-20:15, 20-30:10, 30-50:6"></label>`; B.ctl.appendChild(r); const inp = r.querySelector('input'); inp.oninput = draw;
  function draw() { const cl = inp.value.split(',').map(s => s.trim().match(/^(-?[\d.]+)\s*-\s*(-?[\d.]+)\s*:\s*([\d.]+)$/)).filter(Boolean).map(m => [+m[1], +m[2], +m[3]]).filter(c => c[1] > c[0]);
    if (!cl.length) { B.out.textContent = 'Type classes like 0-10:8, 10-15:12'; return } const fd = cl.map(c => c[2] / (c[1] - c[0])); const F = frame(cl[0][0], cl[cl.length - 1][1], 0, Math.max(...fd) * 1.2);
    B.pic.innerHTML = F.svg(cl.map((c, i) => `<rect x="${F.X(c[0])}" y="${F.Y(fd[i])}" width="${F.X(c[1]) - F.X(c[0])}" height="${F.Y(0) - F.Y(fd[i])}" fill="#1d4ed8" fill-opacity=".35" stroke="#1d4ed8"/>`).join(''));
    let cum = 0; B.out.innerHTML = `<table><tr><th>Class</th><th>Frequency</th><th>Width</th><th>Freq. density</th><th>Cum. freq.</th></tr>${cl.map((c, i) => `<tr><td>${c[0]}–${c[1]}</td><td>${c[2]}</td><td>${f3(c[1] - c[0])}</td><td>${f3(fd[i])}</td><td>${cum += c[2]}</td></tr>`).join('')}</table>The vertical axis is frequency density, so each bar’s <b>area</b> equals its frequency.` } draw() };

/* Straight-line explorer */
SIMS.linegraph = el => { const B = box(el); const V = sliders(B.ctl, [['m', 'gradient m', -4, 4, .25, 2], ['c', 'intercept c', -6, 6, .5, -1]], draw);
  function draw() { const { m, c } = V, F = frame(-8, 8, -8, 8); const pm = m ? -1 / m : null;
    B.pic.innerHTML = F.svg(F.curve(x => m * x + c) + (pm !== null ? F.curve(x => pm * x + c, '#c2410c', 2, -8, 8, '6 4') : '') + F.dot(0, c) + (m ? F.dot(-c / m, 0, '#047857') : '') + F.dot(1, m + c, '#1d4ed8', 4) + `<path d="M${F.X(0)} ${F.Y(c)} H${F.X(1)} V${F.Y(m + c)}" fill="none" stroke="#047857" stroke-dasharray="3 3"/>`);
    B.out.innerHTML = `Blue: $y=${lin(m, c)}$ — gradient <b>${f3(m)}</b> (up ${f3(m)} for every 1 across), $y$-intercept <b>${f3(c)}</b>${m ? `, $x$-intercept <b>${f3(-c / m)}</b>` : ''}<br>${pm !== null ? `Orange (dashed) is perpendicular: gradient $-\\frac{1}{m}$ = <b>${f3(pm)}</b>; product of gradients = −1.` : 'A horizontal line: any perpendicular line is vertical.'}` } draw() };

/* Function machine */
SIMS.machine = el => { const B = box(el); const ops = ['×', '+', '−', '÷', 'square']; const r = document.createElement('div'); r.className = 'row';
  r.innerHTML = [1, 2].map(k => `<label>Step ${k} <select data-k="${k}">${ops.map((o, i) => `<option value="${i}" ${i === (k === 1 ? 0 : 1) ? 'selected' : ''}>${o}</option>`).join('')}</select></label>`).join(''); B.ctl.appendChild(r); r.querySelectorAll('select').forEach(s => s.onchange = draw);
  const V = sliders(B.ctl, [['p', 'step 1 number', 1, 9, 1, 3], ['q', 'step 2 number', 1, 9, 1, 5], ['x', 'input x', -5, 10, 1, 4]], draw);
  const ap = (o, v, e) => [`${v}${e}`, `${e}+${v}`, `${e}-${v}`, `\\frac{${e}}{${v}}`, `(${e})^2`][o].replace(/^1x/, 'x');
  const wrap = (o, e) => (o === 0 || o === 4) && /[+-]/.test(e) ? `(${e})` : e;
  const num = (o, v, x) => [v * x, x + v, x - v, x / v, x * x][o]; const inv = [3, 2, 1, 0, -1];
  function draw() { const [o1, o2] = [...r.querySelectorAll('select')].map(s => +s.value), { p, q, x } = V;
    let e = ap(o1, p, 'x'); e = ap(o2, q, wrap(o2, e)); let ie = 'x'; let ok = o1 !== 4 && o2 !== 4; if (ok) { ie = ap(inv[o2], q, 'x'); ie = ap(inv[o1], p, wrap(inv[o1], ie)) }
    const y = num(o2, q, num(o1, p, x));
    B.pic.innerHTML = `<svg viewBox="0 0 520 90">${[['x = ' + x, 10], [ops[o1] + ' ' + (o1 === 4 ? '' : p), 150], [ops[o2] + ' ' + (o2 === 4 ? '' : q), 290], ['= ' + f3(y), 430]].map(([s, x0], i) => `<rect x="${x0}" y="20" width="${i % 3 ? 110 : 80}" height="46" rx="10" fill="${i % 3 ? '#1d4ed8' : 'none'}" fill-opacity=".15" stroke="currentColor"/>${T(x0 + 14, 49, s, 'font-size="16"')}`).join('')}${Ln(92, 43, 148, 43)}${Ln(262, 43, 288, 43)}${Ln(402, 43, 428, 43)}</svg>`;
    B.out.innerHTML = `$f(x)=${e}$, so $f(${x})$ = <b>${f3(y)}</b><br>${ok ? `Inverse: reverse the steps and undo each one: $f^{-1}(x)=${ie}$` : 'Squaring cannot be undone uniquely (both ±), so this machine has no inverse over all numbers.'}` } draw() };

/* Inequality regions */
SIMS.regions = el => { const B = box(el); const V = sliders(B.ctl, [['k', 'y ≥ k', -4, 4, .5, 0], ['h', 'x ≤ h', -2, 7, .5, 4], ['m', 'y ≤ mx + c: m', -3, 3, .25, 1], ['c', 'c', -4, 6, .5, 2]], draw); let pt = null;
  function draw() { const { k, h, m, c } = V, F = frame(-6, 8, -6, 8), ok = (x, y) => y >= k && x <= h && y <= m * x + c; let s = '';
    for (let x = -6; x < 8; x += .25) for (let y = -6; y < 8; y += .25) if (!ok(x + .125, y + .125)) s += `<rect x="${F.X(x)}" y="${F.Y(y + .25)}" width="${F.X(.25) - F.X(0) + .5}" height="${F.Y(0) - F.Y(.25) + .5}" fill="#94a3b8" fill-opacity=".35"/>`;
    s += F.curve(() => k, '#1d4ed8') + Ln(F.X(h), F.Y(-6), F.X(h), F.Y(8), '#c2410c', 2.5) + F.curve(x => m * x + c, '#047857'); if (pt) s += F.dot(pt[0], pt[1], ok(...pt) ? '#047857' : '#b91c1c', 6);
    B.pic.innerHTML = F.svg(s); B.pic.querySelector('svg').onclick = ev => { pt = world(ev, ev.currentTarget, -6, 8, -6, 8).map(v => Math.round(v * 2) / 2); draw() };
    B.out.innerHTML = `Unwanted region shaded. Region R: $y\\ge${f3(k)}$, $x\\le${f3(h)}$, $y\\le ${lin(m, c)}$ (solid lines: boundaries included).<br>${pt ? `Point (${pt[0]}, ${pt[1]}) is <b>${ok(...pt) ? 'inside' : 'outside'}</b> R.` : 'Click the graph to test a point.'}` } draw() };

/* Scatter diagram */
SIMS.scatter = el => { const B = box(el); let P = []; const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<button class="btn sm" type="button">Positive</button><button class="btn sm" type="button">Negative</button><button class="btn sm" type="button">None</button><button class="btn sm" type="button">Clear</button>'; B.ctl.appendChild(r);
  const gen = s => { P = [...Array(14)].map(() => { const x = 1 + Math.random() * 8; return [x, Math.max(.3, Math.min(9.7, 5 + s * (x - 5) * .8 + (Math.random() - .5) * (s ? 3 : 9)))] }); draw() };
  const [bp, bn, b0, bc] = r.querySelectorAll('button'); bp.onclick = () => gen(1); bn.onclick = () => gen(-1); b0.onclick = () => gen(0); bc.onclick = () => { P = []; draw() };
  function draw() { const F = frame(0, 10, 0, 10); const n = P.length; let s = P.map(p => F.dot(p[0], p[1], '#1d4ed8', 5)).join(''), txt = 'Click to add points.';
    if (n >= 3) { const mx = P.reduce((a, p) => a + p[0], 0) / n, my = P.reduce((a, p) => a + p[1], 0) / n; let sxy = 0, sxx = 0, syy = 0; P.forEach(([x, y]) => { sxy += (x - mx) * (y - my); sxx += (x - mx) ** 2; syy += (y - my) ** 2 });
      const b = sxx ? sxy / sxx : 0, rr = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0; s += F.curve(x => my + b * (x - mx), '#c2410c') + `<circle cx="${F.X(mx)}" cy="${F.Y(my)}" r="7" fill="none" stroke="#c2410c" stroke-width="2"/>`;
      const word = Math.abs(rr) < .3 ? 'no' : (Math.abs(rr) > .7 ? 'strong ' : 'weak ') + (rr > 0 ? 'positive' : 'negative'); txt = `${n} points · mean point (${f2(mx)}, ${f2(my)}) circled · <b>${word} correlation</b><br>Line of best fit passes through the mean point. Use it only within the range of the data.` }
    B.pic.innerHTML = F.svg(s); B.pic.querySelector('svg').onclick = ev => { const w = world(ev, ev.currentTarget, 0, 10, 0, 10); if (w[0] > 0 && w[0] < 10 && w[1] > 0 && w[1] < 10) { P.push(w); draw() } }; B.out.innerHTML = txt } gen(1) };

/* Arc and sector (degrees) */
SIMS.igsector = el => { const B = box(el); const V = sliders(B.ctl, [['r', 'radius r', 1, 10, .5, 6], ['t', 'angle θ°', 5, 355, 5, 120]], draw);
  function draw() { const { r, t } = V, F = frame(-11, 11, -11, 11, 340, 340), a = t * Math.PI / 180; const big = t > 180 ? 1 : 0, R = F.X(r) - F.X(0);
    B.pic.innerHTML = `<svg viewBox="0 0 340 340"><circle cx="${F.X(0)}" cy="${F.Y(0)}" r="${R}" fill="none" stroke="#94a3b8"/><path d="M${F.X(0)} ${F.Y(0)} L${F.X(r)} ${F.Y(0)} A${R} ${R} 0 ${big} 0 ${F.X(r * Math.cos(a))} ${F.Y(r * Math.sin(a))} Z" fill="#1d4ed8" fill-opacity=".25" stroke="#1d4ed8" stroke-width="2"/></svg>`;
    B.out.innerHTML = `Fraction of the circle $\\frac{${t}}{360}$ = <b>${f3(t / 360)}</b><br>Arc length $=\\frac{${t}}{360}\\times2\\pi\\times${r}$ = <b>${f3(t / 360 * 2 * Math.PI * r)}</b> · Sector area $=\\frac{${t}}{360}\\times\\pi\\times${r}^2$ = <b>${f3(t / 360 * Math.PI * r * r)}</b><br>Perimeter of sector = arc + 2r = <b>${f3(t / 360 * 2 * Math.PI * r + 2 * r)}</b>` } draw() };

/* Sequence explorer */
SIMS.sequence = el => { const B = box(el); const r = document.createElement('div'); r.className = 'row'; r.innerHTML = '<label>nth term <input type="text" size="20" value="n^2+2n"></label>'; B.ctl.appendChild(r); const inp = r.querySelector('input'); inp.oninput = draw;
  function draw() { const s = inp.value.replace(/\s/g, ''); if (!/^[\dn+\-*/^().]+$/.test(s)) { B.out.textContent = 'Use n, numbers, + − * / ^ and brackets.'; B.pic.innerHTML = ''; return }
    let f; try { f = new Function('n', 'return ' + s.replace(/(\d)(n|\()/g, '$1*$2').replace(/\)(n|\d|\()/g, ')*$1').replace(/n\(/g, 'n*(').replace(/\^/g, '**')); f(1) } catch (e) { B.out.textContent = 'Check the expression.'; return }
    const t = [1, 2, 3, 4, 5, 6].map(f); if (t.some(v => !isFinite(v))) { B.out.textContent = 'Check the expression.'; return } const d1 = t.slice(1).map((v, i) => v - t[i]), d2 = d1.slice(1).map((v, i) => v - d1[i]);
    const lo = Math.min(0, ...t), hi = Math.max(1, ...t), F = frame(0, 7, lo - (hi - lo) * .1, hi + (hi - lo) * .1); B.pic.innerHTML = F.svg(t.map((v, i) => F.dot(i + 1, v, '#1d4ed8')).join(''));
    const kind = d1.every(v => Math.abs(v - d1[0]) < 1e-9) ? 'linear (constant first difference)' : d2.every(v => Math.abs(v - d2[0]) < 1e-9) ? 'quadratic (constant second difference)' : t[0] && t.slice(1).every((v, i) => Math.abs(v / t[i] - t[1] / t[0]) < 1e-9) ? 'exponential (constant ratio)' : 'another type';
    B.out.innerHTML = `Terms: <b>${t.map(f3).join(', ')}</b>, …<br>First differences: ${d1.map(f3).join(', ')} · Second differences: ${d2.map(f3).join(', ')}<br>This sequence is <b>${kind}</b>.` } draw() };

/* Simultaneous equations as graphs */
SIMS.simeq = el => { const B = box(el); const mode = chips(B.ctl, ['two lines', 'line and curve y = x² + k'], draw); const V = sliders(B.ctl, [['m1', 'line 1: m', -3, 3, .5, 1], ['c1', 'line 1: c', -5, 5, .5, 1], ['m2', 'line 2: m', -3, 3, .5, -1], ['c2', 'line 2: c  /  curve: k', -5, 5, .5, 3]], draw);
  function draw() { const { m1, c1, m2, c2 } = V, F = frame(-6, 6, -6, 8); let sol = [], g2;
    if (mode() === 0) { g2 = x => m2 * x + c2; if (m1 !== m2) { const x = (c2 - c1) / (m1 - m2); sol = [[x, m1 * x + c1]] } }
    else { g2 = x => x * x + c2; const D = m1 * m1 - 4 * (c2 - c1); if (D >= 0) sol = [...new Set([(m1 - Math.sqrt(D)) / 2, (m1 + Math.sqrt(D)) / 2])].map(x => [x, m1 * x + c1]) }
    B.pic.innerHTML = F.svg(F.curve(x => m1 * x + c1) + F.curve(g2, '#c2410c') + sol.map(p => F.dot(...p, '#047857', 6)).join(''));
    B.out.innerHTML = `$y=${lin(m1, c1)}$ and $y=${mode() ? 'x^2' + (c2 ? sgn(c2) : '') : lin(m2, c2)}$<br>${sol.length ? 'Solution' + (sol.length > 1 ? 's' : '') + ': ' + sol.map(p => `<b>(${f3(p[0])}, ${f3(p[1])})</b>`).join(' and ') : mode() ? '<b>No intersection</b>: the equation has no real solutions.' : (c1 === c2 ? '<b>Same line</b>: infinitely many solutions.' : '<b>Parallel lines</b>: no solution.')}` } draw() };

/* Similar shapes: length, area and volume factors */
SIMS.similar = el => { const B = box(el); const V = sliders(B.ctl, [['k', 'length scale factor k', .5, 4, .25, 2]], draw);
  function draw() { const { k } = V, s = 30; const cub = (x, y, a) => { const w = 2 * a * s, h = 1.5 * a * s, d = .8 * a * s, P = (pts, o) => `<polygon points="${pts.map(p => p.join(',')).join(' ')}" fill="#1d4ed8" fill-opacity="${o}" stroke="currentColor" stroke-linejoin="round"/>`;
      return P([[x, y], [x + w, y], [x + w, y - h], [x, y - h]], .12) + P([[x, y - h], [x + d, y - h - d], [x + w + d, y - h - d], [x + w, y - h]], .25) + P([[x + w, y], [x + w + d, y - d], [x + w + d, y - h - d], [x + w, y - h]], .35) };
    B.pic.innerHTML = `<svg viewBox="0 0 520 300">${cub(20, 280, 1)}${cub(160, 280, k)}${T(20, 296, 'k = 1')}${T(160, 296, 'k = ' + k)}</svg>`;
    B.out.innerHTML = `Lengths × <b>${f3(k)}</b> · Areas × $k^2$ = <b>${f3(k * k)}</b> · Volumes × $k^3$ = <b>${f3(k ** 3)}</b><br>Example: a solid with surface area 50 cm² and volume 30 cm³ becomes <b>${f3(50 * k * k)}</b> cm² and <b>${f3(30 * k ** 3)}</b> cm³.` } draw() };

/* Geometric transformations */
SIMS.igtransform = el => { const B = box(el); const kind = chips(B.ctl, ['reflect in x = p', 'reflect in y = x', 'rotate 90° acw about (p, q)', 'rotate 180° about (p, q)', 'translate (p, q)', 'enlarge k, centre (p, q)'], draw);
  const V = sliders(B.ctl, [['p', 'p', -4, 4, .5, 0], ['q', 'q', -4, 4, .5, 0], ['k', 'k', -2, 3, .5, 2]], draw); const S = [[1, 1], [3, 1], [1, 2]];
  function draw() { const { p, q, k } = V, j = kind(); const M = [([x, y]) => [2 * p - x, y], ([x, y]) => [y, x], ([x, y]) => [p - (y - q), q + (x - p)], ([x, y]) => [2 * p - x, 2 * q - y], ([x, y]) => [x + p, y + q], ([x, y]) => [p + k * (x - p), q + k * (y - q)]][j];
    const I = S.map(M), F = frame(-8, 8, -8, 8), poly = (P, c) => `<polygon points="${P.map(([x, y]) => F.X(x) + ',' + F.Y(y)).join(' ')}" fill="${c}" fill-opacity=".3" stroke="${c}" stroke-width="2"/>`;
    let g = ''; if (j === 0) g = Ln(F.X(p), F.Y(-8), F.X(p), F.Y(8), '#047857', 2, '6 4'); if (j === 1) g = F.curve(x => x, '#047857', 2, -8, 8, '6 4'); if (j >= 2 && j !== 4) g = F.dot(p, q, '#047857', 5);
    const desc = [`Reflection in the line $x=${f3(p)}$`, 'Reflection in the line $y=x$', `Rotation, 90° anticlockwise, centre $(${f3(p)},${f3(q)})$`, `Rotation, 180°, centre $(${f3(p)},${f3(q)})$`, `Translation by vector $\\begin{pmatrix}${f3(p)}\\\\${f3(q)}\\end{pmatrix}$`, `Enlargement, scale factor ${f3(k)}, centre $(${f3(p)},${f3(q)})$`][j];
    B.pic.innerHTML = F.svg(g + poly(S, '#1d4ed8') + poly(I, '#c2410c'));
    B.out.innerHTML = `${desc}<br>Object (blue): ${S.map(a => `(${a})`).join(', ')} → image (orange): <b>${I.map(a => `(${a.map(f3)})`).join(', ')}</b>` } draw() };

/* Distance–time travel graph */
SIMS.travel = el => { const B = box(el); const V = sliders(B.ctl, [['s1', 'stage 1 speed (km/h)', 10, 100, 5, 60], ['t1', 'stage 1 time (h)', .5, 3, .5, 1.5], ['t2', 'rest (h)', 0, 2, .25, .5], ['s3', 'return speed (km/h)', 10, 100, 5, 45]], draw);
  function draw() { const { s1, t1, t2, s3 } = V, d = s1 * t1, t3 = d / s3, T3 = t1 + t2 + t3; const F = frame(0, Math.max(6, T3 + .5), 0, Math.max(100, d * 1.15));
    B.pic.innerHTML = F.svg(`<polyline points="${[[0, 0], [t1, d], [t1 + t2, d], [T3, 0]].map(([x, y]) => F.X(x) + ',' + F.Y(y)).join(' ')}" fill="none" stroke="#1d4ed8" stroke-width="3"/>`);
    B.out.innerHTML = `Out: ${d} km in ${t1} h (gradient = speed ${s1} km/h) · rest ${t2} h (horizontal) · back in <b>${f3(t3)} h</b> at ${s3} km/h<br>Total distance <b>${2 * d} km</b>, total time <b>${f3(T3)} h</b>, average speed $=\\frac{\\text{total distance}}{\\text{total time}}$ = <b>${f3(2 * d / T3)} km/h</b>` } draw() };

/* Tree diagram: counters in a bag */
SIMS.igtree = el => { const B = box(el); const V = sliders(B.ctl, [['r', 'red counters', 1, 10, 1, 5], ['b', 'blue counters', 1, 10, 1, 3]], draw); const rep = chips(B.ctl, ['without replacement', 'with replacement'], draw);
  function draw() { const { r, b } = V, n = r + b, w = rep() === 0, d2 = w ? n - 1 : n; const pr = [[r, n, w ? r - 1 : r, d2], [r, n, b, d2], [b, n, r, d2], [b, n, w ? b - 1 : b, d2]];
    const l = (x1, y1, x2, y2) => Ln(x1, y1, x2, y2); const L = (x, y, s) => T(x, y, s.replace(/\\frac\{(\d+)\}\{(\d+)\}/, '$1/$2'));
    B.pic.innerHTML = `<svg viewBox="0 0 520 260">${l(20, 130, 170, 65)}${l(20, 130, 170, 195)}${L(70, 82, frac(r, n))}${L(70, 190, frac(b, n))}${T(176, 70, 'R')}${T(176, 200, 'B')}${l(195, 65, 340, 30)}${l(195, 65, 340, 100)}${l(195, 195, 340, 160)}${l(195, 195, 340, 230)}${L(250, 38, frac(pr[0][2], d2))}${L(250, 108, frac(pr[1][2], d2))}${L(250, 168, frac(pr[2][2], d2))}${L(250, 240, frac(pr[3][2], d2))}${['RR', 'RB', 'BR', 'BB'].map((s, i) => T(348, [34, 104, 164, 234][i], s)).join('')}</svg>`;
    const p = pr.map(([a, c, e, f]) => [a * e, c * f]);
    B.out.innerHTML = `$P(RR)=${frac(...p[0])}$ · $P(BB)=${frac(...p[3])}$ · $P(\\text{different})=${frac(p[1][0] + p[2][0], n * d2)}$ · $P(\\text{at least one red})=${frac(n * d2 - p[3][0], n * d2)}$<br>Multiply along branches, add the outcomes you need. ${w ? 'Without replacement, the second-stage denominators drop by 1.' : ''}` } draw() };

/* Right-angled triangle trigonometry */
SIMS.trigratio = el => { const B = box(el); const V = sliders(B.ctl, [['t', 'angle θ°', 5, 85, 1, 35], ['h', 'hypotenuse', 2, 20, .5, 12]], draw);
  function draw() { const { t, h } = V, a = t * Math.PI / 180, o = h * Math.sin(a), j = h * Math.cos(a), sc = Math.min(400 / j, 270 / o) / .9, X0 = 60, Y0 = 300;
    B.pic.innerHTML = `<svg viewBox="0 0 520 330"><polygon points="${X0},${Y0} ${X0 + j * sc * .9},${Y0} ${X0 + j * sc * .9},${Y0 - o * sc * .9}" fill="#1d4ed8" fill-opacity=".12" stroke="currentColor" stroke-width="2"/><rect x="${X0 + j * sc * .9 - 14}" y="${Y0 - 14}" width="14" height="14" fill="none" stroke="currentColor"/>${T(X0 + 30, Y0 - 8, 'θ')}${T(X0 + j * sc * .45 - 30, Y0 + 20, 'adj ' + f3(j))}${T(X0 + j * sc * .9 + 6, Y0 - o * sc * .45, 'opp ' + f3(o))}${T(X0 + j * sc * .4, Y0 - o * sc * .5 - 10, 'hyp ' + h, 'fill="#c2410c" text-anchor="end"')}</svg>`;
    B.out.innerHTML = `$\\sin ${t}^\\circ=\\frac{\\text{opp}}{\\text{hyp}}$ = <b>${f3(Math.sin(a))}</b> · $\\cos ${t}^\\circ=\\frac{\\text{adj}}{\\text{hyp}}$ = <b>${f3(Math.cos(a))}</b> · $\\tan ${t}^\\circ=\\frac{\\text{opp}}{\\text{adj}}$ = <b>${f3(Math.tan(a))}</b><br>opp $=${h}\\sin${t}^\\circ$ = ${f3(o)} · adj $=${h}\\cos${t}^\\circ$ = ${f3(j)} · check: $${f3(o)}^2+${f3(j)}^2=${f3(o * o + j * j)}$ (= ${h}² by Pythagoras)` } draw() };

/* Bearings */
SIMS.bearing = el => { const B = box(el); const V = sliders(B.ctl, [['b', 'bearing°', 0, 359, 1, 70], ['d', 'distance (km)', 1, 10, .5, 8]], draw);
  function draw() { const { b, d } = V, a = b * Math.PI / 180, cx = 260, cy = 170, s = 14, x = cx + d * s * Math.sin(a), y = cy - d * s * Math.cos(a), back = (b + 180) % 360;
    const large = b > 180 ? 1 : 0, r = 40, ax = cx + r * Math.sin(a), ay = cy - r * Math.cos(a);
    B.pic.innerHTML = `<svg viewBox="0 0 520 340"><line x1="${cx}" y1="${cy}" x2="${cx}" y2="20" stroke="currentColor" stroke-width="2"/>${T(cx - 5, 15, 'N')}<path d="M${cx} ${cy - r} A${r} ${r} 0 ${large} 1 ${ax} ${ay}" fill="none" stroke="#c2410c" stroke-width="2"/><line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="#1d4ed8" stroke-width="3"/><circle cx="${cx}" cy="${cy}" r="5" fill="currentColor"/><circle cx="${x}" cy="${y}" r="5" fill="#1d4ed8"/>${T(cx - 22, cy + 18, 'A')}${T(x + 8, y - 6, 'B')}</svg>`;
    B.out.innerHTML = `Bearing of B from A: <b>${String(b).padStart(3, '0')}°</b> (clockwise from north) · Bearing of A from B: <b>${String(back).padStart(3, '0')}°</b> (± 180°)<br>B is <b>${f3(Math.abs(d * Math.sin(a)))} km ${Math.sin(a) >= 0 ? 'east' : 'west'}</b> and <b>${f3(Math.abs(d * Math.cos(a)))} km ${Math.cos(a) >= 0 ? 'north' : 'south'}</b> of A.` } draw() };

/* Circle theorems */
SIMS.circlethm = el => { const B = box(el); const V = sliders(B.ctl, [['a', 'A position°', 180, 260, 1, 210], ['b', 'B position°', 280, 360, 1, 330], ['p', 'P position°', 20, 160, 1, 70], ['q', 'Q position°', 20, 160, 1, 130]], draw);
  function draw() { const cx = 260, cy = 170, R = 140, pt = d => [cx + R * Math.cos(d * Math.PI / 180), cy - R * Math.sin(d * Math.PI / 180)]; const { a, b, p, q } = V, A = pt(a), Bp = pt(b), P = pt(p), Q = pt(q), Rr = pt((a + b) / 2);
    const ang = (X, Y, Z) => { const u = [X[0] - Y[0], X[1] - Y[1]], v = [Z[0] - Y[0], Z[1] - Y[1]]; return Math.acos((u[0] * v[0] + u[1] * v[1]) / Math.hypot(...u) / Math.hypot(...v)) * 180 / Math.PI };
    const c = (X, n, col = 'currentColor') => `<circle cx="${X[0]}" cy="${X[1]}" r="4" fill="${col}"/>` + T(X[0] + (X[0] > cx ? 8 : -18), X[1] + (X[1] > cy ? 16 : -6), n);
    B.pic.innerHTML = `<svg viewBox="0 0 520 340"><circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="currentColor" stroke-width="1.5"/>${Ln(...A, cx, cy, '#c2410c', 2)}${Ln(...Bp, cx, cy, '#c2410c', 2)}${Ln(...A, ...P, '#1d4ed8', 2)}${Ln(...Bp, ...P, '#1d4ed8', 2)}${Ln(...A, ...Q, '#047857', 2)}${Ln(...Bp, ...Q, '#047857', 2)}${Ln(...A, ...Rr, '#7c3aed', 1.5, '5 4')}${Ln(...Bp, ...Rr, '#7c3aed', 1.5, '5 4')}${c([cx, cy], 'O', '#c2410c')}${c(A, 'A')}${c(Bp, 'B')}${c(P, 'P')}${c(Q, 'Q')}${c(Rr, 'R')}</svg>`;
    const o = 360 - ang(A, [cx, cy], Bp) > 180 ? ang(A, [cx, cy], Bp) : 360 - ang(A, [cx, cy], Bp);
    B.out.innerHTML = `Angle at centre AOB (orange) = <b>${f2(o)}°</b> · angle APB (blue) = <b>${f2(ang(A, P, Bp))}°</b> · angle AQB (green) = <b>${f2(ang(A, Q, Bp))}°</b><br>Angle at the centre is twice the angle at the circumference; angles in the same segment are equal. APBR is cyclic: APB + ARB = ${f2(ang(A, P, Bp))}° + ${f2(ang(A, Rr, Bp))}° = <b>${f2(ang(A, P, Bp) + ang(A, Rr, Bp))}°</b>.` } draw() };

})();
