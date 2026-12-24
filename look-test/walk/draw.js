// Clawdvania 2.5D: the WebGL2 renderer. It draws what the engine's frame() hands over (walk/engine.js): the shadow map,
// the scene, one post pass. It keeps the built world of several rooms on the graphics card at once, so going back into a
// room is instant and the next room can arrive a piece at a time while he plays. Knows nothing of the page or the game.
//
//   const D = CLAWDVANIA_DRAW(gl, E.SH, { shadow: E.SHADOW_SIZE });
//   D.put(key, chunks, now)     a room's world chunks: now = all at once, otherwise a few each D.feed()
//   D.ready(key) / D.drop(key)  is the whole room on the card; free it
//   D.feed()                    uploads one more waiting chunk (call once a frame); true while there's more to do
//   D.size(w, h, low)           the picture's size in pixels and the detail (low: a smaller shadow map)
//   D.draw(key, f, E)           draws one frame f of the room
//   D.stats                     { calls, tris } of the last frame; D.gpu: the last measured GPU time in ms, or null
(function (root) {
root.CLAWDVANIA_DRAW = function (gl, SH, opts) {
  const progs = {};
  function compile(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS) && !gl.isContextLost()) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  for (const k in SH) {
    const p = gl.createProgram();
    gl.attachShader(p, compile(gl.VERTEX_SHADER, SH[k].vs)); gl.attachShader(p, compile(gl.FRAGMENT_SHADER, SH[k].fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(k + ': ' + gl.getProgramInfoLog(p));
    const u = {};
    for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) {
      const info = gl.getActiveUniform(p, i), name = info.name.replace(/\[0\]$/, '');
      u[name] = { loc: gl.getUniformLocation(p, info.name), type: info.type, size: info.size };
    }
    progs[k] = { p, u };
  }
  const SETF = { [gl.FLOAT]: 'uniform1fv', [gl.FLOAT_VEC2]: 'uniform2fv', [gl.FLOAT_VEC3]: 'uniform3fv', [gl.FLOAT_VEC4]: 'uniform4fv' };
  function setUniforms(pr, vals) {
    for (const name in pr.u) {
      if (!(name in vals)) continue;
      const m = pr.u[name], v = vals[name];
      if (m.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(m.loc, false, v);
      else if (m.type === gl.INT || m.type === gl.SAMPLER_2D || m.type === gl.BOOL) gl.uniform1i(m.loc, v);
      else gl[SETF[m.type]](m.loc, typeof v === 'number' ? [v] : v);
    }
  }
  // meshes: 11 floats a vertex (position, normal, colour, material + extra), 32-bit indices
  function upload(m, vao, usage) {
    vao = vao || { vao: gl.createVertexArray(), vb: gl.createBuffer(), ib: gl.createBuffer(), n: 0 };
    gl.bindVertexArray(vao.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, vao.vb); gl.bufferData(gl.ARRAY_BUFFER, m.v, usage);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, vao.ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.i, usage);
    for (const [loc, size, off] of [[0, 3, 0], [1, 3, 12], [2, 3, 24], [3, 2, 36]]) { gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, size, gl.FLOAT, false, 44, off); }
    gl.bindVertexArray(null);
    vao.n = m.i.length;
    return vao;
  }
  const empty = gl.createVertexArray(), dyn = {}, stats = { calls: 0, tris: 0 };

  // ---- the rooms on the card ----
  const rooms = new Map();                                   // key -> { chunks still to upload, parts: the uploaded ones, used }
  let clock = 0;
  function put(key, chunks, now) {
    drop(key); const r = { wait: chunks.slice(), parts: [], used: ++clock }; rooms.set(key, r);
    if (now) while (r.wait.length) r.parts.push(upload(r.wait.shift(), null, gl.STATIC_DRAW));
  }
  function drop(key) { const r = rooms.get(key); if (!r) return; for (const c of r.parts) { gl.deleteBuffer(c.vb); gl.deleteBuffer(c.ib); gl.deleteVertexArray(c.vao); } rooms.delete(key); }
  function feed() { for (const r of rooms.values()) if (r.wait.length) { r.parts.push(upload(r.wait.shift(), null, gl.STATIC_DRAW)); return true; } return false; }
  const ready = (key) => { const r = rooms.get(key); return !!r && !r.wait.length; };
  const finish = (key) => { const r = rooms.get(key); if (r) while (r.wait.length) r.parts.push(upload(r.wait.shift(), null, gl.STATIC_DRAW)); };
  // keeps at most n rooms, dropping the ones used longest ago (never one named in keep)
  function trim(n, keep) { const old = [...rooms.keys()].filter((k) => !keep.includes(k)).sort((a, b) => rooms.get(a).used - rooms.get(b).used); while (rooms.size > n && old.length) drop(old.shift()); }

  // ---- the shadow map, and the scene (a colour texture and a depth texture for the post pass) ----
  function tex(w, h, internal, format, type, filter) {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, internal, w, h, 0, format, type, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }
  const bloom = [];                                          // the glow round bright things: [a quarter, its blur, an eighth, its blur]
  let SM = 0, shadowTex = null, shadowFbo = null, Wp = 0, Hp = 0, sceneTex = null, sceneDepth = null, sceneFbo = null;
  function size(w, h, low) {
    const want = low ? 1024 : opts.shadow;
    if (want !== SM) { SM = want;
      if (shadowTex) gl.deleteTexture(shadowTex);
      shadowTex = tex(SM, SM, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
      shadowFbo = shadowFbo || gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0); }
    if (w === Wp && h === Hp) return;
    Wp = w; Hp = h;
    if (sceneTex) { gl.deleteTexture(sceneTex); gl.deleteTexture(sceneDepth); }
    sceneTex = tex(w, h, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, gl.LINEAR);
    sceneDepth = tex(w, h, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, gl.NEAREST);
    sceneFbo = sceneFbo || gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, sceneTex, 0);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, sceneDepth, 0);
    if (progs.bright) for (let k = 0; k < 4; k++) { const b = bloom[k] || (bloom[k] = { fbo: gl.createFramebuffer() }), n = k < 2 ? 4 : 8;
      if (b.tex) gl.deleteTexture(b.tex); b.w = Math.max(1, Math.round(w / n)); b.h = Math.max(1, Math.round(h / n));
      b.tex = tex(b.w, b.h, gl.RGB10_A2, gl.RGBA, gl.UNSIGNED_INT_2_10_10_10_REV, gl.LINEAR);
      gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, b.tex, 0); }
  }
  // one full-screen pass from a texture into b
  function pass(prog, from, b, u) { const pr = progs[prog]; gl.bindFramebuffer(gl.FRAMEBUFFER, b.fbo); gl.viewport(0, 0, b.w, b.h); gl.useProgram(pr.p); gl.bindTexture(gl.TEXTURE_2D, from); setUniforms(pr, Object.assign({ uTex: 0 }, u)); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function glow() {
    const [A, A2, B, B2] = bloom;
    pass('bright', sceneTex, A, { uPx: [1 / Wp, 1 / Hp] });
    pass('blur', A.tex, A2, { uDir: [1 / A.w, 0], uSigma: Hp / 240 }); pass('blur', A2.tex, A, { uDir: [0, 1 / A.h], uSigma: Hp / 240 });
    pass('blur', A.tex, B2, { uDir: [1 / B.w, 0], uSigma: Hp / 130 }); pass('blur', B2.tex, B, { uDir: [0, 1 / B.h], uSigma: Hp / 130 });
  }

  // ---- how long the graphics card takes, where the browser lets a page ask (a sample every few frames) ----
  const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2'); let query = null, asked = false, gpu = null, nth = 0;
  function timeStart() { if (!timer || !timer.TIME_ELAPSED_EXT || query || nth++ % 6) return; query = gl.createQuery(); gl.beginQuery(timer.TIME_ELAPSED_EXT, query); asked = true; }
  function timeStop() { if (asked) { gl.endQuery(timer.TIME_ELAPSED_EXT); asked = false; } }
  function timeRead() { if (!query || asked) return; if (gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE) !== true) return;
    const ns = gl.getQueryParameter(query, gl.QUERY_RESULT), bad = gl.getParameter(timer.GPU_DISJOINT_EXT); gl.deleteQuery(query); query = null; if (!bad && typeof ns === 'number' && ns > 0) gpu = ns / 1e6; }

  function drawPart(m) { if (!m || !m.n) return; gl.bindVertexArray(m.vao); gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0); stats.calls++; stats.tris += m.n / 3; }
  // the static world comes in chunks; each frame names the ones in view (vis) and in the shadow map's view (svis)
  function drawMesh(d, f, parts, shadow) { if (d.dyn) return drawPart(dyn[d.dyn]); for (const i of (shadow ? f.svis : f.vis)) drawPart(parts[i]); }
  function draw(key, f, E) {
    const r = rooms.get(key); if (!r) return; r.used = ++clock; stats.calls = stats.tris = 0;
    timeRead(); timeStart();
    for (const k in f.dyn) dyn[k] = upload(f.dyn[k], dyn[k], gl.DYNAMIC_DRAW);
    // shadow pass
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFbo); gl.viewport(0, 0, SM, SM);
    gl.depthMask(true); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LESS); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
    gl.useProgram(progs.shadow.p); setUniforms(progs.shadow, f.shadow);
    for (const d of E.SHADOW_DRAWS) drawMesh(d, f, r.parts, true);
    // scene
    gl.bindFramebuffer(gl.FRAMEBUFFER, sceneFbo); gl.viewport(0, 0, Wp, Hp);
    gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, shadowTex); gl.activeTexture(gl.TEXTURE0);
    const u = Object.assign({ uShadow: 2 }, f.scene); let last = null;
    for (const d of E.DRAWS) {
      const pr = progs[d.prog]; if (pr !== last) { gl.useProgram(pr.p); setUniforms(pr, u); last = pr; }
      if (d.blend === 'add') { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND);
      if (d.depthTest === false) gl.disable(gl.DEPTH_TEST); else gl.enable(gl.DEPTH_TEST);
      gl.depthMask(d.depthWrite !== false);
      if (d.count) { gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, d.count); continue; }
      drawMesh(d, f, r.parts, false);
    }
    gl.depthMask(true); gl.disable(gl.BLEND); gl.disable(gl.DEPTH_TEST); gl.bindVertexArray(empty);
    if (progs.bright) glow();
    // post
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, Wp, Hp);
    for (const p of f.post) {
      const pr = progs[p.prog]; gl.useProgram(pr.p);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sceneDepth);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sceneTex);
      if (progs.bright) { gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, bloom[0].tex); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, bloom[2].tex); gl.activeTexture(gl.TEXTURE0); }
      setUniforms(pr, Object.assign({}, p.u, { uTex: 0, uDepth: 1, uBloomA: 3, uBloomB: 4 }));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE0);
    timeStop();
  }
  return { put, drop, feed, ready, finish, trim, size, draw, stats, rooms, get gpu() { return gpu; } };
};
})(typeof window !== 'undefined' ? window : globalThis);
