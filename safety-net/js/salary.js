/* Safety Net · salary board engine.
   Turns the published ranges in salary-data.js into net pay a month, what is left after rent, the months to a savings
   target, and a transparent access score. Pure functions, no DOM: the browser and the tests use the same code.

   Three kinds of numbers, and the board never mixes them up:
     sourced    printed in the source (at most multiplied out, such as a monthly figure × 12)
     modelled   worked out by this file: tax, industry effect, conversions
     missing    no reliable source. The value is null and stays null through every step. */
(function (root) {
  'use strict';
  const D = (typeof module !== 'undefined' && module.exports) ? require('./salary-data.js') : root.SALARY_DATA;

  const by = (list, k) => list.find(x => x.k === k) || null;
  const CITY = Object.fromEntries(D.CITIES.map(c => [c.k, c]));
  const GRADES = ['A', 'B', 'C', 'D'];
  const worst = list => { const g = list.filter(Boolean); return g.length ? GRADES[Math.max(...g.map(x => GRADES.indexOf(x)))] : null; };
  const num = x => typeof x === 'number' && isFinite(x);

  /* ---------- small tools ---------- */
  /** tax over bands [[upper bound or null, rate], ...] */
  function bands(x, list) {
    let from = 0, tax = 0;
    for (const [to, rate] of list) {
      const top = to == null ? Infinity : to;
      if (x > from) tax += (Math.min(x, top) - from) * rate;
      from = top;
      if (x <= top) break;
    }
    return tax;
  }
  const conv = (x, from, to) => (num(x) && D.FX[from] > 0 && D.FX[to] > 0) ? x / D.FX[from] * D.FX[to] : null;

  /* ---------- profile ---------- */
  function clean(p) {
    const e = D.EXAMPLE, o = Object.assign({}, e, p && typeof p === 'object' ? p : {});
    const list = (v, ok) => Array.isArray(v) ? v.filter((x, i) => ok(x) && v.indexOf(x) === i) : [];
    const n = (v, d, hi) => { const x = Number(v); return isFinite(x) ? Math.max(0, Math.min(hi, x)) : d; };
    o.example = !p || !!p.example;
    o.role = by(D.ROLES, o.role) ? o.role : e.role;
    o.years = n(o.years, e.years, 60);
    o.net = n(o.net, 0, 1e9); o.target = n(o.target, 0, 1e12);
    o.cur = o.cur !== 'date' && D.FX[o.cur] > 0 ? o.cur : e.cur;
    o.langs = list(o.langs, k => by(D.LANGS, k)); o.permits = list(o.permits, k => k in D.COUNTRIES);
    o.citizen = by(D.CITIZENS, o.citizen) ? o.citizen : 'other';
    o.degree = by(D.DEGREES, o.degree) ? o.degree : '';
    // a profile saved before this field existed must not inherit the invented industry of the example
    o.sector = by(D.INDUSTRIES, p && typeof p === 'object' && !p.example ? p.sector : o.sector) ? o.sector : '';
    o.household = by(D.HOUSEHOLDS, o.household) ? o.household : 'single';
    // the second earner's net pay a month. Blank (null) is not zero: blank means nobody said, 0 means no second pay
    const n2 = p && typeof p === 'object' ? p.net2 : null;
    o.net2 = (num(n2) || (typeof n2 === 'string' && n2.trim() !== '')) && Number(n2) >= 0 ? n(n2, null, 1e9) : null;
    return o;
  }
  /** the experience step: first band whose upper end is not passed */
  const bandOf = years => D.BANDS.find(b => Number(years) <= b.to) || D.BANDS[D.BANDS.length - 1];
  const degreeOf = p => p.degree || by(D.CITIZENS, p.citizen).degree;

  /* ---------- industry effect ---------- */
  /** {m, conf} or null for "all industries" (then nothing is multiplied) */
  function industry(k, cc) {
    const i = by(D.INDUSTRIES, k); if (!i) return null;
    return { k, name: i.name, m: i.med / D.IND_SRC.all, conf: cc === 'US' ? D.IND_CONF.US : D.IND_CONF.other, i };
  }

  /* ---------- gross pay ---------- */
  /** @returns {{v:number|null, base:number|null, state:'sourced'|'modelled'|'missing', conf:string|null, why?:string}} */
  function gross(city, step, ind) {
    const pay = city.pay;
    if (!pay || !num(pay[step])) return { v: null, base: null, m: null, state: 'missing', conf: null, why: city.why || 'No reliable data.' };
    const f = industry(ind, city.cc), exact = !pay.raw && pay.basis !== 'band midpoints';
    return { v: f ? pay[step] * f.m : pay[step], base: pay[step], m: f ? f.m : null, state: f || !exact ? 'modelled' : 'sourced', conf: worst([pay.conf, f && f.conf]) };
  }

  /* ---------- net pay, country by country ----------
     Each returns the lines taken off a year's gross. Net = gross − lines. */
  const TAX = {
    NL(g, c) {
      const t = c.tax, box = bands(g, t.box1);
      const ahk = Math.max(0, t.ahk.max - Math.max(0, g - t.ahk.from) * t.ahk.rate);
      const row = t.ak.find(r => g <= r[0]), ak = row ? Math.max(0, row[1] + (g - row[2]) * row[3]) : 0;
      return [['Income tax and national insurance', Math.max(0, box - ahk - ak)]];
    },
    DE(g, c) {
      const t = c.tax, rvB = Math.min(g, t.bbgRv), kvB = Math.min(g, t.bbgKv);
      const rv = rvB * t.rv, av = rvB * t.av, kv = kvB * (t.kv + t.zus), pv = kvB * t.pv;
      const zve = Math.max(0, Math.floor(g - t.pausch - rv - kvB * t.kvTax - pv));
      const tax = deTariff(zve, t.tariff), soli = tax > t.soliFree ? Math.min(tax * 0.055, (tax - t.soliFree) * 0.119) : 0;
      return [['Pension insurance', rv], ['Unemployment insurance', av], ['Health insurance', kv], ['Care insurance', pv], ['Income tax', tax], ['Solidarity surcharge', soli]];
    },
    PL(g, c) {
      const t = c.tax, zus = Math.min(g, t.cap) * t.er + g * t.sick;
      const tax = Math.max(0, bands(Math.max(0, g - zus - t.costs), t.bands) - t.credit);
      return [['Social insurance (ZUS)', zus], ['Health insurance', (g - zus) * t.health], ['Income tax', tax]];
    },
    IT(g, c) {
      const t = c.tax, inps = Math.min(g, t.cap) * t.inps + Math.max(0, Math.min(g, t.cap) - t.first) * t.add;
      const r = Math.max(0, g - inps);
      return [['Social insurance (INPS)', inps], ['Income tax (IRPEF)', irpef(r, t)], ['Regional surtax', bands(r, t.region)], ['City surtax', r * t.city]];
    },
    FR(g, c) {
      const t = c.tax, t1 = Math.min(g, t.pass), t2 = Math.max(0, Math.min(g, 8 * t.pass) - t.pass), base = Math.min(g, 4 * t.pass) * t.csgBase + Math.max(0, g - 4 * t.pass);
      const pension = t1 * t.plaf + g * t.deplaf + t1 * t.t1 + t2 * t.t2 + (g > t.pass ? Math.min(g, 8 * t.pass) * t.cet : 0) + Math.min(g, 4 * t.pass) * t.apec;
      const csg = base * t.csg, crds = base * t.crds;
      const netTax = Math.max(0, g - pension - base * t.csgDed); // CSG in part and CRDS in full stay taxable
      const imposable = Math.max(0, netTax - Math.min(t.abattMax, Math.max(t.abattMin, netTax * t.abatt)));
      let tax = bands(imposable, t.bands); tax = Math.max(0, tax - Math.max(0, t.decote.a - t.decote.r * tax));
      return [['Pension contributions', pension], ['CSG and CRDS', csg + crds], ['Income tax', tax]];
    },
    UK(g, c) {
      const t = c.tax, pa = Math.max(0, t.pa - Math.max(0, g - t.taper) / 2);
      const ni = Math.max(0, Math.min(g, t.ni.uel) - t.ni.pt) * t.ni.main + Math.max(0, g - t.ni.uel) * t.ni.upper;
      return [['Income tax', bands(Math.max(0, g - pa), t.bands)], ['National Insurance', ni]];
    },
    DK(g, c) {
      const t = c.tax, am = (g - t.atp) * t.am, p = Math.max(0, g - t.atp - am);
      const ded = Math.min(g * t.bf[0], t.bf[1]) + Math.min(Math.max(0, g - t.jf[1]) * t.jf[0], t.jf[2]);
      const over = x => Math.max(0, p - x[0]) * x[1];
      return [['Labour market pension (ATP)', t.atp], ['Labour market contribution', am], ['State tax', Math.max(0, p - t.pf) * t.bund + over(t.mid) + over(t.top) + over(t.toptop)], ['City tax', Math.max(0, p - t.pf - ded) * t.city]];
    },
    AT(g, c, city) {
      const t = c.tax, m = g / 14, rate = (city && t.svCity[city.k]) || t.sv;
      const sv = 12 * Math.min(m, t.hbgl) * rate, svS = Math.min(2 * m, t.hbglSpecial) * t.svSpecial;
      const tax = Math.max(0, bands(Math.max(0, 12 * m - sv - t.wk), t.bands) - t.credit);
      const s = Math.max(0, 2 * m - svS), sTax = bands(Math.max(0, s - t.special.free), t.special.bands.map(([to, r]) => [to == null ? null : to - t.special.free, r]));
      return [['Social insurance', sv + svS], ['Income tax, 12 salaries', tax], ['Income tax, 13th and 14th', sTax]];
    },
    CH(g, c, city) {
      const p = D.PLACES[city.taxKey], s = p.social;
      const ahv = g * s.ahv, alv = Math.min(g, s.alvCap) * s.alv, nbu = Math.min(g, s.alvCap) * s.nbu;
      const bvg = g < s.bvgIn ? 0 : Math.max(3780, Math.min(g, s.bvgTop) - s.bvgDed) * s.bvgRate;
      const lines = [['State pension (AHV, IV, EO)', ahv], ['Unemployment insurance', alv], ['Accident insurance', nbu], ['Pension fund, legal minimum', bvg]];
      if (p.kind === 'source') {
        const r = line(g / 12, p.source);
        return r == null ? null : lines.concat([['Withholding tax (all levels)', g * r]]);
      }
      const n = g - ahv - alv - nbu - bvg, cost = Math.max(p.cost.min, Math.min(p.cost.max, n * p.cost.rate));
      const fed = Math.max(0, n - cost - p.insFed), can = Math.max(0, n - (p.costCanton || cost) - p.insCanton - p.dedCanton);
      return lines.concat([['Federal tax', bands(fed, D.CH_FED.bands)], ['Cantonal and city tax', bands(can, p.canton) * p.multiplier]]);
    },
    LU(g, c) {
      const t = c.tax, b = Math.min(g, t.cap), soc = b * (t.sick + t.pension);
      const z = Math.max(0, g - soc - t.flat), tax = bands(z, t.bands), low = bands(Math.min(z, t.fund[1]), t.bands);
      const credit = t.credit * Math.max(0, Math.min(1, (t.creditTo - g) / (t.creditTo - t.creditFrom)));
      return [['Sickness insurance', b * t.sick], ['Pension insurance', b * t.pension], ['Care insurance', Math.max(0, g - t.careFree) * t.care], ['Income tax, after credits', Math.max(0, tax - credit)], ['Employment fund surcharge', low * t.fund[0] + (tax - low) * t.fund[2]]];
    },
    IE(g, c) {
      const t = c.tax;
      return [['Income tax', Math.max(0, bands(g, t.bands) - t.credits)], ['Universal social charge (USC)', bands(g, t.usc)], ['Social insurance (PRSI)', g * t.prsi]];
    },
    BE(g, c) {
      const t = c.tax, rsz = g * t.rsz, n = g - rsz, z = n - Math.min(t.cost[1], n * t.cost[0]), m = g / 12;
      const tax = Math.max(0, bands(z, t.bands) - bands(t.free, t.bands)), i = t.special.findIndex(r => r[0] == null || m <= r[0]), s = t.special[i];
      return [['Social security (ONSS, RSZ)', rsz], ['Income tax', tax], ['City tax', tax * t.city], ['Special social contribution', 12 * (s[1] + (m - (i ? t.special[i - 1][0] : 0)) * s[2])]];
    },
    NO(g, c) {
      const t = c.tax;
      return [['Tax on general income', Math.max(0, g - Math.min(t.ded[1], g * t.ded[0]) - t.personal) * t.general], ['Step tax', bands(g, t.step)], ['Social contribution', g * t.social]];
    },
    SE(g, c) {
      const t = c.tax, P = t.pbb, x = g / P;
      // basic allowance, then the job tax credit, both in units of the price base amount and from SKV 433
      const ga = P * (x <= 0.99 ? 0.423 : x <= 2.72 ? 0.423 + 0.2 * (x - 0.99) : x <= 3.11 ? 0.77 : x <= 7.88 ? 0.77 - 0.1 * (x - 3.11) : 0.293), allow = Math.min(g, Math.ceil(ga / 100 - 1e-9) * 100);
      const z = Math.max(0, g - allow), job = P * (x <= 0.91 ? x : x <= 3.24 ? 0.91 + 0.3874 * (x - 0.91) : x <= 8.08 ? 1.813 + 0.251 * (x - 3.24) : 3.027) - allow;
      const local = Math.max(0, z * t.city - Math.max(0, job) * t.city - Math.min(t.earned[2], Math.max(0, z - t.earned[0]) * t.earned[1]));
      return [['City and region tax, after credits', local], ['State tax', Math.max(0, z - t.state[0]) * t.state[1]], ['Burial and public service fee', z * t.fee + Math.min(t.radio[1], z * t.radio[0])]];
    },
    ES(g, c) {
      const t = c.tax, over = Math.max(0, g - t.cap), soc = Math.min(g, t.cap) * t.ss + bands(over, t.solidarity.map(([to, r]) => [to == null ? null : to * t.cap, r]));
      const z = Math.max(0, g - soc - t.costs), part = (list, min) => Math.max(0, bands(z, list) - bands(min, list));
      return [['Social security', soc], ['Income tax (IRPF), state', part(t.state, t.min[0])], ['Income tax (IRPF), region', part(t.region, t.min[1])]];
    },
    CZ(g, c) {
      const t = c.tax;
      return [['Social insurance', Math.min(g, t.cap) * t.social], ['Health insurance', g * t.health], ['Income tax', Math.max(0, bands(g, t.bands) - t.credit)]];
    },
    CA(g, c) {
      const t = c.tax, cpp = Math.max(0, Math.min(g, t.cpp[2]) - t.cpp[1]) * t.cpp[0], cpp2 = Math.max(0, Math.min(g, t.cpp2[1]) - t.cpp[2]) * t.cpp2[0], ei = Math.min(g, t.ei[1]) * t.ei[0];
      const base = cpp * t.cpp[3] / t.cpp[0], z = g - (cpp - base) - cpp2, low = t.fed[0][1], pl = t.prov[0][1]; // the added CPP is a deduction, the base part a credit
      const bpa = t.bpa[0] - (t.bpa[0] - t.bpa[1]) * Math.max(0, Math.min(1, (z - t.bpa[2]) / (t.bpa[3] - t.bpa[2])));
      const fed = Math.max(0, bands(z, t.fed) - low * (bpa + t.employment + base + ei)), on = Math.max(0, bands(z, t.prov) - pl * (t.provBpa + base + ei));
      const i = t.health.findIndex(r => r[0] == null || z <= r[0]), h = t.health[i], hp = i ? Math.min(h[3], h[1] + (z - t.health[i - 1][0]) * h[2]) : 0;
      return [['Pension plan (CPP)', cpp + cpp2], ['Employment insurance (EI)', ei], ['Federal income tax', fed], ['Ontario income tax, with surtax', on + t.surtax.reduce((a, x) => a + Math.max(0, on - x[0]) * x[1], 0)], ['Ontario health premium', hp]];
    },
    HK(g, c) {
      const t = c.tax, mpf = Math.min(t.mpf[1], g * t.mpf[0]), n = g - mpf;
      return [['Provident fund (MPF), your own account', mpf], ['Salaries tax', Math.min(bands(Math.max(0, n - t.allowance), t.bands), bands(n, t.standard))]];
    },
    AE(g, c) { return [['Job-loss insurance (ILOE), compulsory', c.tax.iloe]]; },
    AU(g, c) { return [['Income tax', bands(g, c.tax.bands)], ['Medicare levy', g * c.tax.medicare]]; },
    SG(g, c, city, prof) {
      const local = prof && (prof.citizen === 'sg' || prof.permits.includes('SG')), cpf = local ? Math.min(g, c.tax.cpfCap) * c.tax.cpf : 0;
      return (local ? [['Provident fund (CPF)', cpf]] : []).concat([['Income tax', bands(Math.max(0, g - cpf), c.tax.bands)]]);
    },
    US(g, c, city) {
      const t = c.tax, p = D.PLACES[city.taxKey], st = Math.max(0, g - p.std);
      const out = [['Federal income tax', bands(Math.max(0, g - t.std), t.bands)], ['Social Security', Math.min(g, t.ssCap) * t.ss], ['Medicare', g * t.med + Math.max(0, g - t.medAdd[0]) * t.medAdd[1]]];
      if (p.bands.length) out.push([city.cc === 'US' && city.k === 'was' ? 'District income tax' : 'State income tax', bands(st, p.bands)]);
      if (p.city) out.push(['City income tax', bands(st, p.city)]);
      (p.pay || []).forEach(x => out.push([x[0], Math.min(g, x[2] == null ? Infinity : x[2]) * x[1]]));
      return out;
    }
  };
  /** § 32a EStG 2026, the same tariff the unemployment engine of this app uses */
  function deTariff(x, t) {
    x = Math.floor(x);
    if (x <= t.g) return 0;
    if (x <= t.z2) { const y = (x - t.g) / 10000; return Math.floor((t.a2 * y + t.b2) * y); }
    if (x <= t.z3) { const z = (x - t.z2) / 10000; return Math.floor((t.a3 * z + t.b3) * z + t.c3); }
    return Math.floor(x <= t.z4 ? t.r4 * x - t.c4 : t.r5 * x - t.c5);
  }
  /** Italian income tax on taxable income, after the credit for employees and the extra deduction from 20,000 € */
  function irpef(r, t) {
    let cr = r <= 15000 ? 1955 : r <= 28000 ? 1910 + 1190 * (28000 - r) / 13000 : r <= 50000 ? 1910 * (50000 - r) / 22000 : 0;
    if (r > 25000 && r <= 35000) cr += 65;
    if (r > 20000 && r <= 40000) cr += r <= 32000 ? 1000 : 1000 * (40000 - r) / 8000;
    return Math.max(0, bands(r, t.irpef) - cr);
  }
  /** straight line between published points; null outside them, never extrapolated */
  function line(x, pts) {
    if (x < pts[0][0] || x > pts[pts.length - 1][0]) return null;
    for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, ra] = pts[i - 1], [b, rb] = pts[i]; return ra + (rb - ra) * (x - a) / (b - a); }
    return null;
  }
  const taxConf = city => { const c = D.COUNTRIES[city.cc], p = city.taxKey && D.PLACES[city.taxKey]; return worst([c.conf, p && p.conf]); };

  /** @returns {{year:number, month:number, lines:Array, conf:string}|null} null when there is no gross or no rule for it */
  function net(city, g, prof) {
    const c = D.COUNTRIES[city.cc];
    if (!num(g) || !TAX[city.cc]) return null;
    const lines = TAX[city.cc](g, c, city, prof || clean());
    if (!lines) return null;
    const off = lines.reduce((a, l) => a + l[1], 0);
    return { year: g - off, month: (g - off) / 12, lines: lines.filter(l => l[1] > 0.005), off, conf: taxConf(city) };
  }

  /* ---------- health cover ----------
     'line'   a premium you pay yourself: comes off after the net pay
     'inside' already in the taxes and contributions: nothing comes off again
     'blank'  no figure: nothing comes off, and the rest is not fully comparable */
  function health(city, prof) {
    const h = D.HEALTH[city.taxKey] || D.HEALTH[city.cc];
    if (!h) return { state: 'blank', v: null, why: 'No figure for health cover.' };
    if (num(h.v)) return { state: 'line', v: h.v, h };
    if (h.inside) return { state: 'inside', v: null, why: h.inside };
    if (h.local && prof && authOf(prof, city.cc) === 'free') return { state: 'inside', v: null, why: h.local };
    return { state: 'blank', v: null, why: h.why, h };
  }
  const afterHealth = (netMonth, h) => num(netMonth) ? netMonth - (h.state === 'line' ? h.v : 0) : null;

  /* ---------- bonus: only for the city view, never in the headline ---------- */
  /** net a month with the middle of the published bonus range on top of base pay; null where no bonus figure exists */
  function withBonus(city, g, prof) {
    const b = D.COUNTRIES[city.cc].bonus; if (!b || !num(g)) return null;
    const share = (b.lo + b.hi) / 2, n = net(city, g * (1 + share / 100), prof);
    return n ? { share, gross: g * share / 100, month: n.month, conf: b.conf } : null;
  }

  /* ---------- after health cover and rent ---------- */
  const residual = (netMonth, rent) => num(netMonth) && num(rent) ? netMonth - rent : null;
  /** months to save the target. null = cannot be said, Infinity = nothing is left to save */
  function monthsTo(target, left) {
    if (!num(left) || !(target > 0)) return null;
    return left > 0 ? Math.ceil(target / left - 1e-9) : Infinity;
  }

  /* ---------- household ----------
     The board works out one pay, taxed as one single person. A couple or a family adds the second net pay as typed: it is not
     taxed here, not changed from city to city, and nothing else on the board moves with it. A second adult needs health cover
     too: a couple is two adults, "With children" is two as soon as a second pay is entered. Premiums for children are not in
     the data and are not counted. Amounts are in the currency of the person.
     null for a single person. */
  function household(p, leftHome, healthHome) {
    if (p.household === 'single') return null;
    const o = { k: p.household, net2: p.net2, health2: null, left: null, months: null, why: '' };
    if (p.net2 == null) return Object.assign(o, { why: 'The second net pay is not entered.' });
    if (healthHome && (p.household === 'couple' || p.net2 > 0)) o.health2 = healthHome;
    if (!num(leftHome)) return Object.assign(o, { why: 'It needs both a pay and a rent figure for the city.' });
    o.left = leftHome + p.net2 - (o.health2 || 0); o.months = monthsTo(p.target, o.left);
    return o;
  }

  /* ---------- access score ----------
     Points 0 to 5 per factor, fixed weights. Factors without data are left out of both sums and shown as such. */
  function authOf(prof, cc) {
    if (prof.permits.includes(cc) || (D.AUTH.blocs[prof.citizen] || []).includes(cc)) return 'free';
    return D.AUTH.special[prof.citizen + '>' + cc] || (cc === 'MC' ? 'priority' : D.AUTH.base[cc]) || 'sponsor';
  }
  const stepPts = (v, steps) => { for (const [lim, p] of steps) if (lim == null || v < lim) return p; return null; };
  const langName = k => (by(D.LANGS, k) || { name: k }).name;
  function hubPts(cityK, ind) {
    const H = D.HUB, row = H.v[cityK]; if (!row) return null;
    if (!by(D.INDUSTRIES, ind)) { const p = row.map(x => stepPts(x, H.steps)); return { pts: Math.round(p.reduce((a, b) => a + b, 0) / p.length * 10) / 10, n: null }; }
    const i = H.keys.indexOf(ind); return i < 0 ? null : { pts: stepPts(row[i], H.steps), n: row[i] };
  }
  /** same, near or far: read from the list of pairs in the data file */
  function sectorPts(from, to) {
    const T = D.SECTOR, a = by(D.INDUSTRIES, from), b = by(D.INDUSTRIES, to);
    if (!b) return { pts: null, input: 'No industry picked', why: 'Pick an industry above the list to compare it with yours.' };
    if (!a) return { pts: null, input: 'Your current industry is not entered', why: 'Add it to the profile to rate this factor.' };
    if (from === to) return { pts: T.same, input: 'Same industry as now', why: a.name + '.' };
    const p = T.pairs.find(x => (x[0] === from && x[1] === to) || (x[1] === from && x[0] === to));
    return p ? { pts: T.near, input: 'Neighbouring industry', why: 'From ' + a.name + ' to ' + b.name + '. ' + p[2] }
      : { pts: T.far, input: 'Distant industry', why: 'From ' + a.name + ' to ' + b.name + '. Not on the list of neighbouring industries.' };
  }
  /** head offices per million people: fewer employers for more people means more rivals for a job */
  function rivals(cityK, ind) {
    const R = D.RIVALS, H = D.HUB, pop = R.pop[cityK], row = H.v[cityK]; if (!row || !pop) return null;
    const per = n => n / pop * 1e6;
    if (!by(D.INDUSTRIES, ind)) return { pts: Math.round(row.reduce((a, n) => a + stepPts(per(n), R.steps), 0) / row.length * 10) / 10, per: null };
    const i = H.keys.indexOf(ind); return i < 0 ? null : { pts: stepPts(per(row[i]), R.steps), per: per(row[i]), n: row[i], pop };
  }
  function access(city, ind, prof) {
    const c = D.COUNTRIES[city.cc], A = D.AUTH, f = {}, mine = prof.langs, i = by(D.INDUSTRIES, ind);
    const st = authOf(prof, city.cc);
    f.auth = { pts: A.points[st], input: A.names[st], why: st === 'free' ? 'No visa needed with your passport or permit.' : c.visa.route + '.', conf: A.conf, src: A.src, url: A.url };
    const loc = city.lang.find(l => mine.includes(l)), L = D.LANGUAGE, local = city.lang.map(langName).join(', ');
    if (loc) f.lang = { pts: L.local, input: 'You speak ' + langName(loc), why: 'The working language of the place.', conf: 'B', src: 'Your profile', url: null };
    else if (!mine.includes('en')) f.lang = { pts: L.none, input: 'Neither ' + local + (city.lang.includes('en') ? '' : ' nor English'), why: 'Reports, meetings and the interview need one of them.', conf: 'B', src: 'Your profile', url: null };
    else if (c.ef == null) f.lang = { pts: null, input: 'English only, ' + local + ' is spoken', why: 'No English index is published for this place.', conf: null, src: L.src, url: L.url };
    else f.lang = { pts: L.english.find(x => c.ef >= x[0])[1], input: 'English index ' + c.ef, why: 'You speak English but not ' + local + '. The index says how well the country speaks English.', conf: L.conf, src: L.src, url: L.url };
    const h = hubPts(city.k, ind);
    f.hub = h ? { pts: h.pts, input: h.n == null ? 'Average of nine industries' : h.n + ' head offices within 30 km', why: h.n == null ? 'Pick an industry for its own count.' : 'Well-known companies in ' + i.name + ' with their head office there.', conf: D.HUB.conf, src: D.HUB.src, url: D.HUB.url }
      : { pts: null, input: 'Not rated', why: 'Consulting head offices are hardly recorded in the source.', conf: null, src: D.HUB.src, url: D.HUB.url };
    f.sector = Object.assign({ conf: D.SECTOR.conf, src: D.SECTOR.src, url: null }, sectorPts(prof.sector, ind));
    if (f.sector.pts == null) f.sector.conf = null;
    const q = rivals(city.k, ind), R = D.RIVALS;
    f.rivals = q ? { pts: q.pts, input: q.per == null ? 'Average of nine industries' : q.per.toFixed(2) + ' head offices per million people', why: (q.per == null ? 'Pick an industry for its own figure. ' : q.n + ' head offices, ' + (q.pop / 1e6).toFixed(1) + ' million people in the commuting area. ') + 'Fewer employers for each person means more rivals. A stand-in: applicants are not counted anywhere.', conf: R.conf, src: R.src, url: R.url }
      : { pts: null, input: 'Not rated', why: R.pop[city.k] ? 'Consulting head offices are hardly recorded in the source.' : 'No population figure for the commuting area.', conf: null, src: R.src, url: R.url };
    f.vac = c.vac ? { pts: stepPts(c.vac.v, D.VACANCY.steps), input: c.vac.v.toFixed(1) + ' open per 100 jobs', why: 'Whole country, all jobs, ' + c.vac.date + '.', conf: c.vac.conf, src: c.vac.src, url: null }
      : { pts: null, input: 'Not rated', why: 'No vacancy rate is published.', conf: null, src: null, url: null };
    const d = degreeOf(prof), C = D.CREDENTIAL, eu = d === 'ehea' || C.members.includes(d), own = d === city.cc;
    f.cred = { pts: own ? C.own : eu && C.members.includes(city.cc) ? C.ehea : C.other, input: own ? 'Degree from the same country' : eu && C.members.includes(city.cc) ? 'European degree in Europe' : 'Degree from another system',
      why: own ? 'Known to every employer there.' : 'No licence is needed for this work, but a visa or an employer may ask for a comparison.', conf: C.conf, src: C.src, url: C.url };
    const T = D.TRANSFER;
    f.move = { pts: city.gawc ? T.points[city.gawc] : T.unlisted, input: city.gawc ? 'World city class ' + city.gawc : 'Not in the 2026 list', why: 'How many global firms have an office to move you to.', conf: T.conf, src: T.src, url: T.url };
    const factors = D.WEIGHTS.map(w => Object.assign({ k: w.k, name: w.name, w: w.w, part: f[w.k].pts == null ? null : w.w * f[w.k].pts / 5 }, f[w.k]));
    return Object.assign({ status: st, factors }, score(factors));
  }
  /** reproducible from what the board shows: Σ(weight × points / 5) ÷ Σ(weights that were rated) × 100 */
  function score(factors) {
    const on = factors.filter(f => f.pts != null), w = on.reduce((a, f) => a + f.w, 0), sum = on.reduce((a, f) => a + f.w * f.pts / 5, 0);
    return { sum, weight: w, rated: on.length, of: factors.length, score: w ? Math.round(sum / w * 100) : null };
  }

  /* ---------- one city, everything the board shows ---------- */
  function row(cityK, ind, profile) {
    const p = clean(profile), city = CITY[cityK], c = D.COUNTRIES[city.cc], b = bandOf(p.years);
    const steps = D.BANDS.map(x => { const g = gross(city, x.k, ind), n = net(city, g.v, p); return { band: x, gross: g, net: n }; });
    const me = steps.find(s => s.band === b), n = me.net, rent = city.rent ? city.rent.v : null, h = health(city, p), after = afterHealth(n && n.month, h), left = residual(after, rent), to = x => conv(x, c.cur, p.cur);
    const home = to(n && n.month), leftH = to(left);
    return {
      k: city.k, city, c, band: b, steps, gross: me.gross, net: n, cur: c.cur, pcur: p.cur,
      netHome: home, rentHome: to(rent), leftHome: leftH, left, months: monthsTo(p.target, leftH),
      health: h, after, afterHome: to(after), healthHome: h.state === 'line' ? to(h.v) : null, comparable: h.state !== 'blank', withBonus: withBonus(city, me.gross.v, p),
      diff: home != null && p.net > 0 ? home - p.net : null, household: household(p, leftH, h.state === 'line' ? to(h.v) : null),
      bonus: c.bonus, access: access(city, ind, p),
      state: n ? 'modelled' : 'missing',
      why: n ? '' : me.gross.v == null ? me.gross.why : 'This pay lies outside the tax table we have for ' + city.name + '.',
      conf: { pay: city.pay ? city.pay.conf : null, ind: me.gross.v != null && industry(ind, city.cc) ? industry(ind, city.cc).conf : null, tax: n ? n.conf : null, rent: city.rent ? city.rent.conf : null,
        net: n ? worst([me.gross.conf, n.conf]) : null, left: left == null ? null : worst([me.gross.conf, n.conf, city.rent.conf, h.state === 'line' ? h.h.conf : null]) }
    };
  }

  /* ---------- buying power ---------- */
  /** what the net is worth at home prices: local ÷ local price level × home price level, in home currency */
  function atHomePrices(cityK, netMonth, homeCC) {
    const a = D.PPP.v[CITY[cityK].cc], b = D.PPP.v[homeCC];
    return num(netMonth) && a > 0 && b > 0 ? netMonth / a * b : null;
  }

  /* ---------- sort and filter: cities without data always come last ---------- */
  const SORTS = {
    net: r => r.netHome, left: r => r.leftHome, access: r => r.access.score,
    conf: r => r.conf.net == null ? null : -GRADES.indexOf(r.conf.net) // the grade on the row; equal grades fall back to net pay, which the row shows too
  };
  function board(profile, ui) {
    const u = Object.assign({ ind: 'all', sort: 'net', auth: 'all', hub: false }, ui), key = SORTS[u.sort] || SORTS.net;
    let rows = D.CITIES.map(c => row(c.k, u.ind, profile));
    if (u.auth === 'free') rows = rows.filter(r => r.access.status === 'free');
    else if (u.auth === 'permit') rows = rows.filter(r => r.access.status !== 'free');
    if (u.hub) rows = rows.filter(r => { const h = r.access.factors.find(f => f.k === 'hub'); return h.pts == null || h.pts >= 2; });
    const low = x => x == null ? -Infinity : x;
    return rows.sort((a, b) => (low(key(b)) - low(key(a))) || (low(b.netHome) - low(a.netHome)) || a.city.name.localeCompare(b.city.name));
  }

  /** every blank on the board, for the "what is missing" list and the yearly refresh */
  function gaps() {
    const cells = [], cs = D.CITIES;
    cs.forEach(c => { if (!c.pay) D.INDUSTRIES.forEach(i => cells.push([c.k, i.k])); });
    return { cells, pay: cs.filter(c => !c.pay), health: cs.filter(c => health(c, clean({ citizen: 'other', permits: [] })).state === 'blank'), unopened: cs.filter(c => c.rent && !c.rent.opened), rent: cs.filter(c => !c.rent), bonus: Object.keys(D.COUNTRIES).filter(k => !D.COUNTRIES[k].bonus), vac: Object.keys(D.COUNTRIES).filter(k => !D.COUNTRIES[k].vac),
      visa: Object.keys(D.COUNTRIES).filter(k => D.COUNTRIES[k].visa.min == null), hub: D.INDUSTRIES.filter(i => !D.HUB.keys.includes(i.k)), a: cs.filter(c => c.pay && c.pay.conf === 'A') };
  }

  const API = { DATA: D, CITY, GRADES, bands, conv, clean, bandOf, degreeOf, industry, gross, net, deTariff, irpef, line, residual, household, health, afterHealth, withBonus, sectorPts, rivals, monthsTo, authOf, stepPts, access, score, row, board, atHomePrices, gaps, worst };
  root.SALARY = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
