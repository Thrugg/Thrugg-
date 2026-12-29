/* Hub — reading the account. The only request for personal data in the whole app, and it only reads.
   Two locks: the question asks for the signed-in owner's rows, and every row that comes back must carry that owner. The lock that
   counts is a third one, row-level security in the database (SECURITY.md). */
export const APPS = ['forge', 'safety-net', 'nocturne', 'sillage', 'ladder'];
/* of three more apps one value each is kept, the rest is dropped on arrival: two can feed a rung of the Funds Ladder, Méridien has its streak */
const FEEDS = { 'gains-greeks': d => ({ cap: d.p?.cap }), ecurie: d => ({ ladder: d.ladder }), meridien: d => ({ streak: d.streak }) }, ALL = [...APPS, ...Object.keys(FEEDS)];
export async function readRows(client, uid) {
  const { data, error } = await client.from('app_state').select('owner,app,data,client_ts').eq('owner', uid).in('app', ALL);
  if (error) throw error; return sortOut(data, uid);
}
/* rows → { app: { data, at } }. Somebody else's row, an unknown app or no owner at all: left out. Unreadable data stays as null, so that
   the widget can say so. */
export function sortOut(rows, uid) {
  const out = {}; if (!uid || !Array.isArray(rows)) return out;
  for (const r of rows) {
    if (!r || r.owner !== uid || !ALL.includes(r.app)) continue; let d = r.data;
    if (typeof d === 'string') try { d = JSON.parse(d); } catch (e) { d = null; }
    if (!d || typeof d !== 'object' || Array.isArray(d)) d = null; else if (FEEDS[r.app]) d = FEEDS[r.app](d);
    const t = Date.parse(r.client_ts); out[r.app] = { data: d, at: Number.isFinite(t) ? t : null };
  }
  return APPS.some(a => out[a]) || out.meridien?.data?.streak ? out : {};                 // only what feeds a rung: nothing to show
}
/* why a request failed: 'expired' the session is over · 'net' no connection · 'other' the database refused or broke */
export function why(e, online = true) {
  const code = String(e?.code || ''), st = +e?.status || 0, m = String(e?.message || e || '');
  if (/^PGRST30[1-3]$/.test(code) || /AuthSessionMissing|AuthApiError|AuthInvalidJwt|AuthInvalidToken/.test(e?.name || '') && st !== 429 && st < 500 || /JWT expired|session_not_found|refresh_token_not_found|bad_jwt/i.test(code + ' ' + m)) return 'expired';
  if (!online || /AuthRetryableFetch/.test(e?.name || '') || /failed to fetch|networkerror|load failed|network request|fetch failed|timeout|aborted/i.test(m)) return 'net';
  return 'other';
}
