"""Shared scaffolding for the scene set: extra materials, sky, sun, haze, cameras, saving."""
import os
import sys

from plan import *
import mats

HERE = os.path.dirname(os.path.abspath(__file__))


def start(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    sc = bpy.context.scene
    sc.name = name
    mats.make()
    extra()
    return sc


def extra():
    from mats import plaster, solid, stone, wood, leaf, tile, fabric, NB, REG, fur
    plaster('Plaster Rose', '#e3a993', '#d6937c', '#c47d66', streak=0.3, moss=0.3)
    plaster('Plaster Ochre', '#e6b964', '#d8a44c', '#c08a38', streak=0.3, moss=0.3)
    plaster('Plaster Blue', '#a9c3c2', '#93b2b3', '#7a9c9f', streak=0.3, moss=0.3)
    stone('Quay Stone', ['#7f7665', '#9c917c', '#b8ad95'], 0.85, 0.7, tone=0.32)
    solid('Straw', '#d9b868', 0.85, var=0.15, bump=0.4, bscale=90)
    solid('Paint Orange', '#e2762a', 0.4, var=0.06, Coat_Weight=0.3)
    solid('Swan', '#f4f1e8', 0.7, var=0.04, Sheen_Weight=0.4, Subsurface_Weight=0.15, Subsurface_Scale=0.03)
    solid('Apple Fruit', '#b9312a', 0.28, var=0.25, Coat_Weight=0.4)
    solid('Lemon Fruit', '#f0c93a', 0.4, var=0.1)
    solid('Plum Fruit', '#5a2f5e', 0.35, var=0.2)
    solid('Lime Fruit', '#8fb03c', 0.4, var=0.15)
    fabric('Awning Teal', '#f1e6cf', '#2f7f7c', stripes=3.2, trans=0.35)
    fabric('Awning Coral', '#f4e8d0', '#cf5f43', stripes=3.2, trans=0.35)
    fabric('Awning Mustard', '#f4e8d0', '#dca33a', stripes=3.2, trans=0.35)
    fabric('Awning Green', '#f1e6cf', '#5f8a52', stripes=3.2, trans=0.35)
    paper('Lantern Amber', '#ff9f3c', 1.7)
    paper('Lantern Rose', '#f26a4e', 1.5)
    paper('Lantern Teal', '#3fae9f', 1.1)
    paper('Lantern Cream', '#ffd58a', 1.5)
    from mats import stained
    stained('Stained Coral', '#f2603f')
    stained('Stained Blue', '#3f8fd0')
    stained('Stained Violet', '#8a6fd0')
    calm_water('Canal Water', '#0f3a36', wave=(1.0, 0.55, 1), bump=0.07, fine=0.22)
    b = NB('Folk')                                           # clothes, hair and skin: colour comes from the mesh
    p = b.obj()
    n = b.noise(p, 14, 3, 0.6)
    c = b.hsv(b.tint(), 0.5, 1.0, b.rng(n, 0.3, 0.7, 0.86, 1.1))
    b.finish(b.pbr(c, 0.85, normal=b.bump(b.noise(p, 60, 2), 0.25, 0.004), Sheen_Weight=0.3))


def sheen_glass(name, stops, tint='#eef6f2', refl=1.0, f0=0.06):
    """Window glass whose reflection is a painted sky instead of traced rays: renders clean with few samples.

    stops: [(height of the reflected direction 0..1, colour)], where 0.5 is the horizon.
    """
    from mats import NB
    b = NB(name)
    f = b.m1('MULTIPLY', b.schlick(f0), refl)
    lp = b.n('ShaderNodeLightPath').outputs
    f = b.m1('MULTIPLY', f, b.m1('MAXIMUM', lp['Is Camera Ray'], lp['Is Glossy Ray']))
    R = b.n('ShaderNodeTexCoord').outputs['Reflection']
    p = b.pos()
    z = b.m1('ADD', b.rng(b.sep(R)[2], -1, 1, 0, 1, False), b.m1('MULTIPLY', b.m1('SUBTRACT', b.noise(p, 1.3, 2, 0.5), 0.5), 0.10))
    c = b.ramp(z, stops)
    tr = b.n('ShaderNodeBsdfTransparent', {'Color': b.mix(f, srgb(tint), (0, 0, 0, 1))}).outputs[0]
    em = b.n('ShaderNodeEmission', {'Color': c, 'Strength': f}).outputs[0]
    m = b.finish(b.n('ShaderNodeAddShader', {0: tr, 1: em}).outputs[0])
    m.surface_render_method = 'BLENDED'
    m.diffuse_color = (0.75, 0.9, 0.9, 0.25)
    m.cycles.emission_sampling = 'NONE'
    return m


def quiet_lights():
    """Glowing decorations are seen, but the lamps next to them do the lighting. Keeps the picture free of noise."""
    for m in bpy.data.materials:
        if m.node_tree and any(n.type == 'EMISSION' or (n.type == 'BSDF_PRINCIPLED' and n.inputs['Emission Strength'].default_value > 0) for n in m.node_tree.nodes):
            m.cycles.emission_sampling = 'NONE'


def paper(name, col, glow):
    """Lit paper lantern: brightest where you look straight at it, darker towards the rim."""
    from mats import NB
    b = NB(name)
    fa = b.n('ShaderNodeLayerWeight', {'Blend': 0.45}).outputs['Facing']
    c = b.hsv(srgb(col), 0.5, b.rng(fa, 0.0, 0.8, 0.86, 1.12), 1.0)
    z = b.rng(b.sep(b.n('ShaderNodeTexCoord').outputs['Generated'])[2], 0.0, 1.0, 1.15, 0.72)
    em = b.n('ShaderNodeEmission', {'Color': c, 'Strength': b.m1('MULTIPLY', b.m1('MULTIPLY', b.rng(fa, 0.0, 0.95, 1.0, 0.30), z), glow)}).outputs[0]
    return b.finish(b.n('ShaderNodeAddShader', {0: b.pbr(col, 0.85), 1: em}).outputs[0])


def calm_water(name, col, wave=(1.6, 0.8, 1), bump=0.16, rough=0.035, fine=0.35, spec=0.6):
    """Dark, reflective water with slow ripples."""
    from mats import NB
    b = NB(name)
    p = b.pos()
    a = b.noise(b.vscale(p, wave), 1.0, 3, 0.55, 0.6)
    f = b.noise(b.vscale(p, tuple(4.5 * w for w in wave)), 1.0, 2, 0.5)
    h = b.m1('ADD', a, b.m1('MULTIPLY', f, fine))
    return b.finish(b.pbr(col, rough, normal=b.bump(h, bump, 0.06), Specular_IOR_Level=spec, IOR=1.33))


# --------------------------------------------------------------------------
# sky and light
# --------------------------------------------------------------------------
def sky(name, stops, light_stops=None, light=1.0, cam=1.0, cloud=None, sun_glow=None, stars=0.0, nishita=None, star_scale=150, star_size=0.055):
    """World with separate light and picture. stops: [(height 0..1, colour)].

    cloud: dict(lo, hi, scale, amount, bright, shade); sun_glow: (direction, colour, size, strength)
    nishita: (elevation, azimuth, strength) uses Blender's physical sky for the light instead of a gradient.
    """
    w = bpy.data.worlds.new(name)
    t = w.node_tree
    t.nodes.clear()
    N, L = t.nodes, t.links

    def math_(op, a, b=None):
        nd = N.new('ShaderNodeMath')
        nd.operation = op
        for i, v in enumerate((a, b)):
            if v is None:
                continue
            if isinstance(v, bpy.types.NodeSocket):
                L.new(v, nd.inputs[i])
            else:
                nd.inputs[i].default_value = v
        return nd.outputs[0]

    def rng(v, a, b, c=0.0, d=1.0):
        nd = N.new('ShaderNodeMapRange')
        nd.interpolation_type = 'SMOOTHSTEP'
        L.new(v, nd.inputs[0])
        for i, x in enumerate((a, b, c, d)):
            nd.inputs[i + 1].default_value = x
        return nd.outputs[0]

    def mix(f, a, b, blend='MIX'):
        nd = N.new('ShaderNodeMix')
        nd.data_type, nd.blend_type = 'RGBA', blend
        ids = {q.identifier: q for q in nd.inputs}
        for k, v in (('Factor_Float', f), ('A_Color', a), ('B_Color', b)):
            if isinstance(v, bpy.types.NodeSocket):
                L.new(v, ids[k])
            else:
                ids[k].default_value = v
        return [q for q in nd.outputs if q.identifier == 'Result_Color'][0]
    out = N.new('ShaderNodeOutputWorld')
    tc = N.new('ShaderNodeTexCoord')
    D = tc.outputs['Generated']
    sep = N.new('ShaderNodeSeparateXYZ')
    L.new(D, sep.inputs[0])

    def grad(st):
        g = N.new('ShaderNodeValToRGB')
        L.new(sep.outputs[2], g.inputs[0])
        while len(g.color_ramp.elements) < len(st):
            g.color_ramp.elements.new(0.5)
        for e, (p, c) in zip(g.color_ramp.elements, st):
            e.position, e.color = p, srgb(c)
        return g.outputs[0]
    col = grad(stops)
    if sun_glow:
        dr, gc, size, power = sun_glow[:4]
        cc_ = sun_glow[4] if len(sun_glow) > 4 else (2.2, 1.8, 1.2)
        d = N.new('ShaderNodeVectorMath')
        d.operation = 'DOT_PRODUCT'
        L.new(D, d.inputs[0])
        d.inputs[1].default_value = tuple(unit(dr))
        g = math_('POWER', math_('MAXIMUM', d.outputs['Value'], 0.0), size)
        col = mix(math_('MINIMUM', math_('MULTIPLY', g, power), 1.0), col, srgb(gc))
        core = math_('POWER', math_('MAXIMUM', d.outputs['Value'], 0.0), size * 28)
        col = mix(math_('MINIMUM', math_('MULTIPLY', core, 1.0), 1.0), col, (*cc_, 1))
    if cloud:
        a = math_('ADD', sep.outputs[2], cloud.get('flat', 0.12))
        cb = N.new('ShaderNodeCombineXYZ')
        L.new(math_('DIVIDE', sep.outputs[0], a), cb.inputs[0])
        L.new(math_('DIVIDE', sep.outputs[1], a), cb.inputs[1])
        cb.inputs[2].default_value = cloud.get('seed', 0.0)
        ns = N.new('ShaderNodeTexNoise')
        ns.inputs['Scale'].default_value = cloud.get('scale', 0.7)
        ns.inputs['Detail'].default_value, ns.inputs['Roughness'].default_value, ns.inputs['Distortion'].default_value = 7, 0.56, 0.35
        L.new(cb.outputs[0], ns.inputs['Vector'])
        f = math_('MULTIPLY', rng(ns.outputs[0], cloud['lo'], cloud['hi']), rng(sep.outputs[2], *cloud.get('fade', (0.01, 0.14))))
        cc = mix(rng(ns.outputs[0], cloud['lo'], cloud['hi'] + 0.14), srgb(cloud['bright']), srgb(cloud['shade']))
        col = mix(math_('MULTIPLY', f, cloud.get('amount', 0.8)), col, cc)
    if stars:
        v = N.new('ShaderNodeTexVoronoi')
        v.inputs['Scale'].default_value = star_scale
        L.new(D, v.inputs['Vector'])
        s = rng(v.outputs['Distance'], star_size, star_size * 0.35)
        wn = N.new('ShaderNodeSeparateColor')
        L.new(v.outputs['Color'], wn.inputs[0])
        s = math_('MULTIPLY', math_('MULTIPLY', s, rng(wn.outputs[0], 0.72, 1.0)), rng(sep.outputs[2], 0.05, 0.3))
        col = mix(math_('MULTIPLY', s, stars), col, (1, 0.96, 0.88, 1), 'ADD')
    b1, b2 = N.new('ShaderNodeBackground'), N.new('ShaderNodeBackground')
    b2.inputs[1].default_value = cam
    L.new(col, b2.inputs[0])
    if nishita:
        el, az, st = nishita
        nd = N.new('ShaderNodeTexSky')
        nd.sky_type, nd.sun_disc = 'MULTIPLE_SCATTERING', False
        nd.sun_elevation, nd.sun_rotation = el, az
        nd.aerosol_density, nd.ozone_density = 1.6, 1.6
        L.new(nd.outputs[0], b1.inputs[0])
        b1.inputs[1].default_value = st
    else:
        L.new(grad(light_stops or stops), b1.inputs[0])
        b1.inputs[1].default_value = light
    lp, ms = N.new('ShaderNodeLightPath'), N.new('ShaderNodeMixShader')
    vis = math_('MAXIMUM', lp.outputs['Is Camera Ray'], lp.outputs['Is Glossy Ray'])       # reflections show the painted sky too
    L.new(vis, ms.inputs[0]); L.new(b1.outputs[0], ms.inputs[1]); L.new(b2.outputs[0], ms.inputs[2])
    L.new(ms.outputs[0], out.inputs[0])
    w.cycles.sampling_method = 'MANUAL'
    w.cycles.sample_map_resolution = 512
    return w


def sun_from(direction, power, col, angle=1.0, name='Sun'):
    """Sun shining from a direction (vector towards the sun)."""
    li = bpy.data.lights.new(name, 'SUN')
    li.energy, li.color, li.angle = power, col, math.radians(angle)
    ob = bpy.data.objects.new(name, li)
    d = Vector([float(x) for x in unit(direction)])
    ob.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    ob.location = d * 60
    group('Sunlight').objects.link(ob)
    return ob


def camera(name, loc, target, lens, shift=(0, 0), level=False, fstop=None, focus=None):
    cd = bpy.data.cameras.new(name)
    ob = bpy.data.objects.new(name, cd)
    ob.location = loc
    v = Vector(target) - Vector(loc)
    if level:
        v.z = 0
    ob.rotation_euler = v.to_track_quat('-Z', 'Y').to_euler()
    cd.lens, cd.shift_x, cd.shift_y = lens, *shift
    cd.clip_start, cd.clip_end = 0.05, 4000
    if fstop:
        cd.dof.use_dof = True
        cd.dof.aperture_fstop, cd.dof.focus_distance = fstop, focus
    group('Cameras').objects.link(ob)
    return ob


def settings(sc, exposure=0.0, look='AgX - Medium High Contrast', W=2000, H_=1333, volume=False):
    r, c = sc.render, sc.cycles
    r.engine = 'CYCLES'
    c.samples, c.preview_samples = 128, 32
    c.use_adaptive_sampling, c.adaptive_threshold = True, 0.02
    c.use_denoising, c.denoiser = True, 'OPENIMAGEDENOISE'
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces = 8, 3, 4, 4, 20
    c.volume_bounces = 0
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect = 5
    c.blur_glossy = 0.5
    c.use_light_tree = True
    r.compositor_device = 'CPU'
    c.sampling_pattern = 'TABULATED_SOBOL'
    quiet_lights()
    for o in bpy.data.objects:                       # the lamp shapes are what should mirror in water, not the bare light sources
        if o.type == 'LIGHT' and o.data.type == 'POINT':
            o.visible_glossy = False
    r.resolution_x, r.resolution_y = W, H_
    r.image_settings.file_format = 'PNG'
    r.filepath = '//render_'
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = look
    sc.view_settings.exposure = exposure
    sc.unit_settings.system = 'METRIC'


def finish(sc, haze=None, near=20.0, far=200.0, power=1.0, top=0.85, bloom=0.12, threshold=1.1, size=0.5, sat=1.05, falloff='QUADRATIC'):
    """Compositor: distance haze (from the mist pass) and a soft bloom."""
    ng = bpy.data.node_groups.new('Finish ' + sc.name, 'CompositorNodeTree')
    ng.interface.new_socket('Image', in_out='OUTPUT', socket_type='NodeSocketColor')
    N, L = ng.nodes, ng.links
    rl = N.new('CompositorNodeRLayers')
    rl.scene = sc
    img = rl.outputs['Image']
    if haze:
        vl = sc.view_layers[0]
        vl.use_pass_mist = vl.use_pass_z = True
        ms = sc.world.mist_settings
        ms.start, ms.depth, ms.falloff = near, far - near, falloff
        lt = N.new('ShaderNodeMath')                      # leave the open sky alone
        lt.operation = 'LESS_THAN'
        L.new(rl.outputs['Depth'], lt.inputs[0])
        lt.inputs[1].default_value = 1500.0
        mu = N.new('ShaderNodeMath')
        mu.operation = 'MULTIPLY'
        dn = N.new('CompositorNodeDenoise')               # the haze mask has its own noise at leaf edges and in mist
        dn.inputs['HDR'].default_value = False
        L.new(rl.outputs['Mist'], dn.inputs['Image'])
        d2 = N.new('CompositorNodeDenoise')
        d2.inputs['HDR'].default_value = False
        L.new(lt.outputs[0], d2.inputs['Image'])
        L.new(dn.outputs['Image'], mu.inputs[0]); L.new(d2.outputs['Image'], mu.inputs[1])
        mt = N.new('ShaderNodeMath')
        mt.operation = 'MULTIPLY'
        L.new(mu.outputs[0], mt.inputs[0]); mt.inputs[1].default_value = top
        mx = N.new('ShaderNodeMix')
        mx.data_type = 'RGBA'
        ids = {q.identifier: q for q in mx.inputs}
        L.new(mt.outputs[0], ids['Factor_Float']); L.new(img, ids['A_Color'])
        c = srgb(haze)
        ids['B_Color'].default_value = (c[0] * power, c[1] * power, c[2] * power, 1)
        img = [q for q in mx.outputs if q.identifier == 'Result_Color'][0]
    gl = N.new('CompositorNodeGlare')
    for k, v in (('Type', 'Bloom'), ('Quality', 'High'), ('Threshold', threshold), ('Smoothness', 0.4), ('Strength', bloom), ('Size', size), ('Maximum', 12.0), ('Clamp', True)):
        gl.inputs[k].default_value = v
    L.new(img, gl.inputs['Image'])
    hs = N.new('CompositorNodeHueSat')
    hs.inputs['Saturation'].default_value = sat
    L.new(gl.outputs['Image'], hs.inputs['Image'])
    go = N.new('NodeGroupOutput')
    L.new(hs.outputs['Image'], go.inputs['Image'])
    for i, n in enumerate(N):
        n.location = (i * 220, 0)
    sc.compositing_node_group = ng
    return ng


def lotus(m, centre='Petal Yellow'):
    """Open water lily of radius 1 with four rings of cupped petals."""
    from growth import L_PETAL, leaves

    def f(mb):
        P, D, N, Z = [], [], [], []
        for q, (n, ph, l) in enumerate(((9, 0.20, 1.0), (8, 0.52, 0.92), (7, 0.90, 0.74), (5, 1.22, 0.52))):
            for k in range(n):
                a = TAU * (k + 0.5 * (q % 2)) / n + 0.3 * q
                c, s_ = math.cos(a), math.sin(a)
                P.append((0.05 * c, 0.05 * s_, 0.02 * q))
                D.append((math.cos(ph) * c, math.cos(ph) * s_, math.sin(ph)))
                N.append((-math.sin(ph) * c, -math.sin(ph) * s_, math.cos(ph)))
                Z.append(l)
        leaves(mb, L_PETAL, np.array(P), np.array(D), np.array(N), np.array(Z), m, np.linspace(0, 1, len(Z)), wide=1.15)
        sphere(mb, (0, 0, 0.14), 0.13, mat(centre), 10, 7, scale=(1, 1, 0.8))
    return f


# --------------------------------------------------------------------------
# placing whole groups
# --------------------------------------------------------------------------
def placed(M, fn, *a, **k):
    """Build something in its own local space, then move everything it made."""
    flush()
    before = set(bpy.data.objects)
    r = fn(*a, **k)
    flush()
    new = [o for o in bpy.data.objects if o not in before]
    for o in new:
        o.matrix_world = M @ o.matrix_basis
    return new if r is None else r


def copy_group(obs, M0, M1, lights=True):
    """Linked copy of a placed group at another position."""
    R = M1 @ M0.inverted()
    for o in obs:
        if o.type == 'LIGHT' and not lights:
            continue
        c = o.copy()
        c.matrix_world = R @ o.matrix_basis
        o.users_collection[0].objects.link(c)


def save(path, sc, readme):
    bpy.data.texts.new('READ ME').write(readme)
    for f in list(bpy.data.fonts):
        bpy.data.fonts.remove(f)
    for s in bpy.data.scenes:
        s.cycles.device = 'GPU'
    for scr in bpy.data.screens:
        for a in scr.areas:
            for sp in a.spaces:
                if sp.type == 'VIEW_3D':
                    sp.clip_end = 4000
                    sp.shading.type, sp.shading.color_type = 'SOLID', 'MATERIAL'
                    sp.shading.show_cavity = sp.shading.show_shadows = True
                    sp.overlay.show_floor = sp.overlay.show_axis_x = sp.overlay.show_axis_y = False
                    sp.overlay.show_extras = sp.overlay.show_relationship_lines = False
                    if sp.region_3d:
                        sp.region_3d.view_perspective = 'CAMERA'
    bpy.ops.wm.save_as_mainfile(filepath=path, compress=True)
    print('SAVED', path, '%.1f MB' % (os.path.getsize(path) / 1e6), 'objects', len(bpy.data.objects), 'faces', sum(len(m.polygons) for m in bpy.data.meshes))
