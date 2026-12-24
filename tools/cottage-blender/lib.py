"""Small modelling toolkit used by every part of the solarpunk building.

Everything is made from numpy arrays and turned into ordinary Blender meshes.
Units are metres. The facade looks towards -Y, Z is up.
"""
import math
import random

import bpy
import numpy as np
from mathutils import Matrix, Vector
from mathutils.geometry import tessellate_polygon

PI = math.pi
TAU = math.tau
UP = np.array([0.0, 0.0, 1.0])


# --------------------------------------------------------------------------
# small helpers
# --------------------------------------------------------------------------
def srgb(h, a=1.0):
    """'#rrggbb' -> linear RGBA."""
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return (*c, a)


def lerp(a, b, t):
    return a + (b - a) * t


def smooth01(t):
    t = np.clip(t, 0, 1)
    return t * t * (3 - 2 * t)


def unit(v):
    v = np.asarray(v, float)
    n = np.linalg.norm(v)
    return v / n if n > 1e-12 else v


def rotz(a):
    return Matrix.Rotation(a, 4, 'Z')


def rotx(a):
    return Matrix.Rotation(a, 4, 'X')


def roty(a):
    return Matrix.Rotation(a, 4, 'Y')


def T(x, y=None, z=None):
    if y is None:
        x, y, z = x
    return Matrix.Translation((float(x), float(y), float(z)))


def S(x, y=None, z=None):
    if y is None:
        y = z = x
    m = Matrix.Identity(4)
    m[0][0], m[1][1], m[2][2] = x, y, z
    return m


def frame_M(o, x, y, z):
    """Matrix from an origin and three axes."""
    m = Matrix.Identity(4)
    for i in range(3):
        m[i][0], m[i][1], m[i][2], m[i][3] = float(x[i]), float(y[i]), float(z[i]), float(o[i])
    return m


def look_M(o, z, up=(0, 0, 1)):
    """Matrix whose local Z points along z."""
    z = unit(z)
    up = np.asarray(up, float)
    if abs(np.dot(z, up)) > 0.98:
        up = np.array([0.0, 1.0, 0.0])
    x = unit(np.cross(up, z))
    y = np.cross(z, x)
    return frame_M(o, x, y, z)


def xf(M, V):
    V = np.asarray(V, float).reshape(-1, 3)
    A = np.array(M)
    return V @ A[:3, :3].T + A[:3, 3]


# --------------------------------------------------------------------------
# collections / objects
# --------------------------------------------------------------------------
def coll(name, parent=None):
    c = bpy.data.collections.get(name)
    if c is None:
        c = bpy.data.collections.new(name)
        (parent or bpy.context.scene.collection).children.link(c)
    return c


def inst(mesh, c, M, name=None):
    """Linked copy of a mesh (all copies share one mesh, so they are almost free)."""
    if isinstance(mesh, bpy.types.Object):
        mesh = mesh.data
    ob = bpy.data.objects.new(name or mesh.name, mesh)
    ob.matrix_world = M
    c.objects.link(ob)
    return ob


# --------------------------------------------------------------------------
# mesh builder
# --------------------------------------------------------------------------
class MB:
    """Collects pieces of geometry and builds one mesh from them.

    Per-vertex attribute 'rnd' holds one random number per piece (used by the
    materials for plank-to-plank / leaf-to-leaf variation). 'tint' is an
    optional colour.
    """

    def __init__(self, name, seed=None):
        self.name = name
        self.V, self.L, self.T, self.MI, self.SM, self.UV, self.R, self.C = ([] for _ in range(8))
        self.nv = 0
        self.mats = []
        self.hascol = False
        self.rs = random.Random(seed if seed is not None else name)

    def mi(self, m):
        if m not in self.mats:
            self.mats.append(m)
        return self.mats.index(m)

    def add(self, V, F, mat, uv=None, smooth=False, rnd=None, col=None, M=None):
        V = np.asarray(V, np.float64).reshape(-1, 3)
        if M is not None:
            V = xf(M, V)
        if isinstance(F, np.ndarray):
            t = np.full(len(F), F.shape[1], np.int32)
            lo = F.reshape(-1).astype(np.int32)
        else:
            t = np.array([len(f) for f in F], np.int32)
            lo = np.array([i for f in F for i in f], np.int32)
        self.V.append(V)
        self.L.append(lo + self.nv)
        self.T.append(t)
        if isinstance(mat, np.ndarray):
            self.MI.append(mat.astype(np.int32))
        else:
            self.MI.append(np.full(len(t), self.mi(mat), np.int32))
        self.SM.append(np.full(len(t), bool(smooth)))
        self.UV.append(None if uv is None else np.asarray(uv, float).reshape(-1, 2))
        if rnd is None:
            rnd = self.rs.random()
        self.R.append(np.full(len(V), rnd, float) if np.isscalar(rnd) else np.asarray(rnd, float))
        if col is None:
            self.C.append(np.ones((len(V), 3)))
        else:
            self.hascol = True
            col = np.asarray(col, float)
            self.C.append(np.broadcast_to(col, (len(V), 3)).copy())
        self.nv += len(V)

    def merge(self, other, M=None):
        """Append another builder."""
        remap = np.array([self.mi(m) for m in other.mats], np.int32)
        base = other._base
        for i in range(len(other.V)):
            V = other.V[i] if M is None else xf(M, other.V[i])
            self.V.append(V)
            self.L.append(other.L[i] - base[i] + self.nv)
            self.T.append(other.T[i])
            self.MI.append(remap[other.MI[i]])
            self.SM.append(other.SM[i])
            self.UV.append(other.UV[i])
            self.R.append(other.R[i])
            self.C.append(other.C[i])
            self.nv += len(V)
        self.hascol |= other.hascol

    @property
    def _base(self):
        n = [len(v) for v in self.V]
        return np.concatenate([[0], np.cumsum(n)]).astype(int)

    def empty(self):
        return not self.V

    @staticmethod
    def _boxuv(V, L, Tn):
        """UVs in metres, projected along the main axis of each face."""
        nf = len(Tn)
        st = np.concatenate([[0], np.cumsum(Tn)[:-1]])
        fid = np.repeat(np.arange(nf), Tn)
        P = V[L]
        nxt = np.arange(len(L)) + 1
        ends = st + Tn - 1
        nxt[ends] = st
        Q = P[nxt]
        N = np.zeros((nf, 3))
        cr = np.cross(P, Q)
        for k in range(3):
            N[:, k] = np.bincount(fid, cr[:, k], nf)
        ax = np.argmax(np.abs(N), 1)[fid]
        u = np.where(ax == 0, P[:, 1], P[:, 0])
        v = np.where(ax == 2, P[:, 1], P[:, 2])
        return np.stack([u, v], 1)

    def mesh(self, angle=40):
        V = np.concatenate(self.V)
        L = np.concatenate(self.L)
        Tn = np.concatenate(self.T)
        me = bpy.data.meshes.new(self.name)
        me.vertices.add(len(V))
        me.vertices.foreach_set('co', V.astype(np.float32).ravel())
        me.loops.add(len(L))
        me.loops.foreach_set('vertex_index', L.astype(np.int32))
        me.polygons.add(len(Tn))
        st = np.concatenate([[0], np.cumsum(Tn)[:-1]]).astype(np.int32)
        me.polygons.foreach_set('loop_start', st)
        me.polygons.foreach_set('material_index', np.concatenate(self.MI))
        sm = np.concatenate(self.SM)
        me.polygons.foreach_set('use_smooth', sm)
        uvs = []
        b = self._base
        for i, uv in enumerate(self.UV):
            if uv is None:
                uv = self._boxuv(self.V[i], self.L[i] - b[i], self.T[i])
            uvs.append(uv)
        layer = me.uv_layers.new(name='UV')
        layer.uv.foreach_set('vector', np.concatenate(uvs).astype(np.float32).ravel())
        a = me.attributes.new('rnd', 'FLOAT', 'POINT')
        a.data.foreach_set('value', np.concatenate(self.R).astype(np.float32))
        if self.hascol:
            c = np.concatenate(self.C)
            c = np.concatenate([c, np.ones((len(c), 1))], 1)
            a = me.attributes.new('tint', 'FLOAT_COLOR', 'POINT')
            a.data.foreach_set('color', c.astype(np.float32).ravel())
        for m in self.mats:
            me.materials.append(m)
        me.update(calc_edges=True)
        me.validate()
        if sm.any() and angle:
            me.set_sharp_from_angle(angle=math.radians(angle))
        return me

    def build(self, c, angle=40, M=None):
        if self.empty():
            return None
        ob = bpy.data.objects.new(self.name, self.mesh(angle))
        if M is not None:
            ob.matrix_world = M
        c.objects.link(ob)
        return ob


# --------------------------------------------------------------------------
# primitives
# --------------------------------------------------------------------------
def _chamfer_topology():
    """Vertex/face layout of a box with cut edges: 24 vertices, 26 faces."""
    idx = {}
    for sx in (0, 1):
        for sy in (0, 1):
            for sz in (0, 1):
                for k in range(3):
                    idx[(sx, sy, sz, k)] = len(idx)
    keys = sorted(idx, key=idx.get)
    faces, dom = [], []

    def orient(f, n):
        P = []
        for i in f:
            sx, sy, sz, k = keys[i]
            p = [(2 * sx - 1) * 0.8, (2 * sy - 1) * 0.8, (2 * sz - 1) * 0.8]
            p[k] = p[k] / 0.8
            P.append(p)
        P = np.array(P)
        nn = np.zeros(3)
        for a in range(len(P)):
            nn += np.cross(P[a], P[(a + 1) % len(P)])
        return f if np.dot(nn, n) > 0 else f[::-1]

    for k in range(3):
        o = [a for a in range(3) if a != k]
        for sgn in (0, 1):
            f = []
            for (a, b) in ((0, 0), (1, 0), (1, 1), (0, 1)):
                c = [0, 0, 0]
                c[k], c[o[0]], c[o[1]] = sgn, a, b
                f.append(idx[(*c, k)])
            n = np.zeros(3)
            n[k] = 2 * sgn - 1
            faces.append(orient(f, n))
            dom.append(k)
    for k in range(3):                      # edges running along k
        a, b = [x for x in range(3) if x != k]
        for sa in (0, 1):
            for sb in (0, 1):
                c0, c1 = [0, 0, 0], [0, 0, 0]
                c0[a] = c1[a] = sa
                c0[b] = c1[b] = sb
                c0[k], c1[k] = 0, 1
                f = [idx[(*c0, a)], idx[(*c1, a)], idx[(*c1, b)], idx[(*c0, b)]]
                n = np.zeros(3)
                n[a], n[b] = 2 * sa - 1, 2 * sb - 1
                faces.append(orient(f, n))
                dom.append(a)
    for sx in (0, 1):
        for sy in (0, 1):
            for sz in (0, 1):
                f = [idx[(sx, sy, sz, k)] for k in range(3)]
                n = np.array([2 * sx - 1, 2 * sy - 1, 2 * sz - 1], float)
                faces.append(orient(f, n))
                dom.append(0)
    signs = np.array([[2 * k[0] - 1, 2 * k[1] - 1, 2 * k[2] - 1] for k in keys], float)
    own = np.array([k[3] for k in keys])
    loops = np.array([i for f in faces for i in f])
    ld = np.array([d for f, d in zip(faces, dom) for _ in f])
    return signs, own, faces, loops, ld


_CS, _CO, _CF, _CL, _CD = _chamfer_topology()


def box(mb, c, s, mat, b=0.012, M=None, grain=None, rnd=None, col=None):
    """Box with softened edges. c centre, s full size. UVs run along the grain."""
    h = np.asarray(s, float) / 2
    b = min(b, 0.45 * h.min() * 2 * 0.5 + 1e-9)
    P = _CS * (h - b)
    for k in range(3):
        m = _CO == k
        P[m, k] = _CS[m, k] * h[k]
    g = int(np.argmax(h)) if grain is None else grain
    r = mb.rs.random() if rnd is None else rnd
    others = {0: (1, 2), 1: (0, 2), 2: (0, 1)}
    ua = np.empty(len(_CL), int)
    va = np.empty(len(_CL), int)
    for k in range(3):
        o = others[k]
        if g in o:
            u, v = g, (o[0] if o[1] == g else o[1])
        else:
            u, v = (o if h[o[0]] >= h[o[1]] else o[::-1])
        m = _CD == k
        ua[m], va[m] = u, v
    LP = P[_CL]
    n = np.arange(len(_CL))
    uv = np.stack([LP[n, ua] + r * 37.0, LP[n, va] + r * 13.0], 1)
    V = P + np.asarray(c, float)
    mb.add(V, _CF, mat, uv=uv, rnd=r, col=col, M=M)


def boxb(mb, lo, hi, mat, b=0.012, **k):
    lo, hi = np.asarray(lo, float), np.asarray(hi, float)
    box(mb, (lo + hi) / 2, np.abs(hi - lo), mat, b, **k)


def beam(mb, p0, p1, w, h, mat, up=(0, 0, 1), b=0.012, ext=0.0, **k):
    """Box beam between two points; w is the sideways size, h the size along 'up'."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    d = p1 - p0
    L = np.linalg.norm(d)
    x = d / L
    up = np.asarray(up, float)
    if abs(np.dot(x, unit(up))) > 0.99:
        up = np.array([1.0, 0, 0]) if abs(x[0]) < 0.9 else np.array([0, 1.0, 0])
    y = unit(np.cross(up, x))
    z = np.cross(x, y)
    M = frame_M((p0 + p1) / 2, x, y, z)
    box(mb, (0, 0, 0), (L + 2 * ext, w, h), mat, b, M=M, grain=0, **k)


def ring_faces(nr, ns, closed_v=True, closed_u=False, flip=False):
    """Quads between nr rings of ns points."""
    a = np.arange(nr if closed_u else nr - 1)
    b = np.arange(ns if closed_v else ns - 1)
    A, B = np.meshgrid(a, b, indexing='ij')
    A, B = A.ravel(), B.ravel()
    A1, B1 = (A + 1) % nr, (B + 1) % ns
    F = np.stack([A * ns + B, A * ns + B1, A1 * ns + B1, A1 * ns + B], 1)
    return F[:, ::-1] if flip else F


def _ringuv(u, v, F, ns, closed_v, nr, closed_u, ulen=None, vlen=None):
    """UVs for ring faces that do not smear across the seam."""
    A = F // ns
    B = F % ns
    uu = u[A].copy()
    vv = v[B].copy()
    if closed_v:
        wrap = (B.max(1) == ns - 1) & (B.min(1) == 0) & (ns > 2)
        for j in range(F.shape[1]):
            m = wrap & (B[:, j] == 0)
            vv[m, j] = vlen
    if closed_u:
        wrap = (A.max(1) == nr - 1) & (A.min(1) == 0) & (nr > 2)
        for j in range(F.shape[1]):
            m = wrap & (A[:, j] == 0)
            uu[m, j] = ulen
    return np.stack([uu, vv], 2).reshape(-1, 2)


def tube(mb, pts, r, mat, seg=8, caps=True, closed=False, smooth=True, rnd=None, col=None, squash=1.0):
    """Round tube along a polyline. r may be a number or one value per point."""
    P = np.asarray(pts, float)
    n = len(P)
    r = np.broadcast_to(np.asarray(r, float), (n,)).copy()
    if closed:
        Tn = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    else:
        Tn = np.gradient(P, axis=0)
    ln = np.linalg.norm(Tn, axis=1, keepdims=True)
    Tn = Tn / np.where(ln < 1e-12, 1, ln)
    N = np.zeros_like(P)
    t0 = Tn[0]
    a = UP if abs(t0[2]) < 0.9 else np.array([1.0, 0, 0])
    N[0] = unit(np.cross(np.cross(t0, a), t0))
    for i in range(1, n):
        v = N[i - 1] - Tn[i] * np.dot(N[i - 1], Tn[i])
        N[i] = unit(v)
    if closed:                               # spread the closing twist
        v = N[-1] - Tn[0] * np.dot(N[-1], Tn[0])
        v = unit(v)
        ang = math.atan2(np.dot(np.cross(v, N[0]), Tn[0]), np.dot(v, N[0]))
        for i in range(n):
            t = ang * i / n
            N[i] = N[i] * math.cos(t) + np.cross(Tn[i], N[i]) * math.sin(t)
    B = np.cross(Tn, N)
    th = np.arange(seg) * TAU / seg
    V = (P[:, None] + r[:, None, None] * (N[:, None] * np.cos(th)[None, :, None]
         + squash * B[:, None] * np.sin(th)[None, :, None])).reshape(-1, 3)
    F = ring_faces(n, seg, True, closed)
    u = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    rr = mb.rs.random() if rnd is None else rnd
    rs = float(np.mean(rr))
    uv = _ringuv(u + rs * 11, th * r.mean() + rs * 5, F, seg, True, n, closed,
                 u[-1] + np.linalg.norm(P[0] - P[-1]) + rs * 11, TAU * r.mean() + rs * 5)
    mb.add(V, F, mat, uv=uv, smooth=smooth, rnd=rr, col=col)
    if caps and not closed:
        c0 = V[:seg][::-1]
        c1 = V[-seg:]
        for c in (c0, c1):
            mb.add(c, [tuple(range(seg))], mat, rnd=rr if np.isscalar(rr) else rs, col=col)


def cyl(mb, p0, p1, r, mat, seg=16, r2=None, b=0.0, smooth=True, **k):
    """Cylinder or cone, optionally with a softened rim."""
    p0, p1 = np.asarray(p0, float), np.asarray(p1, float)
    r2 = r if r2 is None else r2
    L = np.linalg.norm(p1 - p0)
    if b > 0:
        prof = [(0, 0), (max(r - b, 1e-4), 0), (r, b), (r2, L - b), (max(r2 - b, 1e-4), L), (0, L)]
    else:
        prof = [(0, 0), (r, 0), (r2, L), (0, L)]
    lathe(mb, prof, mat, seg=seg, M=look_M(p0, p1 - p0), smooth=smooth, **k)


def lathe(mb, prof, mat, seg=24, M=None, smooth=True, rnd=None, col=None, arc=TAU, a0=0.0):
    """Spin a (radius, height) profile around Z."""
    pr = np.asarray(prof, float)
    full = abs(arc - TAU) < 1e-6
    na = seg if full else seg + 1
    th = a0 + np.arange(na) * arc / seg
    rr = mb.rs.random() if rnd is None else rnd
    n = len(pr)
    V = np.empty((n, na, 3))
    V[:, :, 0] = pr[:, 0:1] * np.cos(th)
    V[:, :, 1] = pr[:, 0:1] * np.sin(th)
    V[:, :, 2] = pr[:, 1:2]
    V = V.reshape(-1, 3)
    F = ring_faces(n, na, full, False)
    keep = []
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(pr, axis=0), axis=1))])
    uv = _ringuv(d + rr * 3, th * max(pr[:, 0].max(), 1e-3) + rr * 7, F, na, full, n, False, None,
                 TAU * pr[:, 0].max() + rr * 7)
    uv = uv.reshape(-1, 4, 2)                  # u along the profile, so timber grain runs with the axis
    # rings with zero radius become triangles
    faces, uvs = [], []
    zero = pr[:, 0] < 1e-6
    for f, w in zip(F, uv):
        i = f[0] // na
        j = f[2] // na
        if zero[i] and zero[j]:
            continue
        if zero[i]:
            faces.append((f[0], f[2], f[3])); uvs += [w[0], w[2], w[3]]
        elif zero[j]:
            faces.append((f[0], f[1], f[2])); uvs += [w[0], w[1], w[2]]
        else:
            faces.append(tuple(f)); uvs += list(w)
    mb.add(V, faces, mat, uv=np.array(uvs), smooth=smooth, rnd=rr, col=col, M=M)


def sphere(mb, c, r, mat, seg=16, rings=10, scale=(1, 1, 1), M=None, **k):
    a = np.linspace(-PI / 2, PI / 2, rings + 1)
    prof = [(max(math.cos(x) * r, 0) if 0 < i < rings else 0, math.sin(x) * r) for i, x in enumerate(a)]
    m = T(c) @ S(*scale)
    lathe(mb, prof, mat, seg=seg, M=m if M is None else M @ m, **k)


def tess(outer, holes=()):
    """Triangles for a flat polygon with holes (2D points). Returns (points, tris)."""
    loops = [[Vector((p[0], p[1], 0)) for p in outer]] + [[Vector((p[0], p[1], 0)) for p in h] for h in holes]
    tr = tessellate_polygon(loops)
    pts = np.array([[p.x, p.y] for lo in loops for p in lo])
    tr = np.array(tr, int)
    if len(tr):
        a, b, c = pts[tr[:, 0]], pts[tr[:, 1]], pts[tr[:, 2]]
        ar = (b[:, 0] - a[:, 0]) * (c[:, 1] - a[:, 1]) - (b[:, 1] - a[:, 1]) * (c[:, 0] - a[:, 0])
        tr[ar < 0] = tr[ar < 0][:, ::-1]
    return pts, tr


def poly_area(p):
    p = np.asarray(p, float)
    x, y = p[:, 0], p[:, 1]
    return 0.5 * np.sum(x * np.roll(y, -1) - np.roll(x, -1) * y)


def offset_poly(p, d, closed=True):
    """Move a counter-clockwise polygon inwards by d (mitred)."""
    p = np.asarray(p, float)
    a = np.roll(p, 1, 0)
    b = np.roll(p, -1, 0)
    e0, e1 = p - a, b - p
    if not closed:
        e0[0] = e1[0]
        e1[-1] = e0[-1]
    n0 = np.stack([-e0[:, 1], e0[:, 0]], 1)
    n1 = np.stack([-e1[:, 1], e1[:, 0]], 1)
    n0 /= np.maximum(np.linalg.norm(n0, axis=1, keepdims=True), 1e-9)
    n1 /= np.maximum(np.linalg.norm(n1, axis=1, keepdims=True), 1e-9)
    m = n0 + n1
    k = 1 + np.sum(n0 * n1, 1, keepdims=True)
    return p + m / np.maximum(k, 0.35) * d


def prism(mb, poly, h, mat, M=None, holes=(), b=0.0, smooth=False, matside=None, rnd=None, col=None):
    """Extrude a flat polygon along local Z from 0 to h (b softens both rims)."""
    poly = np.asarray(poly, float)
    if poly_area(poly) < 0:
        poly = poly[::-1]
    hs = []
    for q in holes:
        q = np.asarray(q, float)
        hs.append(q[::-1] if poly_area(q) > 0 else q)
    r = mb.rs.random() if rnd is None else rnd
    ms = matside or mat
    inner = offset_poly(poly, b) if b > 0 else poly
    hin = [offset_poly(q, b) for q in hs] if b > 0 else hs
    pts, tr = tess(inner, hin)
    n = len(pts)
    V = np.concatenate([np.c_[pts, np.zeros(n)], np.c_[pts, np.full(n, h)]])
    F = np.concatenate([tr[:, ::-1], tr + n])
    mb.add(V, F, mat, rnd=r, col=col, M=M)
    for lo, li in zip([poly] + hs, [inner] + hin):
        m = len(lo)
        if b > 0:
            rings = [np.c_[li, np.zeros(m)], np.c_[lo, np.full(m, b)], np.c_[lo, np.full(m, h - b)], np.c_[li, np.full(m, h)]]
        else:
            rings = [np.c_[lo, np.zeros(m)], np.c_[lo, np.full(m, h)]]
        F = ring_faces(len(rings), m, True, False)
        per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(lo, -1, 0) - lo, axis=1))])
        z = np.array([x[0, 2] for x in rings])
        uv = _ringuv(z, per[:-1], F, m, True, len(rings), False, None, per[-1]).reshape(-1, 2)[:, ::-1]
        mb.add(np.concatenate(rings), F, ms, uv=uv, smooth=smooth, rnd=r, col=col, M=M)


def sweep(mb, path, prof, mat, up=(0, 0, 1), closed=False, caps=True, smooth=False, rnd=None, col=None,
          upfn=None, scale=None):
    """Sweep a closed (side, up) profile along a 3D path, keeping it upright.

    Profile points go counter-clockwise when looking along the path with
    'side' to the right.
    """
    P = np.asarray(path, float)
    n = len(P)
    pr = np.asarray(prof, float)
    m = len(pr)
    if closed:
        Tn = np.roll(P, -1, 0) - np.roll(P, 1, 0)
    else:
        Tn = np.gradient(P, axis=0)
    Tn /= np.maximum(np.linalg.norm(Tn, axis=1, keepdims=True), 1e-12)
    upv = np.asarray(up, float) if upfn is None else None
    V = np.empty((n, m, 3))
    for i in range(n):
        u0 = upv if upfn is None else np.asarray(upfn(i), float)
        side = unit(np.cross(Tn[i], u0))
        u1 = np.cross(side, Tn[i])
        k = 1.0 if scale is None else scale[i]
        # mitre so that the width stays true in corners
        if 0 < i < n - 1 or closed:
            d0 = unit(P[i] - P[i - 1])
            c = max(np.dot(d0, Tn[i]), 0.5)
        else:
            c = 1.0
        V[i] = P[i] + pr[:, 0:1] * side * k / c + pr[:, 1:2] * u1 * k
    F = ring_faces(n, m, True, closed, flip=True)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(pr, -1, 0) - pr, axis=1))])
    r = mb.rs.random() if rnd is None else rnd
    uv = _ringuv(d + r * 17, per[:-1] + r * 5, F, m, True, n, closed,
                 d[-1] + np.linalg.norm(P[0] - P[-1]) + r * 17, per[-1] + r * 5)
    mb.add(V.reshape(-1, 3), F, mat, uv=uv, smooth=smooth, rnd=r, col=col)
    if caps and not closed:
        mb.add(V[0], [tuple(range(m))], mat, rnd=r, col=col)
        mb.add(V[-1][::-1], [tuple(range(m))], mat, rnd=r, col=col)


def rrect(w, h, b=0.01, n=1, cx=0.0, cy=0.0):
    """Rounded rectangle profile, counter-clockwise, centred on (cx, cy)."""
    pts = []
    for (sx, sy, a0) in ((1, -1, -PI / 2), (1, 1, 0), (-1, 1, PI / 2), (-1, -1, PI)):
        ox, oy = cx + sx * (w / 2 - b), cy + sy * (h / 2 - b)
        for k in range(n + 1):
            a = a0 + (PI / 2) * k / n
            pts.append((ox + b * math.cos(a), oy + b * math.sin(a)))
    return np.array(pts)


def circle(r, n=12, cx=0.0, cy=0.0, a0=0.0):
    a = a0 + np.arange(n) * TAU / n
    return np.c_[cx + r * np.cos(a), cy + r * np.sin(a)]


def sheet(mb, f, us, vs, mat, smooth=True, uv=None, rnd=None, flip=False, col=None, thick=0.0):
    """Grid surface: f(U, V) -> (n, 3) for flattened parameter arrays."""
    us, vs = np.asarray(us, float), np.asarray(vs, float)
    U, W = np.meshgrid(us, vs, indexing='ij')
    P = np.asarray(f(U.ravel(), W.ravel()), float)
    nu, nv = len(us), len(vs)
    F = ring_faces(nu, nv, False, False, flip)
    G = np.stack([U.ravel(), W.ravel()], 1) if uv is None else np.asarray(uv(U.ravel(), W.ravel()))
    r = mb.rs.random() if rnd is None else rnd
    mb.add(P, F, mat, uv=G[F.reshape(-1)], smooth=smooth, rnd=r, col=col)
    if thick:
        N = np.zeros_like(P)
        a, b, c = P[F[:, 0]], P[F[:, 1]], P[F[:, 2]]
        fn = np.cross(b - a, c - a)
        for j in range(4):
            np.add.at(N, F[:, j], fn)
        N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-12)
        Q = P - N * thick
        mb.add(Q, F[:, ::-1], mat, uv=G[F[:, ::-1].reshape(-1)], smooth=smooth, rnd=r, col=col)
        edge = [i * nv for i in range(nu)] + [(nu - 1) * nv + j for j in range(1, nv)] \
            + [i * nv + nv - 1 for i in range(nu - 2, -1, -1)] + [j for j in range(nv - 2, 0, -1)]
        e = np.array(edge)
        V = np.concatenate([P[e], Q[e]])
        m = len(e)
        i = np.arange(m)
        k = (i + 1) % m
        E = np.stack([i, i + m, k + m, k], 1)
        mb.add(V, E if not flip else E[:, ::-1], mat, rnd=r, col=col)


# --------------------------------------------------------------------------
# plan paths: straight runs and arcs, addressed by distance along the path
# --------------------------------------------------------------------------
class Path:
    """A line on the ground made of straight runs and arcs.

    map(s, z, d): distance along, height, distance out to the right-hand side.
    """

    def __init__(self, start, heading_deg):
        self.p = np.array(start, float)
        self.h = math.radians(heading_deg)
        self.seg = []
        self.L = 0.0

    def line(self, L):
        self.seg.append(('L', self.L, L, self.p.copy(), self.h))
        self.p = self.p + L * np.array([math.cos(self.h), math.sin(self.h)])
        self.L += L
        return self

    def arc(self, R, deg):
        """deg > 0 turns left, deg < 0 turns right."""
        a = math.radians(deg)
        sg = 1 if a > 0 else -1
        c = self.p + sg * R * np.array([-math.sin(self.h), math.cos(self.h)])
        self.seg.append(('A', self.L, R * abs(a), c, self.h, R, sg))
        self.h += a
        self.p = c + sg * R * np.array([math.sin(self.h), -math.cos(self.h)])
        self.L += R * abs(a)
        return self

    def at(self, s):
        s = np.atleast_1d(np.asarray(s, float))
        P = np.zeros((len(s), 2))
        H = np.zeros(len(s))
        n = len(self.seg)
        for i, g in enumerate(self.seg):
            lo = -1e9 if i == 0 else g[1]
            hi = 1e9 if i == n - 1 else g[1] + g[2]
            m = (s >= lo) & (s <= hi)
            if not m.any():
                continue
            t = s[m] - g[1]
            if g[0] == 'L':
                H[m] = g[4]
                P[m] = g[3] + t[:, None] * np.array([math.cos(g[4]), math.sin(g[4])])
            else:
                _, _, _, c, h0, R, sg = g
                h = h0 + sg * t / R
                H[m] = h
                P[m] = c + sg * R * np.stack([np.sin(h), -np.cos(h)], 1)
        Tn = np.stack([np.cos(H), np.sin(H)], 1)
        N = np.stack([np.sin(H), -np.cos(H)], 1)
        return P, Tn, N

    def map(self, s, z, d):
        s, z, d = np.broadcast_arrays(np.asarray(s, float), np.asarray(z, float), np.asarray(d, float))
        P, _, N = self.at(s.ravel())
        XY = P + N * d.ravel()[:, None]
        return np.c_[XY, z.ravel()]

    def M(self, s, z=0.0, d=0.0):
        """Local frame: X along the path, Y inwards (away from the outside), Z up."""
        P, Tn, N = self.at(s)
        o = P[0] + N[0] * d
        return frame_M((o[0], o[1], z), (Tn[0, 0], Tn[0, 1], 0), (-N[0, 0], -N[0, 1], 0), (0, 0, 1))

    def corners(self):
        return [g[1] for g in self.seg] + [self.L]

    def curved(self, s):
        for g in self.seg:
            if g[1] <= s <= g[1] + g[2]:
                return g[0] == 'A'
        return False


def straight(x0, y0, x1, y1):
    """A straight path between two ground points."""
    d = np.array([x1 - x0, y1 - y0], float)
    return Path((x0, y0), math.degrees(math.atan2(d[1], d[0]))).line(float(np.linalg.norm(d)))


# --------------------------------------------------------------------------
# walls with shaped openings
# --------------------------------------------------------------------------
class Op:
    """A window or door opening: centre, width, sill, spring line, arch type and rise."""

    def __init__(self, c, w, z0, z1, kind='flat', rise=0.0):
        self.c, self.w, self.z0, self.z1, self.kind, self.rise = c, w, z0, z1, kind, rise
        self.l, self.r = c - w / 2, c + w / 2

    def xs(self, n=14):
        a = self.w / 2
        if self.kind == 'flat':
            return np.array([-a, a])
        th = np.linspace(PI, 0, 2 * n + 1)
        if self.kind == 'round':
            return a * np.cos(th)
        return a * np.cos(th)

    def top(self, x):
        x = np.asarray(x, float) - self.c
        a = self.w / 2
        t = np.clip(np.abs(x) / a, 0, 1)
        if self.kind == 'flat':
            return np.full_like(t, self.z1)
        if self.kind == 'ell':
            return self.z1 + self.rise * np.sqrt(np.maximum(1 - t * t, 0))
        if self.kind == 'seg':
            R = (a * a + self.rise ** 2) / (2 * self.rise)
            return self.z1 + np.sqrt(np.maximum(R * R - (t * a) ** 2, 0)) - (R - self.rise)
        if self.kind == 'cat':
            return self.z1 + self.rise * (1 - t ** 2.3)
        if self.kind == 'round':          # full circle: spring line is the centre
            return self.z1 + a * np.sqrt(np.maximum(1 - t * t, 0))
        raise ValueError(self.kind)

    def bot(self, x):
        if self.kind == 'round':
            a = self.w / 2
            t = np.clip(np.abs(np.asarray(x, float) - self.c) / a, 0, 1)
            return self.z1 - a * np.sqrt(np.maximum(1 - t * t, 0))
        return np.full_like(np.asarray(x, float), self.z0)

    def outline(self, n=14, inset=0.0):
        """Points from bottom left, up, over the arch, down to bottom right (clockwise)."""
        if self.kind == 'round':
            a = np.linspace(-PI / 2, -PI / 2 - TAU, 4 * n + 1)[:-1]
            r = self.w / 2 - inset
            return np.c_[self.c + r * np.cos(a), self.z1 + r * np.sin(a)]
        xs = self.xs(n) + self.c
        up = np.c_[xs, self.top(xs)]
        pts = np.concatenate([[[self.l, self.z0]], up, [[self.r, self.z0]]])
        keep = [0]
        for i in range(1, len(pts)):
            if np.linalg.norm(pts[i] - pts[keep[-1]]) > 1e-5:
                keep.append(i)
        pts = pts[keep]
        if inset:
            pts = offset_poly(pts[::-1], inset)[::-1]
        return pts

    def shrink(self, d, sill=None):
        """A smaller opening, inset by d on all sides."""
        o = Op(self.c, self.w - 2 * d, self.z0 + (d if sill is None else sill), self.z1, self.kind, max(self.rise - d, 0.0))
        if self.kind == 'flat':
            o.z1 = self.z1 - d
        return o


def _fn(z):
    return z if callable(z) else (lambda s: np.full_like(np.asarray(s, float), z))


def wall(mb, P, s0, s1, z0, z1, d0, d1, mat, ops=(), mat_in=None, mat_rev=None, step=0.35, astep=0.1,
         ends=True, top=True, bottom=False, n=14, inner=True, upright=False):
    """Wall along a path with openings. d0 is the outer face, d1 the inner face."""
    fz0, fz1 = _fn(z0), _fn(z1)
    S_ = [s0, s1]
    for c in P.corners():
        if s0 < c < s1:
            S_.append(c)
    S_ = sorted(S_)
    fine = []
    for a, b in zip(S_[:-1], S_[1:]):
        st = astep if P.curved((a + b) / 2) else step
        fine += list(np.linspace(a, b, max(int(math.ceil((b - a) / st)), 1) + 1))
    for o in ops:
        fine += [x for x in (o.xs(n) + o.c) if s0 - 1e-6 <= x <= s1 + 1e-6]
    fine = np.array(sorted(fine))
    fine = fine[np.concatenate([[True], np.diff(fine) > 1e-5])]
    mi, mr = mat_in or mat, mat_rev or mat
    quads, uvs = [], []
    for a, b in zip(fine[:-1], fine[1:]):
        m = (a + b) / 2
        cov = sorted([o for o in ops if o.l < m < o.r], key=lambda o: o.z0)
        ab = np.array([a, b])
        lo = fz0(ab)
        for o in cov:
            q = o.bot(ab)
            if (q - lo).max() > 1e-5:
                quads.append((a, b, lo[0], lo[1], q[0], q[1]))
            lo = o.top(ab)
        hi = fz1(ab)
        if (hi - lo).max() > 1e-5:
            quads.append((a, b, lo[0], lo[1], hi[0], hi[1]))
    Q = np.array(quads)
    r = mb.rs.random()
    k = len(Q)
    s = np.stack([Q[:, 0], Q[:, 1], Q[:, 1], Q[:, 0]], 1).ravel()
    z = np.stack([Q[:, 2], Q[:, 3], Q[:, 5], Q[:, 4]], 1).ravel()
    F = np.arange(4 * k).reshape(k, 4)
    uv = np.stack([z + r * 9, s + r * 5], 1) if upright else np.stack([s, z], 1)     # upright: timber grain runs up
    mb.add(P.map(s, z, d0), F, mat, uv=uv, rnd=r)
    if inner:
        Fi = F[:, ::-1]
        mb.add(P.map(s, z, d1), Fi, mi, uv=uv[Fi.ravel()], rnd=r)
    if top or bottom:
        for on, f, fl in ((top, fz1, False), (bottom, fz0, True)):
            if not on:
                continue
            za = f(fine)
            A = P.map(fine, za, d0)
            B = P.map(fine, za, d1)
            m = len(fine)
            i = np.arange(m - 1)
            FF = np.stack([i, i + 1, i + 1 + m, i + m], 1)
            mb.add(np.concatenate([A, B]), FF[:, ::-1] if fl else FF, mr, rnd=r)
    if ends:
        for sx, fl in ((s0, True), (s1, False)):
            za, zb = float(fz0(np.array([sx]))[0]), float(fz1(np.array([sx]))[0])
            cov = sorted([o for o in ops if o.l - 1e-6 <= sx <= o.r + 1e-6], key=lambda o: o.z0)
            V = P.map([sx, sx, sx, sx], [za, za, zb, zb], [d0, d1, d1, d0])
            mb.add(V, [(0, 1, 2, 3)[::-1] if fl else (0, 1, 2, 3)], mr, rnd=r)
    for o in ops:
        pts = o.outline(n)
        closed = o.kind == 'round' or o.z0 > float(fz0(np.array([o.c]))[0]) + 1e-4
        m = len(pts)
        A = P.map(pts[:, 0], pts[:, 1], d0)
        B = P.map(pts[:, 0], pts[:, 1], d1)
        i = np.arange(m if closed else m - 1)
        j = (i + 1) % m
        FF = np.stack([i, i + m, j + m, j], 1)
        mb.add(np.concatenate([A, B]), FF, mr, rnd=r)


def frame(mb, P, op, w, d0, d1, mat, inset=0.0, closed=True, b=0.008, n=14, outward=0.0, rnd=None, smooth=False):
    """Rectangular frame following an opening: w wide, from d0 (outer) to d1 (inner)."""
    pts = op.outline(n)[::-1]                    # counter-clockwise
    c = closed
    o0 = offset_poly(pts, inset - outward, True) if c else offset_poly(pts, inset - outward, False)
    prof = [(0, d0 - b), (b, d0), (w - b, d0), (w, d0 - b), (w, d1 + b), (w - b, d1), (b, d1), (0, d1 + b)]
    rings = []
    for (k, d) in prof:
        q = offset_poly(pts, inset - outward + k, c)
        rings.append(P.map(q[:, 0], q[:, 1], d))
    R = np.stack(rings, 1)                       # (npts, 8, 3)
    npt, m = R.shape[:2]
    F = ring_faces(npt, m, True, c, flip=True)
    ln = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(o0, axis=0), axis=1))])
    r = mb.rs.random() if rnd is None else rnd
    pv = np.array([0, b, w, w + b, w + abs(d1 - d0), w + abs(d1 - d0) + b, 2 * w + abs(d1 - d0), 2 * w + abs(d1 - d0) + b])
    uv = _ringuv(ln + r * 19, pv + r * 5, F, m, True, npt, c, ln[-1] + np.linalg.norm(o0[0] - o0[-1]) + r * 19,
                 pv[-1] + abs(d1 - d0) + r * 5)
    mb.add(R.reshape(-1, 3), F, mat, uv=uv, rnd=r, smooth=smooth)
    if not c:
        mb.add(R[0], [tuple(range(m))], mat, rnd=r)
        mb.add(R[-1][::-1], [tuple(range(m))], mat, rnd=r)


def pane(mb, P, op, d, mat, inset=0.0, z0=None, z1=None, n=14, astep=0.12, smooth=True, flip=False, rnd=None):
    """Single sheet filling an opening (glass, curtains, panels), optionally cut at z0/z1."""
    if op.kind == 'round':
        a = np.arange(48) * TAU / 48
        r = op.w / 2 - inset
        s, z = op.c + r * np.cos(a), op.z1 + r * np.sin(a)
        mb.add(P.map(s, z, d), [tuple(range(48))], mat, uv=np.c_[s, z], smooth=smooth, rnd=rnd)
        return
    o = op.shrink(inset, inset)
    xs = o.xs(n) + o.c
    if P.curved(o.c):
        k = max(int(o.w / astep), 1)
        xs = np.unique(np.round(np.concatenate([xs, np.linspace(o.l, o.r, k + 1)]), 6))
    t = o.top(xs)
    bt = np.full_like(xs, o.z0 if z0 is None else z0)
    if z1 is not None:
        t = np.minimum(t, z1)
    t = np.maximum(t, bt)
    m = len(xs)
    V = np.concatenate([P.map(xs, bt, d), P.map(xs, t, d)])
    i = np.arange(m - 1)
    F = np.stack([i, i + 1, i + 1 + m, i + m], 1)
    if flip:
        F = F[:, ::-1]
    uv = np.concatenate([np.c_[xs, bt], np.c_[xs, t]])
    mb.add(V, F, mat, uv=uv[F.ravel()], smooth=smooth, rnd=rnd)


def bar(mb, P, pts, w, d0, d1, mat, b=0.006, step=0.12, rnd=None):
    """Straight glazing bar in the facade plane between two (s, z) points."""
    (sa, za), (sb, zb) = pts
    L = math.hypot(sb - sa, zb - za)
    k = max(int(abs(sb - sa) / step), 1) if P.curved((sa + sb) / 2) else 1
    t = np.linspace(0, 1, k + 1)
    s, z = sa + (sb - sa) * t, za + (zb - za) * t
    nx, nz = -(zb - za) / L * w / 2, (sb - sa) / L * w / 2
    fb = 1 - b / (w / 2)
    prof = [(-1, d0 - b), (-fb, d0), (fb, d0), (1, d0 - b), (1, d1 + b), (fb, d1), (-fb, d1), (-1, d1 + b)]
    R = np.stack([P.map(s + nx * p, z + nz * p, d) for p, d in prof], 1)
    m = 8
    F = ring_faces(k + 1, m, True, False, flip=True)
    r = mb.rs.random() if rnd is None else rnd
    pv = np.array([0, b, w, w + b, w + 0.05, w + 0.06, 2 * w + 0.05, 2 * w + 0.06])
    uv = _ringuv(t * L + r * 9, pv + r * 3, F, m, True, k + 1, False, None, pv[-1] + 0.05 + r * 3)
    mb.add(R.reshape(-1, 3), F, mat, uv=uv, rnd=r)
    mb.add(R[0], [tuple(range(m))], mat, rnd=r)
    mb.add(R[-1][::-1], [tuple(range(m))], mat, rnd=r)


def band(mb, P, s0, s1, prof, mat, astep=0.1, step=0.6, caps=True, smooth=False, closed=False, rnd=None):
    """Run a (d, z) profile along a path: cornices, slabs, gutters, handrails.

    Profile goes clockwise when d points right and z up (outer side on the right).
    """
    S_ = [s0] + [c for c in P.corners() if s0 + 1e-6 < c < s1 - 1e-6] + [s1]
    fine = []
    for a, b in zip(S_[:-1], S_[1:]):
        st = astep if P.curved((a + b) / 2) else step
        fine += list(np.linspace(a, b, max(int(math.ceil((b - a) / st)), 1) + 1))
    fine = np.array(sorted(fine))
    fine = fine[np.concatenate([[True], np.diff(fine) > 1e-6])]
    pr = np.asarray(prof, float)
    if poly_area(pr) > 0:
        pr = pr[::-1]
    n, m = len(fine), len(pr)
    R = np.stack([P.map(fine, z, d) for d, z in pr], 1)
    F = ring_faces(n, m, True, False)
    per = np.concatenate([[0], np.cumsum(np.linalg.norm(np.roll(pr, -1, 0) - pr, axis=1))])
    r = mb.rs.random() if rnd is None else rnd
    uv = _ringuv(fine + r * 17, per[:-1] + r * 5, F, m, True, n, False, None, per[-1] + r * 5)
    mb.add(R.reshape(-1, 3), F, mat, uv=uv, rnd=r, smooth=smooth)
    if caps:
        pts, tr = tess(pr)
        for i, fl in ((0, False), (n - 1, True)):
            V = P.map(np.full(m, fine[i]), pr[:, 1], pr[:, 0])
            # match tessellation order (points keep their order)
            FF = tr[:, ::-1] if fl else tr
            mb.add(V, FF, mat, rnd=r)


def catmull(P, n=8, closed=False):
    """Smooth curve through points."""
    P = np.asarray(P, float)
    if closed:
        Q = np.concatenate([P[-1:], P, P[:2]])
        k = len(P)
    else:
        Q = np.concatenate([2 * P[:1] - P[1:2], P, 2 * P[-1:] - P[-2:-1]])
        k = len(P) - 1
    out = []
    t = np.linspace(0, 1, n, endpoint=False)[:, None]
    for i in range(k):
        p0, p1, p2, p3 = Q[i], Q[i + 1], Q[i + 2], Q[i + 3]
        out.append(0.5 * ((2 * p1) + (p2 - p0) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t ** 2
                          + (3 * p1 - p0 - 3 * p2 + p3) * t ** 3))
    if not closed:
        out.append(P[-1:])
    return np.concatenate(out)


def resample(P, step):
    P = np.asarray(P, float)
    d = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))])
    n = max(int(round(d[-1] / step)), 1)
    t = np.linspace(0, d[-1], n + 1)
    return np.stack([np.interp(t, d, P[:, k]) for k in range(P.shape[1])], 1)


def sag(a, b, drop, n=16):
    """Hanging cable between two points."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    t = np.linspace(0, 1, n + 1)[:, None]
    P = a + (b - a) * t
    P[:, 2] -= drop * 4 * (t * (1 - t))[:, 0]
    return P


# --------------------------------------------------------------------------
# lights
# --------------------------------------------------------------------------
def point_light(c, loc, power, color=(1, 0.62, 0.3), r=0.05, name='Lamp'):
    li = bpy.data.lights.new(name, 'POINT')
    li.energy = power
    li.color = color
    li.shadow_soft_size = r
    ob = bpy.data.objects.new(name, li)
    ob.location = [float(x) for x in loc]
    c.objects.link(ob)
    return ob


def area_light(c, M, w, h, power, color=(1, 0.72, 0.45), name='Area', spread=PI):
    li = bpy.data.lights.new(name, 'AREA')
    li.shape = 'RECTANGLE'
    li.size, li.size_y = w, h
    li.energy = power
    li.color = color
    li.spread = spread
    ob = bpy.data.objects.new(name, li)
    ob.matrix_world = M
    c.objects.link(ob)
    return ob
