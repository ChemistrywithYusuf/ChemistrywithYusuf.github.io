/* Chemistry with Yusuf – school system: classes, teachers, students, assignments.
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
const COURSE_NAME = { '9701': 'AS Level Chemistry (9701)', '0620': 'IGCSE Chemistry (0620)', 'a2': 'A Level Chemistry (9701)' };
const CONTENT = [['0620', 'IGCSE'], ['9701', 'AS Level'], ['a2', 'A Level']];
const cLabel = c => (CONTENT.find(x => x[0] === c) || [0, c])[1];
const PAGE_COURSE = /igcse\.html/i.test(location.pathname) ? '0620' : '9701';
const PAGE_FOR = { '9701': 'index.html', '0620': 'igcse.html' };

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
    F = window.FBSDK;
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
  const name = u.trim().toLowerCase();
  if (await init()) {
    let rec = null; try { rec = await Promise.race([get('usernames', name), new Promise((_, r) => setTimeout(() => r(new Error('timeout')), 6000))]) } catch (e) { }
    if (rec) {
      if (rec.disabled) return { err: 'blocked' };
      try { await F.signInWithEmailAndPassword(auth, rec.email, p) } catch (e) { const c = e.code || ''; return { err: /network/.test(c) ? 'net' : /too-many/.test(c) ? 'many' : 'badpw' } }
      await loadMe(); if (!ME) return { err: 'nouser' }; if (ME.disabled) { await F.signOut(auth); return { err: 'blocked' } }
      return { role: ME.role, name: ME.name, extra: sessionExtra(ME) };
    }
  }
  return legacy(u, p);
}
function sessionExtra(m) { return { fb: true, uid: m.id, sid: m.sid || m.id, uname: m.username, classId: m.classId || null, classIds: m.classIds || [], course: m.course || null, content: Array.isArray(m.content) ? m.content : null, courses: m.courses || null, photo: m.photo || null } }
async function logout() { try { if (await init()) await F.signOut(auth) } catch (e) { } ME = null }

/* Keep the saved session in step with the latest record (class or course may have changed). */
async function refresh() {
  const S = G.S; if (!S || !S.fb || !(await init())) return;
  if (!auth.currentUser) return; await loadMe(); if (!ME) return;
  Object.assign(S, sessionExtra(ME), { u: ME.name, r: ME.role }); localStorage.setItem('cy-session', JSON.stringify(S));
  if (ME.disabled) { localStorage.removeItem('cy-session'); location.reload() }
}
/* Students and teachers see only the course(s) of their class(es). */
function allowedCourses() { const S = G.S; if (!S || !S.fb || S.r === 'admin') return null;
  if (Array.isArray(S.content) && S.content.length) return S.content;
  if (S.r === 'student') return S.course ? [S.course] : null; return S.courses && S.courses.length ? S.courses : null }
function redirect() { const a = allowedCourses(); if (!a) return false;
  const h = (location.hash || '#home').slice(1); if (/^(school|tasks|task-|change-password)/.test(h)) return false;
  if (PAGE_COURSE === '0620' && !a.includes('0620')) { location.replace(a.includes('9701') ? 'index.html#home' : 'index.html#alevel'); return true }
  if (PAGE_COURSE === '9701') { if (!a.includes('9701') && !a.includes('a2')) { location.replace('igcse.html#home'); return true }
    if (!a.includes('9701') && h !== 'alevel' && h !== 'home') { location.replace('index.html#alevel'); return true } }
  return false }
function restrictUI() {
  const a = allowedCourses(); const cs = document.getElementById('coursesel');
  if (cs) [...cs.options].forEach(o => { const c = o.value; if (a && !a.includes(c)) o.disabled = o.hidden = true });
  if (a) document.querySelectorAll('.course-card').forEach(cc => { const h = cc.getAttribute('href') || ''; const c = /igcse/.test(h) ? '0620' : /alevel/.test(h) ? 'a2' : '9701'; if (!a.includes(c)) cc.style.display = 'none' });
}

/* ---- navigation ---- */
function nav(NAV, S) {
  if (!S) return;
  if (S.r === 'admin' && !S.view) NAV.admin.splice(1, 0, ['school', 'School'], ['school-tasks', 'Assignments']);
  const r = S.r === 'admin' && S.view ? S.view : S.r;
  if (r === 'teacher' && S.fb) NAV.teacher.splice(1, 0, ['school', 'My classes'], ['school-tasks', 'Assignments']);
  if (r === 'student' && S.fb) NAV.student.splice(1, 0, ['tasks', 'Assignments']);
}

/* ---- router hook: returns true if it handled the page ---- */
async function route(h, R) {
  const S = G.S;
  if (h === 'change-password') { await changePassword(); return true }
  if (!/^(school|school-tasks|tasks|task-)/.test(h)) { setTimeout(restrictUI, 0); if (h === 'home') setTimeout(homeWidget, 0); return false }
  const el = app();
  if (!enabled()) { el.innerHTML = notConfigured(); return true }
  el.innerHTML = '<p class="muted">Loading…</p>';
  if (!(await init())) { el.innerHTML = `<div class="card"><h2>School system unavailable</h2><p>The school system could not start. Check your internet connection and reload.</p></div>`; return true }
  try {
    if (S.r === 'admin' && !S.view && !(auth.currentUser && ME && ME.role === 'admin')) { await adminConnect(); return true }
    if (h === 'school') { if (R === 'admin') await adminSchool(); else if (R === 'teacher') await teacherSchool(); else location.hash = '#tasks' }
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
        await F.setDoc(d('users', c.user.uid), { name: 'Yusuf Al-mustapha Muhammad', username: ADMIN_USER, role: 'admin', sid: c.user.uid, createdAt: F.serverTimestamp() });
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
  if (mine.length) for (let i = 0; i < mine.length; i += 10) (await list(F.query(col('users'), F.where('classId', 'in', mine.slice(i, i + 10))))).forEach(u => out[u.id] = u);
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
  <div class="card"><h2 style="margin-top:0">Classes</h2><div class="sc-form"><div><label for="nc-n">New class name</label><input id="nc-n" placeholder="e.g. 26/27 IGCSE Year 10"></div><div><label for="nc-c">Course</label><select id="nc-c"><option value="9701">AS Level Chemistry (9701)</option><option value="0620">IGCSE Chemistry (0620)</option><option value="a2">A Level Chemistry (9701)</option></select></div><div style="align-self:end"><button class="btn" id="nc-go">Create class</button></div></div>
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
async function tasksManage() {
  const R = ME.role; const cs = await classes(); const myCs = R === 'admin' ? cs : cs.filter(c => (ME.classIds || []).includes(c.id));
  let A = []; for (let i = 0; i < myCs.length; i += 10) A = A.concat(await list(F.query(col('assignments'), F.where('classId', 'in', myCs.slice(i, i + 10).map(c => c.id)))));
  A.sort((a, b) => (b.due || '').localeCompare(a.due || ''));
  const chs = (G.CH || []).map(c => c[0]);
  app().innerHTML = `<h1>Assignments</h1>${myCs.length ? `<div class="card"><h2 style="margin-top:0">Set an assignment</h2>
   <div class="sc-form"><div><label for="as-c">Class</label><select id="as-c">${myCs.map(c => `<option value="${c.id}" data-course="${c.course}">${esc(c.name)}</option>`).join('')}</select></div>
   <div><label for="as-t">Type</label><select id="as-t"><option value="quiz">Quiz (multiple choice, marked automatically)</option><option value="mock">Mock exam (timed, marked automatically)</option><option value="read">Read chapter notes</option><option value="task">Other task (students tick when done)</option></select></div>
   <div><label for="as-n">Title</label><input id="as-n" placeholder="e.g. Bonding check"></div>
   <div><label for="as-d">Deadline</label><input type="datetime-local" id="as-d"></div>
   <div id="as-qw"><label for="as-q">Questions</label><select id="as-q"><option>5</option><option selected>10</option><option>15</option><option>20</option><option>30</option><option>40</option></select></div>
   <div id="as-mw"><label for="as-m">Time limit (minutes)</label><input id="as-m" type="number" min="5" max="180" value="30"></div></div>
   <label for="as-i">Instructions (optional)</label><textarea id="as-i" rows="2" class="sqa"></textarea>
   <p class="small muted" id="as-chl">Chapters</p><div class="sc-chips" id="as-ch"></div>
   <div id="as-e" class="err hide" role="alert"></div><button class="btn y" id="as-go">Set assignment</button></div>` : '<div class="card"><p>You need a class before you can set assignments. Ask the administrator.</p></div>'}
  <h2>Set assignments</h2>${A.length ? A.map(a => `<div class="card sc-task"><div class="sc-th"><span class="pill">${typeLabel(a.type)}</span><b>${esc(a.title)}</b><span class="muted small">${esc((cs.find(c => c.id === a.classId) || {}).name || '')} · due ${esc(fmtDue(a.due))}</span><button class="btn alt sm" data-res="${a.id}">Results</button><button class="btn alt sm" data-adel="${a.id}">Delete</button></div><div id="res-${a.id}"></div></div>`).join('') : '<p class="muted">None yet.</p>'}`;
  if (myCs.length) {
    const drawCh = async () => { const course = $('#as-c').selectedOptions[0].dataset.course; const titles = course === PAGE_COURSE ? (G.CH || []) : null;
      const list22 = titles ? titles.map(c => [c[0], c[1]]) : Array.from({ length: 22 }, (_, i) => [i + 1, 'Chapter ' + (i + 1)]);
      $('#as-ch').innerHTML = list22.map(([n, t]) => `<label class="sc-chip"><input type="checkbox" value="${n}"> ${n}. ${esc(t)}</label>`).join('');
      if (!titles) $('#as-chl').textContent = 'Chapters (open this page in the ' + (course === '0620' ? 'IGCSE' : 'AS Level') + ' course to see chapter names)' };
    const syncT = () => { const t = $('#as-t').value; $('#as-qw').style.display = t === 'quiz' || t === 'mock' ? '' : 'none'; $('#as-mw').style.display = t === 'mock' ? '' : 'none' };
    $('#as-c').onchange = drawCh; $('#as-t').onchange = syncT; drawCh(); syncT();
    const dd = new Date(Date.now() + 7 * 864e5); dd.setHours(18, 0, 0, 0); $('#as-d').value = new Date(dd - dd.getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
    $('#as-go').onclick = async () => {
      const er = $('#as-e'); er.classList.add('hide'); const t = $('#as-t').value; const ch = [...app().querySelectorAll('#as-ch input:checked')].map(x => +x.value);
      const title = $('#as-n').value.trim() || ({ quiz: 'Quiz', mock: 'Mock exam', read: 'Read notes', task: 'Task' }[t] + (ch.length ? ' · Ch ' + ch.join(', ') : ''));
      if ((t === 'read') && !ch.length) { er.textContent = 'Choose the chapter(s) to read.'; er.classList.remove('hide'); return }
      if (!$('#as-d').value) { er.textContent = 'Choose a deadline.'; er.classList.remove('hide'); return }
      const c = myCs.find(x => x.id === $('#as-c').value);
      await F.addDoc(col('assignments'), { classId: c.id, course: c.course, type: t, title, chapters: ch, n: +$('#as-q').value, mins: t === 'mock' ? +$('#as-m').value : 0, instructions: $('#as-i').value.trim(), due: new Date($('#as-d').value).toISOString(), createdBy: ME.id, createdByName: ME.name, createdAt: F.serverTimestamp() });
      tasksManage();
    };
  }
  app().querySelectorAll('[data-adel]').forEach(b => b.onclick = async () => { if (b.dataset.conf) { await F.deleteDoc(d('assignments', b.dataset.adel)); tasksManage() } else { b.dataset.conf = 1; b.textContent = 'Press again to delete' } });
  app().querySelectorAll('[data-res]').forEach(b => b.onclick = async () => {
    const a = A.find(x => x.id === b.dataset.res); const box = $('#res-' + a.id); box.innerHTML = '<p class="muted small">Loading…</p>';
    const subs = await list(F.query(col('submissions'), F.where('assignmentId', '==', a.id)));
    const st = (await people(R)).filter(p => p.role === 'student' && p.classId === a.classId && !p.replacedBy);
    box.innerHTML = `<div class="scroll"><table class="t"><thead><tr><th>Student</th><th>Status</th><th>Score</th><th>Submitted</th></tr></thead><tbody>${st.map(s => { const x = subs.find(y => y.sid === (s.sid || s.id)); const late = x && x.at && new Date(x.atIso || 0) > new Date(a.due);
      return `<tr><td>${avatar(s, 28)} ${esc(s.name)}</td><td>${x ? (late ? '<span class="sc-late">Late</span>' : '<span class="sc-ok">Done</span>') : new Date() > new Date(a.due) ? '<span class="sc-late">Missing</span>' : '<span class="muted">Not yet</span>'}</td><td>${x && x.total ? `${x.score}/${x.total} (${Math.round(x.score / x.total * 100)}%)` : x ? '✓' : ''}</td><td>${x ? esc(fmtDate(x.atIso)) : ''}</td></tr>` }).join('') || '<tr><td colspan="4" class="muted">No students in this class.</td></tr>'}</tbody></table></div>`;
  });
}
const typeLabel = t => ({ quiz: 'Quiz', mock: 'Mock', read: 'Reading', task: 'Task' }[t] || 'Task');
const fmtDue = s => { const x = new Date(s); return x.toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) };

/* ---- student: my assignments ---- */
async function myAssignments() {
  const S = G.S; if (!S.classId) return { A: [], subs: [] };
  const A = await list(F.query(col('assignments'), F.where('classId', '==', S.classId)));
  const subs = await list(F.query(col('submissions'), F.where('sid', '==', S.sid)));
  A.sort((a, b) => (a.due || '').localeCompare(b.due || '')); return { A, subs };
}
function statusOf(a, subs) { const s = subs.find(x => x.assignmentId === a.id); const over = new Date() > new Date(a.due); return s ? { k: 'done', t: s.total ? `Done · ${s.score}/${s.total}` : 'Done', s } : over ? { k: 'late', t: 'Overdue' } : (new Date(a.due) - new Date() < 2 * 864e5 ? { k: 'soon', t: 'Due soon' } : { k: 'open', t: 'To do' }) }
async function myTasks() {
  const S = G.S;
  if (!S.classId) { app().innerHTML = `<h1>Assignments</h1><div class="card"><p>You have not been placed in a class yet. Your teacher will add you to one.</p></div>`; return }
  const cls = await get('classes', S.classId).catch(() => null); const { A, subs } = await myAssignments();
  const open = A.filter(a => statusOf(a, subs).k !== 'done'), done = A.filter(a => statusOf(a, subs).k === 'done');
  const card = a => { const st = statusOf(a, subs); return `<a class="card sc-task sc-${st.k}" href="#task-${a.id}"><div class="sc-th"><span class="pill">${typeLabel(a.type)}</span><b>${esc(a.title)}</b><span class="sc-st">${st.t}</span></div><p class="small muted" style="margin:6px 0 0">Due ${esc(fmtDue(a.due))}${a.chapters && a.chapters.length ? ' · Chapters ' + a.chapters.join(', ') : ''}${a.createdByName ? ' · set by ' + esc(a.createdByName) : ''}</p></a>` };
  app().innerHTML = `<h1>Assignments</h1><p class="muted">${esc(cls ? cls.name : '')}${!navigator.onLine ? ' · offline: showing your saved copy' : ''}</p><h2>To do</h2>${open.map(card).join('') || '<p class="muted">Nothing to do. Well done!</p>'}<h2>Completed</h2>${done.map(card).join('') || '<p class="muted">None yet.</p>'}`;
}
async function doTask(id) {
  const S = G.S; const a = await get('assignments', id); if (!a) { app().innerHTML = '<div class="card"><p>This assignment no longer exists.</p></div>'; return }
  const prev = (await list(F.query(col('submissions'), F.where('sid', '==', S.sid)))).find(x => x.assignmentId === id);
  const submit = async (score, total) => { const now = new Date().toISOString(); await F.setDoc(d('submissions', id + '_' + S.sid), { assignmentId: id, classId: S.classId, sid: S.sid, uid: S.uid, name: S.u, score: score ?? null, total: total ?? null, atIso: now, at: F.serverTimestamp() }); syncProgress() };
  const head = `<p><a href="#tasks">← Assignments</a></p><h1>${esc(a.title)}</h1><p class="muted">Due ${esc(fmtDue(a.due))}${a.createdByName ? ' · set by ' + esc(a.createdByName) : ''}</p>${a.instructions ? `<div class="card"><p style="margin:0">${esc(a.instructions)}</p></div>` : ''}${prev ? `<p class="sc-ok">You submitted this on ${esc(fmtDate(prev.atIso))}${prev.total ? ` with ${prev.score}/${prev.total}` : ''}. You can do it again; your latest attempt is kept.</p>` : ''}`;
  if (a.type === 'quiz' || a.type === 'mock') {
    if (a.course && a.course !== PAGE_COURSE) { location.replace(PAGE_FOR[a.course] + '#task-' + id); return }
    await G.loadAll(); const pool = G.allPP().filter(x => x.type === 'MCQ' && (!a.chapters || !a.chapters.length || a.chapters.includes(x.chapter)));
    let seed = 0; for (const ch of id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const Q = pool.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]).slice(0, a.n || 10).sort((p, q) => p.chapter - q.chapter);
    app().innerHTML = head + `<div class="card"><p>${Q.length} questions${a.type === 'mock' && a.mins ? ` · ${a.mins} minutes` : ''}. Your score is sent to your teacher when you finish.</p><button class="btn y" id="tk-go">Start</button></div>`;
    $('#tk-go').onclick = () => G.runMock(Q, (G.PAPERS || [])[0] || { name: 'Quiz', type: 'MCQ' }, a.type === 'mock' ? (a.mins || 0) : 0, async (sc, n) => { await submit(sc, n); const bar = document.querySelector('h1'); if (bar) bar.insertAdjacentHTML('afterend', `<p class="sc-ok">Submitted to your teacher ✓ <a href="#tasks">Back to assignments</a></p>`) });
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
  app().innerHTML = `<div class="card sc-narrow"><h1 style="margin-top:0">Change my password</h1><label for="cp-o">Current password</label><input type="password" id="cp-o" autocomplete="current-password"><label for="cp-n">New password (at least 8 characters)</label><input type="password" id="cp-n" autocomplete="new-password"><div id="cp-e" class="err hide" role="alert"></div><button class="btn y" id="cp-go" style="margin-top:12px">Change password</button></div>`;
  $('#cp-go').onclick = async () => { const er = $('#cp-e'); er.classList.add('hide'); const o = $('#cp-o').value, n = $('#cp-n').value; if (n.length < 8) { er.textContent = 'Use at least 8 characters.'; er.classList.remove('hide'); return }
    try { await F.reauthenticateWithCredential(auth.currentUser, F.EmailAuthProvider.credential(auth.currentUser.email, o)); await F.updatePassword(auth.currentUser, n); try { await F.deleteDoc(d('secrets', auth.currentUser.uid)) } catch (e) { } try { await F.updateDoc(d('users', auth.currentUser.uid), { pwChanged: true }) } catch (e) { }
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
.sc-prog{display:flex;flex-wrap:wrap;gap:6px 16px;margin-top:6px;font-size:14px}.sc-narrow{max-width:520px}.sc-narrow input{width:100%}.sc-up input{max-width:190px}.sc-home{margin-top:18px}.lbl{display:block;font-weight:600;margin-bottom:6px}`;
function css() { if (!document.getElementById('sc-css')) { const s = document.createElement('style'); s.id = 'sc-css'; s.textContent = CSS; document.head.appendChild(s) } }
css();

window.CYS = { adminStats, enabled, init, login, logout, refresh, redirect, nav, route, restrictUI, syncProgress, changePassword };
if (G.S && G.S.fb) init().then(ok => { if (ok) refresh() });
// this file loads after the page's first render: redraw the menu and, if needed, the page
try { G.applyRole(); if (G.S && (/^#(school|tasks|task-|change-password)/.test(location.hash) || allowedCourses())) G.route() } catch (e) { }
})();
