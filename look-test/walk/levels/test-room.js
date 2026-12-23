// Clawdvania level: a small test room for Clawd's moves and animation (and the smallest example of a level).
// Open it with walk-25d.html?level=test-room. A flat start, a wall to cling to, a high ledge to fall from,
// a bridge to drop through, a bench to sit on. Uses only the engine's own features: no decorate hook.
(function (root) {
(root.CLAWDVANIA_LEVELS = root.CLAWDVANIA_LEVELS || {})['test-room'] = {
  name: 'Test room',
  width: 60, zb: -5.2, zf: 1.4,
  ground: [[0, 18, 4], [18, 22, 9], [22, 30, 4], [30, 36, 10], [36, 44, 4], [44, 60, 4]],
  slabs: [{ x0: 26, x1: 28, y0: 6, y1: 7 }],
  planks: [{ x0: 38, x1: 43, y: 7 }],
  wisps: [[12, 7], [24, 8], [33, 12], [40, 9]],
  start: [4, 4],
  bench: { x0: 48.6, x1: 51.4, z: -0.55 },
  regions: [{ id: 'room', x1: 60, growth: 0.7, trees: 'grove', flowers: 0.3, chord: [0, 4, 7, 12] }],
  lookBlend: [1e6, 1e6 + 1],
  treesBack: [[8, -4.4, 1.0], [26, -4.5, 1.1], [46, -4.4, 0.9]],
  shafts: [[10, -4], [30, -3.5], [50, -4]],
  clearForeground: [[0, 60]],
};
})(typeof window !== 'undefined' ? window : globalThis);
