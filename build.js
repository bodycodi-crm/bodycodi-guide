// 바디코디 이용 가이드 — 정적 사이트 만들기 (덧붙이는 패키지 없음)
// 사용: node build.js  →  dist/ 에 사이트가 생김
// 글 원본: content/<slug>/guide.json + content.html + images/
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = __dirname;
const CONTENT = path.join(ROOT, 'content');
const DIST = path.join(ROOT, 'dist');
const ASSETS = path.join(ROOT, 'assets');

const SITE = {
  name: '바디코디 이용 가이드',
  phone: '02-2676-6060',
  kakao: 'https://pf.kakao.com/_WaLZC/chat',
  trial: false, // 12-15 대표님: 시험판 표시 끔(true 면 다시 보임) → 「시험판」 표시가 모두 사라짐
};

// ---------- 선 아이콘 (12-15 리디자인 · 이모지 대신 · 24 칸 기준 선 그림) ----------
const ICON = {
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
  phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  chat: '<path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 20.5l1.6-4.8A8.5 8.5 0 1 1 21 11.5z"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>', right: '<path d="M9 6l6 6-6 6"/>', left: '<path d="M15 6l-6 6 6 6"/>',
  down: '<path d="M6 9l6 6 6-6"/>', up: '<path d="M6 15l6-6 6 6"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  book: '<path d="M2.5 5H8a4 4 0 0 1 4 4v11a3 3 0 0 0-3-3H2.5zM21.5 5H16a4 4 0 0 0-4 4v11a3 3 0 0 1 3-3h6.5z"/>',
  bell: '<path d="M6 16v-5a6 6 0 1 1 12 0v5l1.5 2h-15z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8 1c0 1.7-2.3 2-2.3 3.5"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  headset: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="4" height="6" rx="1.5"/><rect x="17" y="14" width="4" height="6" rx="1.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
  zoom: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4M11 8v6M8 11h6"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  ticket: '<path d="M3 7h18v3a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14.5 7.5v1.5M14.5 11.25v1.5M14.5 15v1.5"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  calcheck: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
  card: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
  door: '<path d="M5 21h14M7 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17"/><path d="M14 12h.01"/>',
  mobile: '<rect x="6.5" y="2.5" width="11" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  chart: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>',
  receipt: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
  filedown: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M12 11v6M9 14l3 3 3-3"/>',
  file: '<path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>',
  gift: '<rect x="3.5" y="8" width="17" height="4" rx="1"/><path d="M5 12v8h14v-8M12 8v12M12 8c-1-3-5-4-5-1.5S10 8 12 8zM12 8c1-3 5-4 5-1.5S14 8 12 8z"/>',
  store: '<path d="M4 9l1.5-5h13L20 9"/><path d="M4 9a2.7 2.7 0 0 0 5.3 0 2.7 2.7 0 0 0 5.4 0A2.7 2.7 0 0 0 20 9"/><path d="M5 11v9h14v-9M10 20v-5h4v5"/>',
  home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  adown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  enter: '<path d="M20 5v7a3 3 0 0 1-3 3H5M9 11l-4 4 4 4"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  sliders: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="16.5" rx="2"/><path d="M9 4.5V3h6v1.5M9 10h6M9 14h6M9 18h3"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/>',
  repeat: '<path d="M4 12a8 8 0 0 1 13.7-5.7L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 0 1-13.7 5.7L4 15.5M4 20v-4.5h4.5"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
  cart: '<path d="M3 4h2.5l2.2 11h10.6L20.5 7H7"/><circle cx="9.5" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.5-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1.1 1.6 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.4-2.5-1.2M12 6.5V8M12 16v1.5"/>',
  mail: '<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="M3.5 7l8.5 6 8.5-6"/>',
  box: '<path d="M3.5 7.5L12 3l8.5 4.5v9L12 21l-8.5-4.5z"/><path d="M3.5 7.5L12 12l8.5-4.5M12 12v9"/>',
  camera: '<path d="M4 8h3l1.5-2.5h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.5"/>',
  star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.9z"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  shield: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
  edit: '<path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
};
const ic = (name, size = 20, sw = 1.9) => `<svg class="ic" viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON[name] || ICON.check}</svg>`;
// 메뉴 아이콘은 메뉴 이름으로 · 바로가기 · 글 머리 카드는 원고의 이모지를 비슷한 선 아이콘으로(없으면 체크)
const CAT_IC = { start: 'flag', member: 'users', ticket: 'ticket', reservation: 'calendar', sales: 'card', entry: 'door', app: 'mobile', report: 'chart' };
const EMOJI_IC = Object.fromEntries(Object.entries({
  mobile: '📱📲', calendar: '📅🗓️☀️', calcheck: '✅☑️', chat: '💬', monitor: '🖥️🖱️', card: '💳', user: '🙋👤🧑‍🏫🧘💪', users: '👥🤝🪑',
  sliders: '⚙️🔧🛠️', search: '🔎🔍', clipboard: '📋🗂️📏', lock: '🔑🔐🔒', receipt: '🧾', repeat: '🔁🔄♻️↩️', clock: '⏰⏱️⏳⏸️',
  file: '📄📑', edit: '📝✏️✍️', chart: '📊📉🔢', target: '🎯', grid: '🧩🧱', bell: '🔔', cart: '🛒', store: '🛍️', ticket: '🏷️🎫🎟️',
  door: '🚪', ban: '🚫🙅', coin: '💰', gift: '🎁🎂', mail: '✉️📨📮', filedown: '📥', box: '📦🧳', camera: '📷', star: '⭐', link: '🔗',
  home: '🏠🏢', flag: '🧭🚀', shield: '🛡️', alert: '🚦⚠️', arrow: '➡️▶️', book: '📘📚', help: '❓', bulb: '💡🎨⚡',
}).flatMap(([k, s]) => [...new Intl.Segmenter().segment(s)].map((x) => [x.segment.replace(/️/g, ''), k])));
const emojiIc = (e) => EMOJI_IC[String(e || '').replace(/️/g, '')] || 'check';
// 형광펜 밑줄: 글 안의 한 말에만(없으면 그대로)
const hlWord = (text, word, cls = 'hl') => { const t = esc(text), w = esc(word || ''); const i = w ? t.indexOf(w) : -1; return i < 0 ? t : `${t.slice(0, i)}<em class="${cls}">${w}</em>${t.slice(i + w.length)}`; };
const searchField = (label, btn = true) => `<button class="bigsearch" type="button" data-open-search>${ic('search', 22, 2)}<span>${esc(label)}</span>${btn ? '<em>찾기</em>' : ''}</button>`;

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
    if (kind === 'tip') label = /^예(\)|시|를 들)/.test(pl) ? '예를 들면' : /^(단|다만)[,\s]/.test(pl) ? '알아 두세요' : mark === '✅' ? '참고해 주세요' : '이렇게 하면 편해요';
    return `<div class="callout ${kind}"><span class="cl">${ic(kind === 'warn' ? 'alert' : 'bulb', 18, 2)}${label}</span><div>${inner}</div></div>`;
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
    return `<figure class="shot${tall ? ' tall' : ''}${small ? ' small' : ''}"><button class="zoom" type="button" aria-label="크게 보기"${sz ? ` style="max-width:${tall ? `min(${sz[0]}px,380px)` : `${sz[0]}px`}"` : ''}><img src="images/${f}" alt="${esc(strip(alt || '화면 캡처'))}"${sz ? ` width="${sz[0]}" height="${sz[1]}"` : ''} loading="lazy"><span class="zi" aria-hidden="true">${ic('zoom', 20)}</span></button></figure>`; });
  // 링크 한 줄만 있는 문단 → 링크 카드(본문과 구분)
  body = body.replace(/<p>\s*<a\s+href="([^"]+)"([^>]*)>([\s\S]*?)<\/a>\s*<\/p>/g, (_, href, attrs, label) => {
    // 받는 파일(files/…) — 「파일 받기」 · ↓ · 원래 이름으로 받게(download)
    if (/^files\//.test(href)) { const dl = (attrs.match(/download="([^"]*)"/) || [])[1]; return `<a class="linkcard" href="${href}" download${dl ? `="${dl}"` : ''}><span class="lc-t">${label}</span><span class="lc-h">파일 받기</span><i aria-hidden="true">${ic('adown', 18, 2)}</i></a>`; }
    const out = /^https?:/.test(href);
    const host = out ? href.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] : '이용 가이드';
    return `<a class="linkcard" href="${href}"${out ? ' target="_blank" rel="noopener"' : ''}><span class="lc-t">${label}</span><span class="lc-h">${host}</span><i aria-hidden="true">${ic(out ? 'ext' : 'arrow', 18, 2)}</i></a>`;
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
    title = title.replace(/^[^\p{L}\p{N}「\[(]+/u, '').trim() || title; // 제목 앞 이모지는 목차처럼 떼고 보임(12-15 리디자인)
    const id = `s${n}`;
    toc.push({ id, num, title });
    const head = `<h2 id="${id}">${num ? `<span class="sn">${num}</span>` : ''}<span class="st">${esc(title)}</span>${who ? `<span class="who">${ic('user', 14, 2)}${esc(who)}</span>` : ''}</h2>`;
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
    const sn = (h[2].match(/<span class="sn">(\d+)<\/span>/) || [])[1];
    entries.push({ g: guide.slug, gt: guide.short, h: heading, a: h[1], t: strip(rest.replace(/<h2[\s\S]*?<\/h2>/, '')), ...(sn ? { n: +sn } : {}) });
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
  ${SITE.trial ? '<span class="trial">시험판</span>' : ''}
  <nav class="gnb">${[['home', 'index.html', 'HOME', 'b'], ['notice', 'notice/index.html', '바디코디 소식', 'o'], ['guide', 'guide/index.html', '이용 가이드', 'b'], ['faq', 'faq/index.html', '자주 묻는 질문', 'g']].map(([k, h, t, c]) => `<a href="${up}${h}"${k === page ? ` class="on k-${c}" aria-current="page"` : ''}>${t}</a>`).join('')}</nav>
  <button class="sbtn" type="button" data-open-search aria-label="검색">${ic('search', 18, 2)}<span>무엇이든 찾아보세요</span><kbd>/</kbd></button>
</div></header>
${body}
<footer class="foot"><div class="foot-in">
  <div><b>궁금한 점은 바디코디 고객센터로 문의해 주세요.</b><div class="contact"><a class="obtn" href="tel:${SITE.phone.replace(/-/g, '')}">${ic('phone', 17)}${SITE.phone}</a><a class="obtn" href="${SITE.kakao}" target="_blank" rel="noopener">${ic('chat', 17)}카카오톡 상담</a></div></div>
  <div class="copy">© bodycodi${SITE.trial ? ' · 시험판(사내 확인용)' : ''}</div>
</div></footer>
<div class="search-layer" hidden><div class="search-box" role="dialog" aria-label="가이드 검색">
  <div class="search-in"><button type="button" class="sback" data-close-search aria-label="닫기">${ic('left', 24, 2)}</button><label class="sfield">${ic('search', 22, 2)}<input type="search" placeholder="예: 만료 예정 회원, 동반 예약 차감, 스토어 QR" autocomplete="off" aria-label="찾을 말"><button type="button" class="sclear" aria-label="지우기" hidden>${ic('x', 13, 2.6)}</button></label><span class="sdiv" aria-hidden="true"></span><button type="button" class="close" data-close-search>닫기<kbd>esc</kbd></button></div>
  <div class="search-res"></div>
  <div class="search-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd>고르기</span><span><kbd>${ic('enter', 13, 2)}</kbd>열기</span><span><kbd>esc</kbd>닫기</span></div>
</div></div>
<div class="lightbox" hidden><figure><img alt=""><figcaption><b class="lb-t"></b><span>바깥을 누르거나 esc를 누르면 닫혀요</span></figcaption></figure><button type="button" class="close">${ic('x', 20, 2.2)}닫기</button></div>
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
    ? `<div class="feats${intro.features.length % 2 ? ' odd' : ''}" style="--fc:${fc}">${intro.features.map((f) => `<div class="feat"><div class="fi">${ic(emojiIc(f.icon), 22)}</div><b>${decorate(esc(f.title))}</b><span>${decorate(esc(f.desc))}</span></div>`).join('')}</div>`
    : '';
  const notes = intro.notes.map((nn) => `<div class="callout warn"><span class="cl">${ic('alert', 18, 2)}먼저 확인하세요</span><div>${decorate(nn)}</div></div>`).join('');
  const tocHtml = `<ol>${toc.map((t) => `<li><a href="#${t.id}">${t.num ? `<span>${t.num}</span>` : '<span class="d"></span>'}${esc(t.title)}</a></li>`).join('')}</ol>`;
  const nSteps = toc.filter((t) => t.num).length;
  const steps = toc.map((t) => `<li><a href="#${t.id}"><span class="no${t.num ? '' : ' q'}">${t.num || (/질문/.test(t.title) ? 'Q' : '·')}</span><span class="tx">${esc(t.title)}</span><i aria-hidden="true">›</i></a></li>`).join('');
  const html = `
<main class="guide">
  <div class="wrap">
    ${g.banner ? `<img class="gbanner gb-m" src="banner.png"${sizeAttr(path.join(CONTENT, g.slug, 'banner.png'))} alt="${esc(g.title)}">` : ''}
    <nav class="crumb">${g.archive ? `<a href="../../notice/index.html">바디코디 소식</a>${ic('right', 14, 2)}<a href="../../notice/index.html#archive">지난 소식</a>` : `<a href="../../guide/index.html">이용 가이드</a>${ic('right', 14, 2)}<a href="../../guide/${g.category}/index.html">${esc(catTitle)}</a>`}</nav>
    <section class="ghero${g.banner ? ' has-banner' : ''}">
      <div class="gh-l">
        <div class="eyebrow">${g.added && g.added >= '2026-09' ? '<span class="nw">NEW</span>' : ''}<span class="ek">${esc(g.archive ? '지난 소식' : catTitle)}</span></div>
        <h1>${heroTitle(g)}</h1>
        ${intro.title && strip(intro.title).replace(/\[[^\]]*\]/g, '').replace(/[^\p{L}\p{N}]/gu, '') !== g.title.replace(/\[[^\]]*\]/g, '').replace(/[^\p{L}\p{N}]/gu, '') ? `<p class="hook">${heroDeco(intro.title)}</p>` : ''}
        ${intro.lead ? `<p class="lead">${heroDeco(intro.lead)}</p>` : ''}${intro.paras.map((p) => `<p class="lead">${heroDeco(p)}</p>`).join('')}
        <div class="tags">${g.audience.map((a) => `<span class="chip">${ic('user', 15, 2)}${esc(a)}</span>`).join('')}${intro.basis ? `<span class="chip">${ic('calendar', 15, 2)}${esc(intro.basis)}</span>` : ''}</div>
      </div>
      ${g.banner ? `<div class="gh-r"><img class="gbanner" src="banner.png"${sizeAttr(path.join(CONTENT, g.slug, 'banner.png'))} alt=""></div>` : ''}
    </section>
    ${g.archive ? `<div class="callout info oldnote"><span class="cl">${ic('info', 18, 2)}지난 소식이에요</span><div>${fmtMonth(g.updated)}에 올린 소식이에요. 날짜 · 행사 · 화면은 지금과 다를 수 있어요. 지금 쓰는 방법은 <a href="../../guide/index.html">이용 가이드</a>에서 찾아 주세요.</div></div>` : ''}
    ${feats ? `<div class="fhead"><span class="pill">한눈에 보기</span></div>${feats}` : ''}
    ${notes}
  </div>
  ${nSteps >= 2 ? `<div class="stepbar" hidden><div class="wrap"><span class="sb-n"><b>1</b> / ${nSteps}단계</span><span class="sb-t"></span><span class="sb-go"><button type="button" class="sb-prev" aria-label="이전 단계">${ic('left', 17, 2)}</button><button type="button" class="sb-next" aria-label="다음 단계">${ic('right', 17, 2)}</button></span></div><i class="sb-fill"></i></div>` : ''}
  <div class="wrap cols${toc.length >= 2 ? '' : ' solo'}">
    ${toc.length >= 2 ? `<aside class="toc"><details open><summary>${nSteps >= 2 ? '단계별로 보기' : '이 글의 내용'}</summary>${tocHtml}</details></aside>` : ''}
    <div class="col">
    <article class="doc">${body}
    </article>
    <nav class="pn">${prev ? `<a class="prev" href="../${prev.slug}/index.html"><small>${ic('left', 14, 2)}이전 글</small><b>${esc(prev.short)}</b></a>` : '<span class="pn-empty"></span>'}${next ? `<a class="next" href="../${next.slug}/index.html"><small>다음 글${ic('right', 14, 2)}</small><b>${esc(next.short)}</b></a>` : '<span class="pn-empty"></span>'}</nav>
    </div>
  </div>
</main>`;
  return shell({ title: `${g.short} | ${SITE.name}`, desc: g.summary, body: html, depth: 2, page: g.archive ? 'notice' : 'guide' });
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
      <h2>${esc(gr.title)}<small data-n="${gr.items.length}">${gr.items.length}편</small></h2>
      ${gr.needs.length ? `<p class="cp-need">${ic('alert', 15, 2)}먼저 필요해요: ${gr.needs.map((id) => `<a href="../${id}/index.html">${esc(catName(id))}</a>`).join(' · ')}</p>` : ''}
      <ol class="${gr.numbered ? 'nlst' : 'dot'}">${gr.items.map((g, i) => `<li data-t="${esc((g.short + ' ' + g.title + ' ' + g.summary + ' ' + (g.keywords || []).join(' ')).toLowerCase())}"><a href="../../guides/${g.slug}/index.html"><span class="no">${gr.numbered ? i + 1 : ''}</span><span class="tx"><b>${esc(g.short)}</b><small>${esc(g.summary)}</small></span>${ic('right', 18, 2)}</a></li>`).join('')}</ol>
    </section>`).join('');
  const html = `
<main class="catpage"><div class="wrap">
  <nav class="crumb"><a href="../index.html">이용 가이드</a>${ic('right', 14, 2)}<span>${esc(c.title)}</span></nav>
  <header class="cp-head">
    <span class="cp-ic">${ic(CAT_IC[c.id] || emojiIc(c.icon), 36, 1.8)}</span>
    <div class="cp-tt"><h1><span class="hl">${esc(c.title)}</span></h1><p class="psub">${esc(c.desc)}</p></div>
    <div class="cp-r">
      <span class="num">${list.length}<small>편</small></span>
      <label class="cp-find">${ic('search', 19, 2)}<input type="search" data-cat-filter placeholder="${esc(c.title)} 안에서 찾기" autocomplete="off" aria-label="${esc(c.title)} 안에서 찾기"></label>
    </div>
  </header>
  <div class="cp-list">${body}<p class="cp-none" hidden>찾는 글이 없어요. 다른 말로 적어 보세요.</p></div>
</div></main>`;
  return shell({ title: `${c.title} | ${SITE.name}`, desc: c.desc, body: html, depth: 2, page: 'guide' });
}

// 이용 가이드 홈 머리 오른쪽 「검색 예시」: 사이트 검색(assets/site.js 의 search)을 빌드할 때 그대로 돌려 실제 결과 위 3줄을 보여 줌
// — 예시와 실제 검색 결과가 어긋나지 않게. 누르면 그 말로 검색이 열림
function siteSearch(index) {
  let src = fs.readFileSync(path.join(__dirname, 'assets', 'site.js'), 'utf8');
  src = src.slice(src.indexOf('(function () {') + 14, src.indexOf('  function snippet('));
  const ctx = { window: { GUIDE_INDEX: index }, document: { body: { getAttribute: () => './' } } };
  vm.runInNewContext(src, ctx);
  return ctx.search;
}
function searchDemo(index) {
  const q = '스토어 QR 코드';
  let rows = [];
  try { rows = siteSearch(index)(q).slice(0, 3).map((x) => x.e); } catch (e) { return ''; }
  if (!rows.length) return '';
  const mk = (s) => esc(s).replace(/(스토어|QR|코드)/g, '<mark>$1</mark>');
  const tagOf = (e) => (e.n ? `${e.n}단계` : e.a && /-q\d+$/.test(e.a) ? '질문' : e.old ? '지난 소식' : !e.a && !e.u ? '글 처음' : '');
  let last = '';
  const body = rows.map((e, i) => {
    const where = e.old ? '지난 소식' : e.gt;
    const g = where !== last ? `<span class="sd-g">${esc(where)}</span>` : ''; last = where;
    const tg = tagOf(e);
    return `${g}<span class="sd-row${i ? '' : ' on'}"><span class="sd-h"><b>${mk(e.h)}</b>${tg ? `<em>${tg}</em>` : ''}</span><span class="sd-s">${mk(e.t.slice(0, 48))}…</span></span>`;
  }).join('');
  return `<button class="sdemo" type="button" data-q="${q}" aria-label="「${q}」로 찾아보기">
      <span class="sd-k">검색 예시</span>
      <span class="sd-in">${ic('search', 19, 2)}<b>${q}</b><i></i></span>
      ${body}
      <span class="sd-f"><kbd>${ic('enter', 13, 2)}</kbd>를 누르면 ${rows[0].n ? `${rows[0].n}단계로` : '글로'} 바로 가요</span>
    </button>`;
}

function guideHome(guides, cats, index) {
  const byCat = (id) => guides.filter((g) => g.category === id);
  const newest = recentGuides(guides);
  const demo = searchDemo(index || []);
  const html = `
<main class="home">
  <div class="wrap"><section class="hhero panel b${demo ? ' has-demo' : ''}">
    <div class="hh-l">
      <p class="eyebrow">${ic('users', 15, 2)}센터 대표 · 관리자 · 직원을 위한</p>
      <h1>바디코디, <em class="hl">찾는 방법</em>이<br>바로 보여요</h1>
      <p class="lead">메뉴 이름을 몰라도 괜찮아요. 하고 싶은 일을 그대로 적어 보세요.</p>
      ${searchField('예: 이번 주 만료 회원 찾기')}
      <div class="chips"><span>많이 찾는 말</span>${['만료 예정', 'PT만 있는 회원', '동반 예약 차감', '스토어 QR', '홀딩', '키오스크 출석'].map((k) => `<button type="button" data-q="${esc(k)}">${esc(k)}</button>`).join('')}</div>
    </div>
    ${demo}
  </section></div>

  <section class="wrap blk" id="new">
    <div class="bh"><h2>새로 나온 기능</h2><span>가이드에 올라온 순서 · 최근 ${newest.length}편</span></div>
    <div class="cards">${newest.map((g) => `
      <a class="gcard" href="../guides/${g.slug}/index.html">
        <span class="gtop"><span class="tag new">NEW</span><span class="date">${fmtMonth(g.added)} 등록</span></span>
        <b>${esc(g.short)}</b><span class="gs">${esc(g.summary)}</span>
        <span class="gfoot"><em>${ic('user', 14, 2)}${g.audience.map(esc).join(' · ')}</em>${ic('arrow', 18, 2)}</span>
      </a>`).join('')}
    </div>
  </section>

  <section class="wrap blk">
    <div class="bh"><h2>메뉴별로 찾기</h2><span>${guides.length}편</span></div>
    <div class="cats">${cats.map((c) => {
      const list = orderedGuides(c, byCat(c.id));
      return `<div class="cat${list.length ? '' : ' empty'}" id="cat-${c.id}">
        <a class="ch" href="${c.id}/index.html"><span class="tile">${ic(CAT_IC[c.id] || emojiIc(c.icon), 24)}</span><span class="ct"><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></span><span class="num">${list.length}<small>편</small></span></a>
        ${list.length ? `<ul>${list.slice(0, 5).map((g) => `<li><a href="../guides/${g.slug}/index.html"><span>${esc(g.short)}</span>${ic('right', 16, 2)}</a></li>`).join('')}</ul><a class="more" href="${c.id}/index.html">전체 ${list.length}편 보기${ic('right', 15, 2)}</a>` : '<p class="soon">지금 가이드에서 옮겨 올 예정</p>'}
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
  // 「새로 나온 사용법」은 같은 줄에 이미 보이는 「새 소식」 글을 빼고 뽑음
  const notices = noticeList(site, guides);
  const shown6 = new Set(notices.slice(0, 6).map((n) => n.guide));
  const newest = recentGuides(guides, 30).filter((g) => !shown6.has(g.slug)).slice(0, 6);
  // 머리 오른쪽 하양 카드: 가장 최근 달에 올라온 사용법(2편이 안 되면 최근 4편)
  const fresh = recentGuides(guides, 30);
  const m0 = fresh.length ? fresh[0].added.slice(0, 7) : '';
  let card = fresh.filter((g) => g.added.slice(0, 7) === m0).slice(0, 4);
  if (card.length < 2) card = fresh.slice(0, 4);
  const ym = m0.match(/^(\d{4})-(\d{2})$/);
  const now = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 7); // 한국 시각 기준 이번 달
  const cut = h.title.indexOf(', ');
  const h1 = cut > 0 ? `${esc(h.title.slice(0, cut + 1))}<br>${hlWord(h.title.slice(cut + 2), '바디코디')}` : hlWord(h.title, '바디코디');
  const DOORS = [['o', 'notice/index.html', 'bell', '바디코디 소식', '새 기능 · 업데이트 · 중요 공지'], ['b', 'guide/index.html', 'book', '이용 가이드', '메뉴별 사용 방법 · 문제 해결'],
    ['g', 'faq/index.html', 'help', '자주 묻는 질문', '도입 · 요금 · 데이터 옮기기'], ['w', SITE.kakao, 'headset', '상담 · 문의', `카카오톡 · ${SITE.phone}`]];
  const html = `
<main class="mhome">
  <div class="wrap"><section class="mhero panel b">
    <div class="mh-l">
      <span class="mlogo"><img src="assets/brand/icon-bodycodi.svg" alt=""></span>
      <h1>${h1}</h1>
      <p>${esc(h.sub)}</p>
      ${searchField('궁금한 기능을 적어 보세요 (예: 만료 예정 회원)')}
    </div>
    ${card.length ? `<div class="newcard">
      <span class="nc-k"><em>NEW</em>${ym ? `${ym[1]}년 ${+ym[2]}월` : '최근'}</span>
      <h2>${m0 === now ? '이번 달' : '최근'} <em class="hl">새로 나온 사용법</em></h2>
      <ul>${card.map((g) => `<li><a href="guides/${g.slug}/index.html"><i aria-hidden="true">+</i><span>${esc(g.short)}</span><small>${fmtMonth(g.added)} 등록</small></a></li>`).join('')}</ul>
      <a class="nc-all" href="guide/index.html#new">새로 나온 사용법 모두 보기${ic('arrow', 17, 2)}</a>
    </div>` : ''}
  </section></div>

  <section class="wrap blk">
    <div class="bh"><h2>자주 찾는 바로가기</h2><span>센터에서 가장 많이 찾는 안내예요</span></div>
    <div class="quick">${h.quick.map((q) => `<a href="${q.url}"${q.out ? ' target="_blank" rel="noopener"' : ''}${q.hot ? ' class="hot"' : ''}><span class="qtop"><span class="tile${/상담/.test(q.title) ? ' g' : ''}">${ic(q.ic || emojiIc(q.icon), 22)}</span><span class="qb">${q.hot ? '<em>많이 찾아요</em>' : ''}${q.out ? ic('ext', 15) : ''}</span></span><b>${esc(q.title)}</b><small>${esc(q.sub)}</small></a>`).join('')}</div>
  </section>

  <section class="wrap blk">
    <div class="bh"><h2>메뉴별로 찾기</h2><a href="guide/index.html">이용 가이드 전체${ic('right', 16, 2)}</a></div>
    <div class="quick menus">${cats.map((c) => { const n = guides.filter((g) => g.category === c.id).length; return `<a href="guide/${c.id}/index.html"><span class="qtop"><span class="tile">${ic(CAT_IC[c.id] || emojiIc(c.icon), 22)}</span><span class="num">${n}<small>편</small></span></span><b>${esc(c.title)}</b><small>${esc(c.desc)}</small></a>`; }).join('')}</div>
  </section>

  ${withBanner.length ? `<section class="wrap blk"><div class="banners">${withBanner.map((g) => `<a href="guides/${g.slug}/index.html"><img src="guides/${g.slug}/banner.png"${sizeAttr(path.join(CONTENT, g.slug, 'banner.png'))} alt="${esc(g.short)}"></a>`).join('')}</div></section>` : ''}

  <section class="wrap blk">
    <div class="doors">${DOORS.map(([k, href, i, tt, s]) => `<a class="door ${k}" href="${href}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''}><span class="tile">${ic(i, 22)}</span><span class="dt"><b>${tt}</b><small>${esc(s)}</small></span>${ic('right', 18, 2)}</a>`).join('')}</div>
  </section>

  <section class="wrap blk two">
    <div class="ncard">
      <div class="bh"><h2>새 소식</h2><a href="notice/index.html">전체 보기${ic('right', 16, 2)}</a></div>
      <ul class="nlist">${notices.slice(0, 6).map((n) => { const g = guides.find((x) => x.slug === n.guide); return `<li><a href="${n.guide ? `guides/${n.guide}/index.html` : 'notice/index.html'}">${n.important ? '<span class="imp">중요</span>' : ''}<span class="nt">${esc(noBr(n.title))}</span><span class="nd">${fmtMonth(noticeDate(n, g))}</span></a></li>`; }).join('')}</ul>
    </div>
    <div>
      <div class="ncard">
        <div class="bh"><h2>새로 나온 사용법</h2></div>
        <ul class="nlist">${newest.map((g) => `<li><a href="guides/${g.slug}/index.html"><span class="tag new">NEW</span><span class="nt">${esc(g.short)}</span><span class="nd">${fmtMonth(g.added)}</span></a></li>`).join('')}</ul>
      </div>
      <div class="help panel g">
        <h3><em class="hl">도움이 필요할 때</em></h3>
        <a class="tel" href="tel:${SITE.phone}">${ic('phone', 24, 2)}${SITE.phone}</a>
        <p>${ic('clock', 15, 2)}평일 오전 10시 ~ 오후 6시</p>
        <div class="hb"><a href="${SITE.kakao}" target="_blank" rel="noopener">카카오톡 채팅 상담</a></div>
      </div>
    </div>
  </section>

  <section class="wrap mfoot">
    <div class="social">${h.links.map((l) => `<a href="${l.url}" target="_blank" rel="noopener">${esc(l.title)}${ic('ext', 13)}</a>`).join('')}</div>
    <p class="press"><b>언론 소식</b><span>${h.press.map((p) => `<a href="${p.url}" target="_blank" rel="noopener">${esc(p.title)}</a>`).join(' · ')}</span></p>
  </section>
</main>`;
  return shell({ title: '바디코디 가이드', desc: h.sub, body: html, depth: 0, page: 'home' });
}

function archiveBox(old) {
  if (!old.length) return '';
  const list = old.slice().sort((a, b) => b.updated.localeCompare(a.updated));
  return `
  <details class="archive" id="archive">
    <summary><b>지난 소식</b><span>${list.length}건</span><em class="ao">펼쳐 보기${ic('down', 16, 2)}</em><em class="ac">접기${ic('up', 16, 2)}</em></summary>
    <ul class="nboard">${list.map((g) => `<li><a href="../guides/${g.slug}/index.html">
      <div class="nb-t">${esc(noBr(g.notice_title || g.short))}</div>
      <div class="nb-m"><span>${fmtMonth(g.updated)}</span></div>${ic('right', 18, 2)}</a></li>`).join('')}</ul>
  </details>`;
}

// 소식 날짜: site.json 소식 줄의 date(실제로 소식이 나온 날) 먼저, 없으면 글 고친 날
const noticeDate = (n, g) => n.date || (g ? g.updated : '');
// 소식 목록: 소식 날짜 최신순(날짜 없는 것은 끝) · 같은 글 · 같은 제목은 하나만(가장 최근 소식이 남음)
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
  return out.sort((a, b) => (b.d || '0').localeCompare(a.d || '0')).map((x) => x.n);
}

// 소식 · 자주 묻는 질문 머리 판(소식은 주황 · 질문은 초록)
const pageHead = (k, title, sub, label, n, unit) => `
  <header class="phead panel ${k}">
    <div class="ph-l"><h1 class="ptitle"><em class="hl">${esc(title)}</em></h1><p class="psub">${esc(sub)}</p></div>
    <div class="pnum"><small>${esc(label)}</small><span class="num">${n}<small>${unit}</small></span></div>
  </header>`;

function noticePage(guides, site, old) {
  const list = noticeList(site, guides);
  const mixed = list.some((n) => !(n.guide && guides.find((x) => x.slug === n.guide))); // 딱지가 줄마다 다를 때만 붙임
  const html = `
<main class="plain"><div class="wrap narrow">
  ${pageHead('o', '바디코디 소식', '새 기능 · 업데이트 · 중요 공지를 모아 봐요.', '지금 소식', list.length, '건')}
  <ul class="nboard">${list.map((n) => {
    const g = n.guide && guides.find((x) => x.slug === n.guide);
    return `<li>${g ? `<a href="../guides/${g.slug}/index.html">` : '<div>'}
      <div class="nb-t">${n.important ? '<span class="imp">중요</span>' : ''}<span>${esc(noBr(n.title))}</span></div>
      <div class="nb-m">${g ? `${mixed ? '<span class="tag">사용법 있음</span>' : ''}<span>${fmtMonth(noticeDate(n, g))}</span>` : '<span class="tag soft">시험판: 지금 노션에서 옮겨 올 글</span>'}</div>
    ${g ? `${ic('right', 18, 2)}</a>` : '</div>'}</li>`;
  }).join('')}</ul>
  ${archiveBox(old)}
</div></main>`;
  return shell({ title: `바디코디 소식 | ${SITE.name}`, desc: '바디코디 새 기능 · 업데이트 · 공지', body: html, depth: 1, page: 'notice' });
}

function faqPage(site, guides) {
  const html = `
<main class="plain"><div class="wrap narrow">
  ${pageHead('g', '자주 묻는 질문', '도입을 고민하는 센터가 많이 묻는 것들이에요.', '질문', site.faq.length, '개')}
  <div class="doc">${site.faq.map((item, i) => { const gh = item.group && (i === 0 || site.faq[i - 1].group !== item.group) ? `<h2 class="fq-g">${esc(item.group)}</h2>` : ''; const q = typeof item === 'string' ? item : item.q; const g = typeof item === 'string' ? null : guides.find((x) => x.slug === item.guide); return `${gh}<details class="faq" id="q${i + 1}"><summary>${esc(q)}</summary><div class="ans">${item.a ? `<p>${esc(item.a)}</p>` : ''}${g ? `<a class="linkcard" href="../guides/${g.slug}/index.html"><span class="lc-t">${esc(g.short)}</span><span class="lc-h">이용 가이드</span><i aria-hidden="true">${ic('arrow', 18, 2)}</i></a>` : ''}</div></details>`; }).join('')}</div>
</div></main>`;
  return shell({ title: `자주 묻는 질문 | ${SITE.name}`, desc: '바디코디 도입 · 요금 · 상담 자주 묻는 질문', body: html, depth: 1, page: 'faq' });
}

// 없는 주소에서 CloudFront 가 대신 보여 주는 화면. 어느 깊이의 주소에서도 열리므로 사이트 맨 위(/) 기준 주소를 쓴다.
// (dist/404.html 을 파일로 바로 열면 그림 · 글꼴이 안 나온다. node serve.js 로 보면 된다)
function notFoundPage() {
  const html = `
<main class="plain nf"><div class="wrap narrow">
  <section class="nfbox panel w">
    <div class="nf-n">404</div>
    <h1 class="ptitle">찾는 페이지가 <em class="hl">없어요</em></h1>
    <p class="psub">주소가 바뀌었거나 지워진 글이에요.<br>위 검색 칸이나 이용 가이드 메뉴에서 찾아보세요.</p>
    <a class="pbtn" href="/guide/index.html">이용 가이드 전체 보기${ic('arrow', 18, 2)}</a>
    <p class="nf-k"><kbd>/</kbd>를 누르면 어디서나 검색이 열려요</p>
  </section>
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
  // hidden: true 인 글은 만들지 않음(내용을 받을 때까지 숨김 · 대표님 확인 02 4번)
  const allGuides = slugs.map((s) => JSON.parse(fs.readFileSync(path.join(CONTENT, s, 'guide.json'), 'utf8'))).filter((g) => !g.hidden);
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
    fs.writeFileSync(path.join(out, 'index.html'), guidePage(g, intro, html, toc, list[i - 1], list[i + 1], cat ? cat.title : ''));
    if (g.archive) { index.push({ g: g.slug, gt: '지난 소식', h: g.notice_title || g.title, a: '', t: g.summary || '', old: 1 }); return; }
    // 검색: 글 머리(제목 · 요약 · 찾을 말) + 장마다
    index.push({ g: g.slug, gt: g.short, h: g.title, a: '', t: [g.summary, strip(intro.lead || ''), allParas.map(strip).join(' '), intro.features.map((f) => f.title + ' ' + f.desc).join(' '), (g.keywords || []).join(' ')].join(' ') });
    index.push(...indexEntries(g, html));
  };
  cats.forEach((c) => { const list = orderedGuides(c, guides.filter((g) => g.category === c.id)); list.forEach((g, i) => buildOne(g, i, list)); });
  guides.filter((g) => !cats.some((c) => c.id === g.category)).forEach((g, i, l) => buildOne(g, i, l));
  const oldList = old.slice().sort((a, b) => b.updated.localeCompare(a.updated)); // 지난 소식은 날짜 차례로 이전 · 다음
  oldList.forEach((g, i) => buildOne(g, i, oldList));
  fs.writeFileSync(path.join(DIST, 'assets', 'search-index.js'), 'window.GUIDE_INDEX=' + JSON.stringify(index) + ';');
  fs.mkdirSync(path.join(DIST, 'guide'), { recursive: true });
  fs.writeFileSync(path.join(DIST, 'guide', 'index.html'), guideHome(guides, cats, index));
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
  console.log(`글 ${guides.length}편 + 지난 소식 ${old.length}편 · 검색 조각 ${index.length}개 · dist/ 에 만듦`);
  if (problems.length) { console.log('문제:\n' + problems.join('\n')); process.exitCode = 1; }
  // 만든 쪽 글자 검사(점검.js) — 같은 문제가 다시 생기면 여기서 걸림
  const chk = require('./점검.js'); const { found, waits } = chk.check({ withWaits: true }); const wn = chk.writeWaits(waits);
  if (wn.length) console.log(`결정 대기(걸림에 안 셈) ${wn.length}종 · ${wn.reduce((a, n) => a + waits[n].length, 0)}건 — 결정대기-목록.md`);
  const kinds = Object.keys(found);
  if (kinds.length) { console.log('점검 걸림:'); kinds.forEach((k) => console.log(`  ${k} — ${found[k].length}쪽 (자세히: node 점검.js)`)); process.exitCode = 1; } else console.log('점검 걸림 0');
}
build();
