/* Learn with Yusuf – subjects.
   To add a subject later: add one entry to SUBJECTS (id, name, colour, blurb, courses)
   and its course pages. Everything else (subjects page, header menu) updates itself. */
window.SUBJECTS = [
  {
    id: 'chemistry', name: 'Chemistry', color: '#1d7fd1', art: 'Atomic structure',
    blurb: 'Notes, simulations, games, quizzes and original practice questions.',
    courses: [
      { id: '9701', name: 'AS Level Chemistry 9701', short: 'AS Level · 9701', url: 'index.html#home' },
      { id: '0620', name: 'IGCSE Chemistry 0620', short: 'IGCSE · 0620', url: 'igcse.html#home' },
      { id: 'a2', name: 'A Level Chemistry 9701, Paper 4', short: 'A Level · Paper 4', url: 'alevel.html#home' }
    ]
  },
  {
    id: 'psychology', name: 'Psychology', color: '#0f766e', art: 'Psychology',
    blurb: 'IGCSE (six topics, 18 named studies), AS Level (approaches, 12 core studies) and A Level (four specialist options, 20 key studies), with exam-style practice.',
    courses: [
      { id: '9990', name: 'AS Level Psychology 9990', short: 'AS Level · 9990', url: 'psych-as.html#home' },
      { id: '0266', name: 'IGCSE Psychology 0266', short: 'IGCSE · 0266', url: 'psych-igcse.html#home' },
      { id: '9990a', name: 'A Level Psychology 9990', short: 'A Level · 9990', url: 'psych-a2.html#home' }
    ]
  },
  {
    id: 'mathematics', name: 'Mathematics', color: '#1d4ed8', art: 'Mathematics',
    blurb: 'IGCSE (Extended, Papers 2 and 4), AS Level (Papers 1, 2 and 4) and A Level (Papers 3, 5 and 6), with interactive graphs and exam-style practice.',
    courses: [
      { id: '9709', name: 'AS Level Mathematics 9709', short: 'AS Level · 9709', url: 'maths-as.html#home' },
      { id: '0580', name: 'IGCSE Mathematics 0580', short: 'IGCSE · 0580', url: 'maths-igcse.html#home' },
      { id: '9709a', name: 'A Level Mathematics 9709', short: 'A Level · 9709', url: 'maths-a2.html#home' }
    ]
  }
];
window.SUBJECT = /psych/i.test(location.pathname) ? 'psychology' : /maths/i.test(location.pathname) ? 'mathematics' : 'chemistry'; // the subject this page belongs to

(function () {
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const cur = () => SUBJECTS.find(s => s.id === SUBJECT) || SUBJECTS[0];
  // courses this person may open (null = all, e.g. admin); comes from the school system
  const allowed = () => { try { return window.CYS && CYS.allowedCourses ? CYS.allowedCourses() : null } catch (e) { return null } };
  const ok = c => { if (c.soon) return false; const a = allowed(); return !a || a.includes(c.id) };

  // header: course menu grouped by subject, subject name under the hub name
  function header() {
    const sel = document.getElementById('coursesel'); if (!sel) return; if (sel.dataset.subj) { try { window.CYS && CYS.restrictUI && CYS.restrictUI() } catch (e) { } return; }
    const v = sel.value; sel.dataset.subj = 1;
    sel.innerHTML = SUBJECTS.map(s => `<optgroup label="${esc(s.name)}">${s.courses.map(c => `<option value="${c.id}"${c.soon ? ' disabled data-soon="1"' : ''}>${esc(c.name)}${c.soon ? ' (coming soon)' : ''}</option>`).join('')}</optgroup>`).join('');
    sel.value = v;
    sel.onchange = e => { const c = SUBJECTS.flatMap(x => x.courses).find(x => x.id === e.target.value); if (c && c.url) { const [pg, h] = c.url.split('#'); if (location.pathname.endsWith('/' + pg) || (pg === 'index.html' && /\/$/.test(location.pathname))) location.hash = '#' + (h || 'home'); else location.href = c.url } };
    try { window.CYS && CYS.restrictUI && CYS.restrictUI() } catch (e) { }
    const b = document.querySelector('a.brand'); if (b) { b.href = '#subjects'; b.title = 'All subjects'; }
  }

  function page(app) {
    const art = s => window.chArt ? chArt(s.art, 1) : '';
    app.innerHTML = `<section class="subj-hero"><h1>Learn with Yusuf</h1>
      <p>Choose a subject, then your course.</p></section>
      <div class="subj-grid">${SUBJECTS.map(s => `<article class="subj-card${s.courses.some(ok) ? '' : ' off'}" style="--sc:${s.color}"${s.courses.some(ok) ? '' : ' aria-disabled="true"'}>
        <div class="subj-art" aria-hidden="true">${art(s)}</div>
        <div class="subj-body"><h2>${esc(s.name)}</h2><p>${esc(s.blurb)}</p>
        <div class="subj-courses">${s.courses.map(c => ok(c) ? `<a class="subj-course" href="${c.url}"><b>${esc(c.short)}</b><span>${esc(c.name)}</span></a>` : `<span class="subj-course off" aria-disabled="true" title="${c.soon ? 'Coming soon' : 'Not assigned to you'}"><b>${esc(c.short)}</b><span>${esc(c.name)} · ${c.soon ? 'coming soon' : 'not assigned'}</span></span>`).join('')}</div></div>
      </article>`).join('')}
      <article class="subj-card subj-soon"><div class="subj-body"><h2>More subjects</h2><p>New subjects will appear here as they are added.</p></div></article></div>`;
  }

  window.CYSUB = { route(h, app) { if (h !== 'subjects') return false; header(); page(app); window.scrollTo(0, 0); return true; }, header };

  const css = `.subj-hero{padding:34px 0 8px}.subj-hero h1{font-size:clamp(2rem,5vw,3rem);margin:0 0 6px}.subj-hero p{color:var(--muted,#667);margin:0}
  .subj-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:22px;margin:26px 0 40px}
  .subj-card{border-radius:18px;overflow:hidden;background:var(--card,#fff);border:1px solid color-mix(in srgb,var(--ink,#123) 12%,transparent);box-shadow:0 10px 30px -18px var(--sc,#1d7fd1)}
  .subj-art{height:150px;background:linear-gradient(135deg,var(--sc),color-mix(in srgb,var(--sc) 55%,#14204a));padding:10px}.subj-art svg{width:100%;height:100%;display:block}
  .subj-body{padding:18px 20px 20px}.subj-body h2{margin:0 0 6px;font-size:1.5rem}.subj-body p{margin:0 0 14px;color:var(--muted,#667)}
  .subj-courses{display:grid;gap:8px}.subj-course{display:flex;flex-direction:column;padding:11px 14px;border-radius:12px;text-decoration:none;color:inherit;border:1px solid color-mix(in srgb,var(--sc) 35%,transparent);background:color-mix(in srgb,var(--sc) 7%,transparent)}
  .subj-course:hover,.subj-course:focus-visible{background:color-mix(in srgb,var(--sc) 16%,transparent)}.subj-course b{color:var(--sc)}.subj-course span{font-size:.9em;color:var(--muted,#667)}
  .subj-course.off{opacity:.42;cursor:not-allowed;filter:grayscale(1)}.subj-card.off{opacity:.55;filter:grayscale(.8)}.subj-card.off .subj-course.off{opacity:1}.subj-soon{display:grid;place-items:center;border-style:dashed;box-shadow:none;min-height:200px;text-align:center}`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', header); else header();
})();
