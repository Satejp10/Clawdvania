"""The cottage for the game: the Blender design's shapes, made light, with their shade and lamp light worked out ahead.

usage: python export_game.py ../../look-test/walk/levels/cottage-model.js

It runs the same code that builds the Blender scene (house.py, garden.py), but keeps the raw geometry instead of making Blender
objects: fewer sides on round things, no plants (their places go out as a list; walk/levels/cottage.js draws them as leaf cards),
nothing the game's camera can never see. Then, for every point: how open it is to the sky (kept in its colour), and how much warm
lamp light reaches it (kept beside its material). Coordinates in the file are the game's: X = x + 290, Y = z + 10, Z = -y.
"""
import sys, math, json, base64, time, multiprocessing
import numpy as np
import bpy  # the Blender package brings mathutils
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import lib, mats, plan, growth, props, common, base, house, garden
MODS = (lib, plan, growth, props, common, base, house, garden)
T0 = time.time()
say = lambda *a: print('%5.1fs' % (time.time() - T0), *a, flush=True)


def patch(name, f):
    for m in MODS:
        if hasattr(m, name):
            setattr(m, name, f)


# ---- lighter primitives ----------------------------------------------------
_lathe, _tube, _box, _lump, _catmull, _prism, _sheet, _cyl, _sphere = lib.lathe, lib.tube, lib.box, base.lump, lib.catmull, lib.prism, lib.sheet, lib.cyl, lib.sphere
LOD = 0.5
patch('lathe', lambda mb, prof, mat, seg=24, **k: _lathe(mb, prof, mat, seg=seg if seg <= 6 else max(6, int(round(seg * LOD))), **k))


def tube(mb, pts, r, mat, seg=8, caps=True, **k):
    r = np.asarray(r, float)
    if r.ndim and len(r) != len(pts):                       # the path has fewer points here than in the picture
        r = np.interp(np.linspace(0, 1, len(pts)), np.linspace(0, 1, len(r)), r)
    _tube(mb, pts, r, mat, seg=max(4, int(round(seg * 0.62))), caps=caps and seg > 6, **k)


patch('tube', tube)
patch('box', lambda mb, c, s, mat, b=0.012, **k: _box(mb, c, s, mat, b=b if b >= 0.018 else 0.0, **k))
patch('lump', lambda mb, c, r, m, seed=0, k=0.22, nu=22, nv=14, scale=(1, 1, 1): _lump(mb, c, r, m, seed, k, max(8, nu // 2), max(5, nv // 2), scale))
patch('catmull', lambda P, n=8, closed=False: _catmull(P, max(2, int(round(n * 0.45))), closed))
patch('prism', lambda mb, poly, h, mat, M=None, holes=(), b=0.0, **k: _prism(mb, poly, h, mat, M=M, holes=holes, b=0.0, **k))
patch('cyl', lambda mb, p0, p1, r, mat, seg=16, r2=None, b=0.0, smooth=True, **k: _cyl(mb, p0, p1, r, mat, seg=seg, r2=r2, b=0.0, smooth=smooth, **k))
patch('sphere', lambda mb, c, r, mat, seg=16, rings=10, **k: _sphere(mb, c, r, mat, seg=min(seg, 12), rings=max(4, rings // 2), **k))

# ---- keep the builders, note the plants, make no Blender objects -------------
BUILT, PUT, PLANTS, BOUGHS = [], [], [], []


def flush():
    for name, (mb, grp, ang) in list(plan._BK.items()):
        if mb.V:
            BUILT.append((name, grp, mb))
    plan._BK.clear()


def put(name, fn, grp, M, angle=40):
    PUT.append((name, fn, grp, np.array(M)))


def grow(kind, M, i=None, grp=None):
    PLANTS.append((kind, grp or '', np.array(M)))


patch('flush', flush)
patch('put', put)
patch('grow', grow)
patch('point_light', lambda *a, **k: None)
patch('bough', lambda p, d, s, i, a, m='Leaf Canopy': BOUGHS.append((*[float(v) for v in p], float(s))))
patch('climber', lambda *a, **k: None)
garden.shrooms = lambda *a, **k: ('shrooms', a, k)          # the game has its own
house.shrooms = garden.shrooms

# ---- shingles: one bent plate each, a little larger than in the picture --------
from house import *


def shingle(mb, f, m, ex=0.185, w=0.25, seed=0, flip=False, keep=None, u0=-1.0, u1=1.0, L=None, moss=0.10, lift0=0.055):
    ex, w = ex * 1.10, w * 1.10
    rs = R_(seed)
    vv = np.linspace(0, 1, 60)
    mid = f(np.full(60, (u0 + u1) / 2), vv)
    cum = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(mid, axis=0), axis=1))])
    H = cum[-1]
    vof = lambda q: np.interp(q, cum, vv)
    ang = np.linspace(-1.12, 1.12, 5)
    o = np.array([(math.sin(a) / math.sin(1.12), 0.26 * (1 - (math.cos(a) - math.cos(1.12)) / (1 - math.cos(1.12)))) for a in ang] + [(0.97, 0.78), (-0.97, 0.78)])
    nb, e = len(ang), 1e-3
    for k in range(int(H / ex) + 1):
        q0, q1 = k * ex, min(k * ex + ex * 1.95, H)
        if q1 - q0 < ex * 0.6:
            continue
        a, b = f(np.array([u0, u1]), np.full(2, vof(q0)))
        W = np.linalg.norm(b - a)
        t = -rs.uniform(0, w) * (0.5 + 0.5 * (k % 2))
        while t < W:
            g = w * rs.uniform(0.72, 1.28)
            c = (t + g / 2) / W
            t += g
            if c < 0.004 or c > 0.996:
                continue
            uc, du = lerp(u0, u1, c), (u1 - u0) * g / W * 0.5 * 1.04
            jq = rs.uniform(-0.024, 0.024)
            U = np.clip(uc + o[:, 0] * du, u0 - 0.012, u1 + 0.012)
            V = vof(np.clip(q0 + jq + o[:, 1] * (q1 - q0), 0, H))
            P = f(U, V)
            if keep is not None and not keep(P.mean(0)):
                continue
            vm = V.mean()
            tu = f(np.array([uc + e]), np.array([vm]))[0] - f(np.array([uc - e]), np.array([vm]))[0]
            tv = f(np.array([uc]), np.array([min(vm + e, 1)]))[0] - f(np.array([uc]), np.array([vm - e]))[0]
            n = unit(np.cross(tu, tv)) * (-1 if flip else 1)
            tilt = rs.normal(0, 0.009)
            A = P + n * (lerp(lift0 + rs.uniform(-0.008, 0.02), 0.012, o[:, 1]) + o[:, 0] * tilt)[:, None]
            VV = np.concatenate([A, A[:nb] - n * 0.045])
            top = tuple(range(len(o)))
            top = top[::-1] if flip else top
            F = [top] + [((i, i + len(o), i + 1 + len(o), i + 1) if not flip else (i, i + 1, i + 1 + len(o), i + len(o))) for i in range(nb - 1)]
            mb.add(VV, F, mat('Shingle Moss' if rs.random() < moss * (1.6 if k < 4 else 0.6) else m), rnd=rs.random())


house.shingle = shingle
# the back of the roof is never seen: only its boards stay, for the shadow
_sh = house.shingle
house.shingle = lambda mb, f, m, seed=0, **k: None if seed == 2 else _sh(mb, f, m, seed=seed, **k)


# ---- geometry to triangles ---------------------------------------------------
def tris_of(mb, M=None, tag=''):
    """Every piece of a builder as triangles: positions (n,3,3), corner normals, material name, its random number, its grain."""
    out = []
    for V, L, Tn, MI, SM, R, b in zip(mb.V, mb.L, mb.T, mb.MI, mb.SM, mb.R, mb._base):
        V = V if M is None else lib.xf(M, V)
        if mb.name == 'Firewood' and len(V) <= 12:
            V = V - [0, 0.012, 0]                               # the sawn faces stand clear of the logs behind them
        L = L - b
        st = np.concatenate([[0], np.cumsum(Tn)[:-1]])
        T_, fi = [], []
        for f, (s, n) in enumerate(zip(st, Tn)):
            for j in range(1, n - 1):
                T_.append((L[s], L[s + j], L[s + j + 1])); fi.append(f)
        T_, fi = np.array(T_), np.array(fi)
        P = V[T_]
        N = np.cross(P[:, 1] - P[:, 0], P[:, 2] - P[:, 0])
        A = np.linalg.norm(N, axis=1)
        ok = A > 1e-9
        T_, fi, P, N, A = T_[ok], fi[ok], P[ok], N[ok], A[ok]
        if not len(T_):
            continue
        Nu = N / A[:, None]
        # faces of one polygon share its normal; smooth ones are averaged over neighbours within 45 degrees
        FN = np.zeros((len(Tn), 3)); np.add.at(FN, fi, N); FN /= np.maximum(np.linalg.norm(FN, axis=1, keepdims=True), 1e-12)
        CN = np.repeat(FN[fi][:, None], 3, 1)
        if SM.any():
            inc = {}
            for t, tr in enumerate(T_):
                for v in tr:
                    inc.setdefault(int(v), []).append(t)
            for t, tr in enumerate(T_):
                if not SM[fi[t]]:
                    continue
                for c, v in enumerate(tr):
                    q = np.array(inc[int(v)])
                    m = (Nu[q] @ Nu[t]) > 0.70
                    s = N[q][m].sum(0)
                    CN[t, c] = s / max(np.linalg.norm(s), 1e-12)
        ext = np.ptp(V, axis=0)
        grain = 1 if ext[2] >= max(ext[0], ext[1]) else 0
        names = [m.name for m in mb.mats]
        for t in range(len(T_)):
            out.append((P[t], CN[t], names[MI[fi[t]]], R[T_[t]], grain, tag))
    return out


def split_long(tr, lmax):
    """Cut every edge longer than lmax in half, over and over: light needs points to live on."""
    todo, done = tr, []
    while todo:
        nxt = []
        for t in todo:
            P, N, m, r, g, tag = t
            cut = [np.linalg.norm(P[i] - P[(i + 1) % 3]) > lmax for i in range(3)]
            if not any(cut):
                done.append(t); continue
            mid = [((P[i] + P[(i + 1) % 3]) / 2, unit(N[i] + N[(i + 1) % 3]), (r[i] + r[(i + 1) % 3]) / 2) for i in range(3)]
            v = [(P[i], N[i], r[i]) for i in range(3)]
            n = sum(cut)
            if n == 3:
                fs = [(v[0], mid[0], mid[2]), (mid[0], v[1], mid[1]), (mid[2], mid[1], v[2]), (mid[0], mid[1], mid[2])]
            elif n == 1:
                i = cut.index(True); a, b, c = v[i], v[(i + 1) % 3], v[(i + 2) % 3]
                fs = [(a, mid[i], c), (mid[i], b, c)]
            else:
                i = cut.index(False); a, b, c = v[i], v[(i + 1) % 3], v[(i + 2) % 3]       # a-b stays whole
                m1, m2 = mid[(i + 1) % 3], mid[(i + 2) % 3]
                fs = [(a, b, m1), (a, m1, m2), (m2, m1, c)]
            for f in fs:
                nxt.append((np.array([q[0] for q in f]), np.array([q[1] for q in f]), m, np.array([q[2] for q in f]), g, tag))
        todo = nxt
    return done


# ---- colours: what each Blender material becomes ---------------------------------
hx = lambda h: np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)])
pal = lambda *c: [hx(x) for x in c]
# name: (colours, engine material, extra). Materials: 0 mossy stone, 2 wood, 9 plain, 10 bark, 11 glows at night, 6 light, 18 glass
MAT = {
    'Shingle Plum': (pal('#6b3a4a', '#814754', '#935658', '#583444', '#9f625c', '#754756'), 9, 0), 'Shingle Moss': (pal('#4a5c34', '#617542', '#74804a', '#5c5638'), 9, 0),
    'Plaster Home': (pal('#ecdcc0', '#e2cfae'), 9, 0), 'Room Home': (pal('#e2b67c', '#d3a066'), 9, 0),
    'Timber Dark': (pal('#4a3022', '#5c3e2c'), 2, 'g'), 'Timber Grey': (pal('#5f4e42', '#725f4f', '#806c5a'), 2, 'g'), 'Timber Honey': (pal('#a8743f', '#c08a50'), 9, 0), 'Timber Larch': (pal('#c99a62', '#b88650'), 9, 0),
    'Door Clawd': (pal('#c25a33', '#d97244', '#e58a5c'), 2, 'g'), 'Shutter': (pal('#2b6d74', '#3f8a8c', '#24606a'), 2, 'g'),
    'Stone Mossy': (pal('#7b747c', '#9a9294', '#6a646e'), 0, 0), 'Stone Bare': (pal('#8a8288', '#aaa19f', '#978f94'), 9, 0), 'Grout Dark': (pal('#2c2730'), 9, 0),
    'Iron Dark': (pal('#26242a'), 9, 0), 'Brass': (pal('#d8a84a'), 9, 0), 'Copper Aged': (pal('#8a5a3c', '#a06c48'), 9, 0), 'Soil': (pal('#3a2a20'), 9, 0), 'Rope': (pal('#6b5a46'), 9, 0),
    'Pot Clay': (pal('#b0603c', '#c06c46'), 9, 0), 'Ceramic Teal': (pal('#2f8f8a'), 9, 0), 'Ceramic Mustard': (pal('#d7a23c'), 9, 0), 'Shade Linen': (pal('#f2dcb4'), 6, 1),
    'Book A': (pal('#a8443a'), 9, 0), 'Book B': (pal('#3f6f8a'), 9, 0), 'Book C': (pal('#d9a443'), 9, 0), 'Book D': (pal('#5c7f4c'), 9, 0), 'Book E': (pal('#e4d3b0'), 9, 0),
    'Bark': (pal('#5a4232', '#6b5040'), 9, 0), 'Bark Giant': (pal('#7d6450'), 10, 0), 'Pumpkin': (pal('#d9702a', '#c8601f'), 9, 0), 'Straw': (pal('#c9a050', '#b88e42'), 9, 0), 'Chocolate': (pal('#3a241a'), 9, 0),
    'Leaf Fresh': (pal('#4e7a34', '#6a9440'), 9, 0), 'Bell Glow': (pal('#ff9a52'), 6, 0.92), 'Bell Rose': (pal('#ff7f78'), 6, 0.92), 'Lamp Glow': (pal('#ffc27a'), 6, 1.25), 'Fire': (pal('#ff9a44'), 6, 1.3),
    'Wisp Warm': (pal('#ffd08a'), 6, 1.2), 'Wisp Pale': (pal('#d8f0ff'), 6, 1.1), 'Bulb Warm': (pal('#ffe0a8'), 6, 1.3), 'Jar Glass': (pal('#a8cfe0'), 18, 0), 'Glass': None,
}
ROOM = ('Cottage/Room',)
# lamps, in Blender's coordinates: x, y, z, how far they reach, how strong
MAT['Moss'] = (pal('#5c7a26', '#4a6420', '#6d8a2e'), 13, 0)
LAMPS = [(house.DX, 1.95, 1.72, 4.6, 1.0), (-2.02, 2.30, 1.40, 3.0, 0.55), (1.86, 2.30, 1.40, 3.0, 0.55), (house.DX, 1.95, 3.42, 1.8, 0.35), (garden.GATE[0], garden.GATE[1] - 0.32, 2.35, 3.4, 0.80)]
INNER = [(house.DX, 4.2, 1.72, 5.5, 1.25), (2.2, 4.9, 0.45, 3.0, 0.6), (-2.0, 3.9, 1.45, 3.2, 0.7), (house.DX - 0.1, 2.85, 3.55, 2.2, 0.8), (house.DX, 3.2, 1.0, 3.0, 0.35)]
EYES = [(x, y, z) for x in (-13, -7, -1.4, 4) for y, z in ((-16.5, 5.0), (-16.5, 3.0), (-24, 9.0))] + [(x, -10.0, z) for x in (-4.0, -1.5, 1.5) for z in (2.2, 5.0)]


def bvh_of(tr):
    V = np.concatenate([t[0] for t in tr])
    return BVHTree.FromPolygons([Vector(v) for v in V], [(3 * i, 3 * i + 1, 3 * i + 2) for i in range(len(tr))])


def spread(fn, items, n=4):
    """fn(list) -> list, over n processes that share this one's memory."""
    if len(items) < 400:
        return fn(items)
    k, call = -(-len(items) // (n * 6)), _Call(fn)
    with multiprocessing.get_context('fork').Pool(n) as p:
        return [x for part in p.imap(call, [items[i:i + k] for i in range(0, len(items), k)]) for x in part]


_JOB = []


class _Call:
    """The work is handed over by its place in a list the forked processes already have."""
    def __init__(self, fn):
        _JOB.append(fn); self.i = len(_JOB) - 1

    def __call__(self, part):
        return _JOB[self.i](part)


def visible(tr, world, first):
    """Which triangles some camera of the game can see. world: a tree of everything; first: this list's index in it."""
    keep = np.zeros(len(tr), bool)
    for i, t in enumerate(tr):
        P = t[0]
        c = P.mean(0)
        S = [c] + [lerp(c, p, 0.8) for p in P]
        nn = np.cross(P[1] - P[0], P[2] - P[0])
        for e in EYES:
            e = np.array(e, float)
            for s in S:
                d = s - e
                l = np.linalg.norm(d)
                h = world.ray_cast(Vector(e), Vector(d / l), l + 0.05)
                if h[0] is None or h[3] > l - 0.012:
                    keep[i] = True
                    break
            if keep[i]:
                break
    return keep


_q = R_(4)
_z = _q.uniform(0, 1, 40); _a = _q.uniform(0, TAU, 40)
HEMI = np.c_[np.sqrt(_z) * np.cos(_a), np.sqrt(_z) * np.sin(_a), np.sqrt(1 - _z)]


def light_points(P, N, world, inner):
    """For each point: how open it is (0..1), and how much lamp light reaches it."""
    ao, lm = np.ones(len(P)), np.zeros(len(P))
    for i, (p, n) in enumerate(zip(P, N)):
        t = unit(np.cross(n, [0.3, 0.9, 0.2]))
        b = np.cross(n, t)
        o = Vector(p + n * 0.02)
        s = 0.0
        for h in HEMI:
            r = world.ray_cast(o, Vector(t * h[0] + b * h[1] + n * h[2]), 1.3)
            if r[0] is not None:
                s += 1 - r[3] / 1.3 * 0.75
        ao[i] = 1 - s / len(HEMI)
        L = 0.0
        for x, y, z, r, k in (INNER if inner[i] else LAMPS):
            d = np.array([x, y, z]) - p
            l = np.linalg.norm(d)
            if l > r:
                continue
            lam = max(float(n @ d) / l, 0) * 0.85 + 0.15
            hit = world.ray_cast(o, Vector(d / l), l - 0.12)
            L += k * (1 - l / r) ** 2 * lam * (0.18 if hit[0] is not None else 1.0)
        lm[i] = L
    return ao, lm


def pack(name, tr, world=None, cull=True, lmax=0.6, first=0, origin=None):
    """Triangles to one quantized part."""
    n0 = len(tr)
    tr = split_long([t for t in tr if t[2] != 'Plaster Home'], lmax) + split_long([t for t in tr if t[2] == 'Plaster Home'], lmax * 0.62)                                # first cut, then look: big pieces are often seen only in part
    if cull:
        k = spread(lambda part: list(visible(part, world, first)), tr)
        tr = [t for t, q in zip(tr, k) if q or (t[5] == 'boards' and t[1][0] @ [0, -0.75, 0.66] > 0.3) or (t[5] in ROOM and t[1][0][2] > 0.8 and t[0][0][2] < 0.2)
              or (t[2] == 'Grout Dark' and t[0][0][0] > 2.6 and t[0][0][1] > 3.8 and abs(t[1][0][2]) < 0.5)]     # the boards close every gap between the shingles
    n1 = len(tr)
    # one vertex for each different (place, normal, material, colour)
    key, idx, P, N, C, Mi, E, inn = {}, [], [], [], [], [], [], []
    for Q, Nn, m, r, g, tag in tr:
        cols, em, ex = MAT[m]
        for j in range(3):
            v = r[j] * 0.999
            if m == 'Bark Giant':
                c = cols[0]
            else:
                f = (v * 7.31) % 1 * len(cols)
                c = cols[int(f)] * (0.86 + 0.28 * ((v * 13.7) % 1))
            ex_ = 2 + g if ex == 'g' else ex                    # squared timber, along x or upright
            kk = (tuple(np.round(Q[j], 4)), tuple(np.round(Nn[j], 2)), m, round(v, 3))
            if kk not in key:
                key[kk] = len(P)
                P.append(Q[j]); N.append(Nn[j]); C.append(c); Mi.append(em); E.append(ex_); inn.append(tag in ROOM or m == 'Room Home')
            idx.append(key[kk])
    P, N, C, Mi, E, inn = np.array(P), np.array(N), np.array(C), np.array(Mi), np.array(E, float), np.array(inn)
    if world is not None:
        lp = np.array(spread(lambda part: list(zip(*light_points(np.array([q[0] for q in part]), np.array([q[1] for q in part]), world, [q[2] for q in part]))), list(zip(P, N, inn))))
        ao, lm = lp[:, 0], lp[:, 1]
        sh = 0.42 + 0.58 * np.clip(ao * 1.15, 0, 1)
        glow = Mi == 6
        if name.startswith('bell'):                              # lit from inside: brighter at the mouth, deeper at the crown
            C = np.where(glow[:, None], C * (0.62 + 0.45 * ao)[:, None] * [1.0, 0.92, 0.85], C)
        C = np.where((glow | inn)[:, None], C, C * sh[:, None])
        # the room is lit by its own lamps, day and night: its light goes into its colour
        room = inn & ~glow
        lit = np.clip(0.10 + 1.05 * lm, 0.05, 1.5) * (0.55 + 0.45 * ao)
        C[room] = C[room] * np.array([1.12, 0.80, 0.50]) * lit[room][:, None] * 1.25
        Mi[room], E[room] = 6, 1.0
        lm[inn | glow] = 0
        lm = np.clip(1.25 * lm / (1 + 0.30 * lm), 0, 1)
    else:
        lm = np.zeros(len(P))
    if origin is not None:
        P = P - np.asarray(origin, float)
    G = np.c_[P[:, 0], P[:, 2], -P[:, 1]]
    GN = np.c_[N[:, 0], N[:, 2], -N[:, 1]]
    lo, hi = G.min(0), G.max(0)
    say('%-12s %6d triangles -> seen %6d -> %6d, %6d points' % (name, n0, n1, len(tr), len(P)))
    assert len(P) < 65536, name
    q = np.round((G - lo) / np.maximum(hi - lo, 1e-9) * 65535).astype('<u2')
    # octahedral normals
    a = GN / np.abs(GN).sum(1, keepdims=True)
    ox, oy = a[:, 0], a[:, 2]
    neg = a[:, 1] < 0
    ox, oy = np.where(neg, (1 - np.abs(oy)) * np.where(ox >= 0, 1, -1), ox), np.where(neg, (1 - np.abs(ox)) * np.where(oy >= 0, 1, -1), oy)
    b = np.c_[np.round((ox * .5 + .5) * 255), np.round((oy * .5 + .5) * 255), np.round(np.clip(C, 0, 1) * 255), Mi, np.round(lm * 255), np.round(np.clip(E, 0, 2.5) * 100)].astype(np.uint8)
    I = np.array(idx, '<u2').reshape(-1, 3)
    # front faces agree with the normals after the mirror into the game's space
    f = G[I]
    bad = (np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0]) * GN[I].sum(1)).sum(1) < 0
    I[bad] = I[bad][:, ::-1]
    enc = lambda x: base64.b64encode(x.tobytes()).decode()
    return dict(n=len(P), t=len(I), lo=[round(float(v), 4) for v in lo], hi=[round(float(v), 4) for v in hi], p=enc(q), a=enc(b), i=enc(I.astype('<u2')))


# ---- the main thing ------------------------------------------------------------
def moss_pad(mb, M):
    """A low cushion of moss, lying on whatever it grows on."""
    a, rr = np.arange(8) * TAU / 8, [(1.0, 0.0), (0.78, 0.55), (0.40, 0.92)]
    V = np.concatenate([np.c_[r * np.cos(a + 0.2 * i), r * np.sin(a + 0.2 * i), np.full(8, h)] for i, (r, h) in enumerate(rr)] + [[[0, 0, 1.0]]])
    F = [(i * 8 + j, i * 8 + (j + 1) % 8, (i + 1) * 8 + (j + 1) % 8, (i + 1) * 8 + j) for i in range(2) for j in range(8)] + [(16 + j, 16 + (j + 1) % 8, 24) for j in range(8)]
    mb.add(xf(M @ np.diag([0.16, 0.16, 0.12, 1.0]), V), F, mat('Moss'), smooth=True)


class M_:                                            # materials by name only: the exporter needs nothing else of them
    def __init__(s, n):
        s.name = n


names = {}
patch('mat', lambda n: names.setdefault(n, M_(n)))
mat = lambda n: names.setdefault(n, M_(n))
_tb = base.Trunk.build
base.Trunk.build = lambda self, X, na=150, dz=0.16: _tb(self, X, na=46 if self.r > 0.9 else 24, dz=0.40 if self.r > 0.9 else 0.6)

STAGE = {}


def stage(name, f):
    b, p, q, g = len(BUILT), len(PUT), len(PLANTS), len(BOUGHS)
    r = f()
    flush()
    STAGE[name] = (BUILT[b:], PUT[p:], PLANTS[q:], BOUGHS[g:])
    say('stage %-9s builders %3d puts %4d plants %5d boughs %3d' % (name, len(BUILT) - b, len(PUT) - p, len(PLANTS) - q, len(BOUGHS) - g))
    return r


def geometry(name, skip=(), only=None):
    out = []
    for n, grp, mb in STAGE[name][0]:
        if n in skip or (only and n not in only):
            continue
        out += [t for t in tris_of(mb, tag='boards' if n == 'Roof Boards' else grp) if MAT[t[2]] is not None]
    return out


def puts(name, want):
    out = []
    for n, fn, grp, M in STAGE[name][1]:
        if n.startswith(want) and callable(fn):
            mb = lib.MB(n); fn(mb)
            out += tris_of(mb, M=M, tag=grp)
    return out


def main(out):
    stage('house', house.build)
    HL = stage('trees', garden.trees)
    stage('grass', garden.grass_all)
    stage('fence', garden.fence)
    stage('gate', garden.gate)
    stage('things', garden.things)
    stage('hang', lambda: garden.hang_lamp((house.DX, house.GY - 0.10, 2.32), 0.12, 13, 1.15))
    # moss from the plant list: real cushions on the roof and the chimney
    moss = lib.MB('Moss')
    for st_ in ('house',):
        for kd, grp, M in STAGE[st_][2]:
            if kd in ('moss', 'sedum'):
                moss_pad(moss, M)
    hs = geometry('house', skip=('Door', 'Window Glass'))
    # the door's lower half goes out on its own, hung at its hinge, so the game can open it
    d = [t for n, g, mb in STAGE['house'][0] if n == 'Door' for t in tris_of(mb, tag=g)]
    low = lambda t: t[0][:, 2].max() < 1.02 and t[0][:, 1].max() < house.YF + 0.12
    leaf, hs = [t for t in d if low(t)], hs + [t for t in d if not low(t)] + tris_of(moss, tag='Moss') + puts('hang', 'Storm Lantern') + geometry('hang', only=('Lantern Cords',))
    gd = geometry('gate', skip=('Hollow Mist',)) + puts('gate', 'Storm Lantern') + geometry('fence', skip=('Wisp Jars',)) + geometry('things', skip=('Pumpkin Vines',))
    old, others = geometry('trees', only=('Old Tree',)), geometry('trees', only=('Garden Trees',))
    say('triangles: house %d, garden %d, old tree %d, other trees %d' % (len(hs), len(gd), len(old), len(others)))
    # the ground, so light and shade know about it
    q = np.arange(-20, 20, 1.0)
    ground = []
    for x in q:
        for y in np.arange(-1.5, 9, 1.0):
            c = [np.array([x + a, y + b, float(garden.gh(x + a, y + b)) - 0.02]) for a, b in ((0, 0), (1, 0), (1, 1), (0, 1))]
            for f in ((0, 1, 2), (0, 2, 3)):
                ground.append((np.array([c[k] for k in f]), None, None, None, 0, ''))
    allt = hs + gd + old + others + leaf
    world = bvh_of(allt + ground)
    say('tree of %d triangles' % (len(allt) + len(ground)))
    parts = {}
    parts['house'] = pack('house', hs, world, lmax=0.62)
    parts['garden'] = pack('garden', gd, world, lmax=0.9)
    parts['oldtree'] = pack('old tree', old, world, lmax=9)
    parts['trees'] = pack('trees', others, world, lmax=9)
    parts['door'] = pack('door', leaf, world, cull=False, lmax=0.5, origin=(house.DX - (house.DOOR.w - 0.06) / 2, house.YF + 0.05, 0))
    # small things the game places itself, each at its own origin
    for i in range(4):
        mb = lib.MB('bell'); garden.bell_plant(i, 5, 'Bell Glow')(mb)
        bt = [t for t in tris_of(mb) if t[2] != 'Wisp Warm']
        parts['bell%d' % i] = pack('bell%d' % i, bt, bvh_of(bt), cull=False, lmax=9)
    mb = lib.MB('jar'); house.jar(mb, (0, 0, 0), 0.105, 0.27, 'Wisp Warm')
    parts['jar'] = pack('jar', [t for t in tris_of(mb) if t[2] != 'Wisp Warm'], cull=False, lmax=9)
    gh = garden.gh
    garden.gh = lambda x, y: np.zeros_like(np.asarray(x, float))
    stage('lamp', lambda: garden.stone_lantern(0, 0, 0.95))
    garden.gh = gh
    lt = geometry('lamp')
    parts['lantern'] = pack('lantern', [t for t in lt], bvh_of(lt), cull=False, lmax=9)
    # where the plants stand: [kind, x, y above the ground (or its height), z, size, 1 = measured from the ground]
    KIND = ['fern', 'daisy', 'pink', 'lavender', 'salvia', 'marigold', 'mound', 'mounddark', 'rosebush', 'whitebush', 'broad', 'moss', 'ivy', 'ivyshort', 'ivylong', 'nasturt', 'jasmine']
    plants = []
    for st_ in ('house', 'trees', 'grass', 'gate', 'things'):
        for kd, grp, M in STAGE[st_][2]:
            if kd not in KIND or (st_ == 'house' and kd == 'moss'):
                continue
            x, y, z = M[:3, 3]
            s = np.linalg.norm(M[:3, 0])
            on = st_ in ('trees', 'grass', 'things') and kd not in ('ivy', 'ivylong', 'ivyshort') and abs(z - float(garden.gh(x, y))) < 1.6
            plants.append([KIND.index(kd), round(float(x), 2), round(float(z - (garden.gh(x, y) if on else 0)), 2), round(float(-y), 2), round(float(np.linalg.norm(M[:3, 2]) if kd.startswith('ivy') else s), 2), int(on)])
    bells = [[int(n.split()[-1]), int('Rose' in n), round(float(M[0, 3]), 2), round(float(-M[1, 3]), 2), round(float(math.atan2(M[1, 0], M[0, 0])), 2), round(float(np.linalg.norm(M[:3, 0])), 2)] for n, fn, g, M in STAGE['things'][1] if n.startswith('Bell')]
    boughs = [[round(v, 2) for v in (b[0], b[2], -b[1], b[3])] for b in STAGE['trees'][3]]
    limb = lambda c: [[round(float(v), 2) for v in (p[0], p[2], -p[1])] for p in c]
    data = dict(parts=parts, kinds=KIND, plants=plants, bells=bells, boughs=boughs, limbs=dict(left=limb(HL[1]), over=limb(HL[0])),
                door=[round(float(house.DX), 3), round(float(house.DOOR.w), 3)], hinge=[round(float(house.DX - (house.DOOR.w - 0.06) / 2), 3), 0, round(float(-(house.YF + 0.05)), 3)],
                gate=[garden.GATE[0], -garden.GATE[1]], lamps=[[round(float(v), 2) for v in (x, z, -y, r, k)] for x, y, z, r, k in LAMPS])
    say('plants %d, bells %d, boughs %d' % (len(plants), len(bells), len(boughs)))
    js = json.dumps(data, separators=(',', ':'))
    with open(out, 'w') as f:
        f.write('// The cottage, its garden and the old tree: shapes made in Blender for the game. Written by tools/cottage-blender/export_game.py;\n'
                '// change the design there and run it again. walk/levels/cottage.js unpacks it and says what is where.\n'
                "(function (root) { root.CLAWDVANIA_COTTAGE = " + js + "; })(typeof window !== 'undefined' ? window : globalThis);\n")
    say('%s: %.0f KB, %d triangles in all parts' % (out, len(js) / 1024, sum(p['t'] for p in parts.values())))


if __name__ == '__main__':
    main(sys.argv[1])
