/* Chemistry with Yusuf – A Level (9701 Paper 4) simulations. Each SIMS[name](el) builds a sim inside el. */
window.SIMS = window.SIMS || {};
(function () {
const r0 = x => Math.round(x), r1 = x => (Math.round(x * 10) / 10).toString();
const sg = x => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(r0(x));

/* ---------------- Chapter 1: Born–Haber cycle builder ---------------- */
// m: metal, x: non-metal, nM/nX: atoms per formula unit, atM: ΔHat(metal), ie: ionisation energies used,
// atX: ΔHat(non-metal) per atom, ea: electron affinities used (per atom), hf: ΔHf of the solid. Values in kJ mol−1.
const BH = [
  { f: 'NaCl', m: 'Na', x: 'Cl', nM: 1, nX: 1, q: '+', a: '−', atM: 107, ie: [496], atX: 122, ea: [-349], hf: -411 },
  { f: 'KCl', m: 'K', x: 'Cl', nM: 1, nX: 1, q: '+', a: '−', atM: 89, ie: [419], atX: 122, ea: [-349], hf: -437 },
  { f: 'MgCl₂', m: 'Mg', x: 'Cl', nM: 1, nX: 2, q: '2+', a: '−', atM: 148, ie: [736, 1451], atX: 122, ea: [-349], hf: -641 },
  { f: 'CaF₂', m: 'Ca', x: 'F', nM: 1, nX: 2, q: '2+', a: '−', atM: 178, ie: [590, 1145], atX: 79, ea: [-328], hf: -1220 },
  { f: 'MgO', m: 'Mg', x: 'O', nM: 1, nX: 1, q: '2+', a: '2−', atM: 148, ie: [736, 1451], atX: 249, ea: [-141, 798], hf: -602 },
  { f: 'Na₂O', m: 'Na', x: 'O', nM: 2, nX: 1, q: '+', a: '2−', atM: 107, ie: [496], atX: 249, ea: [-141, 798], hf: -414 },
];
SIMS.bornhaber = function (el) {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:8px;align-items:center"><label class="small">Compound <select class="sel" data-c>${BH.map((c, i) => `<option value="${i}">${c.f}</option>`).join('')}</select></label>
    <span class="small muted">Edit any value (kJ mol⁻¹); the lattice energy is recalculated.</span></div>
    <div data-in class="row" style="flex-wrap:wrap;gap:8px;margin-top:8px"></div>
    <div style="overflow-x:auto"><svg data-g viewBox="0 0 640 380" style="width:100%;min-width:520px;max-height:420px" role="img" aria-label="Born–Haber cycle drawn to scale"></svg></div>
    <div class="simfb ok" data-w></div>`;
  const q = s => el.querySelector(s);
  let C;
  function inputs() {
    C = JSON.parse(JSON.stringify(BH[+q('[data-c]').value]));
    const f = (k, lab, v) => `<label class="small" style="display:flex;flex-direction:column;justify-content:flex-end"><span>${lab}</span><input type="number" step="1" data-k="${k}" value="${v}" style="width:96px" class="sel"></label>`;
    let h = f('atM', `ΔH<sub>at</sub>(${C.m})`, C.atM) + C.ie.map((v, i) => f('ie' + i, `IE${i + 1}(${C.m})`, v)).join('') + f('atX', `ΔH<sub>at</sub>(${C.x})`, C.atX) + C.ea.map((v, i) => f('ea' + i, `EA${i + 1}(${C.x})`, v)).join('') + f('hf', `ΔH<sub>f</sub>(${C.f})`, C.hf);
    q('[data-in]').innerHTML = h;
    q('[data-in]').querySelectorAll('input').forEach(i => i.oninput = () => { const k = i.dataset.k, v = +i.value || 0; if (k.startsWith('ie')) C.ie[+k[2]] = v; else if (k.startsWith('ea')) C.ea[+k[2]] = v; else C[k] = v; draw() });
    draw();
  }
  function draw() {
    const steps = [];
    let e = 0; const nm = C.nM > 1 ? C.nM + ' ' : '', nx = C.nX > 1 ? C.nX + ' ' : '';
    steps.push({ lab: `${C.nM > 1 ? C.nM + '×' : ''}ΔH<sub>at</sub>(${C.m})`, d: C.nM * C.atM });
    C.ie.forEach((v, i) => steps.push({ lab: `${C.nM > 1 ? C.nM + '×' : ''}IE${i + 1}`, d: C.nM * v }));
    steps.push({ lab: `${C.nX > 1 ? C.nX + '×' : ''}ΔH<sub>at</sub>(${C.x})`, d: C.nX * C.atX });
    C.ea.forEach((v, i) => steps.push({ lab: `${C.nX > 1 ? C.nX + '×' : ''}EA${i + 1}`, d: C.nX * v }));
    const top = steps.reduce((t, s) => t + s.d, 0), latt = C.hf - top;
    // levels
    const lv = [0]; steps.forEach(s => lv.push(lv[lv.length - 1] + s.d));
    const all = [...lv, C.hf], mx = Math.max(...all), mn = Math.min(...all), H = 330, y = v => 20 + (mx - v) / ((mx - mn) || 1) * H;
    let g = `<g font-family="sans-serif" font-size="11" fill="currentColor">`;
    const x0 = 40, dx = 70;
    lv.forEach((v, i) => { g += `<path d="M${x0 + i * dx - 10} ${y(v)}h${dx - 10}" stroke="currentColor" stroke-width="2"/>` });
    steps.forEach((s, i) => {
      const xa = x0 + i * dx + 40, ya = y(lv[i]), yb = y(lv[i + 1]), up = s.d > 0, col = up ? '#1d7fd1' : '#c2410c';
      g += `<path d="M${xa} ${ya}V${yb + (up ? 6 : -6)}" stroke="${col}" stroke-width="2.5"/><path d="M${xa - 5} ${yb + (up ? 8 : -8)}l5 ${up ? -8 : 8} 5 ${up ? 8 : -8}z" fill="${col}"/>`;
      g += `<text x="${xa + 4}" y="${(ya + yb) / 2}" fill="${col}">${s.lab.replace(/<[^>]+>/g, '')}</text><text x="${xa + 4}" y="${(ya + yb) / 2 + 13}" fill="${col}">${sg(s.d)}</text>`;
    });
    const xe = x0 + lv.length * dx; g += `<path d="M${x0 - 10} ${y(C.hf)}H${xe + 40}" stroke="currentColor" stroke-width="2" stroke-dasharray="0"/>`;
    g += `<path d="M${xe + 20} ${y(top)}V${y(C.hf) - 6}" stroke="#7c3aed" stroke-width="3"/><path d="M${xe + 15} ${y(C.hf) - 8}l5 8 5-8z" fill="#7c3aed"/><text x="${xe - 50}" y="${(y(top) + y(C.hf)) / 2}" fill="#7c3aed" font-weight="700">ΔH latt ${sg(latt)}</text>`;
    g += `<path d="M${x0 - 10} ${y(0)}h-6V${y(C.hf)}h6" stroke="#5a6b8c" stroke-width="1.5" fill="none"/><text x="2" y="${y(0) - 6}">elements</text><text x="2" y="${y(C.hf) + 16}">${C.f}(s) ΔH<tspan dy="3" font-size="8">f</tspan><tspan dy="-3"> ${sg(C.hf)}</tspan></text></g>`;
    q('[data-g]').innerHTML = g;
    q('[data-w]').innerHTML = `ΔH<sub>latt</sub> = ΔH<sub>f</sub> − (sum of the other steps)<br>= ${r0(C.hf)} − (${steps.map(s => sg(s.d)).join(' ')})<br>= ${r0(C.hf)} − (${sg(top)}) = <b>${sg(latt)} kJ mol⁻¹</b>`;
  }
  q('[data-c]').onchange = inputs; inputs();
};

/* ---------------- Chapter 1: Gibbs feasibility explorer ---------------- */
SIMS.gibbs = function (el) {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:16px">
    <label class="small" style="flex:1;min-width:200px">ΔH = <b data-hv></b> kJ mol⁻¹<input type="range" min="-400" max="400" step="2" value="178" data-h style="width:100%"></label>
    <label class="small" style="flex:1;min-width:200px">ΔS = <b data-sv></b> J K⁻¹ mol⁻¹<input type="range" min="-400" max="400" step="2" value="160" data-s style="width:100%"></label></div>
    <svg data-g viewBox="0 0 560 280" style="width:100%;max-height:320px" role="img" aria-label="Graph of ΔG against temperature"></svg>
    <div class="simfb ok" data-w></div>`;
  const q = s => el.querySelector(s);
  function draw() {
    const H = +q('[data-h]').value, S = +q('[data-s]').value; q('[data-hv]').textContent = sg(H); q('[data-sv]').textContent = sg(S);
    const Tm = 2000, G = T => H - T * S / 1000, x = T => 60 + T / Tm * 470, y = g => 140 - Math.max(-560, Math.min(560, g)) / 560 * 118;
    let s = `<g font-family="sans-serif" font-size="11" fill="currentColor"><rect x="60" y="${y(0)}" width="470" height="${260 - y(0)}" fill="#1c9a6c" opacity=".10"/><text x="410" y="250" fill="#1c9a6c">feasible region (ΔG &lt; 0)</text>
      <path d="M60 20V260M60 ${y(0)}H530" stroke="currentColor" stroke-width="1.5" fill="none"/>`;
    for (let T = 0; T <= Tm; T += 500) s += `<text x="${x(T) - 10}" y="${y(0) + 14}">${T}</text>`;
    s += `<text x="490" y="${y(0) - 6}">T / K</text><text x="6" y="16">ΔG / kJ mol⁻¹</text>`;
    s += `<path d="M${x(0)} ${y(G(0))}L${x(Tm)} ${y(G(Tm))}" stroke="#1d7fd1" stroke-width="3"/>`;
    s += `<circle cx="${x(0)}" cy="${y(H)}" r="4" fill="#c2410c"/><text x="${x(0) + 6}" y="${y(H) - 6}" fill="#c2410c">intercept = ΔH</text>`;
    let msg;
    const Tc = S !== 0 ? H / (S / 1000) : null;
    if (Tc !== null && Tc > 0 && Tc < Tm) s += `<circle cx="${x(Tc)}" cy="${y(0)}" r="5" fill="#7c3aed"/><text x="${x(Tc) + 6}" y="${y(0) - 8}" fill="#7c3aed">${r0(Tc)} K</text>`;
    if (H < 0 && S >= 0) msg = 'ΔH negative and ΔS positive: ΔG is negative at every temperature. Feasible at all temperatures.';
    else if (H >= 0 && S <= 0) msg = 'ΔH positive and ΔS negative: ΔG is positive at every temperature. Never feasible.';
    else if (H < 0) msg = `Both negative: feasible <b>below</b> T = ΔH/ΔS = ${r0(Tc)} K. Heating makes −TΔS more positive.`;
    else msg = `Both positive: feasible <b>above</b> T = ΔH/ΔS = ${r0(Tc)} K. Heating makes −TΔS more negative.`;
    s += `</g>`; q('[data-g]').innerHTML = s;
    q('[data-w]').innerHTML = msg + `<br>At 298 K: ΔG = ${sg(H)} − 298 × (${(S / 1000).toFixed(3)}) = <b>${r1(G(298))} kJ mol⁻¹</b>. Gradient of the line = −ΔS.`;
  }
  q('[data-h]').oninput = draw; q('[data-s]').oninput = draw; draw();
};
})();
