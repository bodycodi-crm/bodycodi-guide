(function () {
  var ROOT = document.body.getAttribute('data-root') || './';
  var INDEX = window.GUIDE_INDEX || [];
  // 같은 뜻 말(센터에서 쓰는 말 → 가이드에 있는 말)
  var SAME = {
    '끝나는': '만료', '끝난': '만료', '종료': '만료', '마감': '만료',
    '안오는': '안 온', '안 오는': '안 온', '휴면': '안 온',
    '비페이': 'b.pay', '비 페이': 'b.pay', '온라인판매': '스토어', '온라인 판매': '스토어', '쇼핑몰': '스토어',
    '가족': '동반', '아이': '동반', '같이 예약': '동반',
    '정지': '홀딩', '일시정지': '홀딩', '큐알': 'QR', 'qr': 'QR'
  };
  var norm = function (s) { return (s || '').toLowerCase().replace(/\s+/g, ''); };

  function tokens(q) {
    var t = q.trim();
    Object.keys(SAME).forEach(function (k) { if (t.indexOf(k) >= 0) t += ' ' + SAME[k]; });
    var ws = t.split(/\s+/).filter(function (w) { return w.length >= 1; });
    // 한 글자 말(「한」「이」 등)은 다른 말이 있으면 빼서 엉뚱한 글이 안 걸리게
    var long = ws.filter(function (w) { return w.length >= 2; });
    return long.length ? long : ws;
  }

  // 검색: 적은 말이 모두 들어 있는 것만(같은 뜻 말은 하나만 맞아도 됨) · 글 이름에 맞으면 위로 · 같은 글은 한 줄
  function search(q) {
    var raw = q.trim().split(/\s+/).filter(Boolean);
    var longRaw = raw.filter(function (w) { return w.length >= 2; });
    if (longRaw.length) raw = longRaw;
    var ws = tokens(q);
    if (!ws.length) return [];
    var whole = norm(q), out = [];
    INDEX.forEach(function (e) {
      var H = norm(e.h), T = norm(e.t), G = norm(e.gt), score = 0;
      var ok = raw.every(function (w) {
        var alts = [w];
        Object.keys(SAME).forEach(function (k) { if (w.indexOf(k) >= 0) alts.push(SAME[k]); });
        return alts.some(function (x) { var n = norm(x); return n && (H.indexOf(n) >= 0 || T.indexOf(n) >= 0 || G.indexOf(n) >= 0); });
      });
      if (!ok) return;
      ws.forEach(function (w) {
        var n = norm(w); if (!n) return;
        if (G.indexOf(n) >= 0) score += 10;
        if (H.indexOf(n) >= 0) score += 6;
        if (T.indexOf(n) >= 0) score += 2;
      });
      if (whole.length > 1 && (G + H).indexOf(whole) >= 0) score += 12;
      if (!e.a && !e.u) score += 4; // 글 전체(머리)
      if (e.old) score -= 8; // 지난 소식은 아래로
      out.push({ e: e, s: score });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    var seen = {}, res = [];
    out.forEach(function (x) { var mm = x.e.u && /^guides\/([^/]+)\//.exec(x.e.u); var k = mm ? mm[1] : (x.e.u || x.e.g); if (seen[k]) return; seen[k] = 1; res.push(x); });
    return res.slice(0, 20);
  }

  function snippet(text, ws) {
    var low = text.toLowerCase(), pos = -1;
    for (var i = 0; i < ws.length && pos < 0; i++) pos = low.indexOf(ws[i].toLowerCase());
    var start = Math.max(0, pos - 30), s = (start ? '…' : '') + text.slice(start, start + 110);
    return mark(s, ws);
  }
  function escH(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function mark(s, ws) {
    // 모든 말을 한 번에 찾아 칠함(칠한 표시 안을 다시 찾아 깨지지 않게)
    var parts = ws.filter(Boolean).sort(function (a, b) { return b.length - a.length; })
      .map(function (w) { return w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    if (!parts.length) return escH(s);
    var re = new RegExp('(' + parts.join('|') + ')', 'gi');
    return s.split(re).map(function (p, i) { return i % 2 ? '<mark>' + escH(p) + '</mark>' : escH(p); }).join('');
  }

  var layer = document.querySelector('.search-layer');
  var input = layer.querySelector('input');
  var res = layer.querySelector('.search-res');
  var clr = layer.querySelector('.sclear');
  var sel = -1;
  var ENT = '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 5v7a3 3 0 0 1-3 3H5M9 11l-4 4 4 4"/></svg>';

  // 결과 꼬리표: 단계 번호 · 질문 · 글 처음
  function tagOf(e) {
    if (e.n) return e.n + '단계';
    if (e.a && /-q\d+$/.test(e.a)) return '질문';
    if (e.old) return '지난 소식';
    if (!e.a && !e.u) return '글 처음';
    return '';
  }
  function pick(i) {
    var items = res.querySelectorAll('a');
    sel = Math.max(0, Math.min(items.length - 1, i));
    items.forEach(function (a, k) { a.classList.toggle('sel', k === sel); });
    if (items[sel]) items[sel].scrollIntoView({ block: 'nearest' });
  }
  function render() {
    var q = input.value;
    if (clr) clr.hidden = !q;
    sel = -1;
    if (!q.trim()) { res.innerHTML = '<p class="hint">하고 싶은 일을 그대로 적어 보세요. 예: 「만료 예정 회원」, 「한 명이 못 오면」, 「스토어 주소」</p>'; return; }
    var r = search(q), ws = tokens(q);
    if (!r.length) { res.innerHTML = '<p class="hint">「' + escH(q.trim()) + '」에 맞는 글이 아직 없어요. 다른 말로 찾아보거나 고객센터(02-2676-6060)로 문의해 주세요.</p>'; return; }
    var html = '<p class="scount">「' + escH(q.trim()) + '」 결과 <b>' + r.length + '</b>개</p>', last = '';
    r.forEach(function (x) {
      var e = x.e;
      var href = e.u ? (/^https?:/.test(e.u) ? e.u : ROOT + e.u) : ROOT + 'guides/' + e.g + '/index.html' + (e.a ? '#' + e.a : '');
      var where = e.old ? '지난 소식' : e.u ? e.gt : (e.a ? e.gt : '이용 가이드');
      if (where !== last) { html += '<p class="grp">' + escH(where) + '</p>'; last = where; }
      var tg = tagOf(e);
      html += '<a href="' + href + '"><span class="sr-t"><b>' + mark(e.h, ws) + '</b>' + (tg ? '<em>' + tg + '</em>' : '') + '<kbd class="ent">' + ENT + '</kbd></span><span class="sr-s">' + snippet(e.t, ws) + '</span></a>';
    });
    res.innerHTML = html;
    pick(0); res.scrollTop = 0;
  }
  // 고른 결과로 갈 때 찾은 말을 넘겨, 도착한 자리에 「검색한 곳」 꼬리표를 붙임
  function remember() { try { sessionStorage.setItem('guide-q', input.value.trim()); } catch (er) {} }
  function open(q) {
    layer.hidden = false; document.documentElement.style.overflow = 'hidden';
    if (q != null) input.value = q;
    render(); setTimeout(function () { input.focus(); }, 0);
  }
  function close() { layer.hidden = true; document.documentElement.style.overflow = ''; }

  document.querySelectorAll('[data-open-search]').forEach(function (b) { b.addEventListener('click', function () { open(); }); });
  document.querySelectorAll('[data-q]').forEach(function (b) { b.addEventListener('click', function () { open(b.getAttribute('data-q')); }); });
  layer.querySelectorAll('[data-close-search]').forEach(function (b) { b.addEventListener('click', close); });
  layer.addEventListener('click', function (e) { if (e.target === layer) close(); });
  res.addEventListener('click', function (e) { if (e.target.closest('a')) { remember(); close(); } });
  if (clr) clr.addEventListener('click', function () { input.value = ''; render(); input.focus(); });
  input.addEventListener('input', render);
  input.addEventListener('keydown', function (e) {
    var items = res.querySelectorAll('a');
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      pick(sel + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter') {
      var t = items[sel >= 0 ? sel : 0]; if (t) { remember(); close(); location.href = t.href; }
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { close(); closeLb(); }
    var tag = (e.target.tagName || '').toLowerCase();
    if ((e.key === '/' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')) && tag !== 'input' && tag !== 'textarea') { e.preventDefault(); open(); }
  });

  // 그림 크게 보기
  var lb = document.querySelector('.lightbox');
  var lbImg = lb.querySelector('img');
  var lbT = lb.querySelector('.lb-t');
  function closeLb() { lb.hidden = true; }
  document.querySelectorAll('.shot button.zoom').forEach(function (b) {
    // 눌러도 거의 안 커지는 그림(1.1배 안)은 크게 보기를 막음
    var im = b.querySelector('img');
    var chk = function () { if (im.naturalWidth && im.naturalWidth <= im.getBoundingClientRect().width * 1.1) b.classList.add('nozoom'); };
    if (im.complete) chk(); else im.addEventListener('load', chk);
    b.addEventListener('click', function () {
      if (b.classList.contains('nozoom')) return;
      var i = b.querySelector('img'); lbImg.src = i.src; lbImg.alt = i.alt;
      // 아래 이름: 그림이 있는 장 제목(번호 있으면 「N단계 · 」)
      var sec = b.closest('.sec'), sn = sec && sec.querySelector('h2 .sn'), st = sec && sec.querySelector('h2 .st');
      if (lbT) lbT.textContent = st ? (sn ? sn.textContent + '단계 · ' : '') + st.textContent : '';
      lb.hidden = false;
    });
  });
  lb.addEventListener('click', closeLb);

  // 검색으로 들어온 자리 표시 + 질문이면 펼치기
  function showHash(e) {
    var first = !e;
    var id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
    var m = id.match(/^(s\d+)-q(\d+)$/);
    if (m) {
      var sec = document.getElementById(m[1]);
      var faq = sec && sec.parentNode.querySelectorAll('.faq')[+m[2] - 1];
      if (faq) { faq.open = true; faq.classList.remove('hit'); void faq.offsetWidth; faq.classList.add('hit'); faq.scrollIntoView({ block: 'center' }); }
      return;
    }
    var h = document.getElementById(id);
    if (h && h.tagName === 'DETAILS') { h.open = true; h.classList.remove('hit'); void h.offsetWidth; h.classList.add('hit'); return; }
    if (h) {
      var s = h.parentNode; s.classList.remove('hit'); void s.offsetWidth; s.classList.add('hit');
      var q = ''; try { q = sessionStorage.getItem('guide-q') || ''; sessionStorage.removeItem('guide-q'); } catch (er) {}
      var old = s.querySelector('.hit-tag'); if (old) old.remove();
      if (q && s.classList.contains('sec')) {
        var tg = document.createElement('span'); tg.className = 'hit-tag'; tg.textContent = '검색한 곳 · 「' + q + '」';
        s.insertBefore(tg, s.firstChild); setTimeout(function () { tg.remove(); }, 4600);
      }
      // 처음 열 때 브라우저가 주소 끝 자리로 못 가는 경우가 있어 직접 옮김(그림이 다 뜬 뒤 한 번 더)
      // 같은 쪽 안에서 주소만 바뀐 때(hashchange)는 브라우저가 옮기므로 건드리지 않음 — 두 번 옮기면 지나침
      if (first) {
        var jump = function () { var pad = (parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0) + (parseFloat(getComputedStyle(h).scrollMarginTop) || 0); if (Math.abs(h.getBoundingClientRect().top - pad) > 12 && document.documentElement.scrollHeight - innerHeight - scrollY > 4) h.scrollIntoView({ block: 'start', behavior: 'instant' }); };
        var root = document.documentElement; root.style.scrollBehavior = 'auto'; // 처음 자리 잡는 동안은 부드러운 이동 끔
        var go = function () { jump(); setTimeout(jump, 300); setTimeout(function () { jump(); root.style.scrollBehavior = ''; }, 800); };
        if (document.readyState === 'complete') go(); else window.addEventListener('load', go, { once: true });
      }
    }
  }
  window.addEventListener('hashchange', showHash); showHash();

  // 목차: 지금 읽는 장 표시 · 휴대폰에선 접어 둠
  var links = document.querySelectorAll('.toc a');
  if (links.length) {
    if (window.matchMedia('(max-width:900px)').matches) document.querySelector('.toc details').open = false;
    var heads = Array.prototype.map.call(links, function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var onScroll = function () {
      var y = window.scrollY + Math.round(window.innerHeight * 0.35), cur = 0;
      heads.forEach(function (h, i) { if (h && h.getBoundingClientRect().top + window.scrollY <= y) cur = i; });
      links.forEach(function (a, i) { a.classList.toggle('on', i === cur); });
    };
    window.addEventListener('scroll', onScroll, { passive: true }); onScroll();
    links.forEach(function (a) { a.addEventListener('click', function () { if (window.matchMedia('(max-width:900px)').matches) document.querySelector('.toc details').open = false; }); });
  }
  // 단계 막대: 단계(번호 있는 장)가 2개 이상인 글 · 머리를 지나면 보임 · 지금 단계 / 전체 · 이전 · 다음
  var bar = document.querySelector('.stepbar');
  if (bar) {
    var sl = Array.prototype.filter.call(document.querySelectorAll('.toc a'), function (a) { return /^\d+$/.test((a.querySelector('span') || {}).textContent || ''); });
    var sh = sl.map(function (a) { return document.getElementById(a.getAttribute('href').slice(1)); });
    var nEl = bar.querySelector('.sb-n b'), tEl = bar.querySelector('.sb-t'), fill = bar.querySelector('.sb-fill');
    var pv = bar.querySelector('.sb-prev'), nx = bar.querySelector('.sb-next'), cur = 0;
    var hd = document.querySelector('.top');
    var off = function () { var t = hd ? hd.offsetHeight : 64; bar.style.top = t + 'px'; document.documentElement.style.scrollPaddingTop = (t + 48 + 16) + 'px'; return t + 48 + 24; };
    var go = function (i) { if (sh[i]) window.scrollTo({ top: sh[i].getBoundingClientRect().top + window.scrollY - off() + 8, behavior: 'smooth' }); };
    var upd = function () {
      off(); var y = window.scrollY + Math.round(window.innerHeight * 0.35); cur = -1;
      sh.forEach(function (h, i) { if (h && h.getBoundingClientRect().top + window.scrollY <= y) cur = i; });
      bar.hidden = cur < 0;
      if (cur < 0) return;
      var sp = sl[cur].querySelector('span'); nEl.textContent = (sp && sp.textContent) || cur + 1; tEl.textContent = sl[cur].textContent.slice(sp ? sp.textContent.length : 0).trim();
      fill.style.width = ((cur + 1) / sl.length * 100) + '%';
      pv.disabled = cur === 0; nx.disabled = cur === sl.length - 1;
    };
    pv.addEventListener('click', function () { go(cur - 1); });
    nx.addEventListener('click', function () { go(cur + 1); });
    window.addEventListener('scroll', upd, { passive: true }); upd();
  }
  // 메뉴별 화면: 이 메뉴 안에서만 거르기
  var cf = document.querySelector('[data-cat-filter]');
  if (cf) {
    var lis = document.querySelectorAll('.cp-list li'), grps = document.querySelectorAll('.cp-grp'), none = document.querySelector('.cp-none');
    cf.addEventListener('input', function () {
      var ws = cf.value.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
      lis.forEach(function (li) { var ok = ws.every(function (w) { return li.getAttribute('data-t').indexOf(w) >= 0; }); li.hidden = !ok; if (ok) shown++; });
      grps.forEach(function (g) {
        var vis = g.querySelectorAll('li:not([hidden])').length; g.hidden = !vis;
        var sm = g.querySelector('h2 small'); if (sm) { var tot = sm.getAttribute('data-n'); sm.textContent = (ws.length && String(vis) !== tot) ? vis + '편 (전체 ' + tot + '편)' : tot + '편'; }
      });
      none.hidden = shown > 0;
    });
  }
  (function () { var hd = document.querySelector('.top'); if (!hd || document.querySelector('.stepbar')) return; var f = function () { document.documentElement.style.scrollPaddingTop = (hd.offsetHeight + 16) + 'px'; }; f(); window.addEventListener('resize', f); })();
})();
