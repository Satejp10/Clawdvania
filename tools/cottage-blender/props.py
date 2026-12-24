"""Furniture and small things. Each is modelled once and placed as linked copies."""
from plan import *

_A = {}


def asset(name, fn, angle=40):
    if name not in _A:
        mb = MB(name)
        fn(mb)
        _A[name] = mb.mesh(angle)
    return _A[name]


def put(name, fn, grp, M, angle=40):
    return inst(asset(name, fn, angle), group(grp), M, name)


def soft(mb, c, s, m, e=0.32, nu=20, nv=12, M=None, puff=0.0, rnd=None):
    """Cushion: a rounded box (superellipsoid). c centre, s full size."""
    a = np.linspace(-PI, PI, nu + 1)[:-1]
    b = np.linspace(-PI / 2, PI / 2, nv + 1)
    sg = lambda w, p: np.sign(w) * np.abs(w) ** p
    A, Bb = np.meshgrid(a, b, indexing='ij')
    A, Bb = A.ravel(), Bb.ravel()
    x = sg(np.cos(Bb), e) * sg(np.cos(A), e)
    y = sg(np.cos(Bb), e) * sg(np.sin(A), e)
    z = sg(np.sin(Bb), e)
    if puff:
        z = z * (1 + puff * (1 - x * x) * (1 - y * y))
    V = np.c_[x, y, z] * (np.asarray(s, float) / 2) + np.asarray(c, float)
    F = ring_faces(nu, nv + 1, False, True)
    mb.add(V, F, mat(m), smooth=True, M=M, rnd=rnd)


# --------------------------------------------------------------------------
# text
# --------------------------------------------------------------------------
import os
_FD = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'fonts')
FONTS = {'sign': 'caprasimo-latin-400-normal.ttf', 'small': 'federo-latin-400-normal.ttf', 'swash': 'berkshire-swash-latin-400-normal.ttf'}


def text(mb, s, font, size, depth, M, m, align='CENTER', bevel=0.0, spacing=1.0, res=4, warp=None):
    """Solid lettering in the local XY plane of M, facing +Z."""
    fp = os.path.join(_FD, FONTS[font])
    fnt = bpy.data.fonts.load(fp, check_existing=True)
    cu = bpy.data.curves.new('txt', 'FONT')
    cu.body, cu.font, cu.size = s, fnt, size
    cu.extrude, cu.bevel_depth, cu.bevel_resolution = depth / 2, bevel, 1
    cu.align_x, cu.align_y = align, 'CENTER'
    cu.space_character = spacing
    cu.resolution_u = res
    ob = bpy.data.objects.new('txt', cu)
    bpy.context.scene.collection.objects.link(ob)
    dg = bpy.context.evaluated_depsgraph_get()
    me = ob.evaluated_get(dg).to_mesh()
    V = np.empty(len(me.vertices) * 3)
    me.vertices.foreach_get('co', V)
    V = V.reshape(-1, 3)
    F = [tuple(p.vertices) for p in me.polygons]
    if warp:
        V = warp(V)
    if F:
        mb.add(V, F, mat(m), M=M)
    ob.evaluated_get(dg).to_mesh_clear()
    bpy.data.objects.remove(ob)
    bpy.data.curves.remove(cu)
    return V


def drop_fonts():
    for f in list(bpy.data.fonts):
        if f.users == 0:
            bpy.data.fonts.remove(f)


# --------------------------------------------------------------------------
# seating and tables
# --------------------------------------------------------------------------
def bentwood(m):
    def f(mb):
        w = mat(m)
        lathe(mb, [(0, 0.445), (0.185, 0.445), (0.205, 0.455), (0.205, 0.475), (0.19, 0.485), (0.0, 0.478)], w, 28)
        lathe(mb, [(0, 0.483), (0.165, 0.489), (0.16, 0.495), (0, 0.492)], mat('Rattan'), 24)
        for a in (0.72, PI - 0.72, PI + 0.86, TAU - 0.86):
            p, q = np.array([0.165 * math.cos(a), 0.165 * math.sin(a), 0.45]), np.array([0.235 * math.cos(a), 0.235 * math.sin(a), 0.0])
            tube(mb, [p, lerp(p, q, 0.5) + np.array([0.008 * math.cos(a), 0.008 * math.sin(a), 0]), q], [0.015, 0.014, 0.011], w, 8)
        t = np.arange(28) * TAU / 28
        tube(mb, np.c_[0.17 * np.cos(t), 0.17 * np.sin(t), np.full(28, 0.24)], 0.008, w, 6, closed=True)
        # back hoop (behind, +Y) and inner loop
        for hw, h, r in ((0.185, 0.46, 0.0135), (0.105, 0.36, 0.010)):
            t = np.linspace(0, PI, 21)
            x = hw * np.cos(t) * (1 - 0.12 * np.sin(t))
            z = 0.47 + h * np.sin(t) ** 0.62
            y = 0.13 + 0.12 * (z - 0.47) / 0.46 + 0.02 * (hw < 0.15)
            tube(mb, np.c_[x, y, z], r, w, 8)
    return f


def cafe_table(top, leg='Iron Dark', r=0.35):
    def f(mb):
        lathe(mb, [(0, 0.715), (r - 0.02, 0.715), (r, 0.725), (r, 0.74), (r - 0.012, 0.75), (0, 0.75)], mat(top), 36)
        lathe(mb, [(r - 0.004, 0.722), (r + 0.006, 0.724), (r + 0.006, 0.742), (r - 0.004, 0.744)], mat('Brass'), 36)
        lathe(mb, [(0, 0.03), (0.05, 0.03), (0.04, 0.09), (0.022, 0.14), (0.02, 0.38), (0.032, 0.41), (0.02, 0.44), (0.02, 0.66), (0.05, 0.70), (0.16, 0.712), (0, 0.712)], mat(leg), 16)
        for k in range(3):
            a = TAU * k / 3 + 0.4
            p = catmull([(0.02, 0, 0.12), (0.1, 0, 0.10), (0.19, 0, 0.035), (0.25, 0, 0.012)], 5)
            tube(mb, xf(rotz(a), p), np.linspace(0.02, 0.013, len(p)), mat(leg), 8)
            sphere(mb, xf(rotz(a), [[0.25, 0, 0.014]])[0], 0.018, mat(leg), 8, 6)
    return f


def stool(m='Timber Honey'):
    def f(mb):
        lathe(mb, [(0, 0.70), (0.15, 0.70), (0.165, 0.712), (0.165, 0.73), (0.15, 0.74), (0, 0.732)], mat(m), 28)
        for k in range(4):
            a = TAU * k / 4 + PI / 4
            c, s = math.cos(a), math.sin(a)
            tube(mb, [(0.11 * c, 0.11 * s, 0.705), (0.19 * c, 0.19 * s, 0.0)], [0.015, 0.011], mat('Copper Aged'), 8)
        t = np.arange(28) * TAU / 28
        tube(mb, np.c_[0.165 * np.cos(t), 0.165 * np.sin(t), np.full(28, 0.24)], 0.009, mat('Brass'), 6, closed=True)
    return f


def armchair(cloth):
    def f(mb):
        soft(mb, (0, 0.0, 0.30), (0.74, 0.72, 0.26), cloth, 0.28)
        soft(mb, (0, -0.03, 0.43), (0.54, 0.62, 0.16), cloth, 0.4, puff=0.25)
        soft(mb, (0, 0.31, 0.62), (0.74, 0.2, 0.62), cloth, 0.4)
        for s in (-1, 1):
            soft(mb, (s * 0.35, -0.02, 0.44), (0.17, 0.72, 0.34), cloth, 0.42)
            for y in (-0.28, 0.28):
                cyl(mb, (s * 0.29, y, 0), (s * 0.27, y, 0.2), 0.016, mat('Timber Walnut'), 8, 0.024)
        soft(mb, (0.03, 0.17, 0.62), (0.40, 0.15, 0.36), 'Cloth Mustard', 0.5, M=rotx(0.0))
    return f


def sofa(cloth):
    def f(mb):
        soft(mb, (0, 0, 0.28), (2.0, 0.82, 0.24), cloth, 0.22)
        for x in (-0.47, 0.47):
            soft(mb, (x, -0.05, 0.43), (0.92, 0.7, 0.18), cloth, 0.35, puff=0.2)
            soft(mb, (x, 0.27, 0.66), (0.9, 0.2, 0.44), cloth, 0.4)
        soft(mb, (0, 0.37, 0.55), (2.0, 0.16, 0.66), cloth, 0.35)
        for s in (-1, 1):
            soft(mb, (s * 0.97, -0.02, 0.44), (0.2, 0.84, 0.38), cloth, 0.4)
            for y in (-0.32, 0.32):
                cyl(mb, (s * 0.86, y, 0), (s * 0.84, y, 0.18), 0.018, mat('Timber Walnut'), 8, 0.026)
        for x, c, a in ((-0.72, 'Cloth Mustard', 0.25), (-0.4, 'Cloth Terracotta', -0.1), (0.7, 'Cloth Cream', -0.2)):
            soft(mb, (0, 0, 0), (0.42, 0.16, 0.42), c, 0.55, M=T(x, 0.1, 0.70) @ roty(a) @ rotx(-0.25))
    return f


def bench(L=1.5):
    def f(mb):
        for k in range(4):
            boxb(mb, (-L / 2, -0.2 + k * 0.105, 0.43), (L / 2, -0.2 + k * 0.105 + 0.09, 0.465), mat('Timber Honey'), 0.008)
        for k in range(3):
            box(mb, (0, 0.235 + k * 0.022, 0.58 + k * 0.12), (L, 0.028, 0.095), mat('Timber Honey'), 0.008)
        for s in (-1, 1):
            x = s * (L / 2 - 0.16)
            q = catmull([(x, -0.2, 0.0), (x, -0.19, 0.25), (x, -0.17, 0.42), (x, 0.0, 0.43), (x, 0.19, 0.42), (x, 0.24, 0.6), (x, 0.31, 0.92)], 5)
            tube(mb, q, 0.02, mat('Copper Verdigris'), 8)
            q = catmull([(x, 0.18, 0.42), (x, 0.22, 0.2), (x, 0.26, 0.0)], 5)
            tube(mb, q, 0.02, mat('Copper Verdigris'), 8)
            q = catmull([(x, -0.18, 0.42), (x, -0.22, 0.58), (x, -0.12, 0.67), (x, 0.1, 0.66), (x, 0.25, 0.62)], 5)
            tube(mb, q, 0.016, mat('Copper Verdigris'), 8)
    return f


# --------------------------------------------------------------------------
# tableware
# --------------------------------------------------------------------------
def cup(c='Ceramic White', coffee=True):
    def f(mb):
        lathe(mb, [(0, 0.0), (0.045, 0.0), (0.075, 0.012), (0.078, 0.017), (0.045, 0.009), (0, 0.008)], mat(c), 20)
        lathe(mb, [(0, 0.009), (0.022, 0.009), (0.036, 0.03), (0.042, 0.066), (0.039, 0.066), (0.033, 0.032), (0.0, 0.014)], mat(c), 20)
        if coffee:
            lathe(mb, [(0.0385, 0.057), (0, 0.057)], mat('Coffee'), 16)
        t = np.linspace(-1.2, 1.2, 9)
        tube(mb, np.c_[0.036 + 0.021 * np.cos(t), np.zeros(9), 0.04 + 0.018 * np.sin(t)], 0.0042, mat(c), 6)
    return f


def mug(c):
    def f(mb):
        lathe(mb, [(0, 0), (0.036, 0), (0.04, 0.006), (0.04, 0.09), (0.036, 0.09), (0.035, 0.01), (0, 0.01)], mat(c), 18)
        t = np.linspace(-1.3, 1.3, 9)
        tube(mb, np.c_[0.038 + 0.026 * np.cos(t), np.zeros(9), 0.047 + 0.027 * np.sin(t)], 0.005, mat(c), 6)
    return f


def jar(fill, lid='Timber Honey', h=0.2, r=0.055):
    def f(mb):
        lathe(mb, [(0, 0), (r, 0), (r + 0.003, 0.01), (r + 0.003, h * 0.8), (r * 0.8, h * 0.9), (r * 0.8, h * 0.94)], mat('Glass Jar'), 18)
        lathe(mb, [(0, 0.006), (r - 0.004, 0.006), (r - 0.004, h * 0.62), (0, h * 0.66)], mat(fill), 16)
        lathe(mb, [(0, h * 0.93), (r * 0.86, h * 0.93), (r * 0.88, h * 1.02), (0, h * 1.03)], mat(lid), 16)
    return f


def bottle(c, h=0.3):
    def f(mb):
        lathe(mb, [(0, 0), (0.036, 0), (0.038, 0.01), (0.038, h * 0.55), (0.03, h * 0.68), (0.014, h * 0.78), (0.013, h * 0.95), (0.016, h * 0.96), (0.016, h), (0, h)], mat(c), 16)
        lathe(mb, [(0.0385, h * 0.18), (0.0392, h * 0.19), (0.0392, h * 0.45), (0.0385, h * 0.46)], mat('Paper'), 16)
    return f


def croissant(mb):
    t = np.linspace(-1.25, 1.25, 27)
    k = np.cos(t / 1.32 * PI / 2) ** 0.75
    r = 0.030 * k * (0.86 + 0.16 * np.abs(np.sin(t * 5.2))) + 0.004
    tube(mb, np.c_[0.055 * np.sin(t), -0.055 * np.cos(t) + 0.03, 0.024 + 0 * t], r, mat('Crust'), 10, squash=0.85)


def bun(mb):
    lathe(mb, [(0, 0), (0.036, 0), (0.046, 0.015), (0.04, 0.036), (0.022, 0.05), (0, 0.053)], mat('Crust'), 16)
    for k in range(3):
        a = TAU * k / 3
        tube(mb, [(0.03 * math.cos(a), 0.03 * math.sin(a), 0.045), (0, 0, 0.055)], 0.004, mat('Cream'), 5)


def loaf(mb):
    soft(mb, (0, 0, 0.05), (0.24, 0.11, 0.1), 'Crust', 0.7)
    for k in range(4):
        tube(mb, [(-0.075 + k * 0.05 - 0.015, -0.03, 0.094), (-0.075 + k * 0.05 + 0.015, 0.03, 0.094)], 0.006, mat('Cream'), 5)


def tart(top):
    def f(mb):
        lathe(mb, [(0, 0), (0.038, 0), (0.048, 0.024), (0.042, 0.024), (0.038, 0.016), (0, 0.016)], mat('Crust'), 18)
        lathe(mb, [(0.04, 0.02), (0, 0.024)], mat('Cream'), 16)
        for k in range(6):
            a = TAU * k / 6
            sphere(mb, (0.024 * math.cos(a), 0.024 * math.sin(a), 0.027), 0.011, mat(top), 8, 6)
        sphere(mb, (0, 0, 0.03), 0.012, mat(top), 8, 6)
    return f


def cake(icing, side):
    def f(mb):
        lathe(mb, [(0, 0), (0.1, 0), (0.1, 0.03), (0.098, 0.032), (0.1, 0.034), (0.1, 0.075), (0, 0.075)], mat(side), 28)
        lathe(mb, [(0, 0.075), (0.102, 0.072), (0.105, 0.085), (0.095, 0.094), (0, 0.094)], mat(icing), 28)
        for k in range(10):
            a = TAU * k / 10
            sphere(mb, (0.078 * math.cos(a), 0.078 * math.sin(a), 0.1), 0.013, mat('Berry'), 8, 6)
    return f


def cake_stand(mb):
    lathe(mb, [(0, 0), (0.07, 0), (0.06, 0.012), (0.016, 0.03), (0.014, 0.1), (0.03, 0.115), (0.14, 0.12), (0.145, 0.13), (0, 0.128)], mat('Ceramic White'), 28)
    lathe(mb, [(0.125, 0.13), (0.125, 0.24), (0.10, 0.29), (0.05, 0.315), (0.0, 0.32)], mat('Glass Jar'), 24)
    sphere(mb, (0, 0, 0.335), 0.016, mat('Brass'), 10, 8)


def book_stack(mb):
    z = 0
    for i, (c, w, d, a) in enumerate((('Book B', 0.16, 0.22, 0.1), ('Book C', 0.15, 0.21, -0.2), ('Book A', 0.13, 0.19, 0.25))):
        h = 0.022 + 0.006 * i
        box(mb, (0, 0, z + h / 2), (w, d, h), mat(c), 0.003, M=rotz(a))
        box(mb, (0.004, 0, z + h / 2), (w - 0.004, d - 0.012, h - 0.007), mat('Paper'), 0.001, M=rotz(a))
        z += h


def laptop(mb):
    box(mb, (0, 0, 0.008), (0.31, 0.21, 0.014), mat('Steel'), 0.005)
    M = T(0, 0.105, 0.014) @ rotx(-0.32)
    box(mb, (0, 0, 0.105), (0.31, 0.007, 0.21), mat('Steel'), 0.003, M=M)
    box(mb, (0, -0.0045, 0.107), (0.285, 0.002, 0.18), mat('Screen'), 0.001, M=M)


# --------------------------------------------------------------------------
# pots, lamps, street things
# --------------------------------------------------------------------------
POTS = {
    'Pot Classic': ([(0, 0), (0.62, 0), (0.86, 0.78), (0.98, 0.78), (1.0, 1.0), (0.88, 1.0), (0.84, 0.88), (0, 0.86)], 1.05),
    'Pot Belly': ([(0, 0), (0.55, 0), (0.9, 0.25), (1.0, 0.5), (0.9, 0.78), (0.74, 0.92), (0.82, 1.0), (0.72, 1.0), (0.66, 0.92), (0, 0.9)], 1.15),
    'Pot Cylinder': ([(0, 0), (0.9, 0), (0.96, 0.04), (1.0, 1.0), (0.92, 1.0), (0.9, 0.9), (0, 0.9)], 1.1),
    'Pot Bowl': ([(0, 0), (0.5, 0), (0.55, 0.08), (0.9, 0.5), (1.0, 1.0), (0.92, 1.0), (0.84, 0.86), (0, 0.84)], 0.7),
}


def pot(kind, m):
    """Pot of unit radius; scale it when placing. Rim height is POTS[kind][1]."""
    pr, h = POTS[kind]

    def f(mb):
        lathe(mb, [(r, z * h) for r, z in pr[:-1]], mat(m), 28)
        r = pr[-1][1] * h
        lathe(mb, [(0.86 if kind != 'Pot Belly' else 0.68, r - 0.01), (0, r + 0.02)], mat('Soil'), 20)
        if kind == 'Pot Cylinder':
            for z in (0.3, 0.7):
                lathe(mb, [(0.985 + 0.0, z * h - 0.04), (1.03, z * h - 0.03), (1.03, z * h + 0.03), (0.985, z * h + 0.04)], mat('Copper Aged'), 28)
    return f


def put_pot(kind, m, r, p, grp, a=0.0):
    put(kind + ' ' + m, pot(kind, m), grp, T(p) @ rotz(a) @ S(r))
    return np.array([p[0], p[1], p[2] + POTS[kind][1] * r * 0.9])


def lantern(mb):
    """Wall lantern, hanging from a curled bracket. Origin on the wall, facing -Y."""
    cu = mat('Copper Aged')
    box(mb, (0, -0.012, 0), (0.08, 0.024, 0.2), cu, 0.008)
    q = catmull([(0, -0.02, -0.05), (0, -0.09, 0.05), (0, -0.17, 0.10), (0, -0.235, 0.07), (0, -0.23, 0.02)], 6)
    tube(mb, q, 0.008, cu, 7)
    t = np.linspace(0, TAU * 1.1, 16)
    r = 0.035 * (1 - t / (TAU * 1.5))
    tube(mb, np.c_[np.zeros(16), -0.075 - r * np.cos(t), -0.005 - r * np.sin(t)], 0.006, cu, 6)
    M = T(0, -0.23, -0.02)
    lathe(mb, [(0, 0.04), (0.012, 0.04), (0.03, 0.015), (0.085, -0.02), (0.088, -0.03), (0, -0.03)], cu, 18, M=M)
    lathe(mb, [(0.055, -0.03), (0.068, -0.07), (0.066, -0.13), (0.045, -0.17), (0.02, -0.18)], mat('Glass Jar'), 18, M=M)
    sphere(mb, (0, -0.23, -0.11), 0.028, mat('Bulb Warm'), 10, 8)
    lathe(mb, [(0.0, -0.175), (0.025, -0.175), (0.018, -0.195), (0, -0.21)], cu, 12, M=M)
    for k in range(4):
        a = TAU * k / 4 + PI / 4
        q = [(0.06 * math.cos(a), 0.06 * math.sin(a), -0.03), (0.073 * math.cos(a), 0.073 * math.sin(a), -0.09), (0.03 * math.cos(a), 0.03 * math.sin(a), -0.18)]
        tube(mb, xf(M, catmull(q, 4)), 0.004, cu, 5)


def bicycle(paint):
    """City bike along X, wheels at x = -0.52 and 0.55, standing on z = 0."""
    def f(mb):
        pa, st, ru, br = mat(paint), mat('Steel'), mat('Rubber'), mat('Leather')
        R = 0.335
        A, Bx = np.array([-0.52, 0, R]), np.array([0.55, 0, R])
        t = np.arange(40) * TAU / 40
        for c in (A, Bx):
            ring = lambda r: np.c_[c[0] + r * np.cos(t), np.zeros(40), c[2] + r * np.sin(t)]
            tube(mb, ring(R - 0.016), 0.016, ru, 8, closed=True)
            tube(mb, ring(R - 0.036), 0.010, st, 6, closed=True)
            cyl(mb, c + [0, -0.045, 0], c + [0, 0.045, 0], 0.018, st, 10)
            for k in range(22):
                a = TAU * k / 22
                b = a + (0.35 if k % 2 else -0.35)
                y = 0.025 if k % 4 < 2 else -0.025
                tube(mb, [c + [0.016 * math.cos(b), y, 0.016 * math.sin(b)], c + [(R - 0.04) * math.cos(a), 0, (R - 0.04) * math.sin(a)]], 0.0013, st, 3, caps=False)
            tt = np.linspace(0.25, 2.75, 16) if c is A else np.linspace(0.5, 2.7, 16)
            q = np.c_[c[0] + (R + 0.02) * np.cos(tt), np.zeros(16), c[2] + (R + 0.02) * np.sin(tt)]
            sweep(mb, q, np.array([(-0.026, -0.004), (0.026, -0.004), (0.02, 0.006), (-0.02, 0.006)]), pa, up=(0, 1, 0.001), smooth=True) if False else tube(mb, q, 0.022, pa, 6, squash=0.25)
        bb = np.array([-0.08, 0, 0.29])
        sc = np.array([-0.22, 0, 0.78])
        ht, hb = np.array([0.33, 0, 0.86]), np.array([0.37, 0, 0.68])
        for q, r in (([bb, sc], 0.015), ([hb, lerp(hb, bb, 0.5) + [0.0, 0, -0.05], bb], 0.017), ([ht - [0, 0, 0.05], lerp(ht, bb, 0.5) + [0.0, 0, -0.10], bb + [-0.02, 0, 0.12]], 0.013),
                     ([hb, ht], 0.02)):
            tube(mb, catmull(q, 6) if len(q) > 2 else q, r, pa, 10)
        for y in (-0.05, 0.05):
            tube(mb, [sc + [0.0, y * 0.4, -0.04], A + [0, y, 0]], 0.008, pa, 7)
            tube(mb, [bb + [0, y * 0.6, 0], A + [0, y, 0]], 0.009, pa, 7)
            tube(mb, catmull([hb + [0, y * 0.5, -0.02], hb + [0.03, y, -0.09], lerp(hb, Bx, 0.6) + [0.0, y, 0], Bx + [0, y, 0]], 5), 0.010, pa, 7)
        # saddle, handlebar, basket, crank, stand
        tube(mb, [sc, sc + [-0.025, 0, 0.12]], 0.012, st, 8)
        soft(mb, (-0.265, 0, 0.93), (0.25, 0.17, 0.07), 'Leather', 0.75)
        soft(mb, (-0.16, 0, 0.925), (0.18, 0.06, 0.05), 'Leather', 0.8)
        tube(mb, [ht, ht + [-0.02, 0, 0.13]], 0.012, st, 8)
        h = ht + [-0.02, 0, 0.13]
        for s in (-1, 1):
            q = catmull([h, h + [0.04, s * 0.1, 0.03], h + [0.0, s * 0.24, 0.03], h + [-0.12, s * 0.29, 0.0], h + [-0.2, s * 0.29, -0.01]], 5)
            tube(mb, q, 0.010, st, 8)
            tube(mb, [h + [-0.11, s * 0.29, 0.0], h + [-0.21, s * 0.29, -0.01]], 0.015, br, 8)
            tube(mb, [bb + [0, s * 0.03, 0], bb + [0, s * 0.055, 0], bb + [s * 0.12, s * 0.06, s * -0.11]], 0.008, st, 6)
            box(mb, bb + [s * 0.12, s * 0.10, s * -0.11], (0.09, 0.08, 0.018), ru, 0.004)
        lathe(mb, [(0.09, -0.004), (0.095, 0), (0.09, 0.004), (0.06, 0.003)], st, 28, M=look_M(bb + [0, -0.045, 0], (0, 1, 0)))
        b0 = np.array([0.50, 0, 0.80])
        for k in range(7):
            z = 0.8 + k * 0.032
            w, d = 0.15 + 0.004 * k, 0.12 + 0.004 * k
            q = np.array([(b0[0] - d, -w, z), (b0[0] + d, -w, z), (b0[0] + d, w, z), (b0[0] - d, w, z)])
            tube(mb, catmull(q, 4, True), 0.007, mat('Rattan'), 5, closed=True)
        for k in range(20):
            a = TAU * k / 20
            q = np.array([b0[0] + 0.13 * np.sign(math.cos(a)) * abs(math.cos(a)) ** 0.5, 0.155 * np.sign(math.sin(a)) * abs(math.sin(a)) ** 0.5, 0.8])
            tube(mb, [q, q + [0.0, 0, 0.2]], 0.005, mat('Rattan'), 4)
        boxb(mb, (b0[0] - 0.12, -0.15, 0.795), (b0[0] + 0.12, 0.15, 0.805), mat('Rattan'), 0.002)
        lathe(mb, [(0, 0), (0.03, 0.005), (0.035, 0.03), (0.02, 0.055), (0, 0.06)], mat('Brass'), 14, M=look_M(np.array([0.45, 0, 0.72]), (-1, 0, 0)))
        # rack and kickstand
        for y in (-0.05, 0.05):
            tube(mb, [(-0.3, y, 0.73), (-0.72, y, 0.735)], 0.006, st, 6)
            tube(mb, [(-0.66, y, 0.735), A + [0, y, 0]], 0.006, st, 6)
        for x in np.linspace(-0.68, -0.36, 4):
            tube(mb, [(x, -0.05, 0.735), (x, 0.05, 0.735)], 0.005, st, 5)
        tube(mb, [bb + [-0.06, 0.03, -0.03], (-0.24, 0.16, 0.005)], 0.008, st, 6)
    return f


def globe_string(a, b, drop, n, grp='Lights/String Lights', name='String Lights', power=0.0, r=0.032):
    """Festoon lights between two points."""
    W = B(name, grp)
    q = sag(a, b, drop, 26)
    tube(W, q, 0.005, mat('Iron Dark'), 5)
    for i in range(n):
        t = (i + 0.5) / n
        p = sag(a, b, drop, 200)[int(t * 200)]
        cyl(W, p + [0, 0, -0.005], p + [0, 0, -0.045], 0.011, mat('Iron Dark'), 8)
        sphere(W, p + [0, 0, -0.045 - r * 0.85], r, mat('Bulb Soft'), 10, 8)
        if power and i % 3 == 1:
            point_light(group('Lights/String'), p + np.array([0, 0, -0.13]), power, r=0.05, name='Festoon Lamp')
