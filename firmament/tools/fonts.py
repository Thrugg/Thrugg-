# Firmament — makes the three font files from Gentium 7 (SIL OFL 1.1): only the letters the atlas needs, renamed because the
# licence keeps the names "Gentium" and "SIL" for unmodified copies.
#   npm pack @fontsource/gentium  (unpack it), pip install fonttools brotli, then:
#   python3 firmament/tools/fonts.py path/to/package/files firmament/fonts
import os, sys
from fontTools import subset
from fontTools.ttLib import TTFont
src, out = sys.argv[1], sys.argv[2]
LATIN = [(0x20, 0x7e), (0xa0, 0x36f), (0x1ab0, 0x1abe), (0x1dc0, 0x1dc4), (0x1e00, 0x1eff), (0x2000, 0x200d), (0x2010, 0x2027), (0x202f, 0x203a), (0x2044, 0x2044), (0x20ac, 0x20ac), (0x2116, 0x2116), (0x2190, 0x2193), (0x2212, 0x2212), (0x25cc, 0x25cc), (0xa720, 0xa727), (0xa78b, 0xa78c)]
MORE = [(0x370, 0x3ff), (0x1f00, 0x1fff), (0x400, 0x45f), (0x490, 0x4ff)]      # Greek and Cyrillic, upright only
for name, file, ranges in [('regular', 'gentium-latin-400-normal', LATIN + MORE), ('italic', 'gentium-latin-400-italic', LATIN), ('bold', 'gentium-latin-800-normal', LATIN)]:
    f = TTFont(os.path.join(src, file + '.woff2')); o = subset.Options(); o.flavor = 'woff2'; o.hinting = False; o.name_IDs = ['*']; o.notdef_outline = True
    o.layout_features = ['kern', 'mark', 'mkmk', 'ccmp', 'locl', 'liga', 'calt', 'lnum', 'onum', 'pnum', 'tnum']; o.drop_tables += ['Silf', 'Glat', 'Gloc', 'Feat', 'Sill', 'Silt', 'DSIG', 'FFTM']
    s = subset.Subsetter(o); s.populate(unicodes=[c for a, b in ranges for c in range(a, b + 1)]); s.subset(f); T = name.capitalize()
    f['name'].names = [r for r in f['name'].names if r.nameID in (0, 1, 2, 3, 4, 5, 6, 13, 14)]
    for r in f['name'].names:
        new = {1: 'Firmament Serif', 2: T, 3: 'FirmamentSerif-' + T, 4: 'Firmament Serif ' + T, 6: 'FirmamentSerif-' + T}.get(r.nameID)
        if new: r.string = new
    p = os.path.join(out, f'firmament-serif-{name}.woff2'); f.flavor = 'woff2'; f.save(p); print(p, os.path.getsize(p), len(f.getBestCmap()), 'characters')
