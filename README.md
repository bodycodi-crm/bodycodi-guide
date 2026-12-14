# 바디코디 이용 가이드

사이트 주소: 개발 https://dev-crm-guide.bodycodi.com (main 에 올리면 자동 배포) · 운영 crm-guide.bodycodi.com (아직 노션 + 우피)

센터 대표 · 관리자 · 직원용 매뉴얼을 한 사이트에 모은 정적 사이트. 노션 + 우피(crm-guide.bodycodi.com)를 대신할 후보.

## 글 하나 = 폴더 하나
```
content/<주소이름>/
  guide.json    제목 · 짧은 이름 · 메뉴(category) · 대상 · 고친 날 · 요약 · 찾을 말
  content.html  원고(노션 가이드 스킬이 만드는 content.html 모양 그대로)
  images/       캡처
  (guide.json 에 "archive": true 면 메뉴 · 검색에 안 나오고 소식 맨 아래 「지난 소식」 칸에만)
categories.json 메뉴 8개(처음 시작하기 · 회원 관리 …)
```
원고 규칙(만드는 쪽이 지킬 것): 큰 제목 `<h2>1️⃣ …</h2>` · 단계 `<ol><li><p>…</p><img src="images/…"></li></ol>` · `⚠️`로 시작하는 문단 = 알아 두세요 상자 · `✅`/`💡` = 팁 상자 · `<p><b>Q. …</b></p><p>A. …</p>` = 접히는 질문 · `[단추 이름]` = 단추 모양.

## 만들기 · 미리보기
- `node build.js` → `dist/` (덧붙이는 패키지 없음)
- `node serve.js` → http://localhost:4173 (또는 `dist/index.html`을 바로 열어도 됨)

## 사이트 올리기 (AWS)
`node build.js` 로 만든 `dist/` 폴더가 그대로 사이트예요(정적 파일 · 상대 주소).
- main 에 올리면 `.github/workflows/deploy-stage.yml` 이 개발 사이트(https://dev-crm-guide.bodycodi.com)에 올려요.
- 빌드에서 빠진 그림이나 가리지 않은 전화번호가 나오면 배포하지 않아요. Actions 의 실패 기록에서 「문제:」 줄을 보고 고쳐 다시 올려요.
- 같은 이름으로 그림을 바꿨는데 크기가 바이트까지 같으면 올라가지 않아요. 그럴 땐 그림 이름을 바꿔요.
- 운영 사이트(crm-guide.bodycodi.com)는 개발 사이트에서 확인한 뒤 승인해서 내보내도록 따로 연결할 예정이에요.
- AWS 자원(버킷 · CloudFront · 배포 역할)은 사내 infra-terraform 저장소에서 관리해요.

## 고치는 사람
운영팀이 클로드(가이드 고치기 스킬)로 글을 고쳐 올려요. 회원 이름 · 전화번호 · 실매출 같은 개인정보는 글과 사진에 넣지 않아요(공개 저장소).
