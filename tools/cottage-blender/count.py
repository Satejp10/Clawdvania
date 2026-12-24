"""Triangles per part of the scene, counting every copy."""
import sys, collections, bpy
bpy.ops.wm.open_mainfile(filepath=sys.argv[1])
tri = {me.name: sum(len(p.vertices) - 2 for p in me.polygons) for me in bpy.data.meshes}
def path(c, par):
    out = [c.name]
    while c.name in par: c = par[c.name]; out.append(c.name)
    return '/'.join(out[::-1])
par = {k.name: c for c in bpy.data.collections for k in c.children}
keep = {'Casts Shadows', 'Lit Through Leaves', 'Crowns', 'Valley Lit'}
G, U = collections.Counter(), collections.defaultdict(set)
for o in bpy.data.objects:
    if o.type != 'MESH': continue
    c = [c for c in o.users_collection if c.name not in keep][0]
    G[path(c, par)] += tri[o.data.name]; U[path(c, par)].add(o.data.name)
for k, v in sorted(G.items(), key=lambda t: -t[1]): print('%-34s %10d  distinct %8d' % (k, v, sum(tri[m] for m in U[k])))
print('total', sum(G.values()), 'distinct', sum(tri.values()), 'lights', sum(o.type == 'LIGHT' for o in bpy.data.objects))
