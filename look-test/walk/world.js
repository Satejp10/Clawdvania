// Clawdvania: the world. The acts (walk/levels/*.js) are rooms of one world, joined at the cottage, the hub
// (Firelink, in Dark Souls' terms; see .claude/context/plans/world.md). This file is data only: which rooms there are,
// how each one changes when it's played as part of the world, and where its exits lead.
//
//   rooms[key]        a level in CLAWDVANIA_LEVELS, played as a room; its fields override the level's own
//                     (house: null takes the cottage out of a room that isn't the hub, startHas: {} means he
//                      only has what he has found, endWhen: null and door: undefined mean the room never ends)
//   exits             [{ id, x0, x1, y0, y1, to: [room, entry], door, rest, needs, label, lockedLabel }]: walking into
//                     the box leaves the room; door: true needs Down; rest: true is the cottage door (go in, rest, save);
//                     needs: an ability that must be found first, gate: a gate that must be open (lockedLabel says so at the door)
//   entries           { id: [x, y, face] }: where he arrives (x is his centre); every room also gets 'bench'
//   map               where the room sits on the world map, in tiles: { x, y } is the room's x = 0, y = 0
//   night             the hub's look once he has rested there (the walk home happens at dusk once)
//
// The engine reads exits and entries (walk/engine.js); the page loads the next room when he leaves one
// (walk/page.js); check-walk25d.js searches the whole world (reach, soft-locks, keys before locks).
(function (root) {
const W = {
  name: 'The valley',
  start: ['walk-home', 'start'],
  home: ['walk-home', 'door'],
  rooms: {
    'walk-home': {
      label: 'The walk home',
      door: undefined, endWhen: null, next: null,
      exits: [
        { id: 'door', door: true, rest: true, x0: 287.4, x1: 290.4, label: 'go in and rest' },
        // the back path drops off a sheer bank into the Hollow, and nothing climbs back out of it without the Old Oak's
        // leaf (act 3 is built around the glide), so the gate stays shut until he has it: the Old Oak comes first
        { id: 'gate', door: true, x0: 294.6, x1: 297.4, to: ['mirror-lake', 'west'], needs: 'glide', label: 'the back path, down to the Hollow',
          lockedLabel: 'The back path drops into the Hollow. Clawd needs something to float down on.' },
        { id: 'east', x0: 299.3, x1: 400, to: ['old-oak', 'west'], label: 'east, to the Old Oak' },
      ],
      entries: { start: [6.6, 4, 1], door: [288.2, 10, 1], gate: [296, 10, -1], east: [298.2, 10, -1] },
      night: { lookBlend: [-20, -10] },
      map: { x: 0, y: 0, tint: '#8a5a3c' },
    },
    'old-oak': {
      label: 'The Old Oak',
      house: null, endWhen: null, next: null, startHas: {},
      exits: [{ id: 'west', x0: -50, x1: 0.75, to: ['walk-home', 'east'], label: 'west, home' },
        { id: 'east', x0: 139.3, x1: 200, to: ['lighthouse', 'west'], label: 'east, to the lighthouse cliffs' }],
      entries: { west: [1.7, 4, 1], east: [138.2, 4, -1] },
      map: { x: 300, y: 6, tint: '#4f7350' },
    },
    'mirror-lake': {
      label: 'The Hollow and Mirror Lake',
      house: null, endWhen: null, next: null, startHas: {},
      exits: [{ id: 'west', x0: -50, x1: 0.75, to: ['walk-home', 'gate'], label: 'up the back path, home' },
        { id: 'east', x0: 159.3, x1: 200, to: ['undertow', 'west'], label: 'east, into the caves' }],
      entries: { west: [1.7, 4, 1], east: [158.2, -16, -1] },
      map: { x: 286, y: -50, tint: '#3f7a7c', below: true },
    },
    'lighthouse': {
      label: 'The lighthouse cliffs',
      endWhen: null, next: null, startHas: {},
      exits: [{ id: 'west', x0: -50, x1: 0.75, to: ['old-oak', 'east'], label: 'west, to the Old Oak' },
        // the sea cave's grate: its bolt is on the caves' side, at the top of the Undertow's climb
        { id: 'grotto', door: true, x0: 114.4, x1: 117.4, y0: -1.5, y1: 2, to: ['undertow', 'top'], gate: 'grate', label: 'down into the caves',
          lockedLabel: 'An iron grate, bolted from the other side.' }],
      entries: { west: [1.7, 4, 1], grotto: [115.9, -1, -1] },
      map: { x: 440, y: 6, tint: '#5a6a96' },
    },
    // under the valley: it joins the two far branches, so the valley is a ring
    'undertow': {
      label: 'The Undertow',
      endWhen: null, next: null, startHas: {},
      exits: [{ id: 'west', x0: -50, x1: 0.75, to: ['mirror-lake', 'east'], label: 'west, to Mirror Lake' },
        { id: 'top', door: true, x0: 106.9, x1: 109.9, y0: 34, y1: 38, to: ['lighthouse', 'grotto'], gate: 'grate', label: 'up to the sea cave',
          lockedLabel: 'An iron grate. The bolt is on this side.' }],
      entries: { west: [1.7, -16, 1], top: [108.4, 35, 1] },
      map: { x: 446, y: -61, tint: '#66508e', below: true },
    },
  },
};
// the level as a room: its own data with the room's changes on top (and the night look once he has rested at home)
W.roomLevel = function (levels, key, opts) {
  const base = levels[key], room = W.rooms[key];
  const L = Object.assign({}, base, room, (opts && opts.night && room.night) || {});
  L.entries = Object.assign({}, room.entries);
  if (base.bench) L.entries.bench = [(base.bench.x0 + base.bench.x1) / 2, groundTop(base, (base.bench.x0 + base.bench.x1) / 2), 1];
  return L;
};
function groundTop(L, x) { for (const [x0, x1, top] of L.ground) if (x >= x0 && x < x1) return top; return 0; }
root.CLAWDVANIA_WORLD = W;
})(typeof window !== 'undefined' ? window : globalThis);
