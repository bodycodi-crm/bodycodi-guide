// 사이트 자료(홈 · 소식 · 자주 묻는 질문 · 업종 단계)는 site/ 폴더의 파일 하나씩이 정본. 12-17 site.json 하나에서 나눔 — 고치는 사람끼리 겹치지 않게.
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, 'site');
const KEYS = ['home', 'notice', 'faq', 'lines', 'contact'];
function loadSite() {
  if (fs.existsSync(path.join(__dirname, 'site.json'))) throw new Error('옛 site.json 이 남아 있어요 — 자료는 site/ 폴더 파일이 정본이에요(site.json 은 지워 주세요)');
  const site = {};
  for (const k of KEYS) site[k] = JSON.parse(fs.readFileSync(path.join(DIR, k + '.json'), 'utf8'));
  return site;
}
module.exports = { loadSite, KEYS };
