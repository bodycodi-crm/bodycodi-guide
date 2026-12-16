/* 첫 화면 「우리 업종 세팅 순서」 — 업종을 고르면 처음 세팅할 메뉴 6개가 번호 카드로 차례차례 나온다.
   자료: 쪽 안 <script type="application/json" id="lm-data"> (site.json lines + 메뉴별 글 수) */
(function () {
  var box = document.querySelector('[data-steps]');
  var src = document.getElementById('lm-data');
  if (!box || !src) return;
  var D = JSON.parse(src.textContent);
  var chips = box.querySelector('.st-chips');
  var list = box.querySelector('.st-list');
  var act = box.querySelector('.st-act');
  var KEY = 'bc-setup-line';
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function station(id) { return D.stations.filter(function (s) { return s.id === id; })[0]; }

  chips.innerHTML = D.lines.map(function (l) {
    return '<button type="button" data-l="' + esc(l.id) + '" aria-pressed="false" style="--c:' + esc(l.color) + '"><i></i>' + esc(l.name) + '</button>';
  }).join('');

  function show(id) {
    var l = D.lines.filter(function (x) { return x.id === id; })[0] || D.lines[0];
    try { localStorage.setItem(KEY, l.id); } catch (e) {}
    chips.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-l') === l.id ? 'true' : 'false'); });
    box.style.setProperty('--c', l.color);
    list.innerHTML = l.route.map(function (sid, i) {
      var s = station(sid); if (!s) return '';
      return '<li style="--i:' + i + '"><a href="' + esc(s.url) + '">' +
        '<span class="st-no">' + (i + 1) + '</span>' +
        '<b>' + esc(s.icon) + ' ' + esc(s.title) + '</b>' +
        '<span class="st-do">' + esc(l.stop[sid] || '') + '</span>' +
        '<em>글 ' + s.n + '편 보기</em></a></li>';
    }).join('');
    act.innerHTML = '<a class="st-go" href="start30/index.html#' + esc(l.id) + '"><span>' + esc(l.name) + ' 처음 30일 따라 하기</span><i aria-hidden="true">→</i></a>' +
      (l.guideUrl ? '<a class="st-sub" href="' + esc(l.guideUrl) + '">이 업종 활용 요약 보기</a>' : '');
    // 움직임: 클래스를 뺐다 다시 넣어 카드가 1→6 차례로 떠오르고 선이 채워지게
    box.classList.remove('play'); void box.offsetWidth; box.classList.add('play');
  }

  chips.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (b) show(b.getAttribute('data-l'));
  });
  var saved = null; try { saved = localStorage.getItem(KEY); } catch (e) {}
  show(saved || D.lines[0].id);
})();
