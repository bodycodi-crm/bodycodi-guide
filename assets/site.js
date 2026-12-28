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

  // 12-23 말하듯 적은 검색(「지역화폐 어떻게 등록해요」): 묻는 말은 빼고, 말끝(~해요 · ~하려면)과 토씨(을 · 에서)를 뗀 말로도 찾음
  var ASK = /^(어떻게|어떡해요?|어떤|어디(에|서|에서|로)?|언제|왜|뭐|뭔가요|무엇(을|이)?|방법(은|을|이|이요)?|하는법|하는|하나요|하면|하려면|하고|하죠|해요|해야|해야하나요|되나요|돼요|되요|싶어요|싶은데요?|싶습니다|싶으면|알려줘요?|알려주세요|가능한가요|있나요|있어요|인가요|주세요|봐요|보나요|궁금해요|그냥|저희|우리)$/;
  function stem(w) {
    var s = w.replace(/[?!.,~]+$/, '');
    var cut = [
      /((하|되|시키)(려면|려고요?|고|는|나요|는데요?|는지|기|면|지|네요)|(해|돼|되)(요|서|야|도|줘요?|주세요)|(했|됐)(어요|는데요?|습니다)|할|한|될|된)$/,
      /(으?려면|으?려고요?|나요|는데요?|어요|아요|네요|세요|는지|고|요)$/,
      /(에서는|에서|으로|에게|한테|까지|부터|이랑|은|는|이|가|을|를|로|에|의|도|만|와|과|랑)$/
    ];
    for (var i = 0; i < cut.length; i++) { var c = s.replace(cut[i], ''); if (c !== s && c.length >= 2) return c; }
    return s;
  }
  function ask(s) { return norm(s).replace(/^q\./, '').replace(/[?!.,~]+$/, ''); }
  // 찾을 말만 남김(두 글자 이상 · 묻는 말 빼기). 다 빠지면 적은 그대로
  function words(q) {
    var all = q.trim().split(/\s+/).filter(Boolean);
    var long = all.filter(function (w) { return w.length >= 2; });
    if (long.length) all = long;
    var real = all.filter(function (w) { return !ASK.test(w.replace(/[?!.,~]+$/, '')); });
    return real.length ? real : all;
  }

  function tokens(q) {
    var t = words(q).join(' '); // 묻는 말은 점수 · 칠하기에서도 뺌
    words(q).forEach(function (w) { var s = stem(w); if (s !== w) t += ' ' + s; });
    Object.keys(SAME).forEach(function (k) { if (t.indexOf(k) >= 0) t += ' ' + SAME[k]; });
    var ws = t.split(/\s+/).filter(function (w) { return w.length >= 1; });
    // 한 글자 말(「한」「이」 등)은 다른 말이 있으면 빼서 엉뚱한 글이 안 걸리게
    var long = ws.filter(function (w) { return w.length >= 2; });
    return long.length ? long : ws;
  }

  // 검색: 적은 말이 모두 들어 있는 것만(같은 뜻 말은 하나만 맞아도 됨) · 글 이름에 맞으면 위로 · 같은 글은 한 줄
  function search(q) {
    var raw = words(q);
    var ws = tokens(q);
    if (!ws.length) return [];
    var whole = norm(q), core = norm(raw.map(stem).join('')), out = [];
    INDEX.forEach(function (e) {
      var H = norm(e.h), T = norm(e.t), G = norm(e.gt), score = 0;
      var hit = raw.filter(function (w) {
        var alts = [w, stem(w)];
        Object.keys(SAME).forEach(function (k) { if (w.indexOf(k) >= 0) alts.push(SAME[k]); });
        return alts.some(function (x) { var n = norm(x); return n && (H.indexOf(n) >= 0 || T.indexOf(n) >= 0 || G.indexOf(n) >= 0); });
      }).length;
      // 12-16 운영팀 피드백: 손님 말 하나가 글에 없어도(「현장 판매 매출」) 나머지가 맞으면 아래쪽에 보여 줌
      var part = hit < raw.length;
      // 글의 「찾을 말」이 적은 말 안에 통째로 들어 있으면(네 글자 이상) 나머지 말이 안 맞아도 보여 줌
      var keyIn = function (t) { return !!e.k && t.length > 1 && e.k.split('|').some(function (k) { var nk = norm(k); return nk && (nk === t || nk.length >= 4 && t.indexOf(nk) >= 0); }); };
      var key = keyIn(whole) ? 30 : keyIn(core) ? 15 : 0; // 적은 그대로 맞으면 더 위로
      if (part && !key && !(raw.length >= 2 && hit >= raw.length - 1)) return;
      if (part) score -= 20;
      ws.forEach(function (w) {
        var n = norm(w); if (!n) return;
        if (G.indexOf(n) >= 0) score += 10;
        if (H.indexOf(n) >= 0) score += 6;
        if (T.indexOf(n) >= 0) score += 2;
      });
      if (whole.length > 1 && ((G + H).indexOf(whole) >= 0 || core.length > 1 && (G + H).indexOf(core) >= 0)) score += 12;
      // 12-16 운영팀 피드백: 글의 「찾을 말」이 손님이 적은 말과 같으면 위로(「현장 판매 매출」 → 하루 매출 확인)
      score += key;
      if (whole.length > 4 && ask(e.h) === ask(q)) score += 30; // 질문을 글자 그대로 적었을 때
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
  var sel = -1;

  function render() {
    var q = input.value;
    sel = -1;
    if (!q.trim()) { res.innerHTML = '<p class="hint">하고 싶은 일을 그대로 적어 보세요. 예: 「만료 예정 회원」, 「한 명이 못 오면」, 「스토어 주소」</p>'; return; }
    var r = search(q), ws = tokens(q);
    if (!r.length) { res.innerHTML = '<p class="hint">「' + escH(q) + '」에 맞는 글이 아직 없어요. 다른 말로 찾아보거나 고객센터로 문의해 주세요.</p><div class="help ask"><a class="tel" href="tel:' + '{{전화}}'.replace(/-/g, '') + '">☎ {{전화}}</a><p>평일 오전 10시 ~ 오후 6시</p><div class="hb"><a href="{{카카오}}" target="_blank" rel="noopener">카카오톡 채팅 상담</a></div></div>'; return; }
    var html = '', last = '';
    r.forEach(function (x) {
      var e = x.e;
      var href = e.u ? (/^https?:/.test(e.u) ? e.u : ROOT + e.u) : ROOT + 'guides/' + e.g + '/index.html' + (e.a ? '#' + e.a : '');
      var where = e.old ? '지난 소식' : e.u ? e.gt : (e.a ? e.gt + ' › 단계' : '이용 가이드');
      html += '<a href="' + href + '"><small class="where">' + escH(where) + '</small><b>' + mark(e.h, ws) + '</b><span>' + snippet(e.t, ws) + '</span></a>';
    });
    res.innerHTML = html;
  }
  function open(q) {
    layer.hidden = false; document.documentElement.style.overflow = 'hidden';
    if (q != null) input.value = q;
    render(); setTimeout(function () { input.focus(); }, 0);
  }
  function close() { layer.hidden = true; document.documentElement.style.overflow = ''; }

  document.querySelectorAll('[data-open-search]').forEach(function (b) { b.addEventListener('click', function () { open(); }); });
  document.querySelectorAll('[data-q]').forEach(function (b) { b.addEventListener('click', function () { open(b.getAttribute('data-q')); }); });
  layer.querySelector('[data-close-search]').addEventListener('click', close);
  layer.addEventListener('click', function (e) { if (e.target === layer) close(); });
  res.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  input.addEventListener('input', render);
  input.addEventListener('keydown', function (e) {
    var items = res.querySelectorAll('a:not(.ask a)'); // 결과 없음 안내의 전화 · 카카오톡은 Enter 로 눌리지 않게 뺌
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      sel = Math.max(0, Math.min(items.length - 1, sel + (e.key === 'ArrowDown' ? 1 : -1)));
      items.forEach(function (a, i) { a.classList.toggle('sel', i === sel); });
      if (items[sel]) items[sel].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter') {
      var t = items[sel >= 0 ? sel : 0]; if (t) { close(); location.href = t.href; }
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
  function closeLb() { lb.hidden = true; }
  document.querySelectorAll('.shot button.zoom').forEach(function (b) {
    // 눌러도 거의 안 커지는 그림(1.1배 안)은 크게 보기를 막음
    var im = b.querySelector('img');
    var chk = function () { if (im.naturalWidth && im.naturalWidth <= im.getBoundingClientRect().width * 1.1) b.classList.add('nozoom'); };
    if (im.complete) chk(); else im.addEventListener('load', chk);
    b.addEventListener('click', function () { if (b.classList.contains('nozoom')) return; var i = b.querySelector('img'); lbImg.src = i.src; lbImg.alt = i.alt; lb.hidden = false; });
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
      // 처음 열 때 브라우저가 주소 끝 자리로 못 가는 경우가 있어 직접 옮김(그림이 다 뜬 뒤 한 번 더)
      // 같은 쪽 안에서 주소만 바뀐 때(hashchange)는 브라우저가 옮기므로 건드리지 않음 — 두 번 옮기면 지나침
      if (first) {
        var jump = function () { var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0; if (Math.abs(h.getBoundingClientRect().top - pad) > 12 && document.documentElement.scrollHeight - innerHeight - scrollY > 4) h.scrollIntoView({ block: 'start', behavior: 'instant' }); };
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
  // 12-16 시작 단계 화면에서 들어온 글(주소 끝 ?from=start30&line=업종)에만 「돌아가기」 줄 표시 · 글 안의 다른 글 링크에도 같은 꼬리표를 이어 붙임 — 기록을 따로 저장하지 않고 주소 꼬리만 읽음
  (function () {
    if (!/[?&]from=start30(&|$)/.test(location.search)) return;
    var lm = /[?&]line=([a-z0-9_-]+)/.exec(location.search); var line = lm ? lm[1] : '';
    var crumb = document.querySelector('.crumb'); if (!crumb) return;
    var back = document.createElement('a');
    back.className = 'back-start';
    back.href = '../../start30/index.html' + (line ? '#' + line : '');
    back.textContent = '← 처음 시작하기로 돌아가기';
    crumb.parentNode.insertBefore(back, crumb);
    var tail = 'from=start30' + (line ? '&line=' + line : '');
    [].slice.call(document.querySelectorAll('main a[href]')).forEach(function (a) {
      var h = a.getAttribute('href');
      var m = /^(\.\.\/[^/]+\/index\.html)(#.*)?$/.exec(h);
      if (m && a !== back) a.setAttribute('href', m[1] + '?' + tail + (m[2] || ''));
    });
  })();
})();

// 12-18 비페이 무이자 할부 떠 있는 버튼: 닫으면 오늘은 다시 안 뜸
(function(){var el=document.querySelector('[data-float-pay]');if(!el)return;var k='floatPayClosed',d=new Date().toISOString().slice(0,10);try{if(localStorage.getItem(k)===d)return}catch(e){}el.hidden=false;el.querySelector('button').addEventListener('click',function(){el.hidden=true;try{localStorage.setItem(k,d)}catch(e){}})})();

// 12-18 방문 집계: 운영 주소(crm-guide.bodycodi.com)에서만 옛 사이트와 같은 구글 태그 매니저를 켬 · 개발 사이트는 안 셈 · 무이자 버튼 누름은 float_pay_click 으로 기록
(function(){var w=window;w.dataLayer=w.dataLayer||[];var b=document.querySelector("[data-float-pay] a");if(b)b.addEventListener("click",function(){w.dataLayer.push({event:"float_pay_click",page_path:location.pathname})});
if(location.hostname!=="crm-guide.bodycodi.com")return;w.dataLayer.push({"gtm.start":Date.now(),event:"gtm.js"});var s=document.createElement("script");s.async=true;s.src="https://www.googletagmanager.com/gtm.js?id=GTM-5N8NHBDW";document.head.appendChild(s)})();
