"""Draws the app icons from their SVG sources (src/logo/*.svg) with Pillow.

Each PNG carries the fingerprint of the SVG it was drawn from, so a build
redraws an icon only when its source has changed, and a test can tell when
somebody forgot to. Understands what the logos use: rect, polygon, circle,
a path of M and C with a round stroke, and a group with translate and scale.
"""
import hashlib, pathlib, re, struct, sys
import xml.etree.ElementTree as ET

ROOT = pathlib.Path(__file__).resolve().parent.parent
LOGOS = {'src/logo/cordee.svg': ['icon-180.png', 'icon-192.png', 'icon-512.png'], 'src/logo/apps.svg': ['apps/icon-180.png', 'apps/icon-192.png']}


def fingerprint(svg): return hashlib.sha256(svg.read_bytes()).hexdigest()[:16]


def drawn_from(png):
    """The fingerprint inside a PNG, or None."""
    if not png.exists(): return None
    b, i = png.read_bytes(), 8
    while i + 8 <= len(b):
        n, t = struct.unpack('>I4s', b[i:i + 8])
        if t == b'tEXt' and b[i + 8:].startswith(b'svg\0'): return b[i + 12:i + 8 + n].decode()
        i += 12 + n
    return None


def nums(s): return [float(x) for x in re.findall(r'-?\d*\.?\d+', s or '')]


def shapes(el, dx=0, dy=0, k=1):
    """Every shape in drawing order, in the 512 grid: (kind, points or box, colour, size)."""
    for e in el:
        if not isinstance(e.tag, str): continue
        tag, a = e.tag.split('}')[-1], e.attrib
        P = lambda v: [(v[i] * k + dx, v[i + 1] * k + dy) for i in range(0, len(v), 2)]
        N = lambda key: float(a.get(key, 0))
        if tag == 'g':
            t = re.search(r'translate\(([^)]*)\)', a.get('transform', '')); s = re.search(r'scale\(([^)]*)\)', a.get('transform', ''))
            tx, ty = nums(t.group(1)) if t else (0, 0); yield from shapes(e, dx + tx * k, dy + ty * k, k * (nums(s.group(1))[0] if s else 1))
        elif tag == 'rect': yield 'rect', P([N('x'), N('y'), N('x') + N('width'), N('y') + N('height')]), a['fill'], N('rx') * k
        elif tag == 'polygon': yield 'polygon', P(nums(a['points'])), a['fill'], 0
        elif tag == 'circle': yield 'circle', P([N('cx'), N('cy')]), a['fill'], N('r') * k
        elif tag == 'path':
            v, out = P(nums(a['d'])), []
            for i in range(0, len(v) - 1, 3):
                p = v[i:i + 4]
                for s in range(61):
                    t = s / 60; w = ((1 - t) ** 3, 3 * (1 - t) ** 2 * t, 3 * (1 - t) * t * t, t ** 3)
                    out.append((sum(w[j] * p[j][0] for j in range(4)), sum(w[j] * p[j][1] for j in range(4))))
            yield 'stroke', out, a['stroke'], N('stroke-width') * k
        else: raise ValueError(f'{tag}: not something tools/icons.py can draw')


def draw(svg, size, out):
    from PIL import Image, ImageDraw
    from PIL.PngImagePlugin import PngInfo
    W = size * 4; f = W / 512
    im = Image.new('RGB', (W, W)); d = ImageDraw.Draw(im)
    for kind, p, col, n in shapes(ET.parse(svg).getroot()):
        q = [(x * f, y * f) for x, y in p]; r = n * f
        if kind == 'rect': d.rounded_rectangle([*q[0], *q[1]], radius=r, fill=col) if r else d.rectangle([*q[0], *q[1]], fill=col)
        elif kind == 'polygon': d.polygon(q, fill=col)
        elif kind == 'circle': d.ellipse([q[0][0] - r, q[0][1] - r, q[0][0] + r, q[0][1] + r], fill=col)
        else:   # a round pen moved along the curve
            for (x0, y0), (x1, y1) in zip(q, q[1:]):
                m = max(1, int(max(abs(x1 - x0), abs(y1 - y0)) / max(1, r / 24)))
                for s in range(m + 1):
                    x, y = x0 + (x1 - x0) * s / m, y0 + (y1 - y0) * s / m; d.ellipse([x - r / 2, y - r / 2, x + r / 2, y + r / 2], fill=col)
    info = PngInfo(); info.add_text('svg', fingerprint(svg))
    im.resize((size, size), Image.LANCZOS).save(out, pnginfo=info, optimize=True)


def make_icons():
    for src, outs in LOGOS.items():
        svg = ROOT / src
        for o in outs:
            if drawn_from(ROOT / o) == fingerprint(svg): continue
            try: draw(svg, int(re.search(r'(\d+)\.png', o).group(1)), ROOT / o)
            except ImportError: sys.exit(f'{o} no longer matches {src}. Install Pillow (pip install pillow) and build again.')
            print('drew', o)
