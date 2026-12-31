/* Safety Net · interface. Reads the rules (NETSCORE_DATA) and engine (NETSCORE) from index.html the Storm engine from js/storm.js
   the salary engine from js/salary.js and the plan engine (one city, goals, monthly timing) from js/plan.js. */
(function () {
  'use strict';
  const N = window.NETSCORE, D = N.DATA, C = D.C, ORDER = D.ORDER, DPM = N.DPM, ST = window.STORM;
  const KEY = 'safetyNetScore.v1';
  const EXAMPLE = { grossAnnual: 55000, netMonthly: 3000, essential: 2000, otherIncome: 0, savings: 8000, monthlySaving: 500,
    age: 35, years: 10, children: 0, deTaxClass: '1', dkMemberYears: 1, seMemberMonths: 12, beCategory: 'isole',
    taxOverride: null, netBenefitOverride: null, example: true,
    reserves: { current: 2500, instant: 5500, equity: 18000, stocks: 4000 } };
  const DEF_ASM = Object.assign({}, N.DEFAULT_ASSUMPTIONS);
  const LEVELS = [
    { name: 'Basic', c: '--lv-1' }, { name: 'Good', c: '--lv-2' }, { name: 'Very good', c: '--lv-3' },
    { name: 'Excellent', c: '--lv-4' }, { name: 'Ceiling', c: '--ink' }
  ];
  const $ = id => document.getElementById(id);
  const el = (tag, attrs, kids) => { const e = document.createElement(tag); if (attrs) for (const k in attrs) { if (k === 'text') e.textContent = attrs[k]; else if (k === 'html') e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); } (kids || []).forEach(k => k && e.appendChild(k)); return e; };
  const svgNS = 'http://www.w3.org/2000/svg';
  const sv = (tag, attrs) => { const e = document.createElementNS(svgNS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

  // ---------- state ----------
  const UIDEF = () => ({ storm: 'aiburst', mix: 'now', sub: { plan: 'goals', world: 'compare', guide: 'rules' } });
  function fresh() { return Object.assign({ v: 1, active: 'DE', tab: 'score', basis: 'saved', span: 12, asm: Object.assign({}, DEF_ASM), profiles: { DE: JSON.parse(JSON.stringify(EXAMPLE)) } }, UIDEF()); }
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { const o = JSON.parse(raw); if (o && o.v === 1 && o.profiles && C[o.active]) { o.asm = Object.assign({}, DEF_ASM, o.asm || {}); const u = UIDEF(); o.storm = o.storm || u.storm; o.mix = o.mix || u.mix; o.sub = Object.assign(u.sub, o.sub || {}); return o; } } } catch (e) { /* storage unavailable */ }
    return fresh();
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { /* ignore */ } }
  let S = load();

  function ensureProfile(code, from) {
    if (!S.profiles[code]) {
      const src = S.profiles[from] || JSON.parse(JSON.stringify(EXAMPLE));
      const p = N.convertProfile(src, C[from] ? C[from].cur : 'EUR', C[code].cur);
      p.converted = from; p.example = !!src.example; p.taxOverride = null; p.netBenefitOverride = null;
      S.profiles[code] = p;
    }
    return S.profiles[code];
  }
  const prof = () => ensureProfile(S.active, 'DE');

  // ---------- formatting ----------
  const nfCache = {};
  function fmtC(x, code) {
    const c = C[code], k = c.locale + c.cur;
    if (!nfCache[k]) nfCache[k] = new Intl.NumberFormat(c.locale, { style: 'currency', currency: c.cur, maximumFractionDigits: 0 });
    return nfCache[k].format(Math.round(x || 0));
  }
  const eurF = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const fmtEUR = x => eurF.format(Math.round(x || 0));
  const toEUR = (x, code) => x / D.FX[C[code].cur];
  const mo = x => (x == null || !isFinite(x)) ? '–' : x.toFixed(1);
  const pct = x => (x == null || !isFinite(x)) ? '–' : Math.round(x * 100) + ' %';
  function compact(x, code) { return fmtC(x, code); }

  // ---------- how old the data is ----------
  /* Every date on the screens comes from the data itself. A screen names what it shows in data-stamp (index.html). */
  const DATED = { rules: { name: 'benefit rules', date: D.ASOF }, fx: { name: 'exchange rates', date: D.FX.date }, market: { name: 'rates, inflation and deposit guarantees', date: ST.MARKET.asof },
    salaries: { name: 'pay, tax and rents', date: window.SALARY.DATA.ASOF }, read: { name: 'source pages read', date: window.SALARY.DATA.READ } };
  const IS = window.STATUS, dateOf = k => IS.label(DATED[k].date);
  function renderStamps() {
    document.querySelectorAll('[data-stamp]').forEach(e => {
      const s = IS.stamp(e.dataset.stamp.split(' ').map(k => DATED[k]).concat(e.closest('#p-salaries') ? slDated() : []));
      e.textContent = (e.dataset.version != null ? 'App version ' + IS.VERSION + '. ' : '') + s.text;
      e.classList.toggle('stale', s.stale); if (s.stale) e.append(el('b', { text: s.warning }));
    });
    document.querySelectorAll('[data-date]').forEach(e => { e.textContent = dateOf(e.dataset.date); });
    $('verText').textContent = 'Version ' + IS.VERSION + ' · rules ' + dateOf('rules') + ' · markets ' + dateOf('market') + ' · salaries ' + dateOf('salaries');
  }

  // ---------- inputs ----------
  const MONEY = ['grossAnnual', 'netMonthly', 'essential', 'otherIncome', 'savings', 'monthlySaving', 'severance'];
  const NUMS = ['age', 'years', 'dkMemberYears', 'seMemberMonths'];
  const SELS = ['children', 'deTaxClass', 'beCategory'];
  const ASM = { 'a-typ': 'typicalMonths', 'a-long': 'longMonths', 'a-shock': 'shockMonths', 'a-lag': 'lagDays', 'a-step': 'minStep', 'a-spread': 'spread' };

  function fillCountrySelect() {
    const s = $('country');
    ORDER.forEach(code => { const o = el('option', { value: code, text: C[code].name }); s.appendChild(o); });
  }
  const flagE = code => String(C[code].flag || code).toUpperCase().replace(/[A-Z]/g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));
  function writeInputs() {
    const p = prof(), c = C[S.active];
    $('country').value = S.active;
    $('cFlag').textContent = flagE(S.active); $('cName').textContent = c.name; $('inCountry').textContent = flagE(S.active) + ' ' + c.name;
    MONEY.concat(NUMS).forEach(k => { const e = $(k); if (e) e.value = p[k] == null ? '' : p[k]; });
    SELS.forEach(k => { const e = $(k); if (e) e.value = p[k] == null ? e.options[0].value : String(p[k]); });
    $('taxOverride').value = p.taxOverride == null ? '' : Math.round(p.taxOverride * 1000) / 10;
    $('taxOverride').placeholder = String(Math.round(c.defaultTax * 1000) / 10);
    $('taxHint').textContent = c.defaultTax === 0 ? 'Tax-free by default here. Leave empty for the default.' : 'Default here: ' + Math.round(c.defaultTax * 100) + ' %. Leave empty to use it.';
    $('netBenefitOverride').value = p.netBenefitOverride || '';
    document.querySelectorAll('[data-cur]').forEach(e => { e.textContent = c.cur; });
    document.querySelectorAll('.cs').forEach(e => { e.hidden = e.id !== 'cs-' + S.active; });
    Object.keys(ASM).forEach(id => { const k = ASM[id]; $(id).value = k === 'spread' ? Math.round(S.asm[k] * 1000) / 10 : S.asm[k]; });
    const conv = $('convNote');
    if (p.converted) {
      conv.hidden = false;
      conv.textContent = 'Converted from your ' + C[p.converted].name + ' profile at ECB rates. Enter local pay and spending for ' + c.name + ' to sharpen the result.';
    } else conv.hidden = true;
    $('exNote').hidden = !p.example || !!p.converted;
  }
  function readInputs(ev) {
    const p = prof();
    MONEY.forEach(k => { const v = $(k).value; p[k] = v === '' ? 0 : Math.max(0, Number(v)); });
    if (p.reserves && Math.abs(ST.cashOf(p.reserves) - p.savings) > 0.5) p.reserves = ST.setCash(p.reserves, p.savings);
    NUMS.forEach(k => { const v = $(k).value; if (v !== '') p[k] = Number(v); });
    SELS.forEach(k => { p[k] = k === 'children' ? Number($(k).value) : $(k).value; });
    const t = $('taxOverride').value; p.taxOverride = t === '' ? null : Math.min(0.9, Math.max(0, Number(t) / 100));
    const nb = $('netBenefitOverride').value; p.netBenefitOverride = nb === '' ? null : Math.max(0, Number(nb));
    Object.keys(ASM).forEach(id => { const v = $(id).value; if (v !== '') S.asm[ASM[id]] = ASM[id] === 'spread' ? Number(v) / 100 : Number(v); });
    S.asm.typicalMonths = Math.max(1, Math.min(24, S.asm.typicalMonths));
    S.asm.longMonths = Math.max(S.asm.typicalMonths, Math.min(24, S.asm.longMonths));
    if (ev && ev.target && ev.target.id !== 'country' && !(ev.target.id in ASM)) { p.converted = null; p.example = false; }
    $('convNote').hidden = !p.converted;
    $('exNote').hidden = !p.example || !!p.converted;
    save();
  }

  // ---------- compute ----------
  const res = () => N.compute(S.active, prof(), S.asm);

  // ---------- score tab ----------
  function renderRing(r) {
    const box = $('ring'); box.textContent = '';
    const size = 200, R = 84, sw = 15, cx = 100, cy = 100, circ = 2 * Math.PI * R, gap = 3.2;
    const edges = [0, 41, 61, 81, 96, 100], cols = ['--lv-0', '--lv-1', '--lv-2', '--lv-3', '--lv-4'];
    const svg = sv('svg', { viewBox: `0 0 ${size} ${size}`, 'aria-hidden': 'true' });
    const g = sv('g', { transform: `rotate(-90 ${cx} ${cy})` });
    const score = Math.min(100, r.score);
    const bi = N.BANDS.indexOf(r.band), fillCol = bi <= 0 ? 'var(--muted)' : `var(${cols[bi]})`;
    for (let i = 0; i < 5; i++) {
      const a = edges[i] / 100 * circ, len = (edges[i + 1] - edges[i]) / 100 * circ - gap;
      const col = `var(${cols[i]})`;
      g.appendChild(sv('circle', { cx, cy, r: R, fill: 'none', stroke: col, 'stroke-opacity': i === 0 ? 0.55 : 0.2, 'stroke-width': sw, 'stroke-dasharray': `${len} ${circ}`, 'stroke-dashoffset': -a }));
      if (score > edges[i]) {
        const fl = Math.max(0, Math.min(len, (Math.min(score, edges[i + 1]) - edges[i]) / 100 * circ - (score >= edges[i + 1] ? gap : 0)));
        if (fl > 0.5) g.appendChild(sv('circle', { class: 'arc', cx, cy, r: R, fill: 'none', stroke: fillCol, 'stroke-width': sw, 'stroke-linecap': 'butt', 'stroke-dasharray': `${fl} ${circ}`, 'stroke-dashoffset': -a }));
      }
    }
    svg.appendChild(g);
    box.appendChild(svg);
    const center = el('div', { class: 'center' }, [
      el('div', { class: 'score', text: String(r.scoreInt) }),
      el('div', { class: 'band', text: r.band.name }),
      el('div', { class: 'of', text: 'out of 100' })
    ]);
    box.appendChild(center);
    box.setAttribute('aria-label', `Safety net score ${r.scoreInt} out of 100, band ${r.band.name}`);
  }

  function renderVerdict(r) {
    const p = prof(), code = S.active, A = r.A;
    $('kicker').textContent = C[code].name + ' · ' + C[code].scheme;
    let h, sub;
    const k = r.band.key;
    if (r.excess > 0) h = `You hold ${fmtC(r.excess, code)} more than this safety net needs.`;
    else if (k === 'exposed') h = 'Not yet covered: a surprise bill or a slow first benefit payment would push you into debt.';
    else if (k === 'basic') h = 'You can absorb a surprise bill and bridge the wait for your first benefit payment.';
    else if (k === 'good') h = `You can ride out a typical job loss with a ${A.typicalMonths}-month search.`;
    else if (k === 'vgood') h = `You can ride out a long job search of ${A.longMonths} months.`;
    else h = `You could resign without a job lined up and still search for ${A.longMonths} months.`;
    if (r.excess > 0) sub = `At ${Math.round(A.spread * 1000) / 10} % a year, that idle cash gives up about ${fmtC(r.oppCost, code)} a year (illustration, not a forecast).`;
    else if (r.next) {
      const lv = LEVELS[r.next.index].name;
      sub = `Next level: ${lv} at ${fmtC(r.T[r.next.index], code)}. ${fmtC(r.next.gap, code)} to go` + (r.next.months != null ? `, about ${Math.ceil(r.next.months)} month${Math.ceil(r.next.months) === 1 ? '' : 's'} at your saving rate.` : '.');
    } else sub = 'You are at your ceiling. Money above it is doing no safety work.';
    $('headline').textContent = h;
    $('subline').textContent = sub;
    const bs = $('bandscale'); bs.textContent = '';
    const bands = [['Exposed', '0–40', 41, '--lv-0'], ['Basic', '41–60', 20, '--lv-1'], ['Good', '61–80', 20, '--lv-2'], ['Very good', '81–95', 15, '--lv-3'], ['Excellent', '96–100', 5, '--lv-4']];
    bands.forEach((b, i) => {
      const d = el('div', { class: r.band === N.BANDS[i] ? 'on' : '' });
      d.style.setProperty('--w', Math.max(b[2], 9)); d.style.setProperty('--c', `var(${b[3]})`);
      d.appendChild(el('div', { class: 'bar' }));
      d.appendChild(el('div', { class: 't' }, [document.createTextNode(b[0]), el('span', { text: b[1] })]));
      bs.appendChild(d);
    });
  }

  function renderTiles(r) {
    const code = S.active, pl = r.plan, t = $('tiles'); t.textContent = '';
    const tile = (k, v, s, alert) => { const d = el('div', { class: 'tile' + (alert ? ' alert' : '') }, [el('div', { class: 'k', text: k }), el('div', { class: 'v', text: v }), s ? el('div', { class: 's', text: s }) : null]); t.appendChild(d); };
    if (!pl.eligible) {
      tile('Benefit, first month', 'Not eligible', pl.why, true);
    } else {
      tile('Benefit, first month', fmtC(r.firstNet, code), r.firstGross && Math.abs(r.firstGross - r.firstNet) > 1 ? `net · ${fmtC(r.firstGross, code)} gross` : 'net, tax-free');
    }
    tile('Covers essentials', pl.eligible ? pct(r.need > 0 ? r.firstNet / r.need : null) : '0 %', `of ${fmtC(r.need, code)} a month` + (r.replNet != null ? ` · ${pct(r.replNet)} of your net pay` : ''));
    tile('Starts after', Math.round(pl.waitDays) + ' days', `waiting days, then ~${r.lag} days to the first payment`);
    let lasts, lastsSub;
    if (!pl.eligible) { lasts = '–'; lastsSub = 'no entitlement'; }
    else if (code === 'AT') { lasts = 'No limit'; lastsSub = `ALG ${Math.round(pl.phases[0].to / 7)} weeks, then Notstandshilfe`; }
    else { lasts = mo(pl.durDays / DPM) + ' mo'; lastsSub = pl.phases.length > 1 ? 'with step-downs, see chart' : 'flat amount'; }
    tile('Lasts', lasts, lastsSub);
    let rs, rsub;
    if (pl.resign.type === 'none') { rs = 'No benefit'; rsub = 'after a unilateral resignation'; }
    else {
      const wk = Math.round(pl.resign.days / 7);
      rs = wk >= 1 ? `${wk}-week block` : `${Math.round(pl.resign.days)}-day block`;
      rsub = code === 'DE' ? 'entitlement cut by at least ¼' : code === 'CH' ? 'suspension days, deducted from entitlement' : code === 'BE' ? 'model uses the maximum; the range is 4–52 weeks' : 'before benefits start';
    }
    tile('If you resign', rs, rsub, pl.resign.type === 'none');
  }

  function renderLadder(r) {
    const code = S.active, p = prof(), E = r.E, s = Math.max(0, p.savings || 0);
    const why = [
      'A surprise bill plus the days before your first benefit payment arrives.',
      `A typical job loss: ${r.A.typicalMonths} months to land a new role, living on benefits and savings.`,
      `A long search of ${r.A.longMonths} months, including benefit step-downs or expiry.`,
      `Freedom to resign: quit with no job lined up, take the sanction, and search for ${r.A.longMonths} months.`,
      'Excellent plus a second surprise bill. Cash beyond this line is idle.'
    ];
    $('ladderSub').textContent = `In ${C[code].cur} and in months of essential spending (${fmtC(E, code)}). Cash savings now: ${fmtC(s, code)}.`;
    const lad = $('ladder'); lad.textContent = '';
    const curIdx = r.T.findIndex(t => s < t); // first level not reached
    r.T.forEach((t, i) => {
      const reached = s >= t;
      const row = el('div', { class: 'lrow' + ((i === curIdx) ? ' cur' : '') });
      const sw = el('div', { class: 'sw' }); sw.style.setProperty('--c', `var(${LEVELS[i].c})`);
      if (i === 4) { sw.style.background = 'transparent'; sw.style.border = '2px solid var(--ink)'; }
      row.appendChild(sw);
      row.appendChild(el('div', { class: 'name' }, [document.createTextNode(LEVELS[i].name), el('small', { text: i < 4 ? `score ${N.ANCHORS[i]}` : 'score 100' })]));
      const amt = el('div', { class: 'amt' }, [el('b', { text: fmtC(t, code) }), el('span', { text: `${mo(r.months[i])} months` + (C[code].cur !== 'EUR' ? ` · ${fmtEUR(toEUR(t, code))}` : '') })]);
      row.appendChild(amt);
      const w = el('div', { class: 'why' }, [document.createTextNode(why[i])]);
      w.appendChild(el('div', { class: 'st ' + (reached ? 'ok' : 'todo'), text: reached ? '✓ Reached' : `${fmtC(t - s, code)} to go` }));
      row.appendChild(w);
      lad.appendChild(row);
    });
    // progress
    const pr = $('progress'), ceil = r.T[4];
    pr.querySelectorAll('.tick').forEach(e => e.remove());
    pr.querySelector('.fill').style.width = Math.min(100, s / ceil * 100) + '%';
    r.T.slice(0, 4).forEach(t => { const k = el('div', { class: 'tick' }); k.style.left = `calc(${t / ceil * 100}% - 1px)`; pr.appendChild(k); });
    const pl = $('plegend'); pl.textContent = '';
    pl.appendChild(el('span', { text: `Savings ${fmtC(s, code)} (${Math.round(Math.min(1, s / ceil) * 100)} % of ceiling)` }));
    pl.appendChild(el('span', { text: `Ceiling ${fmtC(ceil, code)}` }));
    const nn = $('nextNote');
    if (r.excess > 0) nn.textContent = `${fmtC(r.excess, code)} sits above your ceiling. Moving it into your long-term plan keeps the safety net intact.`;
    else if (r.next) nn.textContent = `Keep cash for the levels in an instant-access account covered by deposit insurance (EU: €100,000 per person per bank; Switzerland: CHF 100,000). Build Basic first, then Good. Excellent is optional insurance for your freedom to leave.`;
    else nn.textContent = 'You are exactly at your ceiling.';
  }

  // ---------- stress-test chart ----------
  function niceStep(range, target) { const raw = range / target, p = Math.pow(10, Math.floor(Math.log10(raw))), n = raw / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }

  function renderChart(r) {
    const code = S.active, span = S.span, days = Math.round(span * DPM);
    const A = r.sims.A, B = r.sims.B, s = Math.max(0, prof().savings || 0);
    const box = $('chart'); box.textContent = '';
    const W = Math.max(320, box.clientWidth || 760), H = W < 520 ? 260 : 300;
    let lo = 0, hi = s;
    for (let d = 0; d <= days; d++) { lo = Math.min(lo, A.dd[d] || 0, B.dd[d] || 0); hi = Math.max(hi, A.dd[d] || 0, B.dd[d] || 0); }
    if (hi <= 0) hi = 1;
    const step = niceStep(hi - lo, W < 520 ? 4 : 5); lo = Math.floor(lo / step) * step; hi = Math.ceil(hi * 1.06 / step) * step;
    let longest = 0; for (let v = lo; v <= hi + 1e-6; v += step) longest = Math.max(longest, compact(v, code).length);
    const m = { l: Math.max(48, Math.round(longest * 6.4 + 14)), r: 16, t: 16, b: 34 };
    const pw = W - m.l - m.r, ph = H - m.t - m.b;
    const x = d => m.l + d / days * pw, y = v => m.t + (hi - v) / (hi - lo) * ph;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Cumulative cash drawn from savings over time for job loss and resignation' });
    // grid + y ticks
    for (let v = lo; v <= hi + 1e-6; v += step) {
      svg.appendChild(sv('line', { x1: m.l, x2: W - m.r, y1: y(v), y2: y(v), stroke: Math.abs(v) < 1e-6 ? 'var(--line-2)' : 'var(--line)', 'stroke-width': 1 }));
      const tx = sv('text', { x: m.l - 8, y: y(v) + 4, 'text-anchor': 'end' }); tx.textContent = compact(v, code); svg.appendChild(tx);
    }
    // x ticks (months)
    const every = span > 12 ? 3 : 1;
    for (let mth = 0; mth <= span; mth += every) {
      const xx = x(mth * DPM);
      svg.appendChild(sv('line', { x1: xx, x2: xx, y1: H - m.b, y2: H - m.b + 4, stroke: 'var(--line-2)' }));
      const tx = sv('text', { x: xx, y: H - m.b + 17, 'text-anchor': 'middle' }); tx.textContent = mth === 0 ? '0' : String(mth); svg.appendChild(tx);
    }
    const xl = sv('text', { x: W - m.r, y: H - 2, 'text-anchor': 'end' }); xl.textContent = 'months without salary'; svg.appendChild(xl);
    // savings line
    if (s > 0 && s >= lo && s <= hi) {
      svg.appendChild(sv('line', { x1: m.l, x2: W - m.r, y1: y(s), y2: y(s), stroke: 'var(--ink-2)', 'stroke-width': 1.5 }));
      const t = sv('text', { x: m.l + 6, y: y(s) - 6, 'text-anchor': 'start' }); t.textContent = 'Your savings ' + fmtC(s, code); t.setAttribute('style', 'fill: var(--ink-2); font-weight:600'); svg.appendChild(t);
    }
    const series = [{ sim: B, c: 'var(--s-b)', name: 'Resignation (scenario B)' }, { sim: A, c: 'var(--s-a)', name: 'Job loss (scenario A)' }];
    series.forEach(se => {
      let dstr = '';
      for (let d = 0; d <= days; d++) dstr += (d ? 'L' : 'M') + x(d).toFixed(1) + ',' + y(se.sim.dd[d] || 0).toFixed(1);
      svg.appendChild(sv('path', { d: dstr + `L${x(days)},${y(0)}L${x(0)},${y(0)}Z`, fill: se.c, 'fill-opacity': 0.08, stroke: 'none' }));
      svg.appendChild(sv('path', { d: dstr, fill: 'none', stroke: se.c, 'stroke-width': 2, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }));
    });
    // peak markers + labels (selective)
    const peaks = series.map(se => { let bd = 0, bv = -Infinity; for (let d = 0; d <= days; d++) if ((se.sim.dd[d] || 0) > bv) { bv = se.sim.dd[d] || 0; bd = d; } return { d: bd, v: bv, c: se.c }; });
    peaks.forEach((pk, i) => {
      if (pk.v <= 0) return;
      svg.appendChild(sv('circle', { cx: x(pk.d), cy: y(pk.v), r: 5, fill: pk.c, stroke: 'var(--surface)', 'stroke-width': 2 }));
      const right = x(pk.d) > W * 0.7;
      const t = sv('text', { x: x(pk.d) + (right ? -9 : 9), y: y(pk.v) + (i === 0 ? -9 : 15), 'text-anchor': right ? 'end' : 'start' });
      t.textContent = 'Peak ' + fmtC(pk.v, code); t.setAttribute('style', 'fill: var(--ink); font-weight:600'); svg.appendChild(t);
    });
    // crosshair
    const cross = sv('line', { x1: 0, x2: 0, y1: m.t, y2: H - m.b, stroke: 'var(--ink-2)', 'stroke-width': 1, visibility: 'hidden' });
    svg.appendChild(cross);
    const hit = sv('rect', { x: m.l, y: m.t, width: pw, height: ph, fill: 'transparent', tabindex: '0', 'aria-label': 'Chart area. Use the arrow keys to move through the months.' });
    svg.appendChild(hit);
    box.appendChild(svg);
    const tip = el('div', { class: 'tip', hidden: '' }); box.appendChild(tip);
    const show = d => {
      d = Math.max(0, Math.min(days, d));
      cross.setAttribute('x1', x(d)); cross.setAttribute('x2', x(d)); cross.setAttribute('visibility', 'visible');
      tip.textContent = '';
      tip.appendChild(el('div', { class: 'h', text: `Month ${(d / DPM).toFixed(1)} (day ${d})` }));
      const row = (c, label, val) => { const rr = el('div', { class: 'r' }, [el('i'), el('span', { text: label }), el('b', { text: val })]); rr.querySelector('i').style.setProperty('--c', c); tip.appendChild(rr); };
      row('var(--s-a)', 'Drawn, job loss', fmtC(A.dd[d] || 0, code));
      row('var(--s-b)', 'Drawn, resignation', fmtC(B.dd[d] || 0, code));
      row('var(--s-a)', 'Benefit rate, job loss', fmtC((A.daily[d] || 0) * DPM, code) + '/mo');
      row('var(--s-b)', 'Benefit rate, resignation', fmtC((B.daily[d] || 0) * DPM, code) + '/mo');
      tip.hidden = false;
      const bw = box.clientWidth, sc = bw / W, px = x(d) * sc, tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(bw - tw, px + 12 > bw - tw ? px - tw - 12 : px + 12)) + 'px';
      tip.style.top = (m.t * sc) + 'px';
      hit._d = d;
    };
    const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); };
    hit.addEventListener('pointermove', ev => { const rect = svg.getBoundingClientRect(); const px = (ev.clientX - rect.left) / rect.width * W; show(Math.round((px - m.l) / pw * days)); });
    hit.addEventListener('pointerleave', hide);
    hit.addEventListener('focus', () => show(hit._d || Math.round(DPM)));
    hit.addEventListener('blur', hide);
    hit.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); show((hit._d || 0) + (ev.key === 'ArrowRight' ? 1 : -1) * Math.round(DPM)); } });
    // legend
    const lg = $('legendA'); lg.textContent = '';
    [['var(--s-a)', 'Job loss (scenario A)'], ['var(--s-b)', 'Resignation (scenario B)'], ['var(--ink-2)', 'Your savings']].forEach(([c, t]) => { const sp = el('span'); const i = el('i'); i.style.setProperty('--c', c); sp.appendChild(i); sp.appendChild(document.createTextNode(t)); lg.appendChild(sp); });
    // table twin
    const tw = $('chartTable'); tw.textContent = '';
    const tb = el('table'); const thead = el('thead'); const trh = el('tr');
    ['Month', 'Benefit A (net)', 'Drawn A', 'Benefit B (net)', 'Drawn B'].forEach(h => trh.appendChild(el('th', { text: h }))); thead.appendChild(trh); tb.appendChild(thead);
    const tbody = el('tbody');
    for (let mth = 1; mth <= span; mth++) {
      const d1 = Math.round((mth - 1) * DPM), d2 = Math.round(mth * DPM);
      const sumA = (A.acc[d2] || 0) - (A.acc[d1] || 0), sumB = (B.acc[d2] || 0) - (B.acc[d1] || 0);
      const tr = el('tr');
      [String(mth), fmtC(sumA, code), fmtC(A.dd[d2] || 0, code), fmtC(sumB, code), fmtC(B.dd[d2] || 0, code)].forEach(v => tr.appendChild(el('td', { text: v })));
      tbody.appendChild(tr);
    }
    tb.appendChild(tbody); tw.appendChild(tb);
  }

  function renderCountryNote(r) {
    const code = S.active, c = C[code], box = $('countryNote'); box.textContent = '';
    box.appendChild(el('div', { class: 'cardhead' }, [el('div', {}, [el('h2', { text: c.name + ': what drives your result' }), el('p', { text: c.scheme + ' · rules as of ' + dateOf('rules') })])]));
    const dl = el('dl', { class: 'facts' });
    [['Formula', c.facts.formula], ['Cap', c.facts.cap], ['Waiting', c.facts.waiting], ['If you resign', c.facts.resign], ['Tax', c.facts.tax], ['Watch', c.facts.watch]].forEach(([k, v]) => { dl.appendChild(el('dt', { text: k })); dl.appendChild(el('dd', { text: v })); });
    box.appendChild(dl);
    if (r.plan.notes.length) box.appendChild(el('p', { class: 'note', style: 'margin-top:12px', text: r.plan.notes.join(' ') }));
    if (code === 'DE' && r.plan.detail) {
      const d = r.plan.detail;
      box.appendChild(el('p', { class: 'mono muted', style: 'margin-top:12px', text: `Engine check · Bemessungsentgelt ${d.be.toFixed(2)} €/day − 20 % (${(d.be * 0.2).toFixed(2)}) − wage tax ${d.lstD.toFixed(2)} − Soli ${d.soliD.toFixed(2)} = ${d.le.toFixed(2)} € → ALG ${d.algD.toFixed(2)} €/day × 30` }));
    }
    const srcs = el('div', { class: 'srcs', style: 'margin-top:12px' });
    c.sources.forEach(([t, u]) => srcs.appendChild(el('a', { href: u, target: '_blank', rel: 'noopener', text: t })));
    box.appendChild(srcs);
  }

  /* One snapshot a month per country (the latest state of that month), once the example numbers are replaced. */
  function renderHistory(r) {
    const p = prof(), code = S.active, panel = $('histPanel');
    if (p.example) { panel.hidden = true; return; }
    const d = new Date(), m = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0');
    S.history = S.history || {}; const H = S.history[code] = S.history[code] || {};
    const snap = { s: r.scoreInt, c: Math.round(Math.max(0, Number(p.savings || 0))) };
    if (!H[m] || H[m].s !== snap.s || H[m].c !== snap.c) { H[m] = snap; save(); }
    /* the four fund levels, kept with the saved state so the Funds Ladder can read its first rung from here */
    const lv = { c: code, cur: C[code].cur, t: r.T.slice(0, 4).map(x => Math.round(x)) };
    if (JSON.stringify(S.levels) !== JSON.stringify(lv)) { S.levels = lv; save(); }
    const keys = Object.keys(H).sort().slice(-24), pts = keys.map(k => H[k]);
    panel.hidden = false;
    const fmtM = k => new Date(Number(k.slice(0, 4)), Number(k.slice(5)) - 1, 1).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });
    let eta = '';
    if (r.next && r.next.months != null && isFinite(r.next.months)) { const t = new Date(d.getFullYear(), d.getMonth() + Math.ceil(r.next.months), 1); eta = ' At ' + fmtC(p.monthlySaving, code) + ' a month you reach ' + LEVELS[r.next.index].name + ' around ' + t.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + '.'; }
    else if (r.next) eta = ' Enter what you save per month to see when you reach ' + LEVELS[r.next.index].name + '.';
    if (pts.length < 2) { $('histSub').textContent = 'Tracking started in ' + fmtM(keys[0]) + ': one point is kept per month.' + eta; $('histChart').textContent = ''; return; }
    const first = pts[0], last = pts[pts.length - 1], ds = last.s - first.s;
    $('histSub').textContent = 'Score ' + first.s + ' in ' + fmtM(keys[0]) + ', ' + last.s + ' now (' + (ds >= 0 ? '+' : '−') + Math.abs(ds) + '). Savings ' + fmtC(first.c, code) + ' → ' + fmtC(last.c, code) + '.' + eta;
    const W = 320, Hh = 84, x = i => 6 + i * (W - 12) / (pts.length - 1), y = v => Hh - 8 - v / 100 * (Hh - 16);
    const svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + Hh, width: '100%', role: 'img', 'aria-label': 'Score by month' });
    [41, 61, 81, 96].forEach(v => svg.appendChild(sv('line', { x1: 0, x2: W, y1: y(v), y2: y(v), stroke: 'currentColor', 'stroke-opacity': .12, 'stroke-dasharray': '2 4' })));
    svg.appendChild(sv('polyline', { points: pts.map((q, i) => x(i) + ',' + y(q.s)).join(' '), fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linejoin': 'round' }));
    pts.forEach((q, i) => svg.appendChild(sv('circle', { cx: x(i), cy: y(q.s), r: i === pts.length - 1 ? 3.5 : 2, fill: 'currentColor' })));
    $('histChart').textContent = ''; $('histChart').appendChild(svg);
  }
  function renderHousehold() {
    const p = prof(), code = S.active, P = p.partner || {}, on = !!P.on;
    $('hhOn').checked = on; $('hhBody').hidden = !on; $('hhTaxField').hidden = code !== 'DE';
    [['hhGross', 'grossAnnual'], ['hhNet', 'netMonthly'], ['hhAge', 'age'], ['hhYears', 'years'], ['hhSev', 'severance']].forEach(([id, k]) => { if (document.activeElement !== $(id)) $(id).value = P[k] == null ? '' : P[k]; });
    $('hhTax').value = String(P.deTaxClass || '1');
    $('hhSame').checked = !!P.sameSector;
    $('hhPanel').classList.toggle('full', $('histPanel').hidden);
    if (!on) return;
    const h = N.household(code, p, S.asm), A = h.A;
    const lab = { you: 'You lose your job', partner: 'Your partner loses theirs', both: 'Both of you at once' };
    const mark = (need) => h.savings >= need ? '<span style="color:var(--lv-3)">covered</span>' : '<span style="color:#b04a3a">' + fmtC(need - h.savings, code) + ' short</span>';
    const rows = h.cases.map(c => '<tr><td>' + lab[c.key] + '<br><small class="muted">needs ' + fmtC(c.need, code) + ' a month from savings, ' + (c.eligible ? 'benefit about ' + fmtC(c.benefit, code) + ' net' : 'no benefit yet') + '</small></td><td class="num" style="text-align:right">' + fmtC(c.good, code) + '<br><small>' + mark(c.good) + '</small></td><td class="num" style="text-align:right">' + fmtC(c.vgood, code) + '<br><small>' + mark(c.vgood) + '</small></td></tr>').join('');
    const worst = h.cases.reduce((m, c) => c.good > m.good ? c : m, h.cases[0]);
    $('hhOut').innerHTML = '<table style="width:100%;border-collapse:collapse;line-height:1.5"><thead><tr><th style="text-align:left">Case</th><th style="text-align:right">Good<br><small class="muted">' + A.typicalMonths + ' months</small></th><th style="text-align:right">Very good<br><small class="muted">' + A.longMonths + ' months</small></th></tr></thead><tbody>' + rows + '</tbody></table>' +
      '<p class="note" style="margin-top:10px">' + (h.savings >= worst.good ? 'Your joint savings of ' + fmtC(h.savings, code) + ' cover a typical job search in every case.' : 'The hardest case is "' + lab[worst.key].toLowerCase() + '": it needs ' + fmtC(worst.good, code) + ' for a typical search, against ' + fmtC(h.savings, code) + ' saved.') + ' Both losing work together is rare, unless you work for the same employer or in the same sector.</p>';
  }
  (function () {
    const P = () => { const p = prof(); p.partner = p.partner || { on: false, grossAnnual: 45000, netMonthly: 2500, age: 32, years: 5, deTaxClass: '1', severance: 0 }; return p.partner; };
    $('hhOn').addEventListener('change', e => { P().on = e.target.checked; save(); renderHousehold(); });
    [['hhGross', 'grossAnnual'], ['hhNet', 'netMonthly'], ['hhAge', 'age'], ['hhYears', 'years'], ['hhSev', 'severance']].forEach(([id, k]) =>
      $(id).addEventListener('input', e => { P()[k] = e.target.value === '' ? 0 : Math.max(0, Number(e.target.value)); save(); renderHousehold(); }));
    $('hhTax').addEventListener('change', e => { P().deTaxClass = e.target.value; save(); renderHousehold(); });
    $('hhSame').addEventListener('change', e => { P().sameSector = e.target.checked; save(); renderScore(); });
  })();
  // ---------- strategy and goals ----------
  const GOAL_KINDS = {
    car: { name: 'Sports car', eur: 60000, months: 36, tips: [
      'Budget the whole cost, not the price: insurance, tax, tyres, servicing, and a loss of value of 15–25 % a year over the first three years.',
      ['Écurie checks any car: its fair price, what it costs at your mileage, and whether these finances carry it.', '../ecurie/'],
      'Keep all car costs under about 15 % of net income. If you finance, put 20 % or more down and keep the loan under four years.'] },
    pc: { name: 'Gaming PC', eur: 3000, months: 6, tips: [
      ['Prisme picks the parts for your games, screen and budget, checks they fit, and says when to buy.', '../prisme/'],
      'Prices dip around Black Friday and Prime Day, and graphics cards fall once the next generation is announced.',
      'Pay from this pot in cash: 0 % instalments often switch to a high rate after one late payment.'] },
    screen: { name: 'TV or monitor', eur: 2500, months: 6, tips: [
      ['Prisme matches the size and panel to your distance and use, and flags burn-in risk on OLED.', '../prisme/'],
      'Last year’s model in spring is often 30–40 % cheaper for nearly the same picture.'] },
    home: { name: 'Home deposit', eur: 60000, months: 60, tips: [
      'Aim for 20 % of the price plus the purchase costs: about 9–12 % in Germany (transfer tax, notary, agent), about 7–8 % for an older home in France.',
      ['Seuil shows the year buying beats renting for the place, with every cost counted.', '../seuil/'],
      'Money for a purchase within three years stays out of shares, whatever the market does.'] },
    trip: { name: 'Big trip', eur: 6000, months: 12, tips: [
      'Book long-haul flights two to four months ahead, and pay with a card without foreign-exchange fees.',
      ['Grand Tour rates the hotels and their value for the grade.', '../grand-tour/']] },
    wedding: { name: 'Wedding', eur: 20000, months: 24, tips: ['Fix the guest list first: it drives most of the cost.', 'Venue and caterer deposits are due a year ahead: fund those first.'] },
    other: { name: 'Something else', eur: 5000, months: 12, tips: [] }
  };
  const VEHICLE = {
    cash: 'an instant-access savings account (Tagesgeld, Livret A) or a money-market fund. The date is too close to take any risk.',
    term: 'fixed-term deposits or short government bonds that mature just before the date. A ladder of deposits keeps some money free each year.',
    balanced: 'up to about a third in a world equity ETF and the rest in bonds or deposits. Move it all to cash 12 to 18 months before the date.',
    equity: 'mostly a broad world equity ETF, shifting to bonds and cash over the last three years.'
  };
  const INVEST_TIP = {
    DE: 'Take any employer pension match (bAV) first: it is free money. Then a monthly savings plan in a broad world ETF (accumulating, fees under 0.25 % a year) at a low-cost broker, with a Freistellungsauftrag so the first 1,000 € of gains a year stay tax-free (2,000 € for a married couple).',
    FR: 'Take any employer matching (abondement on a PEE or PER) first. Then a PEA for world ETFs (tax advantages after five years) and an assurance-vie for flexibility.',
    CH: 'Fill pillar 3a up to the yearly maximum first: it lowers your income tax. Then a world ETF at a low-cost broker.',
    AT: 'Take any employer pension contribution first, then a monthly savings plan in a broad, low-fee world ETF that reports its income to the Austrian tax office.',
    NL: 'Use any employer pension top-up first, then a low-fee world ETF. Box 3 taxes your assets each year, so keep costs low.',
    UK: 'Take the full employer pension match, then fill a Stocks and Shares ISA with a low-fee world ETF.'
  };
  const goalCur = () => C[S.active].cur;
  const niceRound = x => { const p = Math.pow(10, Math.max(1, Math.floor(Math.log10(Math.max(1, x))) - 1)); return Math.round(x / p) * p; };
  const ymAdd = (n) => { const d = new Date(); d.setMonth(d.getMonth() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const fmtYM = (n) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + n); return d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); };
  let goalKey = '';
  function renderGoalPresets() {
    const box = $('goalPresets'); if (box.childElementCount) return;
    Object.entries(GOAL_KINDS).forEach(([k, g]) => box.appendChild(el('button', { class: 'btn', type: 'button', 'data-gadd': k, text: '+ ' + g.name })));
  }
  function renderGoalList() {
    const p = prof(), goals = p.goals || [], code = S.active;
    const key = code + '|' + goals.map(g => g.id).join(',');
    if (key === goalKey) return; goalKey = key;
    const box = $('goalList'); box.textContent = '';
    goals.forEach(g => {
      const f = (cls, lab, inp) => { const d = el('div', { class: 'field' + (cls ? ' ' + cls : '') }); d.appendChild(el('label', { text: lab })); d.appendChild(inp); return d; };
      const inp = (k, attrs) => { const i = el('input', Object.assign({ 'data-g': g.id, 'data-k': k }, attrs)); i.value = g[k] == null ? '' : g[k]; return i; };
      const card = el('div', { class: 'goal' });
      const gf = el('div', { class: 'gf' });
      gf.appendChild(f('gname', 'Goal', inp('name', { type: 'text', maxlength: '60' })));
      gf.appendChild(f('', 'Costs (' + C[code].cur + ')', inp('amount', { type: 'number', inputmode: 'decimal', min: '0', step: '100' })));
      gf.appendChild(f('', 'Put aside already', inp('saved', { type: 'number', inputmode: 'decimal', min: '0', step: '100' })));
      gf.appendChild(f('', 'Wanted by', inp('date', { type: 'month' })));
      gf.appendChild(el('button', { class: 'rm', type: 'button', 'data-grm': g.id, title: 'Remove this goal', 'aria-label': 'Remove ' + (g.name || 'goal'), text: '×' }));
      card.appendChild(gf);
      card.appendChild(el('div', { class: 'gplan', id: 'gp-' + g.id }));
      box.appendChild(card);
    });
  }
  function renderStrategy(r) {
    const p = prof(), code = S.active, cur = C[code].cur;
    renderGoalPresets(); renderGoalList();
    const st = N.strategy(r, p), sp = st.split, save = st.save;
    $('stratDebt').checked = !!p.highDebt;
    const phase = [
      'Phase 1: build Basic. Until it is there, every spare ' + cur + ' goes to it, and goals wait.',
      'Phase 2: Basic is in place. Good comes next; a little already goes to goals and investing so the habit starts.',
      'Phase 3: Good is in place, so a typical job loss is covered. Saving now splits three ways.',
      'Phase 4: Very good is in place. Most new saving now goes to goals and long-term investing.',
      'Phase 5: Excellent is in place, so you could resign tomorrow. Only a small top-up to the Ceiling remains.',
      'Your safety net is complete. Everything you save now goes to goals and long-term investing.'][st.stage];
    $('stratSub').textContent = (st.debt ? 'Consumer debt comes first: with Basic in place, most of what you save pays it off. ' : phase) + (save > 0 ? '' : ' Enter what you save per month to see the split in amounts.');
    const parts = [['Safety net', sp.net, 'var(--lv-2)'], ['Debt', sp.debt, 'var(--crit)'], ['Goals', sp.goals, 'var(--s-b)'], ['Long-term investing', sp.invest, 'var(--good-ink)']].filter(x => x[1] > 0.5);
    const bar = $('stratBar'), leg = $('stratLeg'); bar.textContent = ''; leg.textContent = '';
    parts.forEach(([n, v, c]) => {
      const b = el('span'); b.style.background = c; b.style.width = (save > 0 ? v / save * 100 : 0) + '%'; bar.appendChild(b);
      const i = el('i'); i.style.background = c;
      leg.appendChild(el('span', {}, [i, document.createTextNode(n + ' '), el('b', { text: fmtC(v, code) }), document.createTextNode(save > 0 ? ' (' + Math.round(v / save * 100) + ' %)' : '')]));
    });
    if (!parts.length) leg.appendChild(el('span', { text: 'Nothing saved per month yet.' }));
    // steps
    const s = Math.max(0, p.savings || 0), T = r.T, ol = $('stratSteps'); ol.textContent = '';
    const step = (cls, title, small, link) => {
      const li = el('li', { class: cls }); li.appendChild(document.createTextNode(title));
      if (small || link) { const sm = el('small'); if (small) sm.appendChild(document.createTextNode(small + (link ? ' ' : ''))); if (link) sm.appendChild(el('a', { href: link[1], text: link[0] })); li.appendChild(sm); }
      ol.appendChild(li);
    };
    const reached = i => s >= T[i];
    step(reached(0) ? 'done' : 'now', (reached(0) ? '✓ ' : '') + 'Basic: ' + fmtC(T[0], code), reached(0) ? '' : 'In an instant-access account at a bank covered by deposit insurance, separate from your current account. Set a standing order for payday so it happens before you can spend it.');
    if (p.highDebt) step(st.debt ? 'now' : '', 'Pay off consumer debt, highest rate first', 'Every ' + cur + ' repaid earns that rate with no risk, which beats any savings account or fund. Pay the minimum on the others, then close the revolving credit.');
    step(reached(1) ? 'done' : (st.stage === 1 && !st.debt ? 'now' : ''), (reached(1) ? '✓ ' : '') + 'Good: ' + fmtC(T[1], code), reached(1) ? '' : 'Covers a typical job loss. This is the level that matters most.');
    step(st.stage >= 2 && !st.debt ? 'now' : '', 'Invest for the long term every month', INVEST_TIP[code] || 'Take any employer pension match first: it is free money. Then a monthly savings plan in a broad, low-fee world ETF inside your country’s tax-advantaged account.', ['Gains & Greeks compares what investing costs in tax by country.', '../gains-greeks/']);
    step(reached(3) ? 'done' : '', (reached(3) ? '✓ ' : '') + 'Very good and Excellent: ' + fmtC(T[2], code) + ' and ' + fmtC(T[3], code), reached(3) ? '' : 'They buy the freedom to resign or to sit out a long search. Keep topping up with the safety-net share; there is no need to rush them.');
    step((p.goals || []).length ? 'now' : '', 'Fund goals in date order', 'Below, from the goals share. Money needed within three years stays out of shares.');
    if (r.excess > 0) {
      const toGoals = r.excess - st.lumpLeft - st.lumpToDebt;
      step('now', 'Put the ' + fmtC(r.excess, code) + ' above your Ceiling to work', st.debt ? 'Use it to clear the debt first: idle cash should not sit next to a debt that costs more than the cash earns.' :
        [toGoals > 0.5 ? fmtC(toGoals, code) + ' goes to your goals now, soonest first.' : '', st.lumpLeft > 0.5 ? fmtC(st.lumpLeft, code) + ' can go into long-term investing, in one go or spread over 6 to 12 months if a lump feels uncomfortable.' : ''].filter(Boolean).join(' '));
    }
    step('', 'Plan what comes after the safety net', 'Lays out the next money targets with dates.', ['The Funds Ladder', '../ladder/']);
    step('', 'Raise the rate over time', 'Send half of every pay rise and bonus to savings, and look at this split each January.');
    // goals
    st.plans.forEach(pl => {
      const box = $('gp-' + pl.id); if (!box) return; box.textContent = '';
      const kind = GOAL_KINDS[pl.kind] || GOAL_KINDS.other;
      const line = el('div');
      let html = '';
      if (pl.past) html = '<span class="gst short">Date passed</span>Pick a new date to get a plan.';
      else if (pl.status === 'done') html = '<span class="gst done">Funded</span>' + (pl.fromLump > 0 ? fmtC(pl.fromLump, code) + ' comes from the surplus above your Ceiling; ' : '') + 'nothing more to put aside.';
      else if (pl.status === 'ok') html = '<span class="gst ok">On track</span><b>' + fmtC(pl.need, code) + ' a month</b> for ' + pl.months + (pl.months === 1 ? ' month' : ' months') + (pl.fromLump > 0 ? ', after ' + fmtC(pl.fromLump, code) + ' from the surplus above your Ceiling' : '') + '.';
      else {
        const why = st.debt ? 'It starts once the debt is cleared.' : st.stage === 0 ? 'It starts once Basic is in place.' : (pl.eta ? 'At the pace the plan allows it is ready around <b>' + fmtYM(pl.eta) + '</b>.' : 'The plan has nothing spare for it yet.');
        html = '<span class="gst short">Stretch</span>' + (pl.fromLump > 0 ? fmtC(pl.fromLump, code) + ' comes from the surplus above your Ceiling. The rest needs <b>' : 'Needs <b>') + fmtC(pl.need, code) + ' a month</b>; the plan has ' + fmtC(pl.alloc, code) + ' for it. ' + why + ' Push the date back, lower the amount, or save ' + fmtC(pl.need - pl.alloc, code) + ' more a month.';
      }
      line.innerHTML = html; box.appendChild(line);
      if (pl.status !== 'done' && !pl.past) box.appendChild(el('div', { style: 'margin-top:4px', text: 'Keep it in ' + VEHICLE[pl.vehicle] }));
      if (kind.tips.length) {
        const ul = el('ul');
        kind.tips.forEach(t => { const li = el('li'); if (Array.isArray(t)) { li.appendChild(document.createTextNode(t[0] + ' ')); li.appendChild(el('a', { href: t[1], text: 'Open' })); } else li.textContent = t; ul.appendChild(li); });
        box.appendChild(ul);
      }
    });
    (p.goals || []).forEach(g => { if (!(Number(g.amount) > 0)) { const b = $('gp-' + g.id); if (b) b.textContent = 'Enter what it costs to get a plan.'; } });
    const gn = $('goalNote');
    if (st.plans.length && st.debt) { gn.hidden = false; gn.textContent = 'Goals wait while the debt is paid off: the interest saved is worth more than anything this money could earn. Their dates are kept.'; }
    else if (st.plans.length && save > 0) {
      gn.hidden = false;
      gn.textContent = 'Goals take ' + fmtC(sp.goals, code) + ' of the ' + fmtC(save, code) + ' you save a month' + (sp.invest > 0.5 ? '; ' + fmtC(sp.invest, code) + ' still goes to long-term investing' : '') + '.' + (st.short > 0.5 ? ' To hit every date you would need ' + fmtC(st.short, code) + ' more a month.' : '');
    } else gn.hidden = true;
  }
  (function () {
    $('stratDebt').addEventListener('change', e => { prof().highDebt = e.target.checked; save(); renderStrategy(res()); });
    $('goalPresets').addEventListener('click', e => {
      const b = e.target.closest('[data-gadd]'); if (!b) return;
      const k = b.dataset.gadd, g = GOAL_KINDS[k], p = prof();
      p.goals = p.goals || [];
      const f = D.FX[goalCur()] / D.FX.EUR;
      p.goals.push({ id: 'g' + Date.now().toString(36), kind: k, name: g.name, amount: niceRound(g.eur * f), saved: 0, date: ymAdd(g.months) });
      save(); renderStrategy(res());
      const last = $('goalList').lastElementChild; if (last) { const i = last.querySelector('input'); if (i) i.focus(); }
    });
    $('goalList').addEventListener('click', e => {
      const b = e.target.closest('[data-grm]'); if (!b) return;
      const p = prof(); p.goals = (p.goals || []).filter(g => g.id !== b.dataset.grm); save(); renderStrategy(res());
    });
    $('goalList').addEventListener('input', e => {
      const i = e.target.closest('[data-g]'); if (!i) return;
      const g = (prof().goals || []).find(x => x.id === i.dataset.g); if (!g) return;
      const k = i.dataset.k;
      g[k] = (k === 'amount' || k === 'saved') ? (i.value === '' ? 0 : Math.max(0, Number(i.value))) : i.value;
      save(); renderStrategy(res());
    });
  })();
  function renderScore() {
    const r = res();
    renderRing(r); renderVerdict(r); renderStormMini(); renderInsights(r); renderTiles(r); renderLadder(r); renderStrategy(r); renderChart(r); renderCountryNote(r); renderHistory(r); renderHousehold();
    document.querySelectorAll('[data-span]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.span) === S.span)));
  }

  // ---------- compare ----------
  function compareProfiles() {
    const base = prof(), baseCur = C[S.active].cur;
    return ORDER.map(code => {
      let p, basis;
      if (code === S.active) { p = base; basis = 'current'; }
      else if (S.basis === 'saved' && S.profiles[code] && !S.profiles[code].converted) { p = S.profiles[code]; basis = 'saved'; }
      else { p = N.convertProfile(base, baseCur, C[code].cur); p.taxOverride = null; basis = 'converted'; }
      const r = N.compute(code, p, S.asm);
      return { code, p, r, basis };
    });
  }
  function renderCompare() {
    const rows = compareProfiles();
    const savedN = rows.filter(x => x.basis === 'saved').length;
    $('cmpBasis').textContent = S.basis === 'saved'
      ? (savedN === 0
        ? `No other country profiles saved yet, so every other country uses your ${C[S.active].name} profile converted at ECB rates. Open a country on the Score page and enter local pay and spending to refine it. Months of spending hold up better across countries than the amounts.`
        : `Uses your saved profile for ${savedN} ${savedN === 1 ? 'country' : 'countries'} (marked •) and converts your ${C[S.active].name} profile at ECB rates for the rest. Months of spending hold up better across countries than the amounts.`)
      : `Converts your ${C[S.active].name} profile at ECB rates (${dateOf('fx')}) for every country. Months of spending hold up better across countries than the amounts.`;
    document.querySelectorAll('[data-basis]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.basis === S.basis)));
    rows.sort((a, b) => a.r.months[3] - b.r.months[3] || a.r.months[1] - b.r.months[1]);
    // dot plot
    const box = $('cmpChart'); box.textContent = '';
    const W = Math.max(320, box.clientWidth || 760), rowH = 30, m = { l: W < 520 ? 104 : 132, r: 20, t: 8, b: 30 };
    const H = m.t + m.b + rows.length * rowH, pw = W - m.l - m.r;
    const maxM = Math.max(6, Math.ceil(Math.max(...rows.map(x => x.r.months[4] || 0)) / 2) * 2);
    const x = v => m.l + Math.min(v, maxM) / maxM * pw;
    const svg = sv('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Levels by country in months of essential spending' });
    for (let v = 0; v <= maxM; v += 2) {
      svg.appendChild(sv('line', { x1: x(v), x2: x(v), y1: m.t, y2: H - m.b, stroke: v === 0 ? 'var(--line-2)' : 'var(--line)' }));
      const t = sv('text', { x: x(v), y: H - m.b + 16, 'text-anchor': 'middle' }); t.textContent = String(v); svg.appendChild(t);
    }
    const xl = sv('text', { x: W - m.r, y: H - 2, 'text-anchor': 'end' }); xl.textContent = 'months of essential spending'; svg.appendChild(xl);
    const tip = el('div', { class: 'tip', hidden: '' });
    const cols = ['var(--lv-1)', 'var(--lv-2)', 'var(--lv-3)', 'var(--lv-4)'];
    rows.forEach((row, i) => {
      const cy = m.t + i * rowH + rowH / 2, mm = row.r.months;
      const g = sv('g', { tabindex: '0', role: 'button', 'aria-label': `${C[row.code].name}: Good ${mo(mm[1])}, Excellent ${mo(mm[3])} months` , style: 'cursor:pointer' });
      g.appendChild(sv('rect', { x: 0, y: cy - rowH / 2, width: W, height: rowH, fill: row.code === S.active ? 'var(--accent-wash)' : 'transparent' }));
      const lbl = sv('text', { x: m.l - 10, y: cy + 4, 'text-anchor': 'end', class: 'cmp-rowlabel' });
      lbl.textContent = C[row.code].name + (row.basis === 'saved' ? ' •' : '');
      if (row.code === S.active) lbl.setAttribute('style', 'font-weight:700; fill: var(--ink)');
      g.appendChild(lbl);
      g.appendChild(sv('line', { x1: x(mm[0]), x2: x(mm[4]), y1: cy, y2: cy, stroke: 'var(--line-2)', 'stroke-width': 2 }));
      g.appendChild(sv('line', { x1: x(mm[1]), x2: x(mm[3]), y1: cy, y2: cy, stroke: 'var(--lv-2)', 'stroke-width': 2, 'stroke-opacity': 0.5 }));
      [0, 1, 2, 3].forEach(k => g.appendChild(sv('circle', { cx: x(mm[k]), cy, r: k === 1 || k === 3 ? 5.5 : 4, fill: cols[k], stroke: 'var(--surface)', 'stroke-width': 2 })));
      g.appendChild(sv('line', { x1: x(mm[4]), x2: x(mm[4]), y1: cy - 7, y2: cy + 7, stroke: 'var(--ink)', 'stroke-width': 2 }));
      const showTip = () => {
        tip.textContent = '';
        tip.appendChild(el('div', { class: 'h', text: C[row.code].name + (row.basis === 'converted' ? ' (converted profile)' : row.basis === 'saved' ? ' (your profile)' : ' (current)') }));
        ['Basic', 'Good', 'Very good', 'Excellent', 'Ceiling'].forEach((n, k) => {
          const rr = el('div', { class: 'r' }, [el('i'), el('span', { text: n }), el('b', { text: `${mo(mm[k])} mo · ${fmtEUR(toEUR(row.r.T[k], row.code))}` })]);
          rr.querySelector('i').style.setProperty('--c', k < 4 ? cols[k] : 'var(--ink)'); tip.appendChild(rr);
        });
        tip.hidden = false;
        const sc = box.clientWidth / W; tip.style.left = Math.min(box.clientWidth - tip.offsetWidth, x(mm[3]) * sc + 12) + 'px'; tip.style.top = Math.max(0, (cy - 20) * sc) + 'px';
      };
      g.addEventListener('pointerenter', showTip); g.addEventListener('focus', showTip);
      g.addEventListener('pointerleave', () => { tip.hidden = true; }); g.addEventListener('blur', () => { tip.hidden = true; });
      g.addEventListener('click', () => openCountry(row.code));
      g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openCountry(row.code); } });
      svg.appendChild(g);
    });
    box.appendChild(svg); box.appendChild(tip);
    const lg = $('legendC'); lg.textContent = '';
    [['var(--lv-1)', 'Basic'], ['var(--lv-2)', 'Good'], ['var(--lv-3)', 'Very good'], ['var(--lv-4)', 'Excellent'], ['var(--ink)', 'Ceiling (tick)']].forEach(([c, t]) => { const sp = el('span'); const i = el('i'); i.style.cssText = `--c:${c};width:10px;height:10px;border-radius:50%`; if (t.startsWith('Ceiling')) i.style.cssText = `--c:${c};width:2px;height:12px;border-radius:1px`; sp.appendChild(i); sp.appendChild(document.createTextNode(t)); lg.appendChild(sp); });
    lg.appendChild(el('span', { class: 'muted', text: '• = your saved profile' }));
    // table
    const tw = $('cmpTable'); tw.textContent = '';
    const tb = el('table'), thead = el('thead'), trh = el('tr');
    ['Country', 'Benefit / month (net)', '≈ EUR', 'Covers essentials', 'Lasts', 'If you resign', 'Basic', 'Good', 'Very good', 'Excellent', 'Ceiling', 'Excellent (EUR)'].forEach(h => trh.appendChild(el('th', { text: h })));
    thead.appendChild(trh); tb.appendChild(thead);
    const tbody = el('tbody');
    rows.forEach(row => {
      const r = row.r, pl = r.plan;
      const tr = el('tr', { class: 'click' + (row.code === S.active ? ' active' : ''), tabindex: '0' });
      const lasts = !pl.eligible ? '–' : row.code === 'AT' ? 'no limit' : mo(pl.durDays / DPM) + ' mo';
      const rs = pl.resign.type === 'none' ? el('span', { class: 'pill none', text: 'no benefit' }) : el('span', { class: 'pill', text: `${Math.round(pl.resign.days / 7)} wk` });
      const cells = [C[row.code].name + (row.basis === 'saved' ? ' •' : ''), pl.eligible ? fmtC(r.firstNet, row.code) : 'not eligible', fmtEUR(toEUR(r.firstNet, row.code)), pl.eligible ? pct(r.need > 0 ? r.firstNet / r.need : null) : '0 %', lasts, rs, mo(r.months[0]), mo(r.months[1]), mo(r.months[2]), mo(r.months[3]), mo(r.months[4]), fmtEUR(toEUR(r.T[3], row.code))];
      cells.forEach((v, k) => { const td = el('td'); if (typeof v === 'string') td.textContent = v; else td.appendChild(v); if (k === 0 && row.code === S.active) td.style.fontWeight = '700'; tr.appendChild(td); });
      tr.addEventListener('click', () => openCountry(row.code));
      tr.addEventListener('keydown', ev => { if (ev.key === 'Enter') openCountry(row.code); });
      tbody.appendChild(tr);
    });
    tb.appendChild(tbody); tw.appendChild(tb);
  }

  // ---------- rules ----------
  function renderRules() {
    const jump = $('jump'), cards = $('cards');
    if (cards.childElementCount) return;
    ORDER.forEach(code => {
      const c = C[code];
      const a = el('a', { href: '#r-' + code, class: 'chip', text: c.name });
      a.addEventListener('click', ev => { ev.preventDefault(); $('r-' + code).scrollIntoView({ behavior: 'smooth', block: 'start' }); });
      jump.appendChild(a);
      const card = el('article', { class: 'panel rcard', id: 'r-' + code });
      card.appendChild(el('header', {}, [el('div', {}, [el('h3', { text: c.name }), el('div', { class: 'muted', style: 'font-size:12.5px', text: c.scheme })]), el('span', { class: 'code', text: c.cur })]));
      const dl = el('dl', { class: 'facts' });
      [['Formula', c.facts.formula], ['Cap', c.facts.cap], ['Duration', c.facts.duration], ['Waiting', c.facts.waiting], ['If you resign', c.facts.resign], ['Eligibility', c.facts.eligibility], ['Tax', c.facts.tax], ['Watch', c.facts.watch]].forEach(([k, v]) => { dl.appendChild(el('dt', { text: k })); dl.appendChild(el('dd', { text: v })); });
      card.appendChild(dl);
      const srcs = el('div', { class: 'srcs' });
      c.sources.forEach(([t, u]) => srcs.appendChild(el('a', { href: u, target: '_blank', rel: 'noopener', text: t })));
      card.appendChild(srcs);
      cards.appendChild(card);
    });
    const fx = el('article', { class: 'panel rcard' });
    fx.appendChild(el('header', {}, [el('h3', { text: 'Exchange rates and score bands' })]));
    const dl = el('dl', { class: 'facts' });
    [['FX', `1 EUR = ${D.FX.CHF} CHF · ${D.FX.DKK} DKK · ${D.FX.SEK} SEK · ${D.FX.NOK} NOK · ${D.FX.PLN} PLN · ${D.FX.GBP} GBP (ECB reference rates, ${dateOf('fx')})`], ['Score bands', 'Apple Sleep Score since watchOS 26.2: Very Low 0–40, Low 41–60, OK 61–80, High 81–95, Very High 96–100. Here they are named Exposed, Basic, Good, Very good and Excellent.']].forEach(([k, v]) => { dl.appendChild(el('dt', { text: k })); dl.appendChild(el('dd', { text: v })); });
    fx.appendChild(dl);
    const s2 = el('div', { class: 'srcs' });
    [['ECB reference rates', D.FX.source], ['Apple — Sleep Score', D.APPLE.source]].forEach(([t, u]) => s2.appendChild(el('a', { href: u, target: '_blank', rel: 'noopener', text: t })));
    fx.appendChild(s2); cards.appendChild(fx);
  }

  // ---------- move planner ----------
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  /* Leaving a job in one country and starting in another: what the gap costs, what covers you at each step,
     and how much to have saved on the day you leave. Amounts in the currency of the country you leave,
     except the cover in the new country, which is shown in its own currency. */
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const dayNum = v => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(v || ''); return m ? Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 864e5) : null; };
  const resignText = c => { const f = C[c].facts || C[c].rules || C[c]; const t = (f && f.resign) || (C[c].txt && C[c].txt.resign) || ''; return t ? (/[.!?]$/.test(t) ? t : t + '.') : 'see Rules & sources.'; };
  function moveState() {
    const a = S.active, t = new Date();
    if (!S.move) S.move = {};
    const M = S.move;
    if (!M.to || !C[M.to] || M.to === a) M.to = ['CH', 'DK', 'NO', 'PL', 'DE'].find(c => c !== a && C[c]);
    if (!dayNum(M.leave)) M.leave = iso(new Date(t.getFullYear(), t.getMonth() + 6, 0));
    if (M.start === undefined) { const d = new Date(M.leave + 'T12:00'); d.setDate(d.getDate() + 31); M.start = iso(d); }
    return M;
  }
  function renderMove() {
    const M = moveState(), a = S.active, b = M.to, pa = prof(), A = Object.assign({}, N.DEFAULT_ASSUMPTIONS, S.asm), DPM = N.DPM;
    const sel = $('mvTo');
    if (sel.options.length !== ORDER.length - 1 || sel.dataset.from !== a) { sel.textContent = ''; ORDER.filter(c => c !== a).forEach(c => sel.appendChild(el('option', { value: c, text: C[c].name }))); sel.dataset.from = a; }
    sel.value = b; $('mvLeave').value = M.leave; $('mvStart').value = M.start || '';
    [['mvCosts', 'costs'], ['mvGross', 'gross'], ['mvEss', 'ess']].forEach(([id, k]) => { if (document.activeElement !== $(id)) $(id).value = M[k] > 0 ? M[k] : ''; });
    document.querySelectorAll('[data-mvcur]').forEach(u => { u.textContent = C[u.dataset.mvcur === 'a' ? a : b].cur; });
    const today = dayNum(iso(new Date())), leave = dayNum(M.leave), start = dayNum(M.start);
    const hasJob = start != null, gap = hasJob ? Math.max(0, start - leave) : Math.round(A.typicalMonths * DPM);
    const monthsTo = Math.max(0, (leave - today) / DPM);
    const E = Math.max(0, Number(pa.essential || 0)), need = Math.max(0, E - Number(pa.otherIncome || 0));
    const shock = A.shockMonths * E, costs = Math.max(0, Number(M.costs || 0));
    const gapPlain = need * gap / DPM;
    /* with the benefit of the country you leave, after its penalty for resigning; only if you stay registered there */
    let gapWith = gapPlain;
    if (gap > 0) { const sim = N.simulate(N.plan(a, pa), 'B', need, Math.max(0, Math.round(Number(A.lagDays))), gap); gapWith = 0; for (let d = 1; d <= gap; d++) if (sim.dd[d] > gapWith) gapWith = sim.dd[d]; }
    /* the new country: same person, salary and spending there */
    const pb = N.convertProfile(pa, C[a].cur, C[b].cur); pb.taxOverride = null; pb.severance = 0; pb.otherIncome = Math.round(Number(pa.otherIncome || 0) * D.FX[C[b].cur] / D.FX[C[a].cur]);
    if (M.gross > 0) { const k = M.gross / Math.max(1, pb.grossAnnual); pb.netMonthly = Math.round(pb.netMonthly * k); pb.grossAnnual = M.gross; }
    if (M.ess > 0) pb.essential = M.ess;
    pb.savings = 0;
    const rbFull = N.compute(b, pb, S.asm), rbNew = N.compute(b, Object.assign({}, pb, { years: 0, dkMemberYears: 0, seMemberMonths: 0 }), S.asm);
    const toA = x => x * D.FX[C[a].cur] / D.FX[C[b].cur];
    const through = shock + gapPlain + costs, arriveGood = through + toA(rbFull.T[1]);
    /* what the move needs, kept with the saved state so the Funds Ladder's move-buffer rung can read it (only once the planner is used) */
    if (M.costs > 0 || M.start || M.gross > 0) { const mv = { c: a, cur: C[a].cur, to: b, leave: M.leave, through: Math.round(through), good: Math.round(arriveGood) }; if (JSON.stringify(S.moveNeed) !== JSON.stringify(mv)) { S.moveNeed = mv; save(); } }
    const have = Math.max(0, Number(pa.savings || 0)) + Math.max(0, Number(pa.monthlySaving || 0)) * monthsTo;
    const perMonth = t => monthsTo >= 1 ? Math.max(0, (t - Number(pa.savings || 0)) / monthsTo) : null;
    const fmtD = v => new Date(v + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    $('mvSub').textContent = C[a].name + ' to ' + C[b].name + (hasJob ? ', ' + gap + ' days between the two jobs.' : ', no job there yet: ' + A.typicalMonths + ' months of search assumed.');
    $('mvVerdict').textContent = leave <= today ? 'The leaving date is in the past: set a future date.' : have >= arriveGood ? 'On your current saving rate you arrive with the move paid for and a Good safety net in ' + C[b].name + '.' : have >= through ? 'On your current saving rate the move itself is covered, but you arrive below a Good safety net in ' + C[b].name + '.' : 'On your current saving rate you are ' + fmtC(through - have, a) + ' short of covering the move itself.';
    const row = (k, v, strong) => '<tr><td>' + k + '</td><td class="num" style="text-align:right;white-space:nowrap">' + (strong ? '<b>' + v + '</b>' : v) + '</td></tr>';
    $('mvFund').innerHTML = '<table style="width:100%;border-collapse:collapse;line-height:1.9">' +
      row('Surprise bill (' + A.shockMonths + ' month of spending)', fmtC(shock, a)) +
      row('Living costs for ' + gap + ' days without pay' + (hasJob ? '' : ' (assumed search time)'), fmtC(gapPlain, a)) +
      row('One-off moving costs', fmtC(costs, a)) +
      row('To get through the move', fmtC(through, a), true) +
      row('Good level in ' + C[b].name + ' from day one (' + fmtC(rbFull.T[1], b) + ')', fmtC(toA(rbFull.T[1]), a)) +
      row('To arrive already at Good', fmtC(arriveGood, a), true) +
      row('Savings expected on ' + fmtD(M.leave) + ' (' + fmtC(pa.savings, a) + ' now + ' + fmtC(pa.monthlySaving, a) + ' × ' + monthsTo.toFixed(1) + ' months)', fmtC(have, a), true) + '</table>' +
      (perMonth(through) != null ? '<p class="note" style="margin-top:10px">Saving needed per month until then: ' + fmtC(perMonth(through), a) + ' to cover the move, ' + fmtC(perMonth(arriveGood), a) + ' to arrive at Good.</p>' : '');
    const steps = [];
    steps.push(['Until ' + fmtD(M.leave), 'Salary in ' + C[a].name + '. Nothing changes.']);
    steps.push([hasJob ? 'The ' + gap + ' days in between' : 'While you search', gap === 0 ? 'No gap: no income is missing.' :
      'No pay. ' + C[a].name + ' on resigning: ' + resignText(a) + (gapWith < gapPlain - 1 ? ' If you stay there registered as a jobseeker, the gap costs about ' + fmtC(gapWith, a) + ' instead of ' + fmtC(gapPlain, a) + '.' : ' Over this gap that leaves no benefit, even if you stay there registered as a jobseeker.') + ' If you leave the country straight away, count on no benefit. The plan above uses the cautious figure.']);
    if (!hasJob) steps.push(['Taking the benefit with you', 'Within the EU, EEA and Switzerland an unemployment benefit can usually be paid abroad for three months while you look for work there, after about four weeks registered in the country you leave (form PD U2).']);
    steps.push(['First months in ' + C[b].name, 'From your first working day your insured years from ' + C[a].name + ' normally count (form PD U1). Then ' + C[b].scheme + ' would pay about ' + fmtC(rbFull.firstNet, b) + ' net a month after a job loss, and a Good safety net is ' + fmtC(rbFull.T[1], b).replace(/\.$/, '') + '.']);
    steps.push(['If those years are not counted', (rbNew.plan.eligible ? 'The benefit would be about ' + fmtC(rbNew.firstNet, b) + ' net a month' : 'You would not be entitled to the benefit yet') + ', and a Good safety net is ' + fmtC(rbNew.T[1], b).replace(/\.$/, '') + '. Some countries ask for a minimum time of work or membership before they count earlier periods.']);
    $('mvSteps').innerHTML = steps.map(x => '<p style="margin:0 0 10px"><b>' + esc(x[0]) + '.</b> ' + esc(x[1]) + '</p>').join('');
    const todo = ['Ask the agency in ' + C[a].name + ' for form PD U1 (your insurance record) before you leave.'];
    if (!hasJob) todo.push('If you move without a job: register as unemployed in ' + C[a].name + ' first and ask for form PD U2 before leaving.');
    if (b === 'DK') todo.push('Denmark: unemployment insurance is voluntary. Join an a-kasse on your first working day, or earlier periods may not be counted.');
    if (b === 'SE' || b === 'FI') todo.push(C[b].name + ': the income-related benefit depends on membership of an unemployment fund. Join one when you start.');
    if (a === 'UK' || b === 'UK') todo.push('The United Kingdom is outside the EU rules. Periods are coordinated under the EU–UK agreement with different forms: check with both sides.');
    todo.push('Ask ' + C[b].name + ' whether a minimum time of work there is needed before periods from ' + C[a].name + ' count.');
    todo.push('Health insurance: make sure there is no day without cover between the two jobs.');
    $('mvTodo').textContent = ''; todo.forEach(t => $('mvTodo').appendChild(el('li', { text: t })));
  }
  (function () {
    const set = (k, v) => { moveState()[k] = v; save(); renderMove(); };
    $('mvTo').addEventListener('change', e => { const M = moveState(); M.to = e.target.value; M.gross = 0; M.ess = 0; save(); renderMove(); });
    $('mvLeave').addEventListener('change', e => { if (dayNum(e.target.value)) set('leave', e.target.value); });
    $('mvStart').addEventListener('change', e => set('start', dayNum(e.target.value) ? e.target.value : ''));
    [['mvCosts', 'costs'], ['mvGross', 'gross'], ['mvEss', 'ess']].forEach(([id, k]) => $(id).addEventListener('input', e => set(k, Math.max(0, Number(e.target.value) || 0))));
  })();

  // ---------- relocation sprints ----------
  /* Long weekends lived like ordinary weeks in the places you might move to, scored by both partners on the same
     five criteria and set against home. Everything here is typed by the person and saved with the rest of the app. */
  const SP_CRIT = [['rhythm', 'Daily rhythm', 'A workday there: getting up, the commute, lunch, the evening'], ['nature', 'Mountain and nature access', 'How fast you are outside, and how good it is'], ['language', 'Language friction (5 = none)', '5 = you got by easily, 1 = stuck at every step'], ['social', 'Social and expat feel', 'Could you see your people here?'], ['day3', 'How it felt on day 3', 'Once the novelty had worn off']];
  const SP_CHECK = [['commute', 'Commute at rush hour', null], ['basket', 'Supermarket basket', 'Your usual basket'], ['gym', 'Gym session', 'Day pass or monthly fee'], ['viewing', 'A flat viewing', 'Monthly rent asked'], ['evening', 'An evening out', 'Dinner for two']];
  const SP_CUR = ['EUR', 'CHF', 'DKK', 'NOK', 'SEK', 'PLN', 'GBP'];
  const SP_FXKEY = 'safetyNet.fx';
  let spFx = { rates: D.FX, date: D.FX.date, live: false };
  try { const c = JSON.parse(localStorage.getItem(SP_FXKEY)); if (c && c.rates && c.rates.CHF > 0 && c.date > D.FX.date) spFx = { rates: Object.assign({ EUR: 1 }, c.rates), date: c.date, live: true }; } catch (e) { /* ignore */ }
  function spLoadFx() {
    if (spLoadFx.done) return; spLoadFx.done = true;
    fetch('https://api.frankfurter.dev/v1/latest?base=EUR&symbols=CHF,DKK,NOK,SEK,PLN,GBP').then(r => r.ok ? r.json() : null).then(j => {
      if (!j || !j.rates || !(j.rates.CHF > 0)) return;
      spFx = { rates: Object.assign({ EUR: 1 }, j.rates), date: j.date, live: true };
      try { localStorage.setItem(SP_FXKEY, JSON.stringify({ rates: j.rates, date: j.date })); } catch (e) { /* ignore */ }
      if (S.tab === 'sprints') spRenderCompare();
    }).catch(() => { /* offline: the built-in rates are used */ });
  }
  const spConv = (x, from, to) => x * (spFx.rates[to] || 1) / (spFx.rates[from] || 1);
  const spId = () => Math.random().toString(36).slice(2, 8);
  const spNew = (place, cur, hint) => ({ id: spId(), place: place, hint: hint || '', cur: cur || 'EUR', from: '', to: '', budget: 0, spent: 0, done: {}, amt: {}, sc: { a: {}, b: {} }, note: '' });
  function spState() {
    if (!S.sprints) S.sprints = {
      names: ['Me', 'Partner'], example: true,
      base: Object.assign(spNew('Munich', 'EUR'), { id: 'base' }),
      tests: [spNew('Zürich area', 'CHF', 'On a workday rhythm'), spNew('Copenhagen', 'DKK'), spNew('Kraków', 'PLN'), spNew('', 'EUR', 'Free slot')]
    };
    return S.sprints;
  }
  const spFind = id => { const P = spState(); return id === 'base' ? P.base : P.tests.find(x => x.id === id); };
  const spAvg = (t, k) => { const a = Number(t.sc.a[k]) || 0, b = Number(t.sc.b[k]) || 0; return a && b ? (a + b) / 2 : a || b || null; };
  function spTotal(t) { const v = SP_CRIT.map(c => spAvg(t, c[0])).filter(x => x != null); return v.length ? v.reduce((x, y) => x + y, 0) / v.length : null; }
  const spFmt = (x, cur) => new Intl.NumberFormat('en-GB', { style: 'currency', currency: cur, maximumFractionDigits: 0 }).format(Math.round(x));
  const spNum = x => x == null ? '–' : x.toFixed(1);
  const spDays = t => { const a = dayNum(t.from), b = dayNum(t.to); return a != null && b != null && b >= a ? b - a + 1 : null; };

  function spCard(t, isBase) {
    const P = spState(), names = P.names;
    const curSel = '<select data-sp="cur" aria-label="Currency">' + SP_CUR.map(c => '<option' + (c === t.cur ? ' selected' : '') + '>' + c + '</option>').join('') + '</select>';
    const head = isBase
      ? '<div class="row2"><div class="field"><label>Home, the baseline</label><div class="inp"><input class="nounit" data-sp="place" type="text" maxlength="40" value="' + esc(t.place) + '"></div></div><div class="field"><label>Currency</label><div class="inp">' + curSel + '</div></div></div><p class="hint muted" style="font-size:12px;margin-top:8px">Score home the same way, and note what the same things cost here. Every test is read against this.</p>'
      : '<div class="row2"><div class="field"><label>Place</label><div class="inp"><input class="nounit" data-sp="place" type="text" maxlength="40" placeholder="' + esc(t.hint || 'Town or area') + '" value="' + esc(t.place) + '"></div>' + (t.hint && t.place ? '<span class="hint">' + esc(t.hint) + '</span>' : '') + '</div><div class="field"><label>Currency</label><div class="inp">' + curSel + '</div></div></div>' +
        '<div class="row2" style="margin-top:12px"><div class="field"><label>From</label><div class="inp"><input class="nounit" data-sp="from" type="date" value="' + esc(t.from) + '"></div></div><div class="field"><label>To</label><div class="inp"><input class="nounit" data-sp="to" type="date" value="' + esc(t.to) + '"></div></div></div>' +
        '<div class="row2" style="margin-top:12px"><div class="field"><label>Budget</label><div class="inp"><input data-sp="budget" type="number" inputmode="decimal" min="0" step="50" value="' + (t.budget || '') + '"><span class="unit">' + t.cur + '</span></div></div><div class="field"><label>Spent</label><div class="inp"><input data-sp="spent" type="number" inputmode="decimal" min="0" step="10" value="' + (t.spent || '') + '"><span class="unit">' + t.cur + '</span></div></div></div>';
    const checks = SP_CHECK.map(c => '<div class="sp-check"><label><input type="checkbox" data-spc="' + c[0] + '"' + (t.done[c[0]] ? ' checked' : '') + '> <span>' + c[1] + '</span></label>' + (c[2] ? '<div class="inp"><input data-spa="' + c[0] + '" type="number" inputmode="decimal" min="0" step="1" placeholder="' + esc(c[2]) + '" aria-label="' + esc(c[1] + ': ' + c[2]) + '" value="' + (t.amt[c[0]] || '') + '"><span class="unit">' + t.cur + '</span></div>' : '<span></span>') + '</div>').join('');
    const scoreRow = (who, i) => '<div class="sp-who"><span class="lbl" data-who="' + i + '">' + esc(names[i] || (i ? 'Partner' : 'Me')) + '</span>' + SP_CRIT.map(c => '<div class="sp-sc" role="group" aria-label="' + esc(c[1] + ', ' + (names[i] || '')) + '">' + [1, 2, 3, 4, 5].map(n => '<button type="button" data-sps="' + who + ':' + c[0] + ':' + n + '" aria-pressed="' + (Number(t.sc[who][c[0]]) === n) + '">' + n + '</button>').join('') + '</div>').join('') + '</div>';
    const tot = spTotal(t);
    return '<div class="panel pad sp-card" data-spid="' + t.id + '">' + head +
      '<h3 style="margin-top:18px">' + (isBase ? 'What things cost at home' : 'Things to try') + '</h3><div class="sp-checks">' + checks + '</div>' +
      '<h3 style="margin-top:18px">Scores, 1 to 5' + (tot != null ? ' <span class="muted" style="font-weight:500">· average ' + tot.toFixed(1) + '</span>' : '') + '</h3>' +
      '<div class="sp-scores"><div class="sp-crit"><span></span>' + SP_CRIT.map(c => '<span title="' + esc(c[2]) + '">' + c[1] + '</span>').join('') + '</div>' + scoreRow('a', 0) + scoreRow('b', 1) + '</div>' +
      '<div class="field" style="margin-top:14px"><label>Notes</label><textarea data-sp="note" rows="2" maxlength="600" placeholder="' + (isBase ? 'What you would miss, what you would not' : 'What surprised you. What you would check next time') + '">' + esc(t.note || '') + '</textarea></div>' +
      (isBase ? '' : '<div class="btnrow" style="margin-top:12px;justify-content:flex-end"><button class="btn" type="button" data-spdel>Remove this test</button></div>') + '</div>';
  }

  function spRenderCompare() {
    const P = spState(), base = P.base, bc = base.cur, tests = P.tests.filter(t => t.place);
    const cols = [base].concat(tests), bTot = spTotal(base);
    if (!tests.length) { $('spCompare').innerHTML = '<p class="muted">Name a place above to start comparing.</p>'; $('spVerdict').textContent = ''; return; }
    const th = '<tr><th></th>' + cols.map((t, i) => '<th>' + esc(t.place || 'Home') + (i === 0 ? '<small>baseline</small>' : spDays(t) ? '<small>' + spDays(t) + ' days</small>' : '<small>not dated yet</small>') + '</th>').join('') + '</tr>';
    const crit = SP_CRIT.map(c => '<tr><th scope="row">' + c[1] + '</th>' + cols.map(t => {
      const a = Number(t.sc.a[c[0]]) || 0, b = Number(t.sc.b[c[0]]) || 0, v = spAvg(t, c[0]);
      return '<td>' + (v == null ? '<span class="muted">–</span>' : '<b>' + v.toFixed(1) + '</b>' + (a && b ? '<small' + (Math.abs(a - b) >= 2 ? ' class="sp-split"' : '') + '>' + a + ' · ' + b + '</small>' : '<small>one score</small>')) + '</td>';
    }).join('') + '</tr>').join('');
    const totals = '<tr class="sp-sum"><th scope="row">Average</th>' + cols.map((t, i) => { const v = spTotal(t); return '<td>' + (v == null ? '<span class="muted">–</span>' : '<b>' + v.toFixed(1) + '</b>' + (i > 0 && bTot != null ? '<small class="' + (v - bTot >= 0.05 ? 'sp-up' : v - bTot <= -0.05 ? 'sp-down' : '') + '">' + (v - bTot >= 0 ? '+' : '−') + Math.abs(v - bTot).toFixed(1) + ' vs home</small>' : '')) + '</td>'; }).join('') + '</tr>';
    const cost = (label, get) => '<tr><th scope="row">' + label + '</th>' + cols.map((t, i) => {
      const x = Number(get(t)) || 0; if (!x) return '<td><span class="muted">–</span></td>';
      const inBase = spConv(x, t.cur, bc), b0 = Number(get(base)) || 0;
      return '<td><b>' + spFmt(inBase, bc) + '</b>' + (t.cur !== bc ? '<small>' + spFmt(x, t.cur) + '</small>' : '') + (i > 0 && b0 ? '<small class="' + (inBase > b0 * 1.02 ? 'sp-down' : inBase < b0 * 0.98 ? 'sp-up' : '') + '">' + (inBase >= b0 ? '+' : '−') + Math.abs(Math.round((inBase / b0 - 1) * 100)) + ' % vs home</small>' : '') + '</td>';
    }).join('') + '</tr>';
    const done = '<tr><th scope="row">Things tried</th>' + cols.map((t, i) => '<td>' + (i === 0 ? '<span class="muted">–</span>' : SP_CHECK.filter(c => t.done[c[0]]).length + ' of ' + SP_CHECK.length) + '</td>').join('') + '</tr>';
    const money = '<tr><th scope="row">Trip: spent of budget</th>' + cols.map((t, i) => '<td>' + (i === 0 || !(t.budget || t.spent) ? '<span class="muted">–</span>' : '<b>' + spFmt(spConv(t.spent || 0, t.cur, bc), bc) + '</b><small>of ' + spFmt(spConv(t.budget || 0, t.cur, bc), bc) + '</small>') + '</td>').join('') + '</tr>';
    $('spCompare').innerHTML = '<div class="sp-scroll"><table class="sp-table"><thead>' + th + '</thead><tbody>' + crit + totals + done + cost('Supermarket basket', t => t.amt.basket) + cost('Gym', t => t.amt.gym) + cost('Rent asked at the viewing', t => t.amt.viewing) + cost('Evening out', t => t.amt.evening) + money + '</tbody></table></div>' +
      '<p class="note" style="margin-top:12px">Each cell is the average of your two scores, with both underneath; a two-point gap between you is marked. Amounts are converted to ' + bc + ' at the ECB reference rates of ' + new Date(spFx.date + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + (spFx.live ? ' (Frankfurter).' : ' (built in; newer rates load when there is signal).') + '</p>';
    /* one sentence: who leads, and where the two of you disagree most */
    const scored = tests.map(t => ({ t, v: spTotal(t) })).filter(x => x.v != null).sort((x, y) => y.v - x.v);
    let verdict = scored.length ? esc(scored[0].t.place) + ' leads so far with ' + scored[0].v.toFixed(1) + (bTot != null ? ', against ' + bTot.toFixed(1) + ' for ' + esc(base.place || 'home') + '.' : '. Score home too, to have something to hold it against.') : 'No scores yet. After each trip, each of you scores it on your own, then compare.';
    let gap = null; cols.forEach(t => SP_CRIT.forEach(c => { const a = Number(t.sc.a[c[0]]) || 0, b = Number(t.sc.b[c[0]]) || 0; if (a && b && Math.abs(a - b) >= 2 && (!gap || Math.abs(a - b) > gap.d)) gap = { d: Math.abs(a - b), t, c }; }));
    if (gap) verdict += ' You disagree most on ' + gap.c[1].toLowerCase() + ' in ' + esc(gap.t.place || 'home') + ': worth talking through before the next trip.';
    $('spVerdict').innerHTML = verdict;
  }
  function renderSprints() {
    const P = spState();
    $('spNameA').value = P.names[0] || ''; $('spNameB').value = P.names[1] || '';
    $('spExample').hidden = !P.example;
    $('spCards').innerHTML = spCard(P.base, true) + P.tests.map(t => spCard(t, false)).join('');
    $('spAdd').hidden = P.tests.length >= 6;
    spRenderCompare(); spLoadFx();
  }
  (function () {
    const root = $('p-sprints');
    const touch = () => { const P = spState(); delete P.example; save(); };
    const cardOf = e => { const c = e.target.closest('[data-spid]'); return c ? spFind(c.dataset.spid) : null; };
    root.addEventListener('input', e => {
      const el = e.target;
      if (el.id === 'spNameA' || el.id === 'spNameB') { const i = el.id === 'spNameA' ? 0 : 1; spState().names[i] = el.value.slice(0, 20); touch(); root.querySelectorAll('.lbl[data-who="' + i + '"]').forEach(x => { x.textContent = el.value || (i ? 'Partner' : 'Me'); }); return; }
      const t = cardOf(e); if (!t) return;
      if (el.dataset.sp) { const k = el.dataset.sp; t[k] = (k === 'budget' || k === 'spent') ? Math.max(0, Number(el.value) || 0) : el.value; touch(); if (k !== 'note') spRenderCompare(); }
      else if (el.dataset.spa) { const k = el.dataset.spa; t.amt[k] = Math.max(0, Number(el.value) || 0); if (t.amt[k] > 0) { t.done[k] = true; const box = el.closest('.sp-check').querySelector('[data-spc]'); if (box) box.checked = true; } touch(); spRenderCompare(); }
    });
    root.addEventListener('change', e => {
      const el = e.target, t = cardOf(e);
      if (!t) return;
      if (el.dataset.spc) { t.done[el.dataset.spc] = el.checked; touch(); spRenderCompare(); }
      else if (el.dataset.sp === 'cur') renderSprints();
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'spAdd') { spState().tests.push(spNew('', 'EUR')); touch(); renderSprints(); return; }
      const t = cardOf(e); if (!t) return;
      if (b.dataset.sps) { const p = b.dataset.sps.split(':'), n = Number(p[2]); t.sc[p[0]][p[1]] = Number(t.sc[p[0]][p[1]]) === n ? 0 : n; touch(); const y = window.scrollY; renderSprints(); window.scrollTo(0, y); const again = root.querySelector('[data-spid="' + t.id + '"] [data-sps="' + b.dataset.sps + '"]'); if (again) again.focus({ preventScroll: true }); }
      else if (b.hasAttribute('data-spdel')) { const P = spState(); if (b.dataset.sure) { P.tests = P.tests.filter(x => x !== t); touch(); renderSprints(); } else { b.dataset.sure = '1'; b.textContent = 'Tap again to remove'; } }
    });
  })();

  // ---------- salary board ----------
  /* What the same job pays in 44 cities, after tax and rent. The figures and their sources live in js/salary-data.js,
     the maths in js/salary.js. S.salary is the person's own profile (saved and synced); S.board is what this screen
     shows (industry, sort, filters, open city) and stays on the device. */
  const SL = window.SALARY, SD = SL.DATA;
  const SL_CURS = ['EUR', 'CHF', 'DKK', 'PLN', 'GBP', 'USD', 'AUD', 'SGD', 'NOK', 'SEK', 'CZK', 'CAD', 'HKD', 'AED'];
  function slP() { if (!S.salary || typeof S.salary !== 'object') S.salary = JSON.parse(JSON.stringify(SD.EXAMPLE)); return S.salary; }
  function slU() { if (!S.board || typeof S.board !== 'object') S.board = { ind: 'all', sort: 'net', auth: 'all', hub: false, open: null, edit: false }; return S.board; }
  const slF = (x, cur) => spFmt(x, cur).replace('-', '−');
  const slDay = d => /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : d;
  const slInd = k => SD.INDUSTRIES.find(i => i.k === k) || null;
  const slOf = (list, k) => (list.find(x => x.k === k) || { name: '–' }).name;
  /* a number says by its looks where it comes from: plain = sourced, dotted line = modelled, dash = missing */
  const slV = (txt, state) => txt == null || state === 'missing' ? '<span class="sl-x">–</span>' : '<span class="' + (state === 'modelled' ? 'sl-m' : 'sl-s') + '">' + txt + '</span>';
  const slTag = st => '<span class="sl-tag ' + st + '">' + (st === 'sourced' ? 'Sourced' : st === 'modelled' ? 'Modelled' : 'No reliable data') + '</span>';
  const SL_G = { A: 'official or checked', B: 'good fit', C: 'a proxy', D: 'weak' };
  const slG = (g, what) => g ? '<span class="sl-g g' + g + '" title="' + esc((what ? what + ': ' : '') + 'grade ' + g + ', ' + SL_G[g]) + '">' + g + '</span>' : '';
  const slLink = (name, url) => url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(name) + '</a>' : esc(name);
  const slMonths = m => m == null ? '' : m === Infinity ? 'nothing left to save' : m + (m === 1 ? ' month' : ' months') + ' to your target';
  const slDiff = r => r.diff == null ? '' : (r.diff >= 0 ? '+' : '−') + slF(Math.abs(r.diff), r.pcur) + ' vs now';

  /** what has a date of its own on this screen: the industry effect when one is picked, and the sources of the cities on show */
  function slDated() {
    const u = slU(), open = SL.CITY[u.open], out = slInd(u.ind) ? [{ name: 'industry effect', date: SD.IND_SRC.date }] : [];
    if (open && u.view === 'decide' && SD.COUNTRIES[open.cc].app) out.push(DATED.rules);
    (open ? [open] : SD.CITIES).forEach(c => { if (c.pay) out.push({ name: 'pay range of ' + c.name, date: c.pay.date, quiet: !open }); if (c.rent) out.push({ name: 'rent in ' + c.name, date: c.rent.date, quiet: !open }); });
    return out;
  }

  function slFill() {
    const p = SL.clean(slP()), u = slU();
    const opts = (id, list, val) => { $(id).innerHTML = list.map(o => '<option value="' + esc(o[0]) + '"' + (o[0] === val ? ' selected' : '') + '>' + esc(o[1]) + '</option>').join(''); };
    const pairs = l => l.map(x => [x.k, x.name]);
    opts('slRole', pairs(SD.ROLES), p.role); opts('slCur', SL_CURS.map(c => [c, c]), p.cur); opts('slHouse', pairs(SD.HOUSEHOLDS), p.household); opts('slSector', [['', 'Not entered']].concat(pairs(SD.INDUSTRIES)), p.sector); opts('slCitizen', pairs(SD.CITIZENS), p.citizen);
    opts('slDegree', [['', 'As my citizenship: ' + slOf(SD.DEGREES, SD.CITIZENS.find(c => c.k === p.citizen).degree)]].concat(pairs(SD.DEGREES)), p.degree);
    [['slYears', 'years'], ['slNet', 'net'], ['slTarget', 'target']].forEach(([id, k]) => { $(id).value = p[k] || (k === 'years' ? 0 : ''); });
    $('slNet2').value = p.net2 == null ? '' : p.net2;
    const chips = (id, list, on, key) => { $(id).innerHTML = list.map(x => '<label class="sl-chip"><input type="checkbox" data-sllist="' + key + '" value="' + x[0] + '"' + (on.includes(x[0]) ? ' checked' : '') + '><span>' + esc(x[1]) + '</span></label>').join(''); };
    chips('slLangs', pairs(SD.LANGS), p.langs, 'langs'); chips('slPermits', Object.keys(SD.COUNTRIES).map(k => [k, SD.COUNTRIES[k].name]), p.permits, 'permits');
    opts('slInd', [['all', 'All industries']].concat(pairs(SD.INDUSTRIES)), slInd(u.ind) ? u.ind : 'all');
    $('slAuth').value = ['free', 'permit'].includes(u.auth) ? u.auth : 'all'; $('slHub').checked = !!u.hub;
  }

  function slHead() {
    const raw = slP(), p = SL.clean(raw), u = slU(), b = SL.bandOf(p.years), i = slInd(u.ind);
    $('slExample').hidden = !raw.example; $('slProfile').hidden = !u.edit;
    $('slEdit').textContent = u.edit ? 'Done' : 'Edit profile'; $('slEdit').setAttribute('aria-expanded', String(!!u.edit));
    $('slBand').textContent = b.name + ' step, ' + b.label;
    const two = p.household !== 'single', kids = p.household === 'family';
    $('slNet2Wrap').hidden = !two;
    $('slHouseHint').textContent = !two ? 'Single: the board works for one person.' : 'Type the second net pay you expect after a move; enter 0 if there is none. It is added to what is left in every city, as you typed it. Tax stays that of one single person for the pay on this board' + (kids ? ', and child allowances and the health premiums of children are not counted.' : '.');
    $('slHouseNote').hidden = !two;
    $('slHouseNote').textContent = !two ? '' : p.net2 == null ? slOf(SD.HOUSEHOLDS, p.household) + ': the second net pay is not entered, so the figures below are for one person. Add it under Edit profile.'
      : slOf(SD.HOUSEHOLDS, p.household) + ': each city also shows what is left with the second net pay of ' + slF(p.net2, p.cur) + '. Net pay, tax and the order of the list stay those of one single person.';
    document.querySelectorAll('[data-slcur]').forEach(e => { e.textContent = p.cur; });
    $('slMe').innerHTML = [p.years + (p.years === 1 ? ' year' : ' years') + ' of experience', p.sector ? 'now in ' + slOf(SD.INDUSTRIES, p.sector) : 'current industry not entered', p.net ? slF(p.net, p.cur) + ' net now' : 'net pay not entered', slOf(SD.CITIZENS, p.citizen) + ' passport',
      p.langs.length ? p.langs.map(l => slOf(SD.LANGS, l)).join(', ') : 'no language ticked', slOf(SD.HOUSEHOLDS, p.household) + (two && p.net2 != null ? ', second net pay ' + slF(p.net2, p.cur) : ''), p.target ? 'target ' + slF(p.target, p.cur) : 'no target'].map(t => '<span>' + esc(t) + '</span>').join('');
    document.querySelectorAll('[data-slsort]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.slsort === u.sort)));
    $('slOrder').textContent = { net: 'Order: net pay a month, highest first.', left: 'Order: what is left after the health premium (where you pay one yourself) and rent, highest first.', access: 'Order: access points, highest first. Equal points: higher net pay first.', conf: 'Order: grade of the net pay, best first. Within one grade: higher net pay first.' }[u.sort] || '';
    $('slHubWrap').hidden = !i || !SD.HUB.keys.includes(u.ind);
    $('slIndNote').textContent = i ? i.name + ': every gross figure is the city range × ' + (i.med / SD.IND_SRC.all).toFixed(2) + ', a ratio from US statistics. Modelled, and weak outside the United States (grade D).' : 'All industries: the gross figures are the published ranges. No source splits this job by city and industry, so picking an industry applies one modelled ratio.';
    renderStamps();
  }

  function slRow(r, max) {
    const c = r.c, a = r.access, place = c.name + ' · ' + SD.AUTH.names[a.status];
    const w = x => Math.max(0, Math.min(100, x / max * 100)).toFixed(2);
    const over = r.leftHome != null && r.leftHome < 0;
    const bar = r.netHome == null ? '' : '<span class="sl-bar" aria-hidden="true">' + (r.healthHome ? '<i class="health" style="width:' + w(Math.min(r.healthHome, r.netHome)) + '%"></i>' : '') + (r.rentHome == null ? '<i class="left" style="width:' + w(r.afterHome) + '%"></i>' : '<i class="rent" style="width:' + w(Math.min(r.rentHome, r.afterHome)) + '%"></i>' + (over ? '' : '<i class="left" style="width:' + w(r.leftHome) + '%"></i>')) + '</span>';
    const money = r.netHome == null
      ? '<span class="sl-rent">' + (r.rentHome != null ? slV(slF(r.rentHome, r.pcur), 'sourced') + ' rent. ' : '') + 'No published pay range for this job.</span>'
      : '<span class="sl-rent">' + (r.healthHome ? slV(slF(r.healthHome, r.pcur), 'sourced') + ' health · ' : '') + slV(slF(r.rentHome, r.pcur), 'sourced') + ' rent · ' + slV(slF(r.leftHome, r.pcur), 'modelled') + ' left' + (r.months != null ? ' · ' + slMonths(r.months) : '') + (r.comparable ? '' : ' · health cover not counted') + (c.short ? ' · ' + esc(c.short) : '') + '</span>' +
        (r.household && r.household.left != null ? '<span class="sl-rent sl-two">With the second pay: ' + slV(slF(r.household.left, r.pcur), 'modelled') + ' left' + (r.household.months != null ? ' · ' + slMonths(r.household.months) : '') + '</span>' : '');
    return '<li><button type="button" class="sl-row' + (r.netHome == null ? ' none' : '') + '" data-slopen="' + r.k + '">' +
      '<span class="sl-name"><b>' + esc(flagCC(c.flag)) + ' ' + esc(r.city.name) + '</b><small>' + esc(place) + '</small></span>' +
      '<span class="sl-net">' + (r.netHome == null ? slTag('missing') : '<b>' + slV(slF(r.netHome, r.pcur), 'modelled') + '</b><small>net a month</small>' + (r.diff == null ? '' : '<small>' + slDiff(r) + '</small>')) + '</span>' +
      '<span class="sl-mid">' + bar + money + '</span>' +
      '<span class="sl-meta"><span>' + (r.gross.v == null ? '' : slV(slF(r.gross.v, r.cur), r.gross.state) + ' gross a year') + '</span><span class="sl-acc"><b>' + a.score + '</b> access points</span>' + (r.conf.net ? '<span class="sl-gr">' + slG(r.conf.net, 'Net pay') + '<span class="sr">confidence</span></span>' : '') + '</span>' +
      '</button><button type="button" class="btn sm sl-dec" data-sldecide="' + r.k + '" aria-label="Decide: move to ' + esc(r.city.name) + '?">Decide</button></li>';
  }
  const flagCC = cc => cc.toUpperCase().replace(/[A-Z]/g, ch => String.fromCodePoint(127397 + ch.charCodeAt(0)));

  function slRenderList() {
    const p = SL.clean(slP()), u = slU(), all = SL.board(p, { ind: u.ind, sort: 'net' }), rows = SL.board(p, u);
    const max = Math.max(1, ...all.map(r => r.netHome || 0)); // one scale for all cities, so a filter never stretches the bars
    $('slList').innerHTML = rows.length ? rows.map(r => slRow(r, max)).join('') : '<li class="sl-empty">No city fits these filters. <button type="button" class="linkbtn" data-slreset>Show every city</button></li>';
  }
  function slRenderGaps() {
    const g = SL.gaps(), names = l => l.map(k => SD.COUNTRIES[k].name).join(', '), n = SD.CITIES.length * SD.INDUSTRIES.length;
    $('slGaps').innerHTML = '<ul>' + ['<b>Pay in ' + g.pay.map(c => esc(c.name)).join(' and ') + '.</b> ' + g.pay.map(c => esc(c.name + ': ' + c.why)).join(' ') + ' That leaves ' + g.cells.length + ' of ' + n + ' city and industry pairs blank.',
      '<b>Pay by industry.</b> The other ' + (n - g.cells.length) + ' pairs are modelled. We found no source that splits this job by city and industry.',
      '<b>A grade A salary.</b> No city has an official statistic for exactly this job in the city itself. Sweden has one for the country, which is why Stockholm is a C.',
      '<b>Rent in ' + g.rent.map(c => esc(c.name)).join(', ') + '.</b> ' + g.rent.map(c => esc(c.rentWhy)).join(' '),
      '<b>One way of measuring rent.</b> Most of Europe: a price per m², mostly of flats on offer, × 80. London and Toronto: an average of two-bedroom homes. Switzerland, Australia and Singapore: a median flat of that kind. Oslo and Hong Kong: official figures for this size. Stockholm: a sublet, because first-hand leases need years in a queue. Dubai: two bedrooms in the middle one of eleven communities. Luxembourg: flats of 70 to 89 m² in the whole country, so likely low for the city. United States: the 40th percentile of the whole metro area, utilities included, which is lower than what a city flat asks. So the US cities look better after rent than they are.',
      '<b>Health cover</b> in ' + g.health.map(x => esc(x.name)).join(' and ') + '. ' + g.health.map(x => esc(x.name + ': ' + SL.health(x, SL.clean({ citizen: 'other', permits: [] })).why)).join(' ') + ' What is left there is not fully comparable.',
      '<b>Pages we could not open:</b> the rent in ' + g.unopened.map(x => esc(x.name)).join(', ') + ' and the US industry statistics. They carry a lower grade.',
      '<b>How many people apply for this job.</b> Nobody publishes it by city, so competition uses a stand-in: head offices per million people.',
      '<b>Bonus:</b> no reliable data for ' + esc(names(g.bonus)) + '.',
      '<b>Pay floor of the work visa:</b> no figure for ' + esc(names(g.visa)) + '.',
      '<b>Openings:</b> no vacancy rate for ' + esc(names(g.vac)) + '. <b>Head offices:</b> not rated for ' + g.hub.map(i => i.name.toLowerCase()).join(', ') + '.'].map(x => '<li>' + x + '</li>').join('') + '</ul>';
    const y = Number(SD.ASOF.slice(0, 4)), late = new Date().getFullYear() > y;
    $('slFoot').textContent = 'Tax rules and ranges as of ' + slDay(SD.ASOF) + '. Exchange rates: ' + SD.FX.source + '.' + (late ? ' The ' + new Date().getFullYear() + ' refresh is due in January.' : '') + ' ' + SD.READ_NOTE;
  }

  /** the official check: our rate and the OECD's for the same gross pay */
  function slOecd(ct) {
    const o = SD.OECD.v[ct.cc]; if (!o) return '';
    const mine = o.gross.map(g => { const n = SL.net(ct, g, SL.clean({ citizen: 'other', permits: [] })); return n ? (n.off / g * 100).toFixed(1) + ' %' : '–'; }), cur = SD.COUNTRIES[ct.cc].cur;
    return '<h3 style="margin-top:18px">Against the OECD</h3><div class="tablewrap"><table class="sl-t"><thead><tr><th>Tax and contributions, share of gross</th><th>OECD 2025</th><th>Board 2026</th></tr></thead><tbody>' + o.gross.map((g, j) => '<tr><th scope="row">At ' + slF(g, cur) + '</th><td>' + o.rate[j].toFixed(1) + ' %</td><td>' + slV(mine[j], mine[j] === '–' ? 'missing' : 'modelled') + '</td></tr>').join('') + '</tbody></table></div><p class="hint" style="margin-top:8px">' + (o.note ? esc(o.note) + ' ' : '') + slLink('OECD Taxing Wages', SD.OECD.url) + '</p>';
  }

  /** the household lines of the city view: the second pay as typed, in the currency of the person */
  function slTwo(r, p) {
    const q = r.household; if (!q) return '';
    const home = x => slF(x, r.pcur), tr = (l, v, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + l + '</th><td>' + v + '</td></tr>';
    if (q.net2 == null) return tr('Left over with a second pay<small>' + esc(q.why) + ' Add it under Edit profile on the board.</small>', slV(null), 'sum');
    return tr('Second net pay, as you typed it<small>Not taxed or changed for this city.</small>', '+' + home(q.net2)) +
      (q.health2 ? tr('Health premium of the second adult' + slG(r.health.h.conf, 'Health premium') + '<small>The same premium again. Premiums of children are not counted.</small>', '−' + slV(home(q.health2), 'sourced')) : '') +
      tr('Left over a month, household' + (q.left == null ? '<small>' + esc(q.why) + '</small>' : '<small>Same 80 m² flat. Tax on the pay above stays that of one single person.</small>'), q.left == null ? slV(null) : slV(home(q.left), 'modelled'), 'sum') +
      (p.target && q.left != null ? tr('Months to save ' + home(p.target) + ', household', q.months === Infinity ? 'not reachable' : slV(String(q.months), 'modelled'), 'sum') : '');
  }

  function slDetail(k) {
    const p = SL.clean(slP()), u = slU(), r = SL.row(k, u.ind, p), c = r.c, ct = r.city, i = slInd(u.ind), pay = ct.pay, place = ct.taxKey ? SD.PLACES[ct.taxKey] : null, loc = x => slF(x, r.cur), home = x => slF(x, r.pcur), a = r.access;
    const tr = (l, v, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + l + '</th><td>' + v + '</td></tr>';
    const panel = (h, body, sub) => '<div class="panel pad"><div class="cardhead"><div><h2>' + h + '</h2>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>' + body + '</div>';
    const table = rows => '<div class="tablewrap"><table class="sl-t"><tbody>' + rows + '</tbody></table></div>';
    const out = [], has = r.netHome != null;

    /* headline */
    const tile = (kk, v, s) => '<div class="tile"><div class="k">' + kk + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>';
    out.push('<div class="panel pad"><div class="btnrow"><button type="button" class="btn sm" data-slback>← All cities</button><button type="button" class="btn sm" data-sldecide="' + k + '">Decide: move here?</button></div><div class="cardhead" style="margin:16px 0 0"><div><div class="eyebrow">' + esc(c.name) + (i ? ' · ' + esc(i.name) : '') + '</div><h2 id="slDName" tabindex="-1" class="sl-dn">' + esc(flagCC(c.flag) + ' ' + ct.name) + '</h2></div></div>' +
      (has ? '' : '<p class="note warn" style="margin-top:14px"><b>No reliable data for the pay.</b> ' + esc(r.why) + '</p>') + '</div>');
    out.push('<div class="tiles">' +
      tile('Net a month', slV(has ? home(r.netHome) : null, r.state), has ? (r.cur !== r.pcur ? loc(r.net.month) + ' · ' : '') + (r.diff == null ? 'single, no church tax' : slDiff(r)) + (c.short ? ' · ' + esc(c.short) : '') : 'no reliable data') +
      tile(r.health.state === 'line' ? 'Left after health and rent' : 'Left after rent', slV(r.leftHome == null ? null : home(r.leftHome), r.leftHome == null ? 'missing' : 'modelled'), r.leftHome == null ? 'needs both pay and rent' : (slMonths(r.months) || 'no target entered') + (r.comparable ? '' : ' · not fully comparable')) +
      tile('Gross a year', slV(r.gross.v == null ? null : loc(r.gross.v), r.gross.state), r.gross.v == null ? 'no reliable data' : r.band.name + ' step · ' + r.band.label) +
      tile('Bonus, on top', c.bonus ? c.bonus.lo + '–' + c.bonus.hi + ' %' : '<span class="sl-x">–</span>', c.bonus ? 'of base, grade ' + c.bonus.conf + ', not in the net' : 'no reliable data') +
      tile('Access', a.score + '<small> / 100</small>', 'points, ' + a.rated + ' of ' + a.of + ' factors rated') + '</div>');

    /* what is special about the place: said before the figures are read */
    if (ct.facts) out.push(panel('Good to know: ' + esc(ct.name), '<dl class="sl-dl">' + ct.facts.map(x => '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>').join('') + '</dl>'));

    /* from gross to net */
    if (has) {
      const conv0 = r.cur !== r.pcur ? tr('In ' + r.pcur + ', ' + slDay(SD.FX.date) + ' rate', slV(home(r.netHome), 'modelled')) : '';
      out.push(panel('From gross to net', table(
        tr('Base pay, ' + r.band.name.toLowerCase() + ' step ' + slTag(SL.gross(ct, r.band.k, 'all').state) + slG(pay.conf, 'Pay range'), slV(loc(r.gross.base), SL.gross(ct, r.band.k, 'all').state)) +
        (i ? tr(esc(i.name) + ' effect ' + slTag('modelled') + slG(r.conf.ind, 'Industry effect'), '× ' + r.gross.m.toFixed(3)) + tr('Gross a year', slV(loc(r.gross.v), 'modelled'), 'sum') : '') +
        r.net.lines.map(l => tr(esc(l[0]), '−' + loc(l[1]))).join('') +
        tr('Net a year ' + slTag('modelled') + slG(r.net.conf, 'Tax rules'), slV(loc(r.net.year), 'modelled'), 'sum') + tr('Net a month, ÷ 12', slV(loc(r.net.month), 'modelled'), 'sum') + conv0 +
        (r.withBonus ? tr('Net a month including typical bonus ' + slTag('modelled') + slG(SL.worst([r.conf.net, r.withBonus.conf]), 'Net with bonus') + '<small>' + r.withBonus.share + ' % of base, the middle of ' + c.bonus.lo + ' to ' + c.bonus.hi + ' %, spread over 12 months. Not used anywhere else on this board.</small>', slV(loc(r.withBonus.month), 'modelled')) : '')) +
        '<h3 style="margin-top:18px">Assumptions</h3><ul class="sl-ul">' + ['Tax year ' + c.year + (c.cur === 'GBP' ? '/27' : '') + ', one single person, no children, no church tax.'].concat(c.assume || SD.CH_ASSUME, place && place.note ? [place.name + ': ' + place.note] : [], p.household === 'single' ? [] : ['You entered "' + slOf(SD.HOUSEHOLDS, p.household) + '". Tax and net pay stay those of a single person, so cities compare; allowances for a partner or children would raise net pay in most countries. The second net pay is only added under "After rent".']).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>' +
        ((place && place.check) || c.check ? '<p class="note" style="margin-top:12px">Checked: ' + esc((place && place.check) || c.check) + '</p>' : '') + slOecd(ct), 'Your step comes from ' + p.years + (p.years === 1 ? ' year' : ' years') + ' of experience. ' + esc(ct.pay.role) + '.'));
      const steps = r.steps.map(s => '<tr' + (s.band === r.band ? ' class="on"' : '') + '><th scope="row">' + s.band.name + '<small>' + s.band.label + (s.band === r.band ? ' · you' : '') + '</small></th><td>' + slV(loc(s.gross.v), s.gross.state) + '</td><td>' + (s.net ? slV(home(SL.conv(s.net.month, r.cur, r.pcur)), 'modelled') : slV(null)) + '</td></tr>').join('');
      out.push(panel('The whole range', '<div class="tablewrap"><table class="sl-t"><thead><tr><th></th><th>Gross a year</th><th>Net a month</th></tr></thead><tbody>' + steps + '</tbody></table></div>' +
        '<ul class="sl-ul">' + ['The three figures are: ' + pay.basis + '. ' + (pay.scope === 'city' ? 'Published for the city itself.' : 'Published for the ' + pay.scope + ', not for the city.'), pay.n ? 'Sample: ' + pay.n.toLocaleString('en-GB') + (ct.k === 'mil' ? ' people in the whole survey.' : ' reports.') : 'Sample size: not published.', pay.note, pay.alt ? 'For comparison: ' + pay.alt : ''].filter(Boolean).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'));
    } else out.push(panel('Pay by industry', '<p class="ink2">All ' + SD.INDUSTRIES.length + ' industries are blank here, because there is no city range to start from: ' + SD.INDUSTRIES.map(x => esc(x.name)).join('; ') + '.</p>'));

    /* rent, target, prices */
    const active = C[S.active], hp = has ? SL.atHomePrices(k, r.net.month, S.active) : null;
    out.push(panel('After rent', table(
      (has ? tr('Net a month', slV(loc(r.net.month), 'modelled')) : '') +
      (r.health.state === 'line' ? tr('Health premium, paid by you ' + slTag('sourced') + slG(r.health.h.conf, 'Health premium'), (has ? '−' : '') + slV(loc(r.health.v), 'sourced')) + (has ? tr('Net after health premium', slV(loc(r.after), 'modelled'), 'sum') : '')
        : r.health.state === 'blank' && has ? tr('Health premium ' + slTag('missing'), slV(null)) : '') +
      tr((ct.rent && ct.rent.per === 'flat' ? 'Rent, closest match to 80 m² ' : 'Rent for 80 m² ') + (ct.rent ? slTag('sourced') + slG(ct.rent.conf, 'Rent') : slTag('missing')), ct.rent ? (has ? '−' : '') + slV(loc(ct.rent.v), 'sourced') : slV(null)) +
      tr('Left over a month', r.left == null ? slV(null) : slV(loc(r.left), 'modelled') + (r.cur !== r.pcur ? '<small>' + home(r.leftHome) + '</small>' : ''), 'sum') +
      (p.target ? tr('Months to save ' + home(p.target), r.months == null ? slV(null) : r.months === Infinity ? 'not reachable' : slV(String(r.months), 'modelled'), 'sum') : '') + slTwo(r, p)) +
      '<ul class="sl-ul">' + (r.health.state === 'line' ? '<li>Health: ' + esc(r.health.h.note) + '</li>' : r.health.state === 'inside' ? '<li>Health: ' + esc(r.health.why) + ' So nothing more comes off here.</li>' : has ? '<li>Health: no reliable data. ' + esc(r.health.why) + ' Nothing is taken off, so what is left here is not fully comparable with the other cities.</li>' : '') + '<li>Rent: ' + (ct.rent ? esc(ct.rent.note) : esc(ct.rentWhy)) + '</li>' + (r.left == null ? '' : '<li>The months assume you save everything that is left. Food, power, other insurance and travel still have to come out of it.</li>') +
      '<li>' + (hp == null ? (SD.PPP.v[ct.cc] ? 'Buying power needs a pay figure first.' : 'Price level: no figure for this place.') : 'Prices: the net pay buys about what ' + slV(slF(hp, active.cur), 'modelled') + ' a month buys in ' + esc(active.name) + ' (national price levels ' + SD.PPP.year + ', grade ' + SD.PPP.conf + '). ' + esc(SD.PPP.note)) + '</li></ul>'));

    /* access score */
    out.push(panel('Access score: ' + a.score + ' of 100 points', '<div class="tablewrap"><table class="sl-t sl-at"><thead><tr><th>Factor</th><th>Points</th><th>Weight</th><th>Adds</th></tr></thead><tbody>' +
      a.factors.map(f => '<tr><th scope="row">' + esc(f.name) + slG(f.conf, f.name) + '<small>' + esc(f.input) + '. ' + esc(f.why) + '</small></th><td>' + (f.pts == null ? slV(null) : f.pts + ' of 5') + '</td><td>' + f.w + '</td><td>' + (f.part == null ? slV(null) : f.part.toFixed(1)) + '</td></tr>').join('') +
      '<tr class="sum"><th scope="row">Sum of the rated factors</th><td></td><td>' + a.weight + '</td><td>' + a.sum.toFixed(1) + '</td></tr></tbody></table></div>' +
      '<p class="note" style="margin-top:12px">' + a.sum.toFixed(1) + ' ÷ ' + a.weight + ' × 100 = <b>' + a.score + ' points</b>. Each factor adds weight × points ÷ 5; a factor without data is left out of both sums.</p>', 'How open the door is on paper. It is a sum of the factors below, not a prediction of whether you get the job.'));
    if (a.status !== 'free') {
      const v = c.visa, floor = v.minFinance && u.ind === 'finance' ? v.minFinance : v.min;
      out.push(panel('Permission to work', table(tr('Your status', SD.AUTH.names[a.status]) + tr('Usual route', '<span style="white-space:normal">' + esc(v.route) + '</span>') + tr('Lowest pay for it', floor ? loc(floor) + ' a year' : slV(null)) +
        (floor && r.gross.v != null ? tr('This estimate', slV(loc(r.gross.v), r.gross.state) + '<small>' + (r.gross.v >= floor ? 'above the floor' : 'below the floor') + '</small>') : '')) + '<ul class="sl-ul">' + [v.note, v.src ? 'Source: ' + v.src + '.' : ''].filter(Boolean).map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'));
    }

    /* the safety net there */
    if (c.app) {
      const F = C[c.app].facts, src = S.profiles[c.app] || N.convertProfile(prof(), C[S.active].cur, C[c.app].cur); let ben = '';
      if (has) {
        const q = N.compute(c.app, Object.assign({}, src, { grossAnnual: r.gross.v, netMonthly: r.net.month, taxOverride: null, netBenefitOverride: null }), S.asm);
        ben = q.plan.eligible ? table(tr('Unemployment benefit, first months', slV(loc(q.firstNet), 'modelled') + '<small>a month</small>') + tr('Share of this net pay', q.replNet == null ? slV(null) : slV(pct(q.replNet), 'modelled')) + tr('Longest duration', Math.round(q.plan.durDays / DPM) + ' months')) + '<p class="hint" style="margin-top:8px">Worked out by the Score engine for this pay, with the age and years worked of your Score profile' + (prof().example ? ' (still the example)' : '') + '.</p>' : '<p class="ink2">With your Score profile there would be no benefit: ' + esc(q.plan.why || 'the conditions are not met') + '.</p>';
      }
      out.push(panel('If you lose the job there', ben + '<dl class="sl-dl">' + [['You qualify with', F.eligibility], ['Waiting time and notice', F.waiting], ['How long it pays', F.duration], ['If you resign', F.resign]].filter(x => x[1]).map(x => '<dt>' + x[0] + '</dt><dd>' + rich(x[1]) + '</dd>').join('') + '</dl><div class="btnrow" style="margin-top:14px"><button type="button" class="btn sm" data-slcountry="' + c.app + '">Open ' + esc(C[c.app].name) + ' in Score</button></div>'));
    } else if (c.jobLoss) out.push(panel('If you lose the job there', '<dl class="sl-dl">' + c.jobLoss.map(x => '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>').join('') + '</dl><p class="hint" style="margin-top:12px">' + esc(c.name) + ' is not among the countries of this app, so the Score cannot size a safety net for it.</p>'));
    else out.push(panel('If you lose the job there', '<p class="ink2">' + esc(c.name) + ' is not among the countries of this app, so there is no unemployment or notice figure here.</p>'));

    /* what would change it, and the sources */
    const next = r.steps.find(s => s.band !== r.band && s.net && SD.BANDS.indexOf(s.band) === SD.BANDS.indexOf(r.band) + 1);
    const chg = [].concat(next ? ['The next experience step (' + next.band.label + ') would bring ' + home(SL.conv(next.net.month, r.cur, r.pcur)) + ' net a month.'] : [], has ? c.change || SD.CH_CHANGE : c.change || [],
      has && pay.scope !== 'city' ? ['A published range for ' + ct.name + ' itself, instead of the ' + pay.scope + '.'] : [], has ? [i ? 'A pay survey for ' + i.name.toLowerCase() + ' in ' + c.name + ', instead of the US ratio.' : 'Picking an industry applies one ratio from US statistics: from × 0.80 (retail) to × 1.07 (aerospace).'] : ['A salary guide or an official statistic for this job in ' + ct.name + '.'],
      r.health.state === 'line' ? ['Your own health premium: age, plan and deductible move it a lot.'] : [], ['The rent: a flat you find today can cost much more or less than the average used here.'], r.cur !== r.pcur ? ['The exchange rate between ' + r.cur + ' and ' + r.pcur + '.'] : []);
    out.push(panel('What would change this estimate', '<ul class="sl-ul">' + chg.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>'));
    const s = (what, name, url, date, g) => '<li><b>' + what + '</b> ' + slG(g, what) + '<br>' + slLink(name, url) + (date ? ', ' + esc(slDay(date)) : '') + '</li>';
    const list = [pay ? s('Pay range', pay.src + ', ' + (/^\d{4}$/.test(pay.edition) ? pay.edition + ' edition' : pay.edition), pay.url, /^\d{4}$/.test(pay.date) ? '' : pay.date, pay.conf) : '',
      i && has ? s('Industry effect', SD.IND_SRC.name + ': ' + i.naics + ', ' + i.n.toLocaleString('en-GB') + ' jobs', i.url, '', r.conf.ind) : '',
      ...(place ? place.src.concat(c.cc === 'CH' || ct.cc === 'CH' ? SD.CH_FED.src : c.taxSrc || []) : c.taxSrc || []).map(x => s('Tax and contributions ' + c.year, x[0], x[1], '', place ? SL.worst([c.conf, place.conf]) : c.conf)),
      ct.rent ? s('Rent', ct.rent.src, ct.rent.url, ct.rent.date, ct.rent.conf) : '', r.health.h && r.health.h.url ? s('Health premium' + (r.health.h.year ? ' ' + r.health.h.year : ''), r.health.h.src || 'Ministry of Manpower: no insurance duty for Employment Pass holders', r.health.h.url, r.health.h.date || '', r.health.h.conf || null) : '', c.bonus ? s('Bonus', c.bonus.src, c.bonus.url, '', c.bonus.conf) : '', s('Exchange rates', SD.FX.source, SD.FX.url, '', 'A'), SD.PPP.v[ct.cc] ? s('Price levels', SD.PPP.source, SD.PPP.url, '', SD.PPP.conf) : '',
      ...(ct.factSrc || []).map(x => s('Good to know', x[0], x[1], '')), ...(c.jobSrc || []).map(x => s('Losing the job', x[0], x[1], '')),
      ...a.factors.filter(f => f.src && f.src !== 'Your profile').map(f => s('Access: ' + f.name.toLowerCase(), f.src, f.url, f.k === 'hub' ? SD.HUB.date : f.k === 'rivals' ? SD.RIVALS.date : '', f.conf))].filter(Boolean);
    out.push(panel('Sources and dates', '<ul class="sl-src">' + list.join('') + '</ul>' + (c.bonus && c.bonus.note ? '<p class="hint" style="margin-top:12px">Bonus: ' + esc(c.bonus.note) + '</p>' : '') + (i && has ? '<p class="hint" style="margin-top:12px">Industry effect: ' + esc(SD.IND_NOTE) + (i.note ? ' ' + esc(i.note) : '') + '</p>' : '') + '<p class="hint" style="margin-top:12px">Head offices: ' + esc(SD.HUB.note) + ' ' + esc(SD.READ_NOTE) + ' Grades: A ' + SL_G.A + ', B ' + SL_G.B + ', C ' + SL_G.C + ', D ' + SL_G.D + '.</p>'));
    $('slDetail').innerHTML = out.join('');
    renderStamps();
  }

  // ---------- one city, one decision ----------
  /* The engine is js/plan.js. What is typed here is a draft in S.board.move: on this device, not synced, not in any profile.
     Only "Use as my plan" writes S.plan, which is synced. */
  const PL = window.PLAN, SD_KEYS = ['cost', 'net', 'rent', 'ess'];
  const sdDraft = () => { const d = slU().move; return d && typeof d === 'object' ? d : {}; };
  const sdRun = (city, ind, inputs) => PL.decide(SL, N, { city, ind, salary: slP(), inputs, score: { code: S.active, profile: prof(), profiles: S.profiles, asm: S.asm } });
  const myPlan = () => { const q = S.plan; return q && typeof q === 'object' && SL.CITY[q.city] ? q : null; };
  const indName = k => (slInd(k) || { name: 'All industries' }).name;
  const tblRow = (l, v, cls) => '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th scope="row">' + l + '</th><td>' + v + '</td></tr>';
  const tbl = (rows, head) => '<div class="tablewrap"><table class="sl-t">' + (head ? '<thead><tr>' + head.map(h => '<th>' + h + '</th>').join('') + '</tr></thead>' : '') + '<tbody>' + rows + '</tbody></table></div>';
  const nMonths = n => n + (n === 1 ? ' month' : ' months');
  /** marks a field whose text cannot be used, such as a negative amount */
  const flagInput = (x, ok) => { if (ok) x.removeAttribute('aria-invalid'); else x.setAttribute('aria-invalid', 'true'); };
  const typed = x => { const bad = x.validity && x.validity.badInput, v = x.value === '' ? null : PL.amt(x.value); flagInput(x, !bad && (x.value === '' || v != null)); return bad ? null : v; };

  function sdFill() {
    const i = PL.moveInputs(SL, sdDraft(), slP());
    [['sdCost', 'cost'], ['sdNet', 'net'], ['sdRent', 'rent'], ['sdEss', 'ess']].forEach(([id, k]) => { $(id).value = i[k] == null ? '' : i[k]; flagInput($(id), true); });
    document.querySelectorAll('[data-slcur]').forEach(e => { e.textContent = i.cur; });
  }
  /** one line on what a move costs or brings, for the view and for the plan card */
  function sdPayText(d) {
    const m = d.move, f0 = x => slF(x, d.pcur), months = m.months == null ? '' : nMonths(m.months) + (m.months > 24 ? ' (about ' + (m.months / 12).toFixed(1) + ' years)' : '');
    return m.state === 'months' ? ['ok', 'Paid back after ' + months, 'You would have ' + f0(m.gain) + ' more a month after rent than now.']
      : m.state === 'now' ? ['ok', 'Nothing to pay back', 'The moving cost is 0, and you would have ' + f0(m.gain) + ' more a month after rent than now.']
      : m.state === 'never' ? ['short', 'It never pays back', Math.abs(m.gain) < 0.5 ? 'After rent you would have the same as now, so the moving cost is never earned back.' : 'After rent you would have ' + f0(-m.gain) + ' less a month than now. The moving cost comes on top.']
      : ['blank', 'Not known yet', m.why];
  }
  function sdRender() {
    const u = slU(), k = u.open, d = sdRun(k, u.ind, sdDraft()), r = d.row, c = r.c, F = d.fund, m = d.move, p = SL.clean(slP()), loc = x => slF(x, d.cur), home = x => slF(x, d.pcur), two = d.cur !== d.pcur, has = r.netHome != null, lineH = r.health.state === 'line';
    const both = (x, h) => slV(loc(x), 'modelled') + (two ? '<small>' + home(h) + '</small>' : '');
    /* what the board knows */
    const tile = (kk, v, s, g) => '<div class="tile"><div class="k">' + kk + '</div><div class="v">' + v + (g || '') + '</div><div class="s">' + s + '</div></div>';
    $('sdTop').innerHTML = '<div class="panel pad"><div class="btnrow"><button type="button" class="btn sm" data-slback>← All cities</button><button type="button" class="btn sm" data-slopen="' + k + '">All about ' + esc(r.city.name) + '</button></div><div class="cardhead" style="margin:16px 0 0"><div><div class="eyebrow">Decision · ' + esc(c.name) + ' · ' + esc(indName(u.ind)) + '</div><h2 id="sdName" tabindex="-1" class="sl-dn">Move to ' + esc(r.city.name) + '?</h2></div></div>' +
      (has ? '' : '<p class="note warn" style="margin-top:14px"><b>No reliable data for the pay.</b> ' + esc(r.why) + '</p>') + '</div><div class="tiles">' +
      tile('Net a month', slV(has ? home(r.netHome) : null, r.state), has ? (two ? loc(r.net.month) + ' · ' : '') + 'single person, no church tax' : 'no reliable data', slG(r.conf.net, 'Net pay')) +
      (lineH ? tile('Health premium', slV(home(r.healthHome), 'sourced'), 'a month, paid by you', slG(r.health.h.conf, 'Health premium')) : '') +
      tile('Rent', slV(r.rentHome == null ? null : home(r.rentHome), r.rentHome == null ? 'missing' : 'sourced'), r.rentHome == null ? 'no reliable data' : 'a month, about 80 m²', slG(r.conf.rent, 'Rent')) +
      tile(lineH ? 'Left after health and rent' : 'Left after rent', slV(r.leftHome == null ? null : home(r.leftHome), r.leftHome == null ? 'missing' : 'modelled'), r.leftHome == null ? 'needs both pay and rent' : 'a month' + (r.comparable ? '' : ' · health cover not counted'), slG(r.conf.left, 'What is left')) +
      tile('Access', r.access.score + '<small> / 100</small>', 'points, ' + r.access.rated + ' of ' + r.access.of + ' factors rated. Not a chance of being hired') + '</div>';

    /* does it pay for itself */
    $('sdExample').hidden = !d.inputs.example;
    const pay = sdPayText(d);
    $('sdPay').innerHTML = '<p class="pl-say ' + pay[0] + '"><b>' + esc(pay[1]) + '.</b> ' + esc(pay[2]) + '</p>' + (m.gain == null ? '' : tbl(
      tblRow('Left after rent there' + (lineH ? ', health premium paid' : '') + slG(m.conf, 'What is left'), slV(home(m.there), 'modelled')) + tblRow('Left after rent now<small>' + home(d.inputs.net) + ' net − ' + home(d.inputs.rent) + ' rent, as typed</small>', (m.now < 0 ? '+' : '−') + home(Math.abs(m.now))) +
      tblRow('More each month', slV(home(m.gain), 'modelled'), 'sum') + (m.months ? tblRow(home(m.cost) + ' ÷ ' + home(m.gain), slV(nMonths(m.months), 'modelled'), 'sum') : '')));

    /* the safety net there */
    const app = F.state === 'ok', A = app ? C[F.code] : null;
    $('sdEssWrap').hidden = !app;
    $('sdFundSub').textContent = app ? 'Worked out like on the Score page, with the benefit rules of ' + c.name + ' and the pay of this city. Target: the level Good, which covers a typical job loss.' : '';
    if (app) {
      $('sdEss').placeholder = String(Math.round(F.essHome));
      const now = C[S.active].name, rent = d.inputs.rent == null ? '' : home(d.inputs.rent);
      $('sdEssH').textContent = { typed: 'As you typed it. Empty the field to go back to the estimate.', own: 'From your own ' + c.name + ' profile on the Score page: ' + home(F.essHome) + '.',
        swapped: 'Estimate ' + home(F.essHome) + ': your essential spending on the Score page (' + now + '), ' + (F.notes.includes('no-rent') ? 'which seems to leave the rent out, plus the rent there' : 'with your rent of ' + rent + ' replaced by the rent there') + (F.notes.includes('health-added') ? ' and the health premium added' : '') + '. Other prices are not adjusted.',
        converted: 'Estimate ' + home(F.essHome) + ': your essential spending on the Score page (' + now + '), only converted. ' + (r.city.rent ? 'Enter your rent now to swap it for the rent there.' : 'There is no rent figure for this city.') }[F.basis] + (F.example ? ' The Score profile is still the invented example.' : '');
      const gone = x => x === Infinity ? 'not reachable' : x === 0 ? 'nothing to save' : slV(nMonths(x), 'modelled');
      $('sdFund').innerHTML = (F.eligible ? '' : '<p class="pl-say short"><b>No benefit.</b> With your Score profile there would be none: ' + esc(F.whyNot) + '.</p>') + tbl(
        tblRow('<b>Target, level Good</b>' + slG(F.conf, 'Target') + '<small>' + (F.essHome > 0 ? (F.target / F.ess).toFixed(1) + ' months of essential spending' : '') + '</small>', '<b>' + both(F.target, F.targetHome) + '</b>', 'on') +
        tblRow('Months to save it from what is left after rent<small>From zero, if all of it is saved. ' + (F.monthsWhy ? esc(F.monthsWhy) : 'Food and the rest of your essentials still have to come out of it.') + '</small>', F.months == null ? slV(null) : gone(F.months), 'sum') +
        tblRow('Months to save it after all essentials<small>' + (F.spare > 0 ? home(F.spareHome) + ' a month stays once the essential spending above is paid.' : 'The essential spending above is ' + home(-F.spareHome) + ' a month more than the net pay.') + '</small>', gone(F.monthsSpare), 'sum') +
        (F.eligible ? tblRow('Unemployment benefit, first months<small>For ' + Math.round(F.benefitMonths) + ' months at most.</small>', both(F.benefit, SL.conv(F.benefit, d.cur, d.pcur))) : '') +
        LEVELS.map((l, i) => i === PL.TARGET ? '' : tblRow('Level ' + l.name, both(F.T[i], SL.conv(F.T[i], d.cur, d.pcur)))).join('')) +
        '<div class="btnrow" style="margin-top:14px"><button type="button" class="btn sm" data-slcountry="' + F.code + '">Open ' + esc(A.name) + ' in Score</button></div>';
    } else $('sdFund').innerHTML = '<p class="pl-say blank"><b>' + (F.state === 'none' ? 'No benefit rules, so no target.' : 'Not known.') + '</b> ' + esc(F.why) + '</p>' +
      (F.state === 'none' && c.jobLoss ? '<p class="ink2" style="margin:14px 0 0">What we do know about losing the job there:</p><dl class="sl-dl">' + c.jobLoss.map(x => '<dt>' + esc(x[0]) + '</dt><dd>' + esc(x[1]) + '</dd>').join('') + '</dl><ul class="sl-src" style="margin-top:12px">' + (c.jobSrc || []).map(x => '<li>' + slLink(x[0], x[1]) + '</li>').join('') + '</ul>' : '');

    /* keep it */
    const q = myPlan(), i = d.inputs, same = q && q.city === k && q.ind === u.ind && ['cost', 'net', 'rent', 'ess', 'cur'].every(x => (q[x] == null ? null : q[x]) === (i[x] == null ? null : i[x]));
    $('sdPlan').innerHTML = '<div class="cardhead" style="margin:0"><div><h2>' + (same ? 'This is your plan' : 'Keep this?') + '</h2><p>' + (same ? 'It is shown at the top of the salary board, on this device and in your own sync if you switched it on.' : 'So far this is only a draft on this device. It changes nothing in your profile or your score. “Use as my plan” keeps the city, the industry and the four amounts, and shows them at the top of the board.' + (q ? ' It replaces your plan for ' + esc(SL.CITY[q.city].name) + '.' : '')) + '</p></div>' +
      '<div class="btnrow">' + (same ? '<button type="button" class="btn" data-plandel>Remove my plan</button>' : '<button type="button" class="btn go" data-planset>Use as my plan</button>') + '</div></div>';
    $('sdNotes').innerHTML = ['Net pay, rent and access points are the ones of the salary board. A dotted line means modelled, a letter is the grade: A ' + SL_G.A + ', B ' + SL_G.B + ', C ' + SL_G.C + ', D ' + SL_G.D + '. A result has the weakest grade of what went into it.',
      p.household === 'single' ? '' : 'Your second net pay is not counted here, neither now nor there. Tax is that of one single person.',
      two ? 'Exchange rate ' + d.pcur + ' to ' + d.cur + ' of ' + slDay(SD.FX.date) + '. A later rate moves every figure.' : '',
      app ? 'Benefit rules as of ' + dateOf('rules') + ', with the age and the years worked of your Score profile. ' + (F.severance ? 'Severance of ' + loc(F.severance) + ' comes from your ' + c.name + ' profile. ' : 'No severance pay is counted. ') + (F.otherIncome ? 'Other income of ' + loc(F.otherIncome) + ' a month from your Score profile keeps coming. ' : '') + (F.notes.includes('health-home') ? 'Where you pay a health premium at home, it is still inside your essential spending. ' : '') : '',
      'The payback leaves out what a move changes later: pay rises, a partner’s job, tax in the year of the move, trips home.'].filter(Boolean).map(x => '<li>' + esc(x) + '</li>').join('');
    renderStamps();
  }
  /** the plan at the top of the board */
  function slPlanCard() {
    const q = myPlan(), box = $('slPlan'); box.hidden = !q; if (!q) { box.textContent = ''; return; }
    const d = sdRun(q.city, slInd(q.ind) ? q.ind : 'all', q), t = sdPayText(d), F = d.fund, h = x => slF(x, d.pcur);
    box.innerHTML = '<div class="cardhead" style="margin:0"><div><div class="eyebrow">Your plan' + (/^\d{4}-\d{2}-\d{2}$/.test(q.at) ? ' · kept on ' + esc(slDay(q.at)) : '') + '</div><h2>' + esc(flagCC(d.row.c.flag) + ' ' + d.row.city.name + ', ' + indName(q.ind).toLowerCase()) + '</h2><p><b>' + esc(t[1]) + '.</b> ' + esc(t[2]) + (F.state === 'ok' ? ' Safety net there: ' + slV(h(F.targetHome), 'modelled') + '.' : F.state === 'none' ? ' ' + esc(F.why) : '') + '</p></div>' +
      '<div class="btnrow"><button type="button" class="btn sm" data-planopen>Open</button><button type="button" class="btn sm" data-plandel>Remove</button></div></div>';
  }

  function renderSalaries() {
    const u = slU(), open = u.open && SL.CITY[u.open] ? u.open : null, dec = !!open && u.view === 'decide';
    $('slBoard').hidden = !!open; $('slDetail').hidden = !open || dec; $('slDecide').hidden = !dec;
    if (dec) { if (!$('slDecide').contains(document.activeElement) || document.activeElement.tagName !== 'INPUT') sdFill(); sdRender(); return; }
    if (open) { slDetail(open); return; }
    slPlanCard();
    if (!$('slBoard').contains(document.activeElement) || document.activeElement.tagName === 'BUTTON') slFill(); // never take a field away while it is being edited
    slHead(); slRenderList(); slRenderGaps();
  }
  (function () {
    const root = $('p-salaries'); let t = null;
    const touch = () => { delete slP().example; save(); };
    const soon = () => { clearTimeout(t); t = setTimeout(() => { slHead(); slRenderList(); }, 90); };
    root.addEventListener('input', e => {
      const x = e.target, k = x.dataset.sl;
      if (x.dataset.sd) { // a draft: kept on this device, in the currency shown
        const u = slU(), d = sdDraft(), i = PL.moveInputs(SL, d, slP()), keep = { cur: i.cur }; SD_KEYS.forEach(q => { if (d[q] !== undefined) keep[q] = i[q]; }); keep[x.dataset.sd] = typed(x);
        u.move = keep; save(); clearTimeout(t); t = setTimeout(sdRender, 90); return;
      }
      if (!k || x.tagName === 'SELECT') return;
      slP()[k] = k === 'net2' && !(x.value !== '' && Number(x.value) >= 0) ? null : x.value === '' ? 0 : Math.max(0, Number(x.value) || 0); touch(); soon();
    });
    root.addEventListener('change', e => {
      const x = e.target, d = x.dataset;
      if (d.sl && x.tagName === 'SELECT') {
        const P = slP();
        if (d.sl === 'cur') ['net', 'net2', 'target'].forEach(k => { const v = SL.conv(P[k], P.cur, x.value); if (v != null) P[k] = Math.round(v); }); // the same money, shown in the new currency
        P[d.sl] = x.value; touch(); slFill(); soon();
      } else if (d.sllist) { slP()[d.sllist] = [...root.querySelectorAll('[data-sllist="' + d.sllist + '"]:checked')].map(i => i.value); touch(); soon(); }
      else if (d.slui) { slU()[d.slui] = x.type === 'checkbox' ? x.checked : x.value; if (d.slui === 'ind' && !SD.HUB.keys.includes(x.value)) { slU().hub = false; $('slHub').checked = false; } save(); slHead(); slRenderList(); }
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return; const d = b.dataset, u = slU();
      if (b.id === 'slEdit') { u.edit = !u.edit; save(); slHead(); if (u.edit) $('slYears').focus({ preventScroll: true }); }
      else if (d.slsort) { u.sort = d.slsort; save(); slHead(); slRenderList(); }
      else if (d.slreset != null) { u.auth = 'all'; u.hub = false; save(); slFill(); slHead(); slRenderList(); }
      else if (d.sldecide) { u.open = d.sldecide; u.view = 'decide'; save(); renderSalaries(); window.scrollTo(0, 0); $('sdName').focus({ preventScroll: true }); }
      else if (d.planset != null) { const i = PL.moveInputs(SL, sdDraft(), slP()), n = new Date(), was = S.plan; S.plan = { city: u.open, ind: u.ind, cost: i.cost, net: i.net, rent: i.rent, ess: i.ess, cur: i.cur, at: PL.addMonths(PL.today(n), 0) }; save(); sdRender(); $('sdPlan').querySelector('button').focus({ preventScroll: true }); toast('Kept as your plan.', () => { if (was) S.plan = was; else delete S.plan; save(); renderSalaries(); }); }
      else if (d.planopen != null) { const q = myPlan(); if (!q) return; u.open = q.city; u.ind = slInd(q.ind) ? q.ind : 'all'; u.view = 'decide'; u.move = { cost: q.cost, net: q.net, rent: q.rent, ess: q.ess, cur: q.cur }; save(); renderSalaries(); window.scrollTo(0, 0); $('sdName').focus({ preventScroll: true }); }
      else if (d.plandel != null) { const was = S.plan; delete S.plan; save(); renderSalaries(); toast('Plan removed.', () => { S.plan = was; save(); renderSalaries(); }); }
      else if (d.slopen) { u.open = d.slopen; delete u.view; save(); renderSalaries(); window.scrollTo(0, 0); $('slDName').focus({ preventScroll: true }); }
      else if (d.slback != null) { u.open = null; delete u.view; save(); slFill(); renderSalaries(); $('slTop').focus({ preventScroll: true }); $('slBoard').scrollIntoView({ block: 'start', behavior: 'instant' }); }
      else if (d.slcountry) openCountry(d.slcountry);
    });
  })();

  // ---------- storm and fortress ----------
  const escH = t => String(t == null ? '' : t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const rich = t => escH(t).replace(/\*([^*]+)\*/g, '<b>$1</b>').replace(/~([^~]+)~/g, '<em>$1</em>');
  const calm = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const LCOL = { pocket: '--L-pocket', instant: '--L-instant', reserve: '--L-reserve', ballast: '--L-ballast', growth: '--L-growth', locked: '--L-locked' };
  const lc = k => `var(${LCOL[k] || '--muted'})`;
  const tc = k => lc(ST.TIER[k].layer);
  const LAYS = ST.LAYERS.filter(l => l.k !== 'locked');
  const layerSum = (by, l) => ST.TIERS.filter(t => t.layer === l).reduce((a, t) => a + (by[t.k] || 0), 0);
  const f = x => fmtC(x, S.active);
  const moStr = (x, cap) => !isFinite(x) ? '∞' : x >= (cap || ST.CAP) ? (cap || ST.CAP) + '+' : String(Math.floor(x));
  const pctS = x => (x > 0 ? '−' : '+') + Math.round(Math.abs(x) * 100) + ' %';
  const IC = {
    storm: '<path d="M7 15.5a4.5 4.5 0 1 1 1.1-8.9 5.5 5.5 0 0 1 10.6 2A3.6 3.6 0 0 1 18 15.5H7Z"/><path d="m12.5 12-2 4h3l-2 4"/>',
    sale: '<path d="m3 7 6 6 4-4 8 8"/><path d="M15 17h6v-6"/>',
    idle: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    dgs: '<path d="M12 3 5 6v5c0 4.4 3 8.4 7 9.6 4-1.2 7-5.2 7-9.6V6l-7-3Z"/>',
    stocks: '<path d="M12 3v9l7.8 4.5"/><circle cx="12" cy="12" r="9"/>',
    crypto: '<path d="M13 3 5 13h6l-1 8 8-10h-6l1-8Z"/>',
    extra: '<path d="m3 17 6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    ai: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    exp: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
    partner: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 20a5.5 5.5 0 0 1 11 0"/><circle cx="17" cy="9" r="2.6"/><path d="M15.5 14.2A4.6 4.6 0 0 1 21 18.5"/>',
    locked: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    clear: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    level: '<path d="M4 20h4v-5h4v-5h4V5h4"/>',
    example: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13 7 4 4"/>',
    eta: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>'
  };
  const svgI = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[k] || IC.clear}</svg>`;
  const STORM_IC = {
    drop: '<path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z"/>',
    down: '<path d="m3 6 7 7 4-4 7 7"/><path d="M15 16h6v-6"/>',
    flame: '<path d="M12 21a6 6 0 0 0 6-6c0-4-3-5.5-3.5-9.5C12 7 10 9.5 10 12c-1.2-.6-2-2-2-3.5C6.6 10 6 12.4 6 15a6 6 0 0 0 6 6Z"/>',
    burst: '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/><circle cx="12" cy="12" r="3"/>',
    spark: '<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z"/><path d="M19 15.5c.25 1.6 1 2.3 2.5 2.5-1.5.25-2.25 1-2.5 2.5-.25-1.5-1-2.25-2.5-2.5 1.5-.2 2.25-.9 2.5-2.5Z"/>'
  };

  let AN = null, ANkey = '';
  function storms() {
    const p = prof(), key = JSON.stringify([S.active, p, S.asm]);
    if (key !== ANkey || !AN) { ANkey = key; const all = ST.radar(N, S.active, p, S.asm); AN = { all, by: Object.fromEntries(all.map(a => [a.storm.k, a])) }; }
    return AN;
  }
  const stormKey = () => ST.STORM[S.storm] ? S.storm : 'aiburst';
  const sel = () => storms().by[stormKey()];
  const statusOf = a => !a.now.survives ? 'bad' : (a.now.firstShare != null && a.now.loss > Math.max(50, 0.01 * a.now.start)) ? 'warn' : 'ok';
  const protect = a => a.moves.filter(m => m.kind === 'protect');

  /* edit what you own: keep the score's savings figure equal to the cash tiers */
  function setReserves(r) {
    const p = prof();
    p.reserves = ST.normReserves(r);
    p.savings = Math.round(ST.cashOf(p.reserves));
    p.example = false; p.converted = null;
    save();
    if (document.activeElement !== $('savings')) $('savings').value = p.savings;
    $('exNote').hidden = true; $('convNote').hidden = true;
  }

  // toast with undo
  let toastT = null;
  function toast(msg, undo) {
    const t = $('toast'); t.textContent = '';
    t.appendChild(el('span', { text: msg }));
    if (undo) { const b = el('button', { type: 'button', text: 'Undo' }); b.addEventListener('click', () => { undo(); t.classList.remove('on'); }); t.appendChild(b); }
    t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 5200);
  }
  function snapshot() { const p = prof(); return { r: Object.assign({}, ST.reservesOf(p)), s: p.savings, had: !!p.reserves, ex: p.example }; }
  function restore(sn) { const p = prof(); if (sn.had) p.reserves = sn.r; else delete p.reserves; p.savings = sn.s; p.example = sn.ex; save(); writeInputs(); renderTab(); }
  const tierName = k => ST.TIER[k].name.toLowerCase();

  function doAct(act) {
    if (!act) return;
    const p = prof();
    if (act.type === 'move') {
      const sn = snapshot();
      setReserves(ST.applyMove(ST.reservesOf(p), act.move));
      renderTab();
      toast(`Moved ${f(act.move.amount)} from ${tierName(act.move.from)} to ${tierName(act.move.to)}.`, () => restore(sn));
    } else if (act.type === 'fortress') {
      const a = sel(), mv = protect(a); if (!mv.length) return;
      const sn = snapshot(); let r = ST.reservesOf(p);
      mv.forEach(m => { r = ST.applyMove(r, m); });
      setReserves(r);
      const before = a.now, k = a.storm.k;
      AN = null; const after = storms().by[k].now;
      renderTab();
      toast(after.survives && !before.survives ? `Fortress built: you now get through the ${ST.low(a.storm.short)} storm.` : `Fortress built: ${mv.length} move${mv.length === 1 ? '' : 's'} applied.`, () => restore(sn));
    } else if (act.type === 'tab') setTab(act.tab);
    else if (act.type === 'storm') { S.storm = act.storm; save(); setTab('storm'); }
    else if (act.type === 'partner') { if (p.partner) { p.partner.sameSector = true; save(); renderTab(); toast('Both jobs now stop in the storms.'); } }
    else if (act.type === 'focus') { setTab('score'); const i = $(act.id); if (i) { i.focus(); i.select && i.select(); } }
    else if (act.type === 'expo') { p.exposure = act.v; save(); renderTab(); }
  }

  /* the few insights from the levels, merged with the storm insights */
  function scoreInsights(r) {
    const p = prof(), s = Math.max(0, p.savings || 0), out = [];
    if (p.example) out.push({ k: 'example', tone: 'info', rank: 99, t: 'These are example numbers.', v: 'Enter your pay, spending and savings for your own score, storms and fortress. Everything stays on this device.', act: { type: 'focus', id: 'grossAnnual', label: 'Enter mine' } });
    if (!(Number(p.essential) > 0)) out.push({ k: 'level', tone: 'warn', rank: 98, t: 'Enter your essential spending.', v: 'Rent, food, insurance, transport and debt payments a month. Every level and every storm is measured in it.', act: { type: 'focus', id: 'essential', label: 'Enter it' } });
    else if (r.band.key === 'exposed') out.push({ k: 'level', tone: 'bad', rank: 96, t: `Basic is *${f(r.T[0] - s)}* away.`, v: 'It covers a surprise bill and the wait for your first benefit payment. A standing order on payday into instant-access savings gets you there.', act: p.monthlySaving > 0 ? null : { type: 'focus', id: 'monthlySaving', label: 'Set a monthly saving' } });
    else if (r.next && r.next.months != null && isFinite(r.next.months) && r.next.index <= 2) {
      const d = new Date(); d.setMonth(d.getMonth() + Math.ceil(r.next.months));
      out.push({ k: 'eta', tone: 'info', rank: 35, t: `${LEVELS[r.next.index].name} in *${Math.ceil(r.next.months)} month${Math.ceil(r.next.months) === 1 ? '' : 's'}*, around ${d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}.`, v: `${f(r.next.gap)} to go at ${f(p.monthlySaving)} a month.`, act: null });
    }
    return out;
  }
  let insAll = false;
  function renderInsights(r) {
    const A = storms(), a = sel(), p = prof();
    const list = scoreInsights(r).concat(ST.insights({ a, all: A.all, pr: p, fmt: f, E: Number(p.essential) || 0 })).sort((x, y) => y.rank - x.rank);
    const box = $('insights'), shown = insAll ? list : list.slice(0, 4);
    box.innerHTML = shown.map((i, n) => `<div class="ins ${i.tone}"><span class="ic">${svgI(i.k)}</span><div class="tx"><div class="t">${rich(i.t)}</div>${i.v ? `<div class="v">${rich(i.v)}</div>` : ''}</div>${i.act ? `<button class="btn sm${i.tone === 'bad' || i.act.type === 'fortress' ? ' go' : ''} act" type="button" data-ins="${n}">${escH(i.act.label)}</button>` : ''}</div>`).join('') +
      (list.length > 4 ? `<button class="btn sm morebtn" type="button" data-insmore>${insAll ? 'Show fewer' : 'Show all ' + list.length}</button>` : '');
    box._acts = shown.map(i => i.act);
    $('insCount').textContent = list.filter(i => i.tone === 'bad' || i.tone === 'warn').length ? list.filter(i => i.tone === 'bad' || i.tone === 'warn').length + ' to act on' : 'All clear';
  }

  function renderStormMini() {
    const a = sel(), st = statusOf(a), rw = a.now.runway, scale = Math.max(a.search * 1.6, Math.min(isFinite(rw) ? rw : ST.CAP, ST.CAP) * 1.05);
    const fill = Math.min(1, (isFinite(rw) ? rw : ST.CAP) / scale);
    const msg = st === 'bad' ? `The storm lasts <b>${a.search} months</b>; the money runs out in month <b>${Math.floor(rw) + 1}</b>.`
      : st === 'warn' ? `You get through <b>${a.search} months</b>, but sell shares in month <b>${a.now.firstShare + 1}</b> near the bottom.`
        : `You get through <b>${a.search} months</b> without selling a share at a loss.`;
    $('stormMini').innerHTML = `<div><div class="eyebrow">Storm test · ${escH(a.storm.name)}</div></div>
      <div class="big">${moStr(rw)}<small>months of runway</small></div>
      <div><div class="fuel${st === 'bad' ? ' short' : ''}"><span style="width:${(fill * 100).toFixed(1)}%"></span><i style="left:${(a.search / scale * 100).toFixed(1)}%"></i></div><div class="fuel-leg"><span>Today</span><span>Storm ends · ${a.search} mo</span></div></div>
      <p>${msg}</p><span class="go-on">Open the storm test <svg viewBox="0 0 24 24">${IC.arrow}</svg></span>`;
    $('stormMini').setAttribute('aria-label', `Storm test, ${a.storm.name}: ${moStr(rw)} months of runway against a ${a.search}-month storm. Open the storm test.`);
  }

  // ----- storm page -----
  function gaugeSvg(a) {
    const rw = a.now.runway, mx = Math.max(12, Math.ceil(Math.max(a.search * 1.5, Math.min(isFinite(rw) ? rw : 0, ST.CAP)) / 6) * 6);
    const v = Math.min(1, (isFinite(rw) ? rw : mx) / mx), sx = Math.min(1, a.search / mx);
    const R = 120, cx = 150, cy = 150, pt = t => { const an = Math.PI * (1 - t); return [cx + R * Math.cos(an), cy - R * Math.sin(an)]; };
    const [x1, y1] = pt(0), [x2, y2] = pt(1);
    const arc = `M${x1},${y1} A${R},${R} 0 0 1 ${x2},${y2}`;
    const [tx, ty] = pt(sx), [ix, iy] = [cx + (R - 26) * Math.cos(Math.PI * (1 - sx)), cy - (R - 26) * Math.sin(Math.PI * (1 - sx))];
    const st = statusOf(a), col = st === 'bad' ? 'url(#gB)' : 'url(#gA)';
    const ticks = []; for (let m = 0; m <= mx; m += mx > 24 ? 6 : 3) { const t = m / mx, [ax, ay] = pt(t), bx = cx + (R + 14) * Math.cos(Math.PI * (1 - t)), by = cy - (R + 14) * Math.sin(Math.PI * (1 - t)); ticks.push(`<text x="${bx.toFixed(1)}" y="${(by + 4).toFixed(1)}" text-anchor="middle" font-size="10" fill="rgba(169,193,217,.75)">${m}</text>`); }
    return `<svg viewBox="0 -8 300 170" role="img" aria-label="Runway ${moStr(rw)} months against a ${a.search}-month storm">
      <defs><linearGradient id="gA" x1="0" x2="1"><stop offset="0" stop-color="#5fb3ff"/><stop offset="1" stop-color="#9fe0c4"/></linearGradient><linearGradient id="gB" x1="0" x2="1"><stop offset="0" stop-color="#ff8a6b"/><stop offset="1" stop-color="#ffc46b"/></linearGradient></defs>
      <path d="${arc}" fill="none" stroke="rgba(255,255,255,.1)" stroke-width="18" stroke-linecap="round"/>
      <path class="gfill" d="${arc}" fill="none" stroke="${col}" stroke-width="18" stroke-linecap="round" pathLength="100" stroke-dasharray="${(v * 100).toFixed(2)} 200" style="--len:${(v * 100).toFixed(2)}" />
      <line x1="${tx.toFixed(1)}" y1="${ty.toFixed(1)}" x2="${ix.toFixed(1)}" y2="${iy.toFixed(1)}" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>
      ${ticks.join('')}
    </svg><div class="gv"><b>${moStr(rw)}</b><span>months of runway · storm ${a.search}</span></div>`;
  }

  function renderPicker() {
    const A = storms(), k = stormKey();
    $('picker').innerHTML = A.all.map(a => {
      const st = statusOf(a), w = ST.worst('equity', a.storm, a.search);
      return `<button class="pk" type="button" data-storm="${a.storm.k}" aria-pressed="${a.storm.k === k}"><span class="pi"><svg viewBox="0 0 24 24" aria-hidden="true">${STORM_IC[a.storm.icon]}</svg><span class="st ${st === 'ok' ? '' : st}" title="${st === 'bad' ? 'Runs out' : st === 'warn' ? 'Sells shares low' : 'Covered'}"></span></span><b>${escH(a.storm.name)}</b><small>${a.search} months · shares ${pctS(1 - w)}</small></button>`;
    }).join('');
  }

  function renderCockpit() {
    const a = sel(), st = statusOf(a), rw = a.now.runway, s = a.storm, mk = a.market;
    const tag = st === 'bad' ? ['bad', 'Runs out'] : st === 'warn' ? ['warn', 'Gets through, sells low'] : ['ok', 'Gets through'];
    let h;
    if (st === 'bad') h = `The money runs out in month ${Math.floor(rw) + 1}, ${Math.max(1, Math.round(a.search - rw))} month${Math.round(a.search - rw) === 1 ? '' : 's'} before the storm ends.`;
    else if (st === 'warn') h = `You get through, but sell shares in month ${a.now.firstShare + 1}, when they are ${Math.round((1 - ST.price('equity', a.now.firstShare, s)) * 100)} % down.`;
    else h = isFinite(rw) && rw < ST.CAP ? `You get through all ${a.search} months with ${Math.floor(rw - a.search)} to spare, without selling low.` : `You get through all ${a.search} months, and your money outlasts the storm.`;
    const w = ST.worst('equity', s, a.search), inp = a.inputs;
    const facts = [['Search', a.search + ' months'], ['World shares', pctS(1 - w)]];
    if (s.costs) facts.push(['Essentials', '+' + Math.round(s.costs * 100) + ' %']);
    facts.push(['Benefit', inp.benefitEnd ? 'ends in month ' + inp.benefitEnd : inp.benefit.some(v => v > 0) ? 'lasts' : 'none']);
    if (inp.partnerHit) facts.push(['Partner', 'loses work too']);
    const pm = protect(a), better = a.after.survives && (!a.now.survives || a.after.loss < a.now.loss * 0.6);
    let drops = ''; if (!calm()) for (let i = 0; i < 22; i++) drops += `<i style="left:${(i * 4.6 + (i * 37 % 11)).toFixed(1)}%;animation-duration:${(0.9 + (i * 13 % 7) / 10).toFixed(2)}s;animation-delay:${(-(i * 29 % 17) / 10).toFixed(2)}s"></i>`;
    $('cockpit').innerHTML = `<div class="rain" aria-hidden="true">${drops}</div><div class="gauge">${gaugeSvg(a)}</div>
      <div><span class="verdict-tag ${tag[0]}"><i></i>${tag[1]}</span><h2>${escH(h)}</h2><p class="lead">${escH(s.anchor)} <b>${escH(s.after)}</b></p>
      <div class="facts">${facts.map(x => `<span><i>${escH(x[0])}</i>${escH(x[1])}</span>`).join('')}</div>
      <div class="btnrow">${pm.length && better ? `<button class="btn go" type="button" data-act="fortress">Build the fortress</button>` : ''}<button class="btn" type="button" data-go="fortress">${pm.length ? 'See the ' + pm.length + ' move' + (pm.length === 1 ? '' : 's') : 'See your fortress'}</button></div></div>`;
  }

  function renderStormChart() {
    const a = sel(), run = S.mix === 'fortress' ? a.after : a.now, code = S.active;
    document.querySelectorAll('[data-mix]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.mix === (S.mix || 'now'))));
    const H = Math.min(48, Math.max(a.search + 6, 12));
    const rows = []; for (let m = 0; m < H; m++) { const p = run.path[m]; rows.push(LAYS.map(l => p ? layerSum(p.by, l.k) : 0)); }
    const tot = rows.map(r => r.reduce((x, y) => x + y, 0));
    $('stChartSub').textContent = (S.mix === 'fortress' ? 'The same money arranged as the fortress. ' : 'What you own today. ') + 'Market value of each layer at the end of each month; shares move with the storm.';
    const lg = $('stLegend'); lg.innerHTML = LAYS.map(l => `<span><i class="sq" style="--c:${lc(l.k)}"></i>${l.name}</span>`).join('') + '<span><i style="--c:var(--ink)"></i>Storm ends</span>';
    const box = $('stChart'); box.textContent = '';
    const W = Math.max(320, box.clientWidth || 760), Hh = W < 520 ? 250 : 300;
    let hi = Math.max(1, ...tot); const step = niceStep(hi, W < 520 ? 4 : 5); hi = Math.ceil(hi * 1.05 / step) * step;
    let longest = 0; for (let v = 0; v <= hi + 1e-6; v += step) longest = Math.max(longest, fmtC(v, code).length);
    const m = { l: Math.max(48, Math.round(longest * 6.4 + 14)), r: 14, t: 14, b: 32 }, pw = W - m.l - m.r, ph = Hh - m.t - m.b;
    const x = i => m.l + i / (H - 1) * pw, y = v => m.t + (hi - v) / hi * ph;
    let g = '';
    for (let v = 0; v <= hi + 1e-6; v += step) g += `<line x1="${m.l}" x2="${W - m.r}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${m.l - 8}" y="${y(v) + 4}" text-anchor="end">${escH(fmtC(v, code))}</text>`;
    const every = H > 24 ? 6 : 3;
    for (let i = 0; i < H; i += every) g += `<text x="${x(i)}" y="${Hh - m.b + 17}" text-anchor="middle">${i}</text>`;
    g += `<text x="${W - m.r}" y="${Hh - 2}" text-anchor="end">months into the storm</text>`;
    // stacked areas, top layer drawn first so lower layers sit on top of it visually
    const cum = rows.map(r => { const c = [0]; r.forEach((v, i) => c.push(c[i] + v)); return c; });
    let areas = '';
    for (let li = LAYS.length - 1; li >= 0; li--) {
      let top = '', bot = '';
      for (let i = 0; i < H; i++) top += (i ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(cum[i][li + 1]).toFixed(1);
      for (let i = H - 1; i >= 0; i--) bot += 'L' + x(i).toFixed(1) + ',' + y(cum[i][li]).toFixed(1);
      areas += `<path d="${top}${bot}Z" fill="${lc(LAYS[li].k)}" fill-opacity=".88" stroke="var(--surface)" stroke-width=".6"/>`;
    }
    // run-out zone and storm end
    const rz = isFinite(run.runway) && run.runway < H ? `<rect x="${x(Math.min(H - 1, run.runway))}" y="${m.t}" width="${Math.max(0, x(H - 1) - x(Math.min(H - 1, run.runway)))}" height="${ph}" fill="var(--bad)" fill-opacity=".08"/>${x(Math.min(H - 1, run.runway)) > W - m.r - 110 ? `<text x="${W - m.r - 4}" y="${m.t + 28}" text-anchor="end" style="fill:var(--bad);font-weight:650">Money runs out</text>` : `<text x="${x(Math.min(H - 1, run.runway)) + 6}" y="${m.t + 28}" style="fill:var(--bad);font-weight:650">Money runs out</text>`}` : '';
    const se = Math.min(H - 1, a.search);
    const trough = a.storm.path.equity[2];
    const tr = trough < H ? `<line x1="${x(trough)}" x2="${x(trough)}" y1="${m.t}" y2="${Hh - m.b}" stroke="var(--muted)" stroke-dasharray="3 4"/><text x="${x(trough) + 5}" y="${Hh - m.b - 8}" style="fill:var(--ink-2)">Shares bottom ${pctS(a.storm.path.equity[1])}</text>` : '';
    const svg = `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Value of each layer through the storm">${g}${rz}${areas}${tr}<line x1="${x(se)}" x2="${x(se)}" y1="${m.t - 4}" y2="${Hh - m.b}" stroke="var(--ink)" stroke-width="2"/><text x="${x(se) - 6}" y="${m.t + 10}" text-anchor="end" style="fill:var(--ink);font-weight:650">Storm ends</text><line class="xh" x1="0" x2="0" y1="${m.t}" y2="${Hh - m.b}" stroke="var(--ink-2)" visibility="hidden"/><rect class="hit" x="${m.l}" y="${m.t}" width="${pw}" height="${ph}" fill="transparent" tabindex="0" aria-label="Chart area. Use the arrow keys to move through the months."/></svg>`;
    box.innerHTML = svg + '<div class="tip" hidden></div>';
    const sv = box.querySelector('svg'), hit = sv.querySelector('.hit'), xh = sv.querySelector('.xh'), tip = box.querySelector('.tip');
    const show = i => {
      i = Math.max(0, Math.min(H - 1, i)); hit._i = i;
      xh.setAttribute('x1', x(i)); xh.setAttribute('x2', x(i)); xh.setAttribute('visibility', 'visible');
      const p = run.path[i];
      tip.innerHTML = `<div class="h">Month ${i + 1}${i < a.search ? '' : ' · after the storm'}</div>` + LAYS.map((l, li) => `<div class="r"><i class="sq" style="--c:${lc(l.k)}"></i><span>${l.name}</span><b>${escH(fmtC(rows[i][li], code))}</b></div>`).join('') +
        (p ? `<div class="r"><i style="--c:var(--bad)"></i><span>Spending</span><b>${escH(fmtC(p.out, code))}</b></div><div class="r"><i style="--c:var(--good)"></i><span>Income and benefit</span><b>${escH(fmtC(p.inc, code))}</b></div>` : '');
      tip.hidden = false;
      const bw = box.clientWidth, sc = bw / W, px = x(i) * sc, tw = tip.offsetWidth;
      tip.style.left = Math.max(0, Math.min(bw - tw, px + 14 > bw - tw ? px - tw - 14 : px + 14)) + 'px'; tip.style.top = (m.t * sc) + 'px';
    };
    hit.addEventListener('pointermove', ev => { const rc = sv.getBoundingClientRect(); show(Math.round(((ev.clientX - rc.left) / rc.width * W - m.l) / pw * (H - 1))); });
    hit.addEventListener('pointerleave', () => { tip.hidden = true; xh.setAttribute('visibility', 'hidden'); });
    hit.addEventListener('focus', () => show(hit._i || 0)); hit.addEventListener('blur', () => { tip.hidden = true; xh.setAttribute('visibility', 'hidden'); });
    hit.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); show((hit._i || 0) + (ev.key === 'ArrowRight' ? 1 : -1)); } });
    // table twin
    $('stTable').innerHTML = `<table><thead><tr><th>Month</th><th>Spending</th><th>Income</th>${LAYS.map(l => `<th>${l.name}</th>`).join('')}</tr></thead><tbody>${rows.map((r, i) => { const p = run.path[i]; return `<tr><td>${i + 1}</td><td>${p ? escH(fmtC(p.out, code)) : '–'}</td><td>${p ? escH(fmtC(p.inc, code)) : '–'}</td>${r.map(v => `<td>${escH(fmtC(v, code))}</td>`).join('')}</tr>`; }).join('')}</tbody></table>`;
  }

  function renderDraw() {
    const a = sel(), run = S.mix === 'fortress' ? a.after : a.now;
    let need = 0, inc = 0; for (let m = 0; m < Math.min(a.search, run.path.length); m++) { const p = run.path[m]; need += p.out; inc += Math.min(p.out, p.inc); }
    const rows = [{ k: 'income', name: 'Benefit and other income', v: inc, c: 'var(--good)', loss: 0 }].concat(ST.TIERS.filter(t => run.drawn[t.k] > 0.5).map(t => ({ k: t.k, name: ST.TIER[t.k].name, v: run.drawn[t.k], c: tc(t.k), loss: run.lossBy[t.k] })));
    if (run.shortfall > 0.5) rows.push({ k: 'short', name: 'Missing', v: run.shortfall, c: 'var(--bad)', loss: 0 });
    const mx = Math.max(1, ...rows.map(r => r.v));
    $('draw').innerHTML = `<div class="drow" style="margin-bottom:4px"><span></span><span class="muted" style="font-size:12.5px">Storm spending over ${a.search} months</span><b>${escH(f(need))}</b></div>` + rows.map(r => `<div class="drow"><i style="--c:${r.c}"></i><span>${escH(r.name)}${r.loss > 0.5 ? `<small class="loss">${escH(f(r.loss))} lost selling low</small>` : ''}</span><b>${escH(f(r.v))}</b><span class="bar"><span style="--c:${r.c};width:${(r.v / mx * 100).toFixed(1)}%"></span></span></div>`).join('');
    const other = S.mix === 'fortress' ? a.now : a.after;
    $('lossCard').innerHTML = run.loss > Math.max(50, 0.005 * run.start)
      ? `<div class="losscard">Selling low costs <b>${escH(f(run.loss))}</b> in this storm${S.mix === 'fortress' ? '' : `; the fortress mix ${other.loss < run.loss * 0.5 ? 'cuts that to <b>' + escH(f(other.loss)) + '</b>' : 'changes little'}`}.</div>`
      : `<div class="losscard ok"><b>Nothing is sold below its pre-storm price.</b> ${run.shortfall > 0.5 ? 'The gap is cash you do not have yet.' : 'Cash and safe assets carry the whole storm.'}</div>`;
  }

  function renderAssume() {
    const a = sel(), s = a.storm, mk = a.market, p = prof(), A = Object.assign({}, N.DEFAULT_ASSUMPTIONS, S.asm), ex = ST.EXPOSURE[p.exposure || 'mid'];
    $('asEyebrow').textContent = 'Built for ' + C[S.active].name;
    const parts = [];
    if (s.search == null) parts.push(`your typical search from Assumptions (${A.typicalMonths} months)`);
    else {
      parts.push(`${s.search} months for this storm`);
      if (s.ctry) parts.push(`× ${mk.factor.toFixed(2)} for ${C[S.active].name}: about ${Math.round(mk.meanSearch)} months is a typical search there, and ${mk.ltu.toLocaleString('en-GB')} % of jobseekers are still searching after a year`);
      if (s.ex) parts.push(`× ${Math.pow(ex.f, s.ex).toFixed(2)} for ${ex.name.toLowerCase()} work`);
    }
    const ben = a.inputs.benefit, first = ben.find(v => v > 0.5) || 0, full = ben[2] || first;
    const rows = [
      ['Storm length', a.search + ' months', parts.join(' ') + (s.search != null && a.search === 36 ? ', capped at 36' : '') + '.'],
      ['Essential spending', f(a.inputs.need[0]) + ' a month', s.costs ? `Your ${f(p.essential)} plus ${Math.round(s.costs * 100)} % for higher prices.` : 'Your essential budget, unchanged.'],
      ['Unemployment benefit', full > 0.5 ? f(full) + ' a month' : 'None', full > 0.5 ? `${C[S.active].scheme}${a.inputs.benefitEnd ? `, until month ${a.inputs.benefitEnd}` : ', for the whole storm'}.` : (a.r && a.r.plan && a.r.plan.why) || 'No entitlement on these numbers.'],
      ['World shares', pctS(s.path.equity[1]) + ' at worst', `${pctS(s.path.equity[0])} on the day you lose the job, the worst in month ${s.path.equity[2]}, back to the old level ${s.path.equity[3]} months later.`],
      ['Single stocks', pctS(s.path.stocks[1]), 'Concentrated holdings fall further than the world index.'],
      ['Bonds and gold', `${pctS(s.path.bonds[1])} · ${pctS(s.path.gold[1])}`, s.k === 'energy' ? 'Inflation hits bonds too, as in 2022; gold tends to hold.' : 'Short government bonds and gold usually cushion a fall in shares.'],
      ['Pension savings', mk.locked.rule === 'none' ? 'Locked' : 'Last resort', mk.locked.text]
    ];
    if (s.reemploy) rows.splice(3, 0, ['The next job', Math.round(s.reemploy * 100) + ' % of today’s pay', 'Not part of the runway: plan the budget after the storm on it.']);
    $('assume').innerHTML = rows.map(r => `<div><dt>${escH(r[0])}</dt><dd>${escH(r[1])}</dd><small>${escH(r[2])}</small></div>`).join('');
  }

  function renderExpo() {
    const p = prof(), k = p.exposure || '';
    $('expo').innerHTML = Object.entries(ST.EXPOSURE).map(([key, e]) => `<button type="button" data-expo="${key}" aria-pressed="${key === k}"><b>${escH(e.name)}</b><small>${escH(e.desc)}</small><span>× ${e.f.toFixed(1)} on AI storms</span></button>`).join('');
    const P = p.partner;
    $('stPartner').innerHTML = P && P.on ? `<label class="switch"><input type="checkbox" data-same ${P.sameSector ? 'checked' : ''}><i></i><span>My partner works in the same sector: one storm can hit both of us</span></label>`
      : `<p class="hint">Sharing the budget with a partner? Add them under Household on the Score page to test both jobs.</p>`;
  }

  function renderRadar() {
    const A = storms(), k = stormKey();
    const len = x => Math.min(isFinite(x) ? x : ST.CAP, ST.CAP);
    const mx = Math.max(...A.all.map(a => Math.max(a.search, len(a.now.runway), len(a.after.runway)))) * 1.04;
    $('radar').innerHTML = A.all.map(a => {
      const st = statusOf(a), rw = len(a.now.runway), d = a.now.runway - a.search;
      return `<button class="rrow" type="button" data-storm="${a.storm.k}" aria-current="${a.storm.k === k}"><span><b>${escH(a.storm.name)}</b><small>${a.search}-month storm</small></span><span class="rbar"><span class="rw ${st === 'bad' ? 'short' : st === 'warn' ? 'warn' : ''}" style="width:${(rw / mx * 100).toFixed(1)}%"></span><span class="af" style="left:calc(${(len(a.after.runway) / mx * 100).toFixed(1)}% - 1px)"></span><span class="sl" style="left:calc(${(a.search / mx * 100).toFixed(1)}% - 1px)"></span></span><span class="rv">${moStr(a.now.runway)} mo<small class="${d < 0 ? 'neg' : ''}" style="color:${d < 0 ? 'var(--bad)' : 'var(--good-ink)'}">${!isFinite(d) ? 'endless' : d >= 0 ? '+' + Math.floor(d) + ' spare' : Math.max(1, Math.round(-d)) + ' short'}</small></span></button>`;
    }).join('');
  }

  function renderStorm() {
    renderPicker(); renderCockpit(); renderStormChart(); renderDraw(); renderAssume(); renderExpo(); renderRadar();
  }

  // ----- fortress page -----
  function towersSvg(a) {
    const R = a.reserves, T = a.fortress.target;
    const small = ($('towers').clientWidth || 440) < 480, W = small ? 330 : 440, Hh = 300, top = 34, base = 270, tw = small ? 104 : 112, x1 = small ? 12 : 40, x2 = W - x1 - tw;
    const tot = Math.max(1, ST.liquid(R), ST.liquid(T));
    const seg = (res, x) => { let yy = base; return LAYS.map(l => { const v = layerSum(res, l.k), h = v / tot * (base - top); const o = { k: l.k, name: l.name, v, y: yy - h, h, x }; yy -= h; return o; }); };
    const A = seg(R, x1), B = seg(T, x2);
    let bands = '';
    LAYS.forEach((l, i) => { const p = A[i], q = B[i]; if (p.h + q.h < 0.5) return; bands += `<path d="M${x1 + tw},${p.y} C${(x1 + tw + x2) / 2},${p.y} ${(x1 + tw + x2) / 2},${q.y} ${x2},${q.y} L${x2},${q.y + q.h} C${(x1 + tw + x2) / 2},${q.y + q.h} ${(x1 + tw + x2) / 2},${p.y + p.h} ${x1 + tw},${p.y + p.h}Z" fill="${lc(l.k)}" fill-opacity=".16"/>`; });
    const rects = (S2, lab) => S2.map((s2, i) => s2.h < 0.5 ? '' : `<rect class="lay" x="${s2.x}" y="${s2.y.toFixed(1)}" width="${tw}" height="${Math.max(0, s2.h - 1.5).toFixed(1)}" rx="${i === 0 ? 0 : 3}" fill="${lc(s2.k)}" style="animation-delay:${(0.1 + i * 0.08).toFixed(2)}s"/>${s2.h > 22 ? `<text x="${s2.x + tw / 2}" y="${(s2.y + s2.h / 2 + 4).toFixed(1)}" text-anchor="middle" font-size="11.5" font-weight="650" fill="#fff">${escH(fmtC(s2.v, S.active))}</text>` : ''}`).join('');
    const topB = B.reduce((m2, s2) => s2.h > 0.5 ? Math.min(m2, s2.y) : m2, base);
    let merlons = ''; for (let i = 0; i < 5; i++) merlons += `<rect x="${x2 + i * (tw / 5) + 3}" y="${(topB - 9).toFixed(1)}" width="${tw / 5 - 6}" height="9" rx="1.5" fill="${lc('growth')}"/>`;
    return `<svg viewBox="0 0 ${W} ${Hh}" role="img" aria-label="Today’s mix and the fortress mix, layer by layer"><g class="tw">${bands}${rects(A)}${rects(B)}${topB < base ? merlons : ''}</g>
      <line x1="16" x2="${W - 16}" y1="${base + 1}" y2="${base + 1}" stroke="var(--line-2)"/>
      <text x="${x1 + tw / 2}" y="${base + 20}" text-anchor="middle" font-size="12.5" font-weight="650" fill="var(--ink-2)">Today</text>
      <text x="${x2 + tw / 2}" y="${base + 20}" text-anchor="middle" font-size="12.5" font-weight="650" fill="var(--ink)">Fortress</text>
      <text x="${W / 2}" y="16" text-anchor="middle" font-size="11" fill="var(--muted)">${escH(fmtC(ST.liquid(R), S.active))} you can reach</text></svg>`;
  }

  function moveNote(m, mk) {
    const from = ST.TIER[m.from], to = ST.TIER[m.to];
    if (from.layer === 'growth' && to.kind === 'cash') return 'Sell gradually, ideally after a good month. Tax on gains may apply; new monthly savings can do part of it.';
    if (m.from === 'stocks' || m.from === 'crypto') return 'Concentration is the risk a storm finds first.';
    if (m.to === 'mmf') return `Above the ${fmtC(mk.dgs, S.active)} guarantee at one bank. A second bank works too.`;
    if (m.to === 'instant') return mk.names.instant + ': same-day access, covered by ' + mk.dgsName + '.';
    if (m.to === 'bonds') return mk.names.bonds + ' for the third year of a long storm.';
    if (m.to === 'gold') return 'A little ballast: gold often rises when shares fall and prices jump.';
    if (m.to === 'equity') return mk.names.equity + ', bought monthly or in a few steps.';
    return '';
  }
  function renderFortress(skipInputs) {
    const a = sel(), fo = a.fortress, mk = a.market, p = prof(), code = S.active, R = a.reserves;
    const pm = protect(a), gm = a.moves.filter(m => m.kind === 'grow');
    $('fEyebrow').textContent = 'Fortress for: ' + a.storm.name + ' · ' + a.search + ' months';
    const nm = `${pm.length} move${pm.length === 1 ? '' : 's'}`, lowLoss = a.now.loss <= Math.max(50, 0.005 * a.now.start);
    $('fTitle').textContent = fo.short > 0.5 && !a.after.survives ? `${f(fo.short)} more cash makes you storm-proof.`
      : !pm.length ? 'Your fortress stands.'
        : !a.now.survives ? `${nm} and what you own carries you through the ${ST.low(a.storm.short)} storm.`
          : !lowLoss ? `${nm} and the ${ST.low(a.storm.short)} storm is paid in cash, nothing sold low.`
            : `You are storm-proof. ${nm} make${pm.length === 1 ? 's' : ''} it sturdier.`;
    $('fLead').innerHTML = rich(`Each layer holds the money a storm needs at that time: a month of bills in your *current account*, the first two years of the gap in *${mk.names.instant}* under the ${f(mk.dgs)} guarantee, anything above it in a *money-market fund*, a third year in *short government bonds*. Only what is left goes into *growth*, where a fall in prices can be waited out.`);
    const rw = x => moStr(x);
    $('fStats').innerHTML = `<div><span>Runway</span><b class="${a.after.runway > a.now.runway + 0.05 ? 'up' : ''}">${rw(a.now.runway)}${Math.min(a.after.runway, ST.CAP) > Math.min(a.now.runway, ST.CAP) + 0.05 && (pm.length || !a.now.survives) ? ' → ' + rw(a.after.runway) : ''}</b><small>months, storm ${a.search}</small></div>
      <div><span>Sold at a loss</span><b class="${a.after.loss < a.now.loss - 1 ? 'up' : a.now.loss > 1 ? 'down' : ''}">${escH(f(a.now.loss))}${a.after.loss < a.now.loss - 1 ? ' → ' + escH(f(a.after.loss)) : ''}</b><small>during the storm</small></div>
      <div><span>Cash for the storm</span><b>${escH(f(fo.cashTarget))}</b><small>you have ${escH(f(ST.cashOf(R)))}</small></div>`;
    $('towers').innerHTML = towersSvg(a);
    // moves
    const mvRow = (m, i, kind) => `<div class="mv ${kind}"><div class="path"><span><i style="--c:${tc(m.from)}"></i>${escH(ST.TIER[m.from].name)}</span><span class="ar">→</span><span><i style="--c:${tc(m.to)}"></i>${escH(ST.TIER[m.to].name)}</span><span class="amt">${escH(f(m.amount))}</span></div><button class="btn sm" type="button" data-mv="${kind}:${i}">Apply</button><small>${escH(moveNote(m, mk))}</small></div>`;
    const onlyCash = ST.liquid(R) - ST.cashOf(R) < 1 && !p.reserves;
    $('mvLead').textContent = pm.length ? 'Protective moves first, biggest effect at the top. Each one updates your numbers; undo is one tap away.' : gm.length ? 'Nothing to protect: your storm money is in place.' : 'Nothing to move for this storm.';
    $('moves').innerHTML = (pm.length ? `<div class="mvhead"><h3>Protect</h3><button class="btn sm go" type="button" data-act="fortress">Apply all ${pm.length}</button></div><div class="moves">${pm.map((m, i) => mvRow(m, i, 'protect')).join('')}</div>` : '') +
      (fo.short > 0.5 ? `<p class="note warn" style="margin-top:12px">Even with everything in cash you are ${escH(f(fo.short))} short of this storm. At ${escH(f(p.monthlySaving || 0))} a month that takes ${p.monthlySaving > 0 ? Math.ceil(fo.short / p.monthlySaving) + ' months' : 'a monthly saving'}; until then, the Basic and Good levels come first.</p>` : '') +
      (gm.length ? `<div class="mvhead"><h3>Optional: put surplus cash to work</h3></div><div class="moves">${gm.map((m, i) => mvRow(m, i, 'grow')).join('')}</div>` : '') +
      (onlyCash ? `<p class="note" style="margin-top:12px">Only your cash is counted so far. Add your funds, shares, gold or pension under What you own to test them too.</p>` : '') +
      (!pm.length && !gm.length && fo.short <= 0.5 ? `<div class="losscard ok"><b>Every layer is where it should be for this storm.</b> Test a longer one above, or top up as prices rise.</div>` : '');
    $('moves')._mv = { protect: pm, grow: gm };
    // rail
    const real = mk.realCash;
    $('railEyebrow').textContent = flagE(code) + ' ' + C[code].name;
    $('rail').innerHTML = `<div><span>Deposit guarantee</span><b>${escH(fmtC(mk.dgs, code))} per person per bank</b><small class="muted">${escH(mk.dgsName)}</small></div>
      <div><span>What cash earns</span><div class="yield"><b>${mk.yieldInstant.toFixed(1)} %</b><span class="muted">instant access · ${mk.yieldMmf.toFixed(1)} % money-market</span></div><small class="muted">${escH(mk.cbName)} ${mk.cb.toFixed(2)} % (${escH(mk.cbDate)}). Typical best rates; big banks often pay less.</small></div>
      <div><span>After inflation</span><div class="yield"><b class="${real < 0 ? 'neg' : 'pos'}">${real >= 0 ? '+' : '−'}${Math.abs(real).toFixed(1)} %</b><span class="muted">a year, with prices up ${mk.inflation.toFixed(1)} %</span></div><small class="muted">Inflation ${escH(mk.inflM)}. ${real < 0 ? 'Storm cash loses a little buying power each year: the price of the insurance. Keep the storm amount, not more.' : 'Cash keeps its value here for now.'}</small></div>
      <div><span>The layers here</span><ul class="prod">${LAYS.map(l => `<li><i style="--c:${lc(l.k)}"></i><span><b>${l.name}</b> · ${escH(ST.TIERS.filter(t => t.layer === l.k).map(t => mk.names[t.k]).join(', '))}</span></li>`).join('')}</ul></div>
      <div><span>Pension savings</span><small>${escH(mk.locked.text)}</small></div>
      ${mk.tips && mk.tips.length ? `<div><span>Good to know</span><ul class="tips">${mk.tips.map(t => `<li>${escH(t)}</li>`).join('')}</ul></div>` : ''}`;
    if (!skipInputs) renderLayers(a); else updateLayerTotals(a);
  }
  function renderLayers(a) {
    const mk = a.market, R = a.reserves, code = S.active;
    $('layers').innerHTML = ST.LAYERS.map(l => {
      const tiers = ST.TIERS.filter(t => t.layer === l.k);
      return `<div class="layer" style="--c:${lc(l.k)}"><header><i></i><span><b>${l.name}</b><small>${escH(l.role)} · ${escH(l.when)}</small></span><span class="tot" id="lt-${l.k}"></span></header>
        <div class="tiers">${tiers.map(t => `<div class="field"><label for="rv-${t.k}">${escH(t.name)}<span>${t.days == null ? 'by law' : t.days === 0 ? 'same day' : t.days + ' day' + (t.days > 1 ? 's' : '')}</span></label><div class="inp"><input id="rv-${t.k}" data-rv="${t.k}" type="number" inputmode="decimal" min="0" step="500" value="${Math.round(R[t.k]) || ''}" placeholder="0"><span class="unit">${escH(C[code].cur)}</span></div><span class="hint">${escH(mk.names[t.k])}</span></div>`).join('')}</div></div>`;
    }).join('');
    updateLayerTotals(a);
  }
  function updateLayerTotals(a) {
    const R = a.reserves, T = a.fortress.target;
    ST.LAYERS.forEach(l => {
      const e = $('lt-' + l.k); if (!e) return;
      const now = layerSum(R, l.k), tg = layerSum(T, l.k), d = tg - now;
      e.innerHTML = `${escH(f(now))}${l.k !== 'locked' && Math.abs(d) > Math.max(50, 0.005 * a.fortress.W) ? `<small> · fortress <span class="${d > 0 ? 'up' : 'down'}">${escH(f(tg))}</span></small>` : ''}`;
    });
  }

  // ---------- goals with dates ----------
  const slot = k => '[data-ex="' + k + '"]';
  /* S.goals and S.cashflow start as invented examples that are only shown. The first edit keeps them, marked `ex`, until the
     person says they are theirs or empties them. */
  const pageCur = x => x && typeof x === 'object' && D.FX[x.cur] > 0 ? x.cur : null;
  const conv2 = (x, from, to) => x / D.FX[from] * D.FX[to];
  function exNote(k, stored, has) {
    const n = document.querySelector(slot(k)); n.hidden = !(stored == null || (stored.ex && has)); if (n.hidden) return;
    n.innerHTML = (stored == null ? '<b>Invented example.</b> Change anything to start from it, or start with your own.' : '<b>Part of this is still the invented example.</b> Go through every line.') + '<div class="btnrow" style="margin-top:8px">' +
      (stored == null ? '' : '<button type="button" class="btn sm" data-exok="' + k + '">All of it is mine now</button>') + '<button type="button" class="btn sm" data-exnew="' + k + '">Start empty</button></div>';
  }
  function curNote(k, stored) {
    const n = document.querySelector('[data-curnote="' + k + '"]'), have = pageCur(stored), want = C[S.active].cur; n.hidden = !have || have === want; if (n.hidden) return;
    n.innerHTML = 'These amounts are in ' + have + '. Your Score page is on ' + esc(C[S.active].name) + ' (' + want + ').<div class="btnrow" style="margin-top:8px"><button type="button" class="btn sm" data-curconv="' + k + '">Convert to ' + want + ' at the rate of ' + dateOf('fx') + '</button></div>';
  }
  const glView = () => { const g = S.goals == null ? PL.exampleGoals() : PL.cleanGoals(S.goals); if (!(D.FX[g.cur] > 0)) g.cur = C[S.active].cur; return g; };
  const glOwn = () => { S.goals = glView(); return S.goals; };
  /** what the rest of the app says about the same money, in the currency of the goals */
  function glCtx(g) {
    const p = prof(), r = res(), st = N.strategy(r, p), from = C[S.active].cur, to = x => conv2(x, from, g.cur), here = new Set(Object.values(g.items).map(x => x.src).filter(Boolean)), rest = (p.goals || []).filter(x => x && !here.has(x.id));
    return { st, r, rest, capacity: p.monthlySaving > 0 ? to(p.monthlySaving) : null, fund: to(st.split.net), debt: to(st.split.debt), cash: to(Math.max(0, p.savings || 0)), wealth: to(ST.liquid(ST.reservesOf(p))),
      others: { n: rest.length, monthly: to(st.plans.filter(x => rest.some(y => y.id === x.id)).reduce((a, x) => a + x.alloc, 0)), saved: to(rest.reduce((a, x) => a + Math.max(0, Number(x.saved) || 0), 0)) } };
  }
  let glKey = '';
  function glBuild(g) {
    const key = g.cur + '|' + Object.keys(g.items).join(','), box = $('glList'); if (key === glKey && box.contains(document.activeElement)) return; glKey = key;
    const fld = (id, k, lab, attrs, cls) => '<div class="field' + (cls || '') + '"><label for="' + k + '-' + id + '">' + lab + '</label><input id="' + k + '-' + id + '" data-gl="' + id + '" data-k="' + k + '" ' + attrs + '></div>', money = 'type="number" inputmode="decimal" min="0" step="10"';
    box.innerHTML = Object.keys(g.items).map(k => { const id = escH(k); return '<div class="goal"><div class="gf gf5">' + fld(id, 'name', 'Goal', 'type="text" maxlength="60" placeholder="What for?"', ' gname') + fld(id, 'amount', 'Costs (' + g.cur + ')', money) + fld(id, 'date', 'By', 'type="date"') + fld(id, 'saved', 'Put aside already', money) + fld(id, 'monthly', 'You pay a month', money) +
      '<button class="rm" type="button" data-gldel="' + id + '" title="Remove this goal">×</button></div><div class="gplan" id="glp-' + id + '"></div></div>'; }).join('') || '<p class="ink2">No goals yet. Add the first one.</p>';
    box.querySelectorAll('[data-gl]').forEach(i => { const v = g.items[i.dataset.gl][i.dataset.k]; i.value = v == null ? '' : v; });
    box.querySelectorAll('[data-gldel]').forEach(b => b.setAttribute('aria-label', 'Remove ' + (g.items[b.dataset.gldel].name || 'this goal')));
  }
  function renderGoals() { const g = glView(); glBuild(g); glOut(g); }
  function glOut(g) {
    const x = glCtx(g), L = PL.ladder(g, x), f0 = v => slF(v, g.cur), up = v => slF(Math.ceil(v - 1e-6), g.cur), M = L.month, V = L.saved, who = q => esc(q.name || 'A goal without a name');
    exNote('goals', S.goals, L.goals.length > 0); curNote('goals', S.goals);
    document.querySelectorAll('[data-glcur]').forEach(e => { e.textContent = g.cur; });
    /* each goal */
    L.goals.forEach(q => {
      const b = $('glp-' + q.id); if (!b) return; const need = q.need == null ? 0 : Math.ceil(q.need - 1e-6), pay = q.monthly || 0;
      b.innerHTML = { done: '<span class="gst done">Paid for</span>Nothing more to put aside.' + (pay ? ' The ' + f0(pay) + ' a month is free for something else.' : ''),
        ok: '<span class="gst ok">On track</span>Needs <b>' + f0(need) + ' a month</b> for ' + nMonths(q.payments) + ', and you pay ' + f0(pay) + '.' + (q.lands && q.lands < q.date ? ' Ready around ' + slDay(q.lands) + '.' : ''),
        short: '<span class="gst short">Short</span>Needs <b>' + f0(need) + ' a month</b> for ' + nMonths(q.payments || 0) + '; you pay ' + f0(pay) + ', which is ' + f0(need - pay) + ' too little. On the date ' + f0(q.missing) + ' would be missing' + (q.lands ? '; at this pace it is ready around ' + slDay(q.lands) : '') + '.',
        past: '<span class="gst short">Date passed</span><b>' + f0(q.rest || 0) + '</b> is still missing. Pick a new date.', nodate: '<span class="gst short">No date</span>Pick a date to see what it needs a month.' + (q.lands ? ' At this pace it is ready around ' + slDay(q.lands) + '.' : ''), blank: 'Enter what it costs and by when.' }[q.status] +
        (q.status === 'ok' && M.unreached.includes(q) ? '<div class="pl-warn">Only if the money is there: ' + (q.covered > 0.5 ? 'just ' + f0(q.covered) : 'nothing') + ' is left for it once your safety net and the earlier goals are paid.</div>' : '');
    });
    /* does it fit */
    const say = (k, h, t) => '<p class="pl-say ' + k + '"><b>' + h + '</b> ' + t + '</p>', out = [];
    if (M.state === 'over') out.push(say('short', f0(M.over) + ' a month is promised twice.', 'You promised ' + f0(M.total) + ' a month, but you save ' + f0(M.capacity) + '.' + (M.unreached.length ? ' The money runs out before ' + M.unreached.map(q => '<b>' + who(q) + '</b> (' + f0(q.covered) + ' of ' + f0(q.monthly) + ')').join(', ') + '.' : '') + ' Pay less into something, move a date, or save more.'));
    else if (M.state === 'unknown') out.push(M.total > 0.5 ? say('short', 'Nothing covers these ' + f0(M.total) + ' a month yet.', 'What you save a month is blank or 0 on the <a href="#score" data-go="score">Score page</a>.') : say('blank', 'Nothing to check yet.', 'What you save a month is blank or 0 on the <a href="#score" data-go="score">Score page</a>.'));
    else out.push(say('ok', 'The monthly payments fit.', f0(M.total) + ' of the ' + f0(M.capacity) + ' you save a month is promised, ' + f0(-M.over) + ' is free.'));
    if (M.capacity != null && M.needAll > M.capacity + 0.5 && L.goals.some(q => q.status === 'short' || M.unreached.includes(q))) out.push(say('blank', 'To hit every date', 'you would need ' + up(M.needAll) + ' a month, ' + up(M.needAll - M.capacity) + ' more than you save.'));
    if (V.state === 'over') out.push(say('short', f0(V.total - V.wealth) + ' put aside is counted twice.', 'Your goals hold ' + f0(V.total) + ' already, but everything you own on the Score and Fortress pages comes to ' + f0(V.wealth) + '.'));
    else if (V.state === 'assets') out.push(say('short', 'Your goals hold more than your savings.', f0(V.total) + ' is put aside for goals, your savings are ' + f0(V.cash) + '. The other ' + f0(V.over) + ' would have to come from funds or shares, or it is counted twice.'));
    if (V.total > 0.5 && V.state !== 'unknown') {
      const p = prof(), free = conv2(V.free, g.cur, C[S.active].cur), a = x.r, b = N.compute(S.active, Object.assign({}, p, { savings: free }), S.asm);
      out.push(say(V.state === 'shared' ? 'blank' : 'short', 'Your safety net counts this money too.', 'The Score looks at all ' + f0(V.cash) + ' of your savings. Without the ' + f0(Math.min(V.total, V.cash)) + ' that belongs to goals, ' + f0(V.free) + ' is left for a job loss: ' + (b.scoreInt === a.scoreInt ? 'your score stays ' + a.scoreInt + '.' : 'a score of ' + b.scoreInt + ' (' + esc(b.band.name) + ') instead of ' + a.scoreInt + ' (' + esc(a.band.name) + ').') + ' If you keep the goal money apart from these savings, ignore this.'));
    }
    $('glVerdict').innerHTML = out.join('');
    if (document.activeElement !== $('glFund')) $('glFund').value = g.fund == null ? '' : g.fund;
    $('glFund').placeholder = String(Math.round(x.fund)); $('glFundH').textContent = L.fundTyped ? 'As you typed it. Empty the field to follow the Strategy card on the Score page (' + f0(x.fund) + ').' : 'From the Strategy card on the Score page: ' + f0(x.fund) + ' of what you save. Type your own amount to change it here only.';
    $('glTable').innerHTML = '<table class="sl-t"><thead><tr><th>Promised a month</th><th>Pays</th><th>Needs</th></tr></thead><tbody>' + [['Safety net', L.fund, L.fund]].concat(L.debt > 0.5 ? [['Paying off debt, from the Strategy card', L.debt, L.debt]] : [], L.others.n ? [[L.others.n + (L.others.n === 1 ? ' goal' : ' goals') + ' in the Strategy card on the Score page', L.others.monthly, L.others.monthly]] : [], L.goals.map(q => [who(q) + (q.date ? '<small>' + slDay(q.date) + '</small>' : ''), q.status === 'done' ? 0 : q.monthly || 0, q.status === 'done' ? 0 : q.need]))
      .map(z => '<tr><th scope="row">' + z[0] + '</th><td>' + f0(z[1]) + '</td><td>' + (z[2] == null ? slV(null) : up(z[2])) + '</td></tr>').join('') + '<tr class="sum"><th scope="row">Together</th><td>' + f0(M.total) + '</td><td>' + up(M.needAll) + '</td></tr><tr><th scope="row">You save a month</th><td>' + (M.capacity == null ? slV(null) : f0(M.capacity)) + '</td><td></td></tr>' + (M.over == null ? '' : '<tr class="sum"><th scope="row">' + (M.over > 0.5 ? 'Promised twice' : 'Free') + '</th><td>' + f0(Math.abs(M.over)) + '</td><td></td></tr>') + '</tbody></table>';
    const cp = $('glCopy'); cp.hidden = !x.rest.length; cp.textContent = 'Copy ' + (x.rest.length === 1 ? 'the goal' : x.rest.length + ' goals') + ' from the Strategy card';
  }
  const newId = () => 'g' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  (function () {
    const root = $('p-goals');
    root.addEventListener('input', e => {
      const x = e.target, d = x.dataset;
      if (d.gl) { const g = glOwn(), it = g.items[d.gl]; if (!it) return; it[d.k] = d.k === 'name' ? x.value : d.k === 'date' ? (PL.day(x.value) ? x.value : '') : typed(x); save(); glOut(g); }
      else if (x.id === 'glFund') { const g = glOwn(); g.fund = typed(x); save(); glOut(g); }
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.id === 'glAdd') {
        const g = S.goals == null ? (S.goals = { cur: C[S.active].cur, fund: null, items: {} }) : glOwn(), id = newId(); // from the example, one's own list starts clean
        g.items[id] = { name: '', amount: null, date: '', saved: null, monthly: null }; save(); glKey = ''; renderGoals(); const i = $('name-' + id); if (i) i.focus();
      } else if (b.dataset.gldel) {
        const before = S.goals == null ? null : JSON.parse(JSON.stringify(S.goals)), g = glOwn(), n = g.items[b.dataset.gldel].name; delete g.items[b.dataset.gldel]; save(); glKey = ''; renderGoals(); $('glAdd').focus({ preventScroll: true });
        toast((n || 'Goal') + ' removed.', () => { if (before == null) delete S.goals; else S.goals = before; save(); glKey = ''; renderGoals(); });
      } else if (b.id === 'glCopy') {
        const g = S.goals == null ? (S.goals = { cur: C[S.active].cur, fund: null, items: {} }) : glOwn(), x = glCtx(g), from = C[S.active].cur, r0 = v => Math.round(conv2(Math.max(0, Number(v) || 0), from, g.cur));
        x.rest.forEach(o => { const dt = PL.day(o.date), pl = x.st.plans.find(z => z.id === o.id); g.items[newId()] = { name: o.name || '', amount: r0(o.amount), saved: r0(o.saved), monthly: pl ? r0(pl.alloc) : null, date: dt ? dt[0] + '-' + String(dt[1]).padStart(2, '0') + '-' + String(dt[2]).padStart(2, '0') : '', src: o.id }; });
        save(); glKey = ''; renderGoals(); toast('Copied. The goals in the Strategy card stay, and are not counted twice here.');
      }
    });
  })();

  // ---------- timing inside a month ----------
  let cfDays = 0, cfKey = '';
  const cfView = () => { const f1 = S.cashflow == null ? PL.exampleFlow() : PL.cleanFlow(S.cashflow); if (!(D.FX[f1.cur] > 0)) f1.cur = C[S.active].cur; return f1; };
  const cfOwn = () => { S.cashflow = cfView(); return S.cashflow; };
  function cfBuild(f1) {
    const page = $('p-cashflow'), busy = page.contains(document.activeElement) && document.activeElement.tagName === 'INPUT', key = f1.cur + '|' + Object.keys(f1.bills).join(','); if (key === cfKey && busy) return; cfKey = key;
    page.querySelectorAll('[data-cf]').forEach(i => { const v = f1[i.dataset.cf]; i.value = v == null ? '' : v; flagInput(i, true); });
    page.querySelectorAll('[data-cfcur]').forEach(e => { e.textContent = f1.cur; });
    $('cfBills').innerHTML = Object.keys(f1.bills).map(k => { const id = escH(k); return '<div class="cf-line"><div class="field cf-name"><label for="cfn-' + id + '">Bill</label><div class="inp"><input class="nounit" id="cfn-' + id + '" data-cfb="' + id + '" data-k="name" type="text" maxlength="60" placeholder="What for?"></div></div><div class="field"><label for="cfd-' + id + '">Day</label><div class="inp"><input class="nounit" id="cfd-' + id + '" data-cfb="' + id + '" data-k="day" type="number" inputmode="numeric" min="1" max="31" step="1"></div></div><div class="field"><label for="cfa-' + id + '">Amount</label><div class="inp"><input id="cfa-' + id + '" data-cfb="' + id + '" data-k="amount" type="number" inputmode="decimal" min="0" step="5"><span class="unit" data-cfcur>' + f1.cur + '</span></div></div><button class="rm" type="button" data-cfdel="' + id + '" title="Remove this bill">×</button></div>'; }).join('') || '<p class="ink2">No bills yet.</p>';
    $('cfBills').querySelectorAll('[data-cfb]').forEach(i => { const v = f1.bills[i.dataset.cfb][i.dataset.k]; i.value = v == null ? '' : v; });
    $('cfBills').querySelectorAll('[data-cfdel]').forEach(b => b.setAttribute('aria-label', 'Remove ' + (f1.bills[b.dataset.cfdel].name || 'this bill')));
  }
  function renderCashflow() { const f1 = cfView(); cfBuild(f1); cfOut(f1); }
  const dayWord = r => r[0] === r[1] ? 'day ' + r[0] : 'days ' + r[0] + ' to ' + r[1];
  /** the days below zero as spans: [[15, 27]] */
  const spans = list => list.reduce((a, x) => { const l = a[a.length - 1]; if (l && l[1] === x.day - 1) l[1] = x.day; else a.push([x.day, x.day]); return a; }, []);
  function cfOut(f1) {
    const t = new Date(), thisMonth = new Date(t.getFullYear(), t.getMonth() + 1, 0).getDate(); if (!cfDays) cfDays = thisMonth;
    const m = PL.month(f1, cfDays), f0 = v => slF(v, f1.cur);
    exNote('cashflow', S.cashflow, true); curNote('cashflow', S.cashflow);
    document.querySelectorAll('[data-cflen]').forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.cflen) === cfDays)));
    $('cfSub').textContent = 'A month of ' + cfDays + ' days' + (cfDays === thisMonth ? ', like this one' : '') + '. Rent and bills go out before the salary of the same day.' + (m.moved.length ? ' Moved to day ' + cfDays + ': ' + m.moved.map(e => e.name + ' (day ' + e.asked + ')').join(', ') + '.' : '');
    $('cfSkip').textContent = m.skipped.length ? 'Not counted: ' + m.skipped.map(s => s.name + ' (' + s.why + ')').join(', ') + '.' : '';
    const has = m.start != null, say = (k, h, x) => '<p class="pl-say ' + k + '"><b>' + h + '</b> ' + x + '</p>', out = [];
    $('cfChart').hidden = !has; document.querySelector('.cf-days').hidden = !has || !m.events.length;
    if (!has) { $('cfVerdict').innerHTML = say('blank', 'No starting balance.', 'Enter what is in the account at the start of day 1.'); $('cfChart').textContent = ''; $('cfDays').textContent = ''; $('cfLens').innerHTML = '<p class="ink2">Needs a starting balance.</p>'; return; }
    const low = m.lowest, neg = m.negative, sp = spans(neg), when = low.before ? 'before the first payment' : 'on day ' + low.day, only = neg.length > 0 && neg.every(x => x.back);
    if (neg.length) out.push(say('short', 'The account goes below zero on ' + sp.map(dayWord).join(' and ') + '.', only ? 'It lasts only until the salary of the same day arrives. If your bank books the salary first, it does not happen.' : 'The lowest point is ' + f0(low.v) + ' ' + when + '. To stay above zero, start the month with ' + slF(Math.ceil(-low.v - 1e-6), f1.cur) + ' more, or move a payment to after the salary.'));
    else out.push(say('ok', 'The account stays above zero.', 'The lowest point is ' + f0(low.v) + ' ' + when + '.' + (m.events.length ? '' : ' No salary, rent or bill is entered yet.')));
    if (m.change < -0.5) out.push(say('short', 'Each month ends ' + f0(-m.change) + ' lower than it began.', 'The next one starts lower, so better timing alone does not solve it.'));
    const tile = (k, v, s, bad) => '<div class="tile' + (bad ? ' alert' : '') + '"><div class="k">' + k + '</div><div class="v">' + v + '</div><div class="s">' + s + '</div></div>';
    $('cfVerdict').innerHTML = out.join('') + '<div class="tiles cf-tiles">' + tile('Lowest balance', f0(low.v), when, low.v < -0.005) + tile('Days below zero', String(neg.length), neg.length ? sp.map(dayWord).join(', ') : 'none', neg.length > 0) + tile('End of the month', f0(m.end), (m.change >= 0 ? '+' : '−') + f0(Math.abs(m.change)) + ' over the month', m.end < -0.005) + tile('Needed on day 1', slF(Math.ceil(Math.max(0, m.need) - 1e-6), f1.cur), 'so that it never falls below zero') + '</div>';
    cfDraw(m, f1.cur);
    const names = l => l.map(e => esc(e.name) + (e.asked > m.days ? ' (day ' + e.asked + ')' : '')).join(', ');
    $('cfDays').innerHTML = '<table class="sl-t"><thead><tr><th>Day</th><th>Out</th><th>In</th><th>Lowest</th><th>End of day</th></tr></thead><tbody>' + m.rows.filter(r => r.events.length).map(r => { const o = r.events.filter(e => e.amount < 0).reduce((a, e) => a - e.amount, 0), i = r.events.filter(e => e.amount > 0).reduce((a, e) => a + e.amount, 0); return '<tr' + (r.low < -0.005 ? ' class="on"' : '') + '><th scope="row">' + r.day + '<small>' + names(r.events) + '</small></th><td>' + (o ? '−' + f0(o) : '') + '</td><td>' + (i ? '+' + f0(i) : '') + '</td><td>' + f0(r.low) + '</td><td>' + f0(r.close) + '</td></tr>'; }).join('') + '</tbody></table>';
    $('cfLens').innerHTML = '<table class="sl-t"><thead><tr><th>Days</th><th>Lowest</th><th>On day</th><th>Below zero</th><th>End</th></tr></thead><tbody>' + PL.lengths(f1).map(x => '<tr' + (x.days === cfDays ? ' class="on"' : '') + '><th scope="row">' + x.days + (x.days === 28 ? '<small>February</small>' : x.days === 29 ? '<small>February, leap year</small>' : '') + '</th><td>' + f0(x.lowest.v) + '</td><td>' + (x.lowest.before ? 'start' : x.lowest.day) + '</td><td>' + (x.negative.length ? x.negative.length + (x.negative.length === 1 ? ' day' : ' days') : 'never') + '</td><td>' + f0(x.end) + '</td></tr>').join('') + '</tbody></table>';
  }
  /** the balance as steps: one line, in the warning colour where it is below zero, with the lowest point named */
  function cfDraw(m, cur) {
    const box = $('cfChart'), f0 = v => slF(v, cur); box.textContent = '';
    const W = Math.max(300, box.clientWidth || 720), H = W < 520 ? 230 : 270, n = m.days, vals = m.rows.reduce((a, r) => a.concat(r.low, r.close), [0, m.start]);
    let lo = Math.min(...vals), hi = Math.max(...vals); if (hi - lo < 1) hi = lo + 1; const st = niceStep(hi - lo, 4); lo = Math.floor(lo / st) * st; hi = Math.ceil((hi + (hi - lo) * 0.04) / st) * st;
    let wide = 0; for (let v = lo; v <= hi + 1e-6; v += st) wide = Math.max(wide, f0(v).length);
    const g = { l: Math.round(wide * 6.4 + 14), r: 14, t: 16, b: 32 }, pw = W - g.l - g.r, ph = H - g.t - g.b, x = d => g.l + (d - 0.5) / n * pw, y = v => g.t + (hi - v) / (hi - lo) * ph;
    const svg = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, role: 'img', 'aria-label': 'Balance of the account through the month. Lowest: ' + f0(m.lowest.v) + (m.lowest.before ? ' at the start' : ' on day ' + m.lowest.day) + '.' });
    for (let v = lo; v <= hi + 1e-6; v += st) { const z = Math.abs(v) < 1e-6; svg.appendChild(sv('line', { x1: g.l, x2: W - g.r, y1: y(v), y2: y(v), stroke: z ? 'var(--ink-2)' : 'var(--line)', 'stroke-width': 1 })); const t = sv('text', { x: g.l - 8, y: y(v) + 4, 'text-anchor': 'end' }); t.textContent = f0(z ? 0 : v); svg.appendChild(t); }
    [1, 5, 10, 15, 20, 25, n].forEach(d => { const t = sv('text', { x: x(d), y: H - g.b + 17, 'text-anchor': 'middle' }); t.textContent = d; svg.appendChild(t); });
    const xl = sv('text', { x: W - g.r, y: H - 1, 'text-anchor': 'end' }); xl.textContent = 'day of the month'; svg.appendChild(xl);
    let p = 'M' + g.l + ',' + y(m.start).toFixed(1); m.rows.forEach(r => { [r.open, r.low, r.close].forEach(v => { p += 'L' + x(r.day).toFixed(1) + ',' + y(v).toFixed(1); }); }); p += 'L' + (W - g.r) + ',' + y(m.end).toFixed(1);
    const defs = sv('defs', {}), clip = (id, y0, h) => { const c = sv('clipPath', { id }); c.appendChild(sv('rect', { x: 0, y: y0, width: W, height: Math.max(0, h) })); defs.appendChild(c); };
    clip('cfUp', 0, y(0) + 0.5); clip('cfLow', y(0) + 0.5, H); svg.appendChild(defs);
    svg.appendChild(sv('path', { d: p + 'V' + y(0) + 'H' + g.l + 'Z', fill: 'var(--crit)', 'fill-opacity': 0.14, 'clip-path': 'url(#cfLow)' }));
    [['cfUp', 'var(--s-a)'], ['cfLow', 'var(--crit)']].forEach(c => svg.appendChild(sv('path', { d: p, fill: 'none', stroke: c[1], 'stroke-width': 2, 'stroke-linejoin': 'round', 'clip-path': 'url(#' + c[0] + ')' })));
    const lx = m.lowest.before ? g.l : x(m.lowest.day), ly = y(m.lowest.v), end = lx > g.l + pw * 0.55; svg.appendChild(sv('circle', { cx: lx, cy: ly, r: 5, fill: m.lowest.v < -0.005 ? 'var(--crit)' : 'var(--s-a)', stroke: 'var(--surface)', 'stroke-width': 2 }));
    const lt = sv('text', { x: lx + (end ? -10 : 10), y: ly > H - g.b - 14 ? ly - 9 : ly + 16, 'text-anchor': end ? 'end' : 'start', style: 'fill:var(--ink);font-weight:650;font-size:12px' }); lt.textContent = 'Lowest ' + f0(m.lowest.v); svg.appendChild(lt);
    const cross = sv('line', { x1: 0, x2: 0, y1: g.t, y2: H - g.b, stroke: 'var(--ink-2)', 'stroke-width': 1, visibility: 'hidden' }); svg.appendChild(cross);
    const hit = sv('rect', { x: g.l, y: g.t, width: pw, height: ph, fill: 'transparent', tabindex: '0', 'aria-label': 'Chart area. Use the arrow keys to move through the days.' }); svg.appendChild(hit); box.appendChild(svg);
    const tip = el('div', { class: 'tip', hidden: '', role: 'status' }); box.appendChild(tip);
    const show = d => {
      d = Math.max(1, Math.min(n, d)); hit._d = d; const r = m.rows[d - 1], line = (l, v) => tip.appendChild(el('div', { class: 'r cf-r' }, [el('span', { text: l }), el('b', { text: v })]));
      cross.setAttribute('x1', x(d)); cross.setAttribute('x2', x(d)); cross.setAttribute('visibility', 'visible'); tip.textContent = ''; tip.appendChild(el('div', { class: 'h', text: 'Day ' + d }));
      r.events.forEach(e => line(e.name, (e.amount < 0 ? '−' : '+') + f0(Math.abs(e.amount)))); if (r.low !== r.close) line('Lowest', f0(r.low)); line('End of day', f0(r.close)); tip.hidden = false;
      const bw = box.clientWidth, k = bw / W, px = x(d) * k, tw = tip.offsetWidth; tip.style.left = Math.max(0, Math.min(bw - tw, px + 12 > bw - tw ? px - tw - 12 : px + 12)) + 'px'; tip.style.top = g.t * k + 'px';
    };
    const hide = () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); }, at = ev => { const b = svg.getBoundingClientRect(); show(Math.round(((ev.clientX - b.left) / b.width * W - g.l) / pw * n + 0.5)); };
    hit.addEventListener('pointermove', at); hit.addEventListener('pointerdown', at); hit.addEventListener('pointerleave', hide); hit.addEventListener('focus', () => show(hit._d || m.lowest.day)); hit.addEventListener('blur', hide);
    hit.addEventListener('keydown', ev => { if (ev.key === 'ArrowRight' || ev.key === 'ArrowLeft') { ev.preventDefault(); show((hit._d || 1) + (ev.key === 'ArrowRight' ? 1 : -1)); } });
  }
  (function () {
    const root = $('p-cashflow');
    const dayOk = x => { const v = x.value === '' ? null : Number(x.value), ok = v == null || (Number.isInteger(v) && v >= 1 && v <= 31); flagInput(x, ok && !(x.validity && x.validity.badInput)); return ok ? v : null; };
    root.addEventListener('input', e => {
      const x = e.target, d = x.dataset, own = d.cf || d.cfb ? cfOwn() : null; if (!own) return;
      if (d.cf === 'start') { const v = x.value === '' ? null : Number(x.value); own.start = v != null && isFinite(v) ? v : null; flagInput(x, !(x.validity && x.validity.badInput)); }
      else if (d.cf) own[d.cf] = /Day$/.test(d.cf) ? dayOk(x) : typed(x);
      else if (own.bills[d.cfb]) own.bills[d.cfb][d.k] = d.k === 'name' ? x.value : d.k === 'day' ? dayOk(x) : typed(x);
      save(); cfOut(own);
    });
    root.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cflen) { cfDays = Number(b.dataset.cflen); cfOut(cfView()); }
      else if (b.id === 'cfAdd') { const own = cfOwn(), id = newId(); own.bills[id] = { name: '', day: null, amount: null }; save(); cfKey = ''; renderCashflow(); const i = $('cfn-' + id); if (i) i.focus(); }
      else if (b.dataset.cfdel) {
        const before = S.cashflow == null ? null : JSON.parse(JSON.stringify(S.cashflow)), own = cfOwn(), nm = own.bills[b.dataset.cfdel].name; delete own.bills[b.dataset.cfdel]; save(); cfKey = ''; renderCashflow(); $('cfAdd').focus({ preventScroll: true });
        toast((nm || 'Bill') + ' removed.', () => { if (before == null) delete S.cashflow; else S.cashflow = before; save(); cfKey = ''; renderCashflow(); });
      }
    });
    /* the example notes and the currency notes of both pages */
    $('p-plan').addEventListener('click', e => {
      const b = e.target.closest('[data-exok],[data-exnew],[data-curconv]'); if (!b) return; const k = b.dataset.exok || b.dataset.exnew || b.dataset.curconv, draw = () => { glKey = cfKey = ''; if (k === 'goals') renderGoals(); else renderCashflow(); };
      const before = S[k] == null ? null : JSON.parse(JSON.stringify(S[k])), undo = () => { if (before == null) delete S[k]; else S[k] = before; save(); draw(); }, own = k === 'goals' ? glOwn() : cfOwn();
      if (b.dataset.exok) { delete own.ex; toast('Marked as yours.', undo); }
      else if (b.dataset.exnew) { S[k] = k === 'goals' ? { cur: C[S.active].cur, fund: null, items: {} } : { cur: C[S.active].cur, start: null, salaryDay: null, salary: null, rentDay: null, rent: null, bills: {} }; toast('Emptied.', undo); }
      else {
        const to = C[S.active].cur, from = own.cur, cv = (o, ks) => ks.forEach(q => { if (o[q] != null) o[q] = Math.round(conv2(o[q], from, to)); });
        if (k === 'goals') { cv(own, ['fund']); Object.values(own.items).forEach(i => cv(i, ['amount', 'saved', 'monthly'])); } else { cv(own, ['start', 'salary', 'rent']); Object.values(own.bills).forEach(i => cv(i, ['amount'])); }
        own.cur = to; toast('Converted from ' + from + ' to ' + to + '.', undo);
      }
      save(); draw();
    });
  })();

  // ---------- navigation ----------
  const TABS = ['score', 'storm', 'fortress', 'plan', 'world', 'guide'];
  const SUBS = { plan: ['goals', 'cashflow'], world: ['compare', 'move', 'sprints', 'salaries'], guide: ['rules', 'method'] };
  const SUBOF = { goals: 'plan', cashflow: 'plan', compare: 'world', move: 'world', sprints: 'world', salaries: 'world', rules: 'guide', method: 'guide' };
  function paintNav() {
    document.querySelectorAll('[role="tab"]').forEach(b => b.setAttribute('aria-selected', String(b.dataset.tab === S.tab)));
    TABS.forEach(t => { $('p-' + t).hidden = t !== S.tab; });
    Object.keys(SUBS).forEach(t => {
      const cur = S.sub[t];
      SUBS[t].forEach(x => { $('p-' + x).hidden = x !== cur; });
      $('p-' + t).querySelectorAll('[data-sub]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sub === cur)));
    });
    const hash = SUBS[S.tab] ? S.sub[S.tab] : S.tab;
    try { if (location.hash !== '#' + hash) history.replaceState(null, '', '#' + hash); } catch (e) { /* ignore */ }
  }
  function animate(node) {
    if (!node || calm()) return;
    node.classList.remove('anim'); void node.offsetWidth; node.classList.add('anim');
    clearTimeout(node._an); node._an = setTimeout(() => node.classList.remove('anim'), 1800);
  }
  function setTab(tab, keepScroll) {
    if (SUBOF[tab]) { S.sub[SUBOF[tab]] = tab; tab = SUBOF[tab]; }
    if (!TABS.includes(tab)) tab = 'score';
    const changed = tab !== S.tab;
    const go = () => {
      S.tab = tab; save(); paintNav(); renderTab(); animate($('p-' + tab));
      if (changed && !keepScroll) window.scrollTo({ top: 0 });
    };
    if (changed && document.startViewTransition && !calm()) document.startViewTransition(go); else go();
  }
  function setSub(sub) {
    const t = SUBOF[sub]; if (!t) return;
    S.sub[t] = sub; save(); paintNav(); renderTab(); animate($('p-' + sub));
  }
  function renderMethod() {
    const t = $('stormTable'); if (!t || t._done === S.active) return; t._done = S.active;
    const mk = ST.market(S.active);
    t.innerHTML = `<thead><tr><th>Storm</th><th>Search, base</th><th>In ${escH(C[S.active].name)}</th><th>World shares</th><th>Single stocks</th><th>Bonds</th><th>Gold</th><th>Essentials</th></tr></thead><tbody>` +
      ST.STORMS.map(s => `<tr><td><b>${escH(s.name)}</b></td><td>${s.search == null ? S.asm.typicalMonths + ' mo (yours)' : s.search + ' mo'}</td><td>${ST.stormLength(s, S.active, 'mid', S.asm.typicalMonths)} mo</td><td>${pctS(s.path.equity[1])}</td><td>${pctS(s.path.stocks[1])}</td><td>${pctS(s.path.bonds[1])}</td><td>${pctS(s.path.gold[1])}</td><td>${s.costs ? '+' + Math.round(s.costs * 100) + ' %' : '–'}</td></tr>`).join('') + '</tbody>';
    $('ratesNow').textContent = ['DE', 'CH', 'UK', 'SE', 'NO', 'DK', 'PL'].map(k => { const m = ST.MARKET.C[k]; return m.cbName + ' ' + m.cb.toFixed(2) + ' % (' + m.cbDate + ')'; }).join(', ');
    const n = $('stormRates'); if (n) n.textContent = `${C[S.active].name}: ${mk.cbName} ${mk.cb.toFixed(2)} % (${mk.cbDate}), inflation ${mk.inflation.toFixed(1)} % (${mk.inflM}), deposit guarantee ${fmtC(mk.dgs, S.active)} per person per bank (${mk.dgsName}). About ${Math.round(mk.meanSearch)} months is a typical search there; ${mk.ltu} % of jobseekers are still searching after a year, so storms run × ${mk.factor.toFixed(2)} against Germany.`;
  }
  function renderTab() {
    renderStamps();
    if (S.tab === 'score') renderScore();
    else if (S.tab === 'storm') renderStorm();
    else if (S.tab === 'fortress') renderFortress(!!$('layers').contains(document.activeElement));
    else if (S.tab === 'plan') { if (S.sub.plan === 'cashflow') renderCashflow(); else renderGoals(); }
    else if (S.tab === 'world') {
      const sub = S.sub.world;
      if (sub === 'compare') renderCompare();
      else if (sub === 'move') renderMove();
      else if (sub === 'salaries') renderSalaries();
      else { const f = document.activeElement; if (!f || !$('p-sprints').contains(f) || f.tagName === 'BUTTON') renderSprints(); } // a resize while typing must not take the field away
    } else if (S.tab === 'guide') { if (S.sub.guide === 'rules') renderRules(); else renderMethod(); }
  }
  function openCountry(code) {
    const from = S.active; S.active = code; ensureProfile(code, from); save(); writeInputs(); setTab('score');
  }

  // ---------- wire up ----------
  (function () { const y = Number(D.ASOF.slice(0, 4)), now = new Date().getFullYear(), c = $('staleChip'); if (c && now > y) { c.hidden = false; c.textContent = 'These are the ' + y + ' rules. Ceilings and caps change each January; the ' + now + ' update is due.'; } })();
  fillCountrySelect();
  writeInputs();
  let timer = null;
  const onInput = ev => { readInputs(ev); AN = null; clearTimeout(timer); timer = setTimeout(renderTab, 90); };
  document.querySelectorAll('.inputs input, .inputs select:not(#country)').forEach(e => { e.addEventListener('input', onInput); e.addEventListener('change', onInput); });
  $('country').addEventListener('change', ev => { const from = S.active; S.active = ev.target.value; ensureProfile(S.active, from); save(); writeInputs(); renderTab(); animate($('p-' + S.tab)); });
  $('resetAsm').addEventListener('click', () => { S.asm = Object.assign({}, DEF_ASM); prof().taxOverride = null; prof().netBenefitOverride = null; save(); writeInputs(); renderTab(); });
  $('resetAll').addEventListener('click', () => { const keep = { tab: S.tab, sub: S.sub }; S = Object.assign(fresh(), keep); save(); writeInputs(); setTab('score'); });
  document.querySelectorAll('[role="tab"]').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
  $('tabs').addEventListener('keydown', ev => {
    if (ev.key !== 'ArrowRight' && ev.key !== 'ArrowLeft') return;
    const i = TABS.indexOf(S.tab), n = TABS[(i + (ev.key === 'ArrowRight' ? 1 : TABS.length - 1)) % TABS.length];
    setTab(n); const b = $('tab-' + n); if (b) b.focus();
  });
  document.querySelectorAll('[data-span]').forEach(b => b.addEventListener('click', () => { S.span = Number(b.dataset.span); save(); renderScore(); }));
  document.querySelectorAll('[data-basis]').forEach(b => b.addEventListener('click', () => { S.basis = b.dataset.basis; save(); renderCompare(); }));

  // one listener for every button the screens draw
  document.addEventListener('click', ev => {
    const t = ev.target.closest('[data-go],[data-act],[data-storm],[data-expo],[data-mix],[data-ins],[data-insmore],[data-mv],[data-sub]');
    if (!t) return;
    const d = t.dataset;
    if (d.go) { ev.preventDefault(); setTab(d.go); }
    else if (d.act === 'fortress') doAct({ type: 'fortress' });
    else if (d.storm) { S.storm = d.storm; save(); if (S.tab === 'storm') { renderStorm(); animate($('cockpit').parentNode); } else renderTab(); }
    else if (d.expo) { const p = prof(); p.exposure = p.exposure === d.expo ? '' : d.expo; save(); renderTab(); }
    else if (d.mix) { S.mix = d.mix; save(); renderStormChart(); renderDraw(); }
    else if (d.ins != null) { const box = $('insights'); doAct(box._acts && box._acts[Number(d.ins)]); }
    else if (d.insmore != null) { insAll = !insAll; renderInsights(res()); }
    else if (d.mv) { const [k, i] = d.mv.split(':'), m = $('moves')._mv && $('moves')._mv[k][Number(i)]; if (m) doAct({ type: 'move', move: m }); }
    else if (d.sub) setSub(d.sub);
  });
  document.addEventListener('change', ev => {
    if (ev.target.matches('[data-same]')) { const p = prof(); if (p.partner) { p.partner.sameSector = ev.target.checked; save(); renderTab(); } }
  });
  // what you own: edit a tier without losing the field
  $('layers').addEventListener('input', ev => {
    const i = ev.target.closest('[data-rv]'); if (!i) return;
    const r = Object.assign({}, ST.reservesOf(prof())); r[i.dataset.rv] = i.value === '' ? 0 : Math.max(0, Number(i.value));
    setReserves(r); AN = null;
    clearTimeout(timer); timer = setTimeout(() => renderFortress(true), 120);
  });
  $('layers').addEventListener('focusout', () => setTimeout(() => { if (S.tab === 'fortress' && !$('layers').contains(document.activeElement)) renderFortress(false); }, 0));

  // sync
  (function () {
    const b = $('syncBtn'); if (!b) return;
    if (!window.Cloud) { b.hidden = true; return; }
    const paint = () => { b.dataset.s = Cloud.status; b.title = Cloud.msg; b.setAttribute('aria-label', 'Sync across devices: ' + Cloud.msg); };
    Cloud.on(paint); paint();
    b.addEventListener('click', () => Cloud.dialog(() => window.snSync && window.snSync.sync && window.snSync.sync()));
  })();

  window.addEventListener('hashchange', () => { const h = (location.hash || '').replace('#', ''); if (SUBOF[h] && SUBOF[h] === S.tab) setSub(h); else if (SUBOF[h] || TABS.includes(h)) setTab(h); });
  let rz = null, lastW = window.innerWidth;
  window.addEventListener('resize', () => { if (Math.abs(window.innerWidth - lastW) < 2) return; lastW = window.innerWidth; clearTimeout(rz); rz = setTimeout(renderTab, 150); }); // height-only changes are the phone keyboard: nothing to redraw
  const h = (location.hash || '').replace('#', '');
  if (SUBOF[h]) { S.sub[SUBOF[h]] = h; S.tab = SUBOF[h]; } else if (TABS.includes(h)) S.tab = h;
  if (!TABS.includes(S.tab)) S.tab = SUBOF[S.tab] ? (S.sub[SUBOF[S.tab]] = S.tab, SUBOF[S.tab]) : 'score';
  paintNav(); renderTab(); animate($('p-' + S.tab));
})();
