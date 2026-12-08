/* Learn with Yusuf – school system: classes, teachers, students, assignments.
   Data lives in Firebase (Auth + Firestore). Firestore keeps a local copy, so pages that were opened online keep working offline
   and changes made offline are sent when the device reconnects. Passwords are handled by Firebase Auth, never stored in site files. */
(function () {
'use strict';
/* ---- Firebase project settings (public by design: they identify the project; access is controlled by the Firestore rules) ---- */
const FB_CONFIG = {
  apiKey: "AIzaSyALWSIjWKW3yS5mVsd1kArueAu46ni9e7c",
  authDomain: "chemistrywithyusuf.firebaseapp.com",
  projectId: "chemistrywithyusuf",
  storageBucket: "chemistrywithyusuf.firebasestorage.app",
  messagingSenderId: "718150387192",
  appId: "1:718150387192:web:cca4335eeb3ee7b912820d"
};
const DOMAIN = 'users.chemistrywithyusuf.github.io';           // login emails are username@DOMAIN (no real mailbox needed)
const ADMIN_USER = 'admin';
const DEFAULT_CLASS = { name: '26/27 AS LEVEL CHEMISTS', course: '9701' };
const COURSE_NAME = { '9701': 'AS Level Chemistry (9701)', '0620': 'IGCSE Chemistry (0620)', 'a2': 'A Level Chemistry (9701)', '9990': 'AS Level Psychology (9990)', '9709': 'AS Level Mathematics (9709)', '9709a': 'A Level Mathematics (9709)', '0580': 'IGCSE Mathematics (0580)', '9990a': 'A Level Psychology (9990)', '0266': 'IGCSE Psychology (0266)' };
const CONTENT = [['0620', 'IGCSE Chemistry'], ['9701', 'AS Chemistry'], ['a2', 'A Level Chemistry'], ['9990', 'AS Psychology'], ['9709', 'AS Mathematics'], ['9709a', 'A Level Mathematics'], ['0580', 'IGCSE Mathematics'], ['9990a', 'A Level Psychology'], ['0266', 'IGCSE Psychology']];
const cLabel = c => (CONTENT.find(x => x[0] === c) || [0, c])[1];
const PAGE_COURSE = /maths-igcse\.html/i.test(location.pathname) ? '0580' : /psych-igcse\.html/i.test(location.pathname) ? '0266' : /psych-a2\.html/i.test(location.pathname) ? '9990a' : /igcse\.html/i.test(location.pathname) ? '0620' : /alevel\.html/i.test(location.pathname) ? 'a2' : /psych-as\.html/i.test(location.pathname) ? '9990' : /maths-as\.html/i.test(location.pathname) ? '9709' : /maths-a2\.html/i.test(location.pathname) ? '9709a' : '9701';
const PAGE_FOR = { '9701': 'index.html', '0620': 'igcse.html', 'a2': 'alevel.html', '9990': 'psych-as.html', '9709': 'maths-as.html', '9709a': 'maths-a2.html', '0580': 'maths-igcse.html', '9990a': 'psych-a2.html', '0266': 'psych-igcse.html' };

const $ = s => document.querySelector(s);
const G = new Proxy({}, { get: (_, k) => window.CYG ? window.CYG[k] : undefined });
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const app = () => document.getElementById('app');
let F = null, auth = null, db = null, ready = null, ME = null; // ME = users/{uid} doc of the signed-in Firebase user
const enabled = () => !!(FB_CONFIG && window.FBSDK);

function init() {
  if (ready) return ready;
  ready = (async () => {
    if (!enabled()) return false;
    F = Object.assign({}, window.FBSDK);
    // every school record is labelled with its subject, ready for a shared academy database later
    const TAG = ['users', 'classes', 'assignments', 'submissions', 'boards', 'progress'];
    const tag = (ref, data) => { const c = String((ref && (ref.path || ref.c)) || '').split('/')[0]; return TAG.includes(c) && data && typeof data === 'object' && !('subject' in data) ? { ...data, subject: window.SUBJECT || 'chemistry' } : data };
    F.addDoc = (ref, data) => window.FBSDK.addDoc(ref, tag(ref, data));
    F.setDoc = (ref, data, ...o) => window.FBSDK.setDoc(ref, tag(ref, data), ...o);
    const fa = F.initializeApp(FB_CONFIG);
    try { auth = F.initializeAuth(fa, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] }) } catch (e) { auth = F.getAuth(fa) }
    try { db = F.initializeFirestore(fa, { localCache: F.persistentLocalCache({ tabManager: F.persistentMultipleTabManager() }) }) } catch (e) { db = F.initializeFirestore(fa, {}) }
    await new Promise(res => { const un = F.onAuthStateChanged(auth, () => { un(); res() }) });
    if (auth.currentUser) await loadMe();
    return true;
  })().catch(e => { console.warn('school init', e); return false });
  return ready;
}
const d = (...p) => F.doc(db, ...p);
const col = n => F.collection(db, n);
async function get(...p) { const s = await F.getDoc(d(...p)); return s.exists() ? { id: s.id, ...s.data() } : null }
async function list(q) { const s = await F.getDocs(q); return s.docs.map(x => ({ id: x.id, ...x.data() })) }
async function loadMe() { if (!auth.currentUser) { ME = null; return null } ME = await get('users', auth.currentUser.uid).catch(() => null); return ME }

/* ---- usernames and passwords ---- */
const slugName = n => String(n).trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '').slice(0, 30) || 'user';
async function freeUsername(name) { const base = slugName(name); for (let i = 0; i < 200; i++) { const u = i ? base + (i + 1) : base; if (!(await get('usernames', u))) return u } throw new Error('No free username') }
const WORDS = ['Neon', 'Argon', 'Boron', 'Ozone', 'Ester', 'Alkyl', 'Ionic', 'Redox', 'Atom', 'Mole', 'Lithium', 'Carbon', 'Sodium', 'Helium', 'Nitro', 'Proton', 'Quartz', 'Silica', 'Zinc', 'Cobalt'];
function genPassword() { const r = new Uint32Array(2); crypto.getRandomValues(r); return WORDS[r[0] % WORDS.length] + '-' + String(1000 + r[1] % 9000) }
const emailOf = (u, v) => `${u}${v ? '.' + v : ''}@${DOMAIN}`;

/* Create a Firebase login without signing the current user out: use a short-lived second app. */
async function makeLogin(email, password) {
  const tmp = F.initializeApp(FB_CONFIG, 'creator-' + Date.now());
  try { const a2 = F.initializeAuth(tmp, { persistence: F.inMemoryPersistence }); const c = await F.createUserWithEmailAndPassword(a2, email, password); const uid = c.user.uid; await F.signOut(a2); return uid }
  finally { try { await F.deleteApp(tmp) } catch (e) { } }
}

/* ---- photos: resized to a small square JPEG so it fits inside the user's record ---- */
function photoFrom(file, size = 192) {
  return new Promise((res, rej) => {
    if (!file) return res(null);
    if (!/^image\//.test(file.type)) return rej(new Error('Please choose an image file.'));
    const img = new Image(); const url = URL.createObjectURL(file);
    img.onload = () => { const c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d'); const s = Math.min(img.width, img.height);
      x.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .72)) };
    img.onerror = () => { URL.revokeObjectURL(url); rej(new Error('That image could not be read.')) }; img.src = url;
  });
}
const avatar = (u, sz = 40) => u && u.photo ? `<img class="sc-av" src="${u.photo}" alt="" width="${sz}" height="${sz}">` : `<span class="sc-av sc-ini" style="width:${sz}px;height:${sz}px">${esc(String(u && u.name || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase())}</span>`;

/* ---- sign-in hook (called by the site's sign-in form) ---- */
async function login(u, p, legacy) {
  let name = u.trim().toLowerCase(); if (name === 'musty') name = ADMIN_USER; // the admin's old username still works
  if (await init()) {
    let rec = null; try { rec = await Promise.race([get('usernames', name), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 6000))]) } catch (e) { }
    if (rec) {
      if (rec.disabled) return { err: 'blocked' };
      try { await F.signInWithEmailAndPassword(auth, rec.email, p) } catch (e) { const c = e.code || ''; return { err: /network/.test(c) ? 'net' : /too-many/.test(c) ? 'many' : 'badpw' } }
      await loadMe(); if (!ME) return { err: 'nouser' }; if (ME.disabled) { await F.signOut(auth); return { err: 'blocked' } }
      return { role: ME.role, name: ME.name, extra: sessionExtra(ME) };
    }
    return { err: 'nouser' };
  }
  return { err: 'net' };
}
const PW_EPOCH = '2026-12-01T12:45:00Z'; // admin must set a new password after this time
function sessionExtra(m) { return { mustPw: m.role === 'admin' && !(m.pwSetAt && m.pwSetAt >= PW_EPOCH), fb: true, uid: m.id, sid: m.sid || m.id, uname: m.username, classId: m.classId || null, classIds: m.classIds || [], course: m.course || null, content: Array.isArray(m.content) ? m.content : null, courses: m.courses || null, photo: m.photo || null } }
async function logout() { try { if (await init()) await F.signOut(auth) } catch (e) { } ME = null }

/* Keep the saved session in step with the latest record (class or course may have changed). */
async function refresh() {
  const S = G.S; if (!S || !S.fb || !(await init())) return;
  if (!auth.currentUser) return; await loadMe(); if (!ME) return;
  Object.assign(S, sessionExtra(ME), { u: ME.name, r: ME.role }); localStorage.setItem('cy-session', JSON.stringify(S));
  if (ME.disabled) { localStorage.removeItem('cy-session'); location.reload(); return }
  if (S.mustPw && location.hash !== '#change-password') location.replace('#change-password');
}
/* Students and teachers see only the course(s) of their class(es). */
function allowedCourses() { const S = G.S; if (!S || !S.fb || S.r === 'admin') return null;
  if (Array.isArray(S.content) && S.content.length) return S.content;
  if (S.r === 'student') return S.course ? [S.course] : null; return S.courses && S.courses.length ? S.courses : null }
function redirect() { const S = G.S; if (S && S.mustPw) return false; const a = allowedCourses(); if (!a) return false;
  const h = (location.hash || '#home').slice(1); if (/^(school|tasks|task-|change-password|subjects)/.test(h)) return false;
  if (!a.includes(PAGE_COURSE)) { const c = ['9701', '0620', 'a2', '9990', '9709', '9709a', '0580', '9990a', '0266'].find(x => a.includes(x)); if (c) { location.replace(PAGE_FOR[c] + '#home'); return true } }
  return false }
function restrictUI() {
  const a = allowedCourses(); const cs = document.getElementById('coursesel');
  if (cs) [...cs.options].forEach(o => { const c = o.value; const off = !!(a && !a.includes(c)); o.disabled = off || o.dataset.soon === '1'; o.hidden = false; o.textContent = o.textContent.replace(/ \(not assigned\)$/, '') + (off ? ' (not assigned)' : '') });
  if (a) document.querySelectorAll('.course-card').forEach(cc => { const h = cc.getAttribute('href') || ''; const c = cc.dataset.course || (cc.classList.contains('igcse') ? '0620' : cc.classList.contains('alevel') ? 'a2' : '9701'); if (!a.includes(c)) { cc.style.opacity = '.4'; cc.style.pointerEvents = 'none'; cc.setAttribute('aria-disabled', 'true'); cc.tabIndex = -1 } });
}

/* ---- navigation ---- */
function nav(NAV, S) {
  if (!S) return;
  if (S.r === 'admin' && !S.view) NAV.admin.splice(1, 0, ['school', 'School'], ['school-tasks', 'Assignments'], ['testmaker', 'Test maker']);
  const r = S.r === 'admin' && S.view ? S.view : S.r;
  if (r === 'teacher' && S.fb) NAV.teacher.splice(1, 0, ['school', 'My classes'], ['school-tasks', 'Assignments'], ['testmaker', 'Test maker']);
  if (r === 'student' && S.fb) NAV.student.splice(1, 0, ['tasks', 'Assignments']);
}

/* ---- router hook: returns true if it handled the page ---- */
async function route(h, R) {
  const S = G.S;
  if (S && S.mustPw && h !== 'change-password') { location.replace('#change-password'); return true }
  if (h === 'change-password') { await changePassword(); return true }
  if (!/^(school|school-tasks|tasks|task-|testmaker)/.test(h)) { setTimeout(restrictUI, 0); if (h === 'home') setTimeout(homeWidget, 0); return false }
  const el = app();
  if (!enabled()) { el.innerHTML = notConfigured(); return true }
  el.innerHTML = '<p class="muted">Loading…</p>';
  if (!(await init())) { el.innerHTML = `<div class="card"><h2>School system unavailable</h2><p>The school system could not start. Check your internet connection and reload.</p></div>`; return true }
  try {
    if (S.r === 'admin' && !S.view && !(auth.currentUser && ME && ME.role === 'admin')) { await adminConnect(); return true }
    if (h === 'testmaker') { if ((R === 'admin' || R === 'teacher') && window.CYT) { window.PAGE_COURSE_TM = PAGE_COURSE; await window.CYT.open({ classes: async () => (await myClassesFor()).myCs, assign: rec => F.addDoc(col('assignments'), Object.assign(rec, { createdBy: ME.id, createdByName: ME.name, createdAt: F.serverTimestamp() })) }) } else location.hash = '#home' }
    else if (h === 'school') { if (R === 'admin') await adminSchool(); else if (R === 'teacher') await teacherSchool(); else location.hash = '#tasks' }
    else if (h === 'school-tasks') { if (R === 'admin' || R === 'teacher') await tasksManage(); else location.hash = '#tasks' }
    else if (h === 'tasks') await myTasks();
    else if (h.startsWith('task-')) await doTask(h.slice(5));
  } catch (e) { console.error(e); el.innerHTML = `<div class="card"><h2>Something went wrong</h2><p>${esc(e.message || e)}</p><p class="small muted">If you are offline, reconnect and try again.</p></div>` }
  return true;
}
function notConfigured() { return `<div class="card"><h1 style="margin-top:0">School system</h1><p>The online school system (classes, teacher and student accounts, assignments) is ready but not yet connected to its Firebase project.</p><p class="muted">Once the project details are added to the site, this page will let you manage classes, teachers and students.</p></div>` }

/* ---- admin: connect the admin's Firebase account (first time on each device) ---- */
async function adminConnect() {
  const exists = !!(await get('usernames', ADMIN_USER).catch(() => null));
  app().innerHTML = `<div class="card sc-narrow"><h1 style="margin-top:0">${exists ? 'Sign in to the school system' : 'Set up your admin account'}</h1>
   <p>${exists ? 'Enter your school-system admin password to manage classes, teachers and students on this device.' : 'This is a one-time step. Choose a strong password for the school-system admin account (username <b>admin</b>). You will use it to manage classes, teachers and students.'}</p>
   <label for="ac-p">Admin password</label><input type="password" id="ac-p" autocomplete="${exists ? 'current-password' : 'new-password'}" minlength="8">
   ${exists ? '' : '<label for="ac-p2">Type it again</label><input type="password" id="ac-p2" autocomplete="new-password">'}
   <div id="ac-e" class="err hide" role="alert"></div><button class="btn y" id="ac-go" style="margin-top:12px">${exists ? 'Sign in' : 'Create admin account'}</button></div>`;
  $('#ac-go').onclick = async () => {
    const p = $('#ac-p').value, er = $('#ac-e'); er.classList.add('hide');
    const fail = m => { er.textContent = m; er.classList.remove('hide') };
    if (p.length < 8) return fail('Use at least 8 characters.');
    try {
      if (exists) { await F.signInWithEmailAndPassword(auth, emailOf(ADMIN_USER), p) }
      else {
        if (p !== $('#ac-p2').value) return fail('The two passwords do not match.');
        const c = await F.createUserWithEmailAndPassword(auth, emailOf(ADMIN_USER), p);
        const S = G.S;
        await F.setDoc(d('users', c.user.uid), { name: 'Yusuf Al-mustapha Muhammad', username: ADMIN_USER, role: 'admin', sid: c.user.uid, pwSetAt: new Date().toISOString(), createdAt: F.serverTimestamp() });
        await F.setDoc(d('usernames', ADMIN_USER), { email: emailOf(ADMIN_USER), uid: c.user.uid });
      }
      await loadMe(); const S = G.S; Object.assign(S, sessionExtra(ME)); localStorage.setItem('cy-session', JSON.stringify(S)); location.hash = '#school'; G.route();
    } catch (e) { fail(/wrong-password|invalid-credential/.test(e.code) ? 'That password is not right.' : /email-already/.test(e.code) ? 'An admin account already exists. Reload and sign in instead.' : (e.message || 'Could not connect.')) }
  };
}

/* ---- shared data helpers ---- */
async function classes() { const c = await list(F.query(col('classes'), F.orderBy('name'))); if (ME && (ME.role === 'teacher' || ME.role === 'admin')) ME.classIds = [...new Set([...(ME.classIds || []), ...c.filter(x => (x.teacherIds || []).includes(ME.id)).map(x => x.id)])]; return c }
async function ensureDefaultClass(cs) { if (!cs.some(c => c.name === DEFAULT_CLASS.name)) { const r = await F.addDoc(col('classes'), { ...DEFAULT_CLASS, teacherIds: [], createdAt: F.serverTimestamp() }); cs.push({ id: r.id, ...DEFAULT_CLASS, teacherIds: [] }); cs.sort((a, b) => a.name.localeCompare(b.name)) } return cs }
async function people(R) {
  if (R === 'admin') return list(F.query(col('users')));
  if (!ME._clsLoaded) { await classes(); ME._clsLoaded = true }
  const mine = ME.classIds || []; const out = {};
  for (const c of mine) { try { (await list(F.query(col('users'), F.where('classId', '==', c)))).forEach(u => out[u.id] = u) } catch (e) { console.warn('class list', c, e.code || e) } }
  (await list(F.query(col('users'), F.where('createdBy', '==', ME.id)))).forEach(u => out[u.id] = u);
  return Object.values(out);
}
const courseOfClass = (cs, id) => (cs.find(c => c.id === id) || {}).course || null;
const fmtDate = t => { if (!t) return ''; const x = t.toDate ? t.toDate() : new Date(t); return x.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) };

/* ---- add a person (admin: teacher or student; teacher: student) ---- */
function addForm(R, cs) {
  const myCs = R === 'admin' ? cs : cs.filter(c => (ME.classIds || []).includes(c.id));
  return `<div class="card"><h2 style="margin-top:0">Add ${R === 'admin' ? 'a teacher or student' : 'a student'}</h2>
  <div class="sc-form">${R === 'admin' ? `<div><label for="ap-r">Role</label><select id="ap-r"><option value="student">Student</option><option value="teacher">Teacher</option></select></div>` : ''}
   <div><label for="ap-n">Full name</label><input id="ap-n" autocomplete="off" placeholder="e.g. Aisha Bello"><span class="small muted" id="ap-u"></span></div>
   <div id="ap-cw"><label for="ap-c">Class</label><select id="ap-c"><option value="">No class yet</option>${myCs.map(c => `<option value="${c.id}">${esc(c.name)} · ${cLabel(c.course)}</option>`).join('')}</select></div>
   <div><span class="lbl">Content they can see</span><div class="sc-chips" id="ap-ct">${CONTENT.filter(c => myContent().includes(c[0])).map(([k, t]) => `<label class="sc-chip"><input type="checkbox" value="${k}"> ${t}</label>`).join('')}</div></div>
   <div><label for="ap-ph">Photo (optional)</label><input type="file" id="ap-ph" accept="image/*" capture="user"><span id="ap-pv"></span></div>
   ${R === 'admin' ? `<div><label for="ap-pw">Password</label><input id="ap-pw" placeholder="Leave blank to generate one" autocomplete="off"></div>` : ''}</div>
  <div id="ap-e" class="err hide" role="alert"></div><button class="btn y" id="ap-go">Create account</button><div id="ap-out"></div></div>`;
}
function wireAdd(R, cs, after) {
  let photo = null;
  const role = () => R === 'admin' ? $('#ap-r').value : 'student';
  const syncRole = () => { const w = $('#ap-cw'); if (w) w.style.display = role() === 'teacher' ? 'none' : '' };
  if ($('#ap-r')) $('#ap-r').onchange = syncRole;
  if ($('#ap-c')) $('#ap-c').onchange = () => { const cc = courseOfClass(cs, $('#ap-c').value); app().querySelectorAll('#ap-ct input').forEach(x => { if (x.value === cc) x.checked = true }) };
  let t; $('#ap-n').oninput = () => { clearTimeout(t); const v = $('#ap-n').value; t = setTimeout(() => { $('#ap-u').textContent = v.trim() ? 'Username will be: ' + slugName(v) : '' }, 200) };
  $('#ap-ph').onchange = async e => { try { photo = await photoFrom(e.target.files[0]); $('#ap-pv').innerHTML = photo ? `<img class="sc-av" src="${photo}" width="56" height="56" alt="Photo preview">` : '' } catch (x) { photo = null; $('#ap-pv').textContent = x.message } };
  $('#ap-go').onclick = async () => {
    const er = $('#ap-e'); er.classList.add('hide'); const name = $('#ap-n').value.trim().replace(/\s+/g, ' ');
    if (name.length < 2) { er.textContent = 'Enter the person’s full name.'; er.classList.remove('hide'); return }
    if (!navigator.onLine) { er.textContent = 'You are offline. New accounts can only be created with an internet connection.'; er.classList.remove('hide'); return }
    const go = $('#ap-go'); go.disabled = true; go.textContent = 'Creating…';
    try {
      const r = role(); const classId = r === 'student' ? ($('#ap-c').value || null) : null;
      const pw = (R === 'admin' && $('#ap-pw').value.trim()) || genPassword(); if (pw.length < 6) throw new Error('Passwords need at least 6 characters.');
      const username = await freeUsername(name); const email = emailOf(username);
      const uid = await makeLogin(email, pw);
      const content = [...app().querySelectorAll('#ap-ct input:checked')].map(x => x.value); const cc0 = classId ? courseOfClass(cs, classId) : null; if (cc0 && !content.includes(cc0) && myContent().includes(cc0)) content.push(cc0);
      const rec = { name, username, role: r, sid: uid, content, photo: photo || null, classId, course: classId ? courseOfClass(cs, classId) : null, createdBy: ME.id, createdByName: ME.name, createdAt: F.serverTimestamp() };
      if (r === 'teacher') { rec.classIds = []; rec.courses = []; delete rec.classId; delete rec.course }
      await F.setDoc(d('users', uid), rec);
      await F.setDoc(d('usernames', username), { email, uid });
      await F.setDoc(d('secrets', uid), { username, password: pw, name, classId, createdBy: ME.id, createdAt: F.serverTimestamp() });
      const card = loginCard({ name, username, password: pw, photo, role: r, content, className: classId ? (cs.find(c => c.id === classId) || {}).name : '' });
      if (after) { await after(card); return }
      $('#ap-out').innerHTML = card;
    } catch (e) { er.textContent = e.message || 'The account could not be created.'; er.classList.remove('hide') }
    go.disabled = false; go.textContent = 'Create account';
  };
  syncRole();
}
function showCard(card) { if (!card) return; const o = $('#ap-out'); if (o) { o.innerHTML = '<p class="sc-ok" style="margin:14px 0 0">Account created ✓ Give these details to the person (or print them):</p>' + card; o.scrollIntoView({ block: 'center' }) } }
function loginCard(x) { return `<div class="sc-cred" id="cred-${esc(x.username)}">${avatar(x, 56)}<div><b>${esc(x.name)}</b><span class="small muted">${x.role === 'teacher' ? 'Teacher' : 'Student'}${x.className ? ' · ' + esc(x.className) : ''}${x.content && x.content.length ? ' · ' + x.content.map(cLabel).join(', ') : ''}</span>
  <div class="sc-kv"><span>Username</span><code>${esc(x.username)}</code><span>Password</span><code>${esc(x.password)}</code></div>
  <span class="small muted">Sign in at chemistrywithyusuf.github.io. Ask them to change the password after signing in.</span></div><button class="btn alt sm" onclick="(w=>{w.document.write('<title>Login</title><body style=\\'font-family:sans-serif;padding:30px\\'>'+this.parentElement.innerHTML.replace(/<button[\\s\\S]*?<\\/button>/,'')+'</body>');w.print()})(window.open(''))">Print</button></div>` }

/* ---- admin school page ---- */
async function adminSchool(card) {
  let cs = await ensureDefaultClass(await classes()); const ps = await people('admin');
  const T = ps.filter(p => p.role === 'teacher' && !p.replacedBy), St = ps.filter(p => p.role === 'student' && !p.replacedBy);
  const tName = id => id === ME.id ? 'You' : ((T.find(t => t.id === id) || {}).name || '—');
  app().innerHTML = `<h1>School</h1><div class="sc-stats"><div><b>${cs.length}</b>classes</div><div><b>${T.length}</b>teachers</div><div><b>${St.length}</b>students</div><div><b>${St.filter(s => !s.classId).length}</b>students without a class</div></div>
  <div class="card"><h2 style="margin-top:0">Classes</h2><div class="sc-form"><div><label for="nc-n">New class name</label><input id="nc-n" placeholder="e.g. 26/27 IGCSE Year 10"></div><div><label for="nc-c">Course</label><select id="nc-c"><option value="9701">AS Level Chemistry (9701)</option><option value="0620">IGCSE Chemistry (0620)</option><option value="a2">A Level Chemistry (9701)</option><option value="9990">AS Level Psychology (9990)</option><option value="9709">AS Level Mathematics (9709)</option><option value="9709a">A Level Mathematics (9709)</option><option value="0580">IGCSE Mathematics (0580)</option><option value="9990a">A Level Psychology (9990)</option><option value="0266">IGCSE Psychology (0266)</option></select></div><div style="align-self:end"><button class="btn" id="nc-go">Create class</button></div></div>
   <div class="scroll"><table class="t sc-t"><thead><tr><th>Class</th><th>Course</th><th>Teachers</th><th>Students</th><th>I teach it</th><th></th></tr></thead><tbody>${cs.map(c => `<tr><td><b>${esc(c.name)}</b>${c.createdByName ? `<br><span class="small muted">created by ${esc(c.createdByName)}</span>` : ''}</td><td>${cLabel(c.course)}</td><td>${(c.teacherIds || []).map(tName).map(esc).join(', ') || '<span class="muted">None</span>'}</td><td>${St.filter(s => s.classId === c.id).length}</td><td><input type="checkbox" data-iteach="${c.id}" aria-label="I teach ${esc(c.name)}" ${(c.teacherIds || []).includes(ME.id) ? 'checked' : ''}></td><td><button class="btn alt sm" data-cdel="${c.id}" ${St.some(s => s.classId === c.id) ? 'disabled title="Move its students first"' : ''}>Delete</button></td></tr>`).join('')}</tbody></table></div></div>
  <div class="card"><h2 style="margin-top:0">Teachers</h2>${T.length ? `<div class="sc-people">${T.map(t => `<div class="sc-person">${avatar(t, 48)}<div class="sc-pi"><b>${esc(t.name)}</b><span class="small muted">${esc(t.username)}${t.disabled ? ' · switched off' : ''}</span>
     ${contentChips(t, CONTENT.map(c => c[0]), 'data-tct')}
     <div class="sc-chips"><span class="small muted" style="align-self:center">Classes:</span>${cs.map(c => `<label class="sc-chip"><input type="checkbox" data-tc="${t.id}" value="${c.id}" ${(t.classIds || []).includes(c.id) || (c.teacherIds || []).includes(t.id) ? 'checked' : ''}> ${esc(c.name)}</label>`).join('')}</div>
     <div class="row"><button class="btn alt sm" data-tall="${t.id}">Assign all classes</button><button class="btn alt sm" data-tnone="${t.id}">Remove all</button>${pwBtn(t)}${offBtn(t)}</div></div></div>`).join('')}</div>` : '<p class="muted">No teachers yet. Add one below.</p>'}</div>
  <div class="card"><h2 style="margin-top:0">Students</h2><div class="sc-form"><div><label for="sf-q">Search</label><input id="sf-q" placeholder="Name or username"></div><div><label for="sf-c">Class</label><select id="sf-c"><option value="">All</option><option value="none">No class</option>${cs.map(c => `<option value="${c.id}">${esc(c.name)}</option>`).join('')}</select></div></div><div id="sf-l"></div></div>
  ${addForm('admin', cs)}`;
  const drawStudents = () => { const q = $('#sf-q').value.trim().toLowerCase(), cf = $('#sf-c').value;
    const L = St.filter(s => (!q || (s.name + ' ' + s.username).toLowerCase().includes(q)) && (!cf || (cf === 'none' ? !s.classId : s.classId === cf)));
    $('#sf-l').innerHTML = L.length ? `<div class="sc-people">${L.map(s => studentRow(s, cs, cs, tName(s.createdBy) === '—' ? (s.createdByName || '') : tName(s.createdBy))).join('')}</div>` : '<p class="muted">No students match.</p>'; wireStudentRows(cs, adminSchool, St) };
  $('#sf-q').oninput = drawStudents; $('#sf-c').onchange = drawStudents; drawStudents();
  $('#nc-go').onclick = async () => { const n = $('#nc-n').value.trim(); if (!n) return; await F.addDoc(col('classes'), { name: n, course: $('#nc-c').value, teacherIds: [], createdAt: F.serverTimestamp() }); adminSchool() };
  app().querySelectorAll('[data-cdel]').forEach(b => b.onclick = async () => { if (b.dataset.conf) { await F.deleteDoc(d('classes', b.dataset.cdel)); for (const t of T) if ((t.classIds || []).includes(b.dataset.cdel)) await setTeacherClasses(t, (t.classIds || []).filter(x => x !== b.dataset.cdel), cs); adminSchool() } else { b.dataset.conf = 1; b.textContent = 'Press again' } });
  app().querySelectorAll('[data-iteach]').forEach(cb => cb.onchange = async () => { const id = cb.dataset.iteach; await F.updateDoc(d('classes', id), { teacherIds: cb.checked ? F.arrayUnion(ME.id) : F.arrayRemove(ME.id) }); await F.updateDoc(d('users', ME.id), { classIds: cb.checked ? F.arrayUnion(id) : F.arrayRemove(id) }); ME.classIds = cb.checked ? [...new Set([...(ME.classIds || []), id])] : (ME.classIds || []).filter(x => x !== id); adminSchool() });
  app().querySelectorAll('[data-tc]').forEach(cb => cb.onchange = async () => { const t = T.find(x => x.id === cb.dataset.tc); const ids = [...app().querySelectorAll(`[data-tc="${t.id}"]:checked`)].map(x => x.value); await setTeacherClasses(t, ids, cs); t.classIds = ids });
  app().querySelectorAll('[data-tall]').forEach(b => b.onclick = async () => { const t = T.find(x => x.id === b.dataset.tall); await setTeacherClasses(t, cs.map(c => c.id), cs); adminSchool() });
  app().querySelectorAll('[data-tnone]').forEach(b => b.onclick = async () => { const t = T.find(x => x.id === b.dataset.tnone); await setTeacherClasses(t, [], cs); adminSchool() });
  wirePeopleButtons(ps, adminSchool); wireContent('data-tct', T, adminSchool);
  wireAdd('admin', cs, c => adminSchool(c)); showCard(card);
}
async function setTeacherClasses(t, ids, cs) {
  const courses = [...new Set(ids.map(id => courseOfClass(cs, id)).filter(Boolean))];
  const upd = { classIds: ids, courses }; if (Array.isArray(t.content)) upd.content = [...new Set([...t.content, ...courses])]; await F.updateDoc(d('users', t.id), upd); if (upd.content) t.content = upd.content;
  for (const c of cs) { const has = (c.teacherIds || []).includes(t.id), want = ids.includes(c.id); if (has !== want) await F.updateDoc(d('classes', c.id), { teacherIds: want ? F.arrayUnion(t.id) : F.arrayRemove(t.id) }) }
}
function contentChips(u, allowed, attr) { const has = Array.isArray(u.content) ? u.content : (u.role === 'student' ? (u.course ? [u.course] : []) : (u.courses || []));
  return `<div class="sc-chips" role="group" aria-label="Content"><span class="small muted" style="align-self:center">Content:</span>${CONTENT.filter(c => allowed.includes(c[0])).map(([k, t]) => `<label class="sc-chip"><input type="checkbox" ${attr}="${u.id}" value="${k}" ${has.includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}${allowed.length > 1 ? `<button class="btn alt sm" data-call="${u.id}" data-attr="${attr}">All</button>` : ''}</div>` }
function wireContent(attr, ps, again) {
  const save = async id => { const v = [...app().querySelectorAll(`[${attr}="${id}"]:checked`)].map(x => x.value); await F.updateDoc(d('users', id), { content: v }); const u = ps.find(x => x.id === id); if (u) u.content = v };
  app().querySelectorAll(`[${attr}]`).forEach(cb => { if (cb.tagName === 'INPUT') cb.onchange = () => save(cb.getAttribute(attr)) });
  app().querySelectorAll(`[data-attr="${attr}"]`).forEach(b => b.onclick = async () => { app().querySelectorAll(`[${attr}="${b.dataset.call}"]`).forEach(x => x.checked = true); await save(b.dataset.call) });
}
const myContent = () => ME.role === 'admin' ? CONTENT.map(c => c[0]) : (Array.isArray(ME.content) ? ME.content : (ME.courses || []));
const pwBtn = p => `<button class="btn alt sm" data-pw="${p.id}">Show login</button>`;
const offBtn = p => `<button class="btn alt sm" data-off="${p.id}">${p.disabled ? 'Switch on' : 'Switch off'}</button>`;
function studentRow(s, allCs, myCs, by) {
  return `<div class="sc-person">${avatar(s, 48)}<div class="sc-pi"><b>${esc(s.name)}</b><span class="small muted">${esc(s.username)}${by ? ' · added by ' + esc(by) : ''}${s.disabled ? ' · switched off' : ''}</span>
   <div class="row"><label class="small">Class <select data-sc="${s.id}"><option value="">No class</option>${myCs.map(c => `<option value="${c.id}" ${s.classId === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}${s.classId && !myCs.some(c => c.id === s.classId) ? `<option selected disabled>${esc((allCs.find(c => c.id === s.classId) || {}).name || 'Another class')}</option>` : ''}</select></label>
   </div>${contentChips(s, myContent(), 'data-sct')}<div class="row"><label class="small sc-up">Photo <input type="file" accept="image/*" data-ph="${s.id}"></label>${pwBtn(s)}${offBtn(s)}<button class="btn alt sm" data-prog="${s.id}">Progress</button></div><div class="sc-detail" id="det-${s.id}"></div></div></div>`;
}
function wireStudentRows(cs, again, ps) {
  wireContent('data-sct', ps || [], again);
  app().querySelectorAll('[data-sc]').forEach(sel => sel.onchange = async () => { const v = sel.value || null; const cc = v ? courseOfClass(cs, v) : null; const upd = { classId: v, course: cc }; const box = [...app().querySelectorAll(`[data-sct="${sel.dataset.sc}"]`)]; const cb = box.find(x => x.value === cc); if (cb && !cb.checked) { cb.checked = true; upd.content = box.filter(x => x.checked).map(x => x.value) } await F.updateDoc(d('users', sel.dataset.sc), upd); sel.insertAdjacentHTML('afterend', ' <span class="small" style="color:#1c9a6c">Saved ✓</span>') });
  app().querySelectorAll('[data-ph]').forEach(inp => inp.onchange = async () => { try { const ph = await photoFrom(inp.files[0]); await F.updateDoc(d('users', inp.dataset.ph), { photo: ph }); again() } catch (e) { alert(e.message) } });
  app().querySelectorAll('[data-prog]').forEach(b => b.onclick = async () => { const box = $('#det-' + b.dataset.prog); const p = await get('progress', b.dataset.prog).catch(() => null); box.innerHTML = progHTML(p) });
}
function wirePeopleButtons(ps, again) {
  app().querySelectorAll('[data-pw]').forEach(b => b.onclick = async () => { const s = await get('secrets', b.dataset.pw).catch(() => null); const u = ps.find(x => x.id === b.dataset.pw) || {};
    b.outerHTML = s ? `<span class="sc-kv inline"><span>Username</span><code>${esc(s.username)}</code><span>Password</span><code>${esc(s.password)}</code></span>` : `<span class="small muted">${u.pwChanged ? 'They have set their own password.' : 'No saved password.'}</span>` });
  app().querySelectorAll('[data-off]').forEach(b => b.onclick = async () => { const u = ps.find(x => x.id === b.dataset.off); await F.updateDoc(d('users', u.id), { disabled: !u.disabled }); await F.setDoc(d('usernames', u.username), { disabled: !u.disabled }, { merge: true }); again() });
}
function progHTML(p) {
  if (!p) return '<p class="small muted">No progress synced yet. It appears after the student uses the site while online.</p>';
  return `<div class="sc-prog"><span><b>${p.done || 0}</b> chapters done</span><span><b>${p.tried || 0}</b> questions tried</span><span><b>${p.correct || 0}</b> correct</span>${p.lastQuiz ? `<span>Last quiz <b>${esc(p.lastQuiz)}</b></span>` : ''}${p.lastMock ? `<span>Last mock <b>${esc(p.lastMock)}</b></span>` : ''}<span class="muted">Updated ${fmtDate(p.at)}</span></div>`;
}

/* ---- teacher page ---- */
async function teacherSchool(card) {
  const cs = await classes(); const mine = cs.filter(c => (ME.classIds || []).includes(c.id)); const ps = (await people('teacher')).filter(p => p.role === 'student' && !p.replacedBy);
  app().innerHTML = `<h1>My classes</h1>${mine.length ? `<div class="sc-stats">${mine.map(c => `<div><b>${ps.filter(s => s.classId === c.id).length}</b>${esc(c.name)}<span class="small">${cLabel(c.course)}</span></div>`).join('')}</div>` : (ME.role === 'admin' ? '<div class="card"><p>You are not teaching any class yet. In Admin view, open <b>School</b> and tick <b>I teach it</b> next to your class; it will then appear here.</p></div>' : '<div class="card"><p>You have no class yet. Create one below, or ask the administrator to give you one.</p></div>')}
  <div class="card"><h2 style="margin-top:0">Create a class</h2><div class="sc-form"><div><label for="tc-n">Class name</label><input id="tc-n" placeholder="e.g. 26/27 IGCSE Year 10 Blue"></div><div><label for="tc-c">Course</label><select id="tc-c">${CONTENT.filter(c => myContent().includes(c[0])).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div><div style="align-self:end"><button class="btn" id="tc-go" ${myContent().length ? '' : 'disabled'}>Create class</button></div></div>${myContent().length ? '' : '<p class="small muted">The administrator has not given you any content yet, so you cannot create a class.</p>'}
   ${mine.filter(c => c.createdBy === ME.id).length ? `<p class="small muted" style="margin-bottom:4px">Classes you created:</p><div class="sc-chips">${mine.filter(c => c.createdBy === ME.id).map(c => `<span class="sc-chip">${esc(c.name)} · ${cLabel(c.course)} ${ps.some(s => s.classId === c.id) ? '' : `<button class="btn alt sm" data-tcdel="${c.id}">Delete</button>`}</span>`).join('')}</div>` : ''}</div>
  <div class="card"><h2 style="margin-top:0">My students</h2>${ps.length ? `<div class="sc-people">${ps.map(s => studentRow(s, cs, mine)).join('')}</div>` : '<p class="muted">No students yet. Add your first student below.</p>'}</div>
  ${addForm('teacher', cs)}`;
  wireStudentRows(cs, teacherSchool, ps);
  if ($('#tc-go')) $('#tc-go').onclick = async () => { const n = $('#tc-n').value.trim(); if (!n) return; $('#tc-go').disabled = true; await F.addDoc(col('classes'), { name: n, course: $('#tc-c').value, teacherIds: [ME.id], createdBy: ME.id, createdByName: ME.name, createdAt: F.serverTimestamp() }); ME._clsLoaded = false; teacherSchool() };
  app().querySelectorAll('[data-tcdel]').forEach(b => b.onclick = async () => { if (b.dataset.conf) { await F.deleteDoc(d('classes', b.dataset.tcdel)); ME.classIds = (ME.classIds || []).filter(x => x !== b.dataset.tcdel); teacherSchool() } else { b.dataset.conf = 1; b.textContent = 'Press again' } }); wirePeopleButtons(ps, teacherSchool); wireAdd('teacher', cs, c => teacherSchool(c)); showCard(card);
}

/* ---- assignments (admin and teachers) ---- */
const PAPER_OPTS = {
  '9701': [['mcq', 'Paper 1 · multiple choice'], ['theory', 'Paper 2 · structured (theory)'], ['both', 'Papers 1 and 2 · both']],
  '0620': [['mcq', 'Paper 2 · multiple choice'], ['theory', 'Paper 4 · theory'], ['both', 'Papers 2 and 4 · both']],
  'a2': [['theory', 'Paper 4 · structured (theory)']],
  '9990': [['mcq', 'Knowledge check · multiple choice'], ['theory', 'Papers 1 and 2 · exam-style'], ['both', 'Knowledge check and exam-style · both']],
  '9709a': [['theory', 'Papers 3, 5 and 6 · exam-style'], ['mcq', 'Knowledge check · multiple choice'], ['both', 'Knowledge check and exam-style · both']],
  '9709': [['theory', 'Papers 1, 2 and 4 · exam-style'], ['mcq', 'Knowledge check · multiple choice'], ['both', 'Knowledge check and exam-style · both']],
  '0580': [['theory', 'Papers 2 and 4 · exam-style'], ['mcq', 'Knowledge check · multiple choice'], ['both', 'Knowledge check and exam-style · both']],
  '9990a': [['theory', 'Papers 3 and 4 · exam-style'], ['mcq', 'Knowledge check · multiple choice'], ['both', 'Knowledge check and exam-style · both']],
  '0266': [['theory', 'Papers 1 and 2 · exam-style'], ['mcq', 'Knowledge check · multiple choice'], ['both', 'Knowledge check and exam-style · both']] };
const STD = { '9701': { mcq: [40, 75], theory: [60, 75] }, '0620': { mcq: [40, 45], theory: [80, 75] }, 'a2': { theory: [100, 120] }, '9990': { mcq: [20, 20], theory: [60, 90] }, '9709': { mcq: [20, 20], theory: [50, 75] }, '9709a': { mcq: [20, 20], theory: [50, 75] }, '0580': { mcq: [20, 20], theory: [100, 120] }, '9990a': { mcq: [20, 20], theory: [60, 90] }, '0266': { mcq: [20, 20], theory: [90, 90] } };
const paperName = (c, p) => ((PAPER_OPTS[c] || []).find(x => x[0] === p) || [0, ''])[1].split(' · ')[0];
const typeLabel = t => ({ test: 'Test', quiz: 'Quiz', mock: 'Mock', read: 'Reading', task: 'Task', challenge: 'Challenge 🏆' }[t] || 'Task');
const fmtDue = s => { const x = new Date(s); return x.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) };
const pctOf = s => s && s.total ? Math.round(s.score / s.total * 100) : null;
const band = p => p == null ? 'na' : p >= 70 ? 'hi' : p >= 50 ? 'mid' : 'lo';
async function myClassesFor() { const cs = await classes(); return { cs, myCs: ME.role === 'admin' ? cs : cs.filter(c => (ME.classIds || []).includes(c.id)) } }
async function assignmentsFor(ids) { let A = []; for (let i = 0; i < ids.length; i += 10) A = A.concat(await list(F.query(col('assignments'), F.where('classId', 'in', ids.slice(i, i + 10))))); return A }

async function tasksManage(view) {
  const { cs, myCs } = await myClassesFor(); const A = (await assignmentsFor(myCs.map(c => c.id))).sort((a, b) => (b.due || '').localeCompare(a.due || ''));
  const tab = view || sessionStorage.getItem('sc-tab') || 'gradebook';
  app().innerHTML = `<h1>Assignments</h1><div class="sc-tabs" role="tablist">${[['gradebook', 'Gradebook'], ['set', 'Set an assignment'], ['list', `All assignments (${A.length})`]].map(([k, t]) => `<button role="tab" aria-selected="${tab === k}" data-tab="${k}">${t}</button>`).join('')}</div><div id="sc-body"></div>`;
  app().querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { sessionStorage.setItem('sc-tab', b.dataset.tab); tasksManage(b.dataset.tab) });
  const body = $('#sc-body');
  if (!myCs.length) { body.innerHTML = '<div class="card"><p>You need a class before you can set assignments. Create one in <a href="#school">My classes</a>, or ask the administrator.</p></div>'; return }
  if (tab === 'set') return setForm(body, myCs);
  if (tab === 'list') return listView(body, A, cs);
  return gradebook(body, A, myCs);
}
function setForm(body, myCs) {
  body.innerHTML = `<div class="card"><div class="sc-form">
   <div><label for="as-c">Class</label><select id="as-c">${myCs.map(c => `<option value="${c.id}" data-course="${c.course}">${esc(c.name)} · ${cLabel(c.course)}</option>`).join('')}</select></div>
   <div><label for="as-t">Type</label><select id="as-t"><option value="test">Questions (marked automatically)</option><option value="challenge">Challenge 🏆: 3 tries + leaderboard</option><option value="read">Read chapter notes</option><option value="task">Other task (students tick when done)</option></select></div>
   <div><label for="as-n">Title</label><input id="as-n" placeholder="e.g. Bonding check"></div>
   <div><label for="as-d">Deadline</label><input type="datetime-local" id="as-d"></div></div>
   <div id="as-test"><div class="sc-form">
    <div><label for="as-p">Paper and question type</label><select id="as-p"></select></div>
    <div id="as-mw"><label for="as-mq">Multiple-choice questions</label><select id="as-mq">${[5, 10, 15, 20, 30, 40].map(v => `<option ${v === 10 ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div id="as-tw"><label for="as-tq">Theory questions</label><select id="as-tq">${[1, 2, 3, 4, 5, 6, 8].map(v => `<option ${v === 3 ? 'selected' : ''}>${v}</option>`).join('')}</select></div>
    <div><label for="as-time">Time</label><select id="as-time"><option value="0">Untimed</option>${[10, 15, 20, 30, 40, 45, 60, 75, 90, 120].map(v => `<option value="${v}">${v} minutes</option>`).join('')}<option value="-1" selected>Scaled exam time</option></select><span class="small muted" id="as-tn"></span></div>
    <div><label class="sc-chip" style="margin-top:28px"><input type="checkbox" id="as-rt" checked> Allow students to retake</label></div></div></div>
   <div id="as-chal" style="display:none"><div class="sc-form">
    <div><label for="as-cq">Questions from the bank</label><select id="as-cq">${[0, 5, 10, 15, 20, 25, 30].map(v => `<option value="${v}" ${v === 10 ? 'selected' : ''}>${v ? v + ' multiple-choice' : 'None (only my own)'}</option>`).join('')}</select></div>
    <div><label for="as-ct">Time limit</label><select id="as-ct"><option value="0">No limit (fastest time wins ties)</option>${[3, 5, 8, 10, 15, 20, 30].map(v => `<option value="${v}" ${v === 10 ? 'selected' : ''}>${v} minutes</option>`).join('')}</select></div></div>
    <p class="small muted" style="margin:6px 0">Every student gets the same questions, up to 3 tries. The best score goes to the gradebook and the class sees a top-3 leaderboard.</p>
    <div id="as-own"></div><button class="btn alt sm" type="button" id="as-addq">+ Write my own question</button></div>
   <label for="as-i">Instructions (optional)</label><textarea id="as-i" rows="2" class="sqa"></textarea>
   <p class="small muted" id="as-chl">Chapters (leave all unticked to use every chapter)</p><div class="sc-chips" id="as-ch"></div>
   <div id="as-pv"><button class="btn alt" type="button" id="as-prev" style="margin-top:10px">Preview and edit the questions</button><span class="small muted"> See exactly what students will get, and replace, remove or add questions.</span><div id="as-qs"></div></div>
   <div id="as-e" class="err hide" role="alert"></div><button class="btn y" id="as-go" style="margin-top:10px">Set assignment</button><span id="as-ok"></span></div>`;
  let ED = null; const edReset = () => { ED = null; const q = $('#as-qs'); if (q) q.innerHTML = '' };
  const course = () => $('#as-c').selectedOptions[0].dataset.course;
  const drawCh = () => { const c = course(); const titles = c === PAGE_COURSE ? (G.CH || []) : null;
    const L22 = titles ? titles.map(x => [x[0], x[1]]) : Array.from({ length: c === 'a2' ? 15 : c === '9990' ? 21 : c === '9709' || c === '9709a' ? 19 : c === '0580' ? 24 : c === '9990a' ? 21 : c === '0266' ? 27 : 22 }, (_, i) => [i + 1, 'Chapter ' + (i + 1) + (c === 'a2' ? ' (topic ' + (23 + i) + ')' : '')]);
    $('#as-ch').innerHTML = L22.map(([n, t]) => `<label class="sc-chip"><input type="checkbox" value="${n}"> ${n}. ${esc(t)}</label>`).join('');
    $('#as-p').innerHTML = (PAPER_OPTS[c] || []).map(([k, t]) => `<option value="${k}">${t}</option>`).join(''); syncT() };
  const syncT = () => { const t = $('#as-t').value, p = $('#as-p').value; edReset(); $('#as-pv').style.display = t === 'test' || t === 'challenge' ? '' : 'none'; $('#as-test').style.display = t === 'test' ? '' : 'none'; $('#as-chal').style.display = t === 'challenge' ? '' : 'none'; $('#as-mw').style.display = p === 'mcq' || p === 'both' ? '' : 'none'; $('#as-tw').style.display = p === 'theory' || p === 'both' ? '' : 'none';
    const st = STD[course()] || {}; let m = 0; if ((p === 'mcq' || p === 'both') && st.mcq) m += +$('#as-mq').value * st.mcq[1] / st.mcq[0]; if ((p === 'theory' || p === 'both') && st.theory) m += +$('#as-tq').value * 9 * st.theory[1] / st.theory[0];
    $('#as-tn').textContent = $('#as-time').value === '-1' ? `about ${Math.max(1, Math.round(m))} min, scaled from the real exam` : '' };
  $('#as-addq').onclick = () => { const k = app().querySelectorAll('.as-oq').length; const el = document.createElement('div'); el.className = 'as-oq card'; el.style.cssText = 'margin:8px 0;padding:10px 12px';
    el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center"><b>My question ${k + 1}</b><button type="button" class="btn alt sm as-oqx" aria-label="Remove this question">✕</button></div><label>Question</label><textarea rows="2" class="sqa as-oqs" placeholder="Type the question"></textarea><div class="sc-form">${'ABCD'.split('').map(L => `<div><label>Option ${L}</label><input class="as-oqo" data-l="${L}"></div>`).join('')}<div><label>Correct answer</label><select class="as-oqa">${'ABCD'.split('').map(L => `<option>${L}</option>`).join('')}</select></div></div>`;
    el.querySelector('.as-oqx').onclick = () => el.remove(); $('#as-own').appendChild(el) };
  $('#as-c').onchange = drawCh; $('#as-t').onchange = syncT; ['#as-p', '#as-mq', '#as-tq', '#as-cq'].forEach(k => $(k).onchange = syncT); $('#as-time').onchange = () => { const k = ED; syncT(); if (k) { ED = k; drawEd() } }; drawCh();
  $('#as-ch').onchange = edReset;
  const startItems = (bank, c, t, p, ch) => { const pool = bank.filter(x => !ch.length || ch.includes(x.chapter)); const r = () => Math.random();
    const pick = (L, k) => L.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).slice(0, k).map(x => x[1]).sort((a, b) => a.chapter - b.chapter);
    if (t === 'challenge') return pick(pool.filter(x => x.type === 'MCQ'), +$('#as-cq').value);
    return [...pick(pool.filter(x => x.type === 'MCQ'), p === 'theory' ? 0 : +$('#as-mq').value), ...pick(pool.filter(x => x.type !== 'MCQ'), p === 'mcq' ? 0 : +$('#as-tq').value)] };
  const drawEd = () => qEditor($('#as-qs'), ED.st, { bank: ED.bank, chapters: ED.ch, titles: titlesFor(ED.course, ED.bank), mcqOnly: ED.t === 'challenge' });
  $('#as-prev').onclick = async () => { const c = myCs.find(x => x.id === $('#as-c').value), t = $('#as-t').value, p = $('#as-p').value, ch = [...app().querySelectorAll('#as-ch input:checked')].map(x => +x.value);
    $('#as-qs').innerHTML = '<p class="muted">Loading questions…</p>'; let bank = []; try { bank = await bankFor(c.course) } catch (e) { }
    if (!bank.length) { $('#as-qs').innerHTML = '<p class="muted">The question bank could not be loaded. Check your connection and try again.</p>'; return }
    ED = { bank, ch, t, course: c.course, st: { items: startItems(bank, c, t, p, ch) } }; drawEd() };
  const dd = new Date(Date.now() + 7 * 864e5); dd.setHours(18, 0, 0, 0); $('#as-d').value = new Date(dd - dd.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
  $('#as-go').onclick = async () => {
    const er = $('#as-e'); er.classList.add('hide'); const t = $('#as-t').value, p = $('#as-p').value; const ch = [...app().querySelectorAll('#as-ch input:checked')].map(x => +x.value);
    const fail = m => { er.textContent = m; er.classList.remove('hide') };
    if (t === 'read' && !ch.length) return fail('Choose the chapter(s) to read.'); if (!$('#as-d').value) return fail('Choose a deadline.');
    const c = myCs.find(x => x.id === $('#as-c').value);
    const title = $('#as-n').value.trim() || (t === 'test' ? paperName(c.course, p) + ' questions' : t === 'read' ? 'Read notes' : 'Task') + (ch.length ? ' · Ch ' + ch.join(', ') : '');
    const rec = { classId: c.id, course: c.course, type: t, title, chapters: ch, instructions: $('#as-i').value.trim(), due: new Date($('#as-d').value).toISOString(), createdBy: ME.id, createdByName: ME.name, createdAt: F.serverTimestamp() };
    if (t === 'test') { Object.assign(rec, { paper: p, nMcq: p === 'theory' ? 0 : +$('#as-mq').value, nTheory: p === 'mcq' ? 0 : +$('#as-tq').value, mins: +$('#as-time').value, retake: $('#as-rt').checked });
      let items = ED && ED.t === 'test' ? ED.st.items : null;
      if (!items) { let bank = []; try { bank = await bankFor(c.course) } catch (e) { } if (bank.length) items = startItems(bank, c, t, p, ch) }
      if (items) { if (!items.length) return fail('There are no questions for these chapters. Choose other chapters or another paper.'); Object.assign(rec, edOut(items)) } }
    if (t === 'challenge') {
      const own = [...app().querySelectorAll('.as-oq')].map(el => ({ stem: el.querySelector('.as-oqs').value.trim(), opts: [...el.querySelectorAll('.as-oqo')].map(i => i.value.trim()), a: el.querySelector('.as-oqa').value }));
      const bad = own.findIndex(q => !q.stem || q.opts.some(o => !o)); if (bad >= 0) return fail(`Fill in the question and all four options for your question ${bad + 1}.`);
      const n = +$('#as-cq').value; let qids = [];
      if (ED && ED.t === 'challenge') { const o = edOut(ED.st.items); qids = o.qids; own.unshift(...o.custom) }
      else if (n) { let bank = []; try { if (c.course === PAGE_COURSE) { await G.loadAll(); bank = G.allPP() } else if (window.CYT && window.CYT.loadCourse) bank = (await window.CYT.loadCourse(c.course)).items } catch (e) { }
        bank = bank.filter(x => x.type === 'MCQ' && (!ch.length || ch.includes(x.chapter))); if (!bank.length) return fail('No multiple-choice questions were found for these chapters.');
        const r = new Uint32Array(bank.length); crypto.getRandomValues(r); qids = bank.map((x, i) => [r[i], x]).sort((a, b) => a[0] - b[0]).slice(0, n).sort((a, b) => a[1].chapter - b[1].chapter).map(x => x[1].id) }
      if (!qids.length && !own.length) return fail('Choose some questions from the bank or write your own.');
      Object.assign(rec, { qids, custom: own, mins: +$('#as-ct').value, tries: 3, retake: true });
      if (!$('#as-n').value.trim()) rec.title = 'Challenge' + (ch.length ? ' · Ch ' + ch.join(', ') : '');
    }
    $('#as-go').disabled = true; await F.addDoc(col('assignments'), rec); $('#as-go').disabled = false; $('#as-ok').innerHTML = ` <span class="sc-ok">Set ✓ ${esc(rec.title)} for ${esc(c.name)}</span>`; $('#as-n').value = ''; $('#as-own').innerHTML = ''; edReset();
  };
}

/* ---- the questions in an assignment: the same list the students get, for teachers to see and edit ---- */
async function bankFor(course) { if (course === PAGE_COURSE) { await G.loadAll(); return G.allPP() } if (window.CYT && window.CYT.loadCourse) return (await window.CYT.loadCourse(course)).items; return [] }
function ownQ(c, k) { return { id: 'own' + k, type: 'MCQ', own: true, src: c, stem: esc(c.stem), opts: c.opts.map(esc), a: c.a, chapter: 0, lo: '', exp: '' } }
function pickTestQs(id, bank, a) {
  const inCh = x => !a.chapters || !a.chapters.length || a.chapters.includes(x.chapter); const all = bank.filter(inCh);
  const nM = a.type === 'test' ? a.nMcq : (a.n || 10), nT = a.type === 'test' ? a.nTheory : 0; const rnd = seeded(id);
  const pick = (pool, k) => pool.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]).slice(0, k);
  return [...pick(all.filter(x => x.type === 'MCQ'), nM).sort((p, q) => p.chapter - q.chapter), ...pick(all.filter(x => x.type !== 'MCQ'), nT).sort((p, q) => p.chapter - q.chapter)];
}
function questionsOf(a, bank) {
  const byId = {}; bank.forEach(q => byId[q.id] = q);
  let base = Array.isArray(a.qids) && a.qids.length ? a.qids.map(q => byId[q]).filter(Boolean) : (a.type === 'test' || a.type === 'quiz' || a.type === 'mock') ? pickTestQs(a.id, bank, a) : [];
  if (a.type === 'challenge') base = base.filter(x => x.type === 'MCQ');
  return [...base, ...(a.custom || []).map(ownQ)];
}
const qMarks = q => q.type === 'MCQ' ? 1 : (q.parts || []).reduce((s, p) => s + (p.m || 0), 0);
const plainStem = q => String(q.stem || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
function qHTML(q, k) {
  const tag = q.own ? 'written by the teacher' : [q.chapter ? 'Chapter ' + q.chapter : '', q.diff || '', q.ref && q.ref !== 'Knowledge check' ? q.ref : ''].filter(Boolean).join(' · ');
  const mcq = () => (q.table ? `<div class="scroll"><table class="t"><thead><tr><th></th>${q.table.head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${q.table.rows.map((r, i) => `<tr${'ABCD'[i] === q.a ? ' class="aq-ok"' : ''}><td><b>${'ABCD'[i]}</b></td>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`
    : `<ol type="A" class="aq-opts">${(q.opts || []).map((o, i) => `<li${'ABCD'[i] === q.a ? ' class="aq-ok"' : ''}>${o}</li>`).join('')}</ol>`) + `<p class="small" style="margin:4px 0 0"><b>Correct answer: ${q.a}</b>${q.exp ? ' · ' + q.exp : ''}</p>`;
  return `<p class="small muted" style="margin:0 0 4px"><b>Q${k + 1}</b> · ${q.type === 'MCQ' ? 'multiple choice · 1 mark' : 'written answer · ' + qMarks(q) + ' marks'}${tag ? ' · ' + esc(tag) : ''}</p><div>${q.stem}</div>` +
    (q.type === 'MCQ' ? mcq() : (q.parts || []).map(p => `<div class="sqp"><p><b>${p.p}</b> ${p.q} <span class="muted">[${p.m}]</span></p><div class="msch"><span class="small muted">Mark scheme</span><ul>${p.ms.map(m => `<li>${m}</li>`).join('')}</ul></div></div>`).join(''));
}
/* the editor: items are bank questions or the teacher's own multiple-choice questions */
function qEditor(box, st, ctx) {
  const inList = q => st.items.some(x => x.id === q.id);
  const chOk = q => !ctx.chapters.length || ctx.chapters.includes(q.chapter);
  const typeOk = q => ctx.mcqOnly ? q.type === 'MCQ' : true;
  const draw = () => {
    const marks = st.items.reduce((s, q) => s + qMarks(q), 0);
    box.innerHTML = `<div class="card aq-ed"><div class="sc-th"><b>Questions students will get</b><span class="muted small">${st.items.length} question${st.items.length === 1 ? '' : 's'} · ${marks} mark${marks === 1 ? '' : 's'}</span></div>
      ${st.items.length ? '' : '<p class="muted">No questions yet. Add some below.</p>'}
      ${st.items.map((q, k) => `<div class="gb-q aq-row">${qHTML(q, k)}<div class="aq-acts"><button type="button" class="btn alt sm" data-up="${k}" ${k ? '' : 'disabled'} aria-label="Move question ${k + 1} up">↑</button><button type="button" class="btn alt sm" data-dn="${k}" ${k < st.items.length - 1 ? '' : 'disabled'} aria-label="Move question ${k + 1} down">↓</button>${q.own ? '' : `<button type="button" class="btn alt sm" data-rp="${k}">Replace</button>`}<button type="button" class="btn alt sm" data-rm="${k}">Remove</button></div></div>`).join('')}
      <h3>Add questions</h3><div class="sc-form" style="align-items:end"><div><label for="aq-ch">Chapter</label><select id="aq-ch"><option value="">${ctx.chapters.length ? 'Chosen chapters' : 'All chapters'}</option>${ctx.titles.map(([n, t]) => `<option value="${n}">${n}. ${esc(t)}</option>`).join('')}</select></div>
      ${ctx.mcqOnly ? '' : '<div><label for="aq-ty">Type</label><select id="aq-ty"><option value="">Any</option><option value="MCQ">Multiple choice</option><option value="W">Written</option></select></div>'}
      <div><label for="aq-s">Search</label><input id="aq-s" placeholder="Words in the question"></div><div><button type="button" class="btn alt sm" id="aq-find">Show questions</button> <button type="button" class="btn alt sm" id="aq-rand">Add one at random</button></div></div>
      <div id="aq-res"></div><button type="button" class="btn alt sm" id="aq-own">+ Write my own multiple-choice question</button><div id="aq-ownf"></div><p class="err hide" id="aq-e" role="alert"></p></div>`;
    const P = () => { const ch = +$('#aq-ch').value, ty = $('#aq-ty') ? $('#aq-ty').value : '', s = $('#aq-s').value.trim().toLowerCase();
      return ctx.bank.filter(q => !inList(q) && typeOk(q) && (ch ? q.chapter === ch : chOk(q)) && (!ty || (ty === 'MCQ' ? q.type === 'MCQ' : q.type !== 'MCQ')) && (!s || plainStem(q).toLowerCase().includes(s) || (q.parts || []).some(p => String(p.q).toLowerCase().includes(s)))) };
    const err = m => { const e = $('#aq-e'); e.textContent = m; e.classList.toggle('hide', !m) };
    const rnd = a => a[Math.floor(Math.random() * a.length)];
    box.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const k = +b.dataset.up; [st.items[k - 1], st.items[k]] = [st.items[k], st.items[k - 1]]; draw() });
    box.querySelectorAll('[data-dn]').forEach(b => b.onclick = () => { const k = +b.dataset.dn; [st.items[k + 1], st.items[k]] = [st.items[k], st.items[k + 1]]; draw() });
    box.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { st.items.splice(+b.dataset.rm, 1); draw() });
    box.querySelectorAll('[data-rp]').forEach(b => b.onclick = () => { const k = +b.dataset.rp, q = st.items[k];
      let pool = ctx.bank.filter(x => !inList(x) && typeOk(x) && x.type === q.type && x.chapter === q.chapter); if (!pool.length) pool = ctx.bank.filter(x => !inList(x) && typeOk(x) && x.type === q.type && chOk(x));
      if (!pool.length) return err('There is no other question of this type to swap in.'); st.items[k] = rnd(pool); draw() });
    $('#aq-find').onclick = () => { const L = P(); $('#aq-res').innerHTML = L.length ? `<p class="small muted">${L.length} found${L.length > 30 ? ', showing the first 30' : ''}</p>` + L.slice(0, 30).map(q => `<div class="aq-hit"><div><span class="small muted">Ch ${q.chapter} · ${q.type === 'MCQ' ? 'multiple choice' : 'written, ' + qMarks(q) + ' marks'}${q.diff ? ' · ' + esc(q.diff) : ''}</span><div>${esc(plainStem(q).slice(0, 220))}${plainStem(q).length > 220 ? '…' : ''}</div></div><button type="button" class="btn sm" data-add="${esc(q.id)}">Add</button></div>`).join('') : '<p class="muted">No questions match.</p>';
      $('#aq-res').querySelectorAll('[data-add]').forEach(b => b.onclick = () => { const q = ctx.bank.find(x => x.id === b.dataset.add); if (q && !inList(q)) st.items.push(q); b.textContent = 'Added ✓'; b.disabled = true; setTimeout(draw, 350) }) };
    $('#aq-rand').onclick = () => { const L = P(); if (!L.length) return err('No more questions match.'); st.items.push(rnd(L)); draw() };
    $('#aq-own').onclick = () => { $('#aq-ownf').innerHTML = `<div class="card" style="margin:8px 0;padding:10px 12px"><label for="aq-os">Question</label><textarea id="aq-os" rows="2" class="sqa"></textarea><div class="sc-form">${'ABCD'.split('').map(L => `<div><label for="aq-o${L}">Option ${L}</label><input id="aq-o${L}" class="aq-oo"></div>`).join('')}<div><label for="aq-oa">Correct answer</label><select id="aq-oa">${'ABCD'.split('').map(L => `<option>${L}</option>`).join('')}</select></div></div><button type="button" class="btn sm" id="aq-oadd">Add this question</button></div>`;
      $('#aq-oadd').onclick = () => { const c = { stem: $('#aq-os').value.trim(), opts: [...box.querySelectorAll('.aq-oo')].map(i => i.value.trim()), a: $('#aq-oa').value }; if (!c.stem || c.opts.some(o => !o)) return err('Fill in the question and all four options.');
        st.items.push(ownQ(c, st.items.filter(x => x.own).length)); draw() } };
  };
  draw();
}
const edOut = items => { const own = items.filter(q => q.own); return { qids: items.filter(q => !q.own).map(q => q.id), custom: own.map(q => q.src), nMcq: items.filter(q => q.type === 'MCQ').length, nTheory: items.filter(q => q.type !== 'MCQ').length } };
const titlesFor = (course, bank) => { if (course === PAGE_COURSE && G.CH) return G.CH.map(x => [x[0], x[1]]); const m = {}; bank.forEach(q => { m[q.chapter] = m[q.chapter] || ('Chapter ' + q.chapter) }); return Object.keys(m).map(Number).sort((a, b) => a - b).map(n => [n, m[n]]) };
function listView(body, A, cs) {
  body.innerHTML = A.length ? A.map(a => `<div class="card sc-task"><div class="sc-th"><span class="pill">${typeLabel(a.type)}</span><b>${esc(a.title)}</b><span class="muted small">${esc((cs.find(c => c.id === a.classId) || {}).name || '')} · ${a.type === 'test' ? esc(paperName(a.course, a.paper)) + ' · ' + (a.nMcq ? a.nMcq + ' MCQ ' : '') + (a.nTheory ? a.nTheory + ' theory ' : '') + '· ' + (a.mins > 0 ? a.mins + ' min' : a.mins < 0 ? 'scaled time' : 'untimed') + ' · ' : ''}due ${esc(fmtDue(a.due))}</span>${['test', 'quiz', 'mock', 'challenge'].includes(a.type) ? `<button class="btn alt sm" data-aq="${a.id}">Questions</button>` : ''}<button class="btn alt sm" data-adel="${a.id}">Delete</button></div><div class="aq-box" id="aq-${a.id}"></div></div>`).join('') : '<p class="muted">No assignments yet.</p>';
  body.querySelectorAll('[data-adel]').forEach(b => b.onclick = async () => { if (b.dataset.conf) { await F.deleteDoc(d('assignments', b.dataset.adel)); tasksManage('list') } else { b.dataset.conf = 1; b.textContent = 'Press again to delete' } });
  body.querySelectorAll('[data-aq]').forEach(b => b.onclick = () => { const box = document.getElementById('aq-' + b.dataset.aq); if (box.innerHTML) { box.innerHTML = ''; return } assignmentQuestions(box, A.find(a => a.id === b.dataset.aq)) });
}
async function assignmentQuestions(box, a) {
  box.innerHTML = '<p class="muted">Loading the questions…</p>';
  let bank = []; try { bank = await bankFor(a.course) } catch (e) { }
  if (!bank.length) { box.innerHTML = '<p class="muted">The questions could not be loaded. Check your connection and try again.</p>'; return }
  const st = { items: questionsOf(a, bank) };
  let n = 0; try { n = (await list(F.query(col('submissions'), F.where('assignmentId', '==', a.id), F.where('classId', '==', a.classId)))).length } catch (e) { }
  box.innerHTML = `${n ? `<p class="small muted" style="margin:10px 0">${n} student${n === 1 ? ' has' : 's have'} already done this. Their scores stay as they are. Anyone who starts it after you save gets the edited questions${a.type === 'challenge' ? ', so the leaderboard may no longer compare like with like' : ''}.</p>` : ''}<div class="aq-wrap"></div><button class="btn y" type="button" id="aq-save-${a.id}">Save questions</button> <span id="aq-ok-${a.id}"></span>`;
  qEditor(box.querySelector('.aq-wrap'), st, { bank, chapters: a.chapters || [], titles: titlesFor(a.course, bank), mcqOnly: a.type === 'challenge' });
  $('#aq-save-' + a.id).onclick = async () => { if (!st.items.length) { $('#aq-ok-' + a.id).innerHTML = '<span class="err">Add at least one question.</span>'; return }
    const o = edOut(st.items); const up = a.type === 'challenge' ? { qids: o.qids, custom: o.custom } : o;
    try { await F.updateDoc(d('assignments', a.id), up); Object.assign(a, up); $('#aq-ok-' + a.id).innerHTML = '<span class="sc-ok">Saved ✓</span>' } catch (e) { $('#aq-ok-' + a.id).innerHTML = '<span class="err">' + esc(e.message || 'Could not save.') + '</span>' } };
}
async function gradebook(body, A, myCs) {
  const cid = sessionStorage.getItem('sc-gbc') && myCs.some(c => c.id === sessionStorage.getItem('sc-gbc')) ? sessionStorage.getItem('sc-gbc') : myCs[0].id;
  body.innerHTML = `<div class="sc-form" style="align-items:end"><div><label for="gb-c">Class</label><select id="gb-c">${myCs.map(c => `<option value="${c.id}" ${c.id === cid ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></div><div><button class="btn alt sm" id="gb-csv">Download as spreadsheet (CSV)</button></div></div><div id="gb"><p class="muted">Loading…</p></div>`;
  $('#gb-c').onchange = () => { sessionStorage.setItem('sc-gbc', $('#gb-c').value); gradebook(body, A, myCs) };
  const As = A.filter(a => a.classId === cid).sort((a, b) => (a.due || '').localeCompare(b.due || ''));
  const st = (await people(ME.role)).filter(p => p.role === 'student' && p.classId === cid && !p.replacedBy).sort((a, b) => a.name.localeCompare(b.name));
  let subs = []; for (const a of As) subs = subs.concat(await list(F.query(col('submissions'), F.where('assignmentId', '==', a.id), F.where('classId', '==', a.classId))));
  const sub = (s, a) => subs.find(x => x.assignmentId === a.id && x.sid === (s.sid || s.id));
  const avg = arr => { const v = arr.filter(x => x != null); return v.length ? Math.round(v.reduce((p, q) => p + q, 0) / v.length) : null };
  const graded = As.filter(a => a.type === 'test' || a.type === 'quiz' || a.type === 'mock' || a.type === 'challenge');
  const cell = (s, a) => { const x = sub(s, a); const late = x && new Date(x.atIso) > new Date(a.due); if (!x) return new Date() > new Date(a.due) ? '<td><span class="gb gb-miss">Missing</span></td>' : '<td><span class="gb gb-na">—</span></td>';
    const p = pctOf(x); return `<td><button class="gb gb-${band(p)}" data-cell="${a.id}|${s.sid || s.id}" title="${esc(s.name)} · ${esc(a.title)}">${p == null ? '✓' : p + '%'}${late ? '<i>late</i>' : ''}</button></td>` };
  if (!st.length) { $('#gb').innerHTML = '<p class="muted">No students in this class yet.</p>'; return }
  if (!As.length) { $('#gb').innerHTML = '<p class="muted">No assignments for this class yet. Use “Set an assignment”.</p>'; return }
  const rowAvg = s => avg(graded.map(a => pctOf(sub(s, a))));
  const done = a => subs.filter(x => x.assignmentId === a.id).length;
  $('#gb').innerHTML = `<div class="gb-sum"><div><b>${avg(st.map(rowAvg)) ?? '—'}${avg(st.map(rowAvg)) != null ? '%' : ''}</b>class average</div><div><b>${As.length}</b>assignments</div><div><b>${st.length}</b>students</div><div><b>${subs.length}/${As.length * st.length}</b>submitted</div></div>
   <div class="scroll gb-wrap"><table class="gb-t"><thead><tr><th class="gb-st">Student</th>${As.map(a => `<th><span class="pill">${typeLabel(a.type)}</span><b>${esc(a.title)}</b><span class="small muted">due ${esc(new Date(a.due).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }))}</span></th>`).join('')}<th>Average</th></tr></thead>
   <tbody>${st.map(s => `<tr><td class="gb-st">${avatar(s, 30)} ${esc(s.name)}</td>${As.map(a => cell(s, a)).join('')}<td><span class="gb gb-${band(rowAvg(s))}">${rowAvg(s) == null ? '—' : rowAvg(s) + '%'}</span></td></tr>`).join('')}</tbody>
   <tfoot><tr><td class="gb-st"><b>Class average</b><br><span class="small muted">submitted</span></td>${As.map(a => { const v = avg(st.map(s => pctOf(sub(s, a)))); return `<td><b>${v == null ? '—' : v + '%'}</b><br><span class="small muted">${done(a)}/${st.length}</span></td>` }).join('')}<td></td></tr></tfoot></table></div>
   <p class="small muted">Green 70% and above · amber 50–69% · red below 50%. Click a score to see the student’s answers and adjust marks.</p><div id="gb-d"></div>`;
  $('#gb-csv').onclick = () => { const rows = [['Student', ...As.map(a => a.title + ' (' + new Date(a.due).toLocaleDateString() + ')'), 'Average %']];
    st.forEach(s => rows.push([s.name, ...As.map(a => { const x = sub(s, a); return x ? (x.total ? `${x.score}/${x.total}` : 'done') : '' }), rowAvg(s) ?? '']));
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n'); const url = URL.createObjectURL(new Blob(['﻿' + csv], { type: 'text/csv' }));
    const l = document.createElement('a'); l.href = url; l.download = (myCs.find(c => c.id === cid).name + ' gradebook.csv').replace(/[\\/:*?"<>|]/g, '-'); document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000) };
  app().querySelectorAll('[data-cell]').forEach(b => b.onclick = () => { const [aid, sid] = b.dataset.cell.split('|'); showSubmission(As.find(a => a.id === aid), st.find(s => (s.sid || s.id) === sid), subs.find(x => x.assignmentId === aid && x.sid === sid), () => gradebook(body, A, myCs)) });
}
async function showSubmission(a, s, x, again) {
  const box = $('#gb-d'); box.innerHTML = '<p class="muted">Loading answers…</p>'; box.scrollIntoView({ block: 'start', behavior: 'smooth' });
  const det = x.detail || []; let items = {};
  if (det.length) { let bank = []; try { bank = await bankFor(a.course) } catch (e) { } bank.forEach(q => items[q.id] = q); (a.custom || []).forEach((c, k) => items['own' + k] = ownQ(c, k)) }
  const total = () => det.reduce((p, d) => p + d.s, 0);
  box.innerHTML = `<div class="card gb-det"><div class="sc-th">${avatar(s, 40)}<b>${esc(s.name)}</b><span class="muted small">${esc(a.title)} · submitted ${esc(fmtDate(x.atIso))}</span><span class="sc-st" id="gbd-s">${x.total ? `${x.score}/${x.total} (${pctOf(x)}%)` : 'Done'}</span></div>
   ${!det.length ? '<p class="muted">No question details for this submission.</p>' : !Object.keys(items).length ? '<p class="muted">The questions could not be loaded. Check your connection and try again.</p>' : det.map((dd, k) => { const q = items[dd.id]; if (!q) return `<div class="gb-q"><span class="small muted">Q${k + 1}</span> ${dd.t === 'm' ? `<b>${dd.s ? '✔' : '✘'}</b> answered ${dd.a || 'none'} (correct ${dd.c})` : dd.s + '/' + dd.max} <span class="muted small">(this question is no longer in the bank)</span></div>`;
     if (dd.t === 'm') return `<div class="gb-q"><span class="small muted">Q${k + 1} · multiple choice</span> <b>${dd.s ? '✔ correct' : '✘ wrong'}</b> · student answered <b>${dd.a || 'nothing'}</b> · correct answer <b>${dd.c}</b><div>${q.stem}</div>${q.table ? '' : `<ol type="A" class="aq-opts">${(q.opts || []).map((o, i) => `<li class="${'ABCD'[i] === dd.c ? 'aq-ok' : ''}${'ABCD'[i] === dd.a && dd.a !== dd.c ? ' aq-bad' : ''}">${o}</li>`).join('')}</ol>`}</div>`;
     return `<div class="gb-q"><span class="small muted">Q${k + 1} · ${esc(q.ref || '')}</span><div>${q.stem}</div>${q.parts.map((pt, j) => `<div class="sqp"><p><b>${pt.p}</b> ${pt.q} <span class="muted">[${pt.m}]</span></p><div class="yours"><span class="small muted">Student’s answer</span><div>${esc(dd.ans[j] || '—')}</div></div><div class="msch"><span class="small muted">Mark scheme</span><ul>${pt.ms.map(m => `<li>${m}</li>`).join('')}</ul></div><label class="mk">Marks <select data-k="${k}" data-j="${j}">${Array.from({ length: pt.m + 1 }, (_, v) => `<option ${v === dd.marks[j] ? 'selected' : ''}>${v}</option>`).join('')}</select> / ${pt.m}</label></div>`).join('')}</div>` }).join('')}
   ${det.some(dd => dd.t === 'w') ? '<button class="btn y" id="gbd-save">Save marks</button> <span id="gbd-ok"></span>' : ''}</div>`;
  box.querySelectorAll('select[data-k]').forEach(sel => sel.onchange = () => { const dd = det[+sel.dataset.k]; dd.marks[+sel.dataset.j] = +sel.value; dd.s = dd.marks.reduce((p, q) => p + q, 0); $('#gbd-s').textContent = `${total()}/${x.total} (${Math.round(total() / x.total * 100)}%)` });
  const sv = $('#gbd-save'); if (sv) sv.onclick = async () => { await F.updateDoc(d('submissions', x.id), { detail: det, score: total(), adjustedBy: ME.name }); $('#gbd-ok').innerHTML = '<span class="sc-ok">Saved ✓</span>'; setTimeout(again, 900) };
}

/* ---- student: my assignments ---- */
async function myAssignments() {
  const S = G.S; if (!S.classId) return { A: [], subs: [] };
  const A = await list(F.query(col('assignments'), F.where('classId', '==', S.classId)));
  const subs = await list(F.query(col('submissions'), F.where('sid', '==', S.sid)));
  A.sort((a, b) => (a.due || '').localeCompare(b.due || '')); return { A, subs };
}
function statusOf(a, subs) { const s = subs.find(x => x.assignmentId === a.id); const over = new Date() > new Date(a.due); return s ? { k: 'done', t: s.total ? `${s.score}/${s.total} · ${pctOf(s)}%` : 'Done', s } : over ? { k: 'late', t: 'Overdue' } : (new Date(a.due) - new Date() < 2 * 864e5 ? { k: 'soon', t: 'Due soon' } : { k: 'open', t: 'To do' }) }
async function myTasks() {
  const S = G.S;
  if (!S.classId) { app().innerHTML = `<h1>Assignments</h1><div class="card"><p>You have not been placed in a class yet. Your teacher will add you to one.</p></div>`; return }
  const cls = await get('classes', S.classId).catch(() => null); const { A, subs } = await myAssignments();
  const open = A.filter(a => statusOf(a, subs).k !== 'done'), done = A.filter(a => statusOf(a, subs).k === 'done');
  const marked = done.map(a => pctOf(statusOf(a, subs).s)).filter(x => x != null); const av = marked.length ? Math.round(marked.reduce((p, q) => p + q, 0) / marked.length) : null;
  const card = a => { const st = statusOf(a, subs); return `<a class="card sc-task sc-${st.k}" href="#task-${a.id}"><div class="sc-th"><span class="pill">${typeLabel(a.type)}</span><b>${esc(a.title)}</b><span class="sc-st ${st.s ? 'gb gb-' + band(pctOf(st.s)) : ''}">${st.t}</span></div><p class="small muted" style="margin:6px 0 0">Due ${esc(fmtDue(a.due))}${a.type === 'test' ? ' · ' + esc(paperName(a.course, a.paper)) + (a.mins > 0 ? ` · ${a.mins} min` : a.mins < 0 ? ' · timed' : ' · untimed') : ''}${a.chapters && a.chapters.length ? ' · Chapters ' + a.chapters.join(', ') : ''}${a.createdByName ? ' · set by ' + esc(a.createdByName) : ''}</p></a>` };
  app().innerHTML = `<h1>Assignments</h1><p class="muted">${esc(cls ? cls.name : '')}${!navigator.onLine ? ' · offline: showing your saved copy' : ''}</p>${av != null ? `<div class="gb-sum"><div><b>${av}%</b>my average</div><div><b>${done.length}</b>completed</div><div><b>${open.length}</b>to do</div></div>` : ''}<h2>To do</h2>${open.map(card).join('') || '<p class="muted">Nothing to do. Well done!</p>'}<h2>Completed</h2>${done.map(card).join('') || '<p class="muted">None yet.</p>'}`;
}
function seeded(id) { let seed = 0; for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 }
async function doTask(id) {
  const S = G.S; const a = await get('assignments', id); if (!a) { app().innerHTML = '<div class="card"><p>This assignment no longer exists.</p></div>'; return }
  const prev = (await list(F.query(col('submissions'), F.where('sid', '==', S.sid)))).find(x => x.assignmentId === id);
  const submit = async (score, total, detail) => { const now = new Date().toISOString(); await F.setDoc(d('submissions', id + '_' + S.sid), { assignmentId: id, classId: S.classId, sid: S.sid, uid: S.uid, name: S.u, score: score ?? null, total: total ?? null, detail: detail || null, atIso: now, at: F.serverTimestamp() }); syncProgress() };
  const head = `<p><a href="#tasks">← Assignments</a></p><h1>${esc(a.title)}</h1><p class="muted">Due ${esc(fmtDue(a.due))}${a.createdByName ? ' · set by ' + esc(a.createdByName) : ''}</p>${a.instructions ? `<div class="card"><p style="margin:0">${esc(a.instructions)}</p></div>` : ''}${prev ? `<p class="sc-ok">You submitted this on ${esc(fmtDate(prev.atIso))}${prev.total ? ` · score ${prev.score}/${prev.total} (${pctOf(prev)}%)` : ''}.</p>` : ''}`;
  if (a.type === 'challenge') {
    if (a.course && a.course !== PAGE_COURSE) { location.replace(PAGE_FOR[a.course] + '#task-' + id); return }
    app().innerHTML = head + '<p class="muted">Loading the challenge…</p>';
    await G.loadAll(); const Q = questionsOf(a, G.allPP());
    let mine = prev ? Object.assign({}, prev) : null; const dispName = (ME && ME.name) || S.u;
    const ctx = { a, Q, head: `<p><a href="#tasks">← Assignments</a> <span class="muted small">· due ${esc(fmtDue(a.due))}${a.createdByName ? ' · set by ' + esc(a.createdByName) : ''}</span></p>${a.instructions ? `<div class="card"><p style="margin:0">${esc(a.instructions)}</p></div>` : ''}`, prev: mine, me: { uid: S.uid, name: dispName },
      board: () => list(F.query(col('boards'), F.where('aid', '==', id), F.where('classId', '==', a.classId))),
      save: async ({ correct, total, time, detail }) => { const p = ctx.prev; const tries = Math.min(3, (p ? (p.tries || 1) : 0) + 1);
        const better = !p || correct > p.score || (correct === p.score && time < (p.bestTime || 1e9)); const now = new Date().toISOString();
        const rec = better ? { assignmentId: id, classId: S.classId, sid: S.sid, uid: S.uid, name: S.u, score: correct, total, detail, bestTime: time, tries, atIso: now, at: F.serverTimestamp() } : Object.assign({}, p, { tries, lastIso: now });
        delete rec.id; await F.setDoc(d('submissions', id + '_' + S.sid), rec);
        try { await F.setDoc(d('boards', id + '_' + S.uid), { aid: id, classId: a.classId, uid: S.uid, name: dispName, best: rec.score, total: rec.total, bestTime: rec.bestTime || time, tries, at: F.serverTimestamp() }) } catch (e) { console.warn('board', e) }
        syncProgress(); return { better, prev: rec } } };
    if (!window.CYC) { app().innerHTML = head + '<div class="card"><p>The challenge could not load. Refresh the page.</p></div>'; return }
    await window.CYC.run(ctx); return;
  }
  if (a.type === 'quiz' || a.type === 'mock' || a.type === 'test') {
    if (a.course && a.course !== PAGE_COURSE) { location.replace(PAGE_FOR[a.course] + '#task-' + id); return }
    await G.loadAll(); const Q = questionsOf(a, G.allPP()); const nT = Q.filter(x => x.type !== 'MCQ').length;
    const st = STD[a.course || PAGE_COURSE] || {}; const marks = Q.filter(x => x.type !== 'MCQ').reduce((p, x) => p + x.parts.reduce((s, q) => s + q.m, 0), 0);
    let mins = a.type === 'mock' ? (a.mins || 0) : a.type === 'quiz' ? 0 : a.mins;
    if (mins < 0) mins = Math.max(1, Math.round((st.mcq ? Q.filter(x => x.type === 'MCQ').length * st.mcq[1] / st.mcq[0] : 0) + (st.theory ? marks * st.theory[1] / st.theory[0] : 0)));
    const canDo = !prev || a.retake !== false;
    app().innerHTML = head + `<div class="card"><p style="margin-top:0">${Q.filter(x => x.type === 'MCQ').length ? Q.filter(x => x.type === 'MCQ').length + ' multiple-choice' : ''}${Q.filter(x => x.type === 'MCQ').length && nT ? ' and ' : ''}${nT ? Q.length - Q.filter(x => x.type === 'MCQ').length + ' written (theory)' : ''} question${Q.length > 1 ? 's' : ''} · ${mins ? mins + ' minutes' : 'untimed'}. You see your score as soon as you finish, and it goes to your teacher automatically.</p>
      ${canDo ? `<button class="btn y" id="tk-go">${prev ? 'Try again' : 'Start'}</button>` : '<p class="muted">Your teacher has not allowed retakes for this assignment.</p>'} ${prev && prev.detail ? '<button class="btn alt" id="tk-rev">See my marked answers</button>' : ''}</div><div id="tk-r"></div>`;
    const go = $('#tk-go'); if (go) go.onclick = () => G.runMock(Q, { name: a.title, type: 'MCQ' }, mins, async (sc, n, det) => { try { await submit(sc, n, det); const el = document.getElementById('sentnote'); if (el) el.textContent = 'Sent to your teacher ✓' } catch (e) { const el = document.getElementById('sentnote'); if (el) el.textContent = 'Saved on this device; it will be sent when you are online.' } }, { title: a.title, sentNote: 'Sending to your teacher…', noRetry: true, lock: true, back: '<a class="btn alt" href="#tasks">Back to assignments</a>' });
    const rv = $('#tk-rev'); if (rv) rv.onclick = () => { const byId = {}; G.allPP().forEach(q => byId[q.id] = q); Q.forEach(q => byId[q.id] = q); $('#tk-r').innerHTML = `<h2>My marked answers</h2>` + prev.detail.map((dd, k) => { const q = byId[dd.id]; if (!q) return ''; return dd.t === 'm' ? `<div class="card gb-q"><span class="small muted">Q${k + 1}</span> ${dd.s ? '✔' : '✘'} your answer ${dd.a || 'none'} · correct answer <b>${dd.c}</b><div>${q.stem}</div><p class="small">${q.exp || ''}</p></div>` : `<div class="card gb-q"><span class="small muted">Q${k + 1} · ${dd.s}/${dd.max}</span><div>${q.stem}</div>${q.parts.map((pt, j) => `<div class="sqp"><p><b>${pt.p}</b> ${pt.q} <span class="muted">[${pt.m}]</span> · <b>${dd.marks[j]}/${pt.m}</b></p><div class="yours"><span class="small muted">Your answer</span><div>${esc(dd.ans[j] || '—')}</div></div><div class="msch"><span class="small muted">Mark scheme</span><ul>${pt.ms.map(m => `<li>${m}</li>`).join('')}</ul></div></div>`).join('')}</div>` }).join('') };
    return;
  }
  if (a.type === 'read') { app().innerHTML = head + `<div class="card"><p>Read and work through these chapters, then mark the assignment as done.</p><ul>${a.chapters.map(n => `<li><a href="${a.course && a.course !== PAGE_COURSE ? PAGE_FOR[a.course] : ''}#ch${String(n).padStart(2, '0')}">Chapter ${n}${G.CH && a.course === PAGE_COURSE ? ': ' + esc(G.CH[n - 1][1]) : ''}</a></li>`).join('')}</ul><button class="btn y" id="tk-done">Mark as done</button></div>` }
  else app().innerHTML = head + `<div class="card"><p>When you have finished this task, mark it as done.</p><button class="btn y" id="tk-done">Mark as done</button></div>`;
  $('#tk-done').onclick = async () => { await submit(null, null); $('#tk-done').outerHTML = '<p class="sc-ok">Marked as done ✓ <a href="#tasks">Back to assignments</a></p>' };
}

/* ---- student home: upcoming assignments; progress summary sync for teachers ---- */
async function homeWidget() {
  const S = G.S; if (!S || !S.fb || S.r !== 'student' || !(await init())) return;
  const box = document.createElement('section'); box.className = 'panel sc-home'; const anchor = app().querySelector('.welcome') || app().firstElementChild; if (!anchor) return;
  try { const { A, subs } = await myAssignments(); const open = A.filter(a => statusOf(a, subs).k !== 'done').slice(0, 4);
    box.innerHTML = `<h2>My assignments <a class="small" href="#tasks" style="float:right">See all</a></h2>${open.length ? `<ul class="reslist">${open.map(a => { const st = statusOf(a, subs); return `<li><a href="#task-${a.id}"><span class="pill sc-${st.k}">${st.t}</span><div><b>${esc(a.title)}</b><span>Due ${esc(fmtDue(a.due))}</span></div></a></li>` }).join('')}</ul>` : '<p class="muted">No assignments due. Well done!</p>'}`;
    anchor.after(box) } catch (e) { }
  syncProgress();
}
let lastSync = 0;
async function syncProgress() {
  const S = G.S; if (!S || !S.fb || S.r !== 'student' || !navigator.onLine || Date.now() - lastSync < 60000) return; lastSync = Date.now();
  try { const P = G.P || {}; const att = P.att || {}; const q = (P.quiz || []).slice(-1)[0], m = (P.mocks || []).slice(-1)[0];
    await F.setDoc(d('progress', S.sid), { sid: S.sid, classId: S.classId, name: S.u, course: PAGE_COURSE, done: Object.values(P.done || {}).filter(Boolean).length, tried: Object.keys(att).length, correct: Object.values(att).filter(Boolean).length, lastQuiz: q ? `${q.s}/${q.n}` : null, lastMock: m ? `${m.s}/${m.n}` : null, at: F.serverTimestamp() }, { merge: true }) } catch (e) { }
}


/* ---- numbers for the admin dashboard ---- */
async function adminStats() {
  if (!(await init()) || !auth.currentUser || !ME || ME.role !== 'admin') return null;
  const cs = await classes(); const ps = (await people('admin')).filter(p => !p.replacedBy); const A = await list(F.query(col('assignments')));
  const cn = id => (cs.find(c => c.id === id) || {}).name || '';
  const ts = u => u.createdAt && u.createdAt.toDate ? u.createdAt.toDate().getTime() : 0;
  const newest = ps.filter(p => p.role !== 'admin').sort((a, b) => ts(b) - ts(a)).slice(0, 6).map(u => ({ name: u.name, role: u.role, cls: u.classId ? cn(u.classId) : '', by: u.createdByName && u.createdBy !== ME.id ? u.createdByName : '', av: avatar(u, 36) }));
  const now = new Date(); const due = A.filter(a => new Date(a.due) >= now).sort((a, b) => a.due.localeCompare(b.due)).slice(0, 6).map(a => ({ title: a.title, type: typeLabel(a.type), cls: cn(a.classId), when: fmtDue(a.due) }));
  return { classes: cs.length, teachers: ps.filter(p => p.role === 'teacher').length, students: ps.filter(p => p.role === 'student').length, assignments: A.length, newest, due };
}

/* ---- change own password (everyone with a school account) ---- */
async function changePassword() {
  if (!(await init()) || !auth.currentUser) return;
  app().innerHTML = `<div class="card sc-narrow"><h1 style="margin-top:0">Change my password</h1>${G.S && G.S.mustPw ? '<p class="tip">For security, please choose a new password before you continue. Use at least 12 characters, and do not reuse a password from anywhere else.</p>' : ''}<label for="cp-o">Current password</label><input type="password" id="cp-o" autocomplete="current-password"><label for="cp-n">New password (at least 8 characters)</label><input type="password" id="cp-n" autocomplete="new-password"><div id="cp-e" class="err hide" role="alert"></div><button class="btn y" id="cp-go" style="margin-top:12px">Change password</button></div>`;
  $('#cp-go').onclick = async () => { const er = $('#cp-e'); er.classList.add('hide'); const o = $('#cp-o').value, n = $('#cp-n').value; const minL = G.S && G.S.r === 'admin' ? 12 : 8; if (n.length < minL) { er.textContent = `Use at least ${minL} characters.`; er.classList.remove('hide'); return } if (n === o) { er.textContent = 'Choose a password different from the current one.'; er.classList.remove('hide'); return }
    try { await F.reauthenticateWithCredential(auth.currentUser, F.EmailAuthProvider.credential(auth.currentUser.email, o)); await F.updatePassword(auth.currentUser, n); try { await F.deleteDoc(d('secrets', auth.currentUser.uid)) } catch (e) { } try { await F.updateDoc(d('users', auth.currentUser.uid), ME && ME.role === 'admin' ? { pwChanged: true, pwSetAt: new Date().toISOString() } : { pwChanged: true }) } catch (e) { }
      if (G.S && G.S.mustPw) { if (ME && ME.role === 'admin') { delete G.S.mustPw; localStorage.setItem('cy-session', JSON.stringify(G.S)) } }
      app().innerHTML = '<div class="card sc-narrow"><h1 style="margin-top:0">Password changed ✓</h1><p>Use your new password next time you sign in.</p><a class="btn" href="#home">Back to home</a></div>' }
    catch (e) { er.textContent = /wrong-password|invalid-credential/.test(e.code) ? 'Your current password is not right.' : (e.message || 'Could not change the password.'); er.classList.remove('hide') } };
}

const CSS = `.sc-av{border-radius:50%;object-fit:cover;flex:none;vertical-align:middle}.sc-ini{display:inline-grid;place-items:center;background:#1d7fd1;color:#fff;font:700 14px Lexend,system-ui,sans-serif}
.sc-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:12px;margin:10px 0 18px}.sc-stats>div{background:var(--card,#fff);border:1px solid var(--line,#dde3ee);border-radius:14px;padding:14px 16px;display:flex;flex-direction:column;gap:2px}.sc-stats b{font:700 28px Lexend,system-ui,sans-serif;color:var(--blue,#1d7fd1)}
.sc-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:12px}.sc-form input,.sc-form select{width:100%}
.sc-people{display:grid;gap:10px}.sc-person{display:flex;gap:12px;align-items:flex-start;padding:12px;border:1px solid var(--line,#dde3ee);border-radius:12px}.sc-pi{display:flex;flex-direction:column;gap:6px;flex:1;min-width:0}.sc-pi .row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.sc-chips{display:flex;flex-wrap:wrap;gap:6px}.sc-chip{display:inline-flex;gap:6px;align-items:center;padding:4px 10px;border:1px solid var(--line,#dde3ee);border-radius:999px;font-size:14px;cursor:pointer}
.sc-cred{display:flex;gap:14px;align-items:flex-start;margin-top:14px;padding:14px;border:2px dashed #1c9a6c;border-radius:12px;background:color-mix(in srgb,#1c9a6c 7%,transparent)}.sc-cred>div{display:flex;flex-direction:column;gap:4px;flex:1}
.sc-kv{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:6px 0}.sc-kv.inline{display:inline-grid;margin:0}.sc-kv code{font-size:16px;font-weight:700}
.sc-task{display:block;text-decoration:none;color:var(--ink)}.sc-th{display:flex;gap:10px;align-items:center;flex-wrap:wrap}.sc-th b{font-size:17px}.sc-st{margin-left:auto;font-weight:700}
.sc-late{color:#c0392b;font-weight:700}.sc-ok{color:#1c9a6c;font-weight:700}.sc-task.sc-late{border-left:5px solid #c0392b}.sc-task.sc-soon{border-left:5px solid #f2b705}.sc-task.sc-done{border-left:5px solid #1c9a6c}.sc-task.sc-open{border-left:5px solid #1d7fd1}
.pill.sc-late{background:#fde8e6;color:#c0392b}.pill.sc-soon{background:#fff4cc;color:#7a5a00}.pill.sc-open{background:#e6f0fb;color:#1d5fa0}
.sc-prog{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:6px;font-size:14px}.sc-narrow{max-width:520px}.sc-narrow input{width:100%}.sc-up input{max-width:190px}.sc-home{margin-top:18px}.sc-tabs{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 16px;border-bottom:2px solid var(--line,#dde3ee)}.sc-tabs button{border:0;background:none;padding:10px 14px;font:600 16px Lexend,system-ui,sans-serif;color:var(--muted,#667);cursor:pointer;border-bottom:3px solid transparent;margin-bottom:-2px}.sc-tabs button[aria-selected=true]{color:var(--ink);border-color:var(--blue,#1d7fd1)}
.gb-sum{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:8px 0 14px}.gb-sum>div{background:var(--card,#fff);border:1px solid var(--line,#dde3ee);border-radius:12px;padding:10px 14px;display:flex;flex-direction:column;font-size:14px;color:var(--muted)}.gb-sum b{font:700 24px Lexend,system-ui,sans-serif;color:var(--ink)}
.gb-wrap{border:1px solid var(--line,#dde3ee);border-radius:12px;background:var(--card,#fff)}.gb-t{border-collapse:separate;border-spacing:0;width:100%;font-size:14.5px}.gb-t th,.gb-t td{padding:8px 10px;border-bottom:1px solid var(--line,#dde3ee);text-align:center;vertical-align:middle;white-space:nowrap}
.gb-t thead th{background:color-mix(in srgb,var(--ink) 4%,var(--card,#fff));position:sticky;top:0;vertical-align:bottom}.gb-t thead th b{display:block;max-width:150px;white-space:normal;line-height:1.2;margin:4px auto 2px;font-size:13.5px}
.gb-t .gb-st{position:sticky;left:0;background:var(--card,#fff);text-align:left;z-index:1;min-width:170px}.gb-t thead .gb-st{z-index:2}.gb-t tfoot td{background:color-mix(in srgb,var(--ink) 4%,var(--card,#fff))}
.gb{display:inline-flex;flex-direction:column;align-items:center;min-width:58px;padding:4px 8px;border-radius:8px;border:0;font:700 14px Lexend,system-ui,sans-serif;cursor:pointer}.gb i{font:600 10px system-ui;font-style:normal;opacity:.85}
.gb-hi{background:#dcf5e8;color:#0f6b43}.gb-mid{background:#fff2c9;color:#7a5a00}.gb-lo{background:#fde3df;color:#a3261a}.gb-na{background:transparent;color:var(--muted);cursor:default}.gb-miss{background:#f1f2f6;color:#8a8fa3;font-weight:600;font-size:12.5px;cursor:default}
.gb-det{margin-top:16px;border:2px solid var(--blue,#1d7fd1)}.gb-q{padding:10px 0;border-bottom:1px solid var(--line,#dde3ee)}.aq-opts{margin:6px 0 0;padding-left:28px}.aq-opts li{padding:2px 6px;border-radius:6px}.aq-ok{background:var(--okbg,#eafaf0);color:var(--ok,#15803d);font-weight:600}.aq-bad{background:var(--badbg,#fdeeee);color:var(--bad,#b91c1c)}.aq-acts{display:flex;gap:6px;flex-wrap:wrap;margin-top:8px}.aq-hit{display:flex;gap:12px;align-items:center;justify-content:space-between;padding:8px 0;border-bottom:1px solid var(--line,#dde3ee)}.aq-box:empty{display:none}.aq-box{margin-top:10px}.lbl{display:block;font-weight:600;margin-bottom:6px}`;
function css() { if (!document.getElementById('sc-css')) { const s = document.createElement('style'); s.id = 'sc-css'; s.textContent = CSS; document.head.appendChild(s) } }
css();

window.CYS = { allowedCourses, adminStats, enabled, init, login, logout, refresh, redirect, nav, route, restrictUI, syncProgress, changePassword };
if (G.S && G.S.fb) init().then(ok => { if (ok) refresh() });
// this file loads after the page's first render: redraw the menu and, if needed, the page
try { G.applyRole(); if (G.S && (/^#(school|tasks|task-|change-password)/.test(location.hash) || allowedCourses())) G.route() } catch (e) { }
})();
