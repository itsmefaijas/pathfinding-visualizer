/* Grid path search. Browser: window.Path. Node: require('./path.js').
   grid: {w, h, walls: Set of index, weights: Map index → cost}. Searches yield {op:'visit', i} and return {path, cost, visited}. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Path = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  function Heap() { this.a = []; }
  Heap.prototype.push = function (p, v) { var a = this.a; a.push([p, v]); var i = a.length - 1; while (i) { var j = (i - 1) >> 1; if (a[j][0] <= a[i][0]) break; var t = a[i]; a[i] = a[j]; a[j] = t; i = j; } };
  Heap.prototype.pop = function () { var a = this.a, top = a[0], last = a.pop(); if (a.length) { a[0] = last; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l][0] < a[m][0]) m = l; if (r < a.length && a[r][0] < a[m][0]) m = r; if (m === i) break; var t = a[i]; a[i] = a[m]; a[m] = t; i = m; } } return top; };
  Heap.prototype.size = function () { return this.a.length; };
  function neighbours(g, i) { var x = i % g.w, y = (i / g.w) | 0, out = []; if (y > 0) out.push(i - g.w); if (x < g.w - 1) out.push(i + 1); if (y < g.h - 1) out.push(i + g.w); if (x > 0) out.push(i - 1); return out.filter(function (n) { return !g.walls.has(n); }); }
  function cost(g, i) { return (g.weights && g.weights.get(i)) || 1; }
  function dist(g, a, b) { return Math.abs(a % g.w - b % g.w) + Math.abs(((a / g.w) | 0) - ((b / g.w) | 0)); }
  function trace(prev, s, t) { if (t !== s && prev[t] === undefined) return []; var p = [t]; while (p[0] !== s) p.unshift(prev[p[0]]); return p; }
  function pathCost(g, p) { var c = 0; for (var i = 1; i < p.length; i++) c += cost(g, p[i]); return c; }
  var ALGOS = {
    bfs: { name: 'Breadth-first search', weighted: false, shortest: true, about: 'Explores in rings around the start. Finds the fewest steps, but ignores weights.',
      run: function* (g, s, t) { var prev = {}, seen = new Set([s]), q = [s], n = 0; while (q.length) { var c = q.shift(); n++; yield { op: 'visit', i: c }; if (c === t) break; neighbours(g, c).forEach(function (x) { if (!seen.has(x)) { seen.add(x); prev[x] = c; q.push(x); } }); } return done(g, prev, s, t, n); } },
    dfs: { name: 'Depth-first search', weighted: false, shortest: false, about: 'Goes as deep as it can down one route before backing up. Finds a path, often not the shortest.',
      run: function* (g, s, t) { var prev = {}, seen = new Set(), st = [s], n = 0; while (st.length) { var c = st.pop(); if (seen.has(c)) continue; seen.add(c); n++; yield { op: 'visit', i: c }; if (c === t) break; var nb = neighbours(g, c).reverse(); nb.forEach(function (x) { if (!seen.has(x)) { prev[x] = c; st.push(x); } }); } return done(g, prev, s, t, n); } },
    dijkstra: { name: "Dijkstra's algorithm", weighted: true, shortest: true, about: 'Always expands the cheapest cell found so far. Finds the lowest-cost path, weights included.',
      run: function* (g, s, t) { return yield* best(g, s, t, function () { return 0; }); } },
    astar: { name: 'A* search', weighted: true, shortest: true, about: 'Like Dijkstra, but also aims toward the target using the straight-line grid distance, so it explores fewer cells.',
      run: function* (g, s, t) { return yield* best(g, s, t, function (i) { return dist(g, i, t); }); } },
    greedy: { name: 'Greedy best-first', weighted: true, shortest: false, about: 'Only looks at how close each cell is to the target. Very fast, but the path can be longer.',
      run: function* (g, s, t) { return yield* best(g, s, t, function (i) { return dist(g, i, t); }, true); } }
  };
  function* best(g, s, t, h, greedy) {
    var d = {}, prev = {}, closed = new Set(), q = new Heap(), n = 0; d[s] = 0; q.push(h(s), s);
    while (q.size()) {
      var c = q.pop()[1]; if (closed.has(c)) continue; closed.add(c); n++; yield { op: 'visit', i: c }; if (c === t) break;
      neighbours(g, c).forEach(function (x) { if (closed.has(x)) return; var nd = d[c] + cost(g, x); if (d[x] === undefined || nd < d[x]) { d[x] = nd; prev[x] = c; q.push(greedy ? h(x) : nd + h(x), x); } });
    }
    return done(g, prev, s, t, n);
  }
  function done(g, prev, s, t, n) { var p = trace(prev, s, t); return { path: p, cost: p.length ? pathCost(g, p) : Infinity, visited: n }; }
  function solve(name, g, s, t) { var it = ALGOS[name].run(g, s, t), x; while (!(x = it.next()).done); return x.value; }
  function grid(w, h) { return { w: w, h: h, walls: new Set(), weights: new Map() }; }
  /** random walls (density 0..1) keeping start and target free */
  function scatter(g, density, r, keep) { r = r || Math.random; for (var i = 0; i < g.w * g.h; i++) if (keep.indexOf(i) < 0 && r() < density) g.walls.add(i); return g; }
  /** parse a text map: # wall, ~ weight 5, S start, T target, . empty */
  function parse(lines) { var g = grid(lines[0].length, lines.length), s = -1, t = -1; lines.forEach(function (l, y) { Array.from(l).forEach(function (ch, x) { var i = y * g.w + x; if (ch === '#') g.walls.add(i); else if (ch === '~') g.weights.set(i, 5); else if (ch === 'S') s = i; else if (ch === 'T') t = i; }); }); return { grid: g, start: s, target: t }; }
  return { ALGOS: ALGOS, solve: solve, grid: grid, scatter: scatter, parse: parse, neighbours: neighbours, dist: dist, Heap: Heap };
});
