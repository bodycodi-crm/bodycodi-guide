// 만든 사이트(dist) 글자 검사 — 같은 문제가 다시 생기지 않게 build.js 끝에서 늘 돈다.
// 따로 돌리기: node 점검.js   (걸린 것이 있으면 종류 · 쪽 · 예시를 보여 주고 실패로 끝남)
// 결정 대기(대표님 결정 전이라 손대지 않은 것)는 결정대기.json 에 「검사 이름 → 글 이름 → 까닭」으로 적어 두고,
// 걸림에서 빼 「결정 대기」 목록(결정대기-목록.md)으로 따로 보여 준다.
const fs = require('fs');
const path = require('path');
const DIST = path.join(__dirname, 'dist');
const DECISION_FILE = path.join(__dirname, '결정대기.json');
const decision = fs.existsSync(DECISION_FILE) ? JSON.parse(fs.readFileSync(DECISION_FILE, 'utf8')) : {};
const waiting = (rule, slug) => !!(decision[rule] && decision[rule][slug]);

const plain = (s) => s.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const norm = (s) => plain(s).replace(/[^\p{L}\p{N}]/gu, '');
const GENERIC_STEP = /^(자세한\s*내용|내용|안내|자세히|자세히\s*보기|상세\s*내용)$/;
const BAD_LINK_TEXT = /^(여기|여기를\s*눌러(\s*주세요)?|바로\s?가기|매뉴얼|상세\s*매뉴얼|클릭|링크|이곳|이 링크)$/;
// 번호 단계와 섞여도 되는 정해진 장 이름
const FIXED_CHAPTER = /(자주\s*묻는\s*질문|오늘부터\s*바로\s*시작|마무리|참고|문의|알아\s*두|꼭\s*확인)/;

// 글 쪽 한 장 검사 — [이름, 검사 함수(html 또는 글자, 쪽 정보) → 걸린 것 목록, 'text'(글자만 넘김) | 'html', 'guide'(글 쪽에서만)]
const RULES = [
  ['기호 깨짐(&gt; 등이 글자로 보임)', (h) => h.match(/&amp;(gt|lt|amp|quot|nbsp|#\d+);/g)],
  ['노션 꼴 기호가 남음(\\. \\[ ** 등)', (t) => t.match(/\\[.\-\[\]()*_#>]|\*\*[^*]+\*\*|^#+\s/gm), 'text'],
  ['단계 제목에 대괄호', (h) => h.match(/<span class="st">[^<]*[\[\]][^<]*<\/span>/g)],
  ['링크 말인데 링크가 없음', (h) => (h.match(/<p>[^<]{0,40}(보러\s?가기|자세히\s?(알아)?보기|바로\s?가기|신청하기|확인하기|다운로드)\s*<\/p>/g) || [])],
  ['빈 문단 · 빈 단계', (h) => h.match(/<p>\s*<\/p>|<section class="sec"><h2[^>]*>[\s\S]*?<\/h2>\s*<\/section>/g)],
  ['줄 앞에 남은 > 기호', (h) => h.match(/<(b|span|p|li)>\s*&gt;\s/g)],
  ['제목과 바로 아래 줄이 같은 말', (h) => {
    const t = (h.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1]; const k = (h.match(/<p class="hook">([\s\S]*?)<\/p>/) || [])[1];
    return t && k && norm(t) === norm(k) ? [norm(k)] : null; }],
  ['이전 글 · 다음 글 자리가 본문 안', (h) => h.match(/<article class="doc">(?:(?!<\/article>)[\s\S])*class="pn"/g)],

  // ----- 12-14 2차 고침: 다시 심사에서 나온 종류 -----
  ['단계 제목이 뜻 없는 말(「자세한 내용」 등)', (h) => (h.match(/<span class="st">([^<]*)<\/span>/g) || []).filter((x) => GENERIC_STEP.test(plain(x))), 'html', 'guide'],
  ['장 끝에 옛 소제목(「숫자. 짧은 글」)이 글줄로 남음', (h) => {
    const out = [];
    for (const s of h.split(/(?=<section class="sec">)/).slice(1)) {
      const ps = [...s.matchAll(/<p>([\s\S]*?)<\/p>\s*(?=<\/section>|$)/g)];
      const last = ps.length ? plain(ps[ps.length - 1][1]) : '';
      if (/(^|\s)\d{1,2}\.\s*[^\s.\d][^.]{0,28}$/.test(last) && last.length < 60) out.push(last);
      // 옛 소제목이 작은 제목(h3)으로 장 끝에 홀로 남은 것(아래에 내용이 없거나 넘어가는 말 한 줄뿐)
      [...s.matchAll(/<h3>(\d{1,2}\.\s[^<]{1,40})<\/h3>/g)].forEach((t) => {
        const rest = s.slice(t.index + t[0].length).replace(/<\/section>\s*$/, '');
        const blocks = rest.match(/<(p|ol|ul|table|figure|div|details|a)\b/g) || [];
        if (!blocks.length || (blocks.length === 1 && /^\s*<p>[\s\S]{0,80}(안내드릴게요|소개드릴게요|만나볼까요|알아볼까요)[\s\S]*<\/p>\s*$/.test(rest))) out.push(plain(t[1]));
      });
    }
    return out; }, 'html', 'guide'],
  ['소제목 앞에 손으로 쓴 번호(「1)」)가 남음', (h) => h.match(/<h3>\s*(<b>)?\s*\d{1,2}\)\s/g), 'html', 'guide'],
  ['머리 상자가 너무 김(문단 4개 넘음 · 400자 넘음)', (h) => { const m = (h.match(/<section class="ghero">[\s\S]*?<\/section>/) || [''])[0]; const ps = m.match(/<p class="(lead|hook)">[\s\S]*?<\/p>/g) || []; const n = plain(ps.filter((x) => /lead/.test(x)).join(' ')).length; return ps.length > 4 || n > 400 ? ['문단 ' + ps.length + ' · ' + n + '자'] : null; }, 'html', 'guide'],
  ['머리 상자에 단추 모양([ ] 글자)이 있음', (h) => { const m = (h.match(/<section class="ghero">[\s\S]*?<\/section>/) || [''])[0]; return m.match(/<span class="ui">[^<]*<\/span>/g); }, 'html', 'guide'],
  ['머리 줄이 없는 표(제목 칸 없음)', (h) => (h.match(/<table[\s\S]*?<\/table>/g) || []).filter((t) => !/<th[\s>]/.test(t)), 'html', 'guide'],
  ['공개판인데 「시험판」 · 「사내 확인용」 글자가 남음(공개 스위치를 끈 뒤에만 걸림)', (h) => /class="trial"/.test(h) ? null : plain((h.match(/<main[\s\S]*<\/footer>/) || [''])[0]).match(/시험판|사내\s*확인용/g)],
  ['빈 문단(공백 · 줄바꿈뿐)', (h) => h.match(/<p>(?:\s|&nbsp;|<br\s*\/?>)*<\/p>/g), 'html'],
  ['단계 번호가 그림 숫자(🔟 등)로 남음', (h) => (h.match(/<span class="st">[^<]*(🔟|[0-9]️⃣)[^<]*<\/span>/g) || []), 'html', 'guide'],
  ['번호 단계와 번호 없는 장이 섞임', (h, c) => {
    if (c.archive) return null;
    const hs = [...h.matchAll(/<h2 id="s\d+">([\s\S]*?)<\/h2>/g)].map((m) => m[1]);
    // 번호 단계 사이에 번호 없는 장이 끼어들면 걸림(끝에 붙는 마무리 장 · 처음 소개 장은 괜찮음)
    let seenNum = false, gap = '';
    for (const x of hs) { const n = /class="sn"/.test(x); if (n && gap) return [gap]; if (n) seenNum = true; else if (seenNum && !FIXED_CHAPTER.test(plain(x))) gap = plain(x); }
    return null; }, 'html', 'guide'],
  ['머리 소개 글이 본문 첫 장에 한 번 더 나옴', (h) => {
    const leads = (h.match(/<p class="(?:lead|hook)">([\s\S]*?)<\/p>/g) || []); const art = (h.match(/<article class="doc">([\s\S]*?)<\/article>/) || [])[1];
    if (!leads.length || !art) return null; const A = norm(art);
    const hit = [];
    leads.forEach((l) => plain(l).split(/(?<=[.!?。요다])\s+/).forEach((sent) => { const k = norm(sent); if (k.length >= 18 && A.includes(k)) hit.push(sent.slice(0, 30)); }));
    return hit; }, 'html', 'guide'],
  ['크게 보기 단추가 링크 안에 들어감', (h) => h.match(/<a [^>]*>(?:(?!<\/a>)[\s\S])*?<button class="zoom"/g), 'html'],
  ['링크 글이 뜻 없는 말(여기 · 바로가기 · 매뉴얼 …)', (h) => (h.match(/<a [^>]*>([\s\S]*?)<\/a>/g) || []).filter((a) => BAD_LINK_TEXT.test(plain(a).replace(/[↗→]/g, '').trim())), 'html', 'guide'],
  ['「아래 링크」 · 「👉 「글 이름」」 · 「👉 ○○ 바로가기」 줄 뒤에 링크가 없음', (h) => {
    const art = (h.match(/<article class="doc">([\s\S]*?)<\/article>/) || [])[1] || '';
    const out = []; const re = /<(p|td|li)>((?:(?!<\/\1>)[\s\S])*?)<\/\1>/g; let m;
    while ((m = re.exec(art))) {
      const t = plain(m[2]);
      if (/<a /.test(m[2]) || /<(p|li|ul|ol|table)\b/.test(m[2])) continue;
      const hit = /아래\s*(링크|주소)/.test(t) || /^👉\s*[「『].{1,30}[」』]\s*$/.test(t) || /^👉\s*\S.{0,30}(보러\s?가기|하러\s?가기|바로\s?가기|신청하기|다운로드|받으러|열기)\s*$/.test(t);
      if (!hit) continue;
      const after = art.slice(m.index + m[0].length, m.index + m[0].length + 1500);
      const next3 = (after.match(/<(p|a|ul|ol|div|table|figure)\b[\s\S]*?(?=<(p|a|ul|ol|div|table|figure)\b|$)/g) || []).slice(0, 3).join('');
      if (m[1] === 'td' ? false : /<a |<figure/.test(next3)) continue;
      out.push(t.slice(0, 40));
    }
    return out; }, 'html', 'guide'],
  ['옛 가이드 · 앱 가이드 · 노션 주소 링크', (h) => h.match(/<a\b[^>]*href="https?:\/\/(?:(?:crm-guide|app-guide)\.bodycodi\.com|[^"]*notion\.(?:so|site|com))[^"]*"/g), 'html'],
  ['첨부 파일이라 적었는데 받을 링크가 없음', (h) => { const t = plain(h); const m = t.match(/📎\s*(첨부 )?파일[^<]{0,60}/g); return m && !/<a [^>]*href="[^"]*\.(pdf|xlsx?|docx?|hwp|zip)/i.test(h) ? m : null; }, 'html', 'guide'],
  ['손님 화면에 안쪽 말(운영팀 확인 · 초안)', (h) => (plain((h.match(/<main[\s\S]*<\/main>/) || [''])[0]).match(/운영팀\s*확인|초안\s*안내|사내\s*확인용|\[?초안\]?/g)), 'html'],
  ['자주 묻는 질문 답이 「○○에서 확인」인데 링크 없음', (h) => (h.match(/<div class="ans">((?:(?!<\/div>)[\s\S])*)<\/div>/g) || []).filter((a) => /(요금\s*안내|가격|소개|신청|상담)\s*(페이지|사이트)에서\s*(자세히\s*)?확인/.test(plain(a)) && !/<a /.test(a)), 'html'],
  ['지난 소식 글에 단계별 목차 · 단계 막대가 붙음', (h, c) => c.archive && (/<summary>단계별로 보기<\/summary>|class="stepbar"|class="sn"/.test(h)) ? ['단계 표시'] : null, 'html'],
  ['글이 비어 있음(글자 0 · 그림 0)', (h) => {
    const art = (h.match(/<article class="doc">([\s\S]*?)<\/article>/) || [])[1] || '';
    const hero = (h.match(/<section class="ghero">[\s\S]*?<\/section>/) || [''])[0].replace(/<h1>[\s\S]*?<\/h1>|<div class="eyebrow">[\s\S]*?<\/div>|<div class="tags">[\s\S]*?<\/div>/g, '');
    return plain(art).length === 0 && !/<img /.test(art) && plain(hero).length < 5 && !/class="feats/.test(h) ? ['글자 0 · 그림 0'] : null; }, 'html', 'guide'],
];

function walk(d, out = []) {
  for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p, out) : f.endsWith('.html') && out.push(p); }
  return out;
}

// 검색 색인 · 소식 화면 대조 검사(쪽 단위가 아니라 전체)
function checkIndex(found) {
  const add = (name, ex) => { (found[name] = found[name] || []).push(['검색 색인', 1, String(ex).slice(0, 70)]); };
  const f = path.join(DIST, 'assets', 'search-index.js'); if (!fs.existsSync(f)) return;
  const idx = JSON.parse(fs.readFileSync(f, 'utf8').replace(/^window\.GUIDE_INDEX=/, '').replace(/;\s*$/, ''));
  const nbf = path.join(DIST, 'notice', 'index.html');
  const nb = fs.existsSync(nbf) ? fs.readFileSync(nbf, 'utf8') : '';
  const shown = new Set([...nb.matchAll(/<div class="nb-t">([\s\S]*?)<\/div>/g)].map((m) => norm(m[1])));
  const heads = new Set(idx.filter((e) => e.g && !e.a).map((e) => e.g));
  idx.forEach((e) => {
    if (/[\[\]]/.test(e.h) || /[\[\]]/.test(e.t || '')) add('검색 색인 제목 · 요약에 [ ] 가 남음', e.h);
    if (e.gt === '바디코디 소식') {
      if (!shown.has(norm(e.h))) add('소식 화면에 안 보이는 줄이 검색 색인에 있음', e.h);
      const m = e.u && e.u.match(/^guides\/([^/]+)\//);
      if (m && heads.has(m[1])) add('같은 글이 검색 색인에 두 묶음으로 들어감', e.h);
    }
  });
}

// 12-17 대표님: 수정이 쌓여도 결정 · 규칙이 서로 어긋나지 않게 — 정해진 용어 · 사이트 데이터 짝 · 글끼리 같은 말 대조(전체 단위)
function checkRules(found) {
  const add = (name, where, ex) => { (found[name] = found[name] || []).push([where, 1, String(ex).slice(0, 80)]); };
  // ①② 정해진-말.json 대장대로 모든 쪽 검사 — 규칙 한 줄 = 객체 하나 · 규칙마다 시험 글자로 규칙 자체도 검사
  let rules = [];
  try { rules = JSON.parse(fs.readFileSync(path.join(__dirname, '정해진-말.json'), 'utf8')).규칙 || []; } catch (e) { add('정해진-말.json 을 읽지 못함', '정해진-말.json', e.message); }
  const rx = (p) => { const f = /^\(\?i\)/.test(p); return new RegExp(f ? p.slice(4) : p, f ? 'i' : ''); };
  const seen = new Set();
  const hit = (r, t) => {
    if (r.종류 === '금지') { const m = t.match(new RegExp('.{0,12}(?:' + rx(r['찾을 말']).source + ')', rx(r['찾을 말']).flags)); return m && !(r.예외 && rx(r.예외).test(m[0])) ? m[0] : null; }
    if (r.종류 === '근처금지') { const i = t.indexOf(r['기준 말']); if (i < 0) return null; const seg = t.slice(Math.max(0, i - r.앞), i + r.뒤); return rx(r.금지).test(seg) ? seg : null; }
    return null;
  };
  rules.forEach((r) => {
    const w = '정해진-말.json ' + r.번호;
    if (!r.번호 || seen.has(r.번호)) add('대장 번호가 비었거나 겹침', w, r.번호);
    seen.add(r.번호);
    ['정한 날', '정한 사람', '종류', '이름', '맞는 말', '시험'].forEach((k) => { if (!r[k]) add('대장 규칙에 빈 칸', w, k); });
    if (r.폐지) return;
    try { if (!hit(r, (r.시험 || {}).걸림 || '')) add('대장 규칙이 시험 글자에 안 걸림(고장)', w, r.이름); if (hit(r, (r.시험 || {}).안걸림 || (r.시험 || {})['안 걸림'] || '')) add('대장 규칙이 안 걸려야 할 글에 걸림(고장)', w, r.이름); }
    catch (e) { add('대장 규칙 정규식 오류', w, e.message); }
  });
  for (const file of walk(DIST)) {
    if (!/\.html$/.test(file) || /[\\/]assets[\\/]/.test(file)) continue;
    const rel = path.relative(DIST, file).replace(/\\/g, '/');
    const t = plain(fs.readFileSync(file, 'utf8').replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, ' '));
    const sl = (rel.match(/^guides\/([^/]+)\//) || [])[1];
    rules.forEach((r) => { if (r.폐지 || (sl && ((r['제외 글'] || []).includes(sl) || waiting(r.이름, sl)))) return; let m; try { m = hit(r, t); } catch (e) { return; } if (m) add(r.이름, rel, m); });
  }
  // ③ 사이트 데이터 짝 — 시작 단계 · 자주 묻는 질문이 가리키는 글이 실제로 있는지
  try {
    const site = require('./site-load.js').loadSite();
    const have = (sl) => fs.existsSync(path.join(DIST, 'guides', sl, 'index.html'));
    ((site.lines && site.lines.list) || []).forEach((l) => (l.days || []).forEach((d) => (d.slugs || []).forEach((sl) => { if (!have(sl)) add('시작 단계가 없는 글을 가리킴', 'site/lines.json ' + l.id + ' ' + d.t, sl); })));
    (site.faq || []).forEach((q) => { const sl = q.guide || q.slug; if (sl && !have(sl)) add('자주 묻는 질문이 없는 글을 가리킴', 'site/faq.json', sl); });
    // 12-17 고객센터 연락처 정본 = site/contact.json — 글 · 자료에 직접 적힌 같은 종류 값이 다르면 걸림(자기 회사 02-2676-xxxx · 바디코디 카카오 채널 주소)
    {
      const ct = site.contact;
      const scan = (name, raw) => {
        (raw.match(/pf\.kakao\.com\/_[A-Za-z0-9]+(?:\/chat)?/g) || []).forEach((u) => { if (!('https://' + u).startsWith(ct['카카오'])) add('연락처가 정본과 다름(카카오)', name, u); });
        (raw.match(/02-2676-\d{4}/g) || []).forEach((n) => { if (n !== ct['전화']) add('연락처가 정본과 다름(전화)', name, n); });
      };
      fs.readdirSync(path.join(__dirname, 'content')).forEach((d) => { const f = path.join(__dirname, 'content', d, 'content.html'); if (fs.existsSync(f)) scan('content/' + d, fs.readFileSync(f, 'utf8')); });
      ['home', 'notice', 'faq', 'lines'].forEach((k) => scan('site/' + k + '.json', JSON.stringify(site[k])));
    }
    // 12-17 D-345 소식과 이용 가이드 역할 나눔 — ① 소식 제목에 날짜 · 배포 문구를 쓰지 않음(날짜는 목록이 월로 따로 보여 줌) ② 소식 전용 글(category news)은 짧게 + 이용 가이드 글 링크 + 소식 목록에 있어야 함
    {
      const NEWS_TITLE_BAD = /\d+월\s*\d+일|배포\s*(완료|예정)?|오늘\s*출시/;
      (site.notice || []).forEach((n) => { if (NEWS_TITLE_BAD.test(n.title || '')) add('소식 제목에 날짜 · 배포 문구', 'site/notice.json', n.title); });
      const listed = new Set((site.notice || []).map((n) => n.guide).filter(Boolean));
      fs.readdirSync(path.join(__dirname, 'content')).forEach((d) => {
        const gj = path.join(__dirname, 'content', d, 'guide.json'); if (!fs.existsSync(gj)) return;
        const g = JSON.parse(fs.readFileSync(gj, 'utf8')); if (g.category !== 'news') return;
        const raw = fs.readFileSync(path.join(__dirname, 'content', d, 'content.html'), 'utf8');
        if (!listed.has(d)) add('소식 전용 글이 소식 목록에 없음', 'content/' + d, 'site/notice.json 에 줄 필요');
        const len = plain(raw).length; if (len > 700) add('소식 전용 글이 너무 김(700자 안 · 자세한 건 이용 가이드 글로)', 'content/' + d, len + '자');
        const to = [...raw.matchAll(/href="\.\.\/([^/"]+)\/index\.html"/g)].map((x) => x[1]).filter((x) => { const f = path.join(__dirname, 'content', x, 'guide.json'); return fs.existsSync(f) && JSON.parse(fs.readFileSync(f, 'utf8')).category !== 'news'; });
        if (!to.length) add('소식 전용 글에 이용 가이드 글 링크가 없음', 'content/' + d, '「👉 자세한 사용법」 링크 필요');
      });
    }
    // 12-17 FAQ 짧은 답의 숫자는 연결된 글에도 같은 숫자로 있어야 함(예: 센터 수 2500 ↔ 4,200 어긋남 방지)
    (site.faq || []).forEach((q) => {
      const sl = q.guide || q.slug; if (!sl || !have(sl)) return;
      const body = fs.readFileSync(path.join(DIST, 'guides', sl, 'index.html'), 'utf8').replace(/<[^>]+>/g, ' ').replace(/,/g, '');
      ((q.a || '').replace(/,/g, '').match(/\d+(?:\.\d+)?/g) || []).forEach((n) => { if (!body.includes(n)) add('자주 묻는 질문 답의 숫자가 글에 없음', 'site/faq.json 「' + q.q + '」', n + ' (글 ' + sl + ')'); });
    });
  } catch (e) { add('site/ 자료를 읽지 못함', 'site/', e.message); }
  // ④ 다른 세션과 겹침 — 앞섬은 알림만(걸림 아님) · 내 수정(올린 것 · 안 올린 것 모두)이 남이 먼저 올린 파일과 겹치면 걸림 · 자동 배포(CI)에서는 건너뜀
  try {
    if (process.env.CI) throw new Error('ci');
    const cp = require('child_process'); const g = (a) => cp.execSync('git -c core.quotepath=false ' + a, { cwd: __dirname, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
    g('fetch -q'); const [ahead, behind] = g('rev-list --left-right --count HEAD...@{u}').split(/\s+/).map(Number);
    if (behind > 0) {
      console.log('알림: 다른 사람(세션)이 먼저 올린 것이 ' + behind + '개 있어요 — 올리기 전에 git pull 로 받아 주세요(내 ' + ahead + '개).');
      const mine = new Set([...g('status --porcelain').split('\n').map((x) => x.slice(3).trim()), ...g('diff --name-only @{u}...HEAD').split('\n')].filter(Boolean));
      const theirs = new Set(g('diff --name-only HEAD...@{u}').split('\n').filter(Boolean));
      const both = [...mine].filter((x) => theirs.has(x));
      if (both.length) add('같은 파일을 둘이 고침(충돌 위험)', 'git', both.join(', '));
    }
  } catch (e) { /* 저장소 밖이거나 연결이 없으면 건너뜀 */ }
}

function check(opts = {}) {
  const found = {}, waits = {};
  for (const file of walk(DIST)) {
    if (/[\\/]assets[\\/]/.test(file)) continue;
    const html = fs.readFileSync(file, 'utf8');
    const rel = path.relative(DIST, file).replace(/\\/g, '/');
    const m = rel.match(/^guides\/([^/]+)\/index\.html$/);
    const ctx = { slug: m ? m[1] : '', key: m ? m[1] : rel, archive: !!m && /지난 소식<\/a><\/nav>/.test(html) };
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n');
    for (const [name, fn, on, scope] of RULES) {
      if (scope === 'guide' && !m) continue;
      const hit = fn(on === 'text' ? text : html, ctx);
      if (hit && hit.length) {
        if (waiting(name, ctx.key)) { (waits[name] = waits[name] || []).push([ctx.key, decision[name][ctx.key]]); continue; }
        (found[name] = found[name] || []).push([rel, hit.length, String(hit[0]).slice(0, 70)]);
      }
    }
  }
  checkIndex(found);
  checkRules(found);
  // 센터 수 · 회원 수가 글마다 다름 — 결정 대기 묶음으로만 보여 줌(걸림에는 안 셈)
  const nums = {};
  const gd = path.join(DIST, 'guides');
  if (fs.existsSync(gd)) for (const file of walk(gd)) {
    const t = plain(fs.readFileSync(file, 'utf8').replace(/<script[\s\S]*?<\/script>/g, ''));
    const slug = path.basename(path.dirname(file));
    for (const x of t.match(/\d[\d,]{2,}\s*여?\s*(개\s*)?(센터|가맹점)|\d[\d,]*\s*만\s*(명\s*)?(의\s*)?(회원|명)/g) || []) { const k = x.replace(/\s+/g, ''); (nums[k] = nums[k] || new Set()).add(slug); }
  }
  const keys = Object.keys(nums);
  if (keys.length > 1) waits['센터 수 · 회원 수가 글마다 다름'] = keys.map((k) => [[...nums[k]].slice(0, 3).join(' · '), k]);
  return opts.withWaits ? { found, waits } : found;
}

function writeWaits(waits) {
  // 검사 규칙과 상관없이 손으로 적어 둔 결정 대기(「기록용 · …」 이름)도 목록에 합침
  Object.keys(decision).filter((k) => k.startsWith('기록용')).forEach((k) => { waits[k] = Object.entries(decision[k]); });
  const wn = Object.keys(waits);
  const md = ['# 결정 대기 목록 (점검.js 가 만든 것 — 대표님 결정 전이라 손대지 않음 · 걸림에 안 셈)', ''];
  wn.forEach((n) => { md.push(`## ${n} — ${waits[n].length}건`); waits[n].forEach(([s, ex]) => md.push(`- ${s} — ${ex}`)); md.push(''); });
  fs.mkdirSync(path.join(__dirname, '확인'), { recursive: true }); // 확인/ 은 저장소에 없음(빌드 서버에서도 만들어 씀)
  fs.writeFileSync(path.join(__dirname, '확인', '결정대기-목록.md'), md.join('\n'));
  return wn;
}

if (require.main === module) {
  const { found: f, waits } = check({ withWaits: true }); const names = Object.keys(f);
  const wn = writeWaits(waits);
  if (wn.length) console.log(`결정 대기(걸림에 안 셈) ${wn.length}종 ${wn.reduce((a, n) => a + waits[n].length, 0)}건 — 목록: 결정대기-목록.md`);
  if (!names.length) { console.log('점검 걸림 0'); } else {
    for (const n of names) { console.log(`■ ${n} — ${f[n].length}쪽`); f[n].slice(0, 8).forEach(([p, c, ex]) => console.log(`   ${p} (${c}) ${ex}`)); }
    process.exitCode = 1;
  }
}
module.exports = { check, writeWaits, RULES };
