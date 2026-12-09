(function(){
  function place(tip, box, x, y){
    var w = tip.offsetWidth, W = box.clientWidth;
    tip.style.left = Math.max(0, Math.min(W - w, x - w / 2)) + 'px';
    tip.style.top = Math.max(0, y - tip.offsetHeight - 14) + 'px';
  }
  function show(tip, head, rest){
    tip.textContent = '';
    var b = document.createElement('b'); b.textContent = head; tip.appendChild(b);
    var s = document.createElement('span'); s.textContent = rest; tip.appendChild(s);
    tip.hidden = false;
  }
  // Range charts: crosshair + tooltip per horizon, pointer or arrow keys.
  document.querySelectorAll('figure.chart[data-kind=fan]').forEach(function(fig){
    var svg = fig.querySelector('svg'), tip = fig.querySelector('.tip');
    var pts = JSON.parse(fig.querySelector('.pts').textContent), W = +svg.getAttribute('data-w');
    var cross = svg.querySelector('.cross'), hov = svg.querySelectorAll('.hov'), idx = 0;
    function at(i){
      idx = Math.max(0, Math.min(pts.length - 1, i));
      var p = pts[idx];
      cross.setAttribute('x1', p.x); cross.setAttribute('x2', p.x); cross.setAttribute('visibility', 'visible');
      hov.forEach(function(c){
        c.setAttribute('cx', p.x); c.setAttribute('cy', p['y' + c.getAttribute('data-k').slice(1)]);
        c.setAttribute('visibility', 'visible');
      });
      var k = svg.clientWidth / W, top = svg.getBoundingClientRect().top - fig.getBoundingClientRect().top;
      show(tip, p.head, p.rest);
      place(tip, fig, p.x * k, top + p.y90 * k);
    }
    function hide(){
      cross.setAttribute('visibility', 'hidden');
      hov.forEach(function(c){ c.setAttribute('visibility', 'hidden'); });
      tip.hidden = true;
    }
    svg.addEventListener('pointermove', function(ev){
      var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, best = 0;
      pts.forEach(function(p, i){ if (Math.abs(p.x - x) < Math.abs(pts[best].x - x)) best = i; });
      at(best);
    });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('focus', function(){ at(idx); });
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', function(ev){
      if (ev.key === 'ArrowLeft') { at(idx - 1); ev.preventDefault(); }
      if (ev.key === 'ArrowRight') { at(idx + 1); ev.preventDefault(); }
    });
  });
  // Line charts: crosshair + one dot + tooltip, pointer or arrow keys.
  document.querySelectorAll('figure.chart[data-kind=line]').forEach(function(fig){
    var svg = fig.querySelector('svg'), tip = fig.querySelector('.tip');
    var pts = JSON.parse(fig.querySelector('.pts').textContent), W = +svg.getAttribute('data-w');
    var cross = svg.querySelector('.cross'), dot = svg.querySelector('.hov'), idx = pts.length - 1;
    function at(i){
      idx = Math.max(0, Math.min(pts.length - 1, i));
      var p = pts[idx];
      cross.setAttribute('x1', p.x); cross.setAttribute('x2', p.x); cross.setAttribute('visibility', 'visible');
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y); dot.setAttribute('visibility', 'visible');
      var k = svg.clientWidth / W, top = svg.getBoundingClientRect().top - fig.getBoundingClientRect().top;
      show(tip, p.head, p.rest);
      place(tip, fig, p.x * k, top + p.y * k);
    }
    function hide(){
      cross.setAttribute('visibility', 'hidden'); dot.setAttribute('visibility', 'hidden'); tip.hidden = true;
    }
    svg.addEventListener('pointermove', function(ev){
      var r = svg.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W;
      at(Math.round((x - pts[0].x) / (pts[pts.length - 1].x - pts[0].x) * (pts.length - 1)));
    });
    svg.addEventListener('pointerleave', hide);
    svg.addEventListener('focus', function(){ at(idx); });
    svg.addEventListener('blur', hide);
    svg.addEventListener('keydown', function(ev){
      if (ev.key === 'ArrowLeft') { at(idx - 1); ev.preventDefault(); }
      if (ev.key === 'ArrowRight') { at(idx + 1); ev.preventDefault(); }
    });
  });
  // Horizontal bars: one tooltip per row.
  document.querySelectorAll('.hbars').forEach(function(box){
    var tip = box.querySelector('.tip');
    box.querySelectorAll('.hrow').forEach(function(row){
      function on(){
        var parts = row.getAttribute('data-tip').split(' · ');
        show(tip, parts[0], parts.slice(1).join(' · '));
        var bar = row.querySelector('.htrack').getBoundingClientRect(), b0 = box.getBoundingClientRect();
        place(tip, box, bar.left - b0.left + bar.width / 2, row.getBoundingClientRect().top - b0.top);
      }
      row.addEventListener('pointerenter', on); row.addEventListener('focus', on);
      row.addEventListener('pointerleave', function(){ tip.hidden = true; });
      row.addEventListener('blur', function(){ tip.hidden = true; });
    });
  });
  // "last updated" chip: add how many Hong Kong calendar days ago that was.
  document.querySelectorAll('[data-updated]').forEach(function(el){
    var t = Date.parse(el.getAttribute('data-updated'));
    if (isNaN(t)) return;
    var day = function(ms){ return Math.floor((ms + 8 * 3600e3) / 86400e3); };
    var n = day(Date.now()) - day(t);
    if (n < 0) return;
    var s = document.createElement('span'); s.className = 'ago';
    s.textContent = ' \u00b7 ' + (n === 0 ? el.getAttribute('data-today') : el.getAttribute('data-days').replace('{n}', n));
    var upd = el.querySelector('.upd'); if (upd) upd.appendChild(s);
  });
})();
