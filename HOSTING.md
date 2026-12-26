# 타로천사 개발과 배포

| 브랜치 | 역할 | Firebase Hosting |
|---|---|---|
| main | 기존 Vercel 코드 유지 | 연결 안 함 |
| archive/goodtarot-firebase-3b9c1dfb | 이전 운영본 보관 | 연결 안 함 |
| develop | 체험용 빌드와 화면 테스트 | https://goodtarot-dev-960361149.web.app |
| production | 운영용 빌드 | https://goodtarot.web.app |

## 처음 한 번만 연결

Google Cloud Shell에서 운영 프로젝트 IAM 관리 및 프로젝트 생성 권한이 있는 계정으로 scripts/connect-hosting.sh를 실행합니다. 개발 프로젝트를 별도로 만들고 Firebase Hosting을 활성화합니다. 운영 프로젝트에 GitHub용 Workload Identity Pool과 공급자를 만들고 각 프로젝트의 전용 서비스 계정에 해당 프로젝트의 Firebase Hosting 관리자 역할을 부여합니다. 서비스 계정 키는 발급하지 않습니다. 설정 명령 자체는 사이트에 배포하지 않습니다.

개발 사이트도 공개됩니다. 실제 개인정보나 비밀키를 올리지 마세요. 체험용 빌드는 모의 응답을 사용하고 로그인, 결제, 쿠폰 차감을 비활성화합니다. 실서비스 연동 검증을 대신하지 않습니다.

## 매번 작업할 때

1. 최신 develop에서 feature/작업명 브랜치를 만들어 수정합니다. 로컬에서는 npm ci 후 npm run build:preview와 npm run preview를 순서대로 실행합니다.
2. GitHub에서 PR 대상이 develop인지 확인하고 verify 성공 후 병합합니다. develop에 push하면 테스트를 거쳐 개발 사이트만 갱신합니다.
3. 휴대폰에서 확인한 다음 [운영 반영 PR](https://github.com/youngdo69/TarotApp/compare/production...develop?expand=1)을 열고 변경 파일과 verify 결과를 확인합니다. 누적된 변경을 추적하기 쉽도록 Create a merge commit을 사용합니다.
4. 병합 후 Actions의 Tarot Hosting에서 deploy 성공을 확인합니다. 운영 배포는 같은 저장소의 develop에서 production으로 병합된 커밋만 허용합니다. Firebase Functions와 데이터베이스 규칙은 배포하지 않습니다.

## 관리

- 기본 브랜치는 main입니다. PR의 base를 반드시 확인하세요. GitHub Settings의 Rules에서 production에 PR 필수, verify 통과 필수, 강제 push 및 삭제 금지를 설정하는 것을 권장합니다. 워크플로 검사만으로 직접 push 자체를 막을 수는 없습니다.
- 설정 후 최초 개발 배포는 develop에 정상 커밋을 한 번 올리면 됩니다. 커밋 메시지에 [verify only]가 있으면 빌드와 검증만 실행합니다.
- 운영 장애 시 Firebase Hosting 콘솔에서 직전 정상 릴리스로 롤백하고 develop에 수정 또는 되돌리기 커밋을 추가한 뒤 같은 순서로 반영합니다.
