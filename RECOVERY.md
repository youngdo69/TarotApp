# goodtarot.web.app 프런트엔드 복구본

운영 사이트의 HTML과 asset-manifest.json에 연결된 두 소스맵에서 앱 소스 13개를 추출했다. 원본 상대 경로를 src 아래에 배치했다. Git 저장소나 배포 가능한 전체 프로젝트는 아니다.

- https://goodtarot.web.app/static/js/main.963a7a85.js.map
- https://goodtarot.web.app/static/css/main.b824c523.css.map
- Firebase 프로젝트 youngdo69-tarotapp
- Hosting 사이트 goodtarot
- 운영 HTML의 Last-Modified 헤더는 2026년 7월 31일 15시 07분 39초 UTC를 가리킨다. 커밋 시각을 의미하지 않는다.

## 다시 개발할 때

src/MyTarot_1.js 552~560행의 인트로와 730·734행의 질문 제출 흐름을 참고한다. GitHub 버전으로 전체 파일을 덮어쓰면 운영 기능이 누락된다. 영상 변경은 이 복구본에 포함하지 않았다.

원래 저장소, 빌드 설정, 의존성 잠금 파일, 환경 설정, 이미지 및 영상, Firebase 배포 설정, 보안 규칙, 서버 함수 구현은 별도로 확보해야 한다. src/firebase.js에서 us-central1의 verifyPayment, getTarotReading, determineCardCount, getFollowUpReading, deleteUserByAdmin을 호출한다. 이 복구본을 운영에 바로 배포하지 않는다.
