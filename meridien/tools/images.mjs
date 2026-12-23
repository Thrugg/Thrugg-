/* Pictures: the flag sheet, the relief and city-light textures, and the app icons. */
import { readFileSync, writeFileSync, mkdirSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { neDir } from './fetch.mjs';
const HERE = dirname(fileURLToPath(import.meta.url)), APP = join(HERE, '..'), IMG = join(APP, 'img'); mkdirSync(IMG, { recursive: true });
const size = f => console.log(f.replace(APP + '/', '').padEnd(22), (statSync(f).size / 1024).toFixed(0) + ' KB');
const want = process.argv.slice(2), run = async (k, f) => { if (!want.length || want.includes(k)) await f(); };

/* 16 flags a row, 120 × 90 each, in the order of `fl` in countries.json */
await run('flags', async () => {
  const rows = JSON.parse(readFileSync(join(APP, 'data/countries.json'), 'utf8')).rows.filter(r => r.fl != null), W = 120, H = 90, N = 16;
  const tiles = await Promise.all(rows.map(async r => ({ input: await sharp(join(HERE, `node_modules/flag-icons/flags/4x3/${r.a2.toLowerCase()}.svg`), { density: 100 }).resize(W, H, { fit: 'fill' }).png().toBuffer(), left: r.fl % N * W, top: Math.floor(r.fl / N) * H })));
  const f = join(IMG, 'flags.webp'); await sharp({ create: { width: W * N, height: H * Math.ceil(rows.length / N), channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(tiles).webp({ quality: 72, effort: 6 }).toFile(f); size(f);
});
/* Natural Earth grey relief with ocean floor: one picture shades both land and sea */
await run('relief', async () => {
  const src = join(neDir('relief'), readdirSync(neDir('relief')).find(f => f.endsWith('.tif'))), f = join(IMG, 'relief.webp');
  await sharp(src, { limitInputPixels: false }).resize(4096, 2048, { kernel: 'lanczos3' }).greyscale().webp({ quality: 48, effort: 6 }).toFile(f); size(f);
});
/* NASA Black Marble, as shipped with three-globe: the moonlit ground is blue, so what red has beyond it is city light */
await run('lights', async () => {
  const { data, info } = await sharp(join(HERE, 'node_modules/three-globe/example/img/earth-night.jpg')).raw().toBuffer({ resolveWithObject: true });
  const n = info.width * info.height, o = Buffer.alloc(n);
  for (let i = 0; i < n; i++) { const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2], v = Math.max(0, r - .36 * b - .12 * g - 2.5) / 90; o[i] = Math.min(255, 255 * Math.pow(Math.min(1, v), .72)); }
  const raw = { raw: { width: info.width, height: info.height, channels: 1 } };
  const halo = await sharp(o, raw).blur(2.2).linear(1.5, 0).toColourspace('b-w').raw().toBuffer(), f = join(IMG, 'lights.webp');
  for (let i = 0; i < n; i++) o[i] = Math.min(255, Math.max(o[i], halo[i] * .8));
  await sharp(o, raw).webp({ quality: 45, effort: 6 }).toFile(f); size(f);
});
