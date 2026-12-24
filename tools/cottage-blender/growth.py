"""Plant generators: leaves, vines, ferns, flowers, grasses and trees, all built from numpy arrays."""
from plan import *
from props import asset

R_ = np.random.default_rng


# --------------------------------------------------------------------------
# leaf shapes: base at the origin, length 1 along +Y, upper side +Z
# --------------------------------------------------------------------------
def shape(rows, fold=0.25, curl=0.18):
    V, UV, F, idx = [], [], [], []
    for v, w in rows:
        z = -curl * v * v
        if w < 1e-4:
            idx.append((len(V),))
            V.append((0, v, z)); UV.append((0, v))
        else:
            idx.append((len(V), len(V) + 1, len(V) + 2))
            V += [(-w, v, z + fold * w), (0, v, z), (w, v, z + fold * w)]
            UV += [(-1, v), (0, v), (1, v)]
    for a, b in zip(idx[:-1], idx[1:]):
        if len(a) == 1:
            F += [(a[0], b[1], b[0]), (a[0], b[2], b[1])]
        elif len(b) == 1:
            F += [(a[0], a[1], b[0]), (a[1], a[2], b[0])]
        else:
            F += [(a[0], a[1], b[1]), (a[0], b[1], b[0]), (a[1], a[2], b[2]), (a[1], b[2], b[1])]
    return np.array(V, float), np.array(F, int), np.array(UV, float)


def fan_shape(pts, z=0.0):
    """Lobed leaf from an outline (triangle fan from the stalk end)."""
    P = np.array(pts, float)
    r = np.abs(P[:, 0])
    V = np.concatenate([[[0, 0.28, -0.03]], np.c_[P, z + 0.12 * r]])
    n = len(P)
    F = np.array([(0, i + 1, (i + 1) % n + 1) for i in range(n)])
    UV = np.concatenate([[[0, 0.3]], np.c_[np.sign(P[:, 0]) * np.minimum(1, r * 2), P[:, 1]]])
    return V, F, UV


L_OVATE = shape([(0, 0), (0.16, 0.20), (0.42, 0.29), (0.72, 0.19), (1, 0)])
L_LOW = shape([(0, 0), (0.42, 0.29), (1, 0)])
L_HEART = shape([(0, 0), (0.05, 0.34), (0.32, 0.40), (0.68, 0.24), (1, 0)], 0.22, 0.22)
L_IVY = shape([(0, 0), (0.12, 0.38), (0.48, 0.34), (1, 0)], 0.22, 0.22)
L_LANCE = shape([(0, 0), (0.3, 0.09), (0.65, 0.08), (1, 0)], 0.3, 0.2)
L_LANCE2 = shape([(0, 0.0), (0.4, 0.11), (1, 0)], 0.3, 0.2)
L_PETAL = shape([(0, 0), (0.45, 0.24), (0.85, 0.22), (1, 0)], 0.2, -0.1)
L_BIG = shape([(0, 0), (0.08, 0.10), (0.25, 0.19), (0.45, 0.215), (0.65, 0.18), (0.85, 0.09), (1, 0)], 0.35, 0.30)
_half = [(0.02, 0.0), (0.18, -0.08), (0.30, 0.10), (0.20, 0.22), (0.48, 0.34), (0.40, 0.48), (0.18, 0.46), (0.26, 0.72), (0.10, 0.74)]
L_MAPLE = fan_shape(_half + [(0, 1.0)] + [(-x, y) for x, y in _half[::-1]])


def _monstera():
    V, F, UV = [], [], []
    for sg in (-1, 1):
        edges = np.linspace(0.02, 0.96, 7)
        w = lambda v: 0.46 * math.sin(PI * min(max(v * 0.92 + 0.13, 0), 1)) ** 0.75
        for i in range(6):
            a, b = edges[i], edges[i + 1] - 0.022
            va, vb = a - 0.10, b - 0.07
            k = len(V)
            V += [(0, a, -0.1 * a * a), (0, b, -0.1 * b * b), (sg * w(b), vb + 0.02, 0.05 - 0.1 * b), (sg * w(a), va + 0.02, 0.05 - 0.1 * a),
                  (sg * w(b) * 0.4, b - 0.02, 0.03 - 0.1 * b * b), (sg * w(a) * 0.4, a - 0.02, 0.03 - 0.1 * a * a)]
            UV += [(0, a), (0, b), (sg, b), (sg, a), (sg * 0.4, b), (sg * 0.4, a)]
            q = [(k, k + 1, k + 4), (k, k + 4, k + 5), (k + 5, k + 4, k + 2), (k + 5, k + 2, k + 3)]
            F += q if sg < 0 else [t[::-1] for t in q]
    k = len(V)
    V += [(0, 0.93, -0.09), (-0.12, 0.88, -0.05), (0.12, 0.88, -0.05), (0, 1.06, -0.12)]
    UV += [(0, 0.9), (-0.5, 0.9), (0.5, 0.9), (0, 1)]
    F += [(k, k + 3, k + 1), (k, k + 2, k + 3)]
    return np.array(V, float), np.array(F, int), np.array(UV, float)


L_MONSTERA = _monstera()


def leaves(mb, tp, P, D, N, size, m, rnd=None, wide=1.0, rs=None):
    """Place many copies of a leaf: D is the way it points, N its upper side."""
    P, D, N = (np.asarray(a, float).reshape(-1, 3) for a in (P, D, N))
    n = len(P)
    if n == 0:
        return
    V0, F0, U0 = tp
    k = len(V0)
    D = D / np.maximum(np.linalg.norm(D, axis=1, keepdims=True), 1e-9)
    X = np.cross(D, N)
    ln = np.linalg.norm(X, axis=1, keepdims=True)
    X = np.where(ln < 1e-6, np.array([[1.0, 0, 0]]), X / np.maximum(ln, 1e-9))
    Z = np.cross(X, D)
    s = np.broadcast_to(np.asarray(size, float), (n,))[:, None, None]
    V = P[:, None] + s * (V0[None, :, :1] * wide * X[:, None] + V0[None, :, 1:2] * D[:, None] + V0[None, :, 2:] * Z[:, None])
    F = (F0[None] + (np.arange(n) * k)[:, None, None]).reshape(-1, 3)
    rnd = (rs or R_(n)).random(n) if rnd is None else np.broadcast_to(rnd, (n,))
    mb.add(V.reshape(-1, 3), F, mat(m), uv=np.tile(U0[F0.ravel()], (n, 1)), smooth=True, rnd=np.repeat(rnd, k))


def sph(rs, n):
    v = rs.normal(size=(n, 3))
    return v / np.linalg.norm(v, axis=1, keepdims=True)


def ribbon(mb, pts, w, m, rnd=0.5):
    """Very thin stem: a three-sided tube."""
    tube(mb, pts, w, mat(m), 3, caps=False, rnd=rnd)


# --------------------------------------------------------------------------
# small plants
# --------------------------------------------------------------------------
def cascade(seed, width=1.0, n=24, L=(0.35, 1.0), tp=L_HEART, size=(0.045, 0.075), m='Leaf Ivy', gap=0.042, up=0.10, bloom=None, bn=0.0, out=0.10, bush=True, slope=0.0):
    """Trailing plant for a trough: strands start along X, fall over the -Y edge."""
    def f(mb):
        rs = R_(seed)
        P, D, N, SZ, R = [], [], [], [], []
        BP = []
        for i in range(n):
            p = np.array([rs.uniform(-width / 2, width / 2), rs.uniform(-0.02, 0.06), 0.0])
            p[2] = p[0] * slope
            ln = rs.uniform(*L)
            d = unit(np.array([rs.normal(0, 0.25), -rs.uniform(0.5, 1.0) * out / 0.1, rs.uniform(0.5, 1.1) * up / 0.1]))
            pts = [p.copy()]
            st = 0.03
            k = int(ln / st)
            sway = rs.normal(0, 0.03)
            for j in range(k):
                d = unit(d + np.array([sway + rs.normal(0, 0.07), rs.normal(0, 0.035), -0.21 if d[2] > -0.9 else -0.02]))
                p = p + d * st
                pts.append(p.copy())
            pts = np.array(pts)
            ribbon(mb, pts[::2], 0.0025, m, 0.2)
            c = rs.random()
            q = np.arange(0.02, ln, gap * rs.uniform(0.8, 1.2))
            jj = np.minimum((q / st).astype(int), len(pts) - 2)
            tn = pts[jj + 1] - pts[jj]
            tn /= np.linalg.norm(tn, axis=1, keepdims=True)
            sg = np.where(np.arange(len(q)) % 2, 1.0, -1.0)
            side = np.stack([sg, np.full(len(q), -0.35), np.zeros(len(q))], 1)
            P.append(pts[jj])
            D.append(side * 0.75 + tn * 0.45 + rs.normal(0, 0.28, (len(q), 3)) + [0, 0, -0.35])
            N.append(np.array([[0, -0.75, 0.65]]) + rs.normal(0, 0.3, (len(q), 3)))
            SZ.append(rs.uniform(*size, len(q)) * (1 - 0.45 * q / ln))
            R.append(np.clip(0.15 + 0.6 * c + 0.45 * q / ln * rs.random() + rs.normal(0, 0.1, len(q)), 0, 1))
            if bloom and rs.random() < 0.9:
                kk = rs.integers(2, max(3, len(pts) - 1), int(bn * ln * 10))
                BP.append(pts[kk])
        leaves(mb, tp, np.concatenate(P), np.concatenate(D), np.concatenate(N), np.concatenate(SZ), m, np.concatenate(R))
        if bush:                                         # leafy top so the trough looks full
            k = int(width * 170)
            q = np.c_[rs.uniform(-width / 2 - 0.03, width / 2 + 0.03, k), rs.normal(0.0, 0.055, k), rs.uniform(-0.01, 0.10, k)]
            q[:, 2] += q[:, 0] * slope
            v = sph(rs, k)
            v[:, 2] = np.abs(v[:, 2]) * 0.6
            v[:, 1] -= 0.25
            leaves(mb, tp, q, v, v * 0.3 + [0, -0.2, 0.9], rs.uniform(*size, k) * 1.05, m, np.clip(rs.normal(0.5, 0.25, k), 0, 1))
        if bloom and BP:
            q = np.concatenate(BP) + rs.normal(0, 0.02, (sum(map(len, BP)), 3)) + [0, -0.03, 0]
            blossom(mb, q, np.tile([0, -0.8, 0.4], (len(q), 1)), rs, bloom, 0.03, 5)
    return f


def blossom(mb, P, N, rs, m, size=0.03, petals=5, centre='Petal Yellow'):
    """Simple open flowers facing N."""
    P, N = np.asarray(P, float), np.asarray(N, float)
    n = len(P)
    if not n:
        return
    N = N + rs.normal(0, 0.35, (n, 3))
    N /= np.linalg.norm(N, axis=1, keepdims=True)
    a = np.where(np.abs(N[:, 2:3]) < 0.9, np.array([[0, 0, 1.0]]), np.array([[1.0, 0, 0]]))
    X = np.cross(a, N)
    X /= np.linalg.norm(X, axis=1, keepdims=True)
    Y = np.cross(N, X)
    ph = rs.random(n) * TAU
    s = size * rs.uniform(0.8, 1.25, n)
    r = rs.random(n)
    for k in range(petals):
        t = ph + TAU * k / petals
        D = X * np.cos(t)[:, None] + Y * np.sin(t)[:, None] + N * 0.25
        leaves(mb, L_PETAL, P, D, N, s, m, np.clip(r + rs.normal(0, 0.12, n), 0, 1), wide=1.25)
    if centre:
        for k in range(3):
            t = ph + TAU * k / 3
            D = X * np.cos(t)[:, None] + Y * np.sin(t)[:, None] + N * 0.8
            leaves(mb, L_LOW, P + N * 0.002, D, N, s * 0.33, centre, 0.5, wide=1.3)


def mound(seed, r=(0.3, 0.3, 0.26), n=900, tp=L_OVATE, size=(0.04, 0.065), m='Leaf Fresh', bloom=None, bn=0, z0=0.0, core=True, bsize=0.035, bp=6, droop=0.15):
    """Rounded shrub."""
    def f(mb):
        rs = R_(seed)
        rr = np.asarray(r, float)
        v = sph(rs, n)
        v[:, 2] = np.where(v[:, 2] < -0.35, -v[:, 2], v[:, 2])
        bumps = 1 + 0.16 * np.sin(v[:, 0] * 5 + seed) * np.sin(v[:, 1] * 6 + 1.3 * seed) + 0.1 * np.sin(v[:, 2] * 9 + seed)
        k = rs.uniform(0.62, 1.04, n) ** 0.6
        P = v * rr * (bumps * k)[:, None] + [0, 0, rr[2] * 0.75 + z0]
        D = v * 0.8 + rs.normal(0, 0.45, (n, 3)) - [0, 0, droop]
        N = v * 0.6 + [0, 0, 0.7] + rs.normal(0, 0.25, (n, 3))
        rnd = np.clip(0.18 + 0.62 * (k - 0.7) / 0.34 * 0.7 + 0.18 * v[:, 2] + rs.normal(0, 0.14, n), 0, 1)
        leaves(mb, tp, P, D, N, rs.uniform(*size, n), m, rnd)
        if core:
            sphere(mb, (0, 0, rr[2] * 0.72 + z0), 1.0, mat(m), 12, 8, scale=tuple(rr * 0.66), rnd=0.02)
        if bloom:
            q = sph(rs, bn)
            q[:, 2] = np.abs(q[:, 2])
            b = 1 + 0.16 * np.sin(q[:, 0] * 5 + seed) * np.sin(q[:, 1] * 6 + 1.3 * seed)
            blossom(mb, q * rr * (b * 1.06)[:, None] + [0, 0, rr[2] * 0.75 + z0], q, rs, bloom, bsize, bp)
    return f


def fern(seed, n=16, L=(0.35, 0.6), m='Leaf Fern', pin=15, lift=1.0):
    def f(mb):
        rs = R_(seed)
        P, D, N, SZ, R = [], [], [], [], []
        for i in range(n):
            a = TAU * i / n * 1.0 + rs.normal(0, 0.25)
            ln = rs.uniform(*L)
            h = np.array([math.cos(a), math.sin(a), 0])
            t = np.linspace(0, 1, pin + 2)
            rise = rs.uniform(0.5, 1.05) * lift
            pts = np.outer(ln * t * (0.35 + 0.65 * t), h) + np.outer(ln * rise * (1.15 * t - 0.95 * t ** 2.2), UP)
            ribbon(mb, pts[::2], 0.0025, m, 0.1)
            tn = np.gradient(pts, axis=0)
            tn /= np.linalg.norm(tn, axis=1, keepdims=True)
            sd = np.cross(tn, UP)
            sd /= np.maximum(np.linalg.norm(sd, axis=1, keepdims=True), 1e-6)
            c = rs.random()
            for s in (-1, 1):
                k = np.arange(1, pin + 2)
                w = ln * 0.30 * np.sin(np.clip(t[k] * 1.04 + 0.12, 0, 1) * PI) ** 0.8
                P.append(pts[k]); D.append(sd[k] * s + tn[k] * 0.45 + [0, 0, -0.12]); N.append(np.cross(sd[k], tn[k]) + rs.normal(0, 0.08, (len(k), 3)))
                SZ.append(w); R.append(np.clip(0.2 + 0.6 * c + 0.2 * t[k], 0, 1))
        leaves(mb, L_LANCE2, np.concatenate(P), np.concatenate(D), np.concatenate(N), np.concatenate(SZ), m, np.concatenate(R), wide=1.25)
    return f


def blades(mb, rs, base, n, h, w, m, lean=0.5, spread=0.05, seg=4):
    """A tuft of grass blades."""
    a = rs.random(n) * TAU
    H = rs.uniform(h * 0.55, h, n)
    ln = rs.uniform(0.15, 1.0, n) * lean
    b = np.asarray(base, float) + np.c_[rs.normal(0, spread, (n, 2)), np.zeros(n)]
    dr = np.c_[np.cos(a), np.sin(a), np.zeros(n)]
    sd = np.c_[-np.sin(a), np.cos(a), np.zeros(n)]
    t = np.linspace(0, 1, seg + 1)
    P = b[:, None] + dr[:, None] * (H * ln)[:, None, None] * (t[None, :, None] ** 2) + UP * (H[:, None] * (t - 0.35 * ln[:, None] * t ** 2.5))[:, :, None]
    wd = w * (1 - t ** 1.6)
    V = np.concatenate([P[:, :-1] - sd[:, None] * wd[None, :-1, None], P[:, :-1] + sd[:, None] * wd[None, :-1, None], P[:, -1:]], 1)
    k = V.shape[1]
    F = []
    for i in range(seg - 1):
        F += [(i, i + seg, i + seg + 1), (i, i + seg + 1, i + 1)]
    F.append((seg - 1, 2 * seg - 1, 2 * seg))
    F = np.array(F)
    FF = (F[None] + (np.arange(n) * k)[:, None, None]).reshape(-1, 3)
    uvv = np.concatenate([np.c_[-np.ones(seg), t[:-1]], np.c_[np.ones(seg), t[:-1]], [[0, 1]]])
    mb.add(V.reshape(-1, 3), FF, mat(m), uv=np.tile(uvv[F.ravel()], (n, 1)), smooth=True, rnd=np.repeat(rs.random(n), k))
    return P[:, -1], P


def grass(seed, n=60, h=0.4, w=0.0045, m='Leaf Grass', lean=0.55, spread=0.05, plume=None, pn=8, ph=1.35):
    def f(mb):
        rs = R_(seed)
        blades(mb, rs, (0, 0, 0), n, h, w, m, lean, spread)
        if plume:
            tip, P = blades(mb, rs, (0, 0, 0), pn, h * ph, w * 0.6, m, lean * 0.7, spread * 0.6)
            for q in P:
                e, d = q[-1], unit(q[-1] - q[-2])
                k = 34
                t = rs.random(k)
                D = sph(rs, k) * 0.6 + d
                leaves(mb, L_LANCE2, e - d * (t * 0.13)[:, None], D, sph(rs, k), 0.045 * (0.5 + 0.7 * np.sin(PI * np.clip(t, 0.08, 1))), plume, rs.random(k))
    return f


def spikes(seed, n=26, h=(0.28, 0.45), m='Petal Lavender', lm='Leaf Lavender', spread=0.12, sp=0.10):
    """Lavender or salvia: leafy base with flower spikes."""
    def f(mb):
        rs = R_(seed)
        blades(mb, rs, (0, 0, 0), n * 3, h[0] * 0.75, 0.004, lm, 0.7, spread * 0.7, 3)
        PP, DD, S_ = [], [], []
        for i in range(n):
            a, r = rs.random() * TAU, spread * math.sqrt(rs.random())
            H = rs.uniform(*h)
            p0 = np.array([r * math.cos(a), r * math.sin(a), 0])
            p1 = p0 + np.array([math.cos(a), math.sin(a), 0]) * r * 1.6 * rs.uniform(0.5, 1.2) + UP * H
            ribbon(mb, [p0, (p0 + p1) / 2 + UP * 0.02, p1], 0.002, lm, 0.4)
            d = unit(p1 - p0)
            k = 26
            t = np.linspace(0, 1, k)
            v = sph(rs, k)
            PP.append(p1 - d * ((1 - t) * sp)[:, None]); DD.append(v + d * 0.8); S_.append(0.022 * (1.15 - 0.75 * t))
        P, D, SS = np.concatenate(PP), np.concatenate(DD), np.concatenate(S_)
        leaves(mb, L_LOW, P, D, sph(rs, len(P)), SS, m, rs.random(len(P)), wide=1.3)
    return f


def flowers(seed, m, n=16, h=(0.18, 0.34), size=0.032, petals=7, spread=0.13, centre='Petal Yellow', lm='Leaf Fresh', nl=120):
    def f(mb):
        rs = R_(seed)
        P, N = [], []
        for i in range(n):
            a, r = rs.random() * TAU, spread * math.sqrt(rs.random())
            p0 = np.array([r * 0.5 * math.cos(a), r * 0.5 * math.sin(a), 0])
            p1 = np.array([r * 1.3 * math.cos(a), r * 1.3 * math.sin(a), rs.uniform(*h)])
            ribbon(mb, [p0, lerp(p0, p1, 0.5) + UP * 0.02, p1], 0.002, lm, 0.3)
            P.append(p1); N.append([math.cos(a) * 0.35, math.sin(a) * 0.35 - 0.35, 0.8])
        blossom(mb, np.array(P), np.array(N), rs, m, size, petals, centre)
        q = np.c_[rs.normal(0, spread * 0.6, (nl, 2)), rs.uniform(0.0, h[0] * 0.95, nl)]
        v = sph(rs, nl); v[:, 2] = np.abs(v[:, 2])
        leaves(mb, L_LANCE, q, v, v * 0.2 + UP, rs.uniform(0.05, 0.09, nl), lm, rs.random(nl), wide=1.5)
    return f


def tropic(seed, n=9, L=(0.5, 0.95), m='Leaf Tropical', wide=1.15, stalk=0.45):
    """Banana / strelitzia: big arching paddles."""
    def f(mb):
        rs = R_(seed)
        for i in range(n):
            a = i * 2.4 + rs.normal(0, 0.2)
            h = np.array([math.cos(a), math.sin(a), 0])
            ln = rs.uniform(*L)
            e = rs.uniform(0.75, 1.35) if i > 2 else rs.uniform(1.25, 1.5)
            d = h * math.cos(e) + UP * math.sin(e)
            p1 = d * ln * stalk + h * 0.02
            tube(mb, [h * 0.02, p1 * 0.5 + UP * 0.02, p1], [0.012, 0.009, 0.006], mat(m), 5, rnd=0.75, caps=False)
            # curved blade as a strip surface
            t = np.linspace(0, 1, 9)
            w = np.array([0.02, 0.13, 0.19, 0.21, 0.205, 0.18, 0.135, 0.07, 0.0]) * ln * wide * 0.62
            bend = np.cumsum(np.r_[0, np.full(8, rs.uniform(0.10, 0.2))])
            q = [p1]
            for k in range(8):
                an = e - bend[k]
                q.append(q[-1] + (h * math.cos(an) + UP * math.sin(an)) * ln / 8)
            q = np.array(q)
            sd = np.cross(h, UP)
            nn = np.array([-(h * math.sin(e - b)) * -1 * -1 + UP * math.cos(e - b) for b in bend])
            wav = 0.10 * np.sin(t * 9 + i)
            Lf = q - sd * w[:, None] + nn * (w * (0.35 + wav))[:, None]
            Rt = q + sd * w[:, None] + nn * (w * (0.35 - wav))[:, None]
            V = np.stack([Lf, q, Rt], 1).reshape(-1, 3)
            F = []
            for k in range(8):
                for j in (0, 1):
                    F.append((k * 3 + j, k * 3 + j + 1, k * 3 + j + 4, k * 3 + j + 3))
            F = np.array(F)
            uv = np.array([(x, y) for y in t for x in (-1, 0, 1)])
            mb.add(V, F, mat(m), uv=uv[F.ravel()], smooth=True, rnd=rs.uniform(0.15, 0.95))
    return f


def monstera(seed, n=11, L=(0.22, 0.4), m='Leaf Deep'):
    def f(mb):
        rs = R_(seed)
        P, D, N, SZ = [], [], [], []
        for i in range(n):
            a = i * 2.4 + rs.normal(0, 0.25)
            h = np.array([math.cos(a), math.sin(a), 0])
            H = rs.uniform(0.25, 0.62)
            p1 = h * rs.uniform(0.1, 0.32) + UP * H
            tube(mb, catmull([(0, 0, 0), h * 0.04 + UP * H * 0.6, p1], 4), 0.006, mat(m), 5, rnd=0.7, caps=False)
            P.append(p1); D.append(h * 0.8 - UP * rs.uniform(0.1, 0.6)); N.append(h * 0.5 + UP); SZ.append(rs.uniform(*L))
        leaves(mb, L_MONSTERA, P, D, N, SZ, m, rs.random(n))
    return f


def rosette(seed, n=26, L=(0.18, 0.34), m='Leaf Olive', w=1.25):
    """Agave-like rosette."""
    def f(mb):
        rs = R_(seed)
        i = np.arange(n)
        a = i * 2.39996
        e = np.clip(0.25 + 1.15 * (1 - i / n) ** 0.8, 0.1, 1.45)[::-1]
        D = np.c_[np.cos(a) * np.cos(e), np.sin(a) * np.cos(e), np.sin(e)]
        N = np.c_[-np.cos(a) * np.sin(e), -np.sin(a) * np.sin(e), np.cos(e)]
        leaves(mb, shape([(0, 0.08), (0.25, 0.13), (0.6, 0.10), (1, 0)], 0.8, -0.12), D * 0.02, D, N, rs.uniform(*L, n), m, rs.random(n), wide=w)
    return f


def pad_patch(seed, r=0.3, n=260, tp=L_HEART, size=(0.045, 0.08), m='Leaf Ivy', depth=0.06, bloom=None, bn=0):
    """Clump for living walls: grows out of the XZ plane towards -Y."""
    def f(mb):
        rs = R_(seed)
        a, q = rs.random(n) * TAU, np.sqrt(rs.random(n)) * r
        P = np.c_[q * np.cos(a), -rs.uniform(0.005, depth, n) * (1.15 - q / r), q * np.sin(a)]
        D = np.c_[rs.normal(0, 0.55, n), -rs.uniform(0.1, 0.7, n), -rs.uniform(0.2, 1.0, n)]
        N = np.c_[rs.normal(0, 0.25, n), -np.ones(n), rs.uniform(0.2, 0.7, n)]
        leaves(mb, tp, P, D, N, rs.uniform(*size, n), m, rs.random(n))
        if bloom:
            k = rs.integers(0, n, bn)
            blossom(mb, P[k] + [0, -0.05, 0], np.tile([0, -1, 0.2], (bn, 1)), rs, bloom, 0.03, 5)
    return f


def raceme(seed, L=0.36, m='Petal Wisteria', n=130, w=0.055):
    """Hanging wisteria flower, tip down."""
    def f(mb):
        rs = R_(seed)
        t = rs.random(n) ** 0.85
        r = w * (1 - t) ** 0.65 * (0.55 + 0.5 * np.sin(np.clip(t * 5, 0, PI / 2)))
        a = rs.random(n) * TAU
        P = np.c_[r * np.cos(a) + 0.012 * np.sin(t * 4 + seed), r * np.sin(a), -t * L]
        D = np.c_[np.cos(a), np.sin(a), -0.5 * np.ones(n)] + rs.normal(0, 0.3, (n, 3))
        leaves(mb, L_LOW, P, D, np.c_[np.zeros(n), np.zeros(n), np.ones(n)] + rs.normal(0, 0.3, (n, 3)), 0.036 * (1.15 - 0.55 * t), m, np.clip(1 - t + rs.normal(0, 0.15, n), 0, 1), wide=1.45)
        ribbon(mb, [(0, 0, 0.05), (0.005, 0, -L * 0.5), (0.0, 0, -L)], 0.002, 'Leaf Fresh', 0.3)
    return f


def pinnate(seed, n=16, r=0.34, m='Leaf Fresh', L=(0.16, 0.26)):
    """Loose clump of wisteria foliage around the origin."""
    def f(mb):
        rs = R_(seed)
        P, D, N, SZ, R = [], [], [], [], []
        for i in range(n):
            v = sph(rs, 1)[0]
            b = np.array([rs.uniform(-r, r), rs.uniform(-r * 0.35, r * 0.35), rs.uniform(-0.05, 0.12)])
            d = unit(np.array([v[0], v[1] * 0.8 - 0.25, abs(v[2]) * 0.4 - 0.15]))
            ln = rs.uniform(*L)
            c = rs.random()
            for k in range(7):
                t = (k + 1) / 7
                p = b + d * ln * t - UP * 0.10 * t * t
                sd = unit(np.cross(d, UP))
                for s in ((-1, 1) if k < 6 else (0,)):
                    P.append(p); D.append(sd * s + d * (0.45 if s else 1) - UP * 0.25); N.append(UP + rs.normal(0, 0.2, 3)); SZ.append(0.065 * (1.05 - 0.3 * t)); R.append(np.clip(c + rs.normal(0, 0.1), 0, 1))
        leaves(mb, L_OVATE, P, D, N, SZ, m, np.array(R))
    return f


# --------------------------------------------------------------------------
# climbing plants on walls
# --------------------------------------------------------------------------
def climber(mb, P, starts, rs, m='Leaf Ivy', length=(1.5, 3.5), forbid=None, tp=L_IVY, size=(0.05, 0.085), d0=0.0, branch=0.10, dens=3, spread=0.055, bias=(0, 1.0),
            stem='Bark', zmax=99, zmin=0.0, bloom=None, bn=0.0, wander=0.16):
    """Self-climbing vine on a facade path. starts: list of (s, z, heading in degrees)."""
    tips = [(s, z, math.radians(a), rs.uniform(*length), 0) for s, z, a in starts]
    S_, Z_, R1 = [], [], []
    st = 0.045
    total = 0
    while tips and total < 60000:
        s, z, a, left, lv = tips.pop()
        pts = [(s, z)]
        while left > 0:
            a += rs.normal(0, wander)
            tgt = math.atan2(bias[1], bias[0] + 1e-9)
            a += 0.035 * math.sin(tgt - a)
            ns, nz = s + st * math.cos(a), z + st * math.sin(a)
            if nz > zmax or nz < zmin or (forbid and forbid(ns, nz)):
                a += rs.choice([-1, 1]) * rs.uniform(0.5, 1.3)
                left -= st * 0.5
                continue
            s, z = ns, nz
            pts.append((s, z))
            left -= st
            total += 1
            if rs.random() < branch and lv < 4:
                tips.append((s, z, a + rs.choice([-1, 1]) * rs.uniform(0.4, 1.1), left * rs.uniform(0.35, 0.75), lv + 1))
        if len(pts) > 2:
            q = np.array(pts)
            k = q[::3] if len(q) > 6 else q[[0, -1]]
            tube(mb, P.map(k[:, 0], k[:, 1], d0 + 0.012), np.linspace(0.009, 0.004, len(k)), mat(stem), 4, caps=False)
            S_.append(q[:, 0]); Z_.append(q[:, 1]); R1.append(np.full(len(q), rs.random()))
    s, z, r = np.concatenate(S_), np.concatenate(Z_), np.concatenate(R1)
    s, z, r = np.repeat(s, dens), np.repeat(z, dens), np.repeat(r, dens)
    n = len(s)
    s = s + rs.normal(0, spread, n)
    z = z + rs.normal(0, spread, n)
    k = 0.5 + 0.5 * np.sin(s * 2.3 + 1.7 * np.sin(z * 1.1)) * np.sin(z * 1.9 + 0.7)
    keep = rs.random(n) < 0.42 + 0.58 * k
    s, z, r = s[keep], z[keep], r[keep]
    n = len(s)
    if forbid:
        ok = np.array([not forbid(a, b) for a, b in zip(s, z)])
        s, z, r = s[ok], z[ok], r[ok]
        n = len(s)
    _, Tn, Nn = P.at(s)
    To, No = np.c_[Tn, np.zeros(n)], np.c_[Nn, np.zeros(n)]
    Q = P.map(s, z, d0 + rs.uniform(0.015, 0.07, n))
    D = To * rs.normal(0, 0.6, n)[:, None] + No * rs.uniform(0.05, 0.5, n)[:, None] - UP * rs.uniform(0.15, 1.0, n)[:, None]
    N = No + UP * rs.uniform(0.2, 0.7, n)[:, None] + rs.normal(0, 0.22, (n, 3))
    leaves(mb, tp, Q, D, N, rs.uniform(*size, n), m, np.clip(r * 0.6 + rs.random(n) * 0.4, 0, 1))
    if bloom:
        k = rs.integers(0, n, int(n * bn))
        blossom(mb, Q[k] + No[k] * 0.05, No[k] + UP * 0.2, rs, bloom, 0.034, 5)
    return n


def not_in(ops, pad=0.06):
    """Keeps climbers off windows and doors."""
    def f(s, z):
        for o in ops:
            if o.l - pad < s < o.r + pad and o.z0 - pad < z:
                if z < float(o.top(np.array([min(max(s, o.l + 1e-3), o.r - 1e-3)]))[0]) + pad:
                    return True
        return False
    return f


# --------------------------------------------------------------------------
# trees
# --------------------------------------------------------------------------
def tree(seed, H=5.0, trunk=1.6, r0=0.13, levels=4, kids=(3, 5), spread=0.9, shrink=0.72, tp=L_LOW, size=(0.08, 0.13), m='Leaf Tree', bark='Bark', per=9, up=0.10, lean=0.05,
         bloom=None, bn=0, twig=0.5, droop=0.2, multi=1, fruit=None, fn=0):
    """Branching tree. Leaves sit on the outer twigs."""
    def f(mb):
        rs = R_(seed)
        TP, TD = [], []

        def grow(p, d, L, r, lv):
            n = 7 if lv == 0 else 5
            pts, rad = [p], [r]
            step = L / n
            for i in range(n):
                k = 0.06 if lv == 0 else 0.17
                d = unit(d + rs.normal(0, k, 3) + UP * (up if lv > 0 else 0.05))
                p = p + d * step
                pts.append(p)
                rad.append(r * (1 - 0.42 * (i + 1) / n))
            seg = {0: 12, 1: 8, 2: 6}.get(lv, 4)
            tube(mb, pts, rad, mat(bark), seg, caps=False)
            pts = np.array(pts)
            if lv >= levels:
                TP.append(pts[1:]); TD.append(np.repeat(d[None], n, 0))
                return
            if lv >= levels - 1:
                TP.append(pts[2:]); TD.append(np.repeat(d[None], n - 1, 0))
            nk = rs.integers(kids[0], kids[1] + 1)
            ph = rs.random() * TAU
            for j in range(nk):
                t = rs.uniform(0.45, 0.98) if lv else rs.uniform(0.62, 1.0)
                i = min(int(t * n), n - 1)
                q = lerp(pts[i], pts[i + 1], t * n - i)
                a = ph + j * TAU / nk + rs.normal(0, 0.3)
                x = unit(np.cross(d, [0.3, 0.9, 0.1]))
                y = np.cross(d, x)
                sp = spread * rs.uniform(0.65, 1.15)
                nd = unit(d * math.cos(sp) + (x * math.cos(a) + y * math.sin(a)) * math.sin(sp))
                grow(q, nd, L * shrink * rs.uniform(0.75, 1.1), rad[i] * 0.62, lv + 1)
            grow(pts[-1], unit(d + rs.normal(0, 0.12, 3)), L * shrink, rad[-1] * 0.85, lv + 1)
        for k in range(multi):
            a = TAU * k / multi + rs.random()
            d = unit(np.array([math.cos(a) * (0.35 if multi > 1 else lean), math.sin(a) * (0.35 if multi > 1 else lean), 1.0]))
            scale = (H - trunk) / (sum(shrink ** i for i in range(1, levels + 1)) * trunk) if False else 1.0
            grow(np.array([0.0, 0, -0.05]) + 0.05 * (multi > 1) * np.array([math.cos(a), math.sin(a), 0]), d, trunk, r0 / (1 if multi == 1 else 1.4), 0)
        lathe(mb, [(r0 * 1.9, -0.05), (r0 * 1.35, 0.06), (r0 * 1.08, 0.2), (r0 * 0.98, 0.38)], mat(bark), 12)
        P, D = np.concatenate(TP), np.concatenate(TD)
        # scale the crown to the wanted height
        n = len(P) * per
        i = np.repeat(np.arange(len(P)), per)
        Q = P[i] + rs.normal(0, twig * 0.18, (n, 3))
        c = P.mean(0)
        v = Q - c
        rr = np.linalg.norm(v, axis=1)
        rr /= rr.max()
        DD = D[i] * 0.4 + rs.normal(0, 0.55, (n, 3)) - UP * droop
        NN = UP + 0.35 * v / np.maximum(np.linalg.norm(v, axis=1, keepdims=True), 1e-6) + rs.normal(0, 0.35, (n, 3))
        rnd = np.clip(0.1 + 0.55 * rr + 0.2 * (v[:, 2] / max(np.abs(v[:, 2]).max(), 1e-6)) + rs.normal(0, 0.14, n), 0, 1)
        leaves(mb, tp, Q, DD, NN, rs.uniform(*size, n), m, rnd)
        if bloom:
            k = rs.integers(0, n, bn)
            blossom(mb, Q[k], v[k] + UP * 0.2, rs, bloom, 0.05, 5, None)
        if fruit:
            k = rs.integers(0, len(P), fn)
            for q in P[k]:
                sphere(mb, q - [0, 0, 0.06], 0.042, mat(fruit), 10, 7)
    return f
