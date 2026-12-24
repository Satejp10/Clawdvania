// Clawdvania: the world map, drawn from the level data (Hollow Knight style): the rooms Clawd has seen, where he is,
// the benches and the cottage, the exits between rooms, and the shortcuts. Canvas 2D only, so it draws the same in
// the page and in the tools. Needs walk/world.js and the levels; knows nothing of the engine.
//
//   CLAWDVANIA_MAP.draw(ctx, w, h, s)   s = { seen: { room: Set of bins }, at: { room, x, y }, opened: { room: { id } },
//                                             has: { ability }, found: { room: count }, rest: { room, entry }, t }
//                                       lost: { room: [wisp index] } shows those wisps (the page gives it late in the game)
//   CLAWDVANIA_MAP.BIN                  tiles per 'seen' bin; markSeen(seen, room, x) marks the bins in view at x
//   CLAWDVANIA_MAP.pack / unpack        a room's seen bins to a short string for the save and back
(function (root) {
const BIN = 2, VIEW = 18;                       // he sees about 18 tiles either side of him
const YK = 1.7;                                 // the valley is wide and shallow: heights are drawn this much taller
function markSeen(seen, room, x) { const s = seen[room] || (seen[room] = new Set()); let added = false;
  for (let b = Math.floor((x - VIEW) / BIN); b <= Math.floor((x + VIEW) / BIN); b++) if (b >= 0 && !s.has(b)) { s.add(b); added = true; } return added; }
const pack = (set) => { const a = []; for (const b of set) { a[b >> 2] = (a[b >> 2] || 0) | (1 << (b & 3)); } let out = ''; for (let i = 0; i < a.length; i++) out += (a[i] || 0).toString(16); return out; };
const unpack = (str) => { const s = new Set(); for (let i = 0; i < (str || '').length; i++) { const v = parseInt(str[i], 16) || 0; for (let k = 0; k < 4; k++) if (v & (1 << k)) s.add(i * 4 + k); } return s; };

const INK = '#f3e6cc', LAND0 = '#8a7a66', EDGE = '#fff4dc', WATER = '#3d7fae';
const AMBER = '#ffbf6b', ROSE = '#e8836b', TEAL = '#72e0d2';
// the land of one room as columns: the top of the ground at each x, from its ground runs
function tops(L) { const T = new Array(L.width).fill(0); for (const [x0, x1, top] of L.ground) for (let x = x0; x < x1 && x < L.width; x++) T[x] = top; return T; }
function bounds(world, levels) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const k in world.rooms) { const L = levels[k], m = world.rooms[k].map, T = tops(L);
    const lo = Math.min(...T, ...(L.water || []).map((w) => w.top)) - 4, hi = Math.max(...T, ...(L.slabs || []).map((s) => s.y1), ...(L.planks || []).map((p) => p.y)) + 3;
    x0 = Math.min(x0, m.x); x1 = Math.max(x1, m.x + L.width); y0 = Math.min(y0, m.y + lo); y1 = Math.max(y1, m.y + hi); }
  return { x0, x1, y0, y1 };
}
function draw(ctx, w, h, s) {
  const world = root.CLAWDVANIA_WORLD, levels = root.CLAWDVANIA_LEVELS, B = bounds(world, levels);
  const pad = Math.max(24, w * 0.05), top = h * 0.16, bottom = h * 0.16;
  const k = Math.min((w - 2 * pad) / (B.x1 - B.x0), (h - top - bottom) / ((B.y1 - B.y0) * YK)), ky = k * YK;
  const ox = (w - (B.x1 - B.x0) * k) / 2 - B.x0 * k, oy = top + ((h - top - bottom) - (B.y1 - B.y0) * ky) / 2 + B.y1 * ky;
  const X = (room, x) => ox + (world.rooms[room].map.x + x) * k, Y = (room, y) => oy - (world.rooms[room].map.y + y) * ky;
  ctx.save();
  ctx.fillStyle = 'rgba(9,8,18,0.93)'; ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  const seenAny = (room, x) => { const set = s.seen[room]; return !!set && set.has(Math.floor(x / BIN)); };
  // the joins between rooms first, under everything: a dotted line from each exit to where it leads
  for (const room in world.rooms) { if (!s.seen[room]) continue; const R = world.rooms[room], L = levels[room], T = tops(L);
    for (const e of R.exits || []) { if (!e.to || !s.seen[e.to[0]]) continue; const R2 = world.rooms[e.to[0]], en = R2.entries[e.to[1]];
      const ex = Math.max(0, Math.min(L.width - 1, (e.x0 + e.x1) / 2)), ey = T[Math.floor(ex)] + 0.5;
      ctx.strokeStyle = 'rgba(243,230,204,0.45)'; ctx.lineWidth = Math.max(1, k * 0.35); ctx.setLineDash([k * 1.2, k * 1.4]);
      ctx.beginPath(); ctx.moveTo(X(room, ex), Y(room, ey)); ctx.lineTo(X(e.to[0], en[0]), Y(e.to[0], en[1] + 0.5)); ctx.stroke(); ctx.setLineDash([]); } }
  for (const room in world.rooms) {
    const L = levels[room], R = world.rooms[room], T = tops(L), opened = (s.opened || {})[room] || {};
    if (!s.seen[room]) continue;
    const floor = Math.min(...T) - 3, LAND = R.map.tint || LAND0;
    // the ground: a column for every tile, bright where he has seen it, a faint ghost where he hasn't
    for (let x = 0; x < L.width; x++) { if (!seenAny(room, x)) continue; ctx.fillStyle = LAND;
      ctx.fillRect(X(room, x), Y(room, T[x]), k + 0.6, (T[x] - floor) * ky); }
    // the walking line along the top of the ground, where seen
    ctx.strokeStyle = EDGE; ctx.lineWidth = Math.max(1.2, k * 0.45); ctx.beginPath(); let pen = false;
    for (let x = 0; x <= L.width; x++) { const xx = Math.min(x, L.width - 1);
      if (x < L.width && seenAny(room, x)) { if (!pen) { ctx.moveTo(X(room, x), Y(room, T[xx])); pen = true; } else { ctx.lineTo(X(room, x), Y(room, T[xx])); }
        if (x + 1 < L.width && T[x + 1] !== T[x]) { ctx.lineTo(X(room, x + 1), Y(room, T[xx])); ctx.lineTo(X(room, x + 1), Y(room, T[x + 1])); } else ctx.lineTo(X(room, x + 1), Y(room, T[xx])); }
      else pen = false; }
    ctx.stroke();
    for (const sl of L.slabs || []) if (seenAny(room, (sl.x0 + sl.x1) / 2)) { ctx.fillStyle = LAND; ctx.fillRect(X(room, sl.x0), Y(room, sl.y1), (sl.x1 - sl.x0) * k, (sl.y1 - sl.y0) * ky);
      ctx.strokeStyle = EDGE; ctx.lineWidth = Math.max(1, k * 0.3); ctx.beginPath(); ctx.moveTo(X(room, sl.x0), Y(room, sl.y1)); ctx.lineTo(X(room, sl.x1), Y(room, sl.y1)); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,244,220,0.85)'; ctx.lineWidth = Math.max(1, k * 0.35);
    for (const p of L.planks || []) if (seenAny(room, (p.x0 + p.x1) / 2)) {   // ghost paths: a faint dash until he has what shows them, then teal
      const ghost = !!p.needs, lit = ghost && (s.has || {})[p.needs];
      ctx.save(); if (ghost) { ctx.strokeStyle = lit ? TEAL : 'rgba(114,224,210,0.35)'; if (!lit) ctx.setLineDash([k * 0.5, k * 0.7]); }
      ctx.beginPath(); ctx.moveTo(X(room, p.x0), Y(room, p.y)); ctx.lineTo(X(room, p.x1), Y(room, p.y)); ctx.stroke(); ctx.restore(); }
    for (const wt of L.water || []) for (let x = wt.x0; x < wt.x1; x++) if (seenAny(room, x)) { ctx.fillStyle = WATER; ctx.fillRect(X(room, x), Y(room, wt.top), k + 0.6, (wt.top - T[x]) * ky); }
    // the shortcuts: shut (a red dash) or open (a solid line in teal)
    for (const gt of L.gates || []) { const rects = opened[gt.id] ? gt.open : gt.closed; const any = (gt.closed.concat(gt.open)).some((r) => seenAny(room, (r[0] + r[1]) / 2)); if (!any) continue;
      for (const r of (rects.length ? rects : gt.open)) { ctx.strokeStyle = opened[gt.id] ? TEAL : ROSE; ctx.lineWidth = Math.max(1.2, k * 0.5); if (!opened[gt.id]) ctx.setLineDash([k * 0.8, k * 0.6]);
        ctx.strokeRect(X(room, r[0]), Y(room, r[3]), (r[1] - r[0]) * k, (r[3] - r[2]) * ky); ctx.setLineDash([]); } }
    // the cottage and the benches (rest points), the exits
    if (L.house && R.house !== null) glyph(ctx, 'house', X(room, L.house.x), Y(room, L.house.y + 1.6), k);
    if (L.bench && seenAny(room, L.bench.x0)) glyph(ctx, s.rest && s.rest.room === room && s.rest.entry === 'bench' ? 'benchOn' : 'bench', X(room, (L.bench.x0 + L.bench.x1) / 2), Y(room, T[Math.floor(L.bench.x0)] + 0.9), k);
    for (const e of R.exits || []) { if (e.rest) continue; const ex = Math.max(0.5, Math.min(L.width - 0.5, (e.x0 + e.x1) / 2)); if (!seenAny(room, ex)) continue;
      glyph(ctx, e.door ? (e.needs && !(s.has || {})[e.needs] ? 'doorShut' : 'door') : (ex < L.width / 2 ? 'left' : 'right'), X(room, ex), Y(room, T[Math.floor(ex)] + 1.4), k); }
    // late in the game, the wisps still out there, in the parts he has seen
    for (const i of (s.lost || {})[room] || []) { const [wx, wy] = L.wisps[i]; if (!seenAny(room, wx)) continue; const cx = X(room, wx), cy = Y(room, wy), q = 0.6 + 0.4 * Math.sin((s.t || 0) * 2.2 + i * 1.9);
      for (const [r, a] of [[9, 0.14], [6, 0.2], [3.6, 0.4]]) { ctx.fillStyle = `rgba(150,210,255,${a * q})`; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill(); } ctx.fillStyle = '#eaf7ff'; ctx.beginPath(); ctx.arc(cx, cy, 1.8, 0, Math.PI * 2); ctx.fill(); }
    // the room's name, over its middle, with the wisps found in it
    const set = s.seen[room], seenX = [...set].map((b) => b * BIN).filter((x) => x < L.width), mid = (Math.min(...seenX) + Math.max(...seenX) + BIN) / 2;
    const hi = Math.max(...T, ...(L.slabs || []).map((sl) => sl.y1), ...(L.planks || []).map((p) => p.y));
    const lab = R.label + (s.found && s.found[room] !== undefined ? ',  ' + s.found[room] + ' of ' + (L.wisps || []).length + ' wisps' : '');
    ctx.fillStyle = INK; ctx.font = `italic ${Math.round(Math.max(13, Math.min(20, h * 0.024)))}px Georgia, serif`; ctx.textAlign = 'center';
    ctx.fillText(lab, X(room, mid), R.map.below ? Y(room, floor) + h * 0.03 : Y(room, hi + 4));
  }
  // Clawd: a warm dot with a slow ring
  if (s.at && world.rooms[s.at.room]) { const cx = X(s.at.room, s.at.x), cy = Y(s.at.room, s.at.y + 0.5), ph = ((s.t || 0) % 1.6) / 1.6;
    ctx.strokeStyle = `rgba(255,170,110,${0.8 * (1 - ph)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 4 + ph * 12, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#ff9a5c'; ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff1dc'; ctx.lineWidth = 1.5; ctx.stroke(); }
  // title and a legend
  ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = `600 ${Math.round(Math.max(18, h * 0.045))}px Georgia, serif`; ctx.fillText('The valley', pad, h * 0.07);
  ctx.font = `${Math.round(Math.max(11, h * 0.022))}px system-ui, sans-serif`; ctx.fillStyle = 'rgba(243,230,204,0.75)';
  const keys = Object.keys(s.has || {}), legend = ['you are the orange dot', 'benches and the cottage are rest points', 'a red dash is a shortcut still shut', ...(s.lost ? ['small lights are wisps still out there'] : []), keys.length ? 'found: ' + keys.join(', ') : 'no keys found yet'];
  let row = '', rows = []; const wide = (t) => (ctx.measureText ? ctx.measureText(t).width : t.length * h * 0.0115); for (const t of legend) { const next = row ? row + '   ·   ' + t : t; if (row && wide(next) > w - 2 * pad) { rows.push(row); row = t; } else row = next; } rows.push(row);
  rows.forEach((t, i) => ctx.fillText(t, pad, h - h * (0.06 + 0.035 * (rows.length - 1 - i))));
  ctx.textAlign = 'right'; ctx.fillText('Q or Esc closes the map', w - pad, h * 0.07);
  ctx.restore();
}
function glyph(ctx, kind, x, y, k) {
  const r = Math.max(4, Math.min(9, k * 2.2));
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 1.5;
  if (kind === 'house') { ctx.fillStyle = AMBER; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(-r, -r); ctx.lineTo(0, -r * 1.8); ctx.lineTo(r, -r); ctx.lineTo(r, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3a2410'; ctx.fillRect(-r * 0.25, -r * 0.7, r * 0.5, r * 0.7); }
  else if (kind === 'bench' || kind === 'benchOn') { ctx.strokeStyle = kind === 'benchOn' ? AMBER : INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-r, 0); ctx.lineTo(r, 0); ctx.moveTo(-r * 0.7, 0); ctx.lineTo(-r * 0.7, r * 0.6); ctx.moveTo(r * 0.7, 0); ctx.lineTo(r * 0.7, r * 0.6); ctx.moveTo(-r, -r * 0.6); ctx.lineTo(r, -r * 0.6); ctx.stroke(); }
  else if (kind === 'door' || kind === 'doorShut') { ctx.strokeStyle = kind === 'door' ? INK : ROSE; ctx.beginPath(); ctx.moveTo(-r * 0.6, r * 0.3); ctx.lineTo(-r * 0.6, -r); ctx.arc(0, -r, r * 0.6, Math.PI, 0); ctx.lineTo(r * 0.6, r * 0.3); ctx.stroke(); }
  else { const d = kind === 'left' ? -1 : 1; ctx.strokeStyle = INK; ctx.beginPath(); ctx.moveTo(-d * r * 0.4, -r * 0.6); ctx.lineTo(d * r * 0.5, 0); ctx.lineTo(-d * r * 0.4, r * 0.6); ctx.stroke(); }
  ctx.restore();
}
root.CLAWDVANIA_MAP = { draw, markSeen, pack, unpack, BIN, bounds };
})(typeof window !== 'undefined' ? window : globalThis);
