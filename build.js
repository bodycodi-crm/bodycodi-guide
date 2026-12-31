// 바디코디 이용 가이드 — 정적 사이트 만들기 (덧붙이는 패키지 없음)
// 사용: node build.js  →  dist/ 에 사이트가 생김
// 글 원본: content/<slug>/guide.json + content.html + images/
const fs = require('fs');
const path = require('path');

const ROOT = __dirname;
const CONTENT = path.join(ROOT, 'content');
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(ROOT, 'assets');

const { contact: CONTACT, home: { links: SOCIAL } } = require('./site-load.js').loadSite();
const SITE = {
  name: '바디코디 이용 가이드',
  phone: CONTACT['전화'], // 정본 = site/contact.json
  kakao: CONTACT['카카오'],
  trial: false, // 12-15 대표님: 시험판 표시 끔(true 면 다시 보임) → 「시험판」 표시가 모두 사라짐
};

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const strip = (s) => s
  .replace(/<span class="cl">[\s\S]*?<\/span>/g, ' ')
  .replace(/<\/?(p|li|td|th|tr|div|h\d|ol|ul|table|section|figure|details|summary)[^>]*>/g, ' ')
  .replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const KEYCAP = /^\s*((?:\d\uFE0F?\u20E3|🔟)+)\s*/; // 1️⃣ · 🔟 · 1️⃣1️⃣(= 11)
const keyNum = (k) => k.replace(/🔟/g, '10').replace(/\D/g, '');
// 소식 · 지난 소식은 달까지만(나온 날을 하루 단위로 단정하지 않음 · 12-15 대표님)
const fmtMonth = (d) => (d || '').replace(/^(\d{4})-(\d{2})(-\d{2})?$/, (_, y, m) => `${y}. ${+m}`);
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

// 그림 원본 크기(png · jpg · gif · webp) — 크기 값을 적어 두면 늦게 불러와도 글이 밀리지 않고, 원본보다 늘리지 않을 수 있다
function imgSize(file) {
  try {
    const b = fs.readFileSync(file);
    if (b[0] === 0x89 && b[1] === 0x50) return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (b[0] === 0x47 && b[1] === 0x49) return [b.readUInt16LE(6), b.readUInt16LE(8)];
    if (b.toString('ascii', 0, 4) === 'RIFF' && b.toString('ascii', 8, 12) === 'WEBP') {
      const t = b.toString('ascii', 12, 16);
      if (t === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (t === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (t === 'VP8L') { const n = b.readUInt32LE(21); return [1 + (n & 0x3fff), 1 + ((n >> 14) & 0x3fff)]; }
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1], len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
        i += 2 + len;
      }
    }
  } catch (e) { /* 없음 */ }
  return null;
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
  // 머리(h3 · p)만 글 머리로 읽음 — 목록 · 표 · 그림이 h2 앞에 있으면 거기서 본문 시작(전엔 사라졌음 · 12-16)
  const m = html.search(/<(h2|ul|ol|table|figure|img|div|details)[\s>]/);
  const i = m;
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

function transformBody(body, slug, archive) {
  const toc = [];
  let n = 0;
  // 문단 단위 바꾸기
  body = body.replace(/<p>\s*(⚠️|✅|💡)\s*([\s\S]*?)<\/p>/g, (_, mark, inner) => {
    const kind = mark === '⚠️' ? 'warn' : 'tip';
    inner = inner.replace(/^알아 두세요\s*·\s*/, '');
    const pl = strip(inner);
    // 상자 이름은 내용에 맞게: 짧은 소제목꼴은 상자가 아니라 작은 제목으로 · 예시 · 단서 · 참고 · 편한 방법을 가름
    if (kind === 'tip' && pl.length < 25 && !/[.요다!?]$/.test(pl)) return `<h3>${inner}</h3>`;
    let label = '꼭 확인해 주세요';
    if (kind === 'tip') label = /^예(\)|시|를 들)/.test(pl) ? '예를 들면' : /^(단|다만)[,\s]/.test(pl) ? '참고해 주세요' : mark === '✅' ? '참고해 주세요' : '이렇게 하면 편해요';
    return `<div class="callout ${kind}"><span class="cl">${kind === 'warn' ? '⚠️' : '💡'} ${label}</span><div>${inner}</div></div>`;
  });
  // 손으로 쓴 번호 「1) 」은 소제목 앞에서 떼어 냄(번호가 장마다 다시 시작해 헷갈림)
  body = body.replace(/<h3>(\s*<b>)?\s*\d{1,2}\)\s*/g, '<h3>$1');
  // 자주 묻는 질문
  body = body.replace(/<p><b>\s*Q\.\s*([\s\S]*?)<\/b><\/p>\s*<p>\s*A\.\s*([\s\S]*?)<\/p>/g, (_, q, a) =>
    `<details class="faq"><summary>${q}</summary><div class="ans">${a}</div></details>`);
  // 마무리 인사 줄(사이트 아래 공통 안내로 대신)
  body = body.replace(/<p>궁금한 점은[\s\S]*?<\/p>/g, '');
  // 그림
  body = body.replace(/<img\s+src="images\/([^"]+)"(?:\s+alt="([^"]*)")?\s*\/?>/g, (all, f, alt, off, whole) =>
    { // 링크 안 그림은 크게 보기 단추로 감싸지 않음(누르면 링크만)
    const before = whole.slice(0, off); const inLink = before.lastIndexOf('<a ') > before.lastIndexOf('</a>');
    const sz = imgSize(path.join(CONTENT, slug, 'images', f)); const tall = sz && sz[1] > sz[0] * 1.25; const small = sz && sz[0] < 480;
    if (inLink) return `<figure class="shot linkshot${tall ? ' tall' : ''}${small ? ' small' : ''}"><span class="zoom nozoom"${sz ? ` style="max-width:${tall ? `min(${sz[0]}px,380px)` : `${sz[0]}px`}"` : ''}><img src="images/${f}" alt="${esc(strip(alt || '화면 캡처'))}"${sz ? ` width="${sz[0]}" height="${sz[1]}"` : ''} loading="lazy"></span></figure>`;
    return `<figure class="shot${tall ? ' tall' : ''}${small ? ' small' : ''}"><button class="zoom" type="button" aria-label="크게 보기"${sz ? ` style="max-width:${tall ? `min(${sz[0]}px,380px)` : `${sz[0]}px`}"` : ''}><img src="images/${f}" alt="${esc(strip(alt || '화면 캡처'))}"${sz ? ` width="${sz[0]}" height="${sz[1]}"` : ''} loading="lazy"></button></figure>`; });
  // 링크 한 줄만 있는 문단 → 링크 카드(본문과 구분)
  body = body.replace(/<p>\s*<a\s+href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>\s*<\/p>/g, (_, href, attrs, label) => {
    // 받는 파일(files/…) — 「파일 받기」 · ↓ · 원래 이름으로 받게(download)
    if (/^files\//.test(href)) { const dl = (attrs.match(/download="([^"]*)"/) || [])[1]; return `<a class="linkcard" href="${href}" download${dl ? `="${dl}"` : ''}><span class="lc-t">${label}</span><span class="lc-h">파일 받기</span><i aria-hidden="true">↓</i></a>`; }
    const out = /^https?:/.test(href);
    const host = out ? href.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : '이용 가이드';
    return `<a class="linkcard" href="${href}"${out ? ' target="_blank" rel="noopener"' : ''}><span class="lc-t">${label}</span><span class="lc-h">${host}</span><i aria-hidden="true">${out ? '↗' : '→'}</i></a>`;
  });
  // 머리 줄이 표시된 표(header-row)는 첫 줄을 제목 칸(th)으로 · 비어 있는 제목 칸은 「구분」
  body = body.replace(/<table([^>]*header-row="true"[^>]*)>([\s\S]*?)<\/table>/g, (all, attrs, inner) => {
    let done = false;
    inner = inner.replace(/<tr>([\s\S]*?)<\/tr>/, (tr, cells) => { if (done) return tr; done = true; return '<tr>' + cells.replace(/<td>\s*<\/td>/g, '<td>구분</td>').replace(/<td>/g, '<th>').replace(/<\/td>/g, '</th>') + '</tr>'; });
    return '<table' + attrs + '>' + inner + '</table>';
  });
  // 머리 줄 표시가 없어도 첫 칸이 「구분」인 표는 첫 줄을 제목 칸으로
  body = body.replace(/<table>(\s*<tr>\s*<td>구분<\/td>[\s\S]*?)<\/tr>/g, (all, head) => '<table>' + head.replace(/<td>/g, '<th>').replace(/<\/td>/g, '</th>') + '</tr>');
  // 표는 휴대폰에서 옆으로 밀리게
  body = body.replace(/<table(\s[^>]*)?>([\s\S]*?<\/tr>)/g, (t, at, first) => { const n = (first.match(/<t[hd][\s>]/g) || []).length; return '<div class="tw"><table' + (at || '') + (n >= 4 ? ' class="wide"' : '') + '>' + first; }).replace(/<\/table>/g, '</table></div>');
  // 큰 제목 → 장(section)
  const parts = body.split(/(?=<h2>)/);
  const html = parts.map((part) => {
    const m = part.match(/^<h2>([\s\S]*?)<\/h2>/);
    if (!m) return part;
    // 제목이 「-」 한 글자인 장 = 제목 없는 장(글 하나짜리 단계) — 제목 · 목차 없이 본문만
    if (strip(m[1]) === '-') return `<section class="sec notitle">${part.slice(m[0].length)}</section>`;
    n++;
    let title = strip(m[1]);
    let num = '';
    const k = title.match(KEYCAP);
    if (k && !archive) { num = keyNum(k[1]); title = title.replace(KEYCAP, ''); } else if (k) title = title.replace(KEYCAP, '');
    let who = '';
    if (title.includes('|')) { const [a, b] = title.split('|'); who = a.replace(/^\S+\s+/, '').trim(); title = b.trim(); }
    title = title.replace(/\[([^\[\]]+)\]/g, '$1').trim();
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
    if (!h) { if (/<section class="sec notitle">/.test(s)) entries.push({ g: guide.slug, gt: guide.short, h: guide.title, a: '', t: strip(s) }); continue; }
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
  <a class="brand" href="${up}index.html"><img class="logo" src="${up}assets/brand/bodycodi.svg" alt="바디코디"><span class="bt">고객센터</span></a>
  ${SITE.trial ? '<span class="trial">시험판</span>' : ''}
  <nav class="gnb">${[['home', 'index.html', 'HOME'], ['notice', 'notice/index.html', '바디코디 소식'], ['guide', 'guide/index.html', '이용 가이드'], ['faq', 'faq/index.html', '자주 묻는 질문']].map(([k, h, t]) => `<a href="${up}${h}"${k === page ? ' class="on" aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
  <button class="sbtn" type="button" data-open-search><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>무엇이든 찾아보세요</span><kbd>/</kbd></button>
</div></header>
${body}
<footer class="foot"><div class="foot-in">
  <div class="help">
    <h2>도움이 필요할 때</h2>
    <a class="tel" href="tel:${SITE.phone.replace(/-/g, '')}">☎ ${SITE.phone}</a>
    <p>평일 오전 10시 ~ 오후 6시</p>
    <div class="hb"><a href="${SITE.kakao}" target="_blank" rel="noopener">카카오톡 채팅 상담</a></div>
  </div>
  <div class="fside">
    <div class="social">${SOCIAL.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${esc(l.title)}</a>`).join('')}</div>
    <div class="copy">© bodycodi${SITE.trial ? ' · 시험판(사내 확인용)' : ''}</div>
  </div>
</div></footer>
<div class="search-layer" hidden><div class="search-box" role="dialog" aria-label="가이드 검색">
  <div class="search-in"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" placeholder="예: 만료 예정 회원, 동반 예약 차감, 스토어 QR" autocomplete="off"><button type="button" class="close" data-close-search>닫기</button></div>
  <div class="search-res"></div>
</div></div>
<div class="lightbox" hidden><img alt=""><button type="button" class="close">닫기 ✕</button></div>
<div class="float-pay" data-float-pay hidden><a href="${CONTACT['무이자할부']}" target="_blank" rel="noopener">💳 이번 달 무이자 할부 <i aria-hidden="true">↗</i></a><button type="button" aria-label="이 안내 닫기">✕</button></div>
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

const isMember = (g) => g.category === 'app' && !g.archive && g.audience.length === 1 && g.audience[0] === '회원'; // 회원이 직접 보는 글
const isMemberOld = (g) => g.archive && g.category === 'for-members'; // 회원용 안내의 지난 회원 소식(app-guide 에서 옮김) — 센터 「지난 소식」과 섞지 않음
function guidePage(g, intro, body, toc, prev, next, catTitle) {
  // 머리 상자는 소개글만: [이름]은 단추 모양 대신 굵은 글씨로 · 문단이 길면 넘치는 것은 본문 맨 앞으로
  const heroDeco = (t) => decorate(t.replace(/\[([^\[\]\n]{1,40})\]/g, '<b>$1</b>'));
  { let total = (intro.lead ? strip(intro.lead).length : 0); const keep = [];
    intro.paras.forEach((p, i) => { const len = strip(p).length; if (keep.length < 2 && total + len <= 400) { keep.push(p); total += len; } });
    const rest = intro.paras.filter((p) => !keep.includes(p));
    if (rest.length) { body = `<section class="sec notitle">${rest.map((p) => `<p>${decorate(p)}</p>`).join('')}</section>\n` + body; intro.paras = keep; } }
  if (intro.features.length === 1) { const f = intro.features[0]; intro.paras.push(`<b>${esc(f.title)}</b> ${esc(f.desc)}`); intro.features = []; }
  // 카드 수에 따라 칸 수를 정함(빈 칸 · 외톨이 카드가 안 생기게): 2→2 · 3→3 · 4→4 · 5→5 · 6→3 · 7 이상은 4~5 중 남는 칸이 가장 적은 것
  const fcols = (n) => { if (n <= 5) return n; if (n === 6) return 3; const full = [4, 3, 5].find((c) => n % c === 0); if (full) return full; return [4, 5, 3].find((c) => n % c !== 1) || 4; };
  const fc = fcols(intro.features.length);
  const feats = intro.features.length
    ? `<div class="feats${intro.features.length % 2 ? ' odd' : ''}" style="--fc:${fc}">${intro.features.map((f) => `<div class="feat"><div class="fi">${f.icon}</div><b>${decorate(esc(f.title))}</b><span>${decorate(esc(f.desc))}</span></div>`).join('')}</div>`
    : '';
  const notes = intro.notes.map((nn) => `<div class="callout warn"><span class="cl">⚠️ 먼저 확인하세요</span><div>${decorate(nn)}</div></div>`).join('');
  const tocHtml = `<ol>${toc.map((t) => `<li><a href="#${t.id}">${t.num ? `<span>${t.num}</span>` : '<span>·</span>'}${esc(t.title)}</a></li>`).join('')}</ol>`;
  const nSteps = toc.filter((t) => t.num).length;
  const steps = toc.map((t) => `<li><a href="#${t.id}"><span class="no${t.num ? '' : ' q'}">${t.num || (/질문/.test(t.title) ? 'Q' : '·')}</span><span class="tx">${esc(t.title)}</span><i aria-hidden="true">›</i></a></li>`).join('');
  const html = `
<main class="guide">
  <div class="wrap">
    <nav class="crumb">${g.category === 'news' ? `<a href="../../notice/index.html">바디코디 소식</a>` : isMemberOld(g) ? `<a href="../../guide/index.html">이용 가이드</a><span>›</span><a href="../../guide/for-members/index.html">회원용 안내</a><span>›</span><a href="../../guide/for-members/index.html#archive">지난 회원 소식</a>` : g.archive ? `<a href="../../notice/index.html">바디코디 소식</a><span>›</span><a href="../../notice/index.html#archive">지난 소식</a>` : g.category === 'faq' ? `<a href="../../faq/index.html">자주 묻는 질문</a>` : `<a href="../../guide/index.html">이용 가이드</a><span>›</span><a href="../../guide/${g.category}/index.html">${esc(catTitle)}</a>${isMember(g) ? '<span>›</span><a href="../../guide/for-members/index.html">회원용 안내</a>' : ''}`}</nav>
    ${g.banner ? `<img class="gbanner" src="banner.png"${sizeAttr(path.join(CONTENT, g.slug, 'banner.png'))} alt="${esc(g.title)}">` : ''}
    <section class="ghero">
      <div class="gh-l">
        <div class="eyebrow">${g.added && g.added >= '2026-09' ? '<span class="nw">NEW</span>' : ''}${esc(isMemberOld(g) ? '지난 회원 소식' : g.archive ? '지난 소식' : catTitle)}</div>
        <h1>${heroTitle(g)}</h1>
        ${intro.title && strip(intro.title).replace(/\[[^\]]*\]/g, '').replace(/[^\p{L}\p{N}]/gu, '') !== g.title.replace(/\[[^\]]*\]/g, '').replace(/[^\p{L}\p{N}]/gu, '') ? `<p class="hook">${heroDeco(intro.title)}</p>` : ''}
        ${intro.lead ? `<p class="lead">${heroDeco(intro.lead)}</p>` : ''}${intro.paras.map((p) => `<p class="lead">${heroDeco(p)}</p>`).join('')}
        <div class="tags">${g.audience.map((a) => `<span class="chip"><i>👤</i>${esc(a)}</span>`).join('')}</div>
      </div>
    </section>
    ${g.archive ? `<div class="callout info oldnote"><span class="cl">ℹ️ 지난 소식이에요</span><div>${fmtMonth(g.updated)}에 올린 소식이에요. 날짜 · 행사 · 화면은 지금과 다를 수 있어요. 지금 쓰는 방법은 ${isMemberOld(g) ? '<a href="../../guide/for-members/index.html">회원용 안내</a>' : '<a href="../../guide/index.html">이용 가이드</a>'}에서 찾아 주세요.</div></div>` : ''}
    ${feats ? `<div class="fhead"><span class="pill">한눈에 보기</span></div>${feats}` : ''}
    ${notes}
  </div>
  ${nSteps >= 2 ? `<div class="stepbar" hidden><div class="wrap"><span class="sb-n"><b>1</b>단계</span><span class="sb-t"></span><span class="sb-go"><button type="button" class="sb-prev" aria-label="이전 단계">‹</button><button type="button" class="sb-next" aria-label="다음 단계">›</button></span></div><i class="sb-fill"></i></div>` : ''}
  <div class="wrap cols${toc.length >= 2 ? '' : ' solo'}">
    ${toc.length >= 2 ? `<aside class="toc"><details open><summary>${nSteps >= 2 ? '단계별로 보기' : '이 글의 내용'}</summary>${tocHtml}</details></aside>` : ''}
    <div class="col">
    <article class="doc">${body}
    </article>
    <nav class="pn">${prev ? `<a class="prev" href="../${prev.slug}/index.html"><small>‹ 이전 글</small><b>${esc(prev.short)}</b></a>` : '<span class="pn-empty"></span>'}${next ? `<a class="next" href="../${next.slug}/index.html"><small>다음 글 ›</small><b>${esc(next.short)}</b></a>` : '<span class="pn-empty"></span>'}</nav>
    </div>
  </div>
</main>`;
  return shell({ title: `${g.short} | ${SITE.name}`, desc: g.summary, body: html, depth: 2, page: (g.archive && !isMemberOld(g)) || g.category === 'news' ? 'notice' : 'guide' });
}

// 새로 나온 기능 = 원래 노션 이용가이드에 글이 올라온 달(added) 순서 · 같은 달은 노션 글 번호(addedKey · 시간순으로 늘어남) 순 · 최근 6편만
function recentGuides(guides, n = 6) {
  return guides.filter((g) => g.added).sort((a, b) => b.added.localeCompare(a.added) || (b.addedKey || '').localeCompare(a.addedKey || '')).slice(0, n);
}
// 소식 제목의 [머리말] 은 대괄호 없이 「머리말 · 」 로
const noBr = (t) => String(t).replace(/^\s*\[([^\]]+)\]\s*/, '$1 · ').replace(/[\[\]]/g, '');

// ---------- 메뉴별 모아 보기 · 실제 적용 순서 ----------
const PROBLEM = /안\s*(돼|됩|될|되|보|뜰|뜨|나오|나와|열|떠|올라)|못\s?(해|써|하)|없어요|오류|이상해|이상할|문제가/;
const isProblem = (g) => PROBLEM.test(g.title) || PROBLEM.test(g.short);
const isFaq = (g) => g.kind === 'faq' || /[?？]\s*$/.test(g.title.trim()) || /^\(질문\)/.test(g.title.trim());
// 메뉴 하나의 글을 묶음(순서 묶음 → 문제 해결 → 자주 묻는 질문 → 그 밖의 글)으로 나눈다
let ALL = new Map(); // 모든 글(다른 메뉴 글을 이어 주는 순서 묶음용 · build 에서 채움)
function groupCat(c, list, problems) {
  const bySlug = new Map(list.map((g) => [g.slug, g]));
  const used = new Set();
  const groups = [];
  (c.flows || []).forEach((fl) => {
    const items = [];
    fl.slugs.forEach((sl) => {
      const own = bySlug.get(sl);
      const g = own || (fl.ref ? ALL.get(sl) : null);
      if (!g) { if (problems) problems.push(`${c.id}: 순서 묶음 「${fl.title}」의 글 ${sl} 이(가) ${fl.ref ? '없거나 숨김 · 지난 소식' : '이 메뉴에 없음'}`); return; }
      if (own) { if (used.has(sl)) { if (problems) problems.push(`${c.id}: ${sl} 이(가) 순서 묶음에 두 번 들어 있음`); return; } used.add(sl); }
      items.push(g);
    });
    if (items.length) groups.push({ title: fl.title, sub: fl.sub || '', items, needs: fl.needs || [], numbered: true });
  });
  const rest = list.filter((g) => !used.has(g.slug));
  const prob = rest.filter(isProblem), faq = rest.filter((g) => !isProblem(g) && isFaq(g)), other = rest.filter((g) => !isProblem(g) && !isFaq(g));
  if (prob.length) groups.push({ title: '문제 해결', items: prob, needs: [] });
  if (faq.length) groups.push({ title: '자주 묻는 질문', items: faq, needs: [] });
  if (other.length) groups.push({ title: '그 밖의 글', items: other, needs: [] });
  return groups;
}
// 메뉴에 보이는 글 수(다른 메뉴에서 이어 온 글 포함)
const catCount = (c, list) => new Set(groupCat(c, list).flatMap((x) => x.items.map((g) => g.slug))).size;
const orderedGuides = (c, list) => groupCat(c, list).flatMap((x) => x.items).filter((g, i, a) => g.category === c.id && a.indexOf(g) === i);

function categoryPage(c, list, cats, old = []) {
  const groups = groupCat(c, list);
  const catName = (id) => { const t = cats.find((x) => x.id === id); return t ? t.title : id; };
  const body = groups.map((gr) => `
    <section class="cp-grp">
      <h2>${esc(gr.title)}</h2>${gr.sub ? `<p class="cp-sub">${esc(gr.sub)}</p>` : ''}
      ${gr.needs.length ? `<p class="cp-need">먼저 필요해요: ${gr.needs.map((id) => `<a href="../${id}/index.html">${esc(catName(id))}</a>`).join(' · ')}</p>` : ''}
      <ol class="${gr.numbered ? 'num' : 'dot'}">${gr.items.map((g, i) => `<li data-t="${esc((g.short + ' ' + g.title + ' ' + g.summary + ' ' + (g.keywords || []).join(' ')).toLowerCase())}"><a href="../../guides/${g.slug}/index.html"><span class="no">${gr.numbered ? i + 1 : '·'}</span><span class="tx"><b>${esc(g.short)}${g.category !== c.id ? `<em class="cp-from">${esc(catName(g.category))}</em>` : ''}</b><small>${esc(g.summary)}</small></span><i aria-hidden="true">›</i></a></li>`).join('')}</ol>
    </section>`).join('');
  const html = `
<main class="catpage"><div class="wrap">
  <nav class="crumb"><a href="../index.html">이용 가이드</a><span>›</span><span>${esc(c.title)}</span></nav>
  <header class="cp-head">
    <div class="cp-ic">${c.icon}</div>
    <h1>${esc(c.title)}</h1>
    <p class="psub">${esc(c.desc)}</p>
    <label class="cp-find"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><input type="search" data-cat-filter placeholder="${esc(c.title)} 안에서 찾기" autocomplete="off" aria-label="${esc(c.title)} 안에서 찾기"></label>
  </header>
  ${c.id === 'start' ? `<a class="s30-door" href="../../start30/index.html"><b>업종별 시작 단계 따라 하기</b><span>헬스 · 필라테스와 PT · 골프 · 아파트 — 우리 업종 순서로 체크하며 따라 해요</span><em class="s30-btn">따라 하기 시작 <i aria-hidden="true">→</i></em></a>` : ''}
  <div class="cp-list">${body}<p class="cp-none" hidden>찾는 글이 없어요. 다른 말로 적어 보세요.</p></div>
  ${archiveBox(old, '지난 회원 소식', '../..')}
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
    <div class="bh"><h2>새로 나온 기능</h2><span>가이드에 올라온 순서</span></div>
    <div class="cards">${newest.map((g) => `
      <a class="gcard" href="../guides/${g.slug}/index.html">
        <div class="gtop"><span class="tag new">NEW</span><span class="date">${fmtMonth(g.added)}</span></div>
        <b>${esc(g.short)}</b><span>${esc(g.summary)}</span>
        <em>${g.audience.map(esc).join(' · ')} →</em>
      </a>`).join('')}
    </div>
  </section>

  <section class="wrap blk">
    <div class="bh"><h2>메뉴별로 찾기</h2></div>
    <div class="cats">${cats.map((c) => {
      const list = orderedGuides(c, byCat(c.id));
      return `<div class="cat${list.length ? '' : ' empty'}" id="cat-${c.id}">
        <a class="ch" href="${c.id}/index.html"><span class="ci">${c.icon}</span><div><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></div></a>
        ${list.length ? `<ul>${list.slice(0, 5).map((g) => `<li><a href="../guides/${g.slug}/index.html">${esc(g.short)}</a></li>`).join('')}</ul><a class="more" href="${c.id}/index.html">전체 보기 ›</a>` : '<p class="soon">지금 가이드에서 옮겨 올 예정</p>'}
      </div>`;
    }).join('')}
    </div>
  </section>
</main>`;
  return shell({ title: SITE.name, desc: '바디코디 CRM 사용 방법을 상황별로 찾아보는 안내 사이트', body: html, depth: 1, page: 'guide' }).replace(/<main class="home">/, '<main class="home ghome">');
}

// ---------- 첫 화면 「우리 업종 세팅 순서」(site/lines.json · 움직임은 assets/setup-steps.js) ----------
function lineMap(lines, cats, guides) {
  const stations = cats.map((c) => ({ id: c.id, title: c.title, icon: c.icon, n: catCount(c, guides.filter((g) => g.category === c.id)), url: `guide/${c.id}/index.html` }));
  const data = { stations, lines: lines.list.map((l) => ({ ...l, days: undefined, guideUrl: l.guide && guides.some((g) => g.slug === l.guide) ? `guides/${l.guide}/index.html` : '' })) };
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return `<section class="wrap quickwrap stwrap">
    <div class="bh"><h2>${esc(lines.title)}</h2><span>${esc(lines.sub)}</span></div>
    <div class="setup" data-steps>
      <div class="st-chips" role="group" aria-label="업종 고르기"></div>
      <ol class="st-list" aria-live="polite"></ol>
      <div class="st-act"></div>
    </div>
    <script type="application/json" id="lm-data">${json}</script>
    <script src="assets/setup-steps.js" defer></script>
  </section>`;
}

// ---------- 업종별 「처음 30일」 길잡이(site/lines.json list[].days · 움직임 = assets/start30.js) ----------
function start30Page(lines0, guides, cats, problems) {
  // 12-16 운영팀 피드백: 「처음 시작하기」 목록 화면과 합침 — 업종 상관없는 공통 순서(categories.json 의 처음 시작하기 묶음)를 맨 앞 선택지로
  const startCat = cats.find((c) => c.id === 'start');
  const commonDays = ((startCat && startCat.flows) || []).map((f) => { const m = /^(\d+)단계\s*·\s*(.+)$/.exec(f.title); if (!m && !/^0\./.test(f.title)) problems.push(`처음 시작하기 묶음 제목이 「N단계 · 이름」 모양이 아님(공통 순서에서 빠짐): ${f.title}`); return m ? { t: m[1] + '단계', h: m[2], why: f.sub || '', slugs: f.slugs || [] } : null; }).filter(Boolean);
  // 12-17 구조: 업종 단계가 `"ref": "공통"` 이면 글 묶음 · 제목은 공통 순서에서 받아 옴(복사본이 어긋나지 않게). 업종만의 why · tags 는 그대로 둠
  const resolveDay = (l, d) => {
    if (!d.ref) return d;
    if (d.ref !== '공통') { problems.push(`업종별 30일 ${l.id} ${d.t}: ref 값은 「공통」만 가능(${d.ref})`); return null; }
    const base = commonDays.find((x) => x.t === d.t);
    if (!base) { problems.push(`업종별 30일 ${l.id} ${d.t}: 공통 순서에 같은 단계가 없음`); return null; }
    return { ...base, ...d, h: base.h, slugs: base.slugs };
  };
  const industry = lines0.list.map((l) => ({ ...l, days: (l.days || []).map((d) => resolveDay(l, d)).filter(Boolean) }));
  const lines = { ...lines0, list: [{ id: 'all', name: '공통 순서', color: '#004FEC', days: commonDays }, ...industry] };
  const bySlug = new Map(guides.map((g) => [g.slug, g]));
  const catName = (id) => { const t = cats.find((x) => x.id === id); return t ? t.title : ''; };
  const tabs = lines.list.map((l, i) => `<a href="#${l.id}" class="s30-tab" data-line="${l.id}" style="--c:${l.color}"${i === 0 ? ' aria-current="true"' : ''}><i></i>${esc(l.name)}</a>`).join('');
  const body = lines.list.map((l, li) => {
    // 12-16 운영팀 피드백: 모든 업종 맨 앞에 「처음 접속」 0단계(로그인 · 즐겨찾기 · 터치스크린)
    const FIRST = { t: '0단계', h: '처음 접속', why: '모든 센터가 가장 먼저 해요. 로그인하고 자주 쓰는 화면을 바로 열 수 있게 해 둬요.', slugs: ['welcome-start-039f'] };
    const allDays = [FIRST, ...(l.days || [])];
    const days = allDays.map((d, di) => {
      const tasks = d.slugs.map((sl) => {
        const g = bySlug.get(sl);
        if (!g) { problems.push(`업종별 30일 ${l.id} ${d.t}: 글 ${sl} 없음`); return ''; }
        return `<li><label><input type="checkbox" data-k="${l.id}:${sl}"><span class="bx" aria-hidden="true"></span></label><a href="../guides/${g.slug}/index.html?from=start30&line=${l.id}" target="_blank" rel="noopener" title="새 탭에서 열려요"><b>${esc(g.short)}</b><small>${esc(catName(g.category))}</small></a></li>`;
      }).join('');
      return `<li class="s30-day" id="${l.id}-d${di}" data-i="${di}"><span class="s30-node" aria-hidden="true">${esc(d.t.replace(/단계|일차|주차/, ''))}</span>
        <div class="s30-card"><p class="s30-when">${esc(d.t)}</p><h3>${esc(d.h)}</h3>${(d.tags || []).length ? `<p class="s30-tags">${d.tags.map((x) => `<span>${esc(x)}</span>`).join('')}</p>` : ''}<p class="s30-why">${esc(d.why)}</p><ul>${tasks}</ul></div></li>`;
    }).join('');
    const sum = l.guide && bySlug.get(l.guide);
    return `<section class="s30-line" id="line-${l.id}" data-line="${l.id}" style="--c:${l.color}"${li ? ' hidden' : ''}>
      <div class="s30-top"><h2>${esc(l.name)}${l.id === 'all' ? '' : ' 시작 단계'}</h2>${sum ? `<a href="../guides/${sum.slug}/index.html">이 업종 활용 요약 →</a>` : ''}</div>
      <ol class="s30-path">${days}</ol></section>`;
  }).join('');
  const snb = lines.list.map((l, li) => {
    const items = [{ h: '처음 접속' }, ...(l.days || [])].map((d, di) => `<a href="#${l.id}-d${di}" data-d="${l.id}-d${di}"><i>${di}</i>${esc(d.h)}</a>`).join('');
    return `<nav class="s30-snb-list" data-line="${l.id}" style="--c:${l.color}"${li ? ' hidden' : ''} aria-label="단계 바로가기"><h4>단계별 보기</h4>${items}</nav>`;
  }).join('');
  const html = `
<main class="s30"><div class="wrap">
  <nav class="crumb"><a href="../guide/index.html">이용 가이드</a><span>›</span><span>처음 시작하기</span></nav>
  <header class="s30-head">
    <h1>처음 시작하기</h1>
    <p class="psub">공통 순서를 보거나 우리 업종을 골라, 단계마다 할 일을 눌러 따라 해요. 끝낸 일은 체크해 두면 이 기기에 남아요. 글은 새 탭에서 열려서, 이 화면은 그대로 남아 있어요.</p>
    <nav class="s30-tabs" aria-label="업종 고르기">${tabs}</nav>
    <div class="s30-prog" aria-live="polite"><span class="s30-pt"><b data-done>0</b> / <span data-all>0</span> 끝냈어요</span><span class="s30-bar"><i data-fill></i></span></div>
  </header>
  <div class="s30-cols"><aside class="s30-snb">${snb}</aside><div class="s30-main">${body}</div></div>
</div></main>
<script src="../assets/start30.js" defer></script>`;
  return shell({ title: `처음 시작하기 | ${SITE.name}`, desc: '공통 순서와 헬스 · 레슨 · 골프 · 아파트 업종별로 계정 받은 뒤 할 일을 단계별로 따라 해요', body: html, depth: 1, page: 'guide' });
}

// ---------- HOME · 소식 · 자주 묻는 질문 ----------
// 첫 화면 「지금 안 돼요」의 at(글 속 장 제목) → 그 장의 자리(s번호) · 못 찾으면 빈 글자(점검에 걸림)
function secId(q) {
  const f = path.join(CONTENT, q.guide, 'content.html');
  if (!fs.existsSync(f)) return '';
  const heads = [...fs.readFileSync(f, 'utf8').matchAll(/<h2>([\s\S]*?)<\/h2>/g)].map((m) => strip(m[1])).filter((t) => t !== '-');
  const i = heads.findIndex((t) => t.includes(q.at));
  return i < 0 ? '' : `s${i + 1}`;
}
function mainHome(guides, site, cats) {
  const h = site.home;
  const withBanner = guides.filter((g) => g.banner);
  // 「새로 나온 사용법」은 같은 줄에 이미 보이는 「새 소식」 글을 빼고 뽑음
  const shown6 = new Set(noticeList(site, guides).slice(0, 6).map((n) => n.guide));
  const newest = recentGuides(guides, 30).filter((g) => !shown6.has(g.slug)).slice(0, 6);
  const html = `
<main class="mhome">
  <section class="mhero"><div class="wrap">
    <div class="mh-l">
      <h1>${esc(h.title)}</h1>
      <p>${esc(h.sub)}</p>
      <button class="bigsearch" type="button" data-open-search><svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" stroke-width="2"/><path d="M20 20l-4-4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg><span>궁금한 기능을 적어 보세요 (예: 만료 예정 회원)</span></button>
    </div>
  </div></section>

  <section class="wrap quickwrap">
    <div class="bh"><h2>자주 찾는 바로가기</h2><span>센터에서 가장 많이 찾는 안내예요</span></div>
    <div class="quick">${h.quick.map((q) => `<a href="${q.url}"${q.out ? ' target="_blank" rel="noopener"' : ''}${q.hot ? ' class="hot"' : ''}><span class="qi">${q.icon}</span><b>${esc(q.title)}</b><small>${esc(q.sub)}</small>${q.out ? '<i aria-hidden="true">↗</i>' : ''}</a>`).join('')}</div>
  </section>

  ${site.lines ? lineMap(site.lines, cats, guides) : ''}

  <section class="wrap quickwrap">
    <div class="bh"><h2>메뉴별로 찾기</h2><a href="guide/index.html">이용 가이드 전체 →</a></div>
    <div class="quick menus">${cats.filter((c) => c.id !== 'start').map((c) => { return `<a href="guide/${c.id}/index.html"><span class="qi">${c.icon}</span><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></a>`; }).join('')}</div>
  </section>

  ${(h.trouble || []).length ? `<section class="wrap quickwrap">
    <div class="bh"><h2>지금 안 돼요</h2><span>증상을 누르면 확인할 순서가 나와요</span></div>
    <div class="trb">${(h.trouble || []).map((q) => `<a href="guides/${q.guide}/index.html${q.at ? '#' + secId(q) : ''}"><span class="qi">${q.icon}</span><b>${esc(q.title)}</b><small>${esc(q.sub)}</small></a>`).join('')}</div>
  </section>` : ''}

  ${withBanner.length ?`<section class="wrap blk"><div class="banners">${withBanner.map((g) => `<a href="guides/${g.slug}/index.html"><img src="guides/${g.slug}/banner.png"${sizeAttr(path.join(CONTENT, g.slug, 'banner.png'))} alt="${esc(g.short)}"></a>`).join('')}</div></section>` : ''}

  <section class="wrap blk two">
    <div>
      <div class="bh"><h2>새 소식</h2><a href="notice/index.html">전체 보기 →</a></div>
      <ul class="nlist">${noticeList(site, guides).slice(0, 6).map((n) => `<li><a href="${n.guide ? `guides/${n.guide}/index.html` : 'notice/index.html'}">${n.important ? '<span class="imp">중요</span>' : ''}<span>${esc(noBr(n.title))}</span><small class="nd">${fmtMonth(noticeDate(n, guides.find((x) => x.slug === n.guide)))}</small></a></li>`).join('')}</ul>
    </div>
    <div>
      <div class="bh"><h2>새로 나온 사용법</h2></div>
      <ul class="nlist">${newest.map((g) => `<li><a href="guides/${g.slug}/index.html"><span class="tag new">NEW</span> ${esc(g.short)}</a></li>`).join('')}</ul>
    </div>
  </section>
</main>`;
  return shell({ title: '바디코디 가이드', desc: h.sub, body: html, depth: 0, page: 'home' });
}

function archiveBox(old, title = '지난 소식', up = '..') {
  if (!old.length) return '';
  const list = old.slice().sort((a, b) => b.updated.localeCompare(a.updated));
  return `
  <details class="archive" id="archive">
    <summary>${esc(title)} <span>${list.length}건</span></summary>
    <ul class="nboard">${list.map((g) => `<li><a href="${up}/guides/${g.slug}/index.html">
      <div class="nb-t">${esc(noBr(g.notice_title || g.short))}</div>
      <div class="nb-m"><span>${fmtMonth(g.updated)}</span></div></a></li>`).join('')}</ul>
  </details>`;
}

// 소식 날짜: site/notice.json 소식 줄의 date(실제로 소식이 나온 날) 먼저, 없으면 글 고친 날
const noticeDate = (n, g) => n.date || (g ? g.updated : '');
// 소식 목록: 중요 공지(important)가 맨 위 · 그다음 소식 날짜 최신순(날짜 없는 것은 끝) · 같은 글 · 같은 제목은 하나만(가장 최근 소식이 남음)
function noticeList(site, guides) {
  const seen = new Set(), seenT = new Set();
  const key = (t) => t.replace(/[^\p{L}\p{N}]/gu, '').replace(/^중요공지/, '');
  const out = [];
  const byDate = site.notice.slice().sort((a, b) => {
    const ga = a.guide && guides.find((x) => x.slug === a.guide), gb = b.guide && guides.find((x) => x.slug === b.guide);
    return (noticeDate(b, gb) || '0').localeCompare(noticeDate(a, ga) || '0');
  });
  for (const n of byDate) {
    const g = n.guide && guides.find((x) => x.slug === n.guide);
    if (!g) continue; // 옮겨 올 글이 없는 소식은 보이지 않음
    if (g && seen.has(g.slug)) continue;
    if (seenT.has(key(n.title))) continue;
    if (g) seen.add(g.slug);
    seenT.add(key(n.title));
    out.push({ n, d: noticeDate(n, g) });
  }
  return out.sort((a, b) => (b.n.important ? 1 : 0) - (a.n.important ? 1 : 0) || (b.d || '0').localeCompare(a.d || '0')).map((x) => x.n);
}

function noticePage(guides, site, old) {
  const mixed = noticeList(site, guides).some((n) => !(n.guide && guides.find((x) => x.slug === n.guide))); // 딱지가 줄마다 다를 때만 붙임
  const html = `
<main class="plain"><div class="wrap narrow">
  <h1 class="ptitle">바디코디 소식</h1>
  <p class="psub">새 기능 · 업데이트 · 중요 공지를 모아 봐요.</p>
  <ul class="nboard">${noticeList(site, guides).map((n) => {
    const g = n.guide && guides.find((x) => x.slug === n.guide);
    return `<li>${g ? `<a href="../guides/${g.slug}/index.html">` : '<div>'}
      <div class="nb-t">${n.important ? '<span class="imp">중요</span>' : ''}${esc(noBr(n.title))}</div>
      <div class="nb-m">${g ? `${mixed ? '<span class="tag">사용법 있음</span>' : ''}<span>${fmtMonth(noticeDate(n, g))}</span>` : '<span class="tag soft">시험판: 지금 노션에서 옮겨 올 글</span>'}</div>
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
  <div class="doc">${site.faq.map((item, i) => { const gh = item.group && (i === 0 || site.faq[i - 1].group !== item.group) ? `<h2 class="fq-g">${esc(item.group)}</h2>` : ''; const q = typeof item === 'string' ? item : item.q; const g = typeof item === 'string' ? null : guides.find((x) => x.slug === item.guide); return `${gh}<details class="faq" id="q${i + 1}"><summary>${esc(q)}</summary><div class="ans">${item.a ? `<p>${esc(item.a)}</p>` : ''}${g ? `<a class="linkcard" href="../guides/${g.slug}/index.html"><span class="lc-t">${esc(g.short)}</span><span class="lc-h">이용 가이드</span><i aria-hidden="true">→</i></a>` : ''}</div></details>`; }).join('')}</div>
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

// ---------- 옛 주소 잇기 ----------
// 노션 + 우피 때 주소(옛주소.json) 자리에 새 글로 바로 넘기는 쪽을 만든다. 목록에 없는 옛 주소는 404 화면이 나온다.
const movedPage = (to) => `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="0; url=${esc(to)}"><link rel="canonical" href="${esc(to)}"><title>새 주소로 이동해요 | ${SITE.name}</title></head><body><p><a href="${esc(to)}">새 주소로 이동해요</a></p></body></html>`;
function writeOldLinks(problems) {
  const { 목록: list } = JSON.parse(fs.readFileSync(path.join(ROOT, '옛주소.json'), 'utf8'));
  const seen = new Set();
  list.forEach((o) => {
    const to = o['새 주소'];
    if (!/^\/(?:[\w-]+\/)*$/.test(to) || !fs.existsSync(path.join(DIST, to, 'index.html'))) { problems.push(`옛주소.json: 「${o['옛 제목']}」의 새 주소가 사이트에 없음 ${to}`); return; }
    o['옛 주소'].forEach((from) => {
      if (!/^[\w-]+$/.test(from)) { problems.push(`옛주소.json: 옛 주소 모양이 틀림 ${from}`); return; }
      if (seen.has(from) || fs.existsSync(path.join(DIST, from))) { problems.push(`옛주소.json: 옛 주소가 겹침 ${from}`); return; }
      seen.add(from);
      fs.mkdirSync(path.join(DIST, from));
      fs.writeFileSync(path.join(DIST, from, 'index.html'), movedPage(to));
    });
  });
  return seen.size;
}

// ---------- 실행 ----------
function build() {
  rmrf(DIST);
  fs.mkdirSync(path.join(DIST, 'assets'), { recursive: true });
  copyDir(ASSETS, path.join(DIST, 'assets'));
  { const sj = path.join(DIST, 'assets', 'site.js'); fs.writeFileSync(sj, fs.readFileSync(sj, 'utf8').split('{{전화}}').join(CONTACT['전화']).split('{{카카오}}').join(CONTACT['카카오'])); } // 12-17 검색 안내의 전화번호를 contact.json 에서
  const cats = JSON.parse(fs.readFileSync(path.join(ROOT, 'categories.json'), 'utf8'));
  const slugs = fs.readdirSync(CONTENT).filter((d) => fs.existsSync(path.join(CONTENT, d, 'guide.json')));
  // hidden: true 인 글은 만들지 않음(내용을 받을 때까지 숨김 · 대표님 확인 02 4번)
  const allGuides = slugs.map((s) => JSON.parse(fs.readFileSync(path.join(CONTENT, s, 'guide.json'), 'utf8'))).filter((g) => !g.hidden);
  const archived = new Set(allGuides.filter((g) => g.archive).map((g) => g.slug));
  const old = allGuides.filter((g) => g.archive && !isMemberOld(g));
  const memberOld = allGuides.filter(isMemberOld);
  const linkOnly = allGuides.filter((g) => g.linkOnly); // 주소를 아는 사람만 보는 글 — 쪽은 만들고 메뉴 · 검색 · 사이트맵에는 안 넣음
  const guides = allGuides.filter((g) => !g.archive && !g.linkOnly); // 이용 가이드 메뉴 · 첫 화면 · 검색에 나오는 글
  ALL = new Map(guides.map((g) => [g.slug, g]));
  guides.sort((a, b) => cats.findIndex((c) => c.id === a.category) - cats.findIndex((c) => c.id === b.category));

  const index = [];
  const problems = [];
  const buildOne = (g, i, list) => {
    const raw = fs.readFileSync(path.join(CONTENT, g.slug, 'content.html'), 'utf8');
    const [introRaw, bodyRaw] = splitIntro(raw);
    const intro = parseIntro(introRaw);
    const allParas = intro.paras.slice(); // 머리에서 본문으로 옮겨질 문단도 검색에는 넣음
    const { html, toc } = transformBody(bodyRaw, g.slug, g.archive);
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
    copyDir(path.join(CONTENT, g.slug, 'files'), path.join(out, 'files')); // 받는 파일(양식 등)
    if (fs.existsSync(path.join(CONTENT, g.slug, 'banner.png'))) { fs.copyFileSync(path.join(CONTENT, g.slug, 'banner.png'), path.join(out, 'banner.png')); g.banner = true; }
    const cat = cats.find((c) => c.id === g.category);
    fs.writeFileSync(path.join(out, 'index.html'), guidePage(g, intro, html, toc, list[i - 1], list[i + 1], cat ? cat.title : g.category === 'faq' ? '자주 묻는 질문' : ''));
    if (g.linkOnly) return;
    if (g.archive) { index.push({ g: g.slug, gt: isMemberOld(g) ? '지난 회원 소식' : '지난 소식', h: g.notice_title || g.title, a: '', t: g.summary || '', old: 1 }); return; }
    // 검색: 글 머리(제목 · 요약 · 찾을 말) + 장마다
    index.push({ g: g.slug, gt: g.short, h: g.title, a: '', k: (g.keywords || []).join('|'), t: [g.summary, strip(intro.lead || ''), intro.notes.map(strip).join(' '), allParas.map(strip).join(' '), intro.features.map((f) => f.title + ' ' + f.desc).join(' '), (g.keywords || []).join(' ')].join(' ') });
    index.push(...indexEntries(g, html));
  };
  cats.forEach((c) => { const list = orderedGuides(c, guides.filter((g) => g.category === c.id)); list.forEach((g, i) => buildOne(g, i, list)); });
  guides.filter((g) => !cats.some((c) => c.id === g.category)).forEach((g, i, l) => buildOne(g, i, l));
  linkOnly.forEach((g) => buildOne(g, 0, [g]));
  const oldList = old.slice().sort((a, b) => b.updated.localeCompare(a.updated)); // 지난 소식은 날짜 차례로 이전 · 다음
  oldList.forEach((g, i) => buildOne(g, i, oldList));
  const memberOldList = memberOld.slice().sort((a, b) => b.updated.localeCompare(a.updated)); // 지난 회원 소식끼리만 이전 · 다음
  memberOldList.forEach((g, i) => buildOne(g, i, memberOldList));
  fs.writeFileSync(path.join(DIST, 'assets', 'search-index.js'), 'window.GUIDE_INDEX=' + JSON.stringify(index) + ';');
  fs.mkdirSync(path.join(DIST, 'guide'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'guide', 'index.html'), guideHome(guides, cats));
  cats.forEach((c) => {
    const list = guides.filter((g) => g.category === c.id);
    groupCat(c, list, problems); // 순서 묶음 글 이름 검사
    fs.mkdirSync(path.join(DIST, 'guide', c.id), { recursive: true });
    fs.writeFileSync(path.join(DIST, 'guide', c.id, 'index.html'), categoryPage(c, list, cats));
  });
  const site = require('./site-load.js').loadSite();
  site.notice = site.notice.filter((n) => !(n.guide && archived.has(n.guide))); // 지난 소식은 소식 본문 · 첫 화면 · 검색에서 뺌
  (site.home.trouble || []).forEach((q) => { if (!guides.some((g) => g.slug === q.guide)) problems.push(`첫 화면 「지금 안 돼요」의 「${q.title}」가 가리키는 글 ${q.guide} 이(가) 없거나 숨김 · 지난 소식`); else if (q.at && !secId(q)) problems.push(`첫 화면 「지금 안 돼요」의 「${q.title}」가 가리키는 장 「${q.at}」이(가) ${q.guide} 에 없음`); });
  fs.writeFileSync(path.join(DIST, 'index.html'), mainHome(guides, site, cats));
  if (site.lines) { fs.mkdirSync(path.join(DIST, 'start30'), { recursive: true }); fs.writeFileSync(path.join(DIST, 'start30', 'index.html'), start30Page(site.lines, guides, cats, problems)); }
  // 처음 시작하기 목록 화면 → 합친 시작 단계 페이지로 이어줌
  // 12-29 「회원용 안내」는 메뉴 카드에서 빼고 「회원앱 · 강사앱」에 합침. 이 화면은 그대로 둔다 — app-guide.bodycodi.com 첫 주소가 여기로 와서 회원이 직원용 글과 섞이지 않게
  const memberCat = cats.find((c) => c.id === 'app').memberPage;
  fs.mkdirSync(path.join(DIST, 'guide', 'for-members'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'guide', 'for-members', 'index.html'), categoryPage(memberCat, guides.filter(isMember).map((g) => ({ ...g, category: 'for-members' })), [...cats, memberCat], memberOld));
  if (site.lines) fs.writeFileSync(path.join(DIST, 'guide', 'start', 'index.html'), '<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0; url=../../start30/index.html"><link rel="canonical" href="../../start30/index.html"><title>처음 시작하기 | ' + SITE.name + '</title></head><body><p><a href="../../start30/index.html">처음 시작하기로 이동해요</a></p></body></html>');
  fs.mkdirSync(path.join(DIST, 'notice'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'notice', 'index.html'), noticePage(guides, site, old));
  fs.mkdirSync(path.join(DIST, 'faq'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'faq', 'index.html'), faqPage(site, guides));
  fs.writeFileSync(path.join(DIST, '404.html'), notFoundPage());
  fs.copyFileSync(path.join(ASSETS, 'brand', 'favicon.ico'), path.join(DIST, 'favicon.ico')); // 브라우저 · 로봇은 쪽에 적은 아이콘과 상관없이 /favicon.ico 를 찾는다
  const moved = writeOldLinks(problems);
  const mapped = require('./seo.js').finish(DIST, allGuides);
  // 소식 줄은 소식 화면과 같은 목록(noticeList)만 · 같은 글의 머리 조각이 있으면 그 조각에 소식 제목을 덧붙임(같은 글이 두 줄로 안 나옴)
  noticeList(site, guides).forEach((n) => {
    const head = n.guide && index.find((e) => e.g === n.guide && !e.a && !e.u);
    if (head) { if (!head.t.includes(noBr(n.title))) head.t += ' ' + noBr(n.title); return; }
    index.push({ u: n.guide ? `guides/${n.guide}/index.html` : 'notice/index.html', gt: '바디코디 소식', h: noBr(n.title), t: '' });
  });
  site.faq.forEach((q, i) => index.push({ u: `faq/index.html#q${i + 1}`, gt: '자주 묻는 질문', h: 'Q. ' + (typeof q === 'string' ? q : q.q), t: (q && q.a) || '' }));
  site.home.quick.forEach((q) => index.push({ u: q.url, gt: '자주 찾는 바로가기', h: q.title, t: q.sub }));
  // 화면에선 단추 모양으로 바꾸는 [ ] 표시는 검색 제목 · 요약에서 글자만 남김
  index.forEach((e) => { e.h = e.h.replace(/[\[\]]/g, ''); if (e.t) e.t = e.t.replace(/[\[\]]/g, ''); });
  fs.writeFileSync(path.join(DIST, 'assets', 'search-index.js'), 'window.GUIDE_INDEX=' + JSON.stringify(index) + ';');
  console.log(`글 ${guides.length}편 + 지난 소식 ${old.length}편 + 지난 회원 소식 ${memberOld.length}편 · 검색 조각 ${index.length}개 · 옛 주소 ${moved}개 이음 · 사이트맵 ${mapped}쪽 · dist/ 에 만듦`);
  if (problems.length) { console.log('문제:\n' + problems.join('\n')); process.exitCode = 1; }
  // 만든 쪽 글자 검사(점검.js) — 같은 문제가 다시 생기면 여기서 걸림
  const chk = require('./점검.js'); const { found, waits } = chk.check({ withWaits: true }); const wn = chk.writeWaits(waits);
  if (wn.length) console.log(`결정 대기(걸림에 안 셈) ${wn.length}종 · ${wn.reduce((a, n) => a + waits[n].length, 0)}건 — 결정대기-목록.md`);
  const kinds = Object.keys(found);
  if (kinds.length) { console.log('점검 걸림:'); kinds.forEach((k) => console.log(`  ${k} — ${found[k].length}쪽 (자세히: node 점검.js)`)); process.exitCode = 1; } else console.log('점검 걸림 0');
}
build();
