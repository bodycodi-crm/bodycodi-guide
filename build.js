// 바디코디 이용 가이드 — 정적 사이트 만들기 (덧붙이는 패키지 없음)
// 사용: node build.js  →  dist/ 에 사이트가 생김
// 글 원본: content/<slug>/guide.json + content.html + images/
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const CONTENT = path.join(ROOT, 'content');
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(ROOT, 'assets');

const SITE = {
  name: '바디코디 이용 가이드',
  phone: '02-2676-6060',
  kakao: 'https://pf.kakao.com/_WaLZC/chat',
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => s
  .replace(/<span class="cl">[\s\S]*?<\/span>/g, ' ')
  .replace(/<\/?(p|li|td|th|tr|div|h\d|ol|ul|table|section|figure|details|summary)[^>]*>/g, ' ')
  .replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const KEYCAP = /^\s*(\d)️?⃣\s*/; // 1️⃣
const fmtDate = (d) => d.replace(/^(\d{4})-(\d{2})-(\d{2})$/, (_, y, m, dd) => `${y}. ${+m}. ${+dd}`);

// 그림 가로 · 세로를 파일 머리에서 읽는다(PNG · GIF · JPEG). <img> 에 적어 두면 그림이 늦게 읽혀도
// 자리가 미리 잡혀서, 주소 끝(#...)으로 옮긴 화면이 뒤늦게 밀리지 않는다. 못 읽으면 null.
function imageSize(file) {
  let b;
  try { b = fs.readFileSync(file); } catch (e) { return null; }
  if (b.length >= 24 && b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b.length >= 10 && b.toString('ascii', 0, 3) === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
  if (b.length >= 4 && b[0] === 0xff && b[1] === 0xd8) {
    // JPEG: 구간을 건너뛰며 SOF(그림 틀) 표지를 찾는다. C4 · C8 · CC 는 SOF 가 아니다.
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) return null;
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m === 0x01 || (m >= 0xd0 && m <= 0xd8)) { i += 2; continue; }
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: b.readUInt16BE(i + 7), h: b.readUInt16BE(i + 5) };
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  return null;
}
const sizeAttr = (file) => { const s = imageSize(file); return s && s.w && s.h ? ` width="${s.w}" height="${s.h}"` : ''; };

// 글 조각 안 텍스트에만 적용(태그 속성은 건드리지 않음)
function mapText(html, fn) {
  return html.split(/(<[^>]+>)/).map((part) => (part.startsWith('<') ? part : fn(part))).join('');
}
function decorate(html) {
  return mapText(html, (t) =>
    t
      .replace(/\[([^\[\]\n]{1,40})\]/g, '<span class="ui">$1</span>')
      .replace(/([①②③④⑤⑥⑦⑧⑨⑩])/g, '<span class="cn">$1</span>')
  );
}

function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }
function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const f of fs.readdirSync(src)) {
    const s = path.join(src, f), d = path.join(dst, f);
    fs.statSync(s).isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

// ---------- 원고 → 화면 ----------
function splitIntro(html) {
  const i = html.indexOf('<h2');
  return i < 0 ? [html, ''] : [html.slice(0, i), html.slice(i)];
}

function parseIntro(intro) {
  const blocks = intro.match(/<(h3|p)>[\s\S]*?<\/\1>/g) || [];
  const out = { title: '', lead: '', features: [], notes: [], basis: '', paras: [] };
  for (let i = 0; i < blocks.length; i++) {
    const b = blocks[i];
    const tag = b.slice(1, 3) === 'h3' ? 'h3' : 'p';
    const inner = b.replace(/^<(h3|p)>|<\/(h3|p)>$/g, '').trim();
    const text = strip(inner);
    if (/화면 기준$/.test(text) && text.length < 30) { out.basis = text; continue; }
    if (text.startsWith('👇') || KEYCAP.test(text) || text.startsWith('❓')) continue; // 목차 줄
    if (text.startsWith('⚠️')) { out.notes.push(inner.replace(/^⚠️\s*/, '')); continue; }
    if (!out.title && tag === 'h3') { out.title = inner; continue; }
    if (out.title && !out.lead && tag === 'p' && !text.startsWith('→')) { out.lead = inner; continue; }
    // 특징 카드: (p 이모지 <b>제목</b>) + (p → 설명)  또는  (h3 이모지 제목) + (p 설명)
    const next = blocks[i + 1] ? strip(blocks[i + 1]) : '';
    const m = text.match(/^(\S+)\s+(.*)$/);
    if (m && next && /^\p{Extended_Pictographic}/u.test(m[1])) {
      out.features.push({ icon: m[1], title: m[2], desc: next.replace(/^→\s*/, '') });
      i++;
    } else if (tag === 'p') out.paras.push(inner);
    else out.paras.push('<b>' + inner + '</b>');
  }
  return out;
}

function transformBody(body, slug) {
  const toc = [];
  let n = 0;
  // 문단 단위 바꾸기
  body = body.replace(/<p>\s*(⚠️|✅|💡)\s*([\s\S]*?)<\/p>/g, (_, mark, inner) => {
    const kind = mark === '⚠️' ? 'warn' : 'tip';
    let label = kind === 'warn' ? '꼭 확인해 주세요' : '이렇게 하면 편해요';
    inner = inner.replace(/^알아 두세요\s*·\s*/, '');
    return `<div class="callout ${kind}"><span class="cl">${kind === 'warn' ? '⚠️' : '💡'} ${label}</span><div>${inner}</div></div>`;
  });
  // 자주 묻는 질문
  body = body.replace(/<p><b>\s*Q\.\s*([\s\S]*?)<\/b><\/p>\s*<p>\s*A\.\s*([\s\S]*?)<\/p>/g, (_, q, a) =>
    `<details class="faq"><summary>${q}</summary><div class="ans">${a}</div></details>`);
  // 마무리 인사 줄(사이트 아래 공통 안내로 대신)
  body = body.replace(/<p>궁금한 점은[\s\S]*?<\/p>/g, '');
  // 그림
  body = body.replace(/<img\s+src="images\/([^"]+)"(?:\s+alt="([^"]*)")?\s*\/?>/g, (_, f, alt) =>
    `<figure class="shot"><button class="zoom" type="button" aria-label="크게 보기"><img src="images/${f}"${sizeAttr(path.join(CONTENT, slug, 'images', f))} alt="${esc(alt || '화면 캡처')}" loading="lazy"></button></figure>`);
  // 표는 휴대폰에서 옆으로 밀리게
  body = body.replace(/<table>/g, '<div class="tw"><table>').replace(/<\/table>/g, '</table></div>');
  // 큰 제목 → 장(section)
  const parts = body.split(/(?=<h2>)/);
  const html = parts.map((part) => {
    const m = part.match(/^<h2>([\s\S]*?)<\/h2>/);
    if (!m) return part;
    n++;
    let title = strip(m[1]);
    let num = '';
    const k = title.match(KEYCAP);
    if (k) { num = k[1]; title = title.replace(KEYCAP, ''); }
    let who = '';
    if (title.includes('|')) { const [a, b] = title.split('|'); who = a.replace(/^\S+\s+/, '').trim(); title = b.trim(); }
    const id = `s${n}`;
    toc.push({ id, num, title: title.replace(/^[^\p{L}\p{N}「\[(]+/u, '').trim() || title });
    const head = `<h2 id="${id}">${num ? `<span class="sn">${num}</span>` : ''}<span class="st">${esc(title)}</span>${who ? `<span class="who">${esc(who)}</span>` : ''}</h2>`;
    return `<section class="sec">${head}${part.slice(m[0].length)}</section>`;
  }).join('\n');
  return { html: decorate(html), toc };
}

// ---------- 검색 목록 ----------
function indexEntries(guide, bodyHtml) {
  const entries = [];
  const secs = bodyHtml.split(/(?=<section class="sec">)/);
  for (const s of secs) {
    const h = s.match(/<h2 id="(s\d+)">([\s\S]*?)<\/h2>/);
    if (!h) continue;
    const heading = strip(h[2].replace(/<span class="(who|sn)">[\s\S]*?<\/span>/g, ''));
    // 질문은 하나씩 따로
    const faqs = [...s.matchAll(/<details class="faq"><summary>([\s\S]*?)<\/summary><div class="ans">([\s\S]*?)<\/div><\/details>/g)];
    faqs.forEach((f, i) => entries.push({ g: guide.slug, gt: guide.short, h: 'Q. ' + strip(f[1]), a: `${h[1]}-q${i + 1}`, t: strip(f[2]) }));
    const rest = s.replace(/<details class="faq">[\s\S]*?<\/details>/g, '');
    entries.push({ g: guide.slug, gt: guide.short, h: heading, a: h[1], t: strip(rest.replace(/<h2[\s\S]*?<\/h2>/, '')) });
  }
  return entries;
}

// ---------- 틀 ----------
function shell({ title, desc, body, depth, page, root }) {
  const up = root || (depth ? '../'.repeat(depth) : './');
  return `<!doctype html>
<html lang="ko"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<link rel="preload" href="${up}assets/fonts/PretendardVariable.woff2" as="font" type="font/woff2" crossorigin>
<link rel="icon" href="${up}assets/brand/icon-bodycodi.svg" type="image/svg+xml">
<link rel="stylesheet" href="${up}assets/site.css">
</head>
<body data-page="${page}" data-root="${up}">
<header class="top"><div class="top-in">
  <a class="brand" href="${up}index.html"><img class="logo" src="${up}assets/brand/bodycodi.svg" alt="바디코디"><span class="bt">이용 가이드</span></a>
  <span class="trial">시험판</span>
  <nav class="gnb">${[['home', 'index.html', 'HOME'], ['notice', 'notice/index.html', '바디코디 소식'], ['guide', 'guide/index.html', '이용 가이드'], ['faq', 'faq/index.html', '자주 묻는 질문']].map(([k, h, t]) => `<a href="${up}${h}"${k === page ? ' class="on" aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <button class="sbtn" type="button" data-open-search><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>무엇이든 찾아보세요</span><kbd>/</kbd></button>
</div></header>
${body}
<footer class="foot"><div class="foot-in">
  <div><b>궁금한 점은 바디코디 고객센터로 문의해 주세요.</b><div class="contact"><a href="tel:${SITE.phone.replace(/-/g, '')}">📲 ${SITE.phone}</a><a href="${SITE.kakao}" target="_blank" rel="noopener">💬 카카오톡 상담</a></div></div>
  <div class="copy">© bodycodi · 시험판(사내 확인용)</div>
</div></footer>
<div class="search-layer" hidden><div class="search-box" role="dialog" aria-label="가이드 검색">
  <div class="search-in"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" placeholder="예: 만료 예정 회원, 동반 예약 차감, 스토어 QR" autocomplete="off"><button type="button" class="close" data-close-search>닫기</button></div>
  <div class="search-res"></div>
</div></div>
<div class="lightbox" hidden><img alt=""><button type="button" class="close">닫기 ✕</button></div>
<script src="${up}assets/search-index.js"></script>
<script src="${up}assets/site.js"></script>
</body></html>`;
}

// 제목 강조: [메뉴] · 「기능」 안의 말, 없으면 제목에 든 첫 찾을 말
function heroTitle(g) {
  const t = g.title;
  const m = t.match(/\[([^\]]+)\]|「([^」]+)」/);
  const em = m ? (m[1] || m[2]) : (g.keywords || []).find((k) => k.length > 1 && t.includes(k));
  const clean = t.replace(/[\[\]「」]/g, '');
  const i = em ? clean.indexOf(em) : -1;
  if (i < 0) return esc(clean);
  return `${esc(clean.slice(0, i))}<span class="hl">${esc(em)}</span>${esc(clean.slice(i + em.length))}`;
}

function guidePage(g, intro, body, toc, prev, next, catTitle) {
  const feats = intro.features.length
    ? `<div class="feats">${intro.features.map((f) => `<div class="feat"><div class="fi">${f.icon}</div><b>${decorate(esc(f.title))}</b><span>${decorate(esc(f.desc))}</span></div>`).join('')}</div>`
    : '';
  const notes = intro.notes.map((nn) => `<div class="callout warn"><span class="cl">⚠️ 먼저 확인하세요</span><div>${decorate(nn)}</div></div>`).join('');
  const tocHtml = `<ol>${toc.map((t) => `<li><a href="#${t.id}">${t.num ? `<span>${t.num}</span>` : '<span>·</span>'}${esc(t.title)}</a></li>`).join('')}</ol>`;
  const nSteps = toc.filter((t) => t.num).length;
  const steps = toc.map((t) => `<li><a href="#${t.id}"><span class="no${t.num ? '' : ' q'}">${t.num || (/질문/.test(t.title) ? 'Q' : '·')}</span><span class="tx">${esc(t.title)}</span><i aria-hidden="true">›</i></a></li>`).join('');
  const html = `
<main class="guide">
  <div class="wrap">
    <nav class="crumb">${g.archive ? `<a href="../../notice/index.html">바디코디 소식</a><span>›</span><a href="../../notice/index.html#archive">지난 소식</a>` : `<a href="../../guide/index.html">이용 가이드</a><span>›</span><a href="../../guide/${g.category}/index.html">${esc(catTitle)}</a>`}</nav>
    <section class="ghero">
      <div class="gh-l">
        <div class="eyebrow">${g.added && g.added >= '2026-09' ? '<span class="nw">NEW</span>' : ''}${esc(catTitle)}</div>
        <h1>${heroTitle(g)}</h1>
        ${intro.title && strip(intro.title).replace(/\s/g, '') !== g.title.replace(/\s/g, '') ? `<p class="hook">${intro.title}</p>` : ''}
        ${intro.lead ? `<p class="lead">${decorate(intro.lead)}</p>` : ''}${intro.paras.map((p) => `<p class="lead">${decorate(p)}</p>`).join('')}
        <div class="tags">${g.audience.map((a) => `<span class="chip"><i>👤</i>${esc(a)}</span>`).join('')}</div>
      </div>
    </section>
    ${feats ? `<div class="fhead"><span class="pill">한눈에 보기</span></div>${feats}` : ''}
    ${notes}
  </div>
  ${nSteps >= 2 ? `<div class="stepbar" hidden><div class="wrap"><span class="sb-n"><b>1</b> / ${nSteps}단계</span><span class="sb-t"></span><span class="sb-go"><button type="button" class="sb-prev" aria-label="이전 단계">‹</button><button type="button" class="sb-next" aria-label="다음 단계">›</button></span></div><i class="sb-fill"></i></div>` : ''}
  <div class="wrap cols${toc.length >= 2 ? '' : ' solo'}">
    ${toc.length >= 2 ? `<aside class="toc"><details open><summary>${nSteps >= 2 ? '단계별로 보기' : '이 글의 내용'}</summary>${tocHtml}</details></aside>` : ''}
    <article class="doc">${body}
      <nav class="pn">${prev ? `<a class="prev" href="../${prev.slug}/index.html"><small>이전 글</small>${esc(prev.short)}</a>` : '<span></span>'}${next ? `<a class="next" href="../${next.slug}/index.html"><small>다음 글</small>${esc(next.short)}</a>` : '<span></span>'}</nav>
    </article>
  </div>
</main>`;
  return shell({ title: `${g.short} | ${SITE.name}`, desc: g.summary, body: html, depth: 2, page: 'guide' }).replace('<main class="guide">', `<main class="guide">${g.banner ? `<div class="wrap"><img class="gbanner" src="banner.png"${sizeAttr(path.join(CONTENT, g.slug, 'banner.png'))} alt=""></div>` : ''}`);
}

// 새로 나온 기능 = 원래 노션 이용가이드에 글이 올라온 달(added) 순서 · 같은 달은 노션 글 번호(addedKey · 시간순으로 늘어남) 순 · 최근 6편만
function recentGuides(guides, n = 6) {
  return guides.filter((g) => g.added).sort((a, b) => b.added.localeCompare(a.added) || (b.addedKey || '').localeCompare(a.addedKey || '')).slice(0, n);
}
const fmtMonth = (m) => { const [y, mo] = m.split('-'); return y + '. ' + Number(mo); };

// ---------- 메뉴별 모아 보기 · 실제 적용 순서 ----------
const PROBLEM = /안\s*(돼|됩|될|되|보|뜰|뜨|나오|나와|열|떠|올라)|못\s?(해|써|하)|없어요|오류|이상해|이상할|문제가/;
const isProblem = (g) => PROBLEM.test(g.title) || PROBLEM.test(g.short);
const isFaq = (g) => g.kind === 'faq' || /[?？]\s*$/.test(g.title.trim()) || /^\(질문\)/.test(g.title.trim());
// 메뉴 하나의 글을 묶음(순서 묶음 → 문제 해결 → 자주 묻는 질문 → 그 밖의 글)으로 나눈다
function groupCat(c, list, problems) {
  const bySlug = new Map(list.map((g) => [g.slug, g]));
  const used = new Set();
  const groups = [];
  (c.flows || []).forEach((fl) => {
    const items = [];
    fl.slugs.forEach((sl) => {
      const g = bySlug.get(sl);
      if (!g) { if (problems) problems.push(`${c.id}: 순서 묶음 「${fl.title}」의 글 ${sl} 이(가) 이 메뉴에 없음`); return; }
      if (used.has(sl)) { if (problems) problems.push(`${c.id}: ${sl} 이(가) 순서 묶음에 두 번 들어 있음`); return; }
      used.add(sl); items.push(g);
    });
    if (items.length) groups.push({ title: fl.title, items, needs: fl.needs || [], numbered: true });
  });
  const rest = list.filter((g) => !used.has(g.slug));
  const prob = rest.filter(isProblem), faq = rest.filter((g) => !isProblem(g) && isFaq(g)), other = rest.filter((g) => !isProblem(g) && !isFaq(g));
  if (prob.length) groups.push({ title: '문제 해결', items: prob, needs: [] });
  if (faq.length) groups.push({ title: '자주 묻는 질문', items: faq, needs: [] });
  if (other.length) groups.push({ title: '그 밖의 글', items: other, needs: [] });
  return groups;
}
const orderedGuides = (c, list) => groupCat(c, list).flatMap((x) => x.items);

function categoryPage(c, list, cats) {
  const groups = groupCat(c, list);
  const catName = (id) => { const t = cats.find((x) => x.id === id); return t ? t.title : id; };
  const body = groups.map((gr) => `
    <section class="cp-grp">
      <h2>${esc(gr.title)}<small>${gr.items.length}편</small></h2>
      ${gr.needs.length ? `<p class="cp-need">먼저 필요해요: ${gr.needs.map((id) => `<a href="../${id}/index.html">${esc(catName(id))}</a>`).join(' · ')}</p>` : ''}
      <ol class="${gr.numbered ? 'num' : 'dot'}">${gr.items.map((g, i) => `<li data-t="${esc((g.short + ' ' + g.title + ' ' + g.summary + ' ' + (g.keywords || []).join(' ')).toLowerCase())}"><a href="../../guides/${g.slug}/index.html"><span class="no">${gr.numbered ? i + 1 : '·'}</span><span class="tx"><b>${esc(g.short)}</b><small>${esc(g.summary)}</small></span><i aria-hidden="true">›</i></a></li>`).join('')}</ol>
    </section>`).join('');
  const html = `
<main class="catpage"><div class="wrap">
  <nav class="crumb"><a href="../index.html">이용 가이드</a><span>›</span><span>${esc(c.title)}</span></nav>
  <header class="cp-head">
    <div class="cp-ic">${c.icon}</div>
    <h1>${esc(c.title)}</h1>
    <p class="psub">${esc(c.desc)} · 글 ${list.length}편</p>
    <label class="cp-find"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" data-cat-filter placeholder="${esc(c.title)} 안에서 찾기" autocomplete="off" aria-label="${esc(c.title)} 안에서 찾기"></label>
  </header>
  <div class="cp-list">${body}<p class="cp-none" hidden>찾는 글이 없어요. 다른 말로 적어 보세요.</p></div>
</div></main>`;
  return shell({ title: `${c.title} | ${SITE.name}`, desc: c.desc, body: html, depth: 2, page: 'guide' });
}

function guideHome(guides, cats) {
  const byCat = (id) => guides.filter((g) => g.category === id);
  const newest = recentGuides(guides);
  const html = `
<main class="home">
  <section class="hhero"><div class="wrap">
    <p class="eyebrow">센터 대표 · 관리자 · 직원을 위한</p>
    <h1>바디코디, <em>찾는 방법</em>이<br>바로 보여요</h1>
    <p class="lead">메뉴 이름을 몰라도 괜찮아요. 하고 싶은 일을 그대로 적어 보세요.</p>
    <button class="bigsearch" type="button" data-open-search><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>예: 이번 주 만료 회원 찾기</span></button>
    <div class="chips"><span>많이 찾는 말</span>${['만료 예정', 'PT만 있는 회원', '동반 예약 차감', '스토어 QR', '홀딩', '키오스크 출석'].map((k) => `<button type="button" data-q="${esc(k)}">${esc(k)}</button>`).join('')}</div>
  </div></section>

  <section class="wrap blk">
    <div class="bh"><h2>새로 나온 기능</h2><span>가이드에 올라온 순서 · 최근 ${newest.length}편</span></div>
    <div class="cards">${newest.map((g) => `
      <a class="gcard" href="../guides/${g.slug}/index.html">
        <div class="gtop"><span class="tag new">NEW</span><span class="date">${fmtMonth(g.added)} 등록</span></div>
        <b>${esc(g.short)}</b><span>${esc(g.summary)}</span>
        <em>${g.audience.map(esc).join(' · ')} →</em>
      </a>`).join('')}
    </div>
  </section>

  <section class="wrap blk">
    <div class="bh"><h2>메뉴별로 찾기</h2><span>시험판 · ${guides.length}편</span></div>
    <div class="cats">${cats.map((c) => {
      const list = orderedGuides(c, byCat(c.id));
      return `<div class="cat${list.length ? '' : ' empty'}" id="cat-${c.id}">
        <a class="ch" href="${c.id}/index.html"><span class="ci">${c.icon}</span><div><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></div></a>
        ${list.length ? `<ul>${list.slice(0, 5).map((g) => `<li><a href="../guides/${g.slug}/index.html">${esc(g.short)}</a></li>`).join('')}</ul><a class="more" href="${c.id}/index.html">전체 ${list.length}편 보기 ›</a>` : '<p class="soon">지금 가이드에서 옮겨 올 예정</p>'}
      </div>`;
    }).join('')}
    </div>
  </section>
</main>`;
  return shell({ title: SITE.name, desc: '바디코디 CRM 사용 방법을 상황별로 찾아보는 안내 사이트', body: html, depth: 1, page: 'guide' }).replace(/<main class="home">/, '<main class="home ghome">');
}

// ---------- HOME · 소식 · 자주 묻는 질문 ----------
function mainHome(guides, site, cats) {
  const h = site.home;
  const withBanner = guides.filter((g) => g.banner);
  const newest = recentGuides(guides);
  const html = `
<main class="mhome">
  <section class="mhero"><div class="wrap">
    <div class="mh-l">
      <span class="mlogo"><img src="assets/brand/icon-bodycodi.svg" alt=""></span>
      <h1>${esc(h.title)}</h1>
      <p>${esc(h.sub)}</p>
      <button class="bigsearch" type="button" data-open-search><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>궁금한 기능을 적어 보세요 (예: 만료 예정 회원)</span></button>
    </div>
  </div></section>

  <section class="wrap quickwrap">
    <div class="bh"><h2>자주 찾는 바로가기</h2><span>센터에서 가장 많이 찾는 안내예요</span></div>
    <div class="quick">${h.quick.map((q) => `<a href="${q.url}"${q.out ? ' target="_blank" rel="noopener"' : ''}${q.hot ? ' class="hot"' : ''}><span class="qi">${q.icon}</span><b>${esc(q.title)}</b><small>${esc(q.sub)}</small>${q.out ? '<i aria-hidden="true">↗</i>' : ''}</a>`).join('')}</div>
  </section>

  <section class="wrap quickwrap">
    <div class="bh"><h2>메뉴별로 찾기</h2><a href="guide/index.html">이용 가이드 전체 →</a></div>
    <div class="quick menus">${cats.map((c) => { const n = guides.filter((g) => g.category === c.id).length; return `<a href="guide/${c.id}/index.html"><span class="qi">${c.icon}</span><b>${esc(c.title)}</b><small>${esc(c.desc)}<em> · ${n}편</em></small></a>`; }).join('')}</div>
  </section>

  ${withBanner.length ?`<section class="wrap blk"><div class="banners">${withBanner.map((g) => `<a href="guides/${g.slug}/index.html"><img src="guides/${g.slug}/banner.png"${sizeAttr(path.join(CONTENT, g.slug, 'banner.png'))} alt="${esc(g.short)}"></a>`).join('')}</div></section>` : ''}

  <section class="wrap blk">
    <div class="doors">
      <a href="notice/index.html"><span>📢</span><b>바디코디 소식</b><small>새 기능 · 업데이트 · 중요 공지</small></a>
      <a href="guide/index.html"><span>📘</span><b>이용 가이드</b><small>메뉴별 사용 방법 · 문제 해결</small></a>
      <a href="faq/index.html"><span>💬</span><b>자주 묻는 질문</b><small>도입 · 요금 · 데이터 옮기기</small></a>
      <a href="${SITE.kakao}" target="_blank" rel="noopener"><span>🙋</span><b>상담 · 문의</b><small>카카오톡 · ${SITE.phone}</small></a>
    </div>
  </section>

  <section class="wrap blk two">
    <div>
      <div class="bh"><h2>새 소식</h2><a href="notice/index.html">전체 보기 →</a></div>
      <ul class="nlist">${site.notice.slice(0, 6).map((n) => `<li><a href="${n.guide ? `guides/${n.guide}/index.html` : 'notice/index.html'}">${n.important ? '<span class="imp">중요</span>' : ''}${esc(n.title)}</a></li>`).join('')}</ul>
    </div>
    <div>
      <div class="bh"><h2>새로 나온 사용법</h2></div>
      <ul class="nlist">${newest.map((g) => `<li><a href="guides/${g.slug}/index.html"><span class="tag new">NEW</span> ${esc(g.short)}</a></li>`).join('')}</ul>
      <div class="help">
        <h3>도움이 필요할 때</h3>
        <a class="tel" href="tel:${SITE.phone}">☎ ${SITE.phone}</a>
        <p>평일 오전 10시 ~ 오후 6시</p>
        <div class="hb"><a href="${SITE.kakao}" target="_blank" rel="noopener">카카오톡 채팅 상담</a><a href="https://open.kakao.com/o/gc3d4EMe" target="_blank" rel="noopener">오픈 채팅방</a></div>
      </div>
    </div>
  </section>

  <section class="wrap blk mfoot">
    <div class="social">${h.links.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${esc(l.title)}</a>`).join('')}</div>
    <p class="press">언론 소식 · ${h.press.map((p) => `<a href="${p.url}" target="_blank" rel="noopener">${esc(p.title)}</a>`).join(' · ')}</p>
  </section>
</main>`;
  return shell({ title: '바디코디 가이드', desc: h.sub, body: html, depth: 0, page: 'home' });
}

function archiveBox(old) {
  if (!old.length) return '';
  const list = old.slice().sort((a, b) => b.updated.localeCompare(a.updated));
  return `
  <details class="archive" id="archive">
    <summary>지난 소식 <span>${list.length}건</span></summary>
    <ul class="nboard">${list.map((g) => `<li><a href="../guides/${g.slug}/index.html">
      <div class="nb-t">${esc(g.notice_title || g.short)}</div>
      <div class="nb-m"><span>${fmtDate(g.updated)}</span></div></a></li>`).join('')}</ul>
  </details>`;
}

function noticePage(guides, site, old) {
  const html = `
<main class="plain"><div class="wrap narrow">
  <h1 class="ptitle">바디코디 소식</h1>
  <p class="psub">새 기능 · 업데이트 · 중요 공지를 모아 봐요.</p>
  <ul class="nboard">${site.notice.map((n) => {
    const g = n.guide && guides.find((x) => x.slug === n.guide);
    return `<li>${g ? `<a href="../guides/${g.slug}/index.html">` : '<div>'}
      <div class="nb-t">${n.important ? '<span class="imp">중요</span>' : ''}${esc(n.title)}</div>
      <div class="nb-m">${g ? `<span class="tag">사용법 있음</span><span>${fmtDate(g.updated)}</span>` : '<span class="tag soft">시험판: 지금 노션에서 옮겨 올 글</span>'}</div>
    ${g ? '</a>' : '</div>'}</li>`;
  }).join('')}</ul>
  ${archiveBox(old)}
</div></main>`;
  return shell({ title: `바디코디 소식 | ${SITE.name}`, desc: '바디코디 새 기능 · 업데이트 · 공지', body: html, depth: 1, page: 'notice' });
}

function faqPage(site, guides) {
  const html = `
<main class="plain"><div class="wrap narrow">
  <h1 class="ptitle">자주 묻는 질문</h1>
  <p class="psub">도입을 고민하는 센터가 많이 묻는 것들이에요.</p>
  <div class="doc">${site.faq.map((item, i) => { const q = typeof item === 'string' ? item : item.q; const g = typeof item === 'string' ? null : guides.find((x) => x.slug === item.guide); return `<details class="faq" id="q${i + 1}"><summary>${esc(q)}</summary><div class="ans">${g ? `<a href="../guides/${g.slug}/index.html">${esc(g.short)} 글에서 자세히 보기 →</a>` : '시험판: 답은 지금 노션 글에서 그대로 옮겨 올 예정이에요.'}</div></details>`; }).join('')}</div>
</div></main>`;
  return shell({ title: `자주 묻는 질문 | ${SITE.name}`, desc: '바디코디 도입 · 요금 · 상담 자주 묻는 질문', body: html, depth: 1, page: 'faq' });
}

// 없는 주소에서 CloudFront 가 대신 보여 주는 화면. 어느 깊이의 주소에서도 열리므로 사이트 맨 위(/) 기준 주소를 쓴다.
// (dist/404.html 을 파일로 바로 열면 그림 · 글꼴이 안 나온다. node serve.js 로 보면 된다)
function notFoundPage() {
  const html = `
<main class="plain"><div class="wrap narrow">
  <h1 class="ptitle">찾는 페이지가 없어요</h1>
  <p class="psub">주소가 바뀌었거나 지워진 글이에요. 위 검색 칸이나 이용 가이드 메뉴에서 찾아보세요.</p>
  <p><a href="/guide/index.html">이용 가이드 전체 보기 →</a></p>
</div></main>`;
  return shell({ title: `찾는 페이지가 없어요 | ${SITE.name}`, desc: '찾는 페이지가 없어요', body: html, depth: 0, page: '', root: '/' });
}

// ---------- 실행 ----------
function build() {
  rmrf(DIST);
  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
  copyDir(ASSETS, path.join(DIST, 'assets'));
  const cats = JSON.parse(fs.readFileSync(path.join(ROOT, 'categories.json'), 'utf8'));
  const slugs = fs.readdirSync(CONTENT).filter((d) => fs.existsSync(path.join(CONTENT, d, 'guide.json')));
  const allGuides = slugs.map((s) => JSON.parse(fs.readFileSync(path.join(CONTENT, s, 'guide.json'), 'utf8')));
  const archived = new Set(allGuides.filter((g) => g.archive).map((g) => g.slug));
  const old = allGuides.filter((g) => g.archive);
  const guides = allGuides.filter((g) => !g.archive); // 이용 가이드 메뉴 · 첫 화면 · 검색에 나오는 글
  guides.sort((a, b) => cats.findIndex((c) => c.id === a.category) - cats.findIndex((c) => c.id === b.category));

  const index = [];
  const problems = [];
  const buildOne = (g, i, list) => {
    const raw = fs.readFileSync(path.join(CONTENT, g.slug, 'content.html'), 'utf8');
    const [introRaw, bodyRaw] = splitIntro(raw);
    const intro = parseIntro(introRaw);
    const { html, toc } = transformBody(bodyRaw, g.slug);
    // 빠진 그림 검사
    for (const m of raw.matchAll(/src="images\/([^"]+)"/g)) {
      if (!fs.existsSync(path.join(CONTENT, g.slug, 'images', m[1]))) problems.push(`${g.slug}: 그림 없음 ${m[1]}`);
    }
    // 개인정보 검사: 가리지 않은 휴대폰 번호(010-1234-5678 · 01012345678)
    for (const m of raw.replace(/<[^>]+>/g, ' ').matchAll(/01[016789][-. ]?\d{3,4}[-. ]?\d{4}/g)) {
      problems.push(`${g.slug}: 가리지 않은 전화번호 ${m[0].slice(0, 3)}-****`);
    }
    const out = path.join(DIST, 'guides', g.slug);
    fs.mkdirSync(out, { recursive: true });
    copyDir(path.join(CONTENT, g.slug, 'images'), path.join(out, 'images'));
    if (fs.existsSync(path.join(CONTENT, g.slug, 'banner.png'))) { fs.copyFileSync(path.join(CONTENT, g.slug, 'banner.png'), path.join(out, 'banner.png')); g.banner = true; }
    const cat = cats.find((c) => c.id === g.category);
    fs.writeFileSync(path.join(out, 'index.html'), guidePage(g, intro, html, toc, list[i - 1], list[i + 1], cat ? cat.title : ''));
    if (g.archive) return; // 지난 소식은 검색에 넣지 않는다
    // 검색: 글 머리(제목 · 요약 · 찾을 말) + 장마다
    index.push({ g: g.slug, gt: g.short, h: g.title, a: '', t: [g.summary, strip(intro.lead || ''), intro.features.map((f) => f.title + ' ' + f.desc).join(' '), (g.keywords || []).join(' ')].join(' ') });
    index.push(...indexEntries(g, html));
  };
  guides.forEach((g, i) => buildOne(g, i, guides));
  old.forEach((g, i) => buildOne(g, i, []));
  fs.writeFileSync(path.join(DIST, 'assets', 'search-index.js'), 'window.GUIDE_INDEX=' + JSON.stringify(index) + ';');
  fs.mkdirSync(path.join(DIST, 'guide'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'guide', 'index.html'), guideHome(guides, cats));
  cats.forEach((c) => {
    const list = guides.filter((g) => g.category === c.id);
    groupCat(c, list, problems); // 순서 묶음 글 이름 검사
    fs.mkdirSync(path.join(DIST, 'guide', c.id), { recursive: true });
    fs.writeFileSync(path.join(DIST, 'guide', c.id, 'index.html'), categoryPage(c, list, cats));
  });
  const site = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.json'), 'utf8'));
  site.notice = site.notice.filter((n) => !(n.guide && archived.has(n.guide))); // 지난 소식은 소식 본문 · 첫 화면 · 검색에서 뺌
  fs.writeFileSync(path.join(DIST, 'index.html'), mainHome(guides, site, cats));
  fs.mkdirSync(path.join(DIST, 'notice'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'notice', 'index.html'), noticePage(guides, site, old));
  fs.mkdirSync(path.join(DIST, 'faq'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'faq', 'index.html'), faqPage(site, guides));
  fs.writeFileSync(path.join(DIST, '404.html'), notFoundPage());
  site.notice.forEach((n) => index.push({ u: n.guide ? `guides/${n.guide}/index.html` : 'notice/index.html', gt: '바디코디 소식', h: n.title, t: '' }));
  site.faq.forEach((q, i) => index.push({ u: `faq/index.html#q${i + 1}`, gt: '자주 묻는 질문', h: 'Q. ' + (typeof q === 'string' ? q : q.q), t: '' }));
  site.home.quick.forEach((q) => index.push({ u: q.url, gt: '자주 찾는 바로가기', h: q.title, t: q.sub }));
  fs.writeFileSync(path.join(DIST, 'assets', 'search-index.js'), 'window.GUIDE_INDEX=' + JSON.stringify(index) + ';');
  console.log(`글 ${guides.length}편 + 지난 소식 ${old.length}편 · 검색 조각 ${index.length}개 · dist/ 에 만듦`);
  if (problems.length) { console.log('문제:\n' + problems.join('\n')); process.exitCode = 1; }
}
build();
