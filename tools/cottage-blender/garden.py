"""The garden, the walk in front of it, the big trees and the valley behind."""
from base import *
import house

G = 'Garden/'
POND = (-7.45, 2.05, 1.55, 0.86)                      # centre and radii
GATE = (6.15, 2.45)
HERO = Trunk(-4.85, 6.7, 0.98, 12.5, 23, (-0.030, -0.02), z=-0.25, bend=0.34)
LEFT = Trunk(-12.2, 4.3, 0.62, 14, 12, (0.02, 0.0), z=0.9, bend=0.30)
RIGHT = Trunk(8.9, 5.8, 0.70, 13, 14, (0.015, 0.0), z=-0.2, bend=0.30)
FAR_R = Trunk(12.6, 9.5, 0.55, 14, 15, (-0.01, 0.0), z=-0.8, bend=0.3)
FAR_L = Trunk(-16.5, 9.5, 0.6, 14, 16, (0.02, 0.0), z=0.2, bend=0.3)


# --------------------------------------------------------------------------
# ground
# --------------------------------------------------------------------------
def pond_d(x, y):
    a = np.arctan2((y - POND[1]) / POND[3], (x - POND[0]) / POND[2])
    r = np.hypot((x - POND[0]) / POND[2], (y - POND[1]) / POND[3])
    return r / (1 + 0.10 * np.sin(3 * a + 1.0) + 0.06 * np.sin(5 * a))


def gh(x, y):
    """Ground height. The walk itself (y between -0.8 and 0.8) stays flat, as in the game."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    up = st(-9.75, -10.35, x) + st(-13.8, -14.4, x)
    soft = st(0.7, 2.6, np.abs(y))
    z = up + soft * (0.10 * fbm(x * 0.55, y * 0.55, 3.0) + 0.05 * st(1.0, 3.5, y)) + 0.012 * fbm(x * 1.6, y * 1.6, 5.0)
    z = z - 0.10 * st(-1.0, -1.5, y)
    # behind the cottage the land drops into the valley
    edge = 7.2 + 0.7 * fbm(x * 0.35, 0.0, 8.0)
    z = z - st(edge, edge + 7.0, y) * 6.0 - st(edge + 5, edge + 24, y) * 6.0
    # the back path behind the gate sinks towards the Hollow
    g = np.exp(-((x - GATE[0] - 0.25 * (y - GATE[1])) / 1.0) ** 2)
    z = z - g * st(GATE[1] + 0.1, GATE[1] + 4.0, y) * 1.7
    d = pond_d(x, y)
    return z - 0.42 * st(1.12, 0.72, d)


def path_k(x, y):
    """How trodden the ground is, 0..1."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    w = 0.40 + 0.14 * fbm(x * 0.5, 0.0, 2.0)
    a = st(w + 0.42, w - 0.12, np.abs(y + 0.05 + 0.18 * fbm(x * 0.35, 1.0, 6.0)))
    dx = np.abs(x - house.DX - 0.10 * np.sin(y * 1.7))
    b = st(0.86, 0.42, dx) * st(-0.4, 0.2, y) * st(3.0, 2.4, y)
    c = st(0.78, 0.36, np.abs(x - GATE[0] - 0.12 * np.sin(y * 2) - 0.25 * np.maximum(y - GATE[1], 0))) * st(-0.4, 0.2, y) * st(8.5, 6.0, y)
    return np.maximum(np.maximum(0.80 * a, b), 0.95 * c)


def ground():
    X = B('Meadow Ground', 'Land', 0)
    xs, ys = np.arange(-21, 19.01, 0.10), np.concatenate([np.linspace(-1.52, 7.4, 90), np.linspace(7.7, 34, 60)])
    A, Y = np.meshgrid(xs, ys, indexing='ij')
    A, Y = A.ravel(), Y.ravel()
    V = np.stack([A, Y, gh(A, Y)], 1)
    F = ring_faces(len(xs), len(ys), False, False)
    X.add(V, F, mat('Meadow'), uv=np.stack([A, Y], 1)[F.reshape(-1)], smooth=True, rnd=path_k(A, Y))
    # the bank under the walk: weathered rock with a mossy lip
    K = B('Bank', 'Land', 0)
    us, ts = np.arange(-21, 19.01, 0.09), np.linspace(0, 1, 70)
    U, Tt = np.meshgrid(us, ts, indexing='ij')
    U, Tt = U.ravel(), Tt.ravel()
    top = gh(U, np.full_like(U, -1.5))
    z = top - Tt * 7.0
    lay = z + 0.45 * fbm(U * 0.25, 0.0, 4.0) + 0.18 * fbm(U * 1.1, 1.0, 7.0)
    l = np.floor(lay / 0.72)
    fr = lay / 0.72 - l
    seam = 1 - np.minimum(smooth01(np.clip(np.minimum(fr, 1 - fr) / 0.18, 0, 1)), 1)
    step = _hh(l * 1.7)
    out = 0.05 + 0.42 * step - 0.20 * seam + 0.45 * fbm(U * 0.7, z * 0.8, 11.0) + 0.14 * fbm(U * 2.6, z * 2.6, 12.0)
    k = st(0.0, 0.05, Tt)
    y = -1.5 - (0.10 * st(0, 0.03, Tt) + out * k + 0.25 * k)
    K.add(np.stack([U, y, z], 1), ring_faces(len(us), len(ts), False, False, True), mat('Cliff'), smooth=True)
    # the ledge where the walk comes down from the overlook
    for i in range(9):
        q = R_(100 + i)
        yy = -1.35 + i * 0.95
        lump(B('Ledge Rocks', 'Land', 0), (-10.12 + q.uniform(-0.12, 0.1), yy, 0.34 + q.uniform(-0.1, 0.08)), 0.62, 'Stone Mossy', i, 0.30, scale=(0.75, 1.05, 1.0))
    q = R_(6)
    R = B('Garden Stones', 'Land', 0)
    for x, y0, r in ((-10.9, 1.9, 0.5), (-9.2, 5.2, 0.55), (3.0, 1.25, 0.22), (-3.1, 1.2, 0.26), (7.6, 1.3, 0.36), (8.1, 1.5, 0.22), (9.8, 3.0, 0.8), (10.6, 2.3, 0.5), (-5.6, 1.35, 0.2), (4.7, 4.2, 0.4), (7.7, 4.0, 0.75), (8.0, 5.2, 0.9), (4.9, 5.4, 0.6)):
        lump(R, (x, y0, float(gh(x, y0)) + 0.18 * r), r, 'Stone Mossy', int(abs(x * 7)), 0.26, scale=(1.15, 1, 0.72))
    for x, y0, r in ((-8.9, -1.35, 0.30), (-6.3, -1.42, 0.36), (-1.9, -1.45, 0.28), (2.4, -1.40, 0.40), (5.4, -1.45, 0.30), (9.0, -1.40, 0.42), (-12.6, -1.4, 0.4)):
        lump(R, (x, y0, float(gh(x, -1.4)) - 0.06), r, 'Stone Mossy', int(abs(x * 5)) + 3, 0.26, scale=(1.35, 0.9, 0.7))
    # stepping stones to the door and to the gate
    for k, (x, y0) in enumerate([(-0.18, 1.45), (0.02, 1.02), (-0.22, 0.58), (6.0, 0.62), (6.22, 1.08), (6.06, 1.55), (6.24, 2.02), (6.36, 2.9), (6.55, 3.5)]):
        lump(R, (x, y0, float(gh(x, y0)) + 0.005), q.uniform(0.23, 0.30), 'Stone Bare', 40 + k, 0.12, scale=(1.35, 0.82, 0.20))
    for k in range(40):                                                   # pebbles along the walk
        x, y0 = q.uniform(-13, 11), q.choice([-1, 1]) * q.uniform(0.45, 0.85)
        lump(R, (x, y0, float(gh(x, y0)) + 0.01), q.uniform(0.03, 0.09), 'Stone Bare', 60 + k, 0.2, nu=10, nv=6, scale=(1.2, 1, 0.6))


def _hh(v):
    s = np.sin(v * 12.9898 + 78.233) * 43758.5453
    return s - np.floor(s)


def bank_rocks():
    """Boulders and ledges in the face of the bank, bedded in dark earth."""
    q = R_(171)
    X = B('Bank Boulders', 'Land', 0)
    k = 0
    for z0, zj, sz, stp in ((-0.62, 0.16, (0.42, 0.72), 0.98), (-1.45, 0.22, (0.55, 0.95), 1.30), (-2.45, 0.25, (0.65, 1.15), 1.60), (-3.6, 0.3, (0.8, 1.3), 1.9)):
        x = -16.0
        while x < 14:
            r = q.uniform(*sz)
            if q.random() < 0.80:
                lump(X, (x, -1.62 - q.uniform(0.0, 0.28), float(gh(x, -1.45)) + z0 + q.uniform(-zj, zj)), r, 'Bank Stone', 300 + k, 0.34, nu=30, nv=18, scale=(q.uniform(1.0, 1.55), 0.72, q.uniform(0.55, 0.85)))
            k += 1
            x += stp * q.uniform(0.7, 1.25)


def bank_life():
    q = R_(71)
    X = B('Bank Roots', 'Land')
    for i in range(46):
        x = q.uniform(-15, 13)
        z0 = float(gh(x, -1.45))
        n, ln = 9, q.uniform(0.8, 2.6)
        t = np.linspace(0, 1, n)
        sw = q.uniform(-0.5, 0.5)
        P = np.stack([x + sw * t + 0.14 * np.sin(t * 6 + i), -1.62 - 0.45 * np.sin(np.minimum(t * 2.2, 1.57)) - 0.05 * np.sin(t * 9 + i), z0 - 0.10 - t * ln], 1)
        tube(X, catmull(P, 4), np.linspace(q.uniform(0.03, 0.075), 0.008, (n - 1) * 4 + 1), mat('Bark Giant'), 7)
    for i in range(120):
        x = -15 + 28.5 * (i + q.uniform(0, 1)) / 120
        z0 = float(gh(x, -1.45))
        kd = ['fern', 'moss', 'ivy', 'ivyshort', 'moss', 'moss', 'ivylong', 'fern'][int(q.integers(0, 8))]
        spot(kd, x, -1.62 - q.uniform(0, 0.16), z0 - q.uniform(0.0, 0.16), q.uniform(0.6, 0.95)) if kd not in TRAIL else grow(kd, T(x, -1.60, z0 + 0.02) @ S(q.uniform(0.6, 1.0), 0.8, q.uniform(0.6, 0.95)))
    for i in range(70):                                                   # ferns and moss in the cracks lower down
        x = q.uniform(-15, 13)
        z = float(gh(x, -1.45)) - q.uniform(0.55, 2.6)
        kd = ['fern', 'moss', 'ivyshort', 'fern', 'mounddark'][int(q.integers(0, 5))]
        if kd == 'ivyshort':
            grow('ivy', T(x, -2.12, z) @ S(q.uniform(0.6, 1.0), 0.8, q.uniform(0.6, 1.0)))
        else:
            spot(kd, x, -2.05 - q.uniform(0, 0.2), z, q.uniform(0.55, 0.95))
    for i, x in enumerate((-8.2, -4.2, -2.9, 1.2, 4.4, 7.4, 8.3)):                     # little glowing mushrooms tucked into the bank
        put('Bank Mushrooms %d' % (i % 3), shrooms(20 + i % 3, 'Glow Cap', n=6, r=0.16, s=0.8), 'Plants/Glowing', T(x, -2.06 - 0.05 * (i % 2), float(gh(x, -1.45)) - 0.30 - 0.12 * (i % 3)) @ rotz(i))
        point_light(group('Lights/Glow'), (x, -2.55, float(gh(x, -1.45)) - 0.05), 2.6, (0.22, 0.95, 0.85), 0.12, name='Mushroom Glow')


# --------------------------------------------------------------------------
# grass and flowers
# --------------------------------------------------------------------------
def free(x, y):
    """False where nothing should grow."""
    if -3.25 < x < 4.55 and 2.45 < y < 7.0:
        return False
    if pond_d(x, y) < 1.05 or (abs(x - POND[0]) < 1.5 and 0.8 < y < POND[1]):
        return False
    if math.hypot(x - HERO.x, y - HERO.y) < 1.25 or math.hypot(x - LEFT.x, y - LEFT.y) < 0.8 or math.hypot(x - RIGHT.x, y - RIGHT.y) < 0.9:
        return False
    return True


def grass_all():
    q = R_(3)
    n = 0
    for i in range(12500):
        x, y = q.uniform(-15.5, 12.5), q.uniform(-1.50, 7.2)
        if not free(x, y):
            continue
        k = float(path_k(x, y))
        if q.random() < k * 1.25:
            continue
        near = st(0.45, 1.3, abs(y))
        s = lerp(0.62, 1.25, float(near)) * q.uniform(0.75, 1.3)
        if y < 0:
            s *= 0.85
        grow('lawn', T(x, y, float(gh(x, y)) - 0.01) @ rotz(q.uniform(0, TAU)) @ S(s, s, s * q.uniform(0.8, 1.2)))
        n += 1
    for i in range(1500):
        x, y = q.uniform(-15.5, 12.5), q.uniform(1.1, 7.4)
        if not free(x, y) or q.random() < float(path_k(x, y)) * 3:
            continue
        c = 0.5 + 0.5 * float(fbm(x * 0.6, y * 0.6, 21.0)) * 1.6
        if q.random() > c * lerp(0.35, 1.0, float(st(1.2, 4.5, y))):
            continue
        s = q.uniform(0.6, 1.15)
        grow('tall', T(x, y, float(gh(x, y)) - 0.02) @ rotz(q.uniform(0, TAU)) @ S(s))
    # wildflowers in drifts
    for cx, cy, r, kinds, m in ((-3.0, 1.75, 0.8, 'daisy pink', 13), (-5.0, 1.7, 0.8, 'pink salvia', 12), (2.2, 1.75, 0.6, 'daisy lavender', 12), (3.9, 1.35, 0.7, 'pink daisy', 10), (8.2, 2.2, 0.9, 'daisy salvia', 14), (-9.7, 1.3, 0.5, 'daisy pink', 9), (-11.8, 1.6, 1.2, 'daisy pink lavender', 16),
                                 (10.3, 1.5, 1.0, 'daisy pink', 12), (-6.4, 4.6, 1.2, 'salvia daisy', 14), (-9.3, 5.0, 1.0, 'lavender daisy', 12), (-1.9, 1.15, 0.5, 'daisy', 5), (1.6, 1.1, 0.45, 'pink daisy', 5), (7.4, 0.95, 0.6, 'daisy pink', 6)):
        ks = kinds.split()
        for j in range(int(m * 1.7)):
            x, y = cx + q.normal(0, r * 0.6), cy + q.normal(0, r * 0.38)
            if free(x, y) and float(path_k(x, y)) < 0.3:
                spot(ks[int(q.integers(0, len(ks)))], x, y, float(gh(x, y)) - 0.02, q.uniform(0.8, 1.2))
    for j in range(80):                                                    # low flowers on the front edge of the walk
        x = q.uniform(-13, 11)
        y = -q.uniform(0.75, 1.40)
        spot(['daisy', 'pink', 'daisy', 'moss'][int(q.integers(0, 4))], x, y, float(gh(x, y)) - 0.03, q.uniform(0.42, 0.66))
    for x, y, kd, s in ((-10.6, 2.6, 'fern', 1.3), (-9.7, 2.2, 'fern', 1.1), (-8.9, 4.4, 'broad', 1.2), (-6.0, 4.3, 'fern', 1.2), (-3.7, 5.2, 'fern', 1.0), (-5.9, 5.7, 'broad', 1.1), (-3.35, 3.2, 'fern', 0.9), (4.9, 3.4, 'fern', 1.1), (7.4, 2.9, 'fern', 1.3), (7.9, 3.4, 'broad', 1.0),
                         (9.4, 4.4, 'fern', 1.3), (8.0, 2.6, 'fern', 0.9), (-11.6, 3.2, 'fern', 1.2), (-13.3, 3.4, 'broad', 1.2), (5.0, 4.6, 'broad', 1.0), (7.5, 5.0, 'fern', 1.2), (10.8, 3.4, 'fern', 1.2)):
        spot(kd, x, y, float(gh(x, y)), s)
    for x, y, s in ((-3.45, 2.25, 0.9), (5.0, 2.9, 1.0), (7.35, 2.35, 1.0), (-9.6, 4.0, 1.1), (4.75, 3.6, 1.2), (8.6, 3.7, 1.2)):
        spot('mounddark', x, y, float(gh(x, y)), s)
    for x, y, s in ((-3.7, 1.95, 0.8), (3.0, 2.15, 0.7)):
        spot('rosebush', x, y, float(gh(x, y)), s)


# --------------------------------------------------------------------------
# things in the garden
# --------------------------------------------------------------------------
def bell_plant(seed, n=5, m='Bell Glow'):
    """A tall stem that arches over, hung with glowing bells: where a wisp likes to sleep."""
    def f(mb):
        q = R_(seed)
        for k in range(n):
            a = q.uniform(0, TAU)
            H = q.uniform(0.75, 1.25)
            r = q.uniform(0.18, 0.42)
            h = np.array([math.cos(a), math.sin(a), 0])
            P = catmull([(0.03 * h[0], 0.03 * h[1], 0), h * 0.06 + UPV * H * 0.55, h * r * 0.55 + UPV * H, h * r + UPV * H * 0.98, h * r * 1.28 + UPV * H * 0.86], 7)
            tube(mb, P, np.linspace(0.013, 0.005, len(P)), mat('Leaf Fresh'), 6, rnd=0.3)
            for j, t in enumerate((0.58, 0.72, 0.86, 0.995)):
                i = int(t * (len(P) - 1))
                p = P[i]
                s = lerp(0.105, 0.070, j / 3) * q.uniform(0.9, 1.12)
                tilt = h * 0.35 * (1 if j % 2 else -0.3)
                M = look_M(p - [0, 0, 0.03], unit(np.array([tilt[0], tilt[1], -1.0])))
                lathe(mb, [(0.004, 0), (0.30 * s, 0.10 * s), (0.44 * s, 0.45 * s), (0.46 * s, 0.85 * s), (0.62 * s, 1.18 * s), (0.70 * s, 1.24 * s)], mat(m), 12, M=M)
                sphere(mb, p - [0, 0, 0.03] + unit(np.array([tilt[0], tilt[1], -1.0])) * 0.62 * s, 0.17 * s, mat('Wisp Warm'), 8, 6)
        m_ = 14
        aa = q.uniform(0, TAU, m_)
        e = q.uniform(0.35, 1.1, m_)
        D = np.c_[np.cos(aa) * np.cos(e), np.sin(aa) * np.cos(e), np.sin(e)]
        leaves(mb, L_BIG, D * 0.02, D, np.c_[-np.cos(aa) * np.sin(e), -np.sin(aa) * np.sin(e), np.cos(e)], q.uniform(0.26, 0.44, m_), 'Leaf Fresh', q.random(m_), wide=1.1)
    return f


def fence():
    X = B('Fence', G + 'Fence')
    J = B('Wisp Jars', G + 'Jars')
    q = R_(51)
    y = 2.30
    for x0, x1 in ((-5.75, -3.15), (4.62, 5.0)):
        n = max(int(round((x1 - x0) / 0.92)), 1)
        px = np.linspace(x0, x1, n + 1)
        for i, x in enumerate(px):
            z = float(gh(x, y))
            k = q.uniform(-0.04, 0.04)
            cyl(X, (x, y, z - 0.15), (x + k, y, z + 0.98), 0.062, mat('Timber Grey'), 9, r2=0.05, b=0.012)
            if i % 2 == 0:
                jar(J, (x + k, y, z + 0.98), 0.085, 0.24, 'Wisp Warm' if i % 4 == 0 else 'Wisp Pale')
        for a, b_ in zip(px[:-1], px[1:]):
            for h in (0.32, 0.72):
                z0, z1 = float(gh(a, y)), float(gh(b_, y))
                P = catmull([(a - 0.05, y + 0.03, z0 + h + q.uniform(-0.03, 0.03)), ((a + b_) / 2, y + 0.04, (z0 + z1) / 2 + h - 0.04), (b_ + 0.05, y + 0.03, z1 + h + q.uniform(-0.03, 0.03))], 5)
                tube(X, P, 0.030, mat('Timber Grey'), 7)
            m = 5
            for j in range(1, m):
                x = lerp(a, b_, j / m) + q.uniform(-0.02, 0.02)
                z = float(gh(x, y))
                h = 0.80 + 0.10 * math.sin(j / m * PI) + q.uniform(-0.05, 0.05)
                w = q.uniform(0.085, 0.11)
                k = q.uniform(-0.035, 0.035)
                M = frame_M((x, y - 0.03, z), (1, 0, 0), (k, 0, 1), (0, -1, 0))
                prism(X, [(-w / 2, 0.02), (w / 2, 0.02), (w / 2, h - 0.06), (0.01, h), (-w / 2, h - 0.07)], 0.028, mat('Timber Grey'), M=M, b=0.004)


jar = house.jar


def stone_lantern(x, y, s=1.0):
    X = B('Stone Lantern', G + 'Stone Lantern')
    z = float(gh(x, y)) - 0.06
    M = T(x, y, z) @ rotz(0.12) @ S(s)
    sm, sb = mat('Stone Mossy'), mat('Stone Bare')
    lathe(X, [(0, 0), (0.42, 0), (0.44, 0.10), (0.30, 0.20), (0, 0.20)], sm, 10, M=M, smooth=False)
    lathe(X, [(0.17, 0.18), (0.145, 0.45), (0.135, 0.72), (0.17, 0.92), (0, 0.92)], sb, 10, M=M)
    lathe(X, [(0, 0.90), (0.16, 0.90), (0.36, 1.02), (0.37, 1.10), (0, 1.10)], sm, 6, M=M, smooth=False)
    for k in range(6):
        a = (k + 0.0) * TAU / 6
        box(X, (0.245 * math.cos(a), 0.245 * math.sin(a), 1.27), (0.075, 0.075, 0.36), sb, 0.012, M=M)
    lathe(X, [(0, 1.12), (0.12, 1.12), (0.15, 1.27), (0.11, 1.41), (0, 1.41)], mat('Lamp Glow'), 14, M=M)
    lathe(X, [(0, 1.43), (0.30, 1.43), (0.56, 1.46), (0.58, 1.50), (0.34, 1.64), (0.16, 1.80), (0.07, 1.90), (0.10, 1.96), (0.06, 2.06), (0, 2.09)], sm, 6, M=M, smooth=False)
    flush()
    q = R_(8)
    for k in range(6):
        a = q.uniform(0, TAU)
        spot('moss', x + 0.34 * s * math.cos(a), y + 0.34 * s * math.sin(a), z + 1.60 * s, 0.6)
    point_light(group('Lights/Lamps'), (x, y - 0.65 * s, z + 1.32 * s), 16, (1.0, 0.58, 0.25), 0.14, name='Stone Lantern Light')


def gate():
    X = B('Garden Gate', G + 'Gate')
    gx, gy = GATE
    z = float(gh(gx, gy - 0.3))
    tg = mat('Timber Grey')
    q = R_(33)
    H = 2.15
    arch = []
    for s in (-1, 1):
        P = catmull([(gx + s * 1.02, gy, z - 0.2), (gx + s * 1.05, gy, z + 1.0), (gx + s * 1.0, gy, z + H)], 5)
        tube(X, P, np.linspace(0.115, 0.09, len(P)), tg, 9)
        P = catmull([(gx + s * 0.98, gy + 0.55, z - 0.2), (gx + s * 1.0, gy + 0.55, z + 1.0), (gx + s * 0.97, gy + 0.55, z + H - 0.05)], 5)
        tube(X, P, np.linspace(0.095, 0.075, len(P)), tg, 9)
    t = np.linspace(0, PI, 22)
    for dy, r in ((0.0, 0.075), (0.55, 0.06)):
        C = np.stack([gx + 1.0 * np.cos(t), np.full(22, gy + dy), z + H + 0.86 * np.sin(t) ** 0.9], 1)
        tube(X, C, r, tg, 9)
        arch.append(C)
    for k in range(2, 21, 3):
        beam(X, arch[0][k] - [0, 0.08, 0], arch[1][k] + [0, 0.08, 0], 0.045, 0.045, tg)
    # the gate leaf, standing open into the back path
    a = math.radians(62)
    M = T(gx + 0.92, gy + 0.02, z) @ rotz(PI - a)
    for k in range(7):
        x = 0.10 + k * 0.255
        h = 1.05 + 0.32 * (1 - ((k - 3) / 3.0) ** 2)
        prism(X, [(x - 0.06, 0.08), (x + 0.06, 0.08), (x + 0.06, h - 0.07), (x, h), (x - 0.06, h - 0.07)], 0.03, tg, M=M @ frame_M((0, 0, 0), (1, 0, 0), (0, 0, 1), (0, -1, 0)), b=0.004)
    for h in (0.30, 0.88):
        box(X, (0.88, 0.035, h), (1.70, 0.04, 0.085), tg, 0.008, M=M)
    flush()
    # climbing roses all over the arch
    for k in range(64):
        i = int(q.integers(0, 22))
        c = lerp(arch[0][i], arch[1][i], q.uniform(-0.1, 1.05))
        n = unit(c - np.array([gx, gy + 0.27, z + H - 0.2]))
        s = q.uniform(0.55, 0.95)
        grow(['rosebush', 'mounddark', 'rosebush', 'whitebush'][int(q.integers(0, 4))], look_M(c + n * 0.02, n + [0, -0.4, 0]) @ rotz(q.uniform(0, TAU)) @ S(s, s, s * 0.62), grp='Garden/Gate Roses')
    for s in (-1, 1):
        for k in range(13):
            h = q.uniform(0.0, H)
            grow(['mounddark', 'rosebush', 'mounddark'][int(q.integers(0, 3))], T(gx + s * (1.03 + q.uniform(-0.05, 0.10)), gy + q.uniform(-0.12, 0.6), z + h) @ rotz(q.uniform(0, TAU)) @ S(q.uniform(0.40, 0.72) * (1.2 - 0.25 * h / H)), grp='Garden/Gate Roses')
        for k in range(3):
            grow('ivy', T(gx + s * q.uniform(0.55, 1.05), gy - 0.12, z + H + 0.25 * k) @ S(0.6, 0.7, q.uniform(0.6, 1.0)), grp='Garden/Gate Roses')
    hang_lamp((gx, gy + 0.1, z + H + 0.84), 0.30, 11)
    # beyond it, the glow of the Hollow
    for i in range(20):
        yy = q.uniform(gy + 0.5, gy + 4.5)
        xx = gx + 0.25 * (yy - gy) + q.choice([-1, 1]) * q.uniform(0.65, 1.35)
        put('Hollow Mushrooms %d' % (i % 4), shrooms(30 + i % 4, 'Glow Cap', n=7, r=0.24, s=1.25), 'Plants/Glowing', T(xx, yy, float(gh(xx, yy)) - 0.02) @ rotz(i) @ S(q.uniform(0.8, 1.5)))
    for k, (yy, w, h) in enumerate(((gy + 1.7, 1.5, 1.5), (gy + 3.0, 2.0, 2.2), (gy + 4.6, 2.8, 2.8))):
        xx = gx + 0.25 * (yy - gy)
        zz = float(gh(xx, yy)) - 0.1
        Y = B('Hollow Mist', 'Atmosphere', 0)
        Y.add([(xx - w, yy, zz), (xx + w, yy, zz), (xx + w, yy, zz + h), (xx - w, yy, zz + h)], [(0, 1, 2, 3)], mat('Hollow Mist'), uv=[(0, 0), (1, 0), (1, 1), (0, 1)], rnd=0.2 + 0.3 * k)
    for yy, e in ((gy + 0.9, 14), (gy + 2.2, 30), (gy + 4.2, 60)):
        xx = gx + 0.25 * (yy - gy)
        point_light(group('Lights/Glow'), (xx, yy, float(gh(xx, yy)) + 0.55), e, (0.16, 0.95, 0.86), 0.3, name='Hollow Glow')


def storm_lantern(mb):
    """A small glass lantern; its ring is at the origin and it hangs down 0.42 m."""
    cu = mat('Copper Aged')
    t = np.arange(14) * TAU / 14
    tube(mb, np.c_[0.035 * np.cos(t), np.zeros(14), -0.035 + 0.035 * np.sin(t)], 0.005, cu, 5, closed=True)
    lathe(mb, [(0, -0.07), (0.02, -0.07), (0.03, -0.10), (0.075, -0.13), (0.105, -0.155), (0.09, -0.16), (0, -0.16)], cu, 16)
    lathe(mb, [(0.062, -0.16), (0.078, -0.22), (0.078, -0.31), (0.062, -0.36), (0, -0.36)], mat('Lamp Glow'), 16)
    lathe(mb, [(0, -0.42), (0.085, -0.42), (0.09, -0.40), (0.085, -0.37), (0.065, -0.36), (0, -0.36)], cu, 16)
    for k in range(4):
        a = k * PI / 2 + 0.4
        c, s = math.cos(a), math.sin(a)
        tube(mb, [(0.085 * c, 0.085 * s, -0.155), (0.092 * c, 0.092 * s, -0.26), (0.08 * c, 0.08 * s, -0.375)], 0.005, cu, 5)


def hang_lamp(p, drop, power, s=1.25):
    p = np.array(p, float)
    put('Storm Lantern', storm_lantern, 'Lights/Lanterns', T(*(p - [0, 0, drop])) @ rotz(p[0] * 3) @ S(s))
    tube(B('Lantern Cords', 'Lights/Lanterns'), [p, p - [0, 0, drop]], 0.006, mat('Rope'), 5)
    point_light(group('Lights/Lamps'), p - [0, 0.25, drop + 0.42 * s], power, (1.0, 0.56, 0.23), 0.10, name='Lantern Light')


def hang_jar(p, drop, wisp='Wisp Warm', s=1.0, power=0):
    p = np.array(p, float)
    J = B('Wisp Jars', G + 'Jars')
    h = 0.27 * s
    jar(J, p - [0, 0, drop + h], 0.105 * s, h, wisp)
    tube(J, [p, p - [0, 0, drop - 0.01]], 0.005, mat('Rope'), 4)
    if power:
        c = (0.72, 0.88, 1.0) if wisp == 'Wisp Pale' else (1.0, 0.68, 0.36)
        point_light(group('Lights/Wisps'), p - [0, 0.20, drop + h * 0.6], power, c, 0.08, name='Wisp Jar Light')


def string_line(a, b, drop, n, seed=0):
    """Wisps on a string: small round lights, warm with a few pale ones."""
    q = sag(np.array(a, float), np.array(b, float), drop, 240)
    X = B('Wisp Strings', G + 'Strings')
    tube(X, q[::6], 0.007, mat('Rope'), 4)
    rs = R_(seed)
    for k in range(n):
        p = q[int(240 * (k + 0.5) / n)]
        m = 'Wisp Pale' if rs.random() < 0.28 else 'Wisp Warm'
        lathe(X, [(0, 0), (0.028, 0), (0.024, -0.05), (0, -0.05)], mat('Copper Aged'), 8, M=T(*p))
        sphere(X, p - [0, 0, 0.095], rs.uniform(0.044, 0.060), mat(m), 12, 8)
        if k % 3 == 1:
            point_light(group('Lights/Wisps'), p - [0, 0.12, 0.25], 3.4, (1.0, 0.70, 0.38) if m == 'Wisp Warm' else (0.72, 0.88, 1.0), 0.08, name='String Light')


def pond():
    X = B('Pond', G + 'Pond', 0)
    a = np.arange(72) * TAU / 72
    k = 1 + 0.10 * np.sin(3 * a + 1.0) + 0.06 * np.sin(5 * a)
    zw = float(gh(POND[0], POND[1] - POND[3] * 1.3)) - 0.09
    X.add(np.c_[POND[0] + 1.02 * POND[2] * k * np.cos(a), POND[1] + 1.02 * POND[3] * k * np.sin(a), np.full(72, zw)], [tuple(range(72))], mat('Pond Water'))
    q = R_(61)
    R = B('Pond Stones', G + 'Pond', 0)
    for i in range(27):
        t = TAU * (i + q.uniform(-0.25, 0.25)) / 27
        kk = 1 + 0.10 * math.sin(3 * t + 1.0) + 0.06 * math.sin(5 * t)
        r = q.uniform(0.13, 0.25) * (0.8 if math.sin(t) < 0 else 1.15)
        lump(R, (POND[0] + POND[2] * 1.07 * kk * math.cos(t), POND[1] + POND[3] * 1.10 * kk * math.sin(t), zw + 0.02), r, 'Stone Mossy', i, 0.24, nu=16, nv=10, scale=(1.25, 0.95, 0.75))
    flush()
    P = B('Lily Pads', G + 'Pond')
    fl = []
    for i in range(16):
        t, r = q.uniform(0, TAU), math.sqrt(q.uniform(0, 0.62))
        x, y, s = POND[0] + POND[2] * r * math.cos(t), POND[1] + POND[3] * r * math.sin(t), q.uniform(0.07, 0.15)
        w = np.linspace(0.2, TAU - 0.2, 18) + q.random() * 6
        P.add(np.concatenate([[[x, y, zw + 0.008]], np.c_[x + s * np.cos(w), y + s * np.sin(w), zw + 0.008 + 0.010 * q.random(18)]]), [(0, j + 1, j + 2) for j in range(17)], mat('Leaf Tropical'), smooth=True, rnd=q.random())
        if i % 5 == 0:
            fl.append((x, y))
    for x, y in fl:
        put('Pond Lily', lotus('Petal Pale'), G + 'Pond', T(x, y, zw + 0.02) @ S(0.12), 0)
    for t, s in ((0.7, 1.0), (1.2, 1.2), (1.75, 1.1), (2.3, 0.9), (0.3, 0.8)):
        x, y = POND[0] + POND[2] * 1.2 * math.cos(t), POND[1] + POND[3] * 1.25 * math.sin(t)
        spot('reed', x, y, float(gh(x, y)) - 0.02, 1.15 * s)
        spot('fern', x + 0.3, y + 0.15, float(gh(x, y)) - 0.02, 0.8 * s)


def pumpkin(mb, c, r, seed):
    q = R_(seed)
    n, m = 40, 14
    a = np.arange(n) * TAU / n
    h = np.linspace(-PI / 2, PI / 2, m + 1)
    A, H = np.meshgrid(a, h)
    rib = 0.80 + 0.20 * np.abs(np.cos(A * 5 + 0.2)) ** 0.6
    dimple = np.exp(-((np.abs(H) - PI / 2) / 0.45) ** 2) * 0.30
    V = np.stack([r * np.cos(H) ** 0.8 * rib * np.cos(A), r * np.cos(H) ** 0.8 * rib * np.sin(A), r * 0.74 * np.sin(H) * (1 - dimple)], -1).reshape(-1, 3) + np.asarray(c, float) + [0, 0, r * 0.62]
    mb.add(V, ring_faces(m + 1, n), mat('Pumpkin'), smooth=True, rnd=q.random())
    p = np.asarray(c, float) + [0, 0, r * 1.12]
    tube(mb, catmull([p, p + [0.02, 0, 0.10 * r / 0.2], p + [0.07, -0.02, 0.17 * r / 0.2]], 4), np.linspace(0.13 * r, 0.09 * r, 9), mat('Timber Grey'), 7, rnd=0.4)


def things():
    X = B('Pumpkins', G + 'Patch')
    q = R_(81)
    for i, (x, y, r) in enumerate(((3.25, 1.72, 0.30), (3.78, 1.95, 0.22), (2.82, 2.02, 0.18), (3.62, 1.46, 0.15), (4.35, 1.75, 0.26), (4.62, 1.42, 0.14), (-1.42, 2.16, 0.17), (-1.20, 1.92, 0.12))):
        pumpkin(X, (x, y, float(gh(x, y)) - 0.03), r, i)
    vines = B('Pumpkin Vines', G + 'Patch')
    for k in range(5):
        P = [np.array([3.9, 1.9, 0.0])]
        a = q.uniform(2.2, 4.6) if k % 2 else q.uniform(-1.3, 0.8)
        for i in range(8):
            a += q.normal(0, 0.45)
            P.append(P[-1] + np.array([0.24 * math.cos(a), 0.10 * math.sin(a), 0]))
        P = np.array([[p[0], p[1], float(gh(p[0], p[1])) + 0.05 + 0.03 * math.sin(i * 2)] for i, p in enumerate(P)])
        C = catmull(P, 4)
        tube(vines, C, 0.010, mat('Leaf Fresh'), 5)
        i = np.arange(2, len(C), 2)
        aa = q.uniform(0, TAU, len(i))
        leaves(vines, L_HEART, C[i] + [0, 0, 0.05], np.c_[np.cos(aa), np.sin(aa), q.uniform(0.0, 0.5, len(i))], np.c_[q.normal(0, 0.3, (len(i), 2)) + [0, -0.3], np.ones(len(i))], q.uniform(0.16, 0.26, len(i)), 'Leaf Fresh', q.random(len(i)), wide=1.2)
    # a watering can and a broom by the door
    M = T(1.32, 2.02, float(gh(1.32, 2.02)) + 0.0) @ rotz(-0.5)
    C = B('Watering Can', G + 'Tools')
    cu = mat('Copper Aged')
    lathe(C, [(0, 0.0), (0.15, 0.0), (0.155, 0.02), (0.135, 0.26), (0.14, 0.28), (0.12, 0.28), (0.12, 0.05), (0, 0.05)], cu, 24, M=M)
    tube(C, xf(M, catmull([(0.14, 0, 0.07), (0.25, 0, 0.14), (0.36, 0, 0.30)], 6)), np.linspace(0.030, 0.018, 13), cu, 10)
    cyl(C, xf(M, [(0.355, 0, 0.295)])[0], xf(M, [(0.395, 0, 0.35)])[0], 0.022, cu, 14, r2=0.055)
    tube(C, xf(M, catmull([(-0.14, 0, 0.06), (-0.25, 0, 0.16), (-0.20, 0, 0.30), (-0.02, 0, 0.36), (0.10, 0, 0.28)], 6)), 0.011, cu, 8)
    # a bee skep on a stump, behind the left fence
    K = B('Bee Skep', G + 'Skep')
    x, y = -5.15, 3.35
    z = float(gh(x, y))
    cyl(K, (x, y, z - 0.1), (x, y, z + 0.46), 0.30, mat('Bark'), 14, r2=0.27, b=0.02)
    lathe(K, [(0, 0.004), (0.26, 0.004)], mat('Timber Larch'), 16, M=T(x, y, z + 0.46))
    for i in range(10):
        h = i / 9.6
        rr = 0.24 * math.sqrt(max(1 - h ** 2.4, 0.02))
        t = np.arange(26) * TAU / 26
        tube(K, np.c_[x + rr * np.cos(t), y + rr * np.sin(t), np.full(26, z + 0.50 + i * 0.047)], 0.029, mat('Straw'), 8, closed=True)
    cyl(K, (x, y - 0.21, z + 0.56), (x, y - 0.275, z + 0.56), 0.045, mat('Chocolate'), 12)
    # bell flowers: along the fence, by the pond, by the gate
    for i, (x, y, s) in enumerate(((-5.35, 1.95, 1.0), (-4.35, 2.0, 1.15), (-3.30, 1.70, 0.85), (-9.55, 2.2, 1.05), (-5.95, 3.45, 1.1), (2.55, 1.55, 0.72), (4.95, 1.85, 0.95), (7.55, 1.85, 1.05), (9.2, 1.9, 1.15), (-11.4, 2.3, 1.1), (-8.0, 4.3, 1.2), (8.45, 3.0, 1.1), (-10.6, 1.35, 0.8))):
        m = 'Bell Rose' if i in (2, 7, 10) else 'Bell Glow'
        put('Bell Flowers %s %d' % (m, i % 4), bell_plant(i % 4, 5, m), 'Plants/Glowing', T(x, y, float(gh(x, y)) - 0.02) @ rotz(i * 1.7) @ S(s))
        point_light(group('Lights/Glow'), (x, y - 0.35, float(gh(x, y)) + 0.85 * s), 5.0, (1.0, 0.60, 0.28) if m == 'Bell Glow' else (1.0, 0.48, 0.42), 0.16, name='Bell Flower Glow')
    for i, (x, y, s) in enumerate(((-2.55, 1.35, 1.0), (1.95, 2.25, 0.9), (-9.25, 1.35, 1.0), (5.15, 1.25, 1.0), (-12.6, 2.6, 1.3), (8.0, 1.2, 0.9))):
        put('Amber Mushrooms %d' % (i % 3), shrooms(50 + i % 3, 'Glow Cap Amber', n=6, r=0.2, s=0.95), 'Plants/Glowing', T(x, y, float(gh(x, y)) - 0.01) @ rotz(i) @ S(s))


# --------------------------------------------------------------------------
# trees
# --------------------------------------------------------------------------
def trees():
    X = B('Old Tree', 'Trees/Old Tree', 0)
    HERO.build(X)
    HERO.roots(X, gh, 7, (1.3, 2.8))
    HL = []
    for z, a, L, r0, rise, seed, n, size, drp in ((6.6, 0.10, 4.9, 0.36, 0.42, 1, 8, (1.1, 1.6), 0.08), (6.2, 3.02, 6.2, 0.40, 0.46, 2, 7, (0.9, 1.3), 0.16), (8.0, 0.9, 4.2, 0.27, 0.6, 3, 8, (1.4, 2.0), 0.2), (8.6, 2.4, 4.0, 0.26, 0.7, 4, 8, (1.4, 2.0), 0.2), (9.0, -0.5, 3.4, 0.25, 0.5, 5, 7, (1.3, 1.8), 0.1),
                                                (9.8, 1.7, 3.0, 0.22, 0.95, 6, 8, (1.5, 2.2), 0.2), (9.4, -2.4, 3.6, 0.2, 0.5, 7, 7, (1.2, 1.8), 0.1), (10.6, 0.2, 2.8, 0.22, 1.0, 8, 7, (1.5, 2.2), 0.2), (10.6, 3.4, 3.2, 0.22, 0.8, 9, 7, (1.4, 2.0), 0.2)):
        HL.append(HERO.limb(X, z, a, L, r0, rise, drp, seed, n, size, 0.42, vines=1, wig=0.024))
    Y = B('Garden Trees', 'Trees/Garden Trees', 0)
    for t, ls in ((LEFT, ((8.2, 0.55, 3.0, 0.20), (6.4, 2.9, 3.0, 0.18), (8.0, 1.2, 3.4, 0.18), (8.8, -0.4, 3.6, 0.17), (9.8, 2.2, 3.0, 0.16), (11.0, 0.4, 2.8, 0.15))),
                  (RIGHT, ((7.2, 2.7, 2.5, 0.22), (6.0, 0.3, 3.2, 0.19), (8.0, 3.7, 2.6, 0.19), (8.6, 1.2, 3.2, 0.17), (9.6, 2.6, 2.4, 0.16), (10.8, 3.9, 2.8, 0.15))),
                  (FAR_R, ((7.4, 2.9, 2.2, 0.17), (8.4, 0.6, 3.0, 0.16), (9.8, 3.3, 3.0, 0.15), (11.5, 1.9, 2.6, 0.14))),
                  (FAR_L, ((7.4, 0.3, 2.6, 0.17), (8.4, 2.6, 3.0, 0.16), (9.8, 0.2, 2.6, 0.15), (11.5, 1.3, 2.6, 0.14)))):
        t.build(Y)
        t.roots(Y, gh, 5, (0.8, 1.9))
        for i, (z, a, L, r0) in enumerate(ls):
            t.limb(Y, z, a, L, r0, 0.5, 0.12, t.seed * 10 + i, 7, (1.2, 1.9), 0.42, vines=1 if t is RIGHT else 0)
    flush()
    q = R_(17)
    for t, n in ((HERO, 26), (LEFT, 14), (RIGHT, 16)):
        for k in range(n):
            a, z = q.uniform(0, TAU), q.uniform(0.1, 1.2)
            p = t.pt(a, z, -0.05)
            spot(['fern', 'moss', 'mounddark', 'moss'][int(q.integers(0, 4))], *(p - [0, 0, 0.05]), q.uniform(0.5, 0.9))
    return HL


def hangings(HL):
    """Wisp jars and lanterns in the old tree, strings of wisps, wisps in the grass."""
    q = R_(91)
    left, over = HL[1], HL[0]
    n = len(left)
    for i, (t, d, w, s, p) in enumerate(((0.34, 1.5, 'Wisp Warm', 1.25, 8), (0.47, 2.6, 'Wisp Pale', 1.1, 6), (0.58, 1.3, 'Wisp Warm', 1.2, 7), (0.70, 3.1, 'Wisp Warm', 1.3, 8), (0.80, 1.9, 'Wisp Pale', 1.1, 6), (0.92, 2.7, 'Wisp Warm', 1.2, 7))):
        hang_jar(left[int(t * (n - 1))] - [0, 0.05, 0.08], d, w, s, p)
    n = len(over)
    for i, (t, d, w, s, p) in enumerate(((0.34, 0.9, 'Wisp Pale', 1.0, 4), (0.60, 0.8, 'Wisp Warm', 1.1, 5), (0.84, 1.2, 'Wisp Warm', 1.1, 5))):
        hang_jar(over[int(t * (n - 1))] - [0, 0.25, 0.08], d, w, s, p)
    # strings from the ends of the roof, as in the game
    string_line((-3.55, 2.05, 2.55), (-11.9, 3.75, 5.2), 1.05, 17, 1)
    string_line((3.75, 2.05, 2.55), (GATE[0] - 0.75, GATE[1], 2.95), 0.35, 6, 2)
    string_line((GATE[0] + 0.85, GATE[1], 2.95), (11.6, 3.6, 4.9), 0.95, 12, 3)
    hang_lamp((house.DX, house.GY - 0.10, 2.32), 0.12, 13, 1.15)
    # free wisps, low in the flowers and up in the crown
    W = B('Free Wisps', 'Lights/Wisps Shapes')
    for i in range(74):
        r = q.random()
        if r < 0.62:
            x, y = q.uniform(-12, 11), q.uniform(1.0, 5.5) if q.random() < 0.72 else q.uniform(-1.3, -0.7)
            if -3.2 < x < 4.4 and y > 1.9:
                continue
            p = np.array([x, y, float(gh(x, y)) + q.uniform(0.22, 1.25)])
        elif r < 0.85:
            p = np.array([q.uniform(-9.5, -1.0), q.uniform(3.5, 7.5), q.uniform(4.5, 9.0)])
        else:
            p = np.array([q.uniform(-12, 11), q.uniform(5, 13), q.uniform(0.5, 4.5)])
        sphere(W, p, q.uniform(0.016, 0.042), mat(['Wisp Warm', 'Wisp Pale', 'Wisp Warm'][int(q.integers(0, 3))]), 10, 6)


# --------------------------------------------------------------------------
# the valley and the air
# --------------------------------------------------------------------------
def valley(eye):
    q = R_(101)
    far = [(26, -7.5, 2.2, 0.10), (44, -8.0, 4.0, 0.06), (72, -7.0, 7.5, 0.040), (115, -5.0, 14.0, 0.026), (190, -2.0, 27.0, 0.016), (320, 2.0, 50.0, 0.010)]
    V = B('Valley Hills', 'Valley', 0)
    for i, (y, base, amp, f) in enumerate(far):
        w = 1.35 * y + 30
        xs = np.linspace(-w, w, 260)
        ts = np.linspace(0, 1, 10)
        top = base + amp * (0.45 + 0.85 * fbm(xs * f + i * 5.1, 0.0, 30.0 + i, 5) + 0.35 * np.cos(xs / w * 2.6 + 0.6 * i) * -1)
        if i >= 1:                                   # keep the middle of the valley low, so the moon has room
            top = top - (amp * 1.1 + (2.2 if i < 4 else 0.0)) * np.exp(-((xs + 0.36 * y) / ((0.17 if i < 4 else 0.24) * y)) ** 2)
        U, Tt = np.meshgrid(np.arange(260), ts, indexing='ij')
        U, Tt = U.ravel(), Tt.ravel()
        P = np.stack([xs[U], y - 10 * (1 - Tt) * (1 + y / 60), lerp(-22.0, top[U], Tt ** 0.7)], 1)
        V.add(P, ring_faces(260, 10, False, False, True), mat('Hill %d' % (i % 2)), smooth=True)
        if i < 5:                                                          # woods along the crests
            m = (130, 170, 200, 220, 220)[i]
            s0 = (1.0, 1.25, 1.7, 2.5, 3.8)[i]
            for k in range(m):
                x = q.uniform(-w * 0.8, w * 0.8)
                if q.random() < 0.55 and float(fbm(x * f * 6, 2.0, 40.0 + i)) < 0.0:
                    continue
                if i < 4 and abs(x + 3.0 + 0.335 * y) < 0.13 * y:
                    continue
                t = q.uniform(0.55, 1.0)
                yy = y - 10 * (1 - t) * (1 + y / 60)
                z = lerp(-22.0, float(np.interp(x, xs, top)), t ** 0.7)
                s = s0 * q.uniform(0.7, 1.4)
                put('Valley Tree %d' % (k % 3), valley_tree(k % 3), 'Valley/Woods', T(x, yy, z - 0.3 * s) @ rotz(q.uniform(0, TAU)) @ S(s, s, s * q.uniform(0.9, 1.3)), 0)
    # the river, winding away under the moon
    R = B('River', 'Valley', 0)
    t = np.linspace(0, 1, 160)
    y = 30 + 150 * t
    x = -3.0 - 0.335 * y + (1.5 + 13 * t) * np.sin(t * 8.5 + 0.4)
    w = 2.2 + 13.0 * t
    z = np.full(160, -8.2)
    A = np.stack([x - w, y, z], 1)
    C = np.stack([x + w, y, z], 1)
    R.add(np.concatenate([A, C]), [(i, i + 160, i + 161, i + 1) for i in range(159)], mat('River'), smooth=True)
    R.add([(-400, 20, -8.6), (400, 20, -8.6), (400, 420, -8.6), (-400, 420, -8.6)], [(0, 1, 2, 3)], mat('Hill 1'))
    # a village by the water, far off
    L = B('Village Lights', 'Valley')
    for i in range(46):
        yy = q.uniform(48, 78)
        xx = -6.5 - 0.335 * yy - 0.13 * yy + q.normal(0, 3.2)
        sphere(L, (xx, yy, -7.2 + q.uniform(-0.5, 0.9)), q.uniform(0.05, 0.12), mat('Village Light'), 8, 6)


def valley_tree(i):
    """Far trees: 0 and 1 are round crowns, 2 is a fir."""
    def f(mb):
        q = R_(200 + i)
        m = 'Hill %d' % (i % 2)
        cyl(mb, (0, 0, -0.6), (0, 0, 1.2), 0.07, mat('Hill 0'), 6)
        P, D = [], []
        if i == 2:
            for k in range(9):
                h = 0.35 + 2.5 * k / 9
                r = 0.78 * (1 - k / 9.6)
                n = int(70 * (1 - k / 11))
                a = q.uniform(0, TAU, n)
                rr = r * np.sqrt(q.uniform(0.1, 1.0, n))
                P.append(np.c_[rr * np.cos(a), rr * np.sin(a), h + 0.30 * (1 - rr / r) + q.normal(0, 0.03, n)])
                D.append(np.c_[np.cos(a), np.sin(a), np.full(n, -0.45)])
            cyl(mb, (0, 0, 0.3), (0, 0, 2.9), 0.42, mat(m), 9, r2=0.02)
        else:
            for k in range(11):
                a = q.uniform(0, TAU)
                r = q.uniform(0.0, 0.62)
                c = np.array([r * math.cos(a), r * math.sin(a), q.uniform(1.0, 2.3)])
                s = q.uniform(0.32, 0.58)
                v = sph(q, 95)
                P.append(c + v * [s, s, s * 0.8] * q.uniform(0.85, 1.12, (95, 1)))
                D.append(v + q.normal(0, 0.5, (95, 3)))
                lump(mb, c, s * 0.86, m, k, 0.3, nu=10, nv=7, scale=(1, 1, 0.8))
        P, D = np.concatenate(P), np.concatenate(D)
        leaves(mb, L_LOW, P, D, D + q.normal(0, 0.5, D.shape) + [0, 0, 0.6], q.uniform(0.16, 0.30, len(P)), m, q.random(len(P)), wide=1.2)
    return f


def mist(y, x0, x1, h, seed, z=0.02):
    X = B('Mist', 'Atmosphere', 0)
    X.add([(x0, y, z), (x1, y, z), (x1, y, z + h), (x0, y, z + h)], [(0, 1, 2, 3)], mat('Mist'), uv=[(x0, 0), (x1, 0), (x1, 1), (x0, 1)], rnd=seed)


def air(eye, moon_dir, moon_deg, top):
    for i, (y, z, h) in enumerate(((8.6, -1.2, 2.6), (13, -3.0, 4.0), (20, -6.0, 5.0), (32, -7.8, 6.5), (52, -8.2, 7.0), (86, -8.2, 8.0), (140, -8.2, 9.5))):
        mist(y, -(1.3 * y + 30), 1.3 * y + 30, h, 0.11 + 0.13 * i, z)
    M = B('Moon', 'Atmosphere')
    sphere(M, (0, 0, 0), 1.0, mat('Moon'), 64, 40)
    flush()
    o = bpy.data.objects['Moon']
    o.matrix_world = T(*(np.array(eye) + moon_dir * 3000)) @ S(3000 * math.tan(math.radians(moon_deg)))
    # chimney smoke: a curling ribbon that widens as it drifts
    t = np.linspace(0, 1, 60)
    for j, (dx, wd, sd) in enumerate(((0.0, 1.0, 0.31), (0.12, 0.7, 0.66))):
        cx = top[0] + dx + 0.10 * t + 2.0 * t ** 1.6 + 0.42 * np.sin(t * 8.0 + j) * t
        cz = top[2] - 0.10 + 6.8 * t
        w = (0.10 + 1.15 * t ** 0.9) * wd
        X = B('Chimney Smoke', 'Atmosphere', 0)
        y = np.full(60, top[1] - 0.05 * j)
        V = np.concatenate([np.stack([cx - w, y, cz], 1), np.stack([cx + w, y, cz + 0.12], 1)])
        F = [(i, i + 60, i + 61, i + 1) for i in range(59)]
        uv = np.concatenate([np.c_[np.zeros(60), t], np.c_[np.ones(60), t]])
        X.add(V, F, mat('Smoke'), uv=uv[np.array(F).ravel()], rnd=sd)
    # shafts of light through the trees
    X = B('Light Shafts', 'Atmosphere', 0)
    q = R_(111)
    for i, (x, y) in enumerate(((-8.8, 5.6), (-7.2, 7.4), (-9.9, 7.8), (4.9, 6.9), (7.0, 7.6), (-1.4, 8.4), (10.4, 6.4))):
        w = q.uniform(0.6, 1.25)
        a, b_ = np.array([x, y, float(gh(x, min(y, 7.0))) - 0.2]), np.array([x - 4.2, y + 1.0, 10.5])
        X.add([a - [w, 0, 0], a + [w, 0, 0], b_ + [w * 0.55, 0, 0], b_ - [w * 0.55, 0, 0]], [(0, 1, 2, 3)], mat('Shaft'), uv=[(0, 0), (1, 0), (1, 1), (0, 1)], rnd=0.1 + 0.13 * i)


def foreground():
    """Dark leaves and grass close to the viewer, to look past."""
    q = R_(121)
    for i in range(120):
        x = q.uniform(-9.0, 5.8)
        y = q.uniform(-6.3, -4.2)
        e = min(abs(x + 8.2), abs(x - 4.9))
        z = -1.60 + 0.10 * (-y - 4.2) + 1.15 * math.exp(-(e / 1.5) ** 2) + q.uniform(-0.15, 0.2)
        spot(['dark', 'dark', 'darkfern'][int(q.integers(0, 3))], x, y, z, q.uniform(0.6, 0.95))
    for i, (x, y, z, s) in enumerate(((-8.0, -5.0, 7.3, 0.95), (-7.0, -5.4, 7.7, 0.9), (-6.0, -5.0, 8.0, 0.8), (-8.7, -4.6, 6.4, 0.9), (4.9, -5.0, 7.4, 0.95), (3.9, -5.4, 7.7, 0.85), (5.6, -4.6, 6.5, 0.9), (2.9, -5.2, 8.0, 0.75))):
        bough((x, y, z), unit([0.35 * (-1 if x > 0 else 1), 0.1, -0.8]), s, i % 4, i * 1.3, 'Leaf Night')
