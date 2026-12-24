"""Test and final renders. usage: shot.py file.blend out_prefix W H spp view [view ...]
A view is a camera number, or x,y,z,tx,ty,tz,lens. Options: crop=x0,y0,x1,y1  scene=Name  final=1  exp=0.3"""
import sys, time
import bpy
from mathutils import Vector
f, pre, W, H, spp = sys.argv[1:6]
rest = sys.argv[6:]
kv = dict(a.split('=', 1) for a in rest if '=' in a)
views = [a for a in rest if '=' not in a]
bpy.ops.wm.open_mainfile(filepath=f)
sc = bpy.data.scenes[kv['scene']] if 'scene' in kv else bpy.context.scene
for w in bpy.context.window_manager.windows:
    w.scene = sc
r = sc.render
r.resolution_x, r.resolution_y, r.resolution_percentage = int(W), int(H), 100
sc.cycles.device = 'CPU'
sc.cycles.samples = int(spp)
sc.cycles.adaptive_threshold = 0.02 if 'final' in kv else 0.08
if 'exp' in kv:
    sc.view_settings.exposure = float(kv['exp'])
if 'crop' in kv:
    r.use_border = r.use_crop_to_border = True
    r.border_min_x, r.border_min_y, r.border_max_x, r.border_max_y = [float(q) for q in kv['crop'].split(',')]
if 'pat' in kv:
    sc.cycles.sampling_pattern = kv['pat']
if 'sun' in kv:
    for l in bpy.data.lights:
        if l.type == 'SUN':
            l.energy = float(kv['sun'])
if 'sky' in kv:
    for n in sc.world.node_tree.nodes:
        if n.type == 'BACKGROUND' and n.inputs[0].links and n.inputs[0].links[0].from_node.type == 'TEX_SKY':
            n.inputs[1].default_value = float(kv['sky'])
last = [0.0]


def st(*a):
    if time.time() - last[0] > 45:
        last[0] = time.time()
        print('  ..', str(a[0]).split('|')[-1].strip()[:80], flush=True)


bpy.app.handlers.render_stats.append(st)
cd = bpy.data.cameras.new('tmp'); tmp = bpy.data.objects.new('tmp', cd); sc.collection.objects.link(tmp)
cd.clip_end, cd.clip_start = 4000, 0.05
for n in views:
    hit = [o for o in bpy.data.objects if o.type == 'CAMERA' and o.name.startswith('Cam ' + n)] if n.isdigit() else []
    if hit:
        sc.camera = hit[0]
    else:
        v = [float(q) for q in n.split(',')]
        tmp.location = v[:3]
        tmp.rotation_euler = (Vector(v[3:6]) - Vector(v[:3])).to_track_quat('-Z', 'Y').to_euler()
        cd.lens = v[6]
        sc.camera = tmp
    r.filepath = pre + (n if n.isdigit() else 'v' + n.split(',')[0]) + '.png'
    sc.update_tag(); sc.view_layers[0].update()
    t = time.time()
    bpy.ops.render.render(write_still=True, scene=sc.name)
    print('SHOT', n, '%.0fs' % (time.time() - t), flush=True)
