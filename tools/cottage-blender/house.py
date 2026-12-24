"""The cottage: crooked shingled roof, a front gable with a round attic window, a wide low door, a stone chimney."""
from base import *

HX = 2.95                 # half the width of the walls
YF, YB = 2.7, 6.7         # front and back wall
WH = 2.28                 # height of the walls
RY = 4.75                 # the ridge
DX = -0.10                # centre of the door and the front gable
GY = 2.32                 # face of the front gable
G_ = 'Cottage/'

P_F = straight(-HX, YF, HX, YF)          # s = x + HX
sX = lambda x: x + HX
DOOR = Op(sX(DX), 1.38, 0.05, 1.22, 'ell', 0.56)
WINL = Op(sX(-2.02), 0.92, 0.88, 1.42, 'ell', 0.30)
WINR = Op(sX(1.86), 0.92, 0.88, 1.42, 'ell', 0.30)


# --------------------------------------------------------------------------
# roof surfaces: u runs along the ridge, v from the eave (0) to the ridge (1)
# --------------------------------------------------------------------------
def ridge_z(x):
    return 5.30 + 0.030 * (x - 0.6) ** 2 * (x > 0.6) + 0.044 * (x - 0.6) ** 2 * (x <= 0.6) - 0.05 * np.sin(x * 1.3 + 0.4)


def main_roof(side):
    def f(u, v):
        u, v = np.asarray(u, float), np.asarray(v, float)
        half = 3.62 + 0.20 * (1 - v) ** 2 - 0.10 * v
        x = u * half + 0.10 * v
        ze = 2.12 - 0.10 * np.abs(u) ** 3 + 0.05 * np.sin(x * 1.7)
        zr = ridge_z(x)
        v = np.maximum(v, 0)
        k = 0.30 * v + 0.70 * v ** 1.45
        z = ze + (zr - ze) * k
        y = lerp(1.98 if side < 0 else 7.52, RY, v)
        return np.stack([x, y, z], -1)
    return f


def gable_roof(s):
    """One side of the front gable; u runs from the front (0) back into the main roof (1)."""
    def f(u, v):
        u, v = np.asarray(u, float), np.asarray(v, float)
        w = 1.78 - 0.10 * u
        x = DX + 0.10 * v + s * w * (1 - v)
        y = lerp(1.72 + 0.10 * (1 - v), 4.9, u)
        k = 0.26 * v + 0.74 * v ** 1.35
        z = 2.50 - 0.07 * (1 - v) + (4.98 + 0.10 * (1 - u) ** 3 - 2.50) * k
        return np.stack([x, y, z], -1)
    return f


def shingle(mb, f, m, ex=0.185, w=0.25, seed=0, flip=False, keep=None, u0=-1.0, u1=1.0, L=None, moss=0.10, lift0=0.055):
    """Rounded shingles laid in rows over a surface f(u, v)."""
    rs = R_(seed)
    vv = np.linspace(0, 1, 60)
    mid = f(np.full(60, (u0 + u1) / 2), vv)
    cum = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))])
    H = cum[-1]
    vof = lambda q: np.interp(q, cum, vv)
    # outline: rounded lower edge, straight sides (x -1..1, t 0 at the tip .. 1 at the hidden top)
    ang = np.linspace(-1.12, 1.12, 7)
    o = np.array([(math.sin(a) / math.sin(1.12), 0.26 * (1 - (math.cos(a) - math.cos(1.12)) / (1 - math.cos(1.12)))) for a in ang] + [(0.97, 1.0), (-0.97, 1.0)])
    nb = len(ang)
    e = 1e-3
    for k in range(int(H / ex) + 1):
        q0, q1 = k * ex, min(k * ex + ex * 1.95, H)
        if q1 - q0 < ex * 0.6:
            continue
        a, b = f(np.array([u0, u1]), np.full(2, vof(q0)))
        W = np.linalg.norm(b - a)
        ws = []
        t = -rs.uniform(0, w) * (0.5 + 0.5 * (k % 2))
        while t < W:
            g = w * rs.uniform(0.72, 1.28)
            ws.append((t, g))
            t += g
        for t, g in ws:
            c = (t + g / 2) / W
            if c < 0.004 or c > 0.996:
                continue
            uc = lerp(u0, u1, c)
            du = (u1 - u0) * g / W * 0.5 * 1.04
            jq = rs.uniform(-0.022, 0.022)
            U = np.clip(uc + o[:, 0] * du, u0 - 0.012, u1 + 0.012)
            Q = np.clip(q0 + jq + o[:, 1] * (q1 - q0), 0, H)
            V = vof(Q)
            P = f(U, V)
            if keep is not None and not keep(P.mean(0)):
                continue
            tu = f(np.array([uc + e]), np.array([V.mean()]))[0] - f(np.array([uc - e]), np.array([V.mean()]))[0]
            tv = f(np.array([uc]), np.array([min(V.mean() + e, 1)]))[0] - f(np.array([uc]), np.array([V.mean() - e]))[0]
            n = unit(np.cross(tu, tv)) * (-1 if flip else 1)
            tilt = rs.normal(0, 0.006)
            lift = lerp(lift0 + rs.uniform(-0.008, 0.016), 0.010, o[:, 1]) + o[:, 0] * tilt
            A = P + n * lift[:, None]
            B_ = A[:nb] - n * 0.032
            VV = np.concatenate([A, B_])
            top = tuple(range(len(o)))
            top = top[::-1] if flip else top
            F = [top] + [((i, i + len(o), i + 1 + len(o), i + 1) if not flip else (i, i + 1, i + 1 + len(o), i + len(o))) for i in range(nb - 1)]
            mb.add(VV, F, mat('Shingle Moss' if rs.random() < moss * (1.6 if k < 4 else 0.6) else m), rnd=rs.random())


def on_roof(f, u, v, flip=False):
    e = 1e-3
    p = f(np.array([u]), np.array([v]))[0]
    tu = f(np.array([u + e]), np.array([v]))[0] - f(np.array([u - e]), np.array([v]))[0]
    tv = f(np.array([u]), np.array([v + e]))[0] - f(np.array([u]), np.array([v - e]))[0]
    return p, unit(np.cross(tu, tv)) * (-1 if flip else 1)


def roofs():
    X = B('Roof Shingles', G_ + 'Roof')
    U = B('Roof Boards', G_ + 'Roof')
    front, back = main_roof(-1), main_roof(1)
    gl, gr = gable_roof(-1), gable_roof(1)

    def outside_gable(p):                        # leave out main-roof shingles that the front gable covers
        dx = abs(p[0] - DX)
        if p[1] > 4.4 or dx > 1.75:
            return True
        v = max(1 - dx / 1.74, 0.0)
        return p[2] > 2.50 + (4.98 - 2.50) * (0.26 * v + 0.74 * v ** 1.35) - 0.10
    shingle(X, front, 'Shingle Plum', seed=1, keep=outside_gable)
    shingle(X, back, 'Shingle Plum', seed=2, flip=True)
    shingle(X, gl, 'Shingle Plum', seed=3, u0=0.0, u1=1.0, flip=True, w=0.23, ex=0.17)
    shingle(X, gr, 'Shingle Plum', seed=4, u0=0.0, u1=1.0, w=0.23, ex=0.17)
    us, vs = np.linspace(-1, 1, 40), np.linspace(0, 1, 18)
    for f, fl in ((front, True), (back, False)):
        sheet(U, lambda u, v, f=f: f(u, v) - [0, 0, 0.015], us, vs, mat('Timber Dark'), flip=fl, thick=0.07)
    for f, fl in ((gl, False), (gr, True)):
        sheet(U, lambda u, v, f=f: f(u, v) - [0, 0, 0.015], np.linspace(0, 1, 10), vs, mat('Timber Dark'), flip=fl, thick=0.06)
    # ridge caps, a little uneven
    T_ = B('Roof Timber', G_ + 'Roof')
    q = R_(5)
    x = -3.45
    while x < 3.5:
        w = q.uniform(0.24, 0.34)
        z = float(ridge_z(np.array(x))) + 0.055
        z2 = float(ridge_z(np.array(x + w * 1.2))) + 0.045
        for s in (-1, 1):
            a = np.array([[x, RY - 0.02 * s, z + 0.03], [x + w * 1.2, RY - 0.02 * s, z2], [x + w * 1.2, RY + s * 0.17, z2 - 0.17], [x, RY + s * 0.19, z - 0.15]])
            X.add(np.concatenate([a, a - [0, 0, 0.03]]), [(0, 1, 2, 3)[::s], (4, 5, 6, 7)[::-s], (3, 2, 6, 7)[::s], (0, 3, 7, 4)[::s]], mat('Shingle Plum'), rnd=q.random())
        x += w
    y = 1.76
    while y < 4.6:
        w = 0.27
        z = 4.98 + 0.10 * (1 - (y - 1.7) / 3.2) ** 3 + 0.05
        for s in (-1, 1):
            cx = DX + 0.10
            a = np.array([[cx - 0.02 * s, y, z + 0.03], [cx - 0.02 * s, y + w * 1.2, z + 0.01], [cx + s * 0.15, y + w * 1.2, z - 0.19], [cx + s * 0.17, y, z - 0.18]])
            X.add(np.concatenate([a, a - [0, 0, 0.03]]), [(0, 1, 2, 3)[::-s], (4, 5, 6, 7)[::s], (3, 2, 6, 7)[::-s], (0, 3, 7, 4)[::-s]], mat('Shingle Plum'), rnd=q.random())
        y += w
    # carved boards along the front gable, crossing at the peak
    td = 'Timber Grey'
    for f, s in ((gl, -1), (gr, 1)):
        v = np.linspace(0.0, 1.0, 22)
        p = f(np.full(22, 0.0), v) - [0, 0.03, 0.10]
        e = unit(p[-1] - p[-3])
        p = np.concatenate([p, [p[-1] + e * 0.34]])
        n = len(p)
        for i in range(n - 1):
            a, b_ = p[i], p[i + 1]
            beam(T_, a, b_, 0.055, 0.21 - 0.05 * i / n, mat(td), up=(-s * 0.6, 0, 1), b=0.008, ext=0.012, rnd=0.3 if s < 0 else 0.7)
    for f, s in ((front, -1), (back, 1)):                    # boards along the outer edges of the main roof
        for u in (-1.0, 1.0):
            p = f(np.full(20, u), np.linspace(0, 1, 20)) - [0, 0, 0.09]
            for i in range(19):
                beam(T_, p[i], p[i + 1], 0.05, 0.20, mat(td), b=0.006, ext=0.01, rnd=0.4)
    for k in range(15):                                       # rafter ends under the front eave
        u = -0.96 + 1.92 * k / 14
        p, p2 = front(np.array([u]), np.array([0.0]))[0], front(np.array([u]), np.array([0.26]))[0]
        if abs(p[0] - DX) < 1.75:
            continue
        beam(T_, p + [0, 0.02, -0.13], p2 + [0, 0, -0.13], 0.075, 0.10, mat('Timber Dark'), b=0.01)
    flush()
    # moss, stonecrop and ferns that have settled on the roof
    q = R_(9)
    for k in range(120):
        u, v = q.uniform(-0.98, 0.98), q.uniform(0.0, 0.92) ** 1.35
        if u > -0.1 and q.random() < 0.45:
            continue
        p, n = on_roof(front, u, v)
        if not outside_gable(p) or (abs(p[0] - DX) < 1.95 and p[1] < 3.7 and p[2] < 4.0 and not outside_gable(p + [0, 0, -0.2])):
            continue
        c = q.uniform(0.55, 1.35) * (1.25 if v < 0.12 else 1.0)
        grow(['moss', 'moss', 'moss', 'sedum'][int(q.integers(0, 4))], look_M(p + n * 0.035, n) @ rotz(q.uniform(0, TAU)) @ S(c * 1.25, c * 0.85, c * 0.42), grp='Cottage/Roof Plants')
    for f, fl, s in ((gl, True, 5), (gr, False, 6)):
        for k in range(17):
            u, v = q.uniform(0.02, 0.5), q.uniform(0.0, 0.85) ** 1.3
            p, n = on_roof(f, u, v, fl)
            c = q.uniform(0.5, 1.05)
            grow(['moss', 'moss', 'sedum'][int(q.integers(0, 3))], look_M(p + n * 0.035, n) @ rotz(q.uniform(0, TAU)) @ S(c * 1.2, c * 0.8, c * 0.42), grp='Cottage/Roof Plants')
    for u, v, kd, c in ((-0.90, 0.03, 'fern', 0.8), (-0.74, 0.10, 'fern', 0.7), (-0.60, 0.03, 'daisy', 0.8), (0.82, 0.03, 'fern', 0.6), (0.66, 0.05, 'daisy', 0.75), (-0.5, 0.22, 'daisy', 0.7), (-0.82, 0.3, 'pink', 0.7), (0.93, 0.08, 'pink', 0.7)):
        p, n = on_roof(front, u, v)
        grow(kd, T(*(p + n * 0.05)) @ rotz(q.uniform(0, TAU)) @ S(c), grp='Cottage/Roof Plants')
    for u, c in ((-0.95, 0.75), (-0.80, 0.9), (-0.66, 0.65), (0.90, 0.55)):                      # ivy trailing off the eave
        p = front(np.array([u]), np.array([0.0]))[0]
        grow('ivy' if c > 0.6 else 'ivyshort', T(*(p + [0, 0.02, 0.03])) @ S(0.8, 0.8, c), grp='Cottage/Roof Plants')
    put('Roof Mushrooms', shrooms(5, 'Glow Cap Amber', n=5, r=0.13, s=0.85), 'Cottage/Roof Plants', T(*(front(np.array([0.70]), np.array([0.30]))[0] + [0, 0, 0.02])))
    return front, back, gl, gr


# --------------------------------------------------------------------------
# walls, door, windows
# --------------------------------------------------------------------------
def blocks(X, x0, x1, z0, z1, y, seed, h=(0.16, 0.26), w=(0.22, 0.46), depth=0.14, m='Stone Mossy', skip=None, wob=0.02):
    """Rows of rough stones in a wall facing the viewer."""
    q = R_(seed)
    z = z0
    while z < z1 - 0.04:
        hh = min(q.uniform(*h), z1 - z)
        x = x0 - q.uniform(0, 0.1)
        while x < x1 - 0.03:
            ww = min(q.uniform(*w), x1 - x + 0.02)
            if x1 - x - ww < 0.10:
                ww = x1 - x + 0.02
            c = np.array([x + ww / 2, y - q.uniform(0, wob * 2), z + hh / 2])
            if skip is None or not skip(c[0], c[2], ww, hh):
                box(X, c, (ww - 0.018, depth * q.uniform(0.9, 1.35), hh - 0.018), mat(m), 0.035, rnd=q.random())
            x += ww
        z += hh


def window(P, op, seed=0):
    F = B('Window Frames', G_ + 'Windows')
    frame(F, P, op, 0.13, 0.06, -0.06, mat('Timber Grey'), outward=0.10, b=0.014)
    frame(F, P, op, 0.055, -0.03, -0.11, mat('Timber Dark'))
    bar(F, P, ((op.c, op.z0), (op.c, op.z1 + op.rise - 0.03)), 0.04, -0.04, -0.09, mat('Timber Dark'))
    for z in (lerp(op.z0, op.z1, 0.42), op.z1):
        bar(F, P, ((op.l + 0.03, z), (op.r - 0.03, z)), 0.035, -0.04, -0.09, mat('Timber Dark'))
    pane(B('Window Glass', G_ + 'Windows'), P, op, -0.07, mat('Glass'), inset=0.04)
    band(F, P, op.l - 0.16, op.r + 0.16, [(0.16, op.z0 - 0.09), (0.17, op.z0 - 0.02), (0.0, op.z0 + 0.0), (0.0, op.z0 - 0.09)], mat('Timber Grey'))
    # planked shutters, folded back against the wall, each with a small round hole
    X = B('Shutters', G_ + 'Windows')
    for s in (-1, 1):
        x0 = op.c + s * (op.w / 2 + 0.13)
        for k in range(3):
            c = x0 + s * (0.05 + 0.098 * k)
            t = abs(c - op.c - s * op.w / 2)
            top = op.z1 + op.rise * (0.90 - 0.75 * (k + 0.5) / 3)
            M = P.M(c, 0, 0.055)
            box(X, (0, 0, (op.z0 + top) / 2), (0.092, 0.03, top - op.z0), mat('Shutter'), 0.006, M=M, rnd=0.2 + 0.23 * k + 0.1 * seed)
        for z in (op.z0 + 0.13, op.z1 - 0.02):
            box(X, (0, 0, 0), (0.30, 0.025, 0.055), mat('Shutter'), 0.005, M=P.M(x0 + s * 0.148, z, 0.085), rnd=0.5)
    # flower box
    BX = B('Flower Boxes', G_ + 'Windows')
    M = P.M(op.c, op.z0 - 0.24, 0.22)
    box(BX, (0, 0, 0), (op.w + 0.22, 0.26, 0.24), mat('Timber Grey'), 0.012, M=M)
    box(BX, (0, 0, 0.115), (op.w + 0.14, 0.19, 0.03), mat('Soil'), 0.0, M=M)
    for s in (-1, 1):
        beam(BX, P.map(op.c + s * 0.36, op.z0 - 0.36, 0.30)[0], P.map(op.c + s * 0.36, op.z0 - 0.62, 0.02)[0], 0.05, 0.05, mat('Timber Dark'))
    flush()
    q = R_(seed + 60)
    for j in range(7):
        p = xf(M, [[-0.48 + j * 0.16, q.uniform(-0.05, 0.04), 0.12]])[0]
        spot(['pink', 'daisy', 'lavender', 'marigold', 'pink', 'mound', 'daisy'][(j * 3 + seed) % 7], *p, 0.62)
    for j in range(4):
        grow(['ivyshort', 'nasturt', 'jasmine'][int(q.integers(0, 3))], M @ T(-0.40 + j * 0.27, -0.12, 0.11) @ S(0.5, 0.6, 0.62))


def walls():
    W = B('Walls', G_ + 'Walls')
    pl = mat('Plaster Home')
    wall(W, P_F, 0, P_F.L, 0, WH + 0.25, 0.0, -0.2, pl, [DOOR, WINL, WINR], mat_in=mat('Room Home'), ends=False)
    for x in (-HX, HX):                                                  # side walls with their gables
        s = -1 if x < 0 else 1
        poly = [(YF, 0), (YB, 0), (YB, WH), (RY, 5.0), (YF, WH)]
        M = frame_M((x - (0.0 if s < 0 else 0.0), 0, 0), (0, 1, 0), (0, 0, 1), (1, 0, 0))
        prism(W, poly, 0.12 * -s if False else 0.12, pl, M=M @ T(0, 0, 0 if s < 0 else -0.12))
    prism(W, [(-HX, 0), (HX, 0), (HX, WH), (-HX, WH)], 0.12, pl, M=frame_M((0, YB, 0), (1, 0, 0), (0, 0, 1), (0, -1, 0)))
    # the front gable's face with its round window
    c = (DX + 0.02, 3.42)
    peak = 4.86
    pts = [(DX - 1.32, 2.46), (DX + 1.32, 2.46)]
    for v in np.linspace(0.22, 0.97, 9):
        pts.append((DX + 0.10 * v + 1.72 * (1 - v), 2.50 + (peak - 2.50) * (0.26 * v + 0.74 * v ** 1.35)))
    for v in np.linspace(0.97, 0.22, 9):
        pts.append((DX + 0.10 * v - 1.72 * (1 - v), 2.50 + (peak - 2.50) * (0.26 * v + 0.74 * v ** 1.35)))
    M = frame_M((0, GY, 0), (1, 0, 0), (0, 0, 1), (0, -1, 0))
    prism(W, pts, 0.12, pl, M=M, holes=[circle(0.44, 40, *c)])
    PG_ = straight(-10, GY - 0.12, 10, GY - 0.12)
    o = Op(c[0] + 10, 0.88, 0, c[1], 'round')
    F = B('Window Frames', G_ + 'Windows')
    frame(F, PG_, o, 0.12, 0.06, -0.10, mat('Timber Grey'), outward=0.10, b=0.014)
    frame(F, PG_, o, 0.05, 0.0, -0.09, mat('Timber Dark'))
    for a in (0.0, PI / 2):
        r = 0.40
        bar(F, PG_, ((o.c - r * math.cos(a), o.z1 - r * math.sin(a)), (o.c + r * math.cos(a), o.z1 + r * math.sin(a))), 0.036, -0.02, -0.07, mat('Timber Dark'))
    pane(B('Window Glass', G_ + 'Windows'), PG_, o, -0.05, mat('Glass'), inset=0.03)
    # timber: posts, plates, braces
    X = B('Timber Frame', G_ + 'Walls')
    td, tg = mat('Timber Dark'), mat('Timber Grey')
    q = R_(12)
    for x in (-HX + 0.07, -1.18, 0.98, HX - 0.07):
        k = q.uniform(-0.03, 0.03)
        beam(X, (x, YF - 0.05, 0.02), (x + k, YF - 0.05, WH + 0.1), 0.17, 0.16, tg, up=(0, 1, 0), b=0.02)
    beam(X, (-HX - 0.1, YF - 0.07, WH - 0.02), (HX + 0.1, YF - 0.07, WH + 0.03), 0.18, 0.19, tg, b=0.02)
    for x0, x1, z0, z1 in ((-HX + 0.14, -2.58, 0.62, 0.05), (2.50, HX - 0.14, 0.05, 0.62)):
        pass
    for x, s in ((-1.18, -1), (0.98, 1), (-HX + 0.07, 1), (HX - 0.07, -1)):                      # curved braces under the plate
        c_ = catmull([(x, YF - 0.06, WH - 0.62), (x + s * 0.10, YF - 0.06, WH - 0.28), (x + s * 0.42, YF - 0.06, WH - 0.07)], 6)
        tube(X, c_, 0.062, tg, 8, squash=0.9)
    # the beam that carries the gable, with its curved brackets
    beam(X, (DX - 1.58, GY - 0.10, 2.42), (DX + 1.58, GY - 0.10, 2.42), 0.20, 0.20, tg, b=0.022)
    for s in (-1, 1):
        x = DX + s * 1.10
        c_ = catmull([(x, YF - 0.02, 1.62), (x, YF - 0.16, 1.98), (x, GY - 0.06, 2.34)], 6)
        tube(X, c_, 0.075, tg, 8)
        beam(X, (x, YF - 0.1, 2.32), (x, GY - 0.24, 2.32), 0.13, 0.14, tg, b=0.015)
        # struts beside the round window, following the roof
        beam(X, (DX + s * 0.98, GY - 0.13, 2.52), (DX + s * 0.62, GY - 0.13, 3.20 + 0.05), 0.09, 0.09, tg, up=(0, 1, 0), b=0.012)
    beam(X, (DX + 0.06, GY - 0.13, 3.98), (DX + 0.09, GY - 0.13, 4.75), 0.10, 0.09, tg, up=(0, 1, 0), b=0.012)
    beam(X, (DX - 0.52, GY - 0.135, 4.0), (DX + 0.66, GY - 0.135, 4.0), 0.09, 0.10, tg, b=0.012)
    # stone footing, climbing higher at the corners
    ST = B('Stone Footing', G_ + 'Walls')

    def skip(x, z, w, h):
        if abs(x - DX) < DOOR.w / 2 + 0.16 + w * 0.3:
            return True
        top = 0.40 + 0.55 * math.exp(-((abs(x) - HX) / 0.34) ** 2) + 0.10 * math.sin(x * 4.1)
        return z > top
    blocks(ST, -HX - 0.05, HX + 0.05, -0.12, 1.25, YF - 0.04, 3, skip=skip)
    # stones round the door
    n = 13
    for k in range(n):
        th = PI * (k + 0.5) / n
        a, b_ = DOOR.w / 2 + 0.13, DOOR.rise + 0.13
        p = np.array([DX + a * math.cos(th), YF - 0.06, DOOR.z1 + b_ * math.sin(th)])
        nrm = unit([math.cos(th) / a, 0, math.sin(th) / b_])
        MM = frame_M(p, np.cross([0, 1, 0], nrm) * -1, (0, 1, 0), nrm)
        box(ST, (0, 0, 0), (q.uniform(0.20, 0.25), q.uniform(0.20, 0.28), q.uniform(0.24, 0.31)), mat('Stone Bare'), 0.035, M=MM, rnd=q.random())
    for s in (-1, 1):
        z = 0.02
        while z < DOOR.z1 - 0.05:
            h = min(q.uniform(0.18, 0.28), DOOR.z1 - z)
            w = q.uniform(0.22, 0.36)
            box(ST, (DX + s * (DOOR.w / 2 + w / 2 + 0.01), YF - 0.06, z + h / 2), (w, q.uniform(0.2, 0.27), h - 0.015), mat('Stone Bare'), 0.035, rnd=q.random())
            z += h
    # two broad steps
    lump(ST, (DX, YF - 0.42, -0.02), 1.0, 'Stone Bare', 3, 0.10, scale=(0.98, 0.42, 0.11), nu=36)
    lump(ST, (DX - 0.05, YF - 0.80, -0.06), 1.0, 'Stone Bare', 4, 0.10, scale=(1.16, 0.42, 0.11), nu=36)
    door()
    window(P_F, WINL, 1)
    window(P_F, WINR, 2)


def door():
    """A stable door as wide as Clawd: the lower half shut, the upper half open into the room."""
    D = B('Door', G_ + 'Door')
    w = DOOR.w - 0.06
    zs = 0.93
    n = 7
    for k in range(n):
        x = DX - w / 2 + w * (k + 0.5) / n
        box(D, (x, YF + 0.05, (0.07 + zs) / 2), (w / n - 0.006, 0.06, zs - 0.07), mat('Door Clawd'), 0.008, rnd=0.12 + 0.11 * k)
    for z in (0.24, 0.76):
        box(D, (DX, YF + 0.008, z), (w - 0.05, 0.035, 0.11), mat('Door Clawd'), 0.008, rnd=0.9)
        box(D, (DX - 0.22, YF - 0.016, z), (w * 0.62, 0.014, 0.045), mat('Iron Dark'), 0.004)
        sphere(D, (DX - 0.22 + w * 0.31, YF - 0.016, z), 0.036, mat('Iron Dark'), 10, 6, scale=(1, 0.4, 1))
    box(D, (DX, YF + 0.02, zs + 0.025), (w + 0.02, 0.17, 0.055), mat('Timber Grey'), 0.012)
    sphere(D, (DX + w * 0.40, YF - 0.04, 0.60), 0.038, mat('Brass'), 12, 8)
    # upper leaf, swung inwards to the left
    a = math.radians(97)
    M = T(DX - w / 2, YF + 0.10, 0) @ rotz(a)
    for k in range(n):
        x = w * (k + 0.5) / n
        t = abs(x - w / 2) / (w / 2)
        top = DOOR.z1 + (DOOR.rise - 0.05) * math.sqrt(max(1 - t * t, 0))
        box(D, (x, 0, (zs + 0.06 + top) / 2), (w / n - 0.006, 0.055, top - zs - 0.06), mat('Door Clawd'), 0.008, M=M, rnd=0.12 + 0.11 * k)


def inside():
    """What the windows and the open door show: a warm room with shelves of wisp jars."""
    I = B('Room', G_ + 'Room')
    x0, x1, y0, y1, z0, z1 = -HX + 0.13, HX - 0.13, YF + 0.21, YB - 0.13, 0.04, 2.45
    box(I, (0, (y0 + y1) / 2, z0 - 0.03), (x1 - x0, y1 - y0, 0.06), mat('Timber Honey'), 0.0)
    box(I, (0, (y0 + y1) / 2, z1), (x1 - x0, y1 - y0, 0.06), mat('Room Home'), 0.0)
    box(I, (0, 5.62, (z0 + z1) / 2), (x1 - x0, 0.05, z1 - z0), mat('Room Home'), 0.0)       # back of the front room
    for x in np.arange(-2.4, 2.6, 0.8):
        beam(I, (x, y0, z1 - 0.10), (x, 5.6, z1 - 0.10), 0.10, 0.12, mat('Timber Dark'), b=0.01)
    q = R_(21)
    for k, z in enumerate((0.95, 1.35, 1.75)):
        box(I, (0.0, 5.48, z), (x1 - x0 - 0.5, 0.24, 0.035), mat('Timber Dark'), 0.004)
        x = x0 + 0.4
        while x < x1 - 0.4:
            r = q.random()
            if r < 0.34:
                jar(I, (x, 5.46, z + 0.018), 0.075, 0.21, ['Wisp Warm', 'Wisp Pale', 'Wisp Warm'][int(q.integers(0, 3))])
            elif r < 0.62:
                h = q.uniform(0.12, 0.24)
                lathe(I, [(0, 0), (0.06, 0), (0.075, h * 0.45), (0.045, h * 0.85), (0.05, h), (0, h)], mat(['Pot Clay', 'Ceramic Teal', 'Ceramic Mustard'][int(q.integers(0, 3))]), 12, M=T(x, 5.46, z + 0.018))
            else:
                for j in range(4):
                    h = q.uniform(0.17, 0.27)
                    box(I, (x - 0.07 + j * 0.05, 5.47, z + 0.018 + h / 2), (0.042, 0.16, h), mat('Book ' + 'ABCDE'[int(q.integers(0, 5))]), 0.0)
            x += q.uniform(0.24, 0.33)
    # a hearth on the right, where the chimney stands
    blocks(I, 1.75, 2.75, 0.05, 1.45, 5.40, 8, depth=0.3, m='Stone Bare', skip=lambda x, z, w, h: abs(x - 2.25) < 0.3 and z < 0.75)
    for k in range(5):
        lump(I, (2.10 + 0.08 * k, 5.35, 0.16 + 0.05 * (k % 2)), 0.09, 'Fire', k)
    # a round table with a jar in the left window, a hanging lamp in the middle
    lathe(I, [(0, 0.72), (0.44, 0.72), (0.46, 0.74), (0.44, 0.77), (0, 0.77)], mat('Timber Honey'), 24, M=T(-2.0, 4.1, 0))
    cyl(I, (-2.0, 4.1, 0.05), (-2.0, 4.1, 0.73), 0.06, mat('Timber Dark'))
    jar(I, (-2.12, 4.0, 0.77), 0.11, 0.30, 'Wisp Warm')
    tube(I, [(DX, 4.3, z1), (DX, 4.3, 2.02)], 0.008, mat('Iron Dark'), 5)
    lathe(I, [(0.04, 0.16), (0.12, 0.12), (0.20, 0.0), (0.21, -0.02)], mat('Shade Linen'), 18, M=T(DX, 4.3, 1.88))
    sphere(I, (DX, 4.3, 1.87), 0.06, mat('Bulb Warm'), 10, 8)
    # the attic behind the round window
    box(I, (DX, 3.3, 3.22), (0.96, 0.04, 1.1), mat('Room Home'), 0.0)
    jar(I, (DX - 0.13, 2.62, 3.02), 0.09, 0.26, 'Wisp Warm')
    box(I, (DX, 2.7, 3.0), (1.0, 0.5, 0.03), mat('Timber Honey'), 0.0)


def jar(mb, c, r, h, wisp, light=0):
    """A glass jar with a wisp asleep in it."""
    c = np.asarray(c, float)
    lathe(mb, [(0, 0), (r * 0.9, 0), (r, h * 0.08), (r, h * 0.66), (r * 0.66, h * 0.82), (r * 0.66, h * 0.9)], mat('Jar Glass'), 16, M=T(*c))
    lathe(mb, [(0, h * 0.88), (r * 0.76, h * 0.88), (r * 0.78, h * 0.99), (r * 0.7, h * 1.03), (0, h * 1.03)], mat('Copper Aged'), 14, M=T(*c))
    sphere(mb, c + [0, 0, h * 0.40], r * 0.56, mat(wisp), 12, 8)


def chimney():
    X = B('Chimney', G_ + 'Chimney')
    q = R_(31)
    cx, cy = 3.42, 4.55
    lean = lambda z: 0.055 * max(z - 2.0, 0) + 0.02 * math.sin(z * 1.4)

    def size(z):
        if z < 2.3:
            return 1.18 - 0.05 * z, 1.15
        if z < 3.0:
            t = (z - 2.3) / 0.7
            return lerp(1.06, 0.66, t), lerp(1.15, 0.72, t)
        return 0.66 - 0.018 * (z - 3.0), 0.72 - 0.02 * (z - 3.0)
    z = -0.15
    while z < 6.45:
        h = q.uniform(0.17, 0.27)
        w, d = size(z + h / 2)
        x = cx + lean(z)
        box(X, (x, cy, z + h / 2), (w - 0.12, d - 0.12, h + 0.01), mat('Grout Dark'), 0.0)
        for yy, ln, ax in ((cy - d / 2 + 0.07, w, 0), (cy + d / 2 - 0.07, w, 0), (x - w / 2 + 0.07, d, 1), (x + w / 2 - 0.07, d, 1)):
            t = -ln / 2 + (0.0 if ax == 0 else 0.10)
            e = ln / 2 - (0.0 if ax == 0 else 0.10)
            while t < e - 0.03:
                s = min(q.uniform(0.18, 0.36), e - t)
                if e - t - s < 0.09:
                    s = e - t
                j = q.uniform(-0.012, 0.022)
                c = (x + t + s / 2, yy - j if ax == 0 and yy < cy else yy, z + h / 2) if ax == 0 else (yy, cy + t + s / 2, z + h / 2)
                box(X, c, ((s - 0.014, 0.19, h - 0.014) if ax == 0 else (0.19, s - 0.014, h - 0.014)), mat('Stone Mossy' if z < 3 else 'Stone Bare'), 0.035, rnd=q.random())
                t += s
        z += h
    x = cx + lean(z)
    w, d = size(z)
    box(X, (x, cy, z + 0.05), (w + 0.26, d + 0.26, 0.13), mat('Stone Bare'), 0.03)
    box(X, (x, cy, z + 0.15), (w + 0.10, d + 0.10, 0.10), mat('Stone Bare'), 0.03)
    for dx, h, r in ((-0.13, 0.46, 0.125), (0.16, 0.34, 0.11)):
        lathe(X, [(r * 1.05, 0), (r * 0.9, h * 0.15), (r * 0.82, h * 0.8), (r * 1.1, h * 0.86), (r * 1.1, h), (r * 0.8, h), (r * 0.7, h * 0.6)], mat('Pot Clay'), 18, M=T(x + dx, cy, z + 0.2))
    flush()
    for k in range(9):
        zz = q.uniform(2.35, 2.95)
        w_, d_ = size(zz)
        spot('moss', cx + lean(zz) + q.uniform(-0.5, 0.5) * w_, cy - d_ / 2, zz + 0.06, 0.6)
    return (x - 0.05, cy, z + 0.6)


def firewood():
    """Logs stacked against the foot of the chimney, under a little lean-to."""
    X = B('Firewood', G_ + 'Firewood')
    q = R_(41)
    x0, y0 = 3.05, 3.05
    for r in range(5):
        for k in range(7 - (r % 2)):
            rr = q.uniform(0.075, 0.10)
            x, z = x0 + 0.10 + k * 0.185 + 0.09 * (r % 2), 0.10 + r * 0.165
            y = y0 + q.uniform(-0.05, 0.05)
            cyl(X, (x, y, z), (x, y + 0.62, z), rr, mat('Bark'), 9, b=0.006)
            lathe(X, [(0, 0.001), (rr * 0.86, 0.001)], mat('Timber Larch'), 10, M=frame_M((x, y - 0.004, z), (1, 0, 0), (0, 0, 1), (0, -1, 0)))
    for x in (x0 - 0.04, x0 + 1.34):
        beam(X, (x, y0 + 0.02, -0.05), (x, y0 + 0.02, 1.28), 0.08, 0.08, mat('Timber Grey'), up=(0, 1, 0), b=0.012)
    f = lambda u, v: np.stack([x0 - 0.18 + 1.68 * (np.asarray(u) * 0.5 + 0.5), y0 - 0.22 + 0.98 * np.asarray(v), 1.24 + 0.50 * np.asarray(v) + 0.03 * np.sin(np.asarray(u) * 3)], -1)
    sheet(X, lambda u, v: f(u, v) - [0, 0, 0.02], np.linspace(-1, 1, 6), np.linspace(0, 1, 4), mat('Timber Dark'), flip=True, thick=0.05)
    shingle(B('Roof Shingles', G_ + 'Roof'), f, 'Shingle Plum', seed=8, ex=0.17, w=0.24, moss=0.4)
    flush()
    for k in range(6):
        p = f(np.array([q.uniform(-0.9, 0.9)]), np.array([q.uniform(0.0, 0.8)]))[0]
        spot('moss', *(p + [0, 0, 0.06]), 0.8)


def climbers():
    """Ivy up the left corner, a climbing rose over the right one."""
    q = R_(77)
    X = B('Climbing Ivy', 'Plants/Climbers')
    fb = not_in([DOOR, WINL, WINR], 0.17)
    climber(X, P_F, [(0.02, 0.05, 88), (0.12, 0.1, 80), (0.25, 0.05, 95), (0.05, 0.8, 70)], q, length=(1.3, 2.9), forbid=lambda s, z: fb(s, z) or (s > 1.15 and z < 1.5), zmax=2.3, size=(0.055, 0.095), dens=4, branch=0.12)
    climber(X, P_F, [(5.85, 0.05, 92), (5.75, 0.1, 100)], q, m='Leaf Fresh', tp=L_OVATE, length=(1.4, 2.6), forbid=fb, zmax=2.3, size=(0.05, 0.085), dens=3, bloom='Petal Rose', bn=0.10)
    PG_ = straight(-10, GY - 0.12, 10, GY - 0.12)
    climber(X, PG_, [(10 + DX - 1.25, 2.46, 60), (10 + DX - 1.15, 2.46, 80)], q, length=(0.6, 1.3), forbid=lambda s, z: (s - 10 - DX) ** 2 + (z - 3.42) ** 2 < 0.62 ** 2 or z > 2.5 + 2.2 * max(0, 1 - abs(s - 10 - DX) / 1.55) ** 1.2 or s > 10 + DX, zmax=4.2, size=(0.05, 0.085), dens=4)


def build():
    f = roofs()
    walls()
    inside()
    top = chimney()
    firewood()
    climbers()
    flush()
    return f, top
