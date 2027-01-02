/* ───────────── Dialogs ───────────── */
const Dlg = {
  open({ title, body, foot, onOpen, onSubmit }) {
    const d = $('#dlg'), f = $('#dlgForm');
    if (d.open) d.close();
    f.innerHTML = `<div class="dlg-head"><h2 id="dlgTitle">${esc(title)}</h2><button type="button" class="icon-btn" data-close aria-label="Close">${ic('i-close')}</button></div><div class="dlg-body">${body}</div><div class="dlg-foot">${foot}</div>`;
    f.onsubmit = e => { e.preventDefault(); if (onSubmit && onSubmit(f) === false) return; d.close(); };
    f.querySelectorAll('[data-close]').forEach(b => b.onclick = () => d.close());
    d.showModal(); if (onOpen) onOpen(f);
  },
  confirmBtn(btn, label, action) { // two-tap confirmation, no browser dialogs
    btn.addEventListener('click', () => {
      if (btn.dataset.armed) { action(); return; }
      btn.dataset.armed = '1'; const old = btn.textContent; btn.textContent = label; btn.style.color = 'var(--bad)';
      setTimeout(() => { delete btn.dataset.armed; btn.textContent = old; btn.style.color = ''; }, 3500);
    });
  },
  hikeOptions(sel) {
    const by = {}; HK.forEach(h => (by[h.ar] = by[h.ar] || []).push(h));
    return Object.keys(by).sort().map(a => `<optgroup label="${esc(a)}">${by[a].sort((x, y) => x.n.localeCompare(y.n)).map(h => `<option value="${h.id}" ${h.id === sel ? 'selected' : ''}>${esc(h.n)}</option>`).join('')}</optgroup>`).join('');
  },
  log(h, logId, preset = {}) {
    const L = logId && ITEMS[logId] ? ITEMS[logId].d : null;
    const est = h ? yourTime(h) : 0, dur = preset.dur ?? L?.dur ?? est;
    let who = (L?.who || [0, 1]).slice(), rating = L?.rating || 0;
    const wkm = preset.km ?? L?.km ?? '', wup = preset.up ?? L?.up ?? '', wdn = preset.dn ?? L?.dn ?? '';
    let photos = (L?.photos || []).slice(), added = [], removed = [], saved = false, closed = false, busy = 0;
    this.open({
      title: logId ? 'Edit entry' : 'Mark as done',
      body: `${h ? `<div class="field">Hike<b style="font:500 18px var(--f-display);text-transform:none;letter-spacing:0;color:var(--ink)">${esc(h.n)}</b><input type="hidden" name="hike" value="${h.id}"></div>` : `<label class="field">Hike<select name="hike" required>${this.hikeOptions()}</select></label>`}
        <div class="row2"><label class="field">Date<input type="date" name="date" value="${preset.date || L?.date || todayISO()}" max="${todayISO()}" required></label>
        <div class="field">Time taken<div class="row2"><input type="number" name="hh" min="0" max="40" value="${Math.floor(dur / 60)}" aria-label="Hours"><input type="number" name="mm" min="0" max="59" step="1" value="${dur % 60}" aria-label="Minutes"></div><small>hours · minutes, breaks included</small></div></div>
        <div class="field">Who came<div class="who" id="fWho">${[0, 1].map(i => `<button type="button" data-i="${i}" aria-pressed="${who.includes(i)}">${esc(personName(i))}</button>`).join('')}</div></div>
        <label class="chk"><input type="checkbox" name="dog" ${(L ? L.dog : preset.dog) ? 'checked' : ''}> ${esc(dogName() || 'Our dog')} came along</label>
        <div class="field">How was it<div class="stars" id="fStars">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-v="${i}" class="${i <= rating ? 'on' : ''}" aria-label="${i} star${i > 1 ? 's' : ''}">${ic('i-star')}</button>`).join('')}</div></div>
        <details class="watch" ${wkm ? 'open' : ''}><summary>From your watch or app <small>optional, makes the log and your pace exact</small></summary>
          <div class="row3"><label class="field">Distance km<input name="wkm" type="number" step="0.01" min="0" inputmode="decimal" value="${wkm}"></label><label class="field">Ascent m<input name="wup" type="number" step="1" min="0" inputmode="numeric" value="${wup}"></label><label class="field">Descent m<input name="wdn" type="number" step="1" min="0" inputmode="numeric" value="${wdn}" placeholder="same"></label></div>
          <div class="watch-row"><button type="button" class="btn ghost small" id="wShot">${ic('i-camera')}Read a screenshot</button><span class="muted" id="wMsg">${preset.km ? 'Filled in from your GPX.' : 'Apple Watch, Garmin, Komoot or Strava summary. Read on this device.'}</span></div>
          <input type="file" id="wFile" accept="image/*" hidden>
          ${h && h.custom ? `<label class="chk"><input type="checkbox" name="wUpd" ${h.auto !== false ? 'checked' : ''}> Use these numbers for the hike as well</label>` : ''}
        </details>
        <div class="field">Photos<div class="ph-edit" id="fPh"></div><small class="muted" id="fPhMsg">${photos.length ? '' : 'As many as you like. They are made smaller on this device first.'}</small><input type="file" id="fPhFile" accept="image/*" multiple hidden></div>
        <label class="field">Note<textarea name="note" placeholder="Conditions, the view, where we had lunch…">${esc(L?.note || '')}</textarea></label>
        ${(() => { try { const f = JSON.parse(localStorage.getItem('forge.v1')); return f && f.profile && f.profile.onboarded ? '<p class="muted small">Forge counts the hikes you log here in your maintenance calories.</p>' : ''; } catch (e) { return ''; } })()}`,
      foot: `${logId ? '<button type="button" class="btn ghost left" id="logDel">Delete entry</button>' : ''}<button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">Save</button>`,
      onOpen: f => {
        f.querySelectorAll('#fWho button').forEach(b => b.onclick = () => { const i = +b.dataset.i; who = who.includes(i) ? who.filter(x => x !== i) : [...who, i].sort(); b.setAttribute('aria-pressed', who.includes(i)); });
        f.querySelectorAll('#fStars button').forEach(b => b.onclick = () => { rating = +b.dataset.v === rating ? 0 : +b.dataset.v; f.querySelectorAll('#fStars button').forEach(x => x.classList.toggle('on', +x.dataset.v <= rating)); });
        const del = f.querySelector('#logDel');
        if (del) this.confirmBtn(del, 'Tap again to delete', () => { delItem(logId); Album.forget((L?.photos || []).map(p => p.id)); $('#dlg').close(); afterLog(); toast('Entry deleted'); });
        const box = f.querySelector('#fPh'), pmsg = f.querySelector('#fPhMsg'), pfile = f.querySelector('#fPhFile');
        const paintPh = () => {
          box.innerHTML = photos.map(p => `<div class="ph ph-e"><img data-ph="${p.id}" alt=""><button type="button" class="ph-rm" data-rm="${p.id}" aria-label="Remove this photo">${ic('i-close')}</button></div>`).join('') +
            `<button type="button" class="ph ph-add" id="fPhAdd">${ic('i-plus')}<span>${photos.length ? 'More' : 'Add photos'}</span></button>`;
          box.querySelectorAll('img[data-ph]').forEach(img => Album.load(img));
          box.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => {
            const id = b.dataset.rm; photos = photos.filter(p => p.id !== id);
            if (added.includes(id)) { added = added.filter(x => x !== id); Album.discard([id]); } else removed.push(id);
            paintPh();
          });
          box.querySelector('#fPhAdd').onclick = () => pfile.click();
        };
        const addFiles = async list => {
          list = list.filter(x => /^image\//.test(x.type) || /\.(jpe?g|png|heic|heif|webp)$/i.test(x.name || ''));
          if (!list.length) return;
          busy++; let ok = 0; const errs = [];
          for (const [i, file] of list.entries()) {
            pmsg.textContent = `Preparing ${list.length > 1 ? `photo ${i + 1} of ${list.length}` : 'the photo'}…`;
            try { const p = await Album.add(file); if (closed) { Album.discard([p.id]); continue; } photos.push(p); added.push(p.id); ok++; paintPh(); }
            catch (e) { errs.push(e.message || String(e)); }
          }
          busy--;
          let m = ok ? `${ok} photo${ok > 1 ? 's' : ''} added.` : '';
          if (!logId && !preset.date) {
            const ds = [...new Set(photos.map(p => p.t && p.t.slice(0, 10)).filter(Boolean))];
            if (ds.length === 1 && ds[0] <= todayISO() && f.date.value === todayISO() && ds[0] !== f.date.value) { f.date.value = ds[0]; m += ` Date set to ${fmtDate(ds[0], { wd: true, y: true })} from the photos.`; }
          }
          if (errs.length) m += ` ${errs.length} could not be added: ${errs[0]}`;
          pmsg.textContent = m.trim();
        };
        pfile.onchange = () => { const fl = [...pfile.files]; pfile.value = ''; addFiles(fl); };
        paintPh();
        if (preset.files) addFiles(preset.files);
        $('#dlg').addEventListener('close', () => { closed = true; if (!saved && added.length) Album.discard(added); }, { once: true });
        const msg = f.querySelector('#wMsg'), file = f.querySelector('#wFile');
        f.querySelector('#wShot').onclick = () => file.click();
        file.onchange = async () => {
          const img = file.files[0]; file.value = ''; if (!img) return;
          msg.textContent = 'Reading the screenshot…';
          try {
            const r = await Shot.read(img, pc => { msg.textContent = `Reading the screenshot… ${pc} %`; });
            if (r.km) f.wkm.value = r.km; if (r.up != null) f.wup.value = r.up; if (r.dn != null) f.wdn.value = r.dn;
            if (r.dur) { f.hh.value = Math.floor(r.dur / 60); f.mm.value = r.dur % 60; }
            const got = [r.km && fmtKm(r.km), r.up != null && '↑ ' + fmtM(r.up), r.dn != null && '↓ ' + fmtM(r.dn), r.dur && fmtDur(r.dur)].filter(Boolean);
            msg.textContent = got.length ? `Found ${got.join(', ')}. Check them before saving.` : 'No distance, climb or time found on that image. Type them in instead.';
          } catch (e) { msg.textContent = 'Could not read it (' + e.message + '). Type the numbers in instead.'; }
        };
      },
      onSubmit: f => {
        const fd = new FormData(f), hike = fd.get('hike');
        if (!who.length) { toast('Pick at least one of you'); return false; }
        if (busy) { toast('One moment, the photos are still being prepared'); return false; }
        const dur = (+fd.get('hh') || 0) * 60 + (+fd.get('mm') || 0);
        const data = { hike, date: fd.get('date'), dur: dur || null, who, dog: !!fd.get('dog'), rating, note: (fd.get('note') || '').trim() };
        const n = k => fd.get(k) === '' || fd.get(k) == null ? null : +fd.get(k);
        const km = n('wkm'), up = n('wup'), dn = n('wdn');
        if (km > 0) Object.assign(data, { km: Math.round(km * 100) / 100, up: up ?? null, dn: dn ?? up ?? null });
        if (photos.length) data.photos = photos;
        putItem(logId || 'log:' + uid(), 'log', data);
        saved = true;
        if (removed.length) Album.forget(removed);
        if (added.length) Album.upload();
        const hk = HBY[hike];
        if (fd.get('wUpd') && hk && hk.custom && km > 0) {
          saveHike(hk, { km: Math.round(km * 10) / 10, up: up ?? hk.up, dn: hk.ty === 'trav' ? (dn ?? hk.dn) : null, auto: false });
        }
        afterLog(); toast(logId ? 'Entry updated' : 'Logged. Well walked!');
      }
    });
  },
  addPhotos() {
    const L = logs();
    if (!L.length) { toast('Log the hike first; you can add its photos in the same step.', 3600); Dlg.log(null); return; }
    this.open({
      title: 'Add photos',
      body: `<label class="field">To which day<select name="lg">${L.map(l => `<option value="${l.id}">${fmtDate(l.date, { y: true })} · ${esc(HBY[l.hike].n)}${l.photos && l.photos.length ? ' (' + l.photos.length + ' photos)' : ''}</option>`).join('')}</select></label>
        <small class="muted">A hike that isn't in the logbook yet: Logbook → Log a hike, and add the photos there.</small>`,
      foot: `<button type="button" class="btn ghost" data-close>Cancel</button><button class="btn primary" type="submit">${ic('i-camera')}Choose photos</button>`,
      onSubmit: f => {
        const id = f.lg.value, inp = $('#filePhotos');
        inp.onchange = () => { const files = [...inp.files]; inp.value = ''; const it = ITEMS[id]; if (files.length && it && it.d) Dlg.log(HBY[it.d.hike], id, { files }); };
        inp.click();
      }
    });
  },
  hike(h, isNew = false, o = {}) {
    const tags = new Set(h.tg || []);
    const opt = (v, cur, lbl) => `<option value="${v}" ${String(v) === String(cur) ? 'selected' : ''}>${lbl}</option>`;
    this.open({
      title: o.builder ? (isNew ? 'Name your route' : 'Route details') : isNew ? 'New hike' : 'Edit hike',
      body: `${o.builder ? `<p class="b-dlgnote">Distance, climb and heights come from the traced line${h.auto ? '' : ' (the distance is the one you know)'}. Change any number to use your own.</p>` : ''}
        <label class="field">Name<input name="n" value="${esc(h.n || '')}" required placeholder="e.g. Herzogstand from Walchensee"></label>
        <div class="row2"><label class="field">Area<input name="ar" value="${esc(h.ar || '')}" list="areaList"></label><label class="field">Country<select name="c">${Object.entries(COUNTRIES).map(([k, v]) => opt(k, h.c, v)).join('')}</select></label></div>
        <datalist id="areaList">${[...new Set(HK.map(x => x.ar))].sort().map(a => `<option value="${esc(a)}">`).join('')}</datalist>
        ${o.why ? `<p class="b-dlgnote small">Suggested grade: <b>${GL[o.suggested]}</b>. ${esc(o.why)}</p>` : ''}
        <div class="row3"><label class="field">Difficulty<select name="g">${GRADES.map(g => opt(g, h.g, GL[g])).join('')}</select></label><label class="field">Scale<select name="sc">${['', ...Object.keys(SCALES)].map(s => opt(s, h.sc || '', s || '–')).join('')}</select></label><label class="field">Type<select name="ty">${Object.entries(TYPE_LABEL).map(([k, v]) => opt(k, h.ty, v)).join('')}</select></label></div>
        <div class="row3"><label class="field">Distance km<input name="km" type="number" step="0.1" min="0" value="${h.km || ''}" placeholder="auto"></label><label class="field">Ascent m<input name="up" type="number" step="10" min="0" value="${o.builder ? h.up : h.up || ''}" placeholder="auto"></label><label class="field">Descent m<input name="dn" type="number" step="10" min="0" value="${h.ty === 'trav' ? h.dn ?? '' : ''}" placeholder="same"></label></div>
        <div class="row2"><label class="field">Highest point m<input name="mx" type="number" step="10" value="${h.mx || ''}" placeholder="auto"></label><label class="field">Trailhead m<input name="lo" type="number" step="10" value="${h.lo || ''}" placeholder="auto"></label></div>
        <div class="row2"><label class="field">Season from<select name="s0">${MONTHS.map((m, i) => opt(i + 1, (h.ss || [1, 12])[0], m)).join('')}</select></label><label class="field">to<select name="s1">${MONTHS.map((m, i) => opt(i + 1, (h.ss || [1, 12])[1], m)).join('')}</select></label></div>
        <div class="field">Features<div class="seg-chips" id="eTags">${TAGS.map(([k, v]) => `<button type="button" data-v="${k}" aria-pressed="${tags.has(k)}">${v}</button>`).join('')}</div></div>
        <div class="row2"><label class="field">Dogs<select name="dr">${h.dogRule ? '' : opt('', '', 'Not known')}${opt('free', h.dogRule && h.d.r, 'Allowed')}${opt('leash', h.dogRule && h.d.r, 'Leash required')}${opt('banned', h.dogRule && h.d.r, 'Banned')}</select></label><label class="field">Terrain for the dog<select name="dt">${h.dogTerrain ? '' : opt('', '', 'Not known')}${opt('ok', h.dogTerrain && h.d.t, 'Fine')}${opt('care', h.dogTerrain && h.d.t, 'With care')}${opt('no', h.dogTerrain && h.d.t, 'Not suitable')}</select></label></div>
        <div class="row2"><label class="chk"><input type="checkbox" name="cow" ${h.d?.cow ? 'checked' : ''}> Cattle pastures</label><label class="chk"><input type="checkbox" name="h2o" ${h.d?.h2o ? 'checked' : ''}> Water on the way</label></div>
        <label class="field">Dog note<input name="dn2" value="${esc(h.d?.n || '')}"></label>
        <label class="field">Lift, boat or access note<input name="lf" value="${esc(h.lf || '')}"></label>
        <label class="field">Description<textarea name="b">${esc(h.b || '')}</textarea></label>
        <label class="field">Your links <small>one per line: photos, Komoot tour, blog…</small><textarea name="links">${esc((h.links || []).join('\n'))}</textarea></label>
        ${isNew || o.builder ? '' : '<button type="button" class="btn ghost" id="eRoute">' + ic('i-draw') + 'Edit the route on the map</button>'}`,
      foot: `${h.custom && !isNew && !o.builder ? '<button type="button" class="btn ghost left" id="eDel">Delete hike</button>' : h.edited && !o.builder ? '<button type="button" class="btn ghost left" id="eReset">Back to catalogue version</button>' : ''}<button type="button" class="btn ghost" data-close>${o.builder ? 'Back to the map' : 'Cancel'}</button><button class="btn primary" type="submit">${o.builder ? 'Save the hike' : 'Save'}</button>`,
      onOpen: f => {
        f.querySelectorAll('#eTags button').forEach(b => b.onclick = () => { const v = b.dataset.v; tags.has(v) ? tags.delete(v) : tags.add(v); b.setAttribute('aria-pressed', tags.has(v)); });
        const del = f.querySelector('#eDel'); if (del) this.confirmBtn(del, 'Tap again to delete', () => { delItem('hike:' + h.id); delItem('route:' + h.id); $('#dlg').close(); rebuildHikes(); UI.closeDetail(); UI.refresh(); toast('Hike deleted'); });
        const rs = f.querySelector('#eReset'); if (rs) this.confirmBtn(rs, 'Tap again to reset', () => { delItem('hike:' + h.id); $('#dlg').close(); rebuildHikes(); UI.refresh(); UI.openHike(h.id, { noFly: true }); toast('Back to the catalogue version'); });
        const er = f.querySelector('#eRoute'); if (er) er.onclick = () => { $('#dlg').close(); if (h.custom) Builder.start(HBY[h.id]); else Edit.start(HBY[h.id]); };
      },
      onSubmit: f => {
        const fd = new FormData(f), num = k => fd.get(k) === '' ? null : +fd.get(k);
        // numbers left as traced keep following the line; a changed number is yours and stays
        const auto = (!num('km') && !num('up')) || (!!h.auto && Math.abs((num('km') || 0) - (h.km || 0)) < 0.05 && Math.abs((num('up') || 0) - (h.up || 0)) < 5);
        const patch = {
          n: fd.get('n').trim(), ar: fd.get('ar').trim() || 'My hikes', c: fd.get('c'), g: fd.get('g'), sc: fd.get('sc'), ty: fd.get('ty'),
          km: num('km') || 0, up: num('up') || 0, dn: fd.get('ty') === 'trav' ? num('dn') : null, mx: num('mx') || 0, lo: num('lo') || 0,
          ss: [+fd.get('s0'), +fd.get('s1')], tg: [...tags],
          d: { ...(fd.get('dr') ? { r: fd.get('dr') } : {}), ...(fd.get('dt') ? { t: fd.get('dt') } : {}), cow: fd.get('cow') ? 1 : 0, h2o: fd.get('h2o') ? 1 : 0, n: fd.get('dn2').trim(), src: h.d?.src === 'rule' && fd.get('dr') === h.d.r ? 'rule' : 'gen' },
          lf: fd.get('lf').trim(), b: fd.get('b').trim(), links: fd.get('links').split('\n').map(s => s.trim()).filter(s => /^https?:\/\//.test(s))
        };
        if (!patch.rg && !HIKES.some(b => b.id === h.id)) patch.rg = h.rg || '';
        if (h.custom || isNew) {
          Object.assign(patch, { auto, p: h.p, hi: h.hi ?? h.p.length - 1 });
          for (const k of ['sn', 'fn', 'tp', 'free']) patch[k] = h[k] ?? null;
        }
        const target = isNew ? Object.assign({}, h, patch) : h;
        saveHike(target, patch);
        const nh = HBY[h.id];
        if (o.route && nh && nh.ty === h.ty) {
          // the builder already traced this exact line: keep it instead of tracing again
          putItem('route:' + h.id, 'route', { c: o.route.c, wk: Routes.key(nh), src: o.route.src, snapped: false, ...lineStats(o.route.c), ts: Date.now() });
        } else if (isNew || auto || o.route) Routes.get(nh, true).then(() => { rebuildHikes(); UI.refresh(); if (UI.detailId === h.id) UI.openHike(h.id, { noFly: true }); });
        if (o.builder && Builder.on) Builder.done();
        UI.refresh();
        UI.openHike(h.id, { noFly: !isNew && !o.builder });
        toast(o.builder ? (isNew ? 'Route saved to your hikes' : 'Route updated') : isNew ? 'Hike added' : 'Saved');
      }
    });
  },
  /* First visit on a device: names stay on the device, never in the published catalogue. */
  welcome() {
    this.open({
      title: 'Welcome to Cordée',
      body: `<p style="margin:0 0 12px">A map of mountain and lake hikes in Bavaria, Austria, Switzerland and the Dolomites, with the weather for each one and a shared logbook. Who's on the rope?</p>
        <div class="row2"><label class="field">First name<input name="n0" autocomplete="given-name" required></label><label class="field">Second name<input name="n1"></label></div>
        <label class="field">Dog's name <small>optional, add it later in Settings</small><input name="dog" value="${esc(S.dogName)}"></label>
        <small class="muted">Home base for drive times: ${esc(S.home.name)}. You can change it, the pace and the map style in Settings.</small>`,
      foot: `${Sync.shared() ? '<button type="button" class="btn ghost" id="wSync">Already set up? Sign in</button>' : '<button type="button" class="btn ghost" data-close>Later</button>'}<button class="btn primary" type="submit">Start</button>`,
      onOpen: f => {
        LS.set('welcomed', 1); setTimeout(() => f.n0.focus(), 50);
        const w = $('#wSync'); if (w) w.onclick = () => { $('#dlg').close(); Cloud.dialog(() => Sync.run(true)); };
      },
      onSubmit: f => {
        S.names = [f.n0.value.trim(), f.n1.value.trim()]; S.dogName = f.dog.value.trim();
        saveSettings(); brandLine(); shareSettings(); UI.syncFind(); UI.refresh(); if (UI.state.tab === 'log') UI.renderLog();
      }
    });
  },
  /* Ask for a hike: one line for data/requests.md, the wish list. Nothing is promised about when. */
  ask(prefill = '') {
    const line = (what, note) => `- [ ] ${what.trim() || '…'}${note.trim() ? ' — ' + note.trim() : ''} (asked${hasNames() ? ' by ' + personName(0) : ''} on ${fmtDate(todayISO(), { y: true })})`;
    const editUrl = repoUrl('/edit/main/data/requests.md');
    this.open({
      title: 'Ask for a hike',
      body: `<label class="field">Hike, lake, summit or hut<input name="what" value="${esc(prefill)}" placeholder="e.g. Schrecksee from Hinterstein" required></label>
        <label class="field">Anything specific <small>optional</small><input name="note" placeholder="a start point, a variant, good with the dog…"></label>
        <div class="field">Line for the wish list<div class="ask-line" id="askLine"></div></div>
        <ol class="steps"><li>Copy the line.</li><li>Open the wish list on GitHub (signed in) and paste it under <b>Waiting</b>.</li><li>Press <b>Commit changes</b>. It then waits on the list until somebody researches it. Nothing happens by itself, and there is no fixed day.</li></ol>`,
      foot: `<button type="button" class="btn ghost" id="askCopy">Copy the line</button><a class="btn primary" id="askOpen" href="${esc(editUrl)}" target="_blank" rel="noopener">Open the wish list</a>`,
      onOpen: f => {
        const upd = () => { $('#askLine').textContent = line(f.what.value, f.note.value); };
        f.what.oninput = upd; f.note.oninput = upd; upd();
        const copy = async () => {
          const t = line(f.what.value, f.note.value);
          try { await navigator.clipboard.writeText(t); toast('Copied. Paste it under “Waiting”.'); }
          catch (e) { const r = document.createRange(); r.selectNodeContents($('#askLine')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Selected, copy it with ⌘C'); }
        };
        $('#askCopy').onclick = copy;
        $('#askOpen').onclick = () => { if (f.what.value.trim()) copy(); };
        if (!prefill) setTimeout(() => f.what.focus(), 50);
      },
      onSubmit: () => false
    });
  },
  settings() {
    const sql = SYNC_SQL, sg = S.sync, cat = Freshness.info(HIKES);
    this.open({
      title: 'Settings',
      body: `<div class="set-sec" style="border:0;padding:0"><h3>The two of you</h3><div class="row2"><label class="field">First name<input name="n0" value="${esc(S.names[0])}" placeholder="Hiker 1"></label><label class="field">Second name<input name="n1" value="${esc(S.names[1])}" placeholder="Hiker 2"></label></div></div>
        <div class="set-sec"><h3>Dog</h3><div class="row2"><label class="field">Name<input name="dog" value="${esc(S.dogName)}" placeholder="When you know it"></label><label class="field">Size<select name="dogSize">${['small', 'medium', 'large'].map(s => `<option ${S.dogSize === s ? 'selected' : ''}>${s}</option>`).join('')}</select></label></div><small class="muted">Ladders, chains and scrambles count as not suitable for any dog.</small></div>
        <div class="set-sec"><h3>Home base</h3><div class="home-row"><label class="field">Name<input name="hn" value="${esc(S.home.name)}"></label><button type="button" class="btn ghost" id="sPickHome">${ic('i-home')}Pick home on the map</button></div><small class="muted">Drive times start here.</small></div>
        <div class="set-sec"><h3>Pace and theme</h3><div class="row2"><label class="field">Pace<select name="pm"><option value="auto" ${S.pace.mode === 'auto' ? 'selected' : ''}>Learn from our logged times</option><option value="manual" ${S.pace.mode === 'manual' ? 'selected' : ''}>Fixed factor</option></select></label><label class="field">Theme<select name="theme">${[['system', 'Follow the device'], ['light', 'Light'], ['dark', 'Dark']].map(([v, l]) => `<option value="${v}" ${S.theme === v ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div></div>
        <div class="set-sec"><h3>Sync</h3><div class="sync-row"><span id="syncLine">${esc(Sync.msg || (Sync.configured() ? 'Not signed in' : 'Not set up'))}</span><button type="button" class="btn ghost small" id="sSyncGo">Sign-in and sync</button></div></div>
        <details class="set-sec set-more"><summary><h3>How difficulty is graded</h3></summary><div class="tablewrap"><table class="grade-table"><thead><tr><th>Cordée</th><th>Switzerland (SAC)</th><th>Austria / Bavaria</th><th>Italy (CAI)</th></tr></thead><tbody>
          <tr><td><span class="gchip g-easy">Easy</span></td><td>T1 · yellow trail</td><td>valley and blue trails</td><td>T</td></tr>
          <tr><td><span class="gchip g-moderate">Moderate</span></td><td>T2 · red-white</td><td>red mountain trails</td><td>E</td></tr>
          <tr><td><span class="gchip g-hard">Hard</span></td><td>T3 · red-white, demanding</td><td>red to black, sure-footed</td><td>EE</td></tr>
          <tr><td><span class="gchip g-expert">Expert</span></td><td>T4–T6 · blue-white</td><td>black, alpine routes</td><td>EE+ / EEA (via ferrata)</td></tr></tbody></table></div>
          <small class="muted">Graded by the hardest section. The country columns are an approximate match, not an official equivalence. Distance and climbing show up separately as time.</small></details>
        <details class="set-sec set-more" id="sAdv"><summary><h3>Advanced</h3><small class="muted">Coordinates, pace factor, map, sync, backup, data sources</small></summary>
        <div class="set-sec"><h3>Home base, exact position</h3><div class="row2"><label class="field">Latitude<input name="hlat" type="number" step="0.0001" value="${S.home.lat}"></label><label class="field">Longitude<input name="hlon" type="number" step="0.0001" value="${S.home.lon}"></label></div></div>
        <div class="set-sec"><h3>Pace factor</h3><label class="field">Used with “Fixed factor” <small>1.00 = signposted time</small><input name="pf" type="number" min="0.5" max="1.5" step="0.01" value="${S.pace.manual}"></label></div>
        <div class="set-sec"><h3>Map</h3><label class="field">Terrain exaggeration <small>${S.exag.toFixed(2)}×</small><input name="exag" type="range" min="1" max="2" step="0.05" value="${S.exag}"></label>
        <label class="chk"><input type="checkbox" name="autoTrace" ${S.autoTrace ? 'checked' : ''}> Trace all hike routes in the background (once, then cached)</label></div>
        ${Sync.shared() ? `<div class="set-sec"><h3>Sync between your devices</h3>
          <small class="muted">Sign in once on each device with your shared account. The logbook, bucket list, your names, the dog and the home base then stay the same everywhere, automatically.</small>
          <input type="hidden" name="su" value=""><input type="hidden" name="sk" value="">
          <div class="row2"><label class="field">Email<input name="se" type="email" value="${esc(S.sync.email)}" autocomplete="username"></label><label class="field">Password<input name="sp" type="password" autocomplete="current-password"></label></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn ghost small" id="sConnect">Sign in</button><button type="button" class="btn ghost small" id="sNow">Sync now</button><button type="button" class="btn ghost small" id="sOut">Sign out</button><span class="muted" id="syncStatus">${esc(Sync.msg || '')}</span></div></div>` : `<div class="set-sec"><h3>Sync between your devices</h3>
          <small class="muted">Without sync, each device keeps its own logbook. To share one logbook: create a free Supabase project, run the SQL below in its SQL editor, add one user under Authentication (tick “Auto confirm”), then enter the details here on each device. You both sign in with that same account.</small>
          <div class="row2"><label class="field">Project URL<input name="su" value="${esc(S.sync.url)}" placeholder="https://xxxx.supabase.co"></label><label class="field">Publishable (anon) key<input name="sk" value="${esc(S.sync.key)}" placeholder="sb_publishable_… or eyJ…"></label></div>
          <div class="row2"><label class="field">Email<input name="se" type="email" value="${esc(S.sync.email)}" autocomplete="username"></label><label class="field">Password<input name="sp" type="password" autocomplete="current-password"></label></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button type="button" class="btn ghost small" id="sConnect">Save and sign in</button><button type="button" class="btn ghost small" id="sNow">Sync now</button><button type="button" class="btn ghost small" id="sOut">Sign out</button><span class="muted" id="syncStatus">${esc(Sync.msg || (Sync.configured() ? '' : 'Not set up'))}</span></div>
          <details><summary class="muted" style="cursor:pointer">SQL for the Supabase SQL editor</summary><div class="codebox" id="sqlBox">${esc(sql)}</div><button type="button" class="btn ghost small" id="sqlCopy" style="margin-top:6px">Copy SQL</button></details></div>`}
        <div class="set-sec"><h3>Photos</h3><small class="muted">Photos are made smaller on the device (about 0.3–0.6 MB each) and kept here. When you're signed in, they are also stored privately in your Supabase project, so they show on every device and survive a new phone.</small>
          <p class="muted" id="sPhStat" style="margin:6px 0 4px;font-size:13px">Counting…</p>
          <details><summary class="muted" style="cursor:pointer">SQL for photo storage (run once in the Supabase SQL editor)</summary><div class="codebox" id="phSqlBox">${esc(ALBUM_SQL)}</div><button type="button" class="btn ghost small" id="phSqlCopy" style="margin-top:6px">Copy SQL</button></details></div>
        <div class="set-sec"><h3>Backup</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn ghost small" id="sExport">${ic('i-upload')}Export our data</button><button type="button" class="btn ghost small" id="sImport">Import a backup</button></div><small class="muted">The backup file holds the logbook and settings. Photos are not in it; they stay on your devices and in your account.</small></div>
        <div class="set-sec"><h3>Data sources</h3><small class="muted">Map data © OpenStreetMap contributors (ODbL) via OpenFreeMap and OpenMapTiles · terrain from Mapzen/AWS terrain tiles · topo map © OpenTopoMap · satellite © Esri · swisstopo · weather and elevation by Open-Meteo (CC BY 4.0) using DWD, MeteoSwiss and GeoSphere models · routing by BRouter and FOSSGIS OSRM · drive times by OSRM · photos from Wikimedia Commons (credited per photo, and listed below) · trails overlay by Waymarked Trails · OSM queries via Overpass API. Grades and conditions are indicative; always check local information.</small>
        <details><summary class="muted" style="cursor:pointer">Photo credits</summary><ul class="credits">${HIKES.filter(h => PHOTOS[h.id]).map(h => `<li>${esc(h.n)}. ${Media.credit(PHOTOS[h.id])}</li>`).join('')}</ul></details></div>
        </details>
        <p class="set-ver">Cordée version <b id="appVersion">${esc(VERSION)}</b><span id="verState"></span><br>${esc(Freshness.line(cat))}</p>`,
      foot: `<button type="button" class="btn ghost" data-close>Close</button><button class="btn primary" type="submit">Save settings</button>`,
      onOpen: f => {
        $('#sSyncGo').onclick = () => { const d = $('#sAdv'); d.open = true; f.se.scrollIntoView({ block: 'center' }); f.se.focus({ preventScroll: true }); };
        Update.show(Update.on);
        $('#sPickHome').onclick = () => { $('#dlg').close(); Pick.start('home'); };
        const saveSync = () => { S.sync.url = f.su.value.trim(); S.sync.key = f.sk.value.trim(); S.sync.email = f.se.value.trim(); saveSettings(); Sync.sb = null; };
        $('#sConnect').onclick = async () => { saveSync(); try { $('#syncStatus').textContent = 'Signing in…'; await Sync.signIn(f.se.value.trim(), f.sp.value); Sync.start(); } catch (e) { $('#syncStatus').textContent = e.message; } };
        $('#sNow').onclick = () => { saveSync(); Sync.run(true); };
        $('#sOut').onclick = () => Sync.signOut();
        if ($('#sqlCopy')) $('#sqlCopy').onclick = async () => { try { await navigator.clipboard.writeText(sql); toast('SQL copied'); } catch (e) { const r = document.createRange(); r.selectNodeContents($('#sqlBox')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Selected, copy it with ⌘C'); } };
        $('#phSqlCopy').onclick = async () => { try { await navigator.clipboard.writeText(ALBUM_SQL); toast('SQL copied'); } catch (e) { const r = document.createRange(); r.selectNodeContents($('#phSqlBox')); getSelection().removeAllRanges(); getSelection().addRange(r); toast('Selected, copy it with ⌘C'); } };
        Album.counts().then(c => { const el = $('#sPhStat'); if (el) el.textContent = c.total ? `${c.total} photo${c.total > 1 ? 's' : ''} in the logbook · ${c.here} on this device · ${c.wait ? c.wait + ' waiting to upload. ' + (Album.cloud.msg || '') : 'all saved to your account.'}` : 'No photos yet.'; });
        $('#sExport').onclick = () => Backup.export();
        $('#sImport').onclick = () => $('#fileBackup').click();
      },
      onSubmit: f => {
        const prevHome = homeKey(), prevTheme = S.theme, prevExag = S.exag;
        S.names = [f.n0.value.trim(), f.n1.value.trim()];
        S.dogName = f.dog.value.trim(); S.dogSize = f.dogSize.value;
        S.home = { name: f.hn.value.trim() || 'Home', lat: +f.hlat.value || DEFAULTS.home.lat, lon: +f.hlon.value || DEFAULTS.home.lon };
        S.pace = { mode: f.pm.value, manual: clamp(+f.pf.value || 0.88, 0.5, 1.5) };
        S.theme = f.theme.value; S.exag = +f.exag.value; S.autoTrace = f.autoTrace.checked;
        S.sync.url = f.su.value.trim(); S.sync.key = f.sk.value.trim(); S.sync.email = f.se.value.trim();
        saveSettings(); applyTheme(); brandLine(); shareSettings();
        if (S.theme !== prevTheme) restyle();
        else if (S.exag !== prevExag && S.threeD && map) map.setTerrain({ source: 'dem-terrain', exaggeration: S.exag });
        pushHome();
        if (homeKey() !== prevHome) loadDrive().then(() => UI.refresh());
        UI.syncFind(); UI.refresh(); if (UI.detailId) UI.openHike(UI.detailId, { noFly: true });
        if (UI.state.tab === 'log') UI.renderLog();
        Routes.background(); Sync.setStatus(Sync.status, Sync.msg || '');
        toast('Settings saved');
      }
    });
  }
};
function afterLog() { UI.refresh(); if (UI.detailId) UI.openHike(UI.detailId, { noFly: true }); if (UI.state.tab === 'log') UI.renderLog(); if (UI.state.tab === 'photos') Album.render(); }
function brandLine() {
  const n = S.names.map(x => (x || '').trim()).filter(Boolean);
  $('#brandSub').textContent = n.length ? n.join(' & ') + (dogName() ? ' & ' + dogName() : '') : 'Our rope team in the Alps';
}
function applyTheme() { if (S.theme === 'system') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = S.theme; }

/* ───────────── Backup ───────────── */
const Backup = {
  export() {
    const data = { app: 'cordee', version: 1, exported: new Date().toISOString(), settings: { ...S, sync: { ...S.sync, key: S.sync.key ? '(removed)' : '' } }, items: ITEMS };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data)], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `cordee-backup-${todayISO()}.json`; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
  async import(file) {
    try {
      const j = JSON.parse(await file.text());
      if (j.app !== 'cordee' || !j.items) throw new Error('Not a Cordée backup');
      let n = 0;
      for (const [id, v] of Object.entries(j.items)) { const cur = ITEMS[id]; if (!cur || new Date(v.u) > new Date(cur.u)) { ITEMS[id] = { ...v, dirty: true }; n++; } }
      LS.set('items', ITEMS); rebuildHikes(); UI.refresh(); if (UI.state.tab === 'log') UI.renderLog(); if (UI.state.tab === 'photos') Album.render(); Sync.soon();
      toast(`Imported ${n} entries`);
    } catch (e) { toast('Import failed: ' + e.message, 4000); }
  }
};

/* ───────────── GPX export (a hike or your own route, for a watch or another app) ───────────── */
const GpxOut = {
  /* [lon, lat, ele] points: the traced or imported line when there is one, else the waypoints */
  points(h) { const r = Routes.cached(h); if (r && r.c && r.c.length > 1) return r.c; return (h.p || []).map(([la, lo]) => [lo, la, null]); },
  text(h) {
    const x = s => String(s).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' }[c]));
    const pts = this.points(h).map(([lo, la, e]) => `<trkpt lat="${la.toFixed(6)}" lon="${lo.toFixed(6)}">${e != null ? `<ele>${Math.round(e)}</ele>` : ''}</trkpt>`).join('\n');
    const wpt = (h.p || []).map(([la, lo], i) => `<wpt lat="${la.toFixed(6)}" lon="${lo.toFixed(6)}"><name>${x((h.pq && h.pq[i]) || (i === 0 ? 'Start' : i === h.hi ? (h.tn || 'Goal') : 'Point ' + (i + 1)))}</name></wpt>`).join('\n');
    return `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Cordée" xmlns="http://www.topografix.com/GPX/1/1">\n<metadata><name>${x(h.n)}</name></metadata>\n${wpt}\n<trk><name>${x(h.n)}</name><trkseg>\n${pts}\n</trkseg></trk>\n</gpx>\n`;
  },
  async send(h) {
    const name = (h.n || 'hike').replace(/[^\p{L}\p{N} -]+/gu, '').trim().replace(/\s+/g, '-') + '.gpx';
    const file = new File([this.text(h)], name, { type: 'application/gpx+xml' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: h.n }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = name; document.body.append(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast('GPX saved');
  }
};

/* ───────────── More like this: hikes close to one you liked, not done yet ───────────── */
const Similar = {
  GR: ['easy', 'moderate', 'hard', 'expert'],
  score(a, b) {
    const ta = new Set(a.tg || []), tb = new Set(b.tg || []), inter = [...ta].filter(t => tb.has(t)).length, uni = new Set([...ta, ...tb]).size || 1;
    const dg = Math.abs(this.GR.indexOf(a.g) - this.GR.indexOf(b.g));
    const lk = Math.abs(Math.log(((b.km || 1) + 1) / ((a.km || 1) + 1))), lu = Math.abs(Math.log(((b.up || 50) + 50) / ((a.up || 50) + 50)));
    const dogOk = !(a.d && a.d.r !== 'banned') || !(b.d && b.d.r === 'banned');
    return (a.ar === b.ar ? 1.2 : a.rg === b.rg ? 0.6 : 0) + (dg === 0 ? 1.5 : dg === 1 ? 0.6 : 0) + 3 * inter / uni + Math.max(0, 1 - lk) + Math.max(0, 1 - lu) + (a.tk === b.tk ? 0.6 : 0) + (dogOk ? 0 : -3);
  },
  /* similar to one hike */
  to(h, n = 3) { const dm = doneMap(); return HK.filter(x => x.id !== h.id && !dm[x.id]).map(x => ({ h: x, s: this.score(h, x) })).sort((a, b) => b.s - a.s).slice(0, n); },
  /* from the hikes rated 4 or 5 stars: the best unseen matches, each with the liked hike it resembles */
  fromLiked(n = 5) {
    const dm = doneMap(), liked = [...new Set(logs().filter(l => l.rating >= 4).map(l => l.hike))].map(id => HBY[id]).filter(Boolean);
    if (!liked.length) return [];
    const best = {};
    for (const src of liked) for (const x of HK) { if (dm[x.id] || x.id === src.id) continue; const s = this.score(src, x); if (!best[x.id] || s > best[x.id].s) best[x.id] = { h: x, s, like: src }; }
    return Object.values(best).sort((a, b) => b.s - a.s).slice(0, n);
  },
  why(a, b) { const tb = new Set(b.tg || []), common = (a.tg || []).filter(t => tb.has(t)).slice(0, 2); return [a.ar === b.ar ? 'same area' : '', a.g === b.g ? 'same grade' : '', ...common].filter(Boolean).join(' · '); },
  row(x, sub) { return `<li class="like" data-id="${x.h.id}" role="button" tabindex="0"><b>${esc(x.h.n)}</b><small>${esc(x.h.ar)} · ${fmtKm(x.h.km)} · ↑ ${fmtM(x.h.up)} · ${GL[x.h.g]}${sub ? ' · ' + esc(sub) : ''}</small></li>`; },
  bind(root) { root.querySelectorAll('.like').forEach(el => { el.onclick = () => UI.openHike(el.dataset.id); el.onkeydown = e => { if (e.key === 'Enter') UI.openHike(el.dataset.id); }; }); }
};

/* ───────────── GPX import ───────────── */
const Gpx = {
  queue: [],
  parse(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.getElementsByTagName('parsererror').length) throw new Error('This file is not valid GPX');
    let els = [...doc.getElementsByTagName('trkpt')]; if (!els.length) els = [...doc.getElementsByTagName('rtept')];
    const pts = els.map(p => { const e = p.getElementsByTagName('ele')[0], t = p.getElementsByTagName('time')[0]; return { lat: +p.getAttribute('lat'), lon: +p.getAttribute('lon'), ele: e ? +e.textContent : null, t: t ? Date.parse(t.textContent) : null }; }).filter(p => isFinite(p.lat) && isFinite(p.lon));
    if (pts.length < 2) throw new Error('No track points in this file');
    const nm = doc.getElementsByTagName('name')[0];
    let km = 0, moving = 0; const c = pts.map(p => [p.lon, p.lat, p.ele]);
    for (let i = 1; i < pts.length; i++) {
      const d = hav([pts[i - 1].lat, pts[i - 1].lon], [pts[i].lat, pts[i].lon]); km += d;
      if (pts[i].t && pts[i - 1].t) { const dt = (pts[i].t - pts[i - 1].t) / 1000; if (dt > 0 && dt < 300 && d * 1000 / dt > 0.3) moving += dt; }
    }
    const sm = c.map((p, i) => { if (p[2] == null) return p; let s = 0, n = 0; for (let k = Math.max(0, i - 3); k <= Math.min(c.length - 1, i + 3); k++) if (c[k][2] != null) { s += c[k][2]; n++; } return [p[0], p[1], s / n]; });
    const st = lineStats(sm);
    const t0 = pts.find(p => p.t)?.t, t1 = [...pts].reverse().find(p => p.t)?.t;
    const date = t0 ? new Date(t0 - new Date(t0).getTimezoneOffset() * 6e4).toISOString().slice(0, 10) : todayISO();
    return { name: nm ? nm.textContent.trim() : '', c: sm, km, asc: st.asc, desc: st.desc, mx: st.mx, mn: st.mn, dur: t0 && t1 ? Math.round((t1 - t0) / 6e4) : null, moving: Math.round(moving / 60), date };
  },
  matches(t) {
    const step = Math.max(1, Math.floor(t.c.length / 400)), smp = t.c.filter((_, i) => i % step === 0);
    const near = q => Math.min(...smp.map(p => hav(q, [p[1], p[0]])));
    return HK.map(h => ({ h, ds: near(h.start), dt: near(h.top) })).filter(x => x.dt < 0.6 && x.ds < 2).sort((a, b) => (a.ds + a.dt) - (b.ds + b.dt)).slice(0, 4);
  },
  async import(files) { this.queue.push(...files); if (!$('#dlg').open) this.next(); },
  async next() {
    const file = this.queue.shift(); if (!file) return;
    let t; try { t = this.parse(await file.text()); } catch (e) { toast(file.name + ': ' + e.message, 4000); return this.next(); }
    const m = this.matches(t); let pick = m.length ? m[0].h.id : 'new';
    const s = t.c.find(p => p), e = t.c[t.c.length - 1], loop = havLL(s, e) < 0.35;
    Dlg.open({
      title: 'Import track',
      body: `<p style="margin:0"><b style="font:500 18px var(--f-display)">${esc(t.name || file.name)}</b><br><span class="muted">${fmtDate(t.date, { wd: true, y: true })} · ${fmtKm(t.km)} · ↑ ${fmtM(t.asc)} · ${t.dur ? fmtDur(t.dur) + ' total' : 'no timestamps'}${t.moving ? ' · ' + fmtDur(t.moving) + ' moving' : ''}</span></p>
        <div class="field">Which hike was it?<div class="match-list" id="gMatch">${m.map(x => `<button type="button" data-v="${x.h.id}" aria-pressed="${pick === x.h.id}"><b>${esc(x.h.n)}</b><span>${esc(x.h.ar)} · catalogue ${fmtKm(x.h.km)}, ↑ ${fmtM(x.h.up)} · passes ${Math.round(x.dt * 1000)} m from its top</span></button>`).join('')}
        <button type="button" data-v="new" aria-pressed="${pick === 'new'}"><b>A new hike from this track</b><span>Adds it to the map with this exact line</span></button></div></div>
        <div class="row2" id="gNew" ${pick === 'new' ? '' : 'hidden'}><label class="field">Name<input name="gn" value="${esc(t.name || 'New hike')}"></label><label class="field">Difficulty<select name="gg">${GRADES.map(g => `<option value="${g}" ${g === 'moderate' ? 'selected' : ''}>${GL[g]}</option>`).join('')}</select></label></div>`,
      foot: `<button type="button" class="btn ghost" data-close>Skip</button><button class="btn primary" type="submit">Continue</button>`,
      onOpen: f => f.querySelectorAll('#gMatch button').forEach(b => b.onclick = () => { pick = b.dataset.v; f.querySelectorAll('#gMatch button').forEach(x => x.setAttribute('aria-pressed', x === b)); f.querySelector('#gNew').hidden = pick !== 'new'; }),
      onSubmit: f => {
        let h;
        if (pick === 'new') {
          const hiI = t.c.reduce((bi, p, i, a) => (p[2] ?? -1e9) > (a[bi][2] ?? -1e9) ? i : bi, 0);
          const hiP = t.c[hiI], near = [...HK].sort((a, b) => hav(a.start, [s[1], s[0]]) - hav(b.start, [s[1], s[0]]))[0];
          const id = 'my-' + uid(), p = [[s[1], s[0]], [hiP[1], hiP[0]]]; if (!loop) p.push([e[1], e[0]]);
          const data = { n: f.gn.value.trim() || 'New hike', ar: near && hav(near.start, [s[1], s[0]]) < 25 ? near.ar : 'My hikes', rg: near?.rg || '', c: near?.c || 'DE', p, hi: 1, ty: loop ? 'loop' : 'trav', km: Math.round(t.km * 10) / 10, up: t.asc, dn: t.desc, mx: t.mx || 0, lo: Math.round(s[2] ?? t.mn ?? 0), g: f.gg.value, sc: '', tg: [], ss: [5, 10], d: f.gg.value === 'expert' ? { t: 'no' } : {}, b: 'Added from our GPX track.' };
          putItem('hike:' + id, 'hike', data); rebuildHikes(); h = HBY[id];
          putItem('route:' + id, 'route', { c: simplify(t.c, 4).map(q => [Math.round(q[0] * 1e5) / 1e5, Math.round(q[1] * 1e5) / 1e5, q[2] != null ? Math.round(q[2]) : null]), wk: Routes.key(h), src: 'gpx', ts: Date.now() });
        } else h = HBY[pick];
        UI.refresh();
        setTimeout(() => { Dlg.log(h, null, { date: t.date, dur: t.dur || undefined, km: Math.round(t.km * 10) / 10, up: t.asc, dn: t.desc }); const watch = setInterval(() => { if (!$('#dlg').open) { clearInterval(watch); this.next(); } }, 400); }, 60);
      }
    });
  }
};

/* ───────────── Read distance, climb and time from a watch or app screenshot ─────────────
   Text recognition runs in the browser (tesseract.js 5.1.1, in vendor/), so the image never leaves the device. Its engine and the
   language file are fetched by the library itself, from the CDN below, at fixed versions. */
const Shot = {
  cdn: 'https://cdn.jsdelivr.net/npm/',
  async read(file, prog) {
    if (!window.Tesseract) await loadScript('vendor/tesseract.min.js');
    const img = await this.prep(file);
    const w = await Tesseract.createWorker('eng', 1, {
      workerPath: new URL('vendor/tesseract-worker.min.js', location.href).href, corePath: this.cdn + 'tesseract.js-core@5.1.1',
      langPath: this.cdn + '@tesseract.js-data/eng@1.0.0/4.0.0_best_int',
      logger: m => { if (prog && m.status === 'recognizing text') prog(Math.round(m.progress * 100)); }
    });
    try { const { data } = await w.recognize(img); this.last = data.text || ''; return this.parse(this.last, data.blocks, this.w); }
    finally { w.terminate(); }
  },
  /* Grey and dark-on-light: watch summaries are bright, coloured text on black. Tesseract does its own thresholding. */
  async prep(file) {
    const bmp = await createImageBitmap(file);
    const k = Math.min(2, Math.max(1, 1700 / Math.max(bmp.width, bmp.height)));
    const cv = document.createElement('canvas'); cv.width = Math.round(bmp.width * k); cv.height = Math.round(bmp.height * k);
    const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(bmp, 0, 0, cv.width, cv.height);
    const im = cx.getImageData(0, 0, cv.width, cv.height), d = im.data;
    let sum = 0;
    for (let i = 0; i < d.length; i += 4) { const y = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]); d[i] = y; sum += y; }
    const dark = sum / (d.length / 4) < 128;
    for (let i = 0; i < d.length; i += 4) { const y = dark ? 255 - d[i] : d[i]; d[i] = d[i + 1] = d[i + 2] = y; d[i + 3] = 255; }
    cx.putImageData(im, 0, 0);
    this.w = cv.width;
    return cv;
  },
  LBL: {
    dist: /\b(DISTANCE|DISTANZ|DISTANZA|DISTANCIA|STRECKE)\b/,
    up: /ELEV(ATION|\.)?\s*GAIN|ASCENT|UPHILL|AUFSTIEG|BERGAUF|H[ÖO]HENGEWINN|H[ÖO]HENMETER|H[ÖO]HENZUNAHME|POSITIF|D[ÉE]NIVEL[ÉE]\s*\+|MONT[ÉE]E|SALITA|ANSTIEG/,
    dn: /DESCENT|DOWNHILL|ABSTIEG|BERGAB|N[ÉE]GATIF|DESCENTE|DISCESA|ELEV(ATION)?\s*LOSS/,
    el: /ELAPSED|VERSTRICHEN|GESAMTZEIT|[ÉE]COUL[ÉE]|TEMPO TOTALE/,
    wt: /WORKOUT|TRAININGSZEIT|ENTRA[ÎI]NEMENT|DUR[ÉE]E|DAUER|DURATION|MOVING|BEWEGUNG|\bTIME\b|\bZEIT\b/
  },
  // value readers on a small piece of text
  rd: {
    dist: t => { for (const m of t.matchAll(/(\d{1,3}(?:[.,]\d{1,3})?)\s*([A-Z«]{0,4})/g)) { if (/^(KC|CA|BP|SP|PP|M$|M\b)/.test(m[2]) || /^\d+'/.test(t.slice(m.index))) continue; const v = +m[1].replace(',', '.') * (/^MI/.test(m[2]) ? 1.609 : 1); if (v > 0 && v < 200) return Math.round(v * 100) / 100; } return null; },
    m: t => { for (const m of t.replace(/\d+(?:[.,]\d+)?\s*(KM|MI)\b/g, ' ').matchAll(/(\d{1,2}[.,' ]\d{3}|\d{1,4})\s*([A-Z'"]{0,3})/g)) { if (/^(KC|CA|BP|SP|KM|MI|'|")/.test(m[2])) continue; const v = Math.round(+m[1].replace(/[.,' ]/g, '') * (/^FT/.test(m[2]) ? 0.3048 : 1)); if (v < 5000) return v; } return null; },
    time: t => { let m = t.match(/(\d{1,2}):(\d{2}):(\d{2})/); if (m) return Math.round(+m[1] * 60 + +m[2] + +m[3] / 60); m = t.match(/(\d{1,2})\s*H\s*(\d{1,2})\s*M/); if (m) return +m[1] * 60 + +m[2]; m = t.match(/\b(\d{1,2}):(\d{2})\s*H\b/); if (m) return +m[1] * 60 + +m[2]; return null; }
  },
  /* Layout-aware: rows of words, split into columns at wide gaps; a value is the text under (or after) its label, in the same column. */
  parseWords(blocks, W) {
    const ws = [];
    for (const b of blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) {
      const t = (w.text || '').trim().toUpperCase(); if (!t) continue;
      const bb = w.bbox; ws.push({ t, x0: bb.x0, x1: bb.x1, y0: bb.y0, y1: bb.y1, cy: (bb.y0 + bb.y1) / 2, h: bb.y1 - bb.y0 });
    }
    if (!ws.length) return {};
    ws.sort((a, b) => a.cy - b.cy);
    const rows = [];
    for (const w of ws) { const r = rows[rows.length - 1]; if (r && Math.abs(w.cy - r.cy) < Math.max(r.h, w.h) * 0.55) { r.ws.push(w); r.cy = (r.cy * (r.ws.length - 1) + w.cy) / r.ws.length; r.h = Math.max(r.h, w.h); } else rows.push({ ws: [w], cy: w.cy, h: w.h }); }
    // two-column summaries (Apple Fitness, Strava): the right column's words all start at about the same x
    const bins = new Array(52).fill(0); for (const w of ws) bins[clamp(Math.round(w.x0 / W * 50), 0, 51)]++;
    let best = -1, bc = 0; for (let b = 17; b <= 38; b++) { const c = bins[b - 1] + bins[b] + bins[b + 1]; if (c > bc) { bc = c; best = b; } }
    const split = bc >= 4 ? (best - 1.5) / 50 * W : null;
    for (const r of rows) {
      r.ws.sort((a, b) => a.x0 - b.x0); r.split = null;
      if (split != null && r.ws.some(w => w.x0 < split) && r.ws.some(w => w.x0 >= split)) r.split = split;
      else for (let i = 1; i < r.ws.length; i++) if (r.ws[i].x0 - r.ws[i - 1].x1 > W * 0.07) { r.split = r.ws[i].x0; break; }
    }
    const colOf = (r, x0) => r.split == null ? r.ws : x0 < r.split ? r.ws.filter(w => w.x0 < r.split) : r.ws.filter(w => w.x0 >= r.split);
    const txt = a => a.map(w => w.t).join(' ');
    const find = (re, read) => {
      for (let i = 0; i < rows.length; i++) {
        const r = rows[i];
        for (const col of r.split == null ? [r.ws] : [r.ws.filter(w => w.x0 < r.split), r.ws.filter(w => w.x0 >= r.split)]) {
          const s = txt(col), m = s.match(re); if (!m) continue;
          const v0 = read(s.slice(m.index + m[0].length)); if (v0 != null) return v0;
          const x0 = col[0].x0, x1 = r.split != null && x0 < r.split ? r.split : W;
          for (let j = i + 1; j < Math.min(rows.length, i + 4); j++) {
            const below = rows[j].ws.filter(w => w.x0 >= x0 - W * 0.06 && w.x0 < x1 - W * 0.02);
            if (!below.length) continue;
            const v = read(txt(below)); if (v != null) return v;
          }
        }
      }
      return null;
    };
    return { km: find(this.LBL.dist, this.rd.dist), up: find(this.LBL.up, this.rd.m), dn: find(this.LBL.dn, this.rd.m), dur: find(this.LBL.el, this.rd.time) ?? find(this.LBL.wt, this.rd.time) };
  },
  /* Plain-text fallback for anything the layout pass didn't find. */
  parse(text, blocks, W) {
    const a = blocks ? this.parseWords(blocks, W || 1000) : {};
    const lines = text.replace(/[‘’´`]/g, "'").split(/\n+/).map(x => x.trim().toUpperCase()).filter(Boolean);
    const near = (re, read) => { for (let i = 0; i < lines.length; i++) { const m = lines[i].match(re); if (m) { const v = read(lines[i].slice(m.index + m[0].length)) ?? read(lines[i + 1] || ''); if (v != null) return v; } } return null; };
    let km = a.km ?? null;
    if (km == null) for (const x of lines) { const m = x.match(/(\d{1,3}(?:[.,]\d{1,3})?)\s*(KM|MI)\b(?!\s*\/\s*H)/); if (m) { km = Math.round(+m[1].replace(',', '.') * (m[2] === 'MI' ? 1.609 : 1) * 100) / 100; break; } }
    const up = a.up ?? near(this.LBL.up, this.rd.m), dn = a.dn ?? near(this.LBL.dn, this.rd.m);
    const dur = a.dur ?? near(this.LBL.el, this.rd.time) ?? near(this.LBL.wt, this.rd.time);
    return { km, up: up ?? null, dn: dn ?? null, dur: dur ?? null };
  }
};

/* ───────────── Pick points on the map (new hike, home) ───────────── */
const Pick = {
  on: false, mode: null, pts: [], marks: [],
  msg(t) { $('#mapMsg').hidden = false; $('#mapMsgText').textContent = t; },
  start(mode) {
    UI.closeDetail(); this.on = true; this.mode = mode; this.pts = []; this.clear();
    if (isPhone()) Sheet.to(0);
    this.msg(mode === 'home' ? 'Tap your home on the map.' : 'Tap the trailhead on the map.');
  },
  clear() { this.marks.forEach(m => m.remove()); this.marks = []; },
  stop() { this.on = false; this.clear(); $('#mapMsg').hidden = true; },
  click(e) {
    const p = [e.lngLat.lat, e.lngLat.lng];
    if (this.mode === 'home') {
      S.home = { name: S.home.name || 'Home', lat: +p[0].toFixed(5), lon: +p[1].toFixed(5) }; saveSettings(); pushHome(); this.stop();
      toast('Home set. Updating drive times…'); loadDrive().then(() => UI.refresh()); return;
    }
    this.pts.push(p);
    const el = document.createElement('div'); el.className = 'pin-num' + (this.pts.length === 1 ? ' start' : ''); el.textContent = this.pts.length;
    this.marks.push(new maplibregl.Marker({ element: el }).setLngLat([p[1], p[0]]).addTo(map));
    if (this.pts.length === 1) return this.msg('Now tap the summit, lake or end point.');
    const near = [...HK].sort((a, b) => hav(a.start, p) - hav(b.start, p))[0];
    const h = enrich({ id: 'my-' + uid(), n: '', ar: near ? near.ar : 'My hikes', rg: near?.rg || '', c: near?.c || 'DE', p: this.pts.slice(), ty: 'out', g: 'moderate', sc: 'T2', tg: [], ss: [5, 10], d: {}, km: 0, up: 0, mx: 0, lo: 0, auto: true, custom: true });
    this.stop();
    Dlg.hike(h, true);
  }
};

/* ───────────── Edit a route's waypoints ───────────── */
const Edit = {
  on: false, h: null, pts: [], hi: 0, marks: [],
  start(h) {
    if (!h) return; this.on = true; this.h = h; this.pts = h.p.map(q => [...q]); this.hi = h.hiIdx;
    $('#editBar').hidden = false; if (isPhone()) Sheet.to(0); this.draw();
  },
  draw() {
    this.marks.forEach(m => m.remove()); this.marks = [];
    this.pts.forEach((q, i) => {
      const el = document.createElement('div'); el.className = 'pin-num' + (i === 0 ? ' start' : ''); el.textContent = i === this.hi && i ? '▲' : i + 1; el.title = i === 0 ? 'Trailhead' : i === this.hi ? 'Top / highlight' : 'Via point';
      const m = new maplibregl.Marker({ element: el, draggable: true }).setLngLat([q[1], q[0]]).addTo(map);
      m.on('dragend', () => { const ll = m.getLngLat(); this.pts[i] = [+ll.lat.toFixed(5), +ll.lng.toFixed(5)]; this.line(); });
      this.marks.push(m);
    });
    this.line();
  },
  line() {
    const c = this.pts.map(q => [q[1], q[0]]); if (this.h.ty === 'loop') c.push(c[0]);
    setSrc('edit', { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: c }, properties: {} }] });
  },
  click(e) {
    const q = [+e.lngLat.lat.toFixed(5), +e.lngLat.lng.toFixed(5)];
    if (this.h.ty === 'loop') this.pts.push(q);
    else { this.pts.splice(this.pts.length - 1, 0, q); if (this.hi === this.pts.length - 2) this.hi++; }
    this.draw();
  },
  undo() {
    if (this.pts.length <= 2) return toast('A route needs at least two points');
    const i = this.h.ty === 'loop' ? this.pts.length - 1 : this.pts.length - 2;
    if (i <= 0) return; this.pts.splice(i, 1); if (this.hi >= this.pts.length) this.hi = this.pts.length - 1; else if (this.hi > i) this.hi--;
    this.draw();
  },
  stop() { this.on = false; this.marks.forEach(m => m.remove()); this.marks = []; setSrc('edit', EMPTY); $('#editBar').hidden = true; },
  save() {
    const h = this.h, pts = this.pts, hi = this.hi; this.stop();
    saveHike(h, { p: pts, hi });
    const nh = HBY[h.id]; toast('Re-tracing the route…');
    Routes.get(nh, true).then(() => { rebuildHikes(); UI.refresh(); UI.openHike(h.id); toast('Route updated'); }).catch(e => toast('Tracing failed: ' + e.message, 4000));
  }
};

/* ───────────── Explore OpenStreetMap: all marked trails & huts in view ───────────── */
const SAC = { hiking: 1, mountain_hiking: 2, demanding_mountain_hiking: 3, alpine_hiking: 4, demanding_alpine_hiking: 5, difficult_alpine_hiking: 6 };
const sacGrade = s => s === 0 ? 'unknown' : s === 1 ? 'easy' : s === 2 ? 'moderate' : s === 3 ? 'hard' : 'expert';
const Explore = {
  on: false, last: '', popup: null,
  toggle() {
    if (this.on) { this.on = false; setSrc('explore', EMPTY); setSrc('huts', EMPTY); $('#btnExplore').setAttribute('aria-pressed', false); if (this._mv) map.off('moveend', this._mv); this.last = ''; return; }
    if (map.getZoom() < 10.5) { toast('Zoom in to a valley first, then tap again to load every marked trail and hut there.', 3600); return; }
    this.on = true; $('#btnExplore').setAttribute('aria-pressed', true);
    this._mv = debounce(() => { if (this.on) this.load(); }, 700); map.on('moveend', this._mv);
    this.load();
  },
  async load() {
    if (map.getZoom() < 10.5) return;
    const b = map.getBounds(), bb = [b.getSouth(), b.getWest(), b.getNorth(), b.getEast()].map(v => v.toFixed(3)).join(',');
    if (bb === this.last) return; this.last = bb;
    toast('Loading marked trails and huts from OpenStreetMap…', 1800);
    try {
      const j = await overpass(`[out:json][timeout:40];rel["route"="hiking"](${bb})->.r;.r out body geom;way(r.r)["sac_scale"];out tags;node["tourism"~"^(alpine_hut|wilderness_hut)$"](${bb});out tags;`, 45000);
      if (!this.on) return;
      const ways = {}, rels = [], huts = [];
      for (const e of j.elements) { if (e.type === 'relation') rels.push(e); else if (e.type === 'way') ways[e.id] = e.tags || {}; else if (e.type === 'node') huts.push(e); }
      const feats = rels.map(r => {
        const lines = []; let km = 0, mx = 0;
        for (const m of r.members || []) { if (m.type !== 'way' || !m.geometry) continue; const c = m.geometry.filter(Boolean).map(g => [g.lon, g.lat]); if (c.length < 2) continue; lines.push(c); for (let i = 1; i < c.length; i++) km += havLL(c[i - 1], c[i]); mx = Math.max(mx, SAC[(ways[m.ref] || {}).sac_scale] || 0); }
        const t = r.tags || {};
        return lines.length ? { type: 'Feature', geometry: { type: 'MultiLineString', coordinates: lines }, properties: { rid: r.id, name: t.name || t.ref || 'Unnamed route', ref: t.ref || '', net: t.network || '', km: Math.round(km * 10) / 10, g: sacGrade(mx), sac: mx, from: t.from || '', to: t.to || '' } } : null;
      }).filter(Boolean);
      setSrc('explore', { type: 'FeatureCollection', features: feats });
      setSrc('huts', { type: 'FeatureCollection', features: huts.map(n => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [n.lon, n.lat] }, properties: { name: n.tags.name || 'Hut', ele: n.tags.ele || '', dog: n.tags.dog || '', web: n.tags.website || n.tags['contact:website'] || '', oh: n.tags.opening_hours || '', op: n.tags.operator || '' } })) });
      toast(`${feats.length} marked trails and ${huts.length} huts here`);
    } catch (e) { this.last = ''; toast('OpenStreetMap is busy, try again in a moment (' + e.message + ')', 4000); }
  },
  routePopup(f, ll) {
    const p = f.properties, net = { iwn: 'international', nwn: 'national', rwn: 'regional', lwn: 'local' }[p.net] || '';
    const el = document.createElement('div');
    el.innerHTML = `<b style="font:500 16px var(--f-display)">${esc(p.name)}</b><div class="muted" style="margin:2px 0 6px">${p.km} km of marked trail${net ? ' · ' + net : ''}${p.from && p.to ? `<br>${esc(p.from)} → ${esc(p.to)}` : ''}</div>
      <div style="display:flex;gap:6px;align-items:center;margin-bottom:8px"><span class="gchip g-${p.g === 'unknown' ? 'moderate' : p.g}" ${p.g === 'unknown' ? 'style="background:var(--ink-3);color:#fff"' : ''}>${p.g === 'unknown' ? 'Not graded' : GL[p.g]}</span>${p.sac ? `<span class="muted">hardest bit T${p.sac}</span>` : ''}</div>
      <div style="display:flex;gap:6px;flex-wrap:wrap"><button class="btn primary small" data-add>Add to our hikes</button><a class="btn ghost small" target="_blank" rel="noopener" href="https://hiking.waymarkedtrails.org/#route?id=${p.rid}">Details</a></div>`;
    if (this.popup) this.popup.remove();
    this.popup = new maplibregl.Popup({ maxWidth: '280px' }).setLngLat(ll).setDOMContent(el).addTo(map);
    el.querySelector('[data-add]').onclick = () => { this.popup.remove(); this.addRoute(p.rid); };
  },
  hutPopup(f, ll) {
    const p = f.properties, el = document.createElement('div');
    el.innerHTML = `<b style="font:500 16px var(--f-display)">${esc(p.name)}</b><div class="muted">${p.ele ? fmtM(+p.ele) + ' · ' : ''}${esc(p.op)}</div>
      ${p.dog ? `<div style="margin-top:4px">Dogs: <b>${esc(p.dog)}</b> (OSM tag)</div>` : ''}${p.oh ? `<div class="muted" style="margin-top:4px">${esc(p.oh)}</div>` : ''}
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap">${p.web ? `<a class="btn ghost small" target="_blank" rel="noopener" href="${esc(p.web)}">Website</a>` : ''}<a class="btn ghost small" target="_blank" rel="noopener" href="https://www.google.com/search?q=${encodeURIComponent(p.name + ' opening times')}">Opening times</a></div>`;
    if (this.popup) this.popup.remove();
    this.popup = new maplibregl.Popup({ maxWidth: '260px' }).setLngLat(ll).setDOMContent(el).addTo(map);
  },
  async addRoute(rid) {
    const f = GEO.explore.features.find(x => x.properties.rid === rid); if (!f) return;
    const segs = f.geometry.coordinates.map(s => s.slice());
    let line = segs.shift();
    while (segs.length) { // greedy chaining of member ways
      const end = line[line.length - 1], st = line[0]; let best = -1, mode = 0, bd = 1e9;
      segs.forEach((s, i) => { [[havLL(end, s[0]), 0], [havLL(end, s[s.length - 1]), 1], [havLL(st, s[s.length - 1]), 2], [havLL(st, s[0]), 3]].forEach(([d, m]) => { if (d < bd) { bd = d; best = i; mode = m; } }); });
      if (bd > 0.08) break;
      const s = segs.splice(best, 1)[0];
      if (mode === 0) line = line.concat(s.slice(1)); else if (mode === 1) line = line.concat(s.reverse().slice(1)); else if (mode === 2) line = s.concat(line.slice(1)); else line = s.reverse().concat(line.slice(1));
    }
    toast('Getting elevations…');
    let c = simplify(line.map(q => [q[0], q[1], null]), 6);
    try { c = await addElevation(c); } catch (e) { }
    const st = lineStats(c), hiI = c.reduce((bi, q, i, a) => (q[2] ?? -1e9) > (a[bi][2] ?? -1e9) ? i : bi, 0);
    const loop = havLL(c[0], c[c.length - 1]) < 0.35, p = f.properties;
    const near = [...HK].sort((a, b) => havLL([a.start[1], a.start[0]], c[0]) - havLL([b.start[1], b.start[0]], c[0]))[0];
    const id = 'osm-' + rid, pts = [[c[0][1], c[0][0]], [c[hiI][1], c[hiI][0]]]; if (!loop) pts.push([c[c.length - 1][1], c[c.length - 1][0]]);
    putItem('hike:' + id, 'hike', { n: p.name, ar: near ? near.ar : 'My hikes', rg: near?.rg || '', c: near?.c || 'DE', p: pts, hi: 1, ty: loop ? 'loop' : 'trav', km: Math.round(st.km * 10) / 10, up: st.asc, dn: st.desc, mx: st.mx || 0, lo: c[0][2] || 0, g: p.g === 'unknown' ? 'moderate' : p.g, sc: p.sac ? 'T' + p.sac : '', tg: [], ss: [5, 10], d: p.sac >= 4 ? { t: 'no' } : p.sac === 3 ? { t: 'care' } : {}, b: `Marked route from OpenStreetMap (relation ${rid}).`, links: [`https://hiking.waymarkedtrails.org/#route?id=${rid}`] });
    rebuildHikes();
    putItem('route:' + id, 'route', { c: c.map(q => [Math.round(q[0] * 1e5) / 1e5, Math.round(q[1] * 1e5) / 1e5, q[2]]), wk: Routes.key(HBY[id]), src: 'gpx', ts: Date.now() });
    UI.refresh(); UI.openHike(id); toast('Added to your hikes');
  },
  async checkRules(h) {
    const out = $('#dOsmOut'); out.innerHTML = '<p class="muted">Asking OpenStreetMap…</p>';
    const r = Routes.cached(h), pts = r ? r.c.map(q => [q[1], q[0]]) : h.p;
    const la = pts.map(q => q[0]), lo = pts.map(q => q[1]), pad = 0.004;
    const bb = [Math.min(...la) - pad, Math.min(...lo) - pad, Math.max(...la) + pad, Math.max(...lo) + pad].map(v => v.toFixed(4)).join(',');
    try {
      const j = await overpass(`[out:json][timeout:25];(relation["boundary"~"^(national_park|protected_area)$"](${bb});relation["leisure"="nature_reserve"](${bb});way["leisure"="nature_reserve"](${bb});way["boundary"="protected_area"](${bb});way["dog"](${bb});node["dog"](${bb}););out tags 80;`);
      const parks = new Map(), dogs = {};
      for (const e of j.elements) {
        const t = e.tags || {};
        if (t.dog && !t.boundary && !t.leisure) dogs[t.dog] = (dogs[t.dog] || 0) + 1;
        if (t.name && (t.boundary || t.leisure)) parks.set(t.name, t.boundary === 'national_park' ? 'national park' : t.leisure === 'nature_reserve' ? 'nature reserve' : t.protection_title || 'protected area');
        if (t.dog && (t.boundary || t.leisure) && t.name) parks.set(t.name, (parks.get(t.name) || '') + ` · dog=${t.dog}`);
      }
      const dl = Object.entries(dogs).map(([k, v]) => `${v}× dog=${esc(k)}`).join(', ');
      out.innerHTML = `<ul class="dog-list">${[...parks].map(([n, k]) => `<li>${esc(n)} <span class="muted">(${esc(k)})</span></li>`).join('') || '<li>No national park or nature reserve mapped around this route.</li>'}
        <li>${dl ? 'Dog tags on paths or places nearby: ' + dl : 'No dog tags mapped on paths here.'}</li></ul><p class="src-tag">OpenStreetMap is volunteer-mapped and covers the rectangle around the route, so treat this as a hint.</p>`;
    } catch (e) { out.innerHTML = `<p class="muted">OpenStreetMap didn't answer (${esc(e.message)}). Try again later.</p>`; }
  }
};

/* ───────────── Photos from Wikimedia Commons ───────────── */
const Photos = {
  cache: {},
  async load(h) {
    const box = $('#dPhotos'); if (!box) return;
    const k = h.top.join(',');
    try {
      let list = this.cache[k];
      if (!list) {
        const qs = new URLSearchParams({ action: 'query', format: 'json', origin: '*', generator: 'geosearch', ggscoord: `${h.top[0]}|${h.top[1]}`, ggsradius: '4000', ggslimit: '40', ggsnamespace: '6', prop: 'imageinfo', iiprop: 'url|extmetadata', iiurlwidth: '360', iiextmetadatafilter: 'Artist|LicenseShortName' });
        const r = await fetchT('https://commons.wikimedia.org/w/api.php?' + qs, {}, 15000);
        const j = await r.json();
        if (j.error) throw new Error(j.error.info || 'busy');
        list = Object.values(j.query?.pages || {}).filter(p => p.imageinfo && /\.(jpe?g|png|webp)$/i.test(p.title)).sort((a, b) => (a.index ?? 0) - (b.index ?? 0)).slice(0, 14).map(p => ({ t: p.title, i: p.imageinfo[0] }));
        this.cache[k] = list;
      }
      if (UI.detailId !== h.id) return;
      const txt = html => { const d = document.createElement('div'); d.innerHTML = html || ''; return d.textContent.trim(); };
      box.innerHTML = list.length ? list.map(p => `<a class="photo" href="${esc(p.i.descriptionurl)}" target="_blank" rel="noopener"><img loading="lazy" src="${esc(p.i.thumburl)}" alt="${esc(p.t.replace(/^File:/, '').replace(/\.[a-z]+$/i, ''))}"><span>${esc(txt(p.i.extmetadata?.Artist?.value) || 'Unknown author')} · ${esc(txt(p.i.extmetadata?.LicenseShortName?.value))}</span></a>`).join('')
        : '<span class="muted">No geotagged photos within 4 km. Try the links below.</span>';
    } catch (e) { if (UI.detailId !== h.id) return; box.innerHTML = '<span class="muted">Wikimedia photo search is busy right now. <button class="btn ghost small" id="phRetry">Try again</button></span>'; box.querySelector('#phRetry').onclick = () => { box.innerHTML = '<span class="muted">Looking for photos…</span>'; this.load(h); }; }
  }
};

/* ───────────── Flyover & “play our year” ───────────── */
const Fly = {
  on: false, raf: 0,
  hud(t, sub) { $('#flyHud').hidden = false; $('#flyTitle').innerHTML = `${esc(t)}<small>${esc(sub)}</small>`; $('#flyProg').style.width = '0'; },
  stop() { this.on = false; cancelAnimationFrame(this.raf); $('#flyHud').hidden = true; setSrc('prog', EMPTY); },
  async hike(h) {
    let r = Routes.cached(h);
    if (!r) { toast('Tracing the route first…'); r = await Routes.get(h).catch(() => null); }
    if (!r || r.c.length < 2) return toast('No route to fly over yet');
    this.stop(); if (!S.threeD) set3D(true);
    if (isPhone()) Sheet.to(0);
    const c = r.c, cum = [0]; for (let i = 1; i < c.length; i++) cum.push(cum[i - 1] + havLL(c[i - 1], c[i]));
    const tot = cum[cum.length - 1];
    const at = d => { let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < d) lo = m + 1; else hi = m; } if (lo === 0) return [c[0][0], c[0][1], 0]; const t = (d - cum[lo - 1]) / Math.max(1e-9, cum[lo] - cum[lo - 1]); return [c[lo - 1][0] + (c[lo][0] - c[lo - 1][0]) * t, c[lo - 1][1] + (c[lo][1] - c[lo - 1][1]) * t, lo]; };
    const look = Math.max(0.3, tot * 0.06), zoom = tot > 14 ? 13.3 : tot > 7 ? 13.8 : 14.3, dur = clamp(14000 + tot * 1700, 16000, 52000);
    let brg = bearingLL(c[0], at(Math.min(tot, look)));
    this.on = true; this.hud(h.n, `${fmtKm(tot)} traced · ${GL[h.g]}${h.ty === 'out' ? ' · one way' : ''}`);
    await new Promise(res => { map.flyTo({ center: [c[0][0], c[0][1]], zoom, pitch: 64, bearing: brg, duration: 2400, essential: true }); map.once('moveend', res); });
    if (!this.on) return;
    const t0 = performance.now(); let frame = 0;
    const step = now => {
      if (!this.on) return;
      const p = Math.min(1, (now - t0) / dur), d = p * tot, pos = at(d), ahead = at(Math.min(tot, d + look));
      const tb = bearingLL(pos, ahead), diff = ((tb - brg + 540) % 360) - 180; brg = (brg + diff * 0.035 + 360) % 360;
      map.jumpTo({ center: [pos[0], pos[1]], bearing: brg });
      if (++frame % 4 === 0) setSrc('prog', { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: [...c.slice(0, Math.max(1, pos[2])).map(q => [q[0], q[1]]), [pos[0], pos[1]]] }, properties: {} }] });
      $('#flyProg').style.width = (p * 100).toFixed(1) + '%';
      if (p < 1) this.raf = requestAnimationFrame(step); else { this.on = false; setTimeout(() => { $('#flyHud').hidden = true; setSrc('prog', EMPTY); flyToHike(h); }, 900); }
    };
    this.raf = requestAnimationFrame(step);
  },
  async year(want) {
    const L = logs(); if (!L.length) return toast('Log a few hikes first, then play them back here.');
    const y = typeof want === 'string' && L.some(l => l.date.startsWith(want)) ? want : L[0].date.slice(0, 4), list = L.filter(l => l.date.startsWith(y)).reverse();
    this.stop(); this.on = true; if (!S.threeD) set3D(true); if (isPhone()) Sheet.to(0);
    UI.closeDetail();
    for (let k = 0; k < list.length && this.on; k++) {
      const l = list[k], h = HBY[l.hike];
      this.hud(h.n, `${fmtDate(l.date, { wd: true, y: true })} · ${k + 1} of ${list.length}`);
      $('#flyProg').style.width = ((k + 1) / list.length * 100) + '%';
      showSelected(h);
      await new Promise(res => { map.flyTo({ center: [h.top[1], h.top[0]], zoom: 12.4, pitch: 62, bearing: (k * 53) % 360 - 120, duration: 3800, curve: 1.7, essential: true }); map.once('moveend', res); });
      await sleep(1500);
    }
    if (this.on) { this.stop(); showSelected(null); fitRegion(); toast(`${list.length} outing${list.length > 1 ? 's' : ''} in ${y}. On to the next ones.`, 4000); }
  }
};

/* ───────────── Follow me: your position, on a hike or anywhere ─────────────
   Works while the app is open and the screen is on (a web app cannot track in the background).
   On a hike (its "Follow me" button): where you are on the traced line, what is left, and a warning when you
   have left the path. Anywhere (the target button on the map): your position, your height, the nearest hike
   start, and the walk so far. Both draw the trace of where you have been, and the map keeps you in the middle
   until you move it yourself. When you stop, the walk can go into the logbook through the GPX import; a walk
   that is not added is kept on this device for two hours, so following again continues it. */
const TRACE_GAP = 2 * 3600e3, MPP0 = 78271.517;   // metres per pixel at zoom 0 (512-pixel tiles)
const Trail = {
  on: false, watch: null, lock: null, h: null, cum: null, c: null, first: true,
  follow: true, last: null, lastAt: 0, tr: null, savedAt: 0, alt: null, altAsk: 0, bound: false, pending: null,
  async start(h) {
    if (!navigator.geolocation) return toast('This browser has no access to your location');
    let r = Routes.cached(h);
    if (!r) { toast('Tracing the route first…'); r = await Routes.get(h).catch(() => null); }
    if (!r || r.c.length < 2) return toast('No route line for this hike yet. Open it once with signal so it can be traced. The target button on the map follows you without a hike.', 6000);
    this.h = h; this.c = r.c; this.cum = [0];
    for (let i = 1; i < r.c.length; i++) this.cum.push(this.cum[i - 1] + havLL(r.c[i - 1], r.c[i]));
    $('#trailHud').classList.remove('free'); $('#trailProg').style.width = '0';
    $('#trailTitle').innerHTML = `${esc(h.n)}<small>Looking for your position…</small>`;
    this.begin();
  },
  startFree() {
    if (!navigator.geolocation) return toast('This browser has no access to your location');
    this.h = null; this.c = null; this.cum = null;
    $('#trailHud').classList.add('free');
    $('#trailTitle').innerHTML = 'Your position<small>Looking for your position…</small>';
    this.begin();
  },
  async begin() {
    if (this.watch != null) { navigator.geolocation.clearWatch(this.watch); this.watch = null; }
    this.on = true; this.first = true; this.follow = true; if (Fly.on) Fly.stop();
    this.loadTrace(); this.bind();
    $('#trailHud').hidden = false; this.buttons(); $('#btnLocate').setAttribute('aria-pressed', true);
    if (isPhone()) Sheet.to(0);
    this.keepAwake();
    this.watch = navigator.geolocation.watchPosition(p => this.fix(p), e => this.err(e), { enableHighAccuracy: true, maximumAge: 5000, timeout: 30000 });
    /* switching from one mode to the other: show the last position at once */
    if (this.last && Date.now() - this.lastAt < 60e3) this.fix(this.last, true);
  },
  bind() {
    if (this.bound || !map) return; this.bound = true;
    /* moving the map by hand stops the map following you, until Recenter or the target button */
    map.on('dragstart', e => { if (this.on && e.originalEvent && this.follow) { this.follow = false; this.pending = null; this.buttons(); } });
    /* a position that came while the map was still moving is applied once it stops */
    map.on('moveend', () => { if (this.on && this.follow && this.pending) { const q = this.pending; this.pending = null; map.easeTo({ center: q, offset: this.offset(), duration: 500 }); } });
  },
  async keepAwake() {
    if (this.lock || !navigator.wakeLock || document.visibilityState !== 'visible') return;
    try { this.lock = await navigator.wakeLock.request('screen'); this.lock.addEventListener('release', () => { this.lock = null; }); } catch (e) { }
  },
  title() { return this.h ? esc(this.h.n) : 'Your position'; },
  err(e) {
    if (!this.on) return;
    /* location switched off: an older dot would look like the current position */
    if (e.code === 1) { this.last = null; this.lastAt = 0; this.pending = null; setSrc('me', EMPTY); }
    $('#trailTitle').innerHTML = `${this.title()}<small>${e.code === 1 ? 'Location is switched off for this app. Allow it in the phone settings.' : 'No position yet. It needs a view of the sky.'}</small>`;
  },
  fix(p, replay) {
    if (!this.on) return;
    this.last = p; if (!replay) this.lastAt = Date.now();
    const ll = [p.coords.longitude, p.coords.latitude], acc = p.coords.accuracy || 0, alt = this.altitude(p, ll);
    if (!replay) this.record(ll, acc, alt, p.timestamp || Date.now());
    setSrc('me', { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'Point', coordinates: ll }, properties: { acc: Math.max(1, acc), mpp: MPP0 * Math.cos(ll[1] * Math.PI / 180) } }] });
    if (this.h) this.onHike(ll, p); else this.anywhere(ll, acc, alt);
    this.camera(ll);
  },
  /* the middle of the part of the map you can see: above the sheet and the bar on a phone, right of the panel on
     a computer */
  offset() {
    const hud = $('#trailHud'), hh = hud.hidden ? 0 : hud.offsetHeight + 12, pn = $('#panel');
    return isPhone() ? [0, -Math.round(((pn ? pn.offsetHeight : 0) + hh) / 2)] : [Math.round((pn ? pn.offsetWidth : 0) / 2), -Math.round((hh + 12) / 2)];
  },
  camera(ll) {
    if (!map) return;
    if (this.first) { this.first = false; map.easeTo({ center: ll, zoom: Math.max(map.getZoom(), 14), offset: this.offset(), duration: 900 }); return; }
    if (!this.follow) return;
    if (map.isMoving()) { this.pending = ll; return; }
    map.easeTo({ center: ll, offset: this.offset(), duration: 700 });
  },
  recenter() {
    this.follow = true; this.pending = null; this.buttons();
    if (this.last && map) map.easeTo({ center: [this.last.coords.longitude, this.last.coords.latitude], zoom: Math.max(map.getZoom(), 14), offset: this.offset(), duration: 700 });
  },
  buttons() { $('#trailCenter').hidden = !this.on || this.follow; },
  /* height: the phone's own figure when it gives one, else the terrain model (Open-Meteo), asked at most once a
     minute and only after moving */
  altitude(p, ll) {
    const a = p.coords.altitude;
    if (a != null && isFinite(a) && (p.coords.altitudeAccuracy == null || p.coords.altitudeAccuracy <= 50)) return a;
    const k = this.alt;
    if ((!k || havLL(k.ll, ll) > 0.08) && Date.now() - this.altAsk > 60e3) {
      this.altAsk = Date.now();
      fetchT(`https://api.open-meteo.com/v1/elevation?latitude=${ll[1].toFixed(5)}&longitude=${ll[0].toFixed(5)}`, {}, 10000).then(r => r.json()).then(j => {
        const e = j && j.elevation && j.elevation[0]; if (e != null && isFinite(e)) this.alt = { ll, e };
      }).catch(() => { });
    }
    return k && havLL(k.ll, ll) < 0.25 ? k.e : null;
  },
  /* nearest point of the line: index of the segment, how far along it, and the distance to it in metres */
  nearest(ll) {
    const c = this.c, kx = Math.cos(ll[1] * Math.PI / 180) * 111320, ky = 110540; let best = { d: Infinity, i: 0, t: 0 };
    for (let i = 0; i < c.length - 1; i++) {
      const ax = (c[i][0] - ll[0]) * kx, ay = (c[i][1] - ll[1]) * ky, bx = (c[i + 1][0] - ll[0]) * kx, by = (c[i + 1][1] - ll[1]) * ky;
      const dx = bx - ax, dy = by - ay, len = dx * dx + dy * dy, t = len ? clamp(-(ax * dx + ay * dy) / len, 0, 1) : 0;
      const d = Math.hypot(ax + dx * t, ay + dy * t);
      if (d < best.d) best = { d, i, t };
    }
    return best;
  },
  onHike(ll, p) {
    const n = this.nearest(ll), c = this.c, h = this.h;
    const tot = this.cum[this.cum.length - 1], along = this.cum[n.i] + (this.cum[n.i + 1] - this.cum[n.i]) * n.t;
    let up = 0; for (let i = n.i + 1; i < c.length; i++) { const a = c[i - 1][2], b = c[i][2]; if (a != null && b != null && b > a) up += (b - a) * (i === n.i + 1 ? 1 - n.t : 1); }
    /* an out-and-back line is traced one way: the way back is the same line again */
    const back = h.ty === 'out', leftKm = (tot - along) + (back ? tot : 0);
    const off = n.d > Math.max(60, (p.coords.accuracy || 0) * 1.5);
    $('#trailTitle').innerHTML = `${esc(h.n)}<small>${off ? `About ${Math.round(n.d / 10) * 10} m off the marked line. ` : ''}${back ? `${fmtKm(tot - along)} and ↑ ${fmtM(up)} to the top, ${fmtKm(leftKm)} in all` : `${fmtKm(leftKm)} and ↑ ${fmtM(up)} to go`}${p.coords.accuracy > 40 ? ` · position ±${Math.round(p.coords.accuracy)} m` : ''}</small>`;
    $('#trailProg').style.width = (along / tot * 100).toFixed(1) + '%';
  },
  /* the hike whose start is closest, within 5 km */
  nearStart(ll) {
    let best = null;
    for (const h of HK) { const d = hav(h.start, [ll[1], ll[0]]); if (d < 5 && (!best || d < best.d)) best = { h, d }; }
    return best;
  },
  anywhere(ll, acc, alt) {
    const t = this.tr, bits = [];
    if (alt != null) bits.push(fmtM(alt));
    if (t && t.km >= 0.05) { const min = (t.pts[t.pts.length - 1][3] - t.pts[0][3]) / 60; bits.push(`walked ${fmtKm(t.km)}${t.up >= 5 ? ', ↑ ' + fmtM(t.up) : ''}${min >= 1 ? ' in ' + fmtDur(min) : ''}`); }
    if (acc > 40) bits.push(`position ±${Math.round(acc)} m`);
    const n = this.nearStart(ll), dist = n ? (n.d < 1 ? Math.max(10, Math.round(n.d * 100) * 10) + ' m' : fmtKm(n.d)) : '';
    $('#trailTitle').innerHTML = `Your position<small>${bits.join(' · ') || 'Following you'}</small>${n ? `<button type="button" class="trail-near" data-hike="${esc(n.h.id)}">${n.d < 0.15 ? `At the start of ${esc(n.h.n)}` : `Nearest start: ${esc(n.h.n)} · ${dist}`}</button>` : ''}`;
  },
  /* the trace: a point every few metres, skipping poor fixes and impossible jumps; climb counted in steps of 4 m
     so the noise of the height does not add up */
  record(ll, acc, alt, ts) {
    if (acc > 50) return;
    let t = this.tr; if (!t) t = this.tr = { pts: [], km: 0, up: 0, base: null };
    const pts = t.pts, last = pts[pts.length - 1], sec = Math.round(ts / 1000);
    if (last) {
      const d = havLL(last, ll), m = d * 1000;
      if (m < Math.max(8, acc * 0.6)) return;
      if (m / Math.max(1, sec - last[3]) > 50) return;
      t.km += d;
    }
    if (pts.length >= 20000) return;
    const a = alt != null ? Math.round(alt) : null;
    if (a != null) { if (t.base == null) t.base = a; else if (a >= t.base + 4) { t.up += a - t.base; t.base = a; } else if (a <= t.base - 4) t.base = a; }
    pts.push([Math.round(ll[0] * 1e5) / 1e5, Math.round(ll[1] * 1e5) / 1e5, a, sec]);
    this.draw();
    if (Date.now() - this.savedAt > 15e3) this.saveTrace();
  },
  draw() { const p = this.tr ? this.tr.pts : []; setSrc('mytrack', p.length > 1 ? { type: 'FeatureCollection', features: [{ type: 'Feature', geometry: { type: 'LineString', coordinates: p.map(q => [q[0], q[1]]) }, properties: {} }] } : EMPTY); },
  loadTrace() {
    const fresh = t => t && Array.isArray(t.pts) && t.pts.length && Date.now() - t.pts[t.pts.length - 1][3] * 1000 < TRACE_GAP;
    if (!fresh(this.tr)) {
      const saved = LS.get('trace', null);
      this.tr = fresh(saved) ? saved : null;
      if (!this.tr) LS.del('trace');
      else if (this.tr.km >= 0.05) { const d = new Date(this.tr.pts[0][3] * 1000); toast(`Continuing your walk from ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, 3500); }
    }
    this.draw();
  },
  saveTrace() { this.savedAt = Date.now(); if (this.tr && this.tr.pts.length) LS.set('trace', this.tr); },
  clearTrace() { this.tr = null; LS.del('trace'); setSrc('mytrack', EMPTY); },
  /* Stop: a walk worth keeping gets the choice; a short one just stops */
  ask() {
    const t = this.tr;
    if (!t || t.km < 0.2 || t.pts.length < 3) return this.halt();
    const min = (t.pts[t.pts.length - 1][3] - t.pts[0][3]) / 60;
    Dlg.open({
      title: 'Stop following?',
      body: `<p style="margin:0">This walk: <b>${fmtKm(t.km)}</b>${t.up >= 5 ? `, ↑ <b>${fmtM(t.up)}</b>` : ''}${min >= 1 ? `, <b>${fmtDur(min)}</b>` : ''}.</p>
        <p class="muted" style="margin:10px 0 0">Add it to the logbook as one of your hikes or as a new one. If you stop without adding it, it is kept on this phone for two hours: follow again to continue it.</p>`,
      foot: `<button type="button" class="btn ghost" data-close>Keep following</button><button type="button" class="btn ghost" id="tsStop">Stop</button><button type="button" class="btn primary" id="tsLog">Add to logbook</button>`,
      onOpen: f => {
        f.querySelector('#tsStop').onclick = () => { $('#dlg').close(); this.halt(); };
        f.querySelector('#tsLog').onclick = () => { $('#dlg').close(); this.halt(); this.toLog(); };
      },
      onSubmit: () => false
    });
  },
  halt() {
    this.on = false;
    if (this.watch != null) { navigator.geolocation.clearWatch(this.watch); this.watch = null; }
    if (this.lock) { this.lock.release().catch(() => { }); this.lock = null; }
    this.saveTrace();
    $('#trailHud').hidden = true; $('#trailCenter').hidden = true; $('#btnLocate').setAttribute('aria-pressed', false);
    setSrc('me', EMPTY); setSrc('mytrack', EMPTY);
  },
  stop() { this.halt(); },
  /* the walk as a GPX file, handed to the import: it asks which hike it was (or makes a new one), then the
     logbook entry opens with the distance, climb and time */
  async toLog() {
    const t = this.tr; if (!t || t.pts.length < 2) return toast('Nothing to add yet');
    let c = t.pts.map(p => [p[0], p[1], p[2]]);
    if (c.some(p => p[2] == null)) { toast('Getting the heights…'); try { c = await fillElevation(c); } catch (e) { } }
    const iso = s => new Date(s * 1000).toISOString(), d0 = new Date(t.pts[0][3] * 1000);
    const day = new Date(d0.getTime() - d0.getTimezoneOffset() * 6e4).toISOString().slice(0, 10), name = `Walk on ${fmtDate(day, { wd: true })}`;
    const gpx = `<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="Cordée" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>${esc(name)}</name><trkseg>`
      + t.pts.map((p, i) => `<trkpt lat="${p[1]}" lon="${p[0]}">${c[i][2] != null ? `<ele>${Math.round(c[i][2])}</ele>` : ''}<time>${iso(p[3])}</time></trkpt>`).join('')
      + '</trkseg></trk></gpx>';
    this.clearTrace();
    Gpx.import([new File([gpx], name + '.gpx', { type: 'application/gpx+xml' })]);
  }
};

/* ───────────── Year in review ───────────── */
const Review = {
  open(year) {
    const all = logs(); if (!all.length) return toast('Log a few hikes first, then look back at the year here.');
    const years = [...new Set(all.map(l => l.date.slice(0, 4)))].sort().reverse(), y = year && years.includes(year) ? year : years[0];
    const L = all.filter(l => l.date.startsWith(y)).reverse(), H = l => HBY[l.hike];
    const km = l => l.km || H(l).km, up = l => l.up ?? H(l).up;
    const tot = (f) => L.reduce((s, l) => s + f(l), 0), maxBy = f => L.reduce((b, l) => !b || f(l) > f(b) ? l : b, null);
    const before = new Set(all.filter(l => l.date < y).map(l => H(l).ar)), newAreas = [...new Set(L.map(l => H(l).ar))].filter(a => !before.has(a));
    const big = maxBy(up), long = maxBy(km), high = maxBy(l => H(l).mx);
    const timed = L.filter(l => l.dur > 0 && logDin(l) > 0), fast = timed.reduce((b, l) => !b || l.dur / logDin(l) < b.dur / logDin(b) ? l : b, null);
    const stars = L.filter(l => l.rating === 5), dogDays = L.filter(l => l.dog).length;
    const months = Array(12).fill(0); L.forEach(l => months[+l.date.slice(5, 7) - 1]++); const mMax = Math.max(1, ...months);
    const photos = L.flatMap(l => l.photos || []).slice(0, 8);
    const li = (label, l, extra) => l ? `<li>${esc(label)}: <b>${esc(H(l).n)}</b><span>${fmtDate(l.date, { wd: true })} · ${extra}</span></li>` : '';
    Dlg.open({
      title: `${hasNames() ? S.names.filter(Boolean).join(' & ') + ': ' : ''}${y} in the mountains`,
      body: `${years.length > 1 ? `<label class="field">Year<select id="yrSel">${years.map(v => `<option ${v === y ? 'selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
        <div class="yr-grid"><div><b>${L.length}</b><span>outing${L.length === 1 ? '' : 's'}</span></div><div><b>${Math.round(tot(km))}</b><span>kilometres</span></div><div><b>${nf.format(Math.round(tot(up)))}</b><span>metres up</span></div>
        <div><b>${Math.round(tot(l => l.dur || 0) / 60)}</b><span>hours out</span></div><div><b>${new Set(L.map(l => H(l).c)).size}</b><span>countr${new Set(L.map(l => H(l).c)).size === 1 ? 'y' : 'ies'}</span></div><div><b>${dogDays}</b><span>with ${esc(dogName() || 'the dog')}</span></div></div>
        <div class="yr-months" aria-hidden="true">${months.map(n => `<i style="height:${Math.round(n / mMax * 100)}%" title="${n}"></i>`).join('')}</div><div class="yr-mlabels">${MONTHS.map(m => `<span>${m[0]}</span>`).join('')}</div>
        <ul class="yr-list">${li('Biggest climb', big, '↑ ' + fmtM(big ? up(big) : 0))}${li('Longest day', long, fmtKm(long ? km(long) : 0))}${li('Highest point', high, fmtM(high ? H(high).mx : 0))}
        ${fast ? li('Fastest against the signpost', fast, `${fmtDur(fast.dur)} for a ${fmtDur(logDin(fast))} signpost`) : ''}
        ${stars.length ? `<li>Five stars: <b>${stars.slice(0, 4).map(l => esc(H(l).n)).join(', ')}</b>${stars.length > 4 ? `<span>and ${stars.length - 4} more</span>` : ''}</li>` : ''}
        ${newAreas.length ? `<li>New ground: <b>${newAreas.map(esc).join(', ')}</b></li>` : ''}</ul>
        ${photos.length ? `<div class="yr-photos">${photos.map(p => `<img data-ph="${p.id}" alt="">`).join('')}</div>` : ''}`,
      foot: `<button type="button" class="btn ghost" data-close>Close</button><button type="button" class="btn primary" id="yrPlay">${ic('i-play')}Play it on the map</button>`,
      onOpen: f => {
        f.querySelectorAll('img[data-ph]').forEach(img => Album.load(img));
        const sel = f.querySelector('#yrSel'); if (sel) sel.onchange = () => Review.open(sel.value);
        f.querySelector('#yrPlay').onclick = () => { $('#dlg').close(); Fly.year(y); };
      },
      onSubmit: () => false
    });
  }
};

/* Names, dog, home base and pace travel with the logbook, so a new device needs no setup. */
function shareSettings() {
  putItem('cfg:settings', 'cfg', { names: S.names, dogName: S.dogName, dogSize: S.dogSize, home: S.home, pace: S.pace });
  LS.set('cfgApplied', ITEMS['cfg:settings'].u);
}
function applyCloudSettings() {
  const it = ITEMS['cfg:settings'];
  if (!it || it.x || !it.d || LS.get('cfgApplied') === it.u) return;
  const prevHome = homeKey(), d = it.d;
  if (Array.isArray(d.names)) S.names = [d.names[0] || '', d.names[1] || ''];
  if (typeof d.dogName === 'string') S.dogName = d.dogName;
  if (d.dogSize) S.dogSize = d.dogSize;
  if (d.home && isFinite(d.home.lat)) S.home = Object.assign({}, S.home, d.home);
  if (d.pace) S.pace = Object.assign({}, S.pace, d.pace);
  saveSettings(); LS.set('cfgApplied', it.u); brandLine();
  if ($('#dlg').open && $('#dlgTitle').textContent === 'Welcome to Cordée' && hasNames()) $('#dlg').close();
  if (homeKey() !== prevHome) { pushHome(); loadDrive().then(() => UI.refresh()); }
}

/* ───────────── Sync (Supabase, optional) ───────────── */
const SUPA_JS = 'vendor/supabase.js';   // 2.117.3
const SYNC_SQL = `create table if not exists public.cordee_items (
  id text primary key,
  kind text not null,
  data jsonb,
  deleted boolean not null default false,
  client_ts timestamptz not null,
  updated_at timestamptz not null default now(),
  owner uuid not null default auth.uid()
);
create index if not exists cordee_items_updated on public.cordee_items (updated_at);
alter table public.cordee_items enable row level security;
drop policy if exists "owner only" on public.cordee_items;
create policy "owner only" on public.cordee_items for all
  using (auth.uid() = owner) with check (auth.uid() = owner);
create or replace function public.cordee_touch() returns trigger
  language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
drop trigger if exists cordee_touch on public.cordee_items;
create trigger cordee_touch before insert or update on public.cordee_items
  for each row execute function public.cordee_touch();`;
const Sync = {
  sb: null, busy: false, status: 'off', msg: '', started: false,
  soon: debounce(() => Sync.run(), 3000),
  shared: () => !!(window.Cloud && Cloud.configured()),
  configured() { return this.shared() || !!(S.sync.url && S.sync.key); },
  async client() {
    if (this.sb) return this.sb; if (!this.configured()) return null;
    if (this.shared()) return (this.sb = await Cloud.client());
    if (!window.supabase) await loadScript(SUPA_JS);
    this.sb = window.supabase.createClient(S.sync.url, S.sync.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'cordee-auth' } });
    return this.sb;
  },
  async signIn(email, password) {
    const sb = await this.client(); if (!sb) throw new Error('Enter the project URL and key first');
    const { error } = await sb.auth.signInWithPassword({ email, password }); if (error) throw error;
    if (this.shared() && !(await Cloud.session())) throw new Error(Cloud.msg); // this browser had no room to put another account's data away
    await this.run(true);
  },
  async signOut() { try { const sb = await this.client(); if (sb) await sb.auth.signOut(); } catch (e) { } this.setStatus('off', 'Signed out'); },
  /* Items synced before accounts were told apart (December 2026, see cloud.js): are the ones on this device this account's?
     A synced item is in the table under its owner, so it is enough to look. If they are not, all of Cordée's data on this
     device is put away, unmerged; if they are among what was put away earlier, it comes back. Either way the page starts again. */
  async whose(sb, me) {
    const mine = k => k.startsWith('cordee.'), was = LS.get('lastPull'), items = was == null ? Cloud.strays('cordee.items') : ITEMS;
    const all = Object.entries(items || {}), synced = all.filter(([, v]) => v && v.dirty === false);
    if (all.length) {
      const have = new Set();
      for (let from = 0; ; from += 1000) {
        const { data, error } = await sb.from('cordee_items').select('id').eq('owner', me).order('id', { ascending: true }).range(from, from + 999);
        if (error) throw error;
        data.forEach(r => have.add(this.local(r.id, me)));
        if (data.length < 1000) break;
      }
      const known = synced.length ? synced.every(([id]) => have.has(id)) : all.some(([id]) => have.has(id)) || (was != null && !have.size && was < '1971');
      if (!Cloud.here(me)) return false;
      if (was != null && !known) { Cloud.disown(mine); return false; }
      if (was == null && known) { Cloud.reclaim(mine); return false; }
    }
    LS.set('owner', me); return true;
  },
  /* The table has one list of ids for all accounts, and some ids are fixed (cfg:settings, hike:…). Where another account
     has one already, this account's copy is stored as "<account>/<id>". */
  local: (id, me) => id.startsWith(me + '/') ? id.slice(me.length + 1) : id,
  async run(full = false) {
    if (this.busy || !this.configured()) return; this.busy = true;
    try {
      const sb = await this.client(); const { data: { session } } = await sb.auth.getSession();
      if (!session) { this.setStatus('off', 'Not signed in'); return; }
      const me = session.user.id, tells = this.shared() && !!Cloud.here, here = () => !tells || Cloud.here(me); // false: another account has the device now, and the page starts again
      if (!here()) return;
      this.setStatus('busy', 'Syncing…');
      if (tells && LS.get('owner') !== me && !(await this.whose(sb, me))) return;
      const since = full ? '1970-01-01T00:00:00Z' : LS.get('lastPull', '1970-01-01T00:00:00Z');
      let from = 0, maxU = since, changed = false;
      for (; ;) {
        const { data, error } = await sb.from('cordee_items').select('id,kind,data,deleted,client_ts,updated_at').eq('owner', me).gt('updated_at', since).order('updated_at', { ascending: true }).range(from, from + 999);
        if (!here()) return;
        if (error) throw error;
        for (const row of data) {
          const id = this.local(row.id, me), loc = ITEMS[id], rt = new Date(row.client_ts).getTime();
          if (!loc || rt > new Date(loc.u).getTime()) { ITEMS[id] = { k: row.kind, d: row.data, x: row.deleted, u: new Date(rt).toISOString(), dirty: false }; changed = true; }
          if (row.updated_at > maxU) maxU = row.updated_at;
        }
        if (data.length < 1000) break; from += 1000;
      }
      const dirty = Object.entries(ITEMS).filter(([, v]) => v.dirty);
      for (let i = 0; i < dirty.length; i += 200) {
        const part = dirty.slice(i, i + 200);
        const put = pre => sb.from('cordee_items').upsert(part.map(([id, v]) => ({ id: pre + id, owner: me, kind: v.k, data: v.d, deleted: !!v.x, client_ts: v.u })), { onConflict: 'id' });
        let { error } = await put(''); if (!here()) return;
        if (error && (error.code === '42501' || /row-level/i.test(error.message))) { ({ error } = await put(me + '/')); if (!here()) return; }
        if (error) throw error;
        part.forEach(([id, v]) => { if (ITEMS[id] && ITEMS[id].u === v.u) ITEMS[id].dirty = false; });
      }
      LS.set('lastPull', maxU); storeItems();
      if (changed) { applyCloudSettings(); rebuildHikes(); UI.refresh(); if (UI.state.tab === 'log') UI.renderLog(); if (UI.state.tab === 'photos') Album.render(); }
      setTimeout(() => Album.upload(), 500);
      this.setStatus('ok', 'Synced at ' + new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    } catch (e) { console.warn('sync', e); this.setStatus('err', 'Sync failed: ' + (e.message || e)); }
    finally { this.busy = false; }
  },
  setStatus(s, msg) {
    this.status = s; this.msg = msg;
    const b = $('#btnSync'); if (b) { b.hidden = !this.configured(); b.className = 'icon-btn' + (s === 'ok' ? ' ok' : s === 'err' ? ' err' : ''); b.title = msg; b.setAttribute('aria-label', 'Sync: ' + msg); }
    for (const el of [$('#syncStatus'), $('#syncLine')]) if (el) el.textContent = msg;
  },
  start() {
    if (!this.configured()) { this.setStatus('off', 'Not set up'); return; }
    this.run();
    if (this.started) return; this.started = true;
    setInterval(() => this.run(), 5 * 60e3);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') this.run(); });
  }
};

/* ───────────── Boot ───────────── */
function bindControls() {
  $$('.tabs [role=tab]').forEach(b => b.onclick = () => UI.setTab(b.dataset.tab));
  $('#q').value = UI.state.q || '';
  $('#q').addEventListener('input', e => { UI.state.q = e.target.value; UI.refreshSoon(); });
  $('#sortSel').value = UI.state.sort; $('#sortSel').onchange = e => { UI.state.sort = e.target.value; UI.renderList(); UI.save(); };
  $('#inView').checked = UI.state.inView; $('#inView').onchange = e => { UI.state.inView = e.target.checked; UI.renderList(); UI.save(); };
  $('#btnAddHike').onclick = () => Builder.start();
  $('#btnDraw').onclick = () => { if (Builder.on) return; Builder.start(); };
  $('#btnAsk').onclick = () => Dlg.ask(UI.state.q || '');
  $('#btnSettings').onclick = () => Dlg.settings();
  $('#btnSync').onclick = () => { toast(Sync.msg || 'Syncing'); Sync.run(true); };
  const bm = $('#baseMenu');
  const syncBase = () => { $$('#baseMenu [data-base]').forEach(b => b.setAttribute('aria-checked', b.dataset.base === S.base)); $('#optContours').checked = S.contours; $('#optTrails').checked = S.trails; };
  $('#btnBase').onclick = () => { bm.hidden = !bm.hidden; $('#btnBase').setAttribute('aria-expanded', !bm.hidden); syncBase(); };
  $$('#baseMenu [data-base]').forEach(b => b.onclick = () => { setBase(b.dataset.base); syncBase(); bm.hidden = true; $('#btnBase').setAttribute('aria-expanded', false); });
  $('#optContours').onchange = e => { S.contours = e.target.checked; saveSettings(); restyle(); };
  $('#optTrails').onchange = e => { S.trails = e.target.checked; saveSettings(); restyle(); };
  document.addEventListener('click', e => { if (!bm.hidden && !e.target.closest('#baseMenu,#btnBase')) { bm.hidden = true; $('#btnBase').setAttribute('aria-expanded', false); } });
  $('#btn3d').setAttribute('aria-pressed', S.threeD); $('#btn3d').onclick = () => set3D(!S.threeD);
  $('#btnWx').setAttribute('aria-pressed', UI.state.wxOnMap); $('#btnWx').onclick = () => UI.setWxOnMap(!UI.state.wxOnMap);
  $('#wxOnMap').onchange = e => UI.setWxOnMap(e.target.checked);
  $('#btnExplore').onclick = () => Explore.toggle();
  $('#btnHome').onclick = () => { UI.closeDetail(); fitRegion(); };
  $('#btnLogNew').onclick = () => Dlg.log(null);
  $('#btnGpx').onclick = () => $('#fileGpx').click();
  $('#fileGpx').onchange = e => { Gpx.import([...e.target.files]); e.target.value = ''; };
  $('#fileBackup').onchange = e => { if (e.target.files[0]) Backup.import(e.target.files[0]); e.target.value = ''; };
  $('#btnYear').onclick = () => Fly.year();
  $('#btnReview').onclick = () => Review.open();
  $('#flyStop').onclick = () => Fly.stop();
  $('#trailStop').onclick = () => Trail.ask();
  $('#trailCenter').onclick = () => Trail.recenter();
  /* the nearest start opens that hike without flying away; the sheet that opens is then kept clear of the dot */
  $('#trailHud').addEventListener('click', e => { const b = e.target.closest('[data-hike]'); if (!b || !HBY[b.dataset.hike]) return; UI.openHike(b.dataset.hike, { noFly: true }); setTimeout(() => { if (Trail.on && Trail.follow) Trail.recenter(); }, 400); });
  $('#btnLocate').onclick = () => { if (!Trail.on) Trail.startFree(); else if (!Trail.follow) Trail.recenter(); else Trail.ask(); };
  document.addEventListener('visibilitychange', () => { if (!Trail.on) return; if (document.visibilityState === 'visible') Trail.keepAwake(); else Trail.saveTrace(); });
  addEventListener('pagehide', () => { if (Trail.on) Trail.saveTrace(); });
  $('#mapMsgCancel').onclick = () => Pick.stop();
  $('#editUndo').onclick = () => Edit.undo(); $('#editCancel').onclick = () => Edit.stop(); $('#editSave').onclick = () => Edit.save();
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || $('#dlg').open || ($('#pv') && $('#pv').open)) return;
    if (Builder.on) { if (Builder.popup) { Builder.popup.remove(); Builder.popup = null; } return; }
    if (Fly.on) Fly.stop(); else if (Pick.on) Pick.stop(); else if (Edit.on) Edit.stop(); else if (UI.detailId) UI.closeDetail();
  });
  addEventListener('hashchange', () => { const m = location.hash.match(/^#hike-(.+)$/); if (m && HBY[m[1]] && UI.detailId !== m[1] && !Builder.on) UI.openHike(m[1]); });
  matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (S.theme === 'system') { restyle(); if (UI.detailId) UI.openHike(UI.detailId, { noFly: true }); } });
}
/* What a map button does, in words: on hover, on keyboard focus, and when it is held down on a touch screen. */
function bindTips() {
  $$('#mapCtrls .ctrl').forEach(b => {
    let t = 0, held = false; const off = () => { clearTimeout(t); setTimeout(() => b.classList.remove('tip'), held ? 1200 : 0); };
    b.addEventListener('pointerdown', e => { held = false; if (e.pointerType === 'mouse') return; t = setTimeout(() => { held = true; b.classList.add('tip'); }, 450); });
    for (const k of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(k, off);
    b.addEventListener('contextmenu', e => e.preventDefault());
    b.addEventListener('click', e => { if (held) { held = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  });
}
function boot() {
  applyTheme(); rebuildHikes(); brandLine();
  Media.init(); UI.buildFind(); bindControls(); bindTips(); Sheet.init();
  UI.compute();
  UI.setTab(['hikes', 'find', 'weather', 'log', 'photos'].includes(UI.state.tab) ? UI.state.tab : 'hikes');
  if (window.maplibregl) initMap();
  else $('#map').innerHTML = '<div class="empty" style="padding-top:30vh"><strong>The map library did not load</strong>Check the internet connection and reload.</div>';
  UI.refresh();
  if (UI.state.wxOnMap) UI.setWxOnMap(true);
  const m = location.hash.match(/^#hike-(.+)$/); if (m && HBY[m[1]]) setTimeout(() => UI.openHike(m[1]), 700);
  /* the picks wait a moment for the forecast, then do without it and say so */
  setTimeout(() => { if (!Weekend.waited) { Weekend.waited = true; Weekend.render(); } }, 4000);
  const wx = () => loadOverview().then(() => { Weekend.wxState = 'ok'; }, e => { Weekend.wxState = 'failed'; if (!WX) toast('Weather unavailable: ' + e.message, 4000); }).then(() => { Weekend.waited = true; UI.syncFind(); UI.refresh(); UI.renderMapDaybar(); if (UI.state.tab === 'weather') UI.renderWeather(); });
  wx(); setInterval(wx, 30 * 6e4);
  loadDrive().then(() => UI.refresh());
  const snow = () => loadSnow().then(() => { UI.refresh(); if (UI.detailId && HBY[UI.detailId]) UI.loadDetailWeather(HBY[UI.detailId]); }).catch(e => console.warn('snow', e.message));
  snow(); setInterval(snow, 3 * 3600e3);
  Update.start();
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  Sync.start();
  setTimeout(() => Album.upload(), 6000);
  loadShippedRoutes().then(got => {
    Media.redraw();
    if (got) { pushHikeData(); if (UI.detailId && HBY[UI.detailId]) UI.openHike(UI.detailId, { noFly: true }); }
  }).finally(() => setTimeout(() => Routes.background(), 3500));
  loadCatalogue().then(changed => {
    if (!changed) return;
    rebuildHikes(); UI.refresh();
    if (UI.detailId && HBY[UI.detailId]) UI.openHike(UI.detailId, { noFly: true });
    loadOverview().then(() => UI.refresh()).catch(() => { });
    loadDrive().then(() => UI.refresh());
  });
  if (!hasNames() && !LS.get('welcomed', 0) && !m) setTimeout(() => { if (!$('#dlg').open) Dlg.welcome(); }, 900);
}
document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', boot) : boot();
