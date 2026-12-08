/* Learn with Yusuf – IGCSE (0266), AS and A Level (9990) Psychology: key studies page, course cards and research methods labs. */
(function () {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CFG = window.PSY_CFG || { level: 'as', key: 'cy9990' };
const A2 = CFG.level === 'a2', IG = CFG.level === 'ig';
const APPROACH = IG ? { mem: ['Memory and forgetting', '#7c5cc4'], sleep: ['Sleep and dreams', '#1d7fd1'], pro: ['Prosocial behaviour', '#1c9a6c'], vis: ['Visual perception', '#d9822b'], mot: ['Motivation and needs', '#be185d'], lang: ['Language development', '#0e7490'] } : A2 ? { clin: ['Clinical', '#be185d'], cons: ['Consumer', '#d9822b'], health: ['Health', '#1c9a6c'], org: ['Organisational', '#1d7fd1'] }
  : { bio: ['Biological', '#1c9a6c'], cog: ['Cognitive', '#1d7fd1'], learn: ['Learning', '#d9822b'], soc: ['Social', '#7c5cc4'] };

const css = `.ks-filter{display:flex;flex-wrap:wrap;gap:8px;margin:8px 0 18px}.ks-filter button{border:1.5px solid var(--line);background:var(--card);border-radius:999px;padding:7px 14px;font-weight:600;cursor:pointer;color:var(--ink)}
.ks-filter button[aria-pressed=true]{background:var(--ink);color:var(--card);border-color:var(--ink)}
.ks-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(330px,1fr));gap:18px}
.ks-card{background:var(--card);border:1px solid var(--line);border-top:6px solid var(--kc);border-radius:16px;padding:18px 20px;display:flex;flex-direction:column;gap:8px}
.ks-card h3{margin:0;font-size:1.15rem}.ks-card .ks-ap{font-size:13px;font-weight:700;color:var(--kc)}
.ks-card dl{margin:0;display:grid;grid-template-columns:auto 1fr;gap:6px 12px;font-size:15px}.ks-card dt{font-weight:700;color:var(--mute)}.ks-card dd{margin:0}
.ks-card details{border-top:1px solid var(--line);padding-top:8px}.ks-card summary{cursor:pointer;font-weight:600}
.ks-card ul{margin:6px 0 0;padding-left:20px}.ks-card a.ks-go{margin-top:auto;font-weight:600}
.ks-cmp{overflow-x:auto}.ks-cmp table{border-collapse:collapse;min-width:720px}.ks-cmp th,.ks-cmp td{border:1px solid var(--line);padding:8px 10px;text-align:left;vertical-align:top;font-size:14px}
.psy-cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px;margin-top:calc(-1*clamp(64px,8vw,84px));position:relative}
.psy-cards .course-card.off{opacity:.55;filter:grayscale(.6);pointer-events:none;box-shadow:none}
@media print{.ks-filter{display:none}}`;
const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

function cards() {
  const prog = k => { let P = {}; try { P = JSON.parse(localStorage.getItem(k) || '{}') } catch (e) { } return Object.values(P.done || {}).filter(Boolean).length };
  const here = IG ? 'ig' : A2 ? 'a2' : 'as';
  const C = [['as', '9990', 'AS Level Psychology', 'Papers 1 and 2', 'cy9990', 21, 'psych-as.html', '#0f766e', '9990'],
    ['a2', '9990a', 'A Level Psychology', 'Papers 3 and 4', 'cy9990a', 21, 'psych-a2.html', '#be185d', 'A2'],
    ['ig', '0266', 'IGCSE Psychology', 'Papers 1 and 2 (from 2027)', 'cy0266', 27, 'psych-igcse.html', '#7c5cc4', '0266']];
  C.sort((a, b) => (b[0] === here) - (a[0] === here));
  return `<section class="psy-cards">${C.map(([lv, id, name, pp, key, n, url, col, code]) => `<a class="course-card" data-course="${id}" href="${lv === here ? '#chapters' : url + '#home'}" style="border-top-color:${col}"><span class="code" style="color:${col}">${code}</span><span><b>${name}</b><br><span class="small muted">${pp} · ${prog(key)} of ${n} chapters completed</span></span></a>`).join('')}</section>`;
}

async function keystudies(ctx) {
  const { loadAll, app, CHAPTERS, D } = ctx; await loadAll();
  const studies = CHAPTERS.filter(c => APPROACH[c[3]]).map(c => ({ n: c[0], title: c[1], ap: c[3], ks: (D[c[0]] || {}).ks })).filter(s => s.ks);
  let filt = '';
  const draw = () => {
    const list = studies.filter(s => !filt || s.ap === filt);
    app.querySelector('#ks-grid').innerHTML = list.map(s => {
      const [an, col] = APPROACH[s.ap], k = s.ks;
      return `<article class="ks-card" style="--kc:${col}"><span class="ks-ap">${an}${IG ? '' : A2 ? ' psychology' : ' approach'}</span><h3>${esc((A2 || IG) && s.ks.name ? s.ks.name + (A2 ? ' – ' + s.title : '') : s.title)}</h3>
      <dl><dt>Aim</dt><dd>${k.aim}</dd><dt>Method</dt><dd>${k.method}</dd><dt>Sample</dt><dd>${k.sample}</dd><dt>Key result</dt><dd>${k.result}</dd><dt>Conclusion</dt><dd>${k.conclusion}</dd></dl>
      <details><summary>Procedure</summary><ul>${k.procedure.map(x => `<li>${x}</li>`).join('')}</ul></details>
      ${k.strengths && k.strengths.length ? `<details><summary>Strengths and weaknesses</summary><b>Strengths</b><ul>${k.strengths.map(x => `<li>${x}</li>`).join('')}</ul><b>Weaknesses</b><ul>${k.weaknesses.map(x => `<li>${x}</li>`).join('')}</ul></details>` : ''}
      <details><summary>${IG ? 'Theory it supports' : 'Issues and debates'}</summary><ul>${k.debates.map(x => `<li>${x}</li>`).join('')}</ul></details>
      <a class="ks-go" href="#ch${String(s.n).padStart(2, '0')}">Open the full chapter</a></article>`;
    }).join('') || '<p class="muted">The core study chapters are being added.</p>';
    app.querySelectorAll('.ks-filter button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.f === filt)));
  };
  app.innerHTML = `<h1>${IG ? 'Named studies' : 'Key studies'} at a glance</h1><p class="muted" style="max-width:66ch">${IG ? 'All 18 named studies on one page, grouped by topic. You need to know the results and conclusion of each study and which theory it supports.' : A2 ? 'All 20 key studies from the four specialist options on one page. Use it to revise the key studies for Paper 4 Section A and to find evidence for Paper 3 essays.' : 'All 12 AS core studies on one page. Use it to revise, or to find a similarity or difference between two studies for the Paper 1 essay questions.'}</p>
  <div class="ks-filter"><button data-f="">All</button>${Object.entries(APPROACH).map(([k, [n]]) => `<button data-f="${k}">${n}</button>`).join('')}</div>
  <div class="ks-grid" id="ks-grid"></div>
  <h2 style="margin-top:32px">Compare methods</h2><div class="ks-cmp"><table><thead><tr><th>Study</th><th>Approach</th><th>Research method</th><th>Sample</th><th>Data</th></tr></thead><tbody>
  ${studies.map(s => `<tr><td>${esc((A2 || IG) && s.ks.name ? s.ks.name + (A2 ? ' – ' + s.title : '') : s.title)}</td><td>${APPROACH[s.ap][0]}</td><td>${s.ks.method}</td><td>${s.ks.sample}</td><td>${s.ks.data || ''}</td></tr>`).join('')}</tbody></table></div>`;
  app.querySelectorAll('.ks-filter button').forEach(b => b.onclick = () => { filt = b.dataset.f; draw() });
  draw();
}

window.PSY = { cards, keystudies };
})();

/* ================= Research lab: interactive labs (window.SIMS) ================= */
window.SIMS = window.SIMS || {};
(function () {
'use strict';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const R = (a, b) => a + Math.random() * (b - a);
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) };
const mean = a => a.reduce((p, x) => p + x, 0) / (a.length || 1);
const sd = a => { const m = mean(a); return Math.sqrt(mean(a.map(x => (x - m) ** 2))) };
const r1 = x => (Math.round(x * 10) / 10).toString();
const st = document.createElement('style');
st.textContent = `.pl{display:grid;gap:12px}.pl .row{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.pl select,.pl input[type=number],.pl input[type=text],.pl textarea{padding:8px 10px;border:1.5px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink);font:inherit}
.pl .out{background:color-mix(in srgb,var(--cyan,#1d7fd1) 8%,transparent);border-radius:12px;padding:12px 14px}.pl .big{font:700 26px Lexend,system-ui,sans-serif}
.pl svg{max-width:100%;height:auto;background:var(--card);border:1px solid var(--line);border-radius:12px}.pl .chips button{border:1.5px solid var(--line);background:var(--card);border-radius:999px;padding:7px 12px;font-weight:600;cursor:pointer;color:var(--ink)}
.pl .chips button.on{background:var(--ink);color:var(--card)}.pl table{border-collapse:collapse}.pl td,.pl th{border:1px solid var(--line);padding:6px 10px;text-align:left}.pl .tag{display:inline-block;padding:2px 8px;border-radius:99px;background:var(--line);font-size:13px}`;
document.head.appendChild(st);
const bars = (labels, vals, max, cols) => { const W = 420, H = 190, bw = Math.min(70, 300 / labels.length); max = max || Math.max(1, ...vals);
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}"><line x1="40" y1="160" x2="${W - 10}" y2="160" stroke="currentColor" opacity=".5"/>${labels.map((l, i) => { const x = 60 + i * (bw + 30), h = vals[i] / max * 130; return `<rect x="${x}" y="${160 - h}" width="${bw}" height="${h}" rx="4" fill="${(cols || [])[i] || '#1d7fd1'}"/><text x="${x + bw / 2}" y="${154 - h}" text-anchor="middle" font-size="13" fill="currentColor">${r1(vals[i])}</text><text x="${x + bw / 2}" y="178" text-anchor="middle" font-size="12" fill="currentColor">${esc(l)}</text>` }).join('')}</svg>` };

/* 1. Experiment design lab */
SIMS.design = function (el) {
  const SC = [{ t: 'Does background music affect memory for word lists?', iv: ['music', 'silence'], dv: 'words recalled out of 20', eff: 2 },
    { t: 'Does caffeine speed up reaction time?', iv: ['coffee', 'water'], dv: 'reaction time (ms)', eff: -25, base: 320, spread: 40 },
    { t: 'Does a smiling face make people rate a stranger as friendlier?', iv: ['smiling photo', 'neutral photo'], dv: 'friendliness rating 1–10', eff: 1.5, base: 5, spread: 1.5 }];
  el.innerHTML = `<div class="pl"><div class="row"><label>Scenario <select id="d-s">${SC.map((s, i) => `<option value="${i}">${esc(s.t)}</option>`).join('')}</select></label></div>
  <div class="row chips" id="d-d"><button data-d="im" class="on">Independent measures</button><button data-d="rm">Repeated measures</button><button data-d="mp">Matched pairs</button></div>
  <div class="row"><label><input type="checkbox" id="d-c"> Counterbalance order (repeated measures)</label><label><input type="checkbox" id="d-r" checked> Random allocation (independent measures)</label><button class="btn sm" id="d-go">Run the study (20 participants)</button></div><div id="d-o" class="out">Choose a design and run the study.</div></div>`;
  let D = 'im'; el.querySelectorAll('#d-d button').forEach(b => b.onclick = () => { D = b.dataset.d; el.querySelectorAll('#d-d button').forEach(x => x.classList.toggle('on', x === b)) });
  el.querySelector('#d-go').onclick = () => {
    const s = SC[+el.querySelector('#d-s').value], base = s.base || 12, spread = s.spread || 3, cb = el.querySelector('#d-c').checked, ra = el.querySelector('#d-r').checked;
    const people = [...Array(20)].map((_, i) => ({ ability: gauss() * spread, keen: i < 10 ? spread * .6 : 0 }));
    let A = [], B = [], note = '';
    if (D === 'rm') { people.forEach((p, i) => { const first = cb && i % 2 ? 1 : 0; const prac = spread * .5; const a = base + s.eff + p.ability + gauss() * spread * .3 + (first === 1 ? prac * Math.sign(s.eff || 1) : 0); const b = base + p.ability + gauss() * spread * .3 + (first === 0 ? prac * Math.sign(s.eff || 1) : 0); A.push(a); B.push(b) });
      note = cb ? 'Counterbalancing spread practice effects evenly across both conditions, so they cancel out.' : 'Everyone did condition 1 first, so practice effects all landed in condition 2 and hid or distorted the real effect.' }
    else if (D === 'mp') { people.slice(0, 10).forEach(p => { A.push(base + s.eff + p.ability + gauss() * spread * .3); B.push(base + p.ability + gauss() * spread * .3 + gauss() * spread * .2) }); note = 'Matched pairs: each pair is similar, so participant variables are reduced, with no order effects – but you need time to match people.' }
    else { const sh = ra ? [...people].sort(() => Math.random() - .5) : people; sh.forEach((p, i) => (i < 10 ? A : B).push(base + (i < 10 ? s.eff : 0) + p.ability + (ra ? 0 : (i < 10 ? p.keen : 0)) + gauss() * spread * .3));
      note = ra ? 'Random allocation spread participant variables evenly between the groups.' : 'Without random allocation, the first ten volunteers (who happened to be the keenest) all went into condition 1 – a participant variable confounds the result.' }
    el.querySelector('#d-o').innerHTML = `${bars([s.iv[0], s.iv[1]], [mean(A), mean(B)], null, ['#1d7fd1', '#7c5cc4'])}<p>Mean ${esc(s.dv)}: <b>${r1(mean(A))}</b> (${esc(s.iv[0])}) vs <b>${r1(mean(B))}</b> (${esc(s.iv[1])}).</p><p>${note}</p>`;
  };
};

/* 2. Correlation explorer */
SIMS.correlation = function (el) {
  el.innerHTML = `<div class="pl"><div class="row"><label>Strength and direction <input type="range" id="c-r" min="-100" max="100" value="60" style="width:240px"></label><b id="c-v"></b><button class="btn sm alt" id="c-new">New sample</button></div><div id="c-g"></div><div class="out" id="c-t"></div>
  <details><summary><b>Third-variable challenge</b></summary><p>Ice-cream sales and the number of people swimming in the sea are strongly positively correlated. Does ice cream make people swim? <button class="btn sm" id="c-a">Show answer</button></p><p id="c-ans" hidden>No. A third variable – hot weather – increases both. Correlation does not show cause and effect.</p></details></div>`;
  let seed = Math.random();
  const draw = () => { const r = +el.querySelector('#c-r').value / 100; let rs = seed; const rnd = () => { rs = (rs * 9301 + 49297) % 233280; return rs / 233280 }; const g = () => { let u = rnd() || .01, v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) };
    const pts = [...Array(30)].map(() => { const x = g(), y = r * x + Math.sqrt(1 - r * r) * g(); return [x, y] });
    const sx = x => 50 + (x + 3) / 6 * 340, sy = y => 190 - (y + 3) / 6 * 170;
    el.querySelector('#c-g').innerHTML = `<svg viewBox="0 0 420 220" width="420"><line x1="50" y1="190" x2="400" y2="190" stroke="currentColor" opacity=".5"/><line x1="50" y1="20" x2="50" y2="190" stroke="currentColor" opacity=".5"/><text x="225" y="214" text-anchor="middle" font-size="12" fill="currentColor">co-variable 1</text><text x="16" y="110" font-size="12" fill="currentColor" transform="rotate(-90 16 110)" text-anchor="middle">co-variable 2</text>${pts.map(([x, y]) => `<circle cx="${sx(Math.max(-3, Math.min(3, x)))}" cy="${sy(Math.max(-3, Math.min(3, y)))}" r="5" fill="#1d7fd1" opacity=".8"/>`).join('')}</svg>`;
    const a = Math.abs(r), dir = r > 0.05 ? 'positive' : r < -0.05 ? 'negative' : 'no';
    el.querySelector('#c-v').textContent = 'r ≈ ' + r.toFixed(2);
    el.querySelector('#c-t').innerHTML = dir === 'no' ? '<b>No correlation</b>: the points show no pattern.' : `<b>${a > .7 ? 'Strong' : a > .3 ? 'Moderate' : 'Weak'} ${dir} correlation</b>: as co-variable 1 increases, co-variable 2 tends to ${r > 0 ? 'increase' : 'decrease'}. Remember: this shows a relationship, not a cause.`;
  };
  el.querySelector('#c-r').oninput = draw; el.querySelector('#c-new').onclick = () => { seed = Math.random(); draw() };
  el.querySelector('#c-a').onclick = () => { el.querySelector('#c-ans').hidden = false }; draw();
};

/* 3. Hypothesis builder */
SIMS.hypothesis = function (el) {
  const IV = [['students who sleep 8 hours', 'students who sleep 5 hours'], ['participants who listen to music', 'participants who work in silence'], ['children who watch a calm cartoon', 'children who watch an action cartoon']];
  const DV = [['score out of 20 on a memory test', true], ['how well they remember', false], ['number of correct answers in 10 minutes', true], ['how good their mood is', false], ['number of times they hit a toy in 5 minutes', true]];
  el.innerHTML = `<div class="pl"><div class="row"><label>IV levels <select id="h-i">${IV.map((x, i) => `<option value="${i}">${esc(x[0])} / ${esc(x[1])}</option>`).join('')}</select></label></div>
  <div class="row"><label>DV <select id="h-d">${DV.map((x, i) => `<option value="${i}">${esc(x[0])}</option>`).join('')}</select></label>
  <label>Type <select id="h-t"><option value="dir">Directional (one-tailed)</option><option value="non">Non-directional (two-tailed)</option><option value="null">Null</option></select></label></div><div class="out" id="h-o"></div></div>`;
  const draw = () => { const [a, b] = IV[+el.querySelector('#h-i').value], [dv, op] = DV[+el.querySelector('#h-d').value], t = el.querySelector('#h-t').value;
    const sent = t === 'dir' ? `${a[0].toUpperCase() + a.slice(1)} will have a higher ${dv} than ${b}.` : t === 'non' ? `There will be a difference in ${dv} between ${a} and ${b}.` : `There will be no difference in ${dv} between ${a} and ${b}; any difference will be due to chance.`;
    el.querySelector('#h-o').innerHTML = `<p class="big" style="font-size:19px">“${esc(sent)}”</p><p>${op ? '✅ The DV is operationalised: it says exactly how it will be measured.' : '⚠️ The DV is not operationalised. Choose a DV that states the measure (for example a score, a count or a time).'}</p><p>${t === 'dir' ? 'Directional: it predicts which group will do better. Use it when earlier research suggests the direction.' : t === 'non' ? 'Non-directional: it predicts a difference but not which way.' : 'Null: it predicts no difference.'}</p>` };
  el.querySelectorAll('select').forEach(s => s.onchange = draw); draw();
};

/* 4. Sampling simulator */
SIMS.sampling = function (el) {
  const POP = [...Array(120)].map((_, i) => ({ girl: Math.random() < .5, club: Math.random() < .3, keen: Math.random() })).map((p, i) => Object.assign(p, { x: i % 15, y: Math.floor(i / 15) }));
  POP.forEach(p => { if (p.y < 2 && Math.random() < .7) p.club = true });
  el.innerHTML = `<div class="pl"><p>A school of 120 students: 50% girls, about a third in a sports club. The sports hall is at the top of the grid.</p><div class="row chips" id="s-t"><button data-t="random" class="on">Random</button><button data-t="opp">Opportunity (students near the sports hall)</button><button data-t="vol">Volunteer (keenest reply)</button></div><button class="btn sm" id="s-go">Draw a sample of 20</button><div id="s-g"></div><div class="out" id="s-o"></div></div>`;
  let T = 'random'; el.querySelectorAll('#s-t button').forEach(b => b.onclick = () => { T = b.dataset.t; el.querySelectorAll('#s-t button').forEach(x => x.classList.toggle('on', x === b)) });
  const pct = (a, f) => Math.round(a.filter(f).length / a.length * 100);
  const draw = S => { el.querySelector('#s-g').innerHTML = `<svg viewBox="0 0 330 190" width="330">${POP.map(p => `<circle cx="${18 + p.x * 21}" cy="${18 + p.y * 21}" r="7" fill="${S && S.includes(p) ? '#ffb020' : p.club ? '#7c5cc4' : '#9fb3cc'}" ${p.girl ? '' : 'stroke="currentColor" stroke-width="1.5"'}/>`).join('')}</svg><p class="small">Purple = sports club · outlined = boy · orange = in the sample</p>` };
  el.querySelector('#s-go').onclick = () => { let S; if (T === 'random') S = [...POP].sort(() => Math.random() - .5).slice(0, 20); else if (T === 'opp') S = [...POP].sort((a, b) => a.y - b.y + (Math.random() - .5)).slice(0, 20); else S = [...POP].sort((a, b) => b.keen - a.keen).slice(0, 20);
    draw(S); el.querySelector('#s-o').innerHTML = `<table><tr><th></th><th>Population</th><th>Sample</th></tr><tr><td>Girls</td><td>${pct(POP, p => p.girl)}%</td><td>${pct(S, p => p.girl)}%</td></tr><tr><td>Sports club</td><td>${pct(POP, p => p.club)}%</td><td>${pct(S, p => p.club)}%</td></tr></table><p>${T === 'random' ? 'Random samples are usually close to the population, though not always exact.' : T === 'opp' ? 'The opportunity sample over-represents sports-club members, because they were nearest – a biased sample.' : 'Volunteers are the keenest students; keenness may relate to the behaviour you are studying, so the sample may be biased.'}</p>` };
  draw();
};

/* 5. Averages and spread */
SIMS.averages = function (el) {
  el.innerHTML = `<div class="pl"><label>Scores (separate with commas) <input type="text" id="a-v" value="12, 14, 14, 15, 15, 15, 16, 17, 18" style="width:100%"></label><div class="row"><button class="btn sm alt" id="a-x">Add an extreme score (95)</button><button class="btn sm alt" id="a-r">Reset</button></div><div id="a-g"></div><div class="out" id="a-o"></div></div>`;
  const inp = el.querySelector('#a-v');
  const draw = () => { const v = inp.value.split(/[,\s]+/).map(Number).filter(x => !isNaN(x) && x !== 0 || x === 0).filter(x => inp.value.trim()); const a = v.filter(x => Number.isFinite(x)); if (!a.length) return;
    const s = [...a].sort((p, q) => p - q), mid = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; const f = {}; a.forEach(x => f[x] = (f[x] || 0) + 1); const mx = Math.max(...Object.values(f)); const mode = mx > 1 ? Object.keys(f).filter(k => f[k] === mx).join(', ') : 'none (no repeated score)';
    const lo = Math.min(...a), hi = Math.max(...a), sx = x => 30 + (x - lo) / ((hi - lo) || 1) * 360, m = mean(a);
    const stack = {}; el.querySelector('#a-g').innerHTML = `<svg viewBox="0 0 420 120" width="420"><line x1="20" y1="90" x2="400" y2="90" stroke="currentColor" opacity=".5"/>${s.map(x => { stack[x] = (stack[x] || 0) + 1; return `<circle cx="${sx(x)}" cy="${90 - stack[x] * 12}" r="5" fill="#1d7fd1"/>` }).join('')}<line x1="${sx(m)}" y1="20" x2="${sx(m)}" y2="96" stroke="#e4304a" stroke-width="2"/><text x="${sx(m)}" y="16" text-anchor="middle" font-size="11" fill="#e4304a">mean</text><line x1="${sx(mid)}" y1="30" x2="${sx(mid)}" y2="96" stroke="#1c9a6c" stroke-width="2" stroke-dasharray="4 3"/><text x="${sx(mid)}" y="112" text-anchor="middle" font-size="11" fill="#1c9a6c">median</text></svg>`;
    el.querySelector('#a-o').innerHTML = `<table><tr><th>Mode</th><td>${mode}</td></tr><tr><th>Median</th><td>${r1(mid)}</td></tr><tr><th>Mean</th><td>${r1(m)}</td></tr><tr><th>Range</th><td>${r1(hi - lo)} (${lo} to ${hi})</td></tr><tr><th>Standard deviation</th><td>${r1(sd(a))}</td></tr></table><p class="small">Add the extreme score and watch the mean, range and standard deviation jump, while the median and mode barely move.</p>` };
  inp.oninput = draw; el.querySelector('#a-x').onclick = () => { inp.value += ', 95'; draw() }; el.querySelector('#a-r').onclick = () => { inp.value = '12, 14, 14, 15, 15, 15, 16, 17, 18'; draw() }; draw();
};

/* 6. Plan-a-study coach */
SIMS.planner = function (el) {
  const F = { Experiment: ['IV (operationalised)', 'DV (operationalised)', 'Experimental design', 'Controls / standardisation', 'Types of data'], 'Self-report': ['Questionnaire or interview (format and technique)', 'Example open and closed questions', 'How answers are scored', 'Controls / standardisation', 'Types of data'],
    Observation: ['Overt or covert', 'Participant or non-participant', 'Naturalistic or controlled', 'Behavioural categories (structured)', 'Reliability: two observers'], Correlation: ['Co-variable 1 and how it is measured', 'Co-variable 2 and how it is measured', 'Expected relationship / scatter graph', 'Controls / standardisation', 'Types of data'] };
  const SC = ['Does playing a team sport improve students’ mood?', 'Do people help more when a stranger is smiling?', 'Is screen time related to sleep quality in teenagers?'];
  const MODEL = { Experiment: 'IV: 30 minutes of team football vs 30 minutes of reading. DV: mood rating 1–10 straight after. Independent measures with random allocation. Same time of day, same instructions read from a script, same rating sheet. Quantitative data: compare mean mood ratings.', 'Self-report': 'Online questionnaire, closed questions (e.g. “How many hours do you play sport each week?”) and open questions (“Describe how you feel after a match”). Closed answers scored 1–5 and totalled; open answers grouped into themes. Same instructions for all. Quantitative and qualitative data.', Observation: 'Covert, non-participant, naturalistic observation in the school canteen. Categories: holds door, picks up dropped item, offers to share. Time sampling every 30 s for 20 minutes. Two observers tally independently and compare totals.', Correlation: 'Co-variable 1: hours of screen time per day from phone screen-time records for one week. Co-variable 2: sleep quality rated 1–10 each morning, averaged. Predict a negative correlation; plot a scatter graph.' };
  el.innerHTML = `<div class="pl"><div class="row"><label>Scenario <select id="p-s">${SC.map(s => `<option>${esc(s)}</option>`).join('')}</select></label><label>Method <select id="p-m">${Object.keys(F).map(k => `<option>${k}</option>`).join('')}</select></label></div><div id="p-f"></div><button class="btn sm" id="p-show">Compare with a model plan</button><div class="out" id="p-o" hidden></div></div>`;
  const draw = () => { const m = el.querySelector('#p-m').value; el.querySelector('#p-f').innerHTML = F[m].map((f, i) => `<label style="display:block;margin-bottom:8px"><b>${esc(f)}</b><textarea rows="2" style="width:100%" data-i="${i}" placeholder="Write this part of your plan"></textarea></label>`).join(''); el.querySelector('#p-o').hidden = true };
  el.querySelector('#p-m').onchange = draw; el.querySelector('#p-show').onclick = () => { const m = el.querySelector('#p-m').value; const filled = [...el.querySelectorAll('#p-f textarea')].filter(t => t.value.trim().length > 8).length; const o = el.querySelector('#p-o'); o.hidden = false; o.innerHTML = `<p>You covered <b>${filled} of ${F[m].length}</b> required features.</p><p><b>Model plan (${m.toLowerCase()}):</b> ${MODEL[m]}</p><p class="small">Remember: no aims or hypotheses are needed, and do not describe the sample or ethics if the question says not to.</p>` }; draw();
};

/* 7. Sleep cycle explorer */
SIMS.sleepcycle = function (el) {
  const stage = t => { const c = (t % 90) / 90; const cyc = Math.floor(t / 90); const remLen = 10 + cyc * 6; if ((t % 90) > 90 - remLen) return 'REM'; return c < .25 ? 'N1–2' : c < .55 ? 'N3' : 'N2' };
  const y = s => s === 'REM' ? 40 : s === 'N1–2' ? 70 : s === 'N2' ? 85 : 120;
  let tally = { REM: [0, 0], NREM: [0, 0] };
  el.innerHTML = `<div class="pl"><p>Click anywhere on the night’s sleep (hypnogram) to wake the sleeper with a doorbell.</p><div id="z-g"></div><div class="out" id="z-o">No awakenings yet.</div></div>`;
  let path = ''; for (let t = 0; t <= 480; t += 2) path += (t ? 'L' : 'M') + (30 + t * .78) + ' ' + y(stage(t));
  el.querySelector('#z-g').innerHTML = `<svg viewBox="0 0 420 160" width="420" style="cursor:crosshair"><text x="4" y="44" font-size="11" fill="currentColor">REM</text><text x="4" y="124" font-size="11" fill="currentColor">deep</text><path d="${path}" fill="none" stroke="#7c5cc4" stroke-width="2.5"/>${[0, 2, 4, 6, 8].map(h => `<text x="${30 + h * 60 * .78}" y="150" font-size="11" fill="currentColor" text-anchor="middle">${h}h</text>`).join('')}<g id="z-m"></g></svg>`;
  const svg = el.querySelector('svg');
  svg.onclick = e => { const b = svg.getBoundingClientRect(); const x = (e.clientX - b.left) / b.width * 420; const t = Math.max(0, Math.min(480, (x - 30) / .78)); const s = stage(t); const rem = s === 'REM'; const dream = Math.random() < (rem ? .8 : .07);
    tally[rem ? 'REM' : 'NREM'][0]++; if (dream) tally[rem ? 'REM' : 'NREM'][1]++;
    el.querySelector('#z-m').insertAdjacentHTML('beforeend', `<circle cx="${30 + t * .78}" cy="${y(s)}" r="5" fill="${dream ? '#ffb020' : '#9fb3cc'}"/>`);
    const p = k => tally[k][0] ? Math.round(tally[k][1] / tally[k][0] * 100) + '%' : '–';
    el.querySelector('#z-o').innerHTML = `Woken in <b>${s}</b> sleep: ${dream ? 'reported a vivid dream' : 'no dream recalled'}.<br>Dream recall so far – REM: ${tally.REM[1]}/${tally.REM[0]} (${p('REM')}), NREM: ${tally.NREM[1]}/${tally.NREM[0]} (${p('NREM')}). Dement and Kleitman found about 80% vs 7%.` };
};

/* 8 & 12. Observation coding labs (monkeys and Bandura categories) */
function codingLab(el, cats, events, title) {
  el.innerHTML = `<div class="pl"><p>${title}</p><div class="row"><button class="btn sm" id="o-go">Start a 30-second clip</button></div><div class="out big" id="o-ev" style="min-height:60px">–</div><div class="row chips" id="o-c">${cats.map((c, i) => `<button data-i="${i}">${esc(c)}</button>`).join('')}</div><div class="out" id="o-o">Tally each event into a category as it appears.</div></div>`;
  let you = cats.map(() => 0), obs = cats.map(() => 0), live = false;
  el.querySelectorAll('#o-c button').forEach(b => b.onclick = () => { if (!live) return; you[+b.dataset.i]++; b.textContent = `${cats[+b.dataset.i]} (${you[+b.dataset.i]})` });
  el.querySelector('#o-go').onclick = () => { you = cats.map(() => 0); obs = cats.map(() => 0); live = true; el.querySelectorAll('#o-c button').forEach((b, i) => b.textContent = cats[i]); let n = 0;
    const iv = setInterval(() => { const e = events[Math.floor(Math.random() * events.length)]; obs[e[1]]++; el.querySelector('#o-ev').textContent = e[0]; if (++n >= 12) { clearInterval(iv); live = false; el.querySelector('#o-ev').textContent = 'Clip ended';
      const agree = cats.reduce((p, _, i) => p + Math.min(you[i], obs[i]), 0), tot = Math.max(1, cats.reduce((p, _, i) => p + Math.max(you[i], obs[i]), 0));
      el.querySelector('#o-o').innerHTML = `<table><tr><th>Category</th><th>You</th><th>Second observer</th></tr>${cats.map((c, i) => `<tr><td>${esc(c)}</td><td>${you[i]}</td><td>${obs[i]}</td></tr>`).join('')}</table><p>Agreement: <b>${Math.round(agree / tot * 100)}%</b>. High agreement shows good inter-observer reliability; clear, operationalised categories make agreement easier.</p>` } }, 2500) };
}
SIMS.coding = el => codingLab(el, ['Touches wheeled toy', 'Carries plush toy', 'Sniffs a toy', 'Ignores toys'],
  [['Monkey A pushes the wagon along the ground', 0], ['Monkey B picks up the teddy and walks off with it', 1], ['Monkey C sniffs the truck', 2], ['Monkey D grooms another monkey', 3], ['Monkey A pulls the car towards itself', 0], ['Monkey E carries the koala up a frame', 1], ['Monkey F sniffs the plush turtle', 2]],
  'Tally each monkey interaction you “see” into the behavioural checklist. A second observer codes the same clip.');
SIMS.bobo = el => codingLab(el, ['Imitative physical', 'Imitative verbal', 'Non-imitative aggression', 'Non-aggressive play'],
  [['The child hits the doll with the mallet', 0], ['The child shouts “Pow!”', 1], ['The child aims a dart gun at the wall', 2], ['The child pours tea from the tea set', 3], ['The child sits on the doll and punches its nose', 0], ['The child says “Kick him!”', 1], ['The child bangs the tetherball', 2], ['The child colours with crayons', 3]],
  'Tally the child’s behaviour into Bandura’s categories. A second observer codes the same clip, so you can check inter-observer reliability.');

/* 9. Attention and doodling lab */
SIMS.attention = function (el) {
  const GO = ['Amira', 'Ben', 'Chidi', 'Dana', 'Efe', 'Femi', 'Grace', 'Hana'], NO = ['Ivan', 'Jade', 'Kofi', 'Lola', 'Musa', 'Nia'];
  el.innerHTML = `<div class="pl"><p>Names appear one at a time. Click <b>Coming</b> only for people coming to the party: ${GO.join(', ')}.</p><label><input type="checkbox" id="t-d"> Shade shapes while you listen (click the shapes)</label><div class="row"><button class="btn sm" id="t-go">Start</button></div><div class="out big" id="t-n" style="min-height:52px">–</div><div class="row"><button class="btn" id="t-yes">Coming</button></div><div id="t-sh"></div><div class="out" id="t-o"></div></div>`;
  let hits = 0, fa = 0, cur = null;
  el.querySelector('#t-d').onchange = e => { el.querySelector('#t-sh').innerHTML = e.target.checked ? `<svg viewBox="0 0 300 60" width="300">${[...Array(10)].map((_, i) => i % 2 ? `<rect x="${8 + i * 29}" y="16" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2"/>` : `<circle cx="${19 + i * 29}" cy="27" r="11" fill="none" stroke="currentColor" stroke-width="2"/>`).join('')}</svg>` : ''; el.querySelectorAll('#t-sh rect,#t-sh circle').forEach(s => s.onclick = () => s.setAttribute('fill', '#5a6b8c')) };
  el.querySelector('#t-yes').onclick = () => { if (!cur) return; GO.includes(cur) ? hits++ : fa++; cur = null };
  el.querySelector('#t-go').onclick = () => { hits = 0; fa = 0; const seq = [...GO, ...NO, ...GO.slice(0, 3)].sort(() => Math.random() - .5); let i = 0;
    const iv = setInterval(() => { if (i >= seq.length) { clearInterval(iv); el.querySelector('#t-n').textContent = 'End of message'; el.querySelector('#t-o').innerHTML = `Correct “coming” clicks: <b>${hits}</b> · false alarms: <b>${fa}</b> · score = ${hits - fa}. ${el.querySelector('#t-d').checked ? 'You doodled this time – try without and compare.' : 'Now try again while shading the shapes.'}`; return }
      cur = seq[i++]; el.querySelector('#t-n').textContent = cur }, 1300) };
};

/* 10. Mental-state words quiz */
SIMS.eyesq = function (el) {
  const Q = [['Eyes narrowed slightly, eyebrows lowered, looking at you steadily after you made a promise.', ['doubtful', 'grateful', 'playful', 'relieved'], 0], ['Eyes wide, eyebrows raised, gaze fixed on something far away.', ['bored', 'alarmed', 'sleepy', 'flirtatious'], 1], ['Eyes slightly creased at the corners, soft gaze, looking down at a gift.', ['touched', 'hostile', 'suspicious', 'panicked'], 0], ['Gaze turned away, eyelids lowered, after being told off.', ['arrogant', 'ashamed', 'excited', 'decisive'], 1]];
  const GL = { doubtful: 'unsure whether something is true', grateful: 'thankful', touched: 'moved emotionally by something kind', alarmed: 'suddenly worried or frightened', ashamed: 'feeling bad about something you did', decisive: 'able to make decisions quickly' };
  let i = 0, sc = 0;
  const draw = () => { if (i >= Q.length) { el.innerHTML = `<div class="pl"><div class="out">You scored <b>${sc} of ${Q.length}</b>. With four options, all of a similar emotional tone, guessing works only 25% of the time – one reason Baron-Cohen et al. revised the test from two options to four.</div><button class="btn sm" id="e-r">Try again</button></div>`; el.querySelector('#e-r').onclick = () => { i = 0; sc = 0; draw() }; return }
    const [d, o, a] = Q[i]; el.innerHTML = `<div class="pl"><p class="small">Item ${i + 1} of ${Q.length} (described in words – no photographs are reproduced)</p><p class="out">${esc(d)}</p><div class="row chips">${o.map((w, k) => `<button data-k="${k}">${w}</button>`).join('')}</div><details><summary>Glossary</summary><ul>${o.filter(w => GL[w]).map(w => `<li><b>${w}</b>: ${GL[w]}</li>`).join('')}</ul></details></div>`;
    el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { if (+b.dataset.k === a) sc++; i++; draw() }) };
  draw();
};

/* 11. Line-up lab */
SIMS.lineup = function (el) {
  const face = (f, s) => `<svg viewBox="0 0 80 90" width="${s || 80}"><circle cx="40" cy="42" r="28" fill="${f.skin}"/><rect x="12" y="10" width="56" height="${f.hair}" rx="10" fill="${f.hc}"/><circle cx="30" cy="42" r="4" fill="#14204a"/><circle cx="50" cy="42" r="4" fill="#14204a"/>${f.glasses ? '<circle cx="30" cy="42" r="8" fill="none" stroke="#14204a" stroke-width="2"/><circle cx="50" cy="42" r="8" fill="none" stroke="#14204a" stroke-width="2"/><line x1="38" y1="42" x2="42" y2="42" stroke="#14204a" stroke-width="2"/>' : ''}<path d="M30 ${f.smile ? 56 : 58}q10 ${f.smile ? 8 : 0} 20 0" stroke="#14204a" stroke-width="2.5" fill="none"/></svg>`;
  const rnd = () => ({ skin: ['#f2c9a0', '#c98e5d', '#8d5a3b', '#e8b98d'][Math.floor(R(0, 4))], hair: Math.round(R(10, 22)), hc: ['#2b1d14', '#6b3e1f', '#c9a14a', '#14204a'][Math.floor(R(0, 4))], glasses: Math.random() < .4, smile: Math.random() < .5 });
  let T = { hit: 0, miss: 0, cr: 0, fp: 0 };
  const round = () => { const tgt = rnd(); el.querySelector('#l-s').innerHTML = `<p>Study this “culprit” for 3 seconds:</p>${face(tgt, 110)}`; el.querySelector('#l-a').innerHTML = '';
    setTimeout(() => { el.querySelector('#l-s').innerHTML = '<p>Is the culprit in this line-up?</p>'; const present = Math.random() < .5; const lineup = [...Array(4)].map(() => { const f = rnd(); f.skin = tgt.skin; return f }); const pos = Math.floor(R(0, 4)); if (present) lineup[pos] = tgt; else lineup[pos] = Object.assign({}, tgt, { glasses: !tgt.glasses });
      el.querySelector('#l-a').innerHTML = `<div class="row">${lineup.map((f, k) => `<button class="btn alt" data-k="${k}" style="padding:4px">${face(f, 70)}</button>`).join('')}<button class="btn alt" data-k="none" style="padding:8px 14px;height:96px">Not there<br>(silhouette)</button></div>`;
      el.querySelectorAll('#l-a [data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (present) { if (k === String(pos)) T.hit++; else T.miss++ } else { if (k === 'none') T.cr++; else T.fp++ }
        el.querySelector('#l-o').innerHTML = `${present ? 'Target-present' : 'Target-absent'} line-up. Hits ${T.hit} · misses ${T.miss} · correct rejections ${T.cr} · <b>false positives ${T.fp}</b>`; el.querySelector('#l-a').innerHTML = '<button class="btn sm" id="l-n">Next line-up</button>'; el.querySelector('#l-n').onclick = round }) }, 3000) };
  el.innerHTML = `<div class="pl"><button class="btn sm" id="l-go">Start</button><div id="l-s"></div><div id="l-a"></div><div class="out" id="l-o">Your results will be tallied here.</div></div>`;
  el.querySelector('#l-go').onclick = round;
};

/* 13. Shaping lab */
SIMS.shaping = function (el) {
  let crit = 20, skill = 5, rewards = 0, sessions = 0;
  el.innerHTML = `<div class="pl"><p>Train “trunk up”. Each trial the elephant raises its trunk to some height. Sound the whistle (and give banana) when the trunk reaches the current target. Raise the target gradually – that is shaping.</p><div class="row"><button class="btn sm" id="sh-t">Next trial</button><button class="btn" id="sh-w">Whistle + banana</button><label>Target height <input type="range" id="sh-c" min="10" max="100" value="20"></label><b id="sh-cv">20%</b></div><div id="sh-g"></div><div class="out" id="sh-o"></div></div>`;
  let h = 0;
  const draw = () => { el.querySelector('#sh-g').innerHTML = `<svg viewBox="0 0 300 170" width="300"><rect x="70" y="90" width="110" height="60" rx="20" fill="#a9b6c8"/><circle cx="185" cy="90" r="26" fill="#a9b6c8"/><path d="M200 100 Q${210 + h * .4} ${120 - h * 1.1} ${215 + h * .5} ${150 - h * 1.3}" stroke="#a9b6c8" stroke-width="12" fill="none" stroke-linecap="round"/><line x1="160" y1="${150 - crit * 1.3}" x2="300" y2="${150 - crit * 1.3}" stroke="#ffb020" stroke-dasharray="5 4"/><text x="296" y="${146 - crit * 1.3}" text-anchor="end" font-size="11" fill="#ffb020">target</text></svg>` };
  el.querySelector('#sh-c').oninput = e => { crit = +e.target.value; el.querySelector('#sh-cv').textContent = crit + '%'; draw() };
  el.querySelector('#sh-t').onclick = () => { sessions++; h = Math.max(0, Math.min(100, skill + R(-10, 18))); draw(); el.querySelector('#sh-o').textContent = `Trial ${sessions}: trunk reached ${Math.round(h)}%.` };
  el.querySelector('#sh-w').onclick = () => { if (h >= crit) { rewards++; skill = Math.min(100, skill + 6); el.querySelector('#sh-o').innerHTML = `✅ Reinforced at ${Math.round(h)}%. The behaviour becomes more likely, and the elephant now tends to reach higher. Rewards: ${rewards}.${skill >= 90 ? ' <b>Trunk up learned!</b>' : ''}` } else { el.querySelector('#sh-o').innerHTML = `The trunk did not reach the target. Rewarding now would reinforce the wrong behaviour – wait for a better attempt, or lower the target.` } };
  draw();
};

/* 14. Personal space test */
SIMS.cids = function (el) {
  const FIG = [['Friend', '#1c9a6c'], ['Teacher (authority)', '#1d7fd1'], ['Stranger', '#e4304a'], ['Ball', '#ffb020']];
  const res = {}; let anim = null, d = 1, cur = null;
  el.innerHTML = `<div class="pl"><p>Imagine you are the figure in the centre. When an approaching figure gets uncomfortably close, press <b>Stop</b>.</p><div class="row chips">${FIG.map((f, i) => `<button data-i="${i}">${f[0]}</button>`).join('')}</div><div id="p-g"></div><button class="btn" id="p-stop">Stop</button><div class="out" id="p-o">Choose an approaching figure.</div></div>`;
  const draw = () => { const r = 30 + d * 110; el.querySelector('#p-g').innerHTML = `<svg viewBox="0 0 300 300" width="300"><circle cx="150" cy="150" r="140" fill="none" stroke="currentColor" opacity=".3"/><circle cx="150" cy="150" r="12" fill="#7c5cc4"/>${cur !== null ? (cur === 3 ? `<circle cx="150" cy="${150 - r}" r="12" fill="${FIG[3][1]}"/>` : `<circle cx="150" cy="${150 - r}" r="12" fill="${FIG[cur][1]}"/><rect x="141" y="${163 - r}" width="18" height="22" rx="6" fill="${FIG[cur][1]}"/>`) : ''}</svg>` };
  const show = () => { const k = Object.keys(res); el.querySelector('#p-o').innerHTML = k.length ? bars(k.map(i => FIG[i][0].split(' ')[0]), k.map(i => res[i]), 100, k.map(i => FIG[i][1])) + '<p class="small">Stopping distance (% of the room). Most people keep strangers further away than friends.</p>' : '' };
  el.querySelectorAll('[data-i]').forEach(b => b.onclick = () => { cancelAnimationFrame(anim); cur = +b.dataset.i; d = 1; const t0 = performance.now(); const step = t => { d = Math.max(0, 1 - (t - t0) / 3000); draw(); if (d > 0) anim = requestAnimationFrame(step); else { res[cur] = 0; show() } }; anim = requestAnimationFrame(step) });
  el.querySelector('#p-stop').onclick = () => { if (cur === null) return; cancelAnimationFrame(anim); res[cur] = Math.round(d * 100); show() }; draw();
};

/* 15. Subway helping simulator */
SIMS.subway = function (el) {
  el.innerHTML = `<div class="pl"><div class="row"><label>Victim <select id="w-v"><option value="cane">Ill (carrying a cane)</option><option value="drunk">Drunk (bottle in paper bag)</option></select></label><label>Passengers in the critical area <input type="number" id="w-n" min="1" max="15" value="8" style="width:70px"></label><label><input type="checkbox" id="w-m" checked> Model helps if no one has after 70 s</label></div><button class="btn sm" id="w-go">Run 20 trials</button><div class="out" id="w-o"></div></div>`;
  el.querySelector('#w-go').onclick = () => { const v = el.querySelector('#w-v').value, n = +el.querySelector('#w-n').value, m = el.querySelector('#w-m').checked; let spont = 0, model = 0, times = [];
    for (let i = 0; i < 20; i++) { const p = v === 'cane' ? .95 : .5; if (Math.random() < p) { spont++; times.push(v === 'cane' ? R(2, 12) : R(10, 60)) } else if (m && Math.random() < .6) model++ }
    el.querySelector('#w-o').innerHTML = `${bars(['Spontaneous help', 'Help after model', 'No help'], [spont, model, 20 - spont - model], 20, ['#1c9a6c', '#1d7fd1', '#9fb3cc'])}<p>Spontaneous help on <b>${spont} of 20</b> trials; average time to first help ${times.length ? r1(mean(times)) : '–'} s. Changing the number of passengers (${n}) makes little difference here – Piliavin et al. found no diffusion of responsibility on the subway.</p><p class="small">Simulation based on the published pattern: cane victim helped on about 95% of trials, drunk victim on about 50%.</p>` };
};
})();
