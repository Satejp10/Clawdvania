"""All materials. Everything is procedural, so the .blend needs no image files."""
import bpy

from lib import srgb

REG = {}


class NB:
    """Tiny helper for wiring shader nodes."""

    def __init__(self, name):
        m = bpy.data.materials.new(name)
        self.m = m
        self.t = m.node_tree
        self.t.nodes.clear()
        self.out = self.t.nodes.new('ShaderNodeOutputMaterial')
        REG[name] = m

    def _set(self, sock, v):
        if v is None:
            return
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, sock)
        elif isinstance(v, bpy.types.Node):
            self.t.links.new(v.outputs[0], sock)
        else:
            if sock.type == 'RGBA' and not hasattr(v, '__len__'):
                v = (v, v, v, 1)
            elif sock.type == 'RGBA' and len(v) == 3:
                v = (*v, 1)
            elif sock.type == 'VECTOR' and not hasattr(v, '__len__'):
                v = (v, v, v)
            sock.default_value = v

    def n(self, typ, ins=None, **props):
        nd = self.t.nodes.new(typ)
        for k, v in props.items():
            setattr(nd, k, v)
        for k, v in (ins or {}).items():
            self._set(nd.inputs[k], v)
        return nd

    # inputs ---------------------------------------------------------------
    def obj(self):
        return self.n('ShaderNodeTexCoord').outputs['Object']

    def uv(self):
        return self.n('ShaderNodeUVMap').outputs[0]

    def pos(self):
        return self.n('ShaderNodeNewGeometry').outputs['Position']

    def rnd(self):
        return self.n('ShaderNodeAttribute', attribute_name='rnd').outputs[2]

    def tint(self):
        return self.n('ShaderNodeAttribute', attribute_name='tint').outputs[0]

    def orand(self):
        return self.n('ShaderNodeObjectInfo').outputs['Random']

    # maths ----------------------------------------------------------------
    def m1(self, op, a, b=None, c=None, clamp=False):
        nd = self.n('ShaderNodeMath', operation=op, use_clamp=clamp)
        for i, v in enumerate((a, b, c)):
            if v is not None:
                self._set(nd.inputs[i], v)
        return nd.outputs[0]

    def vscale(self, v, s):
        nd = self.n('ShaderNodeVectorMath', operation='MULTIPLY')
        self._set(nd.inputs[0], v)
        self._set(nd.inputs[1], s)
        return nd.outputs[0]

    def vadd(self, v, s):
        nd = self.n('ShaderNodeVectorMath', operation='ADD')
        self._set(nd.inputs[0], v)
        self._set(nd.inputs[1], s)
        return nd.outputs[0]

    def sep(self, v):
        nd = self.n('ShaderNodeSeparateXYZ')
        self._set(nd.inputs[0], v)
        return nd.outputs

    def comb(self, x=0, y=0, z=0):
        nd = self.n('ShaderNodeCombineXYZ')
        for i, v in enumerate((x, y, z)):
            self._set(nd.inputs[i], v)
        return nd.outputs[0]

    def rng(self, v, a, b, c=0.0, d=1.0, smooth=True):
        nd = self.n('ShaderNodeMapRange', interpolation_type='SMOOTHSTEP' if smooth else 'LINEAR')
        for i, x in enumerate((v, a, b, c, d)):
            self._set(nd.inputs[i], x)
        return nd.outputs[0]

    # textures -------------------------------------------------------------
    def noise(self, v, scale, detail=3, rough=0.5, dist=0.0):
        nd = self.n('ShaderNodeTexNoise')
        self._set(nd.inputs['Vector'], v)
        nd.inputs['Scale'].default_value = scale
        nd.inputs['Detail'].default_value = detail
        nd.inputs['Roughness'].default_value = rough
        nd.inputs['Distortion'].default_value = dist
        return nd.outputs[0]

    def voro(self, v, scale, feature='F1', rand=1.0):
        nd = self.n('ShaderNodeTexVoronoi', feature=feature)
        self._set(nd.inputs['Vector'], v)
        nd.inputs['Scale'].default_value = scale
        nd.inputs['Randomness'].default_value = rand
        return nd

    def ramp(self, f, stops, interp='LINEAR'):
        nd = self.n('ShaderNodeValToRGB')
        self._set(nd.inputs[0], f)
        cr = nd.color_ramp
        cr.interpolation = interp
        while len(cr.elements) < len(stops):
            cr.elements.new(0.5)
        for e, (p, c) in zip(cr.elements, stops):
            e.position = p
            e.color = srgb(c) if isinstance(c, str) else c
        return nd.outputs[0]

    def mix(self, f, a, b, blend='MIX'):
        nd = self.n('ShaderNodeMix', data_type='RGBA', blend_type=blend, clamp_factor=True)
        ids = {s.identifier: s for s in nd.inputs}
        self._set(ids['Factor_Float'], f)
        self._set(ids['A_Color'], srgb(a) if isinstance(a, str) else a)
        self._set(ids['B_Color'], srgb(b) if isinstance(b, str) else b)
        return [s for s in nd.outputs if s.identifier == 'Result_Color'][0]

    def hsv(self, c, h=0.5, s=1.0, v=1.0):
        nd = self.n('ShaderNodeHueSaturation')
        self._set(nd.inputs['Hue'], h)
        self._set(nd.inputs['Saturation'], s)
        self._set(nd.inputs['Value'], v)
        self._set(nd.inputs['Color'], c)
        return nd.outputs[0]

    def bump(self, h, strength=0.3, dist=0.01, normal=None):
        nd = self.n('ShaderNodeBump')
        nd.inputs['Strength'].default_value = strength
        nd.inputs['Distance'].default_value = dist
        self._set(nd.inputs['Height'], h)
        self._set(nd.inputs['Normal'], normal)
        return nd.outputs[0]

    # shaders --------------------------------------------------------------
    def pbr(self, col, rough=0.6, metal=0.0, normal=None, **k):
        nd = self.n('ShaderNodeBsdfPrincipled')
        self._set(nd.inputs['Base Color'], srgb(col) if isinstance(col, str) else col)
        self._set(nd.inputs['Roughness'], rough)
        self._set(nd.inputs['Metallic'], metal)
        self._set(nd.inputs['Normal'], normal)
        for a, v in k.items():
            self._set(nd.inputs[a.replace('_', ' ')], v)
        return nd.outputs[0]

    def schlick(self, f0=0.04):
        """Fresnel reflection for a thin sheet: identical from both sides."""
        fa = self.n('ShaderNodeLayerWeight', {'Blend': 0.5}).outputs['Facing']
        return self.m1('ADD', self.m1('MULTIPLY', self.m1('POWER', fa, 5.0), 1 - f0), f0)

    def mixs(self, f, a, b):
        nd = self.n('ShaderNodeMixShader')
        self._set(nd.inputs[0], f)
        self._set(nd.inputs[1], a)
        self._set(nd.inputs[2], b)
        return nd.outputs[0]

    def finish(self, shader):
        self._set(self.out.inputs['Surface'], shader)
        self.m.diffuse_color = self.preview()
        self.layout()
        return self.m

    def preview(self):
        """Average of the colours used in the graph, for Blender's Solid view."""
        cs = []
        for nd in self.t.nodes:
            if nd.type == 'VALTORGB':
                cs += [tuple(e.color)[:3] for e in nd.color_ramp.elements]
            for q in nd.inputs:
                if q.type != 'RGBA' or q.links or nd.type not in ('MIX', 'HUE_SAT', 'BSDF_PRINCIPLED', 'EMISSION', 'BSDF_TRANSPARENT'):
                    continue
                if (nd.type == 'BSDF_PRINCIPLED' and q.name != 'Base Color') or (nd.type == 'MIX' and q.identifier not in ('A_Color', 'B_Color')):
                    continue
                c = tuple(q.default_value)[:3]
                if max(c) - min(c) > 1e-4:
                    cs.append(c)
        if not cs:
            return (0.6, 0.6, 0.58, 1)
        return (*[sum(x[i] for x in cs) / len(cs) for i in range(3)], 1.0)

    def layout(self):
        """Tidy the node graph: columns by distance from the output."""
        depth = {self.out: 0}
        stack = [self.out]
        while stack:
            nd = stack.pop()
            for s in nd.inputs:
                for lk in s.links:
                    d = depth[nd] + 1
                    if depth.get(lk.from_node, -1) < d:
                        depth[lk.from_node] = d
                        stack.append(lk.from_node)
        cols = {}
        for nd, d in depth.items():
            cols.setdefault(d, []).append(nd)
        for d, nds in cols.items():
            for i, nd in enumerate(nds):
                nd.location = (-260 * d, 300 - 260 * i)


# --------------------------------------------------------------------------
# recipes
# --------------------------------------------------------------------------
def plaster(name, c1, c2, c3, bump=0.35, rough=0.88, streak=0.35, moss=0.0, s=1.0):
    b = NB(name)
    p = b.obj()
    big = b.noise(p, 0.55 * s, 4, 0.6, 0.6)
    med = b.noise(p, 3.1 * s, 3, 0.55)
    col = b.mix(b.rng(big, 0.36, 0.66), c1, c2)
    col = b.mix(b.m1('MULTIPLY', b.rng(med, 0.45, 0.75), 0.5), col, c3)
    st = b.noise(b.vscale(p, (4.5, 4.5, 0.3)), 1.0, 3, 0.6)
    col = b.mix(b.m1('MULTIPLY', b.rng(st, 0.5, 0.8), streak), col, b.hsv(col, 0.49, 1.15, 0.62))
    z = b.sep(p)[2]
    low = b.m1('MULTIPLY', b.rng(z, 1.1, 0.0), b.rng(med, 0.3, 0.7, 0.25, 1.0))
    col = b.mix(b.m1('MULTIPLY', low, 0.35 + 0.3 * moss), col, '#7d7a55' if moss else '#8c7a5e')
    fine = b.noise(p, 42 * s, 3, 0.65)
    tro = b.noise(p, 5.5 * s, 2, 0.5, 1.6)
    h = b.m1('ADD', b.m1('MULTIPLY', fine, 0.3), b.m1('MULTIPLY', tro, 0.7))
    return b.finish(b.pbr(col, rough, normal=b.bump(h, bump, 0.012), Specular_IOR_Level=0.3))


def wood(name, dark, mid, light, rough=0.5, bump=0.25, across=26, tone=0.28, coat=0.0):
    b = NB(name)
    r = b.rnd()
    uv = b.sep(b.uv())
    v = b.comb(b.m1('MULTIPLY', uv[0], 1.3), b.m1('MULTIPLY', uv[1], across), b.m1('MULTIPLY', r, 60.0))
    g = b.noise(v, 1.0, 4, 0.62, 0.7)
    v2 = b.comb(b.m1('MULTIPLY', uv[0], 5.0), b.m1('MULTIPLY', uv[1], across * 7), r)
    pore = b.noise(v2, 1.0, 2, 0.5)
    col = b.ramp(g, [(0.28, dark), (0.5, mid), (0.72, light)])
    col = b.mix(b.m1('MULTIPLY', b.rng(pore, 0.55, 0.8), 0.45), col, dark)
    val = b.rng(r, 0, 1, 1 - tone, 1 + tone * 0.6, smooth=False)
    hue = b.rng(b.m1('FRACT', b.m1('MULTIPLY', r, 7.3)), 0, 1, 0.488, 0.512, smooth=False)
    col = b.hsv(col, hue, 1.0, val)
    h = b.m1('SUBTRACT', b.m1('MULTIPLY', g, 0.6), b.m1('MULTIPLY', b.rng(pore, 0.5, 0.8), 0.5))
    ro = b.rng(g, 0.3, 0.7, rough + 0.12, rough - 0.05)
    return b.finish(b.pbr(col, ro, normal=b.bump(h, bump, 0.004), Specular_IOR_Level=0.4, Coat_Weight=coat, Coat_Roughness=0.2))


def solid(name, col, rough=0.5, metal=0.0, var=0.12, scale=6.0, bump=0.0, bscale=60, **k):
    """Plain surface with a little unevenness, plus piece-to-piece variation."""
    b = NB(name)
    p = b.obj()
    n = b.noise(p, scale, 3, 0.6)
    c = b.hsv(srgb(col), 0.5, 1.0, b.m1('ADD', b.rng(n, 0.3, 0.7, 1 - var, 1 + var),
                                       b.m1('MULTIPLY', b.m1('SUBTRACT', b.rnd(), 0.5), var)))
    nr = b.bump(b.noise(p, bscale, 3, 0.6), bump, 0.004) if bump else None
    return b.finish(b.pbr(c, b.rng(n, 0.3, 0.7, max(rough - 0.06, 0.02), min(rough + 0.08, 1)), metal, nr, **k))


def tile(name, cols, rough=0.16, wob=0.35, coat=0.6):
    """Hand-glazed tile: every tile gets its own shade."""
    b = NB(name)
    r = b.rnd()
    p = b.obj()
    n = b.noise(p, 22, 2, 0.5)
    k = len(cols)
    c = b.ramp(r, [(i / k, x) for i, x in enumerate(cols)], 'CONSTANT')
    c = b.hsv(c, 0.5, 1.0, b.rng(n, 0.3, 0.7, 0.78, 1.18))
    h = b.noise(b.vadd(p, b.comb(r, b.m1('MULTIPLY', r, 5.0), 0)), 14, 2, 0.5)
    return b.finish(b.pbr(c, b.rng(n, 0.3, 0.7, rough, rough + 0.16), normal=b.bump(h, wob, 0.006),
                          Coat_Weight=coat, Coat_Roughness=0.08))


def mosaic(name):
    b = NB(name)
    r = b.rnd()
    c = b.hsv(b.tint(), b.rng(r, 0, 1, 0.488, 0.512, False), 1.12,
              b.rng(b.m1('FRACT', b.m1('MULTIPLY', r, 13.7)), 0, 1, 0.70, 1.06, False))
    return b.finish(b.pbr(c, b.rng(r, 0, 1, 0.16, 0.4, False), Coat_Weight=0.25, Coat_Roughness=0.12))


def patina(name, amount=0.62):
    """Weathered copper: brown metal showing through green verdigris."""
    b = NB(name)
    p = b.obj()
    a = b.noise(p, 1.7, 5, 0.62, 0.8)
    f = b.noise(p, 18, 3, 0.6)
    st = b.noise(b.vscale(p, (14, 14, 0.8)), 1.0, 3, 0.6)
    m = b.m1('ADD', b.m1('MULTIPLY', a, 0.6), b.m1('ADD', b.m1('MULTIPLY', f, 0.15), b.m1('MULTIPLY', st, 0.25)))
    k = b.rng(m, 0.62 - amount * 0.32, 0.72 - amount * 0.32)
    green = b.ramp(f, [(0.3, '#3f7f70'), (0.5, '#63a792'), (0.72, '#93c9b2')])
    cop = b.ramp(f, [(0.3, '#6b3a22'), (0.6, '#a8633a')])
    s1 = b.pbr(cop, 0.38, 1.0)
    s2 = b.pbr(green, 0.72, 0.0, b.bump(f, 0.3, 0.003))
    return b.finish(b.mixs(k, s1, s2))


def metal(name, col, rough=0.28, var=0.1):
    b = NB(name)
    n = b.noise(b.obj(), 9, 4, 0.65)
    c = b.hsv(srgb(col), 0.5, 1.0, b.rng(n, 0.3, 0.7, 1 - var, 1 + var))
    return b.finish(b.pbr(c, b.rng(n, 0.3, 0.72, max(rough - 0.1, 0.03), rough + 0.14), 1.0))


def glass(name, tint='#eef6f2', refl=1.0, ior=1.45, rough=0.0):
    """Architectural glass: clear for light and shadows, Fresnel reflections for the eye."""
    b = NB(name)
    fr = b.schlick(((ior - 1) / (ior + 1)) ** 2 * 1.6)
    lp = b.n('ShaderNodeLightPath').outputs
    tr = b.n('ShaderNodeBsdfTransparent', {'Color': srgb(tint)}).outputs[0]
    gl = b.n('ShaderNodeBsdfAnisotropic', {'Color': (1, 1, 1, 1), 'Roughness': rough}).outputs[0]
    f = b.m1('MULTIPLY', fr, refl)
    block = b.m1('SUBTRACT', 1.0, b.m1('MAXIMUM', lp['Is Shadow Ray'], lp['Is Diffuse Ray']))
    m = b.finish(b.mixs(b.m1('MULTIPLY', f, block), tr, gl))
    m.surface_render_method = 'BLENDED'
    m.diffuse_color = (0.75, 0.9, 0.9, 0.25)
    return m


def stained(name, col, sat=1.0, glow=0.0):
    """Coloured leaded glass: lets coloured light through, a little texture on top."""
    b = NB(name)
    r = b.rnd()
    p = b.obj()
    n = b.noise(p, 9, 3, 0.6, 1.2)
    c = b.hsv(srgb(col), b.rng(r, 0, 1, 0.47, 0.53, False), sat, b.rng(n, 0.3, 0.7, 0.8, 1.25))
    fr = b.schlick(0.05)
    tr = b.n('ShaderNodeBsdfTransparent', {'Color': c}).outputs[0]
    tl = b.n('ShaderNodeBsdfTranslucent', {'Color': c}).outputs[0]
    gl = b.n('ShaderNodeBsdfAnisotropic', {'Color': (1, 1, 1, 1), 'Roughness': 0.08,
                                           'Normal': b.bump(n, 0.25, 0.01)}).outputs[0]
    base = b.mixs(0.45, tr, tl)
    if glow:
        em = b.n('ShaderNodeEmission', {'Color': c, 'Strength': glow}).outputs[0]
        base = b.n('ShaderNodeAddShader', {0: base, 1: em}).outputs[0]
    lp = b.n('ShaderNodeLightPath').outputs
    f = b.m1('MULTIPLY', fr, b.m1('SUBTRACT', 1.0, lp['Is Shadow Ray']))
    m = b.finish(b.mixs(f, base, gl))
    m.surface_render_method = 'BLENDED'
    return m


def emit(name, col, strength):
    b = NB(name)
    return b.finish(b.n('ShaderNodeEmission', {'Color': srgb(col) if isinstance(col, str) else col,
                                               'Strength': strength}).outputs[0])


def shade(name, col, glow, trans=0.5):
    """Lamp shade: soft inner glow plus ordinary shading."""
    b = NB(name)
    c = srgb(col)
    d = b.pbr(c, 0.8)
    tl = b.n('ShaderNodeBsdfTranslucent', {'Color': c}).outputs[0]
    em = b.n('ShaderNodeEmission', {'Color': srgb('#ffb566'), 'Strength': glow}).outputs[0]
    return b.finish(b.n('ShaderNodeAddShader', {0: b.mixs(trans, d, tl), 1: em}).outputs[0])


def leaf(name, cols, trans=0.42, rough=0.42, spec=0.35, warm=1.0, rib=0.0, sat=1.0):
    """Leaves and petals. Colours vary leaf by leaf and plant by plant."""
    b = NB(name)
    r = b.rnd()
    o = b.orand()
    f = b.m1('FRACT', b.m1('ADD', b.m1('MULTIPLY', r, 0.86), b.m1('MULTIPLY', o, 0.14)))
    k = len(cols) - 1
    c = b.ramp(f, [(0.04 + 0.92 * i / k, x) for i, x in enumerate(cols)])
    c = b.hsv(c, b.rng(o, 0, 1, 0.488, 0.512, False), sat, b.rng(o, 0, 1, 0.86, 1.14, False))
    if rib:
        uv = b.sep(b.uv())
        a = b.m1('ABSOLUTE', uv[0])
        c = b.mix(b.m1('MULTIPLY', b.rng(a, 0.14, 0.02), rib), c, b.hsv(c, 0.49, 0.8, 1.7))
    tc = b.hsv(c, 0.482 if warm else 0.5, 1.12, 1.55)
    pr = b.pbr(c, rough, Specular_IOR_Level=spec)
    tl = b.n('ShaderNodeBsdfTranslucent', {'Color': tc}).outputs[0]
    return b.finish(b.mixs(trans, pr, tl))


def solar(name):
    """Solar roof scale: dark glass over silicon, silver grid lines, slight iridescence."""
    b = NB(name)
    r = b.rnd()
    uv = b.sep(b.uv())
    base = b.ramp(r, [(0.0, '#0b1b34'), (0.3, '#0e2d4c'), (0.55, '#0f4058'), (0.78, '#135a62'), (1.0, '#1c3f6b')])
    n = b.noise(b.obj(), 0.45, 3, 0.55)
    base = b.mix(b.m1('MULTIPLY', b.rng(n, 0.42, 0.68), 0.55), base, '#16757a')
    fl = b.m1('ABSOLUTE', b.m1('SUBTRACT', b.m1('FRACT', b.m1('MULTIPLY', uv[1], 32.0)), 0.5))
    bus = b.m1('ABSOLUTE', b.m1('SUBTRACT', b.m1('FRACT', b.m1('ADD', b.m1('MULTIPLY', uv[0], 9.0), 0.5)), 0.5))
    ln = b.m1('MAXIMUM', b.m1('MULTIPLY', b.rng(fl, 0.05, 0.02), 0.4), b.rng(bus, 0.045, 0.02))
    col = b.mix(ln, base, '#aebfc6')
    return b.finish(b.pbr(col, b.m1('ADD', b.m1('MULTIPLY', ln, 0.2), 0.22), b.m1('MULTIPLY', ln, 0.8),
                          Coat_Weight=1.0, Coat_Roughness=0.06, Coat_IOR=1.5, Specular_IOR_Level=0.7,
                          Thin_Film_Thickness=b.rng(r, 0, 1, 260.0, 460.0, False), Thin_Film_IOR=1.6))


def solar_glass(name):
    """See-through solar glass for canopies: amber glass with dark cells."""
    b = NB(name)
    uv = b.sep(b.uv())
    fx = b.m1('ABSOLUTE', b.m1('SUBTRACT', b.m1('FRACT', b.m1('MULTIPLY', uv[0], 6.5)), 0.5))
    fy = b.m1('ABSOLUTE', b.m1('SUBTRACT', b.m1('FRACT', b.m1('MULTIPLY', uv[1], 6.5)), 0.5))
    cell = b.rng(b.m1('MAXIMUM', fx, fy), 0.40, 0.385)
    fr = b.schlick(0.05)
    tr = b.n('ShaderNodeBsdfTransparent', {'Color': srgb('#f0cf8c')}).outputs[0]
    pv = b.pbr('#14304d', 0.25, Coat_Weight=1.0)
    gl = b.n('ShaderNodeBsdfAnisotropic', {'Color': (1, 1, 1, 1), 'Roughness': 0.03}).outputs[0]
    lp = b.n('ShaderNodeLightPath').outputs
    f = b.m1('MULTIPLY', fr, b.m1('SUBTRACT', 1.0, lp['Is Shadow Ray']))
    m = b.finish(b.mixs(f, b.mixs(cell, tr, pv), gl))
    m.surface_render_method = 'BLENDED'
    return m


def stone(name, cols, rough=0.75, bump=0.3, spot=0.0, scale=1.0, tone=0.25):
    b = NB(name)
    p = b.obj()
    r = b.rnd()
    q = b.vadd(p, b.comb(b.m1('MULTIPLY', r, 17.0), b.m1('MULTIPLY', r, 5.0), 0))
    n = b.noise(q, 2.4 * scale, 5, 0.62, 0.4)
    f = b.noise(q, 55 * scale, 2, 0.6)
    k = len(cols) - 1
    c = b.ramp(n, [(0.3 + 0.4 * i / k, x) for i, x in enumerate(cols)])
    c = b.hsv(c, b.rng(b.m1('FRACT', b.m1('MULTIPLY', r, 9.1)), 0, 1, 0.488, 0.512, False), 1.0,
              b.m1('MULTIPLY', b.rng(r, 0, 1, 1 - tone, 1 + tone * 0.7, False), b.rng(f, 0.3, 0.7, 0.9, 1.08)))
    if spot:                                   # terrazzo chips
        v = b.voro(p, 46)
        ch = b.sep(v.outputs['Color'])
        chip = b.m1('MULTIPLY', b.rng(v.outputs['Distance'], 0.34, 0.26), b.m1('GREATER_THAN', ch[0], 1 - spot))
        cc = b.ramp(ch[1], [(0, '#c46b4a'), (0.25, '#5e8f7f'), (0.5, '#e5c27a'), (0.75, '#f3ede0'), (1, '#4f5a5a')], 'CONSTANT')
        c = b.mix(b.m1('MULTIPLY', chip, 0.8), c, cc)
    h = b.m1('ADD', b.m1('MULTIPLY', n, 0.7), b.m1('MULTIPLY', f, 0.3))
    return b.finish(b.pbr(c, b.rng(n, 0.3, 0.7, rough - 0.1, rough + 0.1), normal=b.bump(h, bump, 0.01),
                          Specular_IOR_Level=0.35))


def water(name, deep='#0e3a3c'):
    b = NB(name)
    p = b.obj()
    h = b.m1('ADD', b.noise(p, 7, 2, 0.5, 0.6), b.m1('MULTIPLY', b.noise(p, 22, 2, 0.5), 0.3))
    return b.finish(b.pbr(deep, 0.03, normal=b.bump(h, 0.14, 0.02), Specular_IOR_Level=0.65, Coat_Weight=0.5, Coat_Roughness=0.01))


def fabric(name, col, col2=None, stripes=0.0, trans=0.0, axis=0, rough=0.9):
    b = NB(name)
    p = b.obj()
    uv = b.sep(b.uv())
    c = srgb(col)
    if stripes:
        s = b.m1('GREATER_THAN', b.m1('FRACT', b.m1('MULTIPLY', uv[axis], stripes)), 0.5)
        c = b.mix(s, col, col2)
    n = b.noise(p, 5, 3, 0.6)
    c = b.hsv(c, 0.5, 1.0, b.rng(n, 0.3, 0.7, 0.86, 1.1))
    w = b.m1('MULTIPLY', b.m1('SINE', b.m1('MULTIPLY', uv[0], 1400.0)), b.m1('SINE', b.m1('MULTIPLY', uv[1], 1400.0)))
    sh = b.pbr(c, rough, normal=b.bump(b.m1('ADD', b.m1('MULTIPLY', w, 0.15), b.noise(p, 11, 3)), 0.25, 0.01), Sheen_Weight=0.35)
    if trans:
        sh = b.mixs(trans, sh, b.n('ShaderNodeBsdfTranslucent', {'Color': c}).outputs[0])
    return b.finish(sh)


def soil(name):
    b = NB(name)
    p = b.obj()
    n = b.noise(p, 30, 4, 0.7)
    c = b.ramp(n, [(0.3, '#20150d'), (0.55, '#3a2818'), (0.75, '#5a432b')])
    return b.finish(b.pbr(c, 0.95, normal=b.bump(n, 0.8, 0.03)))


def turf(name):
    """Ground under the grass blades."""
    b = NB(name)
    p = b.obj()
    a = b.noise(p, 1.3, 4, 0.6)
    f = b.noise(p, 40, 3, 0.7)
    c = b.mix(b.rng(a, 0.35, 0.65), '#36521f', '#5c7a30')
    c = b.mix(b.m1('MULTIPLY', b.rng(f, 0.5, 0.75), 0.7), c, '#2b3517')
    return b.finish(b.pbr(c, 0.95, normal=b.bump(f, 0.9, 0.04)))


def scene_value(b, name, colour=False):
    """Reads a custom property of the scene, so one material can look right by day and at dusk."""
    nd = b.n('ShaderNodeAttribute', attribute_type='VIEW_LAYER', attribute_name=name)
    return nd.outputs[0] if colour else nd.outputs[2]


def hazy(name, col, col2=None, scale=0.05, dist=160.0, rough=0.9, top=0.95, lit=False):
    """Far scenery fades into the air with distance from the camera."""
    b = NB(name)
    p = b.pos()
    c = srgb(col)
    if col2:
        c = b.mix(b.rng(b.noise(p, scale, 4, 0.6), 0.38, 0.62), col, col2)
    d = b.n('ShaderNodeCameraData').outputs['View Distance']
    f = b.m1('SUBTRACT', 1.0, b.m1('EXPONENT', b.m1('DIVIDE', d, -dist)))
    f = b.m1('MINIMUM', f, top)
    sh = b.pbr(c, rough)
    if lit:                                      # windows come on in the evening
        v = b.n('ShaderNodeTexWhiteNoise', {'Vector': b.n('ShaderNodeVectorMath', {0: p, 1: (3.1, 3.1, 3.3)}, operation='SNAP').outputs[0]}).outputs[0]
        w = b.m1('MULTIPLY', b.m1('GREATER_THAN', v, 0.62), scene_value(b, 'evening'))
        sh = b.n('ShaderNodeAddShader', {0: sh, 1: b.n('ShaderNodeEmission', {'Color': srgb('#ffb469'), 'Strength': b.m1('MULTIPLY', w, 0.8)}).outputs[0]}).outputs[0]
    em = b.n('ShaderNodeEmission', {'Color': scene_value(b, 'haze_colour', True), 'Strength': 1.0}).outputs[0]
    return b.finish(b.mixs(f, sh, em))


def fur(name):
    b = NB(name)
    p = b.obj()
    n = b.noise(b.vscale(p, (90, 90, 40)), 1.0, 3, 0.65)
    c = b.hsv(b.tint(), 0.5, 1.0, b.rng(n, 0.3, 0.7, 0.8, 1.15))
    return b.finish(b.pbr(c, 0.92, normal=b.bump(n, 0.45, 0.004), Sheen_Weight=0.5, Sheen_Roughness=0.4))


# --------------------------------------------------------------------------
# the palette
# --------------------------------------------------------------------------
def make():
    R = REG
    # walls
    plaster('Plaster Cream', '#ecd6ab', '#dfc08a', '#cdaa72', moss=0.5)
    plaster('Plaster Terracotta', '#d99a72', '#cc8259', '#b96f49', streak=0.3)
    plaster('Plaster White', '#f0e7d3', '#e6d8bc', '#d6c4a0', bump=0.25, streak=0.25)
    plaster('Plaster Sage', '#b9c4a0', '#a3b18a', '#8c9b72', bump=0.25)
    plaster('Room Warm', '#e8c795', '#dfb67e', '#c9985f', bump=0.1, streak=0)
    plaster('Room Rose', '#dba58a', '#cf9276', '#b97a5f', bump=0.1, streak=0)
    plaster('Room Green', '#8fa682', '#7b9470', '#64805e', bump=0.1, streak=0)
    # wood
    wood('Timber Larch', '#7c431d', '#b06a33', '#d2914f', rough=0.46)
    wood('Timber Honey', '#9a5f2a', '#c98c49', '#e6b574', rough=0.42)
    wood('Timber Walnut', '#2e190e', '#54301b', '#7b4a2a', rough=0.4, coat=0.15)
    wood('Timber Deck', '#6b5340', '#947a60', '#b59d80', rough=0.7, bump=0.4)
    wood('Timber Teal', '#1d4e4c', '#2a6d68', '#3a8780', rough=0.45, tone=0.12)
    wood('Timber Mustard', '#a86f12', '#d2952a', '#e5b04c', rough=0.45, tone=0.12)
    wood('Timber Coral', '#a4452c', '#cd6444', '#e07f5e', rough=0.45, tone=0.12)
    wood('Bark', '#2f2219', '#57432f', '#7d654a', rough=0.92, bump=1.0, across=14)
    wood('Bark Pale', '#6d6253', '#978a76', '#b9ad98', rough=0.9, bump=0.7, across=10)
    # metal
    patina('Copper Verdigris', 0.72)
    patina('Copper Aged', 0.12)
    metal('Brass', '#d9a441', 0.24)
    metal('Copper Bright', '#d98a5b', 0.22)
    metal('Copper Rose', '#c9744a', 0.32)
    metal('Steel', '#c4c7c6', 0.26)
    metal('Iron Dark', '#3b3a38', 0.45)
    # stone, tile
    stone('Stone Light', ['#cbbd9f', '#ddd1b7', '#ebe3d0'], 0.7, spot=0.0)
    stone('Terrazzo', ['#e6dcc6', '#ece4d2', '#f0e9da'], 0.38, 0.06, spot=0.6, tone=0.05)
    stone('Stone Path', ['#8f8371', '#a99b86', '#c3b69f'], 0.8, 0.5)
    stone('Paver Warm', ['#9c7a5e', '#b89372', '#cdb091'], 0.82, 0.4, tone=0.3)
    stone('Kerb', ['#8e8a80', '#a5a096', '#bbb6aa'], 0.8, 0.4)
    stone('Gravel', ['#8b7d69', '#b4a58d', '#d5c8b0'], 0.9, 0.9, scale=6)
    tile('Tile Green', ['#0f4a3c', '#17614c', '#1f7359', '#2b8567', '#145244', '#3d9477'])
    tile('Tile Teal', ['#0e4f5c', '#14697a', '#1b7f8c', '#2a95a0', '#0b4350'])
    tile('Tile Clay', ['#a9552f', '#bb6539', '#c97646', '#9c4b29', '#d18a5a'], 0.55, 0.3, 0.0)
    tile('Tile Cream', ['#efe3c9', '#e8d8b8', '#f4ebd8', '#e2cfa9'], 0.22, 0.3)
    mosaic('Mosaic')
    solid('Grout', '#b9ab92', 0.9, var=0.08)
    solid('Grout Dark', '#5d564b', 0.9, var=0.1)
    # clay, ceramic
    solid('Terracotta', '#c2693f', 0.82, var=0.18, bump=0.2)
    solid('Terracotta Pale', '#d99b72', 0.85, var=0.15, bump=0.2)
    solid('Ceramic White', '#f2ede2', 0.18, var=0.05, Coat_Weight=0.5)
    solid('Ceramic Teal', '#2d7d7b', 0.2, var=0.2, Coat_Weight=0.6)
    solid('Ceramic Mustard', '#d49a2f', 0.22, var=0.2, Coat_Weight=0.6)
    solid('Ceramic Blue', '#3d6a94', 0.2, var=0.2, Coat_Weight=0.6)
    solid('Ceramic Rose', '#cf7f6d', 0.24, var=0.2, Coat_Weight=0.6)
    # glass
    glass('Glass', refl=0.85)
    glass('Glass Dome', '#e9f6ef', refl=1.0)
    glass('Glass Jar', '#eef4ea', refl=1.2)
    stained('Stained Amber', '#ffb03a')
    stained('Stained Gold', '#ffd76a')
    stained('Stained Teal', '#3fb8a8')
    stained('Stained Green', '#7fc25a')
    stained('Stained Rose', '#f0785a')
    solar('Solar Scale')
    solar_glass('Solar Glass')
    water('Water')
    # light
    emit('Bulb Warm', '#ffb45e', 26.0)
    emit('Bulb Soft', '#ffc27a', 9.0)
    emit('Room Glow', '#ffb871', 2.6)
    emit('Screen', '#bfe6e0', 2.0)
    shade('Shade Linen', '#f2dcb4', 0.9)
    shade('Shade Rattan', '#c98f4e', 0.35, 0.35)
    shade('Shade Coral', '#e39a72', 0.7)
    # cloth and soft things
    fabric('Cloth Cream', '#efe4cc', trans=0.25)
    fabric('Cloth Curtain', '#f1e3c6', trans=0.45)
    fabric('Cloth Curtain Rose', '#dc9f86', trans=0.4)
    fabric('Cloth Curtain Green', '#a9b98d', trans=0.4)
    fabric('Cloth Awning', '#f3e7cd', '#d98a3a', stripes=3.4, trans=0.3)
    fabric('Cloth Teal', '#2f7472')
    fabric('Cloth Mustard', '#d39a34')
    fabric('Cloth Terracotta', '#b95d3b')
    fabric('Cloth Sage', '#8fa07a')
    fabric('Cloth White', '#f0ece2', trans=0.3)
    fabric('Cloth Blue', '#5f8fae', trans=0.25)
    fabric('Cloth Rug', '#a94e34', '#e2c48c', stripes=7.0)
    fabric('Rattan', '#b98548', '#8a5b2b', stripes=60.0, rough=0.7)
    solid('Leather', '#8a4a26', 0.42, var=0.18, bump=0.25)
    solid('Rope', '#bfa57a', 0.95, var=0.15)
    solid('Rubber', '#26241f', 0.8, var=0.1)
    solid('Paper', '#ece2cd', 0.9, var=0.1)
    solid('Chalkboard', '#22302b', 0.85, var=0.15)
    solid('Chalk', '#f1eee4', 0.95, var=0.05)
    solid('Crust', '#c07a35', 0.55, var=0.3, bump=0.4)
    solid('Cream', '#f7ead2', 0.5, var=0.05)
    solid('Berry', '#9c2f3b', 0.35, var=0.2)
    solid('Chocolate', '#3a1f14', 0.4, var=0.15)
    solid('Coffee', '#2a1409', 0.15, var=0.1)
    solid('Paint Red', '#b8452f', 0.35, var=0.08, Coat_Weight=0.4)
    solid('Paint Green', '#3f7a5c', 0.35, var=0.08, Coat_Weight=0.4)
    solid('Paint Cream', '#efe0bf', 0.4, var=0.06, Coat_Weight=0.3)
    solid('Paint Teal', '#2b7a78', 0.35, var=0.08, Coat_Weight=0.4)
    solid('Paint Yellow', '#e0a730', 0.38, var=0.08, Coat_Weight=0.3)
    solid('Paint White', '#eef0ea', 0.35, var=0.04, Coat_Weight=0.4)
    solid('Book A', '#9d4a35', 0.7)
    solid('Book B', '#2f5d5e', 0.7)
    solid('Book C', '#d1a14a', 0.7)
    solid('Book D', '#e6dac0', 0.7)
    solid('Book E', '#56704a', 0.7)
    solid('Orange Fruit', '#ee8a1d', 0.45, var=0.1, bump=0.3)
    solid('Tomato', '#c8321f', 0.3, var=0.1)
    solid('Sign Enamel', '#123a33', 0.16, var=0.06, Coat_Weight=0.8)
    m = solid('Sign Letter', '#f3d798', 0.3, var=0.04, Coat_Weight=0.5, Emission_Color=srgb('#ffd28a'), Emission_Strength=0.35)
    fur('Cat Fur')
    solid('Cat Eye', '#a9b84a', 0.08, var=0.05, Coat_Weight=1.0)
    solid('Ground Slab', '#b7a68a', 0.9, var=0.15, bump=0.3)
    soil('Soil')
    turf('Turf')
    turf('Moss')
    stone('Cycle Path', ['#b98d6b', '#c69c7a', '#d0a987'], 0.85, 0.25, tone=0.05)
    glass('Water Jet', '#dff2f2', refl=1.6)
    # leaves
    leaf('Leaf Ivy', ['#1c3d17', '#2f5a22', '#4a7a2c', '#6d9438'], 0.35, 0.36, 0.45, rib=0.35)
    leaf('Leaf Fresh', ['#3c6b28', '#578634', '#7a9f43', '#a3bb5c'], 0.45, 0.45)
    leaf('Leaf Deep', ['#143a22', '#1f5230', '#2f6b3b', '#4a8547'], 0.3, 0.3, 0.5, rib=0.5)
    leaf('Leaf Tropical', ['#1f5230', '#2f6d38', '#4a8742', '#739f4e'], 0.40, 0.32, 0.5, rib=0.5)
    leaf('Leaf Olive', ['#5e7050', '#7a8a66', '#96a37e', '#aeb997'], 0.3, 0.5)
    leaf('Leaf Tree', ['#2d5222', '#446f2e', '#638639', '#8a9f49'], 0.44, 0.45)
    leaf('Leaf Tree Light', ['#4c7630', '#6c923c', '#91aa4b', '#bcc266'], 0.48, 0.48)
    leaf('Leaf Maple', ['#9a3d25', '#b85a30', '#cf8040', '#dfa758'], 0.42, 0.5)
    leaf('Leaf Fern', ['#2e602c', '#467c34', '#669441', '#8bab52'], 0.45, 0.48)
    leaf('Leaf Lavender', ['#7b8f72', '#93a688', '#aab99b'], 0.3, 0.6)
    leaf('Leaf Grass', ['#4b6f2c', '#698b38', '#8da24a', '#b6b868'], 0.42, 0.55)
    leaf('Leaf Straw', ['#a89552', '#c4b06a', '#dcca8a', '#8f9a4e'], 0.45, 0.6)
    leaf('Leaf Sedum', ['#5b8a3c', '#7fa448', '#a9b84f', '#b8744a'], 0.35, 0.5)
    leaf('Petal Wisteria', ['#9a82cd', '#b39de0', '#cbbaee', '#e6dcf8'], 0.5, 0.6, 0.2, warm=0)
    leaf('Petal Lavender', ['#5f4aa3', '#7b63bd', '#9780d0'], 0.35, 0.6, 0.2, warm=0)
    leaf('Petal Magenta', ['#b8306e', '#d1478a', '#e36ba4', '#ee94bd'], 0.5, 0.55, 0.2, warm=0)
    leaf('Petal White', ['#f3efe2', '#fbf8ee', '#f6eed8'], 0.4, 0.55, 0.2, warm=0)
    leaf('Petal Yellow', ['#e9a81e', '#f3bf34', '#f9d65c'], 0.4, 0.5, 0.2)
    leaf('Petal Orange', ['#d9581c', '#ea7a26', '#f39b3d'], 0.4, 0.5, 0.2)
    leaf('Petal Rose', ['#d9756f', '#e9968c', '#f4bcae', '#f8d9cc'], 0.45, 0.5, 0.2, warm=0)
    return R
