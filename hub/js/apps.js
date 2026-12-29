/* Hub — the apps, read from the page that lists them (apps/index.html), so there is one list to keep. Pure: text in, list out. Addresses in
   that page start from apps/, one level beside this one, so "../forge/" is right here too. */
const un = s => s.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim(), attr = (s, k) => new RegExp(`\\b${k}="([^"]*)"`).exec(s)?.[1] ?? null;
export function appsIn(html) {
  const out = []; for (const [, open, body] of String(html || '').matchAll(/<a\b([^>]*\bclass="app"[^>]*)>([\s\S]*?)<\/a>/g)) {
    const href = attr(open, 'href'), name = un(/<b>([\s\S]*?)<\/b>/.exec(body)?.[1] || ''), ic = /<span\b([^>]*\bclass="ic"[^>]*)>([\s\S]*?)<\/span>/.exec(body), img = ic && attr(/<img\b[^>]*>/.exec(ic[2])?.[0] || '', 'src'), away = /^https:\/\//.test(href || '');
    if (!name || !href || !(away || /^\.\.\/[a-z0-9-]*\/?$/.test(href))) continue;
    out.push({ href, name, away, icon: img && /^\.\.\/[\w./-]+\.png$/.test(img) ? img : null, letter: un(ic?.[2] || '') || name[0], paint: /^background:\s*([^;]+)/.exec(ic && attr(ic[1], 'style') || '')?.[1] || null });
  } return out;
}
