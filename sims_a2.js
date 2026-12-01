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
/* ---------------- Chapter 2: electrolysis calculator ---------------- */
const EL2 = [['Cu²⁺ → Cu', 2, 63.5, 'g'], ['Ag⁺ → Ag', 1, 107.9, 'g'], ['Al³⁺ → Al', 3, 27.0, 'g'], ['Zn²⁺ → Zn', 2, 65.4, 'g'], ['2H⁺ → H₂', 2, 2.0, 'gas'], ['4OH⁻ / H₂O → O₂', 4, 32.0, 'gas'], ['2Cl⁻ → Cl₂', 2, 71.0, 'gas']];
SIMS.electrolysis = function (el) {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px;align-items:end">
   <label class="small">Process<br><select class="sel" data-p>${EL2.map((e, i) => `<option value="${i}">${e[0]}</option>`).join('')}</select></label>
   <label class="small">Current / A<br><input class="sel" type="number" step="0.01" value="0.800" data-i style="width:90px"></label>
   <label class="small">Time / min<br><input class="sel" type="number" step="0.1" value="30" data-t style="width:90px"></label></div>
   <div class="simfb ok" data-w style="margin-top:10px"></div>`;
  const q = s => el.querySelector(s);
  function go() {
    const [n, z, M, k] = EL2[+q('[data-p]').value], I = +q('[data-i]').value, t = +q('[data-t]').value * 60, Q = I * t, e = Q / 96500, m = e / z;
    const sf = x => Number(x.toPrecision(3));
    q('[data-w]').innerHTML = `Q = I × t = ${I} × ${t} = <b>${sf(Q)} C</b><br>moles of electrons = Q/F = ${sf(Q)}/96 500 = ${sf(e)} mol<br>${n} needs ${z} mol e⁻ per mol, so moles of product = ${sf(e)}/${z} = ${sf(m)} mol<br>` +
      (k === 'g' ? `mass = ${sf(m)} × ${M} = <b>${sf(m * M)} g</b>` : `volume at room conditions = ${sf(m)} × 24.0 = <b>${sf(m * 24)} dm³</b> (mass ${sf(m * M)} g)`);
  }
  el.querySelectorAll('select,input').forEach(x => x.oninput = go); go();
};

/* ---------------- Chapter 2: cell builder ---------------- */
// [label, E⦵, electrons, oxidised form, reduced form]
const HC = [['F₂/F⁻', 2.87, 2, 'F₂', '2F⁻'], ['MnO₄⁻/Mn²⁺ (H⁺)', 1.52, 5, 'MnO₄⁻ + 8H⁺', 'Mn²⁺ + 4H₂O'], ['Cl₂/Cl⁻', 1.36, 2, 'Cl₂', '2Cl⁻'], ['Cr₂O₇²⁻/Cr³⁺ (H⁺)', 1.33, 6, 'Cr₂O₇²⁻ + 14H⁺', '2Cr³⁺ + 7H₂O'], ['Br₂/Br⁻', 1.09, 2, 'Br₂', '2Br⁻'], ['Ag⁺/Ag', 0.80, 1, 'Ag⁺', 'Ag'], ['Fe³⁺/Fe²⁺', 0.77, 1, 'Fe³⁺', 'Fe²⁺'], ['I₂/I⁻', 0.54, 2, 'I₂', '2I⁻'], ['Cu²⁺/Cu', 0.34, 2, 'Cu²⁺', 'Cu'], ['H⁺/H₂', 0.00, 2, '2H⁺', 'H₂'], ['Pb²⁺/Pb', -0.13, 2, 'Pb²⁺', 'Pb'], ['Ni²⁺/Ni', -0.25, 2, 'Ni²⁺', 'Ni'], ['Fe²⁺/Fe', -0.44, 2, 'Fe²⁺', 'Fe'], ['Zn²⁺/Zn', -0.76, 2, 'Zn²⁺', 'Zn'], ['Al³⁺/Al', -1.66, 3, 'Al³⁺', 'Al'], ['Mg²⁺/Mg', -2.37, 2, 'Mg²⁺', 'Mg']];
const gcd = (a, b) => b ? gcd(b, a % b) : a;
SIMS.ecell = function (el) {
  const opt = sel => HC.map((h, i) => `<option value="${i}" ${i === sel ? 'selected' : ''}>${h[0]} (${h[1] >= 0 ? '+' : ''}${h[1].toFixed(2)} V)</option>`).join('');
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px"><label class="small">Half-cell A<br><select class="sel" data-a>${opt(8)}</select></label><label class="small">Half-cell B<br><select class="sel" data-b>${opt(13)}</select></label></div>
   <svg data-g viewBox="0 0 520 150" style="width:100%;max-width:560px;margin-top:8px" role="img" aria-label="cell diagram"></svg><div class="simfb ok" data-w></div>`;
  const q = s => el.querySelector(s);
  function go() {
    let A = HC[+q('[data-a]').value], B = HC[+q('[data-b]').value];
    if (A === B) { q('[data-w]').className = 'simfb bad'; q('[data-w]').innerHTML = 'Choose two different half-cells.'; q('[data-g]').innerHTML = ''; return }
    q('[data-w]').className = 'simfb ok';
    const pos = A[1] >= B[1] ? A : B, neg = pos === A ? B : A, E = pos[1] - neg[1];
    const L = pos[2] * neg[2] / gcd(pos[2], neg[2]), mp = L / pos[2], mn = L / neg[2];
    const co = (m, s) => s.split(' + ').map(x => { const mm = x.match(/^(\d+)(.*)$/); const k = (mm ? +mm[1] : 1) * m; return (k > 1 ? k : '') + (mm ? mm[2] : x) }).join(' + ');
    const eq = `${co(mp, pos[3])} + ${co(mn, neg[4])} → ${co(mp, pos[4])} + ${co(mn, neg[3])}`;
    q('[data-g]').innerHTML = `<g font-family="sans-serif" font-size="12" fill="currentColor"><rect x="20" y="60" width="150" height="70" rx="6" fill="none" stroke="currentColor" stroke-width="2"/><rect x="350" y="60" width="150" height="70" rx="6" fill="none" stroke="currentColor" stroke-width="2"/>
      <text x="30" y="122">${neg[0]}</text><text x="360" y="122">${pos[0]}</text><text x="70" y="80" fill="#c2410c" font-size="16" font-weight="700">−</text><text x="420" y="80" fill="#1c9a6c" font-size="16" font-weight="700">+</text>
      <path d="M95 60V25H425V60" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="260" cy="25" r="14" fill="var(--card,#fff)" stroke="currentColor" stroke-width="2"/><text x="254" y="30">V</text>
      <path d="M150 15h40" stroke="#1d7fd1" stroke-width="2"/><path d="M190 10l8 5-8 5z" fill="#1d7fd1"/><text x="140" y="12" fill="#1d7fd1">e⁻</text>
      <path d="M170 95h180" stroke="#7c5cc4" stroke-width="6" opacity=".35"/><text x="215" y="90">salt bridge</text><text x="230" y="55" font-weight="700">${E.toFixed(2)} V</text></g>`;
    q('[data-w]').innerHTML = `Positive electrode (reduction): <b>${pos[0]}</b>; negative electrode (oxidation): <b>${neg[0]}</b><br>E⦵cell = ${pos[1].toFixed(2)} − (${neg[1].toFixed(2)}) = <b>+${E.toFixed(2)} V</b> (feasible)<br>Overall: ${eq}<br>n = ${L}; ΔG⦵ = −${L} × 96 500 × ${E.toFixed(2)} = <b>${(-L * 96.5 * E).toFixed(0)} kJ mol⁻¹</b><br>Electrons flow through the wire from ${neg[0]} to ${pos[0]}.`;
  }
  el.querySelectorAll('select').forEach(x => x.onchange = go); go();
};

/* ---------------- Chapter 3: pH calculator ---------------- */
SIMS.phcalc = function (el) {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px;align-items:end">
   <label class="small">Solution<br><select class="sel" data-k><option value="sa">strong acid (HCl)</option><option value="sb">strong alkali (NaOH)</option><option value="sb2">strong alkali (Ba(OH)₂)</option><option value="wa">weak acid</option><option value="bf">buffer (weak acid + salt)</option></select></label>
   <label class="small">c / mol dm⁻³<br><input class="sel" type="number" step="0.001" value="0.100" data-c style="width:90px"></label>
   <label class="small" data-kaw>K<sub>a</sub> / mol dm⁻³<br><input class="sel" type="number" step="any" value="1.74e-5" data-ka style="width:110px"></label>
   <label class="small" data-sw>[salt anion] / mol dm⁻³<br><input class="sel" type="number" step="0.001" value="0.100" data-s style="width:90px"></label></div>
   <div class="simfb ok" data-w style="margin-top:10px"></div>`;
  const q = s => el.querySelector(s), f = x => Number(x.toPrecision(3)).toExponential(2).replace('e', ' × 10^').replace(/\^\+?(-?\d+)/, (m, a) => '<sup>' + a + '</sup>');
  function go() {
    const k = q('[data-k]').value, c = +q('[data-c]').value, Ka = +q('[data-ka]').value, s = +q('[data-s]').value;
    q('[data-kaw]').style.display = k === 'wa' || k === 'bf' ? '' : 'none'; q('[data-sw]').style.display = k === 'bf' ? '' : 'none';
    let h, w;
    if (k === 'sa') { h = c; w = `strong acid fully dissociates: [H⁺] = c = ${f(h)}` }
    else if (k === 'sb' || k === 'sb2') { const oh = k === 'sb' ? c : 2 * c; h = 1e-14 / oh; w = `[OH⁻] = ${k === 'sb' ? 'c' : '2c'} = ${f(oh)}<br>[H⁺] = K<sub>w</sub>/[OH⁻] = 1.00 × 10<sup>-14</sup>/${f(oh)} = ${f(h)}` }
    else if (k === 'wa') { h = Math.sqrt(Ka * c); w = `[H⁺] = √(K<sub>a</sub> × c) = √(${f(Ka)} × ${c}) = ${f(h)}` }
    else { h = Ka * c / s; w = `[H⁺] = K<sub>a</sub> × [HA]/[A⁻] = ${f(Ka)} × ${c}/${s} = ${f(h)}` }
    q('[data-w]').innerHTML = w + `<br>pH = −log[H⁺] = <b>${(-Math.log10(h)).toFixed(2)}</b>` + (k === 'wa' ? `<br>pK<sub>a</sub> = ${(-Math.log10(Ka)).toFixed(2)}` : '');
  }
  el.querySelectorAll('select,input').forEach(x => x.oninput = go); go();
};

/* ---------------- Chapter 3: Ksp calculator ---------------- */
const KS = [['AgCl', 1, 1, 'Ag⁺', 'Cl⁻', 1.8e-10], ['PbI₂', 1, 2, 'Pb²⁺', 'I⁻', 7.1e-9], ['Mg(OH)₂', 1, 2, 'Mg²⁺', 'OH⁻', 5.6e-12], ['Ag₂CrO₄', 2, 1, 'Ag⁺', 'CrO₄²⁻', 1.1e-12], ['Fe(OH)₃', 1, 3, 'Fe³⁺', 'OH⁻', 2.8e-39], ['Ca₃(PO₄)₂', 3, 2, 'Ca²⁺', 'PO₄³⁻', 2.1e-33]];
SIMS.kspcalc = function (el) {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px;align-items:end"><label class="small">Salt<br><select class="sel" data-s>${KS.map((k, i) => `<option value="${i}">${k[0]}</option>`).join('')}</select></label>
   <label class="small">Common ion (anion) added / mol dm⁻³<br><input type="range" min="0" max="0.2" step="0.005" value="0" data-c style="width:200px"> <b data-cv>0</b></label></div>
   <div class="simfb ok" data-w style="margin-top:10px"></div>`;
  const q = s => el.querySelector(s), f = x => x.toExponential(2).replace(/e\+?(-?\d+)/, ' × 10<sup>$1</sup>');
  function go() {
    const [n, a, b, A, B, K] = KS[+q('[data-s]').value], cc = +q('[data-c]').value; q('[data-cv]').textContent = cc;
    const coef = Math.pow(a, a) * Math.pow(b, b), s0 = Math.pow(K / coef, 1 / (a + b));
    let s1 = s0;
    if (cc > 0) { let lo = 0, hi = s0; for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; (Math.pow(a * m, a) * Math.pow(b * m + cc, b) > K) ? hi = m : lo = m } s1 = lo }
    const u = a + b;
    q('[data-w]').innerHTML = `${n}(s) ⇌ ${a > 1 ? a : ''}${A} + ${b > 1 ? b : ''}${B}<br>K<sub>sp</sub> = [${A}]${a > 1 ? '<sup>' + a + '</sup>' : ''}[${B}]${b > 1 ? '<sup>' + b + '</sup>' : ''} = ${coef}s<sup>${u}</sup> = ${f(K)} mol<sup>${u}</sup> dm<sup>−${3 * u}</sup><br>solubility in water s = (K<sub>sp</sub>/${coef})<sup>1/${u}</sup> = <b>${f(s0)} mol dm⁻³</b>` +
      (cc > 0 ? `<br>with ${cc} mol dm⁻³ ${B} already present: s = <b>${f(s1)} mol dm⁻³</b>, ${(s0 / s1).toPrecision(2)} times less soluble (common ion effect)` : '');
  }
  el.querySelectorAll('select,input').forEach(x => x.oninput = go); go();
};

/* ---------------- Chapter 4: initial rates lab ---------------- */
SIMS.ratelab = function (el) {
  let m, n, k, rows;
  const sel = (d) => `<select class="sel" ${d}>${[0, 1, 2].map(v => `<option>${v}</option>`).join('')}</select>`;
  el.innerHTML = `<p class="small" style="margin-top:0">Reaction A + B → products. The orders are hidden. Run experiments, then deduce the rate equation.</p>
   <div class="row" style="flex-wrap:wrap;gap:10px;align-items:end"><label class="small">[A] / mol dm⁻³<br><select class="sel" data-a>${[0.010, 0.020, 0.030, 0.040].map(v => `<option>${v.toFixed(3)}</option>`).join('')}</select></label>
   <label class="small">[B] / mol dm⁻³<br><select class="sel" data-b>${[0.010, 0.020, 0.030, 0.040].map(v => `<option>${v.toFixed(3)}</option>`).join('')}</select></label>
   <button class="btn sm" data-run>Run experiment</button><button class="btn alt sm" data-new>New reaction</button></div>
   <table class="t" style="margin-top:8px"><thead><tr><th>expt</th><th>[A]</th><th>[B]</th><th>initial rate / mol dm⁻³ s⁻¹</th></tr></thead><tbody data-tb></tbody></table>
   <div class="row" style="flex-wrap:wrap;gap:10px;align-items:end;margin-top:8px"><span>rate = k[A]<sup>?</sup>[B]<sup>?</sup>:</span><label class="small">order in A ${sel('data-ga')}</label><label class="small">order in B ${sel('data-gb')}</label><button class="btn y sm" data-chk>Check</button></div>
   <div class="simfb" data-w style="margin-top:8px"></div>`;
  const q = s => el.querySelector(s);
  function fresh() { m = Math.floor(Math.random() * 3); n = Math.floor(Math.random() * 3); if (m + n === 0) m = 1; k = +(Math.random() * 9 + 1).toFixed(1) * Math.pow(10, [-3, -1, 1, 3][m + n - 1] || 1); rows = []; q('[data-tb]').innerHTML = ''; q('[data-w]').className = 'simfb'; q('[data-w]').innerHTML = '' }
  q('[data-run]').onclick = () => { const a = +q('[data-a]').value, b = +q('[data-b]').value, r = k * Math.pow(a, m) * Math.pow(b, n); rows.push([a, b, r]);
    q('[data-tb]').innerHTML = rows.map((x, i) => `<tr><td>${i + 1}</td><td>${x[0].toFixed(3)}</td><td>${x[1].toFixed(3)}</td><td>${x[2].toExponential(2)}</td></tr>`).join('') };
  q('[data-new]').onclick = fresh;
  q('[data-chk]').onclick = () => { const ga = +q('[data-ga]').value, gb = +q('[data-gb]').value, ok = ga === m && gb === n, o = m + n;
    const u = ['mol dm⁻³ s⁻¹', 's⁻¹', 'dm³ mol⁻¹ s⁻¹', 'dm⁶ mol⁻² s⁻¹', 'dm⁹ mol⁻³ s⁻¹'][o];
    q('[data-w]').className = 'simfb ' + (ok ? 'ok' : 'bad');
    q('[data-w]').innerHTML = ok ? `Correct: rate = k[A]${m === 1 ? '' : '<sup>' + m + '</sup>'}${n ? '[B]' + (n === 1 ? '' : '<sup>' + n + '</sup>') : ''}${m === 0 ? ' (zero order in A)' : ''}. Overall order ${o}. k = ${Number(k.toPrecision(2))} ${u}.` : `Not yet. Compare two experiments in which only [A] changes, then two in which only [B] changes. ${rows.length < 3 ? 'Run at least three experiments.' : ''}` };
  fresh();
};

/* ---------------- Chapter 6: complex ion test tubes ---------------- */
// ion: [name, start formula, start colour, {reagent: [formula, colour, description, type]}]
const CX = {
  'Cu²⁺': ['[Cu(H₂O)₆]²⁺', '#6fb7e6', { oh: ['[Cu(H₂O)₄(OH)₂]', '#8cc3e8', 'pale blue precipitate', 'acid–base (precipitation)'], nh: ['[Cu(H₂O)₄(OH)₂]', '#8cc3e8', 'pale blue precipitate', 'acid–base (precipitation)'], nhx: ['[Cu(NH₃)₄(H₂O)₂]²⁺', '#1f3fbf', 'precipitate dissolves: deep blue solution', 'ligand substitution'], hcl: ['[CuCl₄]²⁻', '#c9c93a', 'yellow(-green) solution', 'ligand substitution (6 → 4)'] }],
  'Co²⁺': ['[Co(H₂O)₆]²⁺', '#e8a0b4', { oh: ['[Co(H₂O)₄(OH)₂]', '#4a7fd0', 'blue precipitate, turns pink then brown in air', 'acid–base (precipitation)'], nh: ['[Co(H₂O)₄(OH)₂]', '#4a7fd0', 'blue precipitate', 'acid–base (precipitation)'], nhx: ['[Co(NH₃)₆]²⁺', '#c8a060', 'straw/brown solution, darkens in air', 'ligand substitution'], hcl: ['[CoCl₄]²⁻', '#2b54c4', 'blue solution', 'ligand substitution (6 → 4)'] }],
  'Fe²⁺': ['[Fe(H₂O)₆]²⁺', '#cfe6b8', { oh: ['[Fe(H₂O)₄(OH)₂]', '#5d7f3a', 'green precipitate, turns brown in air', 'acid–base (precipitation)'], nh: ['[Fe(H₂O)₄(OH)₂]', '#5d7f3a', 'green precipitate', 'acid–base (precipitation)'], nhx: ['[Fe(H₂O)₄(OH)₂]', '#5d7f3a', 'green precipitate does not dissolve', 'no further reaction'], hcl: ['[Fe(H₂O)₆]²⁺', '#cfe6b8', 'no visible change', '—'] }],
  'Fe³⁺': ['[Fe(H₂O)₆]³⁺', '#d9a33b', { oh: ['[Fe(H₂O)₃(OH)₃]', '#8a3b12', 'red-brown precipitate', 'acid–base (precipitation)'], nh: ['[Fe(H₂O)₃(OH)₃]', '#8a3b12', 'red-brown precipitate', 'acid–base (precipitation)'], nhx: ['[Fe(H₂O)₃(OH)₃]', '#8a3b12', 'precipitate does not dissolve', 'no further reaction'], hcl: ['[FeCl₄]⁻', '#e0c040', 'yellow solution', 'ligand substitution (6 → 4)'] }],
  'Cr³⁺': ['[Cr(H₂O)₆]³⁺', '#7a6aa8', { oh: ['[Cr(H₂O)₃(OH)₃]', '#5f7a5a', 'grey-green precipitate (dissolves in excess NaOH to dark green [Cr(OH)₆]³⁻)', 'acid–base (precipitation)'], nh: ['[Cr(H₂O)₃(OH)₃]', '#5f7a5a', 'grey-green precipitate', 'acid–base (precipitation)'], nhx: ['[Cr(NH₃)₆]³⁺', '#9b4fb0', 'precipitate dissolves: purple solution', 'ligand substitution'], hcl: ['[Cr(H₂O)₆]³⁺', '#7a6aa8', 'little visible change', '—'] }],
};
const RG = [['oh', 'NaOH(aq), a little'], ['nh', 'NH₃(aq), a little'], ['nhx', 'NH₃(aq), excess'], ['hcl', 'concentrated HCl']];
SIMS.complexlab = function (el) {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:10px;align-items:end"><label class="small">Metal ion<br><select class="sel" data-m>${Object.keys(CX).map(k => `<option>${k}</option>`).join('')}</select></label>
   ${RG.map(r => `<button class="btn alt sm" data-r="${r[0]}">${r[1]}</button>`).join('')}</div>
   <div class="row" style="gap:20px;align-items:center;margin-top:10px"><svg viewBox="0 0 120 170" style="width:110px" aria-hidden="true"><path d="M30 10V140a30 30 0 0 0 60 0V10" fill="none" stroke="currentColor" stroke-width="3"/><path data-liq d="M33 60V140a27 27 0 0 0 54 0V60Z"/><g data-ppt></g></svg><div class="simfb ok" data-w style="flex:1"></div></div>`;
  const q = s => el.querySelector(s);
  function show(m, r) {
    const [f, c, R] = CX[m], x = r ? R[r] : null; const solid = x && /precipitate/.test(x[2]) && !/dissolves/.test(x[2]);
    q('[data-liq]').setAttribute('fill', x && !solid ? x[1] : c); q('[data-liq]').setAttribute('opacity', '.8');
    q('[data-ppt]').innerHTML = solid ? `<ellipse cx="60" cy="150" rx="24" ry="12" fill="${x[1]}"/>` + Array.from({ length: 14 }, (_, i) => `<circle cx="${40 + (i * 37) % 40}" cy="${95 + (i * 23) % 45}" r="3" fill="${x[1]}"/>`).join('') : '';
    q('[data-w]').innerHTML = x ? `<b>${m} + ${RG.find(g => g[0] === r)[1]}</b><br>${f} → <b>${x[0]}</b><br>observation: ${x[2]}<br>type of reaction: ${x[3]}` : `Starting solution: <b>${f}</b>. Add a reagent.`;
  }
  q('[data-m]').onchange = () => show(q('[data-m]').value);
  el.querySelectorAll('[data-r]').forEach(b => b.onclick = () => show(q('[data-m]').value, b.dataset.r)); show('Cu²⁺');
};

/* ---------------- Chapter 6: d-orbital splitting and colour ---------------- */
SIMS.dsplit = function (el) {
  const LIG = [['I⁻', 0.55], ['Cl⁻', 0.7], ['F⁻', 0.8], ['OH⁻', 0.85], ['H₂O', 1.0], ['NH₃', 1.25], ['en', 1.3], ['CN⁻', 1.7]];
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px;align-items:end"><label class="small">Ligand<br><select class="sel" data-l>${LIG.map((l, i) => `<option value="${i}" ${i === 4 ? 'selected' : ''}>${l[0]}</option>`).join('')}</select></label>
   <label class="small">Shape<br><select class="sel" data-s><option value="o">octahedral</option><option value="t">tetrahedral</option></select></label></div>
   <svg data-g viewBox="0 0 520 200" style="width:100%;max-width:560px" role="img" aria-label="splitting diagram and colour"></svg><div class="simfb ok" data-w></div>`;
  const q = s => el.querySelector(s);
  const hue = nm => nm < 450 ? 270 : nm < 495 ? 230 : nm < 570 ? 120 : nm < 590 ? 55 : nm < 620 ? 30 : 0;
  const name = nm => nm < 450 ? 'violet' : nm < 495 ? 'blue' : nm < 570 ? 'green' : nm < 590 ? 'yellow' : nm < 620 ? 'orange' : 'red';
  function go() {
    const L = LIG[+q('[data-l]').value], oct = q('[data-s]').value === 'o', d = L[1] * (oct ? 1 : 0.45);
    const nm = Math.min(700, Math.max(400, 1240 / (2.25 * d))), comp = (hue(nm) + 180) % 360, gap = 25 + d * 55;
    const up = oct ? 2 : 3, low = oct ? 3 : 2, y1 = 100 - gap / 2, y2 = 100 + gap / 2;
    const line = (n, y) => Array.from({ length: n }, (_, i) => `<path d="M${150 + i * 38} ${y}h30" stroke="currentColor" stroke-width="3"/>`).join('');
    q('[data-g]').innerHTML = `${Array.from({ length: 5 }, (_, i) => `<path d="M${10 + i * 22} 100h18" stroke="currentColor" stroke-width="3"/>`).join('')}<text x="10" y="125" font-size="11" fill="currentColor" font-family="sans-serif">free ion</text>
      ${line(up, y1)}${line(low, y2)}<path d="M290 ${y1 + 4}V${y2 - 4}" stroke="#c2410c" stroke-width="2"/><text x="296" y="104" fill="#c2410c" font-family="sans-serif" font-size="12">ΔE</text>
      <circle cx="400" cy="70" r="28" fill="hsl(${hue(nm)},80%,50%)"/><text x="372" y="118" font-size="11" fill="currentColor" font-family="sans-serif">absorbed</text>
      <rect x="450" y="40" width="50" height="90" rx="10" fill="hsl(${comp},55%,60%)"/><text x="452" y="150" font-size="11" fill="currentColor" font-family="sans-serif">seen</text>`;
    q('[data-w]').innerHTML = `${oct ? 'Octahedral: two d orbitals rise, three fall' : 'Tetrahedral: three rise, two fall; the gap is about 4/9 of the octahedral gap'}.<br>${L[0]} gives ${d > 1.1 ? 'a large' : d < 0.75 ? 'a small' : 'a medium'} splitting, so light of about ${Math.round(nm)} nm (${name(nm)}) is absorbed when an electron is promoted. The complementary colour is seen.<br><span class="small muted">Model for illustration: real colours also depend on the metal and its oxidation state.</span>`;
  }
  el.querySelectorAll('select').forEach(x => x.onchange = go); go();
};

/* ---------------- Chapter 8: directing effects explorer ---------------- */
SIMS.directing = function (el) {
  const G = [['–CH₃', 'methyl', [2, 4], 'activating (electron-donating)'], ['–OH', 'hydroxy', [2, 4, 6], 'strongly activating (lone pair donated into ring)'], ['–NH₂', 'amino', [2, 4, 6], 'strongly activating'], ['–NO₂', 'nitro', [3], 'deactivating (electron-withdrawing)'], ['–COOH', 'carboxyl', [3], 'deactivating (electron-withdrawing)'], ['–COCH₃', 'acyl', [3], 'deactivating']];
  const E = [['NO₂⁺', 'nitro', 'NO₂'], ['Br⁺', 'bromo', 'Br'], ['Cl⁺', 'chloro', 'Cl'], ['CH₃⁺', 'methyl', 'CH₃']];
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px"><label class="small">Group on ring<br><select class="sel" data-g>${G.map((g, i) => `<option value="${i}">${g[0]}</option>`).join('')}</select></label><label class="small">Electrophile<br><select class="sel" data-e>${E.map((e, i) => `<option value="${i}">${e[0]}</option>`).join('')}</select></label></div>
   <svg data-s viewBox="0 0 300 220" style="width:280px;max-width:100%" role="img" aria-label="benzene ring with substitution positions"></svg><div class="simfb ok" data-w></div>`;
  const q = s => el.querySelector(s);
  function go() {
    const g = G[+q('[data-g]').value], e = E[+q('[data-e]').value], cx = 150, cy = 120, R = 55;
    const pt = k => [cx + R * Math.sin(k * Math.PI / 3), cy - R * Math.cos(k * Math.PI / 3)];
    let svg = `<polygon points="${[0, 1, 2, 3, 4, 5].map(k => pt(k).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="${cx}" cy="${cy}" r="32" fill="none" stroke="currentColor" stroke-width="2"/>`;
    const [x0, y0] = pt(0); svg += `<path d="M${x0} ${y0}V${y0 - 28}" stroke="currentColor" stroke-width="2"/><text x="${x0 - 22}" y="${y0 - 34}" font-size="15" fill="currentColor" font-family="sans-serif">${g[0].slice(1)}</text>`;
    for (let k = 1; k < 6; k++) { const pos = k + 1, on = g[2].includes(pos), [x, y] = pt(k), [xo, yo] = [cx + (R + 26) * Math.sin(k * Math.PI / 3), cy - (R + 26) * Math.cos(k * Math.PI / 3)];
      svg += `<circle cx="${xo}" cy="${yo}" r="15" fill="${on ? '#1c9a6c' : 'transparent'}" opacity="${on ? .85 : 1}" stroke="${on ? 'none' : 'currentColor'}" stroke-dasharray="3 3"/><text x="${xo - 4}" y="${yo + 5}" font-size="13" fill="${on ? '#fff' : 'currentColor'}" font-family="sans-serif">${pos}</text>` }
    q('[data-s]').innerHTML = svg;
    const main = [...new Set(g[2].map(p => p === 6 ? 2 : p))];
    q('[data-w]').innerHTML = `${g[0]} is ${g[3]} and directs to position${g[2].length > 1 ? 's' : ''} ${g[2].join(', ')}.<br>With ${e[0]} the main product${main.length > 1 ? 's are' : ' is'}: ${main.map(p => `${p}-${e[1]} substituted product`).join(' and ')}.${g[3].startsWith('deactivating') ? '<br>The reaction is slower than with benzene.' : '<br>The reaction is faster than with benzene' + (g[0] === '–OH' || g[0] === '–NH₂' ? ' (with Br₂(aq) all of 2, 4 and 6 are substituted).' : '.')}`;
  }
  el.querySelectorAll('select').forEach(x => x.onchange = go); go();
};

/* ---------------- Chapter 12: electrophoresis gel ---------------- */
SIMS.electrophoresis = function (el) {
  const AA = [['glycine', 6.0, 75, '#1d7fd1'], ['alanine', 6.0, 89, '#7c5cc4'], ['glutamic acid', 3.2, 147, '#c2410c'], ['aspartic acid', 2.8, 133, '#d9822b'], ['lysine', 9.7, 146, '#1c9a6c'], ['arginine', 10.8, 174, '#0f6b43'], ['histidine', 7.6, 155, '#a3261a']];
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px;align-items:end"><label class="small">Buffer pH <b data-pv>6.0</b><br><input type="range" min="1" max="12" step="0.1" value="6" data-p style="width:200px"></label>
   ${AA.map((a, i) => `<label class="small"><input type="checkbox" data-a="${i}" ${i < 3 || i === 4 ? 'checked' : ''}> ${a[0]}</label>`).join('')}<button class="btn sm" data-run>Run gel</button></div>
   <svg data-g viewBox="0 0 520 220" style="width:100%;max-width:560px;margin-top:6px" role="img" aria-label="electrophoresis gel"></svg><div class="simfb ok" data-w></div>`;
  const q = s => el.querySelector(s);
  function draw(t) {
    const pH = +q('[data-p]').value; q('[data-pv]').textContent = pH.toFixed(1);
    const sel = [...el.querySelectorAll('[data-a]:checked')].map(x => AA[+x.dataset.a]);
    let g = `<rect x="20" y="20" width="480" height="${30 + sel.length * 28}" rx="6" fill="#d9e6f2" opacity=".5" stroke="currentColor"/><text x="6" y="16" font-size="18" fill="#c2410c" font-family="sans-serif">−</text><text x="500" y="16" font-size="18" fill="#1c9a6c" font-family="sans-serif">+</text><path d="M260 22V${46 + sel.length * 28}" stroke="currentColor" stroke-dasharray="4 4"/>`;
    const notes = [];
    sel.forEach((a, i) => { const ch = Math.tanh((pH - a[1]) * 1.2), d = t * ch * 210 * (100 / a[2]) ** 0.6, y = 42 + i * 28;
      g += `<circle cx="${260 + d}" cy="${y}" r="8" fill="${a[3]}"/><text x="${d > 100 ? 260 + d - 12 : Math.max(24, 260 + d + 10)}" text-anchor="${d > 100 ? 'end' : 'start'}" y="${y + 4}" font-size="11" fill="currentColor" font-family="sans-serif">${a[0]}</text>`;
      notes.push(`${a[0]} (pI ${a[1]}): ${Math.abs(pH - a[1]) < 0.15 ? 'no net charge, stays at the start' : pH > a[1] ? 'negative, moves towards +' : 'positive, moves towards −'}`) });
    q('[data-g]').innerHTML = g; q('[data-w]').innerHTML = notes.join('<br>') + '<br><span class="small muted">Smaller ions move further for the same charge.</span>';
  }
  let anim; q('[data-run]').onclick = () => { let t = 0; clearInterval(anim); anim = setInterval(() => { t = Math.min(1, t + 0.04); draw(t); if (t >= 1) clearInterval(anim) }, 30) };
  el.querySelectorAll('input').forEach(x => x.oninput = () => draw(1)); draw(1);
};

/* ---------------- Chapter 15: TLC and GLC ---------------- */
SIMS.tlc = function (el) {
  const M = [['A', 0.72, '#1d7fd1', 30], ['B', 0.45, '#c2410c', 45], ['C', 0.20, '#1c9a6c', 25]];
  el.innerHTML = `<div class="row" style="gap:10px;flex-wrap:wrap"><button class="btn sm" data-run>Run TLC plate</button><button class="btn alt sm" data-glc>Show gas chromatogram</button></div>
   <svg data-g viewBox="0 0 520 230" style="width:100%;max-width:560px;margin-top:6px" role="img" aria-label="chromatography"></svg><div class="simfb ok" data-w></div>`;
  const q = s => el.querySelector(s); let anim;
  function plate(t) {
    const base = 200, top = 30, front = base - t * (base - top - 10);
    let g = `<rect x="140" y="${top}" width="140" height="${base - top + 15}" fill="#eef2f7" stroke="currentColor"/><path d="M140 ${base}H280" stroke="currentColor" stroke-dasharray="4 3"/><text x="290" y="${base + 4}" font-size="11" fill="currentColor" font-family="sans-serif">baseline</text>`;
    if (t > 0.08) g += `<path d="M140 ${front}H280" stroke="#7c5cc4"/><text x="290" y="${front + 4}" font-size="11" fill="#7c5cc4" font-family="sans-serif">solvent front</text>`;
    M.forEach((m, i) => { const y = base - t * m[1] * (base - top - 10); g += `<circle cx="${175 + i * 35}" cy="${y}" r="7" fill="${m[2]}"/><text x="${171 + i * 35}" y="${base + 20}" font-size="12" fill="currentColor" font-family="sans-serif">${m[0]}</text>` });
    q('[data-g]').innerHTML = g;
    if (t >= 1) q('[data-w]').innerHTML = `Solvent front moved ${(base - top - 10).toFixed(0)} mm.<br>` + M.map(m => `${m[0]}: moved ${(m[1] * (base - top - 10)).toFixed(0)} mm, R<sub>f</sub> = ${m[1].toFixed(2)}`).join('<br>') + '<br>A has the largest R<sub>f</sub>: it is most soluble in the mobile phase / least strongly adsorbed on the silica.';
  }
  q('[data-run]').onclick = () => { let t = 0; clearInterval(anim); q('[data-w]').innerHTML = 'Running…'; anim = setInterval(() => { t = Math.min(1, t + 0.03); plate(t); if (t >= 1) clearInterval(anim) }, 40) };
  q('[data-glc]').onclick = () => { clearInterval(anim);
    const rt = [3.1, 5.4, 8.2]; let g = `<path d="M40 190H500M40 190V20" stroke="currentColor" fill="none"/><text x="240" y="220" font-size="11" fill="currentColor" font-family="sans-serif">retention time / min</text>`;
    M.forEach((m, i) => { const x = 40 + rt[i] * 50, h = m[3] * 3.2; g += `<path d="M${x - 18} 190Q${x} ${190 - 2 * h} ${x + 18} 190" fill="${m[2]}" opacity=".5" stroke="${m[2]}"/><text x="${x - 6}" y="${190 - h - 6}" font-size="12" fill="currentColor" font-family="sans-serif">${m[0]}</text>` });
    q('[data-g]').innerHTML = g;
    const tot = M.reduce((a, m) => a + m[3], 0);
    q('[data-w]').innerHTML = M.map((m, i) => `${m[0]}: retention time ${rt[i]} min, peak area ${m[3]} → ${(m[3] / tot * 100).toFixed(1)}%`).join('<br>') + '<br>Percentage = area ÷ total area × 100.' };
  plate(0); q('[data-w]').innerHTML = 'Press Run to develop the plate.';
};

/* ---------------- Chapter 15: NMR spectrum builder ---------------- */
// peaks: [delta, H count, multiplicity n+1, label, exchangeable]
const NM = {
  'ethanol, CH₃CH₂OH': { c: 2, p: [[1.2, 3, 3, 'CH₃'], [3.7, 2, 4, 'CH₂O'], [2.6, 1, 1, 'OH', 1]] },
  'ethyl ethanoate, CH₃COOCH₂CH₃': { c: 4, p: [[2.0, 3, 1, 'CH₃C=O'], [4.1, 2, 4, 'OCH₂'], [1.3, 3, 3, 'CH₃']] },
  'propanoic acid, CH₃CH₂COOH': { c: 3, p: [[1.2, 3, 3, 'CH₃'], [2.4, 2, 4, 'CH₂C=O'], [11.7, 1, 1, 'COOH', 1]] },
  'propan-2-ol, (CH₃)₂CHOH': { c: 2, p: [[1.2, 6, 2, '(CH₃)₂'], [4.0, 1, 7, 'CH'], [2.2, 1, 1, 'OH', 1]] },
  'butanone, CH₃COCH₂CH₃': { c: 4, p: [[1.0, 3, 3, 'CH₃'], [2.1, 3, 1, 'CH₃C=O'], [2.4, 2, 4, 'CH₂']] },
  'methylbenzene, C₆H₅CH₃': { c: 5, p: [[2.3, 3, 1, 'CH₃Ar'], [7.2, 5, 0, 'ArH']] },
  'phenol, C₆H₅OH': { c: 4, p: [[6.9, 5, 0, 'ArH'], [5.5, 1, 1, 'OH', 1]] },
  'ethylamine, CH₃CH₂NH₂': { c: 2, p: [[1.1, 3, 3, 'CH₃'], [2.7, 2, 4, 'CH₂N'], [1.4, 2, 1, 'NH₂', 1]] },
};
const MUL = ['multiplet', 'singlet', 'doublet', 'triplet', 'quartet', 'quintet', 'sextet', 'septet'];
SIMS.nmrsim = function (el) {
  el.innerHTML = `<div class="row" style="flex-wrap:wrap;gap:12px;align-items:end"><label class="small">Compound<br><select class="sel" data-c>${Object.keys(NM).map(k => `<option>${k}</option>`).join('')}</select></label><label class="small"><input type="checkbox" data-d> shake with D₂O</label></div>
   <svg data-g viewBox="0 0 540 200" style="width:100%;max-width:580px;margin-top:6px" role="img" aria-label="proton NMR spectrum"></svg><div class="simfb ok" data-w></div>`;
  const q = s => el.querySelector(s);
  function go() {
    const C = NM[q('[data-c]').value], d2o = q('[data-d]').checked, x = d => 510 - d / 12.5 * 470;
    let g = `<path d="M30 170H520" stroke="currentColor"/>`; for (let d = 0; d <= 12; d += 2) g += `<text x="${x(d) - 4}" y="188" font-size="10" fill="currentColor" font-family="sans-serif">${d}</text>`;
    g += `<path d="M${x(0)} 170V60" stroke="#999"/><text x="${x(0) - 10}" y="55" font-size="9" fill="currentColor">TMS</text>`;
    const rows = [];
    C.p.forEach(([dl, n, m, lab, ex]) => { if (d2o && ex) { rows.push(`<s>δ ${dl} ${lab}</s> (exchanged with D: peak gone)`); return }
      const lines = m || 1, h = 18 * n, w = 5; const coef = m >= 2 ? Array.from({ length: m }, (_, k) => { let c = 1; for (let i = 0; i < k; i++) c = c * (m - 1 - i) / (i + 1); return c }) : [1];
      const mx = Math.max(...coef); coef.forEach((c, k) => { const xx = x(dl) + (k - (coef.length - 1) / 2) * w; g += `<path d="M${xx} 170V${170 - Math.min(110, h) * c / mx}" stroke="#1d7fd1" stroke-width="2"/>` });
      g += `<text x="${x(dl) - 10}" y="${170 - Math.min(110, h) - 6}" font-size="10" fill="currentColor" font-family="sans-serif">${n}H</text>`;
      rows.push(`δ ${dl}: ${lab}, ${n}H, ${MUL[m] || 'multiplet'}${m ? ` (${m - 1} H on adjacent C)` : ''}`) });
    q('[data-g]').innerHTML = g + `<text x="250" y="200" font-size="10" fill="currentColor" font-family="sans-serif">δ / ppm</text>`;
    q('[data-w]').innerHTML = rows.join('<br>') + `<br><b>${C.c}</b> peaks in the <sup>13</sup>C spectrum.`;
  }
  el.querySelectorAll('select,input').forEach(x => x.oninput = go); go();
};

})();
