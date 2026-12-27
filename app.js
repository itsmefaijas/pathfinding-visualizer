(function () {
  'use strict';
  var P = window.Path, $ = function (id) { return document.getElementById(id); };
  var W = window.innerWidth < 640 ? 21 : 41, H = window.innerWidth < 640 ? 25 : 21, g = P.grid(W, H), start = Math.floor(H / 2) * W + 3, target = Math.floor(H / 2) * W + W - 4, cells = [], timer = null, painting = false, via = -1, searched = false, SK = 'pathviz-grid';
  Object.keys(P.ALGOS).forEach(function (k) { var o = document.createElement('option'); o.value = k; o.textContent = P.ALGOS[k].name; $('algo').appendChild(o); });
  $('algo').value = 'astar';
  var box = $('grid'); box.style.gridTemplateColumns = 'repeat(' + W + ',1fr)';
  for (var i = 0; i < W * H; i++) { var d = document.createElement('div'); d.dataset.i = i; box.appendChild(d); cells.push(d); }
  function paintCell(i) { var c = cells[i]; c.className = i === start ? 'start' : i === target ? 'target' : i === via ? 'via' : g.walls.has(i) ? 'wall' : g.weights.has(i) ? 'weight' : ''; }
  function paintAll() { for (var i = 0; i < W * H; i++) paintCell(i); }
  function stop() { clearInterval(timer); timer = null; }
  function clearSearch() { stop(); paintAll(); $('result').textContent = ''; searched = false; }
  function solveNow() { return via >= 0 ? P.via($('algo').value, g, start, via, target) : P.solve($('algo').value, g, start, target); }
  function instant() { stop(); paintAll(); var r = solveNow(); report(r); r.path.slice(1, -1).forEach(function (i) { if (i !== via) cells[i].className = 'path'; }); searched = true; }
  function report(r) { var a = P.ALGOS[$('algo').value]; if (!r.path.length) { $('result').textContent = 'No path. ' + r.visited + ' cells explored.'; return; } $('result').textContent = 'Path found: ' + (r.path.length - 1) + ' steps, cost ' + r.cost + ', ' + r.visited + ' cells explored.' + (via >= 0 ? ' Goes through the checkpoint.' : '') + (a.shortest && !(a.weighted === false && g.weights.size) ? '' : ' (This search does not promise the cheapest path here.)'); }
  function apply(i) {
    var t = $('tool').value; if (i === start || i === target) { if (t !== 'start' && t !== 'target') return; }
    if (t === 'via') { if (i === start || i === target) return; var ov = via; via = i; g.walls.delete(i); if (ov >= 0) paintCell(ov); paintCell(i); $('noVia').hidden = false; return; }
    if (t === 'wall') { g.weights.delete(i); g.walls.add(i); } else if (t === 'weight') { g.walls.delete(i); g.weights.set(i, 5); } else if (t === 'erase') { g.walls.delete(i); g.weights.delete(i); }
    else if (t === 'start' && i !== target) { var o = start; start = i; g.walls.delete(i); paintCell(o); } else if (t === 'target' && i !== start) { var o2 = target; target = i; g.walls.delete(i); paintCell(o2); }
    paintCell(i);
  }
  function cellAt(e) { var p = e.touches ? e.touches[0] : e, el = document.elementFromPoint ? document.elementFromPoint(p.clientX, p.clientY) : e.target; return el && el.dataset && el.dataset.i != null ? +el.dataset.i : (e.target.dataset.i != null ? +e.target.dataset.i : null); }
  function edited() { if (searched && $('live').checked) instant(); }
  box.addEventListener('pointerdown', function (e) { var keep = searched; stop(); if (!keep || !$('live').checked) clearSearch(); painting = true; var i = e.target.dataset.i; if (i != null) apply(+i); searched = keep; edited(); });
  box.addEventListener('pointermove', function (e) { if (!painting) return; var i = cellAt(e); if (i != null) { apply(i); edited(); } });
  document.addEventListener('pointerup', function () { painting = false; });
  box.addEventListener('click', function (e) { if (e.detail === 0 && e.target.dataset.i != null) { clearSearch(); apply(+e.target.dataset.i); } });
  function run() {
    clearSearch(); g.diag = $('diag').checked; if (via >= 0) { instant(); return; } var a = P.ALGOS[$('algo').value], it = a.run(g, start, target), sp = +$('speed').value, per = sp > 90 ? 8 : sp > 70 ? 3 : 1;
    $('about').textContent = a.about;
    timer = setInterval(function () {
      for (var k = 0; k < per; k++) {
        var x = it.next();
        if (x.done) {
          stop(); var r = x.value, j = 1; searched = true; report(r);
          if (!r.path.length) return;
          timer = setInterval(function () { if (j >= r.path.length - 1) { stop(); return; } cells[r.path[j++]].className = 'path'; }, 25);
          return;
        }
        var i = x.value.i; if (i !== start && i !== target) cells[i].className = (g.weights.has(i) ? 'weight ' : '') + (x.value.side === 'b' ? 'visit2' : 'visit');
      }
    }, Math.max(1, Math.round(300 / sp)));
  }
  $('run').onclick = run; $('clearPath').onclick = clearSearch;
  $('clear').onclick = function () { g = P.grid(W, H); via = -1; $('noVia').hidden = true; clearSearch(); $('cmpBox').hidden = true; };
  function snap() { start = Math.min(H - 2, (Math.floor(H / 2) | 1)) * W + 1; target = (H - 2) * W + (W - 2); if (g.walls.has(target)) target = W + W - 2; via = -1; $('noVia').hidden = true; g.walls.delete(start); g.walls.delete(target); }
  $('maze').onclick = function () { g = P.grid(W, H); P.maze(g); snap(); clearSearch(); };
  $('rooms').onclick = function () { g = P.grid(W, H); P.division(g); snap(); clearSearch(); };
  $('mud').onclick = function () { P.terrain(g, Math.random, 5); g.weights.delete(start); g.weights.delete(target); clearSearch(); };
  $('noVia').onclick = function () { var o = via; via = -1; if (o >= 0) paintCell(o); $('noVia').hidden = true; edited(); };
  $('diag').onchange = function () { g.diag = $('diag').checked; edited(); };
  $('algo').onchange = function () { $('about').textContent = P.ALGOS[$('algo').value].about; edited(); };
  function code() { return P.encode(g, start, target) + (via >= 0 ? '~' + via : '') + ($('diag').checked ? '~d' : ''); }
  function loadCode(c) { var parts = String(c).split('~'), d = P.decode(parts[0]); if (!d || d.grid.w !== W || d.grid.h !== H || d.start < 0 || d.target < 0) return false; g = d.grid; start = d.start; target = d.target; via = parts[1] && parts[1] !== 'd' ? +parts[1] : -1; $('diag').checked = parts.indexOf('d') > 0; g.diag = $('diag').checked; $('noVia').hidden = via < 0; clearSearch(); return true; }
  $('save').onclick = function () { try { localStorage.setItem(SK + '-' + W, code()); $('saveMsg').textContent = 'Saved in this browser.'; } catch (e) { $('saveMsg').textContent = 'Could not save.'; } };
  $('load').onclick = function () { var c = null; try { c = localStorage.getItem(SK + '-' + W); } catch (e) {} $('saveMsg').textContent = c && loadCode(c) ? 'Loaded.' : 'Nothing saved yet for this screen size.'; };
  $('link').onclick = function () { var u = location.href.split('#')[0] + '#' + code(); try { history.replaceState(null, '', u); } catch (e) {} navigator.clipboard.writeText(u).then(function () { $('saveMsg').textContent = 'Link copied. It opens this grid on a screen of the same size.'; }); };
  $('txt').onclick = function () { var b = new Blob([P.serialize(g, start, target).join('\n') + '\n'], { type: 'text/plain' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'grid.txt'; document.body.appendChild(a); a.click(); a.remove(); };
  $('random').onclick = function () { g = P.grid(W, H); P.scatter(g, 0.28, Math.random, [start, target]); clearSearch(); };
  $('compare').onclick = function () {
    var body = $('cmp'); body.textContent = ''; $('cmpBox').hidden = false;
    g.diag = $('diag').checked; Object.keys(P.ALGOS).forEach(function (k) { var r = via >= 0 ? P.via(k, g, start, via, target) : P.solve(k, g, start, target), tr = document.createElement('tr'); [P.ALGOS[k].name, r.visited, r.path.length ? r.path.length - 1 : '—', r.path.length ? r.cost : 'no path'].forEach(function (v) { var td = document.createElement('td'); td.textContent = v; tr.appendChild(td); }); body.appendChild(tr); });
  };
  if (location.hash.length > 3 && !loadCode(decodeURIComponent(location.hash.slice(1)))) $('saveMsg').textContent = 'That link was made on a screen of another size.';
  paintAll(); $('about').textContent = P.ALGOS.astar.about;
})();
