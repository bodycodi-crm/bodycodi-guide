/* 업종별 「처음 30일」 — 업종 고르기(#fit 같은 주소 꼬리) · 체크(이 기기에만 저장) · 진행 막대 · 오늘 할 날 표시 */
(function () {
  var tabs = [].slice.call(document.querySelectorAll('.s30-tab'));
  var lines = [].slice.call(document.querySelectorAll('.s30-line'));
  if (!tabs.length) return;
  var KEY = 'bc-start30';
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch (e) { saved = {}; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch (e) {} }
  var cur = null;

  function show(id) {
    var ok = tabs.some(function (t) { return t.getAttribute('data-line') === id; });
    if (!ok) id = saved._line || tabs[0].getAttribute('data-line');
    cur = id; saved._line = id; save();
    tabs.forEach(function (t) { if (t.getAttribute('data-line') === id) t.setAttribute('aria-current', 'true'); else t.removeAttribute('aria-current'); });
    lines.forEach(function (s) { s.hidden = s.getAttribute('data-line') !== id; });
    [].slice.call(document.querySelectorAll('.s30-snb-list')).forEach(function (n) { n.hidden = n.getAttribute('data-line') !== id; });
    var sec = document.getElementById('line-' + id);
    document.querySelector('.s30-prog').style.setProperty('--c', sec.style.getPropertyValue('--c'));
    sec.querySelectorAll('.s30-day').forEach(function (d) { d.classList.remove('in'); });
    reveal(sec);
    update();
  }

  function update() {
    var sec = document.getElementById('line-' + cur);
    var boxes = [].slice.call(sec.querySelectorAll('input[data-k]'));
    var done = 0;
    boxes.forEach(function (b) { b.checked = !!saved[b.getAttribute('data-k')]; if (b.checked) done++; });
    document.querySelector('[data-done]').textContent = done;
    document.querySelector('[data-all]').textContent = boxes.length;
    document.querySelector('[data-fill]').style.width = (boxes.length ? Math.round(done / boxes.length * 100) : 0) + '%';
    var found = false;
    sec.querySelectorAll('.s30-day').forEach(function (d) {
      var bs = [].slice.call(d.querySelectorAll('input[data-k]'));
      var all = bs.length && bs.every(function (b) { return b.checked; });
      d.classList.toggle('done', all);
      var now = !all && !found; if (now) found = true;
      d.classList.toggle('now', now);
    });
  }

  // 화면에 들어오면 하나씩 나타남
  var io = 'IntersectionObserver' in window ? new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -8% 0px' }) : null;
  function reveal(sec) { sec.querySelectorAll('.s30-day').forEach(function (d) { if (io) io.observe(d); else d.classList.add('in'); }); }

  document.addEventListener('change', function (e) {
    var b = e.target; if (!b.matches || !b.matches('input[data-k]')) return;
    if (b.checked) saved[b.getAttribute('data-k')] = 1; else delete saved[b.getAttribute('data-k')];
    save(); update();
  });
  window.addEventListener('hashchange', function () { show(location.hash.slice(1)); });
  // 왼쪽 단계 목차: 지금 보는 단계 표시
  function spy() {
    var sec = document.getElementById('line-' + cur); if (!sec) return;
    var k = null;
    sec.querySelectorAll('.s30-day').forEach(function (d) { if (d.getBoundingClientRect().top < window.innerHeight * 0.4) k = d.id; });
    if (!k) { var f = sec.querySelector('.s30-day'); k = f && f.id; }
    [].slice.call(document.querySelectorAll('.s30-snb-list:not([hidden]) a')).forEach(function (a) { if (a.getAttribute('data-d') === k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
  }
  window.addEventListener('scroll', spy, { passive: true });
  show(location.hash.slice(1)); spy();
})();
