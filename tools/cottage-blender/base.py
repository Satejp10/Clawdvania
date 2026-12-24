"""Materials, big trees and small helpers for the Clawdvania cottage picture.

The tree class comes from the Lantern Grove scene; everything else here was made for this one.
World: X runs along the walk (the game's x minus 290), Y goes away from the viewer (minus the game's z), Z is up (the game's y minus 10).
"""
import lib
from common import *
from growth import *
from props import *
from mats import NB, tile, leaf, emit, stone, solid, plaster, wood

UPV = np.array([0, 0, 1.0])


# --------------------------------------------------------------------------
# noise for shapes
# --------------------------------------------------------------------------
def _h(i, j, s):
    v = np.sin(i * 127.1 + j * 311.7 + s * 74.7) * 43758.5453
    return v - np.floor(v)


def vnoise(x, y, s=0.0):
    x, y = np.asarray(x, float), np.asarray(y, float)
    i, j = np.floor(x), np.floor(y)
    u, v = smooth01(x - i), smooth01(y - j)
    return lerp(lerp(_h(i, j, s), _h(i + 1, j, s), u), lerp(_h(i, j + 1, s), _h(i + 1, j + 1, s), u), v) * 2 - 1


def fbm(x, y, s=0.0, o=4):
    a, t, n = 0.0, 0.5, 0.0
    x, y = np.asarray(x, float), np.asarray(y, float)
    for k in range(o):
        a = a + t * vnoise(x, y, s + k * 3.1)
        n += t
        x, y, t = x * 2.03 + 7.1, y * 2.03 - 3.7, t * 0.5
    return a / n


def st(a, b, x):
    return smooth01((np.asarray(x, float) - a) / (b - a))


# --------------------------------------------------------------------------
# materials
# --------------------------------------------------------------------------
def mossy(name, cols, moss=0.6, rough=0.85, bump=0.6, scale=1.0, tone=0.3, greens=('#24421f', '#5f8a35')):
    """Stone with moss wherever it faces up."""
    b = NB(name)
    p = b.pos()
    r = b.rnd()
    q = b.vadd(p, b.comb(b.m1('MULTIPLY', r, 17.0), b.m1('MULTIPLY', r, 5.0), 0))
    n = b.noise(q, 2.2 * scale, 5, 0.62, 0.4)
    f = b.noise(q, 26 * scale, 3, 0.6)
    k = len(cols) - 1
    c = b.ramp(n, [(0.3 + 0.4 * i / k, x) for i, x in enumerate(cols)])
    c = b.hsv(c, 0.5, 1.0, b.m1('MULTIPLY', b.rng(r, 0, 1, 1 - tone, 1 + tone * 0.6, False), b.rng(f, 0.3, 0.7, 0.85, 1.12)))
    nz = b.sep(b.n('ShaderNodeNewGeometry').outputs['Normal'])[2]
    m = b.m1('ADD', nz, b.m1('MULTIPLY', b.m1('SUBTRACT', b.noise(p, 3.1, 4, 0.65), 0.5), 1.5))
    m = b.rng(m, 0.95 - moss, 1.25 - moss)
    c = b.mix(m, c, b.mix(b.rng(b.noise(p, 14, 3, 0.6), 0.35, 0.65), *greens))
    h = b.m1('ADD', b.m1('MULTIPLY', n, 0.7), b.m1('MULTIPLY', f, 0.35))
    return b.finish(b.pbr(c, rough, normal=b.bump(h, bump, 0.03), Specular_IOR_Level=0.3))


def soft_card(name, col, glow, scale=(0.05, 0.55), foot=0.06, lo=0.34, hi=0.70, sides=0.0, top=0.30, dens=0.49):
    """Glowing, see-through sheet for mist, smoke and light shafts. UV x in metres (or 0..1 with sides), UV y 0..1."""
    b = NB(name)
    uv = b.sep(b.uv())
    r = b.rnd()
    n = b.noise(b.comb(b.m1('MULTIPLY', uv[0], scale[0]), b.m1('MULTIPLY', uv[1], scale[1]), b.m1('MULTIPLY', r, 40.0)), 1.0, 5, 0.58, 0.8)
    a = b.m1('MULTIPLY', b.rng(n, lo, hi), b.m1('MULTIPLY', b.rng(uv[1], 1.0, top), b.rng(uv[1], 0.0, foot)))
    if sides:
        e = b.m1('MULTIPLY', b.rng(uv[0], 0.0, sides), b.rng(uv[0], 1.0, 1.0 - sides))
        a = b.m1('MULTIPLY', a, e)
    em = b.n('ShaderNodeEmission', {'Color': srgb(col), 'Strength': glow}).outputs[0]
    lp = b.n('ShaderNodeLightPath').outputs
    a = b.m1('MULTIPLY', a, b.m1('MAXIMUM', lp['Is Camera Ray'], lp['Is Glossy Ray']))
    m = b.finish(b.mixs(b.m1('MULTIPLY', a, dens), b.n('ShaderNodeBsdfTransparent').outputs[0], em))
    m.surface_render_method = 'BLENDED'
    m.cycles.emission_sampling = 'NONE'
    return m


def ground_material():
    """Grass turf that turns to trodden earth where the mesh's 'rnd' value rises."""
    b = NB('Meadow')
    p = b.pos()
    r = b.rnd()
    a = b.noise(p, 1.1, 4, 0.6)
    f = b.noise(p, 32, 3, 0.7)
    g = b.mix(b.rng(a, 0.35, 0.65), '#24451f', '#4d7a2e')
    g = b.mix(b.m1('MULTIPLY', b.rng(f, 0.5, 0.75), 0.6), g, '#1f3317')
    e = b.ramp(b.noise(p, 5.0, 5, 0.65), [(0.3, '#4a3626'), (0.5, '#6d533a'), (0.72, '#8f7252')])
    k = b.m1('ADD', r, b.m1('MULTIPLY', b.m1('SUBTRACT', b.noise(p, 6.5, 4, 0.65), 0.5), 0.9))
    c = b.mix(b.rng(k, 0.42, 0.62), g, e)
    b.finish(b.pbr(c, 0.95, normal=b.bump(f, 0.7, 0.03), Specular_IOR_Level=0.2))


def cool_greens(k):
    """At blue hour the greens lean to teal."""
    for m in bpy.data.materials:
        if not m.name.startswith(('Leaf', 'Blade', 'Meadow', 'Moss Pad')):
            continue
        for nd in m.node_tree.nodes:
            if nd.type == 'VALTORGB' and m.name != 'Meadow':
                for e in nd.color_ramp.elements:
                    c = e.color
                    e.color = (c[0] * k[0], c[1] * k[1], c[2] * k[2] + 0.012, 1)
            if nd.type == 'MIX' and m.name == 'Meadow':
                for q in nd.inputs:
                    if q.type == 'RGBA' and not q.links and q.default_value[1] > q.default_value[0]:
                        c = q.default_value
                        q.default_value = (c[0] * k[0], c[1] * k[1], c[2] * k[2] + 0.008, 1)


def materials(dusk=False):
    b = NB('Bark Giant')
    uv = b.sep(b.uv())
    r = b.rnd()
    p = b.pos()
    g = b.noise(b.comb(b.m1('MULTIPLY', uv[0], 0.8), b.m1('MULTIPLY', uv[1], 5.0), b.m1('MULTIPLY', r, 50.0)), 1.0, 5, 0.62, 0.9)
    f = b.noise(b.comb(b.m1('MULTIPLY', uv[0], 4.0), b.m1('MULTIPLY', uv[1], 18.0), r), 1.0, 3, 0.6, 0.5)
    c = b.ramp(g, [(0.30, '#221813'), (0.46, '#4c3a2e'), (0.62, '#7a624d'), (0.78, '#9d886f')])
    c = b.mix(b.m1('MULTIPLY', b.rng(f, 0.45, 0.75), 0.5), c, '#2a1e16')
    nz = b.sep(b.n('ShaderNodeNewGeometry').outputs['Normal'])[2]
    m = b.noise(p, 1.2, 4, 0.6)
    low = b.rng(b.sep(p)[2], 3.5, 0.0)
    mo = b.m1('MULTIPLY', b.rng(m, 0.42, 0.62), b.m1('ADD', b.m1('MULTIPLY', low, 0.55), b.m1('MULTIPLY', b.rng(nz, 0.0, 0.5), 0.9)), clamp=True)
    c = b.mix(mo, c, b.mix(b.rng(b.noise(p, 9, 3, 0.6), 0.35, 0.65), '#2c4420', '#64853a'))
    b.finish(b.pbr(c, 0.9, normal=b.bump(b.m1('ADD', g, b.m1('MULTIPLY', f, 0.35)), 0.9, 0.06), Specular_IOR_Level=0.3))
    tile('Shingle Plum', ['#5a2f3a', '#6e3b43', '#7f4a49', '#4a2834', '#8b5650', '#633a48'], 0.72, 0.5, 0.0)
    tile('Shingle Moss', ['#3f4f2c', '#54663a', '#66703f', '#50492f'], 0.8, 0.5, 0.0)
    plaster('Plaster Home', '#ecdcc0', '#dcc6a2', '#c7a986', bump=0.45, streak=0.4, moss=0.6)
    plaster('Room Home', '#e2b67c', '#d3a066', '#bd854c', bump=0.1, streak=0)
    wood('Timber Dark', '#2b1a12', '#4a3022', '#6b4a35', rough=0.62, bump=0.5)
    wood('Timber Grey', '#4a3d33', '#6f5e50', '#94806c', rough=0.75, bump=0.5)
    wood('Door Clawd', '#9a4527', '#d0693f', '#e58a5c', rough=0.5, bump=0.35, tone=0.12)
    wood('Shutter', '#1d4e55', '#2b6d74', '#3f8a8c', rough=0.55, tone=0.14)
    mossy('Stone Mossy', ['#5b5660', '#7b747c', '#9a9294'], 0.55)
    mossy('Stone Bare', ['#5f5a63', '#80787f', '#a29997'], 0.12)
    mossy('Bank Stone', ['#26222a', '#3f3840', '#5a5055'], 0.50, bump=0.8, scale=0.8)
    mossy('Cliff', ['#17141a', '#25202a', '#332d34'], 0.30, bump=0.9, scale=0.6)
    solid('Moss Pad', '#4d7030', 0.95, var=0.3, bump=0.9, bscale=70, scale=9)
    solid('Pumpkin', '#d9702a', 0.42, var=0.14, Coat_Weight=0.2)
    solid('Pot Clay', '#a85a38', 0.8, var=0.2, bump=0.2)
    leaf('Leaf Canopy', ['#234a33', '#35693f', '#53894a', '#86a95c'], 0.46, 0.5)
    leaf('Leaf Night', ['#16322a', '#1f4433', '#2f5b3c', '#456f44'], 0.35, 0.5)
    leaf('Blade', ['#2c5a2a', '#417835', '#5f9443', '#8fb458'], 0.45, 0.5)
    leaf('Blade Dark', ['#0d1a14', '#13241b', '#1a3022'], 0.2, 0.7)
    leaf('Petal Pale', ['#f4d9e4', '#fbeef0', '#f3e2c9'], 0.5, 0.55, 0.2, warm=0)
    paper('Bell Glow', '#ff9a3c', 0.75)
    paper('Bell Rose', '#ff6f6a', 0.68)
    paper('Lamp Glow', '#ff9a38', 3.6)
    paper('Glow Cap', '#35d6c4', 1.1)
    paper('Glow Cap Amber', '#ff9a4a', 1.0)
    paper('Rose Glow', '#ffc0cf', 0.5)
    solid('Mushroom Stem', '#d9cdb8', 0.7, var=0.1)
    emit('Wisp Warm', '#ffa444', 7.5)
    emit('Wisp Pale', '#8ed2ff', 6.0)
    emit('Wisp Teal', '#8ffff0', 14.0)
    emit('Village Light', '#ff9a3a', 3.0)
    emit('Fire', '#ff8a34', 7.0)
    calm_water('Pond Water', '#05181f', wave=(1.6, 1.0, 1), bump=0.05, fine=0.25, rough=0.02)
    calm_water('River', '#0a2a38', wave=(0.5, 0.16, 1), bump=0.35, fine=0.35, rough=0.06)
    ground_material()
    b = NB('Moon')
    o = b.obj()
    n = b.noise(o, 1.5, 5, 0.6, 0.5)
    cr = b.voro(o, 5.0).outputs['Distance']
    a1, a2, a3, pw = ('#fff0c0', '#ffe3a0', '#fff6da', 3.4) if dusk else ('#f4fbff', '#8fbbdc', '#ffffff', 1.75)
    c = b.mix(b.rng(n, 0.40, 0.66), a1, a2)
    c = b.mix(b.m1('MULTIPLY', b.rng(cr, 0.16, 0.05), 0.35), c, a3)
    b.finish(b.n('ShaderNodeEmission', {'Color': c, 'Strength': pw}).outputs[0])
    if dusk:
        soft_card('Mist', '#ffb594', 0.80, foot=0.22, lo=0.28, hi=0.66, dens=0.72)
        soft_card('Hollow Mist', '#4fe0c4', 0.40, scale=(0.5, 1.2), foot=0.15, lo=0.2, hi=0.6, sides=0.45, top=0.1, dens=0.6)
        soft_card('Smoke', '#e9b9a8', 0.65, scale=(1.6, 2.2), foot=0.05, lo=0.30, hi=0.66, sides=0.42, top=0.25, dens=0.42)
        soft_card('Shaft', '#ffc070', 1.5, scale=(3.0, 0.35), foot=0.35, lo=0.25, hi=0.8, sides=0.45, top=0.15, dens=0.20)
    else:
        soft_card('Mist', '#74c8fa', 0.85, foot=0.22, lo=0.28, hi=0.66, dens=0.72)
        soft_card('Hollow Mist', '#35e8cf', 1.1, scale=(0.5, 1.2), foot=0.15, lo=0.2, hi=0.6, sides=0.45, top=0.1, dens=0.75)
        soft_card('Smoke', '#9cc4ee', 0.55, scale=(0.9, 3.0), foot=0.03, lo=0.22, hi=0.68, sides=0.5, top=0.10, dens=0.55)
        soft_card('Shaft', '#8fd4ff', 0.9, scale=(3.0, 0.35), foot=0.30, lo=0.15, hi=0.8, sides=0.5, top=0.10, dens=0.34)
    hill = [('#2b4a38', '#36583c'), ('#2c4a42', '#365848')]
    for i, (a, c2) in enumerate(hill):
        solid('Hill %d' % i, a, 0.95, var=0.25, scale=0.3)
    if not dusk:
        cool_greens((0.50, 0.74, 1.55))


# --------------------------------------------------------------------------
# trees
# --------------------------------------------------------------------------
class Trunk:
    """A broad old trunk with folds and roots."""

    def __init__(self, x, y, r, h, seed, lean=(0.0, 0.0), roots=7, flare=1.3, z=0.0, bend=0.13):
        q = R_(seed)
        self.x, self.y, self.r, self.h, self.lean, self.seed, self.flare, self.z, self.bend = x, y, r, h, lean, seed, flare, z, bend
        self.p = q.uniform(0, TAU, 9)
        self.n1, self.n2 = int(q.integers(5, 8)), int(q.integers(11, 15))
        self.tw = q.uniform(0.05, 0.13) * q.choice([-1, 1])
        self.ra = (np.arange(roots) + q.uniform(-0.25, 0.25, roots)) * TAU / roots + q.random() * 6
        self.rw = q.uniform(0.7, 1.35, roots)

    def c(self, z):
        z = np.asarray(z, float)
        k = self.bend * self.r
        return (self.x + self.lean[0] * z + k * (np.sin(z * 0.46 + self.p[0]) - math.sin(self.p[0])),
                self.y + self.lean[1] * z + k * (np.sin(z * 0.38 + self.p[5]) - math.sin(self.p[5])))

    def R(self, z):
        z = np.asarray(z, float)
        return self.r * (1 - 0.40 * np.clip(z / self.h, 0, 1)) * (1 + 0.20 * np.exp(-np.maximum(z, 0) / (1.4 * self.r)))

    def rad(self, a, z):
        a, z = np.broadcast_arrays(np.asarray(a, float), np.asarray(z, float))
        t = a + self.tw * z
        q = (1 + 0.15 * (np.abs(np.sin(self.n1 / 2 * t + self.p[1])) ** 0.7 - 0.6) + 0.06 * (np.abs(np.sin(self.n2 / 2 * t + self.p[2] + 0.06 * z)) ** 0.8 - 0.6)
             + 0.035 * np.sin(3 * a + self.p[3] + 0.35 * z) + 0.014 * np.sin(17 * a + 1.3 * z + self.p[4]))
        f = np.zeros(a.shape)
        for A, w in zip(self.ra, self.rw):
            d = np.angle(np.exp(1j * (a - A - 0.10 * z)))
            f = f + w * np.exp(-(d / 0.24) ** 2)
        return self.R(z) * q + self.r * f * self.flare * 0.62 * np.exp(-np.maximum(z + 0.25, 0) / (0.62 * self.r))

    def pt(self, a, z, out=0.0):
        a, z = np.broadcast_arrays(np.asarray(a, float), np.asarray(z, float))
        r = self.rad(a, z) + out
        cx, cy = self.c(z)
        return np.stack([cx + r * np.cos(a), cy + r * np.sin(a), z + self.z], -1)

    def build(self, X, na=150, dz=0.16):
        zs = np.concatenate([np.linspace(-0.8, 2.4, int(5.0 / dz)), np.arange(2.4 + dz, self.h, dz)])
        an = np.arange(na) * TAU / na
        A, Z = np.meshgrid(an, zs)
        V = self.pt(A, Z).reshape(-1, 3)
        F = ring_faces(len(zs), na)
        uv = lib._ringuv(zs, an * self.r, F, na, True, len(zs), False, None, TAU * self.r)
        X.add(V, F, mat('Bark Giant'), uv=uv, smooth=True, rnd=(self.seed * 0.137) % 1)

    def roots(self, X, ground, n=6, L=(1.4, 3.0), skip=lambda a: False):
        q = R_(self.seed + 50)
        for A in self.ra[:n]:
            if skip(A):
                continue
            m, l = 9, q.uniform(*L)
            a = A
            P = [self.pt(A, 0.8 * self.r, -0.45 * self.r)]
            r0 = float(self.rad(A, 0.2)) * 0.80
            for i in range(m):
                a += q.normal(0, 0.16)
                t = i / (m - 1)
                rr = r0 + l * t
                x, y = self.x + rr * math.cos(a), self.y + rr * math.sin(a)
                P.append([x, y, float(ground(x, y)) + 0.26 * math.exp(-t * 2.6) + 0.07 * math.sin(i * 1.9 + A * 3) - 0.04 - 0.16 * t])
            C = catmull(np.array(P), 6)
            tube(X, C, np.linspace(0.26, 0.04, len(C)) * (0.35 + 0.55 * self.r), mat('Bark Giant'), 12, rnd=q.random())

    def limb(self, X, z, a, L, r0, rise=0.35, droop=0.25, seed=0, boughs=6, size=(1.5, 2.3), start=0.38, vines=2, m='Leaf Canopy', wig=0.035):
        q = R_(seed)
        cx, cy = [float(v) for v in self.c(z)]
        z = z + self.z
        d = np.array([math.cos(a), math.sin(a), 0.0])
        R0 = float(self.R(z - self.z))
        P = [np.array([cx, cy, z - 0.35]) + d * R0 * 0.25]
        n = 8
        for i in range(1, n + 1):
            t = i / n
            P.append(np.array([cx, cy, z]) + d * (R0 * 0.6 + L * t) + UPV * (rise * L * math.sin(t * PI * 0.62) - droop * L * t ** 3) + q.normal(0, wig * L, 3) * [1, 1, 0.7])
        C = catmull(np.array(P), 6)
        tube(X, C, np.linspace(r0 * 1.35, r0 * 0.2, len(C)) * (1 + 0.12 * np.sin(np.arange(len(C)) * 0.9)), mat('Bark Giant'), 14, rnd=q.random())
        for k in range(boughs):
            t = lerp(start, 1.0, (k + q.uniform(0.2, 0.8)) / boughs)
            i = min(int(t * (len(C) - 1)), len(C) - 2)
            side = np.cross(d, UPV) * q.choice([-1, 1]) * q.uniform(0.2, 1.0)
            dr = unit(d * q.uniform(0.2, 1.0) + side + UPV * q.uniform(0.15, 0.9))
            bough(C[i], dr, q.uniform(*size), int(q.integers(0, 4)), q.uniform(0, TAU), m)
        for k in range(vines):
            i = int(q.integers(len(C) // 3, len(C) - 2))
            vine(C[i] - [0, 0, r0 * 0.3], q)
        return C


def bough(p, d, s, i, a, m='Leaf Canopy'):
    put('Bough %s %d' % (m, i), tree(40 + i, trunk=0.55, r0=0.05, levels=3, kids=(3, 5), spread=0.85, shrink=0.82, tp=L_OVATE, size=(0.12, 0.21), m=m, bark='Bark', per=8, twig=1.1, droop=0.35), 'Trees/Foliage',
        look_M(p, d) @ rotz(a) @ S(s), 0)


# --------------------------------------------------------------------------
# plants by name
# --------------------------------------------------------------------------
RS = np.random.default_rng(42)
LIB = {
    'ivy': [cascade(s, m='Leaf Ivy', L=(0.35, 1.0)) for s in (1, 2, 3)],
    'ivyshort': [cascade(s, m='Leaf Ivy', L=(0.18, 0.5), n=20) for s in (4, 5)],
    'ivylong': [cascade(s, m='Leaf Ivy', L=(0.8, 2.1), n=34, width=0.75) for s in (6, 7)],
    'nasturt': [cascade(s, m='Leaf Fresh', tp=L_HEART, L=(0.2, 0.6), size=(0.05, 0.075), bloom='Petal Orange', bn=1.0) for s in (41, 42)],
    'jasmine': [cascade(s, m='Leaf Deep', tp=L_OVATE, L=(0.25, 0.8), size=(0.04, 0.06), bloom='Petal White', bn=1.2) for s in (51, 52)],
    'mound': [mound(s, m='Leaf Fresh') for s in (1, 2)] + [mound(3, m='Leaf Deep', size=(0.05, 0.075))],
    'mounddark': [mound(s, m='Leaf Deep', tp=L_OVATE, size=(0.05, 0.08)) for s in (4, 5)],
    'rosebush': [mound(s, m='Leaf Deep', bloom='Petal Rose', bn=52, bsize=0.042) for s in (6, 7)],
    'whitebush': [mound(8, m='Leaf Fresh', bloom='Petal White', bn=60, bsize=0.034)],
    'fern': [fern(s) for s in (1, 2, 3)],
    'reed': [grass(s, n=60, h=0.62, w=0.008, plume='Leaf Straw', pn=9, spread=0.06) for s in (3, 4, 5)],
    'lavender': [spikes(s) for s in (1, 2, 3)],
    'salvia': [spikes(4, m='Petal Magenta', lm='Leaf Fresh', h=(0.3, 0.5)), spikes(5, m='Petal Wisteria', lm='Leaf Fresh', h=(0.35, 0.6))],
    'daisy': [flowers(s, 'Petal White', size=0.029, n=14) for s in (1, 2)],
    'marigold': [flowers(s, 'Petal Orange', petals=9, size=0.032) for s in (3, 4)],
    'pink': [flowers(7, 'Petal Rose', petals=6, size=0.034), flowers(8, 'Petal Pale', petals=5, size=0.034)],
    'broad': [tropic(s, n=9, L=(0.35, 0.6), m='Leaf Deep', wide=1.3) for s in (1, 2)],
    'sedum': [mound(s, r=(0.2, 0.2, 0.09), n=520, tp=L_LOW, size=(0.03, 0.045), m='Leaf Sedum', core=True) for s in (21, 22, 23)],
    'moss': [mound(s, r=(0.24, 0.24, 0.08), n=900, tp=L_LOW, size=(0.022, 0.04), m='Leaf Fern', core=True) for s in (31, 32)],
    'lawn': [grass(s, n=46, h=0.17, w=0.010, m='Blade', spread=0.10, lean=0.7) for s in (1, 2, 3, 4)],
    'tall': [grass(s, n=44, h=0.46, w=0.011, m='Blade', spread=0.09, lean=0.6) for s in (5, 6, 7)],
    'dark': [grass(s, n=40, h=1.5, w=0.028, m='Blade Dark', spread=0.14, lean=0.45) for s in (8, 9)],
    'darkfern': [fern(s, n=14, L=(0.9, 1.5), m='Blade Dark', pin=22) for s in (11, 12)],
}
TRAIL = ('ivy', 'ivyshort', 'ivylong', 'nasturt', 'jasmine')


def grow(kind, M, i=None, grp=None):
    fs = LIB[kind]
    i = int(RS.integers(0, len(fs))) if i is None else i % len(fs)
    return put('Plant %s %d' % (kind, i + 1), fs[i], grp or ('Plants/' + ('Trailing' if kind in TRAIL else 'Grass' if kind in ('lawn', 'tall') else 'Foreground' if 'dark' in kind and kind != 'mounddark' else 'Planted')), M, 0)


def spot(kind, x, y, z, s=1.0, var=0.18, grp=None):
    k = s * RS.uniform(1 - var, 1 + var)
    return grow(kind, T(x, y, z) @ rotz(RS.uniform(0, TAU)) @ S(k, k, k * RS.uniform(0.9, 1.12)), grp=grp)


def vine(p, q, s=None):
    s = s or q.uniform(0.7, 1.3)
    for j in range(2):
        grow(['ivylong', 'ivy', 'ivylong'][int(q.integers(0, 3))], T(*p) @ rotz(q.uniform(0, TAU)) @ S(0.55 * s, 0.6 * s, s))


def shrooms(seed, m='Glow Cap', n=7, r=0.26, s=1.0):
    def f(mb):
        q = R_(seed)
        for i in range(n):
            a, d = q.uniform(0, TAU), r * math.sqrt(q.random())
            h = q.uniform(0.10, 0.30) * (1.25 - d / r * 0.6) * s
            c = h * q.uniform(0.36, 0.55)
            x, y = d * math.cos(a), d * math.sin(a)
            lx, ly = x + 0.18 * h * math.cos(a), y + 0.18 * h * math.sin(a)
            tube(mb, [(x, y, -0.03), (lerp(x, lx, 0.4), lerp(y, ly, 0.4), h * 0.5), (lx, ly, h)], [0.10 * c + 0.012, 0.08 * c + 0.010, 0.08 * c + 0.009], mat('Mushroom Stem'), 8)
            lathe(mb, [(0, h - 0.10 * c), (0.75 * c, h - 0.22 * c), (c, h - 0.18 * c), (0.97 * c, h + 0.05 * c), (0.72 * c, h + 0.42 * c), (0.35 * c, h + 0.62 * c), (0, h + 0.68 * c)], mat(m), 16, M=T(lx, ly, 0))
    return f


def lump(mb, c, r, m, seed=0, k=0.22, nu=22, nv=14, scale=(1, 1, 1)):
    """An uneven rounded stone."""
    a = np.linspace(-PI / 2, PI / 2, nv + 1)
    th = np.arange(nu) * TAU / nu
    A, H = np.meshgrid(th, a)
    d = np.stack([np.cos(H) * np.cos(A), np.cos(H) * np.sin(A), np.sin(H)], -1).reshape(-1, 3)
    n = fbm(d[:, 0] * 1.4 + seed * 3.3 + d[:, 2], d[:, 1] * 1.4 - seed * 1.7 + d[:, 2] * 0.7, seed, 3)
    n = n + 0.35 * np.round(fbm(d[:, 0] * 2.2 + seed, d[:, 2] * 2.2 + d[:, 1] * 1.6, seed + 5, 2) * 3) / 3
    V = np.asarray(c, float) + d * (1 + k * n)[:, None] * r * np.asarray(scale, float)
    mb.add(V, ring_faces(nv + 1, nu), mat(m), smooth=True)
