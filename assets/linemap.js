/* 첫 화면 「우리 센터 세팅 노선도」 — 업종(노선)마다 처음 세팅할 메뉴(역) 순서를 지하철 노선도처럼 그린다.
   자료: 쪽 안 <script type="application/json" id="lm-data"> (site.json lines + 메뉴별 글 수) */
(function () {
  var box = document.querySelector('[data-lmap]');
  var src = document.getElementById('lm-data');
  if (!box || !src) return;
  var D = JSON.parse(src.textContent);
  var NS = 'http://www.w3.org/2000/svg';
  var svg = box.querySelector('svg');
  var info = box.querySelector('.lm-info');
  var chips = box.querySelector('.lm-chips');
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var sel = null; // 고른 노선 id (없으면 모두)
  var trains = [];
  var raf = 0;

  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  chips.innerHTML = '<button type="button" data-l="" aria-pressed="true">모든 업종</button>' +
    D.lines.map(function (l) { return '<button type="button" data-l="' + esc(l.id) + '" aria-pressed="false"><i style="background:' + esc(l.color) + '"></i>' + esc(l.name) + '</button>'; }).join('');

  // 좌표: 넓으면 가로(열 = 단계), 좁으면 세로
  function layout() {
    var w = svg.clientWidth || box.clientWidth;
    var vertical = w < 900;
    var cols = 6, rows = 3;
    var padX = vertical ? 30 : 76, padY = vertical ? 30 : 46;
    var W = w, H = vertical ? 640 : 330;
    function pt(id) {
      var p = D.pos[id]; if (!p) return null;
      // 세로: 선은 왼쪽 좁은 칸, 이름은 오른쪽 한 줄(같은 단계 두 역은 위아래로 조금 비킴)
      if (vertical) { var st = (H - padY * 2 - 40) / (cols - 1); return { x: padX + p[1] * 36, y: padY + (p[0] + (p[1] - 1) * 0.36) * st + 14 }; }
      return { x: padX + p[0] * ((W - padX * 2) / (cols - 1)), y: padY + p[1] * ((H - padY * 2) / (rows - 1)) };
    }
    return { W: W, H: H, pt: pt, vertical: vertical };
  }

  // 두 역 사이를 가로 · 세로 + 45도 꺾임으로 잇는다
  function seg(a, b, vertical) {
    var dx = b.x - a.x, dy = b.y - a.y;
    if (Math.abs(dx) < 1 || Math.abs(dy) < 1) return ' L' + b.x + ' ' + b.y;
    if (!vertical) {
      var run = Math.abs(dx) - Math.abs(dy);
      if (run <= 0) return ' L' + b.x + ' ' + b.y;
      var mx = a.x + Math.sign(dx) * run / 2;
      return ' L' + mx + ' ' + a.y + ' L' + (mx + Math.sign(dx) * Math.abs(dy)) + ' ' + b.y + ' L' + b.x + ' ' + b.y;
    }
    var runv = Math.abs(dy) - Math.abs(dx);
    if (runv <= 0) return ' L' + b.x + ' ' + b.y;
    var my = a.y + Math.sign(dy) * runv / 2;
    return ' L' + a.x + ' ' + my + ' L' + b.x + ' ' + (my + Math.sign(dy) * Math.abs(dx)) + ' L' + b.x + ' ' + b.y;
  }

  function draw() {
    cancelAnimationFrame(raf); trains = [];
    var L = layout();
    svg.setAttribute('viewBox', '0 0 ' + L.W + ' ' + L.H);
    svg.setAttribute('height', L.H);
    svg.innerHTML = '';
    var gLines = el('g', {}, svg), gSt = el('g', {}, svg), gTr = el('g', {}, svg);
    // 센터 · 계약 관리 = 필요할 때 들르는 곁가지(점선)
    var c0 = L.pt('start'), c1 = L.pt('center');
    if (c0 && c1) el('path', { d: 'M' + c0.x + ' ' + (L.vertical ? c0.y : c0.y + 58) + ' L' + c1.x + ' ' + c1.y, class: 'lm-spur' }, gLines);
    // 노선: 같은 구간을 지나는 노선은 조금씩 비켜 나란히
    var n = D.lines.length;
    D.lines.forEach(function (l, i) {
      var off = (i - (n - 1) / 2) * 6;
      var pts = l.route.map(function (id) { var p = L.pt(id); return L.vertical ? { x: p.x + off, y: p.y } : { x: p.x, y: p.y + off }; });
      var d = 'M' + pts[0].x + ' ' + pts[0].y;
      for (var k = 1; k < pts.length; k++) d += seg(pts[k - 1], pts[k], L.vertical);
      var on = !sel || sel === l.id;
      var path = el('path', { d: d, class: 'lm-line' + (on ? '' : ' off'), stroke: l.color, 'data-l': l.id }, gLines);
      if (!reduce) { var len = path.getTotalLength(); path.style.strokeDasharray = len; path.style.strokeDashoffset = len; path.getBoundingClientRect(); path.style.transition = 'stroke-dashoffset 1.4s ease ' + (i * 0.18) + 's'; path.style.strokeDashoffset = 0; }
      if (on && !reduce) trains.push({ path: path, len: path.getTotalLength(), t: i * 0.23, color: l.color, dot: el('circle', { r: 6, class: 'lm-train', fill: '#fff', stroke: l.color }, gTr) });
    });
    // 역
    D.stations.forEach(function (s) {
      var p = L.pt(s.id); if (!p) return;
      var used = D.lines.filter(function (l) { return l.route.indexOf(s.id) >= 0; });
      var mine = !sel || used.some(function (l) { return l.id === sel; });
      var a = el('a', { href: s.url, class: 'lm-st' + (mine ? '' : ' off') + (s.id === 'center' ? ' spur' : '') }, gSt);
      el('title', {}, a).textContent = s.title + ' · 글 ' + s.n + '편';
      var big = used.length > 1;
      el('rect', { x: p.x - (big ? 13 : 9), y: p.y - (big ? 13 : 9), width: big ? 26 : 18, height: big ? 26 : 18, rx: big ? 13 : 9, class: 'lm-dot' }, a);
      var tx = L.vertical ? 30 + 2 * 36 + 44 : p.x;
      var ty = L.vertical ? p.y - 2 : (D.pos[s.id][1] === 0 ? p.y - 42 : p.y + 34);
      var t = el('text', { x: tx, y: ty, class: 'lm-name', 'text-anchor': L.vertical ? 'start' : 'middle' }, a);
      t.textContent = s.icon + ' ' + s.title;
      if (sel) {
        var line = D.lines.filter(function (l) { return l.id === sel; })[0];
        var stop = line.stop[s.id];
        if (stop) { var t2 = el('text', { x: tx, y: ty + 17, class: 'lm-stop', 'text-anchor': L.vertical ? 'start' : 'middle', fill: line.color }, a); t2.textContent = (line.route.indexOf(s.id) + 1) + '. ' + stop; }
      } else {
        var t3 = el('text', { x: tx, y: ty + 17, class: 'lm-n', 'text-anchor': L.vertical ? 'start' : 'middle' }, a); t3.textContent = s.id === 'center' ? '필요할 때 · ' + s.n + '편' : '글 ' + s.n + '편';
      }
    });
    tell();
    if (trains.length) raf = requestAnimationFrame(tick);
  }

  var last = 0;
  function tick(now) {
    var dt = last ? (now - last) / 1000 : 0; last = now;
    trains.forEach(function (tr) {
      tr.t = (tr.t + dt / 7) % 1; // 한 바퀴 7초
      var p = tr.path.getPointAtLength(tr.t * tr.len);
      tr.dot.setAttribute('cx', p.x); tr.dot.setAttribute('cy', p.y);
    });
    raf = requestAnimationFrame(tick);
  }

  function tell() {
    if (!sel) { info.innerHTML = '<b>모든 업종</b><span>네 노선 모두 「처음 시작하기」에서 출발해 「매출 · 통계」에 닿아요. 겹치는 큰 역은 어느 업종이든 꼭 들르는 메뉴예요.</span>'; return; }
    var l = D.lines.filter(function (x) { return x.id === sel; })[0];
    info.innerHTML = '<b style="color:' + esc(l.color) + '">' + esc(l.name) + ' 노선</b><span>' + l.route.map(function (id, i) { var s = D.stations.filter(function (x) { return x.id === id; })[0]; return (i + 1) + '. ' + esc(s ? s.title : id); }).join(' → ') + '</span>' +
      (l.guideUrl ? '<a href="' + esc(l.guideUrl) + '">이 업종 활용 요약 보기 →</a>' : '');
  }

  chips.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    sel = b.getAttribute('data-l') || null;
    chips.querySelectorAll('button').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    draw();
  });
  var lastW = 0;
  var ro = new ResizeObserver(function () { var w = svg.clientWidth; if (Math.abs(w - lastW) > 4) { lastW = w; draw(); } });
  ro.observe(svg);
})();
