// Builds a room's world away from the page's own thread, so the game keeps running while the next room is made
// (walk/page.js, "the rooms"). The page's first message names the scripts to load: the engine, the levels, the world.
'use strict';
self.onmessage = (e) => {
  const m = e.data;
  if (m.scripts) { importScripts(...m.scripts); return; }
  const LV = m.room ? self.CLAWDVANIA_WORLD.roomLevel(self.CLAWDVANIA_LEVELS, m.level, { night: m.night }) : self.CLAWDVANIA_LEVELS[m.level];
  const world = makeEngine(LV).build(m.quality).world, move = [];
  for (const c of world) move.push(c.v.buffer, c.i.buffer);
  self.postMessage({ key: m.key, world }, move);
};
