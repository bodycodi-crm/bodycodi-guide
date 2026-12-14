// 만든 사이트를 실제 화면(폭 1440 · 390)으로 열어 부품 크기 · 자리를 재는 검사 — 글자 검사(점검.js)로 못 잡는 것.
// 사용: node 점검-화면.js [쪽 수 한도]   (playwright 가 필요: 환경 변수 PW 에 playwright 폴더 경로, 없으면 설치된 것을 찾음)
// 걸리는 것: 화면 밖 넘침 · 그림을 원본보다 늘림 · 깨진 그림 · 안 불러온 그림 높이 0 · 단계 주소로 열었을 때 도착 자리 ·
//   머리 · 글 · 바닥 왼쪽 끝 · 글 안 덩어리 오른쪽 끝 · 이전/다음 칸 · 한눈에 보기 마지막 줄 · 낱말 줄바꿈 ·
//   그림 링크 누르기 · 메뉴 안 찾기 숫자 · 소식 화면 딱지 · 아이콘 칸 크기 · 단계 제목이 번호 아래로
const path = require('path');
const fs = require('fs');
let pw; try { pw = require(process.env.PW || 'playwright'); } catch (e) { console.log('playwright 가 없어요. PW=<playwright 폴더> 로 알려 주세요.'); process.exit(2); }
const DIST = path.join(__dirname, 'dist');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : f === 'index.html' && files.push(p); } })(DIST);
const limit = +process.argv[2] || files.length;
// 한도가 있으면 글 쪽이 고루 들어가게 건너뛰며 고름
const pick = limit >= files.length ? files : files.filter((_, i) => i % Math.ceil(files.length / limit) === 0).slice(0, limit);
const url = (f, hash) => 'file:///' + f.replace(/\\/g, '/') + (hash || '');
const decisionFile = path.join(__dirname, '결정대기.json');
const decision = fs.existsSync(decisionFile) ? JSON.parse(fs.readFileSync(decisionFile, 'utf8')) : {};

(async () => {
  const b = await pw.chromium.launch();
  const found = {}, waits = {};
  const add = (k, w, f, ex) => {
    const rel = path.relative(DIST, f).replace(/\\/g, '/'); const slug = (rel.match(/^guides\/([^/]+)\//) || [])[1];
    if (slug && decision[k] && decision[k][slug]) { (waits[k] = waits[k] || []).push(slug); return; }
    (found[k] = found[k] || []).push(`${rel} @${w} ${ex || ''}`);
  };
  const near = (a, b2, t = 2) => Math.abs(a - b2) <= t;

  for (const w of [1440, 390]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 900 } });
    const p = await ctx.newPage();
    const blocked = await ctx.newPage(); // 그림을 못 불러온 상태로 여는 쪽(높이 0 검사)
    await blocked.route(/\.(png|jpe?g|gif|webp)(\?.*)?$/i, (r) => r.abort());
    for (const f of pick) {
      const rel = path.relative(DIST, f).replace(/\\/g, '/');
      const isGuide = /^guides\//.test(rel), isCat = /^guide\/[^/]+\/index\.html$/.test(rel), isNotice = rel === 'notice/index.html';
      // 1) 그림이 안 불러와진 상태의 높이
      if (isGuide) {
        await blocked.goto(url(f), { waitUntil: 'domcontentloaded' });
        const z = await blocked.evaluate(() => [...document.querySelectorAll('.shot img[width][height]')].filter((i) => i.getBoundingClientRect().height < 4).map((i) => i.getAttribute('src')));
        z.slice(0, 3).forEach((s) => add('안 불러온 그림 높이가 0', w, f, s));
      }
      await p.goto(url(f), { waitUntil: 'load' });
      const r = await p.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 800) { scrollTo(0, y); await new Promise((s) => setTimeout(s, 20)); }
        await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((s) => { i.onload = i.onerror = s; })));
        scrollTo(0, 0);
        const L = (e) => e ? Math.round(e.getBoundingClientRect().left) : null;
        const o = { over: document.documentElement.scrollWidth - innerWidth, up: [], broken: [], pn: [], drop: [], icon: [], wb: [], rightBad: [], kinds: [], feat: null, left: {}, tag: [], linkzoom: 0 };
        document.querySelectorAll('.shot img').forEach((i) => { if (!i.naturalWidth) o.broken.push(i.getAttribute('src')); else if (i.getBoundingClientRect().width > i.naturalWidth * 1.05) o.up.push(i.getAttribute('src')); });
        document.querySelectorAll('.pn a, .pn .pn-empty').forEach((a) => { const r = a.getBoundingClientRect(); if (r.width) o.pn.push(Math.round(r.height)); });
        document.querySelectorAll('.sec h2').forEach((h) => { const n = h.querySelector('.sn'), t = h.querySelector('.st'); if (n && t && t.getBoundingClientRect().top > n.getBoundingClientRect().bottom - 4) o.drop.push(t.textContent.slice(0, 20)); });
        document.querySelectorAll('.feat .fi').forEach((i) => { const r = i.getBoundingClientRect(); o.icon.push(Math.round(r.width) + 'x' + Math.round(r.height)); });
        // 왼쪽 끝(글 쪽)
        const g = document.querySelector('main.guide');
        if (g) {
          o.left = { logo: L(document.querySelector('.top .brand')), crumb: L(g.querySelector('.crumb')), hero: L(g.querySelector('.ghero')), foot: L(document.querySelector('.foot-in > div')), doc: L(g.querySelector('.doc')), pn: L(g.querySelector('.pn')), pnR: g.querySelector('.pn') ? Math.round(g.querySelector('.pn').getBoundingClientRect().right) : null, docR: g.querySelector('.doc') ? Math.round(g.querySelector('.doc').getBoundingClientRect().left + 720) : null };
          // 오른쪽 끝: 글 칸 안 덩어리 폭
          const dl = g.querySelector('.doc') ? g.querySelector('.doc').getBoundingClientRect().left : 0;
          const ws = {};
          g.querySelectorAll('.doc .sec > p, .doc .sec > ul, .doc .sec > ol, .doc .sec > .callout, .doc .sec > .tw, .doc .sec > .linkcard, .doc .sec > details, .doc > .tw, .doc > .linkcard').forEach((e) => {
            const r = e.getBoundingClientRect(); if (!r.width) return;
            const k = e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ')[0] : '');
            (ws[k] = ws[k] || []).push(Math.round(r.right - dl));
          });
          o.kinds = ws;
          g.querySelectorAll('.doc .shot').forEach((e) => { const r = e.getBoundingClientRect(); if (r.width && r.right - dl > 722) o.rightBad.push(Math.round(r.right - dl)); });
          // 한눈에 보기 마지막 줄
          const fe = [...g.querySelectorAll('.feats .feat')];
          if (fe.length > 1) {
            const tops = [...new Set(fe.map((x) => Math.round(x.getBoundingClientRect().top)))];
            const last = fe.filter((x) => Math.round(x.getBoundingClientRect().top) === tops[tops.length - 1]);
            const first = fe.filter((x) => Math.round(x.getBoundingClientRect().top) === tops[0]);
            const fr = g.querySelector('.feats').getBoundingClientRect();
            const lm = last[0].getBoundingClientRect().left - fr.left, rm = fr.right - last[last.length - 1].getBoundingClientRect().right;
            o.feat = { n: fe.length, cols: first.length, last: last.length, rows: tops.length, lm: Math.round(lm), rm: Math.round(rm) };
          }
          // 낱말 줄바꿈 방식
          ['.doc p', '.toc a', '.feat span', '.doc td', '.callout div', '.faq summary', '.ghero h1'].forEach((q) => { const e = g.querySelector(q); if (e && getComputedStyle(e).wordBreak !== 'keep-all') o.wb.push(q); });
          // 그림 링크 누르기
          g.querySelectorAll('a button.zoom, a .shot button').forEach(() => o.linkzoom++);
          const lk = g.querySelector('a .shot img');
          if (lk) { const lb = document.querySelector('.lightbox'); const stop = (e) => e.preventDefault(); document.addEventListener('click', stop, true); lk.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); document.removeEventListener('click', stop, true); if (!lb.hidden) o.linkzoom++; }
        }
        // 소식 화면 딱지
        const nb = document.querySelectorAll('main.plain > .wrap > .nboard > li .nb-m .tag');
        if (nb.length > 1) { const set = new Set([...nb].map((t) => t.textContent)); if (set.size === 1) o.tag = [...set]; }
        return o;
      });
      if (r.over > 1) add('화면 밖 넘침', w, f, r.over + 'px');
      r.up.forEach((s) => add('그림을 원본보다 늘림', w, f, s));
      r.broken.forEach((s) => add('안 뜨는 그림', w, f, s));
      if (r.pn.length && r.pn.some((h) => h !== 76)) add('이전/다음 칸 크기 다름', w, f, r.pn.join(','));
      r.drop.forEach((t) => add('단계 제목이 번호 아래로', w, f, t));
      if (new Set(r.icon).size > 1) add('아이콘 칸 크기 다름', w, f, [...new Set(r.icon)].join(' '));
      r.wb.forEach((q) => add('낱말 중간에서 줄이 바뀔 수 있음(keep-all 아님)', w, f, q));
      if (r.linkzoom) add('링크 안 그림을 누르면 크게 보기가 함께 뜸', w, f, '');
      if (r.tag.length) add('소식 화면 줄마다 같은 딱지', w, f, r.tag[0]);
      if (w === 1440 && r.left && r.left.logo != null) {
        const L = r.left, base = L.logo;
        [['경로 줄', L.crumb], ['머리 상자', L.hero], ['바닥 줄', L.foot]].forEach(([n, v]) => { if (v != null && !near(v, base)) add('왼쪽 끝이 로고와 어긋남', w, f, `${n} ${v} / 로고 ${base}`); });
        if (L.pn != null && L.doc != null && !near(L.pn, L.doc)) add('이전/다음 카드가 본문과 왼쪽 자리 다름', w, f, `카드 ${L.pn} / 본문 ${L.doc}`);
        if (L.pnR != null && L.docR != null && L.pnR > L.docR + 2) add('이전/다음 카드가 본문 폭보다 넓음', w, f, `카드 오른쪽 ${L.pnR} / 본문 ${L.docR}`);
        const kinds = r.kinds || {};
        const ks = Object.keys(kinds);
        const all = [...new Set([].concat(...ks.map((k) => kinds[k])))];
        if (all.length && Math.max(...all) - Math.min(...all) > 2) add('글 칸 덩어리 오른쪽 끝이 들쭉날쭉', w, f, ks.map((k) => `${k}:${[...new Set(kinds[k])].join('/')}`).join(' '));
        if (r.rightBad.length) add('그림 상자가 글 폭(720)보다 넓음', w, f, r.rightBad[0] + 'px');
      }
      if (w === 1440 && r.feat) {
        const F = r.feat;
        if (F.last === 1 && F.rows > 1) add('한눈에 보기 마지막 줄에 카드 1장만 남음', w, f, `${F.n}장 · ${F.cols}칸`);
        else if (F.last < F.cols && !near(F.lm, F.rm, 3)) add('한눈에 보기 마지막 줄이 한쪽으로 쏠려 빈 칸이 보임', w, f, `${F.n}장 · ${F.cols}칸`);
      }
      // 2) 단계 주소(#sN)로 열었을 때 도착 자리 — 마지막 장 · 1440 만(오래 걸려서)
      if (isGuide && w === 1440) {
        const lastId = await p.evaluate(() => { const hs = document.querySelectorAll('.sec h2[id]'); return hs.length > 1 ? hs[hs.length - 1].id : null; });
        if (lastId) {
          await p.goto(url(f, '#' + lastId), { waitUntil: 'load' });
          // 부드러운 이동이 멈출 때까지 기다림(0.3초 동안 안 움직이면 멈춤 · 최대 8초)
          await p.evaluate(() => new Promise((ok) => { let last = -1, still = 0, n = 0; const t = setInterval(() => { n++; if (scrollY === last) still++; else still = 0; last = scrollY; if (still >= 3 || n > 80) { clearInterval(t); ok(); } }, 100); }));
          const t = await p.evaluate((id) => { const h = document.getElementById(id); const bar = document.querySelector('.stepbar'); const barBottom = bar && !bar.hidden ? bar.getBoundingClientRect().bottom : document.querySelector('.top').getBoundingClientRect().bottom; return { top: Math.round(h.getBoundingClientRect().top), cover: Math.round(barBottom), max: document.documentElement.scrollHeight - innerHeight - scrollY }; }, lastId);
          // 글 끝이라 더 못 올라가는 경우(남은 스크롤 0)는 제외
          if (!(t.max <= 8 && t.top > 0) && (t.top < t.cover - 2 || t.top > 200)) add('단계 주소로 열면 제목이 엉뚱한 자리에 옴', w, f, `#${lastId} 제목 위치 ${t.top} (가림 ${t.cover})`);
        }
      }
      // 3) 메뉴 화면 안 찾기 숫자
      if (isCat && w === 1440) {
        await p.fill('[data-cat-filter]', '직원'); await p.waitForTimeout(80);
        const bad = await p.evaluate(() => [...document.querySelectorAll('.cp-grp:not([hidden])')].map((g) => ({ n: parseInt(g.querySelector('h2 small').textContent, 10), v: g.querySelectorAll('li:not([hidden])').length })).filter((x) => x.n !== x.v));
        if (bad.length) add('메뉴 안 찾기 후 묶음 옆 숫자가 보이는 줄 수와 다름', w, f, JSON.stringify(bad[0]));
      }
    }
    await ctx.close();
  }
  await b.close();
  const ks = Object.keys(found);
  const wk = Object.keys(waits);
  if (wk.length) console.log(`결정 대기(걸림에 안 셈): ${wk.map((k) => k + ' ' + waits[k].length + '건').join(' · ')}`);
  if (!ks.length) { console.log(`화면 검사 걸림 0 (${pick.length}쪽 × 2폭)`); return; }
  ks.forEach((k) => { console.log(`■ ${k} — ${found[k].length}건`); found[k].forEach((x) => console.log('   ' + x)); });
  process.exitCode = 1;
})();
