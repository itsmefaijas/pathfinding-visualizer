const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../path.js');
const open = P.parse(['S....', '.###.', '....T']);
const weighted = P.parse(['S~~~T', '.....', '.....']);
const blocked = P.parse(['S.#..', '..#..', '..#.T']);
test('shortest paths', () => {
  for (const a of ['bfs', 'dijkstra', 'astar']) { const r = P.solve(a, open.grid, open.start, open.target); assert.equal(r.path.length - 1, 6, a); assert.equal(r.path[0], open.start); assert.equal(r.path.at(-1), open.target); }
  const d = P.solve('dfs', open.grid, open.start, open.target); assert.ok(d.path.length - 1 >= 6);
  const g = P.solve('greedy', open.grid, open.start, open.target); assert.ok(g.path.length > 0);
});
test('weights', () => {
  assert.equal(P.solve('bfs', weighted.grid, weighted.start, weighted.target).cost, 16);
  assert.equal(P.solve('dijkstra', weighted.grid, weighted.start, weighted.target).cost, 6);
  assert.equal(P.solve('astar', weighted.grid, weighted.start, weighted.target).cost, 6);
});
test('no path and efficiency', () => {
  for (const a of Object.keys(P.ALGOS)) { const r = P.solve(a, blocked.grid, blocked.start, blocked.target); assert.deepEqual(r.path, [], a); assert.equal(r.cost, Infinity); }
  const big = P.grid(30, 30); const s = 0, t = 30 * 30 - 1;
  assert.ok(P.solve('astar', big, s, t).visited < P.solve('dijkstra', big, s, t).visited);
  const h = new P.Heap(); [5, 1, 4, 2, 3].forEach(v => h.push(v, v)); assert.deepEqual([1, 2, 3, 4, 5].map(() => h.pop()[0]), [1, 2, 3, 4, 5]);
});
test('diagonal moves', () => {
  const m = P.parse(['S....', '.....', '....T']); m.grid.diag = true;
  const r = P.solve('astar', m.grid, m.start, m.target); assert.equal(r.path.length - 1, 4); assert.equal(r.cost, 2 * 1.4 + 2);
  assert.equal(P.solve('dijkstra', m.grid, m.start, m.target).cost, r.cost);
  const corner = P.parse(['S#', '#T']); corner.grid.diag = true; assert.deepEqual(P.solve('bfs', corner.grid, corner.start, corner.target).path, []);
});
test('bidirectional BFS', () => {
  const r = P.solve('bidir', open.grid, open.start, open.target); assert.equal(r.path.length - 1, 6); assert.equal(r.path[0], open.start); assert.equal(r.path.at(-1), open.target);
  for (let k = 1; k < r.path.length; k++) assert.ok(P.neighbours(open.grid, r.path[k - 1]).includes(r.path[k]));
  const big = P.grid(31, 31); assert.ok(P.solve('bidir', big, 0, 960).visited < P.solve('bfs', big, 0, 960).visited);
  assert.deepEqual(P.solve('bidir', blocked.grid, blocked.start, blocked.target).path, []);
});
test('mazes, terrain, checkpoint', () => {
  const g = P.maze(P.grid(21, 15), P.rng ? P.rng(1) : (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })());
  const s = 21 + 1, t = 13 * 21 + 19; assert.ok(!g.walls.has(s) && !g.walls.has(t)); assert.ok(P.solve('bfs', g, s, t).path.length > 0);
  const d = P.division(P.grid(21, 15), Math.random); assert.ok(P.solve('bfs', d, s, t).path.length > 0);
  const tr = P.terrain(P.grid(20, 20), Math.random, 3); assert.ok(tr.weights.size > 0);
  const v = P.via('astar', open.grid, open.start, 4, open.target); assert.equal(v.path[0], open.start); assert.ok(v.path.includes(4)); assert.equal(v.path.at(-1), open.target);
});
test('save and share', () => {
  assert.deepEqual(P.serialize(open.grid, open.start, open.target), ['S....', '.###.', '....T']);
  const code = P.encode(weighted.grid, weighted.start, weighted.target); assert.equal(code, '5x3:S3mT10-');
  const back = P.decode(code); assert.deepEqual(P.serialize(back.grid, back.start, back.target), ['S~~~T', '.....', '.....']);
  assert.equal(P.decode('bad'), null); assert.equal(P.decode('5x3:S'), null);
});
