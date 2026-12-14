// 만든 사이트(dist) 글자 검사 — 같은 문제가 다시 생기지 않게 build.js 끝에서 늘 돈다.
// 따로 돌리기: node 점검.js   (걸린 것이 있으면 종류 · 쪽 · 예시를 보여 주고 실패로 끝남)
const fs = require('fs');
const path = require('path');
const DIST = path.join(__dirname, 'dist');

const RULES = [
  ['기호 깨짐(&gt; 등이 글자로 보임)', (h) => h.match(/&amp;(gt|lt|amp|quot|nbsp|#\d+);/g)],
  ['노션 꼴 기호가 남음(\\. \\[ ** 등)', (t) => t.match(/\\[.\-\[\]()*_#>]|\*\*[^*]+\*\*|^#+\s/gm), 'text'],
  ['단계 제목에 대괄호', (h) => h.match(/<span class="st">[^<]*[\[\]][^<]*<\/span>/g)],
  ['링크 말인데 링크가 없음', (h) => (h.match(/<p>[^<]{0,40}(보러\s?가기|자세히\s?(알아)?보기|바로\s?가기|신청하기|확인하기|다운로드)\s*<\/p>/g) || [])],
  ['노션 주소가 남음', (h) => h.match(/href="https?:\/\/[^"]*notion\.(so|site)[^"]*"/g)],
  ['빈 문단 · 빈 단계', (h) => h.match(/<p>\s*<\/p>|<section class="sec"><h2[^>]*>[\s\S]*?<\/h2>\s*<\/section>/g)],
  ['줄 앞에 남은 > 기호', (h) => h.match(/<(b|span|p|li)>\s*&gt;\s/g)],
  ['제목과 바로 아래 줄이 같은 말', (h) => {
    const t = (h.match(/<h1>([\s\S]*?)<\/h1>/) || [])[1]; const k = (h.match(/<p class="hook">([\s\S]*?)<\/p>/) || [])[1];
    const n = (s) => s.replace(/<[^>]+>/g, '').replace(/[^\p{L}\p{N}]/gu, '');
    return t && k && n(t) === n(k) ? [n(k)] : null; }],
  ['이전 글 · 다음 글 자리가 본문 안', (h) => h.match(/<article class="doc">(?:(?!<\/article>)[\s\S])*class="pn"/g)],
];

function walk(d, out = []) {
  for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p, out) : f.endsWith('.html') && out.push(p); }
  return out;
}

function check() {
  const found = {};
  for (const file of walk(DIST)) {
    const html = fs.readFileSync(file, 'utf8');
    const text = html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, '\n');
    for (const [name, fn, on] of RULES) {
      const hit = fn(on === 'text' ? text : html);
      if (hit && hit.length) (found[name] = found[name] || []).push([path.relative(DIST, file), hit.length, String(hit[0]).slice(0, 70)]);
    }
  }
  return found;
}

if (require.main === module) {
  const f = check(); const names = Object.keys(f);
  if (!names.length) { console.log('점검 걸림 0'); return; }
  for (const n of names) { console.log(`■ ${n} — ${f[n].length}쪽`); f[n].slice(0, 8).forEach(([p, c, ex]) => console.log(`   ${p} (${c}) ${ex}`)); }
  process.exitCode = 1;
}
module.exports = { check };
