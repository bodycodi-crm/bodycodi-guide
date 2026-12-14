// 만든 사이트를 실제 화면(폭 1440 · 390)으로 열어 부품 크기를 재는 검사 — 글자 검사(점검.js)로 못 잡는 것.
// 사용: node 점검-화면.js [쪽 수 한도]   (playwright 가 필요: 환경 변수 PW 에 playwright 폴더 경로, 없으면 설치된 것을 찾음)
// 걸리는 것: 화면 밖 넘침 · 그림을 원본보다 늘림 · 이전/다음 칸 크기 다름 · 단계 제목이 번호 아래로 떨어짐 · 한눈에 보기 아이콘 칸 크기 다름 · 깨진 그림
const path = require('path');
const fs = require('fs');
let pw; try { pw = require(process.env.PW || 'playwright'); } catch (e) { console.log('playwright 가 없어요. PW=<playwright 폴더> 로 알려 주세요.'); process.exit(2); }
const DIST = path.join(__dirname, 'dist');
const files = [];
(function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : f === 'index.html' && files.push(p); } })(DIST);
const limit = +process.argv[2] || files.length;

(async () => {
  const b = await pw.chromium.launch();
  const found = {};
  const add = (k, w, f, ex) => (found[k] = found[k] || []).push(`${path.relative(DIST, f)} @${w} ${ex || ''}`);
  for (const w of [1440, 390]) {
    const p = await b.newPage({ viewport: { width: w, height: 900 } });
    for (const f of files.slice(0, limit)) {
      await p.goto('file:///' + f.replace(/\\/g, '/'), { waitUntil: 'load' });
      const r = await p.evaluate(async () => {
        for (let y = 0; y < document.body.scrollHeight; y += 800) { scrollTo(0, y); await new Promise((s) => setTimeout(s, 20)); }
        await Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((s) => { i.onload = i.onerror = s; })));
        const o = { over: document.documentElement.scrollWidth - innerWidth, up: [], broken: [], pn: [], drop: [], icon: [] };
        document.querySelectorAll('.shot img').forEach((i) => { if (!i.naturalWidth) o.broken.push(i.getAttribute('src')); else if (i.getBoundingClientRect().width > i.naturalWidth * 1.05) o.up.push(i.getAttribute('src')); });
        document.querySelectorAll('.pn a, .pn .pn-empty').forEach((a) => { const r = a.getBoundingClientRect(); if (r.width) o.pn.push(Math.round(r.height)); });
        document.querySelectorAll('.sec h2').forEach((h) => { const n = h.querySelector('.sn'), t = h.querySelector('.st'); if (n && t && t.getBoundingClientRect().top > n.getBoundingClientRect().bottom - 4) o.drop.push(t.textContent.slice(0, 20)); });
        document.querySelectorAll('.feat .fi').forEach((i) => { const r = i.getBoundingClientRect(); o.icon.push(Math.round(r.width) + 'x' + Math.round(r.height)); });
        return o;
      });
      if (r.over > 1) add('화면 밖 넘침', w, f, r.over + 'px');
      r.up.forEach((s) => add('그림을 원본보다 늘림', w, f, s));
      r.broken.forEach((s) => add('안 뜨는 그림', w, f, s));
      if (r.pn.length && r.pn.some((h) => h !== 76)) add('이전/다음 칸 크기 다름', w, f, r.pn.join(','));
      r.drop.forEach((t) => add('단계 제목이 번호 아래로', w, f, t));
      if (new Set(r.icon).size > 1) add('아이콘 칸 크기 다름', w, f, [...new Set(r.icon)].join(' '));
    }
    await p.close();
  }
  await b.close();
  const ks = Object.keys(found);
  if (!ks.length) { console.log(`화면 검사 걸림 0 (${Math.min(limit, files.length)}쪽 × 2폭)`); return; }
  ks.forEach((k) => { console.log(`■ ${k} — ${found[k].length}건`); found[k].slice(0, 6).forEach((x) => console.log('   ' + x)); });
  process.exitCode = 1;
})();
