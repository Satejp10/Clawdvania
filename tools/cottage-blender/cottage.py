"""Clawdvania: the cottage and its garden. usage: cottage.py out.blend [blue|dusk]"""
import time
from base import *
import house
import garden

EYE = (-1.7, -15.2, 3.7)                   # the game's camera, a little lower
AIM = (-1.15, 1.2, 3.12)
LENS = 29.4                                # the game's 38 degrees


def main(out, look='blue'):
    dusk = look == 'dusk'
    sc = start('Cottage ' + ('dusk' if dusk else 'blue hour'))
    materials(dusk)
    if dusk:
        gl = [(0.0, '#2a1a1c'), (0.45, '#4a3034'), (0.55, '#e09a6a'), (0.7, '#8a5a78'), (1.0, '#3a2a52')]
    else:
        gl = [(0.0, '#081226'), (0.45, '#10233f'), (0.55, '#3f7fb8'), (0.7, '#1c3f78'), (1.0, '#0a173a')]
    sheen_glass('Glass', gl, refl=0.55)
    sheen_glass('Jar Glass', [(0.0, '#0a1420'), (0.5, '#5c96c0'), (1.0, '#b8dcf4')], refl=1.0)
    az, el = math.radians(-18.0), math.radians(3.5 if not dusk else 3.0)
    md = np.array([math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el)])
    keep = {}
    top = None
    for name, f in (('ground', garden.ground), ('house', house.build), ('trees', garden.trees), ('rocks', garden.bank_rocks), ('bank', garden.bank_life), ('grass', garden.grass_all), ('fence', garden.fence), ('gate', garden.gate), ('pond', garden.pond), ('things', garden.things),
                    ('hangings', lambda: garden.hangings(keep['trees'])), ('valley', lambda: garden.valley(EYE)), ('air', lambda: garden.air(EYE, md, 3.3 if not dusk else 2.6, keep['house'][1])), ('foreground', garden.foreground)):
        t = time.time()
        keep[name] = f()
        flush()
        print('%-12s %5.1fs %6d objects' % (name, time.time() - t, len(bpy.data.objects)), flush=True)
    garden.stone_lantern(-9.0, 3.55, 0.95)
    flush()
    lights = group('Lights/Rooms')
    warm = (1.0, 0.60, 0.27)
    point_light(lights, (house.DX, 4.2, 1.72), 75, warm, 0.12, name='Room Lamp')
    point_light(lights, (2.2, 4.9, 0.45), 22, (1.0, 0.42, 0.14), 0.15, name='Hearth')
    point_light(lights, (-2.0, 3.9, 1.45), 16, warm, 0.10, name='Table Jar')
    point_light(lights, (house.DX - 0.1, 2.85, 3.55), 9, warm, 0.08, name='Attic Jar')
    for x in (-2.02, 1.86):                                     # what the windows throw onto the grass
        area_light(lights, look_M((x, 2.52, 1.40), (0, 1, 0.55)), 0.75, 0.75, 34, (1.0, 0.58, 0.26), 'Window Light', math.radians(130))
    area_light(lights, look_M((house.DX, 2.45, 1.35), (0, 1, 0.42)), 1.1, 0.7, 85, (1.0, 0.56, 0.24), 'Door Light', math.radians(120))
    point_light(lights, (house.DX - 0.5, 1.7, 1.25), 9, (1.0, 0.62, 0.32), 0.25, name='Door Front')
    if dusk:
        sc.world = sky('Dusk', [(0.0, '#ffcf8a'), (0.045, '#ffb070'), (0.10, '#f58d72'), (0.18, '#d66c8e'), (0.33, '#8f569e'), (0.6, '#4f3f86'), (1.0, '#2a2558')], light=1.15, cam=0.92,
                       light_stops=[(0.0, '#d98a62'), (0.3, '#b0709a'), (1.0, '#5f529a')], stars=0.25, star_scale=70, star_size=0.07, sun_glow=(md, '#ffdf8a', 20.0, 0.85, (2.6, 2.0, 1.1)),
                       cloud=dict(lo=0.42, hi=0.76, scale=1.0, amount=0.55, bright='#ffb08a', shade='#b0567f', seed=4.0, fade=(0.06, 0.24)))
        rig = dict(moon=(5.5, (1.0, 0.60, 0.28)), through=(5.5, (1.0, 0.62, 0.26)), leaves=(6.0, (1.0, 0.66, 0.26)), valley=(1.8, (1.0, 0.60, 0.46)), glow=(1.5, (0.86, 0.56, 0.86)))
    else:
        sc.world = sky('Blue hour', [(0.0, '#7fd0f2'), (0.05, '#5fb4ea'), (0.14, '#3a86d6'), (0.28, '#2358b2'), (0.5, '#12327e'), (1.0, '#0a1a4c')], light=1.35, cam=0.80,
                       light_stops=[(0.0, '#2c5f94'), (0.3, '#274f96'), (1.0, '#182f6e')], stars=1.6, star_scale=70, star_size=0.085, sun_glow=(md, '#7fd8ff', 16.0, 0.74, (1.0, 1.75, 2.3)),
                       cloud=dict(lo=0.42, hi=0.76, scale=1.1, amount=0.5, bright='#79bdf0', shade='#27589c', seed=2.0, fade=(0.06, 0.24)))
        rig = dict(moon=(3.2, (0.50, 0.76, 1.0)), through=(3.6, (0.46, 0.80, 1.0)), leaves=(5.5, (0.42, 0.86, 1.0)), valley=(1.4, (0.45, 0.78, 1.0)), glow=(1.8, (0.32, 0.62, 1.0)))

    def pick(name, test):
        c = bpy.data.collections.new(name)
        for ob in bpy.data.objects:
            if ob.type == 'MESH' and test({c_.name for c_ in ob.users_collection}):
                c.objects.link(ob)
        return c
    far = {'Valley', 'Woods'}
    sun_from((-0.42, 0.68, 0.60), *rig['moon'], 1.6, 'Key Light')
    # the tree crowns would put the whole garden in shade, so a second key passes through them
    thr = sun_from((-0.42, 0.68, 0.46), *rig['through'], 2.5, 'Key Through Leaves')
    thr.light_linking.blocker_collection = pick('Casts Shadows', lambda n: n & {'Roof', 'Walls', 'Chimney', 'Land', 'Old Tree', 'Garden Trees', 'Gate', 'Fence', 'Stone Lantern'})
    thr.light_linking.receiver_collection = pick('Lit Through Leaves', lambda n: not n & (far | {'Foliage'}))
    sun_from((-0.55, 0.62, 0.40), *rig['leaves'], 6.0, 'Rim On Leaves').light_linking.receiver_collection = pick('Crowns', lambda n: 'Foliage' in n)
    sun_from((-0.80, -0.10, 0.50), *rig['valley'], 8.0, 'Valley Light').light_linking.receiver_collection = pick('Valley Lit', lambda n: n & far)
    sun_from((-0.62, -0.50, 0.75), *rig['glow'], 12.0, 'Sky Glow')          # gives shape to the side that faces the viewer
    sc.camera = camera('Cam 1 Garden', EYE, AIM, LENS, fstop=0.45, focus=19.0)
    camera('Cam 2 Game view', (-1.4, -16.5, 5.0), (-1.0, 1.2, 2.05), LENS)
    camera('Cam 3 Door', (-3.4, -5.6, 1.9), (0.1, 3.2, 1.75), 34, fstop=0.8, focus=9.0)
    settings(sc, exposure=0.60 if not dusk else 0.35, look='AgX - Medium High Contrast', W=2560, H_=1440)
    if dusk:
        finish(sc, haze='#f59a86', near=20, far=240, power=0.75, top=0.90, bloom=0.30, threshold=1.0, size=0.6, sat=1.16)
    else:
        finish(sc, haze='#3f93e6', near=20, far=240, power=0.72, top=0.90, bloom=0.36, threshold=0.9, size=0.6, sat=1.25)
    save(out, sc, README)


README = """CLAWDVANIA: THE COTTAGE AND ITS GARDEN

A picture to design from, not a model for the game as it stands. The layout is the game's: the walk along the front, the ledge on the left,
the stone lantern, the fence, the door, the gate to the back path on the right. 1 unit = 1 tile; X = the game's x - 290, Z = the game's y - 10.
Cameras are in the collection "Cameras" (2 is the game's own camera). F12 renders with Cycles. Everything is procedural: no image or font files.
"""

if __name__ == '__main__':
    main(os.path.abspath(sys.argv[1]), sys.argv[2] if len(sys.argv) > 2 else 'blue')
