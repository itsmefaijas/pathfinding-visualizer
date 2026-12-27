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
  function neighbours(g, i) {
    var x = i % g.w, y = (i / g.w) | 0, out = [], W = g.walls; if (y > 0) out.push(i - g.w); if (x < g.w - 1) out.push(i + 1); if (y < g.h - 1) out.push(i + g.w); if (x > 0) out.push(i - 1);
    out = out.filter(function (n) { return !W.has(n); });
    if (g.diag) { // diagonal steps, never squeezing between two walls at a corner
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (d) { var nx = x + d[0], ny = y + d[1]; if (nx < 0 || ny < 0 || nx >= g.w || ny >= g.h) return; var n = ny * g.w + nx; if (W.has(n) || W.has(y * g.w + nx) || W.has(ny * g.w + x)) return; out.push(n); });
    }
    return out;
  }
  function isDiag(g, a, b) { return a % g.w !== b % g.w && ((a / g.w) | 0) !== ((b / g.w) | 0); }
  /** cost of stepping from a into b; a diagonal step costs 1.4 times as much */
  function step(g, a, b) { var c = (g.weights && g.weights.get(b)) || 1; return a != null && isDiag(g, a, b) ? Math.round(c * 14) / 10 : c; }
  function cost(g, i) { return (g.weights && g.weights.get(i)) || 1; }
  function dist(g, a, b) { var dx = Math.abs(a % g.w - b % g.w), dy = Math.abs(((a / g.w) | 0) - ((b / g.w) | 0)); return g.diag ? Math.max(dx, dy) + 0.4 * Math.min(dx, dy) : dx + dy; }
  function trace(prev, s, t) { if (t !== s && prev[t] === undefined) return []; var p = [t]; while (p[0] !== s) p.unshift(prev[p[0]]); return p; }
  function pathCost(g, p) { var c = 0; for (var i = 1; i < p.length; i++) c += step(g, p[i - 1], p[i]); return Math.round(c * 10) / 10; }
  var ALGOS = {
    bfs: { name: 'Breadth-first search', weighted: false, shortest: true, about: 'Explores in rings around the start. Finds the fewest steps, but ignores weights.',
      run: function* (g, s, t) { var prev = {}, seen = new Set([s]), q = [s], n = 0; while (q.length) { var c = q.shift(); n++; yield { op: 'visit', i: c }; if (c === t) break; neighbours(g, c).forEach(function (x) { if (!seen.has(x)) { seen.add(x); prev[x] = c; q.push(x); } }); } return done(g, prev, s, t, n); } },
    dfs: { name: 'Depth-first search', weighted: false, shortest: false, about: 'Goes as deep as it can down one route before backing up. Finds a path, often not the shortest.',
      run: function* (g, s, t) { var prev = {}, seen = new Set(), st = [s], n = 0; while (st.length) { var c = st.pop(); if (seen.has(c)) continue; seen.add(c); n++; yield { op: 'visit', i: c }; if (c === t) break; var nb = neighbours(g, c).reverse(); nb.forEach(function (x) { if (!seen.has(x)) { prev[x] = c; st.push(x); } }); } return done(g, prev, s, t, n); } },
    dijkstra: { name: "Dijkstra's algorithm", weighted: true, shortest: true, about: 'Always expands the cheapest cell found so far. Finds the lowest-cost path, weights included.',
      run: function* (g, s, t) { return yield* best(g, s, t, function () { return 0; }); } },
    astar: { name: 'A* search', weighted: true, shortest: true, about: 'Like Dijkstra, but also aims toward the target using the straight-line grid distance, so it explores fewer cells.',
      run: function* (g, s, t) { return yield* best(g, s, t, function (i) { return dist(g, i, t); }); } },
    bidir: { name: 'Bidirectional BFS', weighted: false, shortest: true, about: 'Two breadth-first searches, one from each end, that stop when they meet in the middle. Explores about half as many cells as one search.',
      run: function* (g, s, t) {
        if (s === t) { yield { op: 'visit', i: s }; return done(g, {}, s, t, 1); }
        var pa = {}, pb = {}, sa = new Set([s]), sb = new Set([t]), qa = [s], qb = [t], n = 0, meet = -1;
        while (qa.length && qb.length && meet < 0) {
          var fromA = qa.length <= qb.length, q = fromA ? qa : qb, mine = fromA ? sa : sb, other = fromA ? sb : sa, prev = fromA ? pa : pb, size = q.length;
          for (var k = 0; k < size && meet < 0; k++) { var c = q.shift(); n++; yield { op: 'visit', i: c, side: fromA ? 'a' : 'b' };
            neighbours(g, c).forEach(function (x) { if (meet >= 0 || mine.has(x)) return; mine.add(x); prev[x] = c; q.push(x); if (other.has(x)) meet = x; }); }
        }
        if (meet < 0) return { path: [], cost: Infinity, visited: n };
        var left = [meet]; while (left[0] !== s) left.unshift(pa[left[0]]); var x = meet; while (x !== t) { x = pb[x]; left.push(x); }
        return { path: left, cost: pathCost(g, left), visited: n };
      } },
    greedy: { name: 'Greedy best-first', weighted: true, shortest: false, about: 'Only looks at how close each cell is to the target. Very fast, but the path can be longer.',
      run: function* (g, s, t) { return yield* best(g, s, t, function (i) { return dist(g, i, t); }, true); } }
  };
  function* best(g, s, t, h, greedy) {
    var d = {}, prev = {}, closed = new Set(), q = new Heap(), n = 0; d[s] = 0; q.push(h(s), s);
    while (q.size()) {
      var c = q.pop()[1]; if (closed.has(c)) continue; closed.add(c); n++; yield { op: 'visit', i: c }; if (c === t) break;
      neighbours(g, c).forEach(function (x) { if (closed.has(x)) return; var nd = d[c] + step(g, c, x); if (d[x] === undefined || nd < d[x]) { d[x] = nd; prev[x] = c; q.push(greedy ? h(x) : nd + h(x), x); } });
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
  /** a perfect maze (one route between any two cells) carved by a random walk; works best on odd sizes */
  function maze(g, r) {
    r = r || Math.random; g.walls = new Set(); g.weights = new Map(); for (var i = 0; i < g.w * g.h; i++) g.walls.add(i);
    var cell = function (x, y) { return y * g.w + x; }, st = [[1, 1]]; g.walls.delete(cell(1, 1));
    while (st.length) {
      var c = st[st.length - 1], opts = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(function (d) { return [c[0] + d[0], c[1] + d[1], d]; }).filter(function (n) { return n[0] > 0 && n[1] > 0 && n[0] < g.w - 1 && n[1] < g.h - 1 && g.walls.has(cell(n[0], n[1])); });
      if (!opts.length) { st.pop(); continue; }
      var n = opts[Math.floor(r() * opts.length)]; g.walls.delete(cell(c[0] + n[2][0] / 2, c[1] + n[2][1] / 2)); g.walls.delete(cell(n[0], n[1])); st.push([n[0], n[1]]);
    }
    return g;
  }
  /** rooms and corridors: split the space with walls that each have one gap */
  function division(g, r) {
    r = r || Math.random; g.walls = new Set(); g.weights = new Map();
    for (var x = 0; x < g.w; x++) { g.walls.add(x); g.walls.add((g.h - 1) * g.w + x); } for (var y = 0; y < g.h; y++) { g.walls.add(y * g.w); g.walls.add(y * g.w + g.w - 1); }
    (function split(x0, y0, x1, y1) {
      var w = x1 - x0, h = y1 - y0; if (w < 2 || h < 2) return;
      var horiz = w < h ? true : h < w ? false : r() < 0.5, k, gap;
      if (horiz) { var ys = []; for (k = y0 + 1; k < y1; k += 2) ys.push(k); if (!ys.length) return; var wy = ys[Math.floor(r() * ys.length)], xs = []; for (k = x0; k <= x1; k += 2) xs.push(k); gap = xs[Math.floor(r() * xs.length)]; for (k = x0; k <= x1; k++) if (k !== gap) g.walls.add(wy * g.w + k); split(x0, y0, x1, wy - 1); split(x0, wy + 1, x1, y1); }
      else { var xs2 = []; for (k = x0 + 1; k < x1; k += 2) xs2.push(k); if (!xs2.length) return; var wx = xs2[Math.floor(r() * xs2.length)], ys2 = []; for (k = y0; k <= y1; k += 2) ys2.push(k); gap = ys2[Math.floor(r() * ys2.length)]; for (k = y0; k <= y1; k++) if (k !== gap) g.walls.add(k * g.w + wx); split(x0, y0, wx - 1, y1); split(wx + 1, y0, x1, y1); }
    })(1, 1, g.w - 2, g.h - 2);
    return g;
  }
  /** patches of heavy ground (mud) */
  function terrain(g, r, patches) { r = r || Math.random; for (var p = 0; p < (patches || 6); p++) { var cx = Math.floor(r() * g.w), cy = Math.floor(r() * g.h), rad = 2 + Math.floor(r() * 4); for (var y = cy - rad; y <= cy + rad; y++) for (var x = cx - rad; x <= cx + rad; x++) if (x >= 0 && y >= 0 && x < g.w && y < g.h && (x - cx) * (x - cx) + (y - cy) * (y - cy) <= rad * rad) { var i = y * g.w + x; if (!g.walls.has(i)) g.weights.set(i, 5); } } return g; }
  /** start → checkpoint → target, joined into one path */
  function via(name, g, s, v, t) { var a = solve(name, g, s, v), b = solve(name, g, v, t); if (!a.path.length || !b.path.length) return { path: [], cost: Infinity, visited: a.visited + b.visited }; var p = a.path.concat(b.path.slice(1)); return { path: p, cost: pathCost(g, p), visited: a.visited + b.visited }; }
  /** text map lines, the reverse of parse() */
  function serialize(g, s, t) { var out = []; for (var y = 0; y < g.h; y++) { var l = ''; for (var x = 0; x < g.w; x++) { var i = y * g.w + x; l += i === s ? 'S' : i === t ? 'T' : g.walls.has(i) ? '#' : g.weights.has(i) ? '~' : '.'; } out.push(l); } return out; }
  /** short code for a link: width x height then run-lengths, e.g. 5x3:S4.... */
  function encode(g, s, t) { var flat = serialize(g, s, t).join(''), out = '', i = 0; while (i < flat.length) { var c = flat[i], n = 1; while (flat[i + n] === c) n++; out += (n > 1 ? n : '') + c; i += n; } return g.w + 'x' + g.h + ':' + out.replace(/\./g, '-').replace(/#/g, 'w').replace(/~/g, 'm'); }
  function decode(code) { var m = /^(\d+)x(\d+):(.*)$/.exec(String(code || '')); if (!m) return null; var w = +m[1], h = +m[2], flat = ''; m[3].replace(/(\d*)([-wmST])/g, function (_, n, c) { flat += new Array((+n || 1) + 1).join({ '-': '.', w: '#', m: '~', S: 'S', T: 'T' }[c]); }); if (flat.length !== w * h || w > 200 || h > 200) return null; var lines = []; for (var y = 0; y < h; y++) lines.push(flat.slice(y * w, y * w + w)); return parse(lines); }
  return { maze: maze, division: division, terrain: terrain, via: via, serialize: serialize, encode: encode, decode: decode, step: step, ALGOS: ALGOS, solve: solve, grid: grid, scatter: scatter, parse: parse, neighbours: neighbours, dist: dist, Heap: Heap };
});
