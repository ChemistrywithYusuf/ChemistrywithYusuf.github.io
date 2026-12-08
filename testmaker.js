/* Learn with Yusuf – Test maker for admins and teachers.
   Builds a practice paper from the question bank of any course the user may use (AS 9701, IGCSE 0620, A Level Paper 4),
   then prints it (Save as PDF) or downloads it as a Word file, with a matching mark scheme. */
(function () {
'use strict';
const G = new Proxy({}, { get: (_, k) => window.CYG ? window.CYG[k] : undefined });
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const app = () => document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COURSES = {
  '9701': { name: 'AS Level Chemistry 9701', dir: 'data/', n: 22, mcqMin: 75 / 40, markMin: 75 / 60, booklet: true },
  '0620': { name: 'IGCSE Chemistry 0620', dir: 'data/0620/', n: 22, mcqMin: 45 / 40, markMin: 75 / 80, booklet: false },
  'a2': { name: 'A Level Chemistry 9701 (Paper 4)', dir: 'data/a2/', n: 15, mcqMin: 0, markMin: 120 / 100, booklet: true },
  '9990': { name: 'AS Level Psychology 9990', dir: 'data/psy-', n: 21, mcqMin: 1, markMin: 90 / 60, booklet: true },
  '9990a': { name: 'A Level Psychology 9990 (Papers 3 and 4)', dir: 'psy2-', n: 21, mcqMin: 1, markMin: 90 / 60, booklet: true },
  '0266': { name: 'IGCSE Psychology 0266', dir: 'psig-', n: 27, mcqMin: 1, markMin: 90 / 90, booklet: false },
  '9709': { name: 'AS Level Mathematics 9709', dir: 'm9709-', n: 19, mcqMin: 1, markMin: 75 / 50, booklet: true },
  '9709a': { name: 'A Level Mathematics 9709', dir: 'm9709a-', n: 19, mcqMin: 1, markMin: 75 / 50, booklet: true },
  '0580': { name: 'IGCSE Mathematics 0580', dir: 'm0580-', n: 24, mcqMin: 1, markMin: 120 / 100, booklet: false }
};
const DIFFS = ['Easy', 'Medium', 'Hard'];
const DATA = {};
const store = { get: (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d } catch (e) { return d } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)) } catch (e) { } } };

/* ---------- data ---------- */
async function loadCourse(c) {
  if (DATA[c]) return DATA[c];
  const C = COURSES[c]; const chs = await Promise.all([...Array(C.n)].map((_, i) => fetch(C.dir + 'ch' + String(i + 1).padStart(2, '0') + '.json').then(r => r.ok ? r.json() : null).catch(() => null)));
  const items = [], titles = {};
  chs.forEach((d, i) => { if (!d) return; titles[i + 1] = d.title; (d.pp || []).forEach(x => items.push(Object.assign({}, x, { chapter: i + 1, course: c }))) });
  return DATA[c] = { items, titles, byId: Object.fromEntries(items.map(x => [x.id, x])) };
}
const marksOf = x => x.type === 'MCQ' ? 1 : (x.parts || []).reduce((p, q) => p + (q.m || 0), 0);
function allowed() {
  const S = G.S || {}; if (S.r === 'admin' && !S.view) return Object.keys(COURSES);
  const a = Array.isArray(S.content) && S.content.length ? S.content : S.courses && S.courses.length ? S.courses : S.course ? [S.course] : Object.keys(COURSES);
  return Object.keys(COURSES).filter(c => a.includes(c));
}
function shuffle(a) { const r = new Uint32Array(a.length); crypto.getRandomValues(r); return a.map((x, i) => [r[i], x]).sort((p, q) => p[0] - q[0]).map(p => p[1]) }

/* ---------- state ---------- */
const DEF = () => ({ course: null, chapters: [], diff: ['Easy', 'Medium', 'Hard'], types: ['MCQ', 'Structured'], nM: 20, nS: 4, avoid: false, items: [],
  set: { title: '', school: store.get('cy-tm-school', 'Learn with Yusuf'), cls: '', date: '', mins: '', instr: '', lines: true, refs: false, cover: true } });
let ST = store.get('cy-tm-state', null) || DEF();
const save = () => store.set('cy-tm-state', ST);
const used = () => new Set(store.get('cy-tm-used', []));
let API = null, D = null, BROWSE = false, QUERY = '';

function pool(ignoreType) {
  const u = ST.avoid ? used() : null;
  return D.items.filter(x => ST.chapters.includes(x.chapter) && ST.diff.includes(x.diff) && (ignoreType || ST.types.includes(x.type === 'MCQ' ? 'MCQ' : 'Structured')) && !(u && u.has(x.course + ':' + x.id)));
}
const chosen = () => ST.items.map(id => D.byId[id]).filter(Boolean);
function totals(list) { const M = list.filter(x => x.type === 'MCQ'), S = list.filter(x => x.type !== 'MCQ'); const C = COURSES[ST.course];
  const marks = M.length + S.reduce((p, x) => p + marksOf(x), 0); const mins = Math.round(M.length * C.mcqMin + S.reduce((p, x) => p + marksOf(x), 0) * C.markMin);
  return { M, S, marks, mins: Math.max(5, Math.ceil(mins / 5) * 5) } }

function build() {
  const P = pool(); const want = { MCQ: ST.types.includes('MCQ') ? ST.nM : 0, Structured: ST.types.includes('Structured') ? ST.nS : 0 };
  const out = [];
  for (const t of ['MCQ', 'Structured']) {
    const byCh = {}; P.filter(x => (x.type === 'MCQ' ? 'MCQ' : 'Structured') === t).forEach(x => (byCh[x.chapter] = byCh[x.chapter] || []).push(x));
    // within each chapter, mix difficulties: interleave a shuffled list of each difficulty
    const queues = Object.keys(byCh).map(k => { const by = DIFFS.map(d => shuffle(byCh[k].filter(x => x.diff === d))); const q = []; while (by.some(b => b.length)) shuffle(by.filter(b => b.length)).forEach(b => q.push(b.shift())); return q });
    const qs = shuffle(queues); let k = 0, got = 0;
    while (got < want[t] && qs.some(q => q.length)) { const q = qs[k % qs.length]; if (q.length) { out.push(q.shift()); got++ } k++ }
  }
  ST.items = sortItems(out).map(x => x.id); ST.set.mins = ''; save();
}
function sortItems(list) { const r = { Easy: 0, Medium: 1, Hard: 2 }; return list.slice().sort((a, b) => (a.type === 'MCQ' ? 0 : 1) - (b.type === 'MCQ' ? 0 : 1) || a.chapter - b.chapter || r[a.diff] - r[b.diff]) }

/* ---------- screen ---------- */
async function open(api) {
  API = api || API; const A = allowed();
  if (!A.length) { app().innerHTML = '<div class="card"><h1>Test maker</h1><p>No course content has been given to your account yet. Ask the administrator.</p></div>'; return }
  if (!ST.course || !A.includes(ST.course)) { Object.assign(ST, DEF(), { course: A.includes(window.PAGE_COURSE_TM) ? window.PAGE_COURSE_TM : A[0] }) }
  app().innerHTML = '<p class="muted">Loading the question bank…</p>';
  D = await loadCourse(ST.course);
  if (!ST.chapters.length) ST.chapters = Object.keys(D.titles).map(Number);
  if (ST.course === 'a2') ST.types = ['Structured'];
  draw();
}
function counts() { const P = pool(true); const by = (f) => P.filter(f).length; return { P, by } }
function draw() {
  const A = allowed(), C = COURSES[ST.course], L = chosen(), T = totals(L), P = pool();
  const nType = t => P.filter(x => (x.type === 'MCQ' ? 'MCQ' : 'Structured') === t).length;
  const chCount = n => D.items.filter(x => x.chapter === n && ST.diff.includes(x.diff) && ST.types.includes(x.type === 'MCQ' ? 'MCQ' : 'Structured')).length;
  const dCount = d => D.items.filter(x => x.diff === d && ST.chapters.includes(x.chapter) && ST.types.includes(x.type === 'MCQ' ? 'MCQ' : 'Structured')).length;
  const saved = store.get('cy-tm-saved', []);
  app().innerHTML = `<h1>Test maker</h1>
  <p class="muted" style="max-width:70ch">Build a practice paper from the question bank: choose the chapters and how hard the questions should be, then print it, save it as a PDF or download it as a Word file, with its own mark scheme. You can also set it as an online assignment that marks itself.</p>
  <div class="card"><h2 style="margin-top:0">1. Choose the questions</h2>
   <div class="sc-form"><div><label for="tm-c">Course</label><select id="tm-c">${A.map(c => `<option value="${c}" ${c === ST.course ? 'selected' : ''}>${COURSES[c].name}</option>`).join('')}</select></div>
    <div><label>Difficulty</label><div class="tm-chips">${DIFFS.map(d => `<label class="tm-chip"><input type="checkbox" data-diff="${d}" ${ST.diff.includes(d) ? 'checked' : ''}> ${d} <span class="muted small">(${dCount(d)})</span></label>`).join('')}</div></div>
    ${ST.course === 'a2' ? '' : `<div><label>Question type</label><div class="tm-chips">${['MCQ', 'Structured'].map(t => `<label class="tm-chip"><input type="checkbox" data-type="${t}" ${ST.types.includes(t) ? 'checked' : ''}> ${t === 'MCQ' ? 'Multiple choice' : 'Structured (written)'}</label>`).join('')}</div></div>`}</div>
   <label>Chapters <button class="btn alt sm" id="tm-all" type="button">All</button> <button class="btn alt sm" id="tm-none" type="button">None</button></label>
   <div class="tm-chs">${Object.keys(D.titles).map(Number).map(n => `<label class="tm-ch"><input type="checkbox" data-ch="${n}" ${ST.chapters.includes(n) ? 'checked' : ''}><span>${n}. ${esc(D.titles[n])}${ST.course === 'a2' ? ` <span class="muted small">(topic ${22 + n})</span>` : ''}</span><span class="muted small">${chCount(n)}</span></label>`).join('')}</div>
   <div class="sc-form" style="align-items:end;margin-top:12px">
    ${ST.types.includes('MCQ') ? `<div><label for="tm-nm">Multiple-choice questions <span class="muted small">(${nType('MCQ')} available)</span></label><input type="number" id="tm-nm" min="0" max="80" value="${ST.nM}"></div>` : ''}
    ${ST.types.includes('Structured') ? `<div><label for="tm-ns">Structured questions <span class="muted small">(${nType('Structured')} available)</span></label><input type="number" id="tm-ns" min="0" max="20" value="${ST.nS}"></div>` : ''}
    <div><label class="tm-chip"><input type="checkbox" id="tm-av" ${ST.avoid ? 'checked' : ''}> Leave out questions I have used in earlier tests</label></div>
    <div><button class="btn y" id="tm-build">${L.length ? 'Build a new selection' : 'Build my test'}</button> <button class="btn alt" id="tm-browse">${BROWSE ? 'Close the question list' : 'Pick questions myself'}</button></div></div>
   ${BROWSE ? browseHTML(P) : ''}
  </div>
  <div class="card"><h2 style="margin-top:0">2. Your test ${L.length ? `<span class="muted small">· ${T.M.length ? T.M.length + ' multiple choice' : ''}${T.M.length && T.S.length ? ', ' : ''}${T.S.length ? T.S.length + ' structured' : ''} · ${T.marks} marks · about ${T.mins} minutes</span>` : ''}</h2>
   ${L.length ? summaryHTML(L) + `<ol class="tm-list">${L.map((x, i) => itemHTML(x, i, L.length)).join('')}</ol>` : '<p class="muted">No questions yet. Choose the chapters and difficulty above, then press <b>Build my test</b>, or pick questions yourself.</p>'}
  </div>
  ${L.length ? detailsHTML(T) : ''}
  ${saved.length ? `<div class="card"><h2 style="margin-top:0">Saved tests <span class="muted small">(on this device)</span></h2><ul class="tm-saved">${saved.map((s, i) => `<li><b>${esc(s.set.title || 'Untitled test')}</b> <span class="muted small">${esc(COURSES[s.course] ? COURSES[s.course].name : '')} · ${s.items.length} questions · saved ${esc(new Date(s.at).toLocaleDateString())}</span> <button class="btn alt sm" data-load="${i}">Open</button> <button class="btn alt sm" data-del="${i}">Delete</button></li>`).join('')}</ul></div>` : ''}`;
  wire();
}
function summaryHTML(L) {
  const byCh = {}; L.forEach(x => { byCh[x.chapter] = byCh[x.chapter] || { n: 0, m: 0 }; byCh[x.chapter].n++; byCh[x.chapter].m += marksOf(x) });
  const byD = DIFFS.map(d => [d, L.filter(x => x.diff === d).length]);
  return `<div class="tm-sum"><div><span class="small muted">Chapters</span> ${Object.keys(byCh).map(k => `<span class="pill" title="${esc(D.titles[k])}">Ch ${k}: ${byCh[k].m} marks</span>`).join(' ')}</div><div><span class="small muted">Difficulty</span> ${byD.map(([d, n]) => `<span class="pill tm-${d.toLowerCase()}">${d} ${n}</span>`).join(' ')}</div></div>`;
}
function itemHTML(x, i, n) {
  return `<li class="tm-item"><div class="tm-ih"><span class="pill">Ch ${x.chapter}</span><span class="pill tm-${(x.diff || '').toLowerCase()}">${esc(x.diff)}</span><span class="pill">${x.type === 'MCQ' ? 'MCQ · 1 mark' : marksOf(x) + ' marks'}</span><span class="small muted tm-skill">${x.skill || ''}</span>
   <span class="tm-btns"><button class="btn alt sm" data-up="${i}" ${i ? '' : 'disabled'} title="Move up" aria-label="Move up">↑</button><button class="btn alt sm" data-dn="${i}" ${i < n - 1 ? '' : 'disabled'} title="Move down" aria-label="Move down">↓</button><button class="btn alt sm" data-sw="${i}" title="Replace with a similar question">Swap</button><button class="btn alt sm" data-rm="${i}" title="Remove" aria-label="Remove">✕</button></span></div>
   <details><summary class="small">Preview</summary><div class="tm-prev">${previewHTML(x)}</div></details></li>`;
}
function previewHTML(x) {
  if (x.type === 'MCQ') return `<div>${x.stem || ''}</div>${x.table ? `<table class="t"><tr><th></th>${x.table.head.map(h => `<th>${h}</th>`).join('')}</tr>${x.table.rows.map((r, k) => `<tr><td><b>${'ABCD'[k]}</b></td>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</table>` : `<ol type="A">${(x.opts || []).map(o => `<li>${o}</li>`).join('')}</ol>`}<p class="small"><b>Answer ${x.a}</b> · ${x.exp || ''}</p>`;
  return `<div>${x.stem || ''}</div>${(x.parts || []).map(p => `<p><b>${p.p}</b> ${p.q} <span class="muted">[${p.m}]</span></p><ul class="small">${(p.ms || []).map(m => `<li>${m}</li>`).join('')}</ul>`).join('')}`;
}
function browseHTML(P) {
  const ids = new Set(ST.items); const q = QUERY.toLowerCase();
  const list = P.filter(x => !q || (x.skill + ' ' + (x.stem || '') + ' ' + (x.ref || '')).toLowerCase().replace(/<[^>]+>/g, '').includes(q)).slice(0, 300);
  return `<div class="tm-browse"><input type="search" id="tm-q" placeholder="Search the questions, e.g. Hess, buffer, isomer" value="${esc(QUERY)}" aria-label="Search the questions">
   <p class="small muted">${list.length}${list.length === 300 ? '+' : ''} matching questions. Tick the ones you want; they are added to your test below.</p>
   <ul class="tm-blist">${list.map(x => `<li><label><input type="checkbox" data-pick="${x.id}" ${ids.has(x.id) ? 'checked' : ''}> <span class="pill">Ch ${x.chapter}</span> <span class="pill tm-${(x.diff || '').toLowerCase()}">${x.diff}</span> <span class="pill">${x.type === 'MCQ' ? 'MCQ' : marksOf(x) + ' marks'}</span> ${x.skill || ''}</label><details><summary class="small">Preview</summary><div class="tm-prev">${previewHTML(x)}</div></details></li>`).join('')}</ul></div>`;
}
function detailsHTML(T) {
  const s = ST.set;
  return `<div class="card"><h2 style="margin-top:0">3. Paper details</h2>
   <div class="sc-form"><div><label for="tm-t">Title</label><input id="tm-t" value="${esc(s.title)}" placeholder="e.g. End of term test"></div>
    <div><label for="tm-sch">School or heading</label><input id="tm-sch" value="${esc(s.school)}"></div>
    <div><label for="tm-cl">Class</label><input id="tm-cl" value="${esc(s.cls)}" placeholder="optional"></div>
    <div><label for="tm-d">Date</label><input id="tm-d" type="date" value="${esc(s.date)}"></div>
    <div><label for="tm-m">Time allowed (minutes)</label><input id="tm-m" type="number" min="5" value="${esc(s.mins || T.mins)}"><span class="small muted">Suggested: ${T.mins}, at exam pace</span></div></div>
   <label for="tm-i">Extra instructions <span class="muted small">(optional)</span></label><textarea id="tm-i" rows="2" placeholder="e.g. Use a black pen. A calculator may be used.">${esc(s.instr)}</textarea>
   <div class="tm-chips" style="margin-top:8px"><label class="tm-chip"><input type="checkbox" id="tm-lines" ${s.lines ? 'checked' : ''}> Answer lines under structured questions</label><label class="tm-chip"><input type="checkbox" id="tm-cov" ${s.cover ? 'checked' : ''}> Cover page with instructions</label><label class="tm-chip"><input type="checkbox" id="tm-refs" ${s.refs ? 'checked' : ''}> Show the past paper each question is based on (mark scheme)</label></div>
  </div>
  <div class="card"><h2 style="margin-top:0">4. Download, print or assign</h2>
   <div class="tm-out"><div><b>Question paper</b><br><button class="btn y" data-out="qp-pdf">PDF / print</button> <button class="btn" data-out="qp-doc">Word file</button></div>
    <div><b>Mark scheme</b><br><button class="btn y" data-out="ms-pdf">PDF / print</button> <button class="btn" data-out="ms-doc">Word file</button></div>
    <div><b>Version B</b> <span class="small muted">(same questions, different order, to stop copying)</span><br><button class="btn alt" data-out="vb-pdf">Question paper + mark scheme PDF</button> <button class="btn alt" data-out="vb-doc">Word files</button></div></div>
   <p class="small muted">For a PDF, choose <b>Save as PDF</b> as the printer in the print window.</p>
   <div class="tm-out" style="margin-top:10px"><div><b>Save</b><br><button class="btn alt" id="tm-save">Save this test</button> <span id="tm-saved" class="small"></span></div>
    ${API ? `<div><b>Set as an online assignment</b> <span class="small muted">(students take it on the site; it marks itself)</span><br><span id="tm-asg"><button class="btn alt" id="tm-asg-go">Choose a class…</button></span></div>` : ''}</div>
  </div>`;
}
function wire() {
  const redraw = () => { save(); draw() };
  $('#tm-c').onchange = async e => { Object.assign(ST, DEF(), { course: e.target.value, set: Object.assign(ST.set, { mins: '' }) }); ST.items = []; D = await loadCourse(ST.course); ST.chapters = Object.keys(D.titles).map(Number); if (ST.course === 'a2') ST.types = ['Structured']; redraw() };
  $$('[data-diff]').forEach(b => b.onchange = () => { ST.diff = $$('[data-diff]').filter(x => x.checked).map(x => x.dataset.diff); redraw() });
  $$('[data-type]').forEach(b => b.onchange = () => { ST.types = $$('[data-type]').filter(x => x.checked).map(x => x.dataset.type); redraw() });
  $$('[data-ch]').forEach(b => b.onchange = () => { ST.chapters = $$('[data-ch]').filter(x => x.checked).map(x => +x.dataset.ch); redraw() });
  $('#tm-all').onclick = () => { ST.chapters = Object.keys(D.titles).map(Number); redraw() };
  $('#tm-none').onclick = () => { ST.chapters = []; redraw() };
  const nm = $('#tm-nm'), ns = $('#tm-ns'); if (nm) nm.onchange = () => { ST.nM = Math.max(0, +nm.value || 0); save() }; if (ns) ns.onchange = () => { ST.nS = Math.max(0, +ns.value || 0); save() };
  $('#tm-av').onchange = e => { ST.avoid = e.target.checked; redraw() };
  $('#tm-build').onclick = () => { if (nm) ST.nM = +nm.value || 0; if (ns) ST.nS = +ns.value || 0; if (!ST.chapters.length) return alertBox('Choose at least one chapter.'); if (!pool().length) return alertBox('No questions match these choices. Tick more chapters or difficulty levels.'); build(); redraw() };
  $('#tm-browse').onclick = () => { BROWSE = !BROWSE; draw() };
  const q = $('#tm-q'); if (q) q.oninput = () => { QUERY = q.value; const pos = q.selectionStart; draw(); const q2 = $('#tm-q'); q2.focus(); q2.setSelectionRange(pos, pos) };
  $$('[data-pick]').forEach(b => b.onchange = () => { const id = b.dataset.pick; ST.items = b.checked ? sortItems([...chosen(), D.byId[id]]).map(x => x.id) : ST.items.filter(x => x !== id); redraw() });
  const mv = (i, j) => { const a = ST.items; [a[i], a[j]] = [a[j], a[i]]; redraw() };
  $$('[data-up]').forEach(b => b.onclick = () => mv(+b.dataset.up, +b.dataset.up - 1));
  $$('[data-dn]').forEach(b => b.onclick = () => mv(+b.dataset.dn, +b.dataset.dn + 1));
  $$('[data-rm]').forEach(b => b.onclick = () => { ST.items.splice(+b.dataset.rm, 1); redraw() });
  $$('[data-sw]').forEach(b => b.onclick = () => { const i = +b.dataset.sw, x = D.byId[ST.items[i]]; const have = new Set(ST.items);
    const alt = shuffle(pool(true).filter(y => !have.has(y.id) && y.chapter === x.chapter && y.type === x.type && y.diff === x.diff));
    const alt2 = alt.length ? alt : shuffle(pool(true).filter(y => !have.has(y.id) && y.chapter === x.chapter && y.type === x.type));
    if (!alt2.length) return alertBox('There is no other question of this type in this chapter.'); ST.items[i] = alt2[0].id; redraw() });
  const setF = () => { const s = ST.set; const v = id => ($(id) || {}).value; s.title = v('#tm-t') ?? s.title; s.school = v('#tm-sch') ?? s.school; s.cls = v('#tm-cl') ?? s.cls; s.date = v('#tm-d') ?? s.date; s.mins = v('#tm-m') ?? s.mins; s.instr = v('#tm-i') ?? s.instr;
    if ($('#tm-lines')) { s.lines = $('#tm-lines').checked; s.refs = $('#tm-refs').checked; s.cover = $('#tm-cov').checked } store.set('cy-tm-school', s.school); save() };
  $$('#tm-t,#tm-sch,#tm-cl,#tm-d,#tm-m,#tm-i,#tm-lines,#tm-refs,#tm-cov').forEach(el => el.onchange = setF);
  $$('[data-out]').forEach(b => b.onclick = async () => { setF(); const k = b.dataset.out; b.disabled = true; try { await output(k) } catch (e) { console.error(e); alertBox('Sorry, that did not work: ' + (e.message || e)) } b.disabled = false });
  const sv = $('#tm-save'); if (sv) sv.onclick = () => { setF(); const list = store.get('cy-tm-saved', []); list.unshift({ at: Date.now(), course: ST.course, items: ST.items.slice(), set: Object.assign({}, ST.set), chapters: ST.chapters, diff: ST.diff, types: ST.types }); store.set('cy-tm-saved', list.slice(0, 40)); $('#tm-saved').innerHTML = '<span class="sc-ok">Saved ✓</span>'; setTimeout(draw, 800) };
  $$('[data-load]').forEach(b => b.onclick = async () => { const s = store.get('cy-tm-saved', [])[+b.dataset.load]; if (!s) return; Object.assign(ST, DEF(), s); D = await loadCourse(ST.course); redraw(); window.scrollTo(0, 0) });
  $$('[data-del]').forEach(b => b.onclick = () => { const list = store.get('cy-tm-saved', []); list.splice(+b.dataset.del, 1); store.set('cy-tm-saved', list); draw() });
  const ag = $('#tm-asg-go'); if (ag) ag.onclick = async () => { setF(); const box = $('#tm-asg'); box.innerHTML = '<span class="muted">Loading your classes…</span>';
    let cs = []; try { cs = (await API.classes()).filter(c => c.course === ST.course) } catch (e) { box.innerHTML = '<span class="err">Could not load classes. Check your connection.</span>'; return }
    if (!cs.length) { box.innerHTML = `<span class="muted small">You have no ${esc(COURSES[ST.course].name)} class to assign this to.</span>`; return }
    const dd = new Date(Date.now() + 7 * 864e5); dd.setHours(18, 0, 0, 0);
    box.innerHTML = `<select id="tm-ac">${cs.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select> <input type="datetime-local" id="tm-ad" value="${new Date(dd - dd.getTimezoneOffset() * 6e4).toISOString().slice(0, 16)}" aria-label="Deadline"> <select id="tm-aty" aria-label="Assignment type"><option value="test">Test</option><option value="challenge">Challenge 🏆 (3 tries + leaderboard, multiple choice only)</option></select> <label class="small"><input type="checkbox" id="tm-art" checked> allow retakes</label> <button class="btn y" id="tm-ago">Set assignment</button> <span id="tm-aok"></span>`;
    $('#tm-ago').onclick = async () => { const T = totals(chosen()); const title = ST.set.title.trim() || 'Practice test'; $('#tm-ago').disabled = true;
      const chal = $('#tm-aty').value === 'challenge'; if (chal && !T.M.length) { $('#tm-aok').innerHTML = '<span class="err">A challenge needs multiple-choice questions.</span>'; $('#tm-ago').disabled = false; return }
      try { await API.assign(chal ? { classId: $('#tm-ac').value, course: ST.course, type: 'challenge', title, chapters: [...new Set(T.M.map(x => x.chapter))], instructions: ST.set.instr || '', due: new Date($('#tm-ad').value).toISOString(), qids: T.M.map(x => x.id), custom: [], mins: +ST.set.mins || Math.max(3, Math.round(T.M.length * COURSES[ST.course].mcqMin)), tries: 3, retake: true }
        : { classId: $('#tm-ac').value, course: ST.course, type: 'test', paper: 'custom', title, chapters: [...new Set(chosen().map(x => x.chapter))], instructions: ST.set.instr || '', due: new Date($('#tm-ad').value).toISOString(), qids: ST.items.slice(), nMcq: T.M.length, nTheory: T.S.length, mins: +ST.set.mins || T.mins, retake: $('#tm-art').checked });
        markUsed(); $('#tm-aok').innerHTML = '<span class="sc-ok">Set ✓</span>' } catch (e) { $('#tm-aok').innerHTML = `<span class="err">${esc(e.message || 'Could not set it')}</span>` } $('#tm-ago').disabled = false };
  };
}
function alertBox(m) { let el = $('#tm-alert'); if (!el) { el = document.createElement('div'); el.id = 'tm-alert'; el.className = 'tm-alert'; el.setAttribute('role', 'alert'); document.body.appendChild(el) } el.textContent = m; el.classList.add('show'); setTimeout(() => el.classList.remove('show'), 3500) }
function markUsed() { const u = used(); ST.items.forEach(id => u.add(ST.course + ':' + id)); store.set('cy-tm-used', [...u]) }

/* ---------- document model ---------- */
// block: {p:[runs], align, size, bold, after, before, keep, pb, indent, right (right-aligned mark at end), line(bool answer line), shade}
//        {table:{rows:[[cell]], head:bool, widths:[fractions]}}  cell = [blocks]   ·   {svg:'<svg…>'}
const R = (t, f) => Object.assign({ t: String(t) }, f || {});
/* LaTeX ($…$) to simple HTML with superscripts and subscripts, so maths questions print and export to Word cleanly */
const TEXSYM = { pi: 'π', theta: 'θ', alpha: 'α', beta: 'β', mu: 'μ', sigma: 'σ', Sigma: 'Σ', sum: 'Σ', lambda: 'λ', phi: 'φ', omega: 'ω', Delta: 'Δ', delta: 'δ', le: '≤', leq: '≤', ge: '≥', geq: '≥', lt: '<', gt: '>', ne: '≠', neq: '≠', times: '×', div: '÷', pm: '±', mp: '∓', cdot: '·', circ: '°', infty: '∞', int: '∫', in: '∈', equiv: '≡', approx: '≈', Rightarrow: '⇒', Leftrightarrow: '⇔', to: '→', mapsto: '↦', mid: '|', prime: '′', ldots: '…', dots: '…', cup: '∪', cap: '∩', quad: ' ', qquad: '  ' };
function texGroup(s, i) { if (s[i] === '\\') { const m = /^\\([a-zA-Z]+|.)/.exec(s.slice(i)); if (m) return [m[0], i + m[0].length] } if (s[i] !== '{') return [s[i] || '', i + 1]; let d = 0, j = i; for (; j < s.length; j++) { if (s[j] === '{') d++; else if (s[j] === '}' && --d === 0) break } return [s.slice(i + 1, j), j + 1] }
function texHTML(t) {
  let o = '', i = 0;
  while (i < t.length) {
    const c = t[i];
    if (c === '\\') {
      const m = /^\\([a-zA-Z]+|[^a-zA-Z])/.exec(t.slice(i)); if (!m) { i++; continue } const w = m[1]; i += m[0].length;
      if (w === 'frac' || w === 'tfrac' || w === 'dfrac') { const [a, j] = texGroup(t, i); const [b, k] = texGroup(t, j); i = k; const A = texHTML(a), B = texHTML(b); o += (a.length > 1 && /[+\-−]/.test(a) ? '(' + A + ')' : A) + '/' + (b.length > 1 && /[+\-−\s]/.test(b) ? '(' + B + ')' : B) }
      else if (w === 'sqrt') { let n = ''; if (t[i] === '[') { const e = t.indexOf(']', i); n = t.slice(i + 1, e); i = e + 1 } const [a, j] = texGroup(t, i); i = j; o += (n ? '<sup>' + n + '</sup>' : '') + '√' + (a.length > 1 ? '(' + texHTML(a) + ')' : texHTML(a)) }
      else if (w === 'binom') { const [a, j] = texGroup(t, i); const [b, k] = texGroup(t, j); i = k; o += '<sup>' + texHTML(a) + '</sup>C<sub>' + texHTML(b) + '</sub>' }
      else if (w === 'mathbb') { const [a, j] = texGroup(t, i); i = j; o += ({ R: 'ℝ', N: 'ℕ', Z: 'ℤ' })[a] || a }
      else if (w === 'text' || w === 'mathrm' || w === 'textbf' || w === 'operatorname') { const [a, j] = texGroup(t, i); i = j; o += texHTML(a) }
      else if (w === 'begin' || w === 'end') { const [a, j] = texGroup(t, i); i = j; o += a === 'pmatrix' ? (w === 'begin' ? '(' : ')') : '' }
      else if (w === 'left' || w === 'right' || w === 'displaystyle' || w === ',' || w === ';' || w === '!' || w === ' ') { if (w === ',' || w === ';' || w === ' ') o += ' ' }
      else if (w === '\\') o += ', ';
      else if (TEXSYM[w]) o += TEXSYM[w];
      else if (/^[a-zA-Z]+$/.test(w)) o += w + (/[A-Za-z0-9(]/.test(t[i] || '') || t[i] === ' ' ? ' ' : ''); else o += w;
    } else if (c === '^' || c === '_') { const [a, j] = texGroup(t, i + 1); i = j; const tag = c === '^' ? 'sup' : 'sub'; o += `<${tag}>${texHTML(a)}</${tag}>` }
    else if (c === '{' || c === '}') i++;
    else if (c === '&') { o += ' '; i++ }
    else if (c === '-') { o += '−'; i++ }
    else { o += c === '<' ? '&lt;' : c === '>' ? '&gt;' : c; i++ }
  }
  return o;
}
function texToHTML(h) { return String(h || '').indexOf('$') < 0 ? h : String(h).replace(/\$\$([\s\S]+?)\$\$|\$((?:\\.|[^$\\])+)\$/g, (m, a, b) => texHTML(a || b)) }
window.texToHTML = texToHTML;
function htmlBlocks(html, base) {
  const out = []; let cur = [];
  const doc = new DOMParser().parseFromString('<div>' + texToHTML(html || '') + '</div>', 'text/html');
  const flush = () => { if (cur.length) out.push(Object.assign({ p: cur }, base || {})); cur = [] };
  const walk = (n, f) => {
    if (n.nodeType === 3) { const t = n.nodeValue.replace(/\s+/g, ' '); if (t) cur.push(R(t, f)); return }
    if (n.nodeType !== 1) return; const tag = n.tagName.toLowerCase();
    if (tag === 'br') { flush(); return }
    if (tag === 'svg') { flush(); out.push({ svg: n.outerHTML }); return }
    if (tag === 'table') { flush(); const rows = [...n.querySelectorAll('tr')].map(tr => [...tr.children].map(td => htmlBlocks(td.innerHTML, { size: 10 }))); out.push({ table: { rows, head: !!n.querySelector('th') } }); return }
    if (tag === 'li') { flush(); cur.push(R('• ')); [...n.childNodes].forEach(c => walk(c, f)); flush(); return }
    if (tag === 'p' || tag === 'div') { flush(); [...n.childNodes].forEach(c => walk(c, f)); flush(); return }
    const g = Object.assign({}, f); if (tag === 'b' || tag === 'strong') g.b = 1; if (tag === 'i' || tag === 'em') g.i = 1; if (tag === 'sub') g.sub = 1; if (tag === 'sup') g.sup = 1;
    [...n.childNodes].forEach(c => walk(c, g));
  };
  [...doc.body.firstChild.childNodes].forEach(c => walk(c, {})); flush();
  return out;
}
function cover(model, T, label) {
  const s = ST.set, C = COURSES[ST.course];
  model.push({ p: [R(s.school || '', { b: 1 })], align: 'center', size: 14, after: 6 });
  model.push({ p: [R((s.title || 'Practice test') + (label ? ' · ' + label : ''), { b: 1 })], align: 'center', size: 20, after: 6 });
  model.push({ p: [R(C.name + ' · practice paper')], align: 'center', size: 12, after: 14 });
  const info = [['Class', s.cls || ''], ['Date', s.date ? new Date(s.date).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' }) : ''], ['Time allowed', (s.mins || T.mins) + ' minutes'], ['Total marks', String(T.marks)]];
  model.push({ table: { rows: info.map(r => [[{ p: [R(r[0], { b: 1 })] }], [{ p: [R(r[1])] }]]), widths: [0.3, 0.7] } });
  model.push({ p: [R('')], after: 6 });
  model.push({ table: { rows: [[[{ p: [R('Name', { b: 1 })] }], [{ p: [R('')] }]], [[{ p: [R('Candidate number', { b: 1 })] }], [{ p: [R('')] }]]], widths: [0.3, 0.7], tall: true } });
  if (s.cover) {
    model.push({ p: [R('INSTRUCTIONS', { b: 1 })], before: 14, after: 4 });
    const ins = ['Answer all questions.'];
    if (T.M.length) ins.push('For each multiple-choice question there are four possible answers, A, B, C and D. Choose the one you think is correct and write its letter on the answer line.');
    if (T.S.length) ins.push('Write your answers to the structured questions in the spaces provided. Show your working in calculations and give units where needed.');
    if (C.booklet) ins.push('You may use a calculator. A copy of the Periodic Table and the data booklet may be needed.'); else ins.push('You may use a calculator. A copy of the Periodic Table may be needed.');
    if (s.instr) ins.push(s.instr);
    ins.forEach(t => model.push({ p: [R('• ' + t)], after: 2, indent: 284 }));
    model.push({ p: [R('INFORMATION', { b: 1 })], before: 10, after: 4 });
    [`The total mark for this paper is ${T.marks}.`, 'The number of marks for each question or part question is shown in brackets [ ].'].forEach(t => model.push({ p: [R('• ' + t)], after: 2, indent: 284 }));
    model.push({ p: [R('These questions were written by Learn with Yusuf for practice, in the style of Cambridge examinations. This is not an official Cambridge International paper.', { i: 1 })], size: 9, before: 18 });
  }
  model.push({ pb: 1, p: [] });
}
function qpModel(list, label) {
  const T = totals(list), model = []; cover(model, T, label);
  let n = 0;
  if (T.M.length) {
    if (T.S.length) model.push({ p: [R('Section A: multiple choice', { b: 1 })], size: 13, after: 8 });
    T.M.forEach(x => { n++;
      const st = htmlBlocks(x.stem, { keep: 1 }); if (st[0] && st[0].p) st[0].p.unshift(R(n + '   ', { b: 1 })); else model.push({ p: [R(n + '', { b: 1 })], keep: 1 });
      st.forEach(b => model.push(Object.assign(b, { keep: 1 })));
      if (x.table) model.push({ table: { head: true, keepRows: 1, rows: [[[{ p: [R('')] }], ...x.table.head.map(h => htmlBlocks(h, { bold: 1 }))], ...x.table.rows.map((r, k) => [[{ p: [R('ABCD'[k], { b: 1 })] }], ...r.map(c => htmlBlocks(c))])] } });
      else (x.opts || []).forEach((o, k) => { const b = htmlBlocks(o); const runs = [R('ABCD'[k] + '   ', { b: 1 }), ...((b[0] && b[0].p) || [])]; model.push({ p: runs, indent: 567, keep: 1, after: 2 }); b.slice(1).forEach(bb => model.push(bb)) });
      model.push({ p: [R('Answer: ……………')], align: 'right', after: 12 });
    });
    if (T.S.length) model.push({ pb: 1, p: [] });
  }
  if (T.S.length) {
    if (T.M.length) model.push({ p: [R('Section B: structured questions', { b: 1 })], size: 13, after: 8 });
    T.S.forEach(x => { n++;
      const st = htmlBlocks(x.stem, { keep: 1 }); if (st[0] && st[0].p) st[0].p.unshift(R(n + '   ', { b: 1 })); else model.push({ p: [R(n + '', { b: 1 })], keep: 1 });
      st.forEach(b => model.push(b));
      (x.parts || []).forEach(pt => { const b = htmlBlocks(pt.q); const first = b[0] && b[0].p ? b[0] : { p: [] }; if (!b[0] || !b[0].p) b.unshift(first);
        first.p.unshift(R(pt.p + '   ', { b: 1 })); first.before = 6; first.indent = 284;
        b.forEach((bb, i) => { if (i === b.length - 1 && bb.p) { bb.right = `[${pt.m}]` } if (bb.p && i) bb.indent = 284; model.push(bb) });
        if (ST.set.lines) for (let k = 0; k < Math.min(14, Math.max(2, pt.m * 2)); k++) model.push({ line: 1, p: [], indent: 284 });
      });
      model.push({ p: [R(`[Total: ${marksOf(x)}]`, { b: 1 })], align: 'right', after: 14 });
    });
  }
  model.push({ p: [R('End of paper', { i: 1 })], align: 'center', before: 12 });
  return model;
}
function msModel(list, label) {
  const T = totals(list), s = ST.set, model = [];
  model.push({ p: [R(s.school || '', { b: 1 })], align: 'center', size: 13 });
  model.push({ p: [R('Mark scheme: ' + (s.title || 'Practice test') + (label ? ' · ' + label : ''), { b: 1 })], align: 'center', size: 18, after: 4 });
  model.push({ p: [R(`${COURSES[ST.course].name} · ${T.marks} marks · ${s.mins || T.mins} minutes`)], align: 'center', after: 12 });
  const byCh = {}; list.forEach(x => { byCh[x.chapter] = byCh[x.chapter] || { n: 0, m: 0 }; byCh[x.chapter].n++; byCh[x.chapter].m += marksOf(x) });
  model.push({ p: [R('What this test covers', { b: 1 })], size: 12, after: 4 });
  model.push({ table: { head: true, widths: [0.62, 0.19, 0.19], rows: [[[{ p: [R('Chapter', { b: 1 })] }], [{ p: [R('Questions', { b: 1 })] }], [{ p: [R('Marks', { b: 1 })] }]], ...Object.keys(byCh).map(k => [[{ p: [R(k + '. ' + D.titles[k])] }], [{ p: [R(byCh[k].n)] }], [{ p: [R(byCh[k].m)] }]]), [[{ p: [R('Difficulty: ' + DIFFS.map(d => d + ' ' + list.filter(x => x.diff === d).length).join(', '), { i: 1 })] }], [{ p: [R(list.length, { b: 1 })] }], [{ p: [R(T.marks, { b: 1 })] }]]] } });
  model.push({ p: [R('Award one mark for each marking point unless the scheme says otherwise. Accept any wording with the same meaning, and allow error carried forward in calculations.', { i: 1 })], size: 10, before: 8, after: 10 });
  let n = 0;
  if (T.M.length) {
    model.push({ p: [R(T.S.length ? 'Section A: multiple choice' : 'Multiple-choice answers', { b: 1 })], size: 12, after: 4 });
    const head = [[{ p: [R('Q', { b: 1 })] }], [{ p: [R('Answer', { b: 1 })] }], [{ p: [R('What it tests', { b: 1 })] }], [{ p: [R('Why', { b: 1 })] }]];
    if (s.refs) head.push([{ p: [R('Based on', { b: 1 })] }]);
    model.push({ table: { head: true, widths: s.refs ? [0.06, 0.09, 0.27, 0.4, 0.18] : [0.07, 0.1, 0.33, 0.5], rows: [head, ...T.M.map(x => { n++; const r = [[{ p: [R(n)] }], [{ p: [R(x.a, { b: 1 })] }], htmlBlocks(x.skill || ''), htmlBlocks(x.exp || '', { size: 9 })]; if (s.refs) r.push([{ p: [R(x.ref || '', { size: 9 })] }]); return r })] } });
  }
  if (T.S.length) {
    model.push({ p: [R(T.M.length ? 'Section B: structured questions' : 'Structured questions', { b: 1 })], size: 12, before: 12, after: 4 });
    T.S.forEach(x => { n++;
      model.push({ p: [R(`Question ${n}`, { b: 1 }), R(`   ${x.skill ? x.skill.replace(/<[^>]+>/g, '') : ''}`, { i: 1 })], before: 8, after: 2, keep: 1 });
      const rows = [[[{ p: [R('Part', { b: 1 })] }], [{ p: [R('Marking points', { b: 1 })] }], [{ p: [R('Marks', { b: 1 })] }]]];
      (x.parts || []).forEach(pt => rows.push([[{ p: [R(pt.p, { b: 1 })] }], (pt.ms || []).flatMap(m => htmlBlocks(m).map((b, i) => (i === 0 && b.p ? (b.p.unshift(R('• ')), b) : b))), [{ p: [R(pt.m)] }]]));
      rows.push([[{ p: [R('')] }], [{ p: [R('Total', { b: 1 })] }], [{ p: [R(marksOf(x), { b: 1 })] }]]);
      model.push({ table: { head: true, widths: [0.1, 0.78, 0.12], rows } });
      if (x.mis) model.push({ p: [R('Common error: ', { b: 1 }), ...htmlBlocks(x.mis)[0] ? htmlBlocks(x.mis)[0].p : []], size: 10, before: 2 });
      if (s.refs && x.ref) model.push({ p: [R('Based on ' + x.ref, { i: 1 })], size: 9 });
    });
  }
  return model;
}

/* ---------- HTML (print) ---------- */
function runsHTML(runs) { return runs.map(r => { let t = esc(r.t); if (r.sub) t = `<sub>${t}</sub>`; if (r.sup) t = `<sup>${t}</sup>`; if (r.b) t = `<b>${t}</b>`; if (r.i) t = `<i>${t}</i>`; return r.size ? `<span style="font-size:${r.size}pt">${t}</span>` : t }).join('') }
function toHTML(model) {
  return model.map(b => {
    if (b.pb) return '<div class="tmp-pb"></div>';
    if (b.svg) return `<div class="tmp-fig">${b.svg}</div>`;
    if (b.line) return `<div class="tmp-line" style="margin-left:${(b.indent || 0) / 56.7}mm"></div>`;
    if (b.table) { const w = b.table.widths; return `<table class="tmp-t${b.table.tall ? ' tall' : ''}">${b.table.rows.map((r, i) => `<tr>${r.map((c, j) => `<${b.table.head && i === 0 ? 'th' : 'td'}${w ? ` style="width:${Math.round(w[j] * 100)}%"` : ''}>${toHTML(c)}</${b.table.head && i === 0 ? 'th' : 'td'}>`).join('')}</tr>`).join('')}</table>` }
    const st = [b.align ? `text-align:${b.align}` : '', b.size ? `font-size:${b.size}pt` : '', b.before ? `margin-top:${b.before}pt` : '', b.after != null ? `margin-bottom:${b.after}pt` : '', b.indent ? `margin-left:${b.indent / 56.7}mm` : ''].filter(Boolean).join(';');
    return `<p class="${b.keep ? 'tmp-keep' : ''}${b.right ? ' tmp-r' : ''}" style="${st}">${b.right ? '<span class="tmp-tx">' : ''}${b.bold ? '<b>' : ''}${runsHTML(b.p)}${b.bold ? '</b>' : ''}${b.right ? `</span><span class="tmp-m">${b.right}</span>` : ''}</p>`;
  }).join('');
}
function printModels(models, name) {
  let box = $('#tmprint'); if (!box) { box = document.createElement('div'); box.id = 'tmprint'; document.body.appendChild(box) }
  box.innerHTML = models.map((m, i) => `<div class="tmp-doc">${i ? '<div class="tmp-pb"></div>' : ''}${toHTML(m)}</div>`).join('');
  const old = document.title; document.title = name; document.body.classList.add('tmprint');
  const done = () => { document.body.classList.remove('tmprint'); document.title = old; window.removeEventListener('afterprint', done) };
  window.addEventListener('afterprint', done); setTimeout(() => { window.print(); setTimeout(done, 1500) }, 150);
}

/* ---------- DOCX ---------- */
const X = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const TW = 9638; // text width in twips (A4, 2 cm margins)
async function svgToPng(svg) {
  let s = svg.replace(/currentColor/g, '#000'); if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  const vb = (s.match(/viewBox="([\d.\s-]+)"/) || [])[1]; const [, , vw, vh] = vb ? vb.split(/\s+/).map(Number) : [0, 0, 600, 300];
  const sc = 2, W = Math.round(vw * sc), H = Math.round(vh * sc); s = s.replace('<svg', `<svg width="${W}" height="${H}"`);
  const img = new Image(); const url = URL.createObjectURL(new Blob([s], { type: 'image/svg+xml' }));
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = url });
  const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, W, H); g.drawImage(img, 0, 0); URL.revokeObjectURL(url);
  const b64 = c.toDataURL('image/png').split(',')[1]; const bin = atob(b64); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return { data: u, w: vw, h: vh };
}
function runXML(r, base) {
  const pr = [(r.b || base.bold) ? '<w:b/>' : '', r.i ? '<w:i/>' : '', r.sub ? '<w:vertAlign w:val="subscript"/>' : r.sup ? '<w:vertAlign w:val="superscript"/>' : '', (r.size || base.size) ? `<w:sz w:val="${(r.size || base.size) * 2}"/>` : ''].join('');
  return `<w:r>${pr ? `<w:rPr>${pr}</w:rPr>` : ''}<w:t xml:space="preserve">${X(r.t)}</w:t></w:r>`;
}
async function blocksXML(model, ctx, width) {
  let out = '';
  for (const b of model) {
    if (b.pb) { out += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>'; continue }
    if (b.svg) { const im = await svgToPng(b.svg); const id = 'rIdImg' + (ctx.media.length + 1); ctx.media.push({ id, name: 'image' + (ctx.media.length + 1) + '.png', data: im.data });
      const maxW = width / 1440 * 914400; let cx = im.w * 9525, cy = im.h * 9525; if (cx > maxW) { cy = cy * maxW / cx; cx = maxW } cx = Math.round(cx); cy = Math.round(cy); const n = ctx.media.length;
      out += `<w:p><w:pPr><w:jc w:val="center"/></w:pPr><w:r><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="Figure ${n}"/><a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:nvPicPr><pic:cNvPr id="${n}" name="image${n}.png"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="${id}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r></w:p>`; continue }
    if (b.table) { const t = b.table, ncol = Math.max(...t.rows.map(r => r.length)); const ws = (t.widths || Array(ncol).fill(1 / ncol)).map(f => Math.round(f * width));
      out += `<w:tbl><w:tblPr><w:tblW w:w="${width}" w:type="dxa"/><w:tblBorders>${['top', 'left', 'bottom', 'right', 'insideH', 'insideV'].map(s => `<w:${s} w:val="single" w:sz="4" w:space="0" w:color="808080"/>`).join('')}</w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="40" w:type="dxa"/><w:left w:w="90" w:type="dxa"/><w:bottom w:w="40" w:type="dxa"/><w:right w:w="90" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>${ws.map(w => `<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`;
      for (let i = 0; i < t.rows.length; i++) { const r = t.rows[i]; out += `<w:tr><w:trPr><w:cantSplit/>${t.head && i === 0 ? '<w:tblHeader/>' : ''}${t.tall ? '<w:trHeight w:val="560"/>' : ''}</w:trPr>`;
        const keepRow = t.keepRows && i < t.rows.length - 1;
        for (let j = 0; j < ncol; j++) { let c = r[j] || [{ p: [] }]; if (keepRow) c = c.map(bb => bb.p ? Object.assign({}, bb, { keep: 1 }) : bb); out += `<w:tc><w:tcPr><w:tcW w:w="${ws[j]}" w:type="dxa"/>${t.head && i === 0 ? '<w:shd w:val="clear" w:color="auto" w:fill="E8EEF6"/>' : ''}</w:tcPr>${(await blocksXML(c.length ? c : [{ p: [] }], ctx, ws[j] - 180)) || '<w:p/>'}</w:tc>` }
        out += '</w:tr>' }
      out += '</w:tbl><w:p><w:pPr><w:spacing w:after="60"/></w:pPr></w:p>'; continue }
    const pPr = [b.keep ? '<w:keepNext/>' : '', b.line ? '<w:pBdr><w:bottom w:val="dotted" w:sz="6" w:space="1" w:color="808080"/><w:between w:val="dotted" w:sz="6" w:space="1" w:color="808080"/></w:pBdr>' : '', b.right ? `<w:tabs><w:tab w:val="right" w:pos="${width}"/></w:tabs>` : '',
      `<w:spacing w:before="${(b.before || 0) * 20}" w:after="${(b.after != null ? b.after : (b.line ? 0 : 4)) * 20}"${b.line ? ' w:line="400" w:lineRule="exact"' : ''}/>`, b.indent ? `<w:ind w:left="${b.indent}"/>` : '', b.align ? `<w:jc w:val="${b.align === 'right' ? 'right' : b.align === 'center' ? 'center' : 'left'}"/>` : ''].join('');
    out += `<w:p><w:pPr>${pPr}</w:pPr>${(b.p || []).map(r => runXML(r, b)).join('')}${b.right ? `<w:r><w:tab/></w:r>${runXML(R(b.right, { b: 1 }), b)}` : ''}</w:p>`;
  }
  return out;
}
async function docx(model, title) {
  const ctx = { media: [] }; const body = await blocksXML(model, ctx, TW);
  const NS = 'xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"';
  const doc = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document ${NS}><w:body>${body}<w:sectPr><w:footerReference w:type="default" r:id="rIdFtr"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
  const ftr = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr ${NS}><w:p><w:pPr><w:tabs><w:tab w:val="right" w:pos="${TW}"/></w:tabs></w:pPr><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t xml:space="preserve">${X(title)}</w:t></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:tab/><w:t xml:space="preserve">Page </w:t></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:instrText xml:space="preserve"> PAGE </w:instrText></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="separate"/></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:t>1</w:t></w:r><w:r><w:rPr><w:sz w:val="16"/></w:rPr><w:fldChar w:fldCharType="end"/></w:r></w:p></w:ftr>`;
  const styles = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Arial" w:hAnsi="Arial" w:eastAsia="Arial" w:cs="Arial"/><w:sz w:val="22"/><w:szCs w:val="22"/><w:lang w:val="en-GB"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="80" w:line="264" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style></w:styles>`;
  const rels = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rIdSty" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rIdFtr" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/>${ctx.media.map(m => `<Relationship Id="${m.id}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/${m.name}"/>`).join('')}</Relationships>`;
  const ct = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>`;
  const root = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>`;
  const core = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>${X(title)}</dc:title><dc:creator>Learn with Yusuf</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">${new Date().toISOString().slice(0, 19)}Z</dcterms:created></cp:coreProperties>`;
  const enc = s => new TextEncoder().encode(s);
  return zip([['[Content_Types].xml', enc(ct)], ['_rels/.rels', enc(root)], ['docProps/core.xml', enc(core)], ['word/document.xml', enc(doc)], ['word/styles.xml', enc(styles)], ['word/footer1.xml', enc(ftr)], ['word/_rels/document.xml.rels', enc(rels)], ...ctx.media.map(m => ['word/media/' + m.name, m.data])]);
}
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0 } return t })();
function crc32(u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 }
function zip(files) {   // stored (uncompressed) ZIP: Word opens it directly
  const parts = [], cen = []; let off = 0;
  for (const [name, data] of files) {
    const nm = new TextEncoder().encode(name), crc = crc32(data);
    const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
    parts.push(new Uint8Array(h.buffer), nm, data);
    const c = new DataView(new ArrayBuffer(46)); c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true); c.setUint16(28, nm.length, true); c.setUint32(42, off, true);
    cen.push(new Uint8Array(c.buffer), nm); off += 30 + nm.length + data.length;
  }
  const size = cen.reduce((p, a) => p + a.length, 0); const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, size, true); e.setUint32(16, off, true);
  return new Blob([...parts, ...cen, new Uint8Array(e.buffer)], { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' });
}
function download(blob, name) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove() }, 2000) }

/* ---------- outputs ---------- */
function versionB(list) { const T = totals(list); return [...shuffle(T.M), ...shuffle(T.S)] }
async function output(k) {
  const L = chosen(); if (!L.length) return alertBox('Add some questions first.');
  const base = (ST.set.title || 'Practice test').replace(/[\\/:*?"<>|]+/g, '').trim() || 'Practice test';
  if (k === 'qp-pdf') printModels([qpModel(L)], base);
  else if (k === 'ms-pdf') printModels([msModel(L)], base + ' - mark scheme');
  else if (k === 'qp-doc') download(await docx(qpModel(L), base), base + '.docx');
  else if (k === 'ms-doc') download(await docx(msModel(L), base + ' - mark scheme'), base + ' - mark scheme.docx');
  else if (k === 'vb-pdf') { const B = versionB(L); printModels([qpModel(B, 'Version B'), msModel(B, 'Version B')], base + ' - version B') }
  else if (k === 'vb-doc') { const B = versionB(L); download(await docx(qpModel(B, 'Version B'), base + ' - version B'), base + ' - version B.docx'); setTimeout(async () => download(await docx(msModel(B, 'Version B'), base + ' - version B mark scheme'), base + ' - version B mark scheme.docx'), 700) }
  markUsed();
}

const CSS = `.tm-chips{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center}.tm-chip{display:inline-flex;gap:6px;align-items:center;font-weight:400;margin:0}.tm-chip input,.tm-ch input,.sc-form .tm-chip input{width:auto!important;flex:none;margin:0}
.tm-chs{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:4px 14px;margin:6px 0}.tm-ch{display:flex;gap:8px;align-items:flex-start;font-weight:400;margin:0;padding:4px 6px;border-radius:8px}.tm-ch:hover{background:var(--soft,#f1f5fb)}.tm-ch span:nth-child(2){flex:1}
.tm-list{padding-left:1.4em}.tm-item{margin:8px 0;padding:8px 10px;border:1px solid var(--line,#dde3ee);border-radius:10px}.tm-ih{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.tm-skill{flex:1;min-width:180px}.tm-btns{display:flex;gap:4px}.tm-btns .btn{padding:2px 9px;min-width:0}
.tm-prev{padding:6px 0 0;font-size:.95em}.tm-prev table{margin:6px 0}.tm-easy{background:#e3f5e8;color:#1c6b34}.tm-medium{background:#fff3d6;color:#7a5200}.tm-hard{background:#fde4e1;color:#9b2c20}
.tm-sum{display:flex;flex-direction:column;gap:6px;margin:4px 0 8px}.tm-sum .pill{margin:2px 2px}.tm-out{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:14px}.tm-out .btn{margin-top:6px}
.tm-browse{margin-top:12px;border-top:1px solid var(--line,#dde3ee);padding-top:10px}.tm-browse input[type=search]{width:100%}.tm-blist{list-style:none;padding:0;max-height:480px;overflow:auto}.tm-blist li{padding:6px 4px;border-bottom:1px solid var(--line,#eef1f6)}.tm-blist label{font-weight:400;margin:0}
.tm-saved{padding-left:1.2em}.tm-saved li{margin:6px 0}
.tm-alert{position:fixed;left:50%;bottom:24px;transform:translate(-50%,40px);background:#1f2a3c;color:#fff;padding:10px 16px;border-radius:10px;opacity:0;transition:.25s;z-index:99;max-width:90vw}.tm-alert.show{opacity:1;transform:translate(-50%,0)}
#tmprint{display:none}
@media print{body.tmprint>*:not(#tmprint){display:none!important}body.tmprint #tmprint{display:block}body.tmprint{background:#fff!important}
#tmprint{font:11pt/1.45 Arial,Helvetica,sans-serif;color:#000}#tmprint p{margin:0 0 3pt}#tmprint .tmp-keep{break-after:avoid}#tmprint .tmp-r{display:flex;gap:8pt;align-items:flex-start}#tmprint .tmp-tx{flex:1}#tmprint .tmp-r .tmp-m{margin-left:auto;font-weight:700;white-space:nowrap}
#tmprint .tmp-pb{break-after:page}#tmprint .tmp-line{border-bottom:1px dotted #777;height:9mm}#tmprint table.tmp-t{border-collapse:collapse;width:100%;margin:4pt 0 8pt;break-inside:avoid}#tmprint .tmp-t th,#tmprint .tmp-t td{border:1px solid #888;padding:3pt 5pt;vertical-align:top;text-align:left}#tmprint .tmp-t th{background:#e8eef6;-webkit-print-color-adjust:exact;print-color-adjust:exact}#tmprint .tmp-t.tall td{height:10mm}
#tmprint .tmp-fig{text-align:center;margin:4pt 0}#tmprint .tmp-fig svg{max-width:100%;height:auto;max-height:80mm;color:#000}
@page{size:A4;margin:16mm 18mm}}`;
const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
window.CYT = { open, loadCourse, _model: { qpModel, msModel, docx, chosen, ST: () => ST } };
})();
