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
