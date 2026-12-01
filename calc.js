/* Chemistry with Yusuf – scientific calculator. A floating button on every course page opens it.
   Expressions are parsed by a small built-in parser (no eval), so it is safe and works offline. */
(function () {
'use strict';
const CONST = [['L', 6.022e23, 'Avogadro constant, mol⁻¹'], ['R', 8.31, 'gas constant, J K⁻¹ mol⁻¹'], ['F', 9.65e4, 'Faraday constant, C mol⁻¹'], ['Vm', 24.0, 'molar gas volume at r.t.p., dm³'], ['qe', 1.60e-19, 'charge on an electron, C'], ['c', 4.18, 'specific heat of water, J g⁻¹ K⁻¹'], ['Kw', 1.00e-14, 'ionic product of water, mol² dm⁻⁶'], ['h', 6.63e-34, 'Planck constant, J s']];
let deg = true, ans = 0, mem = 0, hist = [];
try { const s = JSON.parse(localStorage.getItem('cy-calc') || '{}'); deg = s.deg !== false; ans = s.ans || 0; mem = s.mem || 0; hist = s.hist || [] } catch (e) { }
const keep = () => { try { localStorage.setItem('cy-calc', JSON.stringify({ deg, ans, mem, hist: hist.slice(-12) })) } catch (e) { } };

/* ---- parser: numbers, + − × ÷ ^ ( ) ! %, functions, constants, implicit multiplication ---- */
const FN = { sin: x => Math.sin(deg ? x * Math.PI / 180 : x), cos: x => Math.cos(deg ? x * Math.PI / 180 : x), tan: x => Math.tan(deg ? x * Math.PI / 180 : x),
  asin: x => (deg ? 180 / Math.PI : 1) * Math.asin(x), acos: x => (deg ? 180 / Math.PI : 1) * Math.acos(x), atan: x => (deg ? 180 / Math.PI : 1) * Math.atan(x),
  log: x => Math.log10(x), ln: x => Math.log(x), sqrt: x => Math.sqrt(x), cbrt: x => Math.cbrt(x), exp: x => Math.exp(x), abs: x => Math.abs(x), tenx: x => Math.pow(10, x) };
function tokenize(src) {
  const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/π/g, 'pi').replace(/√/g, 'sqrt').replace(/\s+/g, '');
  const t = []; let i = 0;
  while (i < s.length) {
    const ch = s[i];
    if (/[0-9.]/.test(ch)) { let j = i; while (j < s.length && /[0-9.]/.test(s[j])) j++; if (s[j] === 'E' && /[-+0-9]/.test(s[j + 1] || '')) { j++; if (/[-+]/.test(s[j])) j++; while (j < s.length && /[0-9]/.test(s[j])) j++ } const v = parseFloat(s.slice(i, j)); if (isNaN(v)) throw new Error('Check the number'); t.push({ k: 'n', v }); i = j; continue }
    if (/[a-zA-Z]/.test(ch)) { let j = i; while (j < s.length && /[a-zA-Z]/.test(s[j])) j++; let w = s.slice(i, j);
      // split greedy words into known names (e.g. "2pi" handled by implicit ×)
      const names = ['asin', 'acos', 'atan', 'sqrt', 'cbrt', 'tenx', 'sin', 'cos', 'tan', 'log', 'ln', 'exp', 'abs', 'pi', 'Ans', 'Vm', 'Kw', 'qe', 'e', 'L', 'R', 'F', 'c', 'h'];
      while (w.length) { const nm = names.find(n => w.startsWith(n)); if (!nm) throw new Error('Unknown: ' + w); if (FN[nm]) t.push({ k: 'f', v: nm }); else t.push({ k: 'n', v: nm === 'pi' ? Math.PI : nm === 'e' ? Math.E : nm === 'Ans' ? ans : CONST.find(c => c[0] === nm)[1] }); w = w.slice(nm.length) }
      i = j; continue }
    if ('+-*/^()!%'.includes(ch)) { t.push({ k: 'o', v: ch }); i++; continue }
    throw new Error('Unexpected “' + ch + '”');
  }
  // implicit multiplication: 2pi, 3(4), )(, 2sin30
  const out = []; t.forEach((x, k) => { const p = out[out.length - 1]; if (p && (p.k === 'n' || (p.k === 'o' && (p.v === ')' || p.v === '!' || p.v === '%'))) && (x.k === 'n' || x.k === 'f' || (x.k === 'o' && x.v === '('))) out.push({ k: 'o', v: '*' }); out.push(x) });
  return out;
}
function evaluate(src) {
  const t = tokenize(src); let p = 0;
  const peek = () => t[p], next = () => t[p++];
  function expr() { let v = term(); while (peek() && peek().k === 'o' && '+-'.includes(peek().v)) { const o = next().v; const r = term(); v = o === '+' ? v + r : v - r } return v }
  function term() { let v = unary(); while (peek() && peek().k === 'o' && '*/'.includes(peek().v)) { const o = next().v; const r = unary(); v = o === '*' ? v * r : v / r } return v }
  function unary() { if (peek() && peek().k === 'o' && '+-'.includes(peek().v)) { const o = next().v; const v = unary(); return o === '-' ? -v : v } return power() }
  function power() { const b = postfix(); if (peek() && peek().k === 'o' && peek().v === '^') { next(); return Math.pow(b, unary()) } return b }
  function postfix() { let v = atom(); while (peek() && peek().k === 'o' && (peek().v === '!' || peek().v === '%')) { const o = next().v; if (o === '%') v = v / 100; else { if (v < 0 || v > 170 || v % 1) throw new Error('! needs a whole number'); let f = 1; for (let i = 2; i <= v; i++) f *= i; v = f } } return v }
  function atom() { const x = next(); if (!x) throw new Error('Incomplete'); if (x.k === 'n') return x.v;
    if (x.k === 'f') { const a = peek() && peek().v === '(' ? (next(), (() => { const v = expr(); if (!next() || t[p - 1].v !== ')') throw new Error('Missing )'); return v })()) : unary(); return FN[x.v](a) }
    if (x.v === '(') { const v = expr(); const c = next(); if (!c || c.v !== ')') throw new Error('Missing )'); return v }
    throw new Error('Check the expression') }
  const v = expr(); if (p < t.length) throw new Error('Check the expression'); return v;
}
function fmt(v) { if (!isFinite(v)) return 'Math error'; if (v === 0) return '0'; const a = Math.abs(v);
  if (a >= 1e10 || a < 1e-6) { const [m, e] = v.toExponential(6).split('e'); return `${parseFloat(m)} × 10<sup>${+e}</sup>` }
  return String(parseFloat(v.toPrecision(10))) }

/* ---- interface ---- */
const KEYS = [['sin', 'sin('], ['cos', 'cos('], ['tan', 'tan('], ['log', 'log('], ['ln', 'ln('], ['sin⁻¹', 'asin('], ['cos⁻¹', 'acos('], ['tan⁻¹', 'atan('], ['10ˣ', 'tenx('], ['eˣ', 'exp('],
  ['x²', '^2'], ['xʸ', '^'], ['√', 'sqrt('], ['(', '('], [')', ')'], ['7', '7'], ['8', '8'], ['9', '9'], ['DEL', 'DEL'], ['AC', 'AC'],
  ['4', '4'], ['5', '5'], ['6', '6'], ['×', '×'], ['÷', '÷'], ['1', '1'], ['2', '2'], ['3', '3'], ['+', '+'], ['−', '−'],
  ['0', '0'], ['.', '.'], ['×10ˣ', 'E'], ['Ans', 'Ans'], ['=', '=']];
function css() { if (document.getElementById('calc-css')) return; const st = document.createElement('style'); st.id = 'calc-css'; st.textContent = `
#calc-fab{position:fixed;right:18px;bottom:18px;z-index:60;width:56px;height:56px;border-radius:16px;border:0;background:#14204a;color:#f2b705;font:700 15px Lexend,system-ui,sans-serif;box-shadow:0 8px 22px rgba(0,0,0,.25);cursor:pointer;display:grid;place-items:center}
#calc-fab:focus-visible{outline:3px solid #f2b705;outline-offset:3px}#calc-fab svg{width:28px;height:28px}
#calc-panel{position:fixed;right:18px;bottom:84px;z-index:61;width:min(360px,calc(100vw - 24px));max-height:calc(100vh - 110px);overflow:auto;background:#14204a;color:#fff;border-radius:18px;padding:12px;box-shadow:0 18px 50px rgba(0,0,0,.35);font-family:Lexend,system-ui,sans-serif}
#calc-panel[hidden]{display:none}#calc-panel .ch{display:flex;align-items:center;gap:8px;margin-bottom:8px;cursor:move;user-select:none}#calc-panel .ch b{flex:1;font-size:15px}
#calc-panel .tg{background:#2a3a73;color:#fff;border:0;border-radius:8px;padding:4px 9px;font:600 12px Lexend,system-ui,sans-serif;cursor:pointer}#calc-panel .tg[aria-pressed=true]{background:#f2b705;color:#14204a}
#calc-panel .scr{background:#e8f0d8;color:#14204a;border-radius:10px;padding:8px 10px;margin-bottom:10px;min-height:66px}
#calc-panel input{width:100%;border:0;background:transparent;font:500 18px ui-monospace,Consolas,monospace;color:#14204a;outline:none}
#calc-panel .res{text-align:right;font:700 24px Lexend,system-ui,sans-serif;min-height:30px;word-break:break-all}#calc-panel .err{color:#b42318;font-size:14px;text-align:right}
#calc-panel .ks{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}#calc-panel .ks button{min-height:40px;border:0;border-radius:9px;background:#2a3a73;color:#fff;font:600 15px Lexend,system-ui,sans-serif;cursor:pointer}
#calc-panel .ks button:hover{background:#3a4c8e}#calc-panel .ks button.n{background:#e9edf7;color:#14204a}#calc-panel .ks button.eq{background:#f2b705;color:#14204a}#calc-panel .ks button.dl{background:#c0392b}
#calc-panel .ks button:focus-visible{outline:2px solid #f2b705}#calc-panel .cs{display:flex;flex-wrap:wrap;gap:5px;margin-top:10px}#calc-panel .cs button{border:1px solid #3a4c8e;background:transparent;color:#cfe;border-radius:7px;padding:3px 7px;font-size:12.5px;cursor:pointer}
#calc-panel .hs{margin-top:8px;font-size:12.5px;color:#aab6dd;max-height:90px;overflow:auto}#calc-panel .hs div{cursor:pointer;padding:2px 0}
@media print{#calc-fab,#calc-panel{display:none!important}}`; document.head.appendChild(st) }
function build() {
  css();
  const fab = document.createElement('button'); fab.id = 'calc-fab'; fab.setAttribute('aria-label', 'Open the scientific calculator'); fab.title = 'Scientific calculator';
  fab.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="4" y="2" width="16" height="20" rx="3"/><rect x="7" y="5" width="10" height="4" rx="1"/><path d="M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01M16 17h.01"/></svg>';
  const pn = document.createElement('div'); pn.id = 'calc-panel'; pn.hidden = true; pn.setAttribute('role', 'dialog'); pn.setAttribute('aria-label', 'Scientific calculator');
  pn.innerHTML = `<div class="ch"><b>Scientific calculator</b><button class="tg" data-ang aria-pressed="${deg}">${deg ? 'DEG' : 'RAD'}</button><button class="tg" data-m="mc" title="Clear memory">MC</button><button class="tg" data-m="mr" title="Recall memory">MR</button><button class="tg" data-m="m+" title="Add to memory">M+</button><button class="tg" data-x aria-label="Close calculator">✕</button></div>
   <div class="scr"><input id="calc-in" aria-label="Expression" autocomplete="off" spellcheck="false" placeholder="e.g. 0.25 × 6.02E23"><div class="res" id="calc-out" aria-live="polite"></div><div class="err" id="calc-err"></div></div>
   <div class="ks">${KEYS.map(([l, v]) => `<button data-k="${v}" class="${/^[0-9.]$/.test(v) ? 'n' : v === '=' ? 'eq' : v === 'AC' || v === 'DEL' ? 'dl' : ''}" ${v === '=' ? 'style="grid-column:span 1"' : ''}>${l}</button>`).join('')}</div>
   <div class="cs" aria-label="Constants">${CONST.map(c => `<button data-c="${c[0]}" title="${c[2]}">${c[0]} = ${c[1] >= 1e5 || c[1] < 1e-3 ? c[1].toExponential(2).replace('e+', '×10^').replace('e', '×10^') : c[1]}</button>`).join('')}</div>
   <div class="hs" id="calc-hs"></div>`;
  document.body.append(fab, pn);
  const inp = pn.querySelector('#calc-in'), out = pn.querySelector('#calc-out'), er = pn.querySelector('#calc-err'), hs = pn.querySelector('#calc-hs');
  const drawH = () => { hs.innerHTML = hist.slice(-6).reverse().map(h => `<div data-h="${h[0].replace(/"/g, '&quot;')}">${h[0]} = <b>${h[1]}</b></div>`).join('') };
  const preview = () => { er.textContent = ''; const v = inp.value.trim(); if (!v) { out.innerHTML = ''; return } try { out.innerHTML = fmt(evaluate(v)) } catch (e) { out.innerHTML = '' } };
  const calc = () => { const v = inp.value.trim(); if (!v) return; try { const r = evaluate(v); ans = r; hist.push([v, fmt(r).replace(/<\/?sup>/g, m => m === '<sup>' ? '^' : '')]); keep(); out.innerHTML = fmt(r); drawH(); inp.value = ''; inp.placeholder = 'Ans = ' + fmt(r).replace('<sup>', '^').replace('</sup>', '') } catch (e) { er.textContent = e.message } };
  const ins = v => { const st = inp.selectionStart ?? inp.value.length, en = inp.selectionEnd ?? inp.value.length; inp.value = inp.value.slice(0, st) + v + inp.value.slice(en); const c = st + v.length; inp.setSelectionRange(c, c); preview() };
  pn.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; if (k === '=') calc(); else if (k === 'AC') { inp.value = ''; out.innerHTML = ''; er.textContent = '' } else if (k === 'DEL') { inp.value = inp.value.slice(0, -1); preview() } else ins(k); inp.focus() });
  pn.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { ins(b.dataset.c); inp.focus() });
  pn.querySelector('[data-ang]').onclick = e => { deg = !deg; keep(); e.target.textContent = deg ? 'DEG' : 'RAD'; e.target.setAttribute('aria-pressed', deg); preview() };
  pn.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { const m = b.dataset.m; if (m === 'mc') mem = 0; else if (m === 'mr') ins(String(mem)); else { try { mem += inp.value.trim() ? evaluate(inp.value) : ans } catch (e) { er.textContent = e.message } } keep(); inp.focus() });
  hs.onclick = e => { const d = e.target.closest('[data-h]'); if (d) { inp.value = d.dataset.h; preview(); inp.focus() } };
  inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); calc() } else if (e.key === 'Escape') toggle(false); e.stopPropagation() });
  inp.addEventListener('input', preview);
  const toggle = o => { pn.hidden = !(o ?? pn.hidden); fab.setAttribute('aria-expanded', !pn.hidden); if (!pn.hidden) { inp.focus(); drawH() } else fab.focus() };
  fab.onclick = () => toggle(); pn.querySelector('[data-x]').onclick = () => toggle(false);
  // drag the panel by its header
  const hd = pn.querySelector('.ch'); let dx, dy, drag = false;
  hd.addEventListener('pointerdown', e => { if (e.target.closest('button')) return; drag = true; const r = pn.getBoundingClientRect(); dx = e.clientX - r.left; dy = e.clientY - r.top; hd.setPointerCapture(e.pointerId) });
  hd.addEventListener('pointermove', e => { if (!drag) return; pn.style.left = Math.max(4, Math.min(innerWidth - pn.offsetWidth - 4, e.clientX - dx)) + 'px'; pn.style.top = Math.max(4, Math.min(innerHeight - 60, e.clientY - dy)) + 'px'; pn.style.right = 'auto'; pn.style.bottom = 'auto' });
  hd.addEventListener('pointerup', () => drag = false);
}
function maybe() { const signed = !!localStorage.getItem('cy-session'); const has = document.getElementById('calc-fab'); if (signed && !has) build(); if (has) has.style.display = signed ? '' : 'none' }
window.CYCALC = { evaluate, fmt };
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', maybe); else maybe();
addEventListener('hashchange', maybe);
})();
