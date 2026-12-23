#!/usr/bin/env python3
"""Renders the 2.5D walk (look-test/walk-25d.html) to video and stills with the system's OpenGL.

The page's engine runs in Node (look-test/render-walk25d.js), plays the scripted run and hands over
its world chunks, its GLSL ES 3.00 shaders and each frame's uniforms and visible chunks; this
script draws them exactly as the page's draw() does: shadow map, scene, one post pass. It needs no
extra package: look-test/glx.py talks to libGL through ctypes (Mesa's llvmpipe when there's no GPU),
so run it under xvfb-run.

  xvfb-run -a python3 look-test/render-walk25d.py video auto            -> walk.mp4 and stills
  xvfb-run -a python3 look-test/render-walk25d.py stills auto 3,40,90   -> auto-3.0.jpg ...

Env: OUT (default .claude/context/review/walk-25d), W, H, FPS, DUR, FROM (start time), ROUTE, LEVEL, Q (high|low),
CROP (a close-up that follows Clawd, e.g. 640x400), FEED and PAGE (FEED=render-room25d.js PAGE=grove-25d.html
draws the grove trial, for before/after videos).
"""
import base64, ctypes as C, json, os, subprocess, sys, time
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from glx import GL

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
OUT = os.environ.get('OUT') or os.path.join(ROOT, '.claude/context/review/walk-25d')
W, H, FPS = int(os.environ.get('W', 1280)), int(os.environ.get('H', 720)), int(os.environ.get('FPS', 30))


def arr(s, dt):
    return np.frombuffer(base64.b64decode(s), dt)


class Renderer:
    def __init__(self, head):
        g = self.g = GL()
        self.progs = {k: g.program(v['vs'], v['fs']) for k, v in head['shaders'].items()}
        self.draws, self.sdraws = head['draws'], head['shadowDraws']
        # the grove and room trials send one mesh per name; the walk sends a list of chunks
        self.static = {k: [self.upload(c) for c in (v if isinstance(v, list) else [v])] for k, v in head['meshes'].items()}
        self.empty = g.gen(g.GenVertexArrays)
        S = self.SM = head['shadowSize']
        self.stex = self.tex(S, S, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, g.NEAREST)
        self.sfbo = g.gen(g.GenFramebuffers); g.BindFramebuffer(g.FRAMEBUFFER, self.sfbo)
        g.FramebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, self.stex, 0)
        self.ctex = self.tex(W, H, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, g.LINEAR)
        self.dtex = self.tex(W, H, g.DEPTH_COMPONENT24, g.DEPTH_COMPONENT, g.UNSIGNED_INT, g.NEAREST)
        self.fbo = g.gen(g.GenFramebuffers); g.BindFramebuffer(g.FRAMEBUFFER, self.fbo)
        g.FramebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, self.ctex, 0)
        g.FramebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, self.dtex, 0)
        self.otex = self.tex(W, H, g.RGBA8, g.RGBA, g.UNSIGNED_BYTE, g.NEAREST)
        self.ofbo = g.gen(g.GenFramebuffers); g.BindFramebuffer(g.FRAMEBUFFER, self.ofbo)
        g.FramebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, self.otex, 0)
        self.dyn = {}

    def tex(self, w, h, internal, fmt, typ, filt):
        g = self.g; t = g.gen(g.GenTextures); g.BindTexture(g.TEXTURE_2D, t)
        g.TexImage2D(g.TEXTURE_2D, 0, internal, w, h, 0, fmt, typ, None)
        for k, v in ((g.TEXTURE_MIN_FILTER, filt), (g.TEXTURE_MAG_FILTER, filt), (g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE), (g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)):
            g.TexParameteri(g.TEXTURE_2D, k, v)
        return t

    def upload(self, m, vao=None):
        g = self.g
        v, i = arr(m['v'], 'f4'), arr(m['i'], 'u4')
        if vao is None:
            vao = {'vao': g.gen(g.GenVertexArrays), 'vb': g.gen(g.GenBuffers), 'ib': g.gen(g.GenBuffers)}
        g.BindVertexArray(vao['vao'])
        g.BindBuffer(g.ARRAY_BUFFER, vao['vb']); g.BufferData(g.ARRAY_BUFFER, v.nbytes, v.ctypes.data, g.DYNAMIC_DRAW)
        g.BindBuffer(g.ELEMENT_ARRAY_BUFFER, vao['ib']); g.BufferData(g.ELEMENT_ARRAY_BUFFER, i.nbytes, i.ctypes.data, g.DYNAMIC_DRAW)
        for loc, size, off in ((0, 3, 0), (1, 3, 12), (2, 3, 24), (3, 2, 36)):
            g.EnableVertexAttribArray(loc); g.VertexAttribPointer(loc, size, g.FLOAT, 0, 44, C.c_void_p(off))
        g.BindVertexArray(0)
        vao['n'] = len(i)
        return vao

    def set_uniforms(self, prog, vals):
        g = self.g; _, u = prog
        for name, (loc, typ, size) in u.items():
            if name not in vals:
                continue
            v = vals[name]
            if typ == g.T_MAT4:
                a = np.array(v, 'f4'); g.UniformMatrix4fv(loc, 1, 0, a.ctypes.data)
            elif typ in (g.T_INT, g.T_SAMPLER2D, g.T_BOOL):
                g.Uniform1i(loc, int(v))
            else:
                a = np.ravel(np.array(v, 'f4')); dim = {g.T_FLOAT: 1, g.T_VEC2: 2, g.T_VEC3: 3, g.T_VEC4: 4}[typ]
                fn = {1: g.Uniform1fv, 2: g.Uniform2fv, 3: g.Uniform3fv, 4: g.Uniform4fv}[dim]
                fn(loc, len(a) // dim, a.ctypes.data)

    def draw_mesh(self, d, f, shadow):
        g = self.g
        if 'dyn' in d:
            m = self.dyn.get(d['dyn'])
            if m and m['n']:
                g.BindVertexArray(m['vao']); g.DrawElements(g.TRIANGLES, m['n'], g.UNSIGNED_INT, None)
            return
        lst = self.static.get(d['mesh'])
        for i in (f.get('svis' if shadow else 'vis') or range(len(lst))):
            m = lst[i]
            if m['n']:
                g.BindVertexArray(m['vao']); g.DrawElements(g.TRIANGLES, m['n'], g.UNSIGNED_INT, None)

    def render(self, f):
        g = self.g
        for k, m in f['dyn'].items():
            self.dyn[k] = self.upload(m, self.dyn.get(k))
        g.BindFramebuffer(g.FRAMEBUFFER, self.sfbo); g.Viewport(0, 0, self.SM, self.SM)
        g.DepthMask(1); g.Clear(g.DEPTH_BUFFER_BIT); g.Enable(g.DEPTH_TEST); g.DepthFunc(g.LESS); g.Disable(g.BLEND); g.Disable(g.CULL_FACE)
        sp = self.progs['shadow']; g.UseProgram(sp[0]); self.set_uniforms(sp, f['shadow'])
        for d in self.sdraws:
            self.draw_mesh(d, f, True)
        g.BindFramebuffer(g.FRAMEBUFFER, self.fbo); g.Viewport(0, 0, W, H)
        g.ClearColor(0, 0, 0, 1); g.Clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT)
        g.ActiveTexture(g.TEXTURE0 + 2); g.BindTexture(g.TEXTURE_2D, self.stex); g.ActiveTexture(g.TEXTURE0)
        u = dict(f['scene']); u['uShadow'] = 2
        for d in self.draws:
            pr = self.progs[d['prog']]; g.UseProgram(pr[0]); self.set_uniforms(pr, u)
            if d.get('blend') == 'add':
                g.Enable(g.BLEND); g.BlendFunc(g.ONE, g.ONE)
            else:
                g.Disable(g.BLEND)
            if d.get('depthTest') is False: g.Disable(g.DEPTH_TEST)
            else: g.Enable(g.DEPTH_TEST)
            g.DepthMask(0 if d.get('depthWrite') is False else 1)
            if 'count' in d:
                g.BindVertexArray(self.empty); g.DrawArrays(g.TRIANGLES, 0, d['count']); continue
            self.draw_mesh(d, f, False)
        g.DepthMask(1); g.Disable(g.BLEND); g.Disable(g.DEPTH_TEST); g.BindVertexArray(self.empty)
        g.BindFramebuffer(g.FRAMEBUFFER, self.ofbo); g.Viewport(0, 0, W, H)
        for p in f['post']:
            pr = self.progs[p['prog']]; g.UseProgram(pr[0])
            g.ActiveTexture(g.TEXTURE0 + 1); g.BindTexture(g.TEXTURE_2D, self.dtex)
            g.ActiveTexture(g.TEXTURE0); g.BindTexture(g.TEXTURE_2D, self.ctex)
            pu = dict(p['u']); pu['uTex'] = 0; pu['uDepth'] = 1
            self.set_uniforms(pr, pu)
            g.DrawArrays(g.TRIANGLES, 0, 3)
        buf = np.empty((H, W, 3), np.uint8)
        g.PixelStorei(g.PACK_ALIGNMENT, 1)
        g.ReadPixels(0, 0, W, H, g.RGB, g.UNSIGNED_BYTE, buf.ctypes.data)
        return np.ascontiguousarray(buf[::-1])


def frames(look, times=None):
    cmd = ['node', os.path.join(HERE, os.environ.get('FEED', 'render-walk25d.js')), look, str(FPS), str(W), str(H)]   # FEED=render-room25d.js PAGE=grove-25d.html draws the grove trial
    if times:
        cmd.append(','.join(str(t) for t in times))
    p = subprocess.Popen(cmd, stdout=subprocess.PIPE, bufsize=1 << 22)
    yield json.loads(p.stdout.readline())
    for line in p.stdout:
        yield json.loads(line)
    p.wait()


def stills(look, times):
    gen = frames(look, times)
    r = Renderer(next(gen))
    for f in gen:
        path = os.path.join(OUT, f'{look}-{f["t"]:.1f}.jpg')
        Image.fromarray(r.render(f)).save(path, quality=90)
        print(path, f'x={f["x"]:.1f}', flush=True)


CROP = os.environ.get('CROP')   # e.g. 480x270: a close-up that follows Clawd, for checking his animation


def crop(img, f, cx=[None]):
    cw, ch = map(int, CROP.split('x'))
    x, y = f['sx'] * W, f['sy'] * H
    if cx[0] is None: cx[0] = [x, y]
    cx[0][0] += (x - cx[0][0]) * 0.35; cx[0][1] += (y - cx[0][1]) * 0.35
    x0 = int(min(max(cx[0][0] - cw / 2, 0), W - cw)); y0 = int(min(max(cx[0][1] - ch * 0.6, 0), H - ch))
    return np.ascontiguousarray(img[y0:y0 + ch, x0:x0 + cw])


def video(look, name=None):
    path = os.path.join(OUT, f'{name or look}.mp4')
    ow, oh = map(int, CROP.split('x')) if CROP else (W, H)
    ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{ow}x{oh}', '-r', str(FPS), '-i', '-',
                           '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', os.environ.get('CRF', '21'), '-preset', 'medium', '-movflags', '+faststart', path], stdin=subprocess.PIPE)
    gen = frames(look)
    r = Renderer(next(gen))
    t0, n = time.time(), 0
    for f in gen:
        img = r.render(f)
        if CROP: img = crop(img, f)
        ff.stdin.write(img.tobytes()); n += 1
        if n % (FPS * 5) == 0:
            print(f'{f["t"]:.1f}s x={f["x"]:.1f} {(time.time() - t0) / n * 1000:.0f} ms a frame', flush=True)
    ff.stdin.close(); ff.wait()
    print(f'{path}: {n} frames, {(time.time() - t0) / max(n, 1) * 1000:.0f} ms a frame')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True)
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'video'
    if cmd == 'stills':
        stills(sys.argv[2], [float(x) for x in sys.argv[3].split(',')])
    else:
        video(sys.argv[2] if len(sys.argv) > 2 else 'auto', sys.argv[3] if len(sys.argv) > 3 else None)
