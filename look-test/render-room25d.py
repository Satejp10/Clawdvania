#!/usr/bin/env python3
"""Renders the 2.5D room (look-test/room-25d.html) to video and stills with real OpenGL.

The page's engine runs in Node (look-test/render-room25d.js) with a scripted player and hands
over its meshes, its GLSL ES 3.00 shaders and each frame's uniforms; this script draws them the
same way the page does: shadow map, scene, one post pass. With no GPU it runs on Mesa's software
rasterizer (llvmpipe), so it needs an X display: run it under xvfb-run.

  pip install moderngl numpy pillow       (once)
  xvfb-run -a python3 look-test/render-room25d.py video auto          -> auto.mp4 and stills
  xvfb-run -a python3 look-test/render-room25d.py stills dusk 2,5     -> dusk-2.0.jpg ...
  PAGE=grove-25d.html ...                                               -> the grove trial, into review/grove-25d/

Output goes to .claude/context/review/room-25d/ unless OUT is set.
"""
import base64, json, os, subprocess, sys, time
import numpy as np
import moderngl
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
PAGE = os.environ.get('PAGE', 'room-25d.html')
OUT = os.environ.get('OUT') or os.path.join(ROOT, '.claude/context/review', PAGE.replace('.html', ''))
W, H, FPS = int(os.environ.get('W', 1280)), int(os.environ.get('H', 720)), int(os.environ.get('FPS', 30))
STILLS = [1.0, 3.0, 4.3, 5.6, 7.2, 9.0, 10.4]
INT_TYPES = {0x1404, 0x8B53, 0x8B54, 0x8B55, 0x8B5E, 0x8B60}


def arr(s, dt):
    return np.frombuffer(base64.b64decode(s), dt)


class Renderer:
    def __init__(self, head):
        ctx = self.ctx = moderngl.create_standalone_context(require=430)
        self.progs = {k: ctx.program(vertex_shader=v['vs'], fragment_shader=v['fs']) for k, v in head['shaders'].items()}
        self.draws, self.sdraws = head['draws'], head['shadowDraws']
        self.static = {k: self.buf(v) for k, v in head['meshes'].items()}
        self.empty = {k: ctx.vertex_array(p, []) for k, p in self.progs.items()}
        S = head['shadowSize']
        self.sdepth = ctx.depth_texture((S, S)); self.sdepth.compare_func = ''
        self.sdepth.filter = (moderngl.NEAREST, moderngl.NEAREST)
        self.sfbo = ctx.framebuffer(depth_attachment=self.sdepth)
        self.color = ctx.texture((W, H), 4); self.color.filter = (moderngl.LINEAR, moderngl.LINEAR)
        self.color.repeat_x = self.color.repeat_y = False
        self.sdep = ctx.depth_texture((W, H)); self.sdep.compare_func = ''
        self.sdep.filter = (moderngl.NEAREST, moderngl.NEAREST)
        self.scene = ctx.framebuffer([self.color], self.sdep)
        self.final_tex = ctx.texture((W, H), 4)
        self.final = ctx.framebuffer([self.final_tex])

    def buf(self, m):
        v, i = arr(m['v'], 'f4'), arr(m['i'], 'u4')
        if len(i) == 0:
            return None
        return (self.ctx.buffer(v.tobytes()), self.ctx.buffer(i.tobytes()), len(i))

    def vao(self, prog, res, attrs):
        vbo, ibo, n = res
        fmt = {'aP': '3f', 'aN': '3f', 'aC': '3f', 'aM': '2f'}
        names = [a for a in ['aP', 'aN', 'aC', 'aM'] if a in attrs]
        layout = ' '.join(fmt[a] if a in names else {'aP': '12x', 'aN': '12x', 'aC': '12x', 'aM': '8x'}[a] for a in ['aP', 'aN', 'aC', 'aM'])
        return self.ctx.vertex_array(prog, [(vbo, layout, *names)], ibo, index_element_size=4), n

    def set_uniforms(self, prog, u):
        for name in prog:
            mem = prog[name]
            if not isinstance(mem, moderngl.Uniform) or name not in u:
                continue
            n = mem.array_length * mem.dimension
            a = np.zeros(n, dtype='i4' if mem.gl_type in INT_TYPES else 'f4')
            flat = np.ravel(np.array(u[name], dtype='f8'))[:n]
            a[:len(flat)] = flat
            mem.write(a.tobytes())

    def draw_mesh(self, prog, res):
        attrs = [n for n in prog if isinstance(prog[n], moderngl.Attribute)]
        va, n = self.vao(prog, res, attrs)
        va.render(moderngl.TRIANGLES, vertices=n)
        va.release()

    def render(self, f):
        ctx = self.ctx
        dyn = {k: self.buf(v) for k, v in f['dyn'].items()}
        mesh = lambda d: self.static.get(d['mesh']) if 'mesh' in d else dyn.get(d['dyn'])
        # shadow pass
        self.sfbo.use(); self.sfbo.clear(depth=1.0)
        ctx.enable(moderngl.DEPTH_TEST); ctx.disable(moderngl.CULL_FACE | moderngl.BLEND)
        sp = self.progs['shadow']; self.set_uniforms(sp, f['shadow'])
        for d in self.sdraws:
            r = mesh(d)
            if r: self.draw_mesh(sp, r)
        # scene
        self.scene.use(); self.scene.clear(0, 0, 0, 1, depth=1.0)
        self.sdepth.use(2)
        u = dict(f['scene']); u['uShadow'] = 2
        for d in self.draws:
            prog = self.progs[d['prog']]
            self.set_uniforms(prog, u)
            if d.get('blend') == 'add':
                ctx.enable(moderngl.BLEND); ctx.blend_func = (moderngl.ONE, moderngl.ONE)
            else:
                ctx.disable(moderngl.BLEND)
            if d.get('depthTest') is False: ctx.disable(moderngl.DEPTH_TEST)
            else: ctx.enable(moderngl.DEPTH_TEST)
            self.scene.depth_mask = d.get('depthWrite', True)
            if 'count' in d:
                self.empty[d['prog']].render(moderngl.TRIANGLES, vertices=d['count']); continue
            r = mesh(d)
            if r: self.draw_mesh(prog, r)
        self.scene.depth_mask = True
        ctx.disable(moderngl.BLEND); ctx.disable(moderngl.DEPTH_TEST)
        # post
        self.final.use()
        for p in f['post']:
            prog = self.progs[p['prog']]
            self.color.use(0); self.sdep.use(1)
            pu = dict(p['u']); pu['uTex'] = 0; pu['uDepth'] = 1
            self.set_uniforms(prog, pu)
            self.empty[p['prog']].render(moderngl.TRIANGLES, vertices=3)
        for r in dyn.values():
            if r: r[0].release(); r[1].release()
        img = np.frombuffer(self.final.read(components=3), np.uint8).reshape(H, W, 3)
        return np.ascontiguousarray(img[::-1])


def frames(look, times=None):
    cmd = ['node', os.path.join(HERE, 'render-room25d.js'), look, str(FPS), str(W), str(H)]
    if times:
        cmd.append(','.join(str(t) for t in times))
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=1 << 20)
    yield json.loads(p.stdout.readline())
    for line in p.stdout:
        yield json.loads(line)
    p.wait()


def stills(look, times):
    g = frames(look, times)
    r = Renderer(next(g))
    for f in g:
        path = os.path.join(OUT, f'{look}-{f["t"]:.1f}.jpg')
        Image.fromarray(r.render(f)).save(path, quality=90)
        print(path, f'x={f["x"]:.1f}')


def video(look):
    path = os.path.join(OUT, f'{look}.mp4')
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
    g = frames(look)
    r = Renderer(next(g))
    t0, n = time.time(), 0
    for f in g:
        img = r.render(f)
        ff.stdin.write(img.tobytes()); n += 1
        for s in STILLS:
            if abs(f['t'] - s) < 0.5 / FPS:
                Image.fromarray(img).save(os.path.join(OUT, f'{look}-{s:.1f}.jpg'), quality=90)
    ff.stdin.close(); ff.wait()
    print(f'{path}: {n} frames, {(time.time() - t0) / max(n, 1) * 1000:.0f} ms a frame')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'video'
    if cmd == 'stills':
        stills(sys.argv[2], [float(x) for x in sys.argv[3].split(',')])
    else:
        video(sys.argv[2] if len(sys.argv) > 2 else 'auto')
