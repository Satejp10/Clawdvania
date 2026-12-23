"""Paints the JSON shapes from map-preview.js with Pillow (no browser needed). Usage: ... | python3 map-preview.py out.png"""
import json, sys, re
from PIL import Image, ImageDraw, ImageFont
d = json.loads(sys.stdin.read())
img = Image.new('RGBA', (d['w'], d['h']), (20, 20, 28, 255))
def col(c):
    c = c.strip()
    m = re.match(r'rgba?\(([^)]+)\)', c)
    if m:
        v = [float(x) for x in m.group(1).split(',')]
        return (int(v[0]), int(v[1]), int(v[2]), int(round((v[3] if len(v) > 3 else 1) * 255)))
    c = c.lstrip('#')
    if len(c) == 3: c = ''.join(ch * 2 for ch in c)
    return tuple(int(c[i:i + 2], 16) for i in (0, 2, 4)) + (255,)
FONTS = {}
def font(spec):
    m = re.search(r'(\d+)px', spec); size = int(m.group(1)) if m else 24
    serif = 'Georgia' in spec or 'serif' in spec and 'sans' not in spec
    key = (size, serif, 'italic' in spec, '600' in spec)
    if key not in FONTS:
        names = (['DejaVuSerif-BoldItalic.ttf' if key[3] and key[2] else 'DejaVuSerif-Italic.ttf' if key[2] else 'DejaVuSerif-Bold.ttf' if key[3] else 'DejaVuSerif.ttf'] if serif else ['DejaVuSans.ttf'])
        f = None
        names = names + (['DejaVuSerif.ttf'] if serif else []) + ['DejaVuSans.ttf']
        for n in names:
            try: f = ImageFont.truetype(n, size); break
            except Exception: pass
        FONTS[key] = f or ImageFont.load_default()
    return FONTS[key]
def dashed(pts, dash):
    if not dash: return [pts]
    out, on, left, cur = [], True, dash[0], [pts[0]]; i = 0
    for a, b in zip(pts, pts[1:]):
        ax, ay = a; bx, by = b; seg = ((bx - ax) ** 2 + (by - ay) ** 2) ** 0.5; t = 0
        while seg - t > left:
            t += left; p = (ax + (bx - ax) * t / seg, ay + (by - ay) * t / seg)
            if on: cur.append(p); out.append(cur)
            cur = [p]; on = not on; i += 1; left = dash[i % len(dash)]
        left -= seg - t; cur.append(b)
    if on and len(cur) > 1: out.append(cur)
    return out
for op in d['ops']:
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0)); dr = ImageDraw.Draw(layer)
    c = col(op['c'])
    if op['k'] == 'fill':
        for sub in op['p']:
            if len(sub) >= 3: dr.polygon([tuple(p) for p in sub], fill=c)
    elif op['k'] == 'stroke':
        for sub in op['p']:
            for part in dashed([tuple(p) for p in sub], op.get('dash')):
                if len(part) > 1: dr.line(part, fill=c, width=max(1, int(round(op['w']))), joint='curve')
    elif op['k'] == 'text':
        f = font(op['font']); x, y = op['at']; bb = dr.textbbox((0, 0), op['t'], font=f); tw = bb[2] - bb[0]
        if op['align'] == 'center': x -= tw / 2
        elif op['align'] == 'right': x -= tw
        dr.text((x, y - (bb[3] + bb[1]) / 2), op['t'], font=f, fill=c)
    img.alpha_composite(layer)
ss = d['ss']; img = img.resize((d['w'] // ss, d['h'] // ss), Image.LANCZOS).convert('RGB'); img.save(sys.argv[1], quality=92)
