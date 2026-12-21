#!/usr/bin/env python3
"""Renders the 2.5D trial (look-test/25d.html) to video and stills with real OpenGL.

The page's engine runs in Node (look-test/render-25d.js) and hands over its meshes, its
GLSL ES 3.00 shaders and each frame's uniforms; this script compiles those same shaders and
draws them. With no GPU it runs on Mesa's software rasterizer (llvmpipe), so it needs an X
display: run it under xvfb-run.

  pip install moderngl numpy pillow       (once)
  xvfb-run -a python3 look-test/render-25d.py all            -> A, N, O, T videos, stills, compare.jpg, grid.mp4
  xvfb-run -a python3 look-test/render-25d.py video A        -> A.mp4 and its stills
  xvfb-run -a python3 look-test/render-25d.py stills A 2,5   -> A-2.0.jpg ...

Output goes to .claude/context/review/look-test-25d/ unless OUT is set.
"""
import base64, json, os, subprocess, sys, time
import numpy as np
import moderngl
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.environ.get('OUT') or os.path.join(ROOT, '.claude/context/review/look-test-25d')
W, H, FPS = 1152, 648, 30
STILLS = [2.0, 5.0, 7.5]
NAMES = {'A': 'Painted dusk', 'N': 'Blue hour', 'O': 'Thick oil', 'T': 'Toon outline'}
INT_TYPES = {0x1404, 0x8B53, 0x8B54, 0x8B55, 0x8B5E, 0x8B60}   # int, ivec2-4, sampler2D, samplerCube


def arr(s, dt):
    return np.frombuffer(base64.b64decode(s), dt)


class Renderer:
    def __init__(self, head):
        ctx = self.ctx = moderngl.create_standalone_context(require=430)
        self.progs = {k: ctx.program(vertex_shader=v['vs'], fragment_shader=v['fs']) for k, v in head['shaders'].items()}
        self.draws = head['draws']
        self.static = {k: self.vao_for(v, None) for k, v in head['meshes'].items()}
        self.empty = {k: ctx.vertex_array(p, []) for k, p in self.progs.items()}
        self.color = ctx.texture((W, H), 4)
        self.depth = ctx.depth_texture((W, H))
        self.depth.compare_func = ''
        self.depth.filter = (moderngl.NEAREST, moderngl.NEAREST)
        self.scene = ctx.framebuffer([self.color], self.depth)
        self.pp = [ctx.texture((W, H), 4) for _ in range(2)]
        self.ppf = [ctx.framebuffer([t]) for t in self.pp]
        self.final_tex = ctx.texture((W, H), 4)
        self.final = ctx.framebuffer([self.final_tex])
        for t in [self.color] + self.pp + [self.final_tex]:
            t.repeat_x = t.repeat_y = False

    def vao_for(self, m, prog_name):
        v, i = arr(m['v'], 'f4'), arr(m['i'], 'u4')
        if len(i) == 0:
            return None
        vbo, ibo = self.ctx.buffer(v.tobytes()), self.ctx.buffer(i.tobytes())
        return (vbo, ibo, len(i))

    def vao(self, prog, res):
        vbo, ibo, n = res
        return self.ctx.vertex_array(prog, [(vbo, '3f 3f 4f', 'aP', 'aN', 'aM')], ibo, index_element_size=4), n

    def set_uniforms(self, prog, u):
        for name in prog:
            mem = prog[name]
            if not isinstance(mem, moderngl.Uniform) or name not in u:
                continue
            val = u[name]
            n = mem.array_length * mem.dimension
            a = np.zeros(n, dtype='i4' if mem.gl_type in INT_TYPES else 'f4')
            flat = np.ravel(np.array(val, dtype='f8'))[:n]
            a[:len(flat)] = flat
            mem.write(a.tobytes())

    def render(self, f):
        ctx = self.ctx
        self.scene.use()
        ctx.clear(0, 0, 0, 1, depth=1.0)
        ctx.enable(moderngl.DEPTH_TEST)
        ctx.disable(moderngl.CULL_FACE)
        temp = []
        for d in self.draws:
            prog = self.progs[d['prog']]
            self.set_uniforms(prog, f['scene'])
            if d.get('blend') == 'alpha':
                ctx.enable(moderngl.BLEND); ctx.blend_func = (moderngl.ONE, moderngl.ONE_MINUS_SRC_ALPHA)
            elif d.get('blend') == 'add':
                ctx.enable(moderngl.BLEND); ctx.blend_func = (moderngl.ONE, moderngl.ONE)
            else:
                ctx.disable(moderngl.BLEND)
            self.scene.depth_mask = d.get('depthWrite', True)
            if 'count' in d:
                self.empty[d['prog']].render(moderngl.TRIANGLES, vertices=d['count'])
                continue
            res = self.static.get(d['mesh']) if 'mesh' in d else self.vao_for(f['dyn'][d['dyn']], None)
            if res is None:
                continue
            if 'dyn' in d:
                temp.append(res)
            va, n = self.vao(prog, res)
            va.render(moderngl.TRIANGLES, vertices=n)
            va.release()
        self.scene.depth_mask = True
        ctx.disable(moderngl.BLEND)
        ctx.disable(moderngl.DEPTH_TEST)
        src = self.color
        for k, p in enumerate(f['post']):
            last = k == len(f['post']) - 1
            target = self.final if last else self.ppf[k % 2]
            target.use()
            prog = self.progs[p['prog']]
            src.use(0); self.depth.use(1)
            u = dict(p['u']); u['uTex'] = 0; u['uDepth'] = 1
            self.set_uniforms(prog, u)
            self.empty[p['prog']].render(moderngl.TRIANGLES, vertices=3)
            src = None if last else self.pp[k % 2]
        for vbo, ibo, _ in temp:
            vbo.release(); ibo.release()
        img = np.frombuffer(self.final.read(components=3), np.uint8).reshape(H, W, 3)
        return np.ascontiguousarray(img[::-1])


def frames(look, times=None):
    cmd = ['node', os.path.join(HERE, 'render-25d.js'), look, str(FPS), str(W), str(H)]
    if times:
        cmd.append(','.join(str(t) for t in times))
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=1 << 20)
    head = json.loads(p.stdout.readline())
    yield head
    for line in p.stdout:
        yield json.loads(line)
    p.wait()


def stills(look, times):
    g = frames(look, times)
    r = Renderer(next(g))
    for f in g:
        path = os.path.join(OUT, f'{look}-{f["t"]:.1f}.jpg')
        Image.fromarray(r.render(f)).save(path, quality=90)
        print(path)


def video(look):
    path = os.path.join(OUT, f'{look}.mp4')
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-preset', 'slow', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
    g = frames(look)
    r = Renderer(next(g))
    t0, n = time.time(), 0
    for f in g:
        img = r.render(f)
        ff.stdin.write(img.tobytes())
        n += 1
        for s in STILLS:
            if abs(f['t'] - s) < 1e-6:
                Image.fromarray(img).save(os.path.join(OUT, f'{look}-{s:.1f}.jpg'), quality=90)
    ff.stdin.close(); ff.wait()
    print(f'{path}: {n} frames, {(time.time() - t0) / max(n, 1) * 1000:.0f} ms a frame')


def compare(looks):
    cw, ch, pad = 576, 324, 6
    im = Image.new('RGB', (cw * 3 + pad * 4, ch * len(looks) + pad * (len(looks) + 1)), (11, 9, 18))
    from PIL import ImageDraw, ImageFont
    font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 16)
    dr = ImageDraw.Draw(im)
    for r_, look in enumerate(looks):
        for k, t in enumerate(STILLS):
            s = Image.open(os.path.join(OUT, f'{look}-{t:.1f}.jpg')).resize((cw, ch), Image.LANCZOS)
            im.paste(s, (pad + k * (cw + pad), pad + r_ * (ch + pad)))
        dr.text((pad + 10, pad + r_ * (ch + pad) + 8), f'{look} {NAMES[look]}', fill=(255, 255, 255), font=font)
    path = os.path.join(OUT, 'compare.jpg')
    im.save(path, quality=88)
    print(path)


def grid(looks):
    font = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'
    args = ['ffmpeg', '-y', '-loglevel', 'error']
    for l in looks:
        args += ['-i', os.path.join(OUT, f'{l}.mp4')]
    fc = ''.join(f'[{i}]scale=576:324,drawtext=fontfile={font}:text=\'{l} {NAMES[l]}\':x=12:y=10:fontsize=18:fontcolor=white:shadowcolor=black@0.6:shadowx=1:shadowy=1[v{i}];' for i, l in enumerate(looks))
    fc += ''.join(f'[v{i}]' for i in range(len(looks))) + 'xstack=inputs=4:layout=0_0|w0_0|0_h0|w0_h0[o]'
    path = os.path.join(OUT, 'grid.mp4')
    subprocess.run(args + ['-filter_complex', fc, '-map', '[o]', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '21', '-movflags', '+faststart', path], check=True)
    print(path)


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'all'
    if cmd == 'stills':
        stills(sys.argv[2], [float(x) for x in sys.argv[3].split(',')])
    elif cmd == 'video':
        video(sys.argv[2])
    elif cmd == 'grid':
        compare('ANOT'); grid('ANOT')
    else:
        for l in 'ANOT':
            video(l)
        compare('ANOT'); grid('ANOT')
