/* Hub — what is drawn, as text. Pure: a state goes in, HTML comes out, so the tests can look for figures where there must be none.
   No style attributes: the page's content policy refuses them. Lengths are SVG attributes, everything else is in app.css. */
import { t, esc, say, nf, signed, money, dur, hourOf, clock, dayText, monthText, li, locale } from './i18n.js';
import { around } from './brief.js';
import { ahead } from './countdowns.js';
import { ageDays } from './when.js';

export const ICON = {
  out: '<path d="M14 5H6v14h8M10.5 12H21M17 8l4 4-4 4"/>', again: '<path d="M5 12a7 7 0 1 0 2.3-5.2"/><path d="M7.6 3v4.2h4.2"/>', old: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', go: '<path d="M9 5l7 7-7 7"/>',
  star: '<path d="M12 1.5C12.5 8.6 15.4 11.5 22.5 12 15.4 12.5 12.5 15.4 12 22.5 11.5 15.4 8.6 12.5 1.5 12 8.6 11.5 11.5 8.6 12 1.5Z"/><path d="M12 5.5C12.3 9.4 14.6 11.7 18.5 12 14.6 12.3 12.3 14.6 12 18.5 11.7 14.6 9.4 12.3 5.5 12 9.4 11.7 11.7 9.4 12 5.5Z" transform="rotate(45 12 12)"/>', gem: '<path d="M12 3l7 9-7 9-7-9z"/>'
};
export const icon = (k, c = '') => `<svg class="i ${c}" viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const pc = v => (100 * v).toFixed(2) + '%';

/* ---------- how old ---------- */
export function freshText(f, today) {
  if (f.what === 'savedNever') return t('fresh.savedNever'); if (f.what === 'month') return t(!f.day ? 'fresh.month' : f.day === today ? 'fresh.monthToday' : 'fresh.monthSaved', { month: monthText(f.month), day: f.day && dayText(f.day, today) });
  return t(`fresh.${f.what}.${f.ago === 0 ? 'today' : f.ago === 1 ? 'yesterday' : 'on'}`, { day: dayText(f.day, today) });
}

/* ---------- the drawings: each one answers "how far?" ---------- */
const VIZ = {
  /* the part of the goal that was slept */
  ring: v => `<svg class="viz ring" viewBox="0 0 64 64" aria-hidden="true"><circle class="tr" cx="32" cy="32" r="27"/><circle class="me" cx="32" cy="32" r="27" pathLength="1" stroke-dasharray="${Math.min(1, v.part).toFixed(4)} 2" transform="rotate(-90 32 32)"/>${v.part >= 1 ? '<path class="done" d="M23 32.5l6.2 6.200L41.5 26"/>' : ''}</svg>`,
  /* from the start of the cut to its goal */
  bar: v => `<svg class="viz bar" height="8" aria-hidden="true"><rect class="tr" width="100%" height="8" rx="4"/><rect class="me" width="${pc(v.part)}" height="8" rx="4"/></svg>`,
  /* the estimate and the band it stands for, one standard deviation each way */
  range: v => { const a = Math.max(0, v.lo - 3), b = v.hi + 3, x = n => pc((n - a) / (b - a)); return `<svg class="viz range" height="25" aria-hidden="true"><line class="tr" x1="0" x2="100%" y1="5" y2="5"/><rect class="band" x="${x(v.lo)}" width="${pc((v.hi - v.lo) / (b - a))}" y="1" height="8" rx="4"/><circle class="me" cx="${x(v.at)}" cy="5" r="5"/><text x="${x(v.lo)}" y="23" text-anchor="middle">${nf(v.lo, 1)}</text><text x="${x(v.hi)}" y="23" text-anchor="middle">${nf(v.hi, 1)}</text></svg>`; },
  /* the six domains, 0 to 100; the weakest stands out */
  domains: v => `<svg class="viz domains" height="50" aria-hidden="true">${v.dom.map((x, i) => { const w = 100 / 6, h = x.v > 0 ? Math.max(2, 34 * x.v / 100) : 0; return `<rect class="tr" x="${(i * w + 2).toFixed(2)}%" width="${(w - 4).toFixed(2)}%" y="0" height="34" rx="2"/>${h ? `<rect class="${x.d === v.weak ? 'low' : 'me'}" x="${(i * w + 2).toFixed(2)}%" width="${(w - 4).toFixed(2)}%" y="${(34 - h).toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>` : ''}<text class="${x.d === v.weak ? 'on' : ''}" x="${((i + .5) * w).toFixed(2)}%" y="48" text-anchor="middle">${t('dm.' + x.d)}</text>`; }).join('')}</svg>`,
  /* savings on the scale of the four levels */
  rungs: v => {
    const top = Math.max(v.rungs[3], v.saved) * 1.0001, x = n => n / top, near = v.next < 0 ? 3 : v.next, names = ['basic', 'good', 'vgood', 'excellent'].map(k => t('rung.' + k)), w = names.map(n => n.length * .0185 + .012), put = [];
    for (const i of [near, 3, 2, 1, 0]) { if (put.some(p => p.i === i)) continue; const c = Math.min(1 - w[i] / 2, Math.max(w[i] / 2, x(v.rungs[i]))); if (put.every(p => Math.abs(p.c - c) > (w[p.i] + w[i]) / 2)) put.push({ i, c }); }
    return `<svg class="viz rungs" height="34" aria-hidden="true"><rect class="tr" y="3" width="100%" height="10" rx="5"/><rect class="me" y="3" width="${pc(x(v.saved))}" height="10" rx="5"/>${v.rungs.map((r, i) => `<line class="${v.saved >= r ? 'got' : i === v.next ? 'aim' : 'far'}" x1="${pc(Math.min(.997, x(r)))}" x2="${pc(Math.min(.997, x(r)))}" y1="0" y2="16"/>`).join('')}${put.map(p => `<text class="${p.i === v.next ? 'on' : ''}" x="${pc(p.c)}" y="31" text-anchor="middle">${esc(names[p.i])}</text>`).join('')}</svg>`;
  }
};

/* ---------- one widget ---------- */
function lineOf(v, today) {
  if (!v.line) return ''; let [k, x] = v.line; x = { ...x };
  if (k.startsWith('cut')) { if (k === 'cutSince' && x.kg < 0) { k = 'cutUp'; x.kg = -x.kg; } for (const n of ['kg', 'left']) if (n in x) x[n] = nf(x[n], 1); }
  if (x.day) x.day = dayText(x.day, today); if ('sd' in x) x.sd = nf(x.sd, 1); if ('dom' in x) x.dom = t('dom.' + x.dom); if ('goal' in x) x.goal = dur(x.goal); if (k === 'runway') x.n = nf(x.n, x.n < 100 ? 1 : 0);
  return t(k, x);
}
/* the money line under the levels: what is there, and the next one */
const rungText = r => r.own ?? ('car' in r ? t('kind.carEc', { n: r.car }) : t('kind.' + r.kind));
/* a line of the Funds Ladder: months, amounts and rung names put into words */
const climb = ([k, x], cur) => t(k === 'dueLate' && x.n === 1 ? 'dueLate1' : k, { ...x, ...('month' in x ? { month: monthText(x.month, 'short') } : {}), ...('a' in x ? { a: money(x.a, cur) } : {}), ...(x.rung ? { rung: rungText(x.rung) } : {}) });
const purse = v => { const z = v.viz; if (!z) return t('norungs'); return `${t('saved', { a: money(z.saved, z.cur) })} · ${z.next < 0 ? t('topRung', { a: money(z.rungs[3], z.cur) }) : t('nextRung', { r: t('rung.' + ['basic', 'good', 'vgood', 'excellent'][z.next]), a: money(z.rungs[z.next], z.cur) })}`; };
const NAMES = { forge: 'Forge', 'safety-net': 'Safety Net Score', nocturne: 'Nocturne', sillage: 'Sillage', ladder: 'Funds Ladder' };
export function cell(v, today) {
  const head = `<span class="nm">${t('w.' + v.id)}</span><span class="sr">${v.id === 'safety' || v.id === 'ladder' ? '' : `(${NAMES[v.app]}) `}</span>`;
  if (v.state !== 'ok') return `<a class="cell none w-${v.id}" href="${esc(v.href)}">${head}<span class="fig"><b aria-hidden="true">–</b></span><span class="why">${t('none.' + v.why)}</span></a>`;
  const date = `<span class="fr">${v.fresh.level === 'old' ? icon('old') : '<em></em>'}${esc(freshText(v.fresh, today))}</span></a>`;
  if (v.id === 'ladder') return `<a class="cell ${v.fresh.level} w-ladder" href="${esc(v.href)}">${head}<span class="fig"><b>${esc(money(v.value, v.cur))}</b><i>${t('toGo')}</i></span><span class="ln rung">${esc(t('rungOf', { rung: rungText(v.rung), a: money(v.target, v.cur) }))}</span>${VIZ.bar(v.viz)}<span class="ln land">${esc(climb(v.land, v.cur))}</span><span class="ln then">${esc(climb(v.line, v.cur))}</span>${date}`;
  const isName = typeof v.value === 'string', val = isName ? esc(v.value) : v.unit === 'min' ? dur(v.value) : nf(v.value, v.digits), unit = v.unit && v.unit !== 'min' ? `<i>${esc(v.unit)}</i>` : '';
  return `<a class="cell ${v.fresh.level} w-${v.id}" href="${esc(v.href)}">${head}<span class="fig${isName ? ' name' : ''}"><b>${val}</b>${unit}</span>${v.viz ? VIZ[v.viz.type](v.viz) : ''}<span class="ln">${esc(lineOf(v, today))}</span>${v.id === 'safety' ? `<span class="ln purse">${esc(purse(v))}</span>` : ''}${date}`;
}

/* ---------- around the widgets: the brief, the flags, the streaks ---------- */
const CLAUSE = {
  weight: x => t(x.n ? 'b.weightWeek' : 'b.weight', { ...x, v: nf(x.v, 1), d: x.n && signed(x.d) }),
  arena: x => t(x.n ? 'b.arenaOf' : 'b.arena', { ...x, dom: t('dom.' + x.dom) }),
  safety: x => t(x.top ? 'b.safetyTop' : !x.rung ? 'b.safety' : !x.n ? 'b.safetyNext' : x.n === 1 ? 'b.safetyIn1' : 'b.safetyIn', { ...x, rung: x.rung && t('rung.' + x.rung), a: x.rung && money(x.a, x.cur), put: x.put && money(x.put, x.cur) }),
  sleep: x => t(x.out === undefined ? 'b.sleep' : 'b.sleepOut', { a: dur(x.a), out: x.out !== undefined && hourOf(x.out) })
};
const FLAG = {
  weight: (x, today) => t('f.weight', { ...x, d: signed(x.d), p: signed(x.p), day: dayText(x.day, today) }),
  sleep: (x, today) => t('f.sleep', { ...x, need: dur(x.need), day: dayText(x.day, today) }),
  saving: x => t('f.saving', { a: money(x.a, x.cur), m: money(x.m, x.cur), from: monthText(x.from, 'short'), to: monthText(x.to, 'short') })
};
/* last night says so in its own words; every other clause is followed by its date. Numbers stay with their unit at the end of a line */
const dated = (c, today) => freshText(c.fresh.what === 'month' && c.fresh.day ? { ...c.fresh, what: 'saved', ago: Math.max(0, ageDays(c.fresh.day, today)) } : c.fresh, today), tied = s => s.replace(/([~\d]) (?=[a-z])/g, '$1\u00a0');
const strip = (list, today) => !list.length ? '' : `<section class="brief" aria-label="${t('brief')}"><p>${list.map(c => `<span>${esc(tied(CLAUSE[c.id](c.x)))}${c.id === 'sleep' ? '' : ` <small>(${esc(dated(c, today))})</small>`}</span>`).join('\u00a0<i>·</i> ')}</p></section>`;
const flagged = (list, today) => !list.length ? '' : `<ul class="flags" aria-label="${t('flags')}">${list.map(f => `<li><a href="../${f.app}/">${esc(FLAG[f.id](f.x, today))}</a></li>`).join('')}</ul>`;
function until(s, today) {
  const at = 'month' in s ? s.month : s.day; if (!at) return t('to.never'); const day = 'month' in s ? monthText(at, 'short') : dayText(at, today); if (!s.n) return t('to.last', { day });
  if ('month' in s) return t('to.month', { day }); const ago = ageDays(at, today); return t(ago <= 0 ? 'to.today' : ago === 1 ? 'to.yesterday' : 'to.on', { day });
}
const rowOf = (list, today) => !list.length ? '' : `<section class="streaks"><h2>${t('streaks')}</h2><ul>${list.map(s => `<li><a href="${esc(s.href)}"><b>${nf(s.n)}</b><span class="what">${esc(t(`s.${s.id}${s.n === 1 ? '1' : ''}`))}</span><span class="to">${esc(until(s, today))}</span></a></li>`).join('')}</ul></section>`;

/* ---------- the personal part of the page: empty in every phase but 'in' ---------- */
export const ORDER = ['night', 'weight', 'fat', 'arena', 'safety', 'ladder', 'scent'];
const note = (h, p, btn = '') => `<div class="note"><h2>${h}</h2><p>${p}</p>${btn}</div>`, again = () => `<button class="btn" data-act="refresh">${t('refresh')}</button>`;
/* opened without a connection: nothing was read in this session and no figure is kept on the device, so the page is the signed-out one,
   sign-in and discoveries, with a word about why */
export const cold = s => s.phase === 'unsure' || (s.phase === 'in' && !s.rows && s.offline);
export function panel(s, views, today, items = []) {
  if (s.phase !== 'in' || !s.uid || cold(s)) return '';
  if (!s.rows) { if (s.trouble) return note(t('trouble'), t('troubleLead'), again()); return skeleton(); }
  if (!Object.keys(s.rows).length) return note(t('emptyHead'), t('emptyLead', { e: `<b>${esc(s.email || '?')}</b>` })); if (!views) return skeleton();
  const list = ORDER.map(id => views.find(v => v.id === id)).filter(Boolean), band = s.offline ? t('offBand', { t: clock(s.at) }) : s.trouble ? t('troubleBand', { t: clock(s.at) }) : '';
  const x = around(items);
  return `${band ? `<p class="alert" role="status">${icon('old')}<span>${esc(band)}</span></p>` : ''}${strip(x.brief, today)}${flagged(x.flags, today)}<div class="deck${band ? ' held' : ''}">${list.map(v => cell(v, today)).join('')}</div>${rowOf(x.streaks, today)}`;
}
const skeleton = () => `<div class="deck wait" aria-busy="true"><p class="sr">${t('reading')}</p>${ORDER.map(id => `<div class="cell ghost w-${id}"><span class="nm">${t('w.' + id)}</span><span class="fig"><b></b></span><span class="ln"></span></div>`).join('')}</div>`;
/* the small button that says when the figures were read, and reads them again */
export const chip = s => s.phase !== 'in' || cold(s) ? '' : s.busy && !s.at ? t('reading') : s.offline ? t('offlineAt', { t: clock(s.at) }) : s.trouble ? (s.at ? t('troubleAt', { t: clock(s.at) }) : t('trouble')) : s.at ? t('readAt', { t: clock(s.at) }) : t('reading');

/* ---------- the public part ---------- */
/* the dates ahead: no figure of anybody's, so they show signed out too; nothing ahead, nothing drawn */
export function countdowns(now) {
  const list = ahead(now); if (!list.length) return '';
  return `<ul aria-label="${t('dates')}">${list.map(d => { const day = d.month ? monthText(d.day.slice(0, 7), 'short') : dayText(d.day, ' '); return `<li${d.n ? '' : ' class="on"'}><b>${esc(d.n === 0 ? t('isToday') : d.n === 1 ? t('inDay') : t('inDays', { n: nf(d.n) }))}</b><span>${t('cd.' + d.id)}</span><small>${esc(d.at ? t('atHour', { day, at: d.at }) : day)}</small></li>`; }).join('')}</ul>`;
}
export const grid = apps => apps.length ? `<ul>${apps.map((a, i) => `<li><a href="${esc(a.href)}"${a.away ? ' target="_blank" rel="noopener"' : ''}><span class="ic"${a.paint ? ` data-paint="${esc(a.paint)}"` : ''}>${a.icon ? `<img src="${esc(a.icon)}" alt="" width="60" height="60" loading="lazy" decoding="async">` : esc(a.letter)}</span><span class="an">${esc(a.name)}</span>${a.away ? `<span class="sr">(${t('newTab')})</span>` : ''}</a></li>`).join('')}</ul>` : `<p class="miss">${t('noApps')}</p>`;
const popText = ([n, y]) => { const big = n >= 1e6; return t(big ? 'people' : 'peopleFew', { n: big ? new Intl.NumberFormat(locale(), { notation: 'compact', compactDisplay: 'long', maximumSignificantDigits: 3 }).format(n) : nf(n), y }); };
export function lorePick(c) {
  if (!c) return miss('Firmament'); return `<a class="pick lore ${c.kind}" href="${esc(c.href)}"><span class="mk">${icon(c.kind === 'creature' ? 'gem' : 'star')}</span><span class="tx"><span class="src">Firmament, ${t(c.kind).toLowerCase()}</span><b>${esc(say(c.name))}</b><span class="ln">${esc(say(c.of))}</span><span class="ln soft">${esc(say(c.line))}${c.flag ? `. ${t('colonial')}` : ''}</span></span>${icon('go', 'go')}</a>`;
}
export function countryPick(c) {
  if (!c) return miss('Méridien'); const cap = c.cap.map(x => say(x)).join(', ');
  return `<a class="pick land" href="${esc(c.href)}"><span class="mk"><span class="fl" data-flag="${c.flag ?? ''}"></span></span><span class="tx"><span class="src">Méridien, ${t('country').toLowerCase()}</span><b>${esc(say(c.name))}</b>${cap ? `<span class="ln">${esc(t(c.cap.length > 1 ? 'capitals' : 'capital', { c: cap }))}</span>` : ''}${c.pop ? `<span class="ln soft">${esc(popText(c.pop))}</span>` : ''}</span>${icon('go', 'go')}</a>`;
}
const miss = app => `<div class="pick missing"><span class="mk"></span><span class="tx"><span class="src">${app}</span><span class="ln">${t('noPick')}</span></span></div>`;
export const longDate = (now, w = 'long') => { const s = now.toLocaleDateString(locale(), { weekday: w, day: 'numeric', month: w }); return li() ? s : s.replace(',', ''); };
