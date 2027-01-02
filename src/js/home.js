/* ───────────── This weekend: up to three picks above the list ─────────────
   Plain arithmetic, shown on every card. Each input can only earn points; one that is missing earns nothing, is left out of the reasons
   and is named. Hikes with the fewest things against them come first, then the most points, one hike per area. */
const WEIGHT = { wx: 40, drive: 20, light: 10, snow: 10, season: 5, dog: 5, todo: 5, wish: 5 };   // adds up to 100
const WX_MAX_AGE = 48, SNOW_MAX_AGE = 72;   // hours; an older forecast is not counted
const Weekend = {
  iso: d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10),
  /* The days to choose for: the coming Saturday and Sunday, what is left of a weekend that has begun, or today. */
  days(now = new Date(), mode = 'weekend') {
    const plus = n => { const d = new Date(now); d.setDate(d.getDate() + n); return this.iso(d); }, wd = now.getDay();
    if (mode === 'today') return [plus(0)];
    if (wd === 6) return [plus(0), plus(1)];
    if (wd === 0 && now.getHours() < 15) return [plus(0)];
    return [plus(6 - wd), plus(7 - wd)];
  },
  context(now = new Date()) {
    const d = S.home, def = DEFAULTS.home;
    return { now, today: this.iso(now), wx: WX, snow: SNOW, dm: doneMap(), home: d.name || 'home', homeDefault: d.lat === def.lat && d.lon === def.lon };
  },

  /* One hike on one day. work: [what, points, of how many, where the input comes from]. */
  assess(h, iso, C) {
    const why = [], blockers = [], unknown = [], notes = [], work = []; let pts = 0, max = 0;
    const count = (k, share, label, src) => { const p = Math.round(WEIGHT[k] * clamp(share, 0, 1) * 10) / 10; pts += p; max += WEIGHT[k]; work.push({ k, label, pts: p, max: WEIGHT[k], src }); };
    const skip = (k, label) => work.push({ k, label, pts: null, max: WEIGHT[k], src: '' });
    const hours = ts => (C.now.getTime() - ts) / 36e5;

    /* weather at the top */
    { const w = C.wx && C.wx.by ? C.wx.by[h.id] : null, i = C.wx && C.wx.days ? C.wx.days.indexOf(iso) : -1, p = dayParts(w, i); let miss = '';
      if (!w) miss = 'no forecast'; else if (i < 0) miss = 'the forecast does not reach this day'; else if (hours(C.wx.ts) > WX_MAX_AGE) miss = 'the last forecast is too old (' + stampTime(C.wx.ts) + ')'; else if (p.score == null) miss = 'the forecast has no ' + p.missing.join(', ');
      if (miss) { unknown.push('Weather: ' + miss); skip('wx', 'Weather: ' + miss); }
      else {
        const src = 'Open-Meteo, forecast of ' + stampTime(C.wx.ts), say = `Weather at the top ${p.score} of 100: ${wmo(w.code[i])[1].toLowerCase()}, ${deg(w.tx[i])}, ${Math.round(w.pp[i])} % chance of rain or snow`;
        if (p.score < 35) blockers.push(say); else why.push(say);
        count('wx', p.score / 100, `Day score ${p.score}${p.parts.length ? ' (100' + p.parts.map(x => ` − ${Math.round(-x[1])} ${x[0]}`).join('') + ')' : ''}`, src);
      } }

    /* the drive */
    const known = DRIVE[h.id] != null, min = driveMin(h);
    if (isFinite(min)) {
      why.push(`${fmtDur(min)} drive from ${C.home}${known ? '' : ' (only an estimate)'}`);
      count('drive', 1 - (min - 30) / 210, `${fmtDur(min)} drive: all points up to 30 min, none from 4 h`, known ? 'OSRM' + (driveTs ? ', ' + stampTime(driveTs) : ', date not kept') : 'estimated from the distance in a straight line');
    } else { unknown.push('Drive time'); skip('drive', 'No drive time'); }

    /* daylight, at your own pace */
    { const need = yourTime(h), sun = sunTimes(iso, h.start[0], h.start[1]);
      if (!(h.km > 0) || !(need > 0) || !sun) { unknown.push('Walking time, so no latest start'); skip('light', 'No distance or climb to work the time out from'); }
      else {
        const last = sun.set - DAY_MARGIN - need, nowMin = C.now.getHours() * 60 + C.now.getMinutes(), first = iso === C.today ? Math.max(sun.rise, nowMin + min) : sun.rise, slack = last - first;
        if (last < sun.rise) blockers.push(`Not enough daylight: ${fmtDur(need)} of walking, sunrise ${hhmm(sun.rise)}, sunset ${hhmm(sun.set)}`);
        else if (slack < 0) blockers.push(`Too late for today: you would have to leave the car by ${hhmm(last)}`);
        else why.push(`Leave the car by ${hhmm(last)} to be back an hour before sunset (${hhmm(sun.set)})`);
        count('light', slack / 240, `${slack < 0 ? 'No time' : fmtDur(slack)} to spare for ${fmtDur(need)} of walking: all points from 4 h`, 'sun times calculated for the start, your pace ' + pace().f.toFixed(2) + '×');
      } }

    /* snow lying at the top */
    { const cm = C.snow && C.snow.by ? C.snow.by[h.id] : null;
      if (cm == null || hours(C.snow.ts) > SNOW_MAX_AGE) { unknown.push('Snow at the top'); skip('snow', cm == null ? 'No snow estimate' : 'The last snow estimate is too old (' + stampTime(C.snow.ts) + ')'); }
      else {
        if (cm >= SNOW_MIN) blockers.push(`About ${cm} cm of snow at the top (model estimate)`); else why.push('No snow at the top (model estimate)');
        count('snow', cm < SNOW_MIN ? 1 : 0, cm >= SNOW_MIN ? `${cm} cm of snow` : `Less than ${SNOW_MIN} cm of snow`, 'Open-Meteo snow model, as of ' + stampTime(C.snow.ts));
      } }

    /* season */
    if (!h.seasonGiven) { unknown.push('Season'); skip('season', 'No season noted'); }
    else {
      const ok = inSeason(h, +iso.slice(5, 7)); if (ok) why.push(`In season (${seasonText(h).toLowerCase() === 'all year' ? 'all year' : seasonText(h)})`); else blockers.push(`Out of season (usually ${seasonText(h)}): huts and lifts may be closed`);
      count('season', ok ? 1 : 0, ok ? 'In season' : 'Out of season', h.custom ? 'your hike' : 'catalogue');
    }

    /* the dog: the verdict always, points only if one is on the rope */
    { const st = dogStatus(h), from = h.custom || h.edited ? 'your note' : h.d.src === 'rule' ? 'published rule' : 'general guidance, no published rule', leash = h.d.r === 'leash' && st.s !== 'no' ? ', on a leash' : '', named = !!dogName();
      if (st.s === 'unknown') { unknown.push('Dog rule'); if (named) skip('dog', 'Dog rule not known'); }
      else {
        if (st.s === 'no' && named) blockers.push(`${st.label} (${from})`); else why.push(`${st.label}${leash} (${from})`);
        if (named) count('dog', st.s === 'good' ? 1 : st.s === 'care' ? .4 : 0, st.label, from);
      } }

    /* yours */
    { const d = C.dm[h.id]; count('todo', d ? 0 : 1, d ? 'Already done' : 'Not done yet', 'your logbook'); }
    { const w = isWish(h.id); if (w) why.push('On your bucket list'); count('wish', w ? 1 : 0, w ? 'On your bucket list' : 'Not on your bucket list', 'your bucket list'); }

    /* said, not scored */
    if (h.ex == null) unknown.push('Exposure'); else notes.push(EXPOSURE[h.ex] + (h.exn ? ': ' + h.exn : ''));
    { const c = (h.pk || [])[0];
      if (!c) unknown.push('Parking: no car park researched');
      else {
        const t = (c.f || '') + ' ' + (c.x || ''), books = /\b(book|booking|reserv)/i.test(t);
        if (books) notes.push('Parking, read before you go: ' + (c.x || c.f));
        const gaps = [c.f ? '' : 'fee', books ? '' : 'whether it must be booked'].filter(Boolean); if (gaps.length) unknown.push('Parking: ' + gaps.join(', '));
      } }
    if (!h.custom && !h.ck) unknown.push('Figures not re-checked');
    return { h, iso, pts: Math.round(pts), max, why, blockers, unknown, notes, work };
  },
  better: (a, b) => a.blockers.length - b.blockers.length || b.pts - a.pts || a.h.n.localeCompare(b.h.n) || a.iso.localeCompare(b.iso),
  picks(list, days, C, n = 3) {
    const best = list.map(h => days.map(d => this.assess(h, d, C)).sort(this.better)[0]).sort(this.better), out = [], areas = new Set();
    for (const p of best) { if (areas.has(p.h.ar)) continue; areas.add(p.h.ar); out.push(p); if (out.length === n) break; }
    return out;
  },

  /* ── On the page ── */
  mode: 'weekend', open: new Set(), wxState: 'loading', waited: false,
  card(p) {
    const h = p.h, day = (p.iso === todayISO() ? 'Today, ' : '') + fmtDate(p.iso, { wd: true }), left = p.work.filter(w => w.pts == null);
    return `<li class="pick" data-id="${esc(h.id)}" data-day="${p.iso}">${Media.thumb(h)}
      <div class="pick-body">
        <div class="pick-top"><span>${day}</span><span class="pick-pts" title="Points earned out of 100">${p.pts} points</span></div>
        <button type="button" class="pick-name">${esc(h.n)}</button>
        <div class="row-meta"><span><i class="gdot g-${h.g}"></i>${GL[h.g]}</span><span>${fmtKm(h.km)}</span><span>↑ ${fmtM(h.up)}</span><span>${fmtDur(yourTime(h))}</span></div>
      </div>
      <div class="pick-why">
        ${p.blockers.length ? `<p class="pick-no"><b>Against it:</b> ${esc(p.blockers.join(' · '))}</p>` : ''}
        <p><b>Why:</b> ${esc(p.why.join(' · '))}</p>
        ${p.notes.length ? `<p>${esc(p.notes.join(' · '))}</p>` : ''}
        ${p.unknown.length ? `<p class="pick-unk"><b>Not known:</b> ${esc(p.unknown.join(' · '))}</p>` : ''}
        <details${this.open.has(h.id) ? ' open' : ''}><summary>How the ${p.pts} points add up</summary>
          <table><tbody>${p.work.map(w => `<tr${w.pts == null ? ' class="out"' : ''}><td>${esc(w.label)}${w.src ? `<small>${esc(w.src)}</small>` : ''}</td><td>${w.pts == null ? 'not counted' : `${w.pts} of ${w.max}`}</td></tr>`).join('')}</tbody></table>
          <p class="muted">${left.length ? `${left.reduce((t, w) => t + w.max, 0)} of the 100 points could not be counted and earn nothing. ` : ''}${dogName() ? '' : 'No dog is named in Settings, so its 5 points are not in play. '}Hikes with the fewest things against them come first, then the most points, one per area.</p></details>
      </div></li>`;
  },
  html(now = new Date()) {
    const C = this.context(now), wd = now.getDay(), mid = wd >= 1 && wd <= 5; if (!mid && this.mode === 'today') this.mode = 'weekend';
    const days = this.days(now, this.mode), D = days.map(d => fmtDate(d, { wd: true })).join(' and '), says = [];
    const has = C.wx && days.some(d => C.wx.days.includes(d)), old = C.wx && (now - C.wx.ts) / 36e5 > WX_MAX_AGE;
    if (!has || old) says.push(this.wxState === 'loading' ? 'The forecast is still loading; these picks do without it for now.' : `Weather unavailable${old ? ` (the last forecast is from ${stampTime(C.wx.ts)})` : ''}: picked from the other inputs only.`);
    else says.push(`Forecast of ${stampTime(C.wx.ts)}, Open-Meteo.`);
    if (C.homeDefault) says.push(`Drives start in ${C.home}, the home base the app comes with. Set yours in Settings.`);
    const P = this.picks(HK, days, C);
    return `<div class="home-head"><h2>${this.mode === 'today' ? 'Today' : 'This weekend'}<small>${D}</small></h2>${mid ? `<div class="seg" role="group" aria-label="Pick for"><button type="button" data-m="weekend" aria-pressed="${this.mode === 'weekend'}">Weekend</button><button type="button" data-m="today" aria-pressed="${this.mode === 'today'}">Today</button></div>` : ''}<button type="button" class="btn ghost small" id="homeAll">All hikes</button></div>
      <p class="muted home-say">${esc(says.join(' '))}</p><ol class="picks">${P.map(p => this.card(p)).join('')}</ol>`;
  },
  render() {
    const box = $('#home'); if (!box) return;
    box.hidden = !!(UI.state.q || '').trim(); if (box.hidden) return;   // while searching, the results come first
    if (!WX && this.wxState === 'loading' && !this.waited) { box.innerHTML = `<div class="home-head"><h2>This weekend</h2></div><p class="muted home-say">Waiting for the forecast…</p><ol class="picks" aria-hidden="true">${'<li class="pick wait"></li>'.repeat(3)}</ol>`; return; }
    box.innerHTML = this.html();
    this.bind(box);
  },
  bind(box) {
    $('#homeAll').onclick = () => { UI.toList(true); const r = $('#hikeList .hike-row'); if (r) r.focus({ preventScroll: true }); };
    box.querySelectorAll('[data-m]').forEach(b => b.onclick = () => { this.mode = b.dataset.m; this.render(); box.querySelector(`[data-m="${this.mode}"]`)?.focus(); });
    box.querySelectorAll('.pick').forEach(li => {
      const id = li.dataset.id, go = () => UI.openHike(id, { day: li.dataset.day });
      li.querySelector('.pick-name').onclick = e => { e.stopPropagation(); go(); };
      li.querySelector('.thumb').onclick = go;
      li.querySelector('details').ontoggle = e => { e.target.open ? this.open.add(id) : this.open.delete(id); };
    });
    UI.markLast(box);
  }
};
