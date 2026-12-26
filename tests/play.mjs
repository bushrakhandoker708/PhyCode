// The game with Phi: the bird follows the spark, stays inside, and the numbers are the same on a slow computer. Run: node --no-warnings --experimental-strip-types tests/play.mjs
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { beside, birdSize, follow, inside, lean, lengthOf, loop, nibOf, resting, SURPRISES, THROW } from "../src/phi/play.ts";

let n = 0;
for (const room of [{ width: 280, height: 230 }, { width: 384, height: 420 }, { width: 900, height: 500 }]) {
  const size = birdSize(room);
  const whole = (p) => p.x >= size * 0.39 && p.x <= room.width - size * 0.39 && p.y >= size * 0.39 && p.y <= room.height - size * 0.39;
  for (let x = -50; x < room.width + 60; x += 37) for (let y = -50; y < room.height + 60; y += 37) {
    const spark = inside({ x, y }, room);
    const goal = beside(spark, room);
    assert.ok(whole(goal), `${x} ${y}`);
    for (const fps of [60, 7]) {
      let bird = { x: room.width / 2, y: room.height / 2, vx: 0, vy: 0 };
      for (let t = 0; t < 2.5; t += 1 / fps) {
        bird = follow(bird, goal, 1 / fps, room);
        assert.ok(whole(bird) && Math.abs(lean(bird)) <= 16);
      }
      assert.ok(resting(bird, goal), `${fps} pictures a second`);
      n++;
    }
  }
  const from = { x: room.width * 0.3, y: room.height * 0.68 };
  const path = Array.from({ length: 60 }, (_, i) => loop(from, room, i / 59));
  assert.deepEqual(path[0], from);
  assert.ok(lengthOf(path) > room.width * 0.6 && path.every((p) => p.x >= 26 && p.x <= room.width - 26 && p.y >= 26 && p.y <= room.height - 26));
  // It follows with a small delay, not at once.
  const late = follow({ ...beside(from, room), vx: 0, vy: 0 }, beside(path[59], room), 0.05, room);
  assert.ok(Math.abs(late.x - beside(from, room).x) < Math.abs(beside(path[59], room).x - beside(from, room).x) * 0.4);
  assert.ok(nibOf({ x: 100, y: 100 }, room).x < 100 && nibOf({ x: 100, y: 100 }, room).y > 100);
}
// Every surprise opens a page that exists.
const page = (href) => ["", "/index", "/[id]", "/[equation]"].some((end) => existsSync(new URL(`../src/pages${end.startsWith("/[") ? href.replace(/\/[^/]+$/, "") : href}${end}.tsx`, import.meta.url)));
for (const { href, ask, go } of SURPRISES) assert.ok(page(href) && ask.en && ask.bn && go.en && go.bn, href);
assert.ok(page(THROW));
console.log(`play ok: ${n} flights, the bird always inside`);
