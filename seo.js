// 검색 설정(대표 주소 · 소유 확인 · 공유 그림 · 사이트맵 · robots.txt)과 방문 분석을 만든 쪽에 넣는다.
// build.js 가 쪽을 다 만든 뒤에 부른다. 주소는 만든 파일 위치에서 뽑는다.
const fs = require('fs');
const path = require('path');

const HOST = 'crm-guide.bodycodi.com';
const ORIGIN = `https://${HOST}`;
const SITE_NAME = '바디코디 이용 가이드';
const GOOGLE_VERIFICATION = '5M7V_TMqVt2RhtQDDhWzcl-tiUjM5yEjxdSHBH7G8Hg';
const NAVER_VERIFICATION = 'aff92a4f0e3bdb0a723b68bf6eae179af2aedaf5';
const GTM_ID = 'GTM-5N8NHBDW';
const PIXEL_IDS = ['2440310669756659', '1289539852887635'];

// 운영 주소에서만 보낸다. 개발 사이트와 내 컴퓨터에서 연 것은 방문으로 세지 않는다.
// 구글 · 네이버 애널리틱스는 GTM 안에 있다. 여기에 따로 넣으면 조회가 두 번 잡힌다.
// GTM 은 fbq('track', 'PageView') 로 시작하는 줄이 쪽에 있으면 GTM 안의 메타 픽셀을 쉬게 한다.
// 이 줄을 지우거나 다른 줄 뒤에 붙이면 GTM 안의 픽셀도 켜져 위 두 픽셀의 조회가 두 번 잡힌다.
const ANALYTICS = `<script>
if (location.hostname === '${HOST}') {
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s);j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','${GTM_ID}');
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
${PIXEL_IDS.map((id) => `fbq('init', '${id}');`).join('\n')}
fbq('track', 'PageView');
}
</script>`;

const headTags = (url) => `${url ? `<link rel="canonical" href="${url}">
<meta property="og:url" content="${url}">
` : ''}<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE_NAME}">
<meta property="og:image" content="${ORIGIN}/assets/brand/og-image.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="628">
<meta name="twitter:card" content="summary_large_image">
<meta name="google-site-verification" content="${GOOGLE_VERIFICATION}">
<meta name="naver-site-verification" content="${NAVER_VERIFICATION}">
${ANALYTICS}
`;

function htmlFiles(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) htmlFiles(p, out); else if (e.name.endsWith('.html')) out.push(p);
  }
  return out;
}

// 사이트맵에 넣은 쪽 수를 돌려준다. 다른 주소로 넘기는 쪽 · 404 화면 · 지난 소식은 사이트맵에 넣지 않는다.
function finish(dist, guides) {
  const bySlug = new Map(guides.map((g) => [g.slug, g]));
  const entries = [];
  for (const file of htmlFiles(dist)) {
    const html = fs.readFileSync(file, 'utf8');
    if (html.includes('http-equiv="refresh"')) continue;
    const rel = path.relative(dist, file).split(path.sep).join('/');
    const url = rel === '404.html' ? '' : `${ORIGIN}/${rel.replace(/index\.html$/, '')}`;
    fs.writeFileSync(file, html.replace('</head>', () => `${headTags(url)}</head>`));
    const guide = bySlug.get((rel.match(/^guides\/([^/]+)\//) || [])[1]);
    if (url && !(guide && (guide.archive || guide.linkOnly))) entries.push({ url, date: guide && guide.updated });
  }
  entries.sort((a, b) => (a.url < b.url ? -1 : 1));
  fs.writeFileSync(path.join(dist, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `<url><loc>${e.url}</loc>${/^\d{4}-\d{2}-\d{2}$/.test(e.date || '') ? `<lastmod>${e.date}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`);
  fs.writeFileSync(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${ORIGIN}/sitemap.xml\n`);
  return entries.length;
}

module.exports = { finish };
