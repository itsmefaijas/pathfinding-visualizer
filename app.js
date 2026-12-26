(function () {
  'use strict';
  var P = window.Path, $ = function (id) { return document.getElementById(id); };
  var W = window.innerWidth < 640 ? 21 : 41, H = window.innerWidth < 640 ? 25 : 21, g = P.grid(W, H), start = Math.floor(H / 2) * W + 3, target = Math.floor(H / 2) * W + W - 4, cells = [], timer = null, painting = false;
  Object.keys(P.ALGOS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = P.ALGOS[k].name; $('algo').appendChild(o); });
  $('algo').value = 'astar';
  var box = $('grid'); box.style.gridTemplateColumns = 'repeat(' + W + ',1fr)';
  for (var i = 0; i < W * H; i++) { var d = document.createElement('div'); d.dataset.i = i; box.appendChild(d); cells.push(d); }
  function paintCell(i) { var c = cells[i]; c.className = i === start ? 'start' : i === target ? 'target' : g.walls.has(i) ? 'wall' : g.weights.has(i) ? 'weight' : ''; }
  function paintAll() { for (var i = 0; i < W * H; i++) paintCell(i); }
  function stop() { clearInterval(timer); timer = null; }
  function clearSearch() { stop(); paintAll(); $('result').textContent = ''; }
  function apply(i) {
    var t = $('tool').value; if (i === start || i === target) { if (t !== 'start' && t !== 'target') return; }
    if (t === 'wall') { g.weights.delete(i); g.walls.add(i); } else if (t === 'weight') { g.walls.delete(i); g.weights.set(i, 5); } else if (t === 'erase') { g.walls.delete(i); g.weights.delete(i); }
    else if (t === 'start' && i !== target) { var o = start; start = i; g.walls.delete(i); paintCell(o); } else if (t === 'target' && i !== start) { var o2 = target; target = i; g.walls.delete(i); paintCell(o2); }
    paintCell(i);
  }
  function cellAt(e) { var p = e.touches ? e.touches[0] : e, el = document.elementFromPoint ? document.elementFromPoint(p.clientX, p.clientY) : e.target; return el && el.dataset && el.dataset.i != null ? +el.dataset.i : (e.target.dataset.i != null ? +e.target.dataset.i : null); }
  box.addEventListener('pointerdown', function (e) { clearSearch(); painting = true; var i = e.target.dataset.i; if (i != null) apply(+i); });
  box.addEventListener('pointermove', function (e) { if (!painting || /start|target/.test($('tool').value)) return; var i = cellAt(e); if (i != null) apply(i); });
  document.addEventListener('pointerup', function () { painting = false; });
  box.addEventListener('click', function (e) { if (e.detail === 0 && e.target.dataset.i != null) { clearSearch(); apply(+e.target.dataset.i); } });
  function run() {
    clearSearch(); var a = P.ALGOS[$('algo').value], it = a.run(g, start, target), sp = +$('speed').value, per = sp > 90 ? 8 : sp > 70 ? 3 : 1;
    $('about').textContent = a.about;
    timer = setInterval(function () {
      for (var k = 0; k < per; k++) {
        var x = it.next();
        if (x.done) {
          stop(); var r = x.value, j = 1;
          if (!r.path.length) { $('result').textContent = 'No path. ' + r.visited + ' cells explored.'; return; }
          $('result').textContent = 'Path found: ' + (r.path.length - 1) + ' steps, cost ' + r.cost + ', ' + r.visited + ' cells explored.' + (a.shortest ? '' : ' (This algorithm does not promise the shortest path.)');
          timer = setInterval(function () { if (j >= r.path.length - 1) { stop(); return; } cells[r.path[j++]].className = 'path'; }, 25);
          return;
        }
        var i = x.value.i; if (i !== start && i !== target) cells[i].className = g.weights.has(i) ? 'weight visit' : 'visit';
      }
    }, Math.max(1, Math.round(300 / sp)));
  }
  $('run').onclick = run; $('clearPath').onclick = clearSearch;
  $('clear').onclick = function () { g = P.grid(W, H); clearSearch(); $('cmpBox').hidden = true; };
  $('random').onclick = function () { g = P.grid(W, H); P.scatter(g, 0.28, Math.random, [start, target]); clearSearch(); };
  $('compare').onclick = function () {
    var body = $('cmp'); body.textContent = ''; $('cmpBox').hidden = false;
    Object.keys(P.ALGOS).forEach(function (k) { var r = P.solve(k, g, start, target), tr = document.createElement('tr'); [P.ALGOS[k].name, r.visited, r.path.length ? r.path.length - 1 : '—', r.path.length ? r.cost : 'no path'].forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }); body.appendChild(tr); });
  };
  paintAll(); $('about').textContent = P.ALGOS.astar.about;
})();
