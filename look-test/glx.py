"""A tiny OpenGL layer over ctypes: a GLX context on an X display (run under xvfb-run) and the
GL calls the 2.5D renderers need. Nothing to install beyond numpy; it talks to the system's
libGL (Mesa's llvmpipe when there's no GPU). Used by look-test/render-walk25d.py."""
import ctypes as C
import ctypes.util

_x11 = C.CDLL(ctypes.util.find_library('X11') or 'libX11.so.6')
_gl = C.CDLL(ctypes.util.find_library('GL') or 'libGL.so.1')
_x11.XOpenDisplay.restype = C.c_void_p; _x11.XOpenDisplay.argtypes = [C.c_char_p]
_x11.XDefaultScreen.argtypes = [C.c_void_p]
_gl.glXGetProcAddressARB.restype = C.c_void_p; _gl.glXGetProcAddressARB.argtypes = [C.c_char_p]
_gl.glXChooseFBConfig.restype = C.POINTER(C.c_void_p); _gl.glXChooseFBConfig.argtypes = [C.c_void_p, C.c_int, C.POINTER(C.c_int), C.POINTER(C.c_int)]
_gl.glXCreatePbuffer.restype = C.c_ulong; _gl.glXCreatePbuffer.argtypes = [C.c_void_p, C.c_void_p, C.POINTER(C.c_int)]
_gl.glXMakeContextCurrent.argtypes = [C.c_void_p, C.c_ulong, C.c_ulong, C.c_void_p]

GLenum, GLuint, GLint, GLsizei, GLfloat = C.c_uint, C.c_uint, C.c_int, C.c_int, C.c_float
P = C.c_void_p
_SIG = {
    'glCreateShader': (GLuint, [GLenum]), 'glShaderSource': (None, [GLuint, GLsizei, C.POINTER(C.c_char_p), P]),
    'glCompileShader': (None, [GLuint]), 'glGetShaderiv': (None, [GLuint, GLenum, C.POINTER(GLint)]),
    'glGetShaderInfoLog': (None, [GLuint, GLsizei, P, C.c_char_p]), 'glCreateProgram': (GLuint, []),
    'glAttachShader': (None, [GLuint, GLuint]), 'glLinkProgram': (None, [GLuint]),
    'glGetProgramiv': (None, [GLuint, GLenum, C.POINTER(GLint)]), 'glGetProgramInfoLog': (None, [GLuint, GLsizei, P, C.c_char_p]),
    'glUseProgram': (None, [GLuint]),
    'glGetActiveUniform': (None, [GLuint, GLuint, GLsizei, C.POINTER(GLsizei), C.POINTER(GLint), C.POINTER(GLenum), C.c_char_p]),
    'glGetUniformLocation': (GLint, [GLuint, C.c_char_p]),
    'glUniform1fv': (None, [GLint, GLsizei, P]), 'glUniform2fv': (None, [GLint, GLsizei, P]),
    'glUniform3fv': (None, [GLint, GLsizei, P]), 'glUniform4fv': (None, [GLint, GLsizei, P]),
    'glUniform1i': (None, [GLint, GLint]), 'glUniformMatrix4fv': (None, [GLint, GLsizei, C.c_ubyte, P]),
    'glGenVertexArrays': (None, [GLsizei, C.POINTER(GLuint)]), 'glBindVertexArray': (None, [GLuint]),
    'glDeleteVertexArrays': (None, [GLsizei, C.POINTER(GLuint)]),
    'glGenBuffers': (None, [GLsizei, C.POINTER(GLuint)]), 'glBindBuffer': (None, [GLenum, GLuint]),
    'glDeleteBuffers': (None, [GLsizei, C.POINTER(GLuint)]),
    'glBufferData': (None, [GLenum, C.c_ssize_t, P, GLenum]),
    'glEnableVertexAttribArray': (None, [GLuint]), 'glVertexAttribPointer': (None, [GLuint, GLint, GLenum, C.c_ubyte, GLsizei, P]),
    'glDrawElements': (None, [GLenum, GLsizei, GLenum, P]), 'glDrawArrays': (None, [GLenum, GLint, GLsizei]),
    'glGenTextures': (None, [GLsizei, C.POINTER(GLuint)]), 'glBindTexture': (None, [GLenum, GLuint]),
    'glTexImage2D': (None, [GLenum, GLint, GLint, GLsizei, GLsizei, GLint, GLenum, GLenum, P]),
    'glTexParameteri': (None, [GLenum, GLenum, GLint]), 'glActiveTexture': (None, [GLenum]),
    'glGenFramebuffers': (None, [GLsizei, C.POINTER(GLuint)]), 'glBindFramebuffer': (None, [GLenum, GLuint]),
    'glFramebufferTexture2D': (None, [GLenum, GLenum, GLenum, GLuint, GLint]), 'glCheckFramebufferStatus': (GLenum, [GLenum]),
    'glViewport': (None, [GLint, GLint, GLsizei, GLsizei]), 'glClearColor': (None, [GLfloat] * 4),
    'glClear': (None, [GLuint]), 'glEnable': (None, [GLenum]), 'glDisable': (None, [GLenum]),
    'glBlendFunc': (None, [GLenum, GLenum]), 'glDepthMask': (None, [C.c_ubyte]), 'glDepthFunc': (None, [GLenum]),
    'glReadPixels': (None, [GLint, GLint, GLsizei, GLsizei, GLenum, GLenum, P]), 'glFinish': (None, []),
    'glGetError': (GLenum, []), 'glPixelStorei': (None, [GLenum, GLint]),
}
CONST = dict(
    VERTEX_SHADER=0x8B31, FRAGMENT_SHADER=0x8B30, COMPILE_STATUS=0x8B81, LINK_STATUS=0x8B82, ACTIVE_UNIFORMS=0x8B86,
    ARRAY_BUFFER=0x8892, ELEMENT_ARRAY_BUFFER=0x8893, STATIC_DRAW=0x88E4, DYNAMIC_DRAW=0x88E8, FLOAT=0x1406,
    TRIANGLES=4, UNSIGNED_INT=0x1405, UNSIGNED_BYTE=0x1401, TEXTURE_2D=0x0DE1, TEXTURE0=0x84C0,
    TEXTURE_MIN_FILTER=0x2801, TEXTURE_MAG_FILTER=0x2800, TEXTURE_WRAP_S=0x2802, TEXTURE_WRAP_T=0x2803, CLAMP_TO_EDGE=0x812F,
    NEAREST=0x2600, LINEAR=0x2601, RGBA8=0x8058, RGBA=0x1908, RGB=0x1907, DEPTH_COMPONENT24=0x81A6, DEPTH_COMPONENT=0x1902,
    FRAMEBUFFER=0x8D40, COLOR_ATTACHMENT0=0x8CE0, DEPTH_ATTACHMENT=0x8D00, FRAMEBUFFER_COMPLETE=0x8CD5,
    COLOR_BUFFER_BIT=0x4000, DEPTH_BUFFER_BIT=0x100, DEPTH_TEST=0x0B71, BLEND=0x0BE2, CULL_FACE=0x0B44, LESS=0x0201,
    ONE=1, PACK_ALIGNMENT=0x0D05,
    T_FLOAT=0x1406, T_VEC2=0x8B50, T_VEC3=0x8B51, T_VEC4=0x8B52, T_INT=0x1404, T_BOOL=0x8B56, T_MAT4=0x8B5C, T_SAMPLER2D=0x8B5E,
)


class GL:
    def __init__(self):
        dpy = _x11.XOpenDisplay(None)
        if not dpy:
            raise RuntimeError('no X display: run under xvfb-run -a')
        scr = _x11.XDefaultScreen(dpy)
        attrs = (C.c_int * 11)(0x8010, 0x4, 0x8011, 0x1, 0x8012, 0x1, 0, 0, 0, 0, 0)  # DRAWABLE_TYPE=PBUFFER, RENDER_TYPE=RGBA, ...
        attrs = (C.c_int * 5)(0x8010, 0x4, 0x8011, 0x1, 0)
        n = C.c_int(0)
        cfgs = _gl.glXChooseFBConfig(dpy, scr, attrs, C.byref(n))
        if not n.value:
            raise RuntimeError('no GLX framebuffer config')
        cfg = cfgs[0]
        mk = C.CFUNCTYPE(P, P, P, P, C.c_int, C.POINTER(C.c_int))(_gl.glXGetProcAddressARB(b'glXCreateContextAttribsARB'))
        ca = (C.c_int * 7)(0x2091, 4, 0x2092, 3, 0x9126, 0x1, 0)   # GL 4.3 core
        ctx = mk(dpy, cfg, None, 1, ca)
        if not ctx:
            raise RuntimeError('could not make a GL 4.3 context')
        pb = _gl.glXCreatePbuffer(dpy, cfg, (C.c_int * 5)(0x8041, 16, 0x8040, 16, 0))
        if not _gl.glXMakeContextCurrent(dpy, pb, pb, ctx):
            raise RuntimeError('glXMakeContextCurrent failed')
        self._keep = (dpy, ctx, pb)
        for name, (res, args) in _SIG.items():
            addr = _gl.glXGetProcAddressARB(name.encode())
            setattr(self, name[2:], C.CFUNCTYPE(res, *args)(addr))
        for k, v in CONST.items():
            setattr(self, k, v)

    def gen(self, fn):
        x = GLuint(0); fn(1, C.byref(x)); return x.value

    def program(self, vs, fs):
        def sh(kind, src):
            s = self.CreateShader(kind); b = C.c_char_p(src.encode())
            self.ShaderSource(s, 1, C.byref(b), None); self.CompileShader(s)
            ok = GLint(0); self.GetShaderiv(s, self.COMPILE_STATUS, C.byref(ok))
            if not ok.value:
                log = C.create_string_buffer(8192); self.GetShaderInfoLog(s, 8192, None, log)
                raise RuntimeError('shader: ' + log.value.decode())
            return s
        p = self.CreateProgram()
        self.AttachShader(p, sh(self.VERTEX_SHADER, vs)); self.AttachShader(p, sh(self.FRAGMENT_SHADER, fs)); self.LinkProgram(p)
        ok = GLint(0); self.GetProgramiv(p, self.LINK_STATUS, C.byref(ok))
        if not ok.value:
            log = C.create_string_buffer(8192); self.GetProgramInfoLog(p, 8192, None, log)
            raise RuntimeError('link: ' + log.value.decode())
        n = GLint(0); self.GetProgramiv(p, self.ACTIVE_UNIFORMS, C.byref(n))
        u = {}
        for i in range(n.value):
            nm = C.create_string_buffer(256); size = GLint(0); typ = GLenum(0)
            self.GetActiveUniform(p, i, 256, None, C.byref(size), C.byref(typ), nm)
            full = nm.value.decode(); name = full[:-3] if full.endswith('[0]') else full
            u[name] = (self.GetUniformLocation(p, nm.value), typ.value, size.value)
        return p, u
