#!/usr/bin/env bash
# dist/ 를 버킷에 올리고 CloudFront 캐시를 지운다. 개발 사이트 배포와 운영 사이트 배포가 함께 쓴다.
# 환경변수: BUCKET(버킷 이름), DISTRIBUTION_ID(CloudFront 배포 ID)
set -euo pipefail
: "${BUCKET:?}" "${DISTRIBUTION_ID:?}"

# 올리는 순서: 그림 · 글꼴 → CSS · JS → HTML. 새 HTML 이 아직 안 올라간 그림이나 CSS 를 가리키지 않게 한다.
# 그림 · 글꼴은 크기만 비교한다. 체크아웃하면 파일 시각이 모두 지금으로 바뀌어, 시각까지 비교하면 매번 전부(약 450MB) 다시 올린다.
# 같은 이름으로 바꾼 그림의 크기가 바이트까지 같으면 올라가지 않는다. 그럴 때는 그림 이름을 바꾼다.
echo "::group::그림 · 글꼴 올리기"
aws s3 sync dist/ "s3://$BUCKET/" --delete --size-only --no-progress \
  --exclude "*.html" --exclude "*.css" --exclude "*.js" --exclude "*.xml" --exclude "*.txt" \
  --cache-control "public, max-age=3600, s-maxage=31536000"
echo "::endgroup::"

# HTML · CSS · JS · 사이트맵은 고쳐도 크기가 같을 수 있어 매번 올린다.
echo "::group::CSS · JS · 사이트맵 · robots.txt 올리기"
aws s3 sync dist/ "s3://$BUCKET/" --delete --no-progress \
  --exclude "*" --include "*.css" --include "*.js" --include "*.xml" --include "*.txt" \
  --cache-control "public, max-age=300, s-maxage=31536000"
echo "::endgroup::"

echo "::group::HTML 올리기"
aws s3 sync dist/ "s3://$BUCKET/" --delete --no-progress \
  --exclude "*" --include "*.html" \
  --content-type "text/html; charset=utf-8" \
  --cache-control "public, max-age=0, s-maxage=31536000, must-revalidate"
echo "::endgroup::"

# CloudFront 는 위 s-maxage(1년)대로 들고 있으므로, 다 올린 뒤 전부 지워 새 파일을 내보내게 한다.
echo "::group::CloudFront 캐시 지우기"
aws cloudfront create-invalidation --distribution-id "$DISTRIBUTION_ID" --paths "/*" \
  --query 'Invalidation.Status' --output text
echo "::endgroup::"
